import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  getFeltedWoolNormalMap,
  getFoliageCanopyPbr,
  getKnitFabricNormalMap,
  getPaintedPlasterPbr,
  getPlushFleeceAlbedoMap,
  getPlushFurNormalMap,
  getRoofShinglePbr,
  getTimberWoodPbr,
  getWaterNormalMap,
  getWeatheredStonePbr,
} from './pbrTextures';

/**
 * Flagship Physical PBR Material & High-Contrast Golden-Hour IBL Library
 * (Nintendo Animal Crossing × Party Animals × Pixar Toybox craftsmanship!)
 * - MeshPhysicalMaterial with velvet plush sheen, clearcoat gloss, and true Sobel normal maps
 * - Timber wood & terracotta roof shingle 3-channel PBR sets
 * - Live scrolling specular water normal map
 * - High-contrast Golden-Hour PMREM IBL environment so gold, clearcoat eyes, apples & water gleam!
 */

let cachedDenimTex: THREE.CanvasTexture | null = null;

function getDenimTex(): THREE.CanvasTexture {
  if (cachedDenimTex) return cachedDenimTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#477099';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  for (let i = -64; i < 128; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 64, 64);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20, 38, 60, 0.24)';
  for (let i = -64; i < 128; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i + 3, 0);
    ctx.lineTo(i + 67, 64);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  cachedDenimTex = tex;
  return tex;
}

// Shared GPU Material Caches — eliminates hundreds of duplicate Material objects & shader uniform switches!
const matCache = new Map<string, THREE.Material>();

function cachedMat<T extends THREE.Material>(key: string, create: () => T): T {
  const hit = matCache.get(key);
  if (hit) return hit as T;
  const created = create();
  matCache.set(key, created);
  return created;
}

/**
 * Party Animals × Pixar Tactile Velvet-Plush Shader!
 * - Soft Half-Lambert warm peach-cream subsurface wrap (eliminates flat muddy gray shadow zones!)
 * - Dual-layer velvety Fresnel Rim Light (golden sunlit edge halo + soft cerulean sky fill rim!)
 * - Sculpted belly/ground-crease ambient occlusion so every animal reads plump, fluffy & grounded from behind!
 */
function attachPixarPlushShader(mat: THREE.MeshPhysicalMaterial): void {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vPlushWorldNormal;
        varying vec3 vPlushWorldPos;`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        vPlushWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vPlushWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vPlushWorldNormal;
        varying vec3 vPlushWorldPos;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 pN = normalize(vPlushWorldNormal);
        vec3 pV = normalize(cameraPosition - vPlushWorldPos);
        vec3 pSun = normalize(vec3(24.0, 15.5, -14.0));
        vec3 pRimDir = normalize(vec3(-22.0, 13.0, 20.0));
        float nDotSun = dot(pN, pSun);
        float nDotV = clamp(dot(pN, pV), 0.0, 1.0);
        // 1. Warm peach-cream subsurface wrap along the sunlit terminator (Party Animals plush softness!)
        float wrapBand = smoothstep(-0.42, 0.36, nDotSun) * smoothstep(0.85, 0.02, nDotSun);
        gl_FragColor.rgb += diffuseColor.rgb * vec3(0.28, 0.17, 0.07) * wrapBand;
        // 2. Silky Dual-Layer Velvet Fresnel Rim Light (luminous golden-champagne halo + soft sky fill!)
        float fuzzVelvet = pow(1.0 - nDotV, 2.15);
        float sharpRim = pow(1.0 - nDotV, 3.6);
        float sunRimMask = smoothstep(-0.35, 0.78, nDotSun) * 0.65 + smoothstep(-0.25, 0.75, pN.y) * 0.35;
        float coolRimMask = smoothstep(-0.3, 0.65, dot(pN, pRimDir)) * (1.0 - sunRimMask * 0.4);
        gl_FragColor.rgb += mix(diffuseColor.rgb, vec3(1.0, 0.96, 0.86), 0.62) * vec3(0.42, 0.36, 0.24) * (fuzzVelvet * 0.55 + sharpRim * 0.75) * sunRimMask;
        gl_FragColor.rgb += vec3(0.16, 0.24, 0.34) * fuzzVelvet * coolRimMask * 0.52;
        // 3. Soft vertical ground-crease AO + sunlit crown lift for chubby 3D plush volume!
        float bellyAo = mix(0.80, 1.06, smoothstep(-0.68, 0.52, pN.y));
        gl_FragColor.rgb *= bellyAo;
        #include <dithering_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => 'goose_pixar_plush_v2';
}

/**
 * Sunlit Backlit Foliage Translucency + Deep Cool Shadowed Underside Hierarchy for Trees & Hedges!
 */
function attachSunlitFoliageShader(mat: THREE.MeshStandardMaterial): void {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vLeafWorldNormal;
        varying vec3 vLeafWorldPos;`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        vLeafWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vLeafWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vLeafWorldNormal;
        varying vec3 vLeafWorldPos;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 lN = normalize(vLeafWorldNormal);
        vec3 lV = normalize(cameraPosition - vLeafWorldPos);
        vec3 lSun = normalize(vec3(24.0, 15.5, -14.0));
        // Ghibli × Untitled Goose Game Painterly Gouache Canopy: warm sunlit chartreuse crown + clear cool-teal-azure shadow underside!
        float crownSun = smoothstep(-0.08, 0.85, lN.y) * 0.55 + smoothstep(-0.18, 0.82, dot(lN, lSun)) * 0.45;
        float leafRim = pow(1.0 - clamp(dot(lN, lV), 0.0, 1.0), 2.5) * crownSun;
        float backScatter = pow(max(dot(-lV, lSun), 0.0), 2.8) * smoothstep(-0.15, 0.75, lN.y);
        gl_FragColor.rgb += vec3(0.24, 0.30, 0.08) * (leafRim * 0.85 + backScatter * 0.5);
        vec3 depthTint = mix(vec3(0.56, 0.76, 0.92), vec3(1.14, 1.12, 0.90), smoothstep(-0.55, 0.62, lN.y));
        gl_FragColor.rgb *= depthTint;
        #include <dithering_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => 'goose_foliage_sss_v2';
}

