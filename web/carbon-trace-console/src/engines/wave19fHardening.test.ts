import { describe, expect, it } from "vitest";
import viteConfigRaw from "../../vite.config.ts?raw";
import appSourceRaw from "../App.tsx?raw";
import stageSourceRaw from "../components/NorthSeaDecarbStage3D.tsx?raw";
import audioSourceRaw from "./northSeaAudioFoley.ts?raw";
import tourSourceRaw from "./northSeaGuidedTour.ts?raw";
import bloomSourceRaw from "../graphics/northSeaHighGpuBloom.ts?raw";
import renderProfileRaw from "../graphics/northSeaRenderProfile.ts?raw";
import nordicCssRaw from "../styles/nordic.css?raw";
import { resolveNorthSeaRenderProfile } from "../graphics/northSeaRenderProfile";
import {
  NORTH_SEA_DEFAULT_OVERVIEW_POSE,
  NORTH_SEA_TOUR_STOPS,
  NorthSeaCameraPose,
  cancelNorthSeaTour,
  createInitialNorthSeaTourState,
  evaluateNorthSeaTourPose,
  getNorthSeaTourStop,
  jumpToNorthSeaTourStop,
  shortestAngleDelta,
  smootherstep01,
  startNorthSeaTour,
  stepNorthSeaTour
} from "./northSeaGuidedTour";
import {
  AudioContextLikeConstructor,
  createNorthSeaAudioFoley
} from "./northSeaAudioFoley";
import { clampNorthSeaOrbitCamera } from "../components/NorthSeaDecarbStage3D";

const EMOJI_AND_DINGBAT_RE =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]|\p{Extended_Pictographic}/u;

class MockAudioParam {
  value = 0;
  calls: Array<{ method: string; args: number[] }> = [];
  setValueAtTime(v: number, t: number): this {
    this.value = v;
    this.calls.push({ method: "setValueAtTime", args: [v, t] });
    return this;
  }
  setTargetAtTime(v: number, t: number, tau: number): this {
    this.value = v;
    this.calls.push({ method: "setTargetAtTime", args: [v, t, tau] });
    return this;
  }
  exponentialRampToValueAtTime(v: number, t: number): this {
    this.value = v;
    this.calls.push({ method: "exponentialRampToValueAtTime", args: [v, t] });
    return this;
  }
  cancelScheduledValues(t: number): this {
    this.calls.push({ method: "cancelScheduledValues", args: [t] });
    return this;
  }
}

class MockAudioNode {
  connectedTo: unknown[] = [];
  disconnected = false;
  connect(dest: unknown): unknown {
    this.connectedTo.push(dest);
    return dest;
  }
  disconnect(): void {
    this.disconnected = true;
  }
}

class MockGainNode extends MockAudioNode {
  gain = new MockAudioParam();
}

class MockBiquadFilterNode extends MockAudioNode {
  type: BiquadFilterType = "lowpass";
  frequency = new MockAudioParam();
  Q = new MockAudioParam();
}

class MockOscillatorNode extends MockAudioNode {
  type: OscillatorType = "sine";
  frequency = new MockAudioParam();
  started = false;
  stopped = false;
  onended: (() => void) | null = null;
  start(): void {
    this.started = true;
  }
  stop(): void {
    this.stopped = true;
  }
}

class MockBufferSourceNode extends MockAudioNode {
  buffer: unknown = null;
  loop = false;
  started = false;
  stopped = false;
  start(): void {
    this.started = true;
  }
  stop(): void {
    this.stopped = true;
  }
}

class MockAudioContext {
  static instances: MockAudioContext[] = [];
  sampleRate = 44100;
  currentTime = 1.0;
  state: AudioContextState = "running";
  destination = new MockAudioNode();
  suspendCalls = 0;
  resumeCalls = 0;
  closeCalls = 0;
  oscillators: MockOscillatorNode[] = [];
  bufferSources: MockBufferSourceNode[] = [];
  filters: MockBiquadFilterNode[] = [];
  gains: MockGainNode[] = [];

