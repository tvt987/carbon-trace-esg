import * as THREE from "three";
import {
  NorthSeaActivityPhaseId,
  NorthSeaChoreographyFrame
} from "../engines/northSeaActivityDirector";

export interface LivingNorthSeaActorsHandle {
  root: THREE.Group;
  pickables: THREE.Object3D[];
  update(
    frame: NorthSeaChoreographyFrame,
    dtSec: number,
    elapsedSec: number,
    isDaylight: boolean
  ): void;
  dispose(): void;
}

function createTelemetryStandTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#07131e";
    ctx.fillRect(0, 0, 512, 320);

    ctx.strokeStyle = "rgba(16, 185, 129, 0.16)";
    ctx.lineWidth = 1;
    for (let x = 24; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 48);
      ctx.lineTo(x, 286);
      ctx.stroke();
    }
    for (let y = 56; y < 290; y += 32) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(496, y);
      ctx.stroke();
    }

    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 500, 308);

    ctx.fillStyle = "#0d2436";
    ctx.fillRect(10, 10, 492, 42);
    ctx.fillStyle = "#34d399";
    ctx.font = "700 20px monospace";
    ctx.fillText("NORTH SEA CBAM CARBON-FLOW TELEMETRY", 24, 38);

    const bars = [0.42, 0.56, 0.68, 0.78, 0.85, 0.94, 0.98];
    for (let i = 0; i < bars.length; i++) {
      const bx = 28 + i * 38;
      const bh = Math.round(bars[i] * 124);
      const by = 220 - bh;
      ctx.fillStyle = i >= 5 ? "#34d399" : "#38bdf8";
      ctx.fillRect(bx, by, 24, bh);
    }

    ctx.fillStyle = "#0e2233";
    ctx.fillRect(306, 70, 182, 56);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.strokeRect(306, 70, 182, 56);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 13px monospace";
    ctx.fillText("SUBSEA INJECTION", 318, 92);
    ctx.fillStyle = "#34d399";
    ctx.font = "700 22px monospace";
    ctx.fillText("148 BAR // 1.82 Mt", 318, 117);

    ctx.fillStyle = "#0e2233";
    ctx.fillRect(306, 138, 182, 56);
    ctx.strokeStyle = "#10b981";
    ctx.strokeRect(306, 138, 182, 56);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 13px monospace";
    ctx.fillText("CH4 LIDAR AUDIT", 318, 160);
    ctx.fillStyle = "#22d3ee";
    ctx.font = "700 22px monospace";
    ctx.fillText("0.00 PPM CLEAR", 318, 185);

    ctx.fillStyle = "#1d1a08";
    ctx.fillRect(306, 206, 182, 56);
    ctx.strokeStyle = "#eab308";
    ctx.strokeRect(306, 206, 182, 56);
    ctx.fillStyle = "#fde047";
    ctx.font = "700 17px monospace";
    ctx.fillText("EU CBAM VERIFIED", 318, 232);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 13px monospace";
    ctx.fillText("REG (EU) 2023/956", 318, 252);

    ctx.fillStyle = "#062c24";
    ctx.fillRect(18, 274, 476, 28);
    ctx.fillStyle = "#6ee7b7";
    ctx.font = "700 14px monospace";
    ctx.fillText("MV NORTHERN LIGHTS -> AQUIFER STORAGE // SEALED", 28, 293);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTabletTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#071a26";
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 248, 184);
    ctx.fillStyle = "#6ee7b7";
    ctx.font = "700 18px monospace";
    ctx.fillText("ESG MRV AUDIT", 18, 34);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(18, 52, 218, 8);
    ctx.fillStyle = "#10b981";
    ctx.fillRect(18, 74, 180, 14);
    ctx.fillStyle = "#22d3ee";
    ctx.fillRect(18, 100, 202, 14);
    ctx.fillStyle = "#eab308";
    ctx.fillRect(18, 126, 164, 14);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 15px monospace";
    ctx.fillText("CO2 LOCKED: 100%", 18, 168);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTankerNameplateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0b2e35";
    ctx.fillRect(0, 0, 512, 80);
    ctx.fillStyle = "#10b981";
    ctx.fillRect(0, 62, 512, 18);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 30px monospace";
    ctx.textAlign = "center";
    ctx.fillText("MV NORTHERN LIGHTS // LCO2", 256, 44);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the Wave 18 Living World actors for the North Sea Decarbonization & CBAM 3D stage.
 * Zero PointLights, zero per-frame allocations, SwiftShader-friendly draw count, complete disposal.
 */
