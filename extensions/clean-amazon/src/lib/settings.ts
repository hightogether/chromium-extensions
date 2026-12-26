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
  { key: "hideSponsoredProducts", group: "Hide", label: "Sponsored products", hint: "In search and categories", default: true },
  { key: "hideSponsoredBrands", group: "Hide", label: "Sponsored brands", hint: "Banners, carousels and videos", default: true },
  { key: "hideSponsoredBlocks", group: "Hide", label: "Ads around a product", hint: "In product pages and the cart", default: true },
  { key: "hideAi", group: "Hide", label: "AI assistant and summaries", hint: "Customer reviews stay", default: true },
  { key: "hideRecommendations", group: "Hide", label: "Recommendations", hint: "Bought together, history…", default: false },
  { key: "hidePromos", group: "Hide", label: "Prime, card and credit offers", hint: "Delivery details stay", default: false },
  { key: "hideHomeFeed", group: "Extras", label: "Simple home page", hint: "Only the header and its search box", default: false },
  { key: "cleanLinks", group: "Extras", label: "Clean product links", hint: "Without tracking", default: false },
  { key: "reviewMode", group: "Extras", label: "Review mode", hint: "Outline what would be hidden", default: false },
] as const satisfies readonly Setting[];

export type SettingKey = (typeof SETTINGS)[number]["key"];
/** Settings backed by a list of selectors in selectors.ts. */
export type HideSetting = Extract<SettingKey, `hide${string}`>;
export type Switches = Record<SettingKey | "enabled", boolean>;

export interface Settings extends Switches {
  /** Products whose title starts with one of these are hidden. */
  blockedBrands: string[];
}

export const DEFAULTS = {
  ...Object.fromEntries([["enabled", true], ...SETTINGS.map((setting) => [setting.key, setting.default])]),
  blockedBrands: [],
} as unknown as Settings;

/** Keeps only known values of the right type and fills the gaps with the defaults. */
export function normalize(stored: Record<string, unknown>): Settings {
  const settings = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS) as (keyof Settings)[]) {
    const value = stored[key];
    if (key === "blockedBrands") {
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

export function isActive(settings: Settings, key: SettingKey): boolean {
  return settings.enabled && settings[key];
}
