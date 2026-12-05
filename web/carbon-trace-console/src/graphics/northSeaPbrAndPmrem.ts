import * as THREE from "three";

export interface PbrMaterialMaps {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  metalnessMap?: THREE.DataTexture;
  emissiveMap?: THREE.DataTexture;
}

export interface NorthSeaPbrFoundry {
  quayConcrete: PbrMaterialMaps;
  furnaceSteel: PbrMaterialMaps;
  greenTitanium: PbrMaterialMaps;
  cbamGold: PbrMaterialMaps;
  solarPv: PbrMaterialMaps;
  allTextures: THREE.DataTexture[];
  dispose(): void;
}

function hash2D(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

function valueNoisePeriodic(u: number, v: number, freq: number, seed: number): number {
  const p = Math.max(1, Math.round(freq));
  const fx = u * p;
  const fy = v * p;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const a = hash2D(x0, y0, p, seed);
  const b = hash2D(x0 + 1, y0, p, seed);
  const c = hash2D(x0, y0 + 1, p, seed);
  const d = hash2D(x0 + 1, y0 + 1, p, seed);
  return a + (b - a) * sx + (c - a + (a - b - c + d) * sx) * sy;
}

function clampByte(v: number): number {
  const n = Math.round(v * 255);
  return n < 0 ? 0 : n > 255 ? 255 : n;
}

function buildSobelNormal(
  height: Float32Array,
  size: number,
  strength: number
): Uint8Array<ArrayBuffer> {
  const cappedStrength = Math.min(0.65, Math.max(0.05, strength));
  const out = new Uint8Array(new ArrayBuffer(size * size * 4));
  const mask = size - 1;
  const sample = (x: number, y: number): number => height[(y & mask) * size + (x & mask)];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * cappedStrength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * cappedStrength;
      const invLen = 1.0 / Math.hypot(-dx, -dy, 1.0);
      const idx = (y * size + x) * 4;
      out[idx] = clampByte((-dx * invLen) * 0.5 + 0.5);
      out[idx + 1] = clampByte((-dy * invLen) * 0.5 + 0.5);
      out[idx + 2] = clampByte(invLen * 0.5 + 0.5);
      out[idx + 3] = 255;
    }
  }
  return out;
}