export function createLivingNorthSeaActors(
  isSwiftShader = false
): LivingNorthSeaActorsHandle {
  const root = new THREE.Group();
  root.name = "LivingNorthSeaActors";
  const allowShadows = !isSwiftShader;

  const pickables: THREE.Object3D[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const tagActorPickable = <T extends THREE.Object3D>(
    obj: T,
    phase: NorthSeaActivityPhaseId
  ): T => {
    obj.userData.activityPhase = phase;
    obj.userData.isHeroAsset = true;
    pickables.push(obj);
    return obj;
  };

  // ---------------------------------------------------------------------------
  // Shared Sculpted PBR & Emissive Materials (ZERO PointLights!)
  // ---------------------------------------------------------------------------
  const deckSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#2b3a4a",
      roughness: 0.56,
      metalness: 0.72
    })
  );
  const brushedTitaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#dbe6f0",
      roughness: 0.28,
      metalness: 0.82
    })
  );
  const pearlWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#f4f8fb",
      roughness: 0.26,
      metalness: 0.24
    })
  );
  const marineYellowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#eab308",
      roughness: 0.36,
      metalness: 0.38
    })
  );
  const seaEmeraldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#10b981",
      emissive: new THREE.Color("#059669"),
      emissiveIntensity: 0.42,
      roughness: 0.3,
      metalness: 0.42
    })
  );
  const oceanTealHullMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#0e4350",
      roughness: 0.42,
      metalness: 0.46
    })
  );
  const carbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#1e293b",
      roughness: 0.46,
      metalness: 0.55
    })
  );
  const emeraldGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#34d399",
      emissive: new THREE.Color("#10b981"),
      emissiveIntensity: 1.5,
      roughness: 0.18,
      metalness: 0.25
    })
  );
  const cyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#67e8f9",
      emissive: new THREE.Color("#06b6d4"),
      emissiveIntensity: 1.4,
      roughness: 0.18,
      metalness: 0.2
    })
  );
  const goldHaloMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#fde047",
      emissive: new THREE.Color("#eab308"),
      emissiveIntensity: 1.15,
      roughness: 0.22,
      metalness: 0.85,
      transparent: true,
      opacity: 0.88
    })
  );
  const emeraldHaloMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#34d399",
      emissive: new THREE.Color("#10b981"),
      emissiveIntensity: 1.48,
      roughness: 0.2,
      metalness: 0.5,
      transparent: true,
      opacity: 0.88
    })
  );
  const armorGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#a7f3d0",
      roughness: 0.14,
      metalness: 0.12,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    })
  );
  const foamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#e6f6fc",
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );

  const injectionCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#34d399",
      emissive: new THREE.Color("#10b981"),
      emissiveIntensity: 1.25,
      roughness: 0.15,
      metalness: 0.2
    })
  );
  const pulseRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#22d3ee",
      transparent: true,
      opacity: 0.88,
      depthWrite: false
    })
  );
  const cryoBeadMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#67e8f9",
      transparent: true,
      opacity: 0.92
    })
  );
  const subseaHaloMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    subseaHaloMats.push(
      trackMat(
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? "#10b981" : "#38bdf8",
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      )
    );
  }
  const wakeRingMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    wakeRingMats.push(
      trackMat(
        new THREE.MeshBasicMaterial({
          color: "#dcf7ff",
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      )
    );
  }
  const laserFanMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#22d3ee",
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  const laserSweepRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#34d399",
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  const cryoFlowPipeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#34d399",
      emissive: new THREE.Color("#10b981"),
      emissiveIntensity: 0.72,
      roughness: 0.24,
      metalness: 0.35
    })
  );
  const droneStrobeMat = trackMat(new THREE.MeshBasicMaterial({ color: "#34d399" }));
  const rotorDiscMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#cffafe",
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );

  // ---------------------------------------------------------------------------
  // ACTOR 1: FOREGROUND PLATFORM BALCONY + 3D OFFSHORE ESG VERIFICATION ENGINEER
  //          + ILLUMINATED CBAM CARBON-FLOW TELEMETRY STAND
  // ---------------------------------------------------------------------------
  const balconyGroup = new THREE.Group();
  balconyGroup.position.set(6.9, 5.15, 8.2);
  balconyGroup.rotation.y = -0.34;
  root.add(balconyGroup);

  const balconyDeck = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.24, 2.8)), deckSteelMat),
    "cbam_verified"
  );
  balconyDeck.castShadow = allowShadows;
  balconyDeck.receiveShadow = allowShadows;
  balconyGroup.add(balconyDeck);

  const deckTrimF = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.46, 0.08, 0.08)),
    emeraldGlowMat
  );
  deckTrimF.position.set(0, 0.02, 1.42);
  balconyGroup.add(deckTrimF);
  const deckTrimL = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.08, 2.86)),
    emeraldGlowMat
  );
  deckTrimL.position.set(-2.22, 0.02, 0);
  balconyGroup.add(deckTrimL);

  // Grounded 4-leg offshore marine steel jacket descending below waterline (local y = -5.15 is water)
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 7.0, 10));
  const legCoords: readonly [number, number][] = [
    [-1.85, -1.1],
    [1.85, -1.1],
    [-1.85, 1.1],
    [1.85, 1.1]
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(legGeo, marineYellowMat);
    leg.position.set(lx, -3.6, lz);
    balconyGroup.add(leg);
  }
  const braceGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 4.1, 6));
  const braceF = new THREE.Mesh(braceGeo, deckSteelMat);
  braceF.position.set(0, -2.55, 1.1);
  braceF.rotation.z = Math.PI * 0.34;
  balconyGroup.add(braceF);
  const braceF2 = new THREE.Mesh(braceGeo, deckSteelMat);
  braceF2.position.set(0, -2.55, 1.1);
  braceF2.rotation.z = -Math.PI * 0.34;
  balconyGroup.add(braceF2);

  // Waterline contact foam ring around balcony jacket at world y = 0.045 (local y = -5.105)
  const balconyFoam = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.75, 2.55, 20)),
    foamMat
  );
  balconyFoam.rotation.x = -Math.PI / 2;
  balconyFoam.position.set(0, -5.105, 0);
  balconyGroup.add(balconyFoam);

  // Structural access gangway linking balcony cleanly back onto the Right Quay
  const gangway = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.4, 0.18, 4.8)),
    deckSteelMat
  );
  gangway.position.set(0.55, -1.65, -2.95);
  gangway.rotation.x = 0.62;
  balconyGroup.add(gangway);

  // Back & side safety railings (front left open so Engineer & Stand are 100% unobstructed)
  const railPostGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.96, 6));
  for (const rx of [-2.1, -0.7, 0.7, 2.1]) {
    const post = new THREE.Mesh(railPostGeo, brushedTitaniumMat);
    post.position.set(rx, 0.6, -1.32);
    balconyGroup.add(post);
  }
  const backTopRail = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 4.26, 6)),
    brushedTitaniumMat
  );
  backTopRail.rotation.z = Math.PI / 2;
  backTopRail.position.set(0, 1.06, -1.32);
  balconyGroup.add(backTopRail);

  for (const side of [-1, 1]) {
    const sideRail = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 2.55, 6)),
      brushedTitaniumMat
    );
    sideRail.rotation.x = Math.PI / 2;
    sideRail.position.set(side * 2.1, 1.06, -0.04);
    balconyGroup.add(sideRail);
    const frontPost = new THREE.Mesh(railPostGeo, brushedTitaniumMat);
    frontPost.position.set(side * 2.1, 0.6, 1.24);
    balconyGroup.add(frontPost);
  }

  // --- Sculpted Expressive 3D Offshore ESG Verification Engineer ---
  const engineerGroup = new THREE.Group();
  engineerGroup.position.set(-0.62, 0.12, 0.28);
  engineerGroup.scale.setScalar(1.66);
  balconyGroup.add(engineerGroup);

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#f5c7a5",
      emissive: new THREE.Color("#d08c66"),
      emissiveIntensity: 0.28,
      roughness: 0.48,
      metalness: 0.02
    })
  );
  const cheekMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#f29b8a",
      emissive: new THREE.Color("#d97766"),
      emissiveIntensity: 0.22,
      roughness: 0.6,
      metalness: 0.0
    })
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#2a1d17",
      roughness: 0.62,
      metalness: 0.08
    })
  );
  const scleraMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      emissive: new THREE.Color("#e2e8f0"),
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.0
    })
  );
  const irisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#1b2a4a",
      roughness: 0.2,
      metalness: 0.15
    })
  );
  const pupilMat = trackMat(new THREE.MeshBasicMaterial({ color: "#090d16" }));
  const catchlightMat = trackMat(new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  const smileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#c9534f",
      emissive: new THREE.Color("#8f2c2a"),
      emissiveIntensity: 0.25,
      roughness: 0.4
    })
  );
  const coatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#172638",
      roughness: 0.62,
      metalness: 0.14
    })
  );
  const safetyOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#f97316",
      emissive: new THREE.Color("#c2410c"),
      emissiveIntensity: 0.24,
      roughness: 0.42,
      metalness: 0.1
    })
  );
  const reflectiveStripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#e2f5f0",
      emissive: new THREE.Color("#99f6e4"),
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.55
    })
  );
  const bootMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#111827",
      roughness: 0.7,
      metalness: 0.18
    })
  );

  // Boots + Legs (grounded cleanly at y = 0)
  const bootGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.12, 0.24));
  const bootTrimGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.035, 0.25));
  const legUpperGeo = trackGeo(new THREE.CylinderGeometry(0.082, 0.072, 0.72, 10));
  for (const sx of [-0.115, 0.115]) {
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.set(sx, 0.06, 0.03);
    engineerGroup.add(boot);

    const trim = new THREE.Mesh(bootTrimGeo, marineYellowMat);
    trim.position.set(sx, 0.02, 0.03);
    engineerGroup.add(trim);

    const leg = new THREE.Mesh(legUpperGeo, coatMat);
    leg.position.set(sx, 0.47, 0);
    engineerGroup.add(leg);
  }

  const upperBodyGroup = new THREE.Group();
  upperBodyGroup.position.set(0, 0.82, 0);
  engineerGroup.add(upperBodyGroup);

  const torsoMesh = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.225, 0.185, 0.56, 14)), coatMat),
    "cbam_verified"
  );
  torsoMesh.position.y = 0.28;
  torsoMesh.scale.set(1.06, 1.0, 0.72);
  torsoMesh.castShadow = allowShadows;
  upperBodyGroup.add(torsoMesh);

  const vestCore = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.236, 0.198, 0.44, 14)), safetyOrangeMat),
    "cbam_verified"
  );
  vestCore.position.y = 0.29;
  vestCore.scale.set(1.08, 1.0, 0.76);
  upperBodyGroup.add(vestCore);

  const vestEmeraldBelt = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.214, 0.206, 0.11, 14)),
    seaEmeraldMat
  );
  vestEmeraldBelt.position.y = 0.12;
  vestEmeraldBelt.scale.set(1.09, 1.0, 0.78);
  upperBodyGroup.add(vestEmeraldBelt);

  const stripeHoriz = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.228, 0.222, 0.045, 14)),
    reflectiveStripeMat
  );
  stripeHoriz.position.y = 0.25;
  stripeHoriz.scale.set(1.1, 1.0, 0.8);
  upperBodyGroup.add(stripeHoriz);

  for (const sx of [-0.11, 0.11]) {
    const vStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.042, 0.36, 0.03)),
      reflectiveStripeMat
    );
    vStripe.position.set(sx, 0.32, 0.175);
    upperBodyGroup.add(vStripe);
  }

  const collar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.09, 12)),
    seaEmeraldMat
  );
  collar.position.y = 0.56;
  upperBodyGroup.add(collar);

  const neck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.068, 0.075, 0.11, 10)),
    skinMat
  );
  neck.position.y = 0.62;
  upperBodyGroup.add(neck);

  // --- Expressive Sculpted Head Group (Hair & Hard Hat Strictly Tilted Back!) ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0.01);
  upperBodyGroup.add(headGroup);

  const headMesh = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 16, 14)), skinMat),
    "cbam_verified"
  );
  headMesh.position.set(0, 0.21, 0);
  headMesh.scale.set(0.95, 1.04, 0.96);
  headGroup.add(headMesh);

  const scleraGeo = trackGeo(new THREE.SphereGeometry(0.037, 10, 8));
  const irisGeo = trackGeo(new THREE.SphereGeometry(0.024, 10, 8));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.013, 8, 6));
  const catchGeo = trackGeo(new THREE.SphereGeometry(0.0085, 6, 6));
  const browGeo = trackGeo(new THREE.TorusGeometry(0.042, 0.008, 6, 10, Math.PI * 0.72));
  const cheekGeo = trackGeo(new THREE.SphereGeometry(0.032, 8, 6));
  const earGeo = trackGeo(new THREE.SphereGeometry(0.032, 8, 6));

  for (const side of [-1, 1]) {
    const ex = side * 0.072;
    const ey = 0.242;
    const ez = 0.184;

    const sclera = new THREE.Mesh(scleraGeo, scleraMat);
    sclera.position.set(ex, ey, ez);
    sclera.scale.set(1.05, 0.96, 0.68);
    headGroup.add(sclera);

    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.set(ex, ey, ez + 0.016);
    iris.scale.set(1.0, 1.0, 0.58);
    headGroup.add(iris);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(ex, ey, ez + 0.025);
    pupil.scale.set(1.0, 1.0, 0.5);
    headGroup.add(pupil);

    const catchlight = new THREE.Mesh(catchGeo, catchlightMat);
    catchlight.position.set(ex + 0.01, ey + 0.01, ez + 0.031);
    headGroup.add(catchlight);

    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(ex, ey + 0.024, ez - 0.002);
    brow.rotation.z = Math.PI * 0.14 - side * 0.08;
    headGroup.add(brow);

    const cheek = new THREE.Mesh(cheekGeo, cheekMat);
    cheek.position.set(side * 0.108, 0.182, 0.172);
    cheek.scale.set(1.05, 0.65, 0.4);
    headGroup.add(cheek);

    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * 0.205, 0.205, -0.01);
    ear.scale.set(0.55, 1.15, 0.75);
    headGroup.add(ear);
  }

  const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 8, 6)), skinMat);
  nose.position.set(0, 0.208, 0.214);
  nose.scale.set(0.85, 1.15, 1.05);
  headGroup.add(nose);

  const smile = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.054, 0.0105, 6, 12, Math.PI * 0.74)),
    smileMat
  );
  smile.position.set(0, 0.176, 0.194);
  smile.rotation.z = Math.PI + Math.PI * 0.13;
  headGroup.add(smile);

  // Back-Tilted Hair Dome + Ponytail (NEVER covers forehead or front face +Z!)
  const hairCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.232, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.44)),
    hairMat
  );
  hairCap.position.set(0, 0.238, -0.072);
  hairCap.rotation.x = -0.64;
  headGroup.add(hairCap);

  const ponytail = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.068, 0.24, 10)),
    hairMat
  );
  ponytail.position.set(0, 0.155, -0.255);
  ponytail.rotation.x = -2.52;
  headGroup.add(ponytail);

  // Glossy Pearl-White Marine Safety Hard Hat (perched high & tilted back!)
  const hatDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.252, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42)),
    pearlWhiteMat
  );
  hatDome.position.set(0, 0.305, -0.024);
  hatDome.rotation.x = -0.22;
  headGroup.add(hatDome);

  const hatRidge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.056, 0.048, 0.34)),
    seaEmeraldMat
  );
  hatRidge.position.set(0, 0.525, -0.055);
  hatRidge.rotation.x = -0.22;
  headGroup.add(hatRidge);

  const hatVisor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.255, 0.262, 0.028, 14, 1, false, -0.75, 1.5)),
    pearlWhiteMat
  );
  hatVisor.position.set(0, 0.365, 0.032);
  hatVisor.rotation.x = -0.26;
  headGroup.add(hatVisor);

  // Left Arm Holding Illuminated ESG Inspection Tablet
  const leftArmGroup = new THREE.Group();
  leftArmGroup.position.set(-0.255, 0.49, 0.02);
  upperBodyGroup.add(leftArmGroup);

  const upperArmGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.052, 0.32, 8));
  const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.044, 0.28, 8));
  const handGeo = trackGeo(new THREE.SphereGeometry(0.048, 8, 6));

  const leftUpper = new THREE.Mesh(upperArmGeo, coatMat);
  leftUpper.position.set(-0.02, -0.14, 0.04);
  leftUpper.rotation.x = -0.35;
  leftUpper.rotation.z = -0.12;
  leftArmGroup.add(leftUpper);

  const leftFore = new THREE.Mesh(forearmGeo, coatMat);
  leftFore.position.set(0.04, -0.24, 0.21);
  leftFore.rotation.x = -1.28;
  leftFore.rotation.z = 0.28;
  leftArmGroup.add(leftFore);

  const leftHand = new THREE.Mesh(handGeo, skinMat);
  leftHand.position.set(0.08, -0.22, 0.34);
  leftArmGroup.add(leftHand);

  const tabletTex = trackTex(createTabletTexture());
  const tabletScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tabletTex,
      emissiveMap: tabletTex,
      emissive: new THREE.Color("#ffffff"),
      emissiveIntensity: 0.78,
      roughness: 0.2,
      metalness: 0.1
    })
  );
  const tabletBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.26, 0.028)),
    carbonMat
  );
  tabletBody.position.set(0.11, -0.16, 0.38);
  tabletBody.rotation.set(-0.52, 0.22, -0.08);
  leftArmGroup.add(tabletBody);

  const tabletScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.32, 0.22)),
    tabletScreenMat
  );
  tabletScreen.position.set(0, 0, 0.016);
  tabletBody.add(tabletScreen);

  // Right Arm (gestures gracefully outward toward Telemetry Stand / upward in verification)
  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(0.255, 0.49, 0.02);
  upperBodyGroup.add(rightArmGroup);

  const rightUpper = new THREE.Mesh(upperArmGeo, coatMat);
  rightUpper.position.set(0.05, -0.14, 0.03);
  rightUpper.rotation.z = 0.24;
  rightArmGroup.add(rightUpper);

  const rightForeGroup = new THREE.Group();
  rightForeGroup.position.set(0.09, -0.26, 0.05);
  rightArmGroup.add(rightForeGroup);

  const rightFore = new THREE.Mesh(forearmGeo, coatMat);
  rightFore.position.set(0.04, -0.09, 0.11);
  rightFore.rotation.x = -0.82;
  rightFore.rotation.z = 0.18;
  rightForeGroup.add(rightFore);

  const rightHand = new THREE.Mesh(handGeo, skinMat);
  rightHand.position.set(0.07, -0.15, 0.23);
  rightForeGroup.add(rightHand);

  // --- Illuminated CBAM Carbon-Flow Telemetry Stand ---
  const standGroup = new THREE.Group();
  standGroup.position.set(0.92, 0.12, 0.14);
  standGroup.rotation.y = -0.16;
  balconyGroup.add(standGroup);

  const standBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.48, 0.14, 0.78)),
    deckSteelMat
  );
  standBase.position.y = 0.07;
  standGroup.add(standBase);

  for (const sx of [-0.46, 0.46]) {
    const col = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.065, 0.08, 1.42, 10)),
      brushedTitaniumMat
    );
    col.position.set(sx, 0.8, -0.06);
    standGroup.add(col);
  }

  const consoleHood = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.74, 1.12, 0.2)), carbonMat),
    "cbam_verified"
  );
  consoleHood.position.set(0, 1.72, 0.0);
  consoleHood.rotation.x = -0.18;
  standGroup.add(consoleHood);

  const standTex = trackTex(createTelemetryStandTexture());
  const standScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: standTex,
      emissiveMap: standTex,
      emissive: new THREE.Color("#ffffff"),
      emissiveIntensity: 0.94,
      roughness: 0.18,
      metalness: 0.1
    })
  );
  const standScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.6, 0.98)),
    standScreenMat
  );
  standScreen.position.set(0, 0, 0.105);
  consoleHood.add(standScreen);

  const standHeaderBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.76, 0.08, 0.22)),
    emeraldGlowMat
  );
  standHeaderBar.position.set(0, 0.59, 0);
  consoleHood.add(standHeaderBar);

  // CBAM Verified Emerald-Gold Halo crowning Telemetry Stand
  const standHaloGroup = new THREE.Group();
  standHaloGroup.position.set(0, 2.75, 0);
  standGroup.add(standHaloGroup);

  const standHaloOuter = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.76, 0.042, 8, 22)),
    emeraldHaloMat
  );
  standHaloOuter.rotation.x = Math.PI / 2;
  standHaloGroup.add(standHaloOuter);

  const standHaloInner = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.54, 0.032, 8, 20)),
    goldHaloMat
  );
  standHaloInner.rotation.x = Math.PI / 2;
  standHaloGroup.add(standHaloInner);

  const standSealDiamond = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.22, 0)),
    emeraldHaloMat
  );
  standHaloGroup.add(standSealDiamond);

  // ---------------------------------------------------------------------------
  // ACTOR 2: OFFSHORE CO2 INJECTION MANIFOLD & SUBSEA WELLHEAD RISER PLATFORM
  // ---------------------------------------------------------------------------
  const manifoldGroup = new THREE.Group();
  manifoldGroup.position.set(-4.5, 0.0, 3.6);
  root.add(manifoldGroup);

  const mLegGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 4.3, 10));
  const mLegs: readonly [number, number][] = [
    [-1.12, -1.12],
    [1.12, -1.12],
    [-1.12, 1.12],
    [1.12, 1.12]
  ];
  for (const [mx, mz] of mLegs) {
    const leg = new THREE.Mesh(mLegGeo, marineYellowMat);
    leg.position.set(mx, 0.65, mz);
    manifoldGroup.add(leg);
  }

  const manifoldFoam = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.35, 2.25, 22)),
    foamMat
  );
  manifoldFoam.rotation.x = -Math.PI / 2;
  manifoldFoam.position.y = 0.045;
  manifoldGroup.add(manifoldFoam);

  // Elevated pipeline bridge linking cleanly onto Left Quay chamfered corner
  const manifoldBridge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.4, 0.22, 2.4)),
    deckSteelMat
  );
  manifoldBridge.position.set(-1.35, 1.85, -1.05);
  manifoldBridge.rotation.y = 0.85;
  manifoldBridge.rotation.x = -0.32;
  manifoldGroup.add(manifoldBridge);

  const manifoldDeck = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 0.26, 2.9)), deckSteelMat),
    "subsea_inject"
  );
  manifoldDeck.position.y = 2.6;
  manifoldDeck.castShadow = allowShadows;
  manifoldDeck.receiveShadow = allowShadows;
  manifoldGroup.add(manifoldDeck);

  // Twin high-pressure CO2 buffer accumulators on deck
  const accumGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 1.85, 14));
  accumGeo.rotateZ(Math.PI / 2);
  for (const az of [-0.9, 0.9]) {
    const tank = tagActorPickable(new THREE.Mesh(accumGeo, pearlWhiteMat), "subsea_inject");
    tank.position.set(0, 3.05, az);
    manifoldGroup.add(tank);

    const band = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.28, 14)),
      seaEmeraldMat
    );
    band.rotation.z = Math.PI / 2;
    band.position.set(0, 3.05, az);
    manifoldGroup.add(band);
  }

  // Upper Injection Derrick Gantry Frame
  const gantryPostGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 2.85, 8));
  for (const [gx, gz] of [
    [-0.78, -0.58],
    [0.78, -0.58],
    [-0.78, 0.58],
    [0.78, 0.58]
  ]) {
    const post = new THREE.Mesh(gantryPostGeo, marineYellowMat);
    post.position.set(gx, 4.1, gz);
    manifoldGroup.add(post);
  }
  const gantryCrown = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.92, 0.34, 1.48)), brushedTitaniumMat),
    "subsea_inject"
  );
  gantryCrown.position.y = 5.5;
  manifoldGroup.add(gantryCrown);

  // Armored Glass & Titanium Subsea Injection Wellhead Riser Column (y = 5.3 down to -1.5)
  const riserJacket = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.44, 6.6, 16)), armorGlassMat),
    "subsea_inject"
  );
  riserJacket.position.y = 2.0;
  manifoldGroup.add(riserJacket);

  const riserCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 6.4, 12)),
    injectionCoreMat
  );
  riserCore.position.y = 2.05;
  manifoldGroup.add(riserCore);

  // 7 Descending Pressurized Emerald-Cyan CO2 Injection Pulse Rings!
  const pulseRings: THREE.Mesh[] = [];
  const pulseRingGeo = trackGeo(new THREE.TorusGeometry(0.48, 0.078, 8, 20));
  for (let i = 0; i < 7; i++) {
    const ring = new THREE.Mesh(pulseRingGeo, pulseRingMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.22 + (i / 7) * 5.0;
    manifoldGroup.add(ring);
    pulseRings.push(ring);
  }

  // 3 Expanding Subsea Geological Storage Ripple Halos right at the ocean collar (y = 0.09)
  const subseaHalos: THREE.Mesh[] = [];
  const subseaHaloGeo = trackGeo(new THREE.RingGeometry(0.85, 1.24, 24));
  subseaHaloGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const hMesh = new THREE.Mesh(subseaHaloGeo, subseaHaloMats[i]);
    hMesh.position.y = 0.09 + i * 0.014;
    manifoldGroup.add(hMesh);
    subseaHalos.push(hMesh);
  }

  // Articulated Emerald Cryogenic Loading Arm reaching flush onto docked CO2 Tanker (-6.85, 1.9, +5.25)
  const cryoArmPivot = new THREE.Group();
  cryoArmPivot.position.set(-0.92, 2.95, 0.92);
  manifoldGroup.add(cryoArmPivot);

  const cryoBoom = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 2.15, 10)),
    cryoFlowPipeMat
  );
  cryoBoom.rotation.z = Math.PI / 2;
  cryoBoom.position.set(-1.02, -0.18, 0.44);
  cryoBoom.rotation.y = 0.42;
  cryoBoom.rotation.x = 0.12;
  cryoArmPivot.add(cryoBoom);

  const cryoCoupler = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.13, 0.1, 0.95, 10)),
    emeraldGlowMat
  );
  cryoCoupler.position.set(-1.95, -0.78, 0.86);
  cryoArmPivot.add(cryoCoupler);

  // 3 Luminous Cryo CO2 Flow Beads pulsing along the transfer arm into the manifold
  const cryoBeads: THREE.Mesh[] = [];
  const beadGeo = trackGeo(new THREE.SphereGeometry(0.15, 8, 6));
  for (let i = 0; i < 3; i++) {
    const bead = new THREE.Mesh(beadGeo, cryoBeadMat);
    cryoArmPivot.add(bead);
    cryoBeads.push(bead);
  }

  // Terminal CBAM Verified Carbon-Credit Crown Halo (above injection derrick)
  const terminalHaloGroup = new THREE.Group();
  terminalHaloGroup.position.set(0, 6.65, 0);
  manifoldGroup.add(terminalHaloGroup);

  const termHaloOuter = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.65, 0.068, 8, 28)),
    emeraldHaloMat
  );
  termHaloOuter.rotation.x = Math.PI / 2;
  terminalHaloGroup.add(termHaloOuter);

  const termHaloGold = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.22, 0.052, 8, 24)),
    goldHaloMat
  );
  termHaloGold.rotation.x = Math.PI / 2;
  terminalHaloGroup.add(termHaloGold);

  const termHaloCore = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.42, 0)),
    emeraldHaloMat
  );
  terminalHaloGroup.add(termHaloCore);

  // ---------------------------------------------------------------------------
  // ACTOR 3: ANIMATED LIQUID-CO2 SEQUESTRATION TANKER ("MV NORTHERN LIGHTS")
  // ---------------------------------------------------------------------------
  const tankerGroup = new THREE.Group();
  tankerGroup.position.set(-8.55, 0.0, 5.55);
  tankerGroup.rotation.y = -0.2;
  tankerGroup.scale.setScalar(0.86);
  root.add(tankerGroup);

  const tHullShape = new THREE.Shape();
  tHullShape.moveTo(3.45, 0.0);
  tHullShape.quadraticCurveTo(2.1, 0.96, 0.65, 1.02);
  tHullShape.lineTo(-2.35, 1.02);
  tHullShape.quadraticCurveTo(-3.08, 0.92, -3.22, 0.45);
  tHullShape.lineTo(-3.22, -0.45);
  tHullShape.quadraticCurveTo(-3.08, -0.92, -2.35, -1.02);
  tHullShape.lineTo(0.65, -1.02);
  tHullShape.quadraticCurveTo(2.1, -0.96, 3.45, 0.0);

  const tHullGeo = trackGeo(
    new THREE.ExtrudeGeometry(tHullShape, {
      depth: 0.98,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.1,
      bevelSegments: 1
    })
  );
  tHullGeo.rotateX(Math.PI / 2);

  const tankerHull = tagActorPickable(new THREE.Mesh(tHullGeo, pearlWhiteMat), "co2_tanker");
  tankerHull.position.y = 1.08;
  tankerHull.castShadow = allowShadows;
  tankerHull.receiveShadow = allowShadows;
  tankerGroup.add(tankerHull);

  const tankerEmeraldBand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.6, 0.24, 2.12)),
    seaEmeraldMat
  );
  tankerEmeraldBand.position.set(-0.2, 0.62, 0);
  tankerGroup.add(tankerEmeraldBand);

  const tankerLowerHull = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.95, 0.88, 0.38, 16)),
    oceanTealHullMat
  );
  tankerLowerHull.scale.set(3.25, 1.0, 1.04);
  tankerLowerHull.position.y = 0.18;
  tankerGroup.add(tankerLowerHull);

  // Side livery nameplate ("MV NORTHERN LIGHTS // LCO2")
  const nameTex = trackTex(createTankerNameplateTexture());
  const nameMat = trackMat(new THREE.MeshBasicMaterial({ map: nameTex }));
  const namePlate = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, 0.42)), nameMat);
  namePlate.position.set(0.25, 0.74, 1.13);
  tankerGroup.add(namePlate);

  // 4 Sculpted Pressurized Liquid-CO2 Cylindrical Cargo Tanks
  const co2TankBodyGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 1.55, 14));
  co2TankBodyGeo.rotateZ(Math.PI / 2);
  const co2TankCapGeo = trackGeo(new THREE.SphereGeometry(0.42, 10, 8));
  const co2Coords: readonly [number, number][] = [
    [1.1, -0.46],
    [1.1, 0.46],
    [-0.65, -0.46],
    [-0.65, 0.46]
  ];
  for (const [cx, cz] of co2Coords) {
    const body = tagActorPickable(new THREE.Mesh(co2TankBodyGeo, brushedTitaniumMat), "co2_tanker");
    body.position.set(cx, 1.48, cz);
    tankerGroup.add(body);

    const capF = new THREE.Mesh(co2TankCapGeo, pearlWhiteMat);
    capF.position.set(cx + 0.77, 1.48, cz);
    tankerGroup.add(capF);

    const capA = new THREE.Mesh(co2TankCapGeo, pearlWhiteMat);
    capA.position.set(cx - 0.77, 1.48, cz);
    tankerGroup.add(capA);

    const saddle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.42, 0.92)),
      seaEmeraldMat
    );
    saddle.position.set(cx, 1.24, cz);
    tankerGroup.add(saddle);
  }

  const spinePipe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 10)),
    cryoFlowPipeMat
  );
  spinePipe.rotation.z = Math.PI / 2;
  spinePipe.position.set(0.32, 1.98, 0);
  tankerGroup.add(spinePipe);

  // Aft Panoramic Nordic Bridge Superstructure
  const bridgeMain = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 1.38, 1.72)), pearlWhiteMat),
    "co2_tanker"
  );
  bridgeMain.position.set(-2.22, 1.82, 0);
  tankerGroup.add(bridgeMain);

  const bridgeWindows = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.44, 0.34, 1.78)),
    cyanGlowMat
  );
  bridgeWindows.position.set(-2.18, 2.22, 0);
  tankerGroup.add(bridgeWindows);

  const bridgeFunnel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.2, 0.28, 0.85, 10)),
    seaEmeraldMat
  );
  bridgeFunnel.position.set(-2.65, 2.84, 0);
  tankerGroup.add(bridgeFunnel);

  const radarMast = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.04, 0.06, 1.15, 6)),
    brushedTitaniumMat
  );
  radarMast.position.set(-1.95, 3.05, 0);
  tankerGroup.add(radarMast);

  const tankerFoamSkirt = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.95, 1.4, 22)),
    foamMat
  );
  tankerFoamSkirt.rotation.x = -Math.PI / 2;
  tankerFoamSkirt.scale.set(3.4, 1.12, 1);
  tankerFoamSkirt.position.y = 0.045;
  tankerGroup.add(tankerFoamSkirt);

  const wakeRings: THREE.Mesh[] = [];
  const wakeRingGeo = trackGeo(new THREE.RingGeometry(0.45, 0.72, 18));
  wakeRingGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const wr = new THREE.Mesh(wakeRingGeo, wakeRingMats[i]);
    wr.position.set(-3.4 - i * 1.1, 0.04, 0);
    tankerGroup.add(wr);
    wakeRings.push(wr);
  }

  // ---------------------------------------------------------------------------
  // ACTOR 4: OFFSHORE INSPECTION QUAD-DRONE + OPTICAL METHANE-DETECTION LASER FAN
  // ---------------------------------------------------------------------------
  const droneGroup = new THREE.Group();
  droneGroup.position.set(4.8, 10.2, -1.6);
  droneGroup.scale.setScalar(1.42);
  root.add(droneGroup);

  const droneBody = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.28, 0.62)), pearlWhiteMat),
    "drone_audit"
  );
  droneGroup.add(droneBody);

  const droneCanopy = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    seaEmeraldMat
  );
  droneCanopy.position.set(0.04, 0.14, 0);
  droneCanopy.scale.set(1.25, 0.65, 0.85);
  droneGroup.add(droneCanopy);

  const droneStrobe = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.08, 8, 6)),
    droneStrobeMat
  );
  droneStrobe.position.set(0, 0.36, 0);
  droneGroup.add(droneStrobe);

  const rotorDiscs: THREE.Mesh[] = [];
  const armGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.92, 6));
  const shroudGeo = trackGeo(new THREE.TorusGeometry(0.34, 0.036, 6, 14));
  shroudGeo.rotateX(Math.PI / 2);
  const rotorGeo = trackGeo(new THREE.CircleGeometry(0.31, 12));
  rotorGeo.rotateX(-Math.PI / 2);
  const bladeBarGeo = trackGeo(new THREE.BoxGeometry(0.58, 0.015, 0.055));

  const rotorOffsets: readonly [number, number][] = [
    [0.64, 0.56],
    [0.64, -0.56],
    [-0.64, 0.56],
    [-0.64, -0.56]
  ];
  for (const [rx, rz] of rotorOffsets) {
    const arm = new THREE.Mesh(armGeo, carbonMat);
    arm.position.set(rx * 0.52, 0.04, rz * 0.52);
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = Math.atan2(-rz, rx);
    droneGroup.add(arm);

    const shroud = new THREE.Mesh(shroudGeo, seaEmeraldMat);
    shroud.position.set(rx, 0.1, rz);
    droneGroup.add(shroud);

    const disc = new THREE.Mesh(rotorGeo, rotorDiscMat);
    disc.position.set(rx, 0.13, rz);
    const bar = new THREE.Mesh(bladeBarGeo, brushedTitaniumMat);
    disc.add(bar);
    droneGroup.add(disc);
    rotorDiscs.push(disc);
  }

  const gimbalGroup = new THREE.Group();
  gimbalGroup.position.set(0.18, -0.22, 0);
  droneGroup.add(gimbalGroup);

  const sensorPod = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.16, 10, 8)),
    carbonMat
  );
  gimbalGroup.add(sensorPod);

  const sensorLens = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 10)),
    cyanGlowMat
  );
  sensorLens.position.set(0, -0.12, 0);
  gimbalGroup.add(sensorLens);

  const laserFanCone = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.35, 6.2, 14, 1, true)),
    laserFanMat
  );
  laserFanCone.position.set(0, -3.22, 0);
  laserFanCone.scale.set(1.15, 1.0, 0.28);
  gimbalGroup.add(laserFanCone);

  const laserScanRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.72, 2.28, 18)),
    laserSweepRingMat
  );
  laserScanRing.rotation.x = -Math.PI / 2;
  laserScanRing.position.set(0, -6.2, 0);
  laserScanRing.scale.set(1.12, 0.34, 1.0);
  gimbalGroup.add(laserScanRing);

  // Pre-allocated smooth runtime blend state (zero per-frame heap allocations!)
  let curTankerX = -8.55;
  let curTankerZ = 5.55;
  let curTankerYaw = -0.2;
  let curCryoArm = 0.14;
  let curInjection = 0.18;
  let curDroneX = 4.8;
  let curDroneY = 10.2;
  let curDroneZ = -1.6;
  let curDroneYaw = -0.65;
  let curLaserFan = 0.3;
  let curHeadYaw = -0.3;
  let curHeadPitch = -0.04;
  let curRightArm = 0.26;
  let curHalo = 0.14;
  let pulsePhase = 0;

  return {
    root,
    pickables,
    update(frame, dtSec, elapsedSec, isDaylight) {
      const clampedDt = Math.min(Math.max(dtSec, 0), 0.05);
      const blend = 1 - Math.exp(-9.0 * Math.max(clampedDt, 0.016));

      curTankerX += (frame.tankerX - curTankerX) * blend;
      curTankerZ += (frame.tankerZ - curTankerZ) * blend;
      curTankerYaw += (frame.tankerYawRad - curTankerYaw) * blend;
      curCryoArm += (frame.cryoArmEngage - curCryoArm) * blend;
      curInjection += (frame.injectionActive - curInjection) * blend;
      curDroneX += (frame.droneX - curDroneX) * blend;
      curDroneY += (frame.droneY - curDroneY) * blend;
      curDroneZ += (frame.droneZ - curDroneZ) * blend;
      curDroneYaw += (frame.droneYawRad - curDroneYaw) * blend;
      curLaserFan += (frame.laserFanIntensity - curLaserFan) * blend;
      curHeadYaw += (frame.engineerHeadYawRad - curHeadYaw) * blend;
      curHeadPitch += (frame.engineerHeadPitchRad - curHeadPitch) * blend;
      curRightArm += (frame.engineerRightArmRaise - curRightArm) * blend;
      curHalo += (frame.cbamHaloIntensity - curHalo) * blend;

      // 1. Update Liquid-CO2 Tanker Vessel & Wake Foam Rings
      tankerGroup.position.set(curTankerX, frame.tankerY, curTankerZ);
      tankerGroup.rotation.set(frame.tankerPitchRad, curTankerYaw, frame.tankerRollRad);
      for (let i = 0; i < wakeRings.length; i++) {
        const phase = (elapsedSec * 0.65 + i / wakeRings.length) % 1.0;
        const wr = wakeRings[i];
        wr.position.x = -3.15 - phase * 3.2;
        const sc = 0.62 + phase * 1.65;
        wr.scale.set(sc * 1.2, sc, 1);
        wakeRingMats[i].opacity = (1 - phase) * 0.56 * frame.wakeIntensity;
      }

      // 2. Update Articulated Cryogenic Loading Arm & Pressurized Subsea CO2 Injection Pulses
      cryoArmPivot.rotation.z = -0.36 + curCryoArm * 0.36;
      cryoArmPivot.rotation.y = -0.28 + curCryoArm * 0.28;
      cryoFlowPipeMat.emissiveIntensity = 0.35 + curInjection * 1.65;

      pulsePhase = (pulsePhase + clampedDt * frame.pulseFlowSpeed) % 1.0;
      const showBeads = curCryoArm > 0.55;
      cryoBeadMat.opacity = 0.25 + curInjection * 0.72;
      for (let i = 0; i < cryoBeads.length; i++) {
        const b = cryoBeads[i];
        b.visible = showBeads;
        if (showBeads) {
          const t = (pulsePhase + i / cryoBeads.length) % 1.0;
          b.position.set(-1.95 * (1 - t), -0.36 * (1 - t), 0.86 * (1 - t));
        }
      }

      injectionCoreMat.emissiveIntensity = 0.6 + curInjection * 2.3;
      pulseRingMat.opacity = 0.24 + curInjection * 0.74;
      for (let i = 0; i < pulseRings.length; i++) {
        const u = 1.0 - ((pulsePhase + i / pulseRings.length) % 1.0);
        const ring = pulseRings[i];
        ring.position.y = 0.16 + u * 5.05;
        const rScale = 0.88 + curInjection * 0.45 + Math.sin(u * Math.PI) * 0.18;
        ring.scale.set(rScale, rScale, 1.0);
      }

      for (let i = 0; i < subseaHalos.length; i++) {
        const u = (elapsedSec * (0.48 + curInjection * 0.68) + i / subseaHalos.length) % 1.0;
        const halo = subseaHalos[i];
        const sc = 0.95 + u * (1.85 + curInjection * 1.85);
        halo.scale.set(sc, sc, 1.0);
        subseaHaloMats[i].opacity = (1 - u) * (0.16 + curInjection * 0.76);
      }

      // 3. Update Inspection Quad-Drone, Spinning Rotors & Optical Methane Laser Fan
      droneGroup.position.set(curDroneX, curDroneY, curDroneZ);
      droneGroup.rotation.set(frame.dronePitchRad, curDroneYaw, frame.droneRollRad);
      for (let i = 0; i < rotorDiscs.length; i++) {
        rotorDiscs[i].rotation.y += clampedDt * (i % 2 === 0 ? 28.0 : -28.0);
      }
      gimbalGroup.rotation.z = frame.laserSweepAngleRad;
      laserFanCone.visible = curLaserFan > 0.08;
      laserScanRing.visible = curLaserFan > 0.08;
      laserFanMat.opacity = 0.08 + curLaserFan * 0.34;
      laserSweepRingMat.opacity = 0.14 + curLaserFan * 0.68;
      droneStrobeMat.color.set(
        frame.phase === "drone_audit"
          ? "#22d3ee"
          : frame.phase === "cbam_verified"
            ? "#eab308"
            : "#34d399"
      );

      // 4. Update 3D Offshore ESG Verification Engineer Natural Animation
      upperBodyGroup.position.y = 0.82 + frame.engineerBreathOffset;
      headGroup.rotation.y = curHeadYaw;
      headGroup.rotation.x = -curHeadPitch;
      rightArmGroup.rotation.x = -0.15 - curRightArm * 1.05;
      rightArmGroup.rotation.z = 0.22 + curRightArm * 0.28;
      rightForeGroup.rotation.x = -0.22 - curRightArm * 0.32;
      tabletScreenMat.emissiveIntensity = (isDaylight ? 0.68 : 0.95) * frame.engineerTabletGlow;
      standScreenMat.emissiveIntensity = (isDaylight ? 0.72 : 1.05) * (0.85 + curHalo * 0.35);

      // 5. Update CBAM Verified Emerald-Gold Halos (Terminal + Telemetry Stand)
      const haloVisible = curHalo > 0.12;
      terminalHaloGroup.visible = haloVisible;
      standHaloGroup.visible = haloVisible;
      const haloScale = 0.55 + curHalo * 0.58;
      terminalHaloGroup.scale.setScalar(haloScale);
      terminalHaloGroup.position.y = 6.35 + curHalo * 0.42 + Math.sin(elapsedSec * 2.2) * 0.12;
      termHaloOuter.rotation.z = elapsedSec * 0.75;
      termHaloGold.rotation.z = -elapsedSec * 0.95;
      termHaloCore.rotation.y = elapsedSec * 1.35;

      standHaloGroup.scale.setScalar(0.55 + curHalo * 0.52);
      standHaloGroup.position.y = 2.65 + curHalo * 0.24 + Math.sin(elapsedSec * 2.4 + 0.8) * 0.06;
      standHaloOuter.rotation.z = -elapsedSec * 0.85;
      standHaloInner.rotation.z = elapsedSec * 1.1;
      standSealDiamond.rotation.y = elapsedSec * 1.4;

      emeraldHaloMat.opacity = 0.15 + curHalo * 0.82;
      goldHaloMat.opacity = 0.15 + curHalo * 0.82;
      skinMat.emissiveIntensity = isDaylight ? 0.16 : 0.3;
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
      geometries.length = 0;
      materials.length = 0;
      textures.length = 0;
      pickables.length = 0;
    }
  };
}
