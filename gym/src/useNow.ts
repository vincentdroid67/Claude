import { useEffect, useState } from "react";

/** The time, renewed whenever the app comes back into view: a phone keeps it open for days, and "Heute" must not stay yesterday. */
export function useNow(): [number, () => void] {
  const [now, setNow] = useState(Date.now);
  const renew = () => setNow(Date.now());
  useEffect(() => {
    const look = () => { if (document.visibilityState === "visible") setNow(Date.now()); };
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, []);
  // also when it is open at midnight
  useEffect(() => {
    const d = new Date(now);
    const timer = setTimeout(renew, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - Date.now() + 500);
    return () => clearTimeout(timer);
  }, [now]);
  return [now, renew];
}
