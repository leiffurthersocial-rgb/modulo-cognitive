/**
 * A press acts on pointerdown, and the browser follows it with a click once the
 * finger lifts. If the press ended the run, that click would land on whatever
 * the next screen shows there. This discards the click that belongs to the
 * current press and nothing after it.
 */
export function swallowClick() {
  const discard = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    stop();
  };
  const lifted = () => setTimeout(stop, 500);
  const stop = () => {
    window.removeEventListener("click", discard, true);
    window.removeEventListener("pointerup", lifted, true);
    window.removeEventListener("pointerdown", stop, true);
  };
  window.addEventListener("click", discard, true);
  window.addEventListener("pointerup", lifted, true);
  window.addEventListener("pointerdown", stop, true);
}
