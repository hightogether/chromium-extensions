import { isBlocked } from "./domains";
import type { Engine } from "./engine";
import type { HideSetting, Settings } from "./settings";
import { attributeFor, injectStylesheet, MARK, REVIEW } from "./stylesheet";

/** At most one pass per interval, however busy the page is. */
const INTERVAL_MS = 150;

/** Applies the settings to the page: CSS for almost everything, marks for the rest. */
export class Hider {
  private readonly style: HTMLStyleElement;
  private readonly observer = new MutationObserver(() => this.schedule());
  private settings?: Settings;
  private marked = new Set<Element>();
  private waiting = false;
  private lastPass = 0;
  /** Called after each pass while someone is interested, that is, while the popup is open. */
  onPass?: () => void;

  constructor(private readonly engine: Engine) {
    this.style = injectStylesheet(engine);
  }

  apply(settings: Settings): void {
    this.settings = settings;
    const root = document.documentElement;
    for (const key of Object.keys(this.engine.hide) as HideSetting[]) {
      root.toggleAttribute(attributeFor(key), this.isActive(key));
    }
    root.toggleAttribute(REVIEW, settings.reviewMode);
    this.refresh();
  }

  /** Call it when `onPass` changes too: the page is only observed if there is a reason to. */
  refresh(): void {
    const hasGroups = this.engine.groups?.some(({ setting }) => this.isActive(setting)) ?? false;
    this.observer.disconnect();
    if (hasGroups || this.blockedDomains().length > 0 || this.onPass) {
      this.observer.observe(document.documentElement, { childList: true, subtree: true });
    }
    this.pass();
  }

  /** Blocks that would be visible on this page without the extension. */
  count(): number {
    const selectors = (Object.keys(this.engine.hide) as HideSetting[])
      .filter((key) => this.isActive(key))
      .flatMap((key) => this.engine.hide[key]);
    const selector = [...selectors, `[${MARK}]`].join(",");
    // Nothing is painted in between, so the page does not flicker.
    this.style.disabled = true;
    const visible = [...document.querySelectorAll<HTMLElement>(selector)].filter(
      (element) => !element.parentElement?.closest(selector) && element.offsetHeight > 1,
    );
    this.style.disabled = false;
    return visible.length;
  }

  private isEngineOn(): boolean {
    return Boolean(this.settings?.enabled && this.settings[this.engine.id]);
  }

  private isActive(key: HideSetting): boolean {
    return this.isEngineOn() && this.settings![key];
  }

  private blockedDomains(): readonly string[] {
    return this.isEngineOn() ? this.settings!.blockedDomains : [];
  }

  private schedule(): void {
    if (this.waiting) return;
    const delay = this.lastPass + INTERVAL_MS - performance.now();
    if (delay <= 0) {
      // Still inside the observer callback, so this happens before the change is painted.
      this.pass();
      return;
    }
    this.waiting = true;
    setTimeout(() => {
      this.waiting = false;
      this.pass();
    }, delay);
  }

  private pass(): void {
    const next = new Set([...this.findEmptyBlocks(), ...this.findBlockedResults()]);
    for (const element of this.marked) if (!next.has(element)) element.removeAttribute(MARK);
    for (const element of next) element.setAttribute(MARK, "");
    this.marked = next;
    this.lastPass = performance.now();
    this.onPass?.();
  }

  private findEmptyBlocks(): Element[] {
    return (this.engine.groups ?? [])
      .filter(({ setting }) => this.isActive(setting))
      .flatMap(({ setting, block, part }) => {
        const hidden = this.engine.hide[setting].join(",");
        return [...document.querySelectorAll(block)].filter((element) => {
          const parts = [...element.querySelectorAll(part)];
          return parts.length > 0 && parts.every((item) => item.closest(hidden));
        });
      });
  }

  private findBlockedResults(): Element[] {
    const blocked = this.blockedDomains();
    if (blocked.length === 0) return [];
    const { item, host } = this.engine.results;
    return [...document.querySelectorAll(item)].filter((element) => {
      const name = host(element);
      return name !== undefined && isBlocked(name, blocked);
    });
  }
}
