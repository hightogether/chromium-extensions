interface Setting {
  key: string;
  group: string;
  label: string;
  /** Only when the label alone does not say what changes. */
  hint?: string;
  default: boolean;
}

/** Every switch the popup shows, in order. Add one here and it gets a switch. */
export const SETTINGS = [
  { key: "google", group: "Search engines", label: "Google", default: true },
  { key: "bing", group: "Search engines", label: "Bing", default: true },
  { key: "duckduckgo", group: "Search engines", label: "DuckDuckGo", default: true },
  { key: "brave", group: "Search engines", label: "Brave", default: true },
  { key: "hideAds", group: "Hide", label: "Sponsored results", default: true },
  { key: "hideAi", group: "Hide", label: "AI answers", default: true },
  { key: "hideAiLinks", group: "Hide", label: "Links to AI chat", hint: "Tabs, buttons and suggestions", default: true },
  { key: "hideRelated", group: "Hide", label: "Related questions and searches", default: false },
  { key: "webView", group: "Extras", label: "Open Google in Web view", hint: "Links only. “All” still works", default: false },
  { key: "reviewMode", group: "Extras", label: "Review mode", hint: "Outline what would be hidden", default: false },
] as const satisfies readonly Setting[];

export type SettingKey = (typeof SETTINGS)[number]["key"];
/** Settings backed by a list of selectors in every engine module. */
export type HideSetting = Extract<SettingKey, `hide${string}`>;
export type Switches = Record<SettingKey | "enabled", boolean>;

export interface Settings extends Switches {
  /** Bare host names. Each one also covers its subdomains. */
  blockedDomains: string[];
}

export const DEFAULTS = {
  ...Object.fromEntries([["enabled", true], ...SETTINGS.map((setting) => [setting.key, setting.default])]),
  blockedDomains: [],
} as unknown as Settings;

/** Keeps only known values of the right type and fills the gaps with the defaults. */
export function normalize(stored: Record<string, unknown>): Settings {
  const settings = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS) as (keyof Settings)[]) {
    const value = stored[key];
    if (key === "blockedDomains") {
      if (Array.isArray(value)) settings[key] = value.filter((item) => typeof item === "string");
    } else if (typeof value === "boolean") {
      settings[key] = value;
    }
  }
  return settings;
}

export async function loadSettings(): Promise<Settings> {
  return normalize(await chrome.storage.sync.get(Object.keys(DEFAULTS)));
}
