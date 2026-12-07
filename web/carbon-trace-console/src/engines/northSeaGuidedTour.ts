import type { NorthSeaActivityPhaseId } from "./northSeaActivityDirector";

export type NorthSeaTourStopId =
  | "shore_power_pier"
  | "freighter_shore_dock"
  | "wind_carbon_capture"
  | "north_sea_overview";

export interface NorthSeaCameraPose {
  theta: number;
  phi: number;
  radius: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

export interface NorthSeaTourStopSpec {
  readonly id: NorthSeaTourStopId;
  readonly stepNumber: string;
  readonly labelEn: string;
  readonly labelVi: string;
  readonly shortLabelEn: string;
  readonly shortLabelVi: string;
  readonly linkedPhase: NorthSeaActivityPhaseId;
  readonly glideSec: number;
  readonly dwellSec: number;
  readonly pose: Readonly<NorthSeaCameraPose>;
}

export interface NorthSeaTourState {
  active: boolean;
  stopIndex: number;
  segmentElapsedSec: number;
  fromPose: NorthSeaCameraPose;
  completedLoops: number;
}

export const NORTH_SEA_DEFAULT_OVERVIEW_POSE: Readonly<NorthSeaCameraPose> = {
  theta: 0.04,
  phi: 1.19,
  radius: 31.4,
  targetX: 0.0,
  targetY: 4.15,
  targetZ: -4.2
};

export const NORTH_SEA_TOUR_STOPS: readonly NorthSeaTourStopSpec[] = [
  {
    id: "shore_power_pier",
    stepNumber: "01",
    labelEn: "Shore-Power Bunkering Arm & CBAM Telemetry Pier",
    labelVi: "Tay Điện Bờ Tự Động & Trạm Telemetry CBAM",
    shortLabelEn: "Shore-Power Pier",
    shortLabelVi: "Cầu Cảng Điện Bờ",
    linkedPhase: "cbam_verified",
    glideSec: 1.1,
    dwellSec: 5.5,
    pose: {
      theta: -0.17,
      phi: 1.18,
      radius: 13.8,
      targetX: 3.95,
      targetY: 3.85,
      targetZ: 6.45
    }
  },
  {
    id: "freighter_shore_dock",
    stepNumber: "02",
    labelEn: "LCO2 Tanker & Subsea Injection Manifold",
    labelVi: "Tàu LCO2 & Giàn Bơm Dưới Đáy Biển",
    shortLabelEn: "LCO2 & Manifold",
    shortLabelVi: "Tàu & Giếng Bơm",
    linkedPhase: "subsea_inject",
    glideSec: 1.75,
    dwellSec: 5.4,
    pose: {
      theta: -0.2,
      phi: 1.18,
      radius: 14.4,
      targetX: -4.4,
      targetY: 2.65,
      targetZ: 4.85
    }
  },
  {
    id: "wind_carbon_capture",
    stepNumber: "03",
    labelEn: "Sniffer Drone, Offshore Wind & H2-CCS Array",
    labelVi: "Drone Phổ IR, Điện Gió & Tổ Hợp H2-CCS",
    shortLabelEn: "Sniffer & H2 Array",
    shortLabelVi: "Drone & Điện Gió",
    linkedPhase: "drone_audit",
    glideSec: 1.75,
    dwellSec: 5.4,
    pose: {
      theta: 0.3,
      phi: 1.16,
      radius: 21.2,
      targetX: 7.4,
      targetY: 5.4,
      targetZ: -6.4
    }
  },
  {
    id: "north_sea_overview",
    stepNumber: "04",
    labelEn: "Full North Sea Corridor Overview",
    labelVi: "Toàn Cảnh Hành Lang Biển Bắc",
    shortLabelEn: "Corridor Overview",
    shortLabelVi: "Toàn Cảnh Biển Bắc",
    linkedPhase: "co2_tanker",
    glideSec: 1.85,
    dwellSec: 5.4,
    pose: {
      theta: 0.04,
      phi: 1.19,
      radius: 31.4,
      targetX: 0.0,
      targetY: 4.15,
      targetZ: -4.2
    }
  }
] as const;

export function cloneCameraPose(pose: Readonly<NorthSeaCameraPose>): NorthSeaCameraPose {
  return {
    theta: pose.theta,
    phi: pose.phi,
    radius: pose.radius,
    targetX: pose.targetX,
    targetY: pose.targetY,
    targetZ: pose.targetZ
  };
}

/**
 * C2-continuous quintic smootherstep: s(0)=0, s(1)=1, s'(0)=s'(1)=0, s''(0)=s''(1)=0.
 * Delivers zero-jerk cinematic camera departures and arrivals across all 4 viewpoints.
 */
export function smootherstep01(t: number): number {
  if (!Number.isFinite(t) || t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Computes shortest signed angular delta between two azimuthal angles in radians.
 */
export function shortestAngleDelta(fromRad: number, toRad: number): number {
  const twoPi = Math.PI * 2;
  let delta = ((toRad - fromRad + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
  if (delta < -Math.PI) delta += twoPi;
  return delta;
}

export function getNorthSeaTourStop(stopIndex: number): NorthSeaTourStopSpec {
  const count = NORTH_SEA_TOUR_STOPS.length;
  const normalized = ((Math.trunc(stopIndex) % count) + count) % count;
  return NORTH_SEA_TOUR_STOPS[normalized];
}

export function createInitialNorthSeaTourState(
  initialPose: Readonly<NorthSeaCameraPose> = NORTH_SEA_DEFAULT_OVERVIEW_POSE
): NorthSeaTourState {
  return {
    active: false,
    stopIndex: 0,
    segmentElapsedSec: 0,
    fromPose: cloneCameraPose(initialPose),
    completedLoops: 0
  };
}

export function startNorthSeaTour(
  currentPose: Readonly<NorthSeaCameraPose>,
  startIndex = 0
): NorthSeaTourState {
  const count = NORTH_SEA_TOUR_STOPS.length;
  const idx = ((Math.trunc(startIndex) % count) + count) % count;
  return {
    active: true,
    stopIndex: idx,
    segmentElapsedSec: 0,
    fromPose: cloneCameraPose(currentPose),
    completedLoops: 0
  };
}

export function cancelNorthSeaTour(state: Readonly<NorthSeaTourState>): NorthSeaTourState {
  if (!state.active) return state as NorthSeaTourState;
  return {
    ...state,
    active: false
  };
}

export function jumpToNorthSeaTourStop(
  state: Readonly<NorthSeaTourState>,
  stopIndex: number,
  currentPose: Readonly<NorthSeaCameraPose>
): NorthSeaTourState {
  const count = NORTH_SEA_TOUR_STOPS.length;
  const idx = ((Math.trunc(stopIndex) % count) + count) % count;
  return {
    ...state,
    active: true,
    stopIndex: idx,
    segmentElapsedSec: 0,
    fromPose: cloneCameraPose(currentPose)
  };
}

export function stepNorthSeaTour(
  state: Readonly<NorthSeaTourState>,
  rawDtSec: number
): NorthSeaTourState {
  if (!state.active) return state as NorthSeaTourState;
  const dt = Number.isFinite(rawDtSec) ? Math.min(Math.max(rawDtSec, 0), 0.05) : 0;
  if (dt === 0) return state as NorthSeaTourState;

  const stop = getNorthSeaTourStop(state.stopIndex);
  const totalSegmentSec = stop.glideSec + stop.dwellSec;
  const nextElapsed = state.segmentElapsedSec + dt;

  if (nextElapsed < totalSegmentSec) {
    return {
      ...state,
      segmentElapsedSec: nextElapsed
    };
  }

  const nextStopIdx = (state.stopIndex + 1) % NORTH_SEA_TOUR_STOPS.length;
  const wrapped = nextStopIdx === 0;
  return {
    active: true,
    stopIndex: nextStopIdx,
    segmentElapsedSec: nextElapsed - totalSegmentSec,
    fromPose: cloneCameraPose(stop.pose),
    completedLoops: wrapped ? state.completedLoops + 1 : state.completedLoops
  };
}

/**
 * Evaluates C2-interpolated spherical orbit + target pose for the active guided tour stop.
 * Accepts an optional pre-allocated `out` object so the 60 FPS WebGL loop allocates ZERO heap objects.
 */
export function evaluateNorthSeaTourPose(
  state: Readonly<NorthSeaTourState>,
  out?: NorthSeaCameraPose
): NorthSeaCameraPose {
  const targetOut: NorthSeaCameraPose = out ?? {
    theta: 0,
    phi: 1.19,
    radius: 31.4,
    targetX: 0,
    targetY: 4.15,
    targetZ: -4.2
  };

  const stop = getNorthSeaTourStop(state.stopIndex);
  const from = state.fromPose;
  const to = stop.pose;

  const glideRatio = stop.glideSec > 0 ? state.segmentElapsedSec / stop.glideSec : 1;
  const alpha = smootherstep01(glideRatio);
  const dTheta = shortestAngleDelta(from.theta, to.theta);

  // Subtle living cinema sway during dwell after arrival (0 at glide end for C1 continuity)
  const dwellElapsed = Math.max(0, state.segmentElapsedSec - stop.glideSec);
  const dwellSway =
    dwellElapsed > 0
      ? Math.sin(dwellElapsed * 0.52) * 0.022 * smootherstep01(dwellElapsed / 0.8)
      : 0;

  targetOut.theta = from.theta + dTheta * alpha + dwellSway;
  targetOut.phi = from.phi + (to.phi - from.phi) * alpha;
  targetOut.radius = from.radius + (to.radius - from.radius) * alpha;
  targetOut.targetX = from.targetX + (to.targetX - from.targetX) * alpha;
  targetOut.targetY = from.targetY + (to.targetY - from.targetY) * alpha;
  targetOut.targetZ = from.targetZ + (to.targetZ - from.targetZ) * alpha;
  return targetOut;
}
