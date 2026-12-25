/** Every setting the popup shows, in order. Add one here and it gets a switch and an attribute. */
export const SETTINGS = [
  { key: "hideShorts", group: "Hide", label: "Shorts", default: true },
  { key: "hidePromos", group: "Hide", label: "Promotions and filler", default: true },
  { key: "hideEndSuggestions", group: "Hide", label: "End-of-video suggestions", default: true },
  { key: "hideSecondaryButtons", group: "Hide", label: "Extra video buttons", default: true },
  { key: "hideHomeFeed", group: "Hide", label: "Home recommendations", default: false },
  { key: "hideRelated", group: "Hide", label: "Related videos", default: false },
  { key: "hideComments", group: "Hide", label: "Comments", default: false },
  { key: "hideNotificationCount", group: "Hide", label: "Notification count", default: false },
  { key: "stopAutoplay", group: "Behavior", label: "Stop autoplay", default: true },
  { key: "stopPreviews", group: "Behavior", label: "Stop hover previews", default: true },
  { key: "cleanStyle", group: "Behavior", label: "Minimal style", default: true },
] as const;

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
