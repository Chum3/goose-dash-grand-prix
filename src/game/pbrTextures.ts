import * as THREE from 'three';

/**
 * Real Procedural PBR Texture Engine (Zero External Assets!)
 * Generates synchronized:
 *   - High-contrast sRGB Albedo / Color Maps (512x512)
 *   - True Sobel Height-to-Normal Tangent-Space Normal Maps (sharp raking sunlight relief!)
 *   - Physically Calibrated Roughness Maps (shiny stone tops / glossy ice / matte mortar & wool!)
 * All textures are cached and configured with anisotropic filtering so details stay crisp into the distance.
 */

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/** Converts a scalar heightfield (0..255) into a true tangent-space RGB normal map via Sobel filter! */
function heightToNormalCanvas(heightData: Float32Array, size: number, strength = 2.6): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const out = img.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightData[wy * size + wx];
  };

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

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      out[idx] = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round(((-dy * invLen) * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round(((dz * invLen) * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function makeTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 8,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function smoothstepVal(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Fast deterministic pseudo-random hash for crisp repeatable textures
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number, period: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = (y0 + 1) % period;
  const a = hash2(x0, y0);
  const b = hash2(x1, y0);
  const c = hash2(x0, y1);
  const d = hash2(x1, y1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbmTileable(u: number, v: number, baseFreq: number, octaves = 3): number {
  let sum = 0;
  let amp = 0.5;
  let freq = baseFreq;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += valueNoise(u * freq, v * freq, freq) * amp;
    norm += amp;
    freq *= 2;
    amp *= 0.5;
  }
  return sum / norm;
}

// ==================== 1. ANIMAL FUR / FEATHER / WOOL / FABRIC / STONE / PLASTER / FOLIAGE PBR MAPS ====================
let cachedFurNormal: THREE.CanvasTexture | null = null;
let cachedFurAlbedo: THREE.CanvasTexture | null = null;
let cachedWoolNormal: THREE.CanvasTexture | null = null;
let cachedKnitNormal: THREE.CanvasTexture | null = null;
let cachedWoodSet: PbrTextureSet | null = null;
let cachedShingleSet: PbrTextureSet | null = null;
let cachedStoneSet: PbrTextureSet | null = null;
let cachedPlasterSet: PbrTextureSet | null = null;
let cachedFoliageSet: PbrTextureSet | null = null;
let cachedWaterNormal: THREE.CanvasTexture | null = null;

/** Fine directional plush fur / soft plumage normal map so animal coats feel velvety & tactile! */
export function getPlushFurNormalMap(): THREE.CanvasTexture {
  if (cachedFurNormal) return cachedFurNormal;
  const S = 256;
  const h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      // Anisotropic fine fur strands running vertically + layered feather/tuft clumping
      const strand = fbmTileable(u * 3.0, v * 0.65, 18, 3);
      const tuft = fbmTileable(u, v, 10, 2);
      const micro = fbmTileable(u * 2.0, v * 2.0, 28, 2);
      h[y * S + x] = strand * 0.52 + tuft * 0.3 + micro * 0.18;
    }
  }
  const nc = heightToNormalCanvas(h, S, 2.35);
  cachedFurNormal = makeTex(nc, false, 3.5, 3.5, 4);
  return cachedFurNormal;
}

/** Subtle neutral-bright plush fleece / plumage micro-grain albedo so animal coats show tactile fiber depth up close! */
export function getPlushFleeceAlbedoMap(): THREE.CanvasTexture {
  if (cachedFurAlbedo) return cachedFurAlbedo;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const strand = fbmTileable(u * 3.0, v * 0.7, 18, 3);
      const soft = fbmTileable(u, v, 8, 2);
      // Keep luminance high (0.87..1.0) so material color stays vibrant while gaining soft velvet texture!
      const lum = 0.87 + (strand * 0.62 + soft * 0.38) * 0.13;
      const idx = (y * S + x) * 4;
      img.data[idx] = Math.min(255, Math.round(255 * lum));
      img.data[idx + 1] = Math.min(255, Math.round(253 * lum));
      img.data[idx + 2] = Math.min(255, Math.round(248 * lum));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  cachedFurAlbedo = makeTex(c, true, 3.5, 3.5, 4);
  return cachedFurAlbedo;
}

/** Tactile needle-felted curly sheep wool normal map! */
export function getFeltedWoolNormalMap(): THREE.CanvasTexture {
  if (cachedWoolNormal) return cachedWoolNormal;
  const S = 256;
  const h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const curlA = Math.sin(u * Math.PI * 14 + Math.cos(v * Math.PI * 14) * 1.4) * 0.5 + 0.5;
      const curlB = fbmTileable(u, v, 12, 3);
      h[y * S + x] = curlA * 0.45 + curlB * 0.55;
    }
  }
  const nc = heightToNormalCanvas(h, S, 2.2);
  cachedWoolNormal = makeTex(nc, false, 2.5, 2.5, 4);
  return cachedWoolNormal;
}

/** Crisp knitted fabric / denim weave normal map! */
export function getKnitFabricNormalMap(): THREE.CanvasTexture {
  if (cachedKnitNormal) return cachedKnitNormal;
  const S = 128;
  const h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const gx = (x % 8) / 8;
      const gy = (y % 8) / 8;
      const rib = Math.sin(gx * Math.PI * 2) * 0.35 + Math.sin((gy + Math.abs(gx - 0.5)) * Math.PI * 2) * 0.45;
      h[y * S + x] = 0.5 + rib * 0.45;
    }
  }
  const nc = heightToNormalCanvas(h, S, 2.8);
  cachedKnitNormal = makeTex(nc, false, 4, 4, 4);
  return cachedKnitNormal;
}

