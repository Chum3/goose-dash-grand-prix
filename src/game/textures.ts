import * as THREE from 'three';

/**
 * Bright, Crisp, Pixar / Nintendo-Inspired Procedural Canvas Texture Library
 * Warm sunset resort travertine marble, honey-oak herringbone parquet, coral-gold rugs,
 * vibrant kitchen checkerboard, spa mosaic tiles, shimmering caustic pool, and ultra-expressive cartoon faces!
 */

export type FaceMood =
  | 'calm'
  | 'suspicious'
  | 'panic'
  | 'blinded'
  | 'crying'
  | 'smug'
  | 'blink'
  | 'spicy'
  | 'disco';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function toTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Bright honey-oak warm resort hardwood floor (glistening golden sheen!)
 */
export function getWoodFloorTextures(waxed: boolean): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const key = `bright_wood_${waxed ? 'waxed' : 'normal'}`;
  const rKey = `${key}_r`;
  if (textureCache.has(key) && textureCache.has(rKey)) {
    return { map: textureCache.get(key)!, roughnessMap: textureCache.get(rKey)! };
  }

  const [c, ctx] = makeCanvas(512, 512);
  const [rc, rctx] = makeCanvas(512, 512);

  ctx.fillStyle = waxed ? '#f2c997' : '#e5b985';
  ctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = waxed ? '#202020' : '#8a8a8a';
  rctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 2;
  const pw = 512 / cols;
  const ph = 512 / rows;

  for (let row = 0; row < rows; row++) {
    const offset = (row % 2) * (pw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * pw + offset;
      const y = row * ph;
      const shade = ((row * 5 + col * 11) % 5) * 5 - 10;
      const r = Math.min(255, Math.max(0, (waxed ? 240 : 228) + shade));
      const g = Math.min(255, Math.max(0, (waxed ? 196 : 182) + shade * 0.85));
      const b = Math.min(255, Math.max(0, (waxed ? 142 : 128) + shade * 0.65));

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + 1, y + 1, pw - 2, ph - 2);

      // Soft warm woodgrain
      ctx.strokeStyle = 'rgba(160, 102, 48, 0.14)';
      ctx.lineWidth = 1.4;
      for (let gLine = 0; gLine < 4; gLine++) {
        const gy = y + 10 + gLine * 14;
        ctx.beginPath();
        ctx.moveTo(x + 2, gy);
        ctx.bezierCurveTo(x + pw * 0.35, gy + 3, x + pw * 0.65, gy - 3, x + pw - 2, gy);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(135, 86, 42, 0.28)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, y, pw, ph);

      const rv = waxed ? 24 + ((row + col) % 3) * 8 : 135 + ((row + col) % 3) * 14;
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x + 2, y + 2, pw - 4, ph - 4);
    }
  }

  const map = toTexture(c, 8, 6, true);
  const roughnessMap = toTexture(rc, 8, 6, false);
  textureCache.set(key, map);
  textureCache.set(rKey, roughnessMap);
  return { map, roughnessMap };
}

/**
 * Bright luxury hotel corridor carpet (Grand Budapest Hotel coral-ruby & champagne gold!)
 */
export function getCorridorCarpetTexture(): THREE.CanvasTexture {
  const key = 'bright_corridor_carpet';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#a4243b';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#f4d35e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 12);
  ctx.lineTo(244, 128);
  ctx.lineTo(128, 244);
  ctx.lineTo(12, 128);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = '#ee964b';
  ctx.beginPath();
  ctx.arc(128, 128, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(128, 128, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = toTexture(c, 2.5, 11, true);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Crisp retro-luxury kitchen & spa marble checkerboard tile!
 */
export function getMarbleTileTexture(theme: 'kitchen' | 'spa'): THREE.CanvasTexture {
  const key = `tile_${theme}`;
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(256, 256);
  const c1 = theme === 'kitchen' ? '#f7ecd5' : '#d6f5f9';
  const c2 = theme === 'kitchen' ? '#eab66e' : '#7dd3e8';
  const step = 64;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      ctx.fillStyle = ((x + y) / step) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x, y, step, step);
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.14)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, step, step);
    }
  }
  const tex = toTexture(c, 4, 4, true);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Bright creamy boutique wallpaper + soft mint/gold wainscoting trim (NEVER dark/muddy!)
 */
