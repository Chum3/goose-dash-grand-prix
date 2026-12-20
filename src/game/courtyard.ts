import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addInkOutline, toyMat } from './gooseMeshes';
import { createDiscoBallRig, createFurnitureMesh } from './meshes';
import { getPoolWaterTexture, getSunsetSkyTexture } from './textures';

/**
 * Compact, Bustling, 100% Open-Sightline 18m × 13m Mediterranean Poolside Villa Courtyard!
 * Inspired by Untitled Goose Game's Pub Garden & Nintendo 3D dioramas:
 * ZERO empty corridors, ZERO view-blocking walls — all 5 characters & 15+ physical toys
 * are right in front of your eyes from Frame 1!
 */

export interface CourtyardCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  isPool?: boolean;
}

export interface CourtyardStage {
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  poolBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  poolCenter: THREE.Vector3;
  colliders: CourtyardCollider[];
  poolWaterTex: THREE.CanvasTexture;
  flamingo: THREE.Group;
  sprinklerPos: THREE.Vector3;
  sprinklerHead: THREE.Group;
  puddleMesh: THREE.Mesh;
  sprinklerActive: boolean;
  puddleRadius: number;
  bbqPos: THREE.Vector3;
  vipFoodPos: THREE.Vector3;
  vipSitAnchor: THREE.Vector3;
  mirrorPos: THREE.Vector3;
  discoBall: THREE.Group;
  palms: THREE.Group[];
  setSprinklerActive: (on: boolean) => void;
}

function makePatioTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8ebd2';
  ctx.fillRect(0, 0, 512, 512);
  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const alt = ((x + y) / step) % 2 === 0;
      ctx.fillStyle = alt ? '#faefd8' : '#efe0c0';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      ctx.strokeStyle = 'rgba(160, 120, 72, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeGrassTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#22c55e' : '#86efac';
    ctx.fillRect((i * 47) % 250, (i * 83) % 250, 7, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCourtyardStage(scene: THREE.Scene): CourtyardStage {
  const colliders: CourtyardCollider[] = [];
  const palms: THREE.Group[] = [];

  // 1. Bright Golden-Daylight Sky Dome + Lush Emerald Garden Lawn Surround
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(95, 28, 18),
    new THREE.MeshBasicMaterial({ map: getSunsetSkyTexture(false), side: THREE.BackSide, depthWrite: false }),
  );
  scene.add(skyDome);

  const grassBase = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 0.9 }),
  );
  grassBase.rotation.x = -Math.PI / 2;
  grassBase.position.y = -0.14;
  grassBase.receiveShadow = true;
  scene.add(grassBase);

  // Shimmering Ocean Bay strip visible South beyond the Villa Courtyard!
  const bayWater = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 55),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.14, metalness: 0.25 }),
  );
  bayWater.rotation.x = -Math.PI / 2;
  bayWater.position.set(0, -0.11, 36);
  scene.add(bayWater);

  // 2. Crisp Sunlit Mediterranean Courtyard Stone Slab (19.4m × 14.2m)
  const patio = new THREE.Mesh(
    new THREE.BoxGeometry(19.4, 0.24, 14.2),
    new THREE.MeshStandardMaterial({ map: makePatioTexture(), roughness: 0.65 }),
  );
  patio.position.set(0, -0.12, 0);
  patio.receiveShadow = true;
  scene.add(patio);

  // Warm terracotta border curbing around patio
  const curbMat = toyMat(0xd97706, 0.58);
  const addFenceWall = (x: number, z: number, w: number, d: number, h = 0.85, color = 0xfff8ed) => {
    const wall = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.04), toyMat(color, 0.55));
    wall.position.set(x, h / 2, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    addInkOutline(wall, 1.02);
    scene.add(wall);
    const cap = new THREE.Mesh(new RoundedBoxGeometry(w + 0.08, 0.12, d + 0.08, 2, 0.03), curbMat);
    cap.position.set(x, h + 0.04, z);
    scene.add(cap);
  };

  // Low Mediterranean Villa Courtyard Perimeter Walls (NEVER obstructs camera!)
  addFenceWall(0, -7.0, 19.6, 0.42, 1.25); // North backdrop villa wall
  addFenceWall(-9.6, 0, 0.42, 14.2, 0.9); // West garden wall
  addFenceWall(9.6, 0, 0.42, 14.2, 0.9); // East garden wall
  addFenceWall(-6.2, 7.0, 7.0, 0.32, 0.52); // South-West low sea-view balustrade
  addFenceWall(6.2, 7.0, 7.0, 0.32, 0.52); // South-East low sea-view balustrade

  // Decorative Mediterranean Villa Back Facade (arches + striped awnings along North edge!)
  [-6.2, 0, 6.2].forEach((ax, idx) => {
    const awning = new THREE.Mesh(
      new RoundedBoxGeometry(4.4, 0.14, 1.4, 2, 0.03),
      toyMat(idx === 1 ? 0x0d9488 : 0xf43f5e, 0.55),
    );
    awning.position.set(ax, 2.35, -6.55);
    awning.rotation.x = 0.34;
    awning.castShadow = true;
    addInkOutline(awning, 1.03);
    scene.add(awning);

    [-2.0, 2.0].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8), toyMat(0xfffbeb, 0.5));
      post.position.set(ax + px, 1.2, -6.95);
      scene.add(post);
    });
  });

  // Blooming Coral & Sunny Flower Hedges hugging perimeter (Goose-style lush color!)
  const bushColors = [0x16a34a, 0x22c55e, 0x15803d];
  const flowerColors = [0xf43f5e, 0xfacc15, 0xf472b6, 0xffffff];
  [
    [-8.6, -5.8],
    [-8.8, -1.6],
    [-8.7, 5.8],
    [8.7, -5.8],
    [8.8, 1.2],
    [8.7, 5.8],
    [-2.8, -6.3],
    [2.8, -6.3],
  ].forEach(([bx, bz], i) => {
    const bush = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), toyMat(bushColors[i % 3], 0.72));
    b.scale.set(1.2, 0.82, 1.05);
    b.position.y = 0.45;
    b.castShadow = true;
    addInkOutline(b, 1.04);
    bush.add(b);
    for (let f = 0; f < 4; f++) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 7, 7),
        toyMat(flowerColors[(i + f) % flowerColors.length], 0.4),
      );
      fl.position.set((f - 1.5) * 0.25, 0.8 + (f % 2) * 0.12, (f % 2 === 0 ? 1 : -1) * 0.22);
      bush.add(fl);
    }
    bush.position.set(bx, 0, bz);
    scene.add(bush);
  });

  // Swaying Tropical Palm Trees around outside corners!
  [
    [-11.2, -6.2],
    [11.2, -6.2],
    [-11.0, 6.8],
    [11.0, 6.8],
  ].forEach(([px, pz], idx) => {
    const palm = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 4.2, 8), toyMat(0x92400e, 0.78));
    trunk.position.y = 2.0;
    trunk.rotation.z = idx % 2 === 0 ? 0.12 : -0.12;
    palm.add(trunk);
    const crown = new THREE.Group();
    crown.position.set(idx % 2 === 0 ? -0.25 : 0.25, 4.0, 0);
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.48, 2.3, 5), toyMat(0x16a34a, 0.55));
      frond.scale.set(1, 1, 0.25);
      frond.position.set(Math.cos(a) * 1.0, 0.1, Math.sin(a) * 1.0);
      frond.rotation.z = -Math.cos(a) * 1.15;
      frond.rotation.x = Math.sin(a) * 1.15;
      crown.add(frond);
    }
    palm.add(crown);
    palm.position.set(px, -0.1, pz);
    scene.add(palm);
    palms.push(palm);
  });

  // 3. CENTERPIECE: Sparkling Turquoise Courtyard Swimming Pool! (X: -2.9..2.9, Z: 1.5..5.1)
  const poolBounds = { minX: -2.9, maxX: 2.9, minZ: 1.5, maxZ: 5.1 };
  const poolCenter = new THREE.Vector3(0, 0.08, 3.3);
  const poolWaterTex = getPoolWaterTexture();

  const poolRim = new THREE.Mesh(new RoundedBoxGeometry(6.4, 0.16, 4.2, 2, 0.04), toyMat(0xffffff, 0.22));
  poolRim.position.set(0, 0.04, 3.3);
  const poolWater = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 3.6),
    new THREE.MeshStandardMaterial({
      map: poolWaterTex,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.22,
    }),
  );
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(0, 0.13, 3.3);
  scene.add(poolRim, poolWater);

  colliders.push({
    id: 'pool',
    minX: poolBounds.minX,
    maxX: poolBounds.maxX,
    minZ: poolBounds.minZ,
    maxZ: poolBounds.maxZ,
    isPool: true,
  });

  // Giant Pink Flamingo bobbing right inside the pool!
  const flamingo = createFurnitureMesh('flamingo');
  flamingo.position.set(-1.2, 0.14, 3.5);
  scene.add(flamingo);

  // 4. ZONE A (North-West): Sizzling BBQ Grill + Buffet Cake Table!
  const bbqPos = new THREE.Vector3(-6.4, 0, -4.6);
  const bbq = new THREE.Group();
  const grillBody = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.72, 0.9, 3, 0.06), toyMat(0x1f2937, 0.4, 0.5));
  grillBody.position.y = 0.62;
  grillBody.castShadow = true;
  addInkOutline(grillBody, 1.04);
  const coals = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.08, 0.68),
    new THREE.MeshBasicMaterial({ color: 0xf97316 }),
  );
  coals.position.y = 1.0;
  [-0.56, 0.56].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.52, 8), toyMat(0x94a3b8, 0.3, 0.7));
    leg.position.set(lx, 0.26, 0);
    bbq.add(leg);
  });
  bbq.add(grillBody, coals);
  bbq.position.copy(bbqPos);
  scene.add(bbq);
  colliders.push({ id: 'bbq', minX: bbqPos.x - 0.85, maxX: bbqPos.x + 0.85, minZ: bbqPos.z - 0.55, maxZ: bbqPos.z + 0.55 });

  // Gourmet Buffet Table (holds Boombox, Chili, Cake!)
  const buffetPos = new THREE.Vector3(-3.2, 0, -4.6);
  const buffet = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.84, 1.05, 3, 0.05), toyMat(0xfffbeb, 0.55));
  buffet.position.set(buffetPos.x, 0.42, buffetPos.z);
  buffet.castShadow = true;
  addInkOutline(buffet, 1.03);
  const cloth = new THREE.Mesh(new RoundedBoxGeometry(2.68, 0.14, 1.12, 2, 0.03), toyMat(0xf43f5e, 0.6));
  cloth.position.set(buffetPos.x, 0.84, buffetPos.z);
  scene.add(buffet, cloth);
  colliders.push({ id: 'buffet', minX: buffetPos.x - 1.38, maxX: buffetPos.x + 1.38, minZ: buffetPos.z - 0.6, maxZ: buffetPos.z + 0.6 });

  // 5. ZONE B (North-East): VIP Red Carpet, Full-Length Vanity Mirror & VIP Dining Table!
  const redCarpet = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 4.4),
    toyMat(0xe11d48, 0.85),
  );
  redCarpet.rotation.x = -Math.PI / 2;
  redCarpet.position.set(5.4, 0.02, -3.5);
  scene.add(redCarpet);
  const carpetTrim = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 2.66, 4),
    toyMat(0xfde047, 0.4),
  );
  carpetTrim.rotation.x = -Math.PI / 2;
  carpetTrim.rotation.z = Math.PI / 4;
  carpetTrim.position.set(5.4, 0.024, -3.5);
  scene.add(carpetTrim);

  // Full-length Gilded Vanity Mirror (VIP flexes here!)
  const mirrorPos = new THREE.Vector3(7.6, 0, -4.8);
  const mirrorG = new THREE.Group();
  const mFrame = new THREE.Mesh(new RoundedBoxGeometry(1.1, 2.0, 0.16, 3, 0.04), toyMat(0xf59e0b, 0.25, 0.7));
  mFrame.position.y = 1.05;
  addInkOutline(mFrame, 1.04);
  const mGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 1.76),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.05, metalness: 0.9 }),
  );
  mGlass.position.set(0, 1.05, 0.09);
  mirrorG.add(mFrame, mGlass);
  mirrorG.position.copy(mirrorPos);
  mirrorG.rotation.y = -0.45;
  scene.add(mirrorG);
  colliders.push({ id: 'mirror', minX: mirrorPos.x - 0.6, maxX: mirrorPos.x + 0.6, minZ: mirrorPos.z - 0.4, maxZ: mirrorPos.z + 0.4 });

  // VIP Round Dining Table (VIP sits right beside this in the Pullable VIP Chair!)
  const vipFoodPos = new THREE.Vector3(4.6, 0.88, -3.8);
  const vTable = new THREE.Group();
  const vtTop = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.12, 18), toyMat(0xffffff, 0.3));
  vtTop.position.y = 0.82;
  vtTop.castShadow = true;
  addInkOutline(vtTop, 1.04);
  const vtLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 0.8, 12), toyMat(0xf59e0b, 0.25, 0.7));
  vtLeg.position.y = 0.4;
  // Fancy steak/salad plate on VIP table
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.04, 14), toyMat(0xfef3c7, 0.3));
  plate.position.set(0, 0.9, 0.15);
  const steak = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.08, 0.18, 2, 0.03), toyMat(0x9a3412, 0.5));
  steak.position.set(0, 0.94, 0.15);
  vTable.add(vtTop, vtLeg, plate, steak);
  vTable.position.set(vipFoodPos.x, 0, vipFoodPos.z);
  scene.add(vTable);
  colliders.push({
    id: 'vip_table',
    minX: vipFoodPos.x - 0.9,
    maxX: vipFoodPos.x + 0.9,
    minZ: vipFoodPos.z - 0.9,
    maxZ: vipFoodPos.z + 0.9,
  });

  // Where VIP walks to sit down (right south of VIP table — the pullable VIP chair starts right here!)
  const vipSitAnchor = new THREE.Vector3(4.6, 0, -2.45);

  // 6. ZONE C (West-Center Patio): Interactive Spinning Lawn Sprinkler + Expanding Wet Puddle (100% visible!)
  const sprinklerPos = new THREE.Vector3(-4.6, 0, 1.4);
  const spBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.16, 12), toyMat(0x0284c7, 0.3));
  spBase.position.set(sprinklerPos.x, 0.08, sprinklerPos.z);
  addInkOutline(spBase, 1.07);
  const sprinklerHead = new THREE.Group();
  sprinklerHead.position.set(sprinklerPos.x, 0.28, sprinklerPos.z);
  const spBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.1), toyMat(0xfacc15, 0.3));
  addInkOutline(spBar, 1.08);
  sprinklerHead.add(spBar);
  scene.add(spBase, sprinklerHead);

  const puddleMesh = new THREE.Mesh(
    new THREE.CircleGeometry(1.0, 28),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.68,
      roughness: 0.05,
      metalness: 0.3,
    }),
  );
  puddleMesh.rotation.x = -Math.PI / 2;
  puddleMesh.position.set(sprinklerPos.x, 0.032, sprinklerPos.z);
  puddleMesh.visible = false;
  scene.add(puddleMesh);

  let sprinklerActive = false;
  let puddleRadius = 0;
  const setSprinklerActive = (on: boolean) => {
    sprinklerActive = on;
    if (on) {
      puddleMesh.visible = true;
      puddleRadius = Math.max(puddleRadius, 2.9);
      puddleMesh.scale.setScalar(puddleRadius);
    }
  };

  // 7. ZONE D (East Poolside): Striped Beach Umbrella & Sun Lounger (Diva Selfie Spot!)
  const umbrella = new THREE.Group();
  const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.6, 8), toyMat(0xffffff, 0.4));
  uPole.position.y = 1.3;
  const uCanopy = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.65, 10), toyMat(0xf43f5e, 0.55));
  uCanopy.position.y = 2.65;
  uCanopy.castShadow = true;
  addInkOutline(uCanopy, 1.03);
  umbrella.add(uPole, uCanopy);
  umbrella.position.set(7.1, 0, 3.4);
  scene.add(umbrella);

  const lounger = createFurnitureMesh('pool_lounger');
  lounger.position.set(5.4, 0, 3.4);
  lounger.rotation.y = -Math.PI / 2;
  scene.add(lounger);
  colliders.push({ id: 'lounger', minX: 4.6, maxX: 6.2, minZ: 2.8, maxZ: 4.0 });

  // Retractable Disco Mirror Ball hanging over center courtyard (drops when Boombox plays!)
  const discoBall = createDiscoBallRig();
  discoBall.position.set(0, 6.2, -0.5);
  discoBall.visible = false;
  scene.add(discoBall);

  // 8. Bright, Joyful, Crisp Nintendo Daylight Lighting (NEVER dark, NEVER whiteout!)
  const amb = new THREE.AmbientLight(0xfff7ed, 0.48);
  const hemi = new THREE.HemisphereLight(0xffe8cc, 0x4ade80, 0.46);
  const sun = new THREE.DirectionalLight(0xfff4d9, 1.42);
  sun.position.set(12, 22, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -12;
  scene.add(amb, hemi, sun);

  return {
    bounds: { minX: -9.1, maxX: 9.1, minZ: -6.4, maxZ: 6.4 },
    poolBounds,
    poolCenter,
    colliders,
    poolWaterTex,
    flamingo,
    sprinklerPos,
    sprinklerHead,
    puddleMesh,
    get sprinklerActive() {
      return sprinklerActive;
    },
    get puddleRadius() {
      return puddleRadius;
    },
    bbqPos,
    vipFoodPos,
    vipSitAnchor,
    mirrorPos,
    discoBall,
    palms,
    setSprinklerActive,
  };
}
