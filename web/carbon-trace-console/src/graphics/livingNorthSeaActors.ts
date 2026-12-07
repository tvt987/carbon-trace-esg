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
    isDaylight: boolean,
    vesselZ?: number
  ): void;
  dispose(): void;
}

function createRotterdamTotemTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#06111c";
    ctx.fillRect(0, 0, 512, 384);

    // Subtle telemetry grid
    ctx.strokeStyle = "rgba(16, 185, 129, 0.16)";
    ctx.lineWidth = 1;
    for (let x = 24; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 56);
      ctx.lineTo(x, 336);
      ctx.stroke();
    }
    for (let y = 64; y < 340; y += 32) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(496, y);
      ctx.stroke();
    }

    // Outer emerald frame
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, 500, 372);

    // Header band
    ctx.fillStyle = "#0c2234";
    ctx.fillRect(10, 10, 492, 48);
    ctx.fillStyle = "#34d399";
    ctx.font = "700 20px monospace";
    ctx.fillText("ROTTERDAM NL-RTM // SHORE-POWER & CBAM", 22, 41);

    // Decarbonization intensity bar graph (left column)
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 13px monospace";
    ctx.fillText("BERTH ZERO-EMISSION TRANSFER", 24, 82);
    const bars = [0.38, 0.52, 0.64, 0.78, 0.88, 0.96, 1.0];
    for (let i = 0; i < bars.length; i++) {
      const bx = 24 + i * 36;
      const bh = Math.round(bars[i] * 168);
      const by = 276 - bh;
      ctx.fillStyle = i >= 4 ? "#34d399" : "#38bdf8";
      ctx.fillRect(bx, by, 24, bh);
    }
    ctx.fillStyle = "#6ee7b7";
    ctx.font = "700 14px monospace";
    ctx.fillText("11 kV OPS + GREEN CH3OH", 24, 304);

    // KPI Card 1: Cold-Ironing Shore Power
    ctx.fillStyle = "#0b2232";
    ctx.fillRect(292, 72, 198, 66);
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 2;
    ctx.strokeRect(292, 72, 198, 66);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 13px monospace";
    ctx.fillText("COLD-IRONING 11kV", 304, 94);
    ctx.fillStyle = "#34d399";
    ctx.font = "700 23px monospace";
    ctx.fillText("4.8 MW // 0 CO2", 304, 124);

    // KPI Card 2: Green Methanol / Subsea Pressure
    ctx.fillStyle = "#0b2232";
    ctx.fillRect(292, 152, 198, 66);
    ctx.strokeStyle = "#38bdf8";
    ctx.strokeRect(292, 152, 198, 66);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 13px monospace";
    ctx.fillText("CH3OH & LCO2 MANIFOLD", 304, 174);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 22px monospace";
    ctx.fillText("148 BAR // LOCK", 304, 204);

    // KPI Card 3: IR Plume Sniffer Drone
    ctx.fillStyle = "#1d1a08";
    ctx.fillRect(292, 232, 198, 66);
    ctx.strokeStyle = "#eab308";
    ctx.strokeRect(292, 232, 198, 66);
    ctx.fillStyle = "#fde047";
    ctx.font = "600 13px monospace";
    ctx.fillText("IR PLUME SNIFFER", 304, 254);
    ctx.fillStyle = "#fef08a";
    ctx.font = "700 22px monospace";
    ctx.fillText("0.00 PPM CLEAR", 304, 284);

    // Bottom EU CBAM Verified Footer Bar
    ctx.fillStyle = "#063026";
    ctx.fillRect(18, 326, 476, 38);
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 326, 476, 38);
    ctx.fillStyle = "#6ee7b7";
    ctx.font = "700 15px monospace";
    ctx.fillText("EU CBAM REG (EU) 2023/956 // W3C DPP SEALED", 34, 350);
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
 * Builds the Wave 21B context-authentic non-human Living World actors for the North Sea
 * Decarbonization & CBAM 3D stage:
 *  1. Automated Shore-Power Cold-Ironing Robotic Arm, Green-Methanol Bunkering Manifold
 *     & Illuminated Rotterdam CBAM Telemetry Totem (grounded on quay pier beside Panamax vessel)
 *  2. Offshore CO2 Injection Manifold & Subsea Wellhead Riser Platform
 *  3. Liquid-CO2 Sequestration Tanker ("MV Northern Lights")
 *  4. Autonomous Maritime Emissions-Sniffer Quadcopter Drone with Cyan/Amber IR Plume Spectrometer
 *
 * Zero PointLights, zero human figures, zero per-frame heap allocations, complete GPU disposal.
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
  // Shared Sculpted Industrial PBR & Emissive Materials (ZERO PointLights!)
  // ---------------------------------------------------------------------------
  const deckSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#2b3a4a",
      roughness: 0.56,
      metalness: 0.72
    })
  );
  const darkIndustrialSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#334155",
      roughness: 0.42,
      metalness: 0.8
    })
  );
  const brushedTitaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#dbe6f0",
      roughness: 0.28,
      metalness: 0.84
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
  const fenderRubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#111827",
      roughness: 0.86,
      metalness: 0.12
    })
  );
  const seaEmeraldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#10b981",
      emissive: new THREE.Color("#059669"),
      emissiveIntensity: 0.48,
      roughness: 0.28,
      metalness: 0.46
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
      emissiveIntensity: 1.55,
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
  const amberIrGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#fbbf24",
      emissive: new THREE.Color("#f59e0b"),
      emissiveIntensity: 1.55,
      roughness: 0.2,
      metalness: 0.3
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

  // Dynamic shore-power arm & umbilical materials
  const shoreConduitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#34d399",
      emissive: new THREE.Color("#10b981"),
      emissiveIntensity: 1.1,
      roughness: 0.2,
      metalness: 0.38
    })
  );
  const methanolConduitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#38bdf8",
      emissive: new THREE.Color("#0284c7"),
      emissiveIntensity: 0.85,
      roughness: 0.24,
      metalness: 0.42
    })
  );
  const shoreTransferRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#34d399",
      transparent: true,
      opacity: 0.92,
      depthWrite: false
    })
  );
  const shoreUmbilicalBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#10b981",
      transparent: true,
      opacity: 0.64,
      depthWrite: false
    })
  );
  const vesselDockHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#34d399",
      transparent: true,
      opacity: 0.78,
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
      opacity: 0.3,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  const irPlumeBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#f59e0b",
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  const laserSweepRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#34d399",
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  const irReticleRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#fbbf24",
      transparent: true,
      opacity: 0.72,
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
  // ACTOR 1: ROTTERDAM SHORE-POWER COLD-IRONING ROBOTIC ARM, GREEN-METHANOL
  //          BUNKERING MANIFOLD & ILLUMINATED CBAM TELEMETRY TOTEM PIER
  // ---------------------------------------------------------------------------
  const shorePierGroup = new THREE.Group();
  shorePierGroup.position.set(5.65, 0.0, 6.95);
  root.add(shorePierGroup);

  // Grounded marine concrete-and-steel bunkering pier deck (top at y = 2.18)
  const pierDeck = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.34, 4.4)), deckSteelMat),
    "cbam_verified"
  );
  pierDeck.position.set(0, 2.01, 0);
  pierDeck.castShadow = allowShadows;
  pierDeck.receiveShadow = allowShadows;
  shorePierGroup.add(pierDeck);

  // Emerald clean-energy quay curb trim along front (+Z) and berth-facing (-X) edges
  const pierTrimFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.26, 0.09, 0.1)),
    emeraldGlowMat
  );
  pierTrimFront.position.set(0, 2.1, 2.22);
  shorePierGroup.add(pierTrimFront);

  const pierTrimChannel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.1, 0.09, 4.46)),
    emeraldGlowMat
  );
  pierTrimChannel.position.set(-2.62, 2.1, 0);
  shorePierGroup.add(pierTrimChannel);

  const pierYellowBumper = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.16, 4.32)),
    marineYellowMat
  );
  pierYellowBumper.position.set(-2.62, 1.9, 0);
  shorePierGroup.add(pierYellowBumper);

  // 3 Heavy Marine Rubber Berth Fenders along channel wall facing the Panamax carrier
  const fenderGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 1.35, 10));
  for (const fz of [-1.45, 0.0, 1.45]) {
    const fender = new THREE.Mesh(fenderGeo, fenderRubberMat);
    fender.position.set(-2.72, 1.15, fz);
    shorePierGroup.add(fender);
  }

  // 4 Heavy Cylindrical Marine Dolphin Pilings anchored below waterline + diagonal steel braces
  const pilingGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 3.85, 12));
  const pilingCoords: readonly [number, number][] = [
    [-2.15, -1.75],
    [2.15, -1.75],
    [-2.15, 1.75],
    [2.15, 1.75]
  ];
  for (const [px, pz] of pilingCoords) {
    const piling = new THREE.Mesh(pilingGeo, marineYellowMat);
    piling.position.set(px, 0.02, pz);
    shorePierGroup.add(piling);
  }
  const braceGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 4.5, 8));
  const braceFront1 = new THREE.Mesh(braceGeo, darkIndustrialSteelMat);
  braceFront1.position.set(0, 0.92, 1.75);
  braceFront1.rotation.z = 1.18;
  shorePierGroup.add(braceFront1);
  const braceFront2 = new THREE.Mesh(braceGeo, darkIndustrialSteelMat);
  braceFront2.position.set(0, 0.92, 1.75);
  braceFront2.rotation.z = -1.18;
  shorePierGroup.add(braceFront2);

  // Waterline contact foam collar around pier jacket (y = 0.045)
  const pierFoam = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(2.35, 3.3, 24)),
    foamMat
  );
  pierFoam.rotation.x = -Math.PI / 2;
  pierFoam.position.set(0, 0.045, 0);
  shorePierGroup.add(pierFoam);

  // Utility Causeway & Pressurized Green-Methanol / 11kV Pipe Rack linking flush into Right Quay
  const quayCauseway = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, 0.24, 3.1)),
    deckSteelMat
  );
  quayCauseway.position.set(0.75, 1.48, -3.25);
  quayCauseway.rotation.x = 0.34;
  shorePierGroup.add(quayCauseway);

  const feedPipeGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 3.3, 8));
  feedPipeGeo.rotateX(Math.PI / 2);
  const feedPipePower = new THREE.Mesh(feedPipeGeo, shoreConduitMat);
  feedPipePower.position.set(-0.35, 1.85, -3.2);
  feedPipePower.rotation.x = 0.24;
  shorePierGroup.add(feedPipePower);

  const feedPipeMethanol = new THREE.Mesh(feedPipeGeo, methanolConduitMat);
  feedPipeMethanol.position.set(-0.75, 1.85, -3.2);
  feedPipeMethanol.rotation.x = 0.24;
  shorePierGroup.add(feedPipeMethanol);

  // --- Green-Methanol (CH3OH) Bunkering Manifold & 11kV HV Frequency Converter Cabinet ---
  const manifoldUnitGroup = new THREE.Group();
  manifoldUnitGroup.position.set(-0.75, 2.18, -1.45);
  shorePierGroup.add(manifoldUnitGroup);

  const ch3ohTankGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 1.48, 14));
  const ch3ohCapGeo = trackGeo(
    new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)
  );
  const ch3ohCollarGeo = trackGeo(new THREE.CylinderGeometry(0.345, 0.345, 0.22, 14));

  for (const tx of [-0.92, -0.18]) {
    const tank = tagActorPickable(
      new THREE.Mesh(ch3ohTankGeo, brushedTitaniumMat),
      "subsea_inject"
    );
    tank.position.set(tx, 0.74, 0);
    tank.castShadow = allowShadows;
    manifoldUnitGroup.add(tank);

    const cap = new THREE.Mesh(ch3ohCapGeo, pearlWhiteMat);
    cap.position.set(tx, 1.48, 0);
    manifoldUnitGroup.add(cap);

    const collar = new THREE.Mesh(ch3ohCollarGeo, seaEmeraldMat);
    collar.position.set(tx, 0.96, 0);
    manifoldUnitGroup.add(collar);
  }

  const manifoldBridgePipe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.15, 10)),
    methanolConduitMat
  );
  manifoldBridgePipe.rotation.z = Math.PI / 2;
  manifoldBridgePipe.position.set(-0.55, 1.32, 0.26);
  manifoldUnitGroup.add(manifoldBridgePipe);

  // 11 kV Shore-to-Ship Frequency Converter Inverter Cabinet
  const hvCabinet = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 1.32, 0.78)), darkIndustrialSteelMat),
    "cbam_verified"
  );
  hvCabinet.position.set(0.88, 0.66, 0.02);
  hvCabinet.castShadow = allowShadows;
  manifoldUnitGroup.add(hvCabinet);

  const hvStatusStrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.22, 0.1, 0.82)),
    emeraldGlowMat
  );
  hvStatusStrip.position.set(0.88, 1.24, 0.02);
  manifoldUnitGroup.add(hvStatusStrip);

  const hvVentBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.86, 0.34, 0.06)),
    cyanGlowMat
  );
  hvVentBar.position.set(0.88, 0.74, 0.41);
  manifoldUnitGroup.add(hvVentBar);

  // --- Automated Shore-Power Cold-Ironing & Green-Methanol Articulated Robotic Arm ---
  // Mounted at pier front-left: local (-1.35, 2.18, -0.35) -> world (4.30, 2.18, 6.60)
  const armBaseGroup = new THREE.Group();
  armBaseGroup.position.set(-1.35, 2.18, -0.35);
  shorePierGroup.add(armBaseGroup);

  const armPedestal = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.64, 0.76, 0.52, 16)), darkIndustrialSteelMat),
    "cbam_verified"
  );
  armPedestal.position.y = 0.26;
  armPedestal.castShadow = allowShadows;
  armBaseGroup.add(armPedestal);

  const armPedestalRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.68, 0.065, 8, 22)),
    emeraldGlowMat
  );
  armPedestalRing.rotation.x = Math.PI / 2;
  armPedestalRing.position.y = 0.52;
  armBaseGroup.add(armPedestalRing);

  // Slewing Turret (rotates around Y to track Panamax starboard receptacle)
  const armTurretGroup = new THREE.Group();
  armTurretGroup.position.set(0, 0.52, 0);
  armBaseGroup.add(armTurretGroup);

  const turretCore = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.5, 0.58, 0.46, 16)), brushedTitaniumMat),
    "cbam_verified"
  );
  turretCore.position.y = 0.23;
  armTurretGroup.add(turretCore);

  // Twin armored cheek plates holding shoulder trunnion
  const cheekGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.56, 0.14));
  for (const cz of [-0.28, 0.28]) {
    const cheek = new THREE.Mesh(cheekGeo, darkIndustrialSteelMat);
    cheek.position.set(0, 0.48, cz);
    armTurretGroup.add(cheek);
  }

  // Counterweight housing on rear (+X) of turret for authentic heavy industrial balance
  const counterWeight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.64, 0.48, 0.72)),
    marineYellowMat
  );
  counterWeight.position.set(0.52, 0.4, 0);
  armTurretGroup.add(counterWeight);

  // Shoulder Pivot at turret local (0, 0.45, 0) -> world (4.30, 3.15, 6.60)
  // Positive rotation.z swings +Y boom cleanly leftward (-X) toward the docked Panamax carrier!
  const shoulderPivot = new THREE.Group();
  shoulderPivot.position.set(0, 0.45, 0);
  armTurretGroup.add(shoulderPivot);

  const shoulderDrum = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.78, 14)),
    marineYellowMat
  );
  shoulderDrum.rotation.x = Math.PI / 2;
  shoulderPivot.add(shoulderDrum);

  // Lower Heavy Steel-and-Emerald Hydraulic Boom (Length L1 = 2.55m along +Y)
  const lowerSparGeo = trackGeo(new THREE.BoxGeometry(0.22, 2.55, 0.11));
  for (const sz of [-0.18, 0.18]) {
    const spar = tagActorPickable(
      new THREE.Mesh(lowerSparGeo, darkIndustrialSteelMat),
      "subsea_inject"
    );
    spar.position.set(0, 1.275, sz);
    spar.castShadow = allowShadows;
    shoulderPivot.add(spar);
  }
  const lowerSpineEmerald = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 2.48, 10)),
    shoreConduitMat
  );
  lowerSpineEmerald.position.set(-0.04, 1.275, 0);
  shoulderPivot.add(lowerSpineEmerald);

  const lowerMethanolTube = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.062, 0.062, 2.44, 10)),
    methanolConduitMat
  );
  lowerMethanolTube.position.set(0.11, 1.275, 0);
  shoulderPivot.add(lowerMethanolTube);

  // Hydraulic actuator ram running along underside of lower boom
  const hydraulicRam = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.085, 0.11, 1.45, 10)),
    brushedTitaniumMat
  );
  hydraulicRam.position.set(-0.24, 0.88, 0);
  hydraulicRam.rotation.z = -0.14;
  shoulderPivot.add(hydraulicRam);

  // 3 Pulsing Clean-Energy Transfer Rings sliding along Lower Boom
  const energyRingGeo = trackGeo(new THREE.TorusGeometry(0.26, 0.048, 8, 18));
  energyRingGeo.rotateX(Math.PI / 2);
  const lowerEnergyRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(energyRingGeo, shoreTransferRingMat);
    ring.position.set(0, 0.4 + i * 0.72, 0);
    shoulderPivot.add(ring);
    lowerEnergyRings.push(ring);
  }

  // Elbow Joint Pivot at tip of Lower Boom (0, 2.55, 0)
  const elbowPivot = new THREE.Group();
  elbowPivot.position.set(0, 2.55, 0);
  shoulderPivot.add(elbowPivot);

  const elbowDrum = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.66, 14)), brushedTitaniumMat),
    "cbam_verified"
  );
  elbowDrum.rotation.x = Math.PI / 2;
  elbowPivot.add(elbowDrum);

  const elbowRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.28, 0.045, 8, 18)),
    emeraldGlowMat
  );
  elbowRing.position.set(0, 0, 0.34);
  elbowPivot.add(elbowRing);

  const elbowRingBack = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.28, 0.045, 8, 18)),
    emeraldGlowMat
  );
  elbowRingBack.position.set(0, 0, -0.34);
  elbowPivot.add(elbowRingBack);

  // Upper Articulated Cold-Ironing & Green-Methanol Jib (Length L2 = 2.75m along +Y)
  const upperJibCore = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 2.75, 0.24)), brushedTitaniumMat),
    "cbam_verified"
  );
  upperJibCore.position.set(0, 1.375, 0);
  upperJibCore.castShadow = allowShadows;
  elbowPivot.add(upperJibCore);

  const upperJibStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 1.9, 0.08)),
    seaEmeraldMat
  );
  upperJibStripe.position.set(0, 1.35, 0.13);
  elbowPivot.add(upperJibStripe);

  const upperPowerPipe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 2.68, 10)),
    shoreConduitMat
  );
  upperPowerPipe.position.set(-0.14, 1.375, 0.06);
  elbowPivot.add(upperPowerPipe);

  const upperMethanolPipe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 2.68, 10)),
    methanolConduitMat
  );
  upperMethanolPipe.position.set(-0.14, 1.375, -0.08);
  elbowPivot.add(upperMethanolPipe);

  // 3 Pulsing Clean-Energy Transfer Rings sliding along Upper Jib toward Coupler Head
  const upperEnergyRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(energyRingGeo, shoreTransferRingMat);
    ring.scale.setScalar(0.86);
    ring.position.set(-0.04, 0.42 + i * 0.76, 0);
    elbowPivot.add(ring);
    upperEnergyRings.push(ring);
  }

  // Self-Leveling Quick-Connect Cold-Ironing & CH3OH Coupler Head at wrist (0, 2.75, 0)
  const couplerHeadGroup = new THREE.Group();
  couplerHeadGroup.position.set(0, 2.75, 0);
  elbowPivot.add(couplerHeadGroup);

  const wristJoint = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.44, 12)),
    marineYellowMat
  );
  wristJoint.rotation.x = Math.PI / 2;
  couplerHeadGroup.add(wristJoint);

  const couplerShroud = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.3, 0.56, 8)), darkIndustrialSteelMat),
    "cbam_verified"
  );
  couplerShroud.position.set(0, -0.34, 0);
  couplerHeadGroup.add(couplerShroud);

  const couplerLockCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.32, 0.055, 8, 18)),
    emeraldGlowMat
  );
  couplerLockCollar.rotation.x = Math.PI / 2;
  couplerLockCollar.position.set(0, -0.62, 0);
  couplerHeadGroup.add(couplerLockCollar);

  // Live Energized Umbilical Transfer Core + 3 Descending Energy Rings (coupler -> vessel hull)
  const umbilicalBeam = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.85, 12)),
    shoreUmbilicalBeamMat
  );
  umbilicalBeam.position.set(0, -0.96, 0);
  couplerHeadGroup.add(umbilicalBeam);

  const dockPulseRings: THREE.Mesh[] = [];
  const dockRingGeo = trackGeo(new THREE.TorusGeometry(0.28, 0.042, 8, 18));
  dockRingGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const dr = new THREE.Mesh(dockRingGeo, shoreTransferRingMat);
    dr.position.set(0, -0.65 - i * 0.25, 0);
    couplerHeadGroup.add(dr);
    dockPulseRings.push(dr);
  }

  // Starboard Vessel Docking Receptacle Halo (tracks live vesselZ right beside Panamax starboard rail)
  const vesselDockHalo = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.32, 0.62, 20)),
    vesselDockHaloMat
  );
  vesselDockHalo.rotation.x = -Math.PI / 2;
  vesselDockHalo.position.set(1.16, 1.38, 6.6);
  root.add(vesselDockHalo);

  // --- Illuminated Rotterdam CBAM Telemetry Totem (Right side of Pier, 100% Unobstructed!) ---
  const totemGroup = new THREE.Group();
  totemGroup.position.set(1.38, 2.18, 0.42);
  totemGroup.rotation.y = -0.22;
  shorePierGroup.add(totemGroup);

  const totemBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.05, 0.24, 0.92)),
    darkIndustrialSteelMat
  );
  totemBase.position.y = 0.12;
  totemGroup.add(totemBase);

  const totemBaseGlow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.08, 0.06, 0.95)),
    emeraldGlowMat
  );
  totemBaseGlow.position.y = 0.25;
  totemGroup.add(totemBaseGlow);

  // Twin brushed-titanium structural monolith columns
  const totemColGeo = trackGeo(new THREE.BoxGeometry(0.16, 2.65, 0.28));
  for (const sx of [-0.94, 0.94]) {
    const col = new THREE.Mesh(totemColGeo, brushedTitaniumMat);
    col.position.set(sx, 1.54, 0);
    col.castShadow = allowShadows;
    totemGroup.add(col);
  }

  // Main Carbon Screen Housing
  const totemCabinet = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.94, 1.48, 0.28)), carbonMat),
    "cbam_verified"
  );
  totemCabinet.position.set(0, 1.88, 0);
  totemCabinet.rotation.x = -0.08;
  totemCabinet.castShadow = allowShadows;
  totemGroup.add(totemCabinet);

  const totemTex = trackTex(createRotterdamTotemTexture());
  const totemScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: totemTex,
      emissiveMap: totemTex,
      emissive: new THREE.Color("#ffffff"),
      emissiveIntensity: 0.96,
      roughness: 0.18,
      metalness: 0.1
    })
  );
  const totemScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.78, 1.32)),
    totemScreenMat
  );
  totemScreen.position.set(0, 0, 0.145);
  totemCabinet.add(totemScreen);

  // Architectural Weather Canopy & CBAM Gold Trim Header above Totem
  const totemCanopy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.18, 0.14, 0.62)),
    darkIndustrialSteelMat
  );
  totemCanopy.position.set(0, 2.86, 0.08);
  totemGroup.add(totemCanopy);

  const totemHeaderGlow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.12, 0.08, 0.08)),
    emeraldGlowMat
  );
  totemHeaderGlow.position.set(0, 2.84, 0.4);
  totemGroup.add(totemHeaderGlow);

  const totemGoldAccent = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.96, 0.07, 0.3)),
    marineYellowMat
  );
  totemGoldAccent.position.set(0, 1.08, 0);
  totemGroup.add(totemGoldAccent);

  // CBAM Verified Emerald-Gold Halo crowning Rotterdam Telemetry Totem
  const totemHaloGroup = new THREE.Group();
  totemHaloGroup.position.set(0, 3.55, 0);
  totemGroup.add(totemHaloGroup);

  const totemHaloOuter = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.82, 0.054, 8, 22)),
    emeraldHaloMat
  );
  totemHaloOuter.rotation.x = Math.PI / 2;
  totemHaloGroup.add(totemHaloOuter);

  const totemHaloInner = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.58, 0.044, 8, 20)),
    goldHaloMat
  );
  totemHaloInner.rotation.x = Math.PI / 2;
  totemHaloGroup.add(totemHaloInner);

  const totemSealDiamond = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.24, 0)),
    emeraldHaloMat
  );
  totemHaloGroup.add(totemSealDiamond);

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
  // ACTOR 4: AUTONOMOUS MARITIME EMISSIONS-SNIFFER QUADCOPTER DRONE
  //          + DUAL CYAN/AMBER IR PLUME SPECTROMETER BEAM
  // ---------------------------------------------------------------------------
  const droneGroup = new THREE.Group();
  droneGroup.position.set(3.1, 8.6, 2.2);
  droneGroup.scale.setScalar(1.38);
  root.add(droneGroup);

  const droneBody = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.28, 0.64)), pearlWhiteMat),
    "drone_audit"
  );
  droneGroup.add(droneBody);

  const droneChassisBand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.0, 0.09, 0.68)),
    carbonMat
  );
  droneChassisBand.position.y = -0.06;
  droneGroup.add(droneChassisBand);

  const droneCanopy = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    seaEmeraldMat
  );
  droneCanopy.position.set(0.04, 0.14, 0);
  droneCanopy.scale.set(1.25, 0.68, 0.86);
  droneGroup.add(droneCanopy);

  // Top RTK-GNSS Satellite Telemetry Mast + Strobe
  const gnssMast = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.025, 0.03, 0.22, 6)),
    brushedTitaniumMat
  );
  gnssMast.position.set(-0.18, 0.34, 0);
  droneGroup.add(gnssMast);

  const gnssDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.045, 12)),
    pearlWhiteMat
  );
  gnssDisc.position.set(-0.18, 0.46, 0);
  droneGroup.add(gnssDisc);

  const droneStrobe = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.085, 8, 6)),
    droneStrobeMat
  );
  droneStrobe.position.set(0.12, 0.37, 0);
  droneGroup.add(droneStrobe);

  // Front-Mounted Dual-Prong Titanium Emissions-Sniffer Pitot Intake Probe
  const snifferSnout = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.045, 0.065, 0.52, 8)),
    brushedTitaniumMat
  );
  snifferSnout.rotation.z = Math.PI / 2;
  snifferSnout.position.set(0.66, -0.02, 0);
  droneGroup.add(snifferSnout);

  const snifferIntakeCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.075, 0.022, 6, 12)),
    amberIrGlowMat
  );
  snifferIntakeCollar.rotation.y = Math.PI / 2;
  snifferIntakeCollar.position.set(0.92, -0.02, 0);
  droneGroup.add(snifferIntakeCollar);

  // 4 Swept Carbon Arms + Emerald Protective Duct Shrouds + Twin-Blade Rotor Discs
  const rotorDiscs: THREE.Mesh[] = [];
  const armGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.94, 6));
  const shroudGeo = trackGeo(new THREE.TorusGeometry(0.35, 0.038, 6, 14));
  shroudGeo.rotateX(Math.PI / 2);
  const rotorGeo = trackGeo(new THREE.CircleGeometry(0.32, 12));
  rotorGeo.rotateX(-Math.PI / 2);
  const bladeBarGeo = trackGeo(new THREE.BoxGeometry(0.6, 0.015, 0.055));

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

  // Underslung 3-Axis IR Plume Spectrometer Gimbal (Cyan LiDAR Fan + Amber IR Absorption Cone)
  const gimbalGroup = new THREE.Group();
  gimbalGroup.position.set(0.18, -0.22, 0);
  droneGroup.add(gimbalGroup);

  const sensorPod = tagActorPickable(
    new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 10, 8)), carbonMat),
    "drone_audit"
  );
  gimbalGroup.add(sensorPod);

  const sensorLensCyan = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10)),
    cyanGlowMat
  );
  sensorLensCyan.position.set(0.04, -0.12, 0);
  gimbalGroup.add(sensorLensCyan);

  const sensorLensIr = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.065, 10)),
    amberIrGlowMat
  );
  sensorLensIr.position.set(-0.05, -0.12, 0);
  gimbalGroup.add(sensorLensIr);

  // Outer Cyan Optical LiDAR Sweep Fan
  const laserFanCone = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.2, 5.4, 14, 1, true)),
    laserFanMat
  );
  laserFanCone.position.set(0, -2.82, 0);
  laserFanCone.scale.set(1.12, 1.0, 0.34);
  gimbalGroup.add(laserFanCone);

  // Inner Amber-Gold IR Plume Spectrometer Core Beam
  const irPlumeCone = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.15, 5.4, 12, 1, true)),
    irPlumeBeamMat
  );
  irPlumeCone.position.set(0, -2.82, 0);
  irPlumeCone.scale.set(0.95, 1.0, 0.42);
  gimbalGroup.add(irPlumeCone);

  // Dual Concentric Scanning Target Reticle Rings (Cyan outer + Amber IR inner)
  const laserScanRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.62, 2.12, 18)),
    laserSweepRingMat
  );
  laserScanRing.rotation.x = -Math.PI / 2;
  laserScanRing.position.set(0, -5.42, 0);
  laserScanRing.scale.set(1.08, 0.42, 1.0);
  gimbalGroup.add(laserScanRing);

  const irReticleRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.74, 1.08, 16)),
    irReticleRingMat
  );
  irReticleRing.rotation.x = -Math.PI / 2;
  irReticleRing.position.set(0, -5.38, 0);
  irReticleRing.scale.set(0.96, 0.46, 1.0);
  gimbalGroup.add(irReticleRing);

  // Pre-allocated smooth runtime blend state (zero per-frame heap allocations!)
  let curTankerX = -8.55;
  let curTankerZ = 5.55;
  let curTankerYaw = -0.2;
  let curCryoArm = 0.14;
  let curInjection = 0.18;
  let curShoreArm = 0.42;
  let curShoreSlew = 0.0;
  let curDroneX = 3.1;
  let curDroneY = 8.6;
  let curDroneZ = 2.2;
  let curDroneYaw = -0.65;
  let curLaserFan = 0.48;
  let curIrSpec = 0.42;
  let curHalo = 0.18;
  let pulsePhase = 0;
  let shoreFlowPhase = 0;

  return {
    root,
    pickables,
    update(frame, dtSec, elapsedSec, isDaylight, vesselZ = 6.2) {
      const clampedDt = Math.min(Math.max(dtSec, 0), 0.05);
      const blend = 1 - Math.exp(-9.0 * Math.max(clampedDt, 0.016));

      curTankerX += (frame.tankerX - curTankerX) * blend;
      curTankerZ += (frame.tankerZ - curTankerZ) * blend;
      curTankerYaw += (frame.tankerYawRad - curTankerYaw) * blend;
      curCryoArm += (frame.cryoArmEngage - curCryoArm) * blend;
      curInjection += (frame.injectionActive - curInjection) * blend;
      curShoreArm += (frame.shoreArmEngage - curShoreArm) * blend;
      curDroneX += (frame.droneX - curDroneX) * blend;
      curDroneY += (frame.droneY - curDroneY) * blend;
      curDroneZ += (frame.droneZ - curDroneZ) * blend;
      curDroneYaw += (frame.droneYawRad - curDroneYaw) * blend;
      curLaserFan += (frame.laserFanIntensity - curLaserFan) * blend;
      curIrSpec += (frame.irSpectrometerIntensity - curIrSpec) * blend;
      curHalo += (frame.cbamHaloIntensity - curHalo) * blend;

      // Track Panamax starboard receptacle Z (vesselZ + 0.4) from turret world (4.30, 6.60)
      const receptacleZ = vesselZ + 0.4;
      const trackYaw = Math.atan2(receptacleZ - 6.6, 3.08);
      const clampedTrackYaw = Math.max(-0.34, Math.min(0.34, trackYaw));
      const targetSlew = clampedTrackYaw + frame.shoreArmSlewOffsetRad * (1 - curShoreArm * 0.65);
      curShoreSlew += (targetSlew - curShoreSlew) * blend;

      // 1. Update Automated Shore-Power Cold-Ironing Robotic Arm & Clean-Energy Rings
      // Exact planar IK endpoints:
      //   Stowed (0): alpha1 = 0.24 rad, beta = 2.48 rad (tall crane posture over pier)
      //   Docked (1): alpha1 = 0.96 rad, beta = 1.76 rad (coupler collar dead-flush at (1.09, 1.48))
      const alpha1 = 0.24 + curShoreArm * (0.96 - 0.24);
      const beta = 2.48 + curShoreArm * (1.76 - 2.48);
      armTurretGroup.rotation.y = curShoreSlew;
      shoulderPivot.rotation.z = alpha1;
      elbowPivot.rotation.z = beta;
      // Keep coupler head strictly vertical (-Y) regardless of boom pitch!
      couplerHeadGroup.rotation.z = -(alpha1 + beta);

      shoreFlowPhase = (shoreFlowPhase + clampedDt * frame.shoreEnergyFlowSpeed) % 1.0;
      const energyIntensity = 0.45 + curShoreArm * 1.45;
      shoreConduitMat.emissiveIntensity = energyIntensity;
      methanolConduitMat.emissiveIntensity = 0.35 + curShoreArm * 1.15;
      shoreTransferRingMat.opacity = 0.22 + curShoreArm * 0.76;

      for (let i = 0; i < lowerEnergyRings.length; i++) {
        const u = (shoreFlowPhase + i / lowerEnergyRings.length) % 1.0;
        const r = lowerEnergyRings[i];
        r.position.y = 0.32 + u * 1.98;
        const sc = 0.88 + curShoreArm * 0.22 + Math.sin(u * Math.PI) * 0.14;
        r.scale.set(sc, 1.0, sc);
      }
      for (let i = 0; i < upperEnergyRings.length; i++) {
        const u = (shoreFlowPhase + 0.18 + i / upperEnergyRings.length) % 1.0;
        const r = upperEnergyRings[i];
        r.position.y = 0.32 + u * 2.15;
        const sc = 0.78 + curShoreArm * 0.2 + Math.sin(u * Math.PI) * 0.12;
        r.scale.set(sc, 1.0, sc);
      }

      const dockActive = curShoreArm > 0.62;
      const dockStrength = dockActive ? Math.min(1, (curShoreArm - 0.62) / 0.32) : 0;
      umbilicalBeam.visible = dockActive;
      vesselDockHalo.visible = dockActive;
      shoreUmbilicalBeamMat.opacity = 0.18 + dockStrength * 0.58;
      for (let i = 0; i < dockPulseRings.length; i++) {
        const dr = dockPulseRings[i];
        dr.visible = dockActive;
        if (dockActive) {
          const u = (shoreFlowPhase * 1.35 + i / dockPulseRings.length) % 1.0;
          dr.position.y = -0.62 - u * 0.74;
          const sc = 0.75 + u * 0.55;
          dr.scale.set(sc, 1.0, sc);
        }
      }
      if (dockActive) {
        vesselDockHalo.position.set(1.16, 1.38, receptacleZ);
        const haloPulse = 0.92 + Math.sin(elapsedSec * 4.2) * 0.16;
        vesselDockHalo.scale.set(haloPulse, haloPulse, 1.0);
        vesselDockHaloMat.opacity = 0.25 + dockStrength * 0.65;
      }

      // 2. Update Liquid-CO2 Tanker Vessel & Wake Foam Rings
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

      // 3. Update Articulated Cryogenic Loading Arm & Pressurized Subsea CO2 Injection Pulses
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

      // 4. Update Autonomous Maritime Emissions-Sniffer Quadcopter Drone & Cyan/Amber IR Beam
      droneGroup.position.set(curDroneX, curDroneY, curDroneZ);
      droneGroup.rotation.set(frame.dronePitchRad, curDroneYaw, frame.droneRollRad);
      for (let i = 0; i < rotorDiscs.length; i++) {
        rotorDiscs[i].rotation.y += clampedDt * (i % 2 === 0 ? 28.0 : -28.0);
      }
      gimbalGroup.rotation.z = frame.laserSweepAngleRad;
      const beamOn = curLaserFan > 0.08;
      laserFanCone.visible = beamOn;
      irPlumeCone.visible = beamOn;
      laserScanRing.visible = beamOn;
      irReticleRing.visible = beamOn;

      laserFanMat.opacity = 0.08 + curLaserFan * 0.3;
      irPlumeBeamMat.opacity =
        (0.09 + curIrSpec * 0.34) * (0.85 + 0.15 * Math.sin(elapsedSec * 7.5));
      laserSweepRingMat.opacity = 0.16 + curLaserFan * 0.62;
      irReticleRingMat.opacity = 0.18 + curIrSpec * 0.7;
      const irPulse = 0.86 + Math.sin(elapsedSec * 5.4) * 0.16;
      irReticleRing.scale.set(0.96 * irPulse, 0.46 * irPulse, 1.0);

      droneStrobeMat.color.set(
        frame.phase === "drone_audit"
          ? Math.sin(elapsedSec * 9.0) > 0
            ? "#22d3ee"
            : "#f59e0b"
          : frame.phase === "cbam_verified"
            ? "#eab308"
            : "#34d399"
      );

      // 5. Update Rotterdam CBAM Telemetry Totem & CBAM Verified Emerald-Gold Halos
      totemScreenMat.emissiveIntensity =
        (isDaylight ? 0.74 : 1.08) * (0.78 + frame.totemGlowIntensity * 0.32);

      const haloVisible = curHalo > 0.12;
      terminalHaloGroup.visible = haloVisible;
      totemHaloGroup.visible = haloVisible;

      const haloScale = 0.55 + curHalo * 0.58;
      terminalHaloGroup.scale.setScalar(haloScale);
      terminalHaloGroup.position.y = 6.35 + curHalo * 0.42 + Math.sin(elapsedSec * 2.2) * 0.12;
      termHaloOuter.rotation.z = elapsedSec * 0.75;
      termHaloGold.rotation.z = -elapsedSec * 0.95;
      termHaloCore.rotation.y = elapsedSec * 1.35;

      totemHaloGroup.scale.setScalar(0.62 + curHalo * 0.56);
      totemHaloGroup.position.y = 3.58 + curHalo * 0.24 + Math.sin(elapsedSec * 2.4 + 0.8) * 0.06;
      totemHaloOuter.rotation.z = -elapsedSec * 0.85;
      totemHaloInner.rotation.z = elapsedSec * 1.1;
      totemSealDiamond.rotation.y = elapsedSec * 1.4;

      emeraldHaloMat.opacity = 0.15 + curHalo * 0.82;
      goldHaloMat.opacity = 0.15 + curHalo * 0.82;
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
