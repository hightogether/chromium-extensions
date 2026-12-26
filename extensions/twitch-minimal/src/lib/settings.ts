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
  { key: "hideRecommended", group: "Browsing", label: "Hide recommended channels", hint: "In the side menu. Followed ones stay", default: true },
  { key: "hideCarousel", group: "Browsing", label: "Hide home carousel", default: true },
  { key: "hidePromos", group: "Browsing", label: "Hide filler", hint: "Prime, banners, offers, ads, goals", default: true },
  { key: "hideHomeFeed", group: "Browsing", label: "Hide home recommendations", default: false },
  { key: "hideViewerCount", group: "Browsing", label: "Hide viewer counts", default: false },
  { key: "stopAutoplay", group: "Watching", label: "Stop autoplay", hint: "And suggestions after a recording", default: true },
  { key: "hideSecondaryButtons", group: "Watching", label: "Hide extra buttons", hint: "Gift a sub, Bits", default: true },
  { key: "hideAbout", group: "Watching", label: "Hide About and panels", default: false },
  { key: "hideChatExtras", group: "Chat", label: "Hide chat extras", hint: "Top gifters, Drops, goals, hype trains", default: true },
  { key: "easierChat", group: "Chat", label: "Easier chat", hint: "Two shades, floats in theater mode", default: true },
  { key: "hideChat", group: "Chat", label: "Hide chat", default: false },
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

/** Attribute set on <html> while a setting is active: hideChat -> data-twm-hide-chat. */
export function attributeFor(key: SettingKey): string {
  return `data-twm-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}
