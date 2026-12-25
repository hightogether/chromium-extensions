import { HOOKS } from "../lib/selectors";

/** Remembers that the switch was turned off here, to put it back when the setting is off. */
const MARK = "ytm-autoplay-stopped";
/** The switch reports its new state late, so a second click too soon would undo the first. */
const SETTLE_MS = 1500;

let wanted = false;
let settling = false;

function check(): void {
  if (settling) return;
  const button = document.querySelector<HTMLElement>(HOOKS.autoplaySwitch);
  if (!button) return;

  const isOn = button.querySelector(HOOKS.autoplayState)?.getAttribute("aria-checked") === "true";
  const stoppedHere = localStorage.getItem(MARK) !== null;

  if (wanted && isOn) {
    localStorage.setItem(MARK, "1");
  } else if (!wanted && stoppedHere) {
    localStorage.removeItem(MARK);
    if (isOn) return;
  } else {
    return;
  }

  button.click();
  settling = true;
  setTimeout(() => {
    settling = false;
    check();
  }, SETTLE_MS);
}

/** Uses YouTube's own autoplay switch, so playlists keep advancing as usual. */
export function syncAutoplay(stop: boolean): void {
  wanted = stop;
  check();
}
