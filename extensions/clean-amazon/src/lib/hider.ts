import { HIDE } from "./selectors";
import { isActive, type HideSetting, type Settings } from "./settings";
import { attributeFor, injectStylesheet, REVIEW } from "./stylesheet";

const KEYS = Object.keys(HIDE) as HideSetting[];

/** Turns the hiding rules on and off, and counts what they hide. */
export class Hider {
  private readonly style = injectStylesheet();
  private settings?: Settings;

  apply(settings: Settings): void {
    this.settings = settings;
    const root = document.documentElement;
    for (const key of KEYS) root.toggleAttribute(attributeFor(key), isActive(settings, key));
    root.toggleAttribute(REVIEW, settings.reviewMode);
  }

  /** Blocks that would be visible on this page without the extension. */
  count(): number {
    const { settings } = this;
    if (!settings) return 0;
    const selector = KEYS.filter((key) => isActive(settings, key))
      .flatMap((key) => HIDE[key])
      .join(",");
    if (!selector) return 0;
    // Nothing is painted in between, so the page does not flicker.
    this.style.disabled = true;
    const visible = [...document.querySelectorAll<HTMLElement>(selector)].filter(
      (element) => !element.parentElement?.closest(selector) && element.offsetHeight > 1,
    );
    this.style.disabled = false;
    return visible.length;
  }
}
