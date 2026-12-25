import { createContext, useContext, useEffect, useState } from "react";
import type { Settings } from "./lib/types";
import { DEFAULT_SETTINGS } from "./lib/types";
import { persistRequestDone } from "./db";

/** Tiny hash router: "#/words" -> "/words". Works on any static host. */
export function useRoute(): string {
  const read = () => window.location.hash.replace(/^#/, "") || "/";
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

/**
 * Changes every time the app comes back to the screen. iPhone/iPad keep the app open for days,
 * so queries about "today" use it as a dependency to be fresh the next morning.
 */
export function useWakeTick(): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const onChange = () => {
      if (document.visibilityState === "visible") setTick((t) => t + 1);
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return tick;
}

/**
 * Does the browser protect our data from being deleted? null = still checking or the browser cannot tell.
 * Waits for the request made at the start, and checks again when the app comes back to the screen.
 */
export function usePersisted(): boolean | null {
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const wake = useWakeTick();
  useEffect(() => {
    let active = true;
    persistRequestDone()
      .then(() => navigator.storage?.persisted?.() ?? null)
      .then((p) => active && setPersisted(p))
      .catch(() => active && setPersisted(null));
    return () => {
      active = false;
    };
  }, [wake]);
  return persisted;
}

export function navigate(path: string) {
  window.location.hash = path;
}

export const SettingsContext = createContext<Settings>(DEFAULT_SETTINGS);

export function useSettings(): Settings {
  return useContext(SettingsContext);
}
