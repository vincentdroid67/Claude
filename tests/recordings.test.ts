// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { API, KNOWN_SPEAKERS, MAX_TITLES, TooBusy, fileLink, parseTitle, recordingKey, recordingsIn, searchUrl, titleFor, titlesUrl } from "../src/lib/recordings";
import { autoLoadState, findRecording, foundRecordings, isKept, loadKeptList, loadRecordings, onAutoLoad, speakers, startAutoLoad, stopAutoLoad, storedRecording, type AutoLoad } from "../src/recordings";
import { speak } from "../src/speech";

const page = (title: string, url = `https://upload.wikimedia.org/x/${encodeURIComponent(title)}`) => ({
  title,
  imageinfo: [{ url, extmetadata: { LicenseShortName: { value: "CC BY-SA 4.0" } } }],
});

describe("recordings: rules", () => {
  it.each([
    ["mesa", "mesa"],
    ["la mesa", "mesa"],
    ["  Los Perros ", "perros"],
    ["¿Qué?", "qué"],
    ["tener que", "tener que"],
    ["La mesa es grande.", null], // a sentence
    ["", null],
    ["ser/estar", null],
  ])("%s → %s", (text, key) => {
    expect(recordingKey(text)).toBe(key);
  });

  it("reads speaker and word from the file name", () => {
    expect(parseTitle("File:LL-Q1321 (spa)-Rodrigo5260-hablar.wav")).toEqual({ speaker: "Rodrigo5260", word: "hablar" });
    expect(parseTitle("File:LL-Q1321_(spa)-Eavqwiki-Mesa.wav")).toEqual({ speaker: "Eavqwiki", word: "mesa" });
    expect(parseTitle("File:LL-Q150 (fra)-X-table.wav")).toBeNull();
    expect(titleFor("Eavqwiki", "mesa")).toBe("File:LL-Q1321 (spa)-Eavqwiki-mesa.wav");
  });

  it("takes only this word, in the order of the known speakers; missing files are skipped", () => {
    const answer = {
      query: {
        pages: [
          page("File:LL-Q1321 (spa)-Zed-mesa.wav"),
          page("File:LL-Q1321 (spa)-Sinaloa-La Mesa.wav"), // another word
          { title: "File:LL-Q1321 (spa)-Rodrigo5260-mesa.wav", missing: true },
          page("File:LL-Q1321 (spa)-Eavqwiki-mesa.wav"),
        ],
      },
    };
    const found = recordingsIn(answer, "mesa", ["Rodrigo5260", "Eavqwiki"]);
    expect(found.map((r) => r.speaker)).toEqual(["Eavqwiki", "Zed"]);
    expect(found[0]).toMatchObject({ file: "File:LL-Q1321 (spa)-Eavqwiki-mesa.wav", license: "CC BY-SA 4.0" });
  });

  it("too busy → TooBusy; other errors → nothing", () => {
    expect(() => recordingsIn({ error: { code: "cirrussearch-too-busy-error" } }, "mesa")).toThrow(TooBusy);
    expect(() => recordingsIn({ error: { code: "cirrussearch-backend-error" } }, "mesa")).toThrow("cirrussearch-backend-error"); // never a wrong "none"
    expect(recordingsIn(null, "mesa")).toEqual([]);
  });

  it("builds the request addresses", () => {
    const t = new URL(titlesUrl(Array.from({ length: 60 }, (_, i) => `File:${i}`)));
    expect(t.origin + t.pathname).toBe(API);
    expect(t.searchParams.get("origin")).toBe("*");
    expect(t.searchParams.get("titles")!.split("|")).toHaveLength(MAX_TITLES);
    expect(new URL(searchUrl("mesa")).searchParams.get("gsrsearch")).toBe('intitle:"(spa)" intitle:"-mesa.wav"');
    expect(fileLink("File:LL-Q1321 (spa)-Eavqwiki-mesa.wav")).toBe("https://commons.wikimedia.org/wiki/File%3ALL-Q1321_(spa)-Eavqwiki-mesa.wav");
  });
});

