import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TuneId } from '../src/data/tunes';

// A phone without a loudspeaker: it only writes down what it is told to play.
interface Played {
  at: number;
  /** when it was told */
  told: number;
  stop?: number;
}

function newPhone() {
  const phone = {
    state: 'running',
    currentTime: 0,
    played: [] as Played[],
    /** sounds that were calculated, and when */
    made: [] as number[],
    buses: [] as { silentFrom?: number; unplugged: boolean }[],
    createGain() {
      const bus = { silentFrom: undefined as number | undefined, unplugged: false };
      const node = {
        gain: { value: 1, setTargetAtTime: (v: number, t: number) => void (v === 0 && (bus.silentFrom = t)) },
        // only what goes to the loudspeaker is a whole band
        connect: (to: unknown) => (to === out && phone.buses.push(bus), to),
        disconnect: () => (bus.unplugged = true),
      };
      return node;
    },
    createStereoPanner: () => ({ pan: { value: 0 }, connect: (to: unknown) => to }),
    createBuffer(_channels: number, length: number) {
      phone.made.push(phone.currentTime);
      const data = new Float32Array(length);
      return { getChannelData: () => data };
    },
    createBufferSource() {
      const note: Played = { at: 0, told: 0 };
      return {
        buffer: null,
        playbackRate: { value: 1 },
        connect: (to: unknown) => to,
        start: (at: number) => phone.played.push(Object.assign(note, { at, told: phone.currentTime })),
        stop: (at: number) => (note.stop = at),
      };
    },
  };
  const out = { loudspeaker: true };
  return { phone, out };
}

describe('the player', () => {
  let set = newPhone();
  let touched = true;
  let player: typeof import('../src/music/player');

  /** lets the time go by, on the wall and on the phone */
  const wait = (seconds: number, asleep = false) => {
    for (let t = 0; t < seconds; t += 0.05) {
      if (!asleep) set.phone.currentTime += 0.05;
      vi.advanceTimersByTime(50);
    }
  };
  const begin = (tune: TuneId = 'salon') => {
    player.playTune(tune);
    player.updateMusic();
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.resetModules();
    set = newPhone();
    touched = true;
    vi.doMock('../src/audio', () => ({ musicOut: () => (touched ? { ctx: set.phone, out: set.out } : null) }));
    player = await import('../src/music/player');
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.doUnmock('../src/audio');
  });

  it('is silent until somebody touches the phone', () => {
    touched = false;
    begin();
    wait(3);
    expect(set.phone.played).toEqual([]);
    touched = true;
    player.updateMusic();
    wait(3);
    expect(set.phone.played.length).toBeGreaterThan(5);
  });

  it.each(['salon', 'strand', 'schloss', 'nacht'] as const)('%s: plays for ten minutes, never late and without a hole', (tune) => {
    begin(tune);
    wait(600);
    const { played, made } = set.phone;
    for (const n of played) {
      expect(n.at).toBeGreaterThanOrEqual(n.told);
      expect(n.at - n.told).toBeLessThan(1.6);
      if (n.stop !== undefined) expect(n.stop).toBeGreaterThan(n.at);
    }
    const times = played.map((n) => n.at).sort((a, b) => a - b);
    expect(times[0]).toBeLessThan(1.5);
    expect(times.at(-1)).toBeGreaterThan(598);
    expect(Math.max(...times.slice(1).map((t, i) => t - times[i]))).toBeLessThan(3);
    // every sound is calculated once, and not all of them in one moment
    expect(made.length).toBeLessThan(45);
    for (let t = 0; t < 10; t += 0.5) expect(made.filter((m) => m >= t && m < t + 0.5).length).toBeLessThanOrEqual(8);
  });

  it('rests while the phone sleeps, and goes on where it was', () => {
    begin();
    wait(5);
    const before = set.phone.played.length;
    set.phone.state = 'suspended';
    wait(60, true);
    expect(set.phone.played).toHaveLength(before);
    set.phone.state = 'running';
    wait(5);
    const next = set.phone.played[before];
    expect(next.at).toBeLessThan(7.5);
    expect(set.phone.buses).toHaveLength(1);
  });

  it('leaves notes out when the game was busy for too long, and finds back in', () => {
    begin();
    wait(5);
    set.phone.currentTime += 8;
    wait(5);
    for (const n of set.phone.played) expect(n.at).toBeGreaterThanOrEqual(n.told);
    expect(set.phone.played.some((n) => n.at > 13 && n.at < 14.5)).toBe(true);
  });

  it('fades out when the salon moves on, and begins the tune of the new place', () => {
    begin();
    wait(5);
    // the same place again: nothing changes
    player.playTune('salon');
    expect(set.phone.buses).toHaveLength(1);
    player.playTune('strand');
    const [old, now] = set.phone.buses;
    expect(old.silentFrom).toBeCloseTo(5, 1);
    expect(old.unplugged).toBe(false);
    wait(3);
    expect(old.unplugged).toBe(true);
    expect(now).toEqual({ silentFrom: undefined, unplugged: false });
    expect(set.phone.played.at(-1)!.at).toBeGreaterThan(7);
  });

  it('obeys its switch', () => {
    player.setMusicEnabled(false);
    begin();
    wait(3);
    expect(set.phone.played).toEqual([]);
    player.setMusicEnabled(true);
    wait(3);
    const before = set.phone.played.length;
    expect(before).toBeGreaterThan(5);
    player.setMusicEnabled(false);
    expect(set.phone.buses[0].silentFrom).toBeDefined();
    wait(5);
    expect(set.phone.played).toHaveLength(before);
    expect(vi.getTimerCount()).toBe(0);
  });
});