/** Warm hand-carved timber wood PBR set (for arches, fences, bridges, windmill beams, cottages!) */
export function getTimberWoodPbr(): PbrTextureSet {
  if (cachedWoodSet) return cachedWoodSet;
  const S = 256;
  const cc = document.createElement('canvas');
  cc.width = S;
  cc.height = S;
  const cctx = cc.getContext('2d')!;
  const rc = document.createElement('canvas');
  rc.width = S;
  rc.height = S;
  const rctx = rc.getContext('2d')!;
  const h = new Float32Array(S * S);

  const cImg = cctx.createImageData(S, S);
  const rImg = rctx.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const grain = Math.sin(u * Math.PI * 18 + fbmTileable(u, v, 6, 3) * 5.2) * 0.5 + 0.5;
      const fine = fbmTileable(u * 4, v, 12, 2);
      const hv = grain * 0.68 + fine * 0.32;
      h[y * S + x] = hv;

      const idx = (y * S + x) * 4;
      cImg.data[idx] = Math.round(132 + hv * 58);
      cImg.data[idx + 1] = Math.round(92 + hv * 44);
      cImg.data[idx + 2] = Math.round(56 + hv * 28);
      cImg.data[idx + 3] = 255;

      const rough = Math.round((0.58 + (1 - hv) * 0.34) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  const nc = heightToNormalCanvas(h, S, 2.5);
  cachedWoodSet = {
    map: makeTex(cc, true, 1, 2, 8),
    normalMap: makeTex(nc, false, 1, 2, 8),
    roughnessMap: makeTex(rc, false, 1, 2, 8),
  };
  return cachedWoodSet;
}

/** Sculpted Storybook Cottage Roof Shingles PBR set (neutral-warm base so terracotta, sage, slate & snow tints all pop!) */
export function getRoofShinglePbr(): PbrTextureSet {
  if (cachedShingleSet) return cachedShingleSet;
  const S = 256;
  const cc = document.createElement('canvas');
  cc.width = S;
  cc.height = S;
  const cctx = cc.getContext('2d')!;
  const rc = document.createElement('canvas');
  rc.width = S;
  rc.height = S;
  const rctx = rc.getContext('2d')!;
  const h = new Float32Array(S * S);

  const cImg = cctx.createImageData(S, S);
  const rImg = rctx.createImageData(S, S);
  const rows = 8;
  const cols = 8;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const row = Math.floor(v * rows);
      const ry = (v * rows) % 1;
      const rx = (u * cols + (row % 2) * 0.5) % 1;
      // Rounded scalloped fish-scale / Cotswold clay tile overlap with crisp shadow lip!
      const arch = Math.sin(rx * Math.PI);
      const scallopBottom = 0.86 + arch * 0.14;
      const underLip = ry > scallopBottom - 0.1 ? 0.28 : 1.0;
      const sideSeam = rx < 0.055 || rx > 0.945 ? 0.25 : 1.0;
      const clayGrain = fbmTileable(u, v, 18, 2);
      const slope = (1 - ry * 0.62) * 0.68 + arch * 0.24 + clayGrain * 0.08;
      const hv = Math.max(0.05, slope * Math.min(underLip, sideSeam));
      h[y * S + x] = hv;

      const tileCol = Math.floor(u * cols + (row % 2) * 0.5);
      const tileTint = (hash2(tileCol, row) - 0.5) * 32;
      const lum = Math.min(255, Math.max(105, Math.round(176 + hv * 74 + tileTint)));
      const idx = (y * S + x) * 4;
      cImg.data[idx] = lum;
      cImg.data[idx + 1] = Math.min(255, Math.round(lum * 0.98));
      cImg.data[idx + 2] = Math.min(255, Math.round(lum * 0.94));
      cImg.data[idx + 3] = 255;

      const rough = Math.round((0.46 + (1 - hv) * 0.48) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  const nc = heightToNormalCanvas(h, S, 4.0);
  cachedShingleSet = {
    map: makeTex(cc, true, 3, 2.5, 8),
    normalMap: makeTex(nc, false, 3, 2.5, 8),
    roughnessMap: makeTex(rc, false, 3, 2.5, 8),
  };
  return cachedShingleSet;
}

/** Weathered Granite & Limestone Rock PBR set (cliffs, mossy boulders, stone chimneys, plinths, arches & mountains!) */
export function getWeatheredStonePbr(): PbrTextureSet {
  if (cachedStoneSet) return cachedStoneSet;
  const S = 256;
  const cc = document.createElement('canvas');
  cc.width = S;
  cc.height = S;
  const cctx = cc.getContext('2d')!;
  const rc = document.createElement('canvas');
  rc.width = S;
  rc.height = S;
  const rctx = rc.getContext('2d')!;
  const h = new Float32Array(S * S);

  const cImg = cctx.createImageData(S, S);
  const rImg = rctx.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const macro = fbmTileable(u, v, 5, 3);
      // Stratified horizontal rock bedding planes + chiseled fissures!
      const strata = Math.sin(v * Math.PI * 12 + macro * 4.2) * 0.5 + 0.5;
      const crackRaw = Math.abs(fbmTileable(u, v, 9, 3) - 0.5) * 2.0;
      const crack = crackRaw < 0.09 ? crackRaw / 0.09 : 1.0;
      const mineral = fbmTileable(u, v, 24, 2);
      const hv = Math.max(0.05, (macro * 0.46 + strata * 0.28 + mineral * 0.26) * (0.42 + crack * 0.58));
      h[y * S + x] = hv;

      // Bright neutral-warm stone base (165..246) so tint color & mossy vertex colors look natural and crisp!
      const speck = (hash2(x, y) - 0.5) * 16;
      const baseLum = Math.min(252, Math.max(115, 162 + hv * 86 + speck));
      const idx = (y * S + x) * 4;
      cImg.data[idx] = Math.min(255, Math.round(baseLum * 1.01));
      cImg.data[idx + 1] = Math.min(255, Math.round(baseLum * 0.995));
      cImg.data[idx + 2] = Math.min(255, Math.round(baseLum * 0.96));
      cImg.data[idx + 3] = 255;

      const rough = Math.round((0.78 + (1 - hv) * 0.2) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  const nc = heightToNormalCanvas(h, S, 2.25);
  cachedStoneSet = {
    map: makeTex(cc, true, 2, 2, 8),
    normalMap: makeTex(nc, false, 2, 2, 8),
    roughnessMap: makeTex(rc, false, 2, 2, 8),
  };
  return cachedStoneSet;
}

/** Hand-Troweled Storybook Cotswold Stucco Plaster PBR set (cottages, windmills, lighthouses!) */
export function getPaintedPlasterPbr(): PbrTextureSet {
  if (cachedPlasterSet) return cachedPlasterSet;
  const S = 256;
  const cc = document.createElement('canvas');
  cc.width = S;
  cc.height = S;
  const cctx = cc.getContext('2d')!;
  const rc = document.createElement('canvas');
  rc.width = S;
  rc.height = S;
  const rctx = rc.getContext('2d')!;
  const h = new Float32Array(S * S);

  const cImg = cctx.createImageData(S, S);
  const rImg = rctx.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const sweep = Math.sin((u * 4 + v * 2.5 + fbmTileable(u, v, 5, 2) * 1.4) * Math.PI * 2) * 0.5 + 0.5;
      const mottling = fbmTileable(u, v, 7, 3);
      const grit = fbmTileable(u, v, 26, 2);
      const hv = sweep * 0.28 + mottling * 0.46 + grit * 0.26;
      h[y * S + x] = hv;

      // Soft warm cream-white limewash (212..255) so pastel walls preserve rich sunlit warmth!
      const lum = Math.min(255, Math.round(212 + hv * 43));
      const idx = (y * S + x) * 4;
      cImg.data[idx] = lum;
      cImg.data[idx + 1] = Math.max(0, Math.round(lum * 0.992));
      cImg.data[idx + 2] = Math.max(0, Math.round(lum * 0.97));
      cImg.data[idx + 3] = 255;

      const rough = Math.round((0.72 + (1 - hv) * 0.24) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  const nc = heightToNormalCanvas(h, S, 2.2);
  cachedPlasterSet = {
    map: makeTex(cc, true, 2, 2, 8),
    normalMap: makeTex(nc, false, 2, 2, 8),
    roughnessMap: makeTex(rc, false, 2, 2, 8),
  };
  return cachedPlasterSet;
}

/** Painterly Nintendo/Ghibli Layered Leaf-Cluster Foliage PBR set (trees, bushes, pines, moss mounds!) */
export function getFoliageCanopyPbr(): PbrTextureSet {
  if (cachedFoliageSet) return cachedFoliageSet;
  const S = 256;
  const cc = document.createElement('canvas');
  cc.width = S;
  cc.height = S;
  const cctx = cc.getContext('2d')!;
  const hc = document.createElement('canvas');
  hc.width = S;
  hc.height = S;
  const hctx = hc.getContext('2d')!;
  const rc = document.createElement('canvas');
  rc.width = S;
  rc.height = S;
  const rctx = rc.getContext('2d')!;

  // Shadowed foliage cavity background
  cctx.fillStyle = '#9aa098';
  cctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#282828';
  hctx.fillRect(0, 0, S, S);
  rctx.fillStyle = '#e8e8e8';
  rctx.fillRect(0, 0, S, S);

  // Paint 220 tile-wrapped painterly layered leaves from shadowed core -> sunlit outer crown!
  for (let i = 0; i < 220; i++) {
    const layer = i / 220; // 0 = deep shadow leaves, 1 = bright sunlit top leaves
    const cx = hash2(i, 13.7) * S;
    const cy = hash2(i, 41.3) * S;
    const rx = 12 + hash2(i, 7.1) * 14;
    const ry = 6.5 + hash2(i, 19.3) * 7.5;
    const ang = hash2(i, 29.9) * Math.PI * 2;
    const lum = Math.round(168 + layer * 84 + (hash2(i, 53.1) - 0.5) * 16);
    const r = Math.min(255, lum + Math.round(layer * 6));
    const g = Math.min(255, lum + Math.round(layer * 4));
    const b = Math.min(255, lum - Math.round((1 - layer) * 8));
    const hVal = Math.round(62 + layer * 190);
    const roughVal = Math.round(228 - layer * 108); // Top leaves catch waxy sunlit sheen (0.47), gaps stay matte (0.9)!

    // Draw wrapped across all 3x3 periodic offsets so texture tiles seamlessly with zero seams!
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const px = cx + ox * S;
        const py = cy + oy * S;
        if (px < -32 || px > S + 32 || py < -32 || py > S + 32) continue;

        // Subtle leaf drop-shadow for crisp layered depth
        cctx.save();
        cctx.translate(px + 2, py + 2.5);
        cctx.rotate(ang);
        cctx.fillStyle = 'rgba(28, 36, 30, 0.24)';
        cctx.beginPath();
        cctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        cctx.fill();
        cctx.restore();

        // Painted leaf blade + delicate midrib highlight
        cctx.save();
        cctx.translate(px, py);
        cctx.rotate(ang);
        cctx.fillStyle = `rgb(${r},${g},${b})`;
        cctx.beginPath();
        cctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        cctx.fill();
        cctx.strokeStyle = `rgba(255,255,245,${(0.12 + layer * 0.24).toFixed(2)})`;
        cctx.lineWidth = 1.4;
        cctx.beginPath();
        cctx.moveTo(-rx * 0.72, 0);
        cctx.lineTo(rx * 0.72, 0);
        cctx.stroke();
        cctx.restore();

        // Embossed height & roughness pass
        hctx.save();
        hctx.translate(px, py);
        hctx.rotate(ang);
        const hg = hctx.createRadialGradient(-rx * 0.15, -ry * 0.15, 1, 0, 0, rx);
        hg.addColorStop(0, `rgb(${Math.min(255, hVal + 24)},${Math.min(255, hVal + 24)},${Math.min(255, hVal + 24)})`);
        hg.addColorStop(1, `rgb(${Math.max(40, hVal - 36)},${Math.max(40, hVal - 36)},${Math.max(40, hVal - 36)})`);
        hctx.fillStyle = hg;
        hctx.beginPath();
        hctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        hctx.fill();
        hctx.restore();

        rctx.save();
        rctx.translate(px, py);
        rctx.rotate(ang);
        rctx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
        rctx.beginPath();
        rctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        rctx.fill();
        rctx.restore();
      }
    }
  }

  const hImg = hctx.getImageData(0, 0, S, S).data;
  const h = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) h[i] = hImg[i * 4] / 255;
  const nc = heightToNormalCanvas(h, S, 3.6);
  cachedFoliageSet = {
    map: makeTex(cc, true, 2, 2, 8),
    normalMap: makeTex(nc, false, 2, 2, 8),
    roughnessMap: makeTex(rc, false, 2, 2, 8),
  };
  return cachedFoliageSet;
}

/** Animated Sun-Sparkling Water Ripple Normal Map! */
export function getWaterNormalMap(): THREE.CanvasTexture {
  if (cachedWaterNormal) return cachedWaterNormal;
  const S = 256;
  const h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const w1 = Math.sin(u * Math.PI * 10 + v * Math.PI * 6) * 0.28;
      const w2 = Math.cos(u * Math.PI * 6 - v * Math.PI * 12) * 0.24;
      const w3 = fbmTileable(u, v, 8, 3) * 0.48;
      h[y * S + x] = 0.5 + w1 * 0.5 + w2 * 0.5 + (w3 - 0.5) * 0.7;
    }
  }
  const nc = heightToNormalCanvas(h, S, 3.0);
  cachedWaterNormal = makeTex(nc, false, 18, 18, 8);
  return cachedWaterNormal;
}

