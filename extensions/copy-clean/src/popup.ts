import { parseParams } from "./lib/clean";
import { FORMATS, formatLink } from "./lib/format";
import { type Page, readPage } from "./lib/page";
import { loadSettings, type Settings } from "./lib/settings";

const status = document.querySelector<HTMLElement>("#status")!;
const pageSection = document.querySelector<HTMLElement>("#page")!;
const link = document.querySelector<HTMLElement>("#link")!;
const formats = document.querySelector<HTMLElement>("#formats")!;
const preferred = document.querySelector<HTMLSelectElement>("#preferred")!;
const shortcut = document.querySelector<HTMLElement>("#shortcut")!;
const params = document.querySelector<HTMLTextAreaElement>("#params")!;
const paramsError = document.querySelector<HTMLElement>("#params-error")!;

const COPIED_MS = 1500;

let tab: chrome.tabs.Tab | undefined;
/** Undefined when the current tab has no web link. */
let page: Page | undefined;

function showPage(extraParams: readonly string[]): void {
  page = readPage(tab, extraParams);
  pageSection.hidden = !page;
  link.textContent = page?.link ?? "";
  if (!page) status.textContent = "This page has no web link to copy";
  else status.textContent = page.changed ? "Trackers removed" : "This link was already clean";
}

function createFormatButton({ key, label }: (typeof FORMATS)[number]): HTMLElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "row";
  button.id = `copy-${key}`;
  const result = document.createElement("small");
  result.setAttribute("role", "status");
  button.append(label, result);

  let timer: number | undefined;
  button.addEventListener("click", async () => {
    if (!page) return;
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(formatLink(key, page.link, page.title));
      result.textContent = "✓ Copied";
    } catch {
      result.textContent = "Could not copy";
    }
    timer = window.setTimeout(() => (result.textContent = ""), COPIED_MS);
  });
  return button;
}

function bindPreferred(settings: Settings): void {
  preferred.append(...FORMATS.map(({ key, label }) => new Option(label, key)));
  preferred.value = settings.preferredFormat;
  preferred.addEventListener("change", () => {
    void chrome.storage.sync.set({ preferredFormat: preferred.value });
  });
}

function bindParams(settings: Settings): void {
  params.value = settings.extraParams.join("\n");
  let savedText = params.value;
  let timer: number | undefined;

  const save = async () => {
    clearTimeout(timer);
    // Closing an untouched popup must not undo a change made somewhere else.
    const text = params.value;
    if (text === savedText) return;
    try {
      await chrome.storage.sync.set({ extraParams: parseParams(text) });
      savedText = text;
      paramsError.textContent = "";
    } catch {
      paramsError.textContent = "The list is too long to sync";
    }
  };
  params.addEventListener("input", () => {
    showPage(parseParams(params.value));
    clearTimeout(timer);
    timer = window.setTimeout(save, 300);
  });
  // The popup closes as soon as it loses focus.
  params.addEventListener("blur", save);
  window.addEventListener("pagehide", save);
}

/** Chrome leaves the shortcut empty when another extension already uses it. */
async function showShortcut(): Promise<void> {
  const commands = await chrome.commands.getAll();
  const keys = commands.find(({ name }) => name === "copy-link")?.shortcut;
  shortcut.textContent = keys ? `Used by ${keys}` : "Its shortcut is not set";
}

async function start(): Promise<void> {
  const settings = await loadSettings();
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  formats.append(...FORMATS.map(createFormatButton));
  bindPreferred(settings);
  bindParams(settings);
  showPage(settings.extraParams);
  await showShortcut();
}

void start();
