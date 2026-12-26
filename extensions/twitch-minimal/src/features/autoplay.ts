import { APPEARED, HOOKS } from "../lib/selectors";

/** Pressing the button right after it shows up does nothing, so wait and try again. */
const RETRY_MS = 700;

let stopped = false;
let timer: number | undefined;

/** Presses the button that cancels the 20 second countdown, until the countdown is gone. */
function cancel(): void {
  clearTimeout(timer);
  if (!stopped || !document.querySelector(HOOKS.vodEnded)) return;
  document.querySelector<HTMLElement>(HOOKS.vodEndedButton)?.click();
  timer = window.setTimeout(cancel, RETRY_MS);
}

document.addEventListener("animationstart", (event) => {
  if (event.animationName === APPEARED && event.target instanceof Element && event.target.matches(HOOKS.vodEnded)) {
    cancel();
  }
});

/** Stays on the recording that has just ended, instead of opening the next one. */
export function syncAutoplay(stop: boolean): void {
  stopped = stop;
  cancel();
}
