import type { NorthSeaActivityPhaseId } from "./northSeaActivityDirector";

export interface NorthSeaFoleyTelemetry {
  vesselSpeedKnots: number;
  renewablePpaPct: number;
  turbineBoostFactor: number;
  phase: NorthSeaActivityPhaseId;
}

export interface NorthSeaAudioFoleySnapshot {
  enabled: boolean;
  supported: boolean;
  contextCreated: boolean;
  silencedByPause: boolean;
  disposed: boolean;
  lastChimePhase: NorthSeaActivityPhaseId | null;
}

export interface AudioContextLikeConstructor {
  new (): AudioContext;
}

export interface CreateNorthSeaAudioFoleyOptions {
  AudioContextCtor?: AudioContextLikeConstructor | null;
  masterVolume?: number;
}

export interface NorthSeaAudioFoleyHandle {
  isEnabled(): boolean;
  isSupported(): boolean;
  getSnapshot(): Readonly<NorthSeaAudioFoleySnapshot>;
  setEnabled(next: boolean): boolean;
  toggle(): boolean;
  setExternalPause(paused: boolean): void;
  updateTelemetry(telemetry: Readonly<NorthSeaFoleyTelemetry>): void;
  triggerPhaseChime(phase: NorthSeaActivityPhaseId): void;
  triggerTourStopCue(stopIndex: number): void;
  dispose(): void;
}

const PHASE_CHIME_NOTES_HZ: Record<NorthSeaActivityPhaseId, readonly number[]> = {
  co2_tanker: [293.66, 440.0],
  subsea_inject: [329.63, 493.88],
  drone_audit: [659.25, 987.77],
  cbam_verified: [523.25, 659.25, 783.99, 1046.5]
};

const TOUR_CUE_NOTES_HZ: readonly number[] = [392.0, 440.0, 523.25, 587.33];

function resolveDefaultAudioContextCtor(): AudioContextLikeConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    AudioContext?: AudioContextLikeConstructor;
    webkitAudioContext?: AudioContextLikeConstructor;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Generates a 3-second seamless pink/brown maritime noise buffer for ocean swell
 * and offshore wind turbine aerodynamic sweeps (zero external audio files, CSP-safe).
 */
function createMaritimeNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1024, Math.floor(sampleRate * 3.0));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const channel = buffer.getChannelData(0);

  // Deterministic PRNG + Voss-like 3-pole low-frequency shaping for smooth looping bed
  let seed = 20260415;
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const white = (seed / 4294967295) * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    const raw = (b0 + b1 + b2 + white * 0.06) * 0.48;
    // Hann-style edge blend over first/last 512 samples for zero-click seamless loop
    const edge = Math.min(i, length - 1 - i);
    const fade = edge < 512 ? edge / 512 : 1.0;
    channel[i] = clamp(raw * (0.65 + 0.35 * fade), -0.9, 0.9);
  }
  return buffer;
}

/**
 * Opt-in Procedural Web Audio North Sea Green-Corridor Port Foley Engine.
 * - Muted by default: creates ZERO AudioContext until user explicitly opts in.
 * - Synthesizes 4 authentic layers: North Sea ocean swell & harbor breeze bed,
 *   electric/green-methanol freighter propulsion hum, offshore wind turbine whoosh,
 *   and crisp EU CBAM verification chimes on phase transitions.
 * - Auto-silences immediately on tvt:pause-bg-webgl, document.hidden, Docs drawer, or unmount.
 */
