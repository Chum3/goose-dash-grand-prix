import * as THREE from 'three';
import type { ActiveContract, StageId } from '../data/types';
import {
  createChandelierMesh,
  createDiscoBallRig,
  createEvidenceMesh,
  createFurnitureMesh,
  createPrankIconBadge,
  createPropMesh,
  createSunsetResortExterior,
  type SunsetExteriorRig,
} from './meshes';
import type { BoxCollider, PhysicsWorld } from './physics';
import {
  getCorridorCarpetTexture,
  getMarbleTileTexture,
  getPoolDeckTexture,
  getPoolWaterTexture,
  getRugTexture,
  getSignTexture,
  getSunsetSkyTexture,
  getWallpaperTexture,
  getWoodFloorTextures,
} from './textures';

export interface WardrobeSpot {
  id: string;
  pos: THREE.Vector3;
  exitPos: THREE.Vector3;
  facingYaw: number;
  mesh: THREE.Group;
}

export type PrankDeviceKind =
  | 'light_switch'
  | 'slam_door'
  | 'piano_disco'
  | 'tv_scandal'
  | 'champagne_avalanche'
  | 'cake_spring'
  | 'microwave_bomb'
  | 'bubble_jacuzzi'
  | 'rigged_faucet'
  | 'bed_vibrate'
  | 'dj_disco'
  | 'spike_food';

export interface SandboxDevice {
  id: string;
  kind: PrankDeviceKind;
  pos: THREE.Vector3;
  label: string;
  cooldown: number;
  active: boolean;
  mesh?: THREE.Object3D;
}

export interface FilmPickup {
  id: string;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  collected: boolean;
}

export interface Room808Map {
  stageId: StageId;
  worldBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: BoxCollider[];
  opaqueRayTargets: THREE.Object3D[];
  wardrobes: WardrobeSpot[];
  cakeHideSpot: { pos: THREE.Vector3; exitPos: THREE.Vector3 };
  filmPickups: FilmPickup[];
  sandboxDevices: SandboxDevice[];
  doorLeaf: THREE.Object3D | null;
  doorCollider: BoxCollider | null;
  doorClosed: boolean;
  tvScreenMesh: THREE.Mesh | null;
  playerSpawnPos: THREE.Vector3;
  extractionDoorPos: THREE.Vector3;
  doorbellPos: THREE.Vector3;
  suiteEntrancePos: THREE.Vector3;
  evidencePos: THREE.Vector3;
  evidenceMesh: THREE.Group;
  evidenceSpiked: boolean;
  lootPos: THREE.Vector3;
  lootMesh: THREE.Group;
  lootCollected: boolean;
  receiptPos: THREE.Vector3 | null;
  receiptMesh: THREE.Group | null;
  receiptCollected: boolean;
  chandelierMeshes: THREE.Group[];
  bedsideLampPos: THREE.Vector3;
  curtains: THREE.Mesh[];
  poolWaterTex: THREE.CanvasTexture | null;
  flamingoMesh: THREE.Group | null;
  foamFloodMesh: THREE.Mesh | null;
  foamFloodActive: boolean;
  exterior: SunsetExteriorRig;
  discoBall: THREE.Group;
  prankBadges: { sprite: THREE.Sprite; baseY: number; deviceId: string }[];
  poolCenter: THREE.Vector3;
  poolBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  firstPersonShellGroup: THREE.Group;
  ambientLight: THREE.AmbientLight;
  mainLights: THREE.PointLight[];
  mainLightBaseIntensities: number[];
  emergencyLights: THREE.PointLight[];
  lightningLight: THREE.DirectionalLight;
  manualLightsOff: boolean;
  setFirstPersonShellVisible: (visible: boolean) => void;
  setMainLightsPower: (on: boolean) => void;
  setDoorClosed: (closed: boolean) => void;
  activateFoamFlood: () => void;
}

function makeMat(color: number, roughness = 0.52, metalness = 0.08): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

/**
 * MASSIVE 36m × 26m 6-ZONE BRIGHT SUNSET RESORT PENTHOUSE PRANK SANDBOX!
 * X: [-16 .. 20] (36m wide), Z: [-13 .. 13] (26m deep)
 * Zones:
 *   1. Grand Corridor & Safe Elevator Alcove (West)
 *   2. Gourmet Kitchen & Cake Buffet (North-West)
 *   3. Champagne Lounge & Grand Piano (Center)
 *   4. VIP Master Suite & Evidence Table (North-East)
 *   5. Bubble Spa & Steam Jacuzzi (South-East)
 *   6. Sunset Infinity Pool Terrace & DJ Booth (South)
 */