function makeDataTex(
  data: Uint8Array<ArrayBuffer>,
  size: number,
  colorSpace: THREE.ColorSpace,
  rx: number,
  ry: number
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(0.35, rx), Math.max(0.35, ry));
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function createNorthSeaPbrFoundry(isSwiftShader: boolean): NorthSeaPbrFoundry {
  const size = isSwiftShader ? 128 : 256;
  const allTextures: THREE.DataTexture[] = [];

  const registerStack = (
    albedo: Uint8Array<ArrayBuffer>,
    height: Float32Array,
    rough: Uint8Array<ArrayBuffer>,
    rx: number,
    ry: number,
    normalStrength: number,
    metal?: Uint8Array<ArrayBuffer>,
    emissive?: Uint8Array<ArrayBuffer>
  ): PbrMaterialMaps => {
    const map = makeDataTex(albedo, size, THREE.SRGBColorSpace, rx, ry);
    const normalMap = makeDataTex(
      buildSobelNormal(height, size, normalStrength),
      size,
      THREE.NoColorSpace,
      rx,
      ry
    );
    const roughnessMap = makeDataTex(rough, size, THREE.NoColorSpace, rx, ry);
    const metalnessMap = metal ? makeDataTex(metal, size, THREE.NoColorSpace, rx, ry) : undefined;
    const emissiveMap = emissive
      ? makeDataTex(emissive, size, THREE.SRGBColorSpace, rx, ry)
      : undefined;

    allTextures.push(map, normalMap, roughnessMap);
    if (metalnessMap) allTextures.push(metalnessMap);
    if (emissiveMap) allTextures.push(emissiveMap);
    return { map, normalMap, roughnessMap, metalnessMap, emissiveMap };
  };

  // 1. Rotterdam Maasvlakte Board-Formed Concrete Seawall (4 maps)
  const cAlb = new Uint8Array(new ArrayBuffer(size * size * 4));
  const cRgh = new Uint8Array(new ArrayBuffer(size * size * 4));
  const cMet = new Uint8Array(new ArrayBuffer(size * size * 4));
  const cHgt = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    const seam = (v * 6) % 1 < 0.03 ? 1 : 0;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = valueNoisePeriodic(u, v, 12, 101) * 0.6 + valueNoisePeriodic(u, v, 24, 137) * 0.4;
      const tone = 0.42 + (n - 0.5) * 0.14 - seam * 0.1;
      const idx = (y * size + x) * 4;
      cAlb[idx] = clampByte(tone * 0.94);
      cAlb[idx + 1] = clampByte(tone * 0.98);
      cAlb[idx + 2] = clampByte(tone * 1.03);
      cAlb[idx + 3] = 255;
      const rb = clampByte(0.72 + (1 - n) * 0.16);
      cRgh[idx] = cRgh[idx + 1] = cRgh[idx + 2] = rb;
      cRgh[idx + 3] = 255;
      cMet[idx] = cMet[idx + 1] = cMet[idx + 2] = clampByte(0.08);
      cMet[idx + 3] = 255;
      cHgt[y * size + x] = 0.5 + (n - 0.5) * 0.25 - seam * 0.3;
    }
  }
  const quayConcrete = registerStack(cAlb, cHgt, cRgh, 3.0, 3.0, 0.55, cMet);

  // 2. Industrial Blast-Furnace Dark-Slate Steel Plate (4 maps)
  const sAlb = new Uint8Array(new ArrayBuffer(size * size * 4));
  const sRgh = new Uint8Array(new ArrayBuffer(size * size * 4));
  const sMet = new Uint8Array(new ArrayBuffer(size * size * 4));
  const sHgt = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const streak = valueNoisePeriodic(u * 4, v * 16, 8, 211);
      const panel = (u * 4) % 1 < 0.035 || (v * 4) % 1 < 0.035 ? 1 : 0;
      const lum = 0.22 + streak * 0.09 - panel * 0.06;
      const idx = (y * size + x) * 4;
      sAlb[idx] = clampByte(lum * 0.96);
      sAlb[idx + 1] = clampByte(lum * 1.0);
      sAlb[idx + 2] = clampByte(lum * 1.08);
      sAlb[idx + 3] = 255;
      const rb = clampByte(0.38 + (1 - streak) * 0.18 + panel * 0.12);
      sRgh[idx] = sRgh[idx + 1] = sRgh[idx + 2] = rb;
      sRgh[idx + 3] = 255;
      const mb = clampByte(0.84 - panel * 0.15);
      sMet[idx] = sMet[idx + 1] = sMet[idx + 2] = mb;
      sMet[idx + 3] = 255;
      sHgt[y * size + x] = 0.52 + streak * 0.18 - panel * 0.35;
    }
  }
  const furnaceSteel = registerStack(sAlb, sHgt, sRgh, 2.5, 2.5, 0.58, sMet);

  // 3. Sleek Nordic Brushed Titanium-Silver (4 maps)
  const tAlb = new Uint8Array(new ArrayBuffer(size * size * 4));
  const tRgh = new Uint8Array(new ArrayBuffer(size * size * 4));
  const tMet = new Uint8Array(new ArrayBuffer(size * size * 4));
  const tHgt = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const brush = valueNoisePeriodic(u * 20, v * 2, 6, 307);
      const flute = 0.5 + 0.5 * Math.cos(u * 12 * Math.PI * 2);
      const shade = 0.68 + brush * 0.12 + (flute - 0.5) * 0.08;
      const idx = (y * size + x) * 4;
      tAlb[idx] = clampByte(shade * 0.94);
      tAlb[idx + 1] = clampByte(shade * 0.99);
      tAlb[idx + 2] = clampByte(shade * 1.04);
      tAlb[idx + 3] = 255;
      const rb = clampByte(0.26 + (1 - brush) * 0.12);
      tRgh[idx] = tRgh[idx + 1] = tRgh[idx + 2] = rb;
      tRgh[idx + 3] = 255;
      tMet[idx] = tMet[idx + 1] = tMet[idx + 2] = clampByte(0.88);
      tMet[idx + 3] = 255;
      tHgt[y * size + x] = 0.48 + flute * 0.24 + (brush - 0.5) * 0.1;
    }
  }
  const greenTitanium = registerStack(tAlb, tHgt, tRgh, 2.0, 2.0, 0.48, tMet);

  // 4. EU CBAM Compliance Satin Brass-Gold (4 maps)
  const gAlb = new Uint8Array(new ArrayBuffer(size * size * 4));
  const gRgh = new Uint8Array(new ArrayBuffer(size * size * 4));
  const gMet = new Uint8Array(new ArrayBuffer(size * size * 4));
  const gHgt = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const grain = valueNoisePeriodic(u * 16, v * 4, 8, 409);
      const lum = 0.84 + (grain - 0.5) * 0.14;
      const idx = (y * size + x) * 4;
      gAlb[idx] = clampByte(lum * 0.96);
      gAlb[idx + 1] = clampByte(lum * 0.78);
      gAlb[idx + 2] = clampByte(lum * 0.28);
      gAlb[idx + 3] = 255;
      const rb = clampByte(0.22 + (1 - grain) * 0.1);
      gRgh[idx] = gRgh[idx + 1] = gRgh[idx + 2] = rb;
      gRgh[idx + 3] = 255;
      gMet[idx] = gMet[idx + 1] = gMet[idx + 2] = clampByte(0.94);
      gMet[idx + 3] = 255;
      gHgt[y * size + x] = 0.5 + (grain - 0.5) * 0.18;
    }
  }
  const cbamGold = registerStack(gAlb, gHgt, gRgh, 2.0, 2.0, 0.42, gMet);

  // 5. Bifacial Monocrystalline Solar PV Cell Array (4 maps w/ Emissive)
  const pAlb = new Uint8Array(new ArrayBuffer(size * size * 4));
  const pRgh = new Uint8Array(new ArrayBuffer(size * size * 4));
  const pEmi = new Uint8Array(new ArrayBuffer(size * size * 4));
  const pHgt = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    const cellV = (v * 6) % 1;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const cellU = (u * 10) % 1;
      const busbar = cellU < 0.05 || cellV < 0.06 ? 1 : 0;
      const idx = (y * size + x) * 4;
      if (busbar) {
        pAlb[idx] = clampByte(0.68);
        pAlb[idx + 1] = clampByte(0.76);
        pAlb[idx + 2] = clampByte(0.82);
        pRgh[idx] = pRgh[idx + 1] = pRgh[idx + 2] = clampByte(0.28);
        pEmi[idx] = pEmi[idx + 1] = pEmi[idx + 2] = 0;
        pHgt[y * size + x] = 0.72;
      } else {
        pAlb[idx] = clampByte(0.06);
        pAlb[idx + 1] = clampByte(0.16);
        pAlb[idx + 2] = clampByte(0.32);
        pRgh[idx] = pRgh[idx + 1] = pRgh[idx + 2] = clampByte(0.14);
        pEmi[idx] = clampByte(0.04);
        pEmi[idx + 1] = clampByte(0.45);
        pEmi[idx + 2] = clampByte(0.36);
        pHgt[y * size + x] = 0.38;
      }
      pAlb[idx + 3] = pRgh[idx + 3] = pEmi[idx + 3] = 255;
    }
  }
  const solarPv = registerStack(pAlb, pHgt, pRgh, 2.0, 1.5, 0.45, undefined, pEmi);

  return {
    quayConcrete,
    furnaceSteel,
    greenTitanium,
    cbamGold,
    solarPv,
    allTextures,
    dispose() {
      for (const tex of allTextures) tex.dispose();
    }
  };
}

