import './styles.css';
import { language, loadTexts } from './i18n';
import type { Game } from './ui/game';
import { openFront } from './ui/front';

/** Hosts such as claude.ai show the game inside a sandboxed frame. */
const embedded = (() => {
  try {
    return window.top !== window.self;
  } catch {
    return true;
  }
})();

// Preview hosts can reload the page with a new version: hand our progress across that reload.
type Hot = { snapshot(fn: () => unknown): void; ready(fn: (data: unknown) => void): void; data?: unknown };
const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;

let game: Game | undefined;

// the title page first: it is small and stands there at once
const front = openFront(document.getElementById('root')!);

/** Then the game itself. The title page remembers what was tapped until now. */
async function start(data: unknown): Promise<void> {
  try {
    // the host of a preview may bring a save in another language
    const texts = loadTexts(embedded ? 'en' : language());
    const { Game } = await import('./play');
    await texts;
    const g = (game = new Game(front, { restore: data, embedded }));
    hot?.snapshot(() => g.snapshot());
    // Handle for automated checks during development only.
    if (import.meta.env.DEV) (window as unknown as { __game: unknown }).__game = game;
  } catch (error) {
    console.error(error);
    front.failed();
    return;
  }
  // without it the game still runs
  await rest().catch(() => undefined);
}

/** What nobody waits for: the other language, playing offline, and new versions. */
async function rest(): Promise<void> {
  // all parts of this version are here before a newer one may come and tidy the old ones away
  await loadTexts('en').catch(() => undefined);
  // Not possible (and not needed) inside a preview frame.
  if (!import.meta.env.PROD || embedded || !('serviceWorker' in navigator)) return;
  const { registerSW } = await import('virtual:pwa-register');
  registerSW({
    immediate: true,
    onNeedReload: () => game?.renew(),
    // the app may stay open for days: look for a new version whenever someone comes back
    onRegisteredSW: (_url, worker) => document.addEventListener('visibilitychange', () => document.hidden || worker?.update().catch(() => undefined)),
  });
}

if (hot?.ready) hot.ready((data) => void start(data));
else void start(hot?.data ?? {});

// Pinch-zoom on the page itself would fight the game's own gestures.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
