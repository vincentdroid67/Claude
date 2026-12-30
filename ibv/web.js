'use strict';
/* Nur für die Web-App: Vorlesen über das Gerät, Offline-Speicher, Daten behalten.
   app.js bleibt dieselbe Datei wie im Artifact. Dort stellt Claude „claude.use“ bereit, hier diese Datei. */
{
  /* Vorlesen mit der Stimme des Geräts. Geht auch ohne Internet. */
  const vorleser = () => {
    const s = globalThis.speechSynthesis; if (!s) return null;
    let melden = () => {}, lauf = [];
    const fertig = l => { if (lauf === l) { lauf = []; melden({ state: 'idle' }); } };
    return {
      onState: f => { melden = f; },
      speak: async (teile, { rate = 1 } = {}) => {
        const l = teile.map(({ text }) => Object.assign(new SpeechSynthesisUtterance(text), { lang: 'de-DE', rate }));
        if (!l.length) return;
        s.cancel(); lauf = l; l[l.length - 1].onend = () => fertig(l); l.forEach(u => { u.onerror = () => fertig(l); });
        melden({ state: 'speaking' }); l.forEach(u => s.speak(u));
      },
      stop: () => { const l = lauf; s.cancel(); fertig(l); },
    };
  };
  if (!globalThis.claude) globalThis.claude = { ohneKi: true, use: async n => n === 'tts' ? vorleser() : null };

  /* Beides ist ein Extra: Ohne läuft der Trainer trotzdem, nur eben nicht offline. */
  if (navigator.serviceWorker) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline-Speicher fehlt:', e));
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