export function getWallpaperTexture(corridor = false): THREE.CanvasTexture {
  const key = corridor ? 'bright_wall_corridor' : 'bright_wall_suite';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = corridor ? '#fce7f3' : '#fff8ed';
  ctx.fillRect(0, 0, 256, 172);

  ctx.fillStyle = corridor ? 'rgba(244, 114, 182, 0.16)' : 'rgba(245, 158, 11, 0.14)';
  for (let x = 0; x < 256; x += 28) {
    ctx.fillRect(x, 0, 12, 172);
  }

  // Crisp gold chair rail
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 170, 256, 7);

  // Bright coastal teal or warm cream wainscoting panels
  ctx.fillStyle = corridor ? '#be185d' : '#115e59';
  ctx.fillRect(0, 177, 256, 71);
  ctx.strokeStyle = corridor ? '#f9a8d4' : '#5eead4';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 188, 104, 48);
  ctx.strokeRect(138, 188, 104, 48);

  // Clean ivory baseboard
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(0, 246, 256, 10);

  const tex = toTexture(c, 3.5, 1.0, true);
  textureCache.set(key, tex);
  return tex;
}

export function getRugTexture(theme: 'teal' | 'crimson' | 'coral'): THREE.CanvasTexture {
  const key = `bright_rug_${theme}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(512, 512);
  const bg = theme === 'teal' ? '#0d9488' : theme === 'coral' ? '#fb7185' : '#e11d48';
  const accent = theme === 'teal' ? '#5eead4' : '#fde047';
  const gold = '#fef08a';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = gold;
  ctx.lineWidth = 16;
  ctx.strokeRect(22, 22, 468, 468);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  ctx.strokeRect(46, 46, 420, 420);

  ctx.save();
  ctx.translate(256, 256);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, -112);
  ctx.lineTo(96, 0);
  ctx.lineTo(0, 112);
  ctx.lineTo(-96, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = toTexture(c, 1, 1, true);
  textureCache.set(key, tex);
  return tex;
}

export function getPoolDeckTexture(waxed: boolean): THREE.CanvasTexture {
  const key = `bright_deck_${waxed ? 'wax' : 'std'}`;
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = waxed ? '#f5deb3' : '#e8cda0';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    ctx.fillStyle = y % 128 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(180,120,60,0.08)';
    ctx.fillRect(0, y, 512, 61);
    ctx.fillStyle = 'rgba(140, 90, 45, 0.25)';
    ctx.fillRect(0, y + 61, 512, 3);
  }
  const tex = toTexture(c, 5, 3, true);
  textureCache.set(key, tex);
  return tex;
}

export function getPoolWaterTexture(): THREE.CanvasTexture {
  const key = 'bright_pool_water';
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#06b6d4');
  g.addColorStop(0.5, '#22d3ee');
  g.addColorStop(1, '#38bdf8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 26; i++) {
    const cx = (i * 97) % 512;
    const cy = (i * 139) % 512;
    const r = 24 + (i % 5) * 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.4, r * 0.8, (i % 4) * 0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = toTexture(c, 2.5, 2.0, true);
  textureCache.set(key, tex);
  return tex;
}

export type SignTextureKind =
  | 'room808'
  | 'exit'
  | 'painting_banana'
  | 'painting_cat'
  | 'tv_gossip'
  | 'tv_scandal'
  | 'monitor_code'
  | 'pool_neon'
  | 'receipt'
  | 'top_secret'
  | 'photo_heart';

export function getSignTexture(kind: SignTextureKind): THREE.CanvasTexture {
  const key = `sign_v2_${kind}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(512, 256);

  if (kind === 'room808') {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(0.5, '#fef08a');
    grad.addColorStop(1, '#d97706');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 14;
    ctx.strokeRect(12, 12, 488, 232);
    ctx.fillStyle = '#451a03';
    ctx.font = '900 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ROYAL PENTHOUSE', 256, 76);
    ctx.font = '900 132px serif';
    ctx.fillText('808', 256, 206);
  } else if (kind === 'exit') {
    ctx.fillStyle = '#059669';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#a7f3d0';
    ctx.lineWidth = 14;
    ctx.strokeRect(12, 12, 488, 232);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 88px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT 撤离', 256, 134);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('◀ 电梯逃生 · 交片结算', 256, 206);
  } else if (kind === 'pool_neon') {
    ctx.fillStyle = '#4c1d95';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, 484, 228);
    ctx.fillStyle = '#67e8f9';
    ctx.font = '900 72px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SUNSET BAR', 256, 118);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 48px sans-serif';
    ctx.fillText('★ 顶层派对 ★', 256, 194);
  } else if (kind === 'painting_banana') {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 0, 512, 256);
    ctx.lineWidth = 34;
    ctx.strokeStyle = '#fde047';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(256, 150, 74, 0.25 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.save();
    ctx.translate(256, 132);
    ctx.rotate(-0.45);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(-95, -20, 190, 40);
    ctx.restore();
  } else if (kind === 'painting_cat') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#fb7185');
    g.addColorStop(1, '#f59e0b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(256, 120, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.arc(256, 150, 44, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'tv_gossip' || kind === 'tv_scandal') {
    ctx.fillStyle = kind === 'tv_scandal' ? '#dc2626' : '#4f46e5';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(kind === 'tv_scandal' ? '⚡ 顶流素颜黑历史!!' : '● 808 房绯闻直播中', 256, 118);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 186, 512, 70);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(kind === 'tv_scandal' ? '全网围观！快把电视关掉！！' : '按 E 播放黑历史把顶流气出来！', 256, 230);
  } else if (kind === 'monitor_code') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('>> VIP_SCANDAL_DB v8.08', 24, 52);
    ctx.fillStyle = '#4ade80';
    ctx.fillText('STATUS: TOP SECRET LEAK', 24, 102);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('ALERT: PAPARAZZI DETECTED!', 24, 152);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('0x808F -> PRANK_READY=TRUE', 24, 204);
  } else if (kind === 'receipt') {
    ctx.fillStyle = '#fff1f2';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#e11d48';
    ctx.font = '900 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('秘密生日惊喜订金单', 256, 74);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('808 豪华套房 · 定制蛋糕 ¥2,888', 256, 140);
    ctx.fillText('备注：千万保密，给TA一个惊喜！', 256, 192);
  } else if (kind === 'top_secret') {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 10;
    ctx.strokeRect(52, 52, 408, 152);
    ctx.fillStyle = '#991b1b';
    ctx.font = '900 66px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TOP SECRET', 256, 150);
  } else {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#f43f5e';
    ctx.font = '900 120px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♥ 808 ♥', 256, 168);
  }

  const tex = toTexture(c, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Gorgeous Sunset Golden-Hour Sky Dome Texture!
 */
export function getSunsetSkyTexture(blackout: boolean): THREE.CanvasTexture {
  const key = `sky_v2_${blackout ? 'night' : 'sunset'}`;
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(1024, 512);

  // Upper Hemisphere (Sky: y = 0..256)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 260);
  if (blackout) {
    skyGrad.addColorStop(0, '#090d1f');
    skyGrad.addColorStop(0.6, '#172554');
    skyGrad.addColorStop(1, '#312e81');
  } else {
    skyGrad.addColorStop(0, '#2563eb');
    skyGrad.addColorStop(0.38, '#7c3aed');
    skyGrad.addColorStop(0.72, '#f472b6');
    skyGrad.addColorStop(1, '#fdba74');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 1024, 260);

  // Glowing golden sunset sun near horizon
  ctx.fillStyle = blackout ? '#e0f2fe' : '#fef3c7';
  ctx.beginPath();
  ctx.arc(720, blackout ? 110 : 210, blackout ? 24 : 38, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy stylized sunset clouds in upper sky
  ctx.fillStyle = blackout ? 'rgba(148, 163, 184, 0.14)' : 'rgba(255, 237, 213, 0.36)';
  [
    [180, 120, 88, 20],
    [450, 95, 110, 22],
    [840, 130, 95, 20],
    [610, 160, 74, 16],
  ].forEach(([cx, cy, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Delicate distant coastal resort skyline strictly along the horizon equator (y = 225..262)
  ctx.fillStyle = blackout ? '#0f172a' : 'rgba(88, 28, 135, 0.45)';
  for (let x = 0; x < 1024; x += 28) {
    const bh = 8 + ((x * 23) % 26);
    ctx.fillRect(x, 260 - bh, 22, bh);
  }

  // Lower Hemisphere (y = 260..512): Serene Resort Twilight Ocean Bay & Golden Sun Shimmer!
  const seaGrad = ctx.createLinearGradient(0, 260, 0, 512);
  if (blackout) {
    seaGrad.addColorStop(0, '#1e293b');
    seaGrad.addColorStop(0.4, '#0f172a');
    seaGrad.addColorStop(1, '#020617');
  } else {
    seaGrad.addColorStop(0, '#fb923c');
    seaGrad.addColorStop(0.18, '#6366f1');
    seaGrad.addColorStop(0.55, '#0e7490');
    seaGrad.addColorStop(1, '#164e63');
  }
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 260, 1024, 252);

  // Subtle glistening horizontal ocean wave sparkles
  ctx.fillStyle = blackout ? 'rgba(148, 163, 184, 0.12)' : 'rgba(254, 240, 138, 0.22)';
  for (let i = 0; i < 64; i++) {
    const wx = (i * 157) % 980;
    const wy = 274 + ((i * 53) % 210);
    const ww = 22 + (i % 5) * 14;
    ctx.fillRect(wx, wy, ww, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Super-Expressive Chunky Cartoon Face Textures (including Spicy Red Face & Disco Star Eyes!)
 */
export function getFaceTexture(mood: FaceMood, hasShades = false): THREE.CanvasTexture {
  const key = `face_v2_${mood}_${hasShades ? 'shades' : 'plain'}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  if (mood === 'spicy') {
    // Bright flushed chili red cheeks & forehead!
    ctx.fillStyle = 'rgba(239, 68, 68, 0.55)';
    ctx.fillRect(0, 0, 256, 256);
  }

  // Cute rosy cheeks
  ctx.fillStyle = 'rgba(251, 113, 133, 0.52)';
  ctx.beginPath();
  ctx.ellipse(56, 152, 24, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(200, 152, 24, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawNormalEyes = (squint = false, happy = false) => {
    [82, 174].forEach((ex) => {
      if (happy) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, 122, 22, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, 116, 26, squint ? 15 : 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex + (squint ? 5 : 0), 118, squint ? 10 : 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 6, 108, 6, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  if (mood === 'blink') {
    drawNormalEyes(false, true);
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 166, 18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (mood === 'calm' || mood === 'smug') {
    if (hasShades && mood === 'smug') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(38, 90, 82, 46);
      ctx.fillRect(136, 90, 82, 46);
      ctx.fillRect(118, 104, 20, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(50, 96, 22, 11);
      ctx.fillRect(148, 96, 22, 11);
    } else {
      drawNormalEyes(false, false);
    }
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(54, 78);
    ctx.lineTo(106, mood === 'smug' ? 74 : 80);
    ctx.moveTo(150, mood === 'smug' ? 74 : 80);
    ctx.lineTo(202, 78);
    ctx.stroke();
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 162, 22, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (mood === 'disco') {
    // Hilarious sparkling star-eyes + giant party grin!
    [82, 174].forEach((ex) => {
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 64px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', ex, 134);
    });
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(128, 168, 30, 0, Math.PI);
    ctx.fill();
  } else if (mood === 'suspicious') {
    drawNormalEyes(true, false);
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(54, 84);
    ctx.lineTo(108, 96);
    ctx.moveTo(148, 88);
    ctx.lineTo(202, 72);
    ctx.stroke();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(102, 174);
    ctx.lineTo(154, 168);
    ctx.stroke();
  } else if (mood === 'panic' || mood === 'spicy') {
    [80, 176].forEach((ex) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, 114, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex, 116, 8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = mood === 'spicy' ? '#f97316' : '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(128, 184, 30, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(106, 154, 44, 12);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(222, 60);
    ctx.quadraticCurveTo(238, 92, 222, 104);
    ctx.quadraticCurveTo(206, 92, 222, 60);
    ctx.fill();
  } else if (mood === 'blinded') {
    [82, 174].forEach((ex) => {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 7;
      ctx.beginPath();
      for (let t = 0; t < Math.PI * 5; t += 0.25) {
        const r = t * 1.75;
        const px = ex + Math.cos(t) * r;
        const py = 114 + Math.sin(t) * r;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(90, 178);
    ctx.bezierCurveTo(108, 162, 120, 194, 136, 178);
    ctx.bezierCurveTo(148, 164, 160, 188, 170, 176);
    ctx.stroke();
  } else if (mood === 'crying') {
    [80, 176].forEach((ex) => {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ex - 15, 122, 30, 120);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(ex - 25, 118);
      ctx.lineTo(ex + 25, 118);
      ctx.stroke();
    });
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.ellipse(128, 186, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}