export function buildRoom808(
  scene: THREE.Scene,
  physics: PhysicsWorld,
  contract: ActiveContract,
): Room808Map {
  const stageId = contract.stage.id;
  const colliders: BoxCollider[] = [];
  const opaqueRayTargets: THREE.Object3D[] = [];
  const sandboxDevices: SandboxDevice[] = [];
  const wardrobes: WardrobeSpot[] = [];
  const curtains: THREE.Mesh[] = [];
  const chandelierMeshes: THREE.Group[] = [];
  const firstPersonShellGroup = new THREE.Group();
  scene.add(firstPersonShellGroup);

  const isWaxed = contract.environment.id === 'waxed_floor';
  const isBlackout = contract.environment.id === 'blackout';
  const isMidnightGala = stageId === 'office_24f';
  const isNeonParty = stageId === 'pool_party';

  // ==================== Gorgeous Sky Dome + Real 3D Exterior (Distinct per Stage!) ====================
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(118, 32, 20),
    new THREE.MeshBasicMaterial({
      map: getSunsetSkyTexture(isBlackout || isMidnightGala),
      side: THREE.BackSide,
      depthWrite: false,
    }),
  );
  scene.add(skyDome);

  const exterior = createSunsetResortExterior(isBlackout || isMidnightGala);
  scene.add(exterior.group);

  // Outer resort podium deck beneath the entire penthouse so it feels floating high above the sunset bay!
  const podium = new THREE.Mesh(
    new THREE.BoxGeometry(39.4, 1.5, 29.4),
    makeMat(0x2d243b, 0.55),
  );
  podium.position.set(2, -0.76, 0);
  scene.add(podium);
  const podiumTrim = new THREE.Mesh(
    new THREE.BoxGeometry(39.8, 0.16, 29.8),
    makeMat(0xf59e0b, 0.3, 0.65),
  );
  podiumTrim.position.set(2, -0.09, 0);
  scene.add(podiumTrim);

  // ==================== 6 Distinct Vibrant Zone Floors ====================
  // 1. West Grand Corridor (X: -16..-10, Z: -13..13)
  const corridorFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(6.1, 26.2),
    new THREE.MeshStandardMaterial({
      map: getCorridorCarpetTexture(),
      roughness: isWaxed ? 0.18 : 0.82,
    }),
  );
  corridorFloor.rotation.x = -Math.PI / 2;
  corridorFloor.position.set(-13.0, 0, 0);
  corridorFloor.receiveShadow = true;
  scene.add(corridorFloor);

  // 2. Main Honey-Oak Parquet (Lounge & Master Suite)
  const woodTex = getWoodFloorTextures(isWaxed);
  const suiteFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(30.2, 26.2),
    new THREE.MeshStandardMaterial({
      map: woodTex.map,
      roughnessMap: woodTex.roughnessMap,
      roughness: isWaxed ? 0.1 : 0.56,
      metalness: isWaxed ? 0.35 : 0.05,
    }),
  );
  suiteFloor.rotation.x = -Math.PI / 2;
  suiteFloor.position.set(5.0, 0, 0);
  suiteFloor.receiveShadow = true;
  scene.add(suiteFloor);

  // 3. North-West Gourmet Kitchen Marble Checkerboard (X: -10..3, Z: -13..-3)
  const kitchenFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(13.0, 10.0),
    new THREE.MeshStandardMaterial({ map: getMarbleTileTexture('kitchen'), roughness: 0.25 }),
  );
  kitchenFloor.rotation.x = -Math.PI / 2;
  kitchenFloor.position.set(-3.5, 0.012, -8.0);
  kitchenFloor.receiveShadow = true;
  scene.add(kitchenFloor);

  // 4. South-East Luxury Spa Cyan Tile (X: 6..20, Z: 2..13)
  const spaFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(14.0, 11.0),
    new THREE.MeshStandardMaterial({ map: getMarbleTileTexture('spa'), roughness: 0.2 }),
  );
  spaFloor.rotation.x = -Math.PI / 2;
  spaFloor.position.set(13.0, 0.012, 7.5);
  spaFloor.receiveShadow = true;
  scene.add(spaFloor);

  // 5. South Sunlit Pool Terrace Teak Deck (X: -10..6, Z: 5.5..13)
  const deckFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(16.0, 7.6),
    new THREE.MeshStandardMaterial({ map: getPoolDeckTexture(isWaxed), roughness: 0.38 }),
  );
  deckFloor.rotation.x = -Math.PI / 2;
  deckFloor.position.set(-2.0, 0.014, 9.2);
  deckFloor.receiveShadow = true;
  scene.add(deckFloor);

  // Lush Vibrant Rugs (Lounge + Master Suite)
  const loungeRug = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 5.2),
    new THREE.MeshStandardMaterial({ map: getRugTexture('teal'), roughness: 0.9 }),
  );
  loungeRug.rotation.x = -Math.PI / 2;
  loungeRug.position.set(-2.2, 0.018, 1.5);
  scene.add(loungeRug);

  const masterRug = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 5.6),
    new THREE.MeshStandardMaterial({ map: getRugTexture('coral'), roughness: 0.9 }),
  );
  masterRug.rotation.x = -Math.PI / 2;
  masterRug.position.set(12.2, 0.018, -4.5);
  scene.add(masterRug);

  // ==================== Shimmering Sunset Infinity Swimming Pool ====================
  const poolWaterTex = getPoolWaterTexture();
  const poolBorder = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.14, 4.6),
    makeMat(0xffffff, 0.18),
  );
  poolBorder.position.set(-2.8, 0.06, 9.6);
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 4.0),
    new THREE.MeshStandardMaterial({
      map: poolWaterTex,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.45,
      roughness: 0.08,
      metalness: 0.28,
    }),
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(-2.8, 0.135, 9.6);
  scene.add(poolBorder, waterMesh);

  colliders.push({
    id: 'terrace_pool',
    minX: -6.7,
    maxX: 1.1,
    minZ: 7.5,
    maxZ: 11.7,
    height: 0.25,
    blocksVision: false,
    blocksPlayer: true,
  });

  // Giant Glossy Pink Flamingo bobbing in the Sunset Pool!
  const flamingoMesh = createFurnitureMesh('flamingo');
  flamingoMesh.position.set(-3.2, 0.14, 9.5);
  scene.add(flamingoMesh);

  // Expandable Pink Soap Foam Flood Mesh in the Spa (invisible until Bubble Jacuzzi prank triggers!)
  const foamFloodMesh = new THREE.Mesh(
    new THREE.CircleGeometry(4.4, 24),
    new THREE.MeshStandardMaterial({
      color: 0xfbcfe8,
      emissive: 0xf472b6,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.85,
      roughness: 0.2,
    }),
  );
  foamFloodMesh.rotation.x = -Math.PI / 2;
  foamFloodMesh.position.set(12.6, 0.04, 7.2);
  foamFloodMesh.visible = false;
  scene.add(foamFloodMesh);

  let foamFloodActive = false;
  const activateFoamFlood = () => {
    foamFloodActive = true;
    foamFloodMesh.visible = true;
  };

  // ==================== Bright Coastal Resort Walls & Partitions ====================
  const suiteWallMat = new THREE.MeshStandardMaterial({
    map: getWallpaperTexture(false),
    roughness: 0.65,
  });
  const corridorWallMat = new THREE.MeshStandardMaterial({
    map: getWallpaperTexture(true),
    roughness: 0.65,
  });
  const trimWoodMat = makeMat(0xb45309, 0.45);
  const glassRailMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.34,
    roughness: 0.06,
    metalness: 0.2,
  });

  const wallTopCapMat = makeMat(0x2e253b, 0.65, 0.06);

  const addWall = (
    id: string,
    cx: number,
    cz: number,
    w: number,
    d: number,
    h = 3.2,
    mat: THREE.Material = suiteWallMat,
    blocksVision = true,
  ) => {
    const isSolidCutaway = mat !== glassRailMat && h >= 2.0;
    const wallMaterials = isSolidCutaway
      ? [mat, mat, wallTopCapMat, mat, mat, mat]
      : mat;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMaterials);
    mesh.position.set(cx, h / 2, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    if (blocksVision) opaqueRayTargets.push(mesh);
    colliders.push({
      id,
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      height: h,
      blocksVision,
      blocksPlayer: true,
      mesh,
    });
  };

  // Perimeter: North Wall, West Wall, East Scenic Glass Wall, South Low Glass Balcony Railing!
  addWall('wall_north', 2.0, -13.0, 36.4, 0.4, 3.2, suiteWallMat);
  addWall('wall_west', -16.0, 0, 0.4, 26.4, 3.2, corridorWallMat);
  addWall('wall_east_n', 20.0, -8.5, 0.4, 9.4, 3.2, suiteWallMat);
  addWall('wall_east_s', 20.0, 8.5, 0.4, 9.4, 3.2, suiteWallMat);
  // Panoramic glass window wall on East center so golden sunset streams right into Master Suite!
  addWall('wall_east_glass', 20.0, 0, 0.16, 8.2, 2.8, glassRailMat, false);
  // Sleek glass panoramic balcony balustrade along South terrace (NEVER blocks 45° view, gorgeous sunset view!)
  addWall('wall_south_glass', 2.0, 13.0, 36.4, 0.22, 1.05, glassRailMat, false);

  // Warm Overhead String Fairy Lights anchored on Twin Wooden Poles + Catenary Cable!
  const poleMat = makeMat(0x78350f, 0.65);
  [-9.3, 5.8].forEach((px) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.55, 8), poleMat);
    pole.position.set(px, 1.77, 6.2);
    pole.castShadow = true;
    scene.add(pole);
  });
  const cablePts: THREE.Vector3[] = [];
  for (let fx = -9.3; fx <= 5.85; fx += 0.75) {
    const sag = Math.sin(((fx + 9.3) / 15.1) * Math.PI) * 0.42;
    cablePts.push(new THREE.Vector3(fx, 3.45 - sag, 6.2));
  }
  const cableGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 28, 0.02, 6, false);
  scene.add(new THREE.Mesh(cableGeo, makeMat(0x1f2937, 0.7)));

  for (let fx = -8.7; fx <= 5.3; fx += 1.4) {
    const sag = Math.sin(((fx + 9.3) / 15.1) * Math.PI) * 0.42;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfbbf24,
        emissiveIntensity: isBlackout ? 0.5 : 2.3,
      }),
    );
    bulb.position.set(fx, 3.33 - sag, 6.2);
    scene.add(bulb);
  }

  // Golden Volumetric Sun-Shaft Beams slanting in through the East Panoramic Sunset Window!
  if (!isBlackout) {
    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.085,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    [-2.4, 0.4, 3.2].forEach((sz) => {
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.2), shaftMat);
      shaft.position.set(16.6, 1.35, sz);
      shaft.rotation.y = Math.PI / 2;
      shaft.rotation.x = 0.42;
      shaft.rotation.z = -0.35;
      scene.add(shaft);
    });
  }

  // Retractable Mirrored Disco Ball + Rainbow Spotlights (descends when Piano/DJ Disco triggers!)
  const discoBall = createDiscoBallRig();
  discoBall.position.set(-2.0, 5.8, 2.0);
  discoBall.visible = false;
  scene.add(discoBall);

  // Indoor Ceiling & Chandeliers (visible in 1st-person/RC mode!)
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(36.0, 19.0),
    makeMat(0xfffbeb, 0.85),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(2.0, 3.25, -3.5);
  firstPersonShellGroup.add(ceiling);

  [
    [-2.5, 3.22, 1.2],
    [12.0, 3.22, -3.5],
    [-3.5, 3.22, -8.0],
  ].forEach(([cx, cy, cz]) => {
    const ch = createChandelierMesh();
    ch.position.set(cx, cy, cz);
    firstPersonShellGroup.add(ch);
    chandelierMeshes.push(ch);
  });

  // ==================== Interior Zone Partitions (Wide, Flowing Doorways!) ====================
  // 1. Corridor <-> Penthouse Dividing Wall (X = -10.0), Main Double Doorway at Z: [2.8, 5.4] + Kitchen Service Door at Z: [-9.5, -7.2]
  addWall('corr_div_n', -10.0, -11.3, 0.36, 3.6, 3.2, corridorWallMat);
  addWall('corr_div_m', -10.0, -2.2, 0.36, 10.0, 3.2, corridorWallMat);
  addWall('corr_div_s', -10.0, 9.2, 0.36, 7.6, 3.2, corridorWallMat);

  // Royal Penthouse 808 Brass Sign
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.56, 1.05),
    new THREE.MeshStandardMaterial({
      map: getSignTexture('room808'),
      emissive: 0xb45309,
      emissiveMap: getSignTexture('room808'),
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.7,
    }),
  );
  plaque.position.set(-10.22, 2.05, 1.7);
  scene.add(plaque);

  // Interactive Swinging Slam Door at (-10.0, 0, 2.8)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-10.0, 0, 2.8);
  const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.45, 2.55), makeMat(0x9a3412, 0.4));
  doorMesh.position.set(0, 1.225, 1.28);
  doorPivot.add(doorMesh);
  doorPivot.rotation.y = 1.3;
  scene.add(doorPivot);

  const doorCollider: BoxCollider = {
    id: 'slam_door_collider',
    minX: -10.25,
    maxX: -9.75,
    minZ: 2.75,
    maxZ: 5.45,
    height: 2.5,
    blocksVision: false,
    blocksPlayer: false,
    mesh: doorMesh,
  };
  colliders.push(doorCollider);

  let doorClosed = false;
  const setDoorClosed = (closed: boolean) => {
    doorClosed = closed;
    doorCollider.blocksPlayer = closed;
    doorCollider.blocksVision = closed;
    doorPivot.rotation.y = closed ? 0 : 1.3;
  };
  sandboxDevices.push({
    id: 'main_slam_door',
    kind: 'slam_door',
    pos: new THREE.Vector3(-9.5, 1.1, 4.1),
    label: '狠狠摔关大门（挡住追兵！）',
    cooldown: 0,
    active: false,
    mesh: doorPivot,
  });

  // 2. Kitchen <-> Lounge Low Island Counter Partition (Z = -3.2, X: -6.8..1.2, wide walkways on both ends!)
  addWall('kitchen_island_div', -2.8, -3.2, 6.2, 0.32, 2.2, suiteWallMat, true);

  // 3. Lounge <-> Master Suite Decorative Slatted Screen (X = 5.4, Z: -8.2..-2.2 — open passages North & South!)
  const screenBase = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.95, 6.0), trimWoodMat);
  screenBase.position.set(5.4, 0.475, -5.2);
  scene.add(screenBase);
  opaqueRayTargets.push(screenBase);
  for (let z = -7.9; z <= -2.5; z += 0.56) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 0.14), trimWoodMat);
    slat.position.set(5.4, 1.55, z);
    scene.add(slat);
  }
  colliders.push({
    id: 'master_partition',
    minX: 5.25,
    maxX: 5.55,
    minZ: -8.2,
    maxZ: -2.2,
    height: 2.15,
    blocksVision: false,
    blocksPlayer: true,
    mesh: screenBase,
  });

  // 4. Master Suite <-> Spa Half-Wall (Z = 2.0, X: 9.2..19.8 — wide opening at X: 5.5..9.2!)
  addWall('spa_div_wall', 14.5, 2.0, 10.6, 0.34, 2.6, suiteWallMat, true);

  // 5. Safe Spawn Luxury Pedestal & Decorative Tropical Palm in Corridor Alcove
  addWall('safe_alcove_pillar', -13.1, 6.4, 0.72, 0.72, 1.45, trimWoodMat, true);
  const alcoveCap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.09, 0.84), makeMat(0xf59e0b, 0.25, 0.7));
  alcoveCap.position.set(-13.1, 1.48, 6.4);
  const alcovePlant = createFurnitureMesh('plant');
  alcovePlant.scale.setScalar(0.68);
  alcovePlant.position.set(-13.1, 1.52, 6.4);
  scene.add(alcoveCap, alcovePlant);

  // ==================== Illuminated Extraction Elevator & Doorbell & Breaker ====================
  const extractionDoorPos = new THREE.Vector3(-15.35, 0, 8.8);
  const exitFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.5, 2.2), makeMat(0x059669, 0.3));
  exitFrame.position.set(-15.72, 1.25, 8.8);
  const exitSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.54, 1.24),
    new THREE.MeshStandardMaterial({
      map: getSignTexture('exit'),
      emissive: 0x10b981,
      emissiveMap: getSignTexture('exit'),
      emissiveIntensity: 1.3,
    }),
  );
  exitSign.position.set(-15.65, 2.78, 8.8);
  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.15, 28),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(-14.8, 0.03, 8.8);
  scene.add(exitFrame, exitSign, exitPad);

  const doorbellPos = new THREE.Vector3(-10.22, 1.35, 2.4);
  const bellHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.18), makeMat(0x1e293b));
  bellHousing.position.copy(doorbellPos);
  const bellButton = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.6 }),
  );
  bellButton.position.set(-10.3, 1.35, 2.4);
  scene.add(bellHousing, bellButton);

  const switchPos = new THREE.Vector3(-9.75, 1.35, 2.1);
  const switchMesh = createFurnitureMesh('light_switch');
  switchMesh.position.copy(switchPos);
  switchMesh.rotation.y = Math.PI / 2;
  scene.add(switchMesh);
  sandboxDevices.push({
    id: 'breaker_box',
    kind: 'light_switch',
    pos: switchPos,
    label: '拉下全屋总电闸（制造漆黑诱怪）',
    cooldown: 0,
    active: false,
    mesh: switchMesh,
  });

  // ==================== Helper Functions ====================
  const addFurniture = (
    id: string,
    kind: Parameters<typeof createFurnitureMesh>[0],
    x: number,
    z: number,
    rotY: number,
    halfW: number,
    halfD: number,
    height: number,
    opts?: { underClearance?: number; blocksVision?: boolean },
  ) => {
    const mesh = createFurnitureMesh(kind);
    mesh.position.set(x, 0, z);
    mesh.rotation.y = rotY;
    scene.add(mesh);
    if (opts?.blocksVision ?? height > 0.7) opaqueRayTargets.push(mesh);
    colliders.push({
      id,
      minX: x - halfW,
      maxX: x + halfW,
      minZ: z - halfD,
      maxZ: z + halfD,
      height,
      underClearance: opts?.underClearance,
      blocksVision: opts?.blocksVision ?? true,
      blocksPlayer: true,
      mesh,
    });
    return mesh;
  };

  const addWardrobe = (id: string, x: number, z: number, rotY: number, exitOffset: THREE.Vector3) => {
    const mesh = createFurnitureMesh('wardrobe');
    mesh.position.set(x, 0, z);
    mesh.rotation.y = rotY;
    scene.add(mesh);
    opaqueRayTargets.push(mesh);
    const rot90 = Math.abs(Math.sin(rotY)) > 0.5;
    const hw = rot90 ? 0.45 : 0.74;
    const hd = rot90 ? 0.74 : 0.45;
    colliders.push({
      id,
      minX: x - hw,
      maxX: x + hw,
      minZ: z - hd,
      maxZ: z + hd,
      height: 2.4,
      blocksVision: true,
      blocksPlayer: true,
      mesh,
    });
    wardrobes.push({
      id,
      pos: new THREE.Vector3(x, 0, z),
      exitPos: new THREE.Vector3(x + exitOffset.x, 0, z + exitOffset.z),
      facingYaw: rotY,
      mesh,
    });
  };

  // ==================== POPULATE ALL 6 PRANK PLAYGROUND ZONES! ====================

  // --- ZONE 2: GOURMET KITCHEN & CAKE BUFFET (NW) ---
  const cakeMesh = addFurniture('tiered_cake', 'tiered_cake', -3.6, -7.8, 0, 0.8, 0.8, 1.5, { blocksVision: false });
  sandboxDevices.push({
    id: 'cake_spring',
    kind: 'cake_spring',
    pos: new THREE.Vector3(-3.6, 0.9, -7.8),
    label: '🎂 钻进巨型蛋糕埋伏 / 拿新鲜奶油派（躲进去按 Space 炸出吓飞路人！）',
    cooldown: 0,
    active: false,
    mesh: cakeMesh,
  });
  const cakeHideSpot = {
    pos: new THREE.Vector3(-3.6, 0, -7.8),
    exitPos: new THREE.Vector3(-3.6, 0, -6.4),
  };

  const mwMesh = addFurniture('microwave_counter', 'microwave_counter', -6.4, -12.0, 0, 1.15, 0.48, 1.2);
  sandboxDevices.push({
    id: 'microwave_bomb',
    kind: 'microwave_bomb',
    pos: new THREE.Vector3(-6.4, 1.0, -11.4),
    label: '🍿 微波炉塞锡纸爆米花炸弹（3秒后剧烈爆响引怪！）',
    cooldown: 0,
    active: false,
    mesh: mwMesh,
  });

  addFurniture('kitchen_console', 'console_table', 0.4, -12.1, 0, 0.96, 0.36, 0.9);
  addFurniture('kitchen_watercooler', 'watercooler', 2.4, -11.9, 0, 0.32, 0.32, 1.2, { blocksVision: false });

  // --- ZONE 3: CHAMPAGNE LOUNGE & GRAND PIANO (CENTER) ---
  const pianoMesh = addFurniture('grand_piano', 'grand_piano', -5.4, 1.2, 0.35, 1.05, 0.88, 1.25);
  sandboxDevices.push({
    id: 'piano_disco',
    kind: 'piano_disco',
    pos: new THREE.Vector3(-5.4, 0.9, 1.2),
    label: '🎹 篡改自动钢琴为鬼畜电音（让周围NPC原地蹦迪！）',
    cooldown: 0,
    active: false,
    mesh: pianoMesh,
  });

  const champMesh = addFurniture('champagne_tower', 'champagne_tower', 1.2, 2.2, 0, 0.72, 0.72, 1.45, { blocksVision: false });
  sandboxDevices.push({
    id: 'champagne_avalanche',
    kind: 'champagne_avalanche',
    pos: new THREE.Vector3(1.2, 0.9, 2.2),
    label: '🥂 推倒三层香槟塔（玻璃雪崩引全场围观！）',
    cooldown: 0,
    active: false,
    mesh: champMesh,
  });

  // Gossip TV mounted on the Kitchen/Lounge partition wall facing South!
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.32, 0.1), makeMat(0x0f172a, 0.25, 0.6));
  tvFrame.position.set(-2.6, 1.85, -2.98);
  const tvScreenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.14, 1.16),
    new THREE.MeshBasicMaterial({ map: getSignTexture('tv_gossip') }),
  );
  tvScreenMesh.position.set(-2.6, 1.85, -2.92);
  scene.add(tvFrame, tvScreenMesh);
  sandboxDevices.push({
    id: 'tv_scandal',
    kind: 'tv_scandal',
    pos: new THREE.Vector3(-2.6, 1.0, -2.4),
    label: '📺 播放《顶流素颜黑历史》（把主角气出来狂奔关电视！）',
    cooldown: 0,
    active: false,
    mesh: tvFrame,
  });

  addFurniture('lounge_sofa', 'sofa', -2.0, 0.2, Math.PI, 1.32, 0.56, 0.92);
  addFurniture('lounge_coffee', 'coffee_table', -2.0, 2.1, 0, 0.92, 0.52, 0.56, {
    underClearance: 0.38,
    blocksVision: false,
  });
  addFurniture('lounge_bookshelf', 'bookshelf', -9.3, -1.2, Math.PI / 2, 0.3, 0.92, 2.2);

  // --- ZONE 4: VIP MASTER SUITE & EVIDENCE TABLE (NE) ---
  const bedMesh = addFurniture('king_bed', 'king_bed', 13.5, -9.2, 0, 1.34, 1.22, 0.95, {
    underClearance: 0.42,
    blocksVision: true,
  });
  sandboxDevices.push({
    id: 'bed_vibrate',
    kind: 'bed_vibrate',
    pos: new THREE.Vector3(13.5, 0.8, -7.7),
    label: '🛏️ 电动按摩床调至十级狂震（弹飞抱枕与附近NPC！）',
    cooldown: 0,
    active: false,
    mesh: bedMesh,
  });

  const bedsideLampPos = new THREE.Vector3(16.2, 0, -9.6);
  addFurniture('bedside_lamp', 'bedside_lamp', bedsideLampPos.x, bedsideLampPos.z, 0, 0.34, 0.34, 1.15, {
    blocksVision: false,
  });
  addFurniture('master_bookshelf', 'bookshelf', 9.2, -12.3, 0, 0.92, 0.3, 2.2);

  const evidencePos = new THREE.Vector3(12.2, 0.85, -2.8);
  const evTable = addFurniture('evidence_table', 'evidence_table', evidencePos.x, evidencePos.z, 0, 0.84, 0.84, 0.82, {
    blocksVision: false,
  });
  sandboxDevices.push({
    id: 'spike_food',
    kind: 'spike_food',
    pos: new THREE.Vector3(12.2, 0.85, -2.8),
    label: '🌶️ 给圆桌酒食偷偷下「魔鬼变态辣酱」（让主角当场喷火！）',
    cooldown: 0,
    active: false,
    mesh: evTable,
  });

  const lootPos = new THREE.Vector3(17.8, 1.08, -11.2);
  addFurniture('loot_pedestal', 'pedestal', lootPos.x, lootPos.z, 0, 0.4, 0.4, 1.05);

  // --- ZONE 5: BUBBLE SPA & STEAM JACUZZI (SE) ---
  const jacMesh = addFurniture('spa_jacuzzi', 'jacuzzi', 12.6, 7.2, 0, 1.5, 1.5, 0.72, { blocksVision: false });
  sandboxDevices.push({
    id: 'bubble_jacuzzi',
    kind: 'bubble_jacuzzi',
    pos: new THREE.Vector3(12.6, 0.7, 5.5),
    label: '🫧 往温泉倒整瓶超级泡泡液（泡泡海淹没浴室 + 全员打滑！）',
    cooldown: 0,
    active: false,
    mesh: jacMesh,
  });

  const faucetMesh = addFurniture('spa_faucet', 'shower_faucet', 18.6, 5.2, -Math.PI / 2, 0.38, 0.68, 1.4);
  sandboxDevices.push({
    id: 'rigged_faucet',
    kind: 'rigged_faucet',
    pos: new THREE.Vector3(17.8, 0.9, 5.2),
    label: '🚿 拧松高压水龙头阀门（把走近的人呲成落汤鸡！）',
    cooldown: 0,
    active: false,
    mesh: faucetMesh,
  });

  // --- ZONE 6: SUNSET POOL TERRACE & DJ BOOTH (SOUTH) ---
  const djMesh = addFurniture('pool_dj', 'dj_booth', 3.6, 9.5, -0.5, 1.5, 0.55, 1.25);
  sandboxDevices.push({
    id: 'dj_disco',
    kind: 'dj_disco',
    pos: new THREE.Vector3(3.6, 0.9, 8.5),
    label: '🎧 泳池 DJ 台轰炸魔性神曲（全场情不自禁狂跳迪斯科！）',
    cooldown: 0,
    active: false,
    mesh: djMesh,
  });

  addFurniture('pool_tiki', 'tiki_bar', -8.0, 10.6, Math.PI / 2, 0.55, 1.38, 1.15);
  addFurniture('lounger_1', 'pool_lounger', 2.4, 6.4, 0, 0.48, 1.05, 0.55, { blocksVision: false });
  addFurniture('palm_1', 'palm_tree', -8.6, 6.6, 0, 0.32, 0.32, 2.8, { blocksVision: false });
  addFurniture('palm_2', 'palm_tree', 5.2, 11.4, 1.4, 0.32, 0.32, 2.8, { blocksVision: false });
  addFurniture('palm_3', 'palm_tree', 18.4, 11.4, 2.2, 0.32, 0.32, 2.8, { blocksVision: false });
  addFurniture('plant_corr', 'plant', -15.0, -11.5, 0, 0.34, 0.34, 1.05, { blocksVision: false });

  // 3 Hideable Wardrobes spread across the big Penthouse!
  addWardrobe('wardrobe_lounge', -9.2, -5.2, Math.PI / 2, new THREE.Vector3(1.15, 0, 0));
  addWardrobe('wardrobe_master', 6.4, -12.1, 0, new THREE.Vector3(0, 0, 1.15));
  addWardrobe('wardrobe_spa', 18.8, 9.6, -Math.PI / 2, new THREE.Vector3(-1.15, 0, 0));

  // Pushable Bowling Carts & Swivel Chairs!
  physics.addPushableCart('cart_corridor', 'bar_cart', new THREE.Vector3(-8.2, 0, 4.0));
  physics.addPushableCart('cart_lounge', 'bar_cart', new THREE.Vector3(3.4, 0, 3.8));
  physics.addPushableCart('chair_master', 'swivel_chair', new THREE.Vector3(8.2, 0, -5.0));

  // Framed Witty Wall Art
  const addArt = (kind: 'painting_banana' | 'painting_cat', x: number, y: number, z: number, rotY: number) => {
    const grp = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.08), makeMat(0xf59e0b, 0.22, 0.85));
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(1.34, 0.74),
      new THREE.MeshStandardMaterial({ map: getSignTexture(kind), roughness: 0.4 }),
    );
    art.position.z = 0.05;
    grp.add(frame, art);
    grp.position.set(x, y, z);
    grp.rotation.y = rotY;
    scene.add(grp);
  };
  addArt('painting_banana', 13.5, 2.0, -12.74, 0);
  addArt('painting_cat', -9.75, 2.0, -2.5, Math.PI / 2);

  // ==================== Evidence, Loot, Hidden Receipt & Collectible Prank Props ====================
  const evidenceMesh = createEvidenceMesh(contract.twist.id);
  evidenceMesh.position.copy(evidencePos);
  scene.add(evidenceMesh);

  const lootMesh = createPropMesh('golden_cat');
  lootMesh.position.copy(lootPos);
  const lootLight = new THREE.PointLight(0xfacc15, 1.3, 5.0, 1.4);
  lootLight.position.set(0, 0.6, 0);
  lootMesh.add(lootLight);
  scene.add(lootMesh);

  let receiptPos: THREE.Vector3 | null = null;
  let receiptMesh: THREE.Group | null = null;
  if (contract.twist.id === 'misunderstanding') {
    receiptPos = new THREE.Vector3(0.4, 0.92, -12.1);
    receiptMesh = createPropMesh('hidden_receipt');
    receiptMesh.position.copy(receiptPos);
    const receiptGlow = new THREE.PointLight(0xf472b6, 1.3, 4.2, 1.4);
    receiptGlow.position.set(0, 0.35, 0);
    receiptMesh.add(receiptGlow);
    scene.add(receiptMesh);
  }

  // Rich Pocketable Prank Props placed all around the 6 zones! (Press E to cleanly POCKET, LMB to cursor-aim throw!)
  physics.addProp('pie_1', 'cream_pie', new THREE.Vector3(-4.7, 0.03, -7.8), { fragile: false });
  physics.addProp('pie_2', 'cream_pie', new THREE.Vector3(-2.4, 0.03, -7.8), { fragile: false });
  physics.addProp('hotsauce_1', 'hot_sauce', new THREE.Vector3(-5.6, 0.95, -11.9), { fragile: false });
  physics.addProp('hotsauce_2', 'hot_sauce', new THREE.Vector3(-0.1, 0.92, -12.0), { fragile: false });
  physics.addProp('soap_1', 'soap_bottle', new THREE.Vector3(10.6, 0.03, 6.2), { fragile: false });
  physics.addProp('soap_2', 'soap_bottle', new THREE.Vector3(15.2, 0.03, 7.6), { fragile: false });
  physics.addProp('vase_1', 'vase', new THREE.Vector3(-7.4, 0.03, 0.2), { fragile: true });
  physics.addProp('vase_2', 'vase', new THREE.Vector3(3.4, 0.03, -1.5), { fragile: true });
  physics.addProp('vase_3', 'vase', new THREE.Vector3(8.5, 0.03, -1.2), { fragile: true });
  physics.addProp('alarm_1', 'alarm_clock', new THREE.Vector3(-2.0, 0.56, 2.0), { fragile: false });
  physics.addProp('alarm_2', 'alarm_clock', new THREE.Vector3(15.8, 0.65, -9.6), { fragile: false });
  physics.addProp('pillow_1', 'pillow', new THREE.Vector3(-2.5, 0.62, 0.2), { fragile: false });
  physics.addProp('pillow_2', 'pillow', new THREE.Vector3(11.6, 0.03, -8.8), { fragile: false });

  // Stage 3 (Neon Pool Party): Extra Prank Bonanza props scattered right across the lounge & terrace!
  if (isNeonParty) {
    physics.addProp('party_pie_1', 'cream_pie', new THREE.Vector3(-1.2, 0.03, 5.2), { fragile: false });
    physics.addProp('party_pie_2', 'cream_pie', new THREE.Vector3(5.4, 0.03, 6.2), { fragile: false });
    physics.addProp('party_sauce_1', 'hot_sauce', new THREE.Vector3(-6.8, 1.15, 10.6), { fragile: false });
    physics.addProp('party_soap_1', 'soap_bottle', new THREE.Vector3(1.5, 0.03, 6.8), { fragile: false });
    physics.addProp('party_alarm_1', 'alarm_clock', new THREE.Vector3(6.8, 0.03, 4.8), { fragile: false });
    physics.addPushableCart('party_cart', 'bar_cart', new THREE.Vector3(-0.2, 0, 5.8));
  }

  // 2 Collectible Golden Spare Film Roll Pickups (+2 Shots mid-run!)
  const makeFilmMesh = (): THREE.Group => {
    const fg = new THREE.Group();
    const canister = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.34, 14),
      makeMat(0xfacc15, 0.2, 0.85),
    );
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.06, 14),
      makeMat(0x18181b, 0.4, 0.3),
    );
    cap.position.y = 0.18;
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.16, 0.02),
      makeMat(0x78350f, 0.3, 0.2),
    );
    strip.position.set(0.22, 0, 0);
    const glow = new THREE.PointLight(0xfacc15, 0.9, 3.8, 1.4);
    glow.position.y = 0.35;
    fg.add(canister, cap, strip, glow);
    return fg;
  };
  const filmPickups: FilmPickup[] = [
    { id: 'film_tiki', pos: new THREE.Vector3(-7.6, 1.28, 10.6), mesh: makeFilmMesh(), collected: false },
    { id: 'film_suite', pos: new THREE.Vector3(16.2, 1.28, -9.6), mesh: makeFilmMesh(), collected: false },
  ];
  filmPickups.forEach((fp) => {
    fp.mesh.position.copy(fp.pos);
    scene.add(fp.mesh);
  });

  // Floating Bobbing 3D World-Space Prank Toy Badges above EVERY hilarious contraption!
  const badgeEmojiMap: Partial<Record<PrankDeviceKind, [string, string]>> = {
    cake_spring: ['🍰', '#fb7185'],
    microwave_bomb: ['🍿', '#f59e0b'],
    piano_disco: ['🎹', '#a855f7'],
    champagne_avalanche: ['🥂', '#eab308'],
    tv_scandal: ['📺', '#3b82f6'],
    bed_vibrate: ['🛏️', '#ec4899'],
    spike_food: ['🌶️', '#ef4444'],
    bubble_jacuzzi: ['🫧', '#06b6d4'],
    rigged_faucet: ['🚿', '#0ea5e9'],
    dj_disco: ['🎧', '#8b5cf6'],
    light_switch: ['⚡', '#facc15'],
  };
  const prankBadges: { sprite: THREE.Sprite; baseY: number; deviceId: string }[] = [];
  for (const dev of sandboxDevices) {
    const spec = badgeEmojiMap[dev.kind];
    if (!spec) continue;
    const spr = createPrankIconBadge(spec[0], spec[1]);
    const baseY = dev.kind === 'tv_scandal' ? 2.85 : 2.15;
    spr.position.set(dev.pos.x, baseY, dev.pos.z);
    scene.add(spr);
    prankBadges.push({ sprite: spr, baseY, deviceId: dev.id });
  }

  // ==================== CRISP, SATURATED STAGE-SPECIFIC RESORT LIGHTING! ====================
  const ambientLight = new THREE.AmbientLight(
    isBlackout ? 0x1e293b : isMidnightGala ? 0xc7d2fe : isNeonParty ? 0xfce7f3 : 0xfff3e0,
    isBlackout ? 0.28 : isMidnightGala ? 0.34 : 0.44,
  );
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(
    isBlackout ? 0x1e3a8a : isMidnightGala ? 0x818cf8 : isNeonParty ? 0xf472b6 : 0xffe8cc,
    isBlackout ? 0x0f172a : 0x64748b,
    isBlackout ? 0.22 : isMidnightGala ? 0.36 : 0.44,
  );
  scene.add(hemiLight);

  // Warm Golden Sunset / Crisp Moonlight / Party Neon Key Light!
  const dirLight = new THREE.DirectionalLight(
    isMidnightGala ? 0xbae6fd : isNeonParty ? 0xfde68a : 0xfff0d4,
    isBlackout ? 0.1 : isMidnightGala ? 1.05 : 1.32,
  );
  dirLight.position.set(16, 24, 18);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.bias = -0.0005;
  dirLight.shadow.camera.left = -22;
  dirLight.shadow.camera.right = 24;
  dirLight.shadow.camera.top = 18;
  dirLight.shadow.camera.bottom = -18;
  scene.add(dirLight);

  const mainLights: THREE.PointLight[] = [];
  const mainLightBaseIntensities: number[] = [];
  const lightSpecs: [number, number, number, number, number][] = isMidnightGala
    ? [
        [-13.0, 3.1, 0.0, 0x93c5fd, 0.72],
        [-3.5, 3.1, -7.5, 0xfef08a, 0.75],
        [-2.0, 3.1, 1.2, 0x38bdf8, 0.92],
        [12.5, 3.1, -4.5, 0xfde68a, 0.88],
        [13.0, 3.1, 7.2, 0x67e8f9, 0.85],
        [-2.5, 3.5, 9.2, 0xc084fc, 0.95],
      ]
    : isNeonParty
      ? [
          [-13.0, 3.1, 0.0, 0xf9a8d4, 0.75],
          [-3.5, 3.1, -7.5, 0xfef08a, 0.75],
          [-2.0, 3.1, 1.2, 0xf472b6, 0.92],
          [12.5, 3.1, -4.5, 0xfde68a, 0.8],
          [13.0, 3.1, 7.2, 0x22d3ee, 0.92],
          [-2.5, 3.5, 9.2, 0xc084fc, 1.05],
        ]
      : [
          [-13.0, 3.1, 0.0, 0xfef3c7, 0.65], // corridor
          [-3.5, 3.1, -7.5, 0xfffbeb, 0.72], // kitchen
          [-2.0, 3.1, 1.2, 0xffedd5, 0.78], // lounge
          [12.5, 3.1, -4.5, 0xfef3c7, 0.78], // master suite
          [13.0, 3.1, 7.2, 0xbae6fd, 0.72], // spa
          [-2.5, 3.5, 9.2, 0xf9a8d4, 0.72], // sunset pool terrace
        ];
  for (const [lx, ly, lz, color, intensity] of lightSpecs) {
    const pt = new THREE.PointLight(color, isBlackout ? 0.08 : intensity, 15, 1.55);
    pt.position.set(lx, ly, lz);
    scene.add(pt);
    mainLights.push(pt);
    mainLightBaseIntensities.push(intensity);
  }

  const emergencyLights: THREE.PointLight[] = [];
  const exitGlow = new THREE.PointLight(0x34d399, isBlackout ? 2.4 : 0.75, 9, 1.5);
  exitGlow.position.set(-14.6, 2.4, 8.8);
  scene.add(exitGlow);
  emergencyLights.push(exitGlow);

  const poolGlow = new THREE.PointLight(0x22d3ee, isBlackout ? 2.2 : 1.1, 11, 1.4);
  poolGlow.position.set(-2.8, 0.8, 9.6);
  scene.add(poolGlow);
  emergencyLights.push(poolGlow);

  const lightningLight = new THREE.DirectionalLight(0x93c5fd, 0);
  lightningLight.position.set(20, 14, -4);
  scene.add(lightningLight);

  let manualLightsOff = isBlackout;
  const setMainLightsPower = (on: boolean) => {
    manualLightsOff = !on;
    const effOn = on && !isBlackout;
    mainLights.forEach((pt, idx) => {
      pt.intensity = effOn ? mainLightBaseIntensities[idx] : 0.08;
    });
    ambientLight.intensity = effOn ? 0.42 : 0.28;
    dirLight.intensity = effOn ? 1.32 : 0.1;
  };

  const setFirstPersonShellVisible = (visible: boolean) => {
    firstPersonShellGroup.visible = visible;
  };
  setFirstPersonShellVisible(false);

  return {
    stageId,
    worldBounds: { minX: -16, maxX: 20, minZ: -13, maxZ: 13 },
    colliders,
    opaqueRayTargets,
    wardrobes,
    cakeHideSpot,
    filmPickups,
    sandboxDevices,
    doorLeaf: doorPivot,
    doorCollider,
    get doorClosed() {
      return doorClosed;
    },
    tvScreenMesh,
    playerSpawnPos: new THREE.Vector3(-14.2, 0, 8.2),
    extractionDoorPos,
    doorbellPos,
    suiteEntrancePos: new THREE.Vector3(-8.8, 0, 4.1),
    evidencePos,
    evidenceMesh,
    evidenceSpiked: false,
    lootPos,
    lootMesh,
    lootCollected: false,
    receiptPos,
    receiptMesh,
    receiptCollected: false,
    chandelierMeshes,
    bedsideLampPos,
    curtains,
    poolWaterTex,
    flamingoMesh,
    foamFloodMesh,
    get foamFloodActive() {
      return foamFloodActive;
    },
    exterior,
    discoBall,
    prankBadges,
    poolCenter: new THREE.Vector3(-2.8, 0.14, 9.6),
    poolBounds: { minX: -6.7, maxX: 1.1, minZ: 7.5, maxZ: 11.7 },
    firstPersonShellGroup,
    ambientLight,
    mainLights,
    mainLightBaseIntensities,
    emergencyLights,
    lightningLight,
    get manualLightsOff() {
      return manualLightsOff;
    },
    setFirstPersonShellVisible,
    setMainLightsPower,
    setDoorClosed,
    activateFoamFlood,
  };
}
