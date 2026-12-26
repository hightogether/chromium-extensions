import { HIDE } from "./selectors";
import type { HideSetting } from "./settings";

export const REVIEW = "data-ca-review";

/** Attribute set on <html> while a setting is active: hideAi -> data-ca-hide-ai. */
export function attributeFor(key: HideSetting): string {
  return `data-ca-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

/** One rule per selector, so a selector Chrome cannot parse never disables the others. */
function buildCss(): string {
  return (Object.keys(HIDE) as HideSetting[])
    .flatMap((key) =>
      HIDE[key].flatMap((selector) => [
        `html[${attributeFor(key)}]:not([${REVIEW}]) ${selector} { display: none !important; }`,
        `html[${attributeFor(key)}][${REVIEW}] ${selector} { opacity: 0.45 !important; outline: 2px dashed #e5484d !important; outline-offset: -2px; }`,
      ]),
    )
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
