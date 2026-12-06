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
  droneX: number;
  droneY: number;
  droneZ: number;
  droneYawRad: number;
  dronePitchRad: number;
  droneRollRad: number;
  laserFanIntensity: number;
  laserSweepAngleRad: number;
  engineerHeadYawRad: number;
  engineerHeadPitchRad: number;
  engineerRightArmRaise: number;
  engineerTabletGlow: number;
  engineerBreathOffset: number;
  cbamHaloIntensity: number;
  turbineBoostFactor: number;
}

export const NORTH_SEA_ACTIVITY_PHASES: readonly NorthSeaPhaseSpec[] = [
  {
    id: "co2_tanker",
    stepNumber: "01",
    labelEn: "CO2 Tanker",
    labelVi: "Tàu Vận Chuyển CO2",
    telemetryEn: "MV NORTHERN LIGHTS // APPROACH 11.4 KT",
    telemetryVi: "TÀU MV NORTHERN LIGHTS // TIẾP CẬN 11.4 KT",
    accentHex: "#38bdf8"
  },
  {
    id: "subsea_inject",
    stepNumber: "02",
    labelEn: "Subsea Inject",
    labelVi: "Bơm Lưu Trữ Dưới Đáy Biển",
    telemetryEn: "WELLHEAD 148 BAR // 1.82 MtCO2/YR SEQUESTERING",
    telemetryVi: "GIẾNG BƠM 148 BAR // LƯU TRỮ 1.82 MtCO2/NĂM",
    accentHex: "#10b981"
  },
  {
    id: "drone_audit",
    stepNumber: "03",
    labelEn: "Drone Audit",
    labelVi: "Drone Quét Phát Thải",
    telemetryEn: "OPTICAL CH4 LIDAR // 0.00 PPM FUGITIVE LEAK",
    telemetryVi: "LIDAR QUANG HỌC CH4 // 0.00 PPM RÒ RỈ",
    accentHex: "#22d3ee"
  },
  {
    id: "cbam_verified",
    stepNumber: "04",
    labelEn: "CBAM Verified",
    labelVi: "Chứng Nhận CBAM EU",
    telemetryEn: "EU CBAM REG (EU) 2023/956 // CARBON CREDIT SEALED",
    telemetryVi: "CHỨNG NHẬN CBAM EU 2023/956 // TÍN CHỈ ĐÃ NIÊM PHONG",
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
 * Evaluates deterministic target actor transforms & intensities for a given phase and time.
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
  const breath = Math.sin(elapsedSec * 2.15) * 0.018;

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
      droneX: 4.8 + Math.sin(elapsedSec * 0.72) * 2.2,
      droneY: 10.2 + Math.sin(elapsedSec * 1.45) * 0.35,
      droneZ: -1.6 + Math.cos(elapsedSec * 0.72) * 1.8,
      droneYawRad: -0.65 + Math.sin(elapsedSec * 0.5) * 0.35,
      dronePitchRad: 0.05,
      droneRollRad: Math.cos(elapsedSec * 0.72) * 0.08,
      laserFanIntensity: 0.3,
      laserSweepAngleRad: Math.sin(elapsedSec * 1.9) * 0.32,
      engineerHeadYawRad: -0.34 + Math.sin(elapsedSec * 0.85) * 0.12,
      engineerHeadPitchRad: -0.04,
      engineerRightArmRaise: 0.26 + Math.sin(elapsedSec * 1.4) * 0.06,
      engineerTabletGlow: 0.82,
      engineerBreathOffset: breath,
      cbamHaloIntensity: 0.14,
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
      droneX: -3.6 + Math.sin(elapsedSec * 0.95) * 1.35,
      droneY: 9.6 + Math.sin(elapsedSec * 1.8) * 0.28,
      droneZ: 2.6 + Math.cos(elapsedSec * 0.95) * 1.1,
      droneYawRad: -1.15 + Math.sin(elapsedSec * 0.8) * 0.25,
      dronePitchRad: 0.08,
      droneRollRad: Math.cos(elapsedSec * 0.95) * 0.07,
      laserFanIntensity: 0.42,
      laserSweepAngleRad: Math.sin(elapsedSec * 2.2) * 0.25,
      engineerHeadYawRad: 0.26 + Math.sin(elapsedSec * 1.1) * 0.08,
      engineerHeadPitchRad: -0.08,
      engineerRightArmRaise: 0.62 + Math.sin(elapsedSec * 2.2) * 0.08,
      engineerTabletGlow: 0.96,
      engineerBreathOffset: breath,
      cbamHaloIntensity: 0.32,
      turbineBoostFactor: 1.18
    };
  }

  if (phase === "drone_audit") {
    const orbitAng = elapsedSec * 1.05;
    return {
      phase,
      tankerX: dockedX,
      tankerY: heave * 0.75,
      tankerZ: dockedZ,
      tankerYawRad: dockedYaw,
      tankerRollRad: roll * 0.7,
      tankerPitchRad: pitch * 0.7,
      wakeIntensity: 0.32,
      cryoArmEngage: 0.75,
      injectionActive: 0.42,
      pulseFlowSpeed: 1.4,
      wellheadPressureBar: 112,
      // Swoops prominently across manifold, tanker & offshore corridor with full cyan LiDAR fan
      droneX: -3.2 + Math.sin(orbitAng) * 5.2,
      droneY: 8.6 + Math.sin(elapsedSec * 2.1) * 0.35,
      droneZ: 3.6 + Math.cos(orbitAng) * 2.2,
      droneYawRad: -orbitAng + Math.PI * 0.5,
      dronePitchRad: 0.14,
      droneRollRad: Math.cos(orbitAng) * 0.16,
      laserFanIntensity: 1.0,
      laserSweepAngleRad: Math.sin(elapsedSec * 3.4) * 0.58,
      engineerHeadYawRad: -0.18 + Math.sin(orbitAng) * 0.24,
      engineerHeadPitchRad: 0.14,
      engineerRightArmRaise: 0.52 + Math.sin(elapsedSec * 1.7) * 0.1,
      engineerTabletGlow: 0.92,
      engineerBreathOffset: breath,
      cbamHaloIntensity: 0.24,
      turbineBoostFactor: 1.38
    };
  }

  // Phase 4: cbam_verified
  return {
    phase,
    tankerX: dockedX,
    tankerY: heave * 0.7,
    tankerZ: dockedZ,
    tankerYawRad: dockedYaw,
    tankerRollRad: roll * 0.65,
    tankerPitchRad: pitch * 0.65,
    wakeIntensity: 0.28,
    cryoArmEngage: 0.92,
    injectionActive: 0.55,
    pulseFlowSpeed: 1.55,
    wellheadPressureBar: 136,
    droneX: 2.6 + Math.sin(elapsedSec * 0.65) * 3.2,
    droneY: 11.2 + Math.sin(elapsedSec * 1.4) * 0.3,
    droneZ: 0.4 + Math.cos(elapsedSec * 0.65) * 1.8,
    droneYawRad: -0.35 + Math.sin(elapsedSec * 0.6) * 0.25,
    dronePitchRad: 0.03,
    droneRollRad: Math.cos(elapsedSec * 0.65) * 0.06,
    laserFanIntensity: 0.48,
    laserSweepAngleRad: Math.sin(elapsedSec * 1.6) * 0.22,
    engineerHeadYawRad: 0.04 + Math.sin(elapsedSec * 0.9) * 0.07,
    engineerHeadPitchRad: 0.04,
    engineerRightArmRaise: 0.94 + Math.sin(elapsedSec * 2.4) * 0.05,
    engineerTabletGlow: 1.0,
    engineerBreathOffset: breath,
    cbamHaloIntensity: 1.0,
    turbineBoostFactor: 1.45
  };
}