/** Tactile velvet-plush fur / plumage physical material with SSS warm-wrap + golden Fresnel rim + fur normal! */
export function plushMat(color: number, roughness = 0.7): THREE.MeshPhysicalMaterial {
  return cachedMat(`plush|${color}|${roughness.toFixed(2)}`, () => {
    const baseCol = new THREE.Color(color);
    const sheenCol = baseCol.clone().lerp(new THREE.Color(0xfff0cc), 0.62);
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      map: getPlushFleeceAlbedoMap(),
      roughness,
      metalness: 0.02,
      sheen: 0.95,
      sheenRoughness: 0.38,
      sheenColor: sheenCol,
      normalMap: getPlushFurNormalMap(),
      normalScale: new THREE.Vector2(0.48, 0.48),
      envMapIntensity: 0.72,
    });
    attachPixarPlushShader(mat);
    return mat;
  });
}

export function matteMat(color: number, roughness = 0.82): THREE.MeshStandardMaterial {
  return cachedMat(`matte|${color}|${roughness.toFixed(2)}`, () =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0.0,
      envMapIntensity: 0.68,
    }),
  );
}

export function fabricMat(color: number): THREE.MeshPhysicalMaterial {
  return cachedMat(`fabric|${color}`, () => {
    const sheenCol = new THREE.Color(color).lerp(new THREE.Color(0xfff4e0), 0.58);
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.84,
      metalness: 0.0,
      sheen: 0.88,
      sheenRoughness: 0.48,
      sheenColor: sheenCol,
      normalMap: getKnitFabricNormalMap(),
      normalScale: new THREE.Vector2(0.82, 0.82),
      envMapIntensity: 0.72,
    });
    attachPixarPlushShader(mat);
    return mat;
  });
}

export function woolMat(color: number): THREE.MeshPhysicalMaterial {
  return cachedMat(`wool|${color}`, () => {
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      map: getPlushFleeceAlbedoMap(),
      roughness: 0.86,
      metalness: 0.0,
      sheen: 1.0,
      sheenRoughness: 0.4,
      sheenColor: new THREE.Color(0xfff7e4),
      normalMap: getFeltedWoolNormalMap(),
      normalScale: new THREE.Vector2(0.84, 0.84),
      envMapIntensity: 0.74,
    });
    attachPixarPlushShader(mat);
    return mat;
  });
}

export function denimMat(): THREE.MeshPhysicalMaterial {
  return cachedMat('denim', () =>
    new THREE.MeshPhysicalMaterial({
      map: getDenimTex(),
      roughness: 0.86,
      metalness: 0.0,
      sheen: 0.58,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0xa6c8e8),
      normalMap: getKnitFabricNormalMap(),
      normalScale: new THREE.Vector2(0.55, 0.55),
      envMapIntensity: 0.5,
    }),
  );
}

export function glossMat(color: number, roughness = 0.16): THREE.MeshPhysicalMaterial {
  return cachedMat(`gloss|${color}|${roughness.toFixed(2)}`, () =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: Math.min(0.14, roughness * 0.55),
      envMapIntensity: 1.45,
    }),
  );
}