// ==================== 2. 6-BIOME HIGH-DEFINITION ROAD PBR SETS (512px + NORMAL + ROUGHNESS!) ====================
const biomeRoadCache = new Map<string, PbrTextureSet>();
const biomeGroundCache = new Map<string, PbrTextureSet>();

export function getBiomeRoadPbr(themeId: string): PbrTextureSet {
  const hit = biomeRoadCache.get(themeId);
  if (hit) return hit;

  const S = 512;
  const cc = document.createElement('canvas');
  cc.width = S;
  cc.height = S;
  const cctx = cc.getContext('2d')!;
  const rc = document.createElement('canvas');
  rc.width = S;
  rc.height = S;
  const rctx = rc.getContext('2d')!;
  const h = new Float32Array(S * S);
  const cImg = cctx.createImageData(S, S);
  const rImg = rctx.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const idx = (y * S + x) * 4;
      // Rich shoulder AO vignette on left/right edges of road
      const edgeDist = Math.min(u, 1 - u);
      const shoulderDark = edgeDist < 0.08 ? 0.78 + (edgeDist / 0.08) * 0.22 : 1.0;

      if (themeId === 'seaside_harbor') {
        // Deep-Grooved Sunlit Timber Harbor Boardwalk Planks + Wood Grain + Iron Nail Heads!
        const planks = 10;
        const py = (v * planks) % 1;
        const pIdx = Math.floor(v * planks);
        const plankGroove = py < 0.07 || py > 0.94 ? 0.08 : 1.0;
        // Occasional split joint across plank width
        const jointX = 0.25 + ((pIdx * 37) % 50) * 0.01;
        const splitGap = Math.abs(u - jointX) < 0.008 ? 0.15 : 1.0;
        const grain = Math.sin(v * Math.PI * 64 + fbmTileable(u, v, 8, 3) * 4.5) * 0.5 + 0.5;
        // Metal nail heads near left & right plank edges
        const nailD1 = Math.hypot(u - 0.07, (py - 0.5) * 0.18);
        const nailD2 = Math.hypot(u - 0.93, (py - 0.5) * 0.18);
        const isNail = nailD1 < 0.015 || nailD2 < 0.015;

        const hv = isNail ? 0.96 : (0.55 + grain * 0.35) * plankGroove * splitGap;
        h[y * S + x] = hv;

        const pTone = hash2(pIdx, 3) * 28 - 14;
        const baseR = isNail ? 62 : 178 + grain * 34 + pTone;
        const baseG = isNail ? 58 : 126 + grain * 26 + pTone * 0.8;
        const baseB = isNail ? 54 : 74 + grain * 18 + pTone * 0.5;
        const mul = shoulderDark * (0.45 + hv * 0.62);
        cImg.data[idx] = Math.min(255, Math.round(baseR * mul));
        cImg.data[idx + 1] = Math.min(255, Math.round(baseG * mul));
        cImg.data[idx + 2] = Math.min(255, Math.round(baseB * mul));
        cImg.data[idx + 3] = 255;

        // Wet sea-spray sheen on planks (smooth highlights, rough grooves!)
        const rough = isNail ? 68 : Math.round((0.38 + (1 - hv) * 0.55) * 255);
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      } else if (themeId === 'snow_onsen') {
        // Sparkling Groomed Alpine Snow + Glossy Carved Sled Ice Tracks + Soft Fluffy Snow-Drift Verges!
        const n1 = fbmTileable(u, v, 10, 3);
        const fineFrost = fbmTileable(u, v, 32, 2);
        const edgeDistSnow = Math.abs(u - 0.5) * 2.0;
        const driftWave = (fbmTileable(u * 2.0, v * 3.0, 5, 2) - 0.5) * 0.14;
        const snowVerge = Math.pow(Math.max(0, edgeDistSnow + driftWave - 0.74) / 0.26, 1.3);
        const track1 = Math.exp(-Math.pow((u - 0.32) * 14, 2));
        const track2 = Math.exp(-Math.pow((u - 0.68) * 14, 2));
        const iceGroove = Math.max(track1, track2);
        const sparkle = hash2(x, y) > 0.982 ? 1.0 : 0.0;
        const hv = Math.min(1.0, 0.64 + n1 * 0.24 + fineFrost * 0.10 - iceGroove * 0.32 + snowVerge * 0.16);
        h[y * S + x] = hv;

        const rCol = (210 + n1 * 30 - iceGroove * 28 + snowVerge * 22 + sparkle * 46) * shoulderDark;
        const gCol = (228 + n1 * 22 - iceGroove * 10 + snowVerge * 18 + sparkle * 30) * shoulderDark;
        const bCol = (246 + n1 * 10 + iceGroove * 12 + snowVerge * 10 + sparkle * 14) * shoulderDark;
        cImg.data[idx] = Math.min(255, Math.round(rCol));
        cImg.data[idx + 1] = Math.min(255, Math.round(gCol));
        cImg.data[idx + 2] = Math.min(255, Math.round(bCol));
        cImg.data[idx + 3] = 255;

        // Crisp glossy ice tracks (`0.16`) + glittering snow crystals (`0.10`) vs powdery matte snow shoulders (`0.78`)!
        const rough = sparkle > 0.5 ? 24 : Math.round(Math.min(0.86, Math.max(0.16, 0.54 - iceGroove * 0.38 + snowVerge * 0.24 + (1 - n1) * 0.18)) * 255);
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      } else if (themeId === 'sakura_sky') {
        // Polished Beveled Cloud-Marble Tiles + Soft Pearl-Rose Grout + Dreamy Sakura Petals!
        const cols = 10;
        const rows = 5;
        const tx = (u * cols) % 1;
        const ty = (v * rows) % 1;
        const bevel = Math.min(tx, 1 - tx, ty, 1 - ty);
        const grout = bevel < 0.055 ? bevel / 0.055 : 1.0;
        const vein = fbmTileable(u, v, 8, 3);
        const tileId = hash2(Math.floor(u * cols), Math.floor(v * rows));
        const hv = (0.76 + vein * 0.16) * (0.24 + grout * 0.76);
        h[y * S + x] = hv;

        const rCol = (238 + tileId * 14 - (1 - grout) * 38) * shoulderDark;
        const gCol = (220 + tileId * 12 - (1 - grout) * 48) * shoulderDark;
        const bCol = (226 + tileId * 12 - (1 - grout) * 38) * shoulderDark;
        cImg.data[idx] = Math.min(255, Math.round(rCol));
        cImg.data[idx + 1] = Math.min(255, Math.round(gCol));
        cImg.data[idx + 2] = Math.min(255, Math.round(bCol));
        cImg.data[idx + 3] = 255;

        // Luminous polished cloud-marble tops (`0.24`) vs soft matte rose grout (`0.88`)!
        const rough = Math.round((0.24 + (1 - grout) * 0.64 + vein * 0.12) * 255);
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      } else if (themeId === 'desert_canyon') {
        // Hand-Painted Sun-Baked Terracotta Canyon Track + Wind-Carved Sandstone Ripples + Wavy Desert Sand Verges!
        const macroD = fbmTileable(u, v, 4, 3);
        const ripple = Math.sin(v * Math.PI * 18 + Math.sin(u * Math.PI * 4) * 1.4 + fbmTileable(u, v, 8, 2) * 2.5) * 0.5 + 0.5;
        const grit = fbmTileable(u, v, 24, 3);
        const swayD = Math.sin(v * Math.PI * 2.0) * 0.018;
        const wagonD = Math.exp(-Math.pow((u - (0.31 + swayD)) * 11, 2)) + Math.exp(-Math.pow((u - (0.69 + swayD)) * 11, 2));
        const edgeDistD = Math.abs(u - 0.5) * 2.0;
        const sandWave = (fbmTileable(u * 2.0, v * 3.0, 5, 2) - 0.5) * 0.14;
        const sandVerge = Math.pow(Math.max(0, edgeDistD + sandWave - 0.72) / 0.28, 1.25);
        const hv = Math.min(1.0, Math.max(0.08, ripple * 0.48 + grit * 0.34 + macroD * 0.18 - wagonD * 0.14 + sandVerge * 0.12));
        h[y * S + x] = hv;

        let rCol = (196 + hv * 42 - wagonD * 18);
        let gCol = (132 + hv * 32 - wagonD * 16);
        let bCol = (82 + hv * 22 - wagonD * 12);
        // Sun-bleached golden-apricot sand drifts softening the outer canyon verge!
        rCol = rCol * (1 - sandVerge * 0.52) + 226 * (sandVerge * 0.52);
        gCol = gCol * (1 - sandVerge * 0.52) + 174 * (sandVerge * 0.52);
        bCol = bCol * (1 - sandVerge * 0.52) + 116 * (sandVerge * 0.52);

        cImg.data[idx] = Math.min(255, Math.round(rCol * shoulderDark));
        cImg.data[idx + 1] = Math.min(255, Math.round(gCol * shoulderDark));
        cImg.data[idx + 2] = Math.min(255, Math.round(bCol * shoulderDark));
        cImg.data[idx + 3] = 255;

        const rough = Math.round(Math.min(0.95, Math.max(0.56, 0.72 + (1 - hv) * 0.22 - wagonD * 0.10)) * 255);
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      } else if (themeId === 'autumn_farm') {
        // Studio Ghibli Harvest Country Lane: Warm Russet Packed Earth + Twin Wagon Tracks + Wavy Golden-Moss & Leaf Verges!
        const macroA = fbmTileable(u, v, 3, 3);
        const n = fbmTileable(u, v, 14, 3);
        const fineA = fbmTileable(u, v, 34, 2);
        const swayA = Math.sin(v * Math.PI * 2.0) * 0.018 + (macroA - 0.5) * 0.03;
        const rut1 = Math.exp(-Math.pow((u - (0.30 + swayA)) * 10, 2));
        const rut2 = Math.exp(-Math.pow((u - (0.70 + swayA)) * 10, 2));
        const rut = Math.max(rut1, rut2);
        const edgeDistA = Math.abs(u - 0.5) * 2.0;
        const edgeWaveA = (fbmTileable(u * 2.0, v * 3.0, 5, 2) - 0.5) * 0.14 + Math.sin(v * Math.PI * 6.0) * 0.035;
        const vergeA = Math.pow(Math.max(0, edgeDistA + edgeWaveA - 0.72) / 0.28, 1.25);
        const mossA = Math.min(0.86, vergeA * (0.65 + n * 0.6));
        const hv = Math.min(1.0, Math.max(0.08, 0.54 + (macroA - 0.5) * 0.16 + n * 0.24 + fineA * 0.14 - rut * 0.22));
        h[y * S + x] = hv;

        let rCol = 186 + (macroA - 0.5) * 20 + n * 28 - rut * 26;
        let gCol = 140 + (macroA - 0.5) * 16 + n * 22 - rut * 22;
        let bCol = 88 + (macroA - 0.5) * 12 + n * 16 - rut * 18;
        // Blend warm autumn golden-moss clover naturally into the wavy outer verges!
        rCol = rCol * (1 - mossA) + 148 * mossA;
        gCol = gCol * (1 - mossA) + 132 * mossA;
        bCol = bCol * (1 - mossA) + 66 * mossA;

        cImg.data[idx] = Math.min(255, Math.max(0, Math.round(rCol * shoulderDark)));
        cImg.data[idx + 1] = Math.min(255, Math.max(0, Math.round(gCol * shoulderDark)));
        cImg.data[idx + 2] = Math.min(255, Math.max(0, Math.round(bCol * shoulderDark)));
        cImg.data[idx + 3] = 255;

        const rough = Math.round(Math.min(0.95, Math.max(0.52, 0.78 - rut * 0.22 + (1 - n) * 0.16)) * 255);
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      } else if (themeId === 'akina_pass') {
        // Real Mount Haruna Touge Weathered Mountain Asphalt + Crisp Double Yellow Center Line + Damp Concrete Gutter Sheen!
        const grit = fbmTileable(u, v, 26, 3);
        const macro = fbmTileable(u, v, 6, 2);
        const wheelWear = Math.exp(-Math.pow((Math.abs(u - 0.5) - 0.2) / 0.14, 2));
        const hv = 0.48 + grit * 0.34 + macro * 0.14 - wheelWear * 0.08;
        h[y * S + x] = hv;

        const baseShade = (90 + grit * 26 + macro * 14 - wheelWear * 12) * shoulderDark;
        let rCol = baseShade * 0.96;
        let gCol = baseShade * 1.0;
        let bCol = baseShade * 1.08;

        // Twin Japanese mountain-pass yellow center lines (solid double yellow!)
        const distCenter = Math.abs(u - 0.5);
        const onYellowLine = distCenter > 0.011 && distCenter < 0.026;
        // White road-edge lane lines framing the inner drainage gutter
        const onWhiteEdge = Math.abs(u - 0.085) < 0.012 || Math.abs(u - 0.915) < 0.012;
        // Concrete drainage gutter strip right at the outer 0..0.065 & 0.935..1.0 edge!
        const onGutter = u < 0.065 || u > 0.935;

        if (onYellowLine) {
          const paintWear = 0.88 + grit * 0.12;
          rCol = 240 * paintWear;
          gCol = 190 * paintWear;
          bCol = 62 * paintWear;
        } else if (onWhiteEdge) {
          const paintWear = 0.88 + grit * 0.12;
          rCol = 236 * paintWear;
          gCol = 238 * paintWear;
          bCol = 234 * paintWear;
        } else if (onGutter) {
          const slab = 132 + grit * 22;
          rCol = slab * 0.96;
          gCol = slab * 0.99;
          bCol = slab * 1.02;
        }

        cImg.data[idx] = Math.min(255, Math.max(0, Math.round(rCol)));
        cImg.data[idx + 1] = Math.min(255, Math.max(0, Math.round(gCol)));
        cImg.data[idx + 2] = Math.min(255, Math.max(0, Math.round(bCol)));
        cImg.data[idx + 3] = 255;

        // Subtle mountain-mist damp sheen in drainage gutters (`0.38`) & tire-worn racing line (`0.54`)!
        const rough = Math.round((onGutter ? 0.38 + grit * 0.16 : onYellowLine || onWhiteEdge ? 0.54 : 0.70 + (1 - grit) * 0.18 - wheelWear * 0.16) * 255);
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      } else {
        // VILLAGE: Hand-Painted Untitled-Goose-Game × Studio Ghibli Cotswold Limestone-Gravel Country Lane!
        // ZERO repeating brick-tile grid! Warm compacted honey-cream gravel, subtle sun-worn double cart tracks,
        // scattered organic mossy limestone edge pebbles, and soft wildflower-clover verges!
        const macro = fbmTileable(u, v, 3, 3);
        const midGrain = fbmTileable(u, v, 11, 3);
        const fineGravel = fbmTileable(u, v, 34, 2);
        const microSpeck = hash2(x, y);

        // Organic double cart/wheel tracks gently meandering down the lane
        const sway = Math.sin(v * Math.PI * 2.0) * 0.018 + (macro - 0.5) * 0.03;
        const dTrackL = Math.abs(u - (0.31 + sway));
        const dTrackR = Math.abs(u - (0.69 + sway));
        const wheelTrack = Math.exp(-dTrackL * dTrackL * 78) + Math.exp(-dTrackR * dTrackR * 78);

        // Organic wavy grassy-clover verge along outer 16% of lane (breaks the ruler-straight edge completely!)
        const edgeDist = Math.abs(u - 0.5) * 2.0; // 0 center -> 1 outer edge
        const edgeWave = (fbmTileable(u * 2.0, v * 3.0, 5, 2) - 0.5) * 0.14 + Math.sin(v * Math.PI * 6.0) * 0.035;
        const vergeProx = Math.pow(Math.max(0, edgeDist + edgeWave - 0.72) / 0.28, 1.25);
        const mossPatch = Math.min(1.0, vergeProx * (0.62 + midGrain * 0.65));
        const isPebble = microSpeck > 0.968 ? (microSpeck - 0.968) / 0.032 : 0.0;

        // Soft organic rounded Cotswold stepping flagstones subtly peeking along outer shoulders ONLY (zero grid!)
        const organicFlag = smoothstepVal(0.60, 0.82, fbmTileable(u * 1.4, v * 1.8, 7, 2)) * (0.24 + vergeProx * 0.52);

        // Tactile natural gravel heightfield (subtle pebble relief + gentle depressed wheel ruts)
        const hv = Math.min(
          1.0,
          Math.max(0.06, 0.48 + (macro - 0.5) * 0.15 + (midGrain - 0.5) * 0.20 + (fineGravel - 0.5) * 0.17 - wheelTrack * 0.11 + organicFlag * 0.14 + isPebble * 0.24),
        );
        h[y * S + x] = hv;

        // Rich sun-baked honey-wheat packed-earth & limestone gravel (`#cab28a` center -> `#b3966b` worn tracks -> `#5e9448` clover verges!)
        // Calibrated slightly deeper & warmer so white Goose, crimson apples & crystal-blue water POP dramatically!
        let rCol = 196 + (macro - 0.5) * 20 + (midGrain - 0.5) * 16 + (fineGravel - 0.5) * 12;
        let gCol = 176 + (macro - 0.5) * 17 + (midGrain - 0.5) * 14 + (fineGravel - 0.5) * 10;
        let bCol = 140 + (macro - 0.5) * 13 + (midGrain - 0.5) * 11 + (fineGravel - 0.5) * 9;

        // Slightly deeper warm ochre packed earth in the two subtle cart tracks
        const trackMix = Math.min(0.52, wheelTrack * 0.42);
        rCol = rCol * (1 - trackMix) + 168 * trackMix;
        gCol = gCol * (1 - trackMix) + 144 * trackMix;
        bCol = bCol * (1 - trackMix) + 106 * trackMix;

        // Soft pale limestone sheen on organic embedded stones & tiny sunlit pebbles
        rCol += organicFlag * 15 + isPebble * 24;
        gCol += organicFlag * 14 + isPebble * 21;
        bCol += organicFlag * 10 + isPebble * 16;

        // Lush velvety clover-moss creeping organically across the wavy outer lane edges!
        const mossMix = Math.min(0.88, mossPatch * 0.88);
        rCol = rCol * (1 - mossMix) + 94 * mossMix;
        gCol = gCol * (1 - mossMix) + 144 * mossMix;
        bCol = bCol * (1 - mossMix) + 74 * mossMix;

        // Subtle grounded edge shading
        const edgeAo = 1.0 - vergeProx * 0.08;
        const shade = shoulderDark * edgeAo;
        cImg.data[idx] = Math.min(255, Math.max(0, Math.round(rCol * shade)));
        cImg.data[idx + 1] = Math.min(255, Math.max(0, Math.round(gCol * shade)));
        cImg.data[idx + 2] = Math.min(255, Math.max(0, Math.round(bCol * shade)));
        cImg.data[idx + 3] = 255;

        // Natural tactile roughness: matte sunlit gravel (0.76..0.90), slightly smoother worn limestone stones (0.52)
        const roughVal = 0.86 - wheelTrack * 0.10 - organicFlag * 0.24 - isPebble * 0.16 + (1.0 - fineGravel) * 0.08;
        const rough = Math.round(Math.min(0.96, Math.max(0.46, roughVal)) * 255);
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      }
    }
  }
  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  // Paint crisp scattered fallen leaves on Autumn Farm & cherry petals on Sakura Sky!
  // Paint subtle mossy verge wildflowers & fine gravel pebbles tucked right along Village's outer grassy edge (zero polka-dots!)
  if (themeId === 'village') {
    for (let i = 0; i < 72; i++) {
      const onLeft = i % 2 === 0;
      const edgeFrac = 0.008 + hash2(i, 17.3) * 0.068;
      const px = (onLeft ? edgeFrac : 1 - edgeFrac) * S;
      const py = hash2(i, 43.1) * S;
      if (i % 5 === 0) {
        cctx.fillStyle = i % 10 === 0 ? 'rgba(255, 250, 236, 0.72)' : 'rgba(246, 218, 128, 0.68)';
        // Aspect-compensated petite clover blossom (stays crisp & round on the road UV scale)
        cctx.beginPath();
        cctx.ellipse(px, py, 1.55 + hash2(i, 3.3) * 0.9, 2.6 + hash2(i, 3.3) * 1.3, 0, 0, Math.PI * 2);
        cctx.fill();
      } else {
        cctx.fillStyle = i % 3 === 0 ? 'rgba(136, 122, 98, 0.36)' : 'rgba(174, 158, 130, 0.38)';
        cctx.beginPath();
        cctx.ellipse(px, py, 2.2, 3.2, hash2(i, 9.1) * Math.PI, 0, Math.PI * 2);
        cctx.fill();
      }
    }
  } else if (themeId === 'sakura_sky') {
    for (let i = 0; i < 64; i++) {
      const px = hash2(i, 11) * (S - 24) + 12;
      const py = hash2(i, 29) * (S - 24) + 12;
      cctx.fillStyle = i % 2 === 0 ? '#f495b3' : '#ffdbe7';
      cctx.beginPath();
      cctx.ellipse(px, py, 7, 4, hash2(i, 5) * Math.PI, 0, Math.PI * 2);
      cctx.fill();
    }
  } else if (themeId === 'autumn_farm') {
    for (let i = 0; i < 55; i++) {
      const px = hash2(i, 19) * (S - 24) + 12;
      const py = hash2(i, 41) * (S - 24) + 12;
      cctx.fillStyle = i % 3 === 0 ? '#d85734' : i % 3 === 1 ? '#e89d34' : '#b83f2a';
      cctx.beginPath();
      cctx.ellipse(px, py, 8, 4.5, hash2(i, 7) * Math.PI, 0, Math.PI * 2);
      cctx.fill();
    }
  }

  const normStrength = themeId === 'village' ? 1.75 : themeId === 'seaside_harbor' ? 2.6 : 2.15;
  const nc = heightToNormalCanvas(h, S, normStrength);
  const set: PbrTextureSet = {
    map: makeTex(cc, true, 1, 1, 12),
    normalMap: makeTex(nc, false, 1, 1, 12),
    roughnessMap: makeTex(rc, false, 1, 1, 12),
  };
  biomeRoadCache.set(themeId, set);
  return set;
}

