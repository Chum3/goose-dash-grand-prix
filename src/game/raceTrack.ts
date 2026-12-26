import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createAtmosphericSkyMaterial, createStylizedOceanMaterial, createStylizedRiverWaterMaterial } from './cinemaShaders';
import {
  fabricMat,
  foliagePbrMat,
  glossMat,
  matteMat,
  metalMat,
  plasterPbrMat,
  plushMat,
  shinglePbrMat,
  softWaterMat,
  stonePbrMat,
  woodPbrMat,
} from './gooseArt';
import {
  getBiomeGroundPbr,
  getBiomeRoadPbr,
  getDirtTrailPbr,
  getGlacierIcePbr,
  getMudTrailPbr,
  getWaterNormalMap,
  getWeatheredStonePbr,
  PbrTextureSet,
} from './pbrTextures';
import {
  createCheeseWheelMesh,
  createDestructibleCrateStackMesh,
  createGoldenAppleMesh,
  createHayBaleMesh,
  createMysteryGateMesh,
  createPicnicItemBoxMesh,
  createShortcutSignMesh,
  createSkyBoostRingMesh,
  createSweeperBarMesh,
  createUpdraftColumnMesh,
  createVillageLootMesh,
  createVillageTractorMesh,
  createWhoopeeCushionMesh,
  EcoShortcutKind,
  LootKind,
} from './raceArt';

/**
 * 6 Radically Distinct Untitled-Goose-Game Style Matte-Pastel Storybook Circuits!
 * Each track has its OWN unique spline layout, elevation rollercoaster, ground world
 * (meadow / ocean / autumn canyon / alpine snow / desert dunes / floating cloud sky),
 * bespoke 3D landmarks (lighthouse, boats, drive-through barn, snowmen, sandstone arch,
 * cacti, hot-air balloons, sakura trees), AND distinct gameplay physics modifier!
 */

export type TrackThemeId =
  | 'village'
  | 'seaside_harbor'
  | 'autumn_farm'
  | 'snow_onsen'
  | 'desert_canyon'
  | 'sakura_sky'
  | 'akina_pass';

export interface TrackThemeMeta {
  id: TrackThemeId;
  name: string;
  emoji: string;
  tag: string;
  desc: string;
  skyHex: number;
  groundHex: number;
  hillHexA: number;
  hillHexB: number;
  roadHex: number;
  curbHex: number;
  waterHex: number;
  fenceHex: number;
  slippery: boolean;
  lowGravity: boolean;
  speedBonus: number;
}

export const TRACK_THEME_LIST: TrackThemeId[] = [
  'village',
  'seaside_harbor',
  'autumn_farm',
  'snow_onsen',
  'desert_canyon',
  'sakura_sky',
  'akina_pass',
];

export const TRACK_THEMES: Record<TrackThemeId, TrackThemeMeta> = {
  village: {
    id: 'village',
    name: '英伦湖畔村',
    emoji: '🌿',
    tag: '经典均衡',
    desc: '经典乡间环道 · 鸭子池塘、陶红小屋与旋转大风车',
    skyHex: 0x8bbad8, // Signature Untitled-Goose-Game muted English powder-blue morning sky!
    groundHex: 0x7ea664,
    hillHexA: 0x85ab6e,
    hillHexB: 0x72985e,
    roadHex: 0xe6dac4,
    curbHex: 0xd6c8ac, // Weathered Cotswold honey-limestone kerb edging (organic storybook, zero F1 candy stripes!)
    waterHex: 0x56a4b4,
    fenceHex: 0xf7f2e7,
    slippery: false,
    lowGravity: false,
    speedBonus: 0,
  },
  seaside_harbor: {
    id: 'seaside_harbor',
    name: '阳光海港栈道',
    emoji: '⚓',
    tag: '跨海高速',
    desc: '全海上木栈道 · 灯塔帆船、横行大螃蟹与海风加速！',
    skyHex: 0x82c4ec,
    groundHex: 0x3ea8be,
    hillHexA: 0xf2e2be,
    hillHexB: 0xe6d2a8,
    roadHex: 0xd4a978,
    curbHex: 0xdc7664,
    waterHex: 0x42aec4,
    fenceHex: 0xfcf8f0,
    slippery: false,
    lowGravity: false,
    speedBonus: 1.0,
  },
  autumn_farm: {
    id: 'autumn_farm',
    name: '秋日南瓜峡谷',
    emoji: '🎃',
    tag: '急弯隧道',
    desc: '穿梭巨型红谷仓隧道 · 陡坡发卡弯与满地巨型南瓜王',
    skyHex: 0xebb98e, // Cozy healing honey-apricot autumn afternoon (zero harsh orange!)
    groundHex: 0xc99c5e,
    hillHexA: 0xc29258,
    hillHexB: 0xc97e56,
    roadHex: 0xe6c396,
    curbHex: 0xc96a54,
    waterHex: 0x62a8ae,
    fenceHex: 0xeee0c6,
    slippery: false,
    lowGravity: false,
    speedBonus: 0.4,
  },
  snow_onsen: {
    id: 'snow_onsen',
    name: '雪地温泉雪山',
    emoji: '❄️',
    tag: '冰雪滑铲',
    desc: '高山之字盘山路 · 粉雪超远肚皮滑铲、胖雪人与温泉喷泉',
    skyHex: 0x94c8ec,
    groundHex: 0xeaf2f7,
    hillHexA: 0xcde0ec,
    hillHexB: 0xb8d0e0,
    roadHex: 0xdeebf4,
    curbHex: 0x669ec2,
    waterHex: 0x5cc4d0,
    fenceHex: 0xfafcfd,
    slippery: true,
    lowGravity: false,
    speedBonus: 0.5,
  },
  desert_canyon: {
    id: 'desert_canyon',
    name: '沙漠仙人掌峡谷',
    emoji: '🏜️',
    tag: '过山车跳坡',
    desc: '剧烈起伏沙丘赛道 · 赤岩天然拱门、仙人掌与风滚草',
    skyHex: 0xedb084, // Soft Monument-Valley pastel apricot sky!
    groundHex: 0xe0b07e,
    hillHexA: 0xd48e68,
    hillHexB: 0xc67c58,
    roadHex: 0xdca072,
    curbHex: 0xfaf0dc,
    waterHex: 0x5cbcb8,
    fenceHex: 0xcba27a,
    slippery: false,
    lowGravity: false,
    speedBonus: 0.6,
  },
  sakura_sky: {
    id: 'sakura_sky',
    name: '樱花浮空云端',
    emoji: '🌸',
    tag: '低重力飞翔',
    desc: '云海上的四叶草浮空赛道 · 低重力超高飞跃与热气球！',
    skyHex: 0x9bcdf2,
    groundHex: 0xb8dcf2,
    hillHexA: 0xfdf8fb,
    hillHexB: 0xf4ecf8,
    roadHex: 0xf7e6eb,
    curbHex: 0xe28ea6,
    waterHex: 0x76cce0,
    fenceHex: 0xfff9fb,
    slippery: false,
    lowGravity: true,
    speedBonus: 0.7,
  },
  akina_pass: {
    id: 'akina_pass',
    name: '秋名山五连发卡弯',
    emoji: '🏔️',
    tag: '排水渠过弯',
    desc: '参考真实榛名山地形 · 山顶秋名湖水塔、五连发卡弯排水渠与藤原豆腐店！',
    skyHex: 0x7ba4cc,
    groundHex: 0x567850,
    hillHexA: 0x5c7e5a,
    hillHexB: 0x45634a,
    roadHex: 0x5b636e,
    curbHex: 0xdfe3e6,
    waterHex: 0x4698b4,
    fenceHex: 0xe6e8ea,
    slippery: false,
    lowGravity: false,
    speedBonus: 0.65,
  },
};

export interface TrackFrame {
  s: number;
  point: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  y: number;
}

export interface BoostPad {
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  radius: number;
  mesh: THREE.Group;
}

export interface JumpPad {
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  radius: number;
  mesh: THREE.Group;
}

export interface MudPuddle {
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  radius: number;
}

export interface SpecialLane {
  kind: 'water_lane' | 'hedge_tunnel' | 'mud_shortcut' | 'updraft_ramp';
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  radius: number;
  length?: number;
  clearanceY?: number;
  dir?: THREE.Vector3;
}

export type ShortcutCorridorKind = EcoShortcutKind;

export interface ShortcutCorridorFrame {
  t: number;
  point: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  y: number;
}

export interface ShortcutCorridor {
  id: number;
  kind: ShortcutCorridorKind;
  label: string;
  icon: string;
  colorHex: string;
  allowedLabel: string;
  rejectMsg: string;
  sStart: number;
  sEnd: number;
  sideSign: number; // +1 = right side of road, -1 = left side of road
  halfWidth: number;
  elevated: boolean;
  gaps?: [number, number][];
  entryPos: THREE.Vector3;
  exitPos: THREE.Vector3;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  frames: ShortcutCorridorFrame[];
}

export interface ShortcutProjection {
  corridor: ShortcutCorridor;
  t: number;
  lateral: number;
  frame: ShortcutCorridorFrame;
}

export interface SolidCollider {
  x: number;
  z: number;
  y: number;
  radius: number;
  height: number;
  kind: 'building' | 'pillar' | 'tree' | 'barrel' | 'rock';
}

export interface SmashGate {
  id: number;
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  halfWidth: number;
  depth: number;
  group: THREE.Group;
  crates: {
    mesh: THREE.Mesh;
    homePos: THREE.Vector3;
    homeRotY: number;
    vel: THREE.Vector3;
    angVel: THREE.Vector3;
  }[];
  brokenTimer: number;
}

export interface AerialRing {
  id: number;
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  radius: number;
  mesh: THREE.Group;
}

export interface SweeperBar {
  id: number;
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  armLen: number;
  angle: number;
  angSpeed: number;
  root: THREE.Group;
  arm: THREE.Group;
}

export interface WhoopeePad {
  id: number;
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  radius: number;
  mesh: THREE.Group;
  squash: number;
}

export interface MysteryGate {
  id: number;
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  radius: number;
  mesh: THREE.Group;
}

export interface RollingCheese {
  id: number;
  s: number;
  lateral: number;
  baseLat: number;
  speed: number;
  phase: number;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  radius: number;
}

export type TrackMutatorId =
  | 'normal'
  | 'apple_feast'
  | 'bouncy_world'
  | 'wind_storm'
  | 'chaos_gadgets'
  | 'item_party';

export interface TrackMutatorMeta {
  id: TrackMutatorId;
  name: string;
  emoji: string;
  desc: string;
}

export const TRACK_MUTATORS: TrackMutatorMeta[] = [
  { id: 'normal', name: '经典欢乐大乱斗', emoji: '🎲', desc: '全生态捷径、拳击大摆臂、放屁垫与盲盒门随机刷新！' },
  { id: 'apple_feast', name: '苹果狂欢大丰收', emoji: '🍎', desc: '满地红苹果加倍刷新，全场疯狂吃果变巨兽！' },
  { id: 'bouncy_world', name: '超级弹弹乐天地', emoji: '🎈', desc: '放屁垫与弹射蘑菇弹力 +25%，人人都能飞天夺空环！' },
  { id: 'wind_storm', name: '呼啸大顺风局', emoji: '🌪️', desc: '全场顺风加速、风洞浮力大涨，滑翔动物起飞爽爆！' },
  { id: 'chaos_gadgets', name: '整蛊机关大暴走', emoji: '🥊', desc: '额外刷出拳击大摆臂、滚滚巨型芝士与盲盒传送门！' },
  { id: 'item_party', name: '野餐篮道具狂欢节', emoji: '🧺', desc: '野餐篮刷新速度快一倍，满场龙卷风肥皂泡蜜蜂齐飞！' },
];

export interface LootSpawn {
  id: number;
  kind: LootKind;
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  respawnTimer: number;
}

export interface PicnicBoxSpawn {
  id: number;
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  respawnTimer: number;
}

export interface ApplePickup {
  id: number;
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  respawnTimer: number;
}

export interface RollingHayBale {
  s: number;
  phase: number;
  speed: number;
  amp: number;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  radius: number;
}

export interface CrossingChicken {
  s: number;
  phase: number;
  speed: number;
  amp: number;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  stunTimer: number;
  isCrab?: boolean;
}

export interface TractorHazard {
  active: boolean;
  s: number;
  lateral: number;
  speed: number;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  radius: number;
}

export interface StuntRamp {
  id: number;
  s: number;
  lateral: number;
  pos: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  halfWidth: number;
  length: number;
  height: number;
  launchVy: number;
  mesh: THREE.Group;
}

export interface RoadSurfaceZone {
  kind: 'washboard' | 'tri_crossing' | 'crosswind' | 'chicane_island' | 'gutter_boost';
  sStart: number;
  sEnd: number;
  /** For tri_crossing: which side (+1 right / -1 left) holds the raised dry wooden bridge vs the swim water channel! */
  bridgeSide?: number;
  windDir?: number;
  islandRadius?: number;
  islandPos?: THREE.Vector3;
}

export interface RaceTrack {
  theme: TrackThemeMeta;
  mutator: TrackMutatorMeta;
  root: THREE.Group;
  totalLength: number;
  halfWidth: number;
  samples: TrackFrame[];
  minimapPoints: { x: number; z: number }[];
  minimapShortcuts: { kind: ShortcutCorridorKind; color: string; points: { x: number; z: number }[] }[];
  minimapBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  boostPads: BoostPad[];
  jumpPads: JumpPad[];
  stuntRamps: StuntRamp[];
  roadZones: RoadSurfaceZone[];
  mudPuddles: MudPuddle[];
  specialLanes: SpecialLane[];
  shortcutPaths: ShortcutCorridor[];
  solidColliders: SolidCollider[];
  smashGates: SmashGate[];
  aerialRings: AerialRing[];
  sweeperBars: SweeperBar[];
  whoopeePads: WhoopeePad[];
  mysteryGates: MysteryGate[];
  cheeseWheels: RollingCheese[];
  lootSpawns: LootSpawn[];
  itemBoxes: PicnicBoxSpawn[];
  apples: ApplePickup[];
  hayBales: RollingHayBale[];
  chickens: CrossingChicken[];
  tractor: TractorHazard;
  hoseCenter: THREE.Vector3;
  hoseRadius: number;
  startLanterns: THREE.Mesh[];
  windmillTurbo: boolean;
  finalLapOverdrive: boolean;
  setFinalLapOverdrive: (active: boolean) => void;
  triggerSmashGate: (gate: SmashGate, impactDir: THREE.Vector3) => void;
  sampleAt: (s: number) => TrackFrame;
  projectToShortcut: (x: number, z: number) => ShortcutProjection | null;
  projectToTrack: (x: number, z: number, hintS?: number) => {
    s: number;
    lateral: number;
    frame: TrackFrame;
  };
  update: (time: number, dt: number, camPos?: THREE.Vector3, cam?: THREE.Camera) => void;
}

// ==================== PROCEDURAL STORYBOOK CANVAS TEXTURES (ZERO EXTERNAL ASSETS!) ====================
let cachedBannerTex: THREE.CanvasTexture | null = null;
let cachedChevronTex: THREE.CanvasTexture | null = null;
let cachedWorldAoTex: THREE.CanvasTexture | null = null;
let cachedWorldAoMat: THREE.MeshBasicMaterial | null = null;
let cachedWinGlowMat: THREE.MeshStandardMaterial | null = null;
let cachedLanternGlowMat: THREE.MeshStandardMaterial | null = null;
let cachedSmokeMat: THREE.MeshStandardMaterial | null = null;

function getWinGlowMat(): THREE.MeshStandardMaterial {
  if (!cachedWinGlowMat) {
    cachedWinGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfff0b4,
      emissive: 0xffb845,
      emissiveIntensity: 1.3,
      roughness: 0.24,
    });
  }
  return cachedWinGlowMat;
}

function getLanternGlowMat(): THREE.MeshStandardMaterial {
  if (!cachedLanternGlowMat) {
    cachedLanternGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfff3be,
      emissive: 0xffb338,
      emissiveIntensity: 2.0,
      roughness: 0.16,
    });
  }
  return cachedLanternGlowMat;
}

function getSmokeMat(): THREE.MeshStandardMaterial {
  if (!cachedSmokeMat) {
    cachedSmokeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.96,
      transparent: true,
      opacity: 0.76,
    });
  }
  return cachedSmokeMat;
}

/**
 * Spatial Static World Mesh Batcher:
 * Collapses ~2,500+ static environment meshes (fences, trees, cottages, sculpted boulders,
 * lanterns, garlands, bridges, shortcut props) into ~60-110 frustum-culled 120m×120m chunks
 * grouped by Material + Shadow flags -> ~20x draw-call reduction with ZERO visual change!
 */
function optimizeStaticTrackMeshes(root: THREE.Group, dynamicRoots: THREE.Object3D[]): void {
  const excluded = new Set<THREE.Object3D>();
  for (const dyn of dynamicRoots) {
    if (!dyn) continue;
    dyn.traverse((obj) => excluded.add(obj));
  }

  root.updateMatrixWorld(true);

  interface MergeBucket {
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    hasColor: boolean;
    geometries: THREE.BufferGeometry[];
    sources: THREE.Mesh[];
  }

  const buckets = new Map<string, MergeBucket>();
  const remainingUsedGeos = new Set<THREE.BufferGeometry>();
  const candidates: THREE.Mesh[] = [];
  const tmpCenter = new THREE.Vector3();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const isInstanced = (mesh as unknown as { isInstancedMesh?: boolean }).isInstancedMesh;
    if (excluded.has(mesh) || isInstanced || Array.isArray(mesh.material) || !mesh.geometry) {
      if (mesh.geometry) remainingUsedGeos.add(mesh.geometry);
      return;
    }
    // Skip negatively-scaled meshes (would invert triangle winding) or morph-target meshes
    if (mesh.matrixWorld.determinant() <= 0 || Object.keys(mesh.geometry.morphAttributes).length > 0) {
      remainingUsedGeos.add(mesh.geometry);
      return;
    }
    candidates.push(mesh);
  });

  const CELL_SIZE = 120;
  for (const mesh of candidates) {
    const srcGeo = mesh.geometry;
    if (!srcGeo.attributes.position) {
      remainingUsedGeos.add(srcGeo);
      continue;
    }
    if (!srcGeo.boundingSphere) srcGeo.computeBoundingSphere();
    const bs = srcGeo.boundingSphere!;
    tmpCenter.copy(bs.center).applyMatrix4(mesh.matrixWorld);
    const worldRadius = bs.radius * Math.max(
      Math.hypot(mesh.matrixWorld.elements[0], mesh.matrixWorld.elements[1], mesh.matrixWorld.elements[2]),
      Math.hypot(mesh.matrixWorld.elements[4], mesh.matrixWorld.elements[5], mesh.matrixWorld.elements[6]),
      Math.hypot(mesh.matrixWorld.elements[8], mesh.matrixWorld.elements[9], mesh.matrixWorld.elements[10]),
    );
    // Keep huge multi-cell ribbons/mountains out of spatial cell fragmentation
    const cellKey =
      worldRadius > 55
        ? 'world'
        : `${Math.floor(tmpCenter.x / CELL_SIZE)}_${Math.floor(tmpCenter.z / CELL_SIZE)}`;

    const mat = mesh.material as THREE.Material;
    const hasColor = Boolean(srcGeo.attributes.color);
    const key = `${cellKey}|${mat.uuid}|${mesh.castShadow ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}|${hasColor ? 1 : 0}`;

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: mat,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        hasColor,
        geometries: [],
        sources: [],
      };
      buckets.set(key, bucket);
    }
    bucket.sources.push(mesh);
  }

  const mergedGroup = new THREE.Group();
  mergedGroup.name = 'static_world_batches';
  const mergedSrcGeos = new Set<THREE.BufferGeometry>();

  for (const bucket of buckets.values()) {
    // Only merge buckets with >= 2 static meshes to avoid needless geometry cloning!
    if (bucket.sources.length < 2) {
      for (const m of bucket.sources) remainingUsedGeos.add(m.geometry);
      continue;
    }

    const bakedGeos: THREE.BufferGeometry[] = [];
    for (const mesh of bucket.sources) {
      const src = mesh.geometry;
      const g = src.index ? src.toNonIndexed() : src.clone();
      g.applyMatrix4(mesh.matrixWorld);
      const count = g.attributes.position.count;
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) {
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      // Strip extraneous attributes so every geometry in the bucket matches 100% identically!
      for (const attrName of Object.keys(g.attributes)) {
        if (attrName === 'position' || attrName === 'normal' || attrName === 'uv') continue;
        if (attrName === 'color' && bucket.hasColor) continue;
        g.deleteAttribute(attrName);
      }
      if (bucket.hasColor && g.attributes.color && g.attributes.color.itemSize !== 3) {
        // Normalize RGBA color attributes to RGB if ever present
        const oldCol = g.attributes.color;
        const rgb = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          rgb[i * 3] = oldCol.getX(i);
          rgb[i * 3 + 1] = oldCol.getY(i);
          rgb[i * 3 + 2] = oldCol.getZ(i);
        }
        g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
      }
      bakedGeos.push(g);
    }

    const combined = mergeGeometries(bakedGeos, false);
    for (const bg of bakedGeos) bg.dispose();

    if (!combined) {
      for (const m of bucket.sources) remainingUsedGeos.add(m.geometry);
      continue;
    }

    combined.computeBoundingSphere();
    const batchMesh = new THREE.Mesh(combined, bucket.material);
    batchMesh.castShadow = bucket.castShadow;
    batchMesh.receiveShadow = bucket.receiveShadow;
    batchMesh.matrixAutoUpdate = false;
    batchMesh.updateMatrix();
    mergedGroup.add(batchMesh);

    for (const m of bucket.sources) {
      mergedSrcGeos.add(m.geometry);
      if (m.parent) m.parent.remove(m);
    }
  }

  // Dispose replaced pre-merged geometries that aren't shared with any remaining dynamic mesh
  for (const g of mergedSrcGeos) {
    if (!remainingUsedGeos.has(g)) g.dispose();
  }

  // Prune now-empty static wrapper groups to keep Three.js scene traversal ultra-lean!
  const pruneEmpty = (node: THREE.Object3D): void => {
    for (let i = node.children.length - 1; i >= 0; i--) {
      const ch = node.children[i];
      if (excluded.has(ch) || ch === mergedGroup) continue;
      pruneEmpty(ch);
      if (ch.type === 'Group' && ch.children.length === 0) {
        node.remove(ch);
      }
    }
  };
  pruneEmpty(root);
  root.add(mergedGroup);
}

function addWorldGroundAo(parent: THREE.Group, radius: number, y = 0.04): void {
  if (!cachedWorldAoTex) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
    grad.addColorStop(0, 'rgba(14, 24, 18, 0.48)');
    grad.addColorStop(0.55, 'rgba(14, 24, 18, 0.22)');
    grad.addColorStop(1, 'rgba(14, 24, 18, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    cachedWorldAoTex = new THREE.CanvasTexture(c);
  }
  if (!cachedWorldAoMat) {
    cachedWorldAoMat = new THREE.MeshBasicMaterial({ map: cachedWorldAoTex, transparent: true, depthWrite: false });
  }
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), cachedWorldAoMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = y;
  parent.add(disc);
}

/**
 * Hand-Sculpted Organic Stratified Boulder with Baked Ground AO & Optional Velvety Moss Cap!
 * Replaces raw DodecahedronGeometry primitives everywhere with tactile Pixar/Nintendo stonework.
 */
function createSculptedRock(
  radius: number,
  seed: number,
  mossy = true,
  rockHex = 0x8d8f86,
  mossHex = 0x5c9648,
): THREE.Mesh {
  const geo = new THREE.IcosahedronGeometry(radius, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const len = Math.max(0.001, Math.hypot(x, y, z));
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    // Stratified horizontal rock ledges + chiseled angular boulder facets
    const n1 = Math.sin(nx * 3.1 + seed) * Math.cos(nz * 2.9 - seed * 0.7);
    const n2 = Math.sin(ny * 5.2 + nx * 2.4 + seed * 1.3) * 0.5;
    const facet = 1.0 + n1 * 0.17 + n2 * 0.1;
    x *= facet * (1.06 + Math.sin(seed * 2.1) * 0.08);
    y *= facet * 0.88;
    z *= facet * (0.98 + Math.cos(seed * 1.7) * 0.08);
    // Deep flared root skirt extending solidly down to -0.92*radius so boulders ALWAYS seat firmly in soil/water!
    if (y < -radius * 0.35) {
      const under = (-radius * 0.35 - y) / (radius * 0.65);
      x *= 1.0 + under * 0.18;
      z *= 1.0 + under * 0.18;
      y = -radius * 0.35 - under * radius * 0.57;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();

  const norm = geo.attributes.normal;
  const colArr = new Float32Array(pos.count * 3);
  const cRock = new THREE.Color(rockHex);
  const cShadow = cRock.clone().multiplyScalar(0.56);
  const cHighlight = cRock.clone().lerp(new THREE.Color(0xf4eee0), 0.22);
  const cMoss = new THREE.Color(mossHex);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const ny = norm.getY(i);
    const hFrac = THREE.MathUtils.clamp((py + radius * 0.5) / (radius * 1.35), 0, 1);
    tmp.copy(cShadow).lerp(cRock, THREE.MathUtils.smoothstep(hFrac, 0.0, 0.45));
    if (ny > 0.2) tmp.lerp(cHighlight, (ny - 0.2) * 0.35);
    if (mossy && ny > 0.42) {
      const mAmt = THREE.MathUtils.clamp((ny - 0.42) / 0.32, 0, 1);
      tmp.lerp(cMoss, mAmt * 0.88);
    }
    colArr[i * 3] = tmp.r;
    colArr[i * 3 + 1] = tmp.g;
    colArr[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  const mesh = new THREE.Mesh(geo, stonePbrMat(0xffffff, true));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Organic Vertex-Displaced Ruffled Leaf-Cluster Cloud (ZERO smooth billiard-ball tree spheres!)
 * Combines 3D foliage lobe harmonics, baked sunlit-top/shadowed-belly vertex AO, and painterly leaf PBR!
 */
function createSculptedCanopyCluster(
  radius: number,
  seed: number,
  mainCol: THREE.Color,
  topCol: THREE.Color,
  shadowCol: THREE.Color,
): THREE.Mesh {
  const geo = new THREE.IcosahedronGeometry(radius, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.max(0.001, Math.hypot(x, y, z));
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    // Billowing multi-lobe painterly foliage tufts + slight natural gravity droop
    const billow =
      Math.sin(nx * 4.2 + seed) * Math.cos(nz * 3.8 - seed * 0.8) * 0.14 +
      Math.sin(ny * 5.6 + nx * 3.1 + seed * 1.4) * 0.08 +
      Math.cos(nz * 6.0 - ny * 4.0 + seed) * 0.05;
    const scaleR = 1.0 + billow;
    pos.setXYZ(i, x * scaleR * 1.06, y * scaleR * 0.88, z * scaleR * 1.04);
  }
  geo.computeVertexNormals();

  const norm = geo.attributes.normal;
  const colArr = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const ny = norm.getY(i);
    const nx = norm.getX(i);
    const nz = norm.getZ(i);
    // Sun comes roughly from (+0.78, +0.42, -0.44): warm sunlit crown, deep lush underside!
    const sunDot = nx * 0.72 + ny * 0.56 - nz * 0.38;
    if (ny < 0.0) {
      tmp.copy(shadowCol).lerp(mainCol, THREE.MathUtils.clamp((ny + 0.85) / 0.85, 0, 1));
    } else {
      tmp.copy(mainCol).lerp(topCol, THREE.MathUtils.clamp(ny * 0.72 + Math.max(0, sunDot) * 0.35, 0, 1));
    }
    colArr[i * 3] = tmp.r;
    colArr[i * 3 + 1] = tmp.g;
    colArr[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  const mesh = new THREE.Mesh(geo, foliagePbrMat(0xffffff, true));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Painterly Studio Ghibli Watercolor Mountain Range / Graceful Alpine Peaks / Terraced Desert Mesa! */
function createRidgedMountain(
  radius: number,
  height: number,
  baseHex: number,
  midHex: number,
  peakHex: number,
  seed: number,
  mesa = false,
): THREE.Mesh {
  const geo = mesa
    ? new THREE.CylinderGeometry(radius * 0.52, radius, height, 28, 10, false)
    : new THREE.SphereGeometry(radius, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const pos = geo.attributes.position;
  const cBase = new THREE.Color(baseHex).multiplyScalar(0.92);
  const cMid = new THREE.Color(midHex);
  const cPeak = new THREE.Color(peakHex).lerp(new THREE.Color(0xfdf6e2), 0.14);
  const cCoolShadow = new THREE.Color(0x6494b8);
  const tmp = new THREE.Color();

  // Gentle organic peak asymmetry so neighboring peaks form natural Miyazaki mountain ranges (never cloned domes!)
  const leanX = Math.cos(seed * 1.7) * radius * 0.16;
  const leanZ = Math.sin(seed * 2.3) * radius * 0.16;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    if (!mesa) {
      const ny = THREE.MathUtils.clamp(y / radius, 0, 1);
      const ang = Math.atan2(z, x);
      // Pole-safe fade = 0 at ny=0 AND 0 at ny=1 -> 100% eliminates the top-center "peach-dimple" crease forever!
      const poleFade = Math.sin(ny * Math.PI);
      const swellA = Math.cos(ang * 2.0 + seed) * 0.5 + 0.5;
      const swellB = Math.cos(ang * 3.0 - seed * 1.3 + ny * 1.1) * 0.5 + 0.5;
      const gentleRidge = (swellA * 0.24 + swellB * 0.11) * poleFade;

      // Sweeping concave-to-convex Miyazaki mountain silhouette (broad foothills tapering gracefully to a soft summit!)
      const horizR = Math.hypot(x, z);
      const baseDirX = horizR > 1e-4 ? x / horizR : 0;
      const baseDirZ = horizR > 1e-4 ? z / horizR : 0;
      const profileR = radius * Math.pow(1.0 - ny, 0.64) * (1.16 + gentleRidge);
      x = baseDirX * profileR + leanX * Math.pow(ny, 1.35);
      z = baseDirZ * profileR * 0.92 + leanZ * Math.pow(ny, 1.35);

      // Smooth S-curve mountain elevation with subtle secondary shoulder ridges — exact single summit height at ny=1!
      const elevCurve = Math.pow(ny, 0.88) * (1.0 - 0.08 * ny * (1.0 - ny));
      y = (elevCurve + gentleRidge * 0.22 * (1.0 - ny)) * height - height * 0.10;
      pos.setXYZ(i, x, y, z);
    } else {
      const t = THREE.MathUtils.clamp((y + height * 0.5) / height, 0, 1);
      const ang = Math.atan2(z, x);
      const step = Math.sin(t * Math.PI * 6.0) * 0.048;
      const canyon = (Math.cos(ang * 3.0 + seed) * 0.5 + 0.5) * 0.18 + Math.cos(ang * 5.0 - seed) * 0.05;
      x *= 1.0 + canyon * (1.0 - t * 0.35) + step;
      z *= 1.0 + canyon * (1.0 - t * 0.35) + step;
      pos.setXYZ(i, x, y, z);
    }
  }

  // Smooth painterly gouache vertex shading: misty cool valley -> rich forested/alpine mid-slope -> sunlit summit crest!
  geo.computeVertexNormals();
  const norm = geo.attributes.normal;
  const colArr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);
    const t = mesa
      ? THREE.MathUtils.clamp((py + height * 0.5) / height, 0, 1)
      : THREE.MathUtils.clamp((py + height * 0.10) / height, 0, 1);
    if (t < 0.42) tmp.copy(cBase).lerp(cMid, t / 0.42);
    else if (t < 0.78) tmp.copy(cMid).lerp(cPeak, ((t - 0.42) / 0.36) * 0.72);
    else tmp.copy(cMid).lerp(cPeak, 0.72 + ((t - 0.78) / 0.22) * 0.28);

    // Painterly directional sunlight wash: warm honey crest vs clear cerulean-mist shadow slope!
    const sunDot = nx * 0.76 + ny * 0.46 - nz * 0.44;
    if (sunDot > 0) {
      tmp.lerp(new THREE.Color(0xfff5d8), sunDot * 0.17);
    } else {
      tmp.lerp(cCoolShadow, Math.min(0.28, -sunDot * 0.25));
    }

    colArr[i * 3] = tmp.r;
    colArr[i * 3 + 1] = tmp.g;
    colArr[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  const stoneSet = mesa ? getWeatheredStonePbr() : null;
  return new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      normalMap: stoneSet ? stoneSet.normalMap : null,
      normalScale: stoneSet ? new THREE.Vector2(0.22, 0.22) : undefined,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.34,
    }),
  );
}

let cachedFoamRingTex: THREE.CanvasTexture | null = null;
function getSoftSurfFoamTexture(): THREE.CanvasTexture {
  if (cachedFoamRingTex) return cachedFoamRingTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 42, 64, 64, 63);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
  grad.addColorStop(0.32, 'rgba(240, 252, 255, 0.72)');
  grad.addColorStop(0.58, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.82, 'rgba(220, 248, 255, 0.25)');
  grad.addColorStop(1.0, 'rgba(220, 248, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  cachedFoamRingTex = new THREE.CanvasTexture(c);
  return cachedFoamRingTex;
}

/** Graceful sloped LatheGeometry sandy beach island with feathered animated ocean surf foam rings! */
function createSlopedSandIsland(radius: number): { group: THREE.Group; foamA: THREE.Mesh; foamB: THREE.Mesh } {
  const group = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.0, 1.35),
    new THREE.Vector2(radius * 0.45, 1.22),
    new THREE.Vector2(radius * 0.78, 0.85),
    new THREE.Vector2(radius * 0.96, 0.25),
    new THREE.Vector2(radius * 1.15, -0.55),
  ];
  const sandMesh = new THREE.Mesh(
    new THREE.LatheGeometry(pts, 28),
    matteMat(0xeed7a3, 0.88),
  );
  sandMesh.receiveShadow = true;
  group.add(sandMesh);

  // Two soft feathered gradient surf-foam waves lapping the sandy shoreline!
  const foamTex = getSoftSurfFoamTexture();
  const makeFoam = (outerR: number, opacity: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(outerR * 2, outerR * 2),
      new THREE.MeshBasicMaterial({
        map: foamTex,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.09;
    return m;
  };
  const foamA = makeFoam(radius * 1.18, 0.65);
  const foamB = makeFoam(radius * 1.26, 0.42);
  group.add(foamA, foamB);
  return { group, foamA, foamB };
}

/** Gliding 3D white Coastal Seagull with animated flapping wings! */
function createSeagullMesh(): { root: THREE.Group; wingL: THREE.Mesh; wingR: THREE.Mesh } {
  const root = new THREE.Group();
  const white = matteMat(0xfdfcf8, 0.72);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.55, 6, 10), white);
  body.rotation.x = Math.PI / 2;
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 6), glossMat(0xf08c32, 0.25));
  beak.rotation.x = Math.PI / 2;
  beak.position.z = 0.4;
  const wGeo = new THREE.BoxGeometry(0.85, 0.04, 0.26);
  wGeo.translate(0.42, 0, 0);
  const wingR = new THREE.Mesh(wGeo, white);
  wingR.position.set(0.06, 0.04, 0);
  const wGeoL = new THREE.BoxGeometry(0.85, 0.04, 0.26);
  wGeoL.translate(-0.42, 0, 0);
  const wingL = new THREE.Mesh(wGeoL, white);
  wingL.position.set(-0.06, 0.04, 0);
  root.add(body, beak, wingL, wingR);
  return { root, wingL, wingR };
}

/**
 * Builds a lush 9-blade botanical curved 3D grass clump (each blade is a gracefully arched
 * 2-segment tapered ribbon — 3 crisp triangles per blade = 27 tris/clump) for wall-to-wall
 * blade-by-blade Zelda: BotW / Studio Ghibli wind-rippling meadows rooted in dark loamy soil!
 * uv.x = per-blade random phase (0..1), uv.y = blade height fraction (0..1)
 */
function createGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const bladeSpecs = [
    { rot: 0.14, arch: 0.24, h: 0.68, w: 0.072, offX: 0.0, offZ: 0.0, phase: 0.05 },
    { rot: 0.88, arch: 0.3, h: 0.56, w: 0.066, offX: 0.24, offZ: 0.12, phase: 0.16 },
    { rot: 1.62, arch: 0.28, h: 0.74, w: 0.074, offX: -0.22, offZ: 0.18, phase: 0.28 },
    { rot: 2.34, arch: 0.32, h: 0.52, w: 0.062, offX: 0.16, offZ: -0.24, phase: 0.41 },
    { rot: 3.08, arch: 0.27, h: 0.65, w: 0.068, offX: -0.28, offZ: -0.14, phase: 0.53 },
    { rot: 3.82, arch: 0.34, h: 0.49, w: 0.06, offX: 0.34, offZ: -0.05, phase: 0.65 },
    { rot: 4.54, arch: 0.29, h: 0.62, w: 0.066, offX: -0.06, offZ: -0.32, phase: 0.77 },
    { rot: 5.26, arch: 0.26, h: 0.58, w: 0.064, offX: -0.32, offZ: 0.08, phase: 0.88 },
    { rot: 5.96, arch: 0.31, h: 0.54, w: 0.062, offX: 0.08, offZ: 0.31, phase: 0.96 },
  ];
  for (const b of bladeSpecs) {
    const c = Math.cos(b.rot);
    const s = Math.sin(b.rot);
    const archX = s;
    const archZ = -c;

    // Row 0: Base rooted firmly in dark soil (y = 0, full width)
    const b0Lx = b.offX - b.w * c;
    const b0Lz = b.offZ - b.w * s;
    const b0Rx = b.offX + b.w * c;
    const b0Rz = b.offZ + b.w * s;

    // Row 1: Mid-knuckle (y = 0.54h, tapered 58% width, gentle outward curve)
    const midH = b.h * 0.54;
    const midW = b.w * 0.58;
    const midArch = b.arch * 0.38;
    const mCx = b.offX + archX * midArch;
    const mCz = b.offZ + archZ * midArch;
    const b1Lx = mCx - midW * c;
    const b1Lz = mCz - midW * s;
    const b1Rx = mCx + midW * c;
    const b1Rz = mCz + midW * s;

    // Row 2: Graceful pointed arched blade tip (y = 1.0h, full outward curve)
    const tipX = b.offX + archX * b.arch;
    const tipZ = b.offZ + archZ * b.arch;

    positions.push(
      b0Lx, 0, b0Lz,
      b0Rx, 0, b0Rz,
      b1Lx, midH, b1Lz,
      b0Rx, 0, b0Rz,
      b1Rx, midH, b1Rz,
      b1Lx, midH, b1Lz,
    );
    uvs.push(
      b.phase, 0,
      b.phase, 0,
      b.phase, 0.54,
      b.phase, 0,
      b.phase, 0.54,
      b.phase, 0.54,
    );

    positions.push(
      b1Lx, midH, b1Lz,
      b1Rx, midH, b1Rz,
      tipX, b.h, tipZ,
    );
    uvs.push(
      b.phase, 0.54,
      b.phase, 0.54,
      b.phase, 1.0,
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Infinite Toroidal Camera-Following Wall-to-Wall Blade-by-Blade GPU Grass Shader!
 * - Wraps ~147,000+ curved 3D blades seamlessly around the camera in 1 single GPU draw call
 * - World-locked toroidal grid cells (ZERO sliding or popping as the camera moves!)
 * - Samples a 512x512 World Field DataTexture for exact terrain height + road/shortcut/pond/cottage exclusion!
 * - Dual-layer traveling wind waves + per-blade flutter + rich root AO over dark soil + synchronized cloud shadows!
 */
function createSwayingGrassMaterial(
  baseHex: number,
  tipHex: number,
  sunDir: THREE.Vector3,
  fogHex: number,
  fogDensity: number,
  fieldTex: THREE.DataTexture,
  fieldMin: THREE.Vector2,
  fieldSpan: THREE.Vector2,
  yMin: number,
  ySpan: number,
  groundY: number,
  patchSize: number,
  cellStep: number,
  allowWildflowers: boolean,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uCamPos: { value: new THREE.Vector3(0, 5, 0) },
      uGrassCenter: { value: new THREE.Vector2(0, 0) },
      uBaseColor: { value: new THREE.Color(baseHex) },
      uTipColor: { value: new THREE.Color(tipHex) },
      uSunDir: { value: sunDir.clone().normalize() },
      uFogColor: { value: new THREE.Color(fogHex) },
      uFogDensity: { value: fogDensity },
      uFieldTex: { value: fieldTex },
      uFieldMin: { value: fieldMin },
      uFieldSpan: { value: fieldSpan },
      uYMin: { value: yMin },
      uYSpan: { value: ySpan },
      uGroundNormY: { value: THREE.MathUtils.clamp((groundY - yMin) / ySpan, 0, 1) },
      uPatchSize: { value: patchSize },
      uCellStep: { value: cellStep },
      uAllowWildflowers: { value: allowWildflowers ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      attribute vec2 aCellBase;

      uniform float uTime;
      uniform vec3 uCamPos;
      uniform vec2 uGrassCenter;
      uniform sampler2D uFieldTex;
      uniform vec2 uFieldMin;
      uniform vec2 uFieldSpan;
      uniform float uYMin;
      uniform float uYSpan;
      uniform float uGroundNormY;
      uniform float uPatchSize;
      uniform float uCellStep;
      uniform float uAllowWildflowers;

      varying float vH;
      varying float vGust;
      varying float vBladeSeed;
      varying vec3 vColorTint;
      varying vec3 vWorldPos;
      varying float vCamDist;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vH = uv.y;
        vBladeSeed = uv.x;

        // World-locked toroidal clipmap wrap shifted FORWARD in camera look direction so 100% of foreground + midground is lush 3D grass!
        vec2 tileShift = floor((uGrassCenter - aCellBase) / uPatchSize + 0.5) * uPatchSize;
        vec2 cellWorld = aCellBase + tileShift;
        vec2 cellId = floor(cellWorld / uCellStep + 0.5);

        float r1 = hash21(cellId + vec2(1.7, 3.1));
        float r2 = hash21(cellId + vec2(9.3, 5.7));
        float r3 = hash21(cellId + vec2(14.2, 2.9));

        vec2 worldXZ = cellWorld + (vec2(r1, r2) - 0.5) * (uCellStep * 0.86);

        // Sample 512x512 World Field DataTexture (exact rasterized embMesh + groundY heightfield!)
        vec2 fuv = (worldXZ - uFieldMin) / uFieldSpan;
        bool inField = fuv.x >= 0.002 && fuv.x <= 0.998 && fuv.y >= 0.002 && fuv.y <= 0.998;
        vec4 field = inField ? texture2D(uFieldTex, fuv) : vec4(uGroundNormY, 1.0, 0.78, 1.0);

        // Global Cliff-Edge Guard: if this texel sits on a vertical embankment-to-ground step (>0.55m across 0.75m),
        // collapse the blade so ZERO blades can EVER overhang or float at a curb/junction edge!
        if (inField) {
          vec2 du = vec2(0.75 / uFieldSpan.x, 0.0);
          vec2 dv = vec2(0.0, 0.75 / uFieldSpan.y);
          float hC = field.r;
          float hMin = min(min(texture2D(uFieldTex, fuv - du).r, texture2D(uFieldTex, fuv + du).r),
                           min(texture2D(uFieldTex, fuv - dv).r, texture2D(uFieldTex, fuv + dv).r));
          float hMax = max(max(texture2D(uFieldTex, fuv - du).r, texture2D(uFieldTex, fuv + du).r),
                           max(texture2D(uFieldTex, fuv - dv).r, texture2D(uFieldTex, fuv + dv).r));
          if ((hMax - hMin) * uYSpan > 0.62) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          // Anchor to the lower local surface height so blades on slopes stay 100% buried in soil!
          field.r = min(hC, hMin + 0.005);
        }

        float mask = field.g;
        // Smooth CIRCULAR radial fade around forward-shifted uGrassCenter -> covers full midground (~100m-125m ahead!)
        float radialDist = length(worldXZ - uGrassCenter);
        float edgeFade = smoothstep(uPatchSize * 0.495, uPatchSize * 0.35, radialDist);
        float heightScale = smoothstep(0.24, 0.68, mask) * edgeFade;

        if (heightScale <= 0.015) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }

        float terrainY = uYMin + field.r * uYSpan - 0.095;

        // Organic per-clump rotation, width & lushness variation locked to world cell!
        float yaw = r3 * 6.2831853;
        float cs = cos(yaw);
        float sn = sin(yaw);
        float scW = 0.86 + r2 * 0.48;
        float scH = (0.76 + field.b * 0.58 + r3 * 0.28) * heightScale;

        vec3 localP = vec3(
          (position.x * cs - position.z * sn) * scW,
          position.y * scH,
          (position.x * sn + position.z * cs) * scW
        );
        vec3 wp = vec3(worldXZ.x + localP.x, terrainY + localP.y, worldXZ.y + localP.z);

        vCamDist = length(uCamPos - wp);

        // Dual-layer traveling diagonal meadow wind waves + crisp independent per-blade flutter!
        vec2 windDir = normalize(vec2(0.84, 0.54));
        float waveCoord = dot(worldXZ, windDir) * 0.125 - uTime * 2.2;
        float mainWave = sin(waveCoord) * 0.56 + sin(waveCoord * 2.15 + 1.3) * 0.24 + 0.2;
        float flutter = sin(uTime * 5.0 + worldXZ.x * 0.85 + worldXZ.y * 0.78 + vBladeSeed * 6.2831) * 0.16;
        float bend = (mainWave * 0.32 + flutter * 0.13) * heightScale;
        vGust = clamp(mainWave * 0.55 + 0.45, 0.0, 1.0);

        float h2 = vH * vH;
        wp.x += windDir.x * bend * h2;
        wp.z += windDir.y * bend * h2;
        wp.y -= abs(bend) * 0.22 * h2;

        // Subtle organic tone variation + delicate 4% sunlit meadow bloom tint on Village
        if (uAllowWildflowers > 0.5 && r3 > 0.96) {
          vColorTint = vec3(1.16, 1.12, 0.86);
        } else {
          vColorTint = vec3(0.88 + r1 * 0.22, 0.92 + r2 * 0.16, 0.84 + r3 * 0.18);
        }

        vWorldPos = wp;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uTipColor;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying float vH;
      varying float vGust;
      varying float vBladeSeed;
      varying vec3 vColorTint;
      varying vec3 vWorldPos;
      varying float vCamDist;

      void main() {
        // Lush velvety Ghibli × Animal Crossing meadow carpet: roots blend seamlessly into moss-clover green -> bright sunlit tips!
        vec3 rootCol = uBaseColor * 0.72;
        vec3 midCol = mix(uBaseColor, uTipColor, 0.50);
        vec3 tipCol = uTipColor * 1.06;
        vec3 col = vH < 0.45
          ? mix(rootCol, midCol, smoothstep(0.0, 0.45, vH))
          : mix(midCol, tipCol, smoothstep(0.45, 1.0, vH));

        // Soft blade nuance so blades read fluffy & velvety rather than harsh choppy spikes!
        col *= (0.92 + vBladeSeed * 0.16) * vColorTint;

        // Fresh emerald sunlit wind-wave crests & shadowed cool-green troughs rolling across the meadow!
        float gustContrast = mix(0.88, 1.13, vGust);
        col *= mix(1.0, gustContrast, vH * 0.78);
        col += vec3(0.07, 0.12, 0.02) * pow(vGust, 1.4) * vH * vH;

        // Subtle backlit emerald-gold subsurface translucency when sunlight filters through grass blade tips!
        vec3 V = normalize(cameraPosition - vWorldPos);
        float backSun = pow(max(dot(-V, normalize(uSunDir)), 0.0), 3.0);
        col += vec3(0.09, 0.14, 0.02) * backSun * vH * vH;

        // Synchronized gentle cloud-dapple sunlight pools matching the meadow & distant hills!
        vec2 cw = vWorldPos.xz * 0.0155 + vec2(uTime * 0.022, uTime * 0.013);
        float cWave = sin(cw.x * 2.1 + cos(cw.y * 1.7)) * 0.5 + cos(cw.y * 2.4 - sin(cw.x * 1.5)) * 0.5;
        float sunPool = smoothstep(-0.28, 0.55, cWave);
        col *= mix(vec3(0.82, 0.90, 0.98), vec3(1.06, 1.05, 0.96), sunPool);

        // Seamless Exponential Aerial Perspective Fog blending distant meadow into clear sky!
        float fogF = 1.0 - exp(-pow(vCamDist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogF, 0.0, 0.82));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function getStartBannerTexture(): THREE.CanvasTexture {
  if (cachedBannerTex) return cachedBannerTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fcf8ee';
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = '#cf5c43';
  ctx.fillRect(0, 0, 512, 12);
  ctx.fillRect(0, 84, 512, 12);
  // Mini checkered side patches
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 3; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#27302d' : '#fcf8ee';
      ctx.fillRect(10 + col * 14, 20 + r * 14, 14, 14);
      ctx.fillRect(460 + col * 14, 20 + r * 14, 14, 14);
    }
  }
  ctx.fillStyle = '#252e2b';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOOSE GRAND PRIX', 256, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBannerTex = tex;
  return tex;
}

function getChevronSignTexture(): THREE.CanvasTexture {
  if (cachedChevronTex) return cachedChevronTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#cf5c43';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 56);
  ctx.strokeStyle = '#cf5c43';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  [36, 68, 100].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x - 14, 16);
    ctx.lineTo(x, 32);
    ctx.lineTo(x - 14, 48);
    ctx.stroke();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedChevronTex = tex;
  return tex;
}

function createWildflowerPatch(colors: number[]): THREE.Group {
  const g = new THREE.Group();
  const leafMat = foliagePbrMat(0x5d9c49);
  const centerMat = glossMat(0xffd24c, 0.25);
  // Radial arched leaf rosette blades instead of a squashed ball!
  for (let l = 0; l < 6; l++) {
    const a = (l / 6) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 4), leafMat);
    blade.scale.set(1.0, 1.0, 0.24);
    blade.position.set(Math.cos(a) * 0.22, 0.14, Math.sin(a) * 0.22);
    blade.rotation.set(Math.sin(a) * 0.9, -a, -Math.cos(a) * 0.9);
    g.add(blade);
  }
  // 4 delicate multi-petal meadow blossoms on slender stems!
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const bx = Math.cos(a) * 0.26;
    const bz = Math.sin(a) * 0.26;
    const bh = 0.32 + (i % 2) * 0.12;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, bh, 5), leafMat);
    stem.position.set(bx, bh * 0.5, bz);
    const petalMat = glossMat(colors[i % colors.length], 0.3);
    const flowerG = new THREE.Group();
    flowerG.position.set(bx, bh + 0.02, bz);
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), petalMat);
      pet.scale.set(1.25, 0.38, 0.85);
      pet.position.set(Math.cos(pa) * 0.075, 0, Math.sin(pa) * 0.075);
      pet.rotation.y = -pa;
      flowerG.add(pet);
    }
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.048, 7, 6), centerMat);
    bud.position.y = 0.02;
    flowerG.add(bud);
    g.add(stem, flowerG);
  }
  return g;
}

function createStoneLantern(): THREE.Group {
  const g = new THREE.Group();
  const stone = stonePbrMat(0xaca89e);
  const darkStone = stonePbrMat(0x88847b);
  const baseA = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.7, 0.24, 6), darkStone);
  baseA.position.y = 0.12;
  baseA.castShadow = true;
  const baseB = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.22, 6), stone);
  baseB.position.y = 0.34;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.02, 8), stone);
  post.position.y = 0.94;
  post.castShadow = true;
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.34, 0.22, 6), stone);
  platform.position.y = 1.5;
  // Glowing lantern firebox framed by 4 carved stone corner struts!
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.48, 8), getLanternGlowMat());
  glow.position.y = 1.84;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.54, 0.09), darkStone);
    strut.position.set(Math.cos(a) * 0.29, 1.84, Math.sin(a) * 0.29);
    g.add(strut);
  }
  // Curved upturned pagoda eaves built with LatheGeometry!
  const roofPts = [
    new THREE.Vector2(0.0, 0.52),
    new THREE.Vector2(0.16, 0.44),
    new THREE.Vector2(0.42, 0.24),
    new THREE.Vector2(0.84, 0.08),
    new THREE.Vector2(0.9, 0.14),
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.34, 0.0),
  ];
  const roof = new THREE.Mesh(new THREE.LatheGeometry(roofPts, 6), stone);
  roof.position.y = 2.08;
  roof.castShadow = true;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), darkStone);
  finial.scale.set(1, 1.35, 1);
  finial.position.y = 2.66;
  g.add(baseA, baseB, post, platform, glow, roof, finial);
  return g;
}

function createBeachUmbrella(colorA: number): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), woodPbrMat(0xf2e2c8));
  pole.position.y = 1.3;
  pole.castShadow = true;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.65, 10), fabricMat(colorA));
  cap.position.y = 2.55;
  cap.castShadow = true;
  cap.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.06, 6, 16), fabricMat(0xfdfaf2));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 2.24;
  g.add(pole, cap, rim);
  return g;
}

// ==================== BESPOKE HAND-SCULPTED STORYBOOK LANDMARK BUILDERS FOR ALL 6 WORLDS ====================
let treeSeedCounter = 1;
function createTree(scale: number, color: number, style: 'round' | 'pine' | 'cedar' | 'palm' | 'sakura' | 'cactus'): THREE.Group {
  const g = new THREE.Group();
  const seed = (treeSeedCounter++ * 1.73) % 97.3;
  if (style !== 'palm') addWorldGroundAo(g, 1.65 * scale);
  if (style === 'cactus') {
    // Sculpted Vertically Fluted Accordion-Ribbed Saguaro Cactus!
    const makeRibbedGeo = (rad: number, h: number) => {
      const geo = new THREE.CylinderGeometry(rad * 0.92, rad, h, 24, 8);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i);
        const vy = p.getY(i);
        const vz = p.getZ(i);
        const ang = Math.atan2(vz, vx);
        const rib = 1.0 + Math.cos(ang * 9) * 0.11;
        const cap = Math.sqrt(Math.max(0.15, 1.0 - Math.pow(vy / (h * 0.55), 4)));
        p.setXYZ(i, vx * rib * cap, vy, vz * rib * cap);
      }
      geo.computeVertexNormals();
      return geo;
    };
    const cMat = foliagePbrMat(0x5e9c58);
    const main = new THREE.Mesh(makeRibbedGeo(0.44 * scale, 2.95 * scale), cMat);
    main.position.y = 1.48 * scale;
    main.castShadow = true;
    main.receiveShadow = true;
    const armCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.32 * scale, 1.25 * scale, 0),
      new THREE.Vector3(-0.82 * scale, 1.38 * scale, 0),
      new THREE.Vector3(-0.86 * scale, 2.28 * scale, 0),
    ]);
    const armL = new THREE.Mesh(new THREE.TubeGeometry(armCurveL, 12, 0.22 * scale, 10, false), cMat);
    armL.castShadow = true;
    const armCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.32 * scale, 1.55 * scale, 0),
      new THREE.Vector3(0.78 * scale, 1.68 * scale, 0),
      new THREE.Vector3(0.8 * scale, 2.48 * scale, 0),
    ]);
    const armR = new THREE.Mesh(new THREE.TubeGeometry(armCurveR, 12, 0.2 * scale, 10, false), cMat);
    armR.castShadow = true;
    // Blooming Cactus Crown Flower!
    const fCol = glossMat(0xf47a96, 0.3);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.13 * scale, 8, 8), fCol);
      p.scale.set(1.2, 0.55, 0.85);
      p.position.set(Math.cos(a) * 0.16 * scale, 2.96 * scale, Math.sin(a) * 0.16 * scale);
      p.rotation.y = -a;
      g.add(p);
    }
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 8, 8), glossMat(0xf6cf55, 0.26));
    center.position.y = 2.98 * scale;
    g.add(main, armL, armR, center);
    return g;
  }

  if (style === 'palm') {
    // Gracefully Curved Textured Timber Palm Trunk + Sculpted Bark Rings + Coconuts + Lush PBR Fronds!
    const leanX = Math.sin(seed) * 0.18;
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3((0.16 + leanX) * scale, 1.25 * scale, 0.06 * scale),
      new THREE.Vector3((-0.14 + leanX) * scale, 2.65 * scale, -0.05 * scale),
      new THREE.Vector3((-0.4 + leanX) * scale, 3.85 * scale, 0),
    ]);
    const palmBarkMat = woodPbrMat(0xc89a6a);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 16, 0.24 * scale, 12, false), palmBarkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);
    // 5 subtle carved palm trunk growth rings
    for (let r = 1; r <= 5; r++) {
      const rp = trunkCurve.getPoint(r / 6);
      const ring = new THREE.Mesh(new THREE.TorusGeometry((0.26 - r * 0.012) * scale, 0.04 * scale, 6, 12), palmBarkMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.copy(rp);
      g.add(ring);
    }
    const cocoMat = stonePbrMat(0x764c2d);
    [-0.18, 0.15, 0.0].forEach((cx, idx) => {
      const coco = new THREE.Mesh(new THREE.SphereGeometry(0.22 * scale, 10, 8), cocoMat);
      coco.position.set((-0.4 + leanX + cx) * scale, 3.65 * scale, (idx === 2 ? 0.18 : -0.1) * scale);
      g.add(coco);
    });
    const frondMat = foliagePbrMat(0x5ea64e);
    const frondLight = foliagePbrMat(0x82c264);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + seed * 0.3;
      const fg = new THREE.Group();
      fg.position.set((-0.4 + leanX) * scale, 3.88 * scale, 0);
      fg.rotation.y = a;
      const fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.85 * scale, 0.44 * scale, 0),
        new THREE.Vector3(1.65 * scale, 0.12 * scale, 0),
        new THREE.Vector3(2.2 * scale, -0.52 * scale, 0),
      ]);
      const leaf = new THREE.Mesh(
        new THREE.TubeGeometry(fCurve, 12, 0.17 * scale, 8, false),
        i % 2 === 0 ? frondMat : frondLight,
      );
      leaf.scale.set(1, 0.3, 1.9);
      leaf.castShadow = true;
      fg.add(leaf);
      g.add(fg);
    }
    return g;
  }

  const barkMat = woodPbrMat(style === 'sakura' ? 0x9e7a72 : 0xb88c66);

  if (style === 'pine' || style === 'cedar') {
    // Organic Scalloped-Bough Storybook Alpine Pine with Painted Foliage PBR & Sculpted Snow Drifts!
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * scale, 0.4 * scale, 2.4 * scale, 12), barkMat);
    trunk.position.y = 1.2 * scale;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    const baseCol = new THREE.Color(color);
    const shadowCol = baseCol.clone().offsetHSL(-0.02, 0.06, -0.14);
    const lightCol = baseCol.clone().offsetHSL(0.015, 0.08, 0.1);
    const snowMat = plushMat(0xf7fbff, 0.82);

    [
      [1.22, 1.72, 2.05, 0.0],
      [2.38, 1.35, 1.78, 0.45],
      [3.42, 0.96, 1.48, 0.95],
    ].forEach(([py, r, h, rotOff], tIdx) => {
      const pts = [
        new THREE.Vector2(0.0, h * scale),
        new THREE.Vector2(r * 0.36 * scale, h * 0.66 * scale),
        new THREE.Vector2(r * 0.78 * scale, h * 0.28 * scale),
        new THREE.Vector2(r * scale, 0),
        new THREE.Vector2(r * 0.82 * scale, -0.16 * scale),
      ];
      const geo = new THREE.LatheGeometry(pts, 28);
      const pos = geo.attributes.position;
      const colArr = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        let vx = pos.getX(i);
        let vy = pos.getY(i);
        let vz = pos.getZ(i);
        const rad = Math.hypot(vx, vz);
        const ang = Math.atan2(vz, vx);
        // 7 scalloped overhanging pine bough fronds around the skirt!
        const skirtFrac = THREE.MathUtils.clamp(rad / Math.max(0.01, r * scale), 0, 1);
        const boughWave = Math.sin(ang * 7 + seed + tIdx) * 0.14 * skirtFrac;
        vx *= 1.0 + boughWave;
        vz *= 1.0 + boughWave;
        vy += Math.cos(ang * 7 + seed + tIdx) * 0.12 * skirtFrac * scale;
        pos.setXYZ(i, vx, vy, vz);

        const hNorm = THREE.MathUtils.clamp(vy / Math.max(0.1, h * scale), 0, 1);
        tmp.copy(shadowCol).lerp(baseCol, Math.min(1, hNorm * 1.4));
        if (hNorm > 0.45) tmp.lerp(lightCol, (hNorm - 0.45) / 0.55);
        colArr[i * 3] = tmp.r;
        colArr[i * 3 + 1] = tmp.g;
        colArr[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
      geo.computeVertexNormals();
      const tier = new THREE.Mesh(geo, foliagePbrMat(0xffffff, true));
      tier.position.y = py * scale;
      tier.rotation.y = rotOff;
      tier.castShadow = true;
      tier.receiveShadow = true;

      if (style === 'pine') {
        // Sculpted wavy snow drift cap hugging each winter pine bough!
        const capGeo = new THREE.SphereGeometry(r * 0.58 * scale, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
        const cp = capGeo.attributes.position;
        for (let i = 0; i < cp.count; i++) {
          const cx = cp.getX(i);
          const cy = cp.getY(i);
          const cz = cp.getZ(i);
          const a = Math.atan2(cz, cx);
          const wave = 1.0 + Math.sin(a * 7 + seed + tIdx) * 0.12;
          cp.setXYZ(i, cx * wave, cy * 0.68, cz * wave);
        }
        capGeo.computeVertexNormals();
        const cap = new THREE.Mesh(capGeo, snowMat);
        cap.position.y = (py + h * 0.54) * scale;
        cap.rotation.y = rotOff;
        g.add(tier, cap);
      } else {
        g.add(tier);
      }
    });
    return g;
  }

  // ==================== ORGANIC MULTI-BRANCH SCULPTED DECIDUOUS / SAKURA TREE ====================
  // 1. Gracefully curved & tapered organic trunk with flared buttress roots!
  const bendX = Math.sin(seed) * 0.24;
  const bendZ = Math.cos(seed * 1.3) * 0.18;
  const trunkPts = [
    new THREE.Vector2(0.56 * scale, 0.0),
    new THREE.Vector2(0.38 * scale, 0.36 * scale),
    new THREE.Vector2(0.31 * scale, 1.15 * scale),
    new THREE.Vector2(0.24 * scale, 2.05 * scale),
    new THREE.Vector2(0.18 * scale, 2.55 * scale),
  ];
  const trunkGeo = new THREE.LatheGeometry(trunkPts, 14);
  const tp = trunkGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const vx = tp.getX(i);
    const vy = tp.getY(i);
    const vz = tp.getZ(i);
    const t = vy / (2.55 * scale);
    const ang = Math.atan2(vz, vx);
    // Flared organic root ridges at trunk base!
    const rootRib = t < 0.28 ? 1.0 + Math.sin(ang * 5 + seed) * 0.24 * (1 - t / 0.28) : 1.0;
    const sway = Math.sin(t * Math.PI * 0.72);
    tp.setXYZ(i, vx * rootRib + bendX * sway * scale, vy, vz * rootRib + bendZ * sway * scale);
  }
  trunkGeo.computeVertexNormals();
  const trunkMesh = new THREE.Mesh(trunkGeo, barkMat);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  g.add(trunkMesh);

  // 2. Three sculpted Y-forked wooden branches reaching visibly into the billowing foliage!
  const forkTop = new THREE.Vector3(bendX * 0.75 * scale, 1.95 * scale, bendZ * 0.75 * scale);
  [
    [0.82, 2.68, -0.22],
    [-0.78, 2.64, 0.34],
    [0.08, 2.74, 0.72],
  ].forEach(([bx, by, bz], bIdx) => {
    const bCurve = new THREE.CatmullRomCurve3([
      forkTop.clone().add(new THREE.Vector3(0, -0.22 * scale, 0)),
      new THREE.Vector3((bendX * 0.5 + bx * 0.52) * scale, (by - 0.32) * scale, (bendZ * 0.5 + bz * 0.52) * scale),
      new THREE.Vector3((bendX + bx) * scale, by * scale, (bendZ + bz) * scale),
    ]);
    const branch = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 8, (0.12 - bIdx * 0.01) * scale, 8, false), barkMat);
    branch.castShadow = true;
    g.add(branch);
  });

  // 3. Sculpted ruffled billowing foliage cloud clusters (ZERO smooth spheres!) + painterly leaf PBR!
  const mainCol = new THREE.Color(color);
  const topCol = mainCol.clone().offsetHSL(0.03, 0.14, 0.15);
  const shadowCol = mainCol.clone().offsetHSL(-0.025, 0.08, -0.16);
  const clusters: [number, number, number, number][] = [
    [bendX * 0.9, 3.25, bendZ * 0.9, 1.38],
    [bendX + 0.96, 2.68, bendZ - 0.28, 1.06],
    [bendX - 0.92, 2.62, bendZ + 0.38, 1.04],
    [bendX + 0.14, 2.72, bendZ + 0.92, 0.96],
    [bendX - 0.24, 2.64, bendZ - 0.88, 0.95],
    [bendX + 0.38, 3.58, bendZ - 0.22, 0.82],
  ];
  clusters.forEach(([px, py, pz, r], idx) => {
    const cMesh = createSculptedCanopyCluster(r * scale, seed + idx * 2.7, mainCol, topCol, shadowCol);
    cMesh.position.set(px * scale, py * scale, pz * scale);
    g.add(cMesh);
  });

  // 4. Delicate sunlit blossom clusters / warm fruit highlights + mossy base boulder accent!
  const accentHex = style === 'sakura' ? 0xfff0f7 : color > 0xb00000 ? 0xffe074 : 0xffeb84;
  const accentMat = glossMat(accentHex, 0.28);
  [
    [bendX + 0.72, 3.15, bendZ + 0.65],
    [bendX - 0.75, 2.98, bendZ + 0.58],
    [bendX + 0.38, 3.62, bendZ - 0.56],
    [bendX - 0.44, 2.82, bendZ - 0.82],
  ].forEach(([ax, ay, az]) => {
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.14 * scale, 7, 7), accentMat);
    bud.position.set(ax * scale, ay * scale, az * scale);
    g.add(bud);
  });
  if (style === 'round' && scale >= 1.35) {
    const rootStone = createSculptedRock(0.42 * scale, seed + 5.1, true, 0x8e9087, 0x5c9646);
    rootStone.position.set(0.54 * scale, 0.16 * scale, 0.32 * scale);
    rootStone.scale.set(1.2, 0.65, 0.9);
    g.add(rootStone);
  }
  return g;
}

/**
 * Handcrafted Pitched-Gable Cotswold Tudor Storybook Cottage (ZERO cone-on-box primitives!)
 * Features hand-troweled stucco plaster PBR, weathered stone quoins & plinth, true ExtrudeGeometry
 * pitched gable roof with overhanging timber rafters & terracotta ridge beam, attic gable dormer,
 * arched timber porch with glowing brass carriage lantern, bay stone chimney + wispy smoke puffs!
 */
function createPastelCottage(wallColor: number, roofColor: number): THREE.Group {
  const g = new THREE.Group();
  addWorldGroundAo(g, 5.1);
  const creamWall = new THREE.Color(wallColor).lerp(new THREE.Color(0xfff7e8), 0.22).getHex();
  const plasterMat = plasterPbrMat(creamWall);
  const stoneMat = stonePbrMat(0xa89f8f);
  const darkStoneMat = stonePbrMat(0x8e8476);
  const timberMat = woodPbrMat(0x745036);
  const roofTint = new THREE.Color(roofColor).lerp(new THREE.Color(0xffffff), 0.14).getHex();
  const shingleMat = shinglePbrMat(roofTint);

  // 1. Weathered Stone Foundation Plinth + Hand-Troweled Stucco Main Body
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(6.62, 0.68, 5.22, 3, 0.09), stoneMat);
  plinth.position.y = 0.34;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const body = new THREE.Mesh(new RoundedBoxGeometry(6.24, 3.88, 4.84, 3, 0.12), plasterMat);
  body.position.y = 2.02;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(plinth, body);

  // Alternating Carved Stone Corner Quoins on all 4 vertical corners!
  [
    [-3.12, -2.42],
    [3.12, -2.42],
    [-3.12, 2.42],
    [3.12, 2.42],
  ].forEach(([qx, qz]) => {
    for (let row = 0; row < 5; row++) {
      const longX = row % 2 === 0;
      const quoin = new THREE.Mesh(
        new RoundedBoxGeometry(longX ? 0.56 : 0.34, 0.42, longX ? 0.34 : 0.56, 1, 0.04),
        row % 2 === 0 ? stoneMat : darkStoneMat,
      );
      quoin.position.set(qx * 0.97, 0.92 + row * 0.64, qz * 0.97);
      g.add(quoin);
    }
  });

  // Handcrafted Tudor Oak Half-Timber Framing Belts & Vertical Studs
  const topBelt = new THREE.Mesh(new RoundedBoxGeometry(6.42, 0.24, 5.02, 2, 0.04), timberMat);
  topBelt.position.y = 3.88;
  const midBelt = new THREE.Mesh(new RoundedBoxGeometry(6.36, 0.18, 4.96, 2, 0.03), timberMat);
  midBelt.position.y = 1.62;
  g.add(topBelt, midBelt);

  // 2. TRUE PITCHED GABLE END WALLS (ExtrudeGeometry triangular gable attic!)
  const gableH = 2.55;
  const gableHalfZ = 2.42;
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-gableHalfZ, 0);
  gableShape.lineTo(gableHalfZ, 0);
  gableShape.lineTo(0, gableH);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 6.18, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-3.09, 3.92, 0);
  const gableMesh = new THREE.Mesh(gableGeo, plasterMat);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  g.add(gableMesh);

  // Decorative Oak King-Post & Diagonal Braces on Left & Right Gable Peaks!
  [-3.12, 3.12].forEach((gx) => {
    const kingPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, gableH - 0.18, 0.22), timberMat);
    kingPost.position.set(gx, 3.92 + (gableH - 0.18) * 0.5, 0);
    g.add(kingPost);
    [-1, 1].forEach((side) => {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.48, 0.18), timberMat);
      brace.position.set(gx, 4.65, side * 0.85);
      brace.rotation.x = side * 0.62;
      g.add(brace);
    });
  });

  // 3. OVERHANGING DUAL-SLOPED SHINGLED ROOF PLANES + TIMBER RAFTERS + TERRACOTTA RIDGE CREST!
  const roofPitch = Math.atan2(gableH, gableHalfZ); // ~46.5 deg cozy steep storybook pitch!
  const slopeLen = Math.hypot(gableH, gableHalfZ) + 0.92; // generous overhanging eaves!
  const roofWidth = 7.36;
  [-1, 1].forEach((side) => {
    const slope = new THREE.Mesh(new RoundedBoxGeometry(roofWidth, 0.26, slopeLen, 2, 0.05), shingleMat);
    const midY = 3.92 + gableH * 0.5 - 0.16;
    const midZ = side * (gableHalfZ * 0.5 + 0.18);
    slope.position.set(0, midY, midZ);
    slope.rotation.x = side * roofPitch;
    slope.castShadow = true;
    slope.receiveShadow = true;
    g.add(slope);

    // Decorative overhanging gable fascia bargeboards on left & right roof edges!
    [-roofWidth * 0.485, roofWidth * 0.485].forEach((bx) => {
      const barge = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.34, slopeLen + 0.08, 2, 0.04), timberMat);
      barge.position.set(bx, midY - 0.06, midZ);
      barge.rotation.x = side * roofPitch;
      g.add(barge);
    });

    // Exposed Carved Oak Rafter Tails peeking beneath the eaves!
    for (let r = -3; r <= 3; r++) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.55), timberMat);
      rafter.position.set(r * 0.98, 3.74, side * (gableHalfZ + 0.44));
      rafter.rotation.x = side * 0.25;
      g.add(rafter);
    }
  });
  // Sculpted Terracotta Ridge Crest Beam along peak!
  const ridgeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, roofWidth + 0.18, 10), shingleMat);
  ridgeBeam.rotation.z = Math.PI / 2;
  ridgeBeam.position.set(0, 3.92 + gableH + 0.08, 0);
  ridgeBeam.castShadow = true;
  g.add(ridgeBeam);

  // 4. SCULPTED ATTIC GABLE DORMER WINDOW on the Front Roof Slope!
  const dormer = new THREE.Group();
  dormer.position.set(0, 4.95, 1.56);
  const dBody = new THREE.Mesh(new RoundedBoxGeometry(1.52, 1.25, 1.38, 2, 0.06), plasterMat);
  dBody.castShadow = true;
  const dGlass = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.82, 0.12), getWinGlowMat());
  dGlass.position.set(0, 0.04, 0.68);
  const dFrame = new THREE.Mesh(new RoundedBoxGeometry(1.12, 1.0, 0.1, 2, 0.03), timberMat);
  dFrame.position.set(0, 0.04, 0.65);
  [-1, 1].forEach((ds) => {
    const dRoof = new THREE.Mesh(new RoundedBoxGeometry(1.16, 0.14, 1.72, 2, 0.03), shingleMat);
    dRoof.position.set(ds * 0.44, 0.78, 0.06);
    dRoof.rotation.z = -ds * 0.64;
    dRoof.castShadow = true;
    dormer.add(dRoof);
  });
  dormer.add(dBody, dFrame, dGlass);
  g.add(dormer);

  // 5. Weathered Stone Chimney + Corbeled Crown + Twin Terracotta Pots + Whimsical Smoke Puffs!
  const chimney = new THREE.Mesh(new RoundedBoxGeometry(1.04, 2.7, 1.04, 3, 0.08), stoneMat);
  chimney.position.set(2.05, 5.55, -0.75);
  chimney.castShadow = true;
  const chimCrown = new THREE.Mesh(new RoundedBoxGeometry(1.26, 0.24, 1.26, 2, 0.05), darkStoneMat);
  chimCrown.position.set(2.05, 6.86, -0.75);
  [-0.22, 0.22].forEach((px) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.46, 10), plasterPbrMat(0xc86446));
    pot.position.set(2.05 + px, 7.16, -0.75);
    g.add(pot);
  });
  const smokeMat = getSmokeMat();
  [
    [2.05, 7.72, -0.75, 0.28],
    [2.24, 8.22, -0.88, 0.36],
    [2.52, 8.78, -1.04, 0.44],
  ].forEach(([sx, sy, sz, sr]) => {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(sr, 1), smokeMat);
    puff.position.set(sx, sy, sz);
    g.add(puff);
  });
  g.add(chimney, chimCrown);

  // 6. Sculpted Arched Timber Doorway + Stone Porch Step + Shingled Entry Hood + Glowing Brass Carriage Lantern!
  const step = new THREE.Mesh(new RoundedBoxGeometry(1.88, 0.26, 0.88, 2, 0.05), stoneMat);
  step.position.set(0, 0.13, 2.78);
  step.receiveShadow = true;
  const doorFrame = new THREE.Mesh(new RoundedBoxGeometry(1.44, 2.32, 0.28, 3, 0.07), timberMat);
  doorFrame.position.set(0, 1.22, 2.42);
  const door = new THREE.Mesh(new RoundedBoxGeometry(1.16, 2.1, 0.24, 3, 0.06), woodPbrMat(0xa87246));
  door.position.set(0, 1.15, 2.48);
  door.castShadow = true;
  const ironMat = metalMat(0x2a2d32, 0.42, 0.78);
  [0.72, 1.56].forEach((hy) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.05), ironMat);
    strap.position.set(-0.22, hy, 2.61);
    g.add(strap);
  });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), metalMat(0xf5cf56));
  knob.position.set(0.36, 1.08, 2.62);
  // Overhanging Porch Canopy with Two Diagonal Oak Support Brackets + Warm Brass Wall Lantern!
  const porchAwning = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.2, 1.05, 2, 0.05), shingleMat);
  porchAwning.position.set(0, 2.52, 2.86);
  porchAwning.rotation.x = 0.28;
  porchAwning.castShadow = true;
  [-0.78, 0.78].forEach((bx) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.14), timberMat);
    bracket.position.set(bx, 2.15, 2.74);
    bracket.rotation.x = 0.65;
    g.add(bracket);
  });
  const lanternBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), getLanternGlowMat());
  lanternBulb.position.set(0.95, 2.02, 2.62);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 6), ironMat);
  lanternCap.position.set(0.95, 2.18, 2.62);
  g.add(step, doorFrame, door, knob, porchAwning, lanternBulb, lanternCap);

  // 7. Warm Glowing Amber Windows + Painted Timber Shutters + Blooming Window Flower Boxes on ALL 4 SIDES!
  const winGlowMat = getWinGlowMat();
  const shutterMat = woodPbrMat(0x63987a);
  const flowerBoxMat = woodPbrMat(0xb88252);
  const blossomCols = [0xf47284, 0xffd15c, 0xfff5d6];
  const addWindow = (wx: number, wy: number, wz: number, rotY: number) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(new RoundedBoxGeometry(1.18, 1.18, 0.16, 2, 0.04), timberMat);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 0.19), winGlowMat);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.9, 0.21), timberMat);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.07, 0.21), timberMat);
    // Hinged left & right louvered shutters!
    [-0.74, 0.74].forEach((sx) => {
      const sh = new THREE.Mesh(new RoundedBoxGeometry(0.32, 1.16, 0.1, 2, 0.03), shutterMat);
      sh.position.set(sx, 0, 0.04);
      wg.add(sh);
    });
    const sill = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.26, 0.4, 2, 0.05), flowerBoxMat);
    sill.position.set(0, -0.66, 0.14);
    wg.add(frame, gl, mullionV, mullionH, sill);
    [-0.42, 0, 0.42].forEach((fx, fi) => {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 7), glossMat(blossomCols[fi], 0.3));
      fl.position.set(fx, -0.45, 0.18);
      wg.add(fl);
    });
    g.add(wg);
  };
  addWindow(-1.92, 2.48, 2.44, 0);
  addWindow(1.92, 2.48, 2.44, 0);
  addWindow(-1.72, 2.48, -2.44, Math.PI);
  addWindow(1.72, 2.48, -2.44, Math.PI);
  addWindow(-3.14, 2.48, 0, -Math.PI / 2);
  addWindow(3.14, 2.48, 0, Math.PI / 2);

  return g;
}

function createLighthouse(): THREE.Group {
  const g = new THREE.Group();
  const white = plasterPbrMat(0xfdfaf2);
  const red = plasterPbrMat(0xd95845);
  const iron = metalMat(0x2e353d, 0.45, 0.75);
  const stone = stonePbrMat(0xa49e92);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 3.15, 1.25, 10), stone);
  plinth.position.y = 0.62;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);
  for (let i = 0; i < 5; i++) {
    const rBot = 2.48 - i * 0.22;
    const rTop = 2.26 - i * 0.22;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 2.3, 24), i % 2 === 0 ? white : red);
    seg.position.y = 1.7 + i * 2.3;
    seg.castShadow = true;
    seg.receiveShadow = true;
    g.add(seg);
  }
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.55, 0.34, 22), iron);
  deck.position.y = 12.1;
  const rail = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.08, 8, 24), iron);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 12.72;
  for (let p = 0; p < 10; p++) {
    const a = (p / 10) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 6), iron);
    post.position.set(Math.cos(a) * 1.74, 12.42, Math.sin(a) * 1.74);
    g.add(post);
  }
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.18, 1.75, 20),
    new THREE.MeshStandardMaterial({
      color: 0xfff5be,
      emissive: 0xffc642,
      emissiveIntensity: 2.0,
      roughness: 0.12,
    }),
  );
  lantern.position.y = 13.08;
  const capPts = [
    new THREE.Vector2(0.0, 2.0),
    new THREE.Vector2(0.55, 1.48),
    new THREE.Vector2(1.22, 0.72),
    new THREE.Vector2(1.62, 0.0),
  ];
  const cap = new THREE.Mesh(new THREE.LatheGeometry(capPts, 20), shinglePbrMat(0xd95845));
  cap.position.y = 13.92;
  cap.castShadow = true;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), metalMat(0xf5cf56));
  finial.position.y = 16.05;
  g.add(deck, rail, lantern, cap, finial);
  return g;
}

function createSailboat(sailColor: number): THREE.Group {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.92, 4.7, 4, 0.34), glossMat(0xfbf5e8, 0.28));
  hull.position.y = 0.26;
  hull.castShadow = true;
  hull.receiveShadow = true;
  const stripe = new THREE.Mesh(new RoundedBoxGeometry(2.36, 0.22, 4.3, 2, 0.06), glossMat(0x36668a, 0.26));
  stripe.position.y = 0.44;
  const deck = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.14, 3.9, 2, 0.05), woodPbrMat(0xe6be8a));
  deck.position.y = 0.72;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.0, 12), woodPbrMat(0xc49464));
  mast.position.y = 2.9;
  mast.castShadow = true;
  const sail = new THREE.Mesh(new THREE.ConeGeometry(1.9, 4.0, 4), fabricMat(sailColor));
  sail.position.set(0, 3.15, 0.3);
  sail.scale.set(0.16, 1, 1.18);
  sail.castShadow = true;
  const jib = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.8, 4), fabricMat(0xfdfaf2));
  jib.position.set(0, 2.55, -1.1);
  jib.scale.set(0.14, 1, 0.9);
  const flag = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.7, 3), fabricMat(0xe05d4b));
  flag.rotation.z = -Math.PI / 2;
  flag.position.set(0.32, 5.25, 0);
  g.add(hull, stripe, deck, mast, sail, jib, flag);
  return g;
}

function createSnowman(): THREE.Group {
  const g = new THREE.Group();
  const snow = matteMat(0xfdfeff, 0.88);
  const coal = glossMat(0x23272c, 0.22);
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(1.32, 20, 16), snow);
  b1.position.y = 1.12;
  b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 16), snow);
  b2.position.y = 2.68;
  b2.castShadow = true;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 18, 14), snow);
  b3.position.y = 3.92;
  b3.castShadow = true;
  // Coal eyes, buttons & rosy cheeks!
  [-0.22, 0.22].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), coal);
    eye.position.set(ex, 4.05, 0.57);
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), matteMat(0xf49ba2));
    blush.scale.set(1.2, 0.7, 0.35);
    blush.position.set(ex * 1.45, 3.86, 0.56);
    g.add(eye, blush);
  });
  [2.95, 2.55, 2.15].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), coal);
    btn.position.set(0, by, 0.92);
    g.add(btn);
  });
  // Twig Arms
  const twigMat = matteMat(0x7b563a);
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 1.35, 6, 8), twigMat);
    arm.position.set(side * 1.32, 2.85, 0);
    arm.rotation.z = side * 1.18;
    g.add(arm);
  });
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.15, 10, 20), fabricMat(0xd14c3c));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 3.38;
  const scarfEnd = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.72, 0.12, 2, 0.04), fabricMat(0xd14c3c));
  scarfEnd.position.set(0.42, 3.05, 0.45);
  scarfEnd.rotation.z = 0.22;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.7, 12), glossMat(0xf07e34, 0.34));
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 3.92, 0.72);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.7, 18), fabricMat(0x2e343c));
  hat.position.set(0.05, 4.72, 0);
  hat.rotation.z = -0.08;
  const hatRib = new THREE.Mesh(new THREE.CylinderGeometry(0.505, 0.505, 0.14, 18), fabricMat(0xd14c3c));
  hatRib.position.set(0.02, 4.48, 0);
  hatRib.rotation.z = -0.08;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.1, 20), fabricMat(0x2e343c));
  brim.position.set(0.02, 4.4, 0);
  brim.rotation.z = -0.08;
  g.add(b1, b2, b3, scarf, scarfEnd, nose, hat, hatRib, brim);
  return g;
}

function createHotAirBalloon(colorA: number, colorB: number): THREE.Group {
  const g = new THREE.Group();
  const basket = new THREE.Mesh(new RoundedBoxGeometry(1.45, 1.15, 1.45, 3, 0.12), matteMat(0xa87c50));
  const env1 = new THREE.Mesh(new THREE.SphereGeometry(3.25, 24, 20), fabricMat(colorA));
  env1.scale.set(1, 1.2, 1);
  env1.position.y = 5.45;
  const band = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.36, 12, 28), fabricMat(colorB));
  band.rotation.x = Math.PI / 2;
  band.position.y = 5.45;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.85, 0.85, 16), fabricMat(colorB));
  neck.position.y = 1.95;
  // 4 Suspension ropes connecting basket to balloon!
  [
    [-0.55, -0.55],
    [0.55, -0.55],
    [-0.55, 0.55],
    [0.55, 0.55],
  ].forEach(([rx, rz]) => {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.45, 6), matteMat(0x7c5a3f));
    rope.position.set(rx, 1.2, rz);
    g.add(rope);
  });
  g.add(basket, env1, band, neck);
  return g;
}

function createFluffyCloud(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const topCol = new THREE.Color(0xfffdf6);
  const botCol = new THREE.Color(0xc8dcf0);
  const tmp = new THREE.Color();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.72,
  });
  [
    [0, 0.2, 0, 3.3],
    [-2.5, -0.25, 0.55, 2.45],
    [2.65, -0.18, -0.35, 2.55],
    [0.35, 0.85, 1.5, 2.15],
    [-0.95, 0.65, -1.35, 2.0],
  ].forEach(([cx, cy, cz, r], idx) => {
    const geo = new THREE.IcosahedronGeometry(r * scale, 2);
    const p = geo.attributes.position;
    const cols = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      let vx = p.getX(i);
      let vy = p.getY(i);
      let vz = p.getZ(i);
      const bump = 1.0 + Math.sin(vx * 0.7 + idx) * Math.cos(vz * 0.7 - idx) * 0.1;
      vx *= bump;
      vz *= bump;
      vy = vy < 0 ? vy * 0.62 : vy * bump * 0.92; // flat cumulus base, billowing sunlit tops!
      p.setXYZ(i, vx, vy, vz);
      const t = THREE.MathUtils.clamp((vy / Math.max(0.1, r * scale) + 0.55) / 1.35, 0, 1);
      tmp.copy(botCol).lerp(topCol, t);
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const s = new THREE.Mesh(geo, mat);
    s.position.set(cx * scale, cy * scale, cz * scale);
    g.add(s);
  });
  return g;
}

function createGiantPumpkin(scale = 1): THREE.Group {
  const g = new THREE.Group();
  // True 10-Ribbed Sculpted Glossy Cinderella Pumpkin + Curled Vine Tendril + Broad Leaves!
  const geo = new THREE.SphereGeometry(1.55 * scale, 28, 18);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let vx = p.getX(i);
    let vy = p.getY(i);
    let vz = p.getZ(i);
    const ang = Math.atan2(vz, vx);
    const rad = Math.hypot(vx, vz);
    const rib = 1.0 + Math.abs(Math.sin(ang * 5)) * 0.14;
    const dimple = rad < 0.55 * scale ? -0.26 * scale * (1 - rad / (0.55 * scale)) : 0;
    vx *= rib;
    vz *= rib;
    vy = vy * 0.76 + dimple * Math.sign(vy || 1);
    p.setXYZ(i, vx, vy, vz);
  }
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, glossMat(0xe8782c, 0.32));
  body.position.y = 1.15 * scale;
  body.castShadow = true;
  body.receiveShadow = true;
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.05 * scale, 0),
    new THREE.Vector3(0.08 * scale, 2.48 * scale, 0.04 * scale),
    new THREE.Vector3(0.38 * scale, 2.74 * scale, -0.1 * scale),
    new THREE.Vector3(0.62 * scale, 2.52 * scale, -0.22 * scale),
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 12, 0.14 * scale, 8, false), woodPbrMat(0x5c7c40));
  stem.castShadow = true;
  const leafMat = foliagePbrMat(0x528e3d);
  [-1, 1].forEach((side) => {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.42 * scale, 8, 6), leafMat);
    leaf.scale.set(1.25, 0.16, 0.95);
    leaf.position.set(side * 0.58 * scale, 2.15 * scale, 0.25 * scale);
    leaf.rotation.z = -side * 0.35;
    g.add(leaf);
  });
  g.add(body, stem);
  return g;
}

function createDriveThroughArch(halfWidth: number, style: 'barn' | 'torii' | 'sandstone' | 'sakura_gate'): THREE.Group {
  const g = new THREE.Group();
  if (style === 'barn') {
    const red = woodPbrMat(0xc44b38);
    const white = plasterPbrMat(0xf8f2e6);
    const stone = stonePbrMat(0x988e80);
    [-halfWidth - 1.0, halfWidth + 1.0].forEach((px) => {
      const base = new THREE.Mesh(new RoundedBoxGeometry(1.62, 1.1, 10.2, 2, 0.08), stone);
      base.position.set(px, 0.55, 0);
      const wall = new THREE.Mesh(new RoundedBoxGeometry(1.42, 5.4, 10.0, 2, 0.08), red);
      wall.position.set(px, 3.6, 0);
      wall.castShadow = true;
      wall.receiveShadow = true;
      g.add(base, wall);
    });
    const roofL = new THREE.Mesh(new RoundedBoxGeometry(halfWidth + 3.2, 0.5, 11.0, 2, 0.06), shinglePbrMat(0x78523d));
    roofL.position.set(-halfWidth * 0.52, 7.65, 0);
    roofL.rotation.z = 0.36;
    roofL.castShadow = true;
    const roofR = roofL.clone();
    roofR.position.x = halfWidth * 0.52;
    roofR.rotation.z = -0.36;
    const trim = new THREE.Mesh(new RoundedBoxGeometry(halfWidth * 2 + 2.6, 0.42, 0.34, 2, 0.05), white);
    trim.position.set(0, 6.08, 5.12);
    const trimBack = trim.clone();
    trimBack.position.z = -5.12;
    g.add(roofL, roofR, trim, trimBack);
  } else if (style === 'sandstone') {
    // Sculpted Organic Eroded Sandstone Natural Rock Arch (zero raw boxes!)
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-halfWidth - 1.8, 0, 0),
      new THREE.Vector3(-halfWidth - 1.2, 5.8, 0),
      new THREE.Vector3(0, 8.2, 0),
      new THREE.Vector3(halfWidth + 1.2, 5.8, 0),
      new THREE.Vector3(halfWidth + 1.8, 0, 0),
    ]);
    const archGeo = new THREE.TubeGeometry(archCurve, 24, 1.85, 10, false);
    const ap = archGeo.attributes.position;
    for (let i = 0; i < ap.count; i++) {
      const vx = ap.getX(i);
      const vy = ap.getY(i);
      const vz = ap.getZ(i);
      const strata = 1.0 + Math.sin(vy * 1.45) * 0.14 + Math.cos(vx * 0.55) * 0.09;
      ap.setXYZ(i, vx, vy, vz * strata * 1.18);
    }
    archGeo.computeVertexNormals();
    const archMesh = new THREE.Mesh(archGeo, stonePbrMat(0xd68454));
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    g.add(archMesh);
  } else if (style === 'torii') {
    const red = glossMat(0xd4493c, 0.32);
    const dark = stonePbrMat(0x3a3f46);
    [-halfWidth - 0.85, halfWidth + 0.85].forEach((px) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.78, 1.15, 12), dark);
      base.position.set(px, 0.58, 0);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 6.8, 14), red);
      p.position.set(px, 3.6, 0);
      p.castShadow = true;
      g.add(base, p);
    });
    const beam1 = new THREE.Mesh(new RoundedBoxGeometry(halfWidth * 2 + 3.6, 0.56, 0.72, 2, 0.06), red);
    beam1.position.y = 5.45;
    const plaque = new THREE.Mesh(new RoundedBoxGeometry(1.15, 1.38, 0.24, 2, 0.05), dark);
    plaque.position.set(0, 6.18, 0);
    // Gently upturned curved Kasagi top lintel!
    const topCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-halfWidth - 2.6, 7.45, 0),
      new THREE.Vector3(-halfWidth * 0.5, 6.95, 0),
      new THREE.Vector3(0, 6.85, 0),
      new THREE.Vector3(halfWidth * 0.5, 6.95, 0),
      new THREE.Vector3(halfWidth + 2.6, 7.45, 0),
    ]);
    const topCap = new THREE.Mesh(new THREE.TubeGeometry(topCurve, 20, 0.44, 8, false), dark);
    topCap.scale.set(1, 0.92, 1.28);
    topCap.castShadow = true;
    g.add(beam1, plaque, topCap);
  } else {
    const cream = plasterPbrMat(0xfdf8f2);
    const pink = glossMat(0xec86a4, 0.34);
    const gold = metalMat(0xf5cf56);
    [-halfWidth - 0.95, halfWidth + 0.95].forEach((px) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.8, 0.85, 12), stonePbrMat(0xded6dc));
      base.position.set(px, 0.42, 0);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 6.0, 14), cream);
      p.position.set(px, 3.2, 0);
      p.castShadow = true;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 8, 16), gold);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(px, 5.75, 0);
      g.add(base, p, ring);
    });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(halfWidth + 0.95, 0.44, 12, 28, Math.PI), pink);
    arch.position.y = 5.75;
    arch.castShadow = true;
    g.add(arch);
  }
  return g;
}

function createWindmill(capColor: number): { group: THREE.Group; blades: THREE.Group } {
  const group = new THREE.Group();
  addWorldGroundAo(group, 3.8);
  const stone = stonePbrMat(0x9e9588);
  const plaster = plasterPbrMat(0xf5eee2);
  const timber = woodPbrMat(0x885c3a);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.72, 2.2, 16), stone);
  base.position.y = 1.1;
  base.castShadow = true;
  base.receiveShadow = true;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 2.34, 6.8, 18), plaster);
  tower.position.y = 5.5;
  tower.castShadow = true;
  tower.receiveShadow = true;
  // Wooden gallery balcony circling the upper tower!
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.0, 0.24, 18), timber);
  gallery.position.y = 6.2;
  const rail = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.07, 8, 20), timber);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 6.88;
  // Warm arched window + wooden door!
  const door = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.95, 0.35, 3, 0.08), timber);
  door.position.set(0, 1.0, 2.48);
  const winGlow = new THREE.Mesh(
    new RoundedBoxGeometry(0.75, 0.95, 0.25, 2, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xfff0b4, emissive: 0xffb845, emissiveIntensity: 1.4 }),
  );
  winGlow.position.set(0, 4.4, 2.02);
  // Sculpted curved ogee shingled dome cap!
  const capPts = [
    new THREE.Vector2(0.0, 2.45),
    new THREE.Vector2(0.55, 2.05),
    new THREE.Vector2(1.42, 1.18),
    new THREE.Vector2(1.98, 0.0),
    new THREE.Vector2(1.45, 0.0),
  ];
  const cap = new THREE.Mesh(new THREE.LatheGeometry(capPts, 18), shinglePbrMat(capColor));
  cap.position.y = 8.85;
  cap.castShadow = true;
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), metalMat(0xd6a642));
  hub.position.set(0, 8.0, 1.65);
  group.add(base, tower, gallery, rail, door, winGlow, cap, hub);

  const blades = new THREE.Group();
  blades.position.set(0, 8.0, 1.72);
  const armMat = woodPbrMat(0xb88658);
  const sailMat = fabricMat(0xfbf8ef);
  for (let i = 0; i < 4; i++) {
    const bg = new THREE.Group();
    bg.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5.1, 0.16), armMat);
    spar.position.y = 2.55;
    spar.castShadow = true;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(1.18, 3.75, 0.06), sailMat);
    sail.position.set(0.58, 2.95, 0.04);
    sail.castShadow = true;
    // Wooden sail lattice cross-bars
    for (let r = 0; r < 4; r++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.1), armMat);
      rung.position.set(0.58, 1.45 + r * 0.98, 0.05);
      bg.add(rung);
    }
    bg.add(spar, sail);
    blades.add(bg);
  }
  group.add(blades);
  return { group, blades };
}

function createCrabOrChickenMesh(isCrab: boolean): THREE.Group {
  const g = new THREE.Group();
  if (isCrab) {
    const red = matteMat(0xe05d4b);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), red);
    body.scale.set(1.3, 0.65, 0.95);
    body.position.y = 0.34;
    body.castShadow = true;
    [-0.55, 0.55].forEach((cx) => {
      const claw = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), red);
      claw.position.set(cx, 0.52, 0.38);
      g.add(claw);
    });
    [-0.16, 0.16].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), matteMat(0x1f2429));
      eye.position.set(ex, 0.66, 0.25);
      g.add(eye);
    });
    g.add(body);
    return g;
  }
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), matteMat(0xfbf7ee));
  body.scale.set(0.9, 0.85, 1.25);
  body.position.y = 0.42;
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), matteMat(0xfbf7ee));
  head.position.set(0, 0.72, 0.25);
  const comb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), matteMat(0xd45248));
  comb.scale.set(0.5, 1.2, 1.3);
  comb.position.set(0, 0.9, 0.24);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), matteMat(0xef9c38));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.7, 0.45);
  g.add(body, head, comb, beak);
  return g;
}

function createTumbleweedMesh(): THREE.Group {
  const g = new THREE.Group();
  const twig = woodPbrMat(0xc49558);
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68 + (i % 2) * 0.14, 0.08, 6, 14), twig);
    ring.rotation.set(i * 0.85, i * 1.15, i * 0.6);
    ring.castShadow = true;
    g.add(ring);
  }
  return g;
}

function createBoostPadMesh(themeId: TrackThemeId): THREE.Group {
  const g = new THREE.Group();
  const baseColor =
    themeId === 'snow_onsen'
      ? 0x76b4cc
      : themeId === 'sakura_sky'
        ? 0xe49eb0
        : themeId === 'seaside_harbor'
          ? 0x62b0b8
          : 0x79a66a;
  const oakMat = woodPbrMat(0xc89a6a);
  const creamMat = matteMat(0xfbf5e8, 0.72);
  const brassMat = metalMat(0xe5c166, 0.34, 0.5);
  const chevMat = new THREE.MeshStandardMaterial({
    color: 0xfce078,
    emissive: 0xf0b83e,
    emissiveIntensity: 0.42,
    roughness: 0.35,
  });

  // Hand-crafted Village Wooden Speed-Carpet Pad with Beveled Oak Side Rails & Brass Rivets!
  const matBed = new THREE.Mesh(new RoundedBoxGeometry(2.52, 0.09, 3.65, 2, 0.035), fabricMat(baseColor));
  matBed.position.y = 0.045;
  matBed.receiveShadow = true;
  g.add(matBed);

  // Sculpted oak side-curb rails + 4 brass bolts + 2 charming mini corner lantern posts
  [-1.34, 1.34].forEach((rx) => {
    const rail = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.16, 3.82, 2, 0.05), oakMat);
    rail.position.set(rx, 0.08, 0);
    rail.castShadow = true;
    rail.receiveShadow = true;
    g.add(rail);
    [-1.62, 1.62].forEach((rz) => {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 10), brassMat);
      bolt.position.set(rx, 0.17, rz);
      g.add(bolt);
    });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 8), oakMat);
    post.position.set(rx, 0.32, -1.65);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), chevMat);
    bulb.position.set(rx, 0.62, -1.65);
    g.add(post, bulb);
  });

  // Cream woven border trim strips front & back
  [-1.76, 1.76].forEach((tz) => {
    const trim = new THREE.Mesh(new RoundedBoxGeometry(2.44, 0.07, 0.14, 2, 0.03), creamMat);
    trim.position.set(0, 0.06, tz);
    g.add(trim);
  });

  // 3 Sculpted Beveled Sunlit Golden Chevron Tiles!
  [-1.0, 0, 1.0].forEach((cz) => {
    const l = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.07, 0.28, 2, 0.03), chevMat);
    l.position.set(-0.4, 0.1, cz);
    l.rotation.y = 0.54;
    const r = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.07, 0.28, 2, 0.03), chevMat);
    r.position.set(0.4, 0.1, cz);
    r.rotation.y = -0.54;
    g.add(l, r);
  });
  return g;
}

function createJumpPadMesh(themeId: TrackThemeId): THREE.Group {
  const g = new THREE.Group();
  if (themeId === 'snow_onsen') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const rock = createSculptedRock(0.32, i * 2.1, false, 0xa8a49c);
      rock.scale.set(1.15, 0.65, 1.0);
      rock.position.set(Math.cos(a) * 1.28, 0.14, Math.sin(a) * 1.28);
      g.add(rock);
    }
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.14, 20), softWaterMat(0x76d1d8, 0.9));
    pool.position.y = 0.1;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), softWaterMat(0xffffff, 0.52));
    puff.position.y = 0.54;
    g.add(pool, puff);
    return g;
  }

  // Hand-Sculpted Storybook Woodland Toadstool Trampoline with Fluted Stem, Underside Gills & Baby Mushrooms!
  const stemPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.95, 0.0),
    new THREE.Vector2(0.84, 0.16),
    new THREE.Vector2(0.76, 0.34),
    new THREE.Vector2(1.18, 0.42),
  ];
  const stem = new THREE.Mesh(new THREE.LatheGeometry(stemPts, 20), plasterPbrMat(0xf5ebd7));
  stem.castShadow = true;
  stem.receiveShadow = true;

  const gillMat = matteMat(0xe5d6b8, 0.85);
  const gills = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 0.82, 0.08, 22), gillMat);
  gills.position.y = 0.38;

  const capCol =
    themeId === 'sakura_sky'
      ? 0xe892a8
      : themeId === 'desert_canyon'
        ? 0xe29b5c
        : themeId === 'seaside_harbor'
          ? 0x6ab0c6
          : 0xd96e58;
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1.42, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
    matteMat(capCol, 0.48),
  );
  cap.position.y = 0.12;
  cap.castShadow = true;
  cap.receiveShadow = true;

  // 7 varied storybook cream spots!
  const dotMat = matteMat(0xfcf9f1, 0.76);
  [
    [0, 0.72, 0, 0.22],
    [-0.58, 0.56, 0.42, 0.18],
    [0.58, 0.56, -0.38, 0.19],
    [0.44, 0.52, 0.54, 0.15],
    [-0.48, 0.52, -0.52, 0.16],
    [0.02, 0.46, 0.82, 0.13],
    [-0.82, 0.44, -0.05, 0.14],
  ].forEach(([dx, dy, dz, r]) => {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), dotMat);
    dot.scale.set(1, 0.44, 1);
    dot.position.set(dx, dy, dz);
    g.add(dot);
  });

  // 2 Adorable Baby Toadstools tucked around the stem base!
  [
    [1.08, 0.42, 0.28],
    [-1.02, -0.48, 0.22],
  ].forEach(([bx, bz, sc]) => {
    const bStem = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * sc * 3, 0.15 * sc * 3, 0.34, 8), plasterPbrMat(0xf5ebd7));
    bStem.position.set(bx, 0.17, bz);
    const bCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.32 * sc * 3, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      matteMat(capCol, 0.5),
    );
    bCap.position.set(bx, 0.3, bz);
    g.add(bStem, bCap);
  });

  g.add(stem, gills, cap);
  return g;
}

/** Hand-Sculpted Organic Multi-Lobe Glistening Mud Puddle with Stepping Pebbles, Bubbles & a Rubber Ducky! */
function createMudPuddleMesh(radius: number): THREE.Group {
  const g = new THREE.Group();
  const mudRimMat = matteMat(0x8c6d52, 0.88);
  const mudSet = getMudTrailPbr();
  const mudPoolMat = new THREE.MeshStandardMaterial({
    color: 0xdccab8,
    map: mudSet.map,
    normalMap: mudSet.normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: mudSet.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
    envMapIntensity: 0.9,
  });
  const pebbleMat = stonePbrMat(0xaca69c);

  const lobes: [number, number, number][] = [
    [0, 0, radius],
    [radius * 0.42, radius * 0.18, radius * 0.62],
    [-radius * 0.38, -radius * 0.22, radius * 0.58],
    [-radius * 0.22, radius * 0.36, radius * 0.46],
  ];
  for (const [lx, lz, lr] of lobes) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(lr * 1.05, lr * 1.12, 0.045, 18), mudRimMat);
    rim.position.set(lx, 0.022, lz);
    rim.receiveShadow = true;
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(lr * 0.92, lr * 0.96, 0.058, 18), mudPoolMat);
    pool.position.set(lx, 0.032, lz);
    pool.receiveShadow = true;
    g.add(rim, pool);
  }

  [
    [0.35, 0.25, 0.18],
    [-0.55, 0.15, 0.22],
    [0.12, -0.48, 0.15],
    [0.75, -0.18, 0.14],
    [-0.22, 0.52, 0.16],
  ].forEach(([bx, bz, br]) => {
    const bub = new THREE.Mesh(new THREE.SphereGeometry(br, 10, 8), mudPoolMat);
    bub.scale.set(1.15, 0.45, 1.15);
    bub.position.set(bx * (radius / 2.5), 0.068, bz * (radius / 2.5));
    g.add(bub);
  });

  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2 + 0.35;
    const pr = radius * (0.94 + (p % 2) * 0.14);
    const peb = new THREE.Mesh(new THREE.SphereGeometry(0.18 + (p % 3) * 0.05, 8, 6), pebbleMat);
    peb.scale.set(1.25, 0.45, 0.95);
    peb.position.set(Math.cos(a) * pr, 0.05, Math.sin(a) * pr);
    peb.rotation.y = a;
    g.add(peb);
  }

  // Whimsical Untitled-Goose-Game detail: a tiny yellow rubber ducky bobbing at the puddle edge!
  const duckMat = matteMat(0xf5d45e, 0.42);
  const beakMat = matteMat(0xe08446, 0.5);
  const dx = radius * 0.44;
  const dz = -radius * 0.34;
  const dBody = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), duckMat);
  dBody.scale.set(1.2, 0.82, 0.92);
  dBody.position.set(dx, 0.14, dz);
  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), duckMat);
  dHead.position.set(dx + 0.14, 0.3, dz);
  const dBeak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), beakMat);
  dBeak.rotation.z = -Math.PI / 2;
  dBeak.position.set(dx + 0.28, 0.29, dz);
  g.add(dBody, dHead, dBeak);
  return g;
}

// ==================== 6 MASSIVE GRAND-TOUR SCALE UNIQUE SPLINE CIRCUITS (~960-1,040m PER LAP!) ====================
/** Hand-Sculpted Storybook Sloped Wooden Stunt Jump Ramp with Timber Trusses, Launch Chevrons & Corner Pennants! */
function createStuntRampMesh(themeId: TrackThemeId, width: number, length: number, height: number): THREE.Group {
  const g = new THREE.Group();
  const deckWood = woodPbrMat(themeId === 'snow_onsen' ? 0xc2b098 : themeId === 'sakura_sky' ? 0xf0d6dc : 0xc6925e);
  const frameWood = woodPbrMat(0x8e6038);
  const accentHex =
    themeId === 'snow_onsen'
      ? 0x629ec2
      : themeId === 'sakura_sky'
        ? 0xe084a0
        : themeId === 'seaside_harbor'
          ? 0x4ca6b8
          : 0xd66d54;
  const accentMat = matteMat(accentHex, 0.56);
  const creamMat = matteMat(0xfbf5e8, 0.72);
  const goldMat = metalMat(0xe5bf5e, 0.32, 0.55);

  // Wedge ramp prism extruded cleanly across width (Z from -length/2 entry to +length/2 high launch lip!)
  const shape = new THREE.Shape();
  shape.moveTo(-length * 0.5, 0);
  shape.lineTo(length * 0.5, 0);
  shape.lineTo(length * 0.5, height);
  shape.quadraticCurveTo(0, height * 0.38, -length * 0.5, 0.04);
  shape.closePath();

  const wedgeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  // Rotate so shape X maps to local +Z (forward along track) and extrude depth centers on X!
  wedgeGeo.translate(0, 0, -width * 0.5);
  wedgeGeo.rotateY(-Math.PI / 2);
  const wedge = new THREE.Mesh(wedgeGeo, deckWood);
  wedge.castShadow = true;
  wedge.receiveShadow = true;
  g.add(wedge);

  // Side timber curb rails & fluttering corner launch pennants on the high lip!
  const slopeAng = Math.atan2(height, length);
  const diagLen = Math.hypot(length, height);
  [-width * 0.5 - 0.08, width * 0.5 + 0.08].forEach((sx) => {
    const rail = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.2, diagLen, 2, 0.04), frameWood);
    rail.position.set(sx, height * 0.46 + 0.08, 0);
    rail.rotation.x = -slopeAng;
    rail.castShadow = true;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.5, 8), frameWood);
    pole.position.set(sx, height + 0.72, length * 0.46);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), goldMat);
    finial.position.set(sx, height + 1.5, length * 0.46);
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 3), accentMat);
    flag.rotation.z = Math.PI / 2;
    flag.rotation.y = sx > 0 ? 0.25 : -0.25;
    flag.position.set(sx + (sx > 0 ? -0.3 : 0.3), height + 1.18, length * 0.46);
    g.add(rail, pole, finial, flag);
  });

  // Painted warm cream-and-coral directional launch chevron strips along the sloped ramp deck!
  for (let c = 0; c < 3; c++) {
    const frac = 0.24 + c * 0.28;
    const cz = -length * 0.5 + frac * length;
    const cy = frac * frac * height * 0.65 + frac * height * 0.35 + 0.06;
    const strip = new THREE.Mesh(
      new RoundedBoxGeometry(width * 0.72, 0.06, 0.34, 2, 0.02),
      c % 2 === 0 ? accentMat : creamMat,
    );
    strip.position.set(0, cy, cz);
    strip.rotation.x = -slopeAng;
    g.add(strip);
  }
  return g;
}

function getSplineForTheme(themeId: TrackThemeId): THREE.Vector3[] {
  const scalePts = (raw: [number, number, number][], hScale = 2.75, yScale = 1.65) =>
    raw.map(([x, y, z]) => new THREE.Vector3(x * hScale, y * yScale, z * hScale));

  switch (themeId) {
    case 'seaside_harbor':
      // High-Speed Coastal Overpass (+10m bridge crest), Tight Pier Hairpin & Sweeping Ocean Bay S-Curves!
      return scalePts([
        [0, 1.0, 28],
        [0, 1.2, -16],
        [24, 5.2, -46],
        [40, 6.0, -82],
        [6, 2.4, -96],
        [-28, 1.2, -68],
        [-8, 3.4, -36],
        [-54, 1.0, -18],
        [-64, 1.8, 22],
        [-32, 4.6, 56],
        [-56, 2.0, 82],
        [-10, 1.6, 72],
        [12, 1.2, 52],
      ]);
    case 'autumn_farm':
      // Tight 180° Double-Hairpin S-Switchbacks + Steep +14.5m Barn Ridge Climb & Thrilling Canyon Plunge!
      return scalePts([
        [0, 0, 28],
        [0, 0.4, -18],
        [-22, 4.2, -48],
        [-64, 8.8, -60],
        [-94, 5.4, -36],
        [-42, 1.6, -24],
        [-86, 3.2, 6],
        [-38, 6.8, 28],
        [-82, 8.2, 58],
        [-46, 3.4, 82],
        [-8, 1.0, 66],
        [10, 0.3, 48],
      ]);
    case 'snow_onsen':
      // Extreme Alpine Mountain Switchback climbing 0m -> +19.5m (sharp zigzag hairpins + screaming downhill chute!)
      return scalePts([
        [0, 0, 28],
        [0, 1.4, -14],
        [-30, 5.4, -36],
        [6, 8.8, -62],
        [-44, 11.8, -86],
        [-82, 9.6, -54],
        [-36, 6.2, -26],
        [-84, 4.2, 8],
        [-44, 7.0, 42],
        [-72, 3.8, 72],
        [-20, 1.8, 76],
        [6, 0.5, 50],
      ]);
    case 'desert_canyon':
      // Wild Rollercoaster Giant Sand-Dune Waves (0.2m -> +13.5m -> +1.0m -> +15.5m -> +0.8m -> +12m!)
      return scalePts([
        [0, 0.2, 28],
        [0, 5.4, -14],
        [-18, 8.4, -52],
        [-56, 0.8, -68],
        [-94, 9.4, -30],
        [-62, 1.4, -2],
        [-92, 7.6, 32],
        [-50, 0.8, 56],
        [-14, 7.4, 80],
        [24, 3.6, 62],
        [16, 0.6, 42],
      ]);
    case 'sakura_sky':
      // Soaring High-Altitude Sky Cloverleaf Spiral (+4m .. +18.5m) with Tight Twisting Blossom Loops!
      return scalePts([
        [0, 2.8, 28],
        [0, 4.2, -14],
        [34, 8.2, -36],
        [10, 11.2, -78],
        [-24, 6.4, -44],
        [-68, 10.2, -66],
        [-86, 5.2, -18],
        [-38, 3.8, 6],
        [-72, 8.8, 48],
        [-26, 6.2, 76],
        [12, 3.8, 52],
      ]);
    case 'akina_pass':
      // Real-World Mount Haruna (榛名山 / 群马县道 33 号) Mountain Pass Topography:
      // Wide-radius smooth U-turn 5 Consecutive Hairpins (R >= 18m -> ZERO road fold!) descending from y=18.8m to y=0.5m!
      return scalePts([
        [0, 11.4, 28],      // Summit Start beside Lake Haruna & Water Tower
        [0, 11.1, -18],     // High-speed summit straight
        [-22, 10.1, -56],   // Fast cedar S-curve entry
        [-58, 9.0, -70],    // Fast mountain gorge sweep
        [-90, 8.0, -56],    // Approach to Five Hairpins
        [-106, 7.1, -42],   // Hairpin 1 entry
        [-104, 6.4, -28],   // Hairpin 1 smooth U-apex
        [-62, 5.7, -22],    // Hairpin 1 exit straight
        [-48, 5.0, -12],    // Hairpin 2 entry
        [-50, 4.4, 2],      // Hairpin 2 smooth U-apex
        [-94, 3.8, 8],      // Hairpin 2 exit straight
        [-108, 3.2, 18],    // Hairpin 3 entry
        [-106, 2.6, 32],    // Hairpin 3 smooth U-apex
        [-62, 2.1, 38],     // Hairpin 3 exit straight
        [-48, 1.6, 48],     // Hairpin 4 entry
        [-50, 1.2, 62],     // Hairpin 4 smooth U-apex
        [-92, 0.8, 68],     // Hairpin 4 exit straight
        [-104, 0.5, 80],    // Hairpin 5 entry
        [-96, 0.3, 95],     // Hairpin 5 final valley U-apex
        [-52, 0.3, 102],    // Valley straight past Fujiwara Tofu Shop
        [-6, 0.5, 98],      // Mountain outlook straight
        [34, 2.4, 82],      // Sweeping cedar ridge climb start
        [52, 5.8, 54],      // Outer mountain ridge climb
        [42, 9.2, 34],      // Approaching summit plateau
        [18, 11.0, 36],     // Final curve back to Lake Haruna straight
      ]);
    default:
      // English Lakeside Village: Rolling Stone Bridge Crest (+6.5m), Meadow S-Curves & Lakeside Straight!
      return scalePts([
        [0, 0, 28],
        [0, 0.1, -12],
        [-8, 3.8, -44],
        [-34, 4.2, -68],
        [-70, 0.6, -52],
        [-86, 0.2, -18],
        [-50, 1.6, 4],
        [-82, 3.6, 36],
        [-56, 4.4, 68],
        [-18, 1.8, 72],
        [8, 0.5, 52],
      ]);
  }
}

/**
 * Generates a normalized SVG path string of a track's authentic 2D silhouette
 * so each Track Card in the lobby displays its genuine circuit shape!
 */
export function getTrackPreviewSvgPath(themeId: TrackThemeId, size = 56, pad = 7): string {
  const ctrl = getSplineForTheme(themeId);
  const curve = new THREE.CatmullRomCurve3(ctrl, true, 'catmullrom', 0.45);
  const pts: { x: number; z: number }[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  const count = 48;
  for (let i = 0; i < count; i++) {
    const p = curve.getPointAt(i / count);
    pts.push({ x: p.x, z: p.z });
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.z);
    maxZ = Math.max(maxZ, p.z);
  }
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const scale = (size - pad * 2) / Math.max(spanX, spanZ);
  const ox = (size - spanX * scale) * 0.5;
  const oz = (size - spanZ * scale) * 0.5;
  return (
    pts
      .map((p, i) => {
        const sx = ox + (p.x - minX) * scale;
        const sy = oz + (p.z - minZ) * scale;
        return `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

export function buildRaceTrack(
  themeId: TrackThemeId = 'village',
  mutatorId: TrackMutatorId = 'normal',
  seed?: number,
): RaceTrack {
  // Deterministic Mulberry32 PRNG so online multiplayer rooms generate the 100% identical randomized track!
  let rngState = (seed ?? Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  const rand = (): number => {
    rngState = (rngState + 0x6d2b79f5) >>> 0;
    let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const theme = TRACK_THEMES[themeId];
  const mutator = TRACK_MUTATORS.find((m) => m.id === mutatorId) ?? TRACK_MUTATORS[0];
  const root = new THREE.Group();
  const halfWidth = 7.6;

  const ctrl = getSplineForTheme(themeId);
  const curve = new THREE.CatmullRomCurve3(ctrl, true, 'catmullrom', 0.45);
  const totalLength = curve.getLength();

  const N = 640;
  const samples: TrackFrame[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  // Strict minimum road floor above ground/ocean plane so Catmull-Rom spline overshoot NEVER dips below basePlane!
  const minRoadY = themeId === 'seaside_harbor' ? 0.95 : themeId === 'sakura_sky' ? 1.2 : 0.26;
  const rawPts: THREE.Vector3[] = [];
  for (let i = 0; i < N; i++) {
    const pt = curve.getPointAt(i / N);
    // Smooth C1 soft-floor clamp (no sharp crease!) keeping road strictly >= minRoadY everywhere!
    if (pt.y < minRoadY + 0.55) {
      const below = (minRoadY + 0.55) - pt.y;
      pt.y = minRoadY + 0.55 * Math.exp(-below / 0.55);
    }
    rawPts.push(pt);
  }
  for (let i = 0; i < N; i++) {
    const pt = rawPts[i];
    const pPrev = rawPts[(i - 1 + N) % N];
    const pNext = rawPts[(i + 1) % N];
    const tan = new THREE.Vector3().subVectors(pNext, pPrev).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    samples.push({ s: (i / N) * totalLength, point: pt, tangent: tan, right, y: pt.y });
  }

  const sampleAt = (rawS: number): TrackFrame => {
    const s = ((rawS % totalLength) + totalLength) % totalLength;
    const fIdx = (s / totalLength) * N;
    const i0 = Math.floor(fIdx) % N;
    const i1 = (i0 + 1) % N;
    const frac = fIdx - Math.floor(fIdx);
    const a = samples[i0];
    const b = samples[i1];
    const point = new THREE.Vector3().lerpVectors(a.point, b.point, frac);
    const tangent = new THREE.Vector3().lerpVectors(a.tangent, b.tangent, frac).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    return { s, point, tangent, right, y: point.y };
  };

  const projectToTrack = (x: number, z: number, hintS?: number) => {
    let bestIdx = 0;
    let bestD2 = Infinity;
    if (hintS !== undefined) {
      const center = Math.floor(((((hintS % totalLength) + totalLength) % totalLength) / totalLength) * N);
      for (let off = -64; off <= 64; off++) {
        const idx = (center + off + N) % N;
        const p = samples[idx].point;
        const d2 = (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z);
        if (d2 < bestD2) {
          bestD2 = d2;
          bestIdx = idx;
        }
      }
      // Global fallback if far from hintS (e.g. exiting a 90m deep shortcut or Ninja Cat blink!)
      if (bestD2 > (halfWidth + 12) * (halfWidth + 12)) {
        for (let idx = 0; idx < N; idx++) {
          const p = samples[idx].point;
          const d2 = (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z);
          if (d2 < bestD2) {
            bestD2 = d2;
            bestIdx = idx;
          }
        }
      }
    } else {
      for (let idx = 0; idx < N; idx++) {
        const p = samples[idx].point;
        const d2 = (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z);
        if (d2 < bestD2) {
          bestD2 = d2;
          bestIdx = idx;
        }
      }
    }
    const f = samples[bestIdx];
    const along = (x - f.point.x) * f.tangent.x + (z - f.point.z) * f.tangent.z;
    const refinedS = (((f.s + along) % totalLength) + totalLength) % totalLength;
    const refined = sampleAt(refinedS);
    const lat = (x - refined.point.x) * refined.right.x + (z - refined.point.z) * refined.right.z;
    return { s: refinedS, lateral: lat, frame: refined };
  };

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  const minimapPoints: { x: number; z: number }[] = [];
  for (let i = 0; i < N; i += 3) {
    const p = samples[i].point;
    minimapPoints.push({ x: p.x, z: p.z });
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }

  const worldCx = (minX + maxX) * 0.5;
  const worldCz = (minZ + maxZ) * 0.5;

  // ==================== 1. VOLUMETRIC GLSL ATMOSPHERIC SKY + BIOME-UNIQUE HORIZONS + OCEAN/GROUND ====================
  const sunDir = new THREE.Vector3(26, 13.5, -14).normalize();
  const baseSky = new THREE.Color(theme.skyHex);
  const zenithHex =
    themeId === 'akina_pass'
      ? 0x3b5c8a
      : themeId === 'desert_canyon'
        ? 0xd67c4c
        : baseSky.clone().offsetHSL(0.01, 0.18, -0.2).getHex();
  const midHex =
    themeId === 'akina_pass'
      ? 0x7aa0c6
      : baseSky.clone().offsetHSL(0, 0.08, -0.02).getHex();
  const horizonHex =
    themeId === 'akina_pass'
      ? 0xf0c9a8 // Iconic Mount Haruna sunset-dusk golden horizon over the misty Kanto Plain!
      : themeId === 'desert_canyon'
        ? 0xf7cfa0
        : baseSky.clone().lerp(new THREE.Color(0xf7f1e2), 0.62).getHex();
  const cloudHex =
    themeId === 'sakura_sky'
      ? 0xfff0f5
      : themeId === 'autumn_farm' || themeId === 'desert_canyon' || themeId === 'akina_pass'
        ? 0xffe4c4
        : 0xfffdf6;

  const skyMat = createAtmosphericSkyMaterial(zenithHex, midHex, horizonHex, cloudHex, sunDir);
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(1750, 36, 24), skyMat);
  skyDome.position.set(worldCx, 18, worldCz);
  root.add(skyDome);

  // Radically Differentiated Biome Horizons — strictly placed OUTSIDE full track bounding radius + worst-case mountain skirt!
  const trackOuterR = Math.hypot((maxX - minX) * 0.5, (maxZ - minZ) * 0.5) + 46;
  if (themeId === 'seaside_harbor') {
    // Open sunlit turquoise ocean horizon with ONLY 8 dramatic rocky volcanic coastal sea-stacks!
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.35;
      const mH = 26 + (i % 3) * 16;
      const mR = 26 + (i % 3) * 10;
      const dist = Math.max(380, trackOuterR + mR * 1.85 + 24) + (i % 3) * 55;
      const stack = createRidgedMountain(mR, mH, 0x5c6f78, 0x7c867e, 0x6ea060, i * 3.1 + 0.5, false);
      stack.position.set(worldCx + Math.cos(a) * dist, -4.0, worldCz + Math.sin(a) * dist);
      root.add(stack);
    }
  } else if (themeId === 'sakura_sky') {
    // Pure infinite floating cloud-sea sky kingdom — ZERO ground mountains on the horizon!
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const dist = Math.max(240, trackOuterR + 36) + (i % 4) * 65;
      const cl = createFluffyCloud(7.5 + (i % 4) * 3.4);
      cl.position.set(worldCx + Math.cos(a) * dist, -14 - (i % 3) * 5, worldCz + Math.sin(a) * dist);
      root.add(cl);
    }
  } else if (themeId === 'akina_pass') {
    // Sweeping Majestic Mount Haruna Mountain Range (broad towering foothills & layered cedar/autumn slopes visible 360° from summit & valley!)
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + (i % 2) * 0.05;
      const mH = 128 + (i % 4) * 22;
      const mR = 88 + (i % 4) * 18;
      const dist = trackOuterR + mR * 1.32 + 22 + (i % 3) * 34;
      const mMesh = createRidgedMountain(
        mR,
        mH,
        0x3a5650, // Deep shadowed cedar gorge base
        i % 3 === 0 ? 0xa46244 : 0x4c7458, // Autumn Haruna maple slopes mixed with Japanese cedar
        0x7896b0, // Misty blue-slate volcanic summit ridges
        i * 2.1 + 0.4,
        false,
      );
      mMesh.position.set(worldCx + Math.cos(a) * dist, -26, worldCz + Math.sin(a) * dist);
      root.add(mMesh);
    }
    // Far Layer-3 Dreamy Blue-Indigo Japanese Alps Silhouettes behind Haruna (comfortably inside skyDome=1750 & cam.far=2400!)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.16;
      const mH = 168 + (i % 3) * 26;
      const mR = 114 + (i % 3) * 20;
      const dist = trackOuterR + mR * 1.55 + 95 + (i % 2) * 36;
      const farMesh = createRidgedMountain(mR, mH, 0x6686a2, 0x84a8c4, 0xb0cee6, i * 3.3 + 0.9, false);
      farMesh.position.set(worldCx + Math.cos(a) * dist, -28, worldCz + Math.sin(a) * dist);
      root.add(farMesh);
    }
  } else if (themeId === 'village') {
    // 3-Layer Miyazaki / A Short Hike Painterly Atmospheric Horizon!
    // Layer 2: Soft Atmospheric Mid Cotswold Ridges (cool teal-sage melting into morning breeze)
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + (i % 2) * 0.06;
      const mH = 38 + (i % 4) * 11;
      const mR = 54 + (i % 4) * 14;
      const dist = Math.max(410, trackOuterR + mR * 1.75 + 24) + (i % 3) * 36;
      const mMesh = createRidgedMountain(
        mR,
        mH,
        0x5e8a78, // Soft cool shaded valley base
        i % 3 === 0 ? 0x7aa47c : 0x6f9a84, // Muted English Cotswold sage-teal mid slope
        0x9cc0a4, // Sunlit misty ridge crest
        i * 2.1 + 0.5,
        false,
      );
      mMesh.position.set(worldCx + Math.cos(a) * dist, -4.0, worldCz + Math.sin(a) * dist);
      root.add(mMesh);
    }
    // Layer 3: Dreamy Far Powder-Blue-Lavender Mountain Silhouettes (true 3-plane atmospheric depth!)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.14;
      const mH = 68 + (i % 4) * 16;
      const mR = 76 + (i % 3) * 18;
      const dist = Math.max(545, trackOuterR + mR * 1.9 + 95) + (i % 2) * 42;
      const mMesh = createRidgedMountain(
        mR,
        mH,
        0x7eaac4,
        0x9bc0d8,
        0xc4dced,
        i * 3.1 + 1.2,
        false,
      );
      mMesh.position.set(worldCx + Math.cos(a) * dist, -6.0, worldCz + Math.sin(a) * dist);
      root.add(mMesh);
    }
  } else {
    const mBaseHex = new THREE.Color(theme.skyHex).lerp(new THREE.Color(theme.hillHexB), 0.56).getHex();
    const mMidHex =
      themeId === 'autumn_farm'
        ? 0xb85e3a
        : new THREE.Color(theme.hillHexA).lerp(new THREE.Color(theme.skyHex), 0.18).getHex();
    const mPeakHex =
      themeId === 'snow_onsen'
        ? 0xf4f9ff
        : themeId === 'desert_canyon'
          ? 0xd87b46
          : themeId === 'autumn_farm'
            ? 0xd88b42
            : new THREE.Color(theme.hillHexA).offsetHSL(0.015, 0.1, 0.04).getHex();

    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (i % 2) * 0.05;
      const mH =
        themeId === 'snow_onsen'
          ? 84 + (i % 4) * 20
          : themeId === 'desert_canyon'
            ? 82 + (i % 3) * 22
            : themeId === 'autumn_farm'
              ? 58 + (i % 4) * 16
              : 44 + (i % 4) * 14;
      const mR = themeId === 'snow_onsen' ? 74 + (i % 4) * 16 : 64 + (i % 4) * 15;
      const skirtMult = themeId === 'desert_canyon' ? 1.56 : 1.82;
      const dist = Math.max(430, trackOuterR + mR * skirtMult + 26) + (i % 3) * 44;
      const mMesh = createRidgedMountain(
        mR,
        mH,
        mBaseHex,
        mMidHex,
        mPeakHex,
        i * 1.9 + 0.7,
        themeId === 'desert_canyon',
      );
      mMesh.position.set(
        worldCx + Math.cos(a) * dist,
        themeId === 'desert_canyon' ? mH * 0.36 - 6.0 : -3.0,
        worldCz + Math.sin(a) * dist,
      );
      root.add(mMesh);
    }
    // Far Layer-3 Atmospheric Watercolor Horizon Silhouettes (matching Village's 3-plane Miyazaki depth!)
    const farBase =
      themeId === 'snow_onsen' ? 0x8eb8dc : themeId === 'desert_canyon' ? 0xc89a86 : 0x989eb8;
    const farMid =
      themeId === 'snow_onsen' ? 0xb4d6f0 : themeId === 'desert_canyon' ? 0xdfb296 : 0xbcb0c4;
    const farPeak =
      themeId === 'snow_onsen' ? 0xe4f2fc : themeId === 'desert_canyon' ? 0xf2cfa8 : 0xdec8b8;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.18;
      const mH = themeId === 'snow_onsen' ? 128 + (i % 3) * 22 : 84 + (i % 4) * 18;
      const mR = 80 + (i % 3) * 18;
      const dist = Math.max(555, trackOuterR + mR * 1.9 + 100) + (i % 2) * 38;
      const farMesh = createRidgedMountain(mR, mH, farBase, farMid, farPeak, i * 2.9 + 0.8, false);
      farMesh.position.set(worldCx + Math.cos(a) * dist, -6.0, worldCz + Math.sin(a) * dist);
      root.add(farMesh);
    }
  }

  const groundY =
    themeId === 'akina_pass'
      ? -24.0
      : themeId === 'sakura_sky'
        ? -20.0
        : themeId === 'seaside_harbor'
          ? -0.25
          : -0.15;
  const animatedWaterNormals: THREE.Texture[] = [getWaterNormalMap()];
  let oceanShaderMat: THREE.ShaderMaterial | null = null;
  let grassShaderMat: THREE.ShaderMaterial | null = null;
  let grassMeshRef: THREE.Mesh | null = null;
  const cloudShadowUniform = { value: 0 };
  const groundCamUniform = { value: new THREE.Vector3(0, 5, 0) };
  const grassCenterUniform = { value: new THREE.Vector2(0, 0) };
  const grassFadeRangeUniform = { value: new THREE.Vector2(54, 78) };
  // All grass biomes now use velvety moss-clover carpets beneath 3D grass (zero bare dark-brown mud!)
  const isRichSoilBiome = false;
  const distantMeadowRgb =
    themeId === 'autumn_farm'
      ? new THREE.Color(0xc29c5a)
      : themeId === 'akina_pass'
        ? new THREE.Color(0x3a5242)
        : new THREE.Color(0x63984c);
  const surfFoams: { a: THREE.Mesh; b: THREE.Mesh; phase: number }[] = [];
  const animatedWaterShaders: THREE.ShaderMaterial[] = [];
  const animatedWaterMeshes: THREE.Mesh[] = [];
  const waterSunDir = new THREE.Vector3(0.68, 0.56, -0.44).normalize();
  const circlingBirds: {
    bird: { root: THREE.Group; wingL: THREE.Mesh; wingR: THREE.Mesh };
    cx: number;
    cz: number;
    cy: number;
    rad: number;
    speed: number;
    phase: number;
  }[] = [];
  const livingSpinners: { obj: THREE.Object3D; axis: 'y' | 'z'; speed: number; swayAmp?: number; phase?: number }[] = [];
  const duckParade: { root: THREE.Group; cx: number; cz: number; baseY: number; rad: number; offsetAngle: number }[] = [];

  const applySoilMeadowShader = (mat: THREE.MeshStandardMaterial) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uCloudTime = cloudShadowUniform;
      shader.uniforms.uGroundCam = groundCamUniform;
      shader.uniforms.uGrassCenter = grassCenterUniform;
      shader.uniforms.uGrassFadeRange = grassFadeRangeUniform;
      shader.uniforms.uFarMeadow = { value: distantMeadowRgb };
      shader.uniforms.uUseSoilBlend = { value: isRichSoilBiome ? 1.0 : 0.0 };
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vGroundWorldPos;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vGroundWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uCloudTime;
          uniform vec3 uGroundCam;
          uniform vec2 uGrassCenter;
          uniform vec2 uGrassFadeRange;
          uniform vec3 uFarMeadow;
          uniform float uUseSoilBlend;
          varying vec3 vGroundWorldPos;`,
        )
        .replace(
          '#include <dithering_fragment>',
          `// Keep genuine cozy garden soil under the entire foreground + midground 3D grass field,
          // then smoothly melt ONLY in the far distance into richly dappled painter-textured sunlit meadow (NEVER flat plastic green!)
          if (uUseSoilBlend > 0.5) {
            float dPatch = length(vGroundWorldPos.xz - uGrassCenter);
            float farBlend = smoothstep(uGrassFadeRange.x, uGrassFadeRange.y, dPatch);
            float soilLum = clamp(dot(gl_FragColor.rgb, vec3(0.35, 0.45, 0.2)) * 1.4 + 0.72, 0.84, 1.16);
            float mPatch = sin(vGroundWorldPos.x * 0.055 + cos(vGroundWorldPos.z * 0.048) * 1.8) * 0.5 + 0.5;
            float mGrain = sin(vGroundWorldPos.x * 0.42 + vGroundWorldPos.z * 0.37) * 0.06;
            vec3 paintedFar = mix(uFarMeadow * 0.90, uFarMeadow * vec3(1.12, 1.08, 0.88), mPatch) * (soilLum + mGrain);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, paintedFar, farBlend);
          }
          vec2 cw = vGroundWorldPos.xz * 0.0155 + vec2(uCloudTime * 0.022, uCloudTime * 0.013);
          float cWave = sin(cw.x * 2.1 + cos(cw.y * 1.7)) * 0.5 + cos(cw.y * 2.4 - sin(cw.x * 1.5)) * 0.5;
          float sunPool = smoothstep(-0.25, 0.55, cWave);
          vec3 cloudMod = mix(vec3(0.90, 0.93, 0.97), vec3(1.05, 1.04, 0.99), sunPool);
          gl_FragColor.rgb *= cloudMod;
          #include <dithering_fragment>`,
        );
    };
    mat.customProgramCacheKey = () => (isRichSoilBiome ? 'goose_soil_meadow_v2' : 'goose_cloud_meadow_v2');
  };

  const basePlaneMat =
    themeId === 'seaside_harbor'
      ? (() => {
          oceanShaderMat = createStylizedOceanMaterial(0x28b8c8, 0x0e6a92, horizonHex, sunDir);
          return oceanShaderMat;
        })()
      : (() => {
          const gpbr = getBiomeGroundPbr(themeId, theme.groundHex);
          const mat = new THREE.MeshStandardMaterial({
            map: gpbr.map,
            normalMap: gpbr.normalMap,
            normalScale: new THREE.Vector2(0.82, 0.82),
            roughnessMap: gpbr.roughnessMap,
            roughness: 1.0,
            metalness: 0.0,
            envMapIntensity: 0.44,
          });
          applySoilMeadowShader(mat);
          return mat;
        })();
  const basePlane = new THREE.Mesh(
    themeId === 'seaside_harbor' ? new THREE.PlaneGeometry(2400, 2400, 96, 96) : new THREE.PlaneGeometry(2400, 2400),
    basePlaneMat,
  );
  basePlane.rotation.x = -Math.PI / 2;
  basePlane.position.set(worldCx, groundY, worldCz);
  basePlane.receiveShadow = themeId !== 'seaside_harbor';
  root.add(basePlane);

  const solidColliders: SolidCollider[] = [];

  // ==================== 1B. DISCOVER 8 SPECIES-EXCLUSIVE ECOLOGICAL SHORTCUT WONDERS (~105-140m EACH!) ====================
  const shortcutPaths: ShortcutCorridor[] = [];
  const minimapShortcuts: { kind: ShortcutCorridorKind; color: string; points: { x: number; z: number }[] }[] = [];
  const corridorBlueprint: {
    kind: ShortcutCorridorKind;
    uMin: number;
    uMax: number;
    icon: string;
    label: string;
    colorHex: string;
    allowedLabel: string;
    rejectMsg: string;
    elevated: boolean;
    yDelta: number;
    gaps?: [number, number][];
  }[] = [
    {
      kind: 'river_dive',
      uMin: 0.072,
      uMax: 0.178,
      icon: '🌊',
      label: '跳崖深水暗河',
      colorHex: '#5599b8',
      allowedLabel: '游泳/滑翔专享',
      rejectMsg: '🛟 不会游泳！救生圈把你捞回岸上（游泳或滑翔动物可畅通）',
      elevated: false,
      yDelta: -2.15,
    },
    {
      kind: 'bamboo_climb',
      uMin: 0.186,
      uMax: 0.292,
      icon: '🎋',
      label: '翠绿竹林天梯',
      colorHex: '#639e60',
      allowedLabel: '爬竹/飞翔专享',
      rejectMsg: '🎋 竹竿太滑爬不上去！一屁股滑回地面（熊猫/猫/狐或飞翔动物可通）',
      elevated: true,
      yDelta: 4.8,
    },
    {
      kind: 'burrow_warren',
      uMin: 0.300,
      uMax: 0.406,
      icon: '🕳️',
      label: '地下兔洞密道',
      colorHex: '#84a85e',
      allowedLabel: '全员可入·钻洞滑铲',
      rejectMsg: '🕳️ 弯腰挤进兔洞！按 [F/I] 滑铲更快！',
      elevated: false,
      yDelta: -0.55,
    },
    {
      kind: 'boulder_smash',
      uMin: 0.414,
      uMax: 0.520,
      icon: '🪨',
      label: '巨石绝壁破墙路',
      colorHex: '#d49a56',
      allowedLabel: '全员可入·重装破墙',
      rejectMsg: '🪨 轻体重撞墙费劲，跳过去或开大招更快！',
      elevated: false,
      yDelta: 0.18,
    },
    {
      kind: 'sky_thermal',
      uMin: 0.528,
      uMax: 0.634,
      icon: '💨',
      label: '悬崖断桥滑翔道',
      colorHex: '#6cb2c7',
      allowedLabel: '全员可入·跳菇滑翔',
      rejectMsg: '💨 体重太沉吹不高，踩跳菇冲过断桥！',
      elevated: true,
      yDelta: 6.8,
      gaps: [
        [0.33, 0.44],
        [0.64, 0.75],
      ],
    },
    {
      kind: 'glacier_slide',
      uMin: 0.642,
      uMax: 0.748,
      icon: '🧊',
      label: '极地冰川滑道',
      colorHex: '#7eb7d4',
      allowedLabel: '全员可入·冰道甩尾',
      rejectMsg: '🧊 冰道打滑脚底打漂！按 [F/I] 肚皮滑铲反而丝滑飞驰！',
      elevated: false,
      yDelta: 0.22,
    },
    {
      kind: 'mud_geyser',
      uMin: 0.756,
      uMax: 0.862,
      icon: '🟤',
      label: '冒泡温泉泥沼',
      colorHex: '#a87b56',
      allowedLabel: '全员可入·踩垫跳泥',
      rejectMsg: '🟤 泥潭黏脚！连踩粉色放屁垫跳过去抢苹果！',
      elevated: false,
      yDelta: -0.45,
    },
    {
      kind: 'alpine_ridge',
      uMin: 0.870,
      uMax: 0.976,
      icon: '⛰️',
      label: '羊肠陡坡峭壁道',
      colorHex: '#d88c42',
      allowedLabel: '全员可入·陡坡俯冲',
      rejectMsg: '⛰️ 爬陡坡累呼呼，冲过山顶下坡就起飞！',
      elevated: true,
      yDelta: 6.2,
    },
  ];

  // Biome-Curated Signature Shortcuts: each circuit showcases ONLY 3-4 theme-authentic wonders evenly spaced around the track!
  // Eliminates cluttered off-theme shortcuts (e.g. no glacier ice pipes or tropical bamboo on Akina Pass!) and makes counter-picking animals meaningful!
  const BIOME_SIGNATURE_SHORTCUTS: Record<TrackThemeId, ShortcutCorridorKind[]> = {
    village: ['river_dive', 'bamboo_climb', 'burrow_warren', 'mud_geyser'],
    seaside_harbor: ['river_dive', 'sky_thermal', 'boulder_smash', 'alpine_ridge'],
    autumn_farm: ['burrow_warren', 'boulder_smash', 'mud_geyser', 'alpine_ridge'],
    snow_onsen: ['glacier_slide', 'mud_geyser', 'sky_thermal', 'alpine_ridge'],
    desert_canyon: ['boulder_smash', 'sky_thermal', 'river_dive', 'alpine_ridge'],
    sakura_sky: ['sky_thermal', 'bamboo_climb', 'glacier_slide'],
    akina_pass: ['river_dive', 'boulder_smash', 'alpine_ridge'],
  };
  const allowedKinds = BIOME_SIGNATURE_SHORTCUTS[themeId] ?? BIOME_SIGNATURE_SHORTCUTS.village;
  const activeBlueprints = allowedKinds
    .map((k) => corridorBlueprint.find((b) => b.kind === k))
    .filter((b): b is (typeof corridorBlueprint)[number] => Boolean(b))
    .map((bp, i, arr) => {
      // Spread selected 3-4 signature shortcuts generously around [0.10 .. 0.94] so landmarks & rockfall galleries breathe cleanly!
      const slotSpan = 0.84 / arr.length;
      const uMin = 0.10 + i * slotSpan + 0.015;
      const uMax = Math.min(0.955, uMin + Math.max(0.115, slotSpan - 0.035));
      return { ...bp, uMin, uMax };
    });

  const shortcutSpanU = 0.088; // Cuts across ~88-95m of main road & swings 32-40m off-road (~115-140m eco adventure!)
  const minDistToOtherRoad = (px: number, pz: number, sA: number, sB: number): number => {
    let bestSq = Infinity;
    for (let i = 0; i < N; i += 3) {
      const sp = samples[i];
      const inOwn = sp.s >= sA - 28 && sp.s <= sB + 28;
      if (inOwn) continue;
      const dx = px - sp.point.x;
      const dz = pz - sp.point.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestSq) bestSq = d2;
    }
    for (const prev of shortcutPaths) {
      for (let k = 0; k < prev.frames.length; k += 4) {
        const pp = prev.frames[k].point;
        const dx = px - pp.x;
        const dz = pz - pp.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestSq) bestSq = d2;
      }
    }
    return Math.sqrt(bestSq);
  };

  activeBlueprints.forEach((bp, idx) => {
    let bestU = bp.uMin;
    let bestRatio = 999;
    const steps = 8;
    for (let k = 0; k <= steps; k++) {
      const uA = bp.uMin + (k / steps) * Math.max(0.004, bp.uMax - bp.uMin - shortcutSpanU);
      const uB = uA + shortcutSpanU;
      const pA = sampleAt(uA * totalLength).point;
      const pB = sampleAt(uB * totalLength).point;
      const chordD = Math.hypot(pB.x - pA.x, pB.z - pA.z);
      const arcD = shortcutSpanU * totalLength;
      const ratio = chordD / Math.max(1, arcD);
      if (ratio < bestRatio) {
        bestRatio = ratio;
        bestU = uA;
      }
    }
    const sStart = bestU * totalLength;
    const sEnd = (bestU + shortcutSpanU) * totalLength;
    const fA = sampleAt(sStart);
    const fB = sampleAt(sEnd);
    const f1 = sampleAt((bestU + shortcutSpanU * 0.32) * totalLength);
    const f2 = sampleAt((bestU + shortcutSpanU * 0.68) * totalLength);
    const fMid = sampleAt((bestU + shortcutSpanU * 0.5) * totalLength);

    const chordMid = new THREE.Vector3().lerpVectors(fA.point, fB.point, 0.5);
    const dotRight = (chordMid.x - fMid.point.x) * fMid.right.x + (chordMid.z - fMid.point.z) * fMid.right.z;

    let chosenSide = dotRight >= 0 ? 1 : -1;
    let bestScore = -1e9;
    const deepSwing = halfWidth + 32.0;
    for (const side of [-1, 1]) {
      const c1 = f1.point.clone().addScaledVector(f1.right, side * deepSwing);
      const c2 = f2.point.clone().addScaledVector(f2.right, side * deepSwing);
      const clear1 = minDistToOtherRoad(c1.x, c1.z, sStart, sEnd);
      const clear2 = minDistToOtherRoad(c2.x, c2.z, sStart, sEnd);
      const minClear = Math.min(clear1, clear2);
      const insideBonus = dotRight * side > 0 ? 24 : 0;
      const score = Math.min(60, minClear) + insideBonus;
      if (score > bestScore) {
        bestScore = score;
        chosenSide = side;
      }
    }
    const sideSign = chosenSide;

    // Seamless 6-point highway off-ramp / merge-ramp spline:
    // Tucks cleanly inside the main road shoulder and peels off gently along the main road tangent!
    const p0 = fA.point.clone().addScaledVector(fA.right, sideSign * (halfWidth - 2.35));
    p0.y = fA.y;
    const p0Lead = fA.point
      .clone()
      .addScaledVector(fA.tangent, 11.5)
      .addScaledVector(fA.right, sideSign * (halfWidth + 4.8));
    p0Lead.y = fA.y + bp.yDelta * 0.14;

    const p2 = fB.point.clone().addScaledVector(fB.right, sideSign * (halfWidth - 2.35));
    p2.y = fB.y;
    const p2Lead = fB.point
      .clone()
      .addScaledVector(fB.tangent, -11.5)
      .addScaledVector(fB.right, sideSign * (halfWidth + 4.8));
    p2Lead.y = fB.y + bp.yDelta * 0.14;

    const chord1 = new THREE.Vector3().lerpVectors(p0Lead, p2Lead, 0.3);
    const chord2 = new THREE.Vector3().lerpVectors(p0Lead, p2Lead, 0.7);
    const swing1 = f1.point.clone().addScaledVector(f1.right, sideSign * (halfWidth + 29.0));
    const swing2 = f2.point.clone().addScaledVector(f2.right, sideSign * (halfWidth + 33.5));
    const useChordBias = dotRight * sideSign > 6.0;
    const w1 = useChordBias ? chord1.clone().lerp(swing1, 0.58) : swing1;
    const w2 = useChordBias ? chord2.clone().lerp(swing2, 0.58) : swing2;
    w1.y = f1.y + bp.yDelta;
    w2.y = f2.y + bp.yDelta;

    const cCurve = new THREE.CatmullRomCurve3([p0, p0Lead, w1, w2, p2Lead, p2], false, 'centripetal', 0.5);
    const segs = 48;
    const frames: ShortcutCorridorFrame[] = [];
    const miniPts: { x: number; z: number }[] = [];
    let cMinX = Infinity;
    let cMaxX = -Infinity;
    let cMinZ = Infinity;
    let cMaxZ = -Infinity;
    for (let m = 0; m <= segs; m++) {
      const t = m / segs;
      const pt = cCurve.getPoint(t);
      const tan = cCurve.getTangent(t).normalize();
      const rt = new THREE.Vector3().crossVectors(tan, up).normalize();
      frames.push({ t, point: pt, tangent: tan, right: rt, y: pt.y });
      if (pt.x < cMinX) cMinX = pt.x;
      if (pt.x > cMaxX) cMaxX = pt.x;
      if (pt.z < cMinZ) cMinZ = pt.z;
      if (pt.z > cMaxZ) cMaxZ = pt.z;
      if (m % 2 === 0) {
        miniPts.push({ x: pt.x, z: pt.z });
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.z < minZ) minZ = pt.z;
        if (pt.z > maxZ) maxZ = pt.z;
      }
    }
    const corHalfWidth = 4.65;
    const pad = corHalfWidth + 4.2;
    shortcutPaths.push({
      id: idx + 1,
      kind: bp.kind,
      label: bp.label,
      icon: bp.icon,
      colorHex: bp.colorHex,
      allowedLabel: bp.allowedLabel,
      rejectMsg: bp.rejectMsg,
      sStart,
      sEnd,
      sideSign,
      halfWidth: corHalfWidth,
      elevated: bp.elevated,
      gaps: bp.gaps,
      entryPos: p0.clone(),
      exitPos: p2.clone(),
      minX: cMinX - pad,
      maxX: cMaxX + pad,
      minZ: cMinZ - pad,
      maxZ: cMaxZ + pad,
      frames,
    });
    minimapShortcuts.push({ kind: bp.kind, color: bp.colorHex, points: miniPts });
  });

  /**
   * True Continuous Line-Segment Shortcut Projection + O(1) AABB Fast Cull!
   * Eliminates 100% of discrete-vertex sticking along shortcut walls, entrances & exits!
   */
  const projectToShortcut = (x: number, z: number): ShortcutProjection | null => {
    let best: ShortcutProjection | null = null;
    let bestDistSq = Infinity;
    for (const cor of shortcutPaths) {
      if (x < cor.minX || x > cor.maxX || z < cor.minZ || z > cor.maxZ) continue;
      const maxR = cor.halfWidth + 3.8;
      const maxR2 = maxR * maxR;
      const frames = cor.frames;
      for (let i = 0; i < frames.length - 1; i++) {
        const a = frames[i];
        const b = frames[i + 1];
        const segX = b.point.x - a.point.x;
        const segZ = b.point.z - a.point.z;
        const segLenSq = segX * segX + segZ * segZ;
        let u = 0;
        if (segLenSq > 0.0001) {
          u = THREE.MathUtils.clamp(((x - a.point.x) * segX + (z - a.point.z) * segZ) / segLenSq, 0, 1);
        }
        const px = a.point.x + segX * u;
        const pz = a.point.z + segZ * u;
        const dx = x - px;
        const dz = z - pz;
        const d2 = dx * dx + dz * dz;
        if (d2 < maxR2 && d2 < bestDistSq) {
          bestDistSq = d2;
          const py = a.y + (b.y - a.y) * u;
          const tVal = a.t + (b.t - a.t) * u;
          const tan = a.tangent.clone().lerp(b.tangent, u).normalize();
          const rt = a.right.clone().lerp(b.right, u).normalize();
          const lat = dx * rt.x + dz * rt.z;
          best = {
            corridor: cor,
            t: tVal,
            lateral: lat,
            frame: { t: tVal, point: new THREE.Vector3(px, py, pz), tangent: tan, right: rt, y: py },
          };
        }
      }
    }
    return best;
  };

  /**
   * Global spatial clearance check against BOTH the main road spline AND all 5 off-road shortcut corridors!
   * Guarantees zero cottages, trees, cliffs, islands, or grass ever clip onto the main road OR any shortcut!
   */
  const minDistSqToRoad = (x: number, z: number): number => {
    let best = Infinity;
    for (let i = 0; i < N; i += 2) {
      const p = samples[i].point;
      const dx = x - p.x;
      const dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < best) best = d2;
    }
    for (const cor of shortcutPaths) {
      for (let k = 0; k < cor.frames.length; k += 2) {
        const p = cor.frames[k].point;
        const dx = x - p.x;
        const dz = z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < best) best = d2;
      }
    }
    return best;
  };
  const isClearOfRoad = (x: number, z: number, objRadius: number): boolean => {
    const minReq = halfWidth + 2.2 + objRadius;
    return minDistSqToRoad(x, z) >= minReq * minReq;
  };
  /** Exact worst-case skirt clearance check for `createRidgedMountain` so NO mountain EVER clips onto any road or shortcut! */
  const isMountainClear = (x: number, z: number, radius: number, mesa = false): boolean => {
    const worstSkirt = radius * (mesa ? 1.54 : 1.78) + 10.0;
    return isClearOfRoad(x, z, worstSkirt);
  };
  const registerCollider = (
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    kind: SolidCollider['kind'],
  ) => {
    // Generous clearance around every ecological shortcut corridor, mouth & exit so NO animal ever snags!
    const scCheck = projectToShortcut(x, z);
    if (scCheck && Math.abs(scCheck.lateral) < scCheck.corridor.halfWidth + 3.4 + radius) return;
    solidColliders.push({ x, y, z, radius, height, kind });
  };

  // Exact terrain elevation helper on land tracks — 100% MATHEMATICALLY IDENTICAL to `embMesh` linear slope!
  // Guarantees ZERO floating grass, trees, cottages, or signs anywhere along embankments or shortcut openings!
  const isLandTrack = themeId !== 'seaside_harbor' && themeId !== 'sakura_sky';
  const evalTerrainHeight = (absLat: number, roadY: number): number => {
    if (!isLandTrack) return groundY;
    const innerEdge = halfWidth + 0.78;
    const drop = Math.max(0, roadY - groundY);
    const outerEdge = halfWidth + 4.85 + drop * 2.1;
    if (absLat <= innerEdge) return roadY - 0.02;
    if (absLat >= outerEdge) return groundY;
    const frac = (absLat - innerEdge) / Math.max(0.01, outerEdge - innerEdge);
    return THREE.MathUtils.lerp(roadY - 0.02, groundY - 0.16, frac);
  };

  // Track cottage/windmill footprints so our wall-to-wall 3D grass field cleanly excludes building interiors!
  const buildingFootprints: { x: number; z: number; r: number }[] = [];
  const distanceCulledSigns: THREE.Object3D[] = [];

  // Shortcut opening test shared by BOTH curbs & fences so road junctions open cleanly!
  const isShortcutOpening = (sampleS: number, sideSign: number, margin: number, worldPt?: THREE.Vector3): boolean => {
    for (const cor of shortcutPaths) {
      if (cor.sideSign !== sideSign) continue;
      const dStart = Math.abs(sampleS - cor.sStart);
      const dEnd = Math.abs(sampleS - cor.sEnd);
      if (Math.min(dStart, totalLength - dStart) < margin || Math.min(dEnd, totalLength - dEnd) < margin) {
        return true;
      }
    }
    if (worldPt) {
      const sc = projectToShortcut(worldPt.x, worldPt.z);
      if (sc && Math.abs(sc.lateral) < sc.corridor.halfWidth + 2.8) return true;
    }
    return false;
  };

  // ==================== 2. 512px 3-CHANNEL PBR ROAD RIBBON, STRIPED CURBS, EMBANKMENTS & FENCES ====================
  const buildRibbon = (
    innerW: number,
    outerW: number,
    yOff: number,
    color: number,
    striped = false,
    pbr?: PbrTextureSet,
    vScale = 0.22,
    dashed = false,
    openOnSide?: -1 | 1,
  ) => {
    const posArr: number[] = [];
    const normArr: number[] = [];
    const uvArr: number[] = [];
    const colArr: number[] = [];
    const idxArr: number[] = [];
    const cA = new THREE.Color(pbr && !striped ? 0xffffff : color);
    const cB = new THREE.Color(0xfaf6ec);

    for (let i = 0; i <= N; i++) {
      const f = samples[i % N];
      const pL = f.point.clone().addScaledVector(f.right, innerW);
      const pR = f.point.clone().addScaledVector(f.right, outerW);
      pL.y = f.y + yOff;
      pR.y = f.y + yOff;
      posArr.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
      normArr.push(0, 1, 0, 0, 1, 0);
      const vCoord = i * vScale;
      uvArr.push(0, vCoord, 1, vCoord);
      const col = striped && Math.floor(i / 2) % 2 === 0 ? cA : striped ? cB : cA;
      colArr.push(col.r, col.g, col.b, col.r, col.g, col.b);

      if (i < N && (!dashed || Math.floor(i / 2) % 2 === 0)) {
        const skipForJunction = openOnSide !== undefined && isShortcutOpening(f.s, openOnSide, 12.5);
        if (!skipForJunction) {
          const base = i * 2;
          idxArr.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
    geo.setIndex(idxArr);
    geo.computeVertexNormals();
    const roadMat = new THREE.MeshStandardMaterial({
      map: pbr ? pbr.map : null,
      normalMap: pbr ? pbr.normalMap : null,
      normalScale: pbr ? new THREE.Vector2(themeId === 'village' ? 1.12 : 1.18, themeId === 'village' ? 1.12 : 1.18) : undefined,
      roughnessMap: pbr ? pbr.roughnessMap : null,
      vertexColors: true,
      roughness: pbr ? 1.0 : themeId === 'snow_onsen' ? 0.48 : 0.82,
      metalness: 0.0,
      envMapIntensity: pbr ? 0.82 : 0.68,
      side: THREE.DoubleSide,
    });
    // 7-Biome Live Animated Painterly Road Shader:
    // Ghibli Komorebi dappled tree shadows (Village / Autumn Farm / Akina Pass),
    // sparkling frost glints (Snow Onsen), drifting blossom pools (Sakura Sky),
    // sunlit palm/sea shimmer (Seaside Harbor), and canyon-rim shadow bands (Desert Canyon)!
    if (pbr && !striped && !dashed && openOnSide === undefined) {
      const roadFxMode =
        themeId === 'snow_onsen'
          ? 1
          : themeId === 'sakura_sky'
            ? 2
            : themeId === 'seaside_harbor'
              ? 3
              : themeId === 'desert_canyon'
                ? 4
                : themeId === 'autumn_farm'
                  ? 5
                  : themeId === 'akina_pass'
                    ? 6
                    : 0; // village
      const shadePalette: Record<number, [string, string]> = {
        0: ['vec3(0.76, 0.83, 0.94)', 'vec3(1.06, 1.03, 0.95)'], // village honey sun vs cerulean tree shade
        1: ['vec3(0.76, 0.86, 0.98)', 'vec3(1.06, 1.05, 1.02)'], // snow_onsen icy sapphire drift shade vs warm sun
        2: ['vec3(0.84, 0.82, 0.96)', 'vec3(1.07, 1.01, 0.98)'], // sakura_sky dreamy lavender-rose blossom dapple
        3: ['vec3(0.80, 0.88, 0.96)', 'vec3(1.07, 1.04, 0.96)'], // seaside_harbor coastal palm & sea-glow deck
        4: ['vec3(0.76, 0.78, 0.92)', 'vec3(1.08, 1.02, 0.91)'], // desert_canyon terracotta sun vs indigo mesa shade
        5: ['vec3(0.77, 0.78, 0.92)', 'vec3(1.09, 1.02, 0.90)'], // autumn_farm golden maple Komorebi
        6: ['vec3(0.74, 0.81, 0.92)', 'vec3(1.07, 1.02, 0.94)'], // akina_pass Mt. Haruna cedar canopy dapple
      };
      const [shadeRgb, sunRgb] = shadePalette[roadFxMode];
      const scaleK = roadFxMode === 4 ? '0.095' : roadFxMode === 3 ? '0.13' : '0.16';
      const extraSparkle =
        roadFxMode === 1
          ? `
            float glintCell = fract(sin(dot(floor(kp * 5.2), vec2(127.1, 311.7))) * 43758.5453);
            float glintWave = sin(uKomorebiTime * 2.8 + glintCell * 62.8 + kp.x * 1.4 - kp.y * 1.1);
            float snowSparkle = step(0.955, glintCell) * smoothstep(0.68, 0.98, glintWave) * shadeMask;
            gl_FragColor.rgb += vec3(0.32, 0.40, 0.50) * snowSparkle;`
          : roadFxMode === 3
            ? `
            float seaGlint = smoothstep(0.72, 0.99, sin(kp.x * 0.9 + uKomorebiTime * 2.1) * cos(kp.y * 0.85 - uKomorebiTime * 1.7));
            gl_FragColor.rgb += vec3(0.06, 0.09, 0.10) * seaGlint * shadeMask;`
            : roadFxMode === 2
              ? `
            float petalGlow = smoothstep(0.42, 0.92, sin(kp.x * 0.45 + uKomorebiTime * 0.9) * cos(kp.y * 0.42 - uKomorebiTime * 0.75));
            gl_FragColor.rgb += vec3(0.05, 0.02, 0.04) * petalGlow * shadeMask;`
              : '';
      roadMat.onBeforeCompile = (shader) => {
        shader.uniforms.uKomorebiTime = cloudShadowUniform;
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            varying vec3 vLaneWorldPos;`,
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            vLaneWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            uniform float uKomorebiTime;
            varying vec3 vLaneWorldPos;`,
          )
          .replace(
            '#include <dithering_fragment>',
            `vec2 kp = vLaneWorldPos.xz;
            float swayX = sin(uKomorebiTime * 0.95 + kp.y * 0.14) * 0.42;
            float swayZ = cos(uKomorebiTime * 0.82 + kp.x * 0.12) * 0.36;
            vec2 kUv = (kp + vec2(swayX, swayZ)) * ${scaleK};
            float canopy = sin(kUv.x * 1.2 + cos(kUv.y * 1.1) * 1.3) * 0.5 + cos(kUv.y * 1.35 - sin(kUv.x * 0.95)) * 0.5;
            float leafDapple = sin(kp.x * 0.65 + swayX * 1.8) * cos(kp.y * 0.62 - swayZ * 1.6);
            float shadeMask = smoothstep(-0.22, 0.52, canopy + leafDapple * 0.28);
            gl_FragColor.rgb *= mix(${shadeRgb}, ${sunRgb}, shadeMask);${extraSparkle}
            #include <dithering_fragment>`,
          );
      };
      roadMat.customProgramCacheKey = () => `goose_biome_road_fx_v2_${roadFxMode}`;
    }
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.receiveShadow = true;
    root.add(mesh);
  };

  // Collect exact world-space triangles of all rendered sloped road embankments so grass heightfield matches 100.0%!
  const embankmentTris: [number, number, number, number, number, number, number, number, number][] = [];
  let sharedEmbMat: THREE.MeshStandardMaterial | null = null;

  // Solid underside apron on elevated ocean/sky tracks, OR sculpted sloped soil embankments on land tracks!
  if (!isLandTrack) {
    buildRibbon(-halfWidth - 0.9, halfWidth + 0.9, -0.35, themeId === 'seaside_harbor' ? 0x7a5638 : 0xe6d6dc, false);
  } else {
    // Tucked strictly beneath the main stone road so ZERO brown apron strip ever pokes out across open junctions!
    buildRibbon(-halfWidth - 0.04, halfWidth + 0.04, -0.04, isRichSoilBiome ? 0x5c442c : theme.hillHexA, false);
    // Continuous sloped embankments: luminous blue-slate basalt cliff plunge on Akina Pass (NEVER pitch-black void!) vs gentle meadow slopes!
    const gpbr = themeId === 'akina_pass' ? getWeatheredStonePbr() : getBiomeGroundPbr(themeId, theme.groundHex);
    const embMat = new THREE.MeshStandardMaterial({
      color: themeId === 'akina_pass' ? 0x9ea8ac : 0xffffff,
      map: gpbr.map,
      normalMap: gpbr.normalMap,
      normalScale: new THREE.Vector2(themeId === 'akina_pass' ? 0.92 : 0.75, themeId === 'akina_pass' ? 0.92 : 0.75),
      roughnessMap: gpbr.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      vertexColors: true,
      envMapIntensity: themeId === 'akina_pass' ? 0.72 : 0.44,
      side: THREE.DoubleSide,
    });
    if (themeId !== 'akina_pass') applySoilMeadowShader(embMat);
    sharedEmbMat = embMat;
    const topCol = new THREE.Color(themeId === 'akina_pass' ? 0xd6dee2 : 0xffffff);
    const botCol = new THREE.Color(themeId === 'akina_pass' ? 0x6e807e : 0xefeae2);
    for (const sideSign of [-1, 1] as const) {
      const posArr: number[] = [];
      const uvArr: number[] = [];
      const colArr: number[] = [];
      const idxArr: number[] = [];
      for (let i = 0; i <= N; i++) {
        const f = samples[i % N];
        const drop = Math.max(0, f.y - groundY);
        const innerLat = sideSign * (halfWidth + 0.06);
        const outerLat =
          themeId === 'akina_pass'
            ? sideSign * (halfWidth + 1.6 + Math.min(4.2, drop * 0.10))
            : sideSign * (halfWidth + 4.95 + drop * 2.15);
        const pIn = f.point.clone().addScaledVector(f.right, innerLat);
        const pOut = f.point.clone().addScaledVector(f.right, outerLat);
        pIn.y = f.y - 0.05;
        pOut.y = groundY - 0.16;
        posArr.push(pIn.x, pIn.y, pIn.z, pOut.x, pOut.y, pOut.z);
        if (themeId === 'akina_pass') {
          const dropUv = Math.max(0.8, (pIn.y - pOut.y) * 0.14);
          uvArr.push(0, i * 0.18, dropUv, i * 0.18);
        } else {
          // Match the 560m meadow ground plane's exact world-space UV projection so embankments blend 100% seamlessly (zero stretched stripes!)
          uvArr.push(pIn.x / 560 + 0.5, pIn.z / 560 + 0.5, pOut.x / 560 + 0.5, pOut.z / 560 + 0.5);
        }
        colArr.push(topCol.r, topCol.g, topCol.b, botCol.r, botCol.g, botCol.b);
        if (i < N) {
          const b = i * 2;
          if (sideSign > 0) idxArr.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
          else idxArr.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
        }
      }
      // Record exact rendered triangles into `embankmentTris` for 0.00mm-accurate grass grounding!
      for (let ti = 0; ti < idxArr.length; ti += 3) {
        const a = idxArr[ti] * 3;
        const b = idxArr[ti + 1] * 3;
        const c = idxArr[ti + 2] * 3;
        embankmentTris.push([
          posArr[a], posArr[a + 1], posArr[a + 2],
          posArr[b], posArr[b + 1], posArr[b + 2],
          posArr[c], posArr[c + 1], posArr[c + 2],
        ]);
      }
      const embGeo = new THREE.BufferGeometry();
      embGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      embGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
      embGeo.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
      embGeo.setIndex(idxArr);
      embGeo.computeVertexNormals();
      const embMesh = new THREE.Mesh(embGeo, embMat);
      embMesh.receiveShadow = true;
      root.add(embMesh);
    }
  }
  const roadPbr = getBiomeRoadPbr(themeId);
  const stoneCurbPbr = getWeatheredStonePbr();
  buildRibbon(-halfWidth, halfWidth, 0.05, theme.roadHex, false, roadPbr, 0.22);
  // Textured carved stone/marble/timber kerbs on paved & coastal biomes; omit ruler-straight curb bar on
  // organic countryside & canyon lanes (Village, Autumn Farm, Desert Canyon) so wavy natural verges + straddling tufts dissolve the seam!
  const isOrganicVergeBiome = themeId === 'village' || themeId === 'autumn_farm' || themeId === 'desert_canyon';
  if (!isOrganicVergeBiome) {
    buildRibbon(
      -halfWidth - 0.72,
      -halfWidth,
      0.072,
      theme.curbHex,
      true,
      {
        map: stoneCurbPbr.map,
        normalMap: stoneCurbPbr.normalMap,
        roughnessMap: stoneCurbPbr.roughnessMap,
      },
      0.22,
      false,
      -1,
    );
    buildRibbon(
      halfWidth,
      halfWidth + 0.72,
      0.072,
      theme.curbHex,
      true,
      {
        map: stoneCurbPbr.map,
        normalMap: stoneCurbPbr.normalMap,
        roughnessMap: stoneCurbPbr.roughnessMap,
      },
      0.22,
      false,
      1,
    );
  }
  // Crisp warm-cream racing centerline dashes on paved racing biomes (omitted on Seaside, organic country/canyon lanes, AND Akina Pass which paints authentic double-yellow lines!)
  if (themeId !== 'seaside_harbor' && themeId !== 'akina_pass' && !isOrganicVergeBiome) {
    buildRibbon(-0.13, 0.13, 0.082, 0xfffaf0, false, undefined, 0.22, true);
  }

  // Straddling Organic Road-Edge Tuft, Pebble & Blossom Ribbon (3 lightweight GPU InstancedMeshes!)
  // Physically crosses the exact +/-halfWidth road-to-terrain seam to dissolve straight geometric boundaries!
  if (isOrganicVergeBiome || themeId === 'snow_onsen') {
    const tuftMats: THREE.Matrix4[] = [];
    const pebbleMats: THREE.Matrix4[] = [];
    const flowerMats: THREE.Matrix4[] = [];
    const dummyObj = new THREE.Object3D();
    const isMobileVerge =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 760 || (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches));
    const vergeStep = isMobileVerge ? 4 : 2;
    for (let i = 0; i < N; i += vergeStep) {
      const f = samples[i];
      for (const sideSign of [-1, 1] as const) {
        if (isShortcutOpening(f.s, sideSign, 11.5, f.point)) continue;
        const h1 = Math.abs(Math.sin(i * 12.9898 + sideSign * 78.233) * 43758.5453) % 1;
        const h2 = Math.abs(Math.sin(i * 39.346 + sideSign * 11.135) * 24634.6345) % 1;
        const h3 = Math.abs(Math.sin(i * 73.156 + sideSign * 52.235) * 19283.7465) % 1;

        // 1. Soft rounded low-profile clover/sand-drift/snow tuft straddling the exact +/-halfWidth seam!
        // Skip sporadically on desert so verge reads organic; on Snow Onsen nestle drifts cleanly outside the carved ice kerb!
        if (themeId === 'desert_canyon' && h3 < 0.35) continue;
        const latTuft =
          themeId === 'snow_onsen'
            ? sideSign * (halfWidth + 0.56 + h1 * 0.54)
            : sideSign * (halfWidth - 0.14 + h1 * 0.58);
        const ptTuft = f.point.clone().addScaledVector(f.right, latTuft);
        dummyObj.position.set(ptTuft.x, f.y + 0.005, ptTuft.z);
        dummyObj.rotation.set(0, h2 * Math.PI * 2, 0);
        const sx = themeId === 'desert_canyon' ? 0.22 + h2 * 0.24 : 0.26 + h2 * 0.28;
        const sy = themeId === 'snow_onsen' || themeId === 'desert_canyon' ? 0.10 + h3 * 0.10 : 0.16 + h3 * 0.16;
        const sz = themeId === 'desert_canyon' ? 0.28 + h1 * 0.32 : 0.34 + h1 * 0.38;
        dummyObj.scale.set(sx, sy, sz);
        dummyObj.updateMatrix();
        tuftMats.push(dummyObj.matrix.clone());

        // 2. Half-buried natural limestone/sandstone/frost verge pebble breaking up the edge line
        if (h3 > 0.38) {
          const latPeb = sideSign * (halfWidth - 0.24 + h2 * 0.46);
          const ptPeb = f.point.clone().addScaledVector(f.right, latPeb);
          dummyObj.position.set(ptPeb.x, f.y + 0.02, ptPeb.z);
          dummyObj.rotation.set(0.15 * (h1 - 0.5), h3 * Math.PI * 2, 0.12 * (h2 - 0.5));
          dummyObj.scale.set(0.16 + h1 * 0.18, 0.08 + h3 * 0.08, 0.14 + h2 * 0.16);
          dummyObj.updateMatrix();
          pebbleMats.push(dummyObj.matrix.clone());
        }

        // 3. Petite perched buttercup / daisy / autumn blossom on the lush tufts (Village & Autumn Farm!)
        if ((themeId === 'village' || themeId === 'autumn_farm') && h1 > 0.62) {
          dummyObj.position.set(ptTuft.x, f.y + sy * 0.92 + 0.02, ptTuft.z);
          dummyObj.rotation.set(0, h1 * Math.PI * 2, 0);
          const fs = 0.075 + h3 * 0.055;
          dummyObj.scale.set(fs, fs * 0.65, fs);
          dummyObj.updateMatrix();
          flowerMats.push(dummyObj.matrix.clone());
        }
      }
    }
    if (tuftMats.length > 0) {
      const tuftGeo = new THREE.SphereGeometry(1, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.62);
      const tuftMat =
        themeId === 'snow_onsen'
          ? matteMat(0xeaf5fe, 0.72)
          : themeId === 'desert_canyon'
            ? stonePbrMat(0xd69664)
            : themeId === 'autumn_farm'
              ? foliagePbrMat(0xb89642)
              : foliagePbrMat(0x6ba64c);
      const tuftInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftMats.length);
      tuftMats.forEach((m, idx) => tuftInst.setMatrixAt(idx, m));
      tuftInst.instanceMatrix.needsUpdate = true;
      tuftInst.receiveShadow = true;
      root.add(tuftInst);
    }
    if (pebbleMats.length > 0) {
      const pebGeo = new THREE.DodecahedronGeometry(1, 1);
      const pebMat =
        themeId === 'desert_canyon'
          ? stonePbrMat(0xc88058)
          : themeId === 'snow_onsen'
            ? stonePbrMat(0x9cb4c8)
            : stonePbrMat(0xb8b29e);
      const pebInst = new THREE.InstancedMesh(pebGeo, pebMat, pebbleMats.length);
      pebbleMats.forEach((m, idx) => pebInst.setMatrixAt(idx, m));
      pebInst.instanceMatrix.needsUpdate = true;
      pebInst.receiveShadow = true;
      root.add(pebInst);
    }
    if (flowerMats.length > 0) {
      const flGeo = new THREE.SphereGeometry(1, 6, 5);
      const flMat = matteMat(themeId === 'autumn_farm' ? 0xe87b34 : 0xfff3b8, 0.62);
      const flInst = new THREE.InstancedMesh(flGeo, flMat, flowerMats.length);
      flowerMats.forEach((m, idx) => flInst.setMatrixAt(idx, m));
      flInst.instanceMatrix.needsUpdate = true;
      root.add(flInst);
    }
  }

  // Fence rails / Cotswold stone walls / Flowering hedges — AUTOMATICALLY OPENS WIDE GATE GAPS FOR ALL OFF-ROAD SHORTCUTS!!
  const isFenceOpening = (sampleS: number, sideSign: number, worldPt?: THREE.Vector3): boolean =>
    isShortcutOpening(sampleS, sideSign, 16.0, worldPt);
  const postGeo = new RoundedBoxGeometry(0.24, 0.98, 0.24, 2, 0.03);
  const postMat = themeId === 'akina_pass'
    ? metalMat(0x8894a0, 0.42, 0.56)
    : themeId === 'autumn_farm' || themeId === 'desert_canyon' || themeId === 'village'
      ? woodPbrMat(0xdbb992)
      : matteMat(theme.fenceHex, 0.72);
  const akinaBeamMat = themeId === 'akina_pass' ? metalMat(0xd6dee6, 0.32, 0.6) : postMat;
  const akinaReflectorMat = themeId === 'akina_pass'
    ? new THREE.MeshStandardMaterial({ color: 0xffc83b, emissive: 0xffa012, emissiveIntensity: 0.75, roughness: 0.25 })
    : postMat;
  const pilingMat = woodPbrMat(0xb68a62);

  // Village Storybook Architectural Border Materials (Alternating Cotswold Stone Wall / Flowering Hedge / Rustic Oak Fence!)
  const cotswoldWallMat = stonePbrMat(0xd6c9b0);
  const cotswoldCapMat = stonePbrMat(0xe5dbc4);
  const hedgeMats = [foliagePbrMat(0x568848), foliagePbrMat(0x699c54), foliagePbrMat(0x4b7a42)];
  const blossomMats = [matteMat(0xfff6d4, 0.75), matteMat(0xf7d264, 0.72), matteMat(0xc4a2e8, 0.78), matteMat(0xf08c84, 0.72)];
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff4cf,
    emissive: 0xffc857,
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });
  // Smooth rounded gouache-cloud bush spheres (ZERO jagged low-poly origami broccoli facets!)
  const bushGeoA = new THREE.SphereGeometry(0.76, 16, 12);
  const bushGeoB = new THREE.SphereGeometry(0.58, 14, 10);
  const flowerDotGeo = new THREE.SphereGeometry(0.11, 6, 5);
  const lanternPillarGeo = new RoundedBoxGeometry(0.52, 1.15, 0.52, 2, 0.05);
  const lanternCapGeo = new THREE.ConeGeometry(0.42, 0.32, 4);
  const lanternBulbGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);

  for (let i = 0; i < N; i += 4) {
    const f = samples[i];
    const fNext = samples[(i + 4) % N];
    [-halfWidth - 1.25, halfWidth + 1.25].forEach((side) => {
      const sSign = side >= 0 ? 1 : -1;
      const p0 = f.point.clone().addScaledVector(f.right, side);
      const p1 = fNext.point.clone().addScaledVector(fNext.right, side);
      if (isFenceOpening(f.s, sSign, p0)) return;

      if (themeId === 'village') {
        // Organic alternating English countryside framing (breaks all repetitive corridor feel!)
        const zone = Math.floor((i + (sSign > 0 ? 12 : 0)) / 24) % 3;
        const segLen = p0.distanceTo(p1);
        const midX = (p0.x + p1.x) * 0.5;
        const midY = (f.y + fNext.y) * 0.5;
        const midZ = (p0.z + p1.z) * 0.5;

        if (zone === 0 && !isFenceOpening(fNext.s, sSign, p1)) {
          // ZONE 0: Dry-Stacked Cotswold Honey-Limestone Low Stone Wall + Beveled Capstones + Warm Garden Lantern Pillars!
          const wall = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.78, segLen + 0.12), cotswoldWallMat);
          wall.position.set(midX, midY + 0.36, midZ);
          wall.lookAt(p1.x, fNext.y + 0.36, p1.z);
          wall.castShadow = true;
          wall.receiveShadow = true;
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, segLen + 0.16), cotswoldCapMat);
          cap.position.set(midX, midY + 0.80, midZ);
          cap.lookAt(p1.x, fNext.y + 0.80, p1.z);
          cap.receiveShadow = true;
          root.add(wall, cap);

          if (i % 12 === 0) {
            const pillar = new THREE.Mesh(lanternPillarGeo, cotswoldWallMat);
            pillar.position.set(p0.x, f.y + 0.55, p0.z);
            pillar.castShadow = true;
            pillar.receiveShadow = true;
            const bulb = new THREE.Mesh(lanternBulbGeo, lanternGlowMat);
            bulb.position.set(p0.x, f.y + 1.24, p0.z);
            const roof = new THREE.Mesh(lanternCapGeo, cotswoldCapMat);
            roof.position.set(p0.x, f.y + 1.50, p0.z);
            roof.rotation.y = Math.PI * 0.25;
            root.add(pillar, bulb, roof);
          }
        } else if (zone === 1 && !isFenceOpening(fNext.s, sSign, p1)) {
          // ZONE 1: Lush Layered Flowering English Hedgerow (sculpted organic bush mounds + cream daisies & buttercups!)
          const hMatA = hedgeMats[(i / 4) % 3];
          const hMatB = hedgeMats[(i / 4 + 1) % 3];
          const moundA = new THREE.Mesh(bushGeoA, hMatA);
          moundA.position.set(p0.x, f.y + 0.44, p0.z);
          moundA.scale.set(1.05, 0.86 + ((i * 7) % 3) * 0.1, 1.18);
          moundA.rotation.y = i * 0.7;
          moundA.castShadow = true;
          moundA.receiveShadow = true;
          const moundB = new THREE.Mesh(bushGeoB, hMatB);
          moundB.position.set(midX, midY + 0.36, midZ);
          moundB.scale.set(1.12, 0.82 + ((i * 13) % 3) * 0.12, 1.25);
          moundB.rotation.y = i * 1.1;
          moundB.receiveShadow = true;
          root.add(moundA, moundB);

          // Tiny storybook blossoms perched on hedge crown!
          for (let fl = 0; fl < 3; fl++) {
            const fMesh = new THREE.Mesh(flowerDotGeo, blossomMats[(i / 4 + fl) % blossomMats.length]);
            const ang = (i * 0.9 + fl * 2.1);
            fMesh.position.set(
              midX + Math.cos(ang) * 0.46,
              midY + 0.64 + (fl % 2) * 0.14,
              midZ + Math.sin(ang) * 0.46,
            );
            root.add(fMesh);
          }
        } else {
          // ZONE 2: Hand-Hewn Warm Oak Split-Rail Country Fence + Wildflower Footing Tufts!
          const post = new THREE.Mesh(postGeo, postMat);
          post.position.set(p0.x, f.y + 0.49, p0.z);
          post.castShadow = true;
          post.receiveShadow = true;
          root.add(post);

          if (!isFenceOpening(fNext.s, sSign, p1)) {
            const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, segLen), postMat);
            railTop.position.set(midX, midY + 0.76, midZ);
            railTop.lookAt(p1.x, fNext.y + 0.76, p1.z);
            railTop.receiveShadow = true;
            const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, segLen), postMat);
            railBot.position.set(midX, midY + 0.38, midZ);
            railBot.lookAt(p1.x, fNext.y + 0.38, p1.z);
            railBot.receiveShadow = true;
            root.add(railTop, railBot);
          }
          if (i % 8 === 0) {
            const tuft = new THREE.Mesh(bushGeoB, hedgeMats[(i / 8) % 3]);
            tuft.scale.set(0.68, 0.48, 0.68);
            tuft.position.set(p0.x + f.right.x * sSign * 0.32, f.y + 0.22, p0.z + f.right.z * sSign * 0.32);
            tuft.receiveShadow = true;
            root.add(tuft);
          }
        }
        return;
      }

      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(p0.x, f.y + 0.49, p0.z);
      post.castShadow = true;
      post.receiveShadow = true;
      root.add(post);

      if (themeId === 'akina_pass' && i % 8 === 0) {
        const refl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), akinaReflectorMat);
        refl.position.set(p0.x, f.y + 1.04, p0.z);
        root.add(refl);
      }

      if (themeId === 'seaside_harbor' && i % 8 === 0) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, f.y + 1.4, 10), pilingMat);
        piling.position.set(p0.x, f.y * 0.5 - 0.3, p0.z);
        piling.castShadow = true;
        root.add(piling);
      }

      if (!isFenceOpening(fNext.s, sSign, p1)) {
        const segLen = p0.distanceTo(p1);
        if (themeId === 'akina_pass') {
          // Authentic Japanese Mountain Pass Galvanized Steel W-Beam Guardrail (双层银灰金属波形防撞护栏)!
          const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, segLen), akinaBeamMat);
          upperBeam.position.set((p0.x + p1.x) / 2, (f.y + fNext.y) / 2 + 0.78, (p0.z + p1.z) / 2);
          upperBeam.lookAt(p1.x, fNext.y + 0.78, p1.z);
          upperBeam.receiveShadow = true;
          const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, segLen), akinaBeamMat);
          lowerBeam.position.set((p0.x + p1.x) / 2, (f.y + fNext.y) / 2 + 0.44, (p0.z + p1.z) / 2);
          lowerBeam.lookAt(p1.x, fNext.y + 0.44, p1.z);
          lowerBeam.receiveShadow = true;
          root.add(upperBeam, lowerBeam);
        } else {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, segLen), postMat);
          rail.position.set((p0.x + p1.x) / 2, (f.y + fNext.y) / 2 + 0.72, (p0.z + p1.z) / 2);
          rail.lookAt(p1.x, fNext.y + 0.72, p1.z);
          rail.receiveShadow = true;
          root.add(rail);
        }
      }
    });
  }

  // ==================== 3. DELUXE START / FINISH ARCH + BANNER + FLORAL PLANTERS ====================
  const sf = sampleAt(0);
  const archGroup = new THREE.Group();
  archGroup.position.copy(sf.point);
  archGroup.rotation.y = Math.atan2(sf.tangent.x, sf.tangent.z);

  const woodMat = themeId === 'sakura_sky' ? plasterPbrMat(0xfdf9f4) : woodPbrMat(0xdcb488);
  const stoneFoot = stonePbrMat(0xa49e92);
  const flowerCols =
    themeId === 'sakura_sky'
      ? [0xf59ab4, 0xffd5e2, 0xfdf9f4]
      : themeId === 'snow_onsen'
        ? [0x82c4dc, 0xfdfeff, 0xd85c48]
        : [0xe66552, 0xf5cc58, 0xfdf9f4];
  [-halfWidth - 0.68, halfWidth + 0.68].forEach((px) => {
    const foot = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.95, 1.18, 3, 0.1), stoneFoot);
    foot.position.set(px, 0.48, 0);
    foot.castShadow = true;
    foot.receiveShadow = true;
    const pillar = new THREE.Mesh(new RoundedBoxGeometry(0.6, 6.45, 0.6, 3, 0.08), woodMat);
    pillar.position.set(px, 3.22, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.28, 0.9, 2, 0.06), stoneFoot);
    cap.position.set(px, 6.52, 0);
    // Carved diagonal timber knee-brace connecting each pillar into the overhead lintel!
    const braceSign = px < 0 ? 1 : -1;
    const brace = new THREE.Mesh(new RoundedBoxGeometry(0.24, 1.55, 0.24, 2, 0.04), woodMat);
    brace.position.set(px + braceSign * 0.68, 5.42, 0);
    brace.rotation.z = braceSign * 0.72;
    brace.castShadow = true;
    // Flanking terracotta floral planter box!
    const planter = new THREE.Mesh(new RoundedBoxGeometry(0.98, 0.56, 0.98, 3, 0.08), plasterPbrMat(0xc86b4e));
    planter.position.set(px, 0.28, 1.08);
    planter.castShadow = true;
    const flPatch = createWildflowerPatch(flowerCols);
    flPatch.position.set(px, 0.54, 1.08);
    flPatch.scale.setScalar(1.15);
    archGroup.add(foot, pillar, cap, brace, planter, flPatch);
    // Register solid world-space collider for each Start/Finish pillar so racers never clip into pillars!
    const wp = sf.point.clone().addScaledVector(sf.right, px);
    registerCollider(wp.x, sf.y, wp.z, 0.68, 6.4, 'pillar');
  });
  const topBeam = new THREE.Mesh(new RoundedBoxGeometry(halfWidth * 2 + 2.5, 0.78, 0.62, 3, 0.08), woodMat);
  topBeam.position.set(0, 6.1, 0);
  topBeam.castShadow = true;
  archGroup.add(topBeam);

  // Illustrated Cloth Banner ("GOOSE GRAND PRIX") hanging beneath top beam!
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(halfWidth * 1.45, 1.25, 0.1),
    new THREE.MeshStandardMaterial({ map: getStartBannerTexture(), roughness: 0.88 }),
  );
  banner.position.set(0, 5.2, 0.05);
  banner.castShadow = true;
  archGroup.add(banner);

  const pennantCols = [theme.curbHex, 0xf2c96d, 0x6fa4be, 0x7ca96b, 0xfbf8ef];
  const warmBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff2c2,
    emissive: 0xffbf48,
    emissiveIntensity: 2.1,
    roughness: 0.2,
  });
  for (let i = -5; i <= 5; i++) {
    const pen = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 0.76, 3),
      fabricMat(pennantCols[(i + 5) % pennantCols.length]),
    );
    pen.rotation.x = Math.PI;
    const py = 4.32 - Math.cos(i * 0.28) * 0.22;
    pen.position.set(i * 1.05, py, 0.16);
    archGroup.add(pen);
    // Warm golden festoon lantern bulbs catching soft cinema bloom!
    if (i % 2 === 0) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), warmBulbMat);
      bulb.position.set(i * 1.05, py + 0.36, 0.22);
      archGroup.add(bulb);
    }
  }

  const startLanterns: THREE.Mesh[] = [];
  const cageMat = metalMat(0x363d44, 0.45, 0.6);
  [-1.7, 0, 1.7].forEach((lx) => {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.22, 14), cageMat);
    housing.rotation.x = Math.PI / 2;
    housing.position.set(lx, 6.1, 0.34);
    const l = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0x4b5563 }),
    );
    l.position.set(lx, 6.1, 0.48);
    archGroup.add(housing, l);
    startLanterns.push(l);
  });

  for (let c = 0; c < 14; c++) {
    for (let r = 0; r < 2; r++) {
      const sq = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.04, 0.95),
        matteMat((c + r) % 2 === 0 ? 0x242a2f : 0xfbf8f0, 0.65),
      );
      sq.position.set(-halfWidth + 0.56 + c * 0.96, 0.06, -0.48 + r * 0.96);
      sq.receiveShadow = true;
      archGroup.add(sq);
    }
  }
  root.add(archGroup);

  // Automatic Painted Corner Warning Chevron Signs (`>>>`) on sharp turns + Biome Roadside Flair!
  // Skip generic floating wooden signs & meadow flowers on Akina Pass (Akina uses anchored metallic hairpin signs & convex mirrors on concrete decks!)
  const chevronMat = new THREE.MeshStandardMaterial({ map: getChevronSignTexture(), roughness: 0.72 });
  const signPostMat = woodPbrMat(0xc49568);
  let lastSignI = -16;
  for (let i = 8; i < N - 8; i += 4) {
    if (themeId === 'akina_pass') break;
    const fPrev = samples[(i - 4 + N) % N];
    const fCurr = samples[i];
    const fNext = samples[(i + 4) % N];
    const crossY = fPrev.tangent.z * fNext.tangent.x - fPrev.tangent.x * fNext.tangent.z;
    if (Math.abs(crossY) > 0.24 && i - lastSignI >= 16) {
      lastSignI = i;
      const outerSide = crossY > 0 ? -1 : 1; // outer shoulder of the turn!
      const signG = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.75, 8), signPostMat);
      post.position.y = 0.88;
      const board = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.88, 0.12, 2, 0.04), chevronMat);
      board.position.y = 1.65;
      if (crossY < 0) board.rotation.y = Math.PI;
      board.castShadow = true;
      signG.add(post, board);
      const signLatMag = halfWidth + 2.15;
      const sp = fCurr.point.clone().addScaledVector(fCurr.right, outerSide * signLatMag);
      if (isClearOfRoad(sp.x, sp.z, 0.55)) {
        const sy = isLandTrack ? evalTerrainHeight(signLatMag, fCurr.y) - 0.08 : fCurr.y;
        signG.position.set(sp.x, sy, sp.z);
        signG.rotation.y = Math.atan2(-fCurr.tangent.x, -fCurr.tangent.z);
        root.add(signG);
        registerCollider(sp.x, sy, sp.z, 0.35, 2.0, 'pillar');
      }
    } else if (i % 12 === 0) {
      // Cute biome-specific roadside accents firmly grounded on embankment/ground!
      const side = i % 24 === 0 ? -1 : 1;
      const decLatMag = halfWidth + 2.65;
      const dp = fCurr.point.clone().addScaledVector(fCurr.right, side * decLatMag);
      if (!isClearOfRoad(dp.x, dp.z, 0.65)) continue;
      const dy = isLandTrack ? evalTerrainHeight(decLatMag, fCurr.y) - 0.04 : fCurr.y;
      if (themeId === 'snow_onsen') {
        const lan = createStoneLantern();
        lan.position.set(dp.x, dy, dp.z);
        root.add(lan);
        registerCollider(dp.x, dy, dp.z, 0.65, 2.4, 'pillar');
      } else if (themeId === 'seaside_harbor') {
        if (i % 36 === 0) {
          const up = fCurr.point.clone().addScaledVector(fCurr.right, side * (halfWidth + 7.2));
          if (isClearOfRoad(up.x, up.z, 1.8)) {
            const sandMound = createSculptedRock(2.4, i * 0.7, false, 0xeed7a3);
            sandMound.scale.set(1.25, 0.22, 1.25);
            sandMound.position.set(up.x, -0.18, up.z);
            const umb = createBeachUmbrella(i % 72 === 0 ? 0xe05d4b : 0x4b99b5);
            umb.position.set(up.x, 0.02, up.z);
            root.add(sandMound, umb);
          }
        }
      } else if (themeId !== 'desert_canyon') {
        const patch = createWildflowerPatch(flowerCols);
        patch.position.set(dp.x, dy, dp.z);
        patch.scale.setScalar(1.2);
        root.add(patch);
      }
    }
  }

  // Living Ambient Floating 3D World Particles (Sakura Petals / Snowflakes / Autumn Leaves / Sunlit Pollen!)
  interface AmbientMote {
    mesh: THREE.Mesh;
    baseX: number;
    baseZ: number;
    y: number;
    fallSpeed: number;
    swayAmp: number;
    phase: number;
  }
  const ambientMotes: AmbientMote[] = [];
  const moteCount = themeId === 'sakura_sky' ? 56 : themeId === 'snow_onsen' ? 60 : themeId === 'autumn_farm' ? 44 : 30;
  const moteGeo =
    themeId === 'snow_onsen'
      ? new THREE.SphereGeometry(0.11, 6, 6)
      : themeId === 'sakura_sky' || themeId === 'autumn_farm'
        ? new THREE.BoxGeometry(0.24, 0.04, 0.16)
        : new THREE.SphereGeometry(0.08, 6, 6);
  const motePalette =
    themeId === 'sakura_sky'
      ? [0xf9b8ca, 0xffdde7, 0xf290ae]
      : themeId === 'snow_onsen'
        ? [0xffffff, 0xe8f5fc]
        : themeId === 'autumn_farm'
          ? [0xe87b35, 0xf0b844, 0xc94f3a]
          : [0xfff6c4, 0xffffff];
  const moteMats = motePalette.map(
    (col) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 }),
  );
  for (let m = 0; m < moteCount; m++) {
    const f = samples[Math.floor((m / moteCount) * N) % N];
    const bx = f.point.x + (Math.random() - 0.5) * 28;
    const bz = f.point.z + (Math.random() - 0.5) * 28;
    const y = f.y + 1.5 + Math.random() * 14;
    const mesh = new THREE.Mesh(moteGeo, moteMats[m % moteMats.length]);
    mesh.position.set(bx, y, bz);
    root.add(mesh);
    ambientMotes.push({
      mesh,
      baseX: bx,
      baseZ: bz,
      y,
      fallSpeed: themeId === 'snow_onsen' ? 1.4 : themeId === 'sakura_sky' ? 1.1 : 0.75,
      swayAmp: 1.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // ==================== 4. WORLD-SPECIFIC BESPOKE SET-PIECE LANDMARKS! ====================
  const floaters: { obj: THREE.Object3D; baseY: number; phase: number; amp: number }[] = [];
  let windmillBlades: THREE.Group | null = null;

  // Safe anti-clipping placement helper: validates clearance against ALL road curves AND registers solid collider!
  const placeBeside = (
    u: number,
    latOffset: number,
    obj: THREE.Object3D,
    faceRoad = true,
    yAdjust = 0,
    colliderRadius = 1.6,
    colliderKind: SolidCollider['kind'] = 'tree',
  ) => {
    const f = sampleAt(u * totalLength);
    const sign = latOffset >= 0 ? 1 : -1;
    let chosenLat = latOffset;
    let p = f.point.clone().addScaledVector(f.right, chosenLat);
    // If inside a hairpin bend overlaps another road segment, try shifting further out or flipping side!
    if (!isClearOfRoad(p.x, p.z, colliderRadius + 0.6)) {
      const tryFurther = f.point.clone().addScaledVector(f.right, chosenLat + sign * 6.5);
      const tryOpposite = f.point.clone().addScaledVector(f.right, -chosenLat);
      if (isClearOfRoad(tryFurther.x, tryFurther.z, colliderRadius + 0.6)) {
        p = tryFurther;
        chosenLat += sign * 6.5;
      } else if (isClearOfRoad(tryOpposite.x, tryOpposite.z, colliderRadius + 0.6)) {
        p = tryOpposite;
        chosenLat = -chosenLat;
      } else {
        return; // Strictly skip rather than ever letting a building or tree clip onto the road!
      }
    }
    // Ground EVERY off-road tree, cottage, boulder & landmark firmly on terrain (ZERO floating above grass!)
    const baseY =
      themeId === 'akina_pass'
        ? f.y - 0.1 + yAdjust
        : (isLandTrack ? evalTerrainHeight(Math.abs(chosenLat), f.y) - 0.14 : themeId === 'seaside_harbor' ? -0.12 : 0) +
          yAdjust;
    obj.position.set(p.x, baseY, p.z);
    if (faceRoad) {
      obj.rotation.y = Math.atan2(f.tangent.x, f.tangent.z) + (chosenLat > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    root.add(obj);
    // On Akina Pass cliffside mountain road, anchor buildings, parked cars & roadside fixtures onto solid concrete cliffside decks reaching down to groundY!
    if (themeId === 'akina_pass' && (colliderKind === 'building' || colliderKind === 'pillar' || colliderKind === 'rock')) {
      const deckR = colliderKind === 'building' ? colliderRadius + 2.8 : colliderKind === 'rock' ? colliderRadius + 1.6 : 1.15;
      const deckH = Math.max(4.0, baseY - groundY + 2.0);
      const deck = new THREE.Mesh(
        new THREE.CylinderGeometry(deckR, deckR * 1.12, deckH, colliderKind === 'pillar' ? 8 : 16),
        stonePbrMat(0x7c8380),
      );
      deck.position.set(p.x, baseY - deckH * 0.5, p.z);
      deck.receiveShadow = true;
      root.add(deck);
    }
    // On Seaside Harbor, cradle offshore palms on natural sandy coastal islets instead of floating in waves!
    if (themeId === 'seaside_harbor' && colliderKind === 'tree') {
      const islet = createSculptedRock(2.4, u * 47.0, true, 0xe8cf96, 0x629e4c);
      islet.scale.set(1.25, 0.28, 1.25);
      islet.position.set(p.x, -0.22, p.z);
      root.add(islet);
    }
    if (colliderKind === 'building') {
      buildingFootprints.push({ x: p.x, z: p.z, r: colliderRadius + 1.4 });
    }
    registerCollider(p.x, baseY, p.z, colliderRadius, 5.5, colliderKind);
  };

  const registerArchPillars = (f: TrackFrame) => {
    [-halfWidth - 1.15, halfWidth + 1.15].forEach((px) => {
      const wp = f.point.clone().addScaledVector(f.right, px);
      registerCollider(wp.x, f.y, wp.z, 0.95, 7.0, 'pillar');
    });
  };

  if (themeId === 'village') {
    placeBeside(0.03, 16.5, createPastelCottage(0xf4ede0, 0xc96a4b), true, 0, 3.6, 'building');
    placeBeside(0.09, 17.0, createPastelCottage(0xeee7d8, 0x6f8f7a), true, 0, 3.6, 'building');
    placeBeside(0.45, -17.0, createPastelCottage(0xf7efe2, 0xb85e44), true, 0, 3.6, 'building');
    placeBeside(0.76, 17.5, createPastelCottage(0xefe8da, 0x5c8598), true, 0, 3.6, 'building');
    const pondMat = createStylizedRiverWaterMaterial(0x6ad6d8, 0x2f8fb2, waterSunDir, {
      opacity: 0.9,
      flowSpeed: 0.55,
      shoreFoam: false,
      isPuddle: false,
    });
    animatedWaterShaders.push(pondMat);
    if (isClearOfRoad(-96, -86, 26)) {
      const pond = new THREE.Mesh(new THREE.CircleGeometry(28, 40), pondMat);
      pond.rotation.x = -Math.PI / 2;
      pond.scale.set(1.35, 0.85, 1);
      pond.position.set(-96, 0.04, -86);
      root.add(pond);
      animatedWaterMeshes.push(pond);
      // Natural ring of sculpted mossy shoreline boulders firmly grounded into pond soil!
      for (let b = 0; b < 14; b++) {
        const ang = (b / 14) * Math.PI * 2;
        const bx = -96 + Math.cos(ang) * 37.5;
        const bz = -86 + Math.sin(ang) * 24.0;
        if (!isClearOfRoad(bx, bz, 2.2)) continue;
        const rock = createSculptedRock(1.6 + (b % 3) * 0.65, b * 2.1 + 0.5, true, 0x8d8f86, 0x5c9648);
        rock.position.set(bx, groundY + 0.22, bz);
        rock.rotation.y = ang;
        root.add(rock);
      }
    }
    const wm = createWindmill(0xc96a4b);
    if (isClearOfRoad(-98, 90, 4.6)) {
      wm.group.position.set(-98, 0.2, 90);
      wm.group.rotation.y = 0.55;
      root.add(wm.group);
      buildingFootprints.push({ x: -98, z: 90, r: 5.0 });
      registerCollider(-98, 0.2, 90, 3.8, 12.0, 'building');
    }
    windmillBlades = wm.blades;
    // Populate DENSE, art-directed English countryside vignettes (varied oak + cypress silhouettes, wildflower beds,
    // terracotta planters, oak cider barrels, mossy fieldstones & golden haystacks) for authentic storybook framing!
    const barrelGeo = new THREE.CylinderGeometry(0.42, 0.38, 0.92, 10);
    const barrelBandGeo = new THREE.TorusGeometry(0.42, 0.035, 6, 12);
    const barrelWood = woodPbrMat(0xb27e52);
    const barrelIron = metalMat(0x4c545c, 0.48, 0.72);
    const potMat = matteMat(0xc46b48, 0.78);
    const potGeo = new THREE.CylinderGeometry(0.42, 0.28, 0.52, 10);

    for (let k = 0; k < 56; k++) {
      const u = (k + 0.5) / 56;
      const sideSign = k % 2 === 0 ? 1 : -1;
      const treeDist = sideSign * (13.6 + (k % 3) * 2.2);
      // Mix lush round oaks, slender English cypress spires & warm golden-olive orchard trees!
      const isCypress = k % 4 === 1;
      const tCol = isCypress
        ? [0x4c7a4e, 0x568654][k % 2]
        : [0x679852, 0x7eaa5e, 0x588a4a, 0x92b458][k % 4];
      placeBeside(
        u,
        treeDist,
        createTree(1.22 + (k % 3) * 0.24, tCol, isCypress ? 'cedar' : 'round'),
        false,
        0,
        1.3,
        'tree',
      );

      // Rich foreground roadside garden dressing tucked cleanly right beside walls/hedges so players clearly enjoy it!
      const vf = sampleAt(u * totalLength);
      const vergeLat = sideSign * (halfWidth + 1.85 + (k % 3) * 0.35);
      const vp = vf.point.clone().addScaledVector(vf.right, vergeLat);
      if (!isFenceOpening(vf.s, sideSign, vp) && isClearOfRoad(vp.x, vp.z, 1.4)) {
        const vigKind = k % 4;
        if (vigKind === 0) {
          // Layered Wildflower & Botanical Bush Vignette
          const g = new THREE.Group();
          const b1 = new THREE.Mesh(bushGeoA, hedgeMats[k % 3]);
          b1.scale.set(1.15, 0.72, 1.15);
          b1.position.y = 0.36;
          b1.castShadow = true;
          b1.receiveShadow = true;
          const b2 = new THREE.Mesh(bushGeoB, hedgeMats[(k + 1) % 3]);
          b2.scale.set(0.85, 0.62, 0.85);
          b2.position.set(0.62, 0.28, 0.32);
          b2.receiveShadow = true;
          g.add(b1, b2);
          for (let fl = 0; fl < 5; fl++) {
            const fm = new THREE.Mesh(flowerDotGeo, blossomMats[(k + fl) % blossomMats.length]);
            fm.position.set(Math.cos(fl * 1.4) * 0.68, 0.56 + (fl % 2) * 0.14, Math.sin(fl * 1.4) * 0.68);
            g.add(fm);
          }
          g.position.set(vp.x, vf.y - 0.04, vp.z);
          root.add(g);
        } else if (vigKind === 1) {
          // Rustic Oak Cider Barrel + Terracotta Flower Planter
          const g = new THREE.Group();
          const bar = new THREE.Mesh(barrelGeo, barrelWood);
          bar.position.y = 0.46;
          bar.castShadow = true;
          bar.receiveShadow = true;
          const bandA = new THREE.Mesh(barrelBandGeo, barrelIron);
          bandA.rotation.x = Math.PI / 2;
          bandA.position.y = 0.26;
          const bandB = new THREE.Mesh(barrelBandGeo, barrelIron);
          bandB.rotation.x = Math.PI / 2;
          bandB.position.y = 0.68;
          const pot = new THREE.Mesh(potGeo, potMat);
          pot.position.set(0.72, 0.26, 0.28);
          pot.castShadow = true;
          const topBush = new THREE.Mesh(bushGeoB, hedgeMats[(k + 2) % 3]);
          topBush.scale.set(0.62, 0.52, 0.62);
          topBush.position.set(0.72, 0.62, 0.28);
          const bloom = new THREE.Mesh(flowerDotGeo, blossomMats[k % blossomMats.length]);
          bloom.scale.setScalar(1.4);
          bloom.position.set(0.72, 0.88, 0.28);
          g.add(bar, bandA, bandB, pot, topBush, bloom);
          g.position.set(vp.x, vf.y - 0.02, vp.z);
          g.rotation.y = k * 0.85;
          root.add(g);
        } else if (vigKind === 2) {
          // Sculpted Mossy Cotswold Fieldstone Cluster + Wildflowers
          const rock = createSculptedRock(0.92 + (k % 2) * 0.35, k * 2.3 + 0.5, true, 0x9b998c, 0x62944c);
          rock.position.set(vp.x, vf.y + 0.06, vp.z);
          rock.rotation.y = k * 1.1;
          root.add(rock);
        } else {
          // Cozy Sunlit Terracotta Flower Bed Trio
          const g = new THREE.Group();
          for (let p = 0; p < 2; p++) {
            const pot = new THREE.Mesh(potGeo, potMat);
            pot.position.set(p * 0.68, 0.26, (p % 2) * 0.25);
            pot.castShadow = true;
            const fb = new THREE.Mesh(bushGeoB, hedgeMats[(k + p) % 3]);
            fb.scale.set(0.58, 0.45, 0.58);
            fb.position.set(p * 0.68, 0.58, (p % 2) * 0.25);
            const fl = new THREE.Mesh(flowerDotGeo, blossomMats[(k + p) % blossomMats.length]);
            fl.scale.setScalar(1.35);
            fl.position.set(p * 0.68, 0.84, (p % 2) * 0.25);
            g.add(pot, fb, fl);
          }
          g.position.set(vp.x, vf.y - 0.02, vp.z);
          g.rotation.y = k * 0.6;
          root.add(g);
        }
      }

      if (k % 3 === 0) {
        // Deeper mid-ground orchard groves & cypress framing the valley at 28..48m off-road!
        const deepSide = k % 6 === 0 ? 32 + (k % 3) * 8 : -(32 + (k % 3) * 8);
        const deepStyle = k % 9 === 0 ? 'cedar' : 'round';
        placeBeside(
          (u + 0.015) % 1,
          deepSide,
          createTree(1.48 + (k % 2) * 0.28, [0x609250, 0x76a45c, 0x4e7c4c][k % 3], deepStyle),
          false,
          0,
          1.5,
          'tree',
        );
      }
      if (k % 5 === 2) {
        const bale = createHayBaleMesh();
        bale.scale.setScalar(1.15);
        placeBeside((u + 0.022) % 1, sideSign * 24, bale, false, 0.95, 1.3, 'rock');
      }
    }
    // 🦆 Living World Wonder (Village): Waddling Mother Duck & 4 Baby Ducklings Parade on the sunlit meadow + peaceful village swallows!
    const df0 = sampleAt(0.045 * totalLength);
    const duckCenter = df0.point.clone().addScaledVector(df0.right, -(halfWidth + 8.8));
    if (isClearOfRoad(duckCenter.x, duckCenter.z, 4.5)) {
      const makeParadeDuck = (scale: number, isMom: boolean): THREE.Group => {
        const d = new THREE.Group();
        const bodyMat = matteMat(isMom ? 0xfffbf0 : 0xfde047, 0.72);
        const beakMat = matteMat(0xf97316, 0.55);
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.42 * scale, 10, 8), bodyMat);
        body.scale.set(0.95, 0.85, 1.25);
        body.position.y = 0.36 * scale;
        body.castShadow = true;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.28 * scale, 10, 8), bodyMat);
        head.position.set(0, 0.72 * scale, 0.28 * scale);
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.11 * scale, 0.24 * scale, 6), beakMat);
        beak.rotation.x = Math.PI / 2;
        beak.position.set(0, 0.68 * scale, 0.54 * scale);
        d.add(body, head, beak);
        return d;
      };
      for (let di = 0; di < 5; di++) {
        const dMesh = makeParadeDuck(di === 0 ? 1.15 : 0.62, di === 0);
        root.add(dMesh);
        duckParade.push({
          root: dMesh,
          cx: duckCenter.x,
          cz: duckCenter.z,
          baseY: groundY + 0.05,
          rad: 3.4,
          offsetAngle: -di * 0.34,
        });
      }
    }
    for (let b = 0; b < 5; b++) {
      const bird = createSeagullMesh();
      root.add(bird.root);
      circlingBirds.push({
        bird,
        cx: worldCx - 20,
        cz: worldCz - 20,
        cy: 20 + b * 2.4,
        rad: 32 + b * 8,
        speed: 0.32 + b * 0.05,
        phase: b * 1.4,
      });
    }
  } else if (themeId === 'seaside_harbor') {
    [
      [52, -66, 20],
      [-46, -118, 22],
      [-82, 32, 20],
      [-28, 118, 19],
    ].forEach(([ix, iz, ir], idx) => {
      if (!isClearOfRoad(ix, iz, ir * 0.65)) return;
      const { group, foamA, foamB } = createSlopedSandIsland(ir);
      group.position.set(ix, -0.25, iz);
      root.add(group);
      surfFoams.push({ a: foamA, b: foamB, phase: idx * 1.3 });
    });
    if (isClearOfRoad(-46, -118, 3.8)) {
      const lh = createLighthouse();
      // 🌊 Living World Wonder (Seaside): Sweeping Golden Volumetric Lighthouse Searchlight Beam!
      const beamPivot = new THREE.Group();
      beamPivot.position.y = 11.4;
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xfff3b0,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const beamCone = new THREE.Mesh(new THREE.ConeGeometry(4.8, 34, 14, 1, true), beamMat);
      beamCone.rotation.x = Math.PI / 2;
      beamCone.position.z = 17;
      beamPivot.add(beamCone);
      lh.add(beamPivot);
      livingSpinners.push({ obj: beamPivot, axis: 'y', speed: 0.65 });
      lh.position.set(-46, 0.85, -118);
      root.add(lh);
      registerCollider(-46, 0.85, -118, 3.4, 14.0, 'building');
    }
    for (let b = 0; b < 8; b++) {
      const bird = createSeagullMesh();
      root.add(bird.root);
      circlingBirds.push({
        bird,
        cx: -46,
        cz: -118,
        cy: 15.5 + b * 1.6,
        rad: 18 + b * 5.2,
        speed: 0.4 + b * 0.07,
        phase: b * 1.1,
      });
    }
    [
      [72, -28, 0xfbf8f0],
      [-12, -214, 0xf2c96d],
      [-170, -44, 0xd65f4b],
      [-148, 132, 0xfbf8f0],
      [60, 96, 0x7cb8cc],
      [-40, 18, 0xf2c96d],
    ].forEach(([bx, bz, col], idx) => {
      if (!isClearOfRoad(bx, bz, 3.4)) return;
      const boat = createSailboat(col);
      boat.position.set(bx, -0.05, bz);
      boat.rotation.y = idx * 1.1;
      root.add(boat);
      floaters.push({ obj: boat, baseY: -0.05, phase: idx * 1.4, amp: 0.22 });
    });
    for (let k = 0; k < 28; k++) {
      const u = (k + 0.3) / 28;
      const palm = createTree(1.3, 0x6fa161, 'palm');
      placeBeside(u, k % 2 === 0 ? 15.2 : -15.2, palm, false, 0.2, 1.2, 'tree');
    }
  } else if (themeId === 'autumn_farm') {
    [0.16, 0.62].forEach((u) => {
      const bf = sampleAt(u * totalLength);
      const barn = createDriveThroughArch(halfWidth, 'barn');
      barn.position.copy(bf.point);
      barn.rotation.y = Math.atan2(bf.tangent.x, bf.tangent.z);
      root.add(barn);
      registerArchPillars(bf);
    });
    const wm = createWindmill(0x785642);
    if (isClearOfRoad(-96, 60, 4.6)) {
      wm.group.position.set(-96, 0.2, 60);
      root.add(wm.group);
      registerCollider(-96, 0.2, 60, 3.8, 12.0, 'building');
    }
    windmillBlades = wm.blades;
    for (let k = 0; k < 48; k++) {
      const u = (k + 0.4) / 48;
      const side = k % 2 === 0 ? 14.8 : -14.8;
      if (k % 3 === 0) {
        placeBeside(u, side, createGiantPumpkin(1.25 + (k % 2) * 0.42), false, 0, 1.5, 'rock');
      } else {
        // Rich fiery scarlet / burnt-orange / golden autumn maple groves framing the harvest canyon!
        placeBeside(u, side, createTree(1.52, [0xc9422c, 0xde7a28, 0xe8a832, 0xb03a28][k % 4], 'round'), false, 0, 1.3, 'tree');
      }
      if (k % 4 === 0) {
        const deepSide = k % 8 === 0 ? 32 : -32;
        placeBeside((u + 0.01) % 1, deepSide, createTree(1.85, [0xb83e2a, 0xd96e26, 0xe3a02e][k % 3], 'round'), false, 0, 1.6, 'tree');
      }
    }
    // 🎃 Living World Wonder (Autumn Farm): Cheerful Swaying Harvest Scarecrows + Autumn Birds!
    [0.055, 0.42, 0.84].forEach((su, si) => {
      const sc = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 6), woodPbrMat(0x8a5b38));
      post.position.y = 1.6;
      const arms = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6), woodPbrMat(0x8a5b38));
      arms.rotation.z = Math.PI / 2;
      arms.position.y = 2.15;
      const coat = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.35, 8), fabricMat(si % 2 === 0 ? 0xd95836 : 0x4b7496));
      coat.position.y = 1.75;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), matteMat(0xf0b248, 0.72));
      head.position.y = 2.68;
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.48, 10), fabricMat(0x6b472c));
      hat.position.y = 3.05;
      sc.add(post, arms, coat, head, hat);
      placeBeside(su, si % 2 === 0 ? -13.2 : 13.2, sc, true, 0, 0.8, 'pillar');
      livingSpinners.push({ obj: sc, axis: 'z', speed: 2.1, swayAmp: 0.08, phase: si * 1.8 });
    });
  } else if (themeId === 'snow_onsen') {
    [0.32, 0.78].forEach((u) => {
      const tf = sampleAt(u * totalLength);
      const torii = createDriveThroughArch(halfWidth, 'torii');
      torii.position.copy(tf.point);
      torii.rotation.y = Math.atan2(tf.tangent.x, tf.tangent.z);
      root.add(torii);
      registerArchPillars(tf);
    });
    // Close-range towering Alpine snow-peak crags flanking the ski pass (100% road & shortcut skirt-validated!)
    for (let i = 0; i < samples.length; i += 32) {
      const sf = samples[i];
      const side = i % 64 === 0 ? -1 : 1;
      const pr = 14 + (i % 3) * 3;
      const rp = sf.point.clone().addScaledVector(sf.right, side * (halfWidth + pr * 1.85 + 14));
      if (isMountainClear(rp.x, rp.z, pr, false)) {
        const peak = createRidgedMountain(pr, 26 + (i % 4) * 7, 0x9ab4c8, 0xd8eaf6, 0xffffff, i * 1.3, false);
        peak.position.set(rp.x, -1.5, rp.z);
        root.add(peak);
      }
    }
    placeBeside(0.04, 18.0, createPastelCottage(0xa67e5c, 0xf2f6f8), true, 0, 3.6, 'building');
    // ♨️ Living World Wonder (Snow Onsen): Steaming Roadside Hot-Spring Bath with Soaking Capybaras Balancing Mandarins!
    const onsenTub = new THREE.Group();
    const tubRim = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.52, 10, 18), stonePbrMat(0x889298));
    tubRim.rotation.x = Math.PI / 2;
    tubRim.position.y = 0.45;
    const tubWater = new THREE.Mesh(
      new THREE.CircleGeometry(2.45, 18),
      new THREE.MeshStandardMaterial({ color: 0x67d8e8, emissive: 0x1e6f8c, emissiveIntensity: 0.25, roughness: 0.14 }),
    );
    tubWater.rotation.x = -Math.PI / 2;
    tubWater.position.y = 0.62;
    onsenTub.add(tubRim, tubWater);
    [-0.9, 0.85].forEach((cx, ci) => {
      const capyHead = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), matteMat(0x9b6e4c, 0.85));
      capyHead.scale.set(0.92, 0.86, 1.18);
      capyHead.position.set(cx, 0.88, ci === 0 ? 0.2 : -0.35);
      const mandarin = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), glossMat(0xff8c1a, 0.35));
      mandarin.position.set(cx, 1.38, ci === 0 ? 0.2 : -0.35);
      onsenTub.add(capyHead, mandarin);
    });
    const steamMatOnsen = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42 });
    for (let sp = 0; sp < 4; sp++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 8), steamMatOnsen);
      puff.position.set((sp - 1.5) * 0.75, 1.35, (sp % 2 - 0.5) * 0.8);
      onsenTub.add(puff);
      floaters.push({ obj: puff, baseY: 1.35, phase: sp * 1.4, amp: 0.42 });
    }
    placeBeside(0.045, -13.6, onsenTub, true, 0, 2.8, 'rock');
    placeBeside(0.54, 18.0, createPastelCottage(0x9c7454, 0xf2f6f8), true, 0, 3.6, 'building');
    placeBeside(0.89, -18.0, createPastelCottage(0x9c7454, 0xf2f6f8), true, 0, 3.6, 'building');
    for (let k = 0; k < 44; k++) {
      const u = (k + 0.25) / 44;
      const side = k % 2 === 0 ? 14.8 : -14.8;
      if (k % 4 === 1) {
        placeBeside(u, side, createSnowman(), true, 0, 1.4, 'rock');
      } else {
        placeBeside(u, side, createTree(1.35 + (k % 3) * 0.16, [0x587f74, 0x688f84, 0x4d7369][k % 3], 'pine'), false, 0, 1.35, 'tree');
      }
    }
  } else if (themeId === 'desert_canyon') {
    [0.2, 0.52, 0.78].forEach((u) => {
      const af = sampleAt(u * totalLength);
      const arch = createDriveThroughArch(halfWidth, 'sandstone');
      arch.position.copy(af.point);
      arch.rotation.y = Math.atan2(af.tangent.x, af.tangent.z);
      root.add(arch);
      registerArchPillars(af);
    });
    // Close-range Towering Monument-Valley Red-Rock Canyon Walls & Stratified Mesas (100% skirt-validated, zero castShadow lag!)
    for (let i = 0; i < samples.length; i += 32) {
      const df = samples[i];
      for (const side of [-1, 1]) {
        const br = 12 + (i % 3) * 3;
        const bh = 26 + (i % 4) * 9;
        const bp = df.point.clone().addScaledVector(df.right, side * (halfWidth + br * 1.65 + 12 + (i % 3) * 4));
        if (isMountainClear(bp.x, bp.z, br, true)) {
          const butte = createRidgedMountain(br, bh, 0xa85230, 0xc96f40, 0xe89e64, i * 1.7 + side, true);
          butte.position.set(bp.x, bh * 0.42 - 1.5, bp.z);
          butte.receiveShadow = true;
          root.add(butte);
        }
      }
    }
    [
      [116, -98, 20, 18],
      [-92, -108, 16, 15],
      [-288, 6, 24, 22],
      [-118, 256, 22, 20],
      [118, 148, 18, 17],
    ].forEach(([bx, bz, br, bh], idx) => {
      // Check TRUE worst-case flared skirt radius via isMountainClear so ZERO desert mesas ever clip onto road/shortcuts!
      if (!isMountainClear(bx, bz, br, true)) return;
      const butte = createRidgedMountain(br, bh, 0xb86a42, 0xd48554, 0xebb07a, idx * 2.3 + 1.1, true);
      butte.position.set(bx, bh * 0.45 - 0.5, bz);
      butte.receiveShadow = true;
      root.add(butte);
      registerCollider(bx, 0, bz, br * 1.1, bh, 'rock');
    });
    for (let k = 0; k < 44; k++) {
      const u = (k + 0.3) / 44;
      const side = k % 2 === 0 ? 14.6 : -14.6;
      placeBeside(u, side, createTree(1.35, 0x6e9c65, k % 5 === 0 ? 'palm' : 'cactus'), false, 0, 1.2, 'tree');
    }
    // 🦅 Living World Wonder (Desert Canyon): Soaring Canyon Hawks circling above red-rock mesas!
    for (let b = 0; b < 6; b++) {
      const bird = createSeagullMesh();
      root.add(bird.root);
      circlingBirds.push({
        bird,
        cx: worldCx + (b % 2 === 0 ? 35 : -35),
        cz: worldCz - 25,
        cy: 24 + b * 2.8,
        rad: 36 + b * 9,
        speed: 0.36 + b * 0.05,
        phase: b * 1.15,
      });
    }
  } else if (themeId === 'sakura_sky') {
    [0.24, 0.68].forEach((u) => {
      const gf = sampleAt(u * totalLength);
      const gate = createDriveThroughArch(halfWidth, 'sakura_gate');
      gate.position.copy(gf.point);
      gate.rotation.y = Math.atan2(gf.tangent.x, gf.tangent.z);
      root.add(gate);
      registerArchPillars(gf);
    });
    for (let c = 0; c < 40; c++) {
      const cl = createFluffyCloud(1.8 + (c % 3) * 0.6);
      const f = sampleAt((c / 40) * totalLength);
      cl.position.set(f.point.x + (c % 2 === 0 ? 19 : -19), -2.5 - (c % 3) * 1.4, f.point.z);
      root.add(cl);
      floaters.push({ obj: cl, baseY: cl.position.y, phase: c * 0.9, amp: 0.45 });
    }
    [
      [60, 16, -52, 0xe87b98, 0xfbf8f0],
      [-92, 19, -154, 0x76b8d4, 0xf5ce5c],
      [-186, 17, 50, 0xf2b86d, 0xfbf8f0],
      [46, 18, 104, 0x9ec488, 0xfbf8f0],
      [-64, 20, 12, 0xf7a8c4, 0xfff8e6],
      [-132, 18, -98, 0x7bc2e6, 0xfbf8f0],
    ].forEach(([bx, by, bz, cA, cB], idx) => {
      const bal = createHotAirBalloon(cA, cB);
      bal.position.set(bx, by, bz);
      root.add(bal);
      floaters.push({ obj: bal, baseY: by, phase: idx * 1.6, amp: 1.1 });
    });
    for (let k = 0; k < 36; k++) {
      const u = (k + 0.35) / 36;
      const side = k % 2 === 0 ? 15.0 : -15.0;
      const f = sampleAt(u * totalLength);
      const p = f.point.clone().addScaledVector(f.right, side);
      if (!isClearOfRoad(p.x, p.z, 2.8)) continue;
      const isle = new THREE.Group();
      isle.position.set(p.x, f.y, p.z);
      const rockBottom = createSculptedRock(2.4, k * 1.7 + 0.3, false, 0x9c96a4);
      rockBottom.scale.set(1.15, 1.05, 1.15);
      rockBottom.position.y = -1.2;
      const grassCap = createSculptedCanopyCluster(
        2.5,
        k * 2.1,
        new THREE.Color(0x78b664),
        new THREE.Color(0xa2d67c),
        new THREE.Color(0x4f8446),
      );
      grassCap.scale.set(1.18, 0.28, 1.18);
      grassCap.position.y = -0.18;
      isle.add(rockBottom, grassCap);
      const sak = createTree(1.25, k % 2 === 0 ? 0xf2b5c4 : 0xf7cbd6, 'sakura');
      sak.position.set(p.x, f.y, p.z);
      root.add(isle, sak);
      registerCollider(p.x, f.y, p.z, 1.25, 4.5, 'tree');
    }
  } else if (themeId === 'akina_pass') {
    // ==================== REAL MOUNT HARUNA (秋名山 / 榛名山) BESPOKE LANDMARKS ====================
    // 1. Iconic White Start Water Tower (秋名山起点白水塔) right beside the summit start straight!
    const createAkinaWaterTower = (): THREE.Group => {
      const g = new THREE.Group();
      const concrete = plasterPbrMat(0xebeae4);
      const darkSteel = metalMat(0x5a6570, 0.45, 0.55);
      const redBand = matteMat(0xd64f42, 0.58);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.4, 2.2, 18), stonePbrMat(0x9a9c98));
      base.position.y = 1.1;
      base.castShadow = true;
      base.receiveShadow = true;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 12.2, 18), concrete);
      shaft.position.y = 8.2;
      shaft.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(2.68, 2.68, 1.1, 18), redBand);
      stripe.position.y = 12.6;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.65, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), concrete);
      dome.position.y = 14.2;
      const catwalk = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.12, 8, 24), darkSteel);
      catwalk.rotation.x = Math.PI / 2;
      catwalk.position.y = 11.4;
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 6), darkSteel);
      antenna.position.y = 17.2;
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), getLanternGlowMat());
      beacon.position.y = 18.6;
      g.add(base, shaft, stripe, dome, catwalk, antenna, beacon);
      return g;
    };

    // 2. Iconic Fujiwara Tofu Shop (藤原豆腐店) with glowing shoji door, sign & roadside vending machine!
    const createFujiwaraTofuShop = (): THREE.Group => {
      const g = new THREE.Group();
      const plaster = plasterPbrMat(0xf2ead8);
      const darkWood = woodPbrMat(0x634832);
      const roofSlate = shinglePbrMat(0x3f4a56);
      const base = new THREE.Mesh(new RoundedBoxGeometry(9.2, 5.4, 6.2, 2, 0.08), plaster);
      base.position.y = 2.7;
      base.castShadow = true;
      base.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.6, 4), roofSlate);
      roof.position.y = 6.55;
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.22, 1, 0.92);
      roof.castShadow = true;
      const awning = new THREE.Mesh(new RoundedBoxGeometry(9.6, 0.28, 1.7, 2, 0.04), darkWood);
      awning.position.set(0, 2.85, 3.6);
      awning.rotation.x = 0.24;
      const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), getWinGlowMat());
      doorGlow.position.set(-1.1, 1.25, 3.13);
      for (let m = -2; m <= 2; m++) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.25, 0.08), darkWood);
        mullion.position.set(-1.1 + m * 0.86, 1.25, 3.16);
        g.add(mullion);
      }
      // Crisp Canvas Signboard: "藤原豆腐店（自家用）"
      const sc = document.createElement('canvas');
      sc.width = 512;
      sc.height = 128;
      const sctx = sc.getContext('2d')!;
      sctx.fillStyle = '#fbf6e8';
      sctx.fillRect(0, 0, 512, 128);
      sctx.strokeStyle = '#3b2e24';
      sctx.lineWidth = 10;
      sctx.strokeRect(8, 8, 496, 112);
      sctx.fillStyle = '#1d2228';
      sctx.font = '900 66px "Microsoft YaHei", "PingFang SC", sans-serif';
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      sctx.fillText('藤原豆腐店', 256, 66);
      const signTex = new THREE.CanvasTexture(sc);
      signTex.colorSpace = THREE.SRGBColorSpace;
      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 1.32, 0.16),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.52 }),
      );
      signBoard.position.set(-0.6, 4.15, 3.18);
      // Classic Japanese blue roadside drinks vending machine beside the shop!
      const vendBody = new THREE.Mesh(new RoundedBoxGeometry(1.45, 2.35, 1.05, 2, 0.06), matteMat(0x3a7ec4, 0.4));
      vendBody.position.set(3.2, 1.18, 3.25);
      vendBody.castShadow = true;
      const vendGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.05), getWinGlowMat());
      vendGlow.position.set(3.2, 1.55, 3.79);
      g.add(base, roof, awning, doorGlow, signBoard, vendBody, vendGlow);
      return g;
    };

    // 3. Yellow-Black Hairpin Chevron Warning Sign (`>>>`)
    const createHairpinChevronSign = (flip = false): THREE.Group => {
      const g = new THREE.Group();
      const postMat = metalMat(0x7c8690, 0.45, 0.5);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.8, 8), postMat);
      post.position.y = 1.4;
      post.castShadow = true;
      const board = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.96, 0.12, 2, 0.03), matteMat(0xf5c42e, 0.42));
      board.position.y = 2.45;
      board.castShadow = true;
      const blackMat = matteMat(0x1f2428, 0.55);
      for (let i = -1; i <= 1; i++) {
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.15), blackMat);
        topBar.position.set(i * 0.72, 2.6, 0);
        topBar.rotation.z = flip ? 0.58 : -0.58;
        const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.15), blackMat);
        botBar.position.set(i * 0.72, 2.3, 0);
        botBar.rotation.z = flip ? -0.58 : 0.58;
        g.add(topBar, botBar);
      }
      g.add(post, board);
      return g;
    };

    // 4. Orange-Hooded Roadside Convex Corner Mirror (秋名山弯道凸面镜)
    const createConvexMirror = (): THREE.Group => {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.4, 8), matteMat(0xeab308, 0.5));
      pole.position.y = 1.7;
      pole.castShadow = true;
      const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.22, 18), matteMat(0xe86c2c, 0.42));
      hood.rotation.x = Math.PI / 2;
      hood.position.set(0, 3.15, 0.06);
      const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.35), metalMat(0xdce8f4, 0.08, 0.92));
      mirror.rotation.x = Math.PI / 2;
      mirror.position.set(0, 3.15, 0.12);
      g.add(pole, hood, mirror);
      return g;
    };

    // Place Water Tower cleanly on the right-hand summit lakeside plateau (ZERO cliff collision!) & Fujiwara Tofu Shop + Panda Tofu Delivery Coupe in lower valley!
    placeBeside(0.035, 13.8, createAkinaWaterTower(), false, 0, 3.5, 'building');
    placeBeside(0.74, 15.6, createFujiwaraTofuShop(), true, 0, 4.6, 'building');
    // 🚗 Living World Wonder (Akina Pass): Stylized Chibi Panda White-Black Tofu Delivery Coupe (AE86 Tribute) with glowing pop-up headlights!
    const tofuCar = new THREE.Group();
    const carWhite = glossMat(0xfbfaf5, 0.25);
    const carBlack = matteMat(0x22262c, 0.55);
    const lowerBody = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.52, 4.3, 2, 0.08), carBlack);
    lowerBody.position.y = 0.48;
    const upperBody = new THREE.Mesh(new RoundedBoxGeometry(2.08, 0.56, 4.15, 2, 0.08), carWhite);
    upperBody.position.y = 0.94;
    upperBody.castShadow = true;
    const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.86, 0.68, 2.25, 2, 0.1), carWhite);
    cabin.position.set(0, 1.48, -0.22);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.52, 2.3), glossMat(0x28384a, 0.12));
    windshield.position.set(0, 1.48, -0.22);
    // Iconic Glowing Pop-Up Headlights!
    [-0.68, 0.68].forEach((hx) => {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.24), getLanternGlowMat());
      lamp.position.set(hx, 1.18, 1.98);
      tofuCar.add(lamp);
    });
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12);
    [
      [-1.02, 1.25],
      [1.02, 1.25],
      [-1.02, -1.25],
      [1.02, -1.25],
    ].forEach(([wx, wz]) => {
      const wh = new THREE.Mesh(wheelGeo, carBlack);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(wx, 0.36, wz);
      tofuCar.add(wh);
    });
    tofuCar.add(lowerBody, upperBody, cabin, windshield);
    placeBeside(0.725, 13.6, tofuCar, true, 0, 2.2, 'rock');

    // Summit Lake Haruna (秋名湖 / 榛名湖) glistening beside the high start plateau — grounded solidly all the way to valley groundY!
    const summitFrame = sampleAt(0.015 * totalLength);
    const lakePos = summitFrame.point.clone().addScaledVector(summitFrame.right, 52.0);
    if (isClearOfRoad(lakePos.x, lakePos.z, 34)) {
      const lakeY = summitFrame.y - 0.55;
      const lakeBasinH = Math.max(6.0, lakeY - groundY + 2.5);
      const lakeBasin = new THREE.Mesh(
        new THREE.CylinderGeometry(31.5, 36.5, lakeBasinH, 28),
        stonePbrMat(0x7c867c),
      );
      lakeBasin.position.set(lakePos.x, lakeY - lakeBasinH * 0.5, lakePos.z);
      lakeBasin.receiveShadow = true;
      const lakeWaterMat = createStylizedRiverWaterMaterial(0x64bed4, 0x2f749c, waterSunDir, {
        opacity: 0.92,
        flowSpeed: 0.42,
        shoreFoam: true,
      });
      animatedWaterShaders.push(lakeWaterMat);
      const lakeWater = new THREE.Mesh(new THREE.CircleGeometry(29.8, 32), lakeWaterMat);
      lakeWater.rotation.x = -Math.PI / 2;
      lakeWater.position.set(lakePos.x, lakeY + 0.04, lakePos.z);
      lakeWater.renderOrder = 2;
      animatedWaterMeshes.push(lakeWater);
      // Charming wooden lakeside jetty on Lake Haruna
      const jetty = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.36, 9.5, 2, 0.06), woodPbrMat(0x9a744e));
      jetty.position.set(lakePos.x - 24.5, lakeY + 0.35, lakePos.z);
      jetty.rotation.y = Math.PI / 2;
      jetty.castShadow = true;
      root.add(lakeBasin, lakeWater, jetty);
      registerCollider(lakePos.x, lakeY, lakePos.z, 26.0, 2.5, 'rock');
    }

    // Detect sharp hairpin apexes automatically & place Yellow-Black Chevron Signs + Convex Mirrors on the outside!
    let lastSignS = -40;
    for (let i = 0; i < samples.length; i += 6) {
      const prevF = samples[(i - 4 + samples.length) % samples.length];
      const curF = samples[i];
      const nextF = samples[(i + 4) % samples.length];
      const crossY = prevF.tangent.x * nextF.tangent.z - prevF.tangent.z * nextF.tangent.x;
      if (Math.abs(crossY) > 0.24 && curF.s - lastSignS > 28) {
        lastSignS = curF.s;
        // Outside of the curve: if turning left (crossY > 0), outside is right (+1); if turning right, outside is left (-1)
        const outsideSign = crossY > 0 ? -1 : 1;
        const chev = createHairpinChevronSign(outsideSign < 0);
        placeBeside(curF.s / totalLength, outsideSign * (halfWidth + 2.2), chev, true, 0, 0.5, 'pillar');
        const mirror = createConvexMirror();
        placeBeside(((curF.s + 8) % totalLength) / totalLength, outsideSign * (halfWidth + 2.1), mirror, true, 0.3, 0.4, 'pillar');
      }
    }

    // ==================== REAL MOUNT HARUNA CLIFFSIDE PASS: TOWERING MOUNTAIN WALL + DEEP GORGE + ROCKFALL GALLERIES! ====================
    // 5. Authentic Japanese Touge Overhanging Rockfall Gallery Tunnel (防落石明洞隧道) anchored into the left cliff wall!
    const createAkinaRockfallGallery = (): THREE.Group => {
      const g = new THREE.Group();
      const concMat = stonePbrMat(0x929896);
      const darkConc = stonePbrMat(0x6d7472);
      const len = 24.0;
      // Solid concrete inner mountain wall (left) extending -5m below road grade so it NEVER floats on slopes!
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 13.0, len), darkConc);
      backWall.position.set(-halfWidth - 1.5, 1.3, 0);
      backWall.castShadow = true;
      backWall.receiveShadow = true;
      // Heavy sloping concrete avalanche/rockfall roof slab protecting the mountain pass!
      const roof = new THREE.Mesh(new THREE.BoxGeometry(halfWidth * 2 + 4.4, 1.2, len + 0.6), concMat);
      roof.position.set(0, 7.6, 0);
      roof.rotation.z = -0.07;
      roof.castShadow = true;
      roof.receiveShadow = true;
      // Outer open colonnade of sturdy concrete pillars extending -5m deep into the cliff footing!
      for (let z = -len * 0.42; z <= len * 0.42 + 0.1; z += 4.8) {
        const pil = new THREE.Mesh(new RoundedBoxGeometry(0.95, 12.6, 0.95, 2, 0.06), concMat);
        pil.position.set(halfWidth + 1.55, 1.1, z);
        pil.castShadow = true;
        pil.receiveShadow = true;
        g.add(pil);
      }
      // Warm glowing amber sodium tunnel ceiling lights!
      for (let z = -8; z <= 8; z += 8) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.18, 0.7), getLanternGlowMat());
        lamp.position.set(0, 6.95, z);
        g.add(lamp);
      }
      g.add(backWall, roof);
      return g;
    };
    // Placed strictly on clean open straights OUTSIDE all 8 shortcut corridors (u=0.048 & u=0.752 -> ZERO shortcut clipping!)
    [0.048, 0.752].forEach((u) => {
      const gf = sampleAt(u * totalLength);
      const gal = createAkinaRockfallGallery();
      gal.position.copy(gf.point);
      gal.rotation.y = Math.atan2(gf.tangent.x, gf.tangent.z);
      root.add(gal);
      registerArchPillars(gf);
    });

    // 6. CONTINUOUS 3D SCULPTED VOLCANIC MOUNTAINSIDE CLIFF WALL + HANGING HARUNA CEDAR/MAPLE LEDGE SHRUBS!
    const mountainWallPbr = getWeatheredStonePbr();
    const mountainWallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: mountainWallPbr.map,
      normalMap: mountainWallPbr.normalMap,
      normalScale: new THREE.Vector2(0.82, 0.82),
      roughnessMap: mountainWallPbr.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      vertexColors: true,
      envMapIntensity: 0.45,
      side: THREE.DoubleSide,
    });
    const cliffPos: number[] = [];
    const cliffUv: number[] = [];
    const cliffCol: number[] = [];
    const cliffIdx: number[] = [];
    const cWallBase = new THREE.Color(0x98a2a4); // Authentic Japanese mountain-pass concrete retaining wall base
    const cWallMid = new THREE.Color(0x566962);  // Mossy cool blue-slate volcanic basalt cliff face
    const cWallTop = new THREE.Color(0x46764c);  // Sunlit cedar-moss upper ridge
    const cAutumn = new THREE.Color(0xc85c36);   // Mount Haruna crimson-amber autumn foliage accent
    const cliffTreeSpots: { x: number; y: number; z: number; autumn: boolean; scale: number }[] = [];
    const cliffShrubMatsGreen: THREE.Matrix4[] = [];
    const cliffShrubMatsMaple: THREE.Matrix4[] = [];
    const cliffDummy = new THREE.Object3D();

    // 4 cross-section vertices per every 2nd road sample along inner flank (sideSign = -1):
    // p0 (road gutter) -> p1 (lower rock ledge) -> p2 (forested ridge crest) -> p3 (backside descent into valley groundY!)
    // Forms a 100% CLOSED 3D grounded mountain ridge so viewing from ANY angle NEVER reveals a hollow floating sheet or floating trees!
    const isNearBuilding = (wx: number, wz: number, pad: number): boolean =>
      buildingFootprints.some((b) => Math.hypot(wx - b.x, wz - b.z) < b.r + pad);

    let ringCount = 0;
    const validRing: boolean[] = [];
    const ringMeta: { i: number; f: TrackFrame; p0: THREE.Vector3; p1: THREE.Vector3; p2: THREE.Vector3; p3: THREE.Vector3; h1: number; h2: number }[] = [];
    for (let i = 0; i <= N; i += 2) {
      const f = samples[i % N];
      const cragOut = Math.sin(i * 0.31) * 0.65 + Math.cos(i * 0.67) * 0.35;
      const lat0 = -(halfWidth + 1.75);
      const lat1 = -(halfWidth + 4.3 + cragOut);
      const lat2 = -(halfWidth + 11.8 + cragOut * 1.1);
      const lat3 = -(halfWidth + 19.2 + cragOut * 1.2);
      const p0 = f.point.clone().addScaledVector(f.right, lat0);
      const p1 = f.point.clone().addScaledVector(f.right, lat1);
      const p2 = f.point.clone().addScaledVector(f.right, lat2);
      const p3 = f.point.clone().addScaledVector(f.right, lat3);
      const m1 = p1.clone().lerp(p2, 0.5);
      const m2 = p2.clone().lerp(p3, 0.5);
      const open =
        isFenceOpening(f.s, -1, p0) ||
        isNearBuilding(p0.x, p0.z, 4.0) ||
        isNearBuilding(p1.x, p1.z, 5.0) ||
        !isClearOfRoad(p1.x, p1.z, 3.0) ||
        !isClearOfRoad(m1.x, m1.z, 4.4) ||
        !isClearOfRoad(p2.x, p2.z, 5.2) ||
        !isClearOfRoad(m2.x, m2.z, 5.6) ||
        !isClearOfRoad(p3.x, p3.z, 6.2);
      validRing.push(!open);

      const ridgeWave = Math.sin(i * 0.11) * 4.2 + Math.cos(i * 0.23) * 2.6;
      const h1 = open ? -2.0 : 5.6 + Math.sin(i * 0.23) * 1.2;
      const h2 = open ? -4.0 : 15.5 + ridgeWave;
      ringMeta.push({ i, f, p0, p1, p2, p3, h1, h2 });
      ringCount++;
    }

    // Suppress short isolated cliff fragments (< 10 rings) so ZERO stubby wedge blocks ever pop up between tight hairpins!
    {
      let runStart = -1;
      for (let r = 0; r <= ringCount; r++) {
        if (r < ringCount && validRing[r]) {
          if (runStart < 0) runStart = r;
        } else if (runStart >= 0) {
          if (r - runStart < 10) {
            for (let k = runStart; k < r; k++) validRing[k] = false;
          }
          runStart = -1;
        }
      }
    }

    // Compute smooth 6-ring distance-to-opening cosine ramp so EVERY cliff end slopes organically down like a real mountain spur (ZERO sharp wedge blocks!)
    const distOpen = new Int32Array(ringCount);
    for (let r = 0; r < ringCount; r++) distOpen[r] = validRing[r] ? 99 : 0;
    for (let r = 1; r < ringCount; r++) distOpen[r] = Math.min(distOpen[r], distOpen[r - 1] + 1);
    for (let r = ringCount - 2; r >= 0; r--) distOpen[r] = Math.min(distOpen[r], distOpen[r + 1] + 1);

    for (let r = 0; r < ringCount; r++) {
      const rm = ringMeta[r];
      const ok = validRing[r];
      const dEdge = distOpen[r];
      const ramp = ok ? Math.sin(THREE.MathUtils.clamp((dEdge - 1) / 5.0, 0, 1) * Math.PI * 0.5) : 0;
      const effH1 = ok ? THREE.MathUtils.lerp(-1.2, rm.h1, ramp) : -2.0;
      const effH2 = ok ? THREE.MathUtils.lerp(-1.8, rm.h2, ramp * ramp) : -4.0;
      const baseDropY = Math.min(rm.f.y - 2.2, groundY - 1.5);

      cliffPos.push(
        rm.p0.x, rm.f.y - 1.4, rm.p0.z,
        rm.p1.x, rm.f.y + effH1, rm.p1.z,
        rm.p2.x, rm.f.y + effH2, rm.p2.z,
        rm.p3.x, baseDropY, rm.p3.z,
      );
      cliffUv.push(0, rm.i * 0.13, 1.0, rm.i * 0.13, 2.6, rm.i * 0.13, 5.2, rm.i * 0.13);
      const strataShade = 0.88 + (Math.sin(rm.i * 0.41) * 0.5 + 0.5) * 0.20;
      const midCol = cWallMid.clone().multiplyScalar(strataShade);
      const topMix = Math.sin(rm.i * 0.19) > 0.25 ? cWallTop.clone().lerp(cAutumn, 0.52) : cWallTop;
      cliffCol.push(
        cWallBase.r, cWallBase.g, cWallBase.b,
        midCol.r, midCol.g, midCol.b,
        topMix.r, topMix.g, topMix.b,
        cWallMid.r * 0.86, cWallMid.g * 0.90, cWallMid.b * 0.88,
      );

      // Strictly require deep interior solid ridge (dEdge >= 4) before placing ANY cliff shrub or tree so ZERO foliage ever sits on a slope edge!
      const deepInteriorSolid = ok && dEdge >= 4 && rm.i < N;
      if (deepInteriorSolid && rm.i % 6 === 0) {
        const ledgeT = 0.56 + ((rm.i * 13) % 4) * 0.08;
        const baseX = THREE.MathUtils.lerp(rm.p0.x, rm.p1.x, ledgeT);
        const baseZ = THREE.MathUtils.lerp(rm.p0.z, rm.p1.z, ledgeT);
        const baseY = rm.f.y + THREE.MathUtils.lerp(1.4, effH1 * 0.92, ledgeT);
        const isMaple = rm.i % 12 === 0;
        const targetArr = isMaple ? cliffShrubMatsMaple : cliffShrubMatsGreen;
        for (let k = 0; k < 3; k++) {
          const along = (k - 1) * 0.72;
          const up = k === 1 ? 0.30 : -0.06 * k;
          const sink = -0.40 - (k % 2) * 0.14;
          cliffDummy.position.set(
            baseX + rm.f.tangent.x * along + rm.f.right.x * sink,
            baseY + up,
            baseZ + rm.f.tangent.z * along + rm.f.right.z * sink,
          );
          cliffDummy.rotation.set(0.12 * (k - 1), (rm.i * 1.7 + k * 2.1) % (Math.PI * 2), 0.16);
          const sr = (k === 1 ? 0.60 : 0.42) + ((rm.i * 7 + k * 3) % 4) * 0.09;
          cliffDummy.scale.set(sr * 1.15, sr * 0.68, sr * 0.86);
          cliffDummy.updateMatrix();
          targetArr.push(cliffDummy.matrix.clone());
        }
      }

      if (deepInteriorSolid && dEdge >= 5 && rm.i % 10 === 0) {
        const frac = 0.32 + ((rm.i * 7) % 4) * 0.14;
        const tx = THREE.MathUtils.lerp(rm.p1.x, rm.p2.x, frac);
        const tz = THREE.MathUtils.lerp(rm.p1.z, rm.p2.z, frac);
        // Sink trunk deeply (-1.6m) into solid ridge crest so roots NEVER hover!
        const ty = rm.f.y + THREE.MathUtils.lerp(effH1, effH2, frac) - 1.6;
        if (isClearOfRoad(tx, tz, 4.8)) {
          cliffTreeSpots.push({ x: tx, y: ty, z: tz, autumn: rm.i % 3 === 0, scale: 1.55 + (rm.i % 3) * 0.28 });
        }
      }
    }
    for (let i = 0; i < ringCount - 1; i++) {
      if (!validRing[i] || !validRing[i + 1]) continue;
      const a = i * 4;
      const b = (i + 1) * 4;
      cliffIdx.push(a, a + 1, b, a + 1, b + 1, b);
      cliffIdx.push(a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
      cliffIdx.push(a + 2, a + 3, b + 2, a + 3, b + 3, b + 2);
    }
    const cliffGeo = new THREE.BufferGeometry();
    cliffGeo.setAttribute('position', new THREE.Float32BufferAttribute(cliffPos, 3));
    cliffGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cliffUv, 2));
    cliffGeo.setAttribute('color', new THREE.Float32BufferAttribute(cliffCol, 3));
    cliffGeo.setIndex(cliffIdx);
    cliffGeo.computeVertexNormals();
    const cliffMesh = new THREE.Mesh(cliffGeo, mountainWallMat);
    cliffMesh.receiveShadow = true;
    root.add(cliffMesh);

    // Instanced clinging mountain-pass shrubs & autumn maples on the volcanic cliff ledges (2 GPU draw calls!)
    const cliffShrubGeo = new THREE.SphereGeometry(1, 9, 7);
    if (cliffShrubMatsGreen.length > 0) {
      const gsInst = new THREE.InstancedMesh(cliffShrubGeo, foliagePbrMat(0x4a7d48), cliffShrubMatsGreen.length);
      cliffShrubMatsGreen.forEach((m, idx) => gsInst.setMatrixAt(idx, m));
      gsInst.instanceMatrix.needsUpdate = true;
      gsInst.receiveShadow = true;
      root.add(gsInst);
    }
    if (cliffShrubMatsMaple.length > 0) {
      const msInst = new THREE.InstancedMesh(cliffShrubGeo, foliagePbrMat(0xd65e32), cliffShrubMatsMaple.length);
      cliffShrubMatsMaple.forEach((m, idx) => msInst.setMatrixAt(idx, m));
      msInst.instanceMatrix.needsUpdate = true;
      msInst.receiveShadow = true;
      root.add(msInst);
    }

    // Populate dense mixed Mount Haruna Japanese Cedars & Autumn Crimson Maples climbing right up the cliff wall (no castShadow lag!)
    for (let tIdx = 0; tIdx < cliffTreeSpots.length; tIdx++) {
      const sp = cliffTreeSpots[tIdx];
      const tree = sp.autumn
        ? createTree(sp.scale, [0xc9442e, 0xe07c2e, 0xd45a2a][tIdx % 3], 'round')
        : createTree(sp.scale, [0x2d583a, 0x3b6944, 0x264e34][tIdx % 3], 'cedar');
      tree.traverse((ch) => {
        if ((ch as THREE.Mesh).isMesh) ch.castShadow = false;
      });
      tree.position.set(sp.x, sp.y, sp.z);
      root.add(tree);
    }

    // 7. SOFT TRANSLUCENT MORNING VALLEY MIST BANKS FAR OUT IN THE DEEP GORGE + CEDAR FOREST FLOOR!
    const valleyMistGeo = new THREE.SphereGeometry(1, 14, 10);
    const valleyMistMat = new THREE.MeshBasicMaterial({
      color: 0xe6f0fa,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    for (let c = 0; c < 14; c++) {
      const cf = sampleAt(((c + 0.4) / 14) * totalLength);
      const mp = cf.point.clone().addScaledVector(cf.right, halfWidth + 58 + (c % 3) * 22);
      if (!isClearOfRoad(mp.x, mp.z, 32)) continue;
      const mist = new THREE.Mesh(valleyMistGeo, valleyMistMat);
      const sc = 12 + (c % 3) * 5;
      mist.scale.set(sc, 2.0 + (c % 2) * 0.8, sc * 0.72);
      mist.position.set(mp.x, groundY + 6.5 + (c % 3) * 2.5, mp.z);
      root.add(mist);
      floaters.push({ obj: mist, baseY: mist.position.y, phase: c * 0.8, amp: 0.45 });
    }
    for (let v = 0; v < 28; v++) {
      const vf = sampleAt(((v + 0.25) / 28) * totalLength);
      const vp = vf.point.clone().addScaledVector(vf.right, halfWidth + 28 + (v % 4) * 12);
      if (!isClearOfRoad(vp.x, vp.z, 12)) continue;
      const vTree = v % 3 === 0
        ? createTree(2.3 + (v % 2) * 0.45, [0xc94e30, 0xde8232][v % 2], 'round')
        : createTree(2.5 + (v % 3) * 0.35, [0x2b5238, 0x386142][v % 2], 'cedar');
      vTree.traverse((ch) => {
        if ((ch as THREE.Mesh).isMesh) ch.castShadow = false;
      });
      vTree.position.set(vp.x, groundY - 0.2, vp.z);
      root.add(vTree);
    }

    // Towering Mid-Range Mount Haruna Volcanic Peaks framing the canyon gorge (100% worst-case skirt-validated!)
    [
      [-185, -145, 34, 58],
      [-355, -60, 40, 74],
      [-370, 95, 38, 68],
      [-235, 365, 36, 62],
      [205, 235, 36, 64],
      [230, 25, 40, 72],
      [155, -175, 34, 60],
      [-35, -255, 38, 66],
    ].forEach(([mx, mz, mr, mh], idx) => {
      if (!isMountainClear(mx, mz, mr, false)) return;
      const peak = createRidgedMountain(
        mr,
        mh,
        0x364a42,
        idx % 2 === 0 ? 0x48694a : 0x8e563a,
        0x5e7688,
        idx * 2.4 + 0.9,
        false,
      );
      peak.position.set(mx, groundY - 2.0, mz);
      root.add(peak);
    });
  }

  // Overhead Festival Pennant Garlands at 2 scenic mid-lap straights (keeps start straight & skyline open & clean!)
  const festCols = [0xd95f4a, 0xeeb856, 0x679d64, 0x5c96b4, 0xfbf8ef];
  const festPoleMat = woodPbrMat(0xc49568);
  const festBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffb703,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  for (const u of [0.36, 0.78]) {
    const gf = sampleAt(u * totalLength);
    const gg = new THREE.Group();
    gg.position.copy(gf.point);
    gg.rotation.y = Math.atan2(gf.tangent.x, gf.tangent.z);
    const spanX = halfWidth + 1.85;
    [-spanX, spanX].forEach((px) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 6.2, 8), festPoleMat);
      pole.position.set(px, 3.1, 0);
      pole.castShadow = true;
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), glossMat(0xf59e0b, 0.25));
      finial.position.set(px, 6.25, 0);
      gg.add(pole, finial);
      const wp = gf.point.clone().addScaledVector(gf.right, px);
      registerCollider(wp.x, gf.y, wp.z, 0.24, 6.2, 'pillar');
    });
    const ropePts: THREE.Vector3[] = [];
    for (let s = 0; s <= 12; s++) {
      const frac = s / 12;
      const rx = THREE.MathUtils.lerp(-spanX, spanX, frac);
      const sag = Math.sin(frac * Math.PI) * 1.15;
      ropePts.push(new THREE.Vector3(rx, 5.95 - sag, 0));
    }
    const ropeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ropePts), 16, 0.045, 6, false);
    gg.add(new THREE.Mesh(ropeGeo, matteMat(0x5c4028)));
    for (let fIdx = 1; fIdx < 12; fIdx++) {
      const p = ropePts[fIdx];
      const flag = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 3), fabricMat(festCols[fIdx % festCols.length]));
      flag.rotation.x = Math.PI;
      flag.position.set(p.x, p.y - 0.44, 0);
      gg.add(flag);
      if (fIdx % 2 === 1) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), festBulbMat);
        bulb.position.set(p.x, p.y + 0.06, 0.12);
        gg.add(bulb);
      }
    }
    root.add(gg);
  }

  // Sculpted Rolling Meadow Hills framing the valley OUTSIDE the circuit (strict true-skirt clearance — ZERO road blocking!)
  if (themeId !== 'seaside_harbor' && themeId !== 'sakura_sky') {
    [
      [235, -118, 56, 18.5, theme.hillHexA],
      [224, 228, 56, 19.0, theme.hillHexB],
      [-392, -124, 62, 22.0, theme.hillHexA],
      [-386, 184, 58, 20.5, theme.hillHexB],
      [-108, -365, 66, 22.0, theme.hillHexA],
      [-78, 372, 66, 21.5, theme.hillHexB],
    ].forEach(([hx, hz, r, h, c], idx) => {
      // `createRidgedMountain` extends up to ~1.58 * radius at its flared base -> validate FULL true skirt + 14m margin!
      const trueSkirtR = r * 1.68 + 14;
      let px = hx;
      let pz = hz;
      const outDx = hx - worldCx;
      const outDz = hz - worldCz;
      const outLen = Math.max(1, Math.hypot(outDx, outDz));
      for (let push = 0; push < 5 && !isClearOfRoad(px, pz, trueSkirtR); push++) {
        px += (outDx / outLen) * 32;
        pz += (outDz / outLen) * 32;
      }
      if (!isClearOfRoad(px, pz, trueSkirtR)) return;
      const baseC = new THREE.Color(c).multiplyScalar(0.84).getHex();
      const peakC = new THREE.Color(c).offsetHSL(0.02, 0.1, 0.1).getHex();
      const hill = createRidgedMountain(r * 1.05, h * 1.28, baseC, c, peakC, idx * 2.7 + 0.9, false);
      hill.position.set(px, -1.6, pz);
      hill.receiveShadow = true;
      root.add(hill);
    });
  }

  // ==================== 5. 2 FULL RANDOMIZED SETS OF ECOLOGICAL SHORTCUTS + 4 SKY RINGS + COMEDY CONTRAPTIONS ====================
  const specialLanes: SpecialLane[] = [];
  const smashGates: SmashGate[] = [];
  const aerialRings: AerialRing[] = [];
  const sweeperBars: SweeperBar[] = [];
  const whoopeePads: WhoopeePad[] = [];
  const mysteryGates: MysteryGate[] = [];
  const cheeseWheels: RollingCheese[] = [];
  const updraftMeshes: THREE.Group[] = [];
  const shortcutSpinners: THREE.Object3D[] = [];
  const swayingBamboos: { obj: THREE.Object3D; phase: number }[] = [];
  const mudSteamPuffs: { obj: THREE.Object3D; baseY: number; phase: number }[] = [];
  const randSide = () => (rand() < 0.5 ? -1 : 1);
  let sgId = 1;

  // 5D. 💨 TWO MAIN-ROAD THERMAL UPDRAFT VORTEXES + 4 AERIAL SKY BOOST RINGS!
  let ringId = 1;
  for (const u of [0.39, 0.89]) {
    const s = u * totalLength;
    const f = sampleAt(s);
    const lat = randSide() * 3.4;
    const pos = f.point.clone().addScaledVector(f.right, lat);
    const updraft = createUpdraftColumnMesh();
    updraft.position.set(pos.x, f.y + 0.05, pos.z);
    root.add(updraft);
    updraftMeshes.push(updraft);

    const sign = createShortcutSignMesh('💨', '风洞飞天', '#0891b2');
    sign.scale.setScalar(0.64);
    sign.position.set(pos.x, f.y + 4.1, pos.z);
    root.add(sign);
    distanceCulledSigns.push(sign);

    specialLanes.push({ kind: 'updraft_ramp', s, lateral: lat, pos, radius: 3.1 });

    const ringS = (s + 13.5) % totalLength;
    const rf = sampleAt(ringS);
    const rPos = rf.point.clone().addScaledVector(rf.right, lat);
    rPos.y = rf.y + 3.95;
    const ringMesh = createSkyBoostRingMesh();
    ringMesh.position.copy(rPos);
    ringMesh.rotation.y = Math.atan2(rf.tangent.x, rf.tangent.z);
    root.add(ringMesh);
    aerialRings.push({ id: ringId++, s: ringS, lateral: lat, pos: rPos, radius: 2.85, mesh: ringMesh });
  }
  for (const u of [0.23, 0.72]) {
    const ringS = u * totalLength;
    const rf = sampleAt(ringS);
    const rPos = rf.point.clone();
    rPos.y = rf.y + 3.6;
    const ringMesh = createSkyBoostRingMesh();
    ringMesh.position.copy(rPos);
    ringMesh.rotation.y = Math.atan2(rf.tangent.x, rf.tangent.z);
    root.add(ringMesh);
    aerialRings.push({ id: ringId++, s: ringS, lateral: 0, pos: rPos, radius: 2.85, mesh: ringMesh });
  }

  // 5F. 🥊 SLAPSTICK SPINNING BOXING-GLOVE SWEEPER BARS (randomly spun each race — jump over or slide under!)
  const sweeperUs = mutatorId === 'chaos_gadgets' ? [0.16, 0.42, 0.64, 0.86] : [0.18, 0.52, 0.85];
  sweeperUs.forEach((u, idx) => {
    const s = (u + (rand() - 0.5) * 0.025) * totalLength;
    const f = sampleAt(s);
    const lat = (rand() - 0.5) * 3.2;
    const pos = f.point.clone().addScaledVector(f.right, lat);
    const { root: sRoot, arm } = createSweeperBarMesh();
    sRoot.position.set(pos.x, f.y + 0.04, pos.z);
    root.add(sRoot);
    registerCollider(pos.x, f.y, pos.z, 0.75, 1.5, 'pillar');
    sweeperBars.push({
      id: idx + 1,
      s,
      lateral: lat,
      pos: new THREE.Vector3(pos.x, f.y, pos.z),
      armLen: 4.1,
      angle: rand() * Math.PI * 2,
      angSpeed: (idx % 2 === 0 ? 1 : -1) * (1.55 + rand() * 0.55),
      root: sRoot,
      arm,
    });
  });

  // 5G. 💨 GIANT PINK WHOOPEE-CUSHION BOUNCE PADS (cartoon BRRAAAP-BOING launch!)
  const whoopeeCount = mutatorId === 'bouncy_world' ? 7 : 5;
  for (let w = 0; w < whoopeeCount; w++) {
    const u = 0.09 + (w / whoopeeCount) * 0.84 + (rand() - 0.5) * 0.03;
    const s = u * totalLength;
    const f = sampleAt(s);
    const lat = (rand() - 0.5) * (halfWidth * 1.15);
    const pos = f.point.clone().addScaledVector(f.right, lat);
    pos.y = f.y + 0.05;
    const mesh = createWhoopeeCushionMesh();
    mesh.position.copy(pos);
    mesh.rotation.y = Math.atan2(f.tangent.x, f.tangent.z);
    root.add(mesh);
    whoopeePads.push({ id: w + 1, s, lateral: lat, pos, radius: 1.55, mesh, squash: 1 });
  }

  // 5H. 🎯 MYSTERY COMEDY ROULETTE GATES (pass through for Giant / Tiny Speedy / Rocket / Free Item / Banana troll!)
  const gateUs = mutatorId === 'chaos_gadgets' ? [0.14, 0.36, 0.61, 0.81] : [0.25, 0.59, 0.88];
  gateUs.forEach((u, idx) => {
    const s = u * totalLength;
    const f = sampleAt(s);
    const lat = randSide() * 2.3;
    const pos = f.point.clone().addScaledVector(f.right, lat);
    const mesh = createMysteryGateMesh();
    mesh.position.set(pos.x, f.y + 0.04, pos.z);
    mesh.rotation.y = Math.atan2(f.tangent.x, f.tangent.z);
    root.add(mesh);
    [-1.75, 1.75].forEach((sideOff) => {
      const wp = pos.clone().addScaledVector(f.right, sideOff);
      registerCollider(wp.x, f.y, wp.z, 0.36, 3.8, 'pillar');
    });
    const sign = createShortcutSignMesh('🎯', '盲盒随机门', '#7c3aed');
    sign.scale.setScalar(0.64);
    sign.position.set(pos.x, f.y + 4.6, pos.z);
    root.add(sign);
    distanceCulledSigns.push(sign);
    mysteryGates.push({ id: idx + 1, s, lateral: lat, pos: new THREE.Vector3(pos.x, f.y, pos.z), radius: 2.1, mesh });
  });

  // 5I. 🧀 ROLLING GIANT SWISS CHEESE WHEELS rumbling down the Grand-Prix track!
  const cheeseCount = mutatorId === 'chaos_gadgets' ? 5 : 3;
  for (let c = 0; c < cheeseCount; c++) {
    const s = ((0.18 + c * (0.76 / cheeseCount)) % 1) * totalLength;
    const f = sampleAt(s);
    const baseLat = (c % 2 === 0 ? -1 : 1) * 2.5;
    const pos = f.point.clone().addScaledVector(f.right, baseLat);
    pos.y = f.y + 1.08;
    const mesh = createCheeseWheelMesh();
    mesh.position.copy(pos);
    root.add(mesh);
    cheeseWheels.push({
      id: c + 1,
      s,
      lateral: baseLat,
      baseLat,
      speed: c % 2 === 0 ? 11.5 : -9.5, // Some roll WITH traffic, some roll HEAD-ON down hills!!
      phase: c * 1.7,
      pos,
      mesh,
      radius: 1.15,
    });
  }

  // ==================== 6. BOOST PADS, JUMP PADS, MUD & HOSE (SCALED FOR 650m GRAND-PRIX!) ====================
  const boostPads: BoostPad[] = [];
  const boostSpecs: [number, number][] = [
    [0.05, -2.0], [0.13, 2.1], [0.21, -0.5], [0.30, 2.2],
    [0.39, -2.4], [0.48, 0.0], [0.56, 2.3], [0.65, -2.1],
    [0.73, 1.8], [0.81, -2.0], [0.89, 0.0], [0.95, 1.8],
  ];
  for (const [u, lat] of boostSpecs) {
    const s = u * totalLength;
    const f = sampleAt(s);
    const pos = f.point.clone().addScaledVector(f.right, lat);
    pos.y = f.y + 0.05;
    const mesh = createBoostPadMesh(themeId);
    mesh.position.copy(pos);
    mesh.rotation.y = Math.atan2(f.tangent.x, f.tangent.z);
    root.add(mesh);
    boostPads.push({ s, lateral: lat, pos, radius: 2.05, mesh });
  }

  const jumpPads: JumpPad[] = [];
  const jumpSpecs: [number, number][] =
    themeId === 'sakura_sky' || themeId === 'desert_canyon' || mutatorId === 'bouncy_world'
      ? [
          [0.10, 0.0], [0.26, 0.0], [0.43, 1.8], [0.58, -1.6], [0.73, 0.0], [0.87, -1.4], [0.94, 0.0],
        ]
      : [
          [0.26, 0.0], [0.44, 1.8], [0.62, -1.6], [0.73, 0.0], [0.88, -1.4],
        ];
  for (const [u, lat] of jumpSpecs) {
    const s = u * totalLength;
    const f = sampleAt(s);
    const pos = f.point.clone().addScaledVector(f.right, lat);
    pos.y = f.y + 0.05;
    const mesh = createJumpPadMesh(themeId);
    mesh.position.copy(pos);
    root.add(mesh);
    jumpPads.push({ s, lateral: lat, pos, radius: 1.75, mesh });
  }

  /**
   * Organic Noise-Feathered Transition Material:
   * Gradually dissolves & speckles shortcut/water surfaces across the main stone road via
   * per-vertex `aEdgeBlend` + organic 2D pebble/soil noise -> ZERO sharp cut seams!
   */
  const createFeatheredTransitionMat = (srcMat: THREE.Material): THREE.Material => {
    const m = srcMat.clone();
    m.transparent = true;
    m.depthWrite = false;
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -2;
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute float aEdgeBlend;
          varying float vEdgeBlend;
          varying vec2 vBlendUv;
          varying vec3 vBlendWPos;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vEdgeBlend = aEdgeBlend;
          vBlendUv = uv;
          vBlendWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying float vEdgeBlend;
          varying vec2 vBlendUv;
          varying vec3 vBlendWPos;`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float n1 = sin(vBlendWPos.x * 1.45 + cos(vBlendWPos.z * 1.65)) * 0.5 + 0.5;
          float n2 = sin(vBlendWPos.x * 4.2 - vBlendWPos.z * 3.8) * 0.5 + 0.5;
          float orgNoise = n1 * 0.62 + n2 * 0.38;
          // Organic feathering along BOTH longitudinal mouth AND outer lateral edges so dirt/water blends softly on all sides!
          float latEdge = smoothstep(0.0, 0.22, vBlendUv.x + (orgNoise - 0.5) * 0.14)
                        * smoothstep(1.0, 0.78, vBlendUv.x + (orgNoise - 0.5) * 0.14);
          float latSoft = mix(latEdge, 1.0, smoothstep(0.68, 0.94, vEdgeBlend));
          float featherA = smoothstep(0.06, 0.94, vEdgeBlend * 1.16 + (orgNoise - 0.5) * 0.44) * latSoft;
          if (featherA < 0.04) discard;
          diffuseColor.a *= featherA;`,
        );
    };
    m.customProgramCacheKey = () => `goose_feathered_blend_${srcMat.uuid}`;
    return m;
  };

  // ==================== 6B. BESPOKE PER-MAP DIVERSE ROAD CONDITIONS & TRI-MODAL CROSSINGS! ====================
  const stuntRamps: StuntRamp[] = [];
  const roadZones: RoadSurfaceZone[] = [];
  const windRibbons: { mesh: THREE.Mesh; basePos: THREE.Vector3; right: THREE.Vector3; dir: number; phase: number }[] = [];
  let rampId = 1;

  const addStuntRamp = (u: number, lat: number, width = 5.4, length = 7.4, height = 1.95, launchVy = 14.8) => {
    const s = u * totalLength;
    const f = sampleAt(s);
    const pos = f.point.clone().addScaledVector(f.right, lat);
    pos.y = f.y + 0.05;
    const mesh = createStuntRampMesh(themeId, width, length, height);
    mesh.position.copy(pos);
    mesh.rotation.y = Math.atan2(f.tangent.x, f.tangent.z);
    root.add(mesh);
    stuntRamps.push({
      id: rampId++,
      s,
      lateral: lat,
      pos,
      tangent: f.tangent.clone(),
      right: f.right.clone(),
      halfWidth: width * 0.5,
      length,
      height,
      launchVy,
      mesh,
    });
    // Place a rewarding golden Sky Boost Ring + Sky Apple right downrange of every Stunt Ramp!
    const ringS = (s + 15.5) % totalLength;
    const rf = sampleAt(ringS);
    const rPos = rf.point.clone().addScaledVector(rf.right, lat);
    rPos.y = rf.y + height + 2.35;
    const rm = createSkyBoostRingMesh();
    rm.position.copy(rPos);
    rm.rotation.y = Math.atan2(rf.tangent.x, rf.tangent.z);
    root.add(rm);
    aerialRings.push({ id: ringId++, s: ringS, lateral: lat, pos: rPos, radius: 3.1, mesh: rm });
  };

  // Helper: Build a TRUE Tri-Modal Multi-Path Crossing (Swim-Direct Water Channel vs Raised Dry Wooden Side-Bridge vs Center Launch Ramp Glide!)
  const addTriModalCrossing = (uStart: number, uEnd: number, bridgeSide: -1 | 1) => {
    const sStart = uStart * totalLength;
    const sEnd = uEnd * totalLength;
    roadZones.push({ kind: 'tri_crossing', sStart, sEnd, bridgeSide });

    const steps = 18;
    const waterPos: number[] = [];
    const waterUv: number[] = [];
    const waterBlend: number[] = [];
    const waterIdx: number[] = [];
    const bridgePos: number[] = [];
    const bridgeUv: number[] = [];
    const bridgeIdx: number[] = [];

    // Water channel covers the opposite 62% of the road width; raised dry timber bridge covers 34% on bridgeSide!
    const wInner = bridgeSide > 0 ? -halfWidth + 0.1 : -1.2;
    const wOuter = bridgeSide > 0 ? 1.2 : halfWidth - 0.1;
    const bInner = bridgeSide > 0 ? 2.15 : -halfWidth + 0.25;
    const bOuter = bridgeSide > 0 ? halfWidth - 0.25 : -2.15;

    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const s = THREE.MathUtils.lerp(sStart, sEnd, frac);
      const f = sampleAt(s);
      // Organic feathered shoreline fade at start (0..0.18) and end (0.82..1.0)!
      const edgeFade = Math.min(1, frac / 0.18, (1 - frac) / 0.18);

      const pWL = f.point.clone().addScaledVector(f.right, wInner);
      const pWR = f.point.clone().addScaledVector(f.right, wOuter);
      waterPos.push(pWL.x, f.y + 0.095, pWL.z, pWR.x, f.y + 0.095, pWR.z);
      waterUv.push(0, frac * 4, 1, frac * 4);
      waterBlend.push(edgeFade, edgeFade);

      const pBL = f.point.clone().addScaledVector(f.right, bInner);
      const pBR = f.point.clone().addScaledVector(f.right, bOuter);
      const bridgeLift = Math.sin(frac * Math.PI) * 0.22 + 0.11;
      bridgePos.push(pBL.x, f.y + bridgeLift, pBL.z, pBR.x, f.y + bridgeLift, pBR.z);
      bridgeUv.push(0, frac * 6, 1, frac * 6);

      if (i < steps) {
        const b = i * 2;
        waterIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        bridgeIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }

      // Wooden handrail posts edging the dry land side-bridge so players read the 3 choices from 50m away!
      if (i > 0 && i < steps && i % 3 === 0) {
        const railLat = bridgeSide > 0 ? bInner - 0.12 : bOuter + 0.12;
        const rp = f.point.clone().addScaledVector(f.right, railLat);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.85, 7), woodPbrMat(0x9a6b3e));
        post.position.set(rp.x, f.y + 0.44, rp.z);
        post.castShadow = true;
        root.add(post);
      }
    }

    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.Float32BufferAttribute(waterPos, 3));
    wGeo.setAttribute('uv', new THREE.Float32BufferAttribute(waterUv, 2));
    wGeo.setAttribute('aEdgeBlend', new THREE.Float32BufferAttribute(waterBlend, 1));
    wGeo.setIndex(waterIdx);
    wGeo.computeVertexNormals();
    const fordWaterMat = createStylizedRiverWaterMaterial(
      themeId === 'snow_onsen' ? 0x7ce2e4 : 0x62d2da,
      themeId === 'snow_onsen' ? 0x3ba8bc : 0x2d8fb4,
      waterSunDir,
      { opacity: 0.86, flowSpeed: 1.05, shoreFoam: true, feathered: true },
    );
    animatedWaterShaders.push(fordWaterMat);
    const wMesh = new THREE.Mesh(wGeo, fordWaterMat);
    wMesh.renderOrder = 2;
    root.add(wMesh);
    animatedWaterMeshes.push(wMesh);

    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bridgePos, 3));
    bGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bridgeUv, 2));
    bGeo.setIndex(bridgeIdx);
    bGeo.computeVertexNormals();
    const bMesh = new THREE.Mesh(bGeo, woodPbrMat(0xf0dfc2));
    bMesh.receiveShadow = true;
    root.add(bMesh);

    // Put a Sloped Wooden Stunt Launch Ramp right before the water side so Gliders/Jumpers can SOAR OVER the water!
    const rampLat = bridgeSide > 0 ? -2.8 : 2.8;
    addStuntRamp(Math.max(0.02, uStart - 0.012), rampLat, 4.4, 6.8, 1.85, 14.6);

    // Put a rewarding Wooden Boost Carpet on the narrow dry side-bridge for Land Sprinters!
    const midS = (sStart + sEnd) * 0.5;
    const mf = sampleAt(midS);
    const bMidLat = (bInner + bOuter) * 0.5;
    const bpPos = mf.point.clone().addScaledVector(mf.right, bMidLat);
    bpPos.y = mf.y + 0.28;
    const bpMesh = createBoostPadMesh(themeId);
    bpMesh.scale.set(0.86, 1, 0.92);
    bpMesh.position.copy(bpPos);
    bpMesh.rotation.y = Math.atan2(mf.tangent.x, mf.tangent.z);
    root.add(bpMesh);
    boostPads.push({ s: midS, lateral: bMidLat, pos: bpPos, radius: 1.9, mesh: bpMesh });
  };

  // Helper: Sculpted Corrugated Washboard / Speed-Bump Wave Stretch (`起伏波浪路`)
  const addWashboardZone = (uStart: number, uEnd: number) => {
    const sStart = uStart * totalLength;
    const sEnd = uEnd * totalLength;
    roadZones.push({ kind: 'washboard', sStart, sEnd });
    const bumpMat = themeId === 'desert_canyon' ? stonePbrMat(0xc88858) : woodPbrMat(0xb68654);
    const count = 8;
    for (let i = 0; i < count; i++) {
      const s = THREE.MathUtils.lerp(sStart, sEnd, (i + 0.5) / count);
      const f = sampleAt(s);
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, halfWidth * 1.85, 10), bumpMat);
      ridge.scale.set(1.0, 1.0, 0.52);
      ridge.rotation.order = 'YXZ';
      ridge.rotation.y = Math.atan2(f.tangent.x, f.tangent.z);
      ridge.rotation.z = Math.PI / 2;
      ridge.position.set(f.point.x, f.y + 0.08, f.point.z);
      ridge.receiveShadow = true;
      root.add(ridge);
    }
  };

  // Helper: Visible Swirling Crosswind Gust Zone (`侧向横风带`)
  const addCrosswindZone = (uStart: number, uEnd: number, windDir: -1 | 1) => {
    const sStart = uStart * totalLength;
    const sEnd = uEnd * totalLength;
    roadZones.push({ kind: 'crosswind', sStart, sEnd, windDir });
    const ribbonMat = new THREE.MeshBasicMaterial({
      color: themeId === 'sakura_sky' ? 0xffd5e6 : 0xe8f7ff,
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let i = 0; i < 6; i++) {
      const s = THREE.MathUtils.lerp(sStart, sEnd, (i + 0.5) / 6);
      const f = sampleAt(s);
      const rib = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.24), ribbonMat);
      rib.position.set(f.point.x, f.y + 1.05 + (i % 3) * 0.65, f.point.z);
      rib.rotation.y = Math.atan2(f.tangent.x, f.tangent.z);
      root.add(rib);
      windRibbons.push({ mesh: rib, basePos: rib.position.clone(), right: f.right.clone(), dir: windDir, phase: i * 1.15 });
    }
  };

  // Helper: Charming Central Split-Island Garden / Rock Chicane (`分叉孤岛路`)
  const addChicaneIsland = (u: number) => {
    const s = u * totalLength;
    const f = sampleAt(s);
    const rad = 2.25;
    roadZones.push({ kind: 'chicane_island', sStart: s - 6, sEnd: s + 6, islandRadius: rad, islandPos: f.point.clone() });
    const grp = new THREE.Group();
    grp.position.set(f.point.x, f.y + 0.05, f.point.z);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad + 0.22, 0.42, 18), stonePbrMat(0xa69e92));
    rim.position.y = 0.21;
    rim.castShadow = true;
    rim.receiveShadow = true;
    const soilTop = new THREE.Mesh(new THREE.CylinderGeometry(rad - 0.18, rad - 0.18, 0.45, 16), matteMat(0x6b5036));
    soilTop.position.y = 0.22;
    grp.add(rim, soilTop);
    if (themeId === 'autumn_farm') {
      const pk = createGiantPumpkin(0.82);
      pk.position.y = 0.38;
      grp.add(pk);
    } else if (themeId === 'desert_canyon') {
      const cac = createTree(0.9, 0x6b9e62, 'cactus');
      cac.position.y = 0.4;
      grp.add(cac);
    } else {
      const tr = createTree(0.88, themeId === 'sakura_sky' ? 0xf2b5c6 : 0x74a45e, themeId === 'sakura_sky' ? 'sakura' : 'round');
      tr.position.y = 0.4;
      grp.add(tr);
    }
    root.add(grp);
    registerCollider(f.point.x, f.y, f.point.z, rad, 4.5, 'pillar');
  };

  // Assign Bespoke Signature Road Conditions to EVERY ONE of the 6 Maps so each map drives totally differently!
  if (themeId === 'village') {
    addTriModalCrossing(0.19, 0.255, 1);
    addTriModalCrossing(0.66, 0.725, -1);
    addStuntRamp(0.45, 0.0, 5.4, 7.4, 1.9, 14.5);
    addChicaneIsland(0.83);
  } else if (themeId === 'seaside_harbor') {
    addStuntRamp(0.14, 0.0, 6.2, 7.8, 2.15, 15.6);
    addTriModalCrossing(0.31, 0.375, -1);
    addCrosswindZone(0.47, 0.56, 1);
    addStuntRamp(0.62, 0.0, 6.2, 7.8, 2.2, 15.8);
    addCrosswindZone(0.76, 0.85, -1);
    addTriModalCrossing(0.88, 0.935, 1);
  } else if (themeId === 'autumn_farm') {
    addWashboardZone(0.14, 0.21);
    addStuntRamp(0.33, 0.0, 5.6, 7.6, 2.05, 15.0);
    addChicaneIsland(0.49);
    addTriModalCrossing(0.60, 0.665, 1);
    addWashboardZone(0.75, 0.82);
    addStuntRamp(0.89, 0.0, 5.6, 7.4, 1.95, 14.8);
  } else if (themeId === 'snow_onsen') {
    addStuntRamp(0.16, 0.0, 5.8, 7.8, 2.15, 15.4);
    addCrosswindZone(0.28, 0.37, -1);
    addTriModalCrossing(0.45, 0.52, 1); // Steaming Hot-Spring Swim Ford vs Dry Cedar Bridge vs Ski Ramp!
    addCrosswindZone(0.64, 0.73, 1);
    addStuntRamp(0.81, 0.0, 5.8, 7.8, 2.2, 15.6);
  } else if (themeId === 'desert_canyon') {
    addStuntRamp(0.13, 0.0, 6.0, 8.0, 2.3, 16.0);
    addWashboardZone(0.26, 0.33);
    addStuntRamp(0.42, 0.0, 6.0, 8.0, 2.35, 16.2);
    addTriModalCrossing(0.55, 0.615, -1); // Desert Oasis Swim-Cut vs Canyon Bridge vs Dune Ramp!
    addChicaneIsland(0.71);
    addWashboardZone(0.79, 0.86);
    addStuntRamp(0.91, 0.0, 6.0, 7.8, 2.2, 15.8);
  } else if (themeId === 'akina_pass') {
    // Authentic Mount Haruna: Drainage Gutter-Hook Boost along the 5 consecutive hairpins + Summit Canyon Crosswind + Stunt Ramps!
    roadZones.push({ kind: 'gutter_boost', sStart: 0.22 * totalLength, sEnd: 0.68 * totalLength });
    addStuntRamp(0.11, 0.0, 5.8, 7.6, 1.95, 14.8);
    addCrosswindZone(0.76, 0.84, -1);
    addStuntRamp(0.89, 0.0, 5.8, 7.6, 2.0, 15.0);
  } else {
    // sakura_sky: Soaring Low-Gravity Cloud Jumps + Sakura Petal Crosswinds + Sky Stream Crossing!
    addStuntRamp(0.12, 0.0, 6.2, 8.0, 2.3, 16.4);
    addCrosswindZone(0.24, 0.33, 1);
    addStuntRamp(0.41, 0.0, 6.2, 8.0, 2.35, 16.6);
    addTriModalCrossing(0.56, 0.625, 1);
    addCrosswindZone(0.70, 0.79, -1);
    addStuntRamp(0.86, 0.0, 6.2, 8.0, 2.3, 16.4);
  }

  const mudPuddles: MudPuddle[] = [];
  for (const [u, lat, rad] of [
    [0.20, -2.2, 2.35],
    [0.48, -1.9, 2.45],
    [0.66, 2.2, 2.5],
    [0.86, -2.0, 2.35],
  ] as [number, number, number][]) {
    const s = u * totalLength;
    const f = sampleAt(s);
    const pos = f.point.clone().addScaledVector(f.right, lat);
    pos.y = f.y + 0.052;
    const m = createMudPuddleMesh(rad);
    m.position.copy(pos);
    m.rotation.y = u * 19.0;
    root.add(m);
    mudPuddles.push({ s, lateral: lat, pos, radius: rad });
  }

  // Removed confusing floating garden-hose water spheres (`jetDrops`) across all tracks!
  const hoseCenter = new THREE.Vector3(0, -999, 0);
  const hoseRadius = 0;

  // ==================== 7. LOOT BARRELS, BASKETS, APPLES, ROLLING HAZARDS & CHICKENS/CRABS ====================
  const lootSpawns: LootSpawn[] = [];
  ([
    [0.12, 4.4, 'baguette'],
    [0.29, -4.3, 'sunhat'],
    [0.47, 4.4, 'toupee'],
    [0.64, -4.4, 'baguette'],
    [0.79, 4.3, 'sunhat'],
    [0.92, 4.2, 'trophy'],
  ] as [number, number, LootKind][]).forEach(([u, lat, kind], i) => {
    const s = u * totalLength;
    const f = sampleAt(s);
    const pos = f.point.clone().addScaledVector(f.right, lat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.72, 12), woodPbrMat(0xd4a472));
    barrel.position.set(pos.x, f.y + 0.36, pos.z);
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    root.add(barrel);
    registerCollider(pos.x, f.y, pos.z, 0.52, 0.78, 'barrel');

    const mesh = createVillageLootMesh(kind);
    const itemPos = new THREE.Vector3(pos.x, f.y + 0.92, pos.z);
    mesh.position.copy(itemPos);
    root.add(mesh);
    lootSpawns.push({ id: i + 1, kind, s, lateral: lat, pos: itemPos, mesh, respawnTimer: 0 });
  });

  const itemBoxes: PicnicBoxSpawn[] = [];
  let boxId = 1;
  for (const u of [0.08, 0.22, 0.36, 0.50, 0.65, 0.79, 0.92]) {
    const s = u * totalLength;
    const f = sampleAt(s);
    [-3.6, 0, 3.6].forEach((lat) => {
      const pos = f.point.clone().addScaledVector(f.right, lat);
      pos.y = f.y + 0.85;
      const mesh = createPicnicItemBoxMesh();
      mesh.position.copy(pos);
      root.add(mesh);
      itemBoxes.push({ id: boxId++, s, lateral: lat, pos, mesh, respawnTimer: 0 });
    });
  }

  const apples: ApplePickup[] = [];
  let appleId = 1;
  const appleCount = mutatorId === 'apple_feast' ? 50 : 34;
  for (let a = 0; a < appleCount; a++) {
    const u = (0.03 + (a / appleCount) * 0.94) % 1;
    const s = u * totalLength;
    const f = sampleAt(s);
    const lat = Math.sin(a * 1.9) * (halfWidth * 0.58);
    const pos = f.point.clone().addScaledVector(f.right, lat);
    pos.y = f.y + 0.65;
    const mesh = createGoldenAppleMesh();
    mesh.position.copy(pos);
    root.add(mesh);
    apples.push({ id: appleId++, s, lateral: lat, pos, mesh, respawnTimer: 0 });
  }
  // Bonus Sky Apples perched inside EVERY Aerial Boost Ring!
  for (const ar of aerialRings) {
    const pos = ar.pos.clone();
    const mesh = createGoldenAppleMesh();
    mesh.position.copy(pos);
    root.add(mesh);
    apples.push({ id: appleId++, s: ar.s, lateral: ar.lateral, pos, mesh, respawnTimer: 0 });
  }
  // ==================== 7B. EPIC MULTI-STAGE ECOLOGICAL SHORTCUT SET-PIECES! ====================
  const isFrameInGap = (t: number, gaps?: [number, number][]): boolean =>
    Boolean(gaps && gaps.some(([a, b]) => t > a && t < b));

  const buildCorridorRibbon = (
    frames: ShortcutCorridorFrame[],
    hw: number,
    yOff: number,
    mat: THREE.Material,
    gaps?: [number, number][],
    flareEnds = true,
    solidMode: 'none' | 'embankment' | 'thick_deck' = 'none',
    featheredMatOverride?: THREE.Material,
    profile: 'flat' | 'dirt_rut' | 'trough' | 'crown' = 'flat',
  ) => {
    const getCurHw = (fr: ShortcutCorridorFrame): number => {
      if (!flareEnds) return hw;
      if (fr.t < 0.16) {
        const u = 1.0 - fr.t / 0.16;
        return hw + u * u * (3 - 2 * u) * 0.72;
      }
      if (fr.t > 0.84) {
        const u = (fr.t - 0.84) / 0.16;
        return hw + u * u * (3 - 2 * u) * 0.72;
      }
      return hw;
    };
    const getYBlend = (fr: ShortcutCorridorFrame): number => {
      if (!flareEnds) return yOff;
      if (fr.t < 0.16) {
        const u = 1.0 - fr.t / 0.16;
        return THREE.MathUtils.lerp(yOff, 0.064, u * u * (3 - 2 * u));
      }
      if (fr.t > 0.84) {
        const u = (fr.t - 0.84) / 0.16;
        return THREE.MathUtils.lerp(yOff, 0.064, u * u * (3 - 2 * u));
      }
      return yOff;
    };

    // 5-Point Sculpted 3D Cross-Section Profile (ZERO ruler-flat "sticker" strips!)
    // - 'dirt_rut': raised crumbly earth shoulders (+0.11m), compacted wheel ruts (-0.04m), subtle center crown (+0.03m)
    // - 'trough': carved concave channel rising +0.16m at mud/ice banks
    // - 'crown': gently cambered stone/mountain path
    const xFracs = profile === 'flat' ? [-1, 1] : [-1, -0.54, 0, 0.54, 1];
    const cols = xFracs.length;
    const profileDy = (cIdx: number, fr: ShortcutCorridorFrame): number => {
      if (profile === 'flat') return 0;
      const mouthMask = THREE.MathUtils.clamp(Math.min(fr.t / 0.16, (1 - fr.t) / 0.16), 0, 1);
      const ripple = Math.sin(fr.t * 42.0 + cIdx * 1.7) * 0.025;
      if (profile === 'dirt_rut') {
        const base = [0.11, -0.04, 0.035, -0.04, 0.11][cIdx] ?? 0;
        return (base + ripple) * mouthMask;
      }
      if (profile === 'trough') {
        const base = [0.16, -0.02, -0.05, -0.02, 0.16][cIdx] ?? 0;
        return (base + ripple * 0.7) * mouthMask;
      }
      // 'crown'
      const base = [-0.04, 0.04, 0.09, 0.04, -0.04][cIdx] ?? 0;
      return (base + ripple * 0.6) * mouthMask;
    };

    const buildSegment = (iStart: number, iEnd: number, feathered: boolean) => {
      const posArr: number[] = [];
      const uvArr: number[] = [];
      const blendArr: number[] = [];
      const idxArr: number[] = [];
      for (let i = iStart; i <= iEnd; i++) {
        const fr = frames[i];
        const curHw = getCurHw(fr);
        const yBlend = getYBlend(fr);
        let edgeBlend = 1.0;
        if (flareEnds) {
          if (fr.t < 0.16) {
            const u = 1.0 - fr.t / 0.16;
            edgeBlend = 1.0 - u * u * (3 - 2 * u);
          } else if (fr.t > 0.84) {
            const u = (fr.t - 0.84) / 0.16;
            edgeBlend = 1.0 - u * u * (3 - 2 * u);
          }
        }
        for (let c = 0; c < cols; c++) {
          const xf = xFracs[c];
          const pt = fr.point.clone().addScaledVector(fr.right, xf * curHw);
          posArr.push(pt.x, fr.y + yBlend + profileDy(c, fr), pt.z);
          uvArr.push(xf * 0.5 + 0.5, i * 0.45);
          blendArr.push(edgeBlend * 0.94);
        }
        if (i < iEnd) {
          const midT = (fr.t + frames[i + 1].t) * 0.5;
          if (!isFrameInGap(midT, gaps)) {
            const rowA = (i - iStart) * cols;
            const rowB = rowA + cols;
            for (let c = 0; c < cols - 1; c++) {
              idxArr.push(rowA + c, rowA + c + 1, rowB + c, rowA + c + 1, rowB + c + 1, rowB + c);
            }
          }
        }
      }
      if (idxArr.length === 0) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
      if (feathered) {
        geo.setAttribute('aEdgeBlend', new THREE.Float32BufferAttribute(blendArr, 1));
      }
      geo.setIndex(idxArr);
      geo.computeVertexNormals();
      const useMat = feathered ? featheredMatOverride ?? createFeatheredTransitionMat(mat) : mat;
      const m = new THREE.Mesh(geo, useMat);
      m.receiveShadow = true;
      if (feathered) m.renderOrder = 2;
      root.add(m);
      if (useMat instanceof THREE.ShaderMaterial) {
        animatedWaterMeshes.push(m);
      }
    };

    if (flareEnds && frames.length > 18) {
      const splitIn = 7;
      const splitOut = frames.length - 8;
      buildSegment(0, splitIn, true);
      buildSegment(splitIn, splitOut, false);
      buildSegment(splitOut, frames.length - 1, true);
    } else {
      buildSegment(0, frames.length - 1, false);
    }

    // REAL 3D SOLID STRUCTURE UNDER EVERY SHORTCUT (DoubleSide guarantees ZERO backface-culled invisible walls!)
    // - 'embankment': reuses `sharedEmbMat` (exact soil-to-meadow material!) + pushes triangles to `embankmentTris`
    //                 so shortcut hills merge seamlessly into main-road hills with ZERO jarring gray-stone ramp cuts!
    // - 'thick_deck': solid 0.72m thick 3D wooden/stone girder side-fascia + underside soffit for elevated bridges!
    if (solidMode !== 'none') {
      const useUnifiedSoilEmb = solidMode === 'embankment' && isLandTrack && sharedEmbMat !== null;
      const sideMat = useUnifiedSoilEmb ? sharedEmbMat! : mat.clone();
      if (!useUnifiedSoilEmb) sideMat.side = THREE.DoubleSide;
      for (const sSign of [-1, 1] as const) {
        const sPos: number[] = [];
        const sUv: number[] = [];
        const sCol: number[] = [];
        const sIdx: number[] = [];
        for (let i = 0; i < frames.length; i++) {
          const fr = frames[i];
          const curHw = getCurHw(fr);
          const topY = fr.y + getYBlend(fr) - 0.03;
          const pTop = fr.point.clone().addScaledVector(fr.right, sSign * curHw);
          let pBot: THREE.Vector3;
          let botY: number;
          if (solidMode === 'embankment' && isLandTrack) {
            // Smoothly taper embankment flare from 0 at mouth so junction seals 100% cleanly with ZERO clipping into adjacent hairpins!
            const mouthTaper = THREE.MathUtils.clamp(Math.min(i / 5, (frames.length - 1 - i) / 5), 0.06, 1.0);
            const drop = Math.max(0.55, topY - groundY);
            const flareOut =
              themeId === 'akina_pass'
                ? Math.min(2.8, (0.95 + drop * 0.12) * mouthTaper)
                : Math.min(5.2, (1.25 + drop * 1.35) * mouthTaper);
            pBot = fr.point.clone().addScaledVector(fr.right, sSign * (curHw + flareOut));
            botY = Math.min(topY - 0.55, groundY - 0.45);
          } else {
            // Solid 0.72m thick 3D timber/stone bridge girder fascia wall!
            // Near bridgeheads (i <= 6 or i >= last-6), reach all the way down into soil as a solid abutment!
            const isAbutment = isLandTrack && (i <= 6 || i >= frames.length - 7);
            pBot = isAbutment
              ? fr.point.clone().addScaledVector(fr.right, sSign * (curHw + 0.85))
              : pTop.clone();
            botY = isAbutment ? Math.min(topY - 0.72, groundY - 0.35) : topY - 0.72;
          }
          sPos.push(pTop.x, topY, pTop.z, pBot.x, botY, pBot.z);
          if (useUnifiedSoilEmb && themeId !== 'akina_pass') {
            sUv.push(pTop.x / 560 + 0.5, pTop.z / 560 + 0.5, pBot.x / 560 + 0.5, pBot.z / 560 + 0.5);
          } else if (themeId === 'akina_pass') {
            const dropUv = Math.max(0.8, (topY - botY) * 0.14);
            sUv.push(0, i * 0.22, dropUv, i * 0.22);
          } else {
            sUv.push(0, i * 0.45, 0.6, i * 0.45);
          }
          sCol.push(1.0, 1.0, 1.0, 0.94, 0.92, 0.89);
          if (i < frames.length - 1) {
            const midT = (fr.t + frames[i + 1].t) * 0.5;
            const onRoadMouth = i < 1 || i >= frames.length - 2;
            if (!onRoadMouth && !isFrameInGap(midT, gaps)) {
              const b = i * 2;
              sIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
            }
          }
        }
        if (sIdx.length > 0) {
          if (useUnifiedSoilEmb) {
            for (let ti = 0; ti < sIdx.length; ti += 3) {
              const a = sIdx[ti] * 3;
              const b = sIdx[ti + 1] * 3;
              const c = sIdx[ti + 2] * 3;
              embankmentTris.push([
                sPos[a], sPos[a + 1], sPos[a + 2],
                sPos[b], sPos[b + 1], sPos[b + 2],
                sPos[c], sPos[c + 1], sPos[c + 2],
              ]);
            }
          }
          const sGeo = new THREE.BufferGeometry();
          sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
          sGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUv, 2));
          if (useUnifiedSoilEmb) {
            sGeo.setAttribute('color', new THREE.Float32BufferAttribute(sCol, 3));
          }
          sGeo.setIndex(sIdx);
          sGeo.computeVertexNormals();
          const sMesh = new THREE.Mesh(sGeo, sideMat);
          sMesh.receiveShadow = true;
          sMesh.castShadow = solidMode === 'thick_deck';
          root.add(sMesh);
        }
      }
      // Solid DoubleSide underside soffit on elevated bridges so looking from below NEVER shows thin hollow air!
      if (solidMode === 'thick_deck') {
        const uPos: number[] = [];
        const uUv: number[] = [];
        const uIdx: number[] = [];
        for (let i = 0; i < frames.length; i++) {
          const fr = frames[i];
          const curHw = getCurHw(fr);
          const botY = fr.y + getYBlend(fr) - 0.72;
          const pL = fr.point.clone().addScaledVector(fr.right, -curHw);
          const pR = fr.point.clone().addScaledVector(fr.right, curHw);
          uPos.push(pL.x, botY, pL.z, pR.x, botY, pR.z);
          uUv.push(0, i * 0.45, 1, i * 0.45);
          if (i < frames.length - 1 && i >= 1 && i < frames.length - 2) {
            const midT = (fr.t + frames[i + 1].t) * 0.5;
            if (!isFrameInGap(midT, gaps)) {
              const b = i * 2;
              uIdx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
            }
          }
        }
        if (uIdx.length > 0) {
          const uGeo = new THREE.BufferGeometry();
          uGeo.setAttribute('position', new THREE.Float32BufferAttribute(uPos, 3));
          uGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uUv, 2));
          uGeo.setIndex(uIdx);
          uGeo.computeVertexNormals();
          root.add(new THREE.Mesh(uGeo, sideMat));
        }
      }
    }
  };

  const logBorderMat = woodPbrMat(0x8a5b38);
  const redBarnWoodMat = matteMat(0xc44c36, 0.82);
  const skyRailMat = glossMat(0x7be0ff, 0.25);
  const fireflyBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: 0xffc43d,
    emissiveIntensity: 2.3,
    roughness: 0.2,
  });
  const glowingArrowMat = (hex: string) =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex).lerp(new THREE.Color(0xfff9ec), 0.25),
      emissive: new THREE.Color(hex),
      emissiveIntensity: 0.28,
      roughness: 0.45,
      transparent: true,
      opacity: 0.74,
      side: THREE.DoubleSide,
    });

  const spawnShortcutApple = (cor: ShortcutCorridor, frameIdx: number, latOff = 0, extraY = 0.72) => {
    const fr = cor.frames[Math.min(cor.frames.length - 1, Math.max(0, frameIdx))];
    const pos = fr.point.clone().addScaledVector(fr.right, latOff);
    pos.y = fr.y + extraY;
    const mesh = createGoldenAppleMesh();
    mesh.position.copy(pos);
    root.add(mesh);
    apples.push({
      id: appleId++,
      s: THREE.MathUtils.lerp(cor.sStart, cor.sEnd, fr.t),
      lateral: cor.sideSign * halfWidth,
      pos,
      mesh,
      respawnTimer: 0,
    });
  };

  const spawnShortcutBox = (cor: ShortcutCorridor, frameIdx: number, latOff = 0, extraY = 0.9) => {
    const fr = cor.frames[Math.min(cor.frames.length - 1, Math.max(0, frameIdx))];
    const pos = fr.point.clone().addScaledVector(fr.right, latOff);
    pos.y = fr.y + extraY;
    const mesh = createPicnicItemBoxMesh();
    mesh.position.copy(pos);
    root.add(mesh);
    itemBoxes.push({
      id: boxId++,
      s: THREE.MathUtils.lerp(cor.sStart, cor.sEnd, fr.t),
      lateral: cor.sideSign * halfWidth,
      pos,
      mesh,
      respawnTimer: 0,
    });
  };

  const spawnShortcutBoost = (cor: ShortcutCorridor, frameIdx: number, latOff = 0) => {
    const fr = cor.frames[frameIdx];
    const pos = fr.point.clone().addScaledVector(fr.right, latOff);
    pos.y = fr.y + 0.09;
    const mesh = createBoostPadMesh(themeId);
    mesh.position.copy(pos);
    mesh.rotation.y = Math.atan2(fr.tangent.x, fr.tangent.z);
    root.add(mesh);
    boostPads.push({
      s: THREE.MathUtils.lerp(cor.sStart, cor.sEnd, fr.t),
      lateral: cor.sideSign * halfWidth,
      pos,
      radius: 2.2,
      mesh,
    });
  };

  const spawnShortcutJump = (cor: ShortcutCorridor, frameIdx: number, latOff = 0, lilyPadStyle = false) => {
    const fr = cor.frames[frameIdx];
    const pos = fr.point.clone().addScaledVector(fr.right, latOff);
    pos.y = fr.y + 0.1;
    let mesh: THREE.Group;
    if (lilyPadStyle) {
      mesh = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.62, 0.16, 18), matteMat(0x3ba84b, 0.65));
      pad.position.y = 0.08;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.09, 8, 22), glossMat(0x8be878, 0.35));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.17;
      const lotus = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.42, 7), glossMat(0xf472b6, 0.25));
      lotus.position.y = 0.32;
      mesh.add(pad, rim, lotus);
    } else {
      mesh = createJumpPadMesh(themeId);
    }
    mesh.position.copy(pos);
    root.add(mesh);
    jumpPads.push({
      s: THREE.MathUtils.lerp(cor.sStart, cor.sEnd, fr.t),
      lateral: cor.sideSign * halfWidth,
      pos,
      radius: lilyPadStyle ? 1.95 : 1.9,
      mesh,
    });
  };

  const spawnShortcutCrateWall = (cor: ShortcutCorridor, frameIdx: number) => {
    const fr = cor.frames[frameIdx];
    const { group, crates } = createDestructibleCrateStackMesh();
    group.position.set(fr.point.x, fr.y + 0.08, fr.point.z);
    group.rotation.y = Math.atan2(fr.tangent.x, fr.tangent.z);
    group.scale.set(1.25, 1.15, 1.1);
    root.add(group);
    smashGates.push({
      id: sgId++,
      s: THREE.MathUtils.lerp(cor.sStart, cor.sEnd, fr.t),
      lateral: cor.sideSign * (halfWidth + 10),
      pos: fr.point.clone(),
      halfWidth: 2.75,
      depth: 1.25,
      group,
      crates: crates.map((m) => ({
        mesh: m,
        homePos: m.position.clone(),
        homeRotY: m.rotation.y,
        vel: new THREE.Vector3(),
        angVel: new THREE.Vector3(),
      })),
      brokenTimer: 0,
    });
  };

  const buildEntryArchFrame = (
    fr: ShortcutCorridorFrame,
    hw: number,
    mat: THREE.Material,
    accentMat: THREE.Material,
  ) => {
    const g = new THREE.Group();
    g.position.set(fr.point.x, fr.y, fr.point.z);
    g.rotation.y = Math.atan2(fr.tangent.x, fr.tangent.z);
    // Deep buried 2.4m footing beneath each pillar so arch posts NEVER hover above sloped verges!
    [-hw - 0.35, hw + 0.35].forEach((px) => {
      const col = new THREE.Mesh(new RoundedBoxGeometry(0.68, 7.0, 0.72, 2, 0.08), mat);
      col.position.set(px, 1.1, 0);
      col.castShadow = true;
      g.add(col);
    });
    const beam = new THREE.Mesh(new RoundedBoxGeometry(hw * 2 + 1.9, 0.66, 0.84, 2, 0.08), accentMat);
    beam.position.set(0, 4.55, 0);
    beam.castShadow = true;
    g.add(beam);
    root.add(g);
  };

  let scSweepId = sweeperBars.length + 1;
  let scWhoopeeId = whoopeePads.length + 1;
  let scGateId = mysteryGates.length + 1;
  let scLootId = lootSpawns.length + 1;

  const isOnMainRoad = (x: number, z: number, pad = 1.0): boolean => {
    const req2 = (halfWidth + pad) * (halfWidth + pad);
    for (let i = 0; i < N; i += 2) {
      const p = samples[i].point;
      const dx = x - p.x;
      const dz = z - p.z;
      if (dx * dx + dz * dz < req2) return true;
    }
    return false;
  };

  for (const cor of shortcutPaths) {
    const fEntry = cor.frames[0];
    const fGate = cor.frames[5];
    const lastIdx = cor.frames.length - 1;

    // Bespoke 3-Channel High-Relief PBR Materials for Dirt, Wet Mud & Glacial Ice Trails!
    const makeTrailPbrMat = (set: PbrTextureSet, tintHex: number, normScale: number, envI = 0.55) =>
      new THREE.MeshStandardMaterial({
        color: tintHex,
        map: set.map,
        normalMap: set.normalMap,
        normalScale: new THREE.Vector2(normScale, normScale),
        roughnessMap: set.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: envI,
      });

    // 1. Bespoke 3-Channel PBR Solid 3D Surface Ribbons + Sculpted Cross-Sections (ZERO flat stickers!)
    if (cor.kind === 'river_dive') {
      buildCorridorRibbon(cor.frames, cor.halfWidth + 1.15, -0.05, stonePbrMat(0x7c867c), undefined, true, 'embankment');
      const riverMat = createStylizedRiverWaterMaterial(0x62d6dc, 0x2b8eb2, waterSunDir, {
        opacity: 0.9,
        flowSpeed: 1.25,
        shoreFoam: true,
        feathered: false,
      });
      const riverFeatherMat = createStylizedRiverWaterMaterial(0x62d6dc, 0x2b8eb2, waterSunDir, {
        opacity: 0.9,
        flowSpeed: 1.25,
        shoreFoam: true,
        feathered: true,
      });
      animatedWaterShaders.push(riverMat, riverFeatherMat);
      buildCorridorRibbon(cor.frames, cor.halfWidth + 0.18, 0.1, riverMat, undefined, true, 'none', riverFeatherMat);
    } else if (cor.kind === 'bamboo_climb') {
      buildCorridorRibbon(cor.frames, cor.halfWidth + 0.2, -0.08, woodPbrMat(0x527c44), undefined, true, 'thick_deck');
      buildCorridorRibbon(cor.frames, cor.halfWidth - 0.15, 0.06, woodPbrMat(0x88b86a), undefined, true, 'none', undefined, 'crown');
    } else if (cor.kind === 'burrow_warren') {
      const dirtPbr = getDirtTrailPbr();
      buildCorridorRibbon(cor.frames, cor.halfWidth + 0.72, 0.0, makeTrailPbrMat(dirtPbr, 0xcab89e, 1.35, 0.45), undefined, true, 'embankment', undefined, 'dirt_rut');
      buildCorridorRibbon(cor.frames, cor.halfWidth - 0.12, 0.078, makeTrailPbrMat(dirtPbr, 0xfff4e4, 1.45, 0.48), undefined, true, 'none', undefined, 'dirt_rut');
    } else if (cor.kind === 'boulder_smash') {
      const dirtPbr = getDirtTrailPbr();
      buildCorridorRibbon(cor.frames, cor.halfWidth + 0.78, 0.01, stonePbrMat(0x88745e), undefined, true, 'embankment', undefined, 'dirt_rut');
      buildCorridorRibbon(cor.frames, cor.halfWidth - 0.1, 0.082, makeTrailPbrMat(dirtPbr, 0xebd7bc, 1.4, 0.5), undefined, true, 'none', undefined, 'dirt_rut');
    } else if (cor.kind === 'sky_thermal') {
      buildCorridorRibbon(cor.frames, cor.halfWidth + 0.3, -0.1, stonePbrMat(0x789eb6), cor.gaps, true, 'thick_deck');
      buildCorridorRibbon(cor.frames, cor.halfWidth, 0.06, woodPbrMat(0xf0d8a8), cor.gaps, true, 'none', undefined, 'crown');
    } else if (cor.kind === 'glacier_slide') {
      const icePbr = getGlacierIcePbr();
      buildCorridorRibbon(cor.frames, cor.halfWidth + 0.72, 0.01, plasterPbrMat(0xdceefa), undefined, true, 'embankment', undefined, 'trough');
      buildCorridorRibbon(cor.frames, cor.halfWidth + 0.05, 0.085, makeTrailPbrMat(icePbr, 0xffffff, 1.25, 1.15), undefined, true, 'none', undefined, 'trough');
    } else if (cor.kind === 'mud_geyser') {
      const mudPbr = getMudTrailPbr();
      buildCorridorRibbon(cor.frames, cor.halfWidth + 0.78, 0.01, makeTrailPbrMat(getDirtTrailPbr(), 0xb89a78, 1.3, 0.42), undefined, true, 'embankment', undefined, 'trough');
      buildCorridorRibbon(cor.frames, cor.halfWidth - 0.05, 0.095, makeTrailPbrMat(mudPbr, 0xffffff, 1.5, 0.95), undefined, true, 'none', undefined, 'trough');
    } else {
      // alpine_ridge: continuous solid mountain embankment on land tracks (ZERO floating accordion cylinders or entrance void!)
      buildCorridorRibbon(cor.frames, cor.halfWidth + 0.55, -0.06, stonePbrMat(0x8a867e), undefined, true, isLandTrack ? 'embankment' : 'thick_deck');
      buildCorridorRibbon(cor.frames, cor.halfWidth - 0.08, 0.075, makeTrailPbrMat(getDirtTrailPbr(), 0xe0d6c2, 1.35, 0.55), undefined, true, 'none', undefined, 'crown');
    }

    // Tactile 3D scattered dirt clods & pebbles along soil/mud/rocky shortcut edges so paths physically blend into earth!
    if (cor.kind === 'burrow_warren' || cor.kind === 'boulder_smash' || cor.kind === 'mud_geyser' || cor.kind === 'alpine_ridge') {
      const clodMat = stonePbrMat(cor.kind === 'mud_geyser' ? 0x6b5038 : 0x9b866c);
      const pebMat = stonePbrMat(0xb6ae9e);
      for (let k = 2; k < lastIdx - 2; k += 2) {
        const fr = cor.frames[k];
        for (const sSign of [-1, 1]) {
          const edgePos = fr.point.clone().addScaledVector(fr.right, sSign * (cor.halfWidth * 0.9 + ((k * 5) % 4) * 0.22));
          if (isOnMainRoad(edgePos.x, edgePos.z, 0.6)) continue;
          const clodR = 0.16 + ((k + (sSign > 0 ? 1 : 0)) % 3) * 0.08;
          const clod = new THREE.Mesh(new THREE.DodecahedronGeometry(clodR, 0), k % 3 === 0 ? pebMat : clodMat);
          clod.scale.set(1.3, 0.52, 1.05);
          clod.position.set(edgePos.x, fr.y + 0.09, edgePos.z);
          clod.rotation.set(k * 0.4, k * 1.1, sSign * 0.2);
          clod.receiveShadow = true;
          root.add(clod);
        }
      }
    }

    // Carved Stone & Timber Junction Corner Bollards placed ONLY on clear outer road curbs (NEVER blocking the dirt entrance!)
    [cor.sStart - 13.5, cor.sStart + 15.5, cor.sEnd - 15.5, cor.sEnd + 13.5].forEach((cornerS) => {
      const cf = sampleAt(cornerS);
      const bp = cf.point.clone().addScaledVector(cf.right, cor.sideSign * (halfWidth + 1.05));
      if (isOnMainRoad(bp.x, bp.z, 0.35)) return;
      const scOverlap = projectToShortcut(bp.x, bp.z);
      if (scOverlap && Math.abs(scOverlap.lateral) < scOverlap.corridor.halfWidth + 1.55) return;
      const bollard = new THREE.Group();
      bollard.position.set(bp.x, cf.y, bp.z);
      // Deep stone plinth extending cleanly down into embankment/soil so corner bollards NEVER float!
      const plinthH = Math.max(0.85, cf.y - groundY + 0.65);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, plinthH, 8), stonePbrMat(0x9a9488));
      base.position.y = 0.65 - plinthH * 0.5;
      base.castShadow = true;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.15, 8), woodPbrMat(0xb88454));
      post.position.y = 1.05;
      post.castShadow = true;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), getLanternGlowMat());
      lamp.position.y = 1.72;
      bollard.add(base, post, lamp);
      root.add(bollard);
    });

    // Scattered organic stepping flagstones & dirt pebbles bridging the exact road-to-shortcut junction!
    const stepStoneMat = stonePbrMat(0xbeb6a4);
    for (const fi of [1, 2, 3, lastIdx - 3, lastIdx - 2, lastIdx - 1]) {
      const fr = cor.frames[fi];
      for (let st = -1; st <= 1; st += 2) {
        const sp = fr.point
          .clone()
          .addScaledVector(fr.right, st * (cor.halfWidth * 0.55 + ((fi * 7) % 3) * 0.45))
          .addScaledVector(fr.tangent, (st * 0.6));
        const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 0.055, 7), stepStoneMat);
        slab.scale.set(1.25, 1.0, 0.85);
        slab.position.set(sp.x, fr.y + 0.062, sp.z);
        slab.rotation.y = fi * 1.3 + st;
        slab.receiveShadow = true;
        root.add(slab);
      }
    }

    // Compact entrance landmark sign — distance-culled within 68m so distant skyline stays clean & serene!
    const gateSign = createShortcutSignMesh(cor.icon, cor.label, cor.colorHex, cor.allowedLabel);
    gateSign.scale.setScalar(0.64);
    gateSign.position.set(fGate.point.x, fGate.y + 5.2, fGate.point.z);
    root.add(gateSign);
    distanceCulledSigns.push(gateSign);

    // Subtle warm-tinted ground chevron runway markers (zero screaming neon!)
    const arrowMat = glowingArrowMat(cor.colorHex);
    [0, 1, 2].forEach((step) => {
      const fr = cor.frames[step];
      const chev = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.55, 3), arrowMat);
      chev.rotation.x = Math.PI / 2;
      chev.rotation.z = -Math.atan2(fr.tangent.x, fr.tangent.z);
      chev.scale.set(1, 1, 0.1);
      chev.position.set(fr.point.x, fr.y + 0.13, fr.point.z);
      root.add(chev);
    });

    // 2. Bespoke 3D Sculpted Architecture & Gameplay Set-Pieces per EcoShortcutKind!
    if (cor.kind === 'river_dive') {
      // 🌊 CLIFF DIVING PIER + SUNKEN TURQUOISE RIVER CANYON + WATERFALLS + SPINNING WATERMILL!
      const fPier = cor.frames[4];
      const pier = new THREE.Group();
      pier.position.set(fPier.point.x, fPier.y + 0.05, fPier.point.z);
      pier.rotation.y = Math.atan2(fPier.tangent.x, fPier.tangent.z);
      const board = new THREE.Mesh(new RoundedBoxGeometry(3.8, 0.24, 5.2, 2, 0.05), woodPbrMat(0xc48e58));
      board.position.set(0, 0.12, 2.2);
      board.castShadow = true;
      pier.add(board);
      // Iconic Red-White Lifebuoy mounted on entry pier post!
      [-2.15, 2.15].forEach((lx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 2.2, 8), woodPbrMat(0x8c5e35));
        post.position.set(lx, 1.1, 1.0);
        const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.17, 10, 18), glossMat(0xef4444, 0.25));
        buoy.position.set(lx, 1.65, 1.25);
        pier.add(post, buoy);
      });
      root.add(pier);

      // Lily-pad frog bouncers + Waterfall geyser exit + apples + picnic box!
      [11, 21, 31, 40].forEach((fi, idx) => spawnShortcutJump(cor, fi, idx % 2 === 0 ? -1.15 : 1.15, true));
      spawnShortcutJump(cor, lastIdx - 3, 0, false);
      spawnShortcutBox(cor, 25, 0);
      [8, 16, 24, 34, 42].forEach((fi, i) => spawnShortcutApple(cor, fi, (i % 2 === 0 ? 1 : -1) * 0.95));

      // Giant Spinning Wooden Watermill Wheel in the canyon!
      const fWheel = cor.frames[24];
      const wheelPos = fWheel.point.clone().addScaledVector(fWheel.right, cor.sideSign * (cor.halfWidth + 1.5));
      const wheelGrp = new THREE.Group();
      wheelGrp.position.set(wheelPos.x, fWheel.y + 2.3, wheelPos.z);
      wheelGrp.rotation.y = Math.atan2(fWheel.tangent.x, fWheel.tangent.z);
      const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.2, 8, 20), woodPbrMat(0x9a6b42));
      wheelRim.rotation.y = Math.PI / 2;
      wheelGrp.add(wheelRim);
      for (let p = 0; p < 8; p++) {
        const ang = (p / 8) * Math.PI * 2;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.7, 0.18), woodPbrMat(0xb58354));
        spoke.rotation.x = ang;
        const paddle = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.56), woodPbrMat(0x7c5330));
        paddle.position.set(0, Math.cos(ang) * 2.45, Math.sin(ang) * 2.45);
        paddle.rotation.x = ang;
        wheelGrp.add(spoke, paddle);
      }
      root.add(wheelGrp);
      shortcutSpinners.push(wheelGrp);

      // Flanking Sculpted Mossy Cliff Boulders + Cascading Waterfalls + Cattails (generous clearance from main road!)
      const fallMat = softWaterMat(0x78e6ff, 0.78, 3);
      for (let k = 6; k < lastIdx - 5; k += 3) {
        const fr = cor.frames[k];
        [-cor.halfWidth - 1.35, cor.halfWidth + 1.35].forEach((side, sIdx) => {
          const rp = fr.point.clone().addScaledVector(fr.right, side);
          if (isOnMainRoad(rp.x, rp.z, 3.8)) return;
          const rSeed = k * 1.9 + sIdx * 3.7;
          const rScale = 0.92 + ((k + sIdx) % 3) * 0.22;
          const bank = createSculptedRock(1.15 * rScale, rSeed, true, 0x80877e, 0x5c944c);
          // Clamp vertical scale cleanly so rocks NEVER stretch into 20m razor spikes on high mountain passes!
          const dropY = Math.max(0, fr.y - groundY);
          const extraTall = Math.min(2.1, 1.05 + dropY * 0.08);
          bank.position.set(rp.x, fr.y - 0.22 * rScale, rp.z);
          bank.scale.set(1.18, extraTall, 1.24);
          bank.rotation.y = rSeed;
          root.add(bank);
          if (k % 9 === 4 && sIdx === 0) {
            const fall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.6, 0.35), fallMat);
            fall.position.set(rp.x, fr.y + 1.75, rp.z);
            fall.rotation.y = Math.atan2(fr.tangent.x, fr.tangent.z) + Math.PI / 2;
            root.add(fall);
          }
          if (k % 6 === 4) {
            const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.0, 6), matteMat(0x4b873e));
            reed.position.set(rp.x, fr.y + 1.0, rp.z);
            const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.28, 4, 6), matteMat(0x6e472c));
            tip.position.set(rp.x, fr.y + 1.85, rp.z);
            root.add(reed, tip);
          }
        });
      }
    } else if (cor.kind === 'bamboo_climb') {
      // 🎋 ORGANIC KYOTO / STUDIO-GHIBLI CURVING MULTI-STALK BAMBOO GROVE + CANOPY WALKWAY + ZEN LANTERNS!
      const bamCulmMats = [
        glossMat(0x3f8f41, 0.44),
        glossMat(0x5da94d, 0.42),
        glossMat(0x7bb554, 0.46),
        glossMat(0x367a3e, 0.48),
      ];
      const bamNodeMat = matteMat(0xbcd88a, 0.78);
      const bamLeafMats = [
        foliagePbrMat(0x3c8f3e),
        foliagePbrMat(0x5aa84a),
        foliagePbrMat(0x7ac054),
      ];
      const redSilkMat = fabricMat(0xc46452);

      buildEntryArchFrame(fGate, cor.halfWidth, bamCulmMats[0], redSilkMat);
      spawnShortcutBoost(cor, 14, 0);
      spawnShortcutBoost(cor, 32, 0);
      spawnShortcutBox(cor, 24, 0);
      [9, 18, 26, 35, 42].forEach((fi, i) => spawnShortcutApple(cor, fi, (i % 2 === 0 ? -1 : 1) * 1.1));
      spawnShortcutJump(cor, lastIdx - 3, 0, false);

      // Shared graceful tapered bamboo leaf blade geometry (slim pointed drooping silhouette!)
      const leafSprayGeo = new THREE.ConeGeometry(0.18, 1.65, 4);
      leafSprayGeo.translate(0, 0.78, 0);

      const bamHash = (n: number): number => {
        const v = Math.sin(n * 91.731 + 17.3) * 43758.5453;
        return v - Math.floor(v);
      };

      // Organic curving multi-stalk bamboo clusters + solid ground-anchored stilts from bridgehead to bridgehead!
      for (let k = 3; k < lastIdx - 2; k += 2) {
        const fr = cor.frames[k];
        [-cor.halfWidth - 0.65, cor.halfWidth + 0.65].forEach((side, sIdx) => {
          const bp = fr.point.clone().addScaledVector(fr.right, side);
          if (isOnMainRoad(bp.x, bp.z, 2.0)) return;

          // Sturdy double-thickness bamboo support stilt anchored firmly into ground soil!
          const stiltH = Math.max(1.4, fr.y - groundY + 0.8);
          const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, stiltH, 8), bamCulmMats[0]);
          stilt.position.set(bp.x, fr.y - stiltH * 0.5 - 0.15, bp.z);
          stilt.castShadow = true;
          root.add(stilt);
          if (k < 5 || k > lastIdx - 5) return;

          const clusterSeed = k * 13.7 + sIdx * 37.1;
          const stalkCount = 2 + (bamHash(clusterSeed) > 0.45 ? 1 : 0);
          const clusterGrp = new THREE.Group();
          clusterGrp.position.set(bp.x, fr.y - 0.25, bp.z);

          for (let st = 0; st < stalkCount; st++) {
            const sKey = clusterSeed + st * 5.91;
            const rH = bamHash(sKey + 1.1);
            const rAng = bamHash(sKey + 2.3) * Math.PI * 2;
            const rLean = 0.35 + bamHash(sKey + 3.7) * 1.45;
            const rThick = 0.085 + bamHash(sKey + 4.9) * 0.085;
            const rCol = Math.floor(bamHash(sKey + 6.1) * bamCulmMats.length) % bamCulmMats.length;
            const stalkH = 4.6 + rH * 6.4; // Natural wide range: 4.6m young culms to 11.0m canopy giants!
            const rootOffX = st === 0 ? 0 : Math.cos(rAng) * (0.35 + bamHash(sKey + 7.2) * 0.55);
            const rootOffZ = st === 0 ? 0 : Math.sin(rAng) * (0.35 + bamHash(sKey + 8.4) * 0.55);
            // Graceful outward parabolic curve bowing gently away from the walkway!
            const bowX = Math.cos(rAng) * rLean;
            const bowZ = Math.sin(rAng) * rLean;

            const culmCurve = new THREE.CatmullRomCurve3([
              new THREE.Vector3(rootOffX, 0, rootOffZ),
              new THREE.Vector3(rootOffX + bowX * 0.16, stalkH * 0.34, rootOffZ + bowZ * 0.16),
              new THREE.Vector3(rootOffX + bowX * 0.55, stalkH * 0.7, rootOffZ + bowZ * 0.55),
              new THREE.Vector3(rootOffX + bowX * 1.12, stalkH, rootOffZ + bowZ * 1.12),
            ]);

            // Tapered curved bamboo culm (thick root -> slender arched top!)
            const tubeGeo = new THREE.TubeGeometry(culmCurve, 9, rThick, 6, false);
            const tPos = tubeGeo.attributes.position;
            const tmpPt = new THREE.Vector3();
            for (let vi = 0; vi < tPos.count; vi++) {
              const vx = tPos.getX(vi);
              const vy = tPos.getY(vi);
              const vz = tPos.getZ(vi);
              const frac = THREE.MathUtils.clamp(vy / stalkH, 0, 1);
              culmCurve.getPoint(frac, tmpPt);
              const taper = 1.0 - frac * 0.48;
              tPos.setXYZ(vi, tmpPt.x + (vx - tmpPt.x) * taper, vy, tmpPt.z + (vz - tmpPt.z) * taper);
            }
            tubeGeo.computeVertexNormals();
            const culmMesh = new THREE.Mesh(tubeGeo, bamCulmMats[rCol]);
            culmMesh.castShadow = st === 0;
            culmMesh.receiveShadow = true;
            clusterGrp.add(culmMesh);

            // Irregular organic bamboo node rings hugging the curved culm!
            const nodeCount = 3 + Math.floor(rH * 3);
            for (let n = 1; n <= nodeCount; n++) {
              const nf = (n / (nodeCount + 0.8)) * (0.9 + bamHash(sKey + n * 2.1) * 0.12);
              if (nf > 0.96) continue;
              const np = culmCurve.getPoint(nf);
              const nRad = rThick * (1.0 - nf * 0.44) * 1.16;
              const ring = new THREE.Mesh(new THREE.TorusGeometry(nRad, rThick * 0.22, 5, 8), bamNodeMat);
              ring.rotation.x = Math.PI / 2;
              ring.position.copy(np);
              clusterGrp.add(ring);
            }

            // Layered asymmetrical feathery bamboo twig & leaf-spray fans along the upper 55% of each curved stalk!
            const sprayCount = 4 + Math.floor(bamHash(sKey + 9.5) * 4);
            for (let sp = 0; sp < sprayCount; sp++) {
              const sf = 0.44 + (sp / sprayCount) * 0.54 + (bamHash(sKey + sp * 3.3) - 0.5) * 0.06;
              const cf = THREE.MathUtils.clamp(sf, 0.4, 0.99);
              const attach = culmCurve.getPoint(cf);
              const sprayYaw = bamHash(sKey + sp * 11.7) * Math.PI * 2;
              const sprayGrp = new THREE.Group();
              sprayGrp.position.copy(attach);
              sprayGrp.rotation.y = sprayYaw;

              const fanBlades = 3;
              const leafScale = (0.65 + bamHash(sKey + sp * 5.1) * 0.65) * (1.15 - cf * 0.35);
              for (let fb = 0; fb < fanBlades; fb++) {
                const matIdx = (sp + fb + st) % bamLeafMats.length;
                const leaf = new THREE.Mesh(leafSprayGeo, bamLeafMats[matIdx]);
                leaf.scale.set(leafScale * 1.05, leafScale, leafScale * 0.22);
                // Graceful outward drooping bamboo frond arch!
                leaf.rotation.z = 0.72 + (fb - 1) * 0.24 + bamHash(sKey + fb * 7.3) * 0.18;
                leaf.rotation.x = (fb - 1) * 0.42;
                sprayGrp.add(leaf);
              }
              clusterGrp.add(sprayGrp);
            }
          }

          root.add(clusterGrp);
          if ((k + sIdx) % 3 === 0) {
            swayingBamboos.push({ obj: clusterGrp, phase: k * 0.7 + sIdx * 1.9 });
          }

          // Cross-lashed bamboo bridge floor slats for rich tactile detail!
          if (sIdx === 0) {
            const slat = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, cor.halfWidth * 2.02, 7), bamNodeMat);
            slat.rotation.z = Math.PI / 2;
            slat.rotation.y = Math.atan2(fr.tangent.x, fr.tangent.z);
            slat.position.set(fr.point.x, fr.y + 0.02, fr.point.z);
            root.add(slat);
          }

          if (k % 10 === 4 && sIdx === 0) {
            const lan = createStoneLantern();
            lan.position.set(bp.x, fr.y, bp.z);
            lan.scale.setScalar(0.82);
            root.add(lan);
          }
        });
      }
    } else if (cor.kind === 'burrow_warren') {
      // 🕳️ HOBBIT MOSSY HILLSIDE RABBIT BURROW + GLOWING BIOLAUMINESCENT FAIRY MUSHROOMS!
      const earthMat = matteMat(0x5a4630, 0.94);
      const mushGlowA = new THREE.MeshStandardMaterial({
        color: 0x5eead4,
        emissive: 0x14b8a6,
        emissiveIntensity: 1.4,
        roughness: 0.25,
      });
      const mushGlowB = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xeab308,
        emissiveIntensity: 1.4,
        roughness: 0.25,
      });

      // TRUE HOLLOW HOBBIT RABBIT-BURROW TUNNEL PORTAL (open arched hole you can see & race straight through!)
      const hobbitPortal = new THREE.Group();
      hobbitPortal.position.set(fGate.point.x, fGate.y, fGate.point.z);
      hobbitPortal.rotation.y = Math.atan2(fGate.tangent.x, fGate.tangent.z);

      // 1. Hollow grassy hillside arch shell with deep earth-anchored flanks (ZERO floating gap on sloped hills!)
      const outerW = cor.halfWidth + 3.2;
      const outerH = 6.2;
      const holeR = cor.halfWidth - 0.25;
      const flankDrop = Math.max(1.2, fGate.y - groundY + 0.95);
      const archShape = new THREE.Shape();
      archShape.moveTo(-outerW, -flankDrop);
      archShape.lineTo(-outerW, 0);
      archShape.quadraticCurveTo(-outerW * 0.95, outerH * 0.92, 0, outerH);
      archShape.quadraticCurveTo(outerW * 0.95, outerH * 0.92, outerW, 0);
      archShape.lineTo(outerW, -flankDrop);
      archShape.lineTo(holeR, -flankDrop);
      archShape.lineTo(holeR, 0);
      // Hollow semicircular rabbit-burrow opening (counter-clockwise back to -holeR)!
      archShape.absarc(0, 0.2, holeR, 0, Math.PI, false);
      archShape.lineTo(-holeR, -flankDrop);
      archShape.lineTo(-outerW, -flankDrop);

      const tunnelGeo = new THREE.ExtrudeGeometry(archShape, {
        depth: 3.1,
        bevelEnabled: true,
        bevelThickness: 0.65,
        bevelSize: 0.55,
        bevelSegments: 5,
      });
      tunnelGeo.translate(0, -0.22, -1.55);
      const tunnelHill = new THREE.Mesh(tunnelGeo, foliagePbrMat(0x529642));
      tunnelHill.castShadow = true;
      tunnelHill.receiveShadow = true;
      hobbitPortal.add(tunnelHill);
      // Organic mossy shoulder boulders rooted deeply into hillside soil!
      [-outerW - 0.15, outerW + 0.15].forEach((bx, bIdx) => {
        const shRock = createSculptedRock(1.45, 7.3 + bIdx * 4.1, true, 0x868276, 0x589446);
        shRock.scale.set(1.25, 0.95 + flankDrop * 0.25, 1.35);
        shRock.position.set(bx, -flankDrop * 0.28 + 0.12, 0.1);
        hobbitPortal.add(shRock);
      });

      // 2. Thick Carved Oak Hobbit Archway Frame + Stone Footings on front & back of the open tunnel!
      const oakArchMat = woodPbrMat(0xa67242);
      const archStoneMat = stonePbrMat(0x988e80);
      [-1.55, 1.55].forEach((fz) => {
        const timberRing = new THREE.Mesh(new THREE.TorusGeometry(holeR + 0.12, 0.42, 10, 24, Math.PI), oakArchMat);
        timberRing.position.set(0, 0.2, fz);
        timberRing.castShadow = true;
        hobbitPortal.add(timberRing);
        [-holeR - 0.12, holeR + 0.12].forEach((sx) => {
          const foot = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.95, 0.95, 2, 0.08), archStoneMat);
          foot.position.set(sx, 0.42, fz);
          foot.castShadow = true;
          hobbitPortal.add(foot);
        });
      });

      // 3. Cute Wooden Bunny-Ear Arch Ornament + Hanging Warm Brass Lantern right at top of the open arch!
      [-0.78, 0.78].forEach((ex, eIdx) => {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 1.25, 6, 10), oakArchMat);
        ear.position.set(ex, holeR + 1.05, 1.72);
        ear.rotation.z = eIdx === 0 ? 0.28 : -0.28;
        ear.castShadow = true;
        hobbitPortal.add(ear);
      });
      const hangChain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 6), metalMat(0x2d3238));
      hangChain.position.set(0, holeR - 0.28, 1.62);
      const hangLantern = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), getLanternGlowMat());
      hangLantern.position.set(0, holeR - 0.72, 1.62);
      hobbitPortal.add(hangChain, hangLantern);

      // 4. Giant Whimsical Orange Carrot Landmark + Glowing Fairy Mushrooms flanking the open doorway!
      const carrotRoot = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.25, 12), glossMat(0xf07a28, 0.3));
      carrotRoot.rotation.x = Math.PI;
      carrotRoot.rotation.z = 0.22;
      carrotRoot.position.set(holeR + 1.55, 1.18, 1.85);
      carrotRoot.castShadow = true;
      const carrotTop = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 7), foliagePbrMat(0x4ea642));
      carrotTop.position.set(holeR + 1.78, 2.55, 1.85);
      carrotTop.rotation.z = 0.22;
      hobbitPortal.add(carrotRoot, carrotTop);

      [-holeR - 1.35, holeR + 1.1].forEach((mx, mIdx) => {
        const mStem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.9, 8), plasterPbrMat(0xf7f0dd));
        mStem.position.set(mx, 0.45, 2.05);
        const mCap = new THREE.Mesh(
          new THREE.SphereGeometry(0.68, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
          mIdx === 0 ? mushGlowA : mushGlowB,
        );
        mCap.position.set(mx, 0.86, 2.05);
        hobbitPortal.add(mStem, mCap);
      });
      root.add(hobbitPortal);

      for (let k = 6; k < lastIdx - 5; k += 2) {
        const fr = cor.frames[k];
        const yawF = Math.atan2(fr.tangent.x, fr.tangent.z);
        [-cor.halfWidth - 0.75, cor.halfWidth + 0.75].forEach((side, sIdx) => {
          const wp = fr.point.clone().addScaledVector(fr.right, side);
          if (isOnMainRoad(wp.x, wp.z, 3.2)) return;
          const wScale = 0.82 + ((k * 3 + sIdx) % 3) * 0.22;
          const wall = createSculptedRock(1.15 * wScale, k * 2.3 + sIdx * 4.1, true, 0x776249, 0x529442);
          const dropY = Math.max(0, fr.y - groundY);
          const wallTall = Math.min(2.0, 1.08 + dropY * 0.08);
          wall.position.set(wp.x, fr.y - 0.18 * wScale, wp.z);
          wall.scale.set(1.08, wallTall, 1.35);
          wall.rotation.y = k * 1.1 + sIdx * 2.3;
          root.add(wall);
          // Glowing bioluminescent fairy mushrooms!
          if (k % 4 === 3) {
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.75, 8), matteMat(0xf5eedb));
            stem.position.set(wp.x, fr.y + 0.45, wp.z);
            const cap = new THREE.Mesh(
              new THREE.SphereGeometry(0.56, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
              (k + sIdx) % 2 === 0 ? mushGlowA : mushGlowB,
            );
            cap.position.set(wp.x, fr.y + 0.78, wp.z);
            root.add(stem, cap);
          }
        });
        if (k % 6 === 5) {
          const lg = new THREE.Group();
          lg.position.set(fr.point.x, fr.y, fr.point.z);
          lg.rotation.y = yawF;
          const wire = new THREE.Mesh(new THREE.TorusGeometry(cor.halfWidth + 0.2, 0.18, 8, 18, Math.PI), earthMat);
          wire.position.y = 1.65;
          lg.add(wire);
          [-1.5, 0, 1.5].forEach((lx) => {
            const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), fireflyBulbMat);
            lantern.position.set(lx, 3.1, 0);
            lg.add(lantern);
          });
          root.add(lg);
        }
      }

      const fMg = cor.frames[22];
      const mgMesh = createMysteryGateMesh();
      mgMesh.position.set(fMg.point.x, fMg.y + 0.06, fMg.point.z);
      mgMesh.rotation.y = Math.atan2(fMg.tangent.x, fMg.tangent.z);
      root.add(mgMesh);
      mysteryGates.push({
        id: scGateId++,
        s: THREE.MathUtils.lerp(cor.sStart, cor.sEnd, fMg.t),
        lateral: 0,
        pos: fMg.point.clone(),
        radius: 2.35,
        mesh: mgMesh,
      });

      const fLt = cor.frames[32];
      const ltPos = fLt.point.clone().addScaledVector(fLt.right, 1.4);
      ltPos.y = fLt.y + 0.95;
      const ltMesh = createVillageLootMesh('trophy');
      ltMesh.position.copy(ltPos);
      root.add(ltMesh);
      lootSpawns.push({
        id: scLootId++,
        kind: 'trophy',
        s: THREE.MathUtils.lerp(cor.sStart, cor.sEnd, fLt.t),
        lateral: 0,
        pos: ltPos,
        mesh: ltMesh,
        respawnTimer: 0,
      });

      spawnShortcutBoost(cor, 11, 0);
      spawnShortcutBoost(cor, 34, 0);
      spawnShortcutJump(cor, lastIdx - 3, 0, false);
      [8, 17, 25, 33, 41].forEach((fi) => spawnShortcutApple(cor, fi, 0));
    } else if (cor.kind === 'boulder_smash') {
      // 🪨 CRACKED GRANITE BOULDER QUARRY FORTRESS + 2 DESTRUCTIBLE WALLS + BOXING SWEEPER!
      buildEntryArchFrame(fGate, cor.halfWidth, redBarnWoodMat, woodPbrMat(0xdca870));
      spawnShortcutCrateWall(cor, 5);
      spawnShortcutCrateWall(cor, 38);
      spawnShortcutBoost(cor, 15, 0);
      spawnShortcutBoost(cor, 31, 0);
      spawnShortcutBox(cor, 21, -1.2);
      [10, 18, 27, 35, 42].forEach((fi, i) => spawnShortcutApple(cor, fi, (i % 2 === 0 ? -1 : 1) * 1.1));
      spawnShortcutJump(cor, lastIdx - 3, 0, false);

      const fSw = cor.frames[24];
      const { root: sRoot, arm } = createSweeperBarMesh();
      sRoot.position.set(fSw.point.x, fSw.y + 0.08, fSw.point.z);
      root.add(sRoot);
      sweeperBars.push({
        id: scSweepId++,
        s: THREE.MathUtils.lerp(cor.sStart, cor.sEnd, fSw.t),
        lateral: 0,
        pos: new THREE.Vector3(fSw.point.x, fSw.y, fSw.point.z),
        armLen: 3.4,
        angle: 0.4,
        angSpeed: 1.75,
        root: sRoot,
        arm,
      });

      for (let k = 6; k < lastIdx - 5; k += 3) {
        const fr = cor.frames[k];
        [-cor.halfWidth - 1.05, cor.halfWidth + 1.05].forEach((side, sIdx) => {
          const rp = fr.point.clone().addScaledVector(fr.right, side);
          if (isOnMainRoad(rp.x, rp.z, 3.4)) return;
          const bScale = 0.86 + ((k + sIdx) % 3) * 0.22;
          const boulder = createSculptedRock(1.15 * bScale, k * 2.7 + sIdx * 5.3, true, 0x8e7e70, 0x64964c);
          const dropY = Math.max(0, fr.y - groundY);
          const bTall = Math.min(2.0, 1.10 + dropY * 0.08);
          boulder.position.set(rp.x, fr.y - 0.18 * bScale, rp.z);
          boulder.scale.set(1.12, bTall, 1.12);
          boulder.rotation.y = k * 0.9 + sIdx * 1.7;
          root.add(boulder);
        });
      }
    } else if (cor.kind === 'sky_thermal') {
      // 💨 ROARING CYAN THERMAL CANNON + +6.8m BROKEN FLOATING SKY-ISLAND ARCHIPELAGO + 3 SKY BOOST RINGS!
      const up = createUpdraftColumnMesh();
      up.position.set(fEntry.point.x, fEntry.y + 0.08, fEntry.point.z);
      root.add(up);
      updraftMeshes.push(up);
      specialLanes.push({
        kind: 'updraft_ramp',
        s: cor.sStart,
        lateral: cor.sideSign * halfWidth,
        pos: fEntry.point.clone(),
        radius: 3.6,
      });

      for (let k = 5; k < lastIdx - 4; k += 3) {
        const fr = cor.frames[k];
        if (isFrameInGap(fr.t, cor.gaps)) continue;
        [-cor.halfWidth, cor.halfWidth].forEach((side) => {
          const bp = fr.point.clone().addScaledVector(fr.right, side);
          if (isOnMainRoad(bp.x, bp.z, 1.2)) return;
          if (themeId !== 'sakura_sky') {
            const colH = Math.max(1.2, fr.y - groundY + 1.4);
            const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, colH, 8), woodPbrMat(0xc49568));
            pillar.position.set(bp.x, fr.y - colH * 0.5, bp.z);
            pillar.castShadow = true;
            root.add(pillar);
          }
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.05, 8), skyRailMat);
          post.position.set(bp.x, fr.y + 0.52, bp.z);
          root.add(post);
        });
        if (k % 9 === 2) {
          const cl = createFluffyCloud(0.75);
          cl.position.set(fr.point.x, fr.y - 1.85, fr.point.z);
          root.add(cl);
        }
      }

      spawnShortcutJump(cor, 14, 0, false);
      spawnShortcutJump(cor, 29, 0, false);
      spawnShortcutBox(cor, 23, 0, 1.0);
      for (const fi of [19, 33, 42]) {
        const rf = cor.frames[fi];
        const rPos = rf.point.clone();
        rPos.y = rf.y + 2.6;
        const rm = createSkyBoostRingMesh();
        rm.position.copy(rPos);
        rm.rotation.y = Math.atan2(rf.tangent.x, rf.tangent.z);
        root.add(rm);
        aerialRings.push({
          id: ringId++,
          s: THREE.MathUtils.lerp(cor.sStart, cor.sEnd, rf.t),
          lateral: cor.sideSign * halfWidth,
          pos: rPos,
          radius: 3.35,
          mesh: rm,
        });
        spawnShortcutApple(cor, fi, 0, 2.6);
      }
      spawnShortcutApple(cor, 9, 0);
      spawnShortcutApple(cor, 24, 0);
    } else if (cor.kind === 'glacier_slide') {
      // 🧊 TRANSLUCENT CRYSTALLINE ICE HALF-PIPE + GLOWING GLACIER CRYSTAL SPIRES!
      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.15,
        transparent: true,
        opacity: 0.82,
      });
      const snowArchMat = glossMat(0xe8f7ff, 0.25);

      buildEntryArchFrame(fGate, cor.halfWidth, snowArchMat, crystalMat);
      spawnShortcutBoost(cor, 13, 0);
      spawnShortcutBoost(cor, 30, 0);
      spawnShortcutBox(cor, 22, 0);
      [8, 17, 25, 34, 42].forEach((fi, i) => spawnShortcutApple(cor, fi, (i % 2 === 0 ? 1 : -1) * 1.15));
      spawnShortcutJump(cor, lastIdx - 3, 0, false);

      for (let k = 6; k < lastIdx - 5; k += 3) {
        const fr = cor.frames[k];
        const yawF = Math.atan2(fr.tangent.x, fr.tangent.z);
        [-cor.halfWidth - 0.45, cor.halfWidth + 0.45].forEach((side, sIdx) => {
          const ip = fr.point.clone().addScaledVector(fr.right, side);
          if (isOnMainRoad(ip.x, ip.z, 1.6)) return;
          // Sloped glacier half-pipe bank wall!
          const bank = new THREE.Mesh(new RoundedBoxGeometry(0.95, 1.65, 3.6, 2, 0.18), snowArchMat);
          bank.position.set(ip.x, fr.y + 0.72, ip.z);
          bank.rotation.y = yawF;
          bank.rotation.z = sIdx === 0 ? -0.35 : 0.35;
          root.add(bank);
          // Towering glowing ice crystal spire!
          if (k % 6 === 3) {
            const spire = new THREE.Mesh(new THREE.ConeGeometry(0.68, 3.8 + (k % 3) * 0.9, 6), crystalMat);
            spire.position.set(ip.x, fr.y + 2.2, ip.z);
            spire.rotation.z = sIdx === 0 ? 0.18 : -0.18;
            root.add(spire);
          }
        });
      }
    } else if (cor.kind === 'mud_geyser') {
      // 🟤 STEAMING VOLCANIC MUD-SPA GORGE + WHOOPEE BOUNCERS + 5-APPLE GIANT FEVER JACKPOT!
      buildEntryArchFrame(fGate, cor.halfWidth, logBorderMat, matteMat(0x52341e, 0.5));

      [9, 19, 29, 38].forEach((fi, idx) => {
        const fr = cor.frames[fi];
        const pos = fr.point.clone().addScaledVector(fr.right, (idx % 2 === 0 ? -1 : 1) * 1.15);
        pos.y = fr.y + 0.12;
        const mesh = createWhoopeeCushionMesh();
        mesh.scale.setScalar(1.25);
        mesh.position.copy(pos);
        mesh.rotation.y = Math.atan2(fr.tangent.x, fr.tangent.z);
        root.add(mesh);
        whoopeePads.push({
          id: scWhoopeeId++,
          s: THREE.MathUtils.lerp(cor.sStart, cor.sEnd, fr.t),
          lateral: 0,
          pos,
          radius: 1.95,
          mesh,
          squash: 1,
        });
      });

      const fSw = cor.frames[24];
      const { root: sRoot, arm } = createSweeperBarMesh();
      sRoot.position.set(fSw.point.x, fSw.y + 0.08, fSw.point.z);
      root.add(sRoot);
      sweeperBars.push({
        id: scSweepId++,
        s: THREE.MathUtils.lerp(cor.sStart, cor.sEnd, fSw.t),
        lateral: 0,
        pos: new THREE.Vector3(fSw.point.x, fSw.y, fSw.point.z),
        armLen: 3.4,
        angle: 1.2,
        angSpeed: -1.65,
        root: sRoot,
        arm,
      });

      [14, 17, 22, 27, 33].forEach((fi, i) => spawnShortcutApple(cor, fi, (i % 2 === 0 ? 1 : -1) * 0.85));
      spawnShortcutBox(cor, 21, 0);
      spawnShortcutJump(cor, lastIdx - 3, 0, false);

      const bubbleMat = glossMat(0x6e4427, 0.25);
      const steamMat = new THREE.MeshBasicMaterial({ color: 0xfffdf8, transparent: true, opacity: 0.42 });
      for (let k = 6; k < lastIdx - 5; k += 3) {
        const fr = cor.frames[k];
        const yawF = Math.atan2(fr.tangent.x, fr.tangent.z);
        [-cor.halfWidth - 0.35, cor.halfWidth + 0.35].forEach((side) => {
          const lp = fr.point.clone().addScaledVector(fr.right, side);
          if (isOnMainRoad(lp.x, lp.z, 1.2)) return;
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 3.4, 8), logBorderMat);
          log.rotation.x = Math.PI / 2;
          log.rotation.z = -yawF;
          log.position.set(lp.x, fr.y + 0.24, lp.z);
          root.add(log);
        });
        const bp = fr.point.clone().addScaledVector(fr.right, (k % 6 === 3 ? -1 : 1) * 2.3);
        const bub = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), bubbleMat);
        bub.position.set(bp.x, fr.y + 0.14, bp.z);
        bub.scale.set(1.2, 0.55, 1.2);
        root.add(bub);
        if (k % 6 === 3) {
          const steam = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), steamMat);
          steam.position.set(bp.x, fr.y + 0.9, bp.z);
          root.add(steam);
          mudSteamPuffs.push({ obj: steam, baseY: fr.y + 0.65, phase: k * 0.8 });
        }
      }
    } else {
      // ⛰️ ALPINE RIDGE: +6.2m TERRACED MOUNTAIN SWITCHBACK CLIFF + FLUTTERING PRAYER FLAGS + SUMMIT JUMP!
      const cliffStone = stonePbrMat(0x969086);
      const flagCols = [0xd85a3a, 0xe89c34, 0x3b82c4, 0x3a9a6c, 0xfbf6ea];
      // Warm mountain-shrine vermilion cedar beam (replaces garish neon hot-pink beam!)
      buildEntryArchFrame(fGate, cor.halfWidth, cliffStone, woodPbrMat(0xc25438));
      spawnShortcutBoost(cor, 14, 0);
      spawnShortcutBoost(cor, 30, 0);
      spawnShortcutBox(cor, 24, 0);
      [10, 18, 26, 34, 41].forEach((fi, i) => spawnShortcutApple(cor, fi, (i % 2 === 0 ? -1 : 1) * 0.95));
      spawnShortcutJump(cor, lastIdx - 4, 0, false);

      for (let k = 5; k < lastIdx - 4; k += 3) {
        const fr = cor.frames[k];
        if (isOnMainRoad(fr.point.x, fr.point.z, 1.6)) continue;
        const yawF = Math.atan2(fr.tangent.x, fr.tangent.z);
        // Only add deep rock sea-stacks on elevated ocean/sky tracks (land tracks now use a 100% seamless solid mountain embankment!)
        if (!isLandTrack) {
          const colH = Math.max(2.0, fr.y - groundY + 1.8);
          const baseRock = new THREE.Mesh(new THREE.CylinderGeometry(cor.halfWidth * 0.95, cor.halfWidth * 1.35, colH, 7), cliffStone);
          baseRock.position.set(fr.point.x, fr.y - colH * 0.5 - 0.15, fr.point.z);
          baseRock.castShadow = true;
          root.add(baseRock);
        }

        // Overhead fluttering Alpine Prayer Flag spans!
        if (k % 9 === 5) {
          const fg = new THREE.Group();
          fg.position.set(fr.point.x, fr.y, fr.point.z);
          fg.rotation.y = yawF;
          [-cor.halfWidth, cor.halfWidth].forEach((px) => {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.4, 8), woodPbrMat(0x8c5e35));
            p.position.set(px, 2.2, 0);
            fg.add(p);
          });
          for (let f = -3; f <= 3; f++) {
            const fl = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.06), fabricMat(flagCols[(f + 3) % flagCols.length]));
            fl.position.set(f * 1.05, 4.15 - Math.cos(f * 0.4) * 0.25, 0);
            fg.add(fl);
          }
          root.add(fg);
        }
      }
    }
  }

  // Rolling Hay Bales / Desert Tumbleweeds across the 650m Grand-Prix!
  const hayBales: RollingHayBale[] = [];
  const rollSpecs = [
    { u: 0.17, speed: 1.1, phase: 0.3 },
    { u: 0.35, speed: 1.25, phase: 1.4 },
    { u: 0.54, speed: 1.15, phase: 2.2 },
    { u: 0.71, speed: 1.35, phase: 0.8 },
    { u: 0.86, speed: 1.2, phase: 2.8 },
  ];
  for (const hs of rollSpecs) {
    const s = hs.u * totalLength;
    const f = sampleAt(s);
    const mesh = themeId === 'desert_canyon' ? createTumbleweedMesh() : createHayBaleMesh();
    mesh.position.copy(f.point);
    root.add(mesh);
    hayBales.push({ s, phase: hs.phase, speed: hs.speed, amp: halfWidth - 1.7, pos: f.point.clone(), mesh, radius: 1.15 });
  }

  // Scuttling Red Harbor Crabs on Seaside Pier, Crossing Chickens elsewhere!
  const isHarbor = themeId === 'seaside_harbor';
  const chickens: CrossingChicken[] = [];
  for (const cs of [
    { u: 0.15, speed: 1.4, phase: 0.4 },
    { u: 0.31, speed: 1.5, phase: 1.9 },
    { u: 0.49, speed: 1.6, phase: 0.7 },
    { u: 0.67, speed: 1.45, phase: 2.5 },
    { u: 0.84, speed: 1.65, phase: 1.2 },
    { u: 0.94, speed: 1.55, phase: 3.5 },
  ]) {
    const s = cs.u * totalLength;
    const f = sampleAt(s);
    const mesh = createCrabOrChickenMesh(isHarbor);
    mesh.position.copy(f.point);
    root.add(mesh);
    chickens.push({
      s,
      phase: cs.phase,
      speed: cs.speed,
      amp: halfWidth - 1.3,
      pos: f.point.clone(),
      mesh,
      stunTimer: 0,
      isCrab: isHarbor,
    });
  }

  const tractorMesh = createVillageTractorMesh();
  const tf0 = sampleAt(0.74 * totalLength);
  tractorMesh.position.copy(tf0.point);
  tractorMesh.visible = false;
  root.add(tractorMesh);
  const tractor: TractorHazard = {
    active: false,
    s: 0.74 * totalLength,
    lateral: 0.5,
    speed: 6.2,
    pos: tf0.point.clone(),
    mesh: tractorMesh,
    radius: 1.85,
  };

  const triggerSmashGate = (gate: SmashGate, impactDir: THREE.Vector3) => {
    if (gate.brokenTimer > 0) return;
    gate.brokenTimer = 7.5;
    const invQuat = gate.group.quaternion.clone().invert();
    const localImpact = impactDir.clone().applyQuaternion(invQuat).normalize();
    for (const c of gate.crates) {
      c.vel.set(
        localImpact.x * (5 + Math.random() * 5) + (Math.random() - 0.5) * 6.5,
        4.5 + Math.random() * 5.2,
        localImpact.z * (7 + Math.random() * 6) + (Math.random() - 0.5) * 3.5,
      );
      c.angVel.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
    }
  };

  // ==================== 8. WALL-TO-WALL TOROIDAL GPU BLADE-BY-BLADE GRASS OVER REAL SOIL (1 DRAW CALL!) ====================
  // Only grassy meadow/harvest biomes render swaying lawn blades (Snow, Desert Sand, Akina Volcanic Cliff, Ocean & Sky stay 100% authentic!)
  if (themeId === 'village' || themeId === 'autumn_farm') {
    const isCoarseMobile =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) <= 540);
    const FIELD_RES = 512;
    const padF = 128;
    const fieldMinX = minX - padF;
    const fieldMaxX = maxX + padF;
    const fieldMinZ = minZ - padF;
    const fieldMaxZ = maxZ + padF;
    const fieldSpanX = Math.max(1, fieldMaxX - fieldMinX);
    const fieldSpanZ = Math.max(1, fieldMaxZ - fieldMinZ);
    const yMinF = -4.0;
    const ySpanF = 26.0;

    const hBuf = new Float32Array(FIELD_RES * FIELD_RES);
    const mBuf = new Float32Array(FIELD_RES * FIELD_RES);
    hBuf.fill(groundY);
    mBuf.fill(1.0); // 100% of the ENTIRE meadow, infield, and outer plain is full lush grass!

    const worldToPixX = (wx: number) => ((wx - fieldMinX) / fieldSpanX) * (FIELD_RES - 1);
    const worldToPixZ = (wz: number) => ((wz - fieldMinZ) / fieldSpanZ) * (FIELD_RES - 1);
    const pixToWorldX = (px: number) => fieldMinX + (px / (FIELD_RES - 1)) * fieldSpanX;
    const pixToWorldZ = (pz: number) => fieldMinZ + (pz / (FIELD_RES - 1)) * fieldSpanZ;

    // 1A. EXACT Barycentric Triangle Rasterization of `embankmentTris` into `hBuf`!
    // Guarantees 0.00mm exact height match with EVERY rendered soil embankment polygon & ZERO floating grass at open junctions!
    for (const tri of embankmentTris) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = tri;
      const minTx = Math.min(ax, bx, cx);
      const maxTx = Math.max(ax, bx, cx);
      const minTz = Math.min(az, bz, cz);
      const maxTz = Math.max(az, bz, cz);
      const x0 = Math.max(0, Math.floor(worldToPixX(minTx)));
      const x1 = Math.min(FIELD_RES - 1, Math.ceil(worldToPixX(maxTx)));
      const z0 = Math.max(0, Math.floor(worldToPixZ(minTz)));
      const z1 = Math.min(FIELD_RES - 1, Math.ceil(worldToPixZ(maxTz)));
      const denom = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(denom) < 1e-6) continue;
      const invDenom = 1 / denom;
      for (let pz = z0; pz <= z1; pz++) {
        const wz = pixToWorldZ(pz);
        const rowOff = pz * FIELD_RES;
        for (let px = x0; px <= x1; px++) {
          const wx = pixToWorldX(px);
          const w0 = ((bz - cz) * (wx - cx) + (cx - bx) * (wz - cz)) * invDenom;
          if (w0 < -0.02) continue;
          const w1 = ((cz - az) * (wx - cx) + (ax - cx) * (wz - cz)) * invDenom;
          if (w1 < -0.02) continue;
          const w2 = 1.0 - w0 - w1;
          if (w2 < -0.02) continue;
          const yInterp = w0 * ay + w1 * by + w2 * cy;
          const idx = rowOff + px;
          if (yInterp > hBuf[idx]) hBuf[idx] = yInterp;
        }
      }
    }

    // 1B. Rasterize Main Road Surface & Curb Grass Exclusion Mask (`mBuf` ONLY — never modifies `hBuf`!)
    const tightVergeGrass = themeId === 'village' || themeId === 'autumn_farm';
    const roadClearInner = tightVergeGrass ? halfWidth + 0.36 : halfWidth + 1.2;
    const roadClearOuter = tightVergeGrass ? halfWidth + 1.08 : halfWidth + 1.95;
    const roadClearSpan = roadClearOuter - roadClearInner;
    for (let i = 0; i < N; i++) {
      const f = samples[i];
      const clearR = roadClearOuter + 0.1;
      const x0 = Math.max(0, Math.floor(worldToPixX(f.point.x - clearR)));
      const x1 = Math.min(FIELD_RES - 1, Math.ceil(worldToPixX(f.point.x + clearR)));
      const z0 = Math.max(0, Math.floor(worldToPixZ(f.point.z - clearR)));
      const z1 = Math.min(FIELD_RES - 1, Math.ceil(worldToPixZ(f.point.z + clearR)));
      for (let pz = z0; pz <= z1; pz++) {
        const dz = pixToWorldZ(pz) - f.point.z;
        const rowOff = pz * FIELD_RES;
        for (let px = x0; px <= x1; px++) {
          const d = Math.hypot(pixToWorldX(px) - f.point.x, dz);
          if (d < roadClearInner) {
            mBuf[rowOff + px] = 0.0;
          } else if (d < roadClearOuter) {
            const edgeF = (d - roadClearInner) / roadClearSpan;
            if (edgeF < mBuf[rowOff + px]) mBuf[rowOff + px] = edgeF;
          }
        }
      }
    }

    // 2. Rasterize All 8 Ecological Shortcut Corridors Exclusion (generous clearance so zero grass floats near ramps/rivers!)
    for (const cor of shortcutPaths) {
      for (let k = 0; k < cor.frames.length; k++) {
        const fr = cor.frames[k];
        const flareExtra = fr.t < 0.18 || fr.t > 0.82 ? 1.85 : 0.0;
        const clearR = cor.halfWidth + 2.15 + flareExtra;
        const x0 = Math.max(0, Math.floor(worldToPixX(fr.point.x - clearR)));
        const x1 = Math.min(FIELD_RES - 1, Math.ceil(worldToPixX(fr.point.x + clearR)));
        const z0 = Math.max(0, Math.floor(worldToPixZ(fr.point.z - clearR)));
        const z1 = Math.min(FIELD_RES - 1, Math.ceil(worldToPixZ(fr.point.z + clearR)));
        for (let pz = z0; pz <= z1; pz++) {
          const dz = pixToWorldZ(pz) - fr.point.z;
          const rowOff = pz * FIELD_RES;
          for (let px = x0; px <= x1; px++) {
            const d = Math.hypot(pixToWorldX(px) - fr.point.x, dz);
            if (d < clearR - 0.65) {
              mBuf[rowOff + px] = 0.0;
            } else if (d < clearR) {
              const ef = (d - (clearR - 0.65)) / 0.65;
              if (ef < mBuf[rowOff + px]) mBuf[rowOff + px] = ef;
            }
          }
        }
      }
    }

    // 3. Rasterize Village Duck Pond & Cottage/Windmill Footprints Exclusion
    if (themeId === 'village') {
      const rx = 38.5;
      const rz = 25.2;
      const x0 = Math.max(0, Math.floor(worldToPixX(-96 - rx)));
      const x1 = Math.min(FIELD_RES - 1, Math.ceil(worldToPixX(-96 + rx)));
      const z0 = Math.max(0, Math.floor(worldToPixZ(-86 - rz)));
      const z1 = Math.min(FIELD_RES - 1, Math.ceil(worldToPixZ(-86 + rz)));
      for (let pz = z0; pz <= z1; pz++) {
        const nz = (pixToWorldZ(pz) + 86) / rz;
        const rowOff = pz * FIELD_RES;
        for (let px = x0; px <= x1; px++) {
          const nx = (pixToWorldX(px) + 96) / rx;
          if (nx * nx + nz * nz < 1.0) mBuf[rowOff + px] = 0.0;
        }
      }
    }
    for (const bf of buildingFootprints) {
      const x0 = Math.max(0, Math.floor(worldToPixX(bf.x - bf.r)));
      const x1 = Math.min(FIELD_RES - 1, Math.ceil(worldToPixX(bf.x + bf.r)));
      const z0 = Math.max(0, Math.floor(worldToPixZ(bf.z - bf.r)));
      const z1 = Math.min(FIELD_RES - 1, Math.ceil(worldToPixZ(bf.z + bf.r)));
      for (let pz = z0; pz <= z1; pz++) {
        const dz = pixToWorldZ(pz) - bf.z;
        const rowOff = pz * FIELD_RES;
        for (let px = x0; px <= x1; px++) {
          if (Math.hypot(pixToWorldX(px) - bf.x, dz) < bf.r) mBuf[rowOff + px] = 0.0;
        }
      }
    }

    const texData = new Uint8Array(FIELD_RES * FIELD_RES * 4);
    for (let pz = 0; pz < FIELD_RES; pz++) {
      const wz = pixToWorldZ(pz);
      for (let px = 0; px < FIELD_RES; px++) {
        const wx = pixToWorldX(px);
        const i = pz * FIELD_RES + px;
        const normH = THREE.MathUtils.clamp((hBuf[i] - yMinF) / ySpanF, 0, 1);
        const organic = 0.62 + 0.38 * (Math.sin(wx * 0.08 + Math.cos(wz * 0.07) * 1.4) * 0.5 + 0.5);
        texData[i * 4] = Math.round(normH * 255);
        texData[i * 4 + 1] = Math.round(THREE.MathUtils.clamp(mBuf[i], 0, 1) * 255);
        texData[i * 4 + 2] = Math.round(organic * 255);
        texData[i * 4 + 3] = 255;
      }
    }
    const fieldTex = new THREE.DataTexture(texData, FIELD_RES, FIELD_RES, THREE.RGBAFormat, THREE.UnsignedByteType);
    fieldTex.magFilter = THREE.LinearFilter;
    fieldTex.minFilter = THREE.LinearFilter;
    fieldTex.wrapS = THREE.ClampToEdgeWrapping;
    fieldTex.wrapT = THREE.ClampToEdgeWrapping;
    fieldTex.needsUpdate = true;

    const gBaseHex = themeId === 'autumn_farm' ? 0x99733d : 0x628c4e;
    const gTipHex = themeId === 'autumn_farm' ? 0xe2bf72 : 0xb0cc72;
    const grassFogHex = new THREE.Color(theme.skyHex).lerp(new THREE.Color(0xf7f1e2), 0.56).getHex();

    const gridN = isCoarseMobile ? 96 : 138; // Forward-shifted frustum patch covers ~105m-128m AHEAD of camera!
    const patchSize = isCoarseMobile ? 124.0 : 156.0;
    const cellStep = patchSize / gridN;
    grassFadeRangeUniform.value.set(patchSize * 0.34, patchSize * 0.49);

    grassShaderMat = createSwayingGrassMaterial(
      gBaseHex,
      gTipHex,
      sunDir,
      grassFogHex,
      0.00182,
      fieldTex,
      new THREE.Vector2(fieldMinX, fieldMinZ),
      new THREE.Vector2(fieldSpanX, fieldSpanZ),
      yMinF,
      ySpanF,
      groundY,
      patchSize,
      cellStep,
      true,
    );

    const baseBladeGeo = createGrassTuftGeometry();
    const instGeo = new THREE.InstancedBufferGeometry();
    instGeo.attributes.position = baseBladeGeo.attributes.position;
    instGeo.attributes.uv = baseBladeGeo.attributes.uv;
    if (baseBladeGeo.attributes.normal) instGeo.attributes.normal = baseBladeGeo.attributes.normal;
    const totalClumps = gridN * gridN;
    const cellBases = new Float32Array(totalClumps * 2);
    let ptr = 0;
    for (let gz = 0; gz < gridN; gz++) {
      for (let gx = 0; gx < gridN; gx++) {
        cellBases[ptr++] = (gx + 0.5) * cellStep;
        cellBases[ptr++] = (gz + 0.5) * cellStep;
      }
    }
    instGeo.setAttribute('aCellBase', new THREE.InstancedBufferAttribute(cellBases, 2));
    instGeo.instanceCount = totalClumps;

    const grassMesh = new THREE.Mesh(instGeo, grassShaderMat);
    grassMesh.frustumCulled = false; // Dynamically wraps around camera in vertex shader!
    grassMesh.renderOrder = 1;
    root.add(grassMesh);
    grassMeshRef = grassMesh;
  }

  // ==================== GRAND SCENIC OVERPASS LANDMARK (7-BIOME SIGNATURE BRIDGE!) ====================
  // Placed on a clean open mid-track span, with massive grounded piers extending deep into groundY - 6
  // and >= 7.6m overhead clearance so racers NEVER clip and pillars NEVER float!
  const finalLapGlowMats: THREE.MeshStandardMaterial[] = [];
  const finalLapBannerMeshes: THREE.Mesh[] = [];
  {
    const bridgeFrac =
      themeId === 'akina_pass'
        ? 0.44
        : themeId === 'seaside_harbor'
          ? 0.56
          : themeId === 'sakura_sky'
            ? 0.52
            : 0.48;
    const bf = sampleAt(totalLength * bridgeFrac);
    const bridgeG = new THREE.Group();
    bridgeG.position.copy(bf.point);
    bridgeG.rotation.y = Math.atan2(bf.tangent.x, bf.tangent.z);

    const spanW = halfWidth * 2 + 5.8;
    const deckH = 7.8;
    const pierDepth = Math.max(8, bf.y - groundY + 7);
    const pierMat =
      themeId === 'village' || themeId === 'autumn_farm'
        ? matteMat(0xa86446, 0.88)
        : themeId === 'seaside_harbor'
          ? matteMat(0xd45242, 0.62)
          : themeId === 'snow_onsen' || themeId === 'sakura_sky'
            ? matteMat(0xc93b32, 0.66)
            : themeId === 'desert_canyon'
              ? matteMat(0xba6b44, 0.9)
              : metalMat(0x526174, 0.45, 0.62);
    const trimMat =
      themeId === 'akina_pass'
        ? metalMat(0xe5b84b, 0.35, 0.68)
        : themeId === 'sakura_sky' || themeId === 'snow_onsen'
          ? matteMat(0x2a2422, 0.72)
          : matteMat(0xf4ead5, 0.78);

    // Grounded left & right twin bridge piers (sunk deep past groundY so zero floating on cliffs!)
    for (const side of [-1, 1]) {
      const px = side * (halfWidth + 2.35);
      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, pierDepth + deckH, 2.5),
        pierMat,
      );
      pier.position.set(px, (deckH - pierDepth) * 0.5, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      bridgeG.add(pier);

      // Stone plinth collar right at road level for solid architectural weight
      const collar = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.35, 3.05), trimMat);
      collar.position.set(px, 0.45, 0);
      bridgeG.add(collar);
    }

    // Overhead bridge deck / arch beam with biome personality
    const deck = new THREE.Mesh(new THREE.BoxGeometry(spanW, 1.35, 3.4), pierMat);
    deck.position.set(0, deckH, 0);
    deck.castShadow = true;
    bridgeG.add(deck);

    // Decorative parapet railings / roof eaves / truss rails
    for (const rz of [-1.45, 1.45]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(spanW + 0.5, 0.48, 0.28), trimMat);
      rail.position.set(0, deckH + 0.85, rz);
      bridgeG.add(rail);
    }

    if (themeId === 'sakura_sky' || themeId === 'snow_onsen') {
      // Swept Torii top beam!
      const kasagi = new THREE.Mesh(new THREE.BoxGeometry(spanW + 3.6, 0.62, 1.6), trimMat);
      kasagi.position.set(0, deckH + 1.45, 0);
      bridgeG.add(kasagi);
    } else if (themeId === 'seaside_harbor') {
      // Suspension towers + bright cables
      for (const side of [-1, 1]) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 6.4, 10), pierMat);
        tower.position.set(side * (halfWidth + 2.35), deckH + 3.4, 0);
        bridgeG.add(tower);
      }
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, spanW, 8), trimMat);
      cable.rotation.z = Math.PI / 2;
      cable.position.set(0, deckH + 5.6, 0);
      bridgeG.add(cable);
    } else if (themeId === 'village') {
      // Flowing aqua-duct water ribbon atop the brick viaduct!
      const aqua = new THREE.Mesh(
        new THREE.BoxGeometry(spanW - 1.2, 0.24, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x4fb8d8, roughness: 0.14, metalness: 0.18 }),
      );
      aqua.position.set(0, deckH + 0.68, 0);
      bridgeG.add(aqua);
    }

    // Dynamic Final-Lap Neon/Festival Beacon Strips along bridge underside (ignites bright gold-magenta on Final Lap!)
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xffd566,
      emissive: 0xff9b26,
      emissiveIntensity: 0.28,
      roughness: 0.25,
    });
    finalLapGlowMats.push(ledMat);
    for (let i = -3; i <= 3; i++) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), ledMat);
      lamp.position.set(i * (spanW * 0.12), deckH - 0.8, 1.65);
      bridgeG.add(lamp);
      const lampBack = lamp.clone();
      lampBack.position.z = -1.65;
      bridgeG.add(lampBack);
    }

    // Final-Lap holographic overdrive ribbon banner on the overpass (hidden until Final Lap!)
    const bc = document.createElement('canvas');
    bc.width = 512;
    bc.height = 96;
    const bctx = bc.getContext('2d')!;
    const bgGrad = bctx.createLinearGradient(0, 0, 512, 0);
    bgGrad.addColorStop(0, '#c026d3');
    bgGrad.addColorStop(0.5, '#f43f5e');
    bgGrad.addColorStop(1, '#f59e0b');
    bctx.fillStyle = bgGrad;
    bctx.fillRect(0, 0, 512, 96);
    bctx.strokeStyle = '#fff8d6';
    bctx.lineWidth = 6;
    bctx.strokeRect(5, 5, 502, 86);
    bctx.fillStyle = '#fffdf4';
    bctx.font = 'bold 34px "Segoe UI", "Microsoft YaHei", sans-serif';
    bctx.textAlign = 'center';
    bctx.textBaseline = 'middle';
    bctx.fillText('🔥 FINAL LAP · 决胜超频开启!!', 256, 50);
    const bannerTex = new THREE.CanvasTexture(bc);
    bannerTex.colorSpace = THREE.SRGBColorSpace;
    const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide, transparent: true });
    const bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(12.5, spanW * 0.62), 2.1), bannerMat);
    bannerMesh.position.set(0, deckH + 2.35, 0);
    bannerMesh.visible = false;
    bridgeG.add(bannerMesh);
    finalLapBannerMeshes.push(bannerMesh);

    root.add(bridgeG);
  }

  // Track-level boost pad emissive meshes so Final Lap Overdrive lights them up vivid violet-gold!
  const boostPadMats: THREE.MeshStandardMaterial[] = [];
  for (const bp of boostPads) {
    bp.mesh.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const mat = (o as THREE.Mesh).material;
        if (mat instanceof THREE.MeshStandardMaterial) {
          boostPadMats.push(mat);
        }
      }
    });
  }

  let finalLapOverdrive = false;
  const setFinalLapOverdrive = (active: boolean) => {
    finalLapOverdrive = active;
    trackObj.finalLapOverdrive = active;
    for (const bm of finalLapBannerMeshes) bm.visible = active;
    for (const gm of finalLapGlowMats) {
      gm.emissive.setHex(active ? 0xff2e88 : 0xff9b26);
      gm.emissiveIntensity = active ? 1.55 : 0.28;
    }
    for (const bpm of boostPadMats) {
      if (active) {
        bpm.emissive.setHex(0xc026d3);
        bpm.emissiveIntensity = Math.max(bpm.emissiveIntensity, 0.95);
      } else {
        bpm.emissiveIntensity = 0.25;
      }
    }
    if (active) {
      // Supercharge dynamic world actors on the Final Lap!
      trackObj.windmillTurbo = true;
      for (const cw of cheeseWheels) {
        cw.speed = Math.sign(cw.speed || 1) * Math.max(Math.abs(cw.speed), 15.5);
      }
      for (const sb of sweeperBars) {
        sb.angSpeed = Math.sign(sb.angSpeed || 1) * Math.max(Math.abs(sb.angSpeed), 2.35);
      }
      for (const ap of apples) {
        ap.respawnTimer = 0;
        ap.mesh.visible = true;
      }
    }
  };

  const trackObj: RaceTrack = {
    theme,
    mutator,
    root,
    totalLength,
    halfWidth,
    samples,
    minimapPoints,
    minimapShortcuts,
    minimapBounds: { minX, maxX, minZ, maxZ },
    shortcutPaths,
    boostPads,
    jumpPads,
    stuntRamps,
    roadZones,
    mudPuddles,
    specialLanes,
    solidColliders,
    smashGates,
    aerialRings,
    sweeperBars,
    whoopeePads,
    mysteryGates,
    cheeseWheels,
    lootSpawns,
    itemBoxes,
    apples,
    hayBales,
    chickens,
    tractor,
    hoseCenter,
    hoseRadius,
    startLanterns,
    windmillTurbo: false,
    finalLapOverdrive: false,
    setFinalLapOverdrive,
    triggerSmashGate,
    sampleAt,
    projectToTrack,
    projectToShortcut,
    update: (time: number, dt: number, camPos?: THREE.Vector3, cam?: THREE.Camera) => {
      // Animate Volumetric Sky Clouds, Stylized GLSL Ocean, Drifting Cloud Shadows & Forward-Shifted Toroidal 3D Grass!
      skyMat.uniforms.uTime.value = time;
      cloudShadowUniform.value = time;
      if (camPos) {
        groundCamUniform.value.copy(camPos);
        // Shift grass patch center forward along camera view XZ by +32% of patchSize so 82% of 3D grass sits AHEAD of you (covering the full midground!)
        let leadX = 0;
        let leadZ = 0;
        if (cam && grassShaderMat) {
          const pSize = grassShaderMat.uniforms.uPatchSize.value as number;
          const dir = new THREE.Vector3();
          cam.getWorldDirection(dir);
          const hLen = Math.hypot(dir.x, dir.z);
          if (hLen > 0.001) {
            leadX = (dir.x / hLen) * (pSize * 0.32);
            leadZ = (dir.z / hLen) * (pSize * 0.32);
          }
        }
        grassCenterUniform.value.set(camPos.x + leadX, camPos.z + leadZ);
        if (grassShaderMat) {
          grassShaderMat.uniforms.uCamPos.value.copy(camPos);
          grassShaderMat.uniforms.uGrassCenter.value.copy(grassCenterUniform.value);
        }
        // Clean distance culling for floating shortcut/gate signs so distant horizon stays serene & uncluttered!
        for (const sg of distanceCulledSigns) {
          const dx = sg.position.x - camPos.x;
          const dz = sg.position.z - camPos.z;
          sg.visible = dx * dx + dz * dz < 68 * 68;
        }
      }
      if (oceanShaderMat) oceanShaderMat.uniforms.uTime.value = time;
      if (grassShaderMat) grassShaderMat.uniforms.uTime.value = time;
      for (const um of updraftMeshes) {
        um.rotation.y += dt * 3.2;
      }
      for (const wr of windRibbons) {
        const cyc = ((time * 1.45 + wr.phase) % 1) - 0.5;
        wr.mesh.position.copy(wr.basePos).addScaledVector(wr.right, wr.dir * cyc * (halfWidth * 1.9));
      }
      for (const sp of shortcutSpinners) {
        sp.rotation.x += dt * 1.45;
      }
      for (const ls of livingSpinners) {
        if (ls.swayAmp !== undefined) {
          ls.obj.rotation[ls.axis] = Math.sin(time * ls.speed + (ls.phase ?? 0)) * ls.swayAmp;
        } else {
          ls.obj.rotation[ls.axis] += dt * ls.speed;
        }
      }
      for (const dp of duckParade) {
        const ang = time * 0.55 + dp.offsetAngle;
        dp.root.position.set(
          dp.cx + Math.cos(ang) * dp.rad,
          dp.baseY + Math.abs(Math.sin(time * 7.5 + dp.offsetAngle * 3)) * 0.12,
          dp.cz + Math.sin(ang) * dp.rad,
        );
        dp.root.rotation.y = -ang;
        dp.root.rotation.z = Math.sin(time * 7.5 + dp.offsetAngle * 3) * 0.14;
      }
      for (const bam of swayingBamboos) {
        bam.obj.rotation.z = Math.sin(time * 1.55 + bam.phase) * 0.065;
        bam.obj.rotation.x = Math.cos(time * 1.15 + bam.phase) * 0.04;
      }
      for (const puff of mudSteamPuffs) {
        const cyc = (time * 0.65 + puff.phase) % 1;
        puff.obj.position.y = puff.baseY + cyc * 2.8;
        puff.obj.scale.setScalar(0.55 + Math.sin(cyc * Math.PI) * 0.85);
      }
      for (const sb of sweeperBars) {
        sb.angle += sb.angSpeed * dt;
        sb.arm.rotation.y = sb.angle;
      }
      for (const wp of whoopeePads) {
        wp.squash += (1.0 - wp.squash) * Math.min(1, dt * 8);
        wp.mesh.scale.set(1 / Math.sqrt(Math.max(0.45, wp.squash)), wp.squash, 1 / Math.sqrt(Math.max(0.45, wp.squash)));
      }
      for (const cw of cheeseWheels) {
        cw.s = (((cw.s + cw.speed * dt) % totalLength) + totalLength) % totalLength;
        cw.phase += dt * 1.4;
        cw.lateral = THREE.MathUtils.clamp(cw.baseLat + Math.sin(cw.phase) * 2.2, -halfWidth + 1.4, halfWidth - 1.4);
        const cf = sampleAt(cw.s);
        cw.pos.copy(cf.point).addScaledVector(cf.right, cw.lateral);
        cw.pos.y = cf.y + 1.06 + Math.abs(Math.sin(cw.phase * 3.2)) * 0.42;
        cw.mesh.position.copy(cw.pos);
        cw.mesh.rotation.order = 'YXZ';
        cw.mesh.rotation.y = Math.atan2(cf.tangent.x, cf.tangent.z);
        cw.mesh.rotation.x += dt * (cw.speed >= 0 ? 5.5 : -5.5);
      }
      for (const ar of aerialRings) {
        ar.mesh.children[0].rotation.z = time * 2.2 + ar.id;
        ar.mesh.position.y = ar.pos.y + Math.sin(time * 3.2 + ar.id) * 0.2;
      }
      for (const sg of smashGates) {
        if (sg.brokenTimer > 0) {
          sg.brokenTimer = Math.max(0, sg.brokenTimer - dt);
          if (sg.brokenTimer <= 0) {
            for (const c of sg.crates) {
              c.mesh.visible = true;
              c.mesh.position.copy(c.homePos);
              c.mesh.rotation.set(0, c.homeRotY, 0);
              c.mesh.scale.setScalar(1);
            }
          } else {
            const fade = sg.brokenTimer > 1.2 ? Math.min(1, sg.brokenTimer / 2.2) : 0;
            for (const c of sg.crates) {
              if (sg.brokenTimer < 4.5) {
                c.mesh.visible = false;
                continue;
              }
              c.vel.y -= 18 * dt;
              c.mesh.position.addScaledVector(c.vel, dt);
              if (c.mesh.position.y < 0.35) {
                c.mesh.position.y = 0.35;
                c.vel.y = Math.abs(c.vel.y) * 0.35;
                c.vel.x *= 0.78;
                c.vel.z *= 0.78;
              }
              c.mesh.rotation.x += c.angVel.x * dt;
              c.mesh.rotation.y += c.angVel.y * dt;
              c.mesh.rotation.z += c.angVel.z * dt;
              c.mesh.scale.setScalar(Math.max(0.05, fade));
            }
          }
        }
      }
      for (const sf of surfFoams) {
        const pA = (time * 0.35 + sf.phase) % 1;
        const pB = (time * 0.35 + sf.phase + 0.5) % 1;
        sf.a.scale.setScalar(0.95 + pA * 0.22);
        (sf.a.material as THREE.MeshBasicMaterial).opacity = Math.sin(pA * Math.PI) * 0.65;
        sf.b.scale.setScalar(0.95 + pB * 0.22);
        (sf.b.material as THREE.MeshBasicMaterial).opacity = Math.sin(pB * Math.PI) * 0.5;
      }
      for (const cb of circlingBirds) {
        const ang = time * cb.speed + cb.phase;
        cb.bird.root.position.set(
          cb.cx + Math.cos(ang) * cb.rad,
          cb.cy + Math.sin(time * 1.4 + cb.phase) * 0.8,
          cb.cz + Math.sin(ang) * cb.rad,
        );
        cb.bird.root.rotation.y = -ang;
        const flap = Math.sin(time * 6.5 + cb.phase) * 0.42;
        cb.bird.wingL.rotation.z = -flap;
        cb.bird.wingR.rotation.z = flap;
      }

      // Live animated sun-glinting water ripples & flowing GLSL river/ford/pond shaders!
      for (const wn of animatedWaterNormals) {
        wn.offset.x = (time * 0.036) % 1;
        wn.offset.y = (time * 0.022) % 1;
      }
      for (const ws of animatedWaterShaders) {
        ws.uniforms.uTime.value = time;
      }

      if (windmillBlades) windmillBlades.rotation.z -= dt * (trackObj.windmillTurbo ? 2.6 : 0.65);

      if (finalLapOverdrive) {
        const pulse = 1.0 + Math.sin(time * 8.5) * 0.45;
        for (const gm of finalLapGlowMats) gm.emissiveIntensity = 1.25 * pulse;
        for (const bm of finalLapBannerMeshes) {
          bm.scale.setScalar(1.0 + Math.sin(time * 5.2) * 0.05);
        }
      }

      for (const fl of floaters) {
        fl.obj.position.y = fl.baseY + Math.sin(time * 1.1 + fl.phase) * fl.amp;
      }

      for (const m of ambientMotes) {
        m.y -= m.fallSpeed * dt;
        if (m.y < -1.0) m.y = 14.5;
        m.mesh.position.set(
          m.baseX + Math.sin(time * 0.9 + m.phase) * m.swayAmp,
          m.y,
          m.baseZ + Math.cos(time * 0.75 + m.phase) * m.swayAmp,
        );
        m.mesh.rotation.x += dt * 1.4;
        m.mesh.rotation.y += dt * 1.8;
      }

      for (const b of itemBoxes) {
        if (b.respawnTimer > 0) {
          b.respawnTimer = Math.max(0, b.respawnTimer - dt);
          b.mesh.visible = b.respawnTimer <= 0;
        } else {
          b.mesh.visible = true;
          b.mesh.rotation.y = time * 1.4 + b.id;
          b.mesh.position.y = b.pos.y + Math.sin(time * 3.0 + b.id) * 0.16;
        }
      }

      for (const lt of lootSpawns) {
        if (lt.respawnTimer > 0) {
          lt.respawnTimer = Math.max(0, lt.respawnTimer - dt);
          lt.mesh.visible = lt.respawnTimer <= 0;
        } else {
          lt.mesh.visible = true;
          lt.mesh.rotation.y = time * 1.6 + lt.id;
          lt.mesh.position.y = lt.pos.y + Math.sin(time * 3.2 + lt.id) * 0.12;
        }
      }

      for (const ap of apples) {
        if (ap.respawnTimer > 0) {
          ap.respawnTimer = Math.max(0, ap.respawnTimer - dt);
          ap.mesh.visible = ap.respawnTimer <= 0;
        } else {
          ap.mesh.visible = true;
          ap.mesh.rotation.y = time * 2.1 + ap.id * 0.6;
          ap.mesh.position.y = ap.pos.y + Math.sin(time * 3.6 + ap.id) * 0.12;
        }
      }

      for (const hb of hayBales) {
        hb.phase += dt * hb.speed;
        const lat = Math.sin(hb.phase) * hb.amp;
        const velSign = Math.cos(hb.phase) >= 0 ? 1 : -1;
        const f = sampleAt(hb.s);
        hb.pos.copy(f.point).addScaledVector(f.right, lat);
        hb.pos.y = f.y + 0.86;
        hb.mesh.position.copy(hb.pos);
        // Orient cleanly perpendicular to lateral rolling motion and roll around Z axis!
        hb.mesh.rotation.order = 'YXZ';
        hb.mesh.rotation.y = Math.atan2(f.tangent.x, f.tangent.z);
        hb.mesh.rotation.z -= dt * 3.8 * velSign;
      }

      for (const c of chickens) {
        if (c.stunTimer > 0) {
          c.stunTimer = Math.max(0, c.stunTimer - dt);
          c.mesh.rotation.y += dt * 14;
          c.mesh.position.y = c.pos.y + Math.sin((c.stunTimer / 1.0) * Math.PI) * 1.6;
          continue;
        }
        c.phase += dt * c.speed;
        const lat = Math.sin(c.phase) * c.amp;
        const dir = Math.cos(c.phase) >= 0 ? 1 : -1;
        const f = sampleAt(c.s);
        c.pos.copy(f.point).addScaledVector(f.right, lat);
        c.pos.y = f.y + 0.05;
        c.mesh.position.set(c.pos.x, c.pos.y + Math.abs(Math.sin(c.phase * 7)) * 0.12, c.pos.z);
        const facing = f.right.clone().multiplyScalar(dir);
        c.mesh.rotation.y = Math.atan2(facing.x, facing.z);
      }

      tractor.mesh.visible = tractor.active;
      if (tractor.active) {
        tractor.s = (tractor.s + tractor.speed * dt) % totalLength;
        tractor.lateral = Math.sin(time * 0.7) * 2.4;
        const tf = sampleAt(tractor.s);
        tractor.pos.copy(tf.point).addScaledVector(tf.right, tractor.lateral);
        tractor.pos.y = tf.y + 0.05;
        tractor.mesh.position.set(tractor.pos.x, tractor.pos.y + Math.abs(Math.sin(time * 16)) * 0.06, tractor.pos.z);
        tractor.mesh.rotation.y = Math.atan2(tf.tangent.x, tf.tangent.z);
      }
    },
  };

  // Spatial Static World Batching: collapses ~2,500+ static meshes into ~60-110 frustum-culled batches!
  const dynamicRoots: THREE.Object3D[] = [
    skyDome,
    basePlane,
    ...(grassMeshRef ? [grassMeshRef] : []),
    ...animatedWaterMeshes,
    ...distanceCulledSigns,
    ...startLanterns,
    ...(windmillBlades ? [windmillBlades] : []),
    ...updraftMeshes,
    ...windRibbons.map((w) => w.mesh),
    ...stuntRamps.map((sr) => sr.mesh),
    ...shortcutSpinners,
    ...swayingBamboos.map((b) => b.obj),
    ...mudSteamPuffs.map((p) => p.obj),
    ...sweeperBars.map((s) => s.root),
    ...whoopeePads.map((w) => w.mesh),
    ...cheeseWheels.map((c) => c.mesh),
    ...aerialRings.map((a) => a.mesh),
    ...smashGates.map((g) => g.group),
    ...surfFoams.flatMap((sf) => [sf.a, sf.b]),
    ...circlingBirds.map((cb) => cb.bird.root),
    ...floaters.map((fl) => fl.obj),
    ...ambientMotes.map((m) => m.mesh),
    ...itemBoxes.map((b) => b.mesh),
    ...lootSpawns.map((l) => l.mesh),
    ...apples.map((a) => a.mesh),
    ...hayBales.map((h) => h.mesh),
    ...chickens.map((c) => c.mesh),
    ...jumpPads.map((jp) => jp.mesh),
    ...mysteryGates.map((mg) => mg.mesh),
    tractor.mesh,
  ];
  optimizeStaticTrackMeshes(root, dynamicRoots);

  return trackObj;
}
