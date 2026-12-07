export type NorthSeaActivityPhaseId =
  | "co2_tanker"
  | "subsea_inject"
  | "drone_audit"
  | "cbam_verified";

export interface NorthSeaPhaseSpec {
  id: NorthSeaActivityPhaseId;
  stepNumber: string;
  labelEn: string;
  labelVi: string;
  telemetryEn: string;
  telemetryVi: string;
  accentHex: string;
}

export interface NorthSeaActivityState {
  activePhase: NorthSeaActivityPhaseId;
  autoCycle: boolean;
  phaseElapsedSec: number;
  phaseDurationSec: number;
  cycleCount: number;
}

export interface NorthSeaChoreographyFrame {
  phase: NorthSeaActivityPhaseId;
  tankerX: number;
  tankerY: number;
  tankerZ: number;
  tankerYawRad: number;
  tankerRollRad: number;
  tankerPitchRad: number;
  wakeIntensity: number;
  cryoArmEngage: number;
  injectionActive: number;
  pulseFlowSpeed: number;
  wellheadPressureBar: number;
  shoreArmEngage: number;
  shoreArmSlewOffsetRad: number;
  shoreEnergyFlowSpeed: number;
  shorePowerMw: number;
  totemGlowIntensity: number;
  droneX: number;
  droneY: number;
  droneZ: number;
  droneYawRad: number;
  dronePitchRad: number;
  droneRollRad: number;
  laserFanIntensity: number;
  irSpectrometerIntensity: number;
  laserSweepAngleRad: number;
  cbamHaloIntensity: number;
  turbineBoostFactor: number;
}

export const NORTH_SEA_ACTIVITY_PHASES: readonly NorthSeaPhaseSpec[] = [
  {
    id: "co2_tanker",
    stepNumber: "01",
    labelEn: "CO2 Tanker",
    labelVi: "Tàu CO2 & Bến Điện",
    telemetryEn: "MV NORTHERN LIGHTS // BERTHING 11.4 KT · SHORE-ARM STANDBY",
    telemetryVi: "MV NORTHERN LIGHTS // CẬP BẾN 11.4 KT · TAY ĐIỆN BỜ SẴN SÀNG",
    accentHex: "#38bdf8"
  },
  {
    id: "subsea_inject",
    stepNumber: "02",
    labelEn: "Subsea Inject",
    labelVi: "Bơm CO2 & Điện Bờ",
    telemetryEn: "COLD-IRONING 4.8 MW // WELLHEAD 148 BAR · 1.82 MtCO2/YR",
    telemetryVi: "ĐIỆN BỜ 4.8 MW // GIẾNG BƠM 148 BAR · 1.82 MtCO2/NĂM",
    accentHex: "#10b981"
  },
  {
    id: "drone_audit",
    stepNumber: "03",
    labelEn: "Drone Audit",
    labelVi: "Drone Quét Phổ IR",
    telemetryEn: "IR PLUME SNIFFER DRONE // 0.00 PPM FUNNEL & H2-CCS AUDIT",
    telemetryVi: "DRONE QUÉT PHỔ IR KHÍ THẢI // 0.00 PPM ỐNG KHÓI & H2-CCS",
    accentHex: "#22d3ee"
  },
  {
    id: "cbam_verified",
    stepNumber: "04",
    labelEn: "CBAM Verified",
    labelVi: "Chứng Nhận CBAM EU",
    telemetryEn: "ROTTERDAM CBAM PIER // COLD-IRONING & CH3OH BUNKERING SEALED",
    telemetryVi: "CẦU CẢNG CBAM ROTTERDAM // ĐIỆN BỜ & BƠM CH3OH ĐÃ NIÊM PHONG",
    accentHex: "#eab308"
  }
] as const;

export const DEFAULT_PHASE_DURATION_SEC = 8.0;

const PHASE_INDEX_MAP: Record<NorthSeaActivityPhaseId, number> = {
  co2_tanker: 0,
  subsea_inject: 1,
  drone_audit: 2,
  cbam_verified: 3
};

export function getNorthSeaPhaseSpec(phaseId: NorthSeaActivityPhaseId): NorthSeaPhaseSpec {
  return NORTH_SEA_ACTIVITY_PHASES[PHASE_INDEX_MAP[phaseId]];
}

export function getNextNorthSeaPhase(
  phaseId: NorthSeaActivityPhaseId
): NorthSeaActivityPhaseId {
  const idx = PHASE_INDEX_MAP[phaseId];
  return NORTH_SEA_ACTIVITY_PHASES[(idx + 1) % NORTH_SEA_ACTIVITY_PHASES.length].id;
}