export function metalMat(color: number, roughness = 0.2, metalness = 0.88): THREE.MeshPhysicalMaterial {
  return cachedMat(`metal|${color}|${roughness.toFixed(2)}|${metalness.toFixed(2)}`, () =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness,
      clearcoat: 0.35,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.95,
    }),
  );
}

export function softWaterMat(color: number, opacity = 0.92, normalRepeat = 8): THREE.MeshPhysicalMaterial {
  return cachedMat(`water|${color}|${opacity.toFixed(2)}|${normalRepeat}`, () => {
    const baseWn = getWaterNormalMap();
    const wn = normalRepeat === 18 ? baseWn : baseWn.clone();
    wn.repeat.set(normalRepeat, normalRepeat);
    wn.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.06,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      normalMap: wn,
      normalScale: new THREE.Vector2(0.85, 0.85),
      envMapIntensity: 1.9,
      transparent: opacity < 1,
      opacity,
    });
  });
}

/** Hand-carved 3-channel Timber Wood PBR material (arches, beams, fences, pier pilings, barrels!) */
export function woodPbrMat(tint = 0xffffff): THREE.MeshStandardMaterial {
  return cachedMat(`wood|${tint}`, () => {
    const set = getTimberWoodPbr();
    return new THREE.MeshStandardMaterial({
      color: tint,
      map: set.map,
      normalMap: set.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: set.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.92,
    });
  });
}

/** Sculpted Storybook Cottage Roof Shingles PBR material (works cleanly with terracotta, sage, slate & snow tints!) */
export function shinglePbrMat(tint = 0xffffff): THREE.MeshStandardMaterial {
  return cachedMat(`shingle|${tint}`, () => {
    const set = getRoofShinglePbr();
    return new THREE.MeshStandardMaterial({
      color: tint,
      map: set.map,
      normalMap: set.normalMap,
      normalScale: new THREE.Vector2(1.38, 1.38),
      roughnessMap: set.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.96,
    });
  });
}

/** Weathered Granite / Limestone 3-channel PBR material (sculpted boulders, cliffs, stone bases, lanterns, bridges!) */
export function stonePbrMat(tint = 0xffffff, vertexColors = false): THREE.MeshStandardMaterial {
  return cachedMat(`stone|${tint}|${vertexColors ? 1 : 0}`, () => {
    const set = getWeatheredStonePbr();
    return new THREE.MeshStandardMaterial({
      color: tint,
      map: set.map,
      normalMap: set.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: set.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      vertexColors,
      envMapIntensity: 0.88,
    });
  });
}

/** Hand-Troweled Warm Stucco Plaster 3-channel PBR material (cottages, windmills, lighthouses!) */
export function plasterPbrMat(tint = 0xffffff): THREE.MeshStandardMaterial {
  return cachedMat(`plaster|${tint}`, () => {
    const set = getPaintedPlasterPbr();
    return new THREE.MeshStandardMaterial({
      color: tint,
      map: set.map,
      normalMap: set.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: set.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.9,
    });
  });
}

/** Painterly Sunlit Leaf-Cluster Foliage PBR material (fast Standard PBR + backlit crown translucency + cool underside depth!) */
export function foliagePbrMat(tint = 0xffffff, vertexColors = false): THREE.MeshStandardMaterial {
  return cachedMat(`foliage|${tint}|${vertexColors ? 1 : 0}`, () => {
    const set = getFoliageCanopyPbr();
    const mat = new THREE.MeshStandardMaterial({
      color: tint,
      map: set.map,
      normalMap: set.normalMap,
      normalScale: new THREE.Vector2(0.46, 0.46),
      roughnessMap: set.roughnessMap,
      roughness: 0.92,
      metalness: 0.0,
      vertexColors,
      envMapIntensity: 0.68,
    });
    attachSunlitFoliageShader(mat);
    return mat;
  });
}

/**
 * Generates a TRUE HDR-Boosted Golden-Hour Studio IBL Environment Texture via PMREMGenerator!
 * Combines a rich painted equirectangular sky-to-meadow dome WITH genuine >1.0 HDR 3D emissive light cards
 * (blazing golden key sun disc, cool cerulean sky zenith card, warm horizon rim glow, meadow bounce) so
 * metals, clearcoat eyes, apples, plush fur sheen, stone relief & ocean water radiate authentic cinema lighting!
 */
