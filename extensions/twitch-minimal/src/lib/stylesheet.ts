import { APPEARED, RULES } from "./selectors";
import { attributeFor, type SettingKey } from "./settings";

/** One rule per selector, so a selector Chrome cannot parse never disables the others. */
function buildCss(): string {
  const rules = (Object.keys(RULES) as SettingKey[]).flatMap((key) => {
    const scope = `html[${attributeFor(key)}]`;
    const { hide = [], css = "" } = RULES[key] ?? {};
    return [
      ...hide.map((selector) => `${scope} ${selector} { display: none !important; }`),
      css.replaceAll("&", scope),
    ];
  });
  return [`@keyframes ${APPEARED} { from { opacity: 0; } }`, ...rules].join("\n");
}

/** Runs at document_start, before the page has a <head>, so nothing hidden ever paints. */
export function injectStylesheet(): void {
  const style = document.createElement("style");
  style.id = "twm-hide";
  style.textContent = buildCss();
  document.documentElement.append(style);
}
