import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { requestPersistentStorage } from "./db";
import { loadKeptList, unlockAudioOnFirstTap } from "./recordings";
import { registerSW } from "virtual:pwa-register";

// Keep data safe: ask the browser to never delete our database.
void requestPersistentStorage();

// Real recordings: iPhone/iPad play sound only after a tap. The first tap unlocks it.
unlockAudioOnFirstTap();
void loadKeptList(); // which recordings are on the device (they play without waiting)

// Updates: the service worker loads a new version by itself ("autoUpdate").
// Then the page reloads to show it, but never in the middle of a quiz
// (every answer is saved anyway, but a jump back would be confusing).
// Also not while something is typed but not saved yet (new word, verb forms, pasted list).
const typedFields = "input:not([type]), input[type=text], input[type=search], textarea";
const busy = () =>
  document.querySelector("[data-screen]") !== null ||
  [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(typedFields)].some((el) => !el.readOnly && el.value.trim() !== "");
let reloadWhenFree = false;
function reloadIfFree() {
  if (busy()) reloadWhenFree = true;
  else window.location.reload();
}
window.addEventListener("hashchange", () => {
  if (reloadWhenFree) setTimeout(reloadIfFree, 200); // after the next page has rendered
});
registerSW({
  immediate: true,
  onNeedReload: reloadIfFree,
  onRegisteredSW(_url, registration) {
    // iPhone/iPad keep the app open in the background for days: look for updates when it comes back.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void registration?.update();
    });
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