/** A pretend Wikimedia: `byTitle` answers exact file names, `bySearch` answers searches (word → speakers). */
function wikimedia({ byTitle = {}, bySearch = {}, status = 200 }: { byTitle?: Record<string, string[]>; bySearch?: Record<string, string[]>; status?: number }) {
  return vi.fn(async (u: string) => {
    if (status !== 200) return new Response("busy", { status });
    if (!u.startsWith(API)) return new Response("RIFF-audio", { status: 200 }); // the audio file
    const q = new URL(u).searchParams;
    const titles = q.get("titles")?.split("|") ?? [];
    if (titles.length) {
      const pages = titles.map((t) => {
        const p = parseTitle(t)!;
        return byTitle[p.word]?.includes(p.speaker) ? page(t) : { title: t, missing: true };
      });
      return Response.json({ query: { pages } });
    }
    const word = /-(.+)\.wav"$/.exec(q.get("gsrsearch") ?? "")![1];
    return Response.json({ query: { pages: (bySearch[word] ?? []).map((s) => page(titleFor(s, word))) } });
  });
}

describe("recordings: finding and keeping", () => {
  beforeEach(() => localStorage.clear());

  it("a known speaker: one request, then stored (no second request)", async () => {
    const get = wikimedia({ byTitle: { mesa: ["Eavqwiki"] } });
    expect((await findRecording("la mesa", get))?.speaker).toBe("Eavqwiki");
    expect(get).toHaveBeenCalledTimes(1);
    expect((await findRecording("mesa", get))?.speaker).toBe("Eavqwiki");
    expect(get).toHaveBeenCalledTimes(1);
    expect(foundRecordings().map((x) => x.word)).toEqual(["mesa"]);
  });

  it("another speaker: found by the search and asked for directly next time", async () => {
    const get = wikimedia({ bySearch: { perro: ["NewVoice"] } });
    expect((await findRecording("perro", get))?.speaker).toBe("NewVoice");
    expect(get).toHaveBeenCalledTimes(2);
    expect(speakers()).toEqual([...KNOWN_SPEAKERS, "NewVoice"]);
  });

  it("no recording: remembered for 30 days, then looked up again", async () => {
    const get = wikimedia({});
    const now = Date.now();
    expect(await findRecording("ventana", get, now)).toBeNull();
    expect(storedRecording("ventana", now + 86400000)).toBeNull();
    expect(storedRecording("ventana", now + 31 * 86400000)).toBeUndefined();
    expect(storedRecording("Tengo dos perros y un gato.")).toBeNull(); // sentences: never
  });

  it("an error answer from the search: thrown, nothing stored", async () => {
    const get = vi.fn(async (u: string) =>
      Response.json(new URL(u).searchParams.get("titles") ? { query: { pages: [] } } : { error: { code: "internal_api_error_DBQueryError" } }),
    );
    await expect(findRecording("mesa", get)).rejects.toThrow();
    expect(storedRecording("mesa")).toBeUndefined();
  });

  it("too busy: thrown, nothing stored", async () => {
    await expect(findRecording("mesa", wikimedia({ status: 429 }))).rejects.toBeInstanceOf(TooBusy);
    expect(storedRecording("mesa")).toBeUndefined();
  });
});

