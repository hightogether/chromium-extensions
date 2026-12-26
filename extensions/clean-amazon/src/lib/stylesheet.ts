import { HIDE } from "./selectors";
import type { HideSetting } from "./settings";

/** Set by hider.ts on what only JavaScript can decide to hide. */
export const MARK = "data-ca-mark";
export const REVIEW = "data-ca-review";

/** Attribute set on <html> while a setting is active: hideAi -> data-ca-hide-ai. */
export function attributeFor(key: HideSetting): string {
  return `data-ca-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

/** One rule per selector, so a selector Chrome cannot parse never disables the others. */
function buildCss(): string {
  const targets: [string, string][] = (Object.keys(HIDE) as HideSetting[]).flatMap((key) =>
    HIDE[key].map((selector) => [`html[${attributeFor(key)}]`, selector]),
  );
  targets.push(["html", `[${MARK}]`]);

  return targets
    .flatMap(([scope, selector]) => [
      `${scope}:not([${REVIEW}]) ${selector} { display: none !important; }`,
      `${scope}[${REVIEW}] ${selector} { opacity: 0.45 !important; outline: 2px dashed #e5484d !important; outline-offset: -2px; }`,
    ])
    .join("\n");
}

/** Runs at document_start, before the page has a <head>, so nothing hidden ever paints. */
export function injectStylesheet(): HTMLStyleElement {
  const style = document.createElement("style");
  style.id = "ca-hide";
  style.textContent = buildCss();
  document.documentElement.append(style);
  return style;
}
