// Runs inside the service worker (see workbox.importScripts in vite.config.ts).
// Without this, a phone shows the stored old app after an update and the new one only at the second start.
// So the new version reloads every open window as soon as it has taken over. Nothing gets lost: each tap is saved at once.
let isUpdate = false;
self.addEventListener("install", () => { isUpdate = Boolean(self.registration.active); });

/** A window may answer "busy" (src/main.tsx). It then gets the new version at the next start. */
const isBusy = (window) => new Promise((answer) => {
  const channel = new MessageChannel();
  channel.port1.onmessage = (e) => answer(e.data === true);
  setTimeout(answer, 1000, false); // versions before this one do not answer
  window.postMessage("busy?", [channel.port2]);
});
const reload = async (window) => { if (!(await isBusy(window))) await window.navigate(window.url); };

self.addEventListener("activate", (event) => {
  if (!isUpdate) return;
  event.waitUntil(
    self.clients.claim()
      .then(() => self.clients.matchAll({ type: "window" }))
      // Not awaited: the page can only load once this event is over.
      .then((windows) => { for (const w of windows) reload(w).catch(() => {}); }),
  );
});