  constructor() {
    MockAudioContext.instances.push(this);
  }

  createGain(): GainNode {
    const g = new MockGainNode();
    this.gains.push(g);
    return g as unknown as GainNode;
  }

  createBiquadFilter(): BiquadFilterNode {
    const f = new MockBiquadFilterNode();
    this.filters.push(f);
    return f as unknown as BiquadFilterNode;
  }

  createOscillator(): OscillatorNode {
    const o = new MockOscillatorNode();
    this.oscillators.push(o);
    return o as unknown as OscillatorNode;
  }

  createBufferSource(): AudioBufferSourceNode {
    const s = new MockBufferSourceNode();
    this.bufferSources.push(s);
    return s as unknown as AudioBufferSourceNode;
  }

  createBuffer(_channels: number, length: number, _sampleRate: number): AudioBuffer {
    const data = new Float32Array(length);
    return {
      getChannelData: () => data
    } as unknown as AudioBuffer;
  }

  suspend(): Promise<void> {
    this.suspendCalls += 1;
    this.state = "suspended";
    return Promise.resolve();
  }

  resume(): Promise<void> {
    this.resumeCalls += 1;
    this.state = "running";
    return Promise.resolve();
  }

  close(): Promise<void> {
    this.closeCalls += 1;
    this.state = "closed";
    return Promise.resolve();
  }
}

