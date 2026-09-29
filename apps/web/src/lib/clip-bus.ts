/**
 * One clip at a time. Starting a video announces itself; every other player
 * on the page hears it and goes back to its cover, which unmounts its iframe
 * and so stops it — no player API needed.
 */
const EVENT = "odyssey:clip-play";

export function announcePlay(id: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: id }));
}

/** Calls `stop` whenever a different clip starts. Returns the unsubscribe. */
export function onOtherPlay(id: string, stop: () => void) {
  const listener = (event: Event) => {
    if ((event as CustomEvent<string>).detail !== id) stop();
  };
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
