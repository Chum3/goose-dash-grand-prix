import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { matteMat, softWaterMat } from './gooseArt';

/**
 * Handcrafted Lakeside Garden & Café Village Diorama (26m × 18m)
 * Authentic Untitled-Goose-Game matte pastel palette:
 *  - Soft sage grass, warm limestone stone path, muted duck-egg teal pond,
 *    terracotta village café roof, white picket fence & swinging garden gate,
 *    secret hedge crawl-hole (only crouching goose fits!), interactive brass water tap
 *    with animated arching sprinkler jet, café service bell, and soft surrounding hills
 *    so the low 22° telephoto camera NEVER sees ugly void edges!
 */

export interface VillageCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** If true, crouching goose (Shift) can slip underneath (e.g. secret hedge crawl-hole) */
  allowCrouchUnder?: boolean;
  /** If true, this collider is toggled dynamically (e.g. swinging white garden gate) */
  dynamicGate?: boolean;
}

export interface HidingBush {
  id: string;
  pos: THREE.Vector3;
  radius: number;
  mesh: THREE.Group;
}

export interface VillageStage {
  root: THREE.Group;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: VillageCollider[];
  /** Pond bounds where Goose can swim & dropped items splash/float! */
  pondBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Garden interior bounds used to test if Gardener is locked outside! */
  gardenBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Swinging white garden gate pivot & state */
  gatePivot: THREE.Group;
  gatePos: THREE.Vector3;
  gateCollider: VillageCollider;
  /** Secret crawl-hole center under South garden hedge */
  crawlHolePos: THREE.Vector3;
  /** Brass water tap & sprinkler jet */
  tapPos: THREE.Vector3;
  tapWheel: THREE.Mesh;
  sprinklerPos: THREE.Vector3;
  splashCenter: THREE.Vector3;
  splashRadius: number;
  waterJetGroup: THREE.Group;
  waterSplashPool: THREE.Mesh;
  waterDrops: { mesh: THREE.Mesh; phase: number; speed: number; spreadX: number; spreadZ: number }[];
  /** Café brass service bell */
  bellPos: THREE.Vector3;
  bellMesh: THREE.Group;
  /** Hiding bushes for stealth ambushes */
  bushes: HidingBush[];
  /** Animated pond ripples */
  pondRipples: THREE.Mesh[];
  /** Swaying reeds / flowers */
  swayers: { obj: THREE.Object3D; phase: number; amp: number }[];
  /** Update gentle ambient water, jet & breeze animations */
  update: (time: number, dt: number, tapOn: boolean, gateOpen: boolean) => void;
}

function addBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  color: number,
  cast = true,
  receive = true,
  radius = 0.04,
): THREE.Mesh {
  const geo = radius > 0 ? new RoundedBoxGeometry(w, h, d, 2, radius) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, matteMat(color));
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function createStorybookTree(scale = 1, leafColor = 0x7b9e6b): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 1.8 * scale, 10), matteMat(0x8c6d53));
  trunk.position.y = 0.9 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const puffMat = matteMat(leafColor);
  const puffs: [number, number, number, number][] = [
    [0, 2.35, 0, 1.05],
    [-0.58, 1.95, 0.25, 0.72],
    [0.62, 2.0, -0.2, 0.76],
    [0.12, 2.1, 0.55, 0.68],
    [-0.15, 2.85, -0.1, 0.68],
  ];
  for (const [px, py, pz, r] of puffs) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r * scale, 14, 12), puffMat);
    s.position.set(px * scale, py * scale, pz * scale);
    s.castShadow = true;
    s.receiveShadow = true;
    g.add(s);
  }
  return g;
}

function createHidingBushMesh(leafColor = 0x6f9460): THREE.Group {
  const g = new THREE.Group();
  const mat = matteMat(leafColor);
  const blobs: [number, number, number, number][] = [
    [0, 0.52, 0, 0.68],
    [-0.44, 0.42, 0.22, 0.48],
    [0.46, 0.44, -0.16, 0.5],
    [0.12, 0.45, 0.42, 0.45],
    [-0.22, 0.46, -0.38, 0.46],
  ];
  for (const [bx, by, bz, r] of blobs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.position.set(bx, by, bz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  // Tiny pastel wildflowers dotted on top
  const flowerColors = [0xfbf9f3, 0xf2c97d, 0xe3948b];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 8, 8),
      matteMat(flowerColors[i % flowerColors.length]),
    );
    fl.position.set(Math.cos(a) * 0.54, 0.66 + (i % 2) * 0.14, Math.sin(a) * 0.48);
    g.add(fl);
  }
  return g;
}

