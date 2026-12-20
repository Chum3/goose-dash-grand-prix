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

// ==================== 1. ANIMAL FUR / FEATHER / WOOL / FABRIC PBR NORMAL MAPS ====================
let cachedFurNormal: THREE.CanvasTexture | null = null;
let cachedWoolNormal: THREE.CanvasTexture | null = null;
let cachedKnitNormal: THREE.CanvasTexture | null = null;
let cachedWoodSet: PbrTextureSet | null = null;
let cachedShingleSet: PbrTextureSet | null = null;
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
      // Anisotropic fine fur strands running vertically + gentle plush undulation
      const strand = fbmTileable(u * 2.5, v * 0.55, 16, 3);
      const puff = fbmTileable(u, v, 8, 2);
      h[y * S + x] = strand * 0.65 + puff * 0.35;
    }
  }
  const nc = heightToNormalCanvas(h, S, 1.45);
  cachedFurNormal = makeTex(nc, false, 3, 3, 4);
  return cachedFurNormal;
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

/** Sculpted Terracotta Cottage Roof Shingles PBR set! */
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
      const row = Math.floor((y / S) * rows);
      const ry = ((y / S) * rows) % 1;
      const rx = (((x / S) * cols) + (row % 2) * 0.5) % 1;
      const arch = Math.sin(rx * Math.PI);
      const edgeGap = rx < 0.06 || rx > 0.94 || ry < 0.09 ? 0.1 : 1.0;
      const slope = (1 - ry) * 0.72 + arch * 0.28;
      const hv = slope * edgeGap;
      h[y * S + x] = hv;

      const tileTint = hash2(Math.floor((x / S) * cols + (row % 2) * 0.5), row) * 24 - 12;
      const idx = (y * S + x) * 4;
      cImg.data[idx] = Math.min(255, Math.max(0, Math.round(176 + hv * 42 + tileTint)));
      cImg.data[idx + 1] = Math.min(255, Math.max(0, Math.round(78 + hv * 32 + tileTint * 0.5)));
      cImg.data[idx + 2] = Math.min(255, Math.max(0, Math.round(54 + hv * 22 + tileTint * 0.3)));
      cImg.data[idx + 3] = 255;

      const rough = Math.round((0.52 + (1 - hv) * 0.42) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  const nc = heightToNormalCanvas(h, S, 3.8);
  cachedShingleSet = {
    map: makeTex(cc, true, 3, 2, 8),
    normalMap: makeTex(nc, false, 3, 2, 8),
    roughnessMap: makeTex(rc, false, 3, 2, 8),
  };
  return cachedShingleSet;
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

        // Luminous warm honey-sandstone & cream limestone tones with soft warm mortar!
        const warmTint = (jitter - 0.5) * 18 + (macroWarm - 0.5) * 14;
        const hueShift = (hash2(col + 19, row + 5) - 0.5) * 10;
        const isStone = stoneMask > 0.04;
        const rBase = isStone ? 228 + warmTint + hueShift + grain * 10 : 196 + grain * 10;
        const gBase = isStone ? 214 + warmTint * 0.88 + grain * 9 : 182 + grain * 9;
        const bBase = isStone ? 186 + warmTint * 0.72 - hueShift * 0.5 + grain * 8 : 156 + grain * 8;
        const shade = shoulderDark * (isStone ? 0.94 + stoneMask * 0.06 + laneWear : 0.9);
        cImg.data[idx] = Math.min(255, Math.max(0, Math.round(rBase * shade)));
        cImg.data[idx + 1] = Math.min(255, Math.max(0, Math.round(gBase * shade)));
        cImg.data[idx + 2] = Math.min(255, Math.max(0, Math.round(bBase * shade)));
        cImg.data[idx + 3] = 255;

        // Silky sunlit limestone satin (`0.48`) vs matte warm sandy joint (`0.88`)
        const rough = Math.round((isStone ? 0.48 + (1 - stoneMask) * 0.24 + (1 - grain) * 0.12 : 0.88) * 255);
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

  const base = new THREE.Color(groundHex);
  const br = base.r * 255;
  const bg = base.g * 255;
  const bb = base.b * 255;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const idx = (y * S + x) * 4;
      const macro = fbmTileable(u, v, 5, 3);
      const blade = fbmTileable(u, v, 20, 2);
      const dapple = fbmTileable(u, v, 10, 2);
      const stripe = themeId === 'village' || themeId === 'autumn_farm' ? (Math.floor(u * 4) % 2 === 0 ? 1.03 : 0.97) : 1.0;
      const hv = macro * 0.58 + blade * 0.42;
      h[y * S + x] = hv;

      // Studio Ghibli sunlit buttercup-sage meadow variation (gentle warm highlights instead of harsh dark noise!)
      const vary = (0.89 + hv * 0.22) * stripe;
      const sunWarm = themeId === 'village' ? Math.max(0, dapple - 0.56) * 34 : 0;
      cImg.data[idx] = Math.min(255, Math.round(br * vary + sunWarm * 1.1));
      cImg.data[idx + 1] = Math.min(255, Math.round(bg * vary + sunWarm * 0.9));
      cImg.data[idx + 2] = Math.min(255, Math.round(bb * vary - sunWarm * 0.2));
      cImg.data[idx + 3] = 255;

      const rough =
        themeId === 'seaside_harbor'
          ? 28
          : themeId === 'snow_onsen'
            ? Math.round((0.36 + (1 - hv) * 0.32) * 255)
            : Math.round((0.78 + (1 - hv) * 0.2) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  const nc = themeId === 'seaside_harbor' ? heightToNormalCanvas(h, S, 3.6) : heightToNormalCanvas(h, S, 2.4);
  const rep = themeId === 'seaside_harbor' ? 28 : 42;
  const set: PbrTextureSet = {
    map: makeTex(cc, true, rep, rep, 8),
    normalMap: makeTex(nc, false, rep, rep, 8),
    roughnessMap: makeTex(rc, false, rep, rep, 8),
  };
  biomeGroundCache.set(themeId, set);
  return set;
}