export function createStorybookEnvMap(
  renderer: THREE.WebGLRenderer,
  skyHex: number,
  groundHex: number,
): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const skyCol = new THREE.Color(skyHex);
  const zenith = skyCol.clone().offsetHSL(0.01, 0.24, -0.24);
  const midSky = skyCol.clone().offsetHSL(0, 0.12, -0.04);
  const horizon = new THREE.Color(0xffe2b0).lerp(skyCol, 0.16);
  const gndMid = new THREE.Color(groundHex).multiplyScalar(0.62);
  const gndDark = new THREE.Color(groundHex).multiplyScalar(0.26);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, `#${zenith.getHexString()}`);
  grad.addColorStop(0.32, `#${midSky.getHexString()}`);
  grad.addColorStop(0.49, `#${horizon.getHexString()}`);
  grad.addColorStop(0.54, `#${gndMid.getHexString()}`);
  grad.addColorStop(1.0, `#${gndDark.getHexString()}`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft painterly cloud bounce band around upper horizon
  const sunG = ctx.createRadialGradient(132, 74, 3, 132, 74, 58);
  sunG.addColorStop(0, 'rgba(255, 255, 245, 1.0)');
  sunG.addColorStop(0.26, 'rgba(255, 242, 200, 0.92)');
  sunG.addColorStop(0.62, 'rgba(255, 212, 145, 0.42)');
  sunG.addColorStop(1, 'rgba(255, 212, 145, 0.0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(66, 10, 132, 132);

  const fillG = ctx.createRadialGradient(380, 92, 8, 380, 92, 74);
  fillG.addColorStop(0, 'rgba(218, 242, 255, 0.8)');
  fillG.addColorStop(1, 'rgba(218, 242, 255, 0.0)');
  ctx.fillStyle = fillG;
  ctx.fillRect(298, 16, 164, 152);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  envScene.background = tex;

  // True HDR (>1.0 linear radiance) Studio Softbox Light Cards inside PMREM envScene!
  const tempDisposables: { dispose: () => void }[] = [];
  const addHdrPanel = (
    geo: THREE.BufferGeometry,
    r: number,
    g: number,
    b: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
    tempDisposables.push(geo, mat);
  };

  // 1. Focused Blazing Golden-Hour Key Sun Softbox (jewel-like reflections on eyes, gold, stone crowns & water!)
  addHdrPanel(new THREE.CircleGeometry(4.2, 24), 5.4, 4.25, 2.55, 19, 12.2, -11);
  // 2. Warm Champagne Rim-Bounce Strip on opposite horizon
  addHdrPanel(new THREE.PlaneGeometry(16, 5.5), 1.95, 1.56, 1.05, -16, 9.0, 14);
  // 3. Rich Deep Sapphire Sky Zenith Card (gives shadow faces cool azure luxury!)
  addHdrPanel(new THREE.CircleGeometry(14, 24), 0.76, 1.32, 2.24, 0, 22, 0);
  // 4. Soft Horizon Cloud Fill Band
  addHdrPanel(new THREE.PlaneGeometry(24, 4.0), 1.35, 1.32, 1.24, 0, 6.0, 20);
  // 5. Grounded Deep Meadow Lower Bounce (preserves deep sculptural 3D shadow contrast!)
  const gBounce = new THREE.Color(groundHex).multiplyScalar(0.46);
  addHdrPanel(new THREE.CircleGeometry(15, 20), gBounce.r, gBounce.g, gBounce.b, 0, -18, 0);

  const rt = pmrem.fromScene(envScene, 0.016);
  for (const d of tempDisposables) d.dispose();
  tex.dispose();
  pmrem.dispose();
  return rt;
}

// ==================== HERO: THE PAPARAZZI DETECTIVE GOOSE! ====================
export interface DetectiveGooseRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  neckPivot: THREE.Group;
  headGroup: THREE.Group;
  upperBeak: THREE.Group;
  lowerBeak: THREE.Group;
  beakSocket: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  honkRing: THREE.Mesh;
}

