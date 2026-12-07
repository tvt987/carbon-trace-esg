export type NorthSeaRenderTier = "high-gpu" | "balanced-swiftshader";
export type NorthSeaShadowMapMode = "basic" | "pcf-soft";

export interface NorthSeaRenderProfile {
  readonly isSwiftShader: boolean;
  readonly isIntegratedGpu: boolean;
  readonly renderTier: NorthSeaRenderTier;
  readonly shadowMapSize: 512 | 1024;
  readonly shadowMapMode: NorthSeaShadowMapMode;
  readonly shadowAutoUpdate: boolean;
  readonly maxPixelRatio: number;
  readonly enableLazyBloom: boolean;
  readonly waterSegX: number;
  readonly waterSegY: number;
  readonly skySegW: number;
  readonly skySegH: number;
}

const SOFTWARE_GPU_RE =
  /swiftshader|llvmpipe|softpipe|mesa\s+offscreen|microsoft\s+basic\s+render|virtualbox|vmware|swrast/i;

const INTEGRATED_GPU_RE =
  /\bintel\b.*\b(hd|uhd|iris|gma|graphics)\b|angle\s*\(intel|mali-|adreno|powervr|radeon\s+vega\s+[0-9]\b|amd\s+radeon\(tm\)\s+graphics\b/i;

/**
 * Resolves a zero-lag render tier profile from WebGL renderer & vendor strings.
 * - Clamps discrete GPU shadow maps to <= 1024 (PCFSoftShadowMap) with optional lazy HDR bloom.
 * - Forces SwiftShader & integrated GPUs to 512 BasicShadowMap and bypasses postprocessing (0 B fetched).
 */
export function resolveNorthSeaRenderProfile(
  rendererStr: string,
  vendorStr: string
): NorthSeaRenderProfile {
  const combined = `${rendererStr} ${vendorStr}`;
  const isSwiftShader = !rendererStr.trim() || SOFTWARE_GPU_RE.test(combined);
  const isIntegratedGpu = !isSwiftShader && INTEGRATED_GPU_RE.test(combined);
  const useBalancedTier = isSwiftShader || isIntegratedGpu;

  return {
    isSwiftShader,
    isIntegratedGpu,
    renderTier: useBalancedTier ? "balanced-swiftshader" : "high-gpu",
    shadowMapSize: useBalancedTier ? 512 : 1024,
    shadowMapMode: useBalancedTier ? "basic" : "pcf-soft",
    shadowAutoUpdate: !isSwiftShader,
    maxPixelRatio: isSwiftShader ? 1.0 : isIntegratedGpu ? 1.25 : 1.5,
    enableLazyBloom: !useBalancedTier,
    waterSegX: isSwiftShader ? 40 : 72,
    waterSegY: isSwiftShader ? 32 : 56,
    skySegW: isSwiftShader ? 20 : 32,
    skySegH: isSwiftShader ? 14 : 20
  };
}

export function detectNorthSeaRenderProfile(
  gl: WebGLRenderingContext | WebGL2RenderingContext | null
): NorthSeaRenderProfile {
  if (!gl) {
    return resolveNorthSeaRenderProfile("", "");
  }
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const rendererStr = String(
      ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    );
    const vendorStr = String(
      ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR)
    );
    return resolveNorthSeaRenderProfile(rendererStr, vendorStr);
  } catch {
    return resolveNorthSeaRenderProfile("", "");
  }
}
