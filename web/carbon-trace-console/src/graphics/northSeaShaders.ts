import * as THREE from "three";

export type NorthSeaLightingMode = "twilight_dawn" | "noon_daylight";

export interface NorthSeaPalette {
  zenithHex: string;
  midSkyHex: string;
  horizonHex: string;
  sunDir: readonly [number, number, number];
  sunColorHex: string;
  waterDeepHex: string;
  waterShallowHex: string;
  sunIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  envIntensity: number;
  exposure: number;
  cloudTintHex: string;
}

export const NORTH_SEA_PALETTES: Record<NorthSeaLightingMode, NorthSeaPalette> = {
  twilight_dawn: {
    zenithHex: "#0d1520",
    midSkyHex: "#1b2d42",
    horizonHex: "#324960",
    sunDir: [-0.62, 0.24, -0.75],
    sunColorHex: "#cbdcf0",
    waterDeepHex: "#081421",
    waterShallowHex: "#143448",
    sunIntensity: 1.75,
    hemiSkyHex: "#6d8fb2",
    hemiGroundHex: "#18222e",
    hemiIntensity: 0.92,
    envIntensity: 1.02,
    exposure: 1.12,
    cloudTintHex: "#4b647d"
  },
  noon_daylight: {
    zenithHex: "#1c4e82",
    midSkyHex: "#558ec2",
    horizonHex: "#c6dff0",
    sunDir: [0.42, 0.76, 0.49],
    sunColorHex: "#fffaf0",
    waterDeepHex: "#0d3550",
    waterShallowHex: "#1d6b83",
    sunIntensity: 3.15,
    hemiSkyHex: "#c2ddf5",
    hemiGroundHex: "#525b63",
    hemiIntensity: 1.12,
    envIntensity: 1.08,
    exposure: 1.06,
    cloudTintHex: "#f4f9fd"
  }
};

