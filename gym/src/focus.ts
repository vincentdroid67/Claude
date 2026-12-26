/**
 * Moves the focus to the page title, once the new screen is drawn. Needed when the tapped button
 * disappears: otherwise VoiceOver starts again at the top of the page.
 */
export function focusTitle() {
  requestAnimationFrame(() => document.querySelector("h1")?.focus({ preventScroll: true }));
}

/** iPhones can keep a number field active while another button is tapped. Leave it first, so its number counts. */
export function leaveField(next?: EventTarget) {
  const field = document.activeElement;
  if (field instanceof HTMLInputElement && field !== next) field.blur();
}
