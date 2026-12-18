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
import { TabBar } from "./components/ui";

export default function App() {
  const route = useRoute();
  const row = useLiveQuery(() => db.settings.get("main"), []);
  const settings: Settings = { ...DEFAULT_SETTINGS, ...(row ?? {}) };

  useEffect(() => {
    document.documentElement.style.fontSize = `${settings.fontSize}px`;
  }, [settings.fontSize]);

  let page;
  if (route === "/learn") page = <Learn />;
  else if (route === "/words") page = <Words />;
  else if (route === "/add") page = <WordForm />;
  else if (route.startsWith("/edit/")) page = <WordForm editId={route.slice(6)} />;
  else if (route === "/stats") page = <Stats />;
  else if (route === "/settings") page = <SettingsPage />;
  else if (route === "/data") page = <DataPage />;
  else page = <Home />;

  // Learning is one task per screen: no tab bar.
  const learning = route === "/learn";
  return (
    <SettingsContext.Provider value={settings}>
      <main
        className="mx-auto w-full max-w-[34rem] px-4 pt-3"
        style={{ paddingBottom: learning ? "env(safe-area-inset-bottom)" : "calc(5rem + env(safe-area-inset-bottom))" }}
      >
        {page}
      </main>
      {!learning && <TabBar route={route} />}
    </SettingsContext.Provider>
  );
}