// 1. AtmosphericSkyGLSL
export function createNorthSeaSkyMaterial(mode: NorthSeaLightingMode): THREE.ShaderMaterial {
  const pal = NORTH_SEA_PALETTES[mode];
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color(pal.zenithHex) },
      uMidSkyColor: { value: new THREE.Color(pal.midSkyHex) },
      uHorizonColor: { value: new THREE.Color(pal.horizonHex) },
      uSunDirection: { value: new THREE.Vector3(...pal.sunDir).normalize() },
      uSunColor: { value: new THREE.Color(pal.sunColorHex) },
      uCloudTint: { value: new THREE.Color(pal.cloudTintHex) }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uZenithColor;
      uniform vec3 uMidSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDirection;
      uniform vec3 uSunColor;
      uniform vec3 uCloudTint;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm2(vec2 p) {
        float s = 0.65 * vnoise(p);
        p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.05;
        s += 0.35 * vnoise(p);
        return s;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float y = max(dir.y, 0.0);
        vec3 sky = mix(uHorizonColor, uMidSkyColor, smoothstep(0.0, 0.28, y));
        sky = mix(sky, uZenithColor, smoothstep(0.22, 0.88, y));

        vec3 sunDir = normalize(uSunDirection);
        float mu = max(dot(dir, sunDir), 0.0);
        float aureole = pow(mu, 10.0) * 0.22 + pow(mu, 96.0) * 0.65;
        sky += uSunColor * aureole;

        if (dir.y > 0.02) {
          vec2 cuv = dir.xz / (dir.y + 0.20);
          float c = fbm2(cuv * 1.15 + vec2(uTime * 0.008, uTime * 0.004));
          float mask = smoothstep(0.42, 0.78, c) * smoothstep(0.02, 0.24, dir.y);
          vec3 cCol = uCloudTint * (0.85 + 0.25 * c) + uSunColor * pow(mu, 6.0) * 0.25;
          sky = mix(sky, cCol, mask * 0.62);
        }

        if (dir.y < 0.0) {
          sky = mix(uHorizonColor, uHorizonColor * 0.78, clamp(-dir.y * 4.0, 0.0, 1.0));
        }

        gl_FragColor = vec4(sky, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  mat.userData.tvtCustomShader = "AtmosphericSkyGLSL";
  return mat;
}

// 2. WaterFresnelGLSL — Rule 10 Analytic Gerstner Derivatives + Admiralty Kelvin Wake
export function createRotterdamWaterMaterial(mode: NorthSeaLightingMode): THREE.ShaderMaterial {
  const pal = NORTH_SEA_PALETTES[mode];
  const reflectors = [
    new THREE.Vector4(-14.5, -6.5, 4.2, 1.25),
    new THREE.Vector4(14.5, -6.5, 4.2, 1.15),
    new THREE.Vector4(0.0, -3.5, 5.0, 1.35),
    new THREE.Vector4(19.0, -17.0, 3.0, 0.85)
  ];
  const reflectorColors = [
    new THREE.Color("#ea580c"),
    new THREE.Color("#10b981"),
    new THREE.Color("#eab308"),
    new THREE.Color("#0ea5e9")
  ];

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDirection: { value: new THREE.Vector3(...pal.sunDir).normalize() },
      uSunColor: { value: new THREE.Color(pal.sunColorHex) },
      uHorizonColor: { value: new THREE.Color(pal.horizonHex) },
      uZenithColor: { value: new THREE.Color(pal.zenithHex) },
      uWaterDeepColor: { value: new THREE.Color(pal.waterDeepHex) },
      uWaterShallowColor: { value: new THREE.Color(pal.waterShallowHex) },
      uReflectors: { value: reflectors },
      uReflectorColors: { value: reflectorColors },
      uVesselState: { value: new THREE.Vector4(0.0, 6.2, -Math.PI * 0.5, 1.0) },
      uWakeTint: { value: new THREE.Color("#f59e0b") }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vDistToCam;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float dist = length(cameraPosition - wp.xyz);
        vDistToCam = dist;
        float damp = 1.0 / (1.0 + dist * 0.015);
        float w1 = sin(dot(wp.xz, vec2(0.42, 0.31)) + uTime * 1.35) * 0.055;
        float w2 = sin(dot(wp.xz, vec2(-0.28, 0.46)) - uTime * 1.65) * 0.035;
        wp.y += (w1 + w2) * damp;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDirection;
      uniform vec3 uSunColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uZenithColor;
      uniform vec3 uWaterDeepColor;
      uniform vec3 uWaterShallowColor;
      uniform vec4 uReflectors[4];
      uniform vec3 uReflectorColors[4];
      uniform vec4 uVesselState;
      uniform vec3 uWakeTint;

      varying vec3 vWorldPos;
      varying float vDistToCam;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm2(vec2 p) {
        float v = 0.65 * vnoise(p);
        p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.05;
        v += 0.35 * vnoise(p);
        return v;
      }

      void main() {
        vec2 xz = vWorldPos.xz;
        float t = uTime;
        float distAtten = 1.0 / (1.0 + vDistToCam * 0.012);

        vec2 k1 = vec2(0.52, 0.36);
        vec2 k2 = vec2(-0.38, 0.58);
        vec2 k3 = vec2(0.24, -0.82);
        vec2 k4 = vec2(-0.92, -0.44);

        float c1 = cos(dot(xz, k1) + t * 1.45) * 0.22;
        float c2 = cos(dot(xz, k2) - t * 1.85) * 0.15;
        float c3 = cos(dot(xz, k3) + t * 2.35) * 0.09;
        float c4 = cos(dot(xz, k4) - t * 2.95) * 0.05;

        vec2 grad = k1 * c1 + k2 * c2 + k3 * c3 + k4 * c4;

        float wakeFoam = 0.0;
        float wakeTintMask = 0.0;
        vec2 rel = xz - uVesselState.xy;
        float along = rel.y - 2.6;
        float across = rel.x;
        float fuelFactor = clamp(uVesselState.w, 0.35, 1.35);
        if (along > -4.2 && along < 22.0) {
          float sAlong = max(along + 3.2, 0.0);
          float wedgeHalf = 0.65 + sAlong * 0.353;
          float armDist = abs(abs(across) - wedgeHalf);
          float decay = exp(-sAlong * 0.095) * fuelFactor;
          float crest = exp(-armDist * armDist * 1.35) * decay;
          float ripple = sin(sAlong * 2.2 - armDist * 3.1 - t * 4.8);
          grad += vec2(sign(across) * crest * ripple * 0.65, crest * ripple * 0.42);
          float sternProp = exp(-(across * across) / (0.45 + sAlong * 0.08)) * exp(-max(along, 0.0) * 0.16) * fuelFactor;
          wakeFoam = clamp(crest * 0.92 + sternProp * 1.05, 0.0, 1.0);
          wakeTintMask = clamp(sternProp * 0.75 + crest * 0.45, 0.0, 1.0);
        }

        vec3 N = normalize(vec3(-grad.x * 0.36 * distAtten, 1.0, -grad.y * 0.36 * distAtten));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float NdotV = max(dot(N, V), 0.002);
        float fresnel = 0.025 + 0.975 * pow(1.0 - NdotV, 5.0);

        vec3 R = reflect(-V, N);
        vec3 skyRefl = mix(uHorizonColor, uZenithColor, pow(clamp(R.y, 0.0, 1.0), 0.56));

        vec3 harborRefl = vec3(0.0);
        vec2 viewXZ = normalize(xz - cameraPosition.xz + vec2(1e-5));
        for (int i = 0; i < 4; i++) {
          vec4 rf = uReflectors[i];
          vec2 toRef = rf.xy - xz;
          float fwd = dot(toRef, viewXZ);
          if (fwd > 0.5) {
            float lat = abs(toRef.x * (-viewXZ.y) + toRef.y * viewXZ.x);
            float wob = (N.x * 4.2 + N.z * 3.1) * (0.35 + fwd * 0.015);
            float hLobe = exp(-pow((lat + wob) / max(rf.z, 1.2), 2.0));
            float vLobe = exp(-fwd / 26.0) * smoothstep(0.0, 3.0, fwd);
            harborRefl += uReflectorColors[i] * hLobe * vLobe * rf.w * 0.52;
          }
        }

        float dLeft = length(max(vec2(xz.x - (-5.8), xz.y - 4.5), 0.0)) + max(0.0, -25.0 - xz.x);
        float dRight = length(max(vec2(5.8 - xz.x, xz.y - 4.5), 0.0));
        float shoreDist = min(dLeft, dRight);
        float shallowMask = 1.0 - smoothstep(0.0, 7.5, shoreDist);
        vec3 waterBody = mix(uWaterDeepColor, uWaterShallowColor, shallowMask * 0.72 + (1.0 - fresnel) * 0.18);

        vec3 L = normalize(uSunDirection);
        vec3 H = normalize(V + L);
        float spec = pow(max(dot(N, H), 0.0), 140.0) * 1.45 + pow(max(dot(N, H), 0.0), 28.0) * 0.28;
        vec3 sunGlint = uSunColor * spec * smoothstep(-0.02, 0.12, L.y);

        float foamTex = fbm2(xz * 0.65 + vec2(t * 0.22, -t * 0.16));
        float quayFoam = smoothstep(0.42, 0.78, (1.0 - smoothstep(0.0, 1.65, shoreDist)) * (0.58 + foamTex * 0.65));
        float totalFoam = clamp(max(quayFoam * 0.78, wakeFoam * (0.55 + foamTex * 0.58)), 0.0, 1.0);

        vec3 col = mix(waterBody, skyRefl, clamp(fresnel * 1.08, 0.06, 0.94));
        col += harborRefl * (0.38 + 0.62 * fresnel) + sunGlint;
        vec3 foamBase = mix(vec3(0.88, 0.93, 0.97), uWakeTint, wakeTintMask * 0.48);
        col = mix(col, foamBase, totalFoam);

        float haze = smoothstep(34.0, 76.0, vDistToCam);
        col = mix(col, uHorizonColor, haze);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  mat.userData.tvtCustomShader = "WaterFresnelGLSL";
  return mat;
}

// 3. CarbonPlumeEmissionGLSL
export function createCarbonPlumeMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uEmissionIntensity: { value: 0.88 },
      uCoreColor: { value: new THREE.Color("#fb923c") },
      uSmokeColor: { value: new THREE.Color("#94a3b8") }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uEmissionIntensity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        float h = clamp(uv.y, 0.0, 1.0);
        vec3 pos = position;
        float billow = sin(h * 9.5 - uTime * 2.6 + uv.x * 6.2831) * 0.22
                     + cos(h * 17.0 - uTime * 3.8 - uv.x * 12.566) * 0.11;
        float spread = 1.0 + h * (0.75 + uEmissionIntensity * 0.95);
        pos.xz = pos.xz * spread + vec2(h * h * 2.15, h * 0.35) + normal.xz * billow * h;

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uEmissionIntensity;
      uniform vec3 uCoreColor;
      uniform vec3 uSmokeColor;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 19.19);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float h = clamp(vUv.y, 0.0, 1.0);
        vec2 p = vec2(vUv.x * 5.0, h * 4.5 - uTime * 0.72);
        float n1 = vnoise(p);
        float n2 = vnoise(p * 2.1 + vec2(1.7, -uTime * 0.45));
        float turb = 0.65 * n1 + 0.35 * n2;

        float edgeSoft = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.85);
        float verticalEnv = smoothstep(0.0, 0.12, h) * (1.0 - smoothstep(0.58, 1.0, h));
        float alpha = edgeSoft * verticalEnv * (0.48 + 0.58 * turb) * clamp(uEmissionIntensity * 0.92, 0.05, 0.78);

        float ember = exp(-h * 3.6) * clamp(uEmissionIntensity, 0.0, 1.0);
        vec3 col = mix(uSmokeColor * (0.72 + 0.52 * turb), uCoreColor * 1.65, ember);

        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  mat.userData.tvtCustomShader = "CarbonPlumeEmissionGLSL";
  return mat;
}

