interface Setting {
  key: string;
  group: string;
  label: string;
  /** Only when the label alone does not say what changes. */
  hint?: string;
  default: boolean;
}

/** Every setting the popup shows, in order. Add one here and it gets a switch and an attribute. */
export const SETTINGS = [
  { key: "hideShorts", group: "Browsing", label: "Hide Shorts", default: true },
  { key: "hidePromos", group: "Browsing", label: "Hide filler", hint: "News, games, surveys, posts, shops", default: true },
  { key: "stopPreviews", group: "Browsing", label: "Stop previews on hover", default: true },
  { key: "hideHomeFeed", group: "Browsing", label: "Hide home recommendations", default: false },
  { key: "hideNotificationCount", group: "Browsing", label: "Hide notification count", default: false },
  { key: "stopAutoplay", group: "Watching", label: "Stop autoplay", default: true },
  { key: "hideEndSuggestions", group: "Watching", label: "Hide end suggestions", default: true },
  { key: "hideSecondaryButtons", group: "Watching", label: "Hide extra buttons", hint: "Thanks, Clip, Join, Download", default: true },
  { key: "hideRelated", group: "Watching", label: "Hide related videos", default: false },
  { key: "hideComments", group: "Watching", label: "Hide comments", default: false },
  { key: "cleanStyle", group: "Appearance", label: "Monochrome style", default: true },
] as const satisfies readonly Setting[];

export type SettingKey = (typeof SETTINGS)[number]["key"];
export type Settings = Record<SettingKey | "enabled", boolean>;

export const DEFAULTS = Object.fromEntries([
  ["enabled", true],
  ...SETTINGS.map((setting) => [setting.key, setting.default]),
]) as Settings;

/** Keeps only known boolean values and fills the gaps with the defaults. */
export function normalize(stored: Record<string, unknown>): Settings {
  const settings = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS) as (keyof Settings)[]) {
    const value = stored[key];
    if (typeof value === "boolean") settings[key] = value;
  }
  return settings;
}

export async function loadSettings(): Promise<Settings> {
  return normalize(await chrome.storage.sync.get(Object.keys(DEFAULTS)));
}

export function isActive(settings: Settings, key: SettingKey): boolean {
  return settings.enabled && settings[key];
}

/** Attribute set on <html> while a setting is active: hideShorts -> data-ytm-hide-shorts. */
export function attributeFor(key: SettingKey): string {
  return `data-ytm-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}
