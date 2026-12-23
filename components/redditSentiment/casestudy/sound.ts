import type { Mix } from '@/content/data/redditSentiment/caseStudy';

/** Where the reader's choice is remembered. */
const KEY = 'jukebox-sound';
/** Master volume. */
const LEVEL = 0.7;
/** How fast a hush fades the sound out, in seconds (time constant). */
const FADE = 0.06;
/** When a hushed bus is far below hearing and can be let go, in ms. */
const LET_GO_MS = 600;
/** The song: six notes 0.24 s apart, each over a bass note (Hz). */
const BEAT = 0.24;
const SONG = [
  [392, 98],
  [494, 98],
  [587, 123],
  [659, 131],
  [587, 123],
  [494, 98],
] as const;
/** The knob's static, loudest with the most noise left in the numbers. */
const STATIC_LEN = 2.2;
const STATIC: Record<Mix, number> = { 0: 0.075, 1: 0.03, 2: 0.006 };
const STATIC_LPS = 0.12;

const noop = () => {};

/** Sound is on unless the reader turned it off. Private mode can't read storage: on. */
function readChoice(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

/**
 * The jukebox's sound, all made with the Web Audio API: no audio files.
 *
 * On by default, but it only ever answers a press: the AudioContext is made
 * (or woken) inside the press that wants a sound, because Safari unlocks audio
 * only there. Nothing plays on load or on scroll. Turning sound off is
 * remembered in localStorage as `jukebox-sound`.
 *
 * Also a tiny store, so the Sound key can read the choice through
 * useSyncExternalStore: the server and the hydrating render assume "on", then
 * the saved choice takes over after mount, without a mismatch.
 *
 * One instance per page, owned by CaseStudyShell, which closes it on unmount.
 * Ported from the design's logic: `wantsSound()`, `setSound()`, `audio()`,
 * `hush()`, `tone()`, `song()`, `clink()`, `tuneIn()`, and the Play-all and
 * post notes.
 */
export class Sound {
  private on: boolean | null = null;
  private ac: AudioContext | null = null;
  /** Every sound goes through the bus. A hush fades it out and starts a new one. */
  private bus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private fans = new Set<() => void>();

  /* ---- The choice (a store for useSyncExternalStore) ---------------------- */

  subscribe = (fn: () => void): (() => void) => {
    this.fans.add(fn);
    return () => {
      this.fans.delete(fn);
    };
  };

  isOn = (): boolean => {
    if (this.on === null) this.on = readChoice();
    return this.on;
  };

  /** The Sound key. Off hushes at once; on answers with a clink. */
  set(on: boolean): void {
    try {
      localStorage.setItem(KEY, on ? 'on' : 'off');
    } catch {
      // Private mode: just don't remember.
    }
    if (!on) this.hush();
    this.on = on;
    for (const fn of this.fans) fn();
    if (on) this.clink();
  }

  /* ---- The context -------------------------------------------------------- */

  /**
   * Call inside a press: makes the AudioContext, or wakes it. Returns null
   * while sound is off or the browser has no Web Audio.
   */
  wake(): AudioContext | null {
    if (!this.isOn()) return null;
    if (!this.ac) {
      if (typeof window === 'undefined' || typeof window.AudioContext !== 'function') return null;
      this.ac = new window.AudioContext();
      this.bus = this.newBus(this.ac);
    }
    // Suspended until a press, or interrupted (Safari, after a call or an alarm).
    if (this.ac.state !== 'running') this.ac.resume().catch(noop);
    return this.ac;
  }

  /**
   * Stop everything playing or queued: the old bus fades out, then lets go of
   * the speakers, taking any notes still queued on it along. A new bus takes over.
   */
  hush(): void {
    const { ac, bus } = this;
    if (!ac || !bus) return;
    bus.gain.setTargetAtTime(0, ac.currentTime, FADE);
    window.setTimeout(() => bus.disconnect(), LET_GO_MS);
    this.bus = this.newBus(ac);
  }

  /** The page is going: close the context. A later press would make a new one. */
  close(): void {
    const ac = this.ac;
    this.ac = null;
    this.bus = null;
    this.noise = null;
    if (ac && ac.state !== 'closed') ac.close().catch(noop);
  }

  /* ---- What it plays ------------------------------------------------------ */

  /**
   * The record's song, from when it starts turning. A hit ends on a rising
   * flourish; on a flop the last note slides down to nothing.
   */
  song(up: boolean): void {
    if (!this.wake()) return;
    SONG.forEach(([note, bass], i) => {
      this.tone(note, i * BEAT, 0.26, 0.13);
      this.tone(bass, i * BEAT, 0.3, 0.16, 0, 'sine');
    });
    if (up) {
      [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 1.44 + i * 0.13, 0.5, 0.14));
      [392, 494, 587].forEach((f) => this.tone(f, 1.96, 1.1, 0.09));
    } else {
      this.tone(587, 1.44, 1.5, 0.15, 55);
      this.tone(147, 1.44, 1.6, 0.15, 30, 'sine');
    }
  }

  /** Two high clinks: the coin. */
  clink(): void {
    [2093, 2794].forEach((f, i) => this.tone(f, 0.05 + i * 0.09, 0.3, 0.08, 0, 'sine'));
  }

  /**
   * Play all: one short note a record, pitched by how it did against its
   * peers (in points), a semitone a point, from 8 down to 12 up.
   */
  note(vsPeers: number): void {
    this.tone(440 * 2 ** (Math.max(-8, Math.min(12, vsPeers)) / 12), 0, 0.12, 0.1);
  }

  /** Sound check: a soft tone for a post, higher when happier (mood, −1 to 1). */
  post(mood: number): void {
    this.tone(330 * 2 ** mood, 0, 0.6, 0.14);
  }

  /**
   * The knob: a little tune under static. The less noise left in the numbers,
   * the quieter the static. The LPs' chart is noisy whatever the knob says.
   */
  tuneIn(mix: Mix, lps: boolean): void {
    const a = this.wake();
    if (!a) return;
    this.hush();
    const bus = this.bus;
    if (!bus) return;
    const t = a.currentTime;
    const n = a.createBufferSource();
    const g = a.createGain();
    n.buffer = this.staticFor(a);
    g.gain.setValueAtTime(lps ? STATIC_LPS : STATIC[mix], t);
    g.gain.linearRampToValueAtTime(0.0001, t + STATIC_LEN);
    n.connect(g);
    g.connect(bus);
    n.start(t);
    // The design scaled the LPs' tune by 784 / 392 / 2, which is the same notes.
    [784, 659, 587, 494, 392].forEach((f, i) => this.tone(f, 0.1 + i * 0.32, 0.4, 0.1));
  }

  /* ---- Parts -------------------------------------------------------------- */

  /** One note: a quick rise, then a fade over `len` seconds, sliding to `slide` Hz if given. */
  private tone(f: number, at: number, len: number, vol: number, slide = 0, type: OscillatorType = 'triangle'): void {
    const a = this.wake();
    const bus = this.bus;
    if (!a || !bus) return;
    const t = a.currentTime + at;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + len + 0.03);
  }

  private newBus(a: AudioContext): GainNode {
    const g = a.createGain();
    g.gain.value = LEVEL;
    g.connect(a.destination);
    return g;
  }

  /** 2.2 s of white noise, made once per context. */
  private staticFor(a: AudioContext): AudioBuffer {
    if (this.noise) return this.noise;
    const b = a.createBuffer(1, Math.round(a.sampleRate * STATIC_LEN), a.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = b;
    return b;
  }
}
