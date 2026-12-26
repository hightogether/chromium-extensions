import { APPEARED, HOOKS } from "../lib/selectors";

const STRIPE = "data-twm-stripe";

/**
 * Each message keeps the shade it got on arrival. With `:nth-child()` every message would swap
 * shades whenever Twitch removes the oldest one.
 */
export function watchStripes(): void {
  document.addEventListener("animationstart", ({ animationName, target }) => {
    if (animationName !== APPEARED || !(target instanceof Element) || !target.matches(HOOKS.chatMessage)) return;
    const neighbor = [target.previousElementSibling, target.nextElementSibling].find((row) => row?.hasAttribute(STRIPE));
    target.setAttribute(STRIPE, neighbor?.getAttribute(STRIPE) === "odd" ? "even" : "odd");
  });
}
