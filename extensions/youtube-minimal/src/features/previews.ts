import { HOOKS } from "../lib/selectors";

let stopped = false;

/**
 * Hides the "mouse is over this video" event from YouTube, so previews are never requested.
 * `:hover` styles and the buttons on the thumbnail keep working.
 */
function blockTrigger(event: Event): void {
  if (stopped && event.target instanceof Element && event.target.matches(HOOKS.previewTrigger)) {
    event.stopImmediatePropagation();
  }
}

/** Safety net for previews started some other way. The stylesheet already hides them. */
function pausePreview(event: Event): void {
  const { target } = event;
  if (stopped && target instanceof HTMLVideoElement && target.closest(HOOKS.previewPlayer)) target.pause();
}

// Registered at document_start, so they run before YouTube's own listeners.
window.addEventListener("mouseenter", blockTrigger, true);
window.addEventListener("play", pausePreview, true);

export function syncPreviews(stop: boolean): void {
  stopped = stop;
  // One may already be playing when the setting is turned on.
  if (stop) document.querySelector<HTMLVideoElement>(`${HOOKS.previewPlayer} video`)?.pause();
}
