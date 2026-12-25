import type { HideSetting, SettingKey } from "./settings";

/** What each search engine module describes. All its selectors live in that one module. */
export interface Engine {
  /** Also the key of its switch in the settings. */
  id: SettingKey;
  hosts: readonly string[];
  /** Pages to leave alone, such as the engine's own AI chat. */
  ignores?: (url: URL) => boolean;
  /** Elements to hide, grouped by setting. Plain CSS, so they never flash. */
  hide: Record<HideSetting, readonly string[]>;
  /** Blocks to hide once everything inside them is hidden. CSS cannot express that. */
  groups?: readonly Group[];
  /** How to read the results, for the list of blocked domains. */
  results: {
    /** One result, with everything that should go away with it. */
    item: string;
    /** The text or link that says where a result goes. */
    host: (item: Element) => string | undefined;
  };
}

export interface Group {
  setting: HideSetting;
  block: string;
  /** The parts of the block. When all of them match `hide[setting]`, the block goes too. */
  part: string;
}
