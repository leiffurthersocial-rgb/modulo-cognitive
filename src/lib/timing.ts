/**
 * The moment an input happened, on the performance.now() clock.
 *
 * event.timeStamp is set when the browser receives the input, so it isn't
 * inflated by a busy main thread the way calling performance.now() in the
 * handler would be. If a browser reports something impossible (zero, or a time
 * in the future such as a Unix epoch value), fall back to now.
 */
export function eventTime(event: Pick<Event, "timeStamp">, now = performance.now()): number {
  const t = event.timeStamp;
  return t > 0 && t <= now + 1 ? t : now;
}

/**
 * Runs `onFrame` once per display frame until stopped. The timestamp is the
 * frame's own; anything drawn in the callback is painted in that same frame, so
 * it is the stimulus onset.
 */
export function startFrameLoop(onFrame: (frameTime: number) => void): () => void {
  let id = requestAnimationFrame(function tick(frameTime) {
    id = requestAnimationFrame(tick);
    onFrame(frameTime);
  });
  return () => cancelAnimationFrame(id);
}
