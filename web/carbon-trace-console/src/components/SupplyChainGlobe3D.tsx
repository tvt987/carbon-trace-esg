import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  CbamCalculationResult,
  CommodityProfile
} from "../engines/cbamEngine";
import { Locale, TRANSLATIONS, TranslationBundle } from "../i18n/translations";
import {
  FpsTelemetryAccumulator,
  clampFrameDelta,
  expDampAlpha
} from "../utils/studioMotion";

export type GlobeCameraPreset = "CORRIDOR" | "VIETNAM" | "EU_BORDER" | "POLAR";

interface SupplyChainGlobe3DProps {
  profile: CommodityProfile;
  result: CbamCalculationResult;
  renewablePpaPct: number;
  t?: TranslationBundle;
  isPaused?: boolean;
  onTogglePause?: () => void;
  cameraResetSeq?: number;
  onResetCamera?: () => void;
  locale?: Locale;
}

const GLOBE_RADIUS = 2.0;
const ROTTERDAM: [number, number] = [51.92, 4.48];

// Compact stylized continental coastal polygons [lat, lon] for immediate geographic legibility
const CONTINENT_OUTLINES: readonly (readonly [number, number][])[] = [
  // Europe
  [
    [36.0, -9.0], [43.5, -9.2], [48.5, -4.5], [51.9, 4.5], [54.0, 8.8], [58.0, 11.0],
    [63.0, 21.0], [69.0, 28.0], [65.0, 38.0], [56.0, 38.0], [47.0, 39.0], [42.0, 28.0],
    [38.0, 23.5], [40.5, 18.0], [45.5, 13.5], [43.5, 5.0], [36.5, -5.0], [36.0, -9.0]
  ],
  // UK & Ireland
  [
    [50.2, -5.5], [53.4, -3.1], [58.5, -5.0], [57.5, -1.8], [51.5, 1.4], [50.2, -5.5]
  ],
  // Africa
  [
    [35.8, -5.8], [37.0, 10.2], [31.5, 32.3], [22.0, 37.0], [11.5, 51.3], [1.0, 41.5],
    [-12.0, 40.5], [-26.0, 32.9], [-34.4, 18.5], [-22.0, 14.3], [-6.0, 12.2], [4.5, 8.5],
    [5.0, -7.5], [14.7, -17.4], [27.5, -13.2], [35.8, -5.8]
  ],
  // Asia + Middle East + India + SE Asia
  [
    [41.0, 29.0], [36.5, 36.0], [30.0, 32.5], [13.0, 44.0], [22.5, 59.8], [25.0, 67.0],
    [20.0, 72.8], [8.1, 77.5], [16.5, 82.0], [21.8, 89.0], [16.0, 97.5], [1.3, 103.8],
    [10.5, 106.7], [21.0, 108.0], [22.5, 114.2], [31.2, 121.8], [39.5, 124.0], [43.0, 132.0],
    [54.0, 140.0], [66.0, 170.0], [72.0, 125.0], [70.0, 70.0], [65.0, 42.0], [41.0, 29.0]
  ],
  // Japan
  [
    [31.5, 130.5], [35.5, 139.8], [43.5, 145.0], [41.0, 140.0], [34.0, 132.0], [31.5, 130.5]
  ],
  // Indonesia / Maritime SE Asia
  [
    [5.5, 95.3], [-5.9, 105.8], [-8.4, 115.2], [-7.5, 110.0], [0.5, 101.0], [5.5, 95.3]
  ],
  // Australia
  [
    [-12.5, 130.8], [-12.2, 142.0], [-20.0, 148.5], [-28.0, 153.5], [-37.8, 149.8],
    [-35.0, 136.0], [-34.0, 115.0], [-21.8, 114.1], [-16.0, 123.5], [-12.5, 130.8]
  ],
  // North America
  [
    [16.0, -95.0], [25.0, -80.2], [41.0, -70.0], [47.5, -53.0], [62.0, -75.0], [70.0, -140.0],
    [60.0, -162.0], [48.5, -124.5], [32.5, -117.1], [20.0, -105.5], [16.0, -95.0]
  ],
  // South America
  [
    [10.5, -75.5], [5.0, -52.0], [-6.0, -35.0], [-23.0, -43.2], [-35.0, -56.2],
    [-54.5, -68.0], [-40.0, -73.5], [-18.0, -70.5], [-2.0, -80.9], [10.5, -75.5]
  ]
];