export function getBiomeGroundPbr(themeId: string, groundHex: number): PbrTextureSet {
  const hit = biomeGroundCache.get(themeId);
  if (hit) return hit;

  // ALL grass-covered countryside/mountain biomes use lush velvety moss-clover carpets beneath 3D grass blades
  // (Village: emerald clover, Autumn Farm: warm golden-olive moss, Akina Pass: deep cedar-forest moss) — ZERO bare mud rice-paddy look!
  const isVelvetMeadow = themeId === 'village' || themeId === 'autumn_farm' || themeId === 'akina_pass';
  const isRichSoil = false;
  const S = isVelvetMeadow ? 512 : 256;
  const cc = document.createElement('canvas');
  cc.width = S;
  cc.height = S;
  const cctx = cc.getContext('2d')!;
  const rc = document.createElement('canvas');
  rc.width = S;
  rc.height = S;
  const rctx = rc.getContext('2d')!;
  const h = new Float32Array(S * S);
  const cImg = cctx.createImageData(S, S);
  const rImg = rctx.createImageData(S, S);

  const base = new THREE.Color(groundHex);
  const br = base.r * 255;
  const bg = base.g * 255;
  const bb = base.b * 255;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const idx = (y * S + x) * 4;

      if (isVelvetMeadow) {
        // Lush Ghibli Velvety Moss-Clover Carpet tailored per grass biome beneath swaying 3D grass blades!
        const macro = fbmTileable(u, v, 4, 3);
        const tuft = fbmTileable(u, v, 16, 3);
        const micro = fbmTileable(u, v, 38, 2);
        const hv = Math.min(1.0, macro * 0.35 + tuft * 0.42 + micro * 0.23);
        h[y * S + x] = hv;

        let rM: number;
        let gM: number;
        let bM: number;
        if (themeId === 'autumn_farm') {
          // Warm sun-dappled autumn orchard golden-olive moss carpet (`#7a6b38` -> `#a88e4a`)
          rM = 114 + macro * 42 + tuft * 22 + micro * 10;
          gM = 104 + macro * 34 + tuft * 18 + micro * 8;
          bM = 52 + macro * 14 + tuft * 10 + micro * 6;
        } else if (themeId === 'akina_pass') {
          // Deep Japanese Mt. Haruna cedar-forest moss carpet (`#3c623d` -> `#5a8450`)
          rM = 54 + macro * 26 + tuft * 16 + micro * 8;
          gM = 92 + macro * 32 + tuft * 20 + micro * 10;
          bM = 56 + macro * 16 + tuft * 10 + micro * 6;
        } else {
          // Village: Deep emerald-moss troughs (`#4e8042`) -> warm sunlit clover carpet (`#76aa52`)
          rM = 74 + macro * 32 + tuft * 18 + micro * 8;
          gM = 124 + macro * 34 + tuft * 22 + micro * 10;
          bM = 62 + macro * 14 + tuft * 10 + micro * 6;
        }
        cImg.data[idx] = Math.min(255, Math.round(rM));
        cImg.data[idx + 1] = Math.min(255, Math.round(gM));
        cImg.data[idx + 2] = Math.min(255, Math.round(bM));
        cImg.data[idx + 3] = 255;

        const rough = Math.round((0.82 + (1 - hv) * 0.14) * 255);
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      } else if (isRichSoil) {
        // Authentic Living Dark-Brown Loamy Soil (`泥土`): organic soil clods, fine humus grit, moisture variation!
        const macro = fbmTileable(u, v, 5, 3);
        const clod = fbmTileable(u, v, 14, 3);
        const grit = fbmTileable(u, v, 36, 2);
        const pebbleNoise = hash2(x, y);
        const isPebble = pebbleNoise > 0.992 ? 1.0 : 0.0;
        const hv = Math.min(1.0, macro * 0.36 + clod * 0.42 + grit * 0.22 + isPebble * 0.26);
        h[y * S + x] = hv;

        // Rich warm garden loam (`#5c432c`..`#826142`): unmistakable earthy soil underfoot!
        const warmShift = themeId === 'autumn_farm' ? 1.07 : 1.0;
        const shade = 0.74 + hv * 0.44;
        const rSoil = (112 * warmShift * shade) + isPebble * 44;
        const gSoil = (84 * shade) + isPebble * 38;
        const bSoil = (56 * shade) + isPebble * 28;
        cImg.data[idx] = Math.min(255, Math.max(0, Math.round(rSoil)));
        cImg.data[idx + 1] = Math.min(255, Math.max(0, Math.round(gSoil)));
        cImg.data[idx + 2] = Math.min(255, Math.max(0, Math.round(bSoil)));
        cImg.data[idx + 3] = 255;

        // Tactile matte-damp garden soil roughness (0.78..0.97)
        const rough = Math.round((0.8 + (1 - hv) * 0.17 - isPebble * 0.15) * 255);
        rImg.data[idx] = Math.max(120, rough);
        rImg.data[idx + 1] = Math.max(120, rough);
        rImg.data[idx + 2] = Math.max(120, rough);
        rImg.data[idx + 3] = 255;
      } else {
        const macro = fbmTileable(u, v, 5, 3);
        const blade = fbmTileable(u, v, 24, 3);
        const hv = macro * 0.48 + blade * 0.52;
        h[y * S + x] = hv;

        const vary = 0.86 + hv * 0.26;
        cImg.data[idx] = Math.min(255, Math.round(br * vary));
        cImg.data[idx + 1] = Math.min(255, Math.round(bg * vary));
        cImg.data[idx + 2] = Math.min(255, Math.round(bb * vary));
        cImg.data[idx + 3] = 255;

        const rough =
          themeId === 'seaside_harbor'
            ? 28
            : themeId === 'snow_onsen'
              ? Math.round((0.36 + (1 - hv) * 0.32) * 255)
              : Math.round((0.76 + (1 - hv) * 0.22) * 255);
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      }
    }
  }
  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  // Subtle scattered natural earth humus crumbs OR delicate painted meadow clover/wildflower dots!
  if (isVelvetMeadow) {
    for (let i = 0; i < 240; i++) {
      const gx = hash2(i, 9.1) * S;
      const gy = hash2(i, 31.7) * S;
      const rad = 1.6 + hash2(i, 15.3) * 2.6;
      cctx.fillStyle =
        i % 9 === 0
          ? 'rgba(255, 250, 224, 0.58)'
          : i % 11 === 0
            ? 'rgba(248, 214, 108, 0.52)'
            : i % 2 === 0
              ? 'rgba(62, 106, 52, 0.36)'
              : 'rgba(132, 178, 86, 0.34)';
      cctx.beginPath();
      cctx.arc(gx, gy, rad, 0, Math.PI * 2);
      cctx.fill();
    }
  } else if (isRichSoil) {
    for (let i = 0; i < 360; i++) {
      const gx = hash2(i, 7.3) * S;
      const gy = hash2(i, 29.1) * S;
      const rad = 1.4 + hash2(i, 13.7) * 3.2;
      cctx.fillStyle =
        i % 3 === 0
          ? 'rgba(46, 30, 17, 0.42)'
          : i % 3 === 1
            ? 'rgba(132, 102, 70, 0.32)'
            : 'rgba(72, 52, 32, 0.36)';
      cctx.beginPath();
      cctx.ellipse(gx, gy, rad * 1.25, rad * 0.85, hash2(i, 5.1) * Math.PI, 0, Math.PI * 2);
      cctx.fill();
    }
  }

  const nc = themeId === 'seaside_harbor' ? heightToNormalCanvas(h, S, 3.6) : heightToNormalCanvas(h, S, 2.85);
  const rep = themeId === 'seaside_harbor' ? 28 : isRichSoil ? 58 : 42;
  const set: PbrTextureSet = {
    map: makeTex(cc, true, rep, rep, 12),
    normalMap: makeTex(nc, false, rep, rep, 12),
    roughnessMap: makeTex(rc, false, rep, rep, 12),
  };
  biomeGroundCache.set(themeId, set);
  return set;
}

