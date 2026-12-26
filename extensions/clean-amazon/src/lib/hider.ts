import { startsWithBrand } from "./brands";
import { HIDE, PRODUCTS } from "./selectors";
import { isActive, type HideSetting, type Settings } from "./settings";
import { attributeFor, injectStylesheet, MARK, REVIEW } from "./stylesheet";

const KEYS = Object.keys(HIDE) as HideSetting[];

/** Applies the settings to the page: CSS for almost everything, marks for the blocked brands. */
export class Hider {
  private readonly style = injectStylesheet();
  private readonly observer = new MutationObserver(() => this.schedule());
  private settings?: Settings;
  private marked = new Set<Element>();
  private waiting = false;
  /** Called after each pass while someone is interested, that is, while the popup is open. */
  onPass?: () => void;

  apply(settings: Settings): void {
    this.settings = settings;
    const root = document.documentElement;
    for (const key of KEYS) root.toggleAttribute(attributeFor(key), isActive(settings, key));
    root.toggleAttribute(REVIEW, settings.reviewMode);
    this.refresh();
  }

  /** Call it when `onPass` changes too: the page is only observed if there is a reason to. */
  refresh(): void {
    this.observer.disconnect();
    if (this.blockedBrands().length > 0 || this.onPass) {
      this.observer.observe(document.documentElement, { childList: true, subtree: true });
    }
    this.pass();
  }

  /** Blocks that would be visible on this page without the extension. */
  count(): number {
    const { settings } = this;
    if (!settings) return 0;
    const selector = [...KEYS.filter((key) => isActive(settings, key)).flatMap((key) => HIDE[key]), `[${MARK}]`].join(",");
    // Nothing is painted in between, so the page does not flicker.
    this.style.disabled = true;
    const visible = [...document.querySelectorAll<HTMLElement>(selector)].filter(
      (element) => !element.parentElement?.closest(selector) && element.offsetHeight > 1,
    );
    this.style.disabled = false;
    return visible.length;
  }

  private blockedBrands(): readonly string[] {
    return this.settings?.enabled ? this.settings.blockedBrands : [];
  }

  /** At most one pass per frame, however busy the page is, and always before it is painted. */
  private schedule(): void {
    if (this.waiting) return;
    this.waiting = true;
    requestAnimationFrame(() => {
      this.waiting = false;
      this.pass();
    });
  }

  private pass(): void {
    const next = new Set(this.findBlockedProducts());
    for (const element of this.marked) if (!next.has(element)) element.removeAttribute(MARK);
    for (const element of next) element.setAttribute(MARK, "");
    this.marked = next;
    this.onPass?.();
  }

  private findBlockedProducts(): Element[] {
    const brands = this.blockedBrands();
    if (brands.length === 0) return [];
    return [...document.querySelectorAll(PRODUCTS.item)].filter((item) =>
      startsWithBrand(item.querySelector(PRODUCTS.title)?.textContent ?? "", brands),
    );
  }
}