function latLonToVec3(latDeg: number, lonDeg: number, radius: number): THREE.Vector3 {
  const phi = (90 - latDeg) * (Math.PI / 180);
  const theta = (lonDeg + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function buildGeodesicSegment(
  start: [number, number],
  end: [number, number],
  radius: number,
  maxAltitude: number,
  steps = 36
): THREE.Vector3[] {
  const a = latLonToVec3(start[0], start[1], 1).normalize();
  const b = latLonToVec3(end[0], end[1], 1).normalize();
  const omega = Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1));
  const sinOmega = Math.sin(omega);
  const pts: THREE.Vector3[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let dir: THREE.Vector3;
    if (sinOmega < 1e-4) {
      dir = a.clone().lerp(b, t).normalize();
    } else {
      const k1 = Math.sin((1 - t) * omega) / sinOmega;
      const k2 = Math.sin(t * omega) / sinOmega;
      dir = a.clone().multiplyScalar(k1).add(b.clone().multiplyScalar(k2)).normalize();
    }
    const altitude = radius + Math.sin(t * Math.PI) * maxAltitude;
    pts.push(dir.multiplyScalar(altitude));
  }
  return pts;
}

function buildMultiWaypointCurve(
  waypoints: [number, number][],
  radius: number,
  altitude: number
): THREE.CatmullRomCurve3 {
  const allPts: THREE.Vector3[] = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const seg = buildGeodesicSegment(waypoints[i], waypoints[i + 1], radius, altitude, 22);
    if (i > 0) seg.shift();
    allPts.push(...seg);
  }
  return new THREE.CatmullRomCurve3(allPts);
}

function getSeaWaypoints(
  profile: CommodityProfile,
  route: "suez" | "cape"
): [number, number][] {
  const smelter: [number, number] = [profile.smelterLat, profile.smelterLon];

  // North Africa / Atlantic origin (Morocco ammonia) sails directly north to Rotterdam
  if (profile.smelterLon < 10) {
    return [smelter, [38.5, -9.8], [46.5, -7.2], ROTTERDAM];
  }

  if (route === "cape") {
    if (profile.smelterLon > 98) {
      return [
        smelter,
        [4.0, 105.0],
        [-7.5, 92.0],
        [-22.0, 56.0],
        [-35.4, 19.0],
        [-16.0, 3.0],
        [14.5, -19.0],
        [36.5, -11.0],
        ROTTERDAM
      ];
    }
    return [
      smelter,
      [6.0, 79.0],
      [-18.0, 56.0],
      [-35.4, 19.0],
      [-14.0, 2.0],
      [14.5, -19.0],
      [36.5, -11.0],
      ROTTERDAM
    ];
  }

  // Suez Canal corridor
  if (profile.smelterLon > 98) {
    return [
      smelter,
      [1.3, 103.8],
      [6.0, 81.5],
      [12.6, 43.3],
      [29.9, 32.5],
      [35.8, 14.5],
      [36.0, -5.6],
      [46.5, -6.5],
      ROTTERDAM
    ];
  }

  return [
    smelter,
    [7.5, 77.0],
    [12.6, 43.3],
    [29.9, 32.5],
    [35.8, 14.5],
    [36.0, -5.6],
    [46.5, -6.5],
    ROTTERDAM
  ];
}

