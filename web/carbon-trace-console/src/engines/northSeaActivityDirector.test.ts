import { describe, expect, it } from "vitest";
import directorSourceRaw from "./northSeaActivityDirector.ts?raw";
import actorsSourceRaw from "../graphics/livingNorthSeaActors.ts?raw";
import tourSourceRaw from "./northSeaGuidedTour.ts?raw";
import {
  DEFAULT_PHASE_DURATION_SEC,
  NORTH_SEA_ACTIVITY_PHASES,
  createInitialNorthSeaActivityState,
  evaluateNorthSeaChoreography,
  getNextNorthSeaPhase,
  getNorthSeaPhaseSpec,
  selectNorthSeaPhase,
  stepNorthSeaActivity,
  toggleNorthSeaAutoCycle
} from "./northSeaActivityDirector";

describe("North Sea Living World Activity Director (Wave 21B Non-Human Port Robotics)", () => {
  it("exposes all 4 bilingual choreography phases with zero UI emojis and zero human-auditor labels", () => {
    expect(NORTH_SEA_ACTIVITY_PHASES).toHaveLength(4);
    expect(NORTH_SEA_ACTIVITY_PHASES.map((p) => p.id)).toEqual([
      "co2_tanker",
      "subsea_inject",
      "drone_audit",
      "cbam_verified"
    ]);
    expect(NORTH_SEA_ACTIVITY_PHASES[0].labelEn).toBe("CO2 Tanker");
    expect(NORTH_SEA_ACTIVITY_PHASES[1].labelEn).toBe("Subsea Inject");
    expect(NORTH_SEA_ACTIVITY_PHASES[2].labelEn).toBe("Drone Audit");
    expect(NORTH_SEA_ACTIVITY_PHASES[3].labelEn).toBe("CBAM Verified");

    const emojiPattern = /\p{Extended_Pictographic}/u;
    for (const phase of NORTH_SEA_ACTIVITY_PHASES) {
      expect(phase.labelEn.length).toBeGreaterThan(3);
      expect(phase.labelVi.length).toBeGreaterThan(3);
      expect(phase.telemetryEn.length).toBeGreaterThan(8);
      expect(phase.telemetryVi.length).toBeGreaterThan(8);
      expect(emojiPattern.test(phase.labelEn)).toBe(false);
      expect(emojiPattern.test(phase.labelVi)).toBe(false);
      expect(emojiPattern.test(phase.telemetryEn)).toBe(false);
      expect(emojiPattern.test(phase.telemetryVi)).toBe(false);
      expect(phase.telemetryEn.toLowerCase()).not.toContain("auditor");
      expect(phase.telemetryVi.toLowerCase()).not.toContain("kỹ sư");
    }
  });

  it("initializes cleanly and transitions deterministically on manual select and auto-cycle toggle", () => {
    const init = createInitialNorthSeaActivityState(true);
    expect(init.activePhase).toBe("co2_tanker");
    expect(init.autoCycle).toBe(true);
    expect(init.phaseDurationSec).toBe(DEFAULT_PHASE_DURATION_SEC);
    expect(init.cycleCount).toBe(0);

    const manual = selectNorthSeaPhase(init, "subsea_inject");
    expect(manual.activePhase).toBe("subsea_inject");
    expect(manual.autoCycle).toBe(false);
    expect(manual.phaseElapsedSec).toBe(0);

    const resumed = toggleNorthSeaAutoCycle(manual);
    expect(resumed.autoCycle).toBe(true);
    expect(resumed.activePhase).toBe("subsea_inject");

    const paused = toggleNorthSeaAutoCycle(resumed);
    expect(paused.autoCycle).toBe(false);
  });

  it("clamps dt to <= 0.05s and cycles smoothly through all 4 phases with wrap-around counting", () => {
    let st = createInitialNorthSeaActivityState(true, 2.0);
    // Large dt spike must be clamped to 0.05s (never skipping phases!)
    st = stepNorthSeaActivity(st, 5.0);
    expect(st.activePhase).toBe("co2_tanker");
    expect(st.phaseElapsedSec).toBeCloseTo(0.05, 5);

    const visited = [st.activePhase];
    for (let i = 0; i < 165; i++) {
      st = stepNorthSeaActivity(st, 0.05);
      if (visited[visited.length - 1] !== st.activePhase) {
        visited.push(st.activePhase);
      }
    }

    expect(visited.slice(0, 5)).toEqual([
      "co2_tanker",
      "subsea_inject",
      "drone_audit",
      "cbam_verified",
      "co2_tanker"
    ]);
    expect(st.cycleCount).toBeGreaterThanOrEqual(1);
    expect(getNextNorthSeaPhase("cbam_verified")).toBe("co2_tanker");
    expect(getNorthSeaPhaseSpec("drone_audit").stepNumber).toBe("03");
  });

  it("holds active phase steadily when auto-cycle is disabled", () => {
    let st = selectNorthSeaPhase(createInitialNorthSeaActivityState(true, 2.0), "drone_audit");
    for (let i = 0; i < 100; i++) {
      st = stepNorthSeaActivity(st, 0.05);
    }
    expect(st.activePhase).toBe("drone_audit");
    expect(st.phaseElapsedSec).toBeCloseTo(5.0, 2);
    expect(st.cycleCount).toBe(0);
  });

  it("drives distinct non-human choreography across Tanker, Cold-Ironing/Subsea Inject, IR Sniffer Drone, and CBAM Pier", () => {
    const tankerEarly = evaluateNorthSeaChoreography("co2_tanker", 0.5, 0.2);
    const tankerLate = evaluateNorthSeaChoreography("co2_tanker", 4.5, 4.5);
    const inject = evaluateNorthSeaChoreography("subsea_inject", 2.0, 1.2);
    const drone = evaluateNorthSeaChoreography("drone_audit", 2.0, 1.2);
    const verified = evaluateNorthSeaChoreography("cbam_verified", 2.0, 1.2);

    // Phase 1: CO2 Tanker glides closer to manifold along +X with active wake & shore arm standby
    expect(tankerLate.tankerX).toBeGreaterThan(tankerEarly.tankerX + 1.5);
    expect(tankerEarly.wakeIntensity).toBeGreaterThan(inject.wakeIntensity);
    expect(tankerEarly.shoreArmEngage).toBeLessThan(inject.shoreArmEngage);

    // Phase 2: Subsea Inject maximizes injection pulses, cryo arm lock, cold-ironing arm & 4.8 MW power
    expect(inject.injectionActive).toBe(1.0);
    expect(inject.cryoArmEngage).toBe(1.0);
    expect(inject.wellheadPressureBar).toBeGreaterThan(140);
    expect(inject.pulseFlowSpeed).toBeGreaterThan(tankerEarly.pulseFlowSpeed * 2);
    expect(inject.shoreArmEngage).toBeGreaterThanOrEqual(0.95);
    expect(inject.shorePowerMw).toBeGreaterThanOrEqual(4.5);

    // Phase 3: Emissions-Sniffer Drone maximizes cyan optical LiDAR & amber IR plume spectrometer
    expect(drone.laserFanIntensity).toBe(1.0);
    expect(drone.irSpectrometerIntensity).toBe(1.0);
    expect(drone.laserFanIntensity).toBeGreaterThan(inject.laserFanIntensity);
    expect(drone.irSpectrometerIntensity).toBeGreaterThan(tankerEarly.irSpectrometerIntensity);

    // Phase 4: CBAM Verified locks cold-ironing arm at 1.0, illuminates Rotterdam CBAM totem & halos
    expect(verified.cbamHaloIntensity).toBe(1.0);
    expect(verified.cbamHaloIntensity).toBeGreaterThan(drone.cbamHaloIntensity);
    expect(verified.shoreArmEngage).toBe(1.0);
    expect(verified.totemGlowIntensity).toBe(1.0);
    expect(verified.shoreEnergyFlowSpeed).toBeGreaterThan(tankerEarly.shoreEnergyFlowSpeed * 2);
  });

  it("enforces Wave 21B non-human machinery purity, zero PointLights, zero UI emojis, and zero SAST anti-patterns", () => {
    const emojiPattern = /\p{Extended_Pictographic}/u;
    for (const src of [directorSourceRaw, actorsSourceRaw, tourSourceRaw]) {
      expect(src).not.toMatch(/\bPointLight\b/);
      expect(src).not.toMatch(/dangerouslySetInnerHTML/);
      expect(src).not.toMatch(/\.innerHTML\b/);
      expect(src).not.toMatch(/\beval\s*\(/);
      expect(src).not.toMatch(/\bnew\s+Function\b/);
      expect(emojiPattern.test(src)).toBe(false);
      // Wave 21B guard: zero cartoon human auditor figure or body-part meshes remain
      expect(src).not.toMatch(/engineerGroup|esg_auditor_deck|skinMat|hairCap|hatDome|scleraMat/i);
    }
  });
});
