import { HOOKS } from "../lib/selectors";

/** Remembers that the switch was turned off here, to put it back when the setting is off. */
const MARK = "ytm-autoplay-stopped";
/** The switch reports its new state late, so a second click too soon would undo the first. */
const SETTLE_MS = 1500;

let wanted = false;
let settling = false;
/** The video for which the user turned the switch on by hand. Their choice lasts until the next one. */
let allowedVideo: string | null | undefined;

const currentVideo = () => new URLSearchParams(location.search).get("v");

// Only real clicks count: the ones made below are not trusted.
window.addEventListener(
  "click",
  ({ isTrusted, target }) => {
    if (isTrusted && target instanceof Element && target.closest(HOOKS.autoplaySwitch)) allowedVideo = currentVideo();
  },
  true,
);

function check(): void {
  if (settling) return;
  const button = document.querySelector<HTMLElement>(HOOKS.autoplaySwitch);
  if (!button) return;

  const isOn = button.querySelector(HOOKS.autoplayState)?.getAttribute("aria-checked") === "true";
  const stoppedHere = localStorage.getItem(MARK) !== null;

  if (wanted && isOn && allowedVideo !== currentVideo()) {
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
  // Turning the setting on again is a newer choice than the click.
  if (stop && !wanted) allowedVideo = undefined;
  wanted = stop;
  check();
}