function createPicketSegment(length: number, isHorizontal: boolean): THREE.Group {
  const g = new THREE.Group();
  const white = matteMat(0xf5f1e6);
  const railGeo = isHorizontal ? new THREE.BoxGeometry(length, 0.08, 0.06) : new THREE.BoxGeometry(0.06, 0.08, length);
  const r1 = new THREE.Mesh(railGeo, white);
  r1.position.y = 0.26;
  const r2 = new THREE.Mesh(railGeo, white);
  r2.position.y = 0.68;
  g.add(r1, r2);

  const count = Math.max(2, Math.floor(length / 0.34));
  const picketGeo = new RoundedBoxGeometry(0.11, 0.88, 0.055, 2, 0.02);
  for (let i = 0; i <= count; i++) {
    const t = -length / 2 + (i / count) * length;
    const p = new THREE.Mesh(picketGeo, white);
    if (isHorizontal) {
      p.position.set(t, 0.44, 0);
    } else {
      p.rotation.y = Math.PI / 2;
      p.position.set(0, 0.44, t);
    }
    p.castShadow = true;
    p.receiveShadow = true;
    g.add(p);
  }
  return g;
}

export function buildVillageStage(): VillageStage {
  const root = new THREE.Group();
  const colliders: VillageCollider[] = [];
  const bushes: HidingBush[] = [];
  const pondRipples: THREE.Mesh[] = [];
  const swayers: { obj: THREE.Object3D; phase: number; amp: number }[] = [];

  const bounds = { minX: -12.6, maxX: 12.6, minZ: -8.6, maxZ: 8.4 };
  const pondBounds = { minX: -12.1, maxX: -5.2, minZ: 1.8, maxZ: 7.5 };
  const gardenBounds = { minX: -11.6, maxX: -1.4, minZ: -8.2, maxZ: -0.5 };

  // ==================== 1. EXTENSIVE SOFT PASTEL MEADOW & ROLLING HILLS ====================
  // Vast pastel sage meadow so low 22° telephoto camera sees serene storybook countryside!
  const vastLawn = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), matteMat(0x9bb67b));
  vastLawn.rotation.x = -Math.PI / 2;
  vastLawn.position.y = -0.02;
  vastLawn.receiveShadow = true;
  root.add(vastLawn);

  // Subtle playable village meadow patch (slightly warmer pastel sage)
  const villageLawn = new THREE.Mesh(new THREE.PlaneGeometry(27, 19), matteMat(0xa4be84));
  villageLawn.rotation.x = -Math.PI / 2;
  villageLawn.position.y = 0;
  villageLawn.receiveShadow = true;
  root.add(villageLawn);

  // Distant painterly rolling hillside mounds framing North/West/East background
  const hillSpecs: [number, number, number, number, number][] = [
    [-22, -24, 14, 3.2, 0x8ea972],
    [0, -28, 18, 4.0, 0x89a46d],
    [24, -24, 15, 3.6, 0x91ac75],
    [-28, 2, 13, 2.8, 0x8ea870],
    [29, 0, 14, 3.0, 0x8aa56f],
  ];
  for (const [hx, hz, r, h, c] of hillSpecs) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), matteMat(c));
    hill.scale.set(1.2, h / r, 0.9);
    hill.position.set(hx, -h * 0.25, hz);
    root.add(hill);
  }

  // ==================== 2. LIMESTONE LANE & STEPPING STONES ====================
  // Central village gravel lane linking Pond Dock <-> Garden Gate <-> Café Terrace
  const centralLane = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 2.7), matteMat(0xe8dfc8));
  centralLane.rotation.x = -Math.PI / 2;
  centralLane.position.set(-1.6, 0.015, 0.9);
  centralLane.receiveShadow = true;
  root.add(centralLane);

  // Warm stepping stones leading from garden gate to café and dock
  const stonePositions: [number, number, number][] = [
    [-4.3, 2.6, 0.52],
    [-3.4, 1.9, 0.48],
    [-2.2, 1.3, 0.56],
    [-0.9, -1.9, 0.44],
    [-0.6, -3.2, 0.46],
    [0.5, 0.9, 0.52],
    [1.6, 0.4, 0.5],
  ];
  for (const [sx, sz, sr] of stonePositions) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(sr, sr * 1.05, 0.04, 10), matteMat(0xdcd2bc));
    st.position.set(sx, 0.02, sz);
    st.receiveShadow = true;
    root.add(st);
  }

  // ==================== 3. WEST DUCK POND & WOODEN JETTY ====================
  const pondW = pondBounds.maxX - pondBounds.minX;
  const pondD = pondBounds.maxZ - pondBounds.minZ;
  const pondCx = (pondBounds.minX + pondBounds.maxX) / 2;
  const pondCz = (pondBounds.minZ + pondBounds.maxZ) / 2;

  // Soft cream-sand pond rim
  const pondRim = new THREE.Mesh(new RoundedBoxGeometry(pondW + 0.9, 0.08, pondD + 0.9, 3, 0.35), matteMat(0xd9ceb8));
  pondRim.position.set(pondCx, 0.02, pondCz);
  pondRim.receiveShadow = true;
  root.add(pondRim);

  // Muted duck-egg teal water surface
  const pondWater = new THREE.Mesh(new RoundedBoxGeometry(pondW, 0.07, pondD, 3, 0.25), softWaterMat(0x7fb8b6, 0.94));
  pondWater.position.set(pondCx, 0.045, pondCz);
  pondWater.receiveShadow = true;
  root.add(pondWater);

  // Animated soft concentric water ripples
  const rippleCoords: [number, number][] = [
    [-9.6, 4.4],
    [-7.4, 5.8],
    [-10.2, 6.2],
  ];
  for (const [rx, rz] of rippleCoords) {
    const rip = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.25, 22),
      new THREE.MeshBasicMaterial({ color: 0xe6f4f1, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
    );
    rip.rotation.x = -Math.PI / 2;
    rip.position.set(rx, 0.09, rz);
    root.add(rip);
    pondRipples.push(rip);
  }

  // Floating pastel lily pads + tiny blossoms
  const lilyCoords: [number, number, number][] = [
    [-10.4, 3.0, 0.42],
    [-9.5, 2.7, 0.32],
    [-8.0, 6.5, 0.45],
    [-10.8, 5.4, 0.36],
  ];
  for (const [lx, lz, lr] of lilyCoords) {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(lr, lr, 0.03, 14, 1, false, 0.35, Math.PI * 1.82),
      matteMat(0x699464),
    );
    pad.position.set(lx, 0.095, lz);
    pad.rotation.y = lx * 1.7;
    root.add(pad);
    if (lr > 0.4) {
      const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), matteMat(0xf4cbd0));
      lotus.scale.set(1.2, 0.7, 1.2);
      lotus.position.set(lx, 0.14, lz);
      root.add(lotus);
    }
  }

  // Swaying Cattail Reeds along far West pond edge
  const reedSpots: [number, number][] = [
    [-11.8, 2.6],
    [-11.9, 3.3],
    [-11.6, 6.8],
    [-10.9, 7.3],
    [-6.1, 7.2],
  ];
  for (let i = 0; i < reedSpots.length; i++) {
    const [rx, rz] = reedSpots[i];
    const reedG = new THREE.Group();
    reedG.position.set(rx, 0.05, rz);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.15, 6), matteMat(0x638252));
    stem.position.y = 0.56;
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 4, 8), matteMat(0x6e4b3a));
    head.position.y = 1.05;
    reedG.add(stem, head);
    root.add(reedG);
    swayers.push({ obj: reedG, phase: i * 1.3, amp: 0.065 });
  }

  // Rustic Wooden Jetty extending onto East side of Pond
  const dockGroup = new THREE.Group();
  dockGroup.position.set(-5.3, 0.14, 4.4);
  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.09, 0.34, 2, 0.02), matteMat(i % 2 === 0 ? 0xb58d63 : 0xa9825a));
    plank.position.set(0, 0, -0.95 + i * 0.38);
    plank.castShadow = true;
    plank.receiveShadow = true;
    dockGroup.add(plank);
  }
  [
    [-0.95, -1.0],
    [-0.95, 1.0],
    [0.95, -1.0],
    [0.95, 1.0],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.52, 8), matteMat(0x846244));
    post.position.set(px, 0.1, pz);
    post.castShadow = true;
    dockGroup.add(post);
  });
  root.add(dockGroup);

  // ==================== 4. NORTH-WEST VEGETABLE GARDEN + GATE + CRAWL-HOLE + TAP ====================
  // Warm tilled soil beds
  const bed1 = addBox(root, 4.2, 0.07, 2.2, -9.0, 0.035, -2.5, 0xa88260, false, true, 0.03);
  const bed2 = addBox(root, 4.2, 0.07, 2.0, -4.4, 0.035, -6.1, 0xa88260, false, true, 0.03);
  void bed1;
  void bed2;

  // Decorative rows of sprouting carrots & cabbages in the soil beds
  for (let i = 0; i < 4; i++) {
    const cx = -10.4 + i * 0.92;
    const carrotTop = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 6), matteMat(0x6d9957));
    carrotTop.rotation.x = Math.PI;
    carrotTop.position.set(cx, 0.16, -2.0);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), matteMat(0xe57c3a));
    tip.position.set(cx, 0.08, -2.0);
    root.add(carrotTop, tip);

    const cab = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), matteMat(0x7ca96b));
    cab.position.set(-5.8 + i * 0.95, 0.22, -6.1);
    cab.castShadow = true;
    root.add(cab);
  }

  // Gardener's Potting Bench (holds Picnic Radio, Keys, spare Cabbages)
  const benchX = -8.4;
  const benchZ = -6.7;
  addBox(root, 2.5, 0.1, 1.05, benchX, 0.78, benchZ, 0xb89068, true, true, 0.03);
  addBox(root, 2.3, 0.08, 0.9, benchX, 0.26, benchZ, 0xa27c57, true, true, 0.02);
  [
    [-1.12, -0.42],
    [1.12, -0.42],
    [-1.12, 0.42],
    [1.12, 0.42],
  ].forEach(([lx, lz]) => {
    addBox(root, 0.12, 0.78, 0.12, benchX + lx, 0.39, benchZ + lz, 0x8f6b49, true, true, 0.02);
  });
  colliders.push({
    id: 'potting_bench',
    minX: benchX - 1.32,
    maxX: benchX + 1.32,
    minZ: benchZ - 0.58,
    maxZ: benchZ + 0.58,
  });

  // Low White Picket Fence & Trimmed Hedge enclosing the Vegetable Garden
  // North garden fence: X [-11.6 .. -1.4], Z = -8.2
  const northFence = createPicketSegment(10.2, true);
  northFence.position.set(-6.5, 0, -8.2);
  root.add(northFence);
  colliders.push({ id: 'garden_north', minX: -11.7, maxX: -1.3, minZ: -8.4, maxZ: -8.0 });

  // West garden fence: X = -11.6, Z [-8.2 .. -0.5]
  const westFence = createPicketSegment(7.7, false);
  westFence.position.set(-11.6, 0, -4.35);
  root.add(westFence);
  colliders.push({ id: 'garden_west', minX: -11.8, maxX: -11.4, minZ: -8.3, maxZ: -0.4 });

  // South garden fence SPLIT by Secret Crawl-Hole at X [-6.0 .. -4.4], Z = -0.5!
  const southFenceL = createPicketSegment(5.6, true);
  southFenceL.position.set(-8.8, 0, -0.5);
  root.add(southFenceL);
  colliders.push({ id: 'garden_south_l', minX: -11.7, maxX: -6.0, minZ: -0.72, maxZ: -0.28 });

  const southFenceR = createPicketSegment(3.0, true);
  southFenceR.position.set(-2.9, 0, -0.5);
  root.add(southFenceR);
  colliders.push({ id: 'garden_south_r', minX: -4.4, maxX: -1.3, minZ: -0.72, maxZ: -0.28 });

  // Secret Goose Crawl-Hole Arch under South Hedge (X: -5.2, Z: -0.5)
  const crawlHolePos = new THREE.Vector3(-5.2, 0, -0.5);
  const archTop = addBox(root, 1.85, 0.42, 0.52, -5.2, 0.78, -0.5, 0x6f9460, true, true, 0.14);
  const archPostL = addBox(root, 0.28, 0.85, 0.46, -6.0, 0.42, -0.5, 0x6f9460, true, true, 0.08);
  const archPostR = addBox(root, 0.28, 0.85, 0.46, -4.4, 0.42, -0.5, 0x6f9460, true, true, 0.08);
  // Subtle wooden plank arch trim & cozy gravel dirt trail underneath so players spot the secret hole immediately!
  const holeDirt = new THREE.Mesh(new THREE.CircleGeometry(0.68, 14), matteMat(0xcbb99c));
  holeDirt.rotation.x = -Math.PI / 2;
  holeDirt.position.set(-5.2, 0.022, -0.5);
  root.add(holeDirt);
  void archTop;
  void archPostL;
  void archPostR;
  // Collider that blocks Humans & standing Goose, but ALLOWS crouching Goose (Shift)!
  colliders.push({
    id: 'secret_crawl_hole',
    minX: -6.0,
    maxX: -4.4,
    minZ: -0.72,
    maxZ: -0.28,
    allowCrouchUnder: true,
  });

  // East garden fence SPLIT by Swinging White Garden Gate at Z [-4.6 .. -2.7], X = -1.4
  const eastFenceTop = createPicketSegment(3.6, false);
  eastFenceTop.position.set(-1.4, 0, -6.4);
  root.add(eastFenceTop);
  colliders.push({ id: 'garden_east_n', minX: -1.62, maxX: -1.18, minZ: -8.3, maxZ: -4.6 });

  const eastFenceBot = createPicketSegment(2.2, false);
  eastFenceBot.position.set(-1.4, 0, -1.6);
  root.add(eastFenceBot);
  colliders.push({ id: 'garden_east_s', minX: -1.62, maxX: -1.18, minZ: -2.7, maxZ: -0.4 });

  // Gate posts
  addBox(root, 0.18, 1.08, 0.18, -1.4, 0.54, -4.65, 0xf5f1e6, true, true, 0.03);
  addBox(root, 0.18, 1.08, 0.18, -1.4, 0.54, -2.65, 0xf5f1e6, true, true, 0.03);

  // Swinging White Garden Gate (pivots at X=-1.4, Z=-4.6)
  const gatePivot = new THREE.Group();
  gatePivot.position.set(-1.4, 0, -4.6);
  const gateLeaf = createPicketSegment(1.85, false);
  gateLeaf.position.set(0, 0, 0.94);
  // Warm brass latch knob on gate so it looks clearly interactive!
  const latch = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), matteMat(0xe6c367));
  latch.position.set(0.08, 0.62, 1.65);
  gatePivot.add(gateLeaf, latch);
  root.add(gatePivot);
  const gatePos = new THREE.Vector3(-1.4, 0, -3.65);
  const gateCollider: VillageCollider = {
    id: 'garden_gate',
    minX: -1.64,
    maxX: -1.16,
    minZ: -4.65,
    maxZ: -2.65,
    dynamicGate: true,
  };
  colliders.push(gateCollider);

  // Interactive Brass Water Tap (inside West garden at -9.2, 0, -4.4) + Snaking Hose + Sprinkler!
  const tapPos = new THREE.Vector3(-9.2, 0, -4.4);
  const tapGroup = new THREE.Group();
  tapGroup.position.copy(tapPos);
  addBox(tapGroup, 0.18, 0.72, 0.18, 0, 0.36, 0, 0x8b6a4b, true, true, 0.02);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 8), matteMat(0xd4a94e));
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(0.14, 0.56, 0);
  const tapWheel = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 14), matteMat(0xc84b31));
  tapWheel.rotation.x = Math.PI / 2;
  tapWheel.position.set(0.18, 0.7, 0);
  tapWheel.castShadow = true;
  tapGroup.add(pipe, tapWheel);
  root.add(tapGroup);

  // Snaking sage garden hose running from Tap -> Sprinkler right by the footpath!
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-9.0, 0.06, -4.4),
    new THREE.Vector3(-7.4, 0.05, -4.1),
    new THREE.Vector3(-5.5, 0.05, -3.4),
    new THREE.Vector3(-3.4, 0.05, -2.5),
    new THREE.Vector3(-1.9, 0.06, -1.3),
  ]);
  const hoseMesh = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 28, 0.045, 8, false), matteMat(0x4d7c6b));
  hoseMesh.castShadow = true;
  root.add(hoseMesh);

  // Brass Sprinkler Nozzle positioned at (-1.9, 0, -1.3), spraying across the garden-café footpath!
  const sprinklerPos = new THREE.Vector3(-1.9, 0.12, -1.3);
  const splashCenter = new THREE.Vector3(0.1, 0, -0.7);
  const splashRadius = 2.25;
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.22, 10), matteMat(0xd9b355));
  nozzle.position.set(sprinklerPos.x, 0.11, sprinklerPos.z);
  nozzle.rotation.z = -0.45;
  root.add(nozzle);

  // Animated Pastel Water Arc + Expanding Puddle!
  const waterJetGroup = new THREE.Group();
  waterJetGroup.visible = false;
  root.add(waterJetGroup);

  const waterDrops: { mesh: THREE.Mesh; phase: number; speed: number; spreadX: number; spreadZ: number }[] = [];
  const dropMat = softWaterMat(0x7ac5d8, 0.85);
  for (let i = 0; i < 20; i++) {
    const dm = new THREE.Mesh(new THREE.SphereGeometry(0.08 + (i % 3) * 0.025, 8, 8), dropMat);
    waterJetGroup.add(dm);
    waterDrops.push({
      mesh: dm,
      phase: i / 20,
      speed: 1.15 + (i % 4) * 0.12,
      spreadX: (Math.random() - 0.5) * 0.9,
      spreadZ: (Math.random() - 0.5) * 0.9,
    });
  }

  const waterSplashPool = new THREE.Mesh(
    new THREE.CircleGeometry(splashRadius * 0.86, 26),
    softWaterMat(0x88c8d8, 0.62),
  );
  waterSplashPool.rotation.x = -Math.PI / 2;
  waterSplashPool.position.set(splashCenter.x, 0.028, splashCenter.z);
  waterSplashPool.scale.setScalar(0.01);
  waterSplashPool.visible = false;
  root.add(waterSplashPool);

  // ==================== 5. EAST SUNLIT VILLAGE CAFÉ TERRACE ====================
  // Warm limestone cobblestone terrace patio
  const patio = new THREE.Mesh(new RoundedBoxGeometry(10.6, 0.08, 13.0, 2, 0.08), matteMat(0xede4cf));
  patio.position.set(6.4, 0.02, -0.7);
  patio.receiveShadow = true;
  root.add(patio);

  // Low decorative stone planter border along North-West edge of patio (leaving wide open entrance!)
  addBox(root, 0.45, 0.42, 3.0, 1.35, 0.21, -4.6, 0xd8ceba, true, true, 0.05);
  colliders.push({ id: 'patio_planter', minX: 1.05, maxX: 1.65, minZ: -6.2, maxZ: -3.0 });

  // Storybook Café Cottage Facade along the North side (X [2.2 .. 11.4], Z [-8.6 .. -6.2])
  const cafeGroup = new THREE.Group();
  cafeGroup.position.set(6.8, 0, -7.4);
  // Warm cream stucco walls
  addBox(cafeGroup, 9.2, 3.1, 2.3, 0, 1.55, 0, 0xf3ece0, true, true, 0.06);
  // Sloped pastel terracotta roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 1.8, 4), matteMat(0xc96a4b));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.08, 0.85, 0.46);
  roof.position.set(0, 3.85, 0);
  roof.castShadow = true;
  cafeGroup.add(roof);
  // Cozy sage-framed café windows + warm interior glow
  [-2.6, 0, 2.6].forEach((wx) => {
    addBox(cafeGroup, 1.55, 1.15, 0.14, wx, 1.75, 1.14, 0x6f8f7a, false, true, 0.03);
    addBox(cafeGroup, 1.32, 0.92, 0.16, wx, 1.75, 1.16, 0xf7e6be, false, false, 0.02);
    // Flower box beneath window
    addBox(cafeGroup, 1.4, 0.24, 0.34, wx, 1.05, 1.28, 0x9c7352, true, true, 0.03);
    for (let f = -2; f <= 2; f++) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        matteMat(f % 2 === 0 ? 0xd9736b : 0xf2c97d),
      );
      fl.position.set(wx + f * 0.25, 1.24, 1.28);
      cafeGroup.add(fl);
    }
  });
  // Terracotta & cream striped cloth café awning!
  for (let s = 0; s < 9; s++) {
    const stripe = new THREE.Mesh(
      new RoundedBoxGeometry(0.95, 0.09, 1.55, 2, 0.02),
      matteMat(s % 2 === 0 ? 0xc95f4a : 0xfbf8f0),
    );
    stripe.position.set(-3.8 + s * 0.95, 2.45, 1.78);
    stripe.rotation.x = 0.32;
    stripe.castShadow = true;
    cafeGroup.add(stripe);
  }
  root.add(cafeGroup);
  colliders.push({ id: 'cafe_building', minX: 2.1, maxX: 11.5, minZ: -8.7, maxZ: -6.1 });

  // Waiter's Café Counter (holds Cream Tarts & Brass Service Bell!)
  const counterX = 5.4;
  const counterZ = -5.1;
  addBox(root, 3.6, 0.86, 0.92, counterX, 0.43, counterZ, 0xe8dec8, true, true, 0.04);
  addBox(root, 3.75, 0.1, 1.04, counterX, 0.9, counterZ, 0xb88f66, true, true, 0.03);
  colliders.push({
    id: 'cafe_counter',
    minX: counterX - 1.92,
    maxX: counterX + 1.92,
    minZ: counterZ - 0.56,
    maxZ: counterZ + 0.56,
  });

  // Brass Service Bell on the left corner of the Café Counter (ring with E to call Waiter!)
  const bellPos = new THREE.Vector3(4.05, 0.95, -5.05);
  const bellMesh = new THREE.Group();
  bellMesh.position.copy(bellPos);
  const bellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.04, 14), matteMat(0x3a3e44));
  const bellDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    matteMat(0xe6c367),
  );
  bellDome.position.y = 0.03;
  const bellBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 10), matteMat(0xf5dc88));
  bellBtn.position.y = 0.18;
  bellMesh.add(bellBase, bellDome, bellBtn);
  root.add(bellMesh);

  // Celebrity's Bistro Table (6.4, 0, -0.4)
  const makeBistroTable = (tx: number, tz: number, id: string, withParasol: boolean) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.8, 10), matteMat(0x525b63));
    pole.position.y = 0.4;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.07, 14), matteMat(0x525b63));
    base.position.y = 0.035;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.07, 20), matteMat(0xfbf8f0));
    top.position.y = 0.82;
    top.castShadow = true;
    top.receiveShadow = true;
    // Soft sage tablecloth skirt
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.22, 20, 1, true), matteMat(0x88ab8e));
    cloth.position.y = 0.72;
    tg.add(pole, base, top, cloth);

    if (withParasol) {
      const pPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.75, 10), matteMat(0x8a694c));
      pPole.position.y = 1.4;
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.62, 10), matteMat(0xd68963));
      canopy.position.y = 2.72;
      canopy.castShadow = true;
      tg.add(pPole, canopy);
    }
    root.add(tg);
    colliders.push({
      id,
      minX: tx - 0.82,
      maxX: tx + 0.82,
      minZ: tz - 0.82,
      maxZ: tz + 0.82,
    });
  };
  makeBistroTable(6.4, -0.4, 'celeb_table', false);
  makeBistroTable(9.4, 2.8, 'parasol_table', true);

  // ==================== 6. HIDING BUSHES (CROUCH INSIDE WITH SHIFT!) ====================
  const bushSpecs: { id: string; x: number; z: number; color: number }[] = [
    { id: 'garden_bush', x: -3.2, z: -2.2, color: 0x6f9460 },
    { id: 'cafe_bush', x: 2.9, z: 2.7, color: 0x678c5a },
    { id: 'pond_bush', x: -3.4, z: 5.7, color: 0x769a67 },
  ];
  for (const b of bushSpecs) {
    const mesh = createHidingBushMesh(b.color);
    mesh.position.set(b.x, 0, b.z);
    root.add(mesh);
    bushes.push({
      id: b.id,
      pos: new THREE.Vector3(b.x, 0, b.z),
      radius: 1.05,
      mesh,
    });
  }

  // ==================== 7. STORYBOOK TREES & SOFT VILLAGE PERIMETER ====================
  // Framing matte pastel trees placed around North, West, and East edges (never blocking South camera!)
  const treeSpecs: [number, number, number, number][] = [
    [-14.2, -9.8, 1.35, 0x769966],
    [-10.2, -10.6, 1.15, 0x86a874],
    [-2.5, -10.4, 1.25, 0x6f9262],
    [13.4, -8.8, 1.32, 0x7b9f6a],
    [14.2, -2.0, 1.18, 0x87aa75],
    [13.6, 4.6, 1.12, 0x749665],
    [-14.4, 1.0, 1.22, 0x81a371],
    [-13.8, 7.6, 1.15, 0x6f9262],
  ];
  for (let i = 0; i < treeSpecs.length; i++) {
    const [tx, tz, sc, col] = treeSpecs[i];
    const tree = createStorybookTree(sc, col);
    tree.position.set(tx, 0, tz);
    root.add(tree);
    swayers.push({ obj: tree, phase: i * 0.9, amp: 0.014 });
  }

  // Low charming limestone wall / white post rail framing outer West/East/North perimeter
  const postMat = matteMat(0xe5ddc9);
  for (let x = -12; x <= 12; x += 3) {
    const p = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.52, 0.18, 2, 0.03), postMat);
    p.position.set(x, 0.26, 8.65);
    root.add(p);
  }
  const southRail = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.07, 0.07), postMat);
  southRail.position.set(0, 0.36, 8.65);
  root.add(southRail);

  // ==================== 8. ANIMATION LOOP (GENTLE WATER, GATE SWING, BREEZE) ====================
  let currentGateAngle = 1.48; // starts OPEN!
  let puddleScale = 0.01;

  const update = (time: number, dt: number, tapOn: boolean, gateOpen: boolean) => {
    // Smooth swinging white garden gate
    const targetAngle = gateOpen ? 1.48 : 0.0;
    currentGateAngle += (targetAngle - currentGateAngle) * Math.min(1, dt * 8);
    gatePivot.rotation.y = currentGateAngle;

    // Gentle expanding pond ripples
    pondRipples.forEach((rip, i) => {
      const p = (time * 0.38 + i * 0.33) % 1;
      const sc = 0.7 + p * 3.1;
      rip.scale.setScalar(sc);
      (rip.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.42;
    });

    // Gentle breeze on reeds & storybook trees
    for (const sw of swayers) {
      sw.obj.rotation.z = Math.sin(time * 1.45 + sw.phase) * sw.amp;
    }

    // Animated Brass Water Tap + Arching Sprinkler Jet!
    waterJetGroup.visible = tapOn;
    if (tapOn) {
      tapWheel.rotation.z += dt * 4.5;
      puddleScale = Math.min(1, puddleScale + dt * 0.75);
      waterSplashPool.visible = true;
      waterSplashPool.scale.setScalar(puddleScale * (0.97 + Math.sin(time * 5.2) * 0.03));

      for (const wd of waterDrops) {
        wd.phase = (wd.phase + dt * wd.speed) % 1;
        const t = wd.phase;
        const sx = sprinklerPos.x;
        const sy = sprinklerPos.y + 0.1;
        const sz = sprinklerPos.z;
        const ex = splashCenter.x + wd.spreadX;
        const ez = splashCenter.z + wd.spreadZ;
        wd.mesh.position.set(
          sx + (ex - sx) * t,
          sy + Math.sin(t * Math.PI) * 1.45 * (1 - t * 0.25),
          sz + (ez - sz) * t,
        );
        const s = 0.65 + Math.sin(t * Math.PI) * 0.55;
        wd.mesh.scale.setScalar(s);
      }
    } else {
      puddleScale = Math.max(0.01, puddleScale - dt * 0.45);
      waterSplashPool.scale.setScalar(puddleScale);
      if (puddleScale <= 0.02) waterSplashPool.visible = false;
    }
  };

  return {
    root,
    bounds,
    colliders,
    pondBounds,
    gardenBounds,
    gatePivot,
    gatePos,
    gateCollider,
    crawlHolePos,
    tapPos,
    tapWheel,
    sprinklerPos,
    splashCenter,
    splashRadius,
    waterJetGroup,
    waterSplashPool,
    waterDrops,
    bellPos,
    bellMesh,
    bushes,
    pondRipples,
    swayers,
    update,
  };
}
