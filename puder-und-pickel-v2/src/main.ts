import './styles.css';
import { Game } from './ui/game';
import { setHairTest } from './game/spots';
import { hairHides } from './render/hairtest';

// pimples never sit under a fringe
setHairTest(hairHides);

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

function start(data: unknown): void {
  const root = document.getElementById('root');
  if (!root) return;
  const g = (game = new Game(root, { restore: data, embedded }));
  hot?.snapshot(() => g.snapshot());
  // Handle for automated checks during development only.
  if (import.meta.env.DEV) (window as unknown as { __game: unknown }).__game = game;
}

if (hot?.ready) hot.ready(start);
else start(hot?.data ?? {});

// Pinch-zoom on the page itself would fight the game's own gestures.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

// Offline support when installed as an app, and new versions come by themselves.
// Not possible (and not needed) inside a preview frame.
if (import.meta.env.PROD && !embedded && 'serviceWorker' in navigator) {
  import('virtual:pwa-register')
    .then(({ registerSW }) =>
      registerSW({
        immediate: true,
        onNeedReload: () => game?.renew(),
        // the app may stay open for days: look for a new version whenever someone comes back
        onRegisteredSW: (_url, worker) => document.addEventListener('visibilitychange', () => document.hidden || worker?.update().catch(() => undefined)),
      }),
    )
    .catch(() => undefined);
}
