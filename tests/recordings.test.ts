// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { API, KNOWN_SPEAKERS, MAX_TITLES, TooBusy, fileLink, parseTitle, recordingKey, recordingsIn, searchUrl, titleFor, titlesUrl } from "../src/lib/recordings";
import { findRecording, foundRecordings, loadRecordings, speakers, storedRecording } from "../src/recordings";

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
    expect(recordingsIn({ error: { code: "badvalue" } }, "mesa")).toEqual([]);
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
    expect(result).toEqual({ done: 3, total: 3, found: 2 });
    expect(seen).toEqual([0, 1, 2, 3]);
  });

  it("too busy three times: stops with busy; a second run goes on where it stopped", async () => {
    const busy = await loadRecordings(["mesa"], () => {}, { get: wikimedia({ status: 429 }), ...fast });
    expect(busy.stop).toBe("busy");
    const again = await loadRecordings(["mesa"], () => {}, { get: wikimedia({ byTitle: { mesa: ["Eavqwiki"] } }), ...fast });
    expect(again).toEqual({ done: 1, total: 1, found: 1 });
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
