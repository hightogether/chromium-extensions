import { loadSettings, SETTINGS, type Settings } from "./lib/settings";

const master = document.querySelector<HTMLInputElement>("#enabled")!;
const status = document.querySelector<HTMLElement>("#status")!;
const list = document.querySelector<HTMLElement>("#settings")!;

type Setting = (typeof SETTINGS)[number];

function bind(input: HTMLInputElement, key: keyof Settings, settings: Settings): void {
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
  list.append(createElement("h2", "", title), card);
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
  const showStatus = () => {
    list.toggleAttribute("inert", !master.checked);
    status.textContent = master.checked ? "On" : "Paused";
  };
  master.addEventListener("change", showStatus);
  showStatus();
}

void loadSettings().then(render);
