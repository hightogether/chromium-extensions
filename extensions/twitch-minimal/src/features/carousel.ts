import { HOOKS } from "../lib/selectors";

let stopped = false;

function pauseHidden(event: Event): void {
  const { target } = event;
  if (stopped && target instanceof HTMLVideoElement && target.closest(HOOKS.carousel)) target.pause();
}

// Media events do not bubble, so listen while they go down.
document.addEventListener("play", pauseHidden, true);
document.addEventListener("playing", pauseHidden, true);

/** Keeps the video of the hidden home carousel from playing. */
export function syncCarousel(stop: boolean): void {
  stopped = stop;
  // It may already be playing when the setting is turned on.
  if (stop) document.querySelector<HTMLVideoElement>(`${HOOKS.carousel} video`)?.pause();
}