export function createInitialNorthSeaActivityState(
  autoCycle = true,
  phaseDurationSec = DEFAULT_PHASE_DURATION_SEC
): NorthSeaActivityState {
  const safeDuration =
    Number.isFinite(phaseDurationSec) && phaseDurationSec >= 2.0
      ? phaseDurationSec
      : DEFAULT_PHASE_DURATION_SEC;
  return {
    activePhase: "co2_tanker",
    autoCycle,
    phaseElapsedSec: 0,
    phaseDurationSec: safeDuration,
    cycleCount: 0
  };
}

export function selectNorthSeaPhase(
  state: NorthSeaActivityState,
  phaseId: NorthSeaActivityPhaseId
): NorthSeaActivityState {
  return {
    ...state,
    activePhase: phaseId,
    autoCycle: false,
    phaseElapsedSec: 0
  };
}

export function toggleNorthSeaAutoCycle(
  state: NorthSeaActivityState
): NorthSeaActivityState {
  return {
    ...state,
    autoCycle: !state.autoCycle
  };
}

export function stepNorthSeaActivity(
  state: NorthSeaActivityState,
  rawDtSec: number
): NorthSeaActivityState {
  const dt = Number.isFinite(rawDtSec) ? Math.min(Math.max(rawDtSec, 0), 0.05) : 0;
  if (dt === 0) return state;

  const nextElapsed = state.phaseElapsedSec + dt;
  if (!state.autoCycle || nextElapsed < state.phaseDurationSec) {
    return {
      ...state,
      phaseElapsedSec: nextElapsed
    };
  }

  const nextPhase = getNextNorthSeaPhase(state.activePhase);
  const wrapped = nextPhase === "co2_tanker";
  return {
    ...state,
    activePhase: nextPhase,
    phaseElapsedSec: nextElapsed - state.phaseDurationSec,
    cycleCount: wrapped ? state.cycleCount + 1 : state.cycleCount
  };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep01(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

/**
 * Evaluates deterministic target non-human machinery & agent transforms for a given phase and time.
 * All returned values are pure scalars so WebGL consumers allocate zero heap objects per frame.
 */
export function evaluateNorthSeaChoreography(
  phase: NorthSeaActivityPhaseId,
  elapsedSec: number,
  phaseElapsedSec: number
): NorthSeaChoreographyFrame {
  const heave = Math.sin(elapsedSec * 1.85) * 0.065;
  const roll = Math.sin(elapsedSec * 1.35 + 0.5) * 0.028;
  const pitch = Math.cos(elapsedSec * 1.15) * 0.016;

  // Base moored coordinates beside the offshore CO2 injection manifold at (-4.5, 0, +3.6)
  const dockedX = -6.85;
  const dockedZ = 5.25;
  const dockedYaw = -0.32;

  if (phase === "co2_tanker") {
    // Glides smoothly from foreground-left open basin toward the injection manifold (100% inside frame!)
    const approachProgress = smoothstep01(0.24 + (phaseElapsedSec / 5.2) * 0.76);
    const tankerX = -9.15 + approachProgress * (dockedX - -9.15);
    const tankerZ = 5.65 + approachProgress * (dockedZ - 5.65);
    return {
      phase,
      tankerX,
      tankerY: heave,
      tankerZ,
      tankerYawRad: -0.16 + approachProgress * (dockedYaw - -0.16),
      tankerRollRad: roll * 1.35,
      tankerPitchRad: pitch * 1.3,
      wakeIntensity: 0.95 - approachProgress * 0.25,
      cryoArmEngage: 0.14,
      injectionActive: 0.18,
      pulseFlowSpeed: 0.95,
      wellheadPressureBar: 44,
      shoreArmEngage: 0.32 + approachProgress * 0.24,
      shoreArmSlewOffsetRad: Math.sin(elapsedSec * 0.7) * 0.08,
      shoreEnergyFlowSpeed: 0.9,
      shorePowerMw: 1.4,
      totemGlowIntensity: 0.82,
      droneX: 3.1 + Math.sin(elapsedSec * 0.72) * 2.4,
      droneY: 8.6 + Math.sin(elapsedSec * 1.45) * 0.3,
      droneZ: 2.2 + Math.cos(elapsedSec * 0.72) * 1.8,
      droneYawRad: -0.65 + Math.sin(elapsedSec * 0.5) * 0.35,
      dronePitchRad: 0.05,
      droneRollRad: Math.cos(elapsedSec * 0.72) * 0.08,
      laserFanIntensity: 0.48,
      irSpectrometerIntensity: 0.42,
      laserSweepAngleRad: Math.sin(elapsedSec * 1.9) * 0.32,
      cbamHaloIntensity: 0.18,
      turbineBoostFactor: 1.0
    };
  }

  if (phase === "subsea_inject") {
    return {
      phase,
      tankerX: dockedX + Math.sin(elapsedSec * 0.7) * 0.06,
      tankerY: heave * 0.8,
      tankerZ: dockedZ,
      tankerYawRad: dockedYaw,
      tankerRollRad: roll * 0.75,
      tankerPitchRad: pitch * 0.75,
      wakeIntensity: 0.38,
      cryoArmEngage: 1.0,
      injectionActive: 1.0,
      pulseFlowSpeed: 2.65,
      wellheadPressureBar: 148,
      shoreArmEngage: 0.96,
      shoreArmSlewOffsetRad: Math.sin(elapsedSec * 0.6) * 0.025,
      shoreEnergyFlowSpeed: 2.45,
      shorePowerMw: 4.8,
      totemGlowIntensity: 0.96,
      droneX: -2.4 + Math.sin(elapsedSec * 0.95) * 1.8,
      droneY: 8.4 + Math.sin(elapsedSec * 1.8) * 0.26,
      droneZ: 3.8 + Math.cos(elapsedSec * 0.95) * 1.3,
      droneYawRad: -1.15 + Math.sin(elapsedSec * 0.8) * 0.25,
      dronePitchRad: 0.08,
      droneRollRad: Math.cos(elapsedSec * 0.95) * 0.07,
      laserFanIntensity: 0.62,
      irSpectrometerIntensity: 0.58,
      laserSweepAngleRad: Math.sin(elapsedSec * 2.2) * 0.28,
      cbamHaloIntensity: 0.38,
      turbineBoostFactor: 1.22
    };
  }

  if (phase === "drone_audit") {
    const orbitAng = elapsedSec * 1.02;
    return {
      phase,
      tankerX: dockedX,
      tankerY: heave * 0.75,
      tankerZ: dockedZ,
      tankerYawRad: dockedYaw,
      tankerRollRad: roll * 0.7,
      tankerPitchRad: pitch * 0.7,
      wakeIntensity: 0.32,
      cryoArmEngage: 0.78,
      injectionActive: 0.48,
      pulseFlowSpeed: 1.45,
      wellheadPressureBar: 112,
      shoreArmEngage: 0.86,
      shoreArmSlewOffsetRad: Math.sin(elapsedSec * 0.8) * 0.03,
      shoreEnergyFlowSpeed: 1.75,
      shorePowerMw: 3.6,
      totemGlowIntensity: 0.92,
      // Swoops prominently across freighter funnel, cold-ironing pier & offshore H2-CCS towers
      droneX: 0.4 + Math.sin(orbitAng) * 5.4,
      droneY: 7.45 + Math.sin(elapsedSec * 2.1) * 0.32,
      droneZ: 4.8 + Math.cos(orbitAng) * 2.6,
      droneYawRad: -orbitAng + Math.PI * 0.5,
      dronePitchRad: 0.14,
      droneRollRad: Math.cos(orbitAng) * 0.15,
      laserFanIntensity: 1.0,
      irSpectrometerIntensity: 1.0,
      laserSweepAngleRad: Math.sin(elapsedSec * 3.2) * 0.54,
      cbamHaloIntensity: 0.28,
      turbineBoostFactor: 1.38
    };
  }

  // Phase 4: cbam_verified — Cold-Ironing Arm fully coupled + CBAM Totem sealed + Sniffer Drone overhead
  return {
    phase,
    tankerX: dockedX,
    tankerY: heave * 0.7,
    tankerZ: dockedZ,
    tankerYawRad: dockedYaw,
    tankerRollRad: roll * 0.65,
    tankerPitchRad: pitch * 0.65,
    wakeIntensity: 0.28,
    cryoArmEngage: 0.94,
    injectionActive: 0.62,
    pulseFlowSpeed: 1.65,
    wellheadPressureBar: 136,
    shoreArmEngage: 1.0,
    shoreArmSlewOffsetRad: Math.sin(elapsedSec * 0.55) * 0.015,
    shoreEnergyFlowSpeed: 2.6,
    shorePowerMw: 4.8,
    totemGlowIntensity: 1.0,
    // Hovering cleanly in Tour Stop 01 hero frame below HUD ribbon, scanning vessel & pier
    droneX: 2.45 + Math.sin(elapsedSec * 0.72) * 0.75,
    droneY: 6.18 + Math.sin(elapsedSec * 1.65) * 0.18,
    droneZ: 4.55 + Math.cos(elapsedSec * 0.72) * 0.45,
    droneYawRad: -0.48 + Math.sin(elapsedSec * 0.6) * 0.2,
    dronePitchRad: 0.06,
    droneRollRad: Math.cos(elapsedSec * 0.72) * 0.06,
    laserFanIntensity: 0.82,
    irSpectrometerIntensity: 0.88,
    laserSweepAngleRad: Math.sin(elapsedSec * 1.9) * 0.22,
    cbamHaloIntensity: 1.0,
    turbineBoostFactor: 1.45
  };
}