// 4. SmelterFurnaceGlowGLSL
export function createSmelterFurnaceGlowMaterial(initialGreenBlend = 0.0): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uGreenBlend: { value: initialGreenBlend },
      uIntensity: { value: 1.35 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uGreenBlend;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;

      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fres = pow(1.0 - max(dot(normalize(vNormalW), V), 0.0), 2.2);
        float convect = 0.5 + 0.5 * sin(vUv.x * 18.8495 + uTime * 3.1 + sin(vUv.y * 12.0 - uTime * 2.2) * 1.6);
        float pulse = 0.82 + 0.18 * sin(uTime * 4.4 + vWorldPos.y * 2.0);

        vec3 bfHot = mix(vec3(0.92, 0.28, 0.04), vec3(1.0, 0.78, 0.22), convect);
        vec3 h2Arc = mix(vec3(0.04, 0.62, 0.44), vec3(0.38, 0.95, 0.88), convect);
        vec3 base = mix(bfHot, h2Arc, clamp(uGreenBlend, 0.0, 1.0));
        vec3 col = base * (0.85 + 0.55 * convect + 0.45 * fres) * pulse * uIntensity;

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  mat.userData.tvtCustomShader = "SmelterFurnaceGlowGLSL";
  return mat;
}

// 5. DppMerkleSealGLSL
export function createDppMerkleSealMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uVerifiedRatio: { value: 1.0 },
      uSunDirection: { value: new THREE.Vector3(-0.5, 0.7, -0.5).normalize() }
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uVerifiedRatio;
      uniform vec3 uSunDirection;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDirection);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 2.6);
        float spec = pow(max(dot(N, normalize(V + L)), 0.0), 48.0);

        float hashBand = smoothstep(0.55, 0.92, 0.5 + 0.5 * sin(vLocalPos.y * 26.0 - uTime * 3.4 + vLocalPos.x * 14.0));
        vec3 verifiedCore = vec3(0.06, 0.72, 0.51);
        vec3 verifiedGold = vec3(0.92, 0.70, 0.05);
        vec3 penaltyAmber = vec3(0.92, 0.35, 0.05);

        vec3 core = mix(penaltyAmber, verifiedCore, clamp(uVerifiedRatio, 0.0, 1.0));
        vec3 rim = mix(vec3(1.0, 0.62, 0.18), verifiedGold, clamp(uVerifiedRatio, 0.0, 1.0));

        vec3 col = core * (0.58 + 0.55 * hashBand) + rim * (fres * 1.45 + spec * 1.15);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  mat.userData.tvtCustomShader = "DppMerkleSealGLSL";
  return mat;
}

