import { parseBrands } from "./lib/brands";
import { loadSettings, SETTINGS, type Settings, type Switches } from "./lib/settings";

const master = document.querySelector<HTMLInputElement>("#enabled")!;
const status = document.querySelector<HTMLElement>("#status")!;
const list = document.querySelector<HTMLElement>("#settings")!;
const brands = document.querySelector<HTMLTextAreaElement>("#brands")!;
const brandsError = document.querySelector<HTMLElement>("#brands-error")!;

type Setting = (typeof SETTINGS)[number];

/** Undefined when the current tab is not a page the extension works on. */
let hiddenCount: number | undefined;

function showStatus(): void {
  list.toggleAttribute("inert", !master.checked);
  if (!master.checked) status.textContent = "Paused";
  else if (hiddenCount === undefined) status.textContent = "Open Amazon to see it work";
  else status.textContent = `${hiddenCount} hidden on this page`;
}

function bind(input: HTMLInputElement, key: keyof Switches, settings: Settings): void {
  input.checked = settings[key];
  input.addEventListener("change", () => {
    void chrome.storage.sync.set({ [key]: input.checked });
  });
}

function createElement(tag: string, className: string, text: string): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function createGroup(title: string): HTMLElement {
  const card = createElement("section", "card", "");
  card.setAttribute("aria-label", title);
  document.querySelector("#blocked")!.before(createElement("h2", "", title), card);
  return card;
}

function createRow(setting: Setting, settings: Settings): HTMLElement {
  const row = createElement("label", "row", "");
  const text = createElement("span", "text", setting.label);
  if ("hint" in setting) text.append(createElement("small", "", setting.hint));

  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("role", "switch");
  input.id = setting.key;
  bind(input, setting.key, settings);

  row.append(text, input);
  return row;
}

function bindBrands(settings: Settings): void {
  brands.value = settings.blockedBrands.join("\n");
  let savedText = brands.value;
  let timer: number | undefined;

  const save = async () => {
    clearTimeout(timer);
    // Closing an untouched popup must not undo a change made somewhere else.
    const text = brands.value;
    if (text === savedText) return;
    try {
      await chrome.storage.sync.set({ blockedBrands: parseBrands(text) });
      savedText = text;
      brandsError.textContent = "";
    } catch {
      brandsError.textContent = "The list is too long to sync";
    }
  };
  brands.addEventListener("input", () => {
    clearTimeout(timer);
    timer = window.setTimeout(save, 300);
  });
  // The popup closes as soon as it loses focus.
  brands.addEventListener("blur", save);
  window.addEventListener("pagehide", save);
}

/** The content script sends the count now and every time it changes. */
async function watchCount(): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return;
  const port = chrome.tabs.connect(tab.id);
  port.onMessage.addListener((count: number) => {
    hiddenCount = count;
    showStatus();
  });
  port.onDisconnect.addListener(() => {
    // Reading it stops Chrome from logging an error on pages without the content script.
    void chrome.runtime.lastError;
    hiddenCount = undefined;
    showStatus();
  });
}

function render(settings: Settings): void {
  let card: HTMLElement | undefined;
  let group = "";
  for (const setting of SETTINGS) {
    if (!card || setting.group !== group) {
      group = setting.group;
      card = createGroup(group);
    }
    card.append(createRow(setting, settings));
  }

  bind(master, "enabled", settings);
  bindBrands(settings);
  master.addEventListener("change", showStatus);
  showStatus();
}

void loadSettings().then(render).then(watchCount);