function getCameraTargetSpherical(preset: GlobeCameraPreset): {
  lat: number;
  lon: number;
  distance: number;
} {
  switch (preset) {
    case "VIETNAM":
      return { lat: 16, lon: 106, distance: 4.1 };
    case "EU_BORDER":
      return { lat: 46, lon: 10, distance: 4.15 };
    case "POLAR":
      return { lat: 68, lon: 52, distance: 5.5 };
    case "CORRIDOR":
    default:
      return { lat: 21, lon: 58, distance: 5.25 };
  }
}

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export const SupplyChainGlobe3D: React.FC<SupplyChainGlobe3DProps> = ({
  profile,
  result,
  renewablePpaPct,
  t = TRANSLATIONS.en,
  isPaused = false,
  onTogglePause,
  cameraResetSeq = 0,
  onResetCamera,
  locale = "en"
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const fpsPillRef = useRef<HTMLSpanElement | null>(null);
  const syncLoopRef = useRef<(() => void) | null>(null);
  const [cameraPreset, setCameraPreset] = useState<GlobeCameraPreset>("CORRIDOR");
  const [webglOk, setWebglOk] = useState<boolean>(true);
  const presetRef = useRef<GlobeCameraPreset>("CORRIDOR");
  const isPausedRef = useRef<boolean>(isPaused);
  isPausedRef.current = isPaused;

  // Compute normalized carbon stress [0 = cleanest emerald, 1 = intense terracotta carbon]
  const carbonStress = useMemo(() => {
    const taxFactor = Math.min(1, result.cbamTaxPerTonneEur / 90);
    const cradleFactor = Math.min(1, result.totalCradleToBorderPerTonne / 3.2);
    const ppaRelief = (renewablePpaPct / 100) * 0.22;
    const speedPenalty = Math.max(0, (result.vesselSpeedKnots - 14) / 8) * 0.18;
    const defaultPenalty = result.dataReportingMode === "default" ? 0.2 : 0;
    return THREE.MathUtils.clamp(
      taxFactor * 0.5 + cradleFactor * 0.35 + speedPenalty + defaultPenalty - ppaRelief,
      0,
      1
    );
  }, [result, renewablePpaPct]);

  const routeColorHex = useMemo(() => {
    const emerald = new THREE.Color("#065f46");
    const terracotta = new THREE.Color("#c2410c");
    return `#${emerald.lerp(terracotta, carbonStress).getHexString()}`;
  }, [carbonStress]);

  const stateRef = useRef({
    profile,
    result,
    carbonStress
  });

  useEffect(() => {
    stateRef.current = { profile, result, carbonStress };
  }, [profile, result, carbonStress]);

  useEffect(() => {
    presetRef.current = cameraPreset;
  }, [cameraPreset]);

  // Persistent Three.js lifecycle with dynamic route/plume rebuild when route/commodity changes
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const vesselsRef = useRef<
    { mesh: THREE.Group; curve: THREE.CatmullRomCurve3; phase: number }[]
  >([]);
  const plumesRef = useRef<
    { mesh: THREE.Mesh; baseScale: number; phase: number }[]
  >([]);
  const routeMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const targetOrbitRef = useRef<{ lat: number; lon: number; distance: number }>(
    getCameraTargetSpherical("CORRIDOR")
  );
  const currentOrbitRef = useRef<{ lat: number; lon: number; distance: number }>(
    getCameraTargetSpherical("CORRIDOR")
  );

  useEffect(() => {
    targetOrbitRef.current = getCameraTargetSpherical(cameraPreset);
    syncLoopRef.current?.();
  }, [cameraPreset]);

  useEffect(() => {
    syncLoopRef.current?.();
  }, [isPaused]);

  useEffect(() => {
    if (cameraResetSeq > 0) {
      setCameraPreset("CORRIDOR");
      targetOrbitRef.current = getCameraTargetSpherical("CORRIDOR");
      syncLoopRef.current?.();
    }
  }, [cameraResetSeq]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    if (!supportsWebGL()) {
      setWebglOk(false);
      return;
    }

    const width = container.clientWidth || 760;
    const height = container.clientHeight || 440;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#e9f0e7");

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    // Strict DOM rule: use replaceChildren() (zero innerHTML)
    container.replaceChildren(renderer.domElement);

    // Sunlit Nordic studio lighting
    const ambient = new THREE.AmbientLight("#ffffff", 1.25);
    scene.add(ambient);

    const sunLight = new THREE.DirectionalLight("#fffaf0", 1.35);
    sunLight.position.set(6, 5, 7);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight("#99f6e4", 0.55);
    rimLight.position.set(-6, -3, -5);
    scene.add(rimLight);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // Ocean base sphere
    const oceanGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: "#d4e3dd",
      roughness: 0.72,
      metalness: 0.05
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    globeGroup.add(oceanMesh);

    // Subtle atmospheric outer ring halo
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.035, 48, 36);
    const atmoMat = new THREE.MeshBasicMaterial({
      color: "#0d9488",
      transparent: true,
      opacity: 0.06,
      side: THREE.BackSide
    });
    globeGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

    // Crisp lat/lon botanical graticule
    const graticulePoints: THREE.Vector3[] = [];
    for (let lat = -60; lat <= 60; lat += 30) {
      for (let lon = -180; lon < 180; lon += 6) {
        graticulePoints.push(latLonToVec3(lat, lon, GLOBE_RADIUS + 0.004));
        graticulePoints.push(latLonToVec3(lat, lon + 6, GLOBE_RADIUS + 0.004));
      }
    }
    for (let lon = -180; lon < 180; lon += 30) {
      for (let lat = -84; lat < 84; lat += 6) {
        graticulePoints.push(latLonToVec3(lat, lon, GLOBE_RADIUS + 0.004));
        graticulePoints.push(latLonToVec3(lat + 6, lon, GLOBE_RADIUS + 0.004));
      }
    }
    const gratGeo = new THREE.BufferGeometry().setFromPoints(graticulePoints);
    const gratMat = new THREE.LineBasicMaterial({
      color: "#a7bbb0",
      transparent: true,
      opacity: 0.55
    });
    globeGroup.add(new THREE.LineSegments(gratGeo, gratMat));

    // Continental coastline outlines & subtle botanical land markers
    const coastLineMat = new THREE.LineBasicMaterial({
      color: "#476257",
      transparent: true,
      opacity: 0.85
    });
    const landDotPositions: number[] = [];
    for (const poly of CONTINENT_OUTLINES) {
      const pts = poly.map(([lat, lon]) => latLonToVec3(lat, lon, GLOBE_RADIUS + 0.01));
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      globeGroup.add(new THREE.Line(lineGeo, coastLineMat));

      // Interpolate botanical ridge vertices along coastlines for depth
      for (let i = 0; i < poly.length - 1; i++) {
        const [lat1, lon1] = poly[i];
        const [lat2, lon2] = poly[i + 1];
        for (let s = 0; s < 3; s++) {
          const t = s / 3;
          const p = latLonToVec3(
            lat1 + (lat2 - lat1) * t,
            lon1 + (lon2 - lon1) * t,
            GLOBE_RADIUS + 0.014
          );
          landDotPositions.push(p.x, p.y, p.z);
        }
      }
    }
    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute("position", new THREE.Float32BufferAttribute(landDotPositions, 3));
    const dotMat = new THREE.PointsMaterial({
      color: "#3f6254",
      size: 0.025,
      transparent: true,
      opacity: 0.65
    });
    globeGroup.add(new THREE.Points(dotGeo, dotMat));

    // Dynamic supply chain container rebuilt on state changes
    const dynamicGroup = new THREE.Group();
    globeGroup.add(dynamicGroup);
    dynamicGroupRef.current = dynamicGroup;

    // Interactive pointer drag & wheel zoom
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;

    const onPointerDown = (e: PointerEvent): void => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent): void => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      targetOrbitRef.current.lon -= dx * 0.35;
      targetOrbitRef.current.lat = THREE.MathUtils.clamp(
        targetOrbitRef.current.lat + dy * 0.25,
        -60,
        80
      );
    };

    const onPointerUp = (): void => {
      isDragging = false;
    };

    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      targetOrbitRef.current.distance = THREE.MathUtils.clamp(
        targetOrbitRef.current.distance + e.deltaY * 0.0025,
        3.2,
        7.0
      );
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

    const onResize = (): void => {
      if (!container) return;
      const w = container.clientWidth || 760;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    // Visibility + IntersectionObserver + Reduced-Motion guarded 60/120Hz rAF loop
    let animId = 0;
    let lastFrameTime = 0;
    let simElapsed = 0;
    let isTabVisible = typeof document !== "undefined" ? !document.hidden : true;
    let isInViewport = true;
    const fpsTracker = new FpsTelemetryAccumulator(500);
    const reducedMotionMq =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    let prefersReduced = reducedMotionMq?.matches ?? false;
    const vesselUpVec = new THREE.Vector3();

    const setFpsLabel = (text: string) => {
      if (fpsPillRef.current && fpsPillRef.current.textContent !== text) {
        fpsPillRef.current.textContent = text;
      }
    };

    const shouldRun = () => isTabVisible && isInViewport && !isPausedRef.current;

    const stopLoop = () => {
      if (animId !== 0) {
        cancelAnimationFrame(animId);
        animId = 0;
      }
      lastFrameTime = 0;
      fpsTracker.reset(0);
      setFpsLabel(isPausedRef.current ? "PAUSED | 0.0 ms" : "IDLE | 0.0 ms");
    };

    const applyCameraFromOrbit = () => {
      const cur = currentOrbitRef.current;
      const phi = (90 - cur.lat) * (Math.PI / 180);
      const theta = (cur.lon + 180) * (Math.PI / 180);
      camera.position.set(
        -cur.distance * Math.sin(phi) * Math.cos(theta),
        cur.distance * Math.cos(phi),
        cur.distance * Math.sin(phi) * Math.sin(theta)
      );
      camera.lookAt(0, 0, 0);
    };

    const animate = (nowMs: number): void => {
      if (!shouldRun()) {
        stopLoop();
        return;
      }
      animId = requestAnimationFrame(animate);
      const dt = lastFrameTime > 0 ? Math.min(clampFrameDelta(nowMs, lastFrameTime, 0.05), 0.05) : 0;
      lastFrameTime = nowMs;

      const sample = fpsTracker.recordFrame(nowMs);
      if (sample) {
        setFpsLabel(prefersReduced ? `REDUCED | ${sample.frameMs.toFixed(1)} ms` : sample.label);
      }

      const simDt = prefersReduced ? 0 : dt;
      simElapsed += simDt;
      const elapsed = simElapsed;

      // Smooth frame-rate independent exponential orbit camera positioning
      const cur = currentOrbitRef.current;
      const tgt = targetOrbitRef.current;
      const damp = dt > 0 ? expDampAlpha(5.5, dt) : 0.08;
      cur.lat += (tgt.lat - cur.lat) * damp;
      cur.lon += (tgt.lon - cur.lon) * damp;
      cur.distance += (tgt.distance - cur.distance) * damp;
      applyCameraFromOrbit();

      // Animate cargo ships smoothly along maritime curve proportional to speedKnots
      const speedFactor = (stateRef.current.result.vesselSpeedKnots / 20.0) * 0.085;
      for (const vessel of vesselsRef.current) {
        const u = (elapsed * speedFactor + vessel.phase) % 1;
        const pos = vessel.curve.getPointAt(u);
        const lookAtPos = vessel.curve.getPointAt(Math.min(0.999, u + 0.015));
        vessel.mesh.position.copy(pos);
        vesselUpVec.copy(pos).normalize();
        vessel.mesh.up.copy(vesselUpVec);
        vessel.mesh.lookAt(lookAtPos);
      }

      // Pulse carbon intensity rings
      for (const plume of plumesRef.current) {
        const pulse = prefersReduced ? 0.35 : (elapsed * 0.75 + plume.phase) % 1;
        const scale = plume.baseScale * (0.65 + pulse * 1.15);
        plume.mesh.scale.set(scale, scale, 1);
        const mat = plume.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - pulse) * 0.75;
      }

      renderer.render(scene, camera);
    };

    const startLoop = () => {
      if (animId !== 0 || !shouldRun()) return;
      lastFrameTime = 0;
      fpsTracker.reset(0);
      animId = requestAnimationFrame(animate);
    };

    syncLoopRef.current = () => {
      if (shouldRun()) {
        startLoop();
      } else {
        stopLoop();
        applyCameraFromOrbit();
        renderer.render(scene, camera);
      }
    };

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const onReducedMotionChange = (ev: MediaQueryListEvent) => {
      prefersReduced = ev.matches;
    };
    reducedMotionMq?.addEventListener?.("change", onReducedMotionChange);

    const intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some(
                (entry) => entry.isIntersecting && entry.intersectionRatio >= 0.05
              );
              isInViewport = visible;
              if (visible) {
                startLoop();
              } else {
                stopLoop();
              }
            },
            { threshold: 0.05 }
          )
        : null;
    intersectionObserver?.observe(container);

    applyCameraFromOrbit();
    renderer.render(scene, camera);
    if (shouldRun()) {
      startLoop();
    } else {
      stopLoop();
    }

    return () => {
      syncLoopRef.current = null;
      stopLoop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotionMq?.removeEventListener?.("change", onReducedMotionChange);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);

      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      const disposedTexs = new Set<THREE.Texture>();
      scene.traverse((obj) => {
        const node = obj as {
          geometry?: THREE.BufferGeometry;
          material?: THREE.Material | THREE.Material[];
        };
        if (node.geometry && !disposedGeos.has(node.geometry)) {
          node.geometry.dispose();
          disposedGeos.add(node.geometry);
        }
        if (node.material) {
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          for (const mat of mats) {
            for (const val of Object.values(mat)) {
              if (val && typeof val === "object" && "isTexture" in val) {
                const tex = val as THREE.Texture;
                if (!disposedTexs.has(tex)) {
                  tex.dispose();
                  disposedTexs.add(tex);
                }
              }
            }
            if (!disposedMats.has(mat)) {
              mat.dispose();
              disposedMats.add(mat);
            }
          }
        }
      });
      renderer.dispose();
    };
  }, []);

  // Rebuild geodesic arcs, vessels, and carbon plumes whenever commodity, route, or emissions change
  useEffect(() => {
    const group = dynamicGroupRef.current;
    if (!group) return;

    // Dispose previous dynamic geometries/materials cleanly
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    }
    vesselsRef.current = [];
    plumesRef.current = [];
    routeMaterialsRef.current = [];

    const emerald = new THREE.Color("#065f46");
    const terracotta = new THREE.Color("#c2410c");
    const activeColor = emerald.clone().lerp(terracotta, carbonStress);
    const teal = new THREE.Color("#0d9488");

    // 1. Upstream Ore -> Smelter geodesic arc
    const oreCurve = buildMultiWaypointCurve(
      [
        [profile.oreLat, profile.oreLon],
        [profile.smelterLat, profile.smelterLon]
      ],
      GLOBE_RADIUS + 0.015,
      0.24
    );
    const oreTubeGeo = new THREE.TubeGeometry(oreCurve, 44, 0.013, 8, false);
    const oreMat = new THREE.MeshStandardMaterial({
      color: teal.clone().lerp(terracotta, carbonStress * 0.65),
      roughness: 0.4,
      metalness: 0.1
    });
    group.add(new THREE.Mesh(oreTubeGeo, oreMat));
    routeMaterialsRef.current.push(oreMat);

    // 2. Smelter -> Suez/Cape -> Rotterdam EU CBAM Border maritime arc
    const seaWaypoints = getSeaWaypoints(profile, result.maritimeRoute);
    const seaCurve = buildMultiWaypointCurve(seaWaypoints, GLOBE_RADIUS + 0.018, 0.11);
    const seaTubeGeo = new THREE.TubeGeometry(seaCurve, 128, 0.022, 10, false);
    const seaMat = new THREE.MeshStandardMaterial({
      color: activeColor,
      emissive: activeColor,
      emissiveIntensity: 0.22 + carbonStress * 0.25,
      roughness: 0.35
    });
    group.add(new THREE.Mesh(seaTubeGeo, seaMat));
    routeMaterialsRef.current.push(seaMat);

    // 3. Port / Hub vertical architectural pins
    const placeNodePin = (lat: number, lon: number, color: THREE.Color, height: number): void => {
      const surfacePos = latLonToVec3(lat, lon, GLOBE_RADIUS + 0.012);
      const normal = surfacePos.clone().normalize();
      const pinGeo = new THREE.CylinderGeometry(0.012, 0.022, height, 10);
      const pinMat = new THREE.MeshStandardMaterial({ color, roughness: 0.4 });
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.copy(surfacePos).addScaledVector(normal, height * 0.5);
      pin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
      group.add(pin);

      const capGeo = new THREE.SphereGeometry(0.036, 14, 12);
      const capMat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.25
      });
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.copy(surfacePos).addScaledVector(normal, height);
      group.add(cap);
    };

    placeNodePin(profile.oreLat, profile.oreLon, teal, 0.12);
    placeNodePin(profile.smelterLat, profile.smelterLon, activeColor, 0.16 + carbonStress * 0.1);
    placeNodePin(ROTTERDAM[0], ROTTERDAM[1], new THREE.Color("#1e293b"), 0.18);

    // 4. Pulsing Carbon Intensity Plume Rings at Smelter & Rotterdam Border
    const addPlumeRings = (
      lat: number,
      lon: number,
      color: THREE.Color,
      ringCount: number,
      baseScale: number
    ): void => {
      const surfacePos = latLonToVec3(lat, lon, GLOBE_RADIUS + 0.02);
      const normal = surfacePos.clone().normalize();
      for (let i = 0; i < ringCount; i++) {
        const ringGeo = new THREE.RingGeometry(0.08, 0.108, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.copy(surfacePos);
        ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
        group.add(ring);
        plumesRef.current.push({
          mesh: ring,
          baseScale,
          phase: i / ringCount
        });
      }
    };

    addPlumeRings(
      profile.smelterLat,
      profile.smelterLon,
      activeColor,
      3,
      0.85 + carbonStress * 1.35
    );
    addPlumeRings(
      ROTTERDAM[0],
      ROTTERDAM[1],
      result.totalCbamTaxEur > 0 ? activeColor : emerald,
      2,
      0.65 + (result.totalCbamTaxEur > 0 ? carbonStress * 0.95 : 0.2)
    );

    // 5. Three Animated Bulk Cargo Vessels gliding along maritime sea corridor
    for (let i = 0; i < 3; i++) {
      const shipGroup = new THREE.Group();
      const hullGeo = new THREE.BoxGeometry(0.036, 0.022, 0.095);
      const hullMat = new THREE.MeshStandardMaterial({
        color: "#1e293b",
        roughness: 0.45
      });
      const hull = new THREE.Mesh(hullGeo, hullMat);
      shipGroup.add(hull);

      const bridgeGeo = new THREE.BoxGeometry(0.028, 0.024, 0.028);
      const bridgeMat = new THREE.MeshStandardMaterial({
        color: activeColor,
        emissive: activeColor,
        emissiveIntensity: 0.4
      });
      const bridge = new THREE.Mesh(bridgeGeo, bridgeMat);
      bridge.position.set(0, 0.02, -0.022);
      shipGroup.add(bridge);

      group.add(shipGroup);
      vesselsRef.current.push({
        mesh: shipGroup,
        curve: seaCurve,
        phase: i / 3
      });
    }
  }, [profile, result.maritimeRoute, result.totalCbamTaxEur, carbonStress]);

  return (
    <div className="globe-stage">
      {webglOk ? (
        <div
          ref={hostRef}
          className="globe-canvas-host"
          aria-label="Interactive 3D Global Supply-Chain Emissions Globe"
        />
      ) : (
        <svg
          viewBox="0 0 800 440"
          width="100%"
          height="100%"
          role="img"
          aria-label="Supply-Chain Corridor Fallback Map"
        >
          <rect width="800" height="440" fill="#e9f0e7" />
          <circle cx="400" cy="220" r="165" fill="#d4e3dd" stroke="#9fb09c" strokeWidth="1.5" />
          <path
            d="M 545 280 Q 490 215 470 190 Q 395 160 320 135"
            fill="none"
            stroke={routeColorHex}
            strokeWidth="4"
          />
          <circle cx="545" cy="280" r="6" fill="#0d9488" />
          <circle cx="470" cy="190" r="8" fill={routeColorHex} />
          <circle cx="320" cy="135" r="7" fill="#1e293b" />
          <text
            x="400"
            y="412"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontSize="11"
            fill="#475569"
          >
            WEBGL UNAVAILABLE — DISPLAYING DETERMINISTIC GEODESIC PROJECTION
          </text>
        </svg>
      )}

      <div className="globe-overlay-top">
        <div className="globe-hud-box">
          <span className="sheet-kicker">
            {t.globeCorridorPrefix} // {result.maritimeRoute.toUpperCase()}
          </span>
          <span className="mono globe-corridor-text">
            {profile.oreOriginName} -&gt; {profile.smelterHubName} -&gt; Rotterdam EU
          </span>
        </div>

        <div className="globe-stage-controls">
          <span
            className={`fps-telemetry-pill mono ${isPaused ? "paused" : ""}`}
            title={locale === "vi" ? "Tần số khung hình 3D trực tiếp" : "Live 3D Frame Telemetry"}
          >
            <span className="fps-dot" aria-hidden="true" />
            <span ref={fpsPillRef}>{isPaused ? "PAUSED | 0.0 ms" : "60 FPS | 16.7 ms"}</span>
          </span>

          <div className="globe-camera-group" role="group" aria-label="Camera Presets">
            {(
              [
                ["CORRIDOR", t.globeCamCorridor],
                ["VIETNAM", t.globeCamVietnam],
                ["EU_BORDER", t.globeCamEuBorder],
                ["POLAR", t.globeCamPolar]
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`globe-cam-btn ${cameraPreset === id ? "active" : ""}`}
                onClick={() => setCameraPreset(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {(onTogglePause || onResetCamera) && (
            <div className="globe-action-mini">
              {onTogglePause && (
                <button
                  type="button"
                  className={`globe-cam-btn ${isPaused ? "active" : ""}`}
                  onClick={onTogglePause}
                  title="Space"
                  aria-pressed={isPaused}
                >
                  {isPaused ? (locale === "vi" ? "CHẠY" : "PLAY") : locale === "vi" ? "DỪNG" : "PAUSE"}
                </button>
              )}
              {onResetCamera && (
                <button
                  type="button"
                  className="globe-cam-btn"
                  onClick={onResetCamera}
                  title="R"
                >
                  {locale === "vi" ? "ĐẶT LẠI" : "RESET"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="globe-overlay-bottom">
        <div className="globe-legend">
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: "#065f46" }} />
            {t.globeLegendLow}
          </span>
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: "#c2410c" }} />
            {t.globeLegendHigh}
          </span>
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: routeColorHex }} />
            {t.globeLegendActive} {result.totalCradleToBorderPerTonne.toFixed(2)} tCO2e/t
          </span>
        </div>

        <div className="globe-hud-box">
          <span className="sheet-kicker">{t.globeTelemetryHint}</span>
          <span className="mono" style={{ fontSize: 11, fontWeight: 600 }}>
            {result.effectiveSeaDistanceNm.toLocaleString("en-US")} nm | {result.vesselSpeedKnots.toFixed(1)} kn |{" "}
            {result.transitDays.toFixed(1)} d | IMO CII {result.imoCiiRating}
          </span>
        </div>
      </div>
    </div>
  );
};
