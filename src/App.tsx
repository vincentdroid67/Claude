import { useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
import { SettingsContext, useRoute } from "./hooks";
import { DEFAULT_SETTINGS, type Settings } from "./lib/types";
import Home from "./pages/Home";
import Learn from "./pages/Learn";
import Words from "./pages/Words";
import WordForm from "./pages/WordForm";
import Stats from "./pages/Stats";
import SettingsPage from "./pages/SettingsPage";
import DataPage from "./pages/DataPage";

export default function App() {
  const route = useRoute();
  const row = useLiveQuery(() => db.settings.get("main"), []);
  const settings: Settings = { ...DEFAULT_SETTINGS, ...(row ?? {}) };

  useEffect(() => {
    document.documentElement.style.fontSize = `${settings.fontSize}px`;
    document.documentElement.classList.toggle("dark", settings.darkMode);
  }, [settings.fontSize, settings.darkMode]);

  let page;
  if (route === "/learn") page = <Learn />;
  else if (route === "/words") page = <Words />;
  else if (route === "/add") page = <WordForm />;
  else if (route.startsWith("/edit/")) page = <WordForm editId={route.slice(6)} />;
  else if (route === "/stats") page = <Stats />;
  else if (route === "/settings") page = <SettingsPage />;
  else if (route === "/data") page = <DataPage />;
  else page = <Home />;

  return (
    <SettingsContext.Provider value={settings}>
      <main className="mx-auto w-full max-w-2xl px-4 pt-4 pb-16">{page}</main>
    </SettingsContext.Provider>
  );
}