export function normalizeWorldBoxUVs(
  geo: THREE.BufferGeometry,
  texelScale = 0.18
): THREE.BufferGeometry {
  geo.computeVertexNormals();
  const pos = geo.getAttribute("position");
  const norm = geo.getAttribute("normal");
  if (!pos || !norm) return geo;

  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    if (ny >= nx && ny >= nz) {
      uvs[i * 2] = px * texelScale;
      uvs[i * 2 + 1] = pz * texelScale;
    } else if (nx >= ny && nx >= nz) {
      uvs[i * 2] = pz * texelScale;
      uvs[i * 2 + 1] = py * texelScale;
    } else {
      uvs[i * 2] = px * texelScale;
      uvs[i * 2 + 1] = py * texelScale;
    }
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return geo;
}

export interface BakedPmremPair {
  twilightTarget: THREE.WebGLRenderTarget;
  daylightTarget: THREE.WebGLRenderTarget;
  dispose(): void;
}

function buildSinglePmrem(
  pmrem: THREE.PMREMGenerator,
  zenithHex: string,
  horizonHex: string,
  groundHex: string,
  panels: ReadonlyArray<{
    pos: readonly [number, number, number];
    size: readonly [number, number];
    hex: string;
    intensity: number;
  }>
): THREE.WebGLRenderTarget {
  const envScene = new THREE.Scene();
  const domeGeo = new THREE.SphereGeometry(42, 24, 16);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZ: { value: new THREE.Color(zenithHex) },
      uH: { value: new THREE.Color(horizonHex) },
      uG: { value: new THREE.Color(groundHex) }
    },
    vertexShader: `
      varying vec3 vD;
      void main() {
        vD = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZ;
      uniform vec3 uH;
      uniform vec3 uG;
      varying vec3 vD;
      void main() {
        vec3 c = vD.y >= 0.0
          ? mix(uH, uZ, pow(clamp(vD.y, 0.0, 1.0), 0.55))
          : mix(uH * 0.72, uG, pow(clamp(-vD.y, 0.0, 1.0), 0.45));
        gl_FragColor = vec4(c, 1.0);
      }
    `
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const pGeo = new THREE.PlaneGeometry(1, 1);
  const mats: THREE.Material[] = [domeMat];
  for (const p of panels) {
    const m = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.hex).multiplyScalar(p.intensity),
      side: THREE.DoubleSide,
      toneMapped: false
    });
    const mesh = new THREE.Mesh(pGeo, m);
    mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
    mesh.scale.set(p.size[0], p.size[1], 1);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
    mats.push(m);
  }

  const target = pmrem.fromScene(envScene, 0.032);
  domeGeo.dispose();
  pGeo.dispose();
  for (const m of panels ? mats : []) m.dispose();
  return target;
}