describe("Wave 19F Bundle, Preload Hygiene & Zero-Lag Hardening", () => {
  it("configures Vite modulePreload.resolveDependencies excluding lazy docs, deep workbench & postprocessing chunks", () => {
    expect(viteConfigRaw).toContain("modulePreload:");
    expect(viteConfigRaw).toContain("resolveDependencies");
    expect(viteConfigRaw).toContain("ProjectDocsDrawer");
    expect(viteConfigRaw).toContain("project-docs");
    expect(viteConfigRaw).toContain("workbench-deep");
    expect(viteConfigRaw).toContain("three-postprocessing");
    expect(viteConfigRaw).toContain("postprocessing");
    expect(viteConfigRaw).toContain('vite/preload-helper');
  });

  it("clamps shadow maps to <= 1024 on discrete GPU and 512 BasicShadowMap on SwiftShader/integrated GPUs", () => {
    const sw = resolveNorthSeaRenderProfile("ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))", "Google Inc.");
    expect(sw.isSwiftShader).toBe(true);
    expect(sw.renderTier).toBe("balanced-swiftshader");
    expect(sw.shadowMapSize).toBe(512);
    expect(sw.shadowMapMode).toBe("basic");
    expect(sw.enableLazyBloom).toBe(false);
    expect(sw.maxPixelRatio).toBe(1.0);

    const igpu = resolveNorthSeaRenderProfile("ANGLE (Intel, Intel(R) UHD Graphics 770 Direct3D11)", "Google Inc. (Intel)");
    expect(igpu.isSwiftShader).toBe(false);
    expect(igpu.isIntegratedGpu).toBe(true);
    expect(igpu.renderTier).toBe("balanced-swiftshader");
    expect(igpu.shadowMapSize).toBe(512);
    expect(igpu.shadowMapMode).toBe("basic");
    expect(igpu.enableLazyBloom).toBe(false);

    const dgpu = resolveNorthSeaRenderProfile("ANGLE (NVIDIA, NVIDIA GeForce RTX 4080 Direct3D11)", "Google Inc. (NVIDIA)");
    expect(dgpu.isSwiftShader).toBe(false);
    expect(dgpu.isIntegratedGpu).toBe(false);
    expect(dgpu.renderTier).toBe("high-gpu");
    expect(dgpu.shadowMapSize).toBe(1024);
    expect(dgpu.shadowMapSize).toBeLessThanOrEqual(1024);
    expect(dgpu.shadowMapMode).toBe("pcf-soft");
    expect(dgpu.enableLazyBloom).toBe(true);
  });

  it("avoids static postprocessing imports and 2048 shadow maps in NorthSeaDecarbStage3D.tsx", () => {
    expect(stageSourceRaw).not.toMatch(/import\s+[^;]*EffectComposer/);
    expect(stageSourceRaw).not.toMatch(/import\s+[^;]*UnrealBloomPass/);
    expect(stageSourceRaw).not.toMatch(/import\s+[^;]*OutputPass/);
    expect(stageSourceRaw).toContain('import("../graphics/northSeaHighGpuBloom")');
    expect(stageSourceRaw).toContain("THREE.BasicShadowMap");
    expect(stageSourceRaw).not.toMatch(/shadowRes\s*=\s*[^;]*2048/);
    expect(stageSourceRaw).not.toMatch(/mapSize\.set\(\s*2048/);
  });

  it("wraps non-urgent Scope-1/2/3 CBAM/DPP/PCAF computations and preset updates in useDeferredValue + startTransition", () => {
    expect(appSourceRaw).toContain("useDeferredValue");
    expect(appSourceRaw).toContain("startTransition");
    expect(appSourceRaw).toContain("deferredCalcRequest");
    expect(appSourceRaw).toContain("calculateCbam(deferredCalcRequest)");
    expect(appSourceRaw).toContain("calculation: deferredCalcRequest");
  });

  it("enforces zero UI emojis, zero PointLights, zero backdrop-filter, zero external audio URLs & zero SAST sinks", () => {
    const allSources = [
      viteConfigRaw,
      appSourceRaw,
      stageSourceRaw,
      audioSourceRaw,
      tourSourceRaw,
      bloomSourceRaw,
      renderProfileRaw
    ];
    for (const src of allSources) {
      expect(EMOJI_AND_DINGBAT_RE.test(src)).toBe(false);
      expect(src).not.toMatch(/new\s+(?:THREE\.)?PointLight\s*\(/);
      expect(src).not.toMatch(/dangerouslySetInnerHTML/);
      expect(src).not.toMatch(/\.innerHTML\b/);
      expect(src).not.toMatch(/\beval\s*\(/);
      expect(src).not.toMatch(/\bnew\s+Function\b/);
    }
    expect(audioSourceRaw).not.toMatch(/https?:\/\/|\.mp3|\.wav|\.ogg/i);
    expect(nordicCssRaw).not.toMatch(/backdrop-filter\s*:(?!\s*none)/i);
  });
});

describe("Wave 19F + Wave 21B 4-Stop Guided Cinematic Camera Tour", () => {
  it("provides 4 bespoke bilingual stops linked to all 4 Living World choreography phases with Shore-Power Pier Stop 01", () => {
    expect(NORTH_SEA_TOUR_STOPS).toHaveLength(4);
    expect(NORTH_SEA_TOUR_STOPS.map((s) => s.stepNumber)).toEqual(["01", "02", "03", "04"]);
    expect(NORTH_SEA_TOUR_STOPS[0].id).toBe("shore_power_pier");
    expect(NORTH_SEA_TOUR_STOPS[0].labelEn).toBe("Shore-Power Bunkering Arm & CBAM Telemetry Pier");
    expect(new Set(NORTH_SEA_TOUR_STOPS.map((s) => s.linkedPhase)).size).toBe(4);
    for (const stop of NORTH_SEA_TOUR_STOPS) {
      expect(stop.labelEn.length).toBeGreaterThan(8);
      expect(stop.labelVi.length).toBeGreaterThan(8);
      expect(stop.glideSec).toBeGreaterThan(0.5);
      expect(stop.dwellSec).toBeGreaterThan(2.0);
      expect(EMOJI_AND_DINGBAT_RE.test(stop.labelEn)).toBe(false);
      expect(EMOJI_AND_DINGBAT_RE.test(stop.labelVi)).toBe(false);
      expect(stop.labelEn.toLowerCase()).not.toContain("auditor");
      expect(stop.labelVi.toLowerCase()).not.toContain("kỹ sư");
    }
  });

  it("satisfies C2 quintic smootherstep boundary, symmetry, zero-slope & shortest-angle invariants", () => {
    expect(smootherstep01(-0.5)).toBe(0);
    expect(smootherstep01(0)).toBe(0);
    expect(smootherstep01(0.5)).toBeCloseTo(0.5, 6);
    expect(smootherstep01(1)).toBe(1);
    expect(smootherstep01(1.8)).toBe(1);

    // C1/C2 flat endpoint check: derivative near 0 and 1 is vanishingly small
    const eps = 1e-3;
    expect(smootherstep01(eps) / eps).toBeLessThan(1e-4);
    expect((1 - smootherstep01(1 - eps)) / eps).toBeLessThan(1e-4);
    expect(smootherstep01(0.25) + smootherstep01(0.75)).toBeCloseTo(1.0, 6);

    // Shortest azimuthal angle wraps across +/- PI
    expect(shortestAngleDelta(3.0, -3.0)).toBeCloseTo(Math.PI * 2 - 6.0, 5);
    expect(shortestAngleDelta(-3.0, 3.0)).toBeCloseTo(-(Math.PI * 2 - 6.0), 5);
  });

  it("glides cleanly across all 4 stops with dt clamping, zero-alloc output mutation, and manual cancellation", () => {
    const init = createInitialNorthSeaTourState(NORTH_SEA_DEFAULT_OVERVIEW_POSE);
    expect(init.active).toBe(false);

    let st = startNorthSeaTour(NORTH_SEA_DEFAULT_OVERVIEW_POSE, 0);
    expect(st.active).toBe(true);
    expect(st.stopIndex).toBe(0);

    // Clamp huge dt spikes to <= 0.05s
    st = stepNorthSeaTour(st, 10.0);
    expect(st.segmentElapsedSec).toBeCloseTo(0.05, 5);

    const scratch: NorthSeaCameraPose = {
      theta: 0,
      phi: 0,
      radius: 0,
      targetX: 0,
      targetY: 0,
      targetZ: 0
    };
    const visited = [st.stopIndex];
    for (let i = 0; i < 650; i++) {
      st = stepNorthSeaTour(st, 0.05);
      const out = evaluateNorthSeaTourPose(st, scratch);
      expect(out).toBe(scratch);
      expect(Number.isFinite(out.radius)).toBe(true);
      if (visited[visited.length - 1] !== st.stopIndex) {
        visited.push(st.stopIndex);
      }
    }

    expect(visited.slice(0, 5)).toEqual([0, 1, 2, 3, 0]);
    expect(st.completedLoops).toBeGreaterThanOrEqual(1);

    const jumped = jumpToNorthSeaTourStop(st, 2, scratch);
    expect(jumped.active).toBe(true);
    expect(jumped.stopIndex).toBe(2);
    expect(getNorthSeaTourStop(2).id).toBe("wind_carbon_capture");

    const cancelled = cancelNorthSeaTour(jumped);
    expect(cancelled.active).toBe(false);
    const frozen = stepNorthSeaTour(cancelled, 0.05);
    expect(frozen).toBe(cancelled);
  });
});

describe("Wave 19F Opt-In Procedural Web Audio North Sea Maritime ESG Foley", () => {
  it("stays muted by default and creates ZERO AudioContext instances until user opts in", () => {
    MockAudioContext.instances.length = 0;
    const foley = createNorthSeaAudioFoley({
      AudioContextCtor: MockAudioContext as unknown as AudioContextLikeConstructor
    });

    expect(foley.isEnabled()).toBe(false);
    expect(foley.isSupported()).toBe(true);
    expect(foley.getSnapshot().contextCreated).toBe(false);
    expect(MockAudioContext.instances).toHaveLength(0);

    // Telemetry and chimes while muted must NOT lazily instantiate AudioContext
    foley.updateTelemetry({
      vesselSpeedKnots: 16,
      renewablePpaPct: 80,
      turbineBoostFactor: 1.25,
      phase: "subsea_inject"
    });
    foley.triggerPhaseChime("cbam_verified");
    expect(MockAudioContext.instances).toHaveLength(0);

    // Opt-in click creates exactly one AudioContext and builds ocean + freighter + wind graph
    expect(foley.toggle()).toBe(true);
    expect(foley.isEnabled()).toBe(true);
    expect(MockAudioContext.instances).toHaveLength(1);
    const ctx = MockAudioContext.instances[0];
    expect(ctx.bufferSources.length).toBeGreaterThanOrEqual(2);
    expect(ctx.oscillators.length).toBeGreaterThanOrEqual(4);
    expect(ctx.filters.length).toBeGreaterThanOrEqual(3);

    // Phase chimes & tour stop cues synthesize smoothly when active
    const oscBefore = ctx.oscillators.length;
    foley.triggerPhaseChime("drone_audit");
    foley.triggerPhaseChime("cbam_verified");
    foley.triggerTourStopCue(1);
    expect(ctx.oscillators.length).toBeGreaterThan(oscBefore);
    expect(foley.getSnapshot().lastChimePhase).toBe("cbam_verified");

    // External pause (tvt:pause-bg-webgl / document.hidden / Docs drawer) silences & suspends immediately
    foley.setExternalPause(true);
    expect(ctx.suspendCalls).toBe(1);
    expect(foley.getSnapshot().silencedByPause).toBe(true);
    const oscWhilePaused = ctx.oscillators.length;
    foley.triggerPhaseChime("co2_tanker");
    expect(ctx.oscillators.length).toBe(oscWhilePaused);

    // Unpause resumes AudioContext smoothly
    foley.setExternalPause(false);
    expect(ctx.resumeCalls).toBe(1);

    // Dispose stops all looping voices and closes AudioContext cleanly
    foley.dispose();
    expect(foley.isEnabled()).toBe(false);
    expect(foley.getSnapshot().disposed).toBe(true);
    expect(ctx.closeCalls).toBe(1);
    expect(foley.setEnabled(true)).toBe(false);
  });

  it("degrades to a safe zero-throw no-op fallback when AudioContext is absent", () => {
    const foley = createNorthSeaAudioFoley({ AudioContextCtor: null });
    expect(foley.isSupported()).toBe(false);
    expect(foley.isEnabled()).toBe(false);
    expect(foley.setEnabled(true)).toBe(false);
    expect(foley.toggle()).toBe(false);
    expect(() => foley.setExternalPause(true)).not.toThrow();
    expect(() => foley.triggerPhaseChime("cbam_verified")).not.toThrow();
    expect(() => foley.triggerTourStopCue(0)).not.toThrow();
    expect(() => foley.dispose()).not.toThrow();
  });
});

describe("Wave 22 360-Degree North Sea Harbor Orbit, Sea-Level Clearance & CAD Controls", () => {
  it("allows overhead top-down polar tilt, clears rear Maasvlakte dunes & sea surface, and clamps pan target", () => {
    const seaLow = clampNorthSeaOrbitCamera(0, 0.2, 18, 0.16, 30, 0, 4, 0);
    expect(seaLow.camY).toBeGreaterThanOrEqual(1.75);
    expect(seaLow.phi).toBeCloseTo(0.16, 4);

    const rearDune = clampNorthSeaOrbitCamera(0, 2.0, -32, 1.35, 30, 80, -4, -90);
    expect(rearDune.camY).toBeGreaterThanOrEqual(4.4);
    expect(rearDune.targetX).toBe(26);
    expect(rearDune.targetY).toBe(1.2);
    expect(rearDune.targetZ).toBe(-18);

    expect(stageSourceRaw).toContain("contextmenu");
    expect(stageSourceRaw).toContain("setPointerCapture");
    expect(stageSourceRaw).toContain("lastPinchDist");
    expect(stageSourceRaw).toContain('touchAction = "none"');
  });
});