export function createDetectiveGoose(): DetectiveGooseRig {
  const root = new THREE.Group();

  // Soft painterly ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 20),
    new THREE.MeshBasicMaterial({ color: 0x3b4942, transparent: true, opacity: 0.24, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const whiteMat = matteMat(0xfbf9f3); // Warm crisp snow-white feathers
  const beakMat = matteMat(0xf07832); // Iconic warm goose orange!
  const hatMat = matteMat(0x7c5a3f); // Storybook detective brown
  const bandMat = matteMat(0xc84b31); // Warm terracotta ribbon
  const camDarkMat = matteMat(0x2d3238);

  // Webbed Orange Feet
  const makeFoot = (side: -1 | 1): THREE.Group => {
    const fg = new THREE.Group();
    fg.position.set(side * 0.12, 0.28, -0.02);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.03, 0.26, 8), beakMat);
    leg.position.y = -0.12;
    leg.castShadow = true;
    const web = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4), beakMat);
    web.rotation.x = Math.PI / 2;
    web.rotation.y = Math.PI / 4;
    web.scale.set(1.1, 1.0, 0.22);
    web.position.set(0, -0.25, 0.08);
    fg.add(leg, web);
    return fg;
  };
  const leftFoot = makeFoot(-1);
  const rightFoot = makeFoot(1);
  root.add(leftFoot, rightFoot);

  // Plump Sculpted Goose Body + Cute Up-Turned Tail
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.44;
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), whiteMat);
  torso.scale.set(0.84, 0.78, 1.38);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 12), whiteMat);
  tail.rotation.x = -Math.PI * 0.62;
  tail.position.set(0, 0.09, -0.44);
  tail.castShadow = true;
  bodyGroup.add(tail);

  // Cute Flapping Goose Wings!
  const makeWing = (side: -1 | 1): THREE.Group => {
    const wg = new THREE.Group();
    wg.position.set(side * 0.24, 0.06, -0.04);
    const wMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), whiteMat);
    wMesh.scale.set(0.28, 0.72, 1.35);
    wMesh.position.set(side * 0.04, -0.04, -0.06);
    wMesh.castShadow = true;
    wg.add(wMesh);
    return wg;
  };
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);
  bodyGroup.add(leftWing, rightWing);

  // Signature Long Graceful Goose Neck + Mini Camera Strap!
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.14, 0.26);
  bodyGroup.add(neckPivot);

  const neckLower = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.115, 0.46, 14), whiteMat);
  neckLower.position.set(0, 0.21, 0.04);
  neckLower.rotation.x = 0.16;
  neckLower.castShadow = true;
  neckPivot.add(neckLower);

  // Cute Tiny Paparazzi Camera hanging around the Goose's neck!
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 6, 16), bandMat);
  strap.rotation.x = Math.PI / 2 + 0.25;
  strap.position.set(0, 0.08, 0.06);
  const miniCam = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.1, 0.08, 2, 0.02), camDarkMat);
  miniCam.position.set(0, 0.02, 0.16);
  const miniLens = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 10), matteMat(0x52606d));
  miniLens.rotation.x = Math.PI / 2;
  miniLens.position.set(0, 0.02, 0.21);
  neckPivot.add(strap, miniCam, miniLens);

  // Sculpted Goose Head + Tiny Expressive Eyes + Opening Orange Beak + Mini Detective Hat!
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.46, 0.09);
  neckPivot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), whiteMat);
  cranium.scale.set(0.95, 0.92, 1.15);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Minimalist expressive dark dot eyes (classic Untitled Goose Game charm!)
  const eyeMat = matteMat(0x1f2429);
  [-0.085, 0.085].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
    eye.position.set(ex, 0.03, 0.095);
    headGroup.add(eye);
  });

  // Articulated Opening Orange Beak (opens wide on HONK & grabs items!)
  const upperBeak = new THREE.Group();
  upperBeak.position.set(0, 0.0, 0.13);
  const ubMesh = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.22, 12), beakMat);
  ubMesh.rotation.x = Math.PI / 2;
  ubMesh.scale.set(1.05, 1.0, 0.58);
  ubMesh.position.z = 0.09;
  upperBeak.add(ubMesh);

  const lowerBeak = new THREE.Group();
  lowerBeak.position.set(0, -0.025, 0.12);
  const lbMesh = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.19, 10), beakMat);
  lbMesh.rotation.x = Math.PI / 2;
  lbMesh.scale.set(1.0, 1.0, 0.42);
  lbMesh.position.z = 0.075;
  lowerBeak.add(lbMesh);
  headGroup.add(upperBeak, lowerBeak);

  // Socket right at the tip of the beak where grabbed items attach!
  const beakSocket = new THREE.Group();
  beakSocket.position.set(0, -0.01, 0.29);
  headGroup.add(beakSocket);

  // Tiny Jaunty Detective Fedora perched slightly tilted on the Goose's head!
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.12, -0.01);
  hatGroup.rotation.z = -0.08;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.022, 16), hatMat);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.12, 0.1, 14), hatMat);
  crown.position.y = 0.055;
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.026, 14), bandMat);
  ribbon.position.y = 0.022;
  hatGroup.add(brim, crown, ribbon);
  headGroup.add(hatGroup);

  // Crisp subtle white Honk ripple ring around the Goose's head!
  const honkRing = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.34, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  honkRing.rotation.x = -Math.PI / 2;
  honkRing.position.set(0, 0.9, 0.45);
  root.add(honkRing);

  return {
    root,
    bodyGroup,
    neckPivot,
    headGroup,
    upperBeak,
    lowerBeak,
    beakSocket,
    leftWing,
    rightWing,
    leftFoot,
    rightFoot,
    honkRing,
  };
}

