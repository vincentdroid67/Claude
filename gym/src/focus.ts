/**
 * Moves the focus to the page title, once the new screen is drawn. Needed when the tapped button
 * disappears: otherwise VoiceOver starts again at the top of the page.
 */
export function focusTitle() {
  requestAnimationFrame(() => document.querySelector("h1")?.focus({ preventScroll: true }));
}