export function createNorthSeaAudioFoley(
  options: CreateNorthSeaAudioFoleyOptions = {}
): NorthSeaAudioFoleyHandle {
  const masterVolume = clamp(options.masterVolume ?? 0.24, 0.02, 0.35);
  const explicitCtorProvided = "AudioContextCtor" in options;

  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;

  // Persistent ambient voice nodes (created once upon first opt-in, zero per-frame allocations)
  let oceanNoiseSrc: AudioBufferSourceNode | null = null;
  let oceanFilter: BiquadFilterNode | null = null;
  let oceanLfo: OscillatorNode | null = null;
  let oceanLfoGain: GainNode | null = null;
  let oceanGain: GainNode | null = null;

  let freighterOscSub: OscillatorNode | null = null;
  let freighterOscHarm: OscillatorNode | null = null;
  let freighterFilter: BiquadFilterNode | null = null;
  let freighterGain: GainNode | null = null;

  let windNoiseSrc: AudioBufferSourceNode | null = null;
  let windFilter: BiquadFilterNode | null = null;
  let windLfo: OscillatorNode | null = null;
  let windLfoGain: GainNode | null = null;
  let windGain: GainNode | null = null;

  let enabled = false;
  let externalPaused = false;
  let disposed = false;
  let supported = explicitCtorProvided
    ? options.AudioContextCtor !== null && options.AudioContextCtor !== undefined
    : resolveDefaultAudioContextCtor() !== null;
  let lastChimePhase: NorthSeaActivityPhaseId | null = null;
  let lastTelemetryUpdateMs = -1;

  const latestTelemetry: NorthSeaFoleyTelemetry = {
    vesselSpeedKnots: 18,
    renewablePpaPct: 25,
    turbineBoostFactor: 1.0,
    phase: "co2_tanker"
  };

  const applyGainState = (): void => {
    if (!ctx || !masterGain || disposed) return;
    const now = ctx.currentTime;
    const shouldSound = enabled && !externalPaused;
    try {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(shouldSound ? masterVolume : 0.0001, now, shouldSound ? 0.16 : 0.03);
      if (shouldSound) {
        if (ctx.state === "suspended" && typeof ctx.resume === "function") {
          void ctx.resume().catch(() => {});
        }
      } else if (ctx.state === "running" && typeof ctx.suspend === "function") {
        void ctx.suspend().catch(() => {});
      }
    } catch {
      // Safe no-op if browser AudioContext state transitions are blocked
    }
  };

  const applyTelemetryToNodes = (): void => {
    if (!ctx || disposed || !freighterOscSub || !freighterOscHarm || !freighterGain || !windLfo || !windFilter || !windGain || !oceanFilter) {
      return;
    }
    const now = ctx.currentTime;
    const speedNorm = clamp((latestTelemetry.vesselSpeedKnots - 12) / 10, 0, 1);
    const ppaNorm = clamp(latestTelemetry.renewablePpaPct / 100, 0, 1);
    const boost = clamp(latestTelemetry.turbineBoostFactor, 0.7, 1.8);

    // Freighter green-methanol / electric propulsion fundamental (54..72 Hz + harmonic fifth)
    const propFreq = 54 + speedNorm * 18;
    const phasePropScale =
      latestTelemetry.phase === "co2_tanker"
        ? 1.12
        : latestTelemetry.phase === "subsea_inject"
          ? 0.92
          : 0.78;

    freighterOscSub.frequency.setTargetAtTime(propFreq, now, 0.25);
    freighterOscHarm.frequency.setTargetAtTime(propFreq * 1.5, now, 0.25);
    freighterGain.gain.setTargetAtTime((0.065 + speedNorm * 0.04) * phasePropScale, now, 0.25);

    // Offshore wind turbine aerodynamic whoosh rate & bandpass resonance
    const sweepHz = (0.52 + ppaNorm * 0.78) * boost;
    windLfo.frequency.setTargetAtTime(sweepHz, now, 0.3);
    windFilter.frequency.setTargetAtTime(290 + ppaNorm * 170, now, 0.3);
    windGain.gain.setTargetAtTime(0.045 + ppaNorm * 0.055 * boost, now, 0.3);

    // Ocean harbor swell brightness gently opens during drone audit & verification
    const swellCutoff = latestTelemetry.phase === "drone_audit" ? 360 : 285;
    oceanFilter.frequency.setTargetAtTime(swellCutoff, now, 0.4);
  };

  const ensureContextGraph = (): boolean => {
    if (disposed) return false;
    if (ctx) return true;

    const Ctor = explicitCtorProvided
      ? options.AudioContextCtor ?? null
      : resolveDefaultAudioContextCtor();

    if (!Ctor) {
      supported = false;
      return false;
    }

    try {
      const audioCtx = new Ctor();
      const master = audioCtx.createGain();
      master.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      master.connect(audioCtx.destination);

      const noiseBuffer = createMaritimeNoiseBuffer(audioCtx);

      // 1. North Sea Ocean Swell & Harbor Breeze Bed
      const oSrc = audioCtx.createBufferSource();
      oSrc.buffer = noiseBuffer;
      oSrc.loop = true;

      const oFilter = audioCtx.createBiquadFilter();
      oFilter.type = "lowpass";
      oFilter.frequency.setValueAtTime(290, audioCtx.currentTime);
      oFilter.Q.setValueAtTime(0.85, audioCtx.currentTime);

      const oLfo = audioCtx.createOscillator();
      oLfo.type = "sine";
      oLfo.frequency.setValueAtTime(0.13, audioCtx.currentTime);
      const oLfoGain = audioCtx.createGain();
      oLfoGain.gain.setValueAtTime(92, audioCtx.currentTime);
      oLfo.connect(oLfoGain);
      oLfoGain.connect(oFilter.frequency);

      const oGain = audioCtx.createGain();
      oGain.gain.setValueAtTime(0.42, audioCtx.currentTime);

      oSrc.connect(oFilter);
      oFilter.connect(oGain);
      oGain.connect(master);

      // 2. Electric / Green-Methanol Freighter Propulsion Hum
      const fSub = audioCtx.createOscillator();
      fSub.type = "sine";
      fSub.frequency.setValueAtTime(58, audioCtx.currentTime);

      const fHarm = audioCtx.createOscillator();
      fHarm.type = "triangle";
      fHarm.frequency.setValueAtTime(87, audioCtx.currentTime);

      const fFilter = audioCtx.createBiquadFilter();
      fFilter.type = "lowpass";
      fFilter.frequency.setValueAtTime(175, audioCtx.currentTime);
      fFilter.Q.setValueAtTime(0.7, audioCtx.currentTime);

      const fGain = audioCtx.createGain();
      fGain.gain.setValueAtTime(0.085, audioCtx.currentTime);

      fSub.connect(fFilter);
      fHarm.connect(fFilter);
      fFilter.connect(fGain);
      fGain.connect(master);

      // 3. Offshore Wind Turbine Gentle Aerodynamic Whoosh
      const wSrc = audioCtx.createBufferSource();
      wSrc.buffer = noiseBuffer;
      wSrc.loop = true;

      const wFilter = audioCtx.createBiquadFilter();
      wFilter.type = "bandpass";
      wFilter.frequency.setValueAtTime(340, audioCtx.currentTime);
      wFilter.Q.setValueAtTime(2.6, audioCtx.currentTime);

      const wLfo = audioCtx.createOscillator();
      wLfo.type = "sine";
      wLfo.frequency.setValueAtTime(0.72, audioCtx.currentTime);
      const wLfoGain = audioCtx.createGain();
      wLfoGain.gain.setValueAtTime(85, audioCtx.currentTime);
      wLfo.connect(wLfoGain);
      wLfoGain.connect(wFilter.frequency);

      const wGain = audioCtx.createGain();
      wGain.gain.setValueAtTime(0.075, audioCtx.currentTime);

      wSrc.connect(wFilter);
      wFilter.connect(wGain);
      wGain.connect(master);

      oSrc.start();
      oLfo.start();
      fSub.start();
      fHarm.start();
      wSrc.start();
      wLfo.start();

      ctx = audioCtx;
      masterGain = master;
      oceanNoiseSrc = oSrc;
      oceanFilter = oFilter;
      oceanLfo = oLfo;
      oceanLfoGain = oLfoGain;
      oceanGain = oGain;
      freighterOscSub = fSub;
      freighterOscHarm = fHarm;
      freighterFilter = fFilter;
      freighterGain = fGain;
      windNoiseSrc = wSrc;
      windFilter = wFilter;
      windLfo = wLfo;
      windLfoGain = wLfoGain;
      windGain = wGain;

      supported = true;
      applyTelemetryToNodes();
      return true;
    } catch {
      supported = false;
      return false;
    }
  };

  const playNotes = (notesHz: readonly number[], spacingSec: number, peakGain: number): void => {
    if (!ctx || !masterGain || disposed || !enabled || externalPaused) return;
    try {
      const baseTime = ctx.currentTime + 0.01;
      for (let i = 0; i < notesHz.length; i++) {
        const freq = notesHz[i];
        const t0 = baseTime + i * spacingSec;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const env = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t0);

        overtone.type = "triangle";
        overtone.frequency.setValueAtTime(freq * 2.0, t0);

        const overGain = ctx.createGain();
        overGain.gain.setValueAtTime(0.18, t0);

        env.gain.setValueAtTime(0.0001, t0);
        env.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.025);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.56);

        osc.connect(env);
        overtone.connect(overGain);
        overGain.connect(env);
        env.connect(masterGain);

        osc.onended = () => {
          try {
            osc.disconnect();
            overtone.disconnect();
            overGain.disconnect();
            env.disconnect();
          } catch {
            // Already disconnected
          }
        };

        osc.start(t0);
        overtone.start(t0);
        osc.stop(t0 + 0.6);
        overtone.stop(t0 + 0.6);
      }
    } catch {
      // Non-fatal chime synthesis guard
    }
  };

  return {
    isEnabled() {
      return enabled && !disposed;
    },
    isSupported() {
      return supported;
    },
    getSnapshot() {
      return {
        enabled: enabled && !disposed,
        supported,
        contextCreated: ctx !== null,
        silencedByPause: externalPaused,
        disposed,
        lastChimePhase
      };
    },
    setEnabled(next: boolean): boolean {
      if (disposed) return false;
      const desired = Boolean(next);
      if (desired) {
        if (!ensureContextGraph()) {
          enabled = false;
          return false;
        }
        enabled = true;
        applyGainState();
        // Gentle Nordic confirmation chime on opt-in when active
        if (!externalPaused) {
          playNotes([523.25, 659.25], 0.09, 0.12);
        }
        return true;
      }
      enabled = false;
      applyGainState();
      return false;
    },
    toggle(): boolean {
      return this.setEnabled(!enabled);
    },
    setExternalPause(paused: boolean): void {
      if (disposed) return;
      const nextPaused = Boolean(paused);
      if (externalPaused === nextPaused) return;
      externalPaused = nextPaused;
      applyGainState();
    },
    updateTelemetry(telemetry: Readonly<NorthSeaFoleyTelemetry>): void {
      latestTelemetry.vesselSpeedKnots = telemetry.vesselSpeedKnots;
      latestTelemetry.renewablePpaPct = telemetry.renewablePpaPct;
      latestTelemetry.turbineBoostFactor = telemetry.turbineBoostFactor;
      latestTelemetry.phase = telemetry.phase;

      if (!ctx || disposed || !enabled || externalPaused) return;
      const nowMs =
        typeof performance !== "undefined" && typeof performance.now === "function"
          ? performance.now()
          : Date.now();
      if (lastTelemetryUpdateMs >= 0 && nowMs - lastTelemetryUpdateMs < 120) return;
      lastTelemetryUpdateMs = nowMs;
      applyTelemetryToNodes();
    },
    triggerPhaseChime(phase: NorthSeaActivityPhaseId): void {
      if (disposed || !enabled || externalPaused || !ctx) return;
      lastChimePhase = phase;
      const notes = PHASE_CHIME_NOTES_HZ[phase] ?? PHASE_CHIME_NOTES_HZ.cbam_verified;
      const spacing = phase === "cbam_verified" ? 0.085 : 0.11;
      const peak = phase === "cbam_verified" ? 0.16 : 0.12;
      playNotes(notes, spacing, peak);
    },
    triggerTourStopCue(stopIndex: number): void {
      if (disposed || !enabled || externalPaused || !ctx) return;
      const idx = ((Math.trunc(stopIndex) % TOUR_CUE_NOTES_HZ.length) + TOUR_CUE_NOTES_HZ.length) % TOUR_CUE_NOTES_HZ.length;
      const rootHz = TOUR_CUE_NOTES_HZ[idx];
      playNotes([rootHz, rootHz * 1.25], 0.08, 0.09);
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      enabled = false;
      externalPaused = true;

      const stoppable: Array<{ stop(): void; disconnect(): void } | null> = [
        oceanNoiseSrc,
        oceanLfo,
        freighterOscSub,
        freighterOscHarm,
        windNoiseSrc,
        windLfo
      ];
      for (const node of stoppable) {
        if (!node) continue;
        try {
          node.stop();
        } catch {
          // Ignore already-stopped nodes
        }
        try {
          node.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }

      const passive: Array<{ disconnect(): void } | null> = [
        oceanFilter,
        oceanLfoGain,
        oceanGain,
        freighterFilter,
        freighterGain,
        windFilter,
        windLfoGain,
        windGain,
        masterGain
      ];
      for (const node of passive) {
        if (!node) continue;
        try {
          node.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }

      if (ctx && typeof ctx.close === "function") {
        void ctx.close().catch(() => {});
      }

      ctx = null;
      masterGain = null;
      oceanNoiseSrc = null;
      oceanFilter = null;
      oceanLfo = null;
      oceanLfoGain = null;
      oceanGain = null;
      freighterOscSub = null;
      freighterOscHarm = null;
      freighterFilter = null;
      freighterGain = null;
      windNoiseSrc = null;
      windFilter = null;
      windLfo = null;
      windLfoGain = null;
      windGain = null;
    }
  };
}
