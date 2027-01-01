import { useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, fillVerbFormsLater } from "./db";
import { setPreferredVoice, setRealRecordings } from "./speech";
import { startAutoLoad, stopAutoLoad } from "./recordings";

/** The background loading of real recordings starts this long after the app (it must not slow the start). */
const AUTO_LOAD_DELAY_MS = 2000;
import { SettingsContext, useRoute } from "./hooks";
import { DEFAULT_SETTINGS, type Settings } from "./lib/types";
import Home from "./pages/Home";
import Learn from "./pages/Learn";
import Words from "./pages/Words";
import WordForm from "./pages/WordForm";
import Stats from "./pages/Stats";
import SettingsPage from "./pages/SettingsPage";
import DataPage from "./pages/DataPage";
import Practice from "./pages/Practice";
import Exam from "./pages/Exam";
import Cloze from "./pages/Cloze";
import Free from "./pages/Free";
import Listen from "./pages/Listen";
import Mistakes, { MistakesFormsLearn, MistakesLearn } from "./pages/Mistakes";
import Conjugate, { ConjLearn, VerbFormsEditor } from "./pages/Conjugate";
import ExamDates from "./pages/ExamDates";
import { TabBar } from "./components/ui";

export default function App() {
  const route = useRoute();
  // undefined = still loading, null = never saved (then the defaults apply)
  const row = useLiveQuery(() => db.settings.get("main").then((r) => r ?? null), []);
  const settings: Settings = { ...DEFAULT_SETTINGS, ...(row ?? {}) };

  useEffect(() => {
    document.documentElement.style.fontSize = `${settings.fontSize}px`;
  }, [settings.fontSize]);

  useEffect(() => {
    setPreferredVoice(settings.voiceURI);
  }, [settings.voiceURI]);
  useEffect(() => {
    setRealRecordings(settings.realRecordings);
  }, [settings.realRecordings]);


  // The app fills in the verb forms: at the start and when other tenses are chosen.
  const tenses = settings.conjTenses.join(",");
  const loaded = row !== undefined;
  useEffect(() => {
    if (loaded) fillVerbFormsLater();
  }, [loaded, tenses]);

  // Real recordings: loaded by themselves in the background, for every word and verb form.
  const recordingTexts = useLiveQuery(async () => {
    const [words, forms] = await Promise.all([db.words.toArray(), db.verbForms.toArray()]);
    return [...words.map((w) => w.spanish), ...forms.map((f) => f.form)].join("\n");
  }, []);
  useEffect(() => {
    if (!loaded || !settings.realRecordings || !recordingTexts) return;
    const start = () => startAutoLoad(recordingTexts.split("\n")); // one run at a time; checked words are skipped
    const t = setTimeout(start, AUTO_LOAD_DELAY_MS); // after the start
    // iPhone/iPad keep the app open for days: go on when it comes back or the internet is back.
    const onVisible = () => document.visibilityState === "visible" && start();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", start);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", start);
      stopAutoLoad();
    };
  }, [loaded, settings.realRecordings, recordingTexts]);

  // Pages read the settings once when they start (e.g. the day plan): wait until they are loaded.
  if (row === undefined) return null;

  let page;
  if (route === "/learn") page = <Learn />;
  else if (route === "/words") page = <Words />;
  else if (route === "/add") page = <WordForm />;
  else if (route.startsWith("/edit/")) page = <WordForm editId={route.slice(6)} />;
  else if (route === "/stats") page = <Stats />;
  else if (route === "/settings") page = <SettingsPage />;
  else if (route === "/data") page = <DataPage />;
  else if (route === "/practice") page = <Practice />;
  else if (route === "/exam") page = <Exam />;
  else if (route === "/cloze") page = <Cloze />;
  else if (route === "/free") page = <Free />;
  else if (route === "/listen") page = <Listen />;
  else if (route === "/mistakes") page = <Mistakes />;
  else if (route === "/mistakes/learn") page = <MistakesLearn />;
  else if (route === "/mistakes/forms") page = <MistakesFormsLearn />;
  else if (route === "/exam-date") page = <ExamDates />;
  else if (route === "/conj") page = <Conjugate />;
  else if (route === "/conj/learn") page = <ConjLearn />;
  else if (route.startsWith("/conj/edit/")) page = <VerbFormsEditor key={route} wordId={route.slice(11)} />;
  else page = <Home />;

  return (
    <SettingsContext.Provider value={settings}>
      <main className="page mx-auto w-full max-w-[34rem] px-4 pt-3">{page}</main>
      <TabBar route={route} />
    </SettingsContext.Provider>
  );
}
