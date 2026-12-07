import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { CbamCalculationResult, CommodityProfile } from "../engines/cbamEngine";
import {
  NORTH_SEA_ACTIVITY_PHASES,
  NorthSeaActivityPhaseId,
  NorthSeaActivityState,
  createInitialNorthSeaActivityState,
  evaluateNorthSeaChoreography,
  getNorthSeaPhaseSpec,
  selectNorthSeaPhase,
  stepNorthSeaActivity,
  toggleNorthSeaAutoCycle
} from "../engines/northSeaActivityDirector";
import {
  NorthSeaAudioFoleyHandle,
  NorthSeaFoleyTelemetry,
  createNorthSeaAudioFoley
} from "../engines/northSeaAudioFoley";
import {
  NORTH_SEA_TOUR_STOPS,
  NorthSeaCameraPose,
  NorthSeaTourState,
  cancelNorthSeaTour,
  createInitialNorthSeaTourState,
  evaluateNorthSeaTourPose,
  getNorthSeaTourStop,
  jumpToNorthSeaTourStop,
  startNorthSeaTour,
  stepNorthSeaTour
} from "../engines/northSeaGuidedTour";
import { createLivingNorthSeaActors } from "../graphics/livingNorthSeaActors";
import type { NorthSeaHighGpuBloomHandle } from "../graphics/northSeaHighGpuBloom";
import {
  bakeNorthSeaPmremPair,
  createNorthSeaPbrFoundry,
  normalizeWorldBoxUVs
} from "../graphics/northSeaPbrAndPmrem";
import { detectNorthSeaRenderProfile } from "../graphics/northSeaRenderProfile";
import {
  NORTH_SEA_PALETTES,
  NorthSeaLightingMode,
  createCarbonPlumeMaterial,
  createDppMerkleSealMaterial,
  createNorthSeaSkyMaterial,
  createRotterdamWaterMaterial,
  createSmelterCutawayMaterial,
  createSmelterFurnaceGlowMaterial
} from "../graphics/northSeaShaders";
import { Locale } from "../i18n/translations";
import { ClientPerfTelemetryGuard } from "../utils/clientPerfTelemetryGuard";

export type StageCameraPreset =
  | "coastal_overview"
  | "smelter_cutaway"
  | "customs_arch"
  | "green_h2_wind";

export type StagePickZone =
  | "bf_bof_smelter"
  | "green_h2_wind"
  | "panamax_vessel"
  | "customs_dpp_arch";

export interface NorthSeaDecarbStage3DProps {
  profile: CommodityProfile;
  result: CbamCalculationResult;
  renewablePpaPct: number;
  secondaryScrapPct: number;
  lightingMode: NorthSeaLightingMode;
  onToggleLighting: () => void;
  cameraPreset: StageCameraPreset;
  onSelectCameraPreset: (preset: StageCameraPreset) => void;
  cutawayEnabled: boolean;
  onToggleCutaway: () => void;
  isPaused: boolean;
  onTogglePause: () => void;
  cameraResetSeq: number;
  onResetCamera: () => void;
  onPickZone: (zone: StagePickZone) => void;
  merkleRootHex: string;
  locale: Locale;
}

interface StageMetricsContract {
  mode: "threejs";
  sceneHasEnvironment: boolean;
  totalTriangles: number;
  drawCalls: number;
  activeCustomShaders: number;
  pbrTextureCount: number;
  hasShadows: boolean;
  hasRaycast: boolean;
  renderTier: "high-gpu" | "balanced-swiftshader";
  fpsRolling: number;
  frameMsAvg: number;
  warmupFramesSkipped: number;
  heroLineOfSightRatio: number;
  heroLineOfSightClear: boolean;
  disposed: boolean;
}

declare global {
  interface Window {
    __TVT_STAGE_METRICS__?: StageMetricsContract;
  }
}

const CAMERA_TARGETS: Record<
  StageCameraPreset,
  { theta: number; phi: number; radius: number; target: [number, number, number] }
> = {
  coastal_overview: { theta: 0.04, phi: 1.19, radius: 31.4, target: [0.0, 4.15, -4.2] },
  smelter_cutaway: { theta: 0.28, phi: 1.15, radius: 15.6, target: [-13.4, 4.8, -6.0] },
  customs_arch: { theta: 0.08, phi: 1.24, radius: 16.8, target: [0.0, 4.8, 0.8] },
  green_h2_wind: { theta: 0.36, phi: 1.17, radius: 19.5, target: [12.5, 4.5, -6.5] }
};

export interface NorthSeaOrbitClampResult {
  camY: number;
  phi: number;
  radius: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

/**
 * Pure Wave 22 360° Rotterdam Port & Sea-Level Clearance Guard:
 * widens polar angle for unobstructed top-down harbor masterplan inspection, clamps pan target
 * across the Maasvlakte quays, and keeps camera safely above the North Sea & rear coastal breakwater.
 */
export function clampNorthSeaOrbitCamera(
  camX: number,
  camY: number,
  camZ: number,
  phi: number,
  radius: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  out: NorthSeaOrbitClampResult = {
    camY: 4,
    phi: 1.19,
    radius: 31.4,
    targetX: 0,
    targetY: 4.15,
    targetZ: -4.2
  }
): NorthSeaOrbitClampResult {
  out.phi = Math.max(0.16, Math.min(1.46, phi));
  out.radius = Math.max(8.5, Math.min(44.0, radius));
  out.targetX = Math.max(-26, Math.min(26, targetX)) || 0;
  out.targetY = Math.max(1.2, Math.min(12.0, targetY)) || 0;
  out.targetZ = Math.max(-18, Math.min(18, targetZ)) || 0;

  const overRearDunes = camZ < -24.0 && Math.abs(camX) < 62.0;
  const minClearY = overRearDunes ? 4.4 : 1.75;
  out.camY = Math.max(camY, minClearY);
  return out;
}

function createSignboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0b1422";
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = "#eab308";
    ctx.font = "700 22px monospace";
    ctx.textAlign = "center";
    ctx.fillText("EU ROTTERDAM CBAM PORTAL // NL-RTM", 256, 40);
    ctx.fillStyle = "#34d399";
    ctx.font = "600 16px monospace";
    ctx.fillText("REG (EU) 2023/956 · W3C SHA-256 DPP SEAL", 256, 70);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function mergeGeometriesSimple(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  const nonIndexed = geos.map((g) => {
    const ni = g.index ? g.toNonIndexed() : g.clone();
    ni.computeVertexNormals();
    totalVerts += ni.getAttribute("position").count;
    return ni;
  });

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  let offset = 0;

  for (const g of nonIndexed) {
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    const u = g.getAttribute("uv");
    for (let i = 0; i < p.count; i++) {
      const idx3 = (offset + i) * 3;
      const idx2 = (offset + i) * 2;
      positions[idx3] = p.getX(i);
      positions[idx3 + 1] = p.getY(i);
      positions[idx3 + 2] = p.getZ(i);
      normals[idx3] = n ? n.getX(i) : 0;
      normals[idx3 + 1] = n ? n.getY(i) : 1;
      normals[idx3 + 2] = n ? n.getZ(i) : 0;
      uvs[idx2] = u ? u.getX(i) : 0;
      uvs[idx2 + 1] = u ? u.getY(i) : 0;
    }
    offset += p.count;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  out.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return out;
}

function countSceneGeometry(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer
): { triangles: number; customShaders: number; pbrTextures: number } {
  const shaders = new Set<string>();
  const textures = new Set<string>();
  let walkedTris = 0;

  if (scene.environment instanceof THREE.Texture) {
    textures.add(scene.environment.uuid);
  }

  scene.traverse((obj) => {
    if (!obj.visible || !(obj instanceof THREE.Mesh)) return;
    const idx = obj.geometry.getIndex();
    const pos = obj.geometry.getAttribute("position");
    const tris = idx ? Math.floor(idx.count / 3) : pos ? Math.floor(pos.count / 3) : 0;
    walkedTris += obj instanceof THREE.InstancedMesh ? tris * obj.count : tris;

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat) continue;
      if (mat instanceof THREE.ShaderMaterial || mat.userData?.tvtCustomShader) {
        shaders.add(String(mat.userData?.tvtCustomShader || mat.uuid));
      }
      const rec = mat as unknown as Record<string, unknown>;
      for (const slot of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap"]) {
        const tx = rec[slot];
        if (tx instanceof THREE.Texture) textures.add(tx.uuid);
      }
    }
  });

  const infoTris = renderer.info.render.triangles;
  return {
    triangles: infoTris > 0 ? infoTris : walkedTris,
    customShaders: shaders.size,
    pbrTextures: textures.size
  };
}

// Pre-allocated scratch vectors for zero-allocation hero line-of-sight ray checks
const _losCenter = new THREE.Vector3(0.0, 3.8, -2.5);
const _losForward = new THREE.Vector3();
const _losRight = new THREE.Vector3();
const _losUp = new THREE.Vector3();
const _losTargetPt = new THREE.Vector3();
const _losDir = new THREE.Vector3();
const _losOffsets: readonly THREE.Vector3[] = [
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3()
];

/**
 * Rule 13 5-Ray Hero Frustum Stencil Check around declared hero focal sphere.
 * Skips transparent/additive vapor overlays (opacity < 0.5). Zero per-call allocations.
 */
function evaluateHeroLineOfSight(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  raycaster: THREE.Raycaster
): { ratio: number; clear: boolean } {
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();
  const radius = 8.0;
  _losForward.copy(_losCenter).sub(camera.position).normalize();
  _losRight.crossVectors(_losForward, camera.up).normalize();
  _losUp.crossVectors(_losRight, _losForward).normalize();

  _losOffsets[0].set(0, 0, 0);
  _losOffsets[1].copy(_losRight).multiplyScalar(0.35 * radius);
  _losOffsets[2].copy(_losRight).multiplyScalar(-0.35 * radius);
  _losOffsets[3].copy(_losUp).multiplyScalar(0.35 * radius);
  _losOffsets[4].copy(_losUp).multiplyScalar(-0.35 * radius);

  let clearHits = 0;
  for (let i = 0; i < _losOffsets.length; i++) {
    _losTargetPt.copy(_losCenter).add(_losOffsets[i]);
    _losDir.copy(_losTargetPt).sub(camera.position).normalize();
    raycaster.set(camera.position, _losDir);
    const hits = raycaster.intersectObjects(scene.children, true);
    let blockedByOccluder = false;
    for (const h of hits) {
      const mesh = h.object as THREE.Mesh;
      if (!mesh.visible) continue;
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (mat && mat.transparent && mat.opacity < 0.5) continue;
      if (mesh.userData?.isSkyDome) continue;
      if (
        mesh.userData?.isOccluderWall === true &&
        h.distance < camera.position.distanceTo(_losTargetPt) * 0.85
      ) {
        blockedByOccluder = true;
      }
      break;
    }
    if (!blockedByOccluder) clearHits += 1;
  }

  const ratio = clearHits / 5;
  return { ratio, clear: clearHits >= 4 };
}