// ==================== 3 STORYBOOK HUMANS (UNTITLED GOOSE GAME STYLE!) ====================
export type VillagerRole = 'gardener' | 'celebrity' | 'waiter';

export interface VillagerRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  handSocket: THREE.Group;
  hatGroup: THREE.Group;
  baldPatch: THREE.Group;
  shadesGroup: THREE.Group;
  creamSplat: THREE.Group;
  wetDrops: THREE.Group;
  thoughtSprite: THREE.Sprite;
  setThought: (icon: string, bg?: string) => void;
}

export function createVillagerMesh(role: VillagerRole): VillagerRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 20),
    new THREE.MeshBasicMaterial({ color: 0x3b4942, transparent: true, opacity: 0.24, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Authentic muted storybook village tones!
  const palettes: Record<
    VillagerRole,
    { coat: number; pants: number; skin: number; shoe: number; accent: number }
  > = {
    gardener: { coat: 0x5c7c8a, pants: 0x4a554c, skin: 0xf0c29e, shoe: 0x5c4232, accent: 0xc97b4b },
    celebrity: { coat: 0xc95a5a, pants: 0x363b47, skin: 0xf4ccb0, shoe: 0x2c2b2e, accent: 0xe6c367 },
    waiter: { coat: 0xf3eee4, pants: 0x353c45, skin: 0xf1c7a8, shoe: 0x2b2d30, accent: 0x4b786a },
  };
  const p = palettes[role];

  // Legs
  const legGeo = new THREE.CapsuleGeometry(0.11, 0.36, 6, 12);
  const footGeo = new RoundedBoxGeometry(0.16, 0.1, 0.28, 3, 0.04);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.56, 0);
  const ll = new THREE.Mesh(legGeo, matteMat(p.pants));
  ll.position.y = -0.24;
  ll.castShadow = true;
  const lf = new THREE.Mesh(footGeo, matteMat(p.shoe));
  lf.position.set(0, -0.5, 0.05);
  leftLeg.add(ll, lf);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.56, 0);
  const rl = new THREE.Mesh(legGeo, matteMat(p.pants));
  rl.position.y = -0.24;
  rl.castShadow = true;
  const rf = new THREE.Mesh(footGeo, matteMat(p.shoe));
  rf.position.set(0, -0.5, 0.05);
  rightLeg.add(rl, rf);
  body.add(leftLeg, rightLeg);

  // Charming Tapered Storybook Coat/Torso (just like the Gardener & Shopkeeper in Untitled Goose Game!)
  const torso = new THREE.Mesh(
    role === 'gardener'
      ? new THREE.CylinderGeometry(0.24, 0.36, 0.78, 16)
      : new THREE.CylinderGeometry(0.24, 0.31, 0.76, 16),
    matteMat(p.coat),
  );
  torso.position.y = 0.94;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Outfit accents (Gardener suspenders/apron, Celebrity gold ascot, Waiter green apron!)
  if (role === 'gardener') {
    const apron = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.54, 0.14, 2, 0.03), matteMat(0x7d926b));
    apron.position.set(0, 0.86, 0.25);
    body.add(apron);
  } else if (role === 'waiter') {
    const apron = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.52, 0.14, 2, 0.03), matteMat(p.accent));
    apron.position.set(0, 0.72, 0.24);
    const bow = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.07, 0.05, 2, 0.02), matteMat(0xc84b31));
    bow.position.set(0, 1.28, 0.21);
    body.add(apron, bow);
  } else {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 8, 14), matteMat(p.accent));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.3;
    body.add(scarf);
  }

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.36, 6, 10);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 1.22, 0);
  const la = new THREE.Mesh(armGeo, matteMat(p.coat));
  la.position.y = -0.22;
  la.castShadow = true;
  const lh = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), matteMat(p.skin));
  lh.position.y = -0.45;
  leftArm.add(la, lh);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 1.22, 0);
  const ra = new THREE.Mesh(armGeo, matteMat(p.coat));
  ra.position.y = -0.22;
  ra.castShadow = true;
  const rh = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), matteMat(p.skin));
  rh.position.y = -0.45;
  rightArm.add(ra, rh);
  body.add(leftArm, rightArm);

  const handSocket = new THREE.Group();
  handSocket.position.set(0, 1.02, 0.56);
  body.add(handSocket);

  // Expressive Minimalist Head (soft pill/egg head with subtle nose & dot eyes — pure Untitled Goose Game!)
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.14, 10, 16), matteMat(p.skin));
  skull.castShadow = true;
  head.add(skull);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), matteMat(0xe5a584));
  nose.position.set(0, 0.0, 0.22);
  head.add(nose);

  const dotMat = matteMat(0x282c32);
  [-0.085, 0.085].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), dotMat);
    eye.position.set(ex, 0.06, 0.2);
    head.add(eye);
  });

  if (role === 'gardener') {
    const stache = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.065, 0.08, 2, 0.03), matteMat(0x9ca3af));
    stache.position.set(0, -0.06, 0.21);
    head.add(stache);
  }

  // Bald Shine + Curly Strand (revealed when Celebrity's toupee wig is stolen!)
  const baldPatch = new THREE.Group();
  baldPatch.visible = false;
  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  shine.scale.set(1.3, 0.35, 0.8);
  shine.position.set(-0.08, 0.27, 0.08);
  const curl = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.015, 6, 12, Math.PI * 1.4), matteMat(0x292524));
  curl.position.set(0, 0.33, 0.02);
  baldPatch.add(shine, curl);
  head.add(baldPatch);

  // Removable Shades (Celebrity)
  const shadesGroup = new THREE.Group();
  shadesGroup.visible = role === 'celebrity';
  [-0.085, 0.085].forEach((sx) => {
    const l = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.075, 0.04, 2, 0.015), matteMat(0x22262b));
    l.position.set(sx, 0.055, 0.22);
    shadesGroup.add(l);
  });
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.03), matteMat(0xe6c367));
  br.position.set(0, 0.06, 0.225);
  shadesGroup.add(br);
  head.add(shadesGroup);

  // Removable Headwear (Gardener Sunhat, Celebrity Pompadour Toupee, Waiter Hair)
  const hatGroup = new THREE.Group();
  head.add(hatGroup);
  if (role === 'gardener') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 18), matteMat(0xd4a96a));
    brim.position.y = 0.22;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.16, 14), matteMat(0xd4a96a));
    top.position.y = 0.31;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.232, 0.04, 14), matteMat(0x5c7c8a));
    rib.position.y = 0.25;
    hatGroup.add(brim, top, rib);
  } else if (role === 'celebrity') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      matteMat(0x292524),
    );
    cap.position.y = 0.1;
    const pomp = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.18, 0.32, 4, 0.08), matteMat(0x292524));
    pomp.position.set(0, 0.28, 0.08);
    pomp.rotation.x = -0.22;
    hatGroup.add(cap, pomp);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.235, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      matteMat(0x5c4232),
    );
    hair.position.y = 0.1;
    hatGroup.add(hair);
  }

  // Cream Tart Splat on Face
  const creamSplat = new THREE.Group();
  creamSplat.visible = false;
  const cm = matteMat(0xfdf9ee);
  const cmMain = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), cm);
  cmMain.scale.set(1.1, 0.9, 0.55);
  cmMain.position.set(0, 0.02, 0.2);
  const berry = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), matteMat(0xd94848));
  berry.position.set(0.02, 0.14, 0.29);
  creamSplat.add(cmMain, berry);
  head.add(creamSplat);

  // Wet Water Droplets (when soaked by Garden Sprinkler / Pond!)
  const wetDrops = new THREE.Group();
  wetDrops.visible = false;
  const wMat = matteMat(0x7ac5d8);
  [
    [-0.22, 0.12, 0.14],
    [0.24, 0.18, 0.08],
    [0.0, 0.3, 0.14],
    [-0.18, -0.15, 0.2],
  ].forEach(([wx, wy, wz]) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), wMat);
    d.position.set(wx, wy, wz);
    wetDrops.add(d);
  });
  head.add(wetDrops);

  // Authentic Minimalist Untitled-Goose-Game Thought Bubble (Clean small white cloud with 1 symbol!)
  const tc = document.createElement('canvas');
  tc.width = 128;
  tc.height = 128;
  const tctx = tc.getContext('2d')!;
  const ttex = new THREE.CanvasTexture(tc);
  ttex.colorSpace = THREE.SRGBColorSpace;
  const thoughtSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: ttex, transparent: true, depthTest: false }),
  );
  thoughtSprite.position.set(0, 2.38, 0);
  thoughtSprite.scale.set(0.76, 0.76, 1);
  thoughtSprite.visible = false;
  root.add(thoughtSprite);

  let lastIcon = '';
  const setThought = (icon: string, bg = '#fbf9f3') => {
    if (!icon) {
      thoughtSprite.visible = false;
      lastIcon = '';
      return;
    }
    const key = `${icon}|${bg}`;
    thoughtSprite.visible = true;
    if (key === lastIcon) return;
    lastIcon = key;
    tctx.clearRect(0, 0, 128, 128);
    tctx.fillStyle = bg;
    tctx.beginPath();
    tctx.arc(64, 54, 42, 0, Math.PI * 2);
    tctx.fill();
    tctx.beginPath();
    tctx.arc(54, 102, 10, 0, Math.PI * 2);
    tctx.fill();
    tctx.fillStyle = '#293038';
    tctx.font = '900 48px sans-serif';
    tctx.textAlign = 'center';
    tctx.textBaseline = 'middle';
    tctx.fillText(icon, 64, 56);
    ttex.needsUpdate = true;
  };

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    handSocket,
    hatGroup,
    baldPatch,
    shadesGroup,
    creamSplat,
    wetDrops,
    thoughtSprite,
    setThought,
  };
}

