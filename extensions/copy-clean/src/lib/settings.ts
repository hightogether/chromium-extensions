import { FORMATS, type Format } from "./format";

export interface Settings {
  /** What the keyboard shortcut copies. */
  preferredFormat: Format;
  /** Removed on every site, on top of the known trackers. */
  extraParams: string[];
}

export const DEFAULTS: Settings = { preferredFormat: "link", extraParams: [] };

/** Keeps only known values of the right type and fills the gaps with the defaults. */
export function normalize(stored: Record<string, unknown>): Settings {
  const format = FORMATS.find(({ key }) => key === stored.preferredFormat);
  const params = stored.extraParams;
  return {
    preferredFormat: format?.key ?? DEFAULTS.preferredFormat,
    extraParams: Array.isArray(params) ? params.filter((item) => typeof item === "string") : DEFAULTS.extraParams,
  };
}

export async function loadSettings(): Promise<Settings> {
  return normalize(await chrome.storage.sync.get(Object.keys(DEFAULTS)));
}