describe("recordings: loading many", () => {
  beforeEach(() => localStorage.clear());
  const fast = { pause: 0, busyWait: 0 };

  it("each word once, sentences skipped, progress counted", async () => {
    const seen: number[] = [];
    const get = wikimedia({ byTitle: { mesa: ["Eavqwiki"], tengo: ["Guergana"] } });
    const result = await loadRecordings(["mesa", "la mesa", "perro", "tengo", "La mesa es grande."], (p) => seen.push(p.done), { get, ...fast });
    expect(result).toEqual({ done: 3, total: 3, found: 2, unsaved: 2 }); // no Cache Storage in the test browser
    expect(seen).toEqual([0, 1, 2, 3]);
  });

  it("too busy three times: stops with busy; a second run goes on where it stopped", async () => {
    const busy = await loadRecordings(["mesa"], () => {}, { get: wikimedia({ status: 429 }), ...fast });
    expect(busy.stop).toBe("busy");
    const again = await loadRecordings(["mesa"], () => {}, { get: wikimedia({ byTitle: { mesa: ["Eavqwiki"] } }), ...fast });
    expect(again).toMatchObject({ done: 1, total: 1, found: 1 });
  });

  it("a stored recording whose file is gone: forgotten, and the next words still load", async () => {
    await findRecording("mesa", wikimedia({ byTitle: { mesa: ["Eavqwiki"] } }));
    const gone = wikimedia({ byTitle: { perro: ["Rdrg109"] } });
    const get = vi.fn(async (u: string) => (u.includes("Eavqwiki-mesa") && !u.startsWith(API) ? new Response("", { status: 404 }) : gone(u)));
    const result = await loadRecordings(["mesa", "perro"], () => {}, { get, ...fast });
    expect(result).toMatchObject({ done: 2, found: 1 });
    expect(result.stop).toBeUndefined();
    expect(storedRecording("mesa")).toBeUndefined(); // looked up again next time
  });

  it("no internet: stops with offline; stopping by hand: cancelled", async () => {
    const offline = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    expect((await loadRecordings(["mesa"], () => {}, { get: offline, ...fast })).stop).toBe("offline");
    const ctrl = new AbortController();
    ctrl.abort();
    expect((await loadRecordings(["mesa"], () => {}, { get: wikimedia({}), signal: ctrl.signal, ...fast })).stop).toBe("cancelled");
  });
});

/** A pretend Cache Storage (the test browser has none). */
function fakeCaches() {
  const store = new Map<string, Response>();
  const cache = {
    match: async (u: string) => store.get(u)?.clone(),
    put: async (u: string, res: Response) => void store.set(u, res),
    keys: async () => [...store.keys()].map((u) => new Request(u)),
  };
  vi.stubGlobal("caches", { open: async () => cache });
  return store;
}

describe("recordings: kept on the device and played", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it("a loaded recording is kept and then plays at once; a new word: device voice now, recording in the background", async () => {
    const store = fakeCaches();
    const get = wikimedia({ byTitle: { mesa: ["Eavqwiki"], perro: ["Rdrg109"] } });
    expect(await loadRecordings(["mesa"], () => {}, { get, pause: 0, busyWait: 0 })).toEqual({ done: 1, total: 1, found: 1, unsaved: 0 });
    expect(store.size).toBe(1);
    const mesa = storedRecording("mesa")!;
    expect(isKept(mesa)).toBe(true);

    const play = vi.fn(async () => undefined);
    HTMLMediaElement.prototype.play = play;
    HTMLMediaElement.prototype.pause = vi.fn();
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    const said: string[] = [];
    vi.stubGlobal("speechSynthesis", { speak: (u: { text: string }) => said.push(u.text), cancel: () => {}, getVoices: () => [] });
    vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
    vi.stubGlobal("fetch", get);

    speak("la mesa", 1); // kept: the real voice
    await vi.waitFor(() => expect(play).toHaveBeenCalled());
    expect(said).toEqual([]);

    speak("perro", 1); // not looked up yet: device voice at once, lookup in the background
    expect(said).toEqual(["perro"]);
    await vi.waitFor(() => expect(storedRecording("perro")?.speaker).toBe("Rdrg109"));
    await vi.waitFor(() => expect(isKept(storedRecording("perro")!)).toBe(true));
  });

  it("the list of kept files is read at the start", async () => {
    const store = fakeCaches();
    store.set("https://upload.wikimedia.org/x/a.wav", new Response("RIFF"));
    await loadKeptList();
    expect(isKept({ file: "f", url: "https://upload.wikimedia.org/x/a.wav", speaker: "s", license: "l" })).toBe(true);
  });

  it("Stopp during the 30 s wait ends at once", async () => {
    const ctrl = new AbortController();
    const get = vi.fn(async () => {
      ctrl.abort(); // tapped while the request was on its way; then Wikimedia is busy
      return new Response("", { status: 429 });
    });
    const t = Date.now();
    expect((await loadRecordings(["mesa"], () => {}, { get, busyWait: 30000, signal: ctrl.signal })).stop).toBe("cancelled");
    expect(Date.now() - t).toBeLessThan(1000);
  });
});