// ==================== STORYBOOK MATTE-PASTEL INTERACTIVE PROPS ====================
export type VillageItemKind =
  | 'radio'
  | 'toupee'
  | 'shades'
  | 'sunhat'
  | 'keys'
  | 'chair'
  | 'cream_tart'
  | 'espresso'
  | 'trophy'
  | 'cabbage';

export function createVillageItemMesh(kind: VillageItemKind): THREE.Group {
  const g = new THREE.Group();
  switch (kind) {
    case 'radio': {
      const box = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.32, 0.22, 3, 0.04), matteMat(0xc85a48));
      box.position.y = 0.16;
      box.castShadow = true;
      const grill = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.2, 0.04, 2, 0.01), matteMat(0xf3ebd8));
      grill.position.set(-0.08, 0.16, 0.1);
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), matteMat(0x2d3238));
      dial.rotation.x = Math.PI / 2;
      dial.position.set(0.16, 0.18, 0.11);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 6, 12, Math.PI), matteMat(0x4a5560));
      handle.position.set(0, 0.31, 0);
      g.add(box, grill, dial, handle);
      break;
    }
    case 'toupee': {
      const p = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.18, 0.34, 4, 0.08), matteMat(0x292524));
      p.position.y = 0.1;
      p.castShadow = true;
      g.add(p);
      break;
    }
    case 'shades': {
      const b = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.1, 0.07, 2, 0.02), matteMat(0x22262b));
      b.position.y = 0.06;
      const gBridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.08), matteMat(0xe6c367));
      gBridge.position.y = 0.07;
      g.add(b, gBridge);
      break;
    }
    case 'sunhat': {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 16), matteMat(0xd4a96a));
      brim.position.y = 0.03;
      brim.castShadow = true;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.15, 14), matteMat(0xd4a96a));
      top.position.y = 0.11;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.212, 0.212, 0.04, 14), matteMat(0x5c7c8a));
      rib.position.y = 0.06;
      g.add(brim, top, rib);
      break;
    }
    case 'keys': {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 14), matteMat(0xe6c367));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.03;
      const k1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.05), matteMat(0xd9a84c));
      k1.position.set(0.12, 0.03, 0);
      g.add(ring, k1);
      break;
    }
    case 'chair': {
      const seat = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.08, 0.66, 2, 0.02), matteMat(0xc95a5a));
      seat.position.y = 0.44;
      seat.castShadow = true;
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.56, 0.08, 2, 0.02), matteMat(0xc95a5a));
      back.position.set(0, 0.74, -0.29);
      back.castShadow = true;
      const legMat = matteMat(0x7c5a3f);
      [
        [-0.28, -0.28],
        [0.28, -0.28],
        [-0.28, 0.28],
        [0.28, 0.28],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.44, 8), legMat);
        leg.position.set(lx, 0.22, lz);
        g.add(leg);
      });
      g.add(seat, back);
      break;
    }
    case 'cream_tart': {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.035, 16), matteMat(0xfbf9f3));
      plate.position.y = 0.02;
      const cream = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), matteMat(0xfdf8ec));
      cream.position.y = 0.04;
      cream.castShadow = true;
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), matteMat(0xd94848));
      berry.position.y = 0.26;
      g.add(plate, cream, berry);
      break;
    }
    case 'espresso': {
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.025, 14), matteMat(0xfbf9f3));
      saucer.position.y = 0.02;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.14, 14), matteMat(0xfbf9f3));
      cup.position.y = 0.09;
      const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 12), matteMat(0x4b2e1e));
      coffee.position.y = 0.155;
      g.add(saucer, cup, coffee);
      break;
    }
    case 'trophy': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.1, 12), matteMat(0x4a3b32));
      base.position.y = 0.05;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.08, 0.28, 14), matteMat(0xe6c367));
      cup.position.y = 0.26;
      cup.castShadow = true;
      g.add(base, cup);
      break;
    }
    case 'cabbage': {
      const cab = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), matteMat(0x7ca96b));
      cab.position.y = 0.22;
      cab.castShadow = true;
      g.add(cab);
      break;
    }
  }
  return g;
}
