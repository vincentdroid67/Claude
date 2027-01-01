import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "./styles.css";
import App from "./App";
import { listenForTouch } from "./glass";

// Ask the browser to keep the data for good. The app also works when it says no.
void navigator.storage?.persist?.().catch(() => false);
listenForTouch();
// A phone keeps the app open for days. Look for a new version whenever it comes back into view.
// public/update.js then reloads the page.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  void navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => undefined); // offline: next time
});
// The new version asks before it reloads the page: not while a number is being typed or saving fails.
navigator.serviceWorker?.addEventListener("message", (e) => e.ports[0]?.postMessage(document.querySelector(".notice.bad, .number, [data-busy]") !== null));
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