describe("recordings: loading by itself in the background", () => {
  beforeEach(() => localStorage.clear());
  const fast = { pause: 0, busyWait: 0 };
  const finished = () => new Promise<AutoLoad>((done) => {
    if (!autoLoadState().running) return done(autoLoadState());
    const off = onAutoLoad(() => {
      if (!autoLoadState().running) {
        off();
        done(autoLoadState());
      }
    });
  });

  it("one run at a time; words that come meanwhile are loaded right after", async () => {
    const get = wikimedia({ byTitle: { mesa: ["Eavqwiki"], perro: ["Rdrg109"] } });
    startAutoLoad(["mesa"], { get, ...fast });
    startAutoLoad(["mesa", "perro"], { get, ...fast }); // a new word while running
    await finished();
    await vi.waitFor(() => expect(autoLoadState().running).toBe(false));
    await finished();
    expect(storedRecording("perro")?.speaker).toBe("Rdrg109");
    expect(storedRecording("mesa")?.speaker).toBe("Eavqwiki");
  });

  it("Wikimedia busy: it stops and does not start again by itself", async () => {
    startAutoLoad(["mesa"], { get: wikimedia({ status: 429 }), ...fast });
    startAutoLoad(["mesa", "perro"], { get: wikimedia({ status: 429 }), ...fast });
    const s = await finished();
    expect(s.progress?.stop).toBe("busy");
    expect(autoLoadState().running).toBe(false);
  });

  it("switched off: stops", async () => {
    startAutoLoad(["mesa", "perro"], { get: wikimedia({}), pause: 5000, busyWait: 0 });
    stopAutoLoad();
    const s = await finished();
    expect(s.progress?.stop).toBe("cancelled");
  });
});

describe("recordings: fast and robust with many words", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it("one broken audio file (403) is skipped; the next words still load", async () => {
    const wm = wikimedia({ byTitle: { silla: ["Eavqwiki"], gato: ["Rdrg109"] } });
    const get = vi.fn(async (u: string) => (!u.startsWith(API) && u.includes("Eavqwiki-silla") ? new Response("", { status: 403 }) : wm(u)));
    const result = await loadRecordings(["silla", "gato"], () => {}, { get, pause: 0, busyWait: 0 });
    expect(result).toMatchObject({ done: 2, found: 1 });
    expect(result.stop).toBeUndefined();
  });

  it("recordings already on the device: a second run makes no request at all", async () => {
    fakeCaches();
    const get = wikimedia({ byTitle: { mesa: ["Eavqwiki"] } });
    await loadRecordings(["mesa", "ventana"], () => {}, { get, pause: 0, busyWait: 0 });
    const before = get.mock.calls.length;
    expect(await loadRecordings(["mesa", "ventana"], () => {}, { get, pause: 0, busyWait: 0 })).toMatchObject({ found: 1, unsaved: 0 });
    expect(get.mock.calls.length).toBe(before);
  });

  it("many words: the store is read once, not once per word", () => {
    const store: Record<string, unknown> = {};
    for (let i = 0; i < 1500; i++) store[`palabra${i}`] = { r: { file: `File:LL-Q1321 (spa)-X-palabra${i}.wav`, url: `u${i}`, speaker: "X", license: "CC BY-SA 4.0" }, at: 1 };
    localStorage.setItem("recordings-v1", JSON.stringify(store));
    const parse = vi.spyOn(JSON, "parse");
    const t = performance.now();
    for (let i = 0; i < 1500; i++) storedRecording(`palabra${i}`);
    expect(parse.mock.calls.length).toBeLessThanOrEqual(1);
    expect(performance.now() - t).toBeLessThan(500);
    parse.mockRestore();
  });
});
