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

      const rough = Math.round((0.54 + (1 - hv) * 0.42) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  const nc = heightToNormalCanvas(h, S, 3.4);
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
        // Sparkling Groomed Alpine Snow + Glossy Carved Ski/Sled Ice Tracks!
        const n1 = fbmTileable(u, v, 10, 3);
        const track1 = Math.exp(-Math.pow((u - 0.32) * 14, 2));
        const track2 = Math.exp(-Math.pow((u - 0.68) * 14, 2));
        const iceGroove = Math.max(track1, track2);
        const sparkle = hash2(x, y) > 0.985 ? 1.0 : 0.0;
        const hv = 0.68 + n1 * 0.28 - iceGroove * 0.36;
        h[y * S + x] = hv;

        const rCol = (206 + n1 * 34 - iceGroove * 26 + sparkle * 45) * shoulderDark;
        const gCol = (224 + n1 * 26 - iceGroove * 10 + sparkle * 30) * shoulderDark;
        const bCol = (242 + n1 * 12 + iceGroove * 10 + sparkle * 15) * shoulderDark;
        cImg.data[idx] = Math.min(255, Math.round(rCol));
        cImg.data[idx + 1] = Math.min(255, Math.round(gCol));
        cImg.data[idx + 2] = Math.min(255, Math.round(bCol));
        cImg.data[idx + 3] = 255;

        // Ice tracks & crystals are glossy (low roughness = gleams in golden hour sun!)
        const rough = sparkle > 0.5 ? 25 : Math.round((0.58 - iceGroove * 0.42 + (1 - n1) * 0.25) * 255);
        rImg.data[idx] = Math.max(20, rough);
        rImg.data[idx + 1] = Math.max(20, rough);
        rImg.data[idx + 2] = Math.max(20, rough);
        rImg.data[idx + 3] = 255;
      } else if (themeId === 'sakura_sky') {
        // Polished Beveled Cloud-Marble Tiles + Soft Rose Grout + Crisp Sakura Petals!
        const cols = 10;
        const rows = 5;
        const tx = (u * cols) % 1;
        const ty = (v * rows) % 1;
        const bevel = Math.min(tx, 1 - tx, ty, 1 - ty);
        const grout = bevel < 0.055 ? bevel / 0.055 : 1.0;
        const vein = fbmTileable(u, v, 8, 3);
        const tileId = hash2(Math.floor(u * cols), Math.floor(v * rows));
        const hv = (0.75 + vein * 0.16) * (0.2 + grout * 0.8);
        h[y * S + x] = hv;

        const rCol = (232 + tileId * 16 - (1 - grout) * 44) * shoulderDark;
        const gCol = (214 + tileId * 14 - (1 - grout) * 52) * shoulderDark;
        const bCol = (220 + tileId * 14 - (1 - grout) * 44) * shoulderDark;
        cImg.data[idx] = Math.min(255, Math.round(rCol));
        cImg.data[idx + 1] = Math.min(255, Math.round(gCol));
        cImg.data[idx + 2] = Math.min(255, Math.round(bCol));
        cImg.data[idx + 3] = 255;

        // Smooth polished marble stone tops (`0.26`) vs matte grout (`0.9`)!
        const rough = Math.round((0.26 + (1 - grout) * 0.68 + vein * 0.12) * 255);
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      } else if (themeId === 'desert_canyon') {
        // Sculpted Wind-Rippled Terracotta Sandstone + Canyon Grit!
        const ripple = Math.sin(v * Math.PI * 22 + Math.sin(u * Math.PI * 4) * 1.4 + fbmTileable(u, v, 8, 2) * 2.5) * 0.5 + 0.5;
        const grit = fbmTileable(u, v, 20, 3);
        const hv = ripple * 0.62 + grit * 0.38;
        h[y * S + x] = hv;

        cImg.data[idx] = Math.min(255, Math.round((186 + hv * 48) * shoulderDark));
        cImg.data[idx + 1] = Math.min(255, Math.round((118 + hv * 38) * shoulderDark));
        cImg.data[idx + 2] = Math.min(255, Math.round((72 + hv * 28) * shoulderDark));
        cImg.data[idx + 3] = 255;

        const rough = Math.round((0.68 + (1 - hv) * 0.28) * 255);
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      } else if (themeId === 'autumn_farm') {
        // Rich Harvest Dirt Country Road with Twin Wagon Ruts + Crisp Textured Pebbles!
        const n = fbmTileable(u, v, 14, 3);
        const rut1 = Math.exp(-Math.pow((u - 0.28) * 10, 2));
        const rut2 = Math.exp(-Math.pow((u - 0.72) * 10, 2));
        const rut = Math.max(rut1, rut2);
        const hv = 0.62 + n * 0.38 - rut * 0.32;
        h[y * S + x] = hv;

        cImg.data[idx] = Math.min(255, Math.round((178 + n * 44 - rut * 28) * shoulderDark));
        cImg.data[idx + 1] = Math.min(255, Math.round((134 + n * 34 - rut * 26) * shoulderDark));
        cImg.data[idx + 2] = Math.min(255, Math.round((84 + n * 24 - rut * 22) * shoulderDark));
        cImg.data[idx + 3] = 255;

        const rough = Math.round((0.76 - rut * 0.24 + (1 - n) * 0.2) * 255);
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      } else {
        // VILLAGE: Refined Animal-Crossing × Mario-Kart Sunlit Cotswold Sandstone Pavers!
        // Fine warm-cream interlocking stones with soft sandy-taupe joints (ZERO harsh black grid lines!)
        const rows = 14;
        const cols = 16;
        const warp = (fbmTileable(u, v, 7, 2) - 0.5) * 0.016;
        const wu = (u + warp + 1) % 1;
        const wv = (v + warp * 0.7 + 1) % 1;
        const row = Math.floor(wv * rows);
        const ry = (wv * rows) % 1;
        const rowShift = (row % 2) * 0.5 + (hash2(row, 17) - 0.5) * 0.18;
        const shiftedU = (wu * cols + rowShift + cols) % cols;
        const col = Math.floor(shiftedU);
        const rx = shiftedU % 1;

        const bx = Math.max(0, Math.abs(rx - 0.5) - 0.36);
        const by = Math.max(0, Math.abs(ry - 0.5) - 0.34);
        const cornerDist = Math.hypot(bx, by);
        const bevelWidth = 0.12;
        const stoneMask = cornerDist < bevelWidth ? 1 - Math.pow(cornerDist / bevelWidth, 2.0) : 0.0;

        const grain = fbmTileable(u, v, 18, 3);
        const macroWarm = fbmTileable(u, v, 4, 2);
        const jitter = hash2(col, row);
        // Subtle worn sunlit cream racing tracks along center lanes!
        const laneWear = Math.exp(-Math.pow((Math.abs(u - 0.5) - 0.16) / 0.16, 2)) * 0.06;
        const hv =
          stoneMask > 0.02
            ? Math.min(1, 0.58 + stoneMask * 0.28 + grain * 0.08)
            : 0.36 + grain * 0.05;
        h[y * S + x] = hv;

        // Warm Cotswold honey-limestone pavers with rich sandstone depth (zero blinding white glare!)
        const warmTint = (jitter - 0.5) * 20 + (macroWarm - 0.5) * 14;
        const hueShift = (hash2(col + 19, row + 5) - 0.5) * 10;
        const isStone = stoneMask > 0.04;
        const rBase = isStone ? 204 + warmTint + hueShift + grain * 12 : 164 + grain * 10;
        const gBase = isStone ? 188 + warmTint * 0.88 + grain * 10 : 150 + grain * 9;
        const bBase = isStone ? 158 + warmTint * 0.72 - hueShift * 0.5 + grain * 8 : 126 + grain * 8;
        const shade = shoulderDark * (isStone ? 0.93 + stoneMask * 0.07 + laneWear : 0.88);
        cImg.data[idx] = Math.min(255, Math.max(0, Math.round(rBase * shade)));
        cImg.data[idx + 1] = Math.min(255, Math.max(0, Math.round(gBase * shade)));
        cImg.data[idx + 2] = Math.min(255, Math.max(0, Math.round(bBase * shade)));
        cImg.data[idx + 3] = 255;

        // Tactile matte-satin dressed limestone (`0.64`) vs dry sandy joint (`0.92`) — no mirror glare!
        const rough = Math.round((isStone ? 0.64 + (1 - stoneMask) * 0.22 + (1 - grain) * 0.1 : 0.92) * 255);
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
  if (themeId === 'sakura_sky') {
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

  const normStrength = themeId === 'village' ? 1.55 : themeId === 'seaside_harbor' ? 2.6 : 2.1;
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

  const isLushTurf = themeId === 'village' || themeId === 'autumn_farm';
  const S = isLushTurf ? 512 : 256;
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
  // Slightly deeper living soil-turf base on village/autumn so bright sunlit 3D blades pop with crisp depth!
  const depthScale = isLushTurf ? 0.88 : 1.0;
  const br = base.r * 255 * depthScale;
  const bg = base.g * 255 * depthScale;
  const bb = base.b * 255 * depthScale;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const idx = (y * S + x) * 4;
      const macro = fbmTileable(u, v, 5, 3);
      const blade = fbmTileable(u, v, 24, 3);
      const dapple = fbmTileable(u, v, 10, 2);
      const stripe = isLushTurf ? (Math.floor(u * 4) % 2 === 0 ? 1.035 : 0.965) : 1.0;
      const hv = macro * 0.48 + blade * 0.52;
      h[y * S + x] = hv;

      const vary = (0.86 + hv * 0.26) * stripe;
      const sunWarm = themeId === 'village' ? Math.max(0, dapple - 0.54) * 32 : 0;
      cImg.data[idx] = Math.min(255, Math.round(br * vary + sunWarm * 1.05));
      cImg.data[idx + 1] = Math.min(255, Math.round(bg * vary + sunWarm * 0.92));
      cImg.data[idx + 2] = Math.min(255, Math.round(bb * vary - sunWarm * 0.25));
      cImg.data[idx + 3] = 255;

      const rough =
        themeId === 'seaside_harbor'
          ? 28
          : themeId === 'snow_onsen'
            ? Math.round((0.36 + (1 - hv) * 0.32) * 255)
            : Math.round((0.72 + (1 - hv) * 0.24) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  // Dense 3-layer hand-painted blade-by-blade turf micro-strokes (shadow roots -> mid blades -> sunlit tips!)
  if (isLushTurf) {
    const bladeCount = 1100;
    for (let i = 0; i < bladeCount; i++) {
      const layer = i / bladeCount;
      const gx = hash2(i, 3.1) * S;
      const gy = hash2(i, 17.7) * S;
      const len = 8 + hash2(i, 9.4) * 14;
      const lean = (hash2(i, 23.1) - 0.32) * 9;
      if (themeId === 'village') {
        cctx.strokeStyle =
          layer < 0.34
            ? 'rgba(34, 68, 28, 0.55)'
            : layer < 0.72
              ? 'rgba(84, 146, 56, 0.52)'
              : 'rgba(176, 224, 96, 0.56)';
      } else {
        cctx.strokeStyle =
          layer < 0.34
            ? 'rgba(92, 54, 24, 0.52)'
            : layer < 0.72
              ? 'rgba(168, 114, 44, 0.5)'
              : 'rgba(236, 184, 78, 0.54)';
      }
      cctx.lineWidth = 1.6 + (1 - layer) * 1.1;
      cctx.lineCap = 'round';
      // Tile-wrapped drawing so 512px turf has ZERO seams!
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const px = gx + ox * S;
          const py = gy + oy * S;
          if (px < -24 || px > S + 24 || py < -24 || py > S + 24) continue;
          cctx.beginPath();
          cctx.moveTo(px, py);
          cctx.quadraticCurveTo(px + lean * 0.45, py - len * 0.55, px + lean, py - len);
          cctx.stroke();
        }
      }
    }
    if (themeId === 'village') {
      for (let f = 0; f < 34; f++) {
        const fx = hash2(f, 71.3) * S;
        const fy = hash2(f, 89.1) * S;
        cctx.fillStyle = f % 3 === 0 ? 'rgba(255, 244, 162, 0.82)' : 'rgba(255, 253, 242, 0.75)';
        cctx.beginPath();
        cctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
        cctx.fill();
      }
    }
  }

  const nc = themeId === 'seaside_harbor' ? heightToNormalCanvas(h, S, 3.6) : heightToNormalCanvas(h, S, 3.2);
  const rep = themeId === 'seaside_harbor' ? 28 : isLushTurf ? 52 : 42;
  const set: PbrTextureSet = {
    map: makeTex(cc, true, rep, rep, 12),
    normalMap: makeTex(nc, false, rep, rep, 12),
    roughnessMap: makeTex(rc, false, rep, rep, 12),
  };
  biomeGroundCache.set(themeId, set);
  return set;
}