// 6. SectionCutawayGLSL
export function createSmelterCutawayMaterial(options: {
  baseHex: string;
  pocheHex: string;
  rimHex: string;
  clipPlane: THREE.Vector4;
}): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uCutEnabled: { value: 0.0 },
      uClipPlane: { value: options.clipPlane.clone() },
      uBaseColor: { value: new THREE.Color(options.baseHex) },
      uPocheColor: { value: new THREE.Color(options.pocheHex) },
      uRimColor: { value: new THREE.Color(options.rimHex) },
      uSunDirection: { value: new THREE.Vector3(-0.62, 0.45, -0.64).normalize() },
      uAmbientColor: { value: new THREE.Color("#475b70") }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uCutEnabled;
      uniform vec4 uClipPlane;
      uniform vec3 uBaseColor;
      uniform vec3 uPocheColor;
      uniform vec3 uRimColor;
      uniform vec3 uSunDirection;
      uniform vec3 uAmbientColor;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;

      void main() {
        float signedDist = dot(vWorldPos, uClipPlane.xyz) + uClipPlane.w;
        if (uCutEnabled > 0.5 && signedDist > 0.0) {
          discard;
        }

        vec3 N = gl_FrontFacing ? normalize(vWorldNormal) : -normalize(vWorldNormal);
        vec3 L = normalize(uSunDirection);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float diff = max(dot(N, L), 0.0);
        float spec = pow(max(dot(N, normalize(V + L)), 0.0), 36.0) * 0.35;

        float seam = smoothstep(0.92, 0.98, abs(sin(vWorldPos.y * 5.5))) * 0.14;
        vec3 extCol = (uBaseColor - vec3(seam * 0.4)) * (uAmbientColor + vec3(0.95) * diff) + vec3(spec);

        if (uCutEnabled > 0.5) {
          float rimMask = 1.0 - smoothstep(0.0, 0.24, abs(signedDist));
          if (!gl_FrontFacing) {
            extCol = mix(uPocheColor * (0.65 + 0.35 * diff), uRimColor * 1.35, rimMask);
          } else {
            extCol = mix(extCol, uRimColor * 1.45, rimMask * 0.85);
          }
        }

        gl_FragColor = vec4(extCol, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  mat.userData.tvtCustomShader = "SectionCutawayGLSL";
  return mat;
}