// ==================== 3. TACTILE ECOLOGICAL TRAIL PBR SETS (REAL DIRT, WET MUD & GLACIAL ICE!) ====================
let cachedDirtTrailSet: PbrTextureSet | null = null;
let cachedMudTrailSet: PbrTextureSet | null = null;
let cachedGlacierIceSet: PbrTextureSet | null = null;

/**
 * 512px 3-Channel Packed-Earth Dirt Trail PBR (`泥土小径`):
 * Real compacted wheel/paw ruts, crumbly dark humus clods, pale Cotswold gravel pebbles,
 * deep embossed normal relief, and matte-vs-damp soil roughness variation (ZERO flat sticker look!).
 */
export function getDirtTrailPbr(): PbrTextureSet {
  if (cachedDirtTrailSet) return cachedDirtTrailSet;
  const S = 512;
  const cc = document.createElement('canvas');
  cc.width = S;
  cc.height = S;
  const cctx = cc.getContext('2d')!;
  const rc = document.createElement('canvas');
  rc.width = S;
  rc.height = S;
  const rctx = rc.getContext('2d')!;
  const h = new Float32Array(S * S);
  const cImg = cctx.createImageData(S, S);
  const rImg = rctx.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const idx = (y * S + x) * 4;

      // Dual subtle winding cart/paw ruts along the trail + raised grassy/crumbly outer shoulders!
      const rutWobble = Math.sin(v * Math.PI * 2) * 0.03;
      const dRutL = Math.abs(u - (0.31 + rutWobble));
      const dRutR = Math.abs(u - (0.69 + rutWobble));
      const rutDepth =
        Math.exp(-dRutL * dRutL * 95) * 0.24 + Math.exp(-dRutR * dRutR * 95) * 0.24;
      const shoulder = Math.pow(Math.abs(u - 0.5) * 2.0, 2.2) * 0.22;

      const macro = fbmTileable(u, v, 5, 3);
      const clod = fbmTileable(u, v, 15, 3);
      const grit = fbmTileable(u, v, 38, 2);
      const hv = Math.min(1, Math.max(0, 0.46 + (macro - 0.5) * 0.42 + (clod - 0.5) * 0.36 + (grit - 0.5) * 0.2 - rutDepth + shoulder));
      h[y * S + x] = hv;

      // Warm rich earthy clay-loam palette: damp dark ruts (`#5e432b`) + warm sun-baked clods (`#a8825a`) + sandy shoulder grit!
      const damp = Math.min(1, rutDepth * 2.8);
      const baseR = 138 * (1 - damp * 0.26) + (hv - 0.45) * 76 + shoulder * 28;
      const baseG = 104 * (1 - damp * 0.28) + (hv - 0.45) * 60 + shoulder * 24;
      const baseB = 72 * (1 - damp * 0.3) + (hv - 0.45) * 42 + shoulder * 16;

      cImg.data[idx] = Math.min(255, Math.max(0, Math.round(baseR)));
      cImg.data[idx + 1] = Math.min(255, Math.max(0, Math.round(baseG)));
      cImg.data[idx + 2] = Math.min(255, Math.max(0, Math.round(baseB)));
      cImg.data[idx + 3] = 255;

      // Damp compacted ruts slightly smoother (0.72), crumbly dry soil ridges matte (0.97)
      const rough = Math.round(Math.min(0.98, Math.max(0.66, 0.92 - damp * 0.2 + (clod - 0.5) * 0.14)) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  // Sculpted embedded Cotswold trail pebbles, dark soil clods & tiny dried twigs baked into BOTH albedo & heightfield!
  for (let i = 0; i < 420; i++) {
    const px = hash2(i, 11.3) * S;
    const py = hash2(i, 37.9) * S;
    const rad = 2.2 + hash2(i, 23.1) * 5.2;
    const isStone = i % 3 === 0;
    const ang = hash2(i, 7.7) * Math.PI;
    cctx.save();
    cctx.translate(px, py);
    cctx.rotate(ang);
    cctx.fillStyle = isStone
      ? i % 6 === 0
        ? 'rgba(196, 184, 162, 0.78)'
        : 'rgba(154, 142, 126, 0.72)'
      : i % 2 === 0
        ? 'rgba(72, 50, 32, 0.56)'
        : 'rgba(116, 86, 56, 0.48)';
    cctx.beginPath();
    cctx.ellipse(0, 0, rad * 1.25, rad * 0.82, 0, 0, Math.PI * 2);
    cctx.fill();
    cctx.restore();

    // Emboss pebble/clod directly into height array for crisp 3D pebble normal highlights!
    const ix0 = Math.floor(px - rad);
    const ix1 = Math.ceil(px + rad);
    const iy0 = Math.floor(py - rad);
    const iy1 = Math.ceil(py + rad);
    for (let yy = iy0; yy <= iy1; yy++) {
      const wy = ((yy % S) + S) % S;
      const dy = (yy - py) / rad;
      for (let xx = ix0; xx <= ix1; xx++) {
        const wx = ((xx % S) + S) % S;
        const dx = (xx - px) / rad;
        const d2 = dx * dx + dy * dy;
        if (d2 < 1.0) {
          const bump = (1.0 - d2) * (isStone ? 0.32 : 0.16);
          h[wy * S + wx] = Math.min(1, h[wy * S + wx] + bump);
        }
      }
    }
  }

  const nc = heightToNormalCanvas(h, S, 4.6);
  cachedDirtTrailSet = {
    map: makeTex(cc, true, 1, 1, 12),
    normalMap: makeTex(nc, false, 1, 1, 12),
    roughnessMap: makeTex(rc, false, 1, 1, 12),
  };
  return cachedDirtTrailSet;
}

/**
 * 512px 3-Channel Glossy Wet Volcanic Mud-Spa PBR (`温泉泥浆`):
 * Thick swirling chocolate clay ridges, glossy wet puddle pools (`roughness 0.16`) contrasting
 * against drier crumbly clay banks (`roughness 0.86`), plus cratered mud-bubble normal relief!
 */
export function getMudTrailPbr(): PbrTextureSet {
  if (cachedMudTrailSet) return cachedMudTrailSet;
  const S = 512;
  const cc = document.createElement('canvas');
  cc.width = S;
  cc.height = S;
  const cctx = cc.getContext('2d')!;
  const rc = document.createElement('canvas');
  rc.width = S;
  rc.height = S;
  const rctx = rc.getContext('2d')!;
  const h = new Float32Array(S * S);
  const cImg = cctx.createImageData(S, S);
  const rImg = rctx.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const idx = (y * S + x) * 4;
      const swirl = fbmTileable(u + Math.sin(v * Math.PI * 2) * 0.08, v, 6, 4);
      const ripples = Math.sin(swirl * 18.0 + u * Math.PI * 6) * 0.5 + 0.5;
      const grit = fbmTileable(u, v, 24, 2);
      const edgeDry = Math.pow(Math.abs(u - 0.5) * 2.0, 2.4);

      const hv = Math.min(1, Math.max(0, swirl * 0.55 + ripples * 0.25 + grit * 0.2 + edgeDry * 0.22));
      h[y * S + x] = hv;

      const wetPool = swirl < 0.52 && edgeDry < 0.45 ? 1.0 : 0.0;
      const baseR = (wetPool ? 82 : 112) + (hv - 0.45) * 52 + edgeDry * 24;
      const baseG = (wetPool ? 56 : 82) + (hv - 0.45) * 40 + edgeDry * 18;
      const baseB = (wetPool ? 38 : 58) + (hv - 0.45) * 28 + edgeDry * 12;

      cImg.data[idx] = Math.min(255, Math.max(0, Math.round(baseR)));
      cImg.data[idx + 1] = Math.min(255, Math.max(0, Math.round(baseG)));
      cImg.data[idx + 2] = Math.min(255, Math.max(0, Math.round(baseB)));
      cImg.data[idx + 3] = 255;

      // Mirror-slick wet mud pools (0.18) vs matte dried mud banks (0.86)!
      const roughVal = wetPool ? 0.18 + ripples * 0.12 : 0.58 + edgeDry * 0.3;
      const rByte = Math.round(Math.min(0.95, Math.max(0.14, roughVal)) * 255);
      rImg.data[idx] = rByte;
      rImg.data[idx + 1] = rByte;
      rImg.data[idx + 2] = rByte;
      rImg.data[idx + 3] = 255;
    }
  }
  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  const nc = heightToNormalCanvas(h, S, 4.4);
  cachedMudTrailSet = {
    map: makeTex(cc, true, 1, 1, 12),
    normalMap: makeTex(nc, false, 1, 1, 12),
    roughnessMap: makeTex(rc, false, 1, 1, 12),
  };
  return cachedMudTrailSet;
}

