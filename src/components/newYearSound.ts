import { getAudioContext, isSoundOn, onSoundChange } from "@/lib/fireworksSound";

/**
 * Klänge für Feuerwerk und Schlitten, komplett im Browser erzeugt
 * (Web Audio, keine Audiodateien): Zischen beim Start, Knall mit
 * Knistern beim Platzen, Schellen während der Schlitten vorbeifliegt.
 * Stereo folgt der Position auf dem Bildschirm (pan −1 … 1).
 */

export type Synth = {
  whoosh: (pan: number) => void;
  boom: (pan: number, size: number) => void;
  bells: (durationMs: number, panFrom: number, panTo: number) => void;
  silence: () => void;
  dispose: () => void;
};

type Chain = { ctx: AudioContext; master: GainNode; noise: AudioBuffer };

const MASTER_VOLUME = 0.5;
const SILENT = 0.0001; // exponentielle Rampen dürfen nicht bei 0 enden

const rand = (min: number, max: number) => min + Math.random() * (max - min);

export function createSynth(): Synth {
  let chain: Chain | null = null;

  const getChain = (): Chain | null => {
    const ctx = getAudioContext();
    if (!ctx || !isSoundOn()) return null;
    if (!chain || chain.ctx !== ctx) {
      const master = ctx.createGain();
      master.gain.value = MASTER_VOLUME;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.knee.value = 10;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.25;
      master.connect(limiter).connect(ctx.destination);
      const length = Math.floor(ctx.sampleRate * 2);
      const noise = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      chain = { ctx, master, noise };
    }
    return chain;
  };

  /** Ziel für einen Klang mit Stereo-Position (ältere Browser: Mitte). */
  const output = ({ ctx, master }: Chain, pan: number): AudioNode => {
    if (typeof ctx.createStereoPanner !== "function") return master;
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan)) * 0.8;
    panner.connect(master);
    return panner;
  };

  const noiseSource = ({ ctx, noise }: Chain, at: number, duration: number) => {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.start(at, Math.random() * Math.max(0.01, noise.duration - duration - 0.05), duration + 0.05);
    return source;
  };

  const whoosh = (pan: number) => {
    const c = getChain();
    if (!c) return;
    const { ctx } = c;
    const t = ctx.currentTime;
    const out = output(c, pan);

    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 4;
    band.frequency.setValueAtTime(500, t);
    band.frequency.exponentialRampToValueAtTime(2600, t + 0.75);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(SILENT, t);
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(SILENT, t + 0.85);
    noiseSource(c, t, 0.85).connect(band).connect(gain).connect(out);

    // Manche Raketen pfeifen.
    if (Math.random() < 0.4) {
      const whistle = ctx.createOscillator();
      whistle.type = "sine";
      whistle.frequency.setValueAtTime(rand(900, 1300), t);
      whistle.frequency.exponentialRampToValueAtTime(rand(2200, 2900), t + 0.7);
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(SILENT, t);
      wg.gain.exponentialRampToValueAtTime(0.03, t + 0.1);
      wg.gain.exponentialRampToValueAtTime(SILENT, t + 0.7);
      whistle.connect(wg).connect(out);
      whistle.start(t);
      whistle.stop(t + 0.75);
    }
  };

  const boom = (pan: number, size: number) => {
    const c = getChain();
    if (!c) return;
    const { ctx, master } = c;
    const t = ctx.currentTime;
    const out = output(c, pan);

    // Knall: breites Rauschen, das schnell dumpfer wird.
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.setValueAtTime(2400, t);
    low.frequency.exponentialRampToValueAtTime(240, t + 0.9);
    const blast = ctx.createGain();
    blast.gain.setValueAtTime(SILENT, t);
    blast.gain.exponentialRampToValueAtTime(0.9 * size, t + 0.008);
    blast.gain.exponentialRampToValueAtTime(SILENT, t + 1.5);
    noiseSource(c, t, 1.5).connect(low).connect(blast).connect(out);

    // Druckwelle: tiefer Sinus, ohne Stereo.
    const thump = ctx.createOscillator();
    thump.type = "sine";
    thump.frequency.setValueAtTime(90, t);
    thump.frequency.exponentialRampToValueAtTime(38, t + 0.35);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(SILENT, t);
    tg.gain.exponentialRampToValueAtTime(0.7 * size, t + 0.006);
    tg.gain.exponentialRampToValueAtTime(SILENT, t + 0.55);
    thump.connect(tg).connect(master);
    thump.start(t);
    thump.stop(t + 0.6);

    // Knistern der Funken.
    const crackles = Math.round(rand(12, 20) * Math.min(1.2, size));
    for (let i = 0; i < crackles; i++) {
      const at = t + rand(0.25, 1.3);
      const high = ctx.createBiquadFilter();
      high.type = "highpass";
      high.frequency.value = rand(2200, 4500);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(SILENT, at);
      cg.gain.exponentialRampToValueAtTime(rand(0.04, 0.1), at + 0.002);
      cg.gain.exponentialRampToValueAtTime(SILENT, at + rand(0.012, 0.03));
      noiseSource(c, at, 0.03).connect(high).connect(cg).connect(output(c, pan + rand(-0.3, 0.3)));
    }
  };

  const strike = (c: Chain, at: number, out: AudioNode) => {
    // Helle Schelle: unharmonische Teiltöne mit sehr kurzem Ausklang.
    const base = rand(2300, 3400);
    const decay = rand(0.09, 0.22);
    [
      [1, 0.07],
      [2.32, 0.035],
    ].forEach(([ratio, level]) => {
      const osc = c.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = base * ratio;
      const g = c.ctx.createGain();
      g.gain.setValueAtTime(SILENT, at);
      g.gain.linearRampToValueAtTime(level, at + 0.002);
      g.gain.exponentialRampToValueAtTime(SILENT, at + decay);
      osc.connect(g).connect(out);
      osc.start(at);
      osc.stop(at + decay + 0.02);
    });
  };

  const bells = (durationMs: number, panFrom: number, panTo: number) => {
    const c = getChain();
    if (!c) return;
    const { ctx, master } = c;
    const t = ctx.currentTime;
    const duration = durationMs / 1000;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(SILENT, t);
    bus.gain.exponentialRampToValueAtTime(0.9, t + Math.min(0.8, duration / 3));
    bus.gain.setValueAtTime(0.9, t + Math.max(0.9, duration - 1));
    bus.gain.exponentialRampToValueAtTime(SILENT, t + duration);
    if (typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(panFrom, t);
      panner.pan.linearRampToValueAtTime(panTo, t + duration);
      bus.connect(panner).connect(master);
    } else {
      bus.connect(master);
    }
    // Schütteln im Galopp: zwei Schläge pro Takt, stark – schwach.
    let beat = 0;
    for (let at = 0; at < duration; at += 0.22 + rand(-0.015, 0.015)) {
      const strikes = beat % 2 === 0 ? 3 : 2;
      for (let i = 0; i < strikes; i++) strike(c, t + at + rand(0, 0.04), bus);
      beat++;
    }
  };

  const silence = () => {
    if (!chain) return;
    const { ctx, master } = chain;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(0, t, 0.06);
    // Neue Kette für spätere Klänge, alte laufen stumm aus.
    chain = null;
  };

  const stopListening = onSoundChange((on) => {
    if (!on) silence();
  });

  return {
    whoosh,
    boom,
    bells,
    silence,
    dispose: () => {
      stopListening();
      silence();
    },
  };
}