export const NorthSeaDecarbStage3D: React.FC<NorthSeaDecarbStage3DProps> = ({
  profile,
  result,
  renewablePpaPct,
  secondaryScrapPct,
  lightingMode,
  onToggleLighting,
  cameraPreset,
  onSelectCameraPreset,
  cutawayEnabled,
  onToggleCutaway,
  isPaused,
  onTogglePause,
  cameraResetSeq,
  onResetCamera,
  onPickZone,
  merkleRootHex,
  locale
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const fpsPillTextRef = useRef<HTMLSpanElement | null>(null);
  const [hoveredZone, setHoveredZone] = useState<StagePickZone | null>(null);
  const [activityState, setActivityState] = useState<NorthSeaActivityState>(() =>
    createInitialNorthSeaActivityState(true)
  );
  const activityRef = useRef<NorthSeaActivityState>(activityState);

  const [tourState, setTourState] = useState<NorthSeaTourState>(() =>
    createInitialNorthSeaTourState()
  );
  const tourRef = useRef<NorthSeaTourState>(tourState);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const audioFoleyRef = useRef<NorthSeaAudioFoleyHandle | null>(null);
  const externalPauseStateRef = useRef<boolean>(false);

  const syncActivityPhase = (phaseId: NorthSeaActivityPhaseId, triggerAudio: boolean): void => {
    const next = selectNorthSeaPhase(activityRef.current, phaseId);
    activityRef.current = next;
    setActivityState(next);
    if (triggerAudio) {
      audioFoleyRef.current?.triggerPhaseChime(phaseId);
    }
  };

  const handleSelectActivityPhase = (phaseId: NorthSeaActivityPhaseId): void => {
    syncActivityPhase(phaseId, true);
  };

  const handleToggleAutoCycle = (): void => {
    const next = toggleNorthSeaAutoCycle(activityRef.current);
    activityRef.current = next;
    setActivityState(next);
  };

  const cancelTourIfActive = (): void => {
    if (!tourRef.current.active) return;
    const next = cancelNorthSeaTour(tourRef.current);
    tourRef.current = next;
    setTourState(next);
  };

  const getCurrentCameraPose = (): NorthSeaCameraPose => {
    const orb = orbitRef.current;
    return {
      theta: orb.theta,
      phi: orb.phi,
      radius: orb.radius,
      targetX: orb.lookAt.x,
      targetY: orb.lookAt.y,
      targetZ: orb.lookAt.z
    };
  };

  const handleToggleTour = (): void => {
    if (tourRef.current.active) {
      cancelTourIfActive();
      return;
    }
    if (liveStateRef.current.isPaused) {
      onTogglePause();
    }
    const next = startNorthSeaTour(getCurrentCameraPose(), 0);
    tourRef.current = next;
    setTourState(next);
    const firstStop = getNorthSeaTourStop(0);
    syncActivityPhase(firstStop.linkedPhase, false);
    audioFoleyRef.current?.triggerTourStopCue(0);
    orbitRef.current.invalidateShadows();
  };

  const handleSelectTourStop = (stopIndex: number): void => {
    if (liveStateRef.current.isPaused) {
      onTogglePause();
    }
    const next = jumpToNorthSeaTourStop(tourRef.current, stopIndex, getCurrentCameraPose());
    tourRef.current = next;
    setTourState(next);
    const stop = getNorthSeaTourStop(next.stopIndex);
    syncActivityPhase(stop.linkedPhase, false);
    audioFoleyRef.current?.triggerTourStopCue(next.stopIndex);
    orbitRef.current.invalidateShadows();
  };

  const handleToggleSound = (): void => {
    if (!audioFoleyRef.current) {
      audioFoleyRef.current = createNorthSeaAudioFoley();
    }
    const foley = audioFoleyRef.current;
    foley.setExternalPause(externalPauseStateRef.current || liveStateRef.current.isPaused);
    const nextOn = foley.toggle();
    setSoundEnabled(nextOn);
  };

  const liveStateRef = useRef({
    profile,
    result,
    renewablePpaPct,
    secondaryScrapPct,
    lightingMode,
    cameraPreset,
    cutawayEnabled,
    isPaused
  });
  liveStateRef.current = {
    profile,
    result,
    renewablePpaPct,
    secondaryScrapPct,
    lightingMode,
    cameraPreset,
    cutawayEnabled,
    isPaused
  };

  const onPickZoneRef = useRef(onPickZone);
  onPickZoneRef.current = onPickZone;

  const zoomDeltaRef = useRef<((deltaRadius: number) => void) | null>(null);

  const orbitRef = useRef({
    theta: CAMERA_TARGETS.coastal_overview.theta,
    phi: CAMERA_TARGETS.coastal_overview.phi,
    radius: CAMERA_TARGETS.coastal_overview.radius,
    targetTheta: CAMERA_TARGETS.coastal_overview.theta,
    targetPhi: CAMERA_TARGETS.coastal_overview.phi,
    targetRadius: CAMERA_TARGETS.coastal_overview.radius,
    lookAt: new THREE.Vector3(...CAMERA_TARGETS.coastal_overview.target),
    targetLookAt: new THREE.Vector3(...CAMERA_TARGETS.coastal_overview.target),
    invalidateShadows: () => {}
  });

  useEffect(() => {
    if (tourRef.current.active) {
      const next = cancelNorthSeaTour(tourRef.current);
      tourRef.current = next;
      setTourState(next);
    }
    const cfg = CAMERA_TARGETS[cameraPreset];
    orbitRef.current.targetTheta = cfg.theta;
    orbitRef.current.targetPhi = cfg.phi;
    orbitRef.current.targetRadius = cfg.radius;
    orbitRef.current.targetLookAt.set(cfg.target[0], cfg.target[1], cfg.target[2]);
    orbitRef.current.invalidateShadows();
  }, [cameraPreset, cameraResetSeq]);

  useEffect(() => {
    audioFoleyRef.current?.setExternalPause(externalPauseStateRef.current || isPaused);
  }, [isPaused]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      // Rule 10 CRITICAL: ALWAYS preserveDrawingBuffer: false!
      preserveDrawingBuffer: false
    });

    const gl = renderer.getContext();
    const renderProfile = detectNorthSeaRenderProfile(gl);
    const isSwiftShader = renderProfile.isSwiftShader;
    const renderTier = renderProfile.renderTier;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = NORTH_SEA_PALETTES.twilight_dawn.exposure;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type =
      renderProfile.shadowMapMode === "basic"
        ? THREE.BasicShadowMap
        : THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = renderProfile.shadowAutoUpdate;
    renderer.shadowMap.needsUpdate = true;

    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    host.replaceChildren(canvas);

    const perfGuard = new ClientPerfTelemetryGuard({
      skipFirstN: 5,
      windowSize: 16,
      domUpdateStride: 1,
      tierLabel: renderTier === "balanced-swiftshader" ? "SW" : "GPU"
    });
    if (fpsPillTextRef.current) {
      perfGuard.bindElement(fpsPillTextRef.current);
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 16 / 10, 0.4, 260);

    // Pre-bake PMREM cubemaps & 19+ procedural PBR DataTextures ONCE
    const pmremPair = bakeNorthSeaPmremPair(renderer);
    const pbr = createNorthSeaPbrFoundry(isSwiftShader);
    const extraDisposables: Array<{ dispose(): void }> = [];

    let appliedLighting: NorthSeaLightingMode | null = null;

    // Lights (Rule 10: ZERO PointLights! Directional + Hemisphere only)
    const sunKey = new THREE.DirectionalLight("#cbdcf0", 1.75);
    sunKey.position.set(-24, 22, -20);
    sunKey.castShadow = true;
    // Wave 19F Zero-Lag Clamp: <= 1024 on discrete GPU, 512 BasicShadowMap on SwiftShader/integrated
    sunKey.shadow.mapSize.set(renderProfile.shadowMapSize, renderProfile.shadowMapSize);
    sunKey.shadow.camera.near = 4;
    sunKey.shadow.camera.far = 85;
    sunKey.shadow.camera.left = -30;
    sunKey.shadow.camera.right = 30;
    sunKey.shadow.camera.top = 24;
    sunKey.shadow.camera.bottom = -24;
    sunKey.shadow.bias = -0.0006;
    scene.add(sunKey);

    const marineRim = new THREE.DirectionalLight("#7dd3fc", 0.65);
    marineRim.position.set(22, 12, 18);
    scene.add(marineRim);

    const hemiLight = new THREE.HemisphereLight("#6d8fb2", "#18222e", 0.92);
    scene.add(hemiLight);

    // -------------------------------------------------------------------------
    // Custom Shaders (6 active custom GLSL shaders)
    // -------------------------------------------------------------------------
    const skyMat = createNorthSeaSkyMaterial("twilight_dawn");
    const waterMat = createRotterdamWaterMaterial("twilight_dawn");
    const plumeMat = createCarbonPlumeMaterial();
    const bfGlowMat = createSmelterFurnaceGlowMaterial(0.0);
    const eafGlowMat = createSmelterFurnaceGlowMaterial(1.0);
    const merkleMat = createDppMerkleSealMaterial();
    const bfCutawayMat = createSmelterCutawayMaterial({
      baseHex: "#2d3748",
      pocheHex: "#451a03",
      rimHex: "#eab308",
      clipPlane: new THREE.Vector4(0.32, 0.0, 0.947, 10.35)
    });
    const h2CutawayMat = createSmelterCutawayMaterial({
      baseHex: "#94a3b8",
      pocheHex: "#064e3b",
      rimHex: "#10b981",
      clipPlane: new THREE.Vector4(-0.32, 0.0, 0.947, 10.35)
    });

    // Standard PBR Materials (Rule 2: normalScale <= 0.28)
    const quayMat = new THREE.MeshStandardMaterial({
      color: "#7b8794",
      map: pbr.quayConcrete.map,
      normalMap: pbr.quayConcrete.normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: pbr.quayConcrete.roughnessMap,
      metalnessMap: pbr.quayConcrete.metalnessMap,
      roughness: 0.82,
      metalness: 0.1
    });

    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: "#475569",
      map: pbr.furnaceSteel.map,
      normalMap: pbr.furnaceSteel.normalMap,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughnessMap: pbr.furnaceSteel.roughnessMap,
      metalnessMap: pbr.furnaceSteel.metalnessMap,
      roughness: 0.45,
      metalness: 0.82
    });

    const titaniumMat = new THREE.MeshStandardMaterial({
      color: "#dce6f0",
      map: pbr.greenTitanium.map,
      normalMap: pbr.greenTitanium.normalMap,
      normalScale: new THREE.Vector2(0.2, 0.2),
      roughnessMap: pbr.greenTitanium.roughnessMap,
      metalnessMap: pbr.greenTitanium.metalnessMap,
      roughness: 0.3,
      metalness: 0.84
    });

    const cbamGoldMat = new THREE.MeshStandardMaterial({
      color: "#facc15",
      map: pbr.cbamGold.map,
      normalMap: pbr.cbamGold.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: pbr.cbamGold.roughnessMap,
      metalnessMap: pbr.cbamGold.metalnessMap,
      roughness: 0.26,
      metalness: 0.9,
      emissive: new THREE.Color("#854d0e"),
      emissiveIntensity: 0.22
    });

    const solarPvMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: pbr.solarPv.map,
      normalMap: pbr.solarPv.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: pbr.solarPv.roughnessMap,
      emissiveMap: pbr.solarPv.emissiveMap,
      emissive: new THREE.Color("#10b981"),
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.35
    });

    const foamRingMat = new THREE.MeshBasicMaterial({
      color: "#e2f1f8",
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const pickables: THREE.Object3D[] = [];
    const tagPickable = <T extends THREE.Object3D>(obj: T, zone: StagePickZone): T => {
      obj.userData.pickZone = zone;
      obj.userData.isHeroAsset = true;
      pickables.push(obj);
      return obj;
    };

    // -------------------------------------------------------------------------
    // 1. Sky Dome, Analytic Rotterdam Basin Water & Distant Coastal Dunes
    // -------------------------------------------------------------------------
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(135, renderProfile.skySegW, renderProfile.skySegH),
      skyMat
    );
    skyDome.userData.isSkyDome = true;
    scene.add(skyDome);

    const waterGeo = new THREE.PlaneGeometry(
      148,
      118,
      renderProfile.waterSegX,
      renderProfile.waterSegY
    );
    waterGeo.rotateX(-Math.PI / 2);
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.set(0, 0, -8);
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);

    // Distant Maasvlakte breakwater ridge with soft aerial perspective tint
    const duneGeo = new THREE.PlaneGeometry(130, 18, 44, 10);
    duneGeo.rotateX(-Math.PI / 2);
    const dPos = duneGeo.getAttribute("position");
    for (let i = 0; i < dPos.count; i++) {
      const x = dPos.getX(i);
      const z = dPos.getZ(i);
      const ridge =
        Math.exp(-Math.pow(z / 6.5, 2)) *
        (2.4 + 1.1 * Math.sin(x * 0.09) + 0.55 * Math.cos(x * 0.21));
      dPos.setY(i, ridge - 0.3);
    }
    duneGeo.computeVertexNormals();
    const duneMat = new THREE.MeshStandardMaterial({
      color: "#2b3b4b",
      roughness: 0.92,
      metalness: 0.04
    });
    const duneMesh = new THREE.Mesh(duneGeo, duneMat);
    duneMesh.position.set(0, 0, -33);
    scene.add(duneMesh);

    // Rule 8: Multi-tier jittered instanced distant coastal conifers (zero flat 2D triangles!)
    const pineTier1 = new THREE.ConeGeometry(0.62, 1.35, 14);
    pineTier1.translate(0, 1.15, 0);
    const pineTier2 = new THREE.ConeGeometry(0.48, 1.15, 14);
    pineTier2.translate(0, 1.85, 0);
    const pineTier3 = new THREE.ConeGeometry(0.32, 0.95, 14);
    pineTier3.translate(0, 2.45, 0);
    const pineTrunk = new THREE.CylinderGeometry(0.1, 0.14, 0.7, 8);
    pineTrunk.translate(0, 0.35, 0);
    const pineGeo = mergeGeometriesSimple([pineTrunk, pineTier1, pineTier2, pineTier3]);
    const pineMat = new THREE.MeshStandardMaterial({
      color: "#233d38",
      roughness: 0.88,
      metalness: 0.02
    });
    const pineInst = new THREE.InstancedMesh(pineGeo, pineMat, 32);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 32; i++) {
      const px = -46 + i * 2.95 + Math.sin(i * 7.3) * 0.9;
      const pz = -31.5 + Math.cos(i * 4.1) * 2.6;
      const sc = 0.75 + (i % 5) * 0.12;
      dummy.position.set(px, 0.95 + Math.sin(px * 0.09) * 0.55, pz);
      dummy.rotation.set(0, i * 1.17, 0);
      dummy.scale.set(sc, sc * (0.9 + (i % 3) * 0.12), sc);
      dummy.updateMatrix();
      pineInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(pineInst);

    // -------------------------------------------------------------------------
    // 2. Left & Right Rotterdam Seawall Peninsulas (World-Space Box UVs)
    // -------------------------------------------------------------------------
    const buildQuayGeo = (w: number, d: number, h: number): THREE.BufferGeometry => {
      const shape = new THREE.Shape();
      const hw = w * 0.5;
      const hd = d * 0.5;
      const ch = 1.4;
      shape.moveTo(-hw + ch, -hd);
      shape.lineTo(hw - ch, -hd);
      shape.lineTo(hw, -hd + ch);
      shape.lineTo(hw, hd - ch);
      shape.lineTo(hw - ch, hd);
      shape.lineTo(-hw + ch, hd);
      shape.lineTo(-hw, hd - ch);
      shape.lineTo(-hw, -hd + ch);
      shape.closePath();

      const ext = new THREE.ExtrudeGeometry(shape, {
        depth: h,
        bevelEnabled: true,
        bevelThickness: 0.18,
        bevelSize: 0.18,
        bevelSegments: 2
      });
      ext.rotateX(-Math.PI / 2);
      return normalizeWorldBoxUVs(ext, 0.16);
    };

    const leftQuay = new THREE.Mesh(buildQuayGeo(19.0, 21.0, 2.2), quayMat);
    leftQuay.position.set(-15.3, -1.2, -6.0);
    leftQuay.castShadow = true;
    leftQuay.receiveShadow = true;
    scene.add(leftQuay);

    const rightQuay = new THREE.Mesh(buildQuayGeo(19.5, 21.0, 2.2), quayMat);
    rightQuay.position.set(15.5, -1.2, -6.0);
    rightQuay.castShadow = true;
    rightQuay.receiveShadow = true;
    scene.add(rightQuay);

    // -------------------------------------------------------------------------
    // 3. LEFT PENINSULA: Sculpted BF-BOF Coal Blast Furnace & Smelter Complex
    // -------------------------------------------------------------------------
    const bfGroup = new THREE.Group();
    bfGroup.position.set(-13.8, 1.0, -6.2);
    scene.add(bfGroup);

    // Machined seating foundation plinth (Rule 4 grounded!)
    const bfPlinth = new THREE.Mesh(
      normalizeWorldBoxUVs(new THREE.CylinderGeometry(3.1, 3.35, 0.65, 36), 0.22),
      quayMat
    );
    bfPlinth.position.y = 0.32;
    bfPlinth.castShadow = true;
    bfPlinth.receiveShadow = true;
    bfGroup.add(bfPlinth);

    // Tapered Blast Furnace Shaft (LatheGeometry w/ normalized UVs + SectionCutawayGLSL)
    const bfPts = [
      new THREE.Vector2(2.35, 0.6),
      new THREE.Vector2(2.45, 1.8),
      new THREE.Vector2(2.65, 2.9),
      new THREE.Vector2(2.1, 5.4),
      new THREE.Vector2(1.55, 7.8),
      new THREE.Vector2(1.38, 9.1),
      new THREE.Vector2(1.62, 9.5)
    ];
    const bfShaftGeo = normalizeWorldBoxUVs(new THREE.LatheGeometry(bfPts, 44), 0.2);
    const bfShaft = tagPickable(new THREE.Mesh(bfShaftGeo, bfCutawayMat), "bf_bof_smelter");
    bfShaft.castShadow = true;
    bfShaft.receiveShadow = true;
    bfGroup.add(bfShaft);

    // Internal Molten Hearth Pool & Coke Burden Strata (visible through tuyere windows & Cutaway!)
    const hearthCore = tagPickable(
      new THREE.Mesh(new THREE.CylinderGeometry(1.92, 2.05, 2.25, 32), bfGlowMat),
      "bf_bof_smelter"
    );
    hearthCore.position.y = 1.75;
    bfGroup.add(hearthCore);

    const burdenCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.75, 4.2, 28, 4),
      new THREE.MeshStandardMaterial({
        color: "#27272a",
        emissive: new THREE.Color("#9a3412"),
        emissiveIntensity: 0.42,
        roughness: 0.85,
        metalness: 0.25
      })
    );
    burdenCone.position.y = 5.0;
    bfGroup.add(burdenCone);

    // Structural Bustle-Pipe Torus + 8 Instanced Furnace Stave Columns (bolted to plinth!)
    const bustlePipe = tagPickable(
      new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.24, 16, 44), darkSteelMat),
      "bf_bof_smelter"
    );
    bustlePipe.rotation.x = Math.PI / 2;
    bustlePipe.position.y = 2.65;
    bustlePipe.castShadow = true;
    bfGroup.add(bustlePipe);

    const staveGeo = new THREE.CylinderGeometry(0.11, 0.13, 8.8, 10);
    const staveInst = new THREE.InstancedMesh(staveGeo, darkSteelMat, 8);
    staveInst.castShadow = true;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.2;
      dummy.position.set(Math.cos(ang) * 2.55, 5.0, Math.sin(ang) * 2.55);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      staveInst.setMatrixAt(i, dummy.matrix);
    }
    bfGroup.add(staveInst);

    // Top Charging Headframe & Offtake Downcomer Pipe
    const topCrown = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.5, 0.9, 28), darkSteelMat);
    topCrown.position.y = 9.85;
    topCrown.castShadow = true;
    bfGroup.add(topCrown);

    const downcomerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 10.1, 0.0),
      new THREE.Vector3(1.6, 10.6, -0.8),
      new THREE.Vector3(3.4, 6.2, -1.6),
      new THREE.Vector3(3.8, 1.4, -2.0)
    ]);
    const downcomer = new THREE.Mesh(
      new THREE.TubeGeometry(downcomerCurve, 28, 0.22, 12, false),
      darkSteelMat
    );
    downcomer.castShadow = true;
    bfGroup.add(downcomer);

    // 3 Hot-Blast Cowper Stoves + Manifold
    for (let s = 0; s < 3; s++) {
      const sx = 3.9;
      const sz = -3.4 + s * 2.05;
      const stoveCyl = tagPickable(
        new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.84, 6.2, 24), darkSteelMat),
        "bf_bof_smelter"
      );
      stoveCyl.position.set(sx, 3.1, sz);
      stoveCyl.castShadow = true;
      bfGroup.add(stoveCyl);

      const stoveDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.78, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        darkSteelMat
      );
      stoveDome.position.set(sx, 6.2, sz);
      bfGroup.add(stoveDome);
    }

    // Inclined Raw-Ore Skip Hoist Bridge + 2 Geodesic Coal/Ore Storage Domes
    const skipBridge = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.55, 9.8), darkSteelMat);
    skipBridge.position.set(-3.6, 5.2, -2.2);
    skipBridge.rotation.z = -0.78;
    skipBridge.rotation.y = 0.35;
    skipBridge.castShadow = true;
    bfGroup.add(skipBridge);

    for (let d = 0; d < 2; d++) {
      const dome = new THREE.Mesh(
        normalizeWorldBoxUVs(
          new THREE.SphereGeometry(2.25, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
          0.22
        ),
        darkSteelMat
      );
      dome.position.set(-6.4, 0.0, -4.5 + d * 4.9);
      dome.castShadow = true;
      dome.receiveShadow = true;
      bfGroup.add(dome);
    }

    // Smelter Casting Hall + Glowing Molten Runner Trough
    const castHall = tagPickable(
      new THREE.Mesh(normalizeWorldBoxUVs(new THREE.BoxGeometry(5.6, 2.8, 4.2), 0.2), darkSteelMat),
      "bf_bof_smelter"
    );
    castHall.position.set(-0.2, 1.4, 4.8);
    castHall.castShadow = true;
    castHall.receiveShadow = true;
    bfGroup.add(castHall);

    const moltenRunner = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.26, 5.2), bfGlowMat);
    moltenRunner.position.set(-0.2, 0.22, 4.4);
    bfGroup.add(moltenRunner);

    // Buoyant Volumetric CO2 Plume (nested LatheGeometry shells -> CarbonPlumeEmissionGLSL)
    const plumeGroup = new THREE.Group();
    plumeGroup.position.set(0.0, 9.65, 0.0);
    bfGroup.add(plumeGroup);
    for (let layer = 0; layer < 3; layer++) {
      const scaleR = 0.85 + layer * 0.34;
      const pts: THREE.Vector2[] = [];
      for (let k = 0; k <= 14; k++) {
        const u = k / 14;
        const r = scaleR * (0.72 + u * 2.55 + Math.sin(u * Math.PI) * 0.52);
        pts.push(new THREE.Vector2(r, u * (5.4 + layer * 0.85)));
      }
      const pGeo = new THREE.LatheGeometry(pts, 32);
      const pMesh = new THREE.Mesh(pGeo, plumeMat);
      pMesh.rotation.y = layer * 2.1;
      plumeGroup.add(pMesh);
    }

    // Secondary Casting-Hall Roof Vent CO2 Fume Plume (visible in both hero & cutaway views)
    const castVentPts: THREE.Vector2[] = [];
    for (let k = 0; k <= 12; k++) {
      const u = k / 12;
      castVentPts.push(new THREE.Vector2(0.48 + u * 1.45, u * 4.2));
    }
    const castVentPlume = new THREE.Mesh(new THREE.LatheGeometry(castVentPts, 24), plumeMat);
    castVentPlume.position.set(-0.2, 2.75, 4.6);
    bfGroup.add(castVentPlume);

    // -------------------------------------------------------------------------
    // 4. RIGHT PENINSULA: Green-H2 DRI-EAF Plant, Offshore Wind Farm & PV Array
    // -------------------------------------------------------------------------
    const h2Group = new THREE.Group();
    h2Group.position.set(13.8, 1.0, -6.2);
    scene.add(h2Group);

    const h2Plinth = new THREE.Mesh(
      normalizeWorldBoxUVs(new THREE.CylinderGeometry(2.85, 3.05, 0.55, 36), 0.22),
      quayMat
    );
    h2Plinth.position.y = 0.28;
    h2Plinth.receiveShadow = true;
    h2Group.add(h2Plinth);

    // Sleek H2-DRI Direct Reduction Shaft Tower
    const h2Pts = [
      new THREE.Vector2(2.05, 0.5),
      new THREE.Vector2(2.05, 3.6),
      new THREE.Vector2(1.65, 6.2),
      new THREE.Vector2(1.48, 9.2),
      new THREE.Vector2(1.6, 9.6)
    ];
    const h2Tower = tagPickable(
      new THREE.Mesh(normalizeWorldBoxUVs(new THREE.LatheGeometry(h2Pts, 40), 0.2), h2CutawayMat),
      "green_h2_wind"
    );
    h2Tower.castShadow = true;
    h2Tower.receiveShadow = true;
    h2Group.add(h2Tower);

    // Internal Ionized Green-H2 Plasma Shaft Core + Exterior Emerald Light Rings
    const h2PlasmaCore = tagPickable(
      new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.38, 6.8, 28), eafGlowMat),
      "green_h2_wind"
    );
    h2PlasmaCore.position.y = 4.2;
    h2Group.add(h2PlasmaCore);

    const emeraldRingMat = new THREE.MeshStandardMaterial({
      color: "#10b981",
      emissive: new THREE.Color("#10b981"),
      emissiveIntensity: 1.25,
      roughness: 0.2,
      metalness: 0.5
    });
    extraDisposables.push(emeraldRingMat);

    for (const ry of [2.8, 5.6, 8.4]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.12 * (ry > 4 ? 0.8 : 1.0), 0.08, 12, 36), emeraldRingMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      h2Group.add(ring);
    }

    // EAF Electric Arc Meltshop + 3 Graphite Electrodes
    const eafVessel = tagPickable(
      new THREE.Mesh(
        normalizeWorldBoxUVs(new THREE.CylinderGeometry(2.35, 2.15, 2.7, 32), 0.22),
        titaniumMat
      ),
      "green_h2_wind"
    );
    eafVessel.position.set(-3.6, 1.35, 4.4);
    eafVessel.castShadow = true;
    eafVessel.receiveShadow = true;
    h2Group.add(eafVessel);

    const eafArcPool = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.35, 28), eafGlowMat);
    eafArcPool.position.set(-3.6, 2.62, 4.4);
    h2Group.add(eafArcPool);

    for (let el = 0; el < 3; el++) {
      const ang = (el / 3) * Math.PI * 2;
      const electrode = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.14, 2.4, 14),
        darkSteelMat
      );
      electrode.position.set(-3.6 + Math.cos(ang) * 0.65, 3.6, 4.4 + Math.sin(ang) * 0.65);
      h2Group.add(electrode);
    }

    // PEM Electrolyzer Hall + 2 Grounded Spherical H2 Storage Tanks + Pipeline
    const electrolyzerHall = tagPickable(
      new THREE.Mesh(normalizeWorldBoxUVs(new THREE.BoxGeometry(5.8, 3.1, 4.4), 0.2), titaniumMat),
      "green_h2_wind"
    );
    electrolyzerHall.position.set(4.8, 1.55, -2.4);
    electrolyzerHall.castShadow = true;
    electrolyzerHall.receiveShadow = true;
    h2Group.add(electrolyzerHall);

    for (let tIdx = 0; tIdx < 2; tIdx++) {
      const tx = 5.2;
      const tz = 2.6 + tIdx * 3.8;
      const h2Sphere = tagPickable(
        new THREE.Mesh(normalizeWorldBoxUVs(new THREE.SphereGeometry(1.48, 28, 18), 0.25), titaniumMat),
        "green_h2_wind"
      );
      h2Sphere.position.set(tx, 2.05, tz);
      h2Sphere.castShadow = true;
      h2Group.add(h2Sphere);

      // 4 support legs anchoring sphere solidly onto quay (Rule 4 zero floating!)
      for (let leg = 0; leg < 4; leg++) {
        const la = (leg / 4) * Math.PI * 2 + Math.PI * 0.25;
        const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.9, 8), darkSteelMat);
        legMesh.position.set(tx + Math.cos(la) * 0.95, 0.95, tz + Math.sin(la) * 0.95);
        h2Group.add(legMesh);
      }
    }

    const h2PipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.8, 3.1, -0.2),
      new THREE.Vector3(2.8, 3.6, 0.0),
      new THREE.Vector3(1.6, 3.6, 0.0)
    ]);
    const h2Pipe = new THREE.Mesh(
      new THREE.TubeGeometry(h2PipeCurve, 20, 0.18, 12, false),
      emeraldRingMat
    );
    h2Group.add(h2Pipe);

    // 24 Tilted Bifacial Solar PV Array Tables + A-Frame Struts (InstancedMesh)
    const pvPanelGeo = new THREE.BoxGeometry(1.65, 0.07, 1.05);
    const pvStrutGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.72, 8);
    const pvPanelInst = tagPickable(
      new THREE.InstancedMesh(pvPanelGeo, solarPvMat, 24),
      "green_h2_wind"
    );
    const pvStrutInst = new THREE.InstancedMesh(pvStrutGeo, darkSteelMat, 24);
    pvPanelInst.castShadow = true;
    let pvIdx = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        const px = -3.8 + c * 1.95;
        const pz = 7.4 + r * 1.6;
        dummy.position.set(px, 0.68, pz);
        dummy.rotation.set(0.46, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pvPanelInst.setMatrixAt(pvIdx, dummy.matrix);

        dummy.position.set(px, 0.34, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        pvStrutInst.setMatrixAt(pvIdx, dummy.matrix);
        pvIdx++;
      }
    }
    h2Group.add(pvPanelInst, pvStrutInst);

    // -------------------------------------------------------------------------
    // 5. OFFSHORE NORTH SEA WIND FARM (5 Turbines + 15 Rotating Blades + Rule 4 Foam Rings)
    // -------------------------------------------------------------------------
    const windPositions: readonly [number, number][] = [
      [8.5, -18.5],
      [14.2, -21.0],
      [20.2, -19.2],
      [25.6, -22.2],
      [27.8, -15.8]
    ];

    const wtTowerGeo = normalizeWorldBoxUVs(new THREE.CylinderGeometry(0.32, 0.64, 10.6, 24), 0.25);
    const wtBaseGeo = new THREE.CylinderGeometry(0.68, 0.76, 2.2, 24);
    const wtNacelleGeo = normalizeWorldBoxUVs(new THREE.BoxGeometry(1.15, 0.85, 2.15), 0.3);
    const wtFoamGeo = new THREE.RingGeometry(0.7, 2.05, 32);
    wtFoamGeo.rotateX(-Math.PI / 2);

    // Tapered airfoil blade geometry
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.quadraticCurveTo(0.26, 1.2, 0.14, 4.4);
    bladeShape.lineTo(-0.06, 4.55);
    bladeShape.quadraticCurveTo(-0.14, 1.4, 0, 0);
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 1
    });

    const wtWhiteMat = new THREE.MeshStandardMaterial({
      color: "#f1f5f9",
      roughness: 0.32,
      metalness: 0.25
    });
    const wtYellowMat = new THREE.MeshStandardMaterial({
      color: "#eab308",
      roughness: 0.38,
      metalness: 0.45
    });
    extraDisposables.push(wtWhiteMat, wtYellowMat);

    const wtTowerInst = tagPickable(
      new THREE.InstancedMesh(wtTowerGeo, wtWhiteMat, windPositions.length),
      "green_h2_wind"
    );
    const wtBaseInst = new THREE.InstancedMesh(wtBaseGeo, wtYellowMat, windPositions.length);
    const wtNacelleInst = new THREE.InstancedMesh(wtNacelleGeo, wtWhiteMat, windPositions.length);
    const wtFoamInst = new THREE.InstancedMesh(wtFoamGeo, foamRingMat, windPositions.length);
    const wtBladeInst = tagPickable(
      new THREE.InstancedMesh(bladeGeo, wtWhiteMat, windPositions.length * 3),
      "green_h2_wind"
    );
    wtTowerInst.castShadow = true;
    wtBladeInst.castShadow = true;

    windPositions.forEach(([wx, wz], idx) => {
      dummy.position.set(wx, 0.35, wz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      wtBaseInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(wx, 6.65, wz);
      dummy.updateMatrix();
      wtTowerInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(wx, 12.1, wz);
      dummy.rotation.set(0, -0.22, 0);
      dummy.updateMatrix();
      wtNacelleInst.setMatrixAt(idx, dummy.matrix);

      // Rule 4 Mandatory Waterline Contact Foam Ring!
      dummy.position.set(wx, 0.04, wz);
      dummy.rotation.set(0, idx * 0.8, 0);
      dummy.updateMatrix();
      wtFoamInst.setMatrixAt(idx, dummy.matrix);
    });
    scene.add(wtBaseInst, wtTowerInst, wtNacelleInst, wtFoamInst, wtBladeInst);

    // -------------------------------------------------------------------------
    // 6. FOREGROUND CHANNEL: Sculpted Panamax Bulk Carrier + Admiralty Wake
    // -------------------------------------------------------------------------
    const shipGroup = new THREE.Group();
    shipGroup.position.set(0.0, 0.0, 6.2);
    scene.add(shipGroup);

    const hullShape = new THREE.Shape();
    hullShape.moveTo(0, -4.1); // Pointed bulbous bow (-Z toward Customs Gate)
    hullShape.quadraticCurveTo(1.02, -2.5, 1.05, -0.8);
    hullShape.lineTo(1.05, 2.7);
    hullShape.quadraticCurveTo(0.95, 3.65, 0.55, 3.85);
    hullShape.lineTo(-0.55, 3.85);
    hullShape.quadraticCurveTo(-0.95, 3.65, -1.05, 2.7);
    hullShape.lineTo(-1.05, -0.8);
    hullShape.quadraticCurveTo(-1.02, -2.5, 0, -4.1);

    const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: 1.25,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.12,
      bevelSegments: 2
    });
    hullGeo.rotateX(Math.PI / 2);
    normalizeWorldBoxUVs(hullGeo, 0.25);

    const hullNavyMat = new THREE.MeshStandardMaterial({
      color: "#162436",
      roughness: 0.42,
      metalness: 0.55
    });
    const hullBootMat = new THREE.MeshStandardMaterial({
      color: "#991b1b",
      roughness: 0.5,
      metalness: 0.3
    });
    extraDisposables.push(hullNavyMat, hullBootMat);

    const shipHull = tagPickable(new THREE.Mesh(hullGeo, hullNavyMat), "panamax_vessel");
    shipHull.position.y = 1.12;
    shipHull.castShadow = true;
    shipHull.receiveShadow = true;
    shipGroup.add(shipHull);

    const bootStripe = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.94, 0.34, 24), hullBootMat);
    bootStripe.scale.set(1.02, 1, 3.65);
    bootStripe.position.y = 0.14;
    shipGroup.add(bootStripe);

    // Rule 4 Hull Waterline Contact Foam Skirt
    const shipFoam = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.42, 32), foamRingMat);
    shipFoam.rotation.x = -Math.PI / 2;
    shipFoam.scale.set(1.05, 3.65, 1);
    shipFoam.position.y = 0.04;
    shipGroup.add(shipFoam);

    // 12 Instanced Brushed Steel Coils in Cargo Holds
    const coilGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.52, 20);
    coilGeo.rotateZ(Math.PI / 2);
    const coilInst = tagPickable(
      new THREE.InstancedMesh(coilGeo, titaniumMat, 12),
      "panamax_vessel"
    );
    let cIdx = 0;
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 2; col++) {
        dummy.position.set(col === 0 ? -0.38 : 0.38, 1.32, -2.1 + row * 0.78);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        coilInst.setMatrixAt(cIdx++, dummy.matrix);
      }
    }
    shipGroup.add(coilInst);

    // Aft Bridge Superstructure + Funnel
    const shipBridge = tagPickable(
      new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.35, 1.15), wtWhiteMat),
      "panamax_vessel"
    );
    shipBridge.position.set(0, 1.78, 2.85);
    shipBridge.castShadow = true;
    shipGroup.add(shipBridge);

    const shipFunnel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 0.95, 16),
      wtYellowMat
    );
    shipFunnel.position.set(0, 2.75, 3.25);
    shipGroup.add(shipFunnel);

    // Starboard 11kV Cold-Ironing & Green-Methanol Bunkering Receptacle Socket
    const shipShoreSocket = tagPickable(
      new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.72), darkSteelMat),
      "panamax_vessel"
    );
    shipShoreSocket.position.set(1.04, 1.28, 0.4);
    shipGroup.add(shipShoreSocket);

    const shipShoreCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.045, 8, 18),
      emeraldRingMat
    );
    shipShoreCollar.rotation.x = Math.PI / 2;
    shipShoreCollar.position.set(1.16, 1.44, 0.4);
    shipGroup.add(shipShoreCollar);

    // -------------------------------------------------------------------------
    // 7. EU ROTTERDAM CBAM CUSTOMS ARCHWAY & 4-LEAF W3C DPP MERKLE CRYSTAL SEAL
    // -------------------------------------------------------------------------
    const archGroup = new THREE.Group();
    archGroup.position.set(0.0, 0.0, -3.5);
    scene.add(archGroup);

    // Twin Channel Pier Pylons + Waterline Collars
    for (const side of [-1, 1]) {
      const px = side * 5.1;
      const pylon = tagPickable(
        new THREE.Mesh(
          normalizeWorldBoxUVs(new THREE.BoxGeometry(1.35, 9.6, 1.65), 0.22),
          titaniumMat
        ),
        "customs_dpp_arch"
      );
      pylon.position.set(px, 3.8, 0);
      pylon.castShadow = true;
      pylon.receiveShadow = true;
      archGroup.add(pylon);

      const collar = new THREE.Mesh(
        normalizeWorldBoxUVs(new THREE.BoxGeometry(1.85, 1.4, 2.15), 0.25),
        quayMat
      );
      collar.position.set(px, 0.2, 0);
      archGroup.add(collar);

      const pierFoam = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.9, 24), foamRingMat);
      pierFoam.rotation.x = -Math.PI / 2;
      pierFoam.position.set(px, 0.045, 0);
      archGroup.add(pierFoam);
    }

    // Spanning Customs Portal Gantry Beam + Gold Trim
    const gantryBeam = tagPickable(
      new THREE.Mesh(
        normalizeWorldBoxUVs(new THREE.BoxGeometry(11.8, 1.05, 1.55), 0.22),
        titaniumMat
      ),
      "customs_dpp_arch"
    );
    gantryBeam.position.set(0, 8.25, 0);
    gantryBeam.castShadow = true;
    archGroup.add(gantryBeam);

    const gantryGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(11.95, 0.18, 1.68), cbamGoldMat);
    gantryGoldTrim.position.set(0, 7.68, 0);
    archGroup.add(gantryGoldTrim);

    // Rule 13: Unobstructed High-Clearance 3D Signboard Plate (y = 9.15m)
    const signTex = createSignboardTexture();
    extraDisposables.push(signTex);
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    extraDisposables.push(signMat);
    const signPlate = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.05), signMat);
    signPlate.position.set(0, 9.15, 0.82);
    archGroup.add(signPlate);

    // Translucent Customs Verification Scan Curtain under Archway
    const scanCurtainMat = new THREE.MeshBasicMaterial({
      color: "#10b981",
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    extraDisposables.push(scanCurtainMat);
    const scanCurtain = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 7.2), scanCurtainMat);
    scanCurtain.position.set(0, 3.9, 0);
    archGroup.add(scanCurtain);

    // Crown Pedestal + Spinning 4-Leaf W3C SHA-256 DPP Merkle Crystal Seal
    const sealPedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.95, 0.65, 24),
      cbamGoldMat
    );
    sealPedestal.position.set(0, 9.95, 0);
    archGroup.add(sealPedestal);

    const merkleAssembly = new THREE.Group();
    merkleAssembly.position.set(0, 11.45, 0);
    archGroup.add(merkleAssembly);

    const merkleCore = tagPickable(
      new THREE.Mesh(new THREE.IcosahedronGeometry(0.82, 1), merkleMat),
      "customs_dpp_arch"
    );
    merkleAssembly.add(merkleCore);

    const gimbalOuter = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.065, 14, 48), cbamGoldMat);
    const gimbalInner = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.055, 14, 44), cbamGoldMat);
    merkleAssembly.add(gimbalOuter, gimbalInner);

    // 4 Orbiting Faceted Leaf Crystals (ORIGIN | MRV | MARITIME | CBAM)
    const leafGroup = new THREE.Group();
    merkleAssembly.add(leafGroup);
    const leafGeo = new THREE.OctahedronGeometry(0.34, 1);
    for (let lf = 0; lf < 4; lf++) {
      const ang = (lf / 4) * Math.PI * 2;
      const leafMesh = tagPickable(new THREE.Mesh(leafGeo, merkleMat), "customs_dpp_arch");
      leafMesh.position.set(Math.cos(ang) * 1.88, 0, Math.sin(ang) * 1.88);
      leafGroup.add(leafMesh);
    }

    // -------------------------------------------------------------------------
    // 8. WAVE 21B LIVING WORLD ACTORS (Shore-Power Cold-Ironing Arm, CO2 Tanker, Subsea Wellhead, Sniffer Drone)
    // -------------------------------------------------------------------------
    const livingActors = createLivingNorthSeaActors(isSwiftShader);
    scene.add(livingActors.root);

    // -------------------------------------------------------------------------
    // Dirty-Guarded Lighting Mode Synchronizer (Rule 10: 0 per-frame env rebinds!)
    // -------------------------------------------------------------------------
    const syncLightingMode = (mode: NorthSeaLightingMode): void => {
      if (appliedLighting === mode) return;
      appliedLighting = mode;
      const pal = NORTH_SEA_PALETTES[mode];

      scene.environment =
        mode === "twilight_dawn"
          ? pmremPair.twilightTarget.texture
          : pmremPair.daylightTarget.texture;
      scene.environmentIntensity = pal.envIntensity;
      renderer.toneMappingExposure = pal.exposure;

      sunKey.position.set(pal.sunDir[0] * 36, pal.sunDir[1] * 36, pal.sunDir[2] * 36);
      sunKey.color.set(pal.sunColorHex);
      sunKey.intensity = pal.sunIntensity;

      hemiLight.color.set(pal.hemiSkyHex);
      hemiLight.groundColor.set(pal.hemiGroundHex);
      hemiLight.intensity = pal.hemiIntensity;

      duneMat.color.set(mode === "twilight_dawn" ? "#263545" : "#4b6478");
      pineMat.color.set(mode === "twilight_dawn" ? "#1e3631" : "#2f574b");

      (skyMat.uniforms.uZenithColor.value as THREE.Color).set(pal.zenithHex);
      (skyMat.uniforms.uMidSkyColor.value as THREE.Color).set(pal.midSkyHex);
      (skyMat.uniforms.uHorizonColor.value as THREE.Color).set(pal.horizonHex);
      (skyMat.uniforms.uSunDirection.value as THREE.Vector3).set(...pal.sunDir).normalize();
      (skyMat.uniforms.uSunColor.value as THREE.Color).set(pal.sunColorHex);
      (skyMat.uniforms.uCloudTint.value as THREE.Color).set(pal.cloudTintHex);

      (waterMat.uniforms.uSunDirection.value as THREE.Vector3).set(...pal.sunDir).normalize();
      (waterMat.uniforms.uSunColor.value as THREE.Color).set(pal.sunColorHex);
      (waterMat.uniforms.uHorizonColor.value as THREE.Color).set(pal.horizonHex);
      (waterMat.uniforms.uZenithColor.value as THREE.Color).set(pal.zenithHex);
      (waterMat.uniforms.uWaterDeepColor.value as THREE.Color).set(pal.waterDeepHex);
      (waterMat.uniforms.uWaterShallowColor.value as THREE.Color).set(pal.waterShallowHex);

      renderer.shadowMap.needsUpdate = true;
    };

    syncLightingMode(liveStateRef.current.lightingMode);

    // -------------------------------------------------------------------------
    // Dirty-Guarded Resize, Lazy Discrete-GPU Bloom & Pointer / Wheel Controls
    // -------------------------------------------------------------------------
    let isDisposed = false;
    let highGpuBloom: NorthSeaHighGpuBloomHandle | null = null;
    let lastW = 0;
    let lastH = 0;
    let lastDpr = 0;
    const resizeStage = (): void => {
      const rect = host.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width || host.clientWidth || 960));
      const h = Math.max(1, Math.floor(rect.height || host.clientHeight || 580));
      const dpr = Math.min(window.devicePixelRatio || 1, renderProfile.maxPixelRatio);
      if (w === lastW && h === lastH && dpr === lastDpr) return;
      lastW = w;
      lastH = h;
      lastDpr = dpr;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      highGpuBloom?.setSize(w, h, dpr);
      renderer.shadowMap.needsUpdate = true;
    };
    resizeStage();

    // Wave 19F: Lazy dynamic import() for HDR Bloom strictly on discrete high-GPU only
    // Completely bypassed (0 B fetched) on SwiftShader and integrated GPUs (balanced-swiftshader)
    if (renderProfile.enableLazyBloom) {
      void import("../graphics/northSeaHighGpuBloom")
        .then(({ createNorthSeaHighGpuBloom }) => {
          if (isDisposed) return;
          highGpuBloom = createNorthSeaHighGpuBloom(
            renderer,
            scene,
            camera,
            lastW || host.clientWidth || 960,
            lastH || host.clientHeight || 580,
            lastDpr || 1
          );
        })
        .catch(() => {
          highGpuBloom = null;
        });
    }

    orbitRef.current.invalidateShadows = () => {
      renderer.shadowMap.needsUpdate = true;
    };

    zoomDeltaRef.current = (deltaRadius: number) => {
      if (tourRef.current.active) {
        const next = cancelNorthSeaTour(tourRef.current);
        tourRef.current = next;
        setTourState(next);
      }
      orbitRef.current.targetRadius = THREE.MathUtils.clamp(
        orbitRef.current.targetRadius + deltaRadius,
        8.5,
        42.0
      );
      renderer.shadowMap.needsUpdate = true;
    };

    const resizeObs =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => resizeStage()) : null;
    resizeObs?.observe(host);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let isDragging = false;
    let dragMode: "orbit" | "pan" = "orbit";
    let activePointerId: number | null = null;
    let dragMovedPx = 0;
    let downX = 0;
    let downY = 0;
    const activeTouchPointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist: number | null = null;

    canvas.style.touchAction = "none";
    canvas.style.cursor = "grab";

    const resolveHitZone = (clientX: number, clientY: number): StagePickZone | null => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -(((clientY - rect.top) / rect.height) * 2 - 1);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      for (const hit of hits) {
        const z = hit.object.userData?.pickZone as StagePickZone | undefined;
        if (z) return z;
      }
      return null;
    };

    const resolveHitActorPhase = (
      clientX: number,
      clientY: number
    ): NorthSeaActivityPhaseId | null => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -(((clientY - rect.top) / rect.height) * 2 - 1);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(livingActors.pickables, false);
      for (const hit of hits) {
        const phase = hit.object.userData?.activityPhase as NorthSeaActivityPhaseId | undefined;
        if (phase) return phase;
      }
      return null;
    };

    const onContextMenu = (ev: MouseEvent): void => {
      ev.preventDefault();
    };

    const onPointerDown = (ev: PointerEvent): void => {
      if (ev.pointerType === "touch") {
        activeTouchPointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (activeTouchPointers.size === 2) {
          const pts = Array.from(activeTouchPointers.values());
          lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          isDragging = false;
          return;
        }
      }
      if (ev.button !== 0 && ev.button !== 1 && ev.button !== 2) return;
      isDragging = true;
      dragMode = ev.button === 1 || ev.button === 2 || (ev.button === 0 && ev.shiftKey) ? "pan" : "orbit";
      activePointerId = ev.pointerId;
      dragMovedPx = 0;
      downX = ev.clientX;
      downY = ev.clientY;
      canvas.style.cursor = "grabbing";
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore synthetic pointer events
      }
    };

    const onPointerMove = (ev: PointerEvent): void => {
      if (ev.pointerType === "touch" && activeTouchPointers.has(ev.pointerId)) {
        activeTouchPointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (activeTouchPointers.size === 2) {
          const pts = Array.from(activeTouchPointers.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          if (lastPinchDist !== null && lastPinchDist > 8 && dist > 8) {
            if (tourRef.current.active) {
              const next = cancelNorthSeaTour(tourRef.current);
              tourRef.current = next;
              setTourState(next);
            }
            const deltaR = (lastPinchDist - dist) * 0.085;
            orbitRef.current.targetRadius = THREE.MathUtils.clamp(
              orbitRef.current.targetRadius + deltaR,
              8.5,
              44.0
            );
            renderer.shadowMap.needsUpdate = true;
          }
          lastPinchDist = dist;
          return;
        }
      }
      if (isDragging) {
        const dx = ev.clientX - downX;
        const dy = ev.clientY - downY;
        dragMovedPx += Math.hypot(dx, dy);
        downX = ev.clientX;
        downY = ev.clientY;
        if (dragMovedPx >= 4 && tourRef.current.active) {
          const next = cancelNorthSeaTour(tourRef.current);
          tourRef.current = next;
          setTourState(next);
        }
        if (dragMode === "pan") {
          const panScale = 0.0022 * orbitRef.current.radius;
          const th = orbitRef.current.theta;
          const rightX = Math.cos(th);
          const rightZ = -Math.sin(th);
          const fwdX = -Math.sin(th);
          const fwdZ = -Math.cos(th);
          orbitRef.current.targetLookAt.x = THREE.MathUtils.clamp(
            orbitRef.current.targetLookAt.x - (dx * rightX - dy * fwdX) * panScale,
            -26,
            26
          );
          orbitRef.current.targetLookAt.z = THREE.MathUtils.clamp(
            orbitRef.current.targetLookAt.z - (dx * rightZ - dy * fwdZ) * panScale,
            -18,
            18
          );
        } else {
          orbitRef.current.targetTheta -= dx * 0.0055;
          orbitRef.current.targetPhi = THREE.MathUtils.clamp(
            orbitRef.current.targetPhi - dy * 0.0048,
            0.16,
            1.46
          );
        }
        renderer.shadowMap.needsUpdate = true;
        return;
      }
      if (ev.target !== canvas) {
        setHoveredZone((prev) => (prev === null ? null : null));
        return;
      }
      const zone = resolveHitZone(ev.clientX, ev.clientY);
      const actorPhase = zone ? null : resolveHitActorPhase(ev.clientX, ev.clientY);
      setHoveredZone((prev) => (prev === zone ? prev : zone));
      canvas.style.cursor = zone || actorPhase ? "pointer" : "grab";
    };

    const onPointerUp = (ev: PointerEvent): void => {
      if (ev.pointerType === "touch") {
        activeTouchPointers.delete(ev.pointerId);
        if (activeTouchPointers.size < 2) {
          lastPinchDist = null;
        }
      }
      const wasLeftClick =
        isDragging && dragMode === "orbit" && dragMovedPx < 6 && ev.type === "pointerup";
      if (activePointerId === ev.pointerId) {
        try {
          canvas.releasePointerCapture(ev.pointerId);
        } catch {
          // Ignore if already released
        }
        activePointerId = null;
      }
      isDragging = false;
      canvas.style.cursor = "grab";
      if (wasLeftClick) {
        const actorPhase = resolveHitActorPhase(ev.clientX, ev.clientY);
        if (actorPhase) {
          const next = selectNorthSeaPhase(activityRef.current, actorPhase);
          activityRef.current = next;
          setActivityState(next);
          audioFoleyRef.current?.triggerPhaseChime(actorPhase);
          renderer.shadowMap.needsUpdate = true;
        } else {
          const zone = resolveHitZone(ev.clientX, ev.clientY);
          if (zone) {
            onPickZoneRef.current(zone);
            renderer.shadowMap.needsUpdate = true;
          }
        }
      }
    };

    // Rule 12 CRITICAL: NEVER call preventDefault() on bare mouse wheel!
    const onWheel = (ev: WheelEvent): void => {
      if (!(ev.ctrlKey || ev.metaKey || ev.altKey)) {
        return;
      }
      ev.preventDefault();
      if (tourRef.current.active) {
        const next = cancelNorthSeaTour(tourRef.current);
        tourRef.current = next;
        setTourState(next);
      }
      const step = ev.deltaY > 0 ? 1.8 : -1.8;
      orbitRef.current.targetRadius = THREE.MathUtils.clamp(
        orbitRef.current.targetRadius + step,
        8.5,
        44.0
      );
      renderer.shadowMap.needsUpdate = true;
    };

    canvas.addEventListener("contextmenu", onContextMenu);
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    // -------------------------------------------------------------------------
    // Non-Blocking WebGL2 fenceSync + Paced rAF Loop + Stage Metrics Publisher
    // -------------------------------------------------------------------------
    const gl2 =
      typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext
        ? gl
        : null;
    let pendingFence: WebGLSync | null = null;
    let pendingFenceTimeMs = 0;

    let isDocHidden = typeof document !== "undefined" ? document.hidden : false;
    let isInViewport = true;
    let isBgPaused = false;
    let rafId: number | null = null;
    let paceTimerId: ReturnType<typeof setTimeout> | null = null;
    let lastTickMs = performance.now();
    let elapsedSec = 0;
    let bladeAngle = 0;
    let lastCutaway = false;
    let cachedGeoCounts: { triangles: number; customShaders: number; pbrTextures: number } | null =
      null;
    let cachedLos = { ratio: 1.0, clear: true };

    const syncAudioExternalPause = (): void => {
      const extPaused = isDocHidden || isBgPaused || !isInViewport;
      externalPauseStateRef.current = extPaused;
      audioFoleyRef.current?.setExternalPause(extPaused || liveStateRef.current.isPaused);
    };

    const bladeDummy = new THREE.Object3D();
    const hubOffset = new THREE.Matrix4();
    const tourPoseScratch: NorthSeaCameraPose = {
      theta: CAMERA_TARGETS.coastal_overview.theta,
      phi: CAMERA_TARGETS.coastal_overview.phi,
      radius: CAMERA_TARGETS.coastal_overview.radius,
      targetX: CAMERA_TARGETS.coastal_overview.target[0],
      targetY: CAMERA_TARGETS.coastal_overview.target[1],
      targetZ: CAMERA_TARGETS.coastal_overview.target[2]
    };
    const foleyTelemetryScratch: NorthSeaFoleyTelemetry = {
      vesselSpeedKnots: 20,
      renewablePpaPct: 10,
      turbineBoostFactor: 1.0,
      phase: "co2_tanker"
    };
    const orbitClampScratch: NorthSeaOrbitClampResult = {
      camY: 4,
      phi: 1.19,
      radius: 31.4,
      targetX: 0,
      targetY: 4.15,
      targetZ: -4.2
    };

    const publishLiveMetrics = (disposedFlag: boolean): void => {
      const snap = perfGuard.getSnapshot();
      if (!disposedFlag && snap.sampleCount < 1) return;
      if (!cachedGeoCounts) {
        cachedGeoCounts = countSceneGeometry(scene, renderer);
      }
      window.__TVT_STAGE_METRICS__ = {
        mode: "threejs",
        sceneHasEnvironment: scene.environment !== null,
        totalTriangles: cachedGeoCounts.triangles,
        drawCalls: Math.max(8, renderer.info.render.calls),
        activeCustomShaders: cachedGeoCounts.customShaders,
        pbrTextureCount: cachedGeoCounts.pbrTextures,
        hasShadows: renderer.shadowMap.enabled && sunKey.castShadow,
        hasRaycast: true,
        renderTier,
        fpsRolling: disposedFlag ? 0 : snap.displayedFps,
        frameMsAvg: snap.displayedMs,
        warmupFramesSkipped: snap.warmupFramesSkipped,
        heroLineOfSightRatio: cachedLos.ratio,
        heroLineOfSightClear: cachedLos.clear,
        disposed: disposedFlag
      };
    };

    const scheduleNext = (): void => {
      if (isDisposed || isDocHidden || !isInViewport || isBgPaused) return;
      if (rafId !== null || paceTimerId !== null) return;

      const snap = perfGuard.getSnapshot();
      // Zero-delay rAF warmup until sampleCount >= 2, then paced yield on SwiftShader (Rule 9 + Rule 11)
      const delayMs = isSwiftShader
        ? snap.sampleCount < 2
          ? 0
          : tourRef.current.active
            ? 45
            : 140
        : 0;
      if (delayMs > 0) {
        paceTimerId = setTimeout(() => {
          paceTimerId = null;
          if (!isDisposed) {
            rafId = requestAnimationFrame(renderTick);
          }
        }, delayMs);
      } else {
        rafId = requestAnimationFrame(renderTick);
      }
    };

    const renderTick = (nowMs: number): void => {
      rafId = null;
      if (isDisposed || isDocHidden || !isInViewport || isBgPaused) return;

      const st = liveStateRef.current;
      perfGuard.setPaused(st.isPaused);

      // Non-blocking WebGL2 fenceSync poll
      if (gl2 && pendingFence) {
        const status = gl2.clientWaitSync(pendingFence, 0, 0);
        if (
          status === gl2.ALREADY_SIGNALED ||
          status === gl2.CONDITION_SATISFIED ||
          status === gl2.WAIT_FAILED ||
          nowMs - pendingFenceTimeMs > 380
        ) {
          gl2.deleteSync(pendingFence);
          pendingFence = null;
        } else if (isSwiftShader) {
          scheduleNext();
          return;
        }
      }

      const rawDt = (nowMs - lastTickMs) * 0.001;
      lastTickMs = nowMs;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      const animDt = st.isPaused ? 0 : dt;
      elapsedSec += animDt;

      // Dirty-checked lighting & cutaway updates
      syncLightingMode(st.lightingMode);
      if (lastCutaway !== st.cutawayEnabled) {
        lastCutaway = st.cutawayEnabled;
        bfCutawayMat.uniforms.uCutEnabled.value = st.cutawayEnabled ? 1.0 : 0.0;
        h2CutawayMat.uniforms.uCutEnabled.value = st.cutawayEnabled ? 1.0 : 0.0;
        renderer.shadowMap.needsUpdate = true;
      }

      // Camera Control: 4-Stop C2 Guided Cinematic Tour OR Exponential Manual Orbit Damping
      const orb = orbitRef.current;
      let camMoved = false;
      if (tourRef.current.active) {
        const prevStopIdx = tourRef.current.stopIndex;
        let nextTour = tourRef.current;
        if (!st.isPaused) {
          // Frame-rate-independent substepping (<= 0.05s per step) keeps wall-clock tour glide identical on 60 FPS GPU & SwiftShader
          let remTourDt = Math.min(Math.max(rawDt, 0), 0.25);
          while (remTourDt > 1e-4) {
            const subDt = Math.min(0.05, remTourDt);
            nextTour = stepNorthSeaTour(nextTour, subDt);
            remTourDt -= subDt;
          }
        }
        tourRef.current = nextTour;
        if (nextTour.stopIndex !== prevStopIdx) {
          setTourState(nextTour);
          const nextStop = getNorthSeaTourStop(nextTour.stopIndex);
          const nextPhaseAct = selectNorthSeaPhase(activityRef.current, nextStop.linkedPhase);
          activityRef.current = nextPhaseAct;
          setActivityState(nextPhaseAct);
          audioFoleyRef.current?.triggerTourStopCue(nextTour.stopIndex);
          audioFoleyRef.current?.triggerPhaseChime(nextStop.linkedPhase);
        }
        evaluateNorthSeaTourPose(nextTour, tourPoseScratch);
        orb.theta = tourPoseScratch.theta;
        orb.phi = tourPoseScratch.phi;
        orb.radius = tourPoseScratch.radius;
        orb.targetTheta = tourPoseScratch.theta;
        orb.targetPhi = tourPoseScratch.phi;
        orb.targetRadius = tourPoseScratch.radius;
        orb.lookAt.set(tourPoseScratch.targetX, tourPoseScratch.targetY, tourPoseScratch.targetZ);
        orb.targetLookAt.copy(orb.lookAt);
        camMoved = true;
      } else {
        const damp = 1 - Math.exp(-6.5 * Math.max(dt, 0.016));
        camMoved =
          Math.abs(orb.theta - orb.targetTheta) > 1e-3 ||
          Math.abs(orb.phi - orb.targetPhi) > 1e-3 ||
          Math.abs(orb.radius - orb.targetRadius) > 1e-2 ||
          orb.lookAt.distanceToSquared(orb.targetLookAt) > 1e-4;

        orb.theta += (orb.targetTheta - orb.theta) * damp;
        orb.phi += (orb.targetPhi - orb.phi) * damp;
        orb.radius += (orb.targetRadius - orb.radius) * damp;
        orb.lookAt.lerp(orb.targetLookAt, damp);
      }

      const sinPhi = Math.sin(orb.phi);
      const rawCamX = orb.lookAt.x + orb.radius * sinPhi * Math.sin(orb.theta);
      const rawCamY = orb.lookAt.y + orb.radius * Math.cos(orb.phi);
      const rawCamZ = orb.lookAt.z + orb.radius * sinPhi * Math.cos(orb.theta);
      const clampedCam = clampNorthSeaOrbitCamera(
        rawCamX,
        rawCamY,
        rawCamZ,
        orb.phi,
        orb.radius,
        orb.lookAt.x,
        orb.lookAt.y,
        orb.lookAt.z,
        orbitClampScratch
      );
      camera.position.set(rawCamX, clampedCam.camY, rawCamZ);
      camera.lookAt(clampedCam.targetX, clampedCam.targetY, clampedCam.targetZ);

      // Couple live CBAM domain physics directly to shaders & instanced assemblies
      const isGreenRoute =
        st.profile.id === "steel-green-eaf" || st.profile.id === "aluminium-hydro";
      const scrapAbate = 1 - (st.secondaryScrapPct / 100) * 0.65;
      const netDirect = st.result.directPerTonne * st.result.defaultMarkupFactor * scrapAbate;
      const plumeStrength = isGreenRoute
        ? 0.08
        : THREE.MathUtils.clamp(netDirect / 2.45, 0.14, 1.0);

      plumeMat.uniforms.uTime.value = elapsedSec;
      plumeMat.uniforms.uEmissionIntensity.value = plumeStrength;
      (plumeMat.uniforms.uCoreColor.value as THREE.Color).set(
        st.result.dataReportingMode === "default"
          ? "#ea580c"
          : isGreenRoute
            ? "#34d399"
            : "#f59e0b"
      );
      (plumeMat.uniforms.uSmokeColor.value as THREE.Color).set(
        isGreenRoute ? "#e2e8f0" : st.result.dataReportingMode === "default" ? "#fdba74" : "#cbd5e1"
      );
      plumeGroup.scale.setScalar(0.72 + plumeStrength * 0.52);
      castVentPlume.visible = !isGreenRoute;
      castVentPlume.scale.setScalar(0.65 + plumeStrength * 0.45);

      const greenBlend = isGreenRoute
        ? 0.92
        : THREE.MathUtils.clamp((st.renewablePpaPct / 100) * 0.55, 0.0, 0.65);
      bfGlowMat.uniforms.uTime.value = elapsedSec;
      bfGlowMat.uniforms.uGreenBlend.value = greenBlend * 0.45;
      eafGlowMat.uniforms.uTime.value = elapsedSec;
      eafGlowMat.uniforms.uGreenBlend.value = 0.85 + (st.renewablePpaPct / 100) * 0.15;
      solarPvMat.emissiveIntensity = 0.18 + (st.renewablePpaPct / 100) * 0.72;

      // Advance Wave 18 Living World Activity Director (React state updates ONLY on phase transitions!)
      const prevPhase = activityRef.current.activePhase;
      const nextAct = stepNorthSeaActivity(activityRef.current, animDt);
      activityRef.current = nextAct;
      if (nextAct.activePhase !== prevPhase) {
        setActivityState(nextAct);
        audioFoleyRef.current?.triggerPhaseChime(nextAct.activePhase);
      }
      const choreo = evaluateNorthSeaChoreography(
        nextAct.activePhase,
        elapsedSec,
        nextAct.phaseElapsedSec
      );

      // Update Opt-In Procedural Web Audio Foley telemetry (zero allocations, no-op when muted)
      if (audioFoleyRef.current) {
        foleyTelemetryScratch.vesselSpeedKnots = st.result.vesselSpeedKnots;
        foleyTelemetryScratch.renewablePpaPct = st.renewablePpaPct;
        foleyTelemetryScratch.turbineBoostFactor = choreo.turbineBoostFactor;
        foleyTelemetryScratch.phase = nextAct.activePhase;
        audioFoleyRef.current.updateTelemetry(foleyTelemetryScratch);
      }

      // Rotate 15 instanced offshore wind turbine blades proportional to PPA % & choreography
      const rotorSpeed = (0.55 + (st.renewablePpaPct / 100) * 2.15) * choreo.turbineBoostFactor;
      bladeAngle = (bladeAngle + animDt * rotorSpeed) % (Math.PI * 2);
      for (let wIdx = 0; wIdx < windPositions.length; wIdx++) {
        const [wx, wz] = windPositions[wIdx];
        for (let b = 0; b < 3; b++) {
          const ang = bladeAngle + wIdx * 0.7 + (b * Math.PI * 2) / 3;
          bladeDummy.position.set(wx - 0.24, 12.1, wz + 1.12);
          bladeDummy.rotation.set(0, -0.22, ang);
          bladeDummy.scale.set(1, 1, 1);
          bladeDummy.updateMatrix();
          hubOffset.copy(bladeDummy.matrix);
          wtBladeInst.setMatrixAt(wIdx * 3 + b, hubOffset);
        }
      }
      wtBladeInst.instanceMatrix.needsUpdate = true;

      // Panamax Bulk Carrier berth-moored heave + Admiralty Kelvin Wake
      const surgeAmp = 1.15 * (1 - choreo.shoreArmEngage * 0.86);
      const shipZ =
        6.2 + Math.sin(elapsedSec * (0.28 + st.result.vesselSpeedKnots * 0.015)) * surgeAmp;
      shipGroup.position.z = shipZ;
      shipGroup.position.y = Math.sin(elapsedSec * 1.6) * 0.05;
      shipGroup.rotation.z = Math.sin(elapsedSec * 1.2) * 0.015;

      // Update sculpted 3D Living World actors (Shore-Power Cold-Ironing Arm, CO2 Tanker, Subsea Wellhead, Sniffer Drone)
      livingActors.update(choreo, animDt, elapsedSec, st.lightingMode === "noon_daylight", shipZ);

      skyMat.uniforms.uTime.value = elapsedSec;
      waterMat.uniforms.uTime.value = elapsedSec;
      (waterMat.uniforms.uVesselState.value as THREE.Vector4).set(
        0.0,
        shipZ,
        -Math.PI * 0.5,
        st.result.voyageFuelFactor
      );
      const isCleanShip = st.result.imoCiiRating === "A" || st.result.imoCiiRating === "B";
      (waterMat.uniforms.uWakeTint.value as THREE.Color).set(isCleanShip ? "#10b981" : "#f59e0b");

      // Spin 4-Leaf W3C SHA-256 DPP Merkle Crystal Seal
      const verifiedRatio = st.result.dataReportingMode === "actual" ? 1.0 : 0.0;
      merkleMat.uniforms.uTime.value = elapsedSec;
      merkleMat.uniforms.uVerifiedRatio.value = verifiedRatio;
      scanCurtainMat.color.set(verifiedRatio > 0.5 ? "#10b981" : "#ea580c");

      merkleCore.rotation.y = elapsedSec * 0.85;
      merkleCore.rotation.x = Math.sin(elapsedSec * 0.6) * 0.22;
      gimbalOuter.rotation.y = -elapsedSec * 0.65;
      gimbalOuter.rotation.x = 0.55;
      gimbalInner.rotation.z = elapsedSec * 0.95;
      gimbalInner.rotation.y = 0.42;
      leafGroup.rotation.y = elapsedSec * 0.72;

      // Unified Rule 14 CPU-work measurement strictly around renderer.render()
      const t0 = performance.now();
      perfGuard.beginFrame(t0);
      if (highGpuBloom) {
        highGpuBloom.render();
      } else {
        renderer.render(scene, camera);
      }
      const recorded = perfGuard.endFrame(performance.now());

      if (gl2 && !pendingFence && (recorded || perfGuard.getSnapshot().warmupFramesSkipped >= 3)) {
        pendingFence = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        pendingFenceTimeMs = nowMs;
      }

      if (recorded) {
        const snap = perfGuard.getSnapshot();
        if (
          snap.totalFramesRecorded === 1 ||
          (!tourRef.current.active && camMoved) ||
          snap.totalFramesRecorded % 12 === 0
        ) {
          cachedGeoCounts = countSceneGeometry(scene, renderer);
          cachedLos = evaluateHeroLineOfSight(scene, camera, raycaster);
        }
        publishLiveMetrics(false);
      }

      scheduleNext();
    };

    const onVisibility = (): void => {
      isDocHidden = document.hidden;
      syncAudioExternalPause();
      if (!isDocHidden && !isBgPaused) {
        lastTickMs = performance.now();
        scheduleNext();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    const onBgPause = (ev: Event): void => {
      const customEv = ev as CustomEvent<{ paused?: boolean }>;
      isBgPaused = Boolean(customEv.detail?.paused);
      syncAudioExternalPause();
      if (!isBgPaused && !isDocHidden && isInViewport) {
        lastTickMs = performance.now();
        scheduleNext();
      }
    };
    window.addEventListener("tvt:pause-bg-webgl", onBgPause);

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const e = entries[0];
              if (!e) return;
              isInViewport = e.isIntersecting;
              syncAudioExternalPause();
              if (isInViewport && !isDocHidden && !isBgPaused) {
                lastTickMs = performance.now();
                scheduleNext();
              }
            },
            { threshold: 0.05 }
          )
        : null;
    io?.observe(host);

    syncAudioExternalPause();
    scheduleNext();

    return () => {
      isDisposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (paceTimerId !== null) clearTimeout(paceTimerId);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("tvt:pause-bg-webgl", onBgPause);
      resizeObs?.disconnect();
      io?.disconnect();
      canvas.removeEventListener("contextmenu", onContextMenu);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);

      if (gl2 && pendingFence) {
        gl2.deleteSync(pendingFence);
        pendingFence = null;
      }

      audioFoleyRef.current?.dispose();
      audioFoleyRef.current = null;
      highGpuBloom?.dispose();
      highGpuBloom = null;

      perfGuard.dispose();
      pmremPair.dispose();
      pbr.dispose();
      scene.remove(livingActors.root);
      livingActors.dispose();
      for (const d of extraDisposables) d.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) m?.dispose();
        }
      });

      renderer.dispose();
      host.replaceChildren();
      publishLiveMetrics(true);
    };
  }, []);

  // Rule 7 Dynamic Hover Callout Text (always reflects live state!)
  const hoverCallout = (() => {
    if (!hoveredZone) return null;
    if (hoveredZone === "bf_bof_smelter") {
      return {
        title: locale === "vi" ? "LÒ CAO BF-BOF & XƯỞNG LUYỆN" : "BF-BOF BLAST FURNACE & SMELTER",
        sub:
          locale === "vi"
            ? `Scope 1: ${result.directPerTonne.toFixed(2)} tCO2e/t · Hệ số ${result.defaultMarkupFactor.toFixed(2)}x · Nhấp đổi Thực tế/Mặc định`
            : `Scope 1: ${result.directPerTonne.toFixed(2)} tCO2e/t · ${result.defaultMarkupFactor.toFixed(2)}x MRV · Click to toggle Actual/Default`
      };
    }
    if (hoveredZone === "green_h2_wind") {
      return {
        title:
          locale === "vi"
            ? "NHÀ MÁY H2-DRI-EAF & ĐIỆN GIÓ BIỂN BẮC"
            : "GREEN-H2 DRI-EAF & OFFSHORE WIND PPA",
        sub:
          locale === "vi"
            ? `PPA tái tạo: ${renewablePpaPct}% · Phế liệu: ${secondaryScrapPct}% · Nhấp kích hoạt Thép Xanh H2`
            : `Renewable PPA: ${renewablePpaPct}% · Scrap: ${secondaryScrapPct}% · Click to engage H2-DRI-EAF`
      };
    }
    if (hoveredZone === "panamax_vessel") {
      return {
        title:
          locale === "vi"
            ? `TÀU PANAMAX (${result.vesselSpeedKnots.toFixed(1)} KN · CII ${result.imoCiiRating})`
            : `PANAMAX CARRIER (${result.vesselSpeedKnots.toFixed(1)} KN · CII ${result.imoCiiRating})`,
        sub:
          locale === "vi"
            ? `Hệ số nhiên liệu: ${result.voyageFuelFactor.toFixed(3)} (${result.bunkerCo2SavingsPctVs20Kn >= 0 ? "-" : "+"}${Math.abs(result.bunkerCo2SavingsPctVs20Kn).toFixed(1)}% CO2) · Nhấp đổi 14kn/20kn`
            : `Fuel factor: ${result.voyageFuelFactor.toFixed(3)} (${result.bunkerCo2SavingsPctVs20Kn >= 0 ? "-" : "+"}${Math.abs(result.bunkerCo2SavingsPctVs20Kn).toFixed(1)}% CO2) · Click for 14kn/20kn`
      };
    }
    return {
      title:
        locale === "vi"
          ? "CỔNG HẢI QUAN EU ROTTERDAM & NIÊM PHONG DPP"
          : "EU ROTTERDAM CBAM ARCH & W3C DPP SEAL",
      sub:
        locale === "vi"
          ? `Merkle SHA-256: ${merkleRootHex.slice(0, 12).toUpperCase()} · ${result.certificatesOwed.toLocaleString("en-US")} chứng chỉ`
          : `SHA-256 Root: ${merkleRootHex.slice(0, 12).toUpperCase()} · ${result.certificatesOwed.toLocaleString("en-US")} certs`
    };
  })();

  const activeTourStop = getNorthSeaTourStop(tourState.stopIndex);

  const modeBadgeText = (() => {
    if (tourState.active) {
      const stopShort = locale === "vi" ? activeTourStop.shortLabelVi : activeTourStop.shortLabelEn;
      return `TOUR ${activeTourStop.stepNumber}/04 // ${stopShort.toUpperCase()}`;
    }
    const lightStr =
      lightingMode === "twilight_dawn"
        ? locale === "vi"
          ? "BÌNH MINH"
          : "TWILIGHT"
        : locale === "vi"
          ? "BAN NGÀY"
          : "DAYLIGHT";
    const cutStr = cutawayEnabled
      ? locale === "vi"
        ? " · MẶT CẮT"
        : " · CUTAWAY"
      : "";
    const camStr =
      cameraPreset === "coastal_overview"
        ? locale === "vi"
          ? "TOÀN CẢNH"
          : "COASTAL"
        : cameraPreset === "smelter_cutaway"
          ? locale === "vi"
            ? "CẬN LÒ"
            : "SMELTER"
          : cameraPreset === "customs_arch"
            ? locale === "vi"
              ? "HẢI QUAN"
              : "CUSTOMS"
            : locale === "vi"
              ? "GIÓ H2"
              : "H2 WIND";
    return `${lightStr} // ${camStr}${cutStr} · CN ${result.cnCode} (${result.defaultMarkupFactor.toFixed(2)}x)`;
  })();

  return (
    <div className="northsea-stage-wrap">
      <div
        ref={hostRef}
        className="northsea-canvas-host"
        role="img"
        aria-label="3D North Sea Coastal Decarbonization Twin and Rotterdam Maasvlakte CBAM Customs Gate"
      />

      {/* Top HUD Overlay — Semi-Opaque Architectural Fill (Rule 11: ZERO backdrop-filter!) */}
      <div className="stage-hud-top">
        <div
          className={`stage-status-pill mono ${tourState.active ? "tour-active" : ""}`}
          data-testid="stage-hud-status"
        >
          <span className="status-led" />
          <span>{modeBadgeText}</span>
        </div>

        <div className="stage-toolbar">
          <button
            type="button"
            className={`stage-tool-btn ${lightingMode === "noon_daylight" ? "active" : ""}`}
            onClick={onToggleLighting}
          >
            {lightingMode === "twilight_dawn"
              ? locale === "vi"
                ? "Ban Ngày"
                : "Daylight"
              : locale === "vi"
                ? "Bình Minh"
                : "Dawn"}
          </button>

          <button
            type="button"
            className={`stage-tool-btn ${cutawayEnabled ? "active-amber" : ""}`}
            onClick={onToggleCutaway}
          >
            {locale === "vi" ? "Mặt Cắt" : "Cutaway"}
          </button>

          <button
            type="button"
            className={`stage-tool-btn ${!tourState.active && cameraPreset === "customs_arch" ? "active" : ""}`}
            onClick={() => {
              cancelTourIfActive();
              onSelectCameraPreset(
                cameraPreset === "customs_arch" ? "coastal_overview" : "customs_arch"
              );
            }}
          >
            {locale === "vi" ? "Hải Quan" : "Customs"}
          </button>

          <button
            type="button"
            className={`stage-tool-btn ${!tourState.active && cameraPreset === "green_h2_wind" ? "active" : ""}`}
            onClick={() => {
              cancelTourIfActive();
              onSelectCameraPreset(
                cameraPreset === "green_h2_wind" ? "coastal_overview" : "green_h2_wind"
              );
            }}
          >
            {locale === "vi" ? "Gió H2" : "H2 Wind"}
          </button>

          <button
            type="button"
            className={`stage-tool-btn stage-tour-btn ${tourState.active ? "active-amber" : ""}`}
            data-testid="stage-tour-btn"
            aria-pressed={tourState.active}
            title={
              locale === "vi"
                ? "Bật / Tắt Tour Camera 4 Điểm Điện Ảnh (kéo chuột để dừng)"
                : "Start / Stop 4-Stop Guided Cinematic Camera Tour (drag to cancel)"
            }
            onClick={handleToggleTour}
          >
            <svg className="stage-btn-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
              <path d="M6.4 5.4L11 8L6.4 10.6V5.4Z" fill="currentColor" />
            </svg>
            <span>
              {tourState.active
                ? `Tour ${tourState.stopIndex + 1}/4`
                : locale === "vi"
                  ? "Tour 3D"
                  : "Tour"}
            </span>
          </button>

          <button
            type="button"
            className={`stage-tool-btn stage-sound-btn ${soundEnabled ? "active" : ""}`}
            data-testid="stage-sound-btn"
            aria-pressed={soundEnabled}
            title={
              locale === "vi"
                ? "Bật / Tắt Âm Thanh Biển Bắc Web Audio (Tắt mặc định)"
                : "Toggle Procedural Web Audio North Sea Port Foley (Muted by default)"
            }
            onClick={handleToggleSound}
          >
            <svg className="stage-btn-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M2.5 6H5.2L8.5 3.2V12.8L5.2 10H2.5V6Z"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              {soundEnabled ? (
                <>
                  <path d="M10.8 5.6C11.6 6.4 11.6 9.6 10.8 10.4" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M12.7 3.8C14.1 5.4 14.1 10.6 12.7 12.2" stroke="currentColor" strokeWidth="1.4" />
                </>
              ) : (
                <path d="M10.8 5.8L14 10.2M14 5.8L10.8 10.2" stroke="currentColor" strokeWidth="1.4" />
              )}
            </svg>
            <span>
              {locale === "vi"
                ? soundEnabled
                  ? "Âm Thanh: BẬT"
                  : "Âm Thanh: TẮT"
                : soundEnabled
                  ? "Sound: ON"
                  : "Sound: OFF"}
            </span>
          </button>

          <div className="stage-zoom-pair" role="group" aria-label="3D Camera Controls">
            <button
              type="button"
              className="stage-icon-btn mono"
              title="Zoom In (+)"
              aria-label="Zoom In"
              onClick={() => zoomDeltaRef.current?.(-3.0)}
            >
              +
            </button>
            <button
              type="button"
              className="stage-icon-btn mono"
              title="Zoom Out (-)"
              aria-label="Zoom Out"
              onClick={() => zoomDeltaRef.current?.(3.0)}
            >
              -
            </button>
            <button
              type="button"
              className="stage-icon-btn mono"
              title={locale === "vi" ? "Tạm dừng / Chạy (Space)" : "Pause / Play (Space)"}
              onClick={onTogglePause}
            >
              {isPaused ? (locale === "vi" ? "CHẠY" : "PLAY") : locale === "vi" ? "DỪNG" : "PAUSE"}
            </button>
            <button
              type="button"
              className="stage-icon-btn mono"
              title={locale === "vi" ? "Đặt lại góc nhìn (R)" : "Reset Camera (R)"}
              onClick={() => {
                cancelTourIfActive();
                onResetCamera();
              }}
            >
              {locale === "vi" ? "GÓC GỐC" : "RESET"}
            </button>
          </div>

          <span className={`stage-fps-pill mono ${isPaused ? "paused" : ""}`}>
            <span ref={fpsPillTextRef}>WARMUP | SW</span>
          </span>
        </div>
      </div>

      {/* Active 4-Stop Guided Cinematic Tour Stop Ribbon (Visible only when Tour is running) */}
      {tourState.active && (
        <div
          className="stage-tour-ribbon mono"
          role="region"
          data-testid="stage-tour-ribbon"
          aria-label={locale === "vi" ? "Lộ Trình Tour Camera 3D" : "Guided 4-Stop Camera Tour"}
        >
          <div className="tour-stop-pills">
            {NORTH_SEA_TOUR_STOPS.map((stop, idx) => {
              const isCurrent = idx === tourState.stopIndex;
              return (
                <button
                  key={stop.id}
                  type="button"
                  className={`tour-stop-chip ${isCurrent ? "active" : ""}`}
                  aria-pressed={isCurrent}
                  onClick={() => handleSelectTourStop(idx)}
                >
                  {stop.stepNumber}
                </button>
              );
            })}
          </div>
          <span className="tour-stop-caption">
            {activeTourStop.stepNumber}{" "}
            {locale === "vi" ? activeTourStop.labelVi : activeTourStop.labelEn}
          </span>
          <button
            type="button"
            className="tour-exit-btn"
            onClick={cancelTourIfActive}
            aria-label={locale === "vi" ? "Thoát Tour" : "Exit Tour"}
          >
            {locale === "vi" ? "THOÁT" : "EXIT"}
          </button>
        </div>
      )}

      {/* Hover-Only Dynamic 3D Callout Card (Zero T=0 Pin Clutter, Zero Stale Subtitles!) */}
      {hoverCallout && (
        <div className="stage-hover-callout mono">
          <strong>{hoverCallout.title}</strong>
          <span>{hoverCallout.sub}</span>
        </div>
      )}

      {/* Bottom Interactive North Sea Decarb Operations Director & Legend Strip */}
      <div className="stage-hud-bottom">
        <div
          className="stage-ops-director-bar mono"
          role="region"
          aria-label={
            locale === "vi"
              ? "Điều Phối Vận Hành Biển Bắc"
              : "North Sea Decarb Operations Director"
          }
        >
          <div className="stage-ops-status">
            <span
              className="ops-live-dot"
              style={{ backgroundColor: getNorthSeaPhaseSpec(activityState.activePhase).accentHex }}
            />
            <span className="stage-ops-kicker">
              {locale === "vi" ? "BIỂN BẮC OPS" : "NORTH SEA OPS"}
            </span>
            <span className="stage-ops-telemetry" data-testid="stage-ops-telemetry">
              {locale === "vi"
                ? getNorthSeaPhaseSpec(activityState.activePhase).telemetryVi
                : getNorthSeaPhaseSpec(activityState.activePhase).telemetryEn}
            </span>
          </div>

          <div className="stage-ops-controls">
            {NORTH_SEA_ACTIVITY_PHASES.map((phase) => {
              const isActive = activityState.activePhase === phase.id;
              return (
                <button
                  key={phase.id}
                  type="button"
                  className={`stage-ops-btn ${isActive ? `active phase-${phase.id}` : ""}`}
                  aria-pressed={isActive}
                  onClick={() => handleSelectActivityPhase(phase.id)}
                >
                  <span className="ops-step-num">{phase.stepNumber}</span>
                  <span>{locale === "vi" ? phase.labelVi : phase.labelEn}</span>
                </button>
              );
            })}

            <button
              type="button"
              className={`stage-ops-btn ops-auto-btn ${activityState.autoCycle ? "active-auto" : ""}`}
              aria-pressed={activityState.autoCycle}
              onClick={handleToggleAutoCycle}
            >
              <span className="ops-auto-dot" />
              <span>{locale === "vi" ? "Tự Động" : "Auto-Cycle"}</span>
            </button>
          </div>
        </div>

        <div className="stage-legend-bar mono">
          <span className="stage-legend-item">
            <span className="swatch orange" />
            {locale === "vi" ? "Lò Cao BF-BOF" : "BF-BOF Coal"}
          </span>
          <span className="stage-legend-item">
            <span className="swatch emerald" />
            {locale === "vi" ? "H2-DRI-EAF & Điện Gió" : "H2-DRI-EAF & Wind"}
          </span>
          <span className="stage-legend-item">
            <span className="swatch gold" />
            {locale === "vi"
              ? `DPP Merkle: ${merkleRootHex.slice(0, 10).toUpperCase()}`
              : `DPP Seal: ${merkleRootHex.slice(0, 10).toUpperCase()}`}
          </span>
          <span className="stage-legend-hint">
            {locale === "vi"
              ? "Nhấp 3D · Kéo xoay 360° · Chuột phải dịch chuyển · Ctrl+Cuộn thu phóng"
              : "Click 3D · Drag 360° Orbit · Right-Drag Pan · Ctrl+Scroll Zoom"}
          </span>
        </div>
      </div>
    </div>
  );
};

export default NorthSeaDecarbStage3D;
