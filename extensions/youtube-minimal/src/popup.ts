import { loadSettings, SETTINGS, type Settings } from "./lib/settings";

const master = document.querySelector<HTMLInputElement>("#enabled")!;
const list = document.querySelector<HTMLElement>("#settings")!;

function bind(input: HTMLInputElement, key: keyof Settings, settings: Settings): void {
  input.checked = settings[key];
  input.addEventListener("change", () => {
    void chrome.storage.sync.set({ [key]: input.checked });
  });
}

function createRow(label: string): { row: HTMLLabelElement; input: HTMLInputElement } {
  const row = document.createElement("label");
  row.className = "row";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("role", "switch");
  row.append(label, input);
  return { row, input };
}

function render(settings: Settings): void {
  let group = "";
  for (const setting of SETTINGS) {
    if (setting.group !== group) {
      group = setting.group;
      const heading = document.createElement("h2");
      heading.textContent = group;
      list.append(heading);
    }
    const { row, input } = createRow(setting.label);
    input.id = setting.key;
    bind(input, setting.key, settings);
    list.append(row);
  }

  bind(master, "enabled", settings);
  const dim = () => list.toggleAttribute("inert", !master.checked);
  master.addEventListener("change", dim);
  dim();
}

void loadSettings().then(render);