/**
 * 512px 3-Channel Crystalline Glacier Ice PBR (`极地冰川滑道`):
 * Translucent alpine blue ice veins, sharp frost fracture cracks, skate scrape marks,
 * and glossy blue ice (`roughness 0.14`) framed by powdery white snowbanks (`roughness 0.84`)!
 */
export function getGlacierIcePbr(): PbrTextureSet {
  if (cachedGlacierIceSet) return cachedGlacierIceSet;
  const S = 512;
  const cc = document.createElement('canvas');
  cc.width = S;
  cc.height = S;
  const cctx = cc.getContext('2d')!;
  const rc = document.createElement('canvas');
  rc.width = S;
  rc.height = S;
  const rctx = rc.getContext('2d')!;
  const h = new Float32Array(S * S);
  const cImg = cctx.createImageData(S, S);
  const rImg = rctx.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const idx = (y * S + x) * 4;
      const depthN = fbmTileable(u, v, 5, 3);
      const crystal = fbmTileable(u, v, 14, 3);
      const frost = Math.abs(fbmTileable(u + 0.3, v + 0.1, 10, 3) - 0.5);
      const crack = frost < 0.022 ? 1.0 - frost / 0.022 : 0.0;
      const snowBank = Math.pow(Math.max(0, Math.abs(u - 0.5) * 2.0 - 0.62) / 0.38, 1.4);

      const hv = Math.min(1, Math.max(0, 0.5 + (crystal - 0.5) * 0.25 - crack * 0.22 + snowBank * 0.32));
      h[y * S + x] = hv;

      let r = 132 + depthN * 54 + crack * 92;
      let g = 204 + depthN * 36 + crack * 46;
      let b = 236 + depthN * 18 + crack * 18;
      // Powdery sunlit snow edges!
      r = r * (1 - snowBank) + 242 * snowBank;
      g = g * (1 - snowBank) + 249 * snowBank;
      b = b * (1 - snowBank) + 255 * snowBank;

      cImg.data[idx] = Math.min(255, Math.round(r));
      cImg.data[idx + 1] = Math.min(255, Math.round(g));
      cImg.data[idx + 2] = Math.min(255, Math.round(b));
      cImg.data[idx + 3] = 255;

      const rough = Math.round(Math.min(0.92, 0.14 + crack * 0.42 + snowBank * 0.72) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  const nc = heightToNormalCanvas(h, S, 3.8);
  cachedGlacierIceSet = {
    map: makeTex(cc, true, 1, 1, 12),
    normalMap: makeTex(nc, false, 1, 1, 12),
    roughnessMap: makeTex(rc, false, 1, 1, 12),
  };
  return cachedGlacierIceSet;
}
