/**
 * A one-time guess at how strong this device is, so the heavy pieces (WebGL hero, scroll films, glows)
 * can draw fewer pixels on laptops without a graphics card and on low-end phones. "lite" never removes
 * anything from the page; it only lowers resolution, particle counts and costly CSS effects.
 */
let tier: 'full' | 'lite' | null = null;

function gpuName(): string {
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl') || c.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    if (!gl) return 'none';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  } catch {
    return '';
  }
}

export function perfTier(): 'full' | 'lite' {
  if (tier) return tier;
  if (typeof window === 'undefined') return 'full';
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const mem = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  const gpu = gpuName();
  // built-in laptop graphics and older/budget phone GPUs, or software rendering
  const weakGpu =
    gpu === 'none' ||
    /swiftshader|llvmpipe|software|basic render|microsoft basic|intel|uhd|iris|hd graphics|radeon\(tm\) graphics|radeon graphics|vega \d|mali-[gt]?[1-7]\d|adreno \(tm\) [1-5]\d\d|adreno [1-5]\d\d|powervr|videocore/i.test(gpu);
  const lite = !!nav.connection?.saveData || mem <= 4 || cores <= 4 || weakGpu;
  tier = lite ? 'lite' : 'full';
  return tier;
}

export const isLite = () => perfTier() === 'lite';

/** Marks <html> so CSS can tone down costly effects (big blurs, shadows) on lite devices. */
export function applyPerfClass() {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('perf-lite', isLite());
}
