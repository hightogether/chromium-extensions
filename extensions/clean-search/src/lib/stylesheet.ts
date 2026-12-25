import type { Engine } from "./engine";
import type { HideSetting } from "./settings";

/** Set by hider.ts on what only JavaScript can decide to hide. */
export const MARK = "data-cs-mark";
export const REVIEW = "data-cs-review";

/** Attribute set on <html> while a setting is active: hideAds -> data-cs-hide-ads. */
export function attributeFor(key: HideSetting): string {
  return `data-cs-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

/** One rule per selector, so a selector Chrome cannot parse never disables the others. */
function buildCss(engine: Engine): string {
  const targets: [string, string][] = (Object.keys(engine.hide) as HideSetting[]).flatMap((key) =>
    engine.hide[key].map((selector) => [`html[${attributeFor(key)}]`, selector]),
  );
  targets.push(["html", `[${MARK}]`]);

  const hide = targets.map(([scope, selector]) => `${scope}:not([${REVIEW}]) ${selector} { display: none !important; }`);
  const review = targets.map(
    ([scope, selector]) =>
      `${scope}[${REVIEW}] ${selector} { opacity: 0.45 !important; outline: 2px dashed #e5484d !important; outline-offset: -2px; }`,
  );
  return [...hide, ...review].join("\n");
}

/** Runs at document_start, before the page has a <head>, so nothing hidden ever paints. */
export function injectStylesheet(engine: Engine): HTMLStyleElement {
  const style = document.createElement("style");
  style.id = "cs-hide";
  style.textContent = buildCss(engine);
  document.documentElement.append(style);
  return style;
}