export function bakeNorthSeaPmremPair(renderer: THREE.WebGLRenderer): BakedPmremPair {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const twilightTarget = buildSinglePmrem(pmrem, "#0d1520", "#324960", "#141d28", [
    { pos: [0, 22, 4], size: [26, 9], hex: "#dce9f8", intensity: 3.8 },
    { pos: [-18, 9, -8], size: [14, 10], hex: "#ff9a52", intensity: 2.6 },
    { pos: [18, 10, -8], size: [14, 10], hex: "#6ce5c2", intensity: 2.4 },
    { pos: [0, 8, -18], size: [22, 6], hex: "#ffd97d", intensity: 1.9 }
  ]);

  const daylightTarget = buildSinglePmrem(pmrem, "#1c4e82", "#c6dff0", "#55606b", [
    { pos: [14, 24, 12], size: [26, 20], hex: "#ffffff", intensity: 4.4 },
    { pos: [-18, 14, -10], size: [18, 12], hex: "#d6ecff", intensity: 2.6 },
    { pos: [0, 24, 0], size: [28, 28], hex: "#eef7ff", intensity: 2.2 }
  ]);

  pmrem.dispose();
  return {
    twilightTarget,
    daylightTarget,
    dispose() {
      twilightTarget.dispose();
      daylightTarget.dispose();
    }
  };
}
