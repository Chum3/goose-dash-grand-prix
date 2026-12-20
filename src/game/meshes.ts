import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { CaptureId, GadgetId, TwistId } from '../data/types';
import { getFaceTexture, getSignTexture, type FaceMood } from './textures';

/**
 * Sculpted Vinyl-Figurine Low-Poly Mesh Factories (RoundedBoxGeometry + LatheGeometry)
 * Zero external assets; clean drop-in factory functions for future .glb swaps.
 */

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  wigGroup: THREE.Group;
  blindStars: THREE.Group;
  tearsGroup: THREE.Group;
  creamFaceMesh: THREE.Group;
  foamBubblesGroup: THREE.Group;
  afroGroup: THREE.Group;
  xrayGroup: THREE.Group;
  flameBreathGroup: THREE.Group;
  poolRingGroup: THREE.Group;
  pizzaStackGroup?: THREE.Group;
  heldCamera?: THREE.Group;
  disguiseCart?: THREE.Group;
  skitProp?: THREE.Group;
  headAnchor: THREE.Object3D;
  speechSprite: THREE.Sprite;
  setSpeech: (text: string) => void;
  setFaceMood: (mood: FaceMood) => void;
}

export type CharacterStyle = 'player' | 'targetA' | 'targetB' | 'guard' | 'delivery';

const toonOutlineMat = new THREE.MeshBasicMaterial({
  color: 0x1e1326,
  side: THREE.BackSide,
});

function addToonOutline(mesh: THREE.Mesh, scale = 1.065): void {
  const outline = new THREE.Mesh(mesh.geometry, toonOutlineMat);
  outline.scale.setScalar(scale);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
}

function pbrMat(color: number, roughness = 0.48, metalness = 0.08): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  });
}

/**
 * Factory: Sculpted Rounded Stylized Character with dynamic Canvas expressions
 */
export function createCharacterMesh(
  style: CharacterStyle,
  options?: { withRemovableWig?: boolean; twist?: TwistId },
): CharacterRig {
  const root = new THREE.Group();
  root.name = `character_${style}`;

  const body = new THREE.Group();
  root.add(body);

  const palette: Record<
    CharacterStyle,
    { torso: number; pants: number; skin: number; hair: number; accent: number; shoes: number }
  > = {
    player: {
      torso: 0xc89f6d,
      pants: 0x334155,
      skin: 0xffd6b3,
      hair: 0x2c221e,
      accent: 0xb91c1c,
      shoes: 0x1e1b18,
    },
    targetA: {
      torso: 0x9f1239,
      pants: 0x1e293b,
      skin: 0xffd7ba,
      hair: 0x1c1917,
      accent: 0xfacc15,
      shoes: 0x292524,
    },
    targetB: {
      torso: 0xe11d48,
      pants: 0x9d174d,
      skin: 0xffe0c8,
      hair: 0x451a03,
      accent: 0xfef08a,
      shoes: 0x4c0519,
    },
    guard: {
      torso: 0x1d4ed8,
      pants: 0x0f172a,
      skin: 0xf5cba7,
      hair: 0x1f2937,
      accent: 0xfbbf24,
      shoes: 0x111827,
    },
    delivery: {
      torso: 0xfacc15,
      pants: 0x1f2937,
      skin: 0xffd5b0,
      hair: 0x27272a,
      accent: 0x0284c7,
      shoes: 0x18181b,
    },
  };

  const p = palette[style];

  // Ground contact shadow disc
  const blobShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.44, 18),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }),
  );
  blobShadow.rotation.x = -Math.PI / 2;
  blobShadow.position.y = 0.022;
  root.add(blobShadow);

  // Legs with rounded vinyl shoes
  const legGeo = new THREE.CapsuleGeometry(0.11, 0.34, 6, 10);
  const legMat = pbrMat(p.pants, 0.6);
  const shoeGeo = new RoundedBoxGeometry(0.17, 0.11, 0.29, 3, 0.04);
  const shoeMat = pbrMat(p.shoes, 0.32, 0.18);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.52, 0);
  const lLegMesh = new THREE.Mesh(legGeo, legMat);
  lLegMesh.position.y = -0.22;
  lLegMesh.castShadow = true;
  addToonOutline(lLegMesh, 1.08);
  const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
  lShoe.position.set(0, -0.46, 0.05);
  leftLeg.add(lLegMesh, lShoe);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.52, 0);
  const rLegMesh = new THREE.Mesh(legGeo, legMat);
  rLegMesh.position.y = -0.22;
  rLegMesh.castShadow = true;
  addToonOutline(rLegMesh, 1.08);
  const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rShoe.position.set(0, -0.46, 0.05);
  rightLeg.add(rLegMesh, rShoe);
  body.add(leftLeg, rightLeg);

  // Sculpted Torso + Neck with crisp Nintendo/Pixar ink outline
  const torsoGeo =
    style === 'targetB'
      ? new THREE.CylinderGeometry(0.22, 0.38, 0.76, 14)
      : new RoundedBoxGeometry(0.54, 0.66, 0.34, 4, 0.09);
  const torso = new THREE.Mesh(torsoGeo, pbrMat(p.torso, 0.55));
  torso.position.y = 0.87;
  torso.castShadow = true;
  torso.receiveShadow = true;
  addToonOutline(torso, 1.055);
  body.add(torso);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.14, 10), pbrMat(p.skin, 0.5));
  neck.position.y = 1.24;
  body.add(neck);

  // Outfit accents
  if (style === 'player') {
    const belt = new THREE.Mesh(new RoundedBoxGeometry(0.57, 0.085, 0.37, 2, 0.02), pbrMat(0x5c341d, 0.4));
    belt.position.y = 0.68;
    const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.09, 0.05, 2, 0.02), pbrMat(0xfbbf24, 0.2, 0.85));
    buckle.position.set(0, 0.68, 0.18);
    const collar = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.13, 0.36, 3, 0.04), pbrMat(0xa88153, 0.55));
    collar.position.y = 1.15;
    body.add(belt, buckle, collar);
  } else if (style === 'targetB') {
    const pearls = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.026, 8, 16), pbrMat(0xfef9c3, 0.15, 0.4));
    pearls.rotation.x = Math.PI / 2;
    pearls.position.y = 1.19;
    body.add(pearls);
  }

  const accentMesh = new THREE.Mesh(
    style === 'guard'
      ? new RoundedBoxGeometry(0.13, 0.13, 0.05, 2, 0.02)
      : new RoundedBoxGeometry(0.11, 0.32, 0.06, 2, 0.02),
    pbrMat(p.accent, 0.22, 0.72),
  );
  accentMesh.position.set(style === 'guard' ? 0.14 : 0, style === 'guard' ? 1.03 : 0.9, 0.175);
  body.add(accentMesh);

  if (style === 'delivery') {
    const bagPack = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.48, 0.36, 3, 0.06), pbrMat(0xf59e0b, 0.35));
    bagPack.position.set(0, 0.96, -0.32);
    bagPack.castShadow = true;
    const stripe = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.09, 0.38, 2, 0.02), pbrMat(0x0284c7, 0.4));
    stripe.position.set(0, 0.98, -0.32);
    body.add(bagPack, stripe);
  }

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.088, 0.35, 6, 10);
  const armMat = pbrMat(p.torso, 0.55);
  const handMat = pbrMat(p.skin, 0.5);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.35, 1.13, 0);
  const lArmMesh = new THREE.Mesh(armGeo, armMat);
  lArmMesh.position.y = -0.2;
  lArmMesh.castShadow = true;
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), handMat);
  lHand.position.y = -0.44;
  leftArm.add(lArmMesh, lHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.35, 1.13, 0);
  const rArmMesh = new THREE.Mesh(armGeo, armMat);
  rArmMesh.position.y = -0.2;
  rArmMesh.castShadow = true;
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), handMat);
  rHand.position.y = -0.44;
  rightArm.add(rArmMesh, rHand);

  let pizzaStackGroup: THREE.Group | undefined;
  if (style === 'delivery') {
    pizzaStackGroup = new THREE.Group();
    const boxColors = [0xfef3c7, 0xfecdd3, 0xe0f2fe, 0xfde68a];
    for (let i = 0; i < 4; i++) {
      const box = new THREE.Mesh(
        new RoundedBoxGeometry(0.46, 0.1, 0.46, 2, 0.015),
        pbrMat(boxColors[i], 0.6),
      );
      box.position.set((i % 2 === 0 ? 1 : -1) * 0.025, 0.06 + i * 0.105, 0);
      box.rotation.y = (i - 1.5) * 0.08;
      box.castShadow = true;
      addToonOutline(box, 1.04);
      pizzaStackGroup.add(box);
    }
    pizzaStackGroup.position.set(0, 0.92, 0.42);
    body.add(pizzaStackGroup);
  }

  if (style === 'guard') {
    const torch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.056, 0.25, 10),
      pbrMat(0x111827, 0.25, 0.75),
    );
    torch.rotation.x = Math.PI / 2;
    torch.position.set(0, -0.42, 0.14);
    rightArm.add(torch);

    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(0.78, 3.8, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(0, -0.42, 2.15);
    rightArm.add(beam);
  }

  let skitProp: THREE.Group | undefined;
  if ((style === 'targetA' || style === 'targetB') && options?.twist) {
    skitProp = new THREE.Group();
    if (options.twist === 'classic') {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.026, 0.15, 10),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85, roughness: 0.1, metalness: 0.2 }),
      );
      cup.position.y = 0.08;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.1, 6), pbrMat(0xe2e8f0, 0.15, 0.6));
      skitProp.add(cup, stem);
    } else if (options.twist === 'wrong_room') {
      const meat = new THREE.Mesh(new THREE.SphereGeometry(0.092, 8, 8), pbrMat(0xd97706, 0.7));
      meat.scale.set(1.22, 0.9, 0.9);
      meat.position.set(0, 0.06, 0.05);
      const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.14, 6), pbrMat(0xf8fafc, 0.4));
      bone.position.set(0, -0.04, 0.02);
      skitProp.add(meat, bone);
    } else if (options.twist === 'espionage') {
      const pad = new THREE.Mesh(
        new RoundedBoxGeometry(0.22, 0.15, 0.025, 2, 0.008),
        new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 1.2 }),
      );
      skitProp.add(pad);
    } else {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), pbrMat(0xf472b6, 0.4));
      const spark = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.065),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 1.5 }),
      );
      spark.position.y = 0.14;
      skitProp.add(stick, spark);
    }
    skitProp.position.set(0, -0.42, 0.16);
    rightArm.add(skitProp);
  }

  let heldCamera: THREE.Group | undefined;
  let disguiseCart: THREE.Group | undefined;
  if (style === 'player') {
    heldCamera = new THREE.Group();
    const camBody = new THREE.Mesh(new RoundedBoxGeometry(0.25, 0.16, 0.13, 3, 0.03), pbrMat(0x1e293b, 0.25, 0.6));
    const camLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.056, 0.13, 12),
      pbrMat(0x0f172a, 0.15, 0.8),
    );
    camLens.rotation.x = Math.PI / 2;
    camLens.position.z = 0.1;
    const glass = new THREE.Mesh(
      new THREE.CircleGeometry(0.044, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 }),
    );
    glass.position.z = 0.168;
    heldCamera.add(camBody, camLens, glass);
    heldCamera.position.set(0, -0.36, 0.18);
    rightArm.add(heldCamera);

    disguiseCart = createGadgetMesh('housekeeping_cart');
    disguiseCart.position.set(0, 0, 0.78);
    disguiseCart.visible = false;
    root.add(disguiseCart);
  }

  body.add(leftArm, rightArm);

  // Head — Chunkier Pixar/Nintendo chibi proportions (0.31m radius!) so hilarious expressions read clearly from 45°!
  const head = new THREE.Group();
  head.position.set(0, 1.5, 0);
  body.add(head);

  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.31, 22, 18),
    pbrMat(p.skin, options?.withRemovableWig ? 0.14 : 0.45),
  );
  headMesh.castShadow = true;
  addToonOutline(headMesh, 1.055);
  head.add(headMesh);

  // Dynamic Canvas Expression Face Plate
  const hasShades = style === 'targetA';
  const faceMat = new THREE.MeshBasicMaterial({
    map: getFaceTexture(hasShades ? 'smug' : 'calm', hasShades),
    transparent: true,
    depthWrite: false,
  });
  const faceGeo = new THREE.SphereGeometry(
    0.319,
    14,
    12,
    Math.PI * 0.2,
    Math.PI * 0.6,
    Math.PI * 0.22,
    Math.PI * 0.56,
  );
  const facePlate = new THREE.Mesh(faceGeo, faceMat);
  head.add(facePlate);

  // Hilarious 3D Whipped Cream Splat with a Cherry on Top (for CREAM_FACE prank state!)
  const creamFaceMesh = new THREE.Group();
  creamFaceMesh.visible = false;
  const creamMat = pbrMat(0xfffbeb, 0.35);
  const splatMain = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), creamMat);
  splatMain.scale.set(1.15, 0.95, 0.55);
  splatMain.position.set(0, 0, 0.26);
  const splatDrip1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), creamMat);
  splatDrip1.position.set(-0.14, -0.16, 0.25);
  const splatDrip2 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), creamMat);
  splatDrip2.position.set(0.16, -0.14, 0.25);
  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), pbrMat(0xef4444, 0.18, 0.1));
  cherry.position.set(0, 0.16, 0.34);
  creamFaceMesh.add(splatMain, splatDrip1, splatDrip2, cherry);
  head.add(creamFaceMesh);

  // Hilarious 3D Pink Soap Foam Bubbles stuck around character (for SOAKED_FOAM prank state!)
  const foamBubblesGroup = new THREE.Group();
  foamBubblesGroup.visible = false;
  const bubbleMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    roughness: 0.06,
    metalness: 0.2,
    transparent: true,
    opacity: 0.82,
  });
  [
    [-0.28, 1.35, 0.18, 0.14],
    [0.3, 1.55, 0.1, 0.17],
    [0.05, 1.85, -0.05, 0.16],
    [-0.24, 0.9, 0.24, 0.15],
    [0.26, 0.95, -0.22, 0.13],
    [0.0, 1.15, 0.28, 0.14],
  ].forEach(([bx, by, bz, br]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(br, 10, 10), bubbleMat);
    b.position.set(bx, by, bz);
    foamBubblesGroup.add(b);
  });
  body.add(foamBubblesGroup);

  let currentMood: FaceMood = hasShades ? 'smug' : 'calm';
  const setFaceMood = (mood: FaceMood) => {
    if (mood === currentMood) return;
    currentMood = mood;
    faceMat.map = getFaceTexture(mood, hasShades);
    faceMat.needsUpdate = true;
  };

  // Hair / Hat / Removable Wig
  const wigGroup = new THREE.Group();
  head.add(wigGroup);

  if (style === 'player') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.04, 18), pbrMat(0x5c4033, 0.7));
    brim.position.y = 0.18;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.21, 14), pbrMat(0x5c4033, 0.7));
    crown.position.y = 0.28;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.254, 0.254, 0.055, 14), pbrMat(0xb91c1c, 0.5));
    band.position.y = 0.21;
    wigGroup.add(brim, crown, band);
  } else if (style === 'guard') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.15, 14), pbrMat(0x1d4ed8, 0.5));
    cap.position.y = 0.22;
    const visor = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.035, 0.22, 2, 0.01), pbrMat(0x0f172a, 0.25, 0.4));
    visor.position.set(0, 0.16, 0.2);
    const emblem = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), pbrMat(0xfbbf24, 0.18, 0.9));
    emblem.position.set(0, 0.23, 0.27);
    wigGroup.add(cap, visor, emblem);
  } else if (style === 'delivery') {
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.295, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      pbrMat(0xfacc15, 0.22, 0.2),
    );
    helmet.position.y = 0.04;
    [-0.14, 0.14].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.13, 6), pbrMat(0xf59e0b, 0.3));
      ear.position.set(ex, 0.29, 0.02);
      wigGroup.add(ear);
    });
    const visor = new THREE.Mesh(
      new RoundedBoxGeometry(0.32, 0.1, 0.12, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72, roughness: 0.1 }),
    );
    visor.position.set(0, 0.09, 0.24);
    wigGroup.add(helmet, visor);
  } else if (style === 'targetA') {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      pbrMat(p.hair, 0.45),
    );
    hairCap.position.y = 0.04;
    const pomp = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.16, 0.3, 3, 0.06), pbrMat(p.hair, 0.4));
    pomp.position.set(0, 0.24, 0.08);
    pomp.rotation.x = -0.2;
    wigGroup.add(hairCap, pomp);
    if (options?.withRemovableWig) {
      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 16), pbrMat(0x312e81, 0.5));
      hatBrim.position.y = 0.28;
      const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.25, 14), pbrMat(0x312e81, 0.5));
      hatTop.position.y = 0.41;
      wigGroup.add(hatBrim, hatTop);
    }
  } else if (style === 'targetB') {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.285, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
      pbrMat(p.hair, 0.48),
    );
    hairCap.position.y = 0.03;
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 10), pbrMat(p.hair, 0.48));
    bun.position.set(0, 0.26, -0.14);
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.026, 8, 14), pbrMat(0xf43f5e, 0.4));
    ribbon.position.set(0, 0.24, -0.14);
    ribbon.rotation.x = Math.PI / 2;
    wigGroup.add(hairCap, bun, ribbon);
  }

  const blindStars = new THREE.Group();
  blindStars.position.y = 0.48;
  blindStars.visible = false;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 1.4 }),
    );
    star.position.set(Math.cos(a) * 0.38, Math.sin(a * 2) * 0.04, Math.sin(a) * 0.38);
    blindStars.add(star);
  }
  head.add(blindStars);

  const tearsGroup = new THREE.Group();
  tearsGroup.visible = false;
  [-0.09, 0.09].forEach((tx) => {
    const stream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.05, 0.45, 6),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 }),
    );
    stream.position.set(tx * 1.4, -0.14, 0.26);
    stream.rotation.z = tx < 0 ? 0.35 : -0.35;
    tearsGroup.add(stream);
  });
  head.add(tearsGroup);

  const headAnchor = new THREE.Object3D();
  headAnchor.position.set(0, 1.52, 0);
  body.add(headAnchor);

  // ==================== HILARIOU$ 3D COMEDY GAG ATTACHMENTS ====================
  // 1. Giant Charred 3D Afro Hairdo + Crackling Sparks (ELECTROCUTED state!)
  const afroGroup = new THREE.Group();
  afroGroup.visible = false;
  const afroMat = pbrMat(0x18181b, 0.92);
  const afroMain = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), afroMat);
  afroMain.position.set(0, 0.24, -0.02);
  addToonOutline(afroMain, 1.04);
  afroGroup.add(afroMain);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18 + (i % 2) * 0.04, 8, 8), afroMat);
    puff.position.set(Math.cos(a) * 0.34, 0.22 + (i % 3) * 0.09, Math.sin(a) * 0.34);
    afroGroup.add(puff);
  }
  [-0.36, 0.36, 0].forEach((lx, idx) => {
    const bolt = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.08),
      new THREE.MeshBasicMaterial({ color: idx === 1 ? 0x22d3ee : 0xfef08a }),
    );
    bolt.position.set(lx, 0.56 + (idx === 2 ? 0.12 : 0), idx === 2 ? 0.28 : 0.05);
    afroGroup.add(bolt);
  });
  head.add(afroGroup);

  // 2. Cartoon Neon X-Ray Skeleton Overlay (strobes during electrocution!)
  const xrayGroup = new THREE.Group();
  xrayGroup.visible = false;
  const xrayMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.08), xrayMat);
  spine.position.set(0, 0.88, 0.18);
  xrayGroup.add(spine);
  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.42 - r * 0.04, 0.045, 0.06), xrayMat);
    rib.position.set(0, 1.06 - r * 0.11, 0.19);
    xrayGroup.add(rib);
  }
  const skullGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.345, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 }),
  );
  skullGlow.position.set(0, 1.5, 0);
  xrayGroup.add(skullGlow);
  body.add(xrayGroup);

  // 3. Cartoon Jet-Flame Breath Cone (FIRE_MOUTH state!)
  const flameBreathGroup = new THREE.Group();
  flameBreathGroup.visible = false;
  flameBreathGroup.position.set(0, -0.07, 0.32);
  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 1.05, 10),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.85 }),
  );
  outerFlame.rotation.x = Math.PI / 2;
  outerFlame.position.z = 0.52;
  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.72, 10),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  );
  innerFlame.rotation.x = Math.PI / 2;
  innerFlame.position.z = 0.36;
  flameBreathGroup.add(outerFlame, innerFlame);
  head.add(flameBreathGroup);

  // 4. Yellow Duck Inflatable Swim Ring + Splash Crown (IN_POOL state!)
  const poolRingGroup = new THREE.Group();
  poolRingGroup.visible = false;
  const tube = new THREE.Mesh(
    new THREE.TorusGeometry(0.44, 0.13, 10, 20),
    pbrMat(0xfacc15, 0.2, 0.08),
  );
  tube.rotation.x = Math.PI / 2;
  tube.position.y = 0.65;
  addToonOutline(tube, 1.05);
  const duckHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), pbrMat(0xfacc15, 0.2));
  duckHead.position.set(0, 0.85, 0.44);
  const duckBeak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 8), pbrMat(0xf97316, 0.3));
  duckBeak.rotation.x = Math.PI / 2;
  duckBeak.position.set(0, 0.83, 0.58);
  const waterHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.54, 0.78, 22),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
  );
  waterHalo.rotation.x = -Math.PI / 2;
  waterHalo.position.y = 0.6;
  poolRingGroup.add(tube, duckHead, duckBeak, waterHalo);
  body.add(poolRingGroup);

  // 5. Living Character Speech Bubble Sprite!
  const spCanvas = document.createElement('canvas');
  spCanvas.width = 420;
  spCanvas.height = 96;
  const spCtx = spCanvas.getContext('2d')!;
  const spTex = new THREE.CanvasTexture(spCanvas);
  spTex.colorSpace = THREE.SRGBColorSpace;
  const speechSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: spTex, transparent: true, depthTest: true, depthWrite: false }),
  );
  speechSprite.position.set(0, 2.55, 0);
  speechSprite.scale.set(2.45, 0.56, 1);
  speechSprite.visible = false;
  root.add(speechSprite);

  let lastSpeech = '';
  const setSpeech = (text: string) => {
    if (!text) {
      speechSprite.visible = false;
      lastSpeech = '';
      return;
    }
    speechSprite.visible = true;
    if (text === lastSpeech) return;
    lastSpeech = text;
    spCtx.clearRect(0, 0, 420, 96);
    spCtx.fillStyle = 'rgba(255, 251, 235, 0.96)';
    spCtx.strokeStyle = '#1e1b4b';
    spCtx.lineWidth = 6;
    spCtx.beginPath();
    spCtx.roundRect(10, 10, 400, 68, 24);
    spCtx.fill();
    spCtx.stroke();
    spCtx.fillStyle = '#0f172a';
    spCtx.font = '900 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    spCtx.textAlign = 'center';
    spCtx.textBaseline = 'middle';
    spCtx.fillText(text, 210, 45);
    spTex.needsUpdate = true;
  };

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    wigGroup,
    blindStars,
    tearsGroup,
    creamFaceMesh,
    foamBubblesGroup,
    afroGroup,
    xrayGroup,
    flameBreathGroup,
    poolRingGroup,
    pizzaStackGroup,
    heldCamera,
    disguiseCart,
    skitProp,
    headAnchor,
    speechSprite,
    setSpeech,
    setFaceMood,
  };
}

export function createGuardMesh(): CharacterRig {
  return createCharacterMesh('guard');
}

export function createDeliveryMesh(): CharacterRig {
  return createCharacterMesh('delivery');
}

/**
 * Factory: First-Person 3D Held Camera Viewmodel (attached to viewfinder camera!)
 */
export function createViewmodelCamera(captureId: CaptureId): THREE.Group {
  const g = new THREE.Group();
  g.name = `viewmodel_${captureId}`;

  if (captureId === 'old_phone') {
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.095, 0.016, 3, 0.012), pbrMat(0x1e293b, 0.25, 0.6));
    const trim = new THREE.Mesh(new RoundedBoxGeometry(0.148, 0.084, 0.018, 2, 0.008), pbrMat(0x0f172a, 0.1, 0.2));
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.008, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.6 }),
    );
    led.position.set(0.055, 0.028, 0.01);
    g.add(body, trim, led);
  } else if (captureId === 'telephoto') {
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.11, 0.07, 3, 0.015), pbrMat(0x111827, 0.35, 0.4));
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.042, 0.28, 18),
      pbrMat(0xe2e8f0, 0.22, 0.5),
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.005, -0.15);
    barrel.name = 'zoom_barrel';
    const redRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.049, 0.004, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.7 }),
    );
    redRing.position.set(0, 0.005, -0.24);
    g.add(body, barrel, redRing);
  } else if (captureId === 'silent_shutter') {
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.095, 0.055, 3, 0.015), pbrMat(0xcbd5e1, 0.22, 0.8));
    const grip = new THREE.Mesh(new RoundedBoxGeometry(0.155, 0.058, 0.059, 2, 0.01), pbrMat(0x1e293b, 0.75));
    grip.position.y = -0.012;
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.007, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.8 }),
    );
    led.position.set(-0.055, 0.032, 0.028);
    g.add(body, grip, led);
  } else {
    // retro_flash: Vintage Brass Camera + Giant Chrome Flash Dish!
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.11, 0.075, 3, 0.014), pbrMat(0x451a03, 0.55));
    const brass = new THREE.Mesh(new RoundedBoxGeometry(0.156, 0.03, 0.078, 2, 0.008), pbrMat(0xf59e0b, 0.2, 0.88));
    brass.position.y = 0.045;
    const dish = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.02, 0.045, 16),
      pbrMat(0xf1f5f9, 0.12, 0.92),
    );
    dish.rotation.x = Math.PI / 2;
    dish.position.set(0.07, 0.08, -0.02);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 2.0 }),
    );
    bulb.position.set(0.07, 0.08, -0.038);
    g.add(body, brass, dish, bulb);
  }

  return g;
}

/**
 * Factory: Sculpted Boutique Furniture & Multi-Stage Setpiece Meshes
 */
export type FurnitureKind =
  | 'wardrobe'
  | 'sofa'
  | 'coffee_table'
  | 'king_bed'
  | 'evidence_table'
  | 'console_table'
  | 'pedestal'
  | 'plant'
  | 'bedside_lamp'
  | 'office_desk'
  | 'photocopier'
  | 'watercooler'
  | 'bar_cart'
  | 'swivel_chair'
  | 'dj_booth'
  | 'pool_lounger'
  | 'palm_tree'
  | 'flamingo'
  | 'tiki_bar'
  | 'light_switch'
  | 'grand_piano'
  | 'tiered_cake'
  | 'microwave_counter'
  | 'jacuzzi'
  | 'shower_faucet'
  | 'champagne_tower'
  | 'bookshelf';

export function createFurnitureMesh(kind: FurnitureKind): THREE.Group {
  const g = new THREE.Group();
  g.name = `furniture_${kind}`;

  switch (kind) {
    case 'wardrobe': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(1.42, 2.36, 0.86, 3, 0.04), pbrMat(0x6c3d22, 0.55));
      body.position.y = 1.18;
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);
      [-0.33, 0.33].forEach((dx) => {
        const door = new THREE.Mesh(new RoundedBoxGeometry(0.6, 2.1, 0.06, 2, 0.02), pbrMat(0x8a5130, 0.5));
        door.position.set(dx, 1.18, 0.43);
        g.add(door);
        for (let sy = 1.45; sy <= 1.98; sy += 0.11) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.08), pbrMat(0x4a2613, 0.6));
          slat.position.set(dx, sy, 0.44);
          g.add(slat);
        }
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), pbrMat(0xfbbf24, 0.18, 0.9));
        knob.position.set(dx < 0 ? -0.09 : 0.09, 1.15, 0.48);
        g.add(knob);
      });
      const top = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.14, 1.0, 2, 0.03), pbrMat(0x4d2a16, 0.5));
      top.position.y = 2.4;
      g.add(top);
      break;
    }

    case 'sofa': {
      const base = new THREE.Mesh(new RoundedBoxGeometry(2.62, 0.42, 1.06, 4, 0.08), pbrMat(0x0f766e, 0.78));
      base.position.y = 0.26;
      base.castShadow = true;
      base.receiveShadow = true;
      const back = new THREE.Mesh(new RoundedBoxGeometry(2.62, 0.58, 0.3, 4, 0.09), pbrMat(0x115e59, 0.78));
      back.position.set(0, 0.65, -0.39);
      back.castShadow = true;
      const armL = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.54, 1.06, 4, 0.08), pbrMat(0x115e59, 0.78));
      armL.position.set(-1.18, 0.46, 0);
      const armR = armL.clone();
      armR.position.x = 1.18;
      [-0.58, 0.58].forEach((cx) => {
        const cush = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.18, 0.8, 4, 0.06), pbrMat(0x14b8a6, 0.82));
        cush.position.set(cx, 0.51, 0.09);
        g.add(cush);
      });
      [
        [-1.18, -0.4],
        [1.18, -0.4],
        [-1.18, 0.4],
        [1.18, 0.4],
      ].forEach(([lx, lz]) => {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.025, 0.11, 8), pbrMat(0xf59e0b, 0.2, 0.88));
        foot.position.set(lx, 0.055, lz);
        g.add(foot);
      });
      g.add(base, back, armL, armR);
      break;
    }

    case 'coffee_table': {
      const top = new THREE.Mesh(new RoundedBoxGeometry(1.82, 0.1, 1.02, 3, 0.03), pbrMat(0x78350f, 0.28, 0.15));
      top.position.y = 0.48;
      top.castShadow = true;
      top.receiveShadow = true;
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.52, 0.025, 0.76),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.38, roughness: 0.06, metalness: 0.25 }),
      );
      glass.position.y = 0.54;
      g.add(top, glass);
      [
        [-0.78, -0.38],
        [0.78, -0.38],
        [-0.78, 0.38],
        [0.78, 0.38],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.44, 8), pbrMat(0xd97706, 0.22, 0.8));
        leg.position.set(lx, 0.22, lz);
        g.add(leg);
      });
      break;
    }

    case 'king_bed': {
      const frame = new THREE.Mesh(new RoundedBoxGeometry(2.62, 0.22, 2.32, 3, 0.04), pbrMat(0x5c341d, 0.5));
      frame.position.y = 0.52;
      frame.castShadow = true;
      const mattress = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.3, 2.2, 4, 0.08), pbrMat(0xf8fafc, 0.85));
      mattress.position.y = 0.75;
      mattress.castShadow = true;
      const blanket = new THREE.Mesh(new RoundedBoxGeometry(2.56, 0.18, 1.48, 4, 0.07), pbrMat(0x9f1239, 0.82));
      blanket.position.set(0, 0.86, 0.32);
      const runner = new THREE.Mesh(new RoundedBoxGeometry(2.58, 0.18, 0.42, 3, 0.04), pbrMat(0xd97706, 0.55));
      runner.position.set(0, 0.87, 0.72);
      const headboard = new THREE.Mesh(new RoundedBoxGeometry(2.78, 1.3, 0.22, 4, 0.06), pbrMat(0x6c2712, 0.5));
      headboard.position.set(0, 0.94, -1.16);
      headboard.castShadow = true;
      const goldTrim = new THREE.Mesh(new RoundedBoxGeometry(2.62, 0.08, 0.24, 2, 0.02), pbrMat(0xf59e0b, 0.18, 0.88));
      goldTrim.position.set(0, 1.54, -1.16);
      [-0.62, 0.62].forEach((px) => {
        const pillow = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.2, 0.5, 4, 0.08), pbrMat(0xfef3c7, 0.88));
        pillow.position.set(px, 0.96, -0.75);
        g.add(pillow);
      });
      [
        [-1.18, -1.02],
        [1.18, -1.02],
        [-1.18, 1.02],
        [1.18, 1.02],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), pbrMat(0x3f2312, 0.6));
        leg.position.set(lx, 0.21, lz);
        g.add(leg);
      });
      g.add(frame, mattress, blanket, runner, headboard, goldTrim);
      break;
    }

    case 'evidence_table': {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.1, 24), pbrMat(0xfef9c3, 0.25));
      top.position.y = 0.78;
      top.castShadow = true;
      top.receiveShadow = true;
      const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.92, 0.2, 24), pbrMat(0x991b1b, 0.8));
      cloth.position.y = 0.72;
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.89, 0.028, 8, 24), pbrMat(0xfbbf24, 0.2, 0.9));
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.63;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.72, 12), pbrMat(0xd97706, 0.2, 0.82));
      stem.position.y = 0.36;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 16), pbrMat(0xb45309, 0.2, 0.82));
      base.position.y = 0.04;
      g.add(top, cloth, trim, stem, base);
      break;
    }

    case 'console_table': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(1.82, 0.82, 0.62, 3, 0.03), pbrMat(0x6c3214, 0.55));
      body.position.y = 0.41;
      body.castShadow = true;
      body.receiveShadow = true;
      const top = new THREE.Mesh(new RoundedBoxGeometry(1.94, 0.08, 0.7, 3, 0.02), pbrMat(0xf8fafc, 0.15, 0.1));
      top.position.y = 0.85;
      [-0.45, 0.45].forEach((dx) => {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), pbrMat(0xfbbf24, 0.18, 0.9));
        knob.position.set(dx, 0.6, 0.33);
        g.add(knob);
      });
      g.add(body, top);
      break;
    }

    case 'pedestal': {
      const col = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.96, 0.7, 3, 0.03), pbrMat(0xf1f5f9, 0.2));
      col.position.y = 0.48;
      col.castShadow = true;
      const trim = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.07, 0.76, 2, 0.02), pbrMat(0xf59e0b, 0.18, 0.9));
      trim.position.y = 0.95;
      const cushion = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.1, 0.56, 3, 0.03), pbrMat(0x991b1b, 0.82));
      cushion.position.y = 1.02;
      g.add(col, trim, cushion);
      break;
    }

    case 'plant': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.45, 12), pbrMat(0xb45309, 0.65));
      pot.position.y = 0.225;
      g.add(pot);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.78, 6), pbrMat(i % 2 === 0 ? 0x16a34a : 0x15803d, 0.5));
        leaf.position.set(Math.cos(a) * 0.14, 0.76, Math.sin(a) * 0.14);
        leaf.rotation.z = Math.cos(a) * 0.38;
        leaf.rotation.x = Math.sin(a) * 0.38;
        g.add(leaf);
      }
      break;
    }

    case 'bedside_lamp': {
      const stand = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.62, 0.62, 3, 0.04), pbrMat(0x6c3214, 0.55));
      stand.position.y = 0.31;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.34, 12), pbrMat(0xd97706, 0.18, 0.85));
      base.position.y = 0.79;
      const shade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.28, 0.34, 16),
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.1,
          roughness: 0.55,
        }),
      );
      shade.position.y = 1.07;
      g.add(stand, base, shade);
      break;
    }

    case 'office_desk': {
      const top = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.1, 1.05, 3, 0.03), pbrMat(0x334155, 0.3, 0.2));
      top.position.y = 0.76;
      top.castShadow = true;
      const legL = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.74, 0.96, 2, 0.02), pbrMat(0x0f172a, 0.4, 0.6));
      legL.position.set(-0.92, 0.37, 0);
      const legR = legL.clone();
      legR.position.x = 0.92;
      // Glowing Dual Monitor
      const monFrame = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.48, 0.05, 2, 0.015), pbrMat(0x0f172a, 0.3, 0.5));
      monFrame.position.set(-0.2, 1.12, -0.24);
      const monScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.76, 0.4),
        new THREE.MeshBasicMaterial({ map: getSignTexture('monitor_code') }),
      );
      monScreen.position.set(-0.2, 1.12, -0.21);
      const kb = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.03, 0.16, 2, 0.01), pbrMat(0x475569, 0.4));
      kb.position.set(-0.2, 0.82, 0.14);
      g.add(top, legL, legR, monFrame, monScreen, kb);
      break;
    }

    case 'photocopier': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(1.15, 1.08, 0.86, 3, 0.04), pbrMat(0xe2e8f0, 0.32));
      body.position.y = 0.54;
      body.castShadow = true;
      const lid = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.12, 0.82, 2, 0.03), pbrMat(0x475569, 0.4));
      lid.position.y = 1.14;
      const scanLight = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.04, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.8 }),
      );
      scanLight.position.set(0, 1.07, 0.42);
      const tray = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.05, 0.46, 2, 0.01), pbrMat(0xf8fafc, 0.7));
      tray.position.set(0.76, 0.78, 0);
      g.add(body, lid, scanLight, tray);
      break;
    }

    case 'watercooler': {
      const base = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.92, 0.54, 3, 0.04), pbrMat(0xf1f5f9, 0.3));
      base.position.y = 0.46;
      const jug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.22, 0.52, 14),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, roughness: 0.08 }),
      );
      jug.position.y = 1.18;
      g.add(base, jug);
      break;
    }

    case 'bar_cart': {
      // Pushable rolling golden room-service bar cart!
      const shelf1 = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.06, 0.56, 2, 0.02), pbrMat(0xf59e0b, 0.2, 0.88));
      shelf1.position.y = 0.26;
      const shelf2 = shelf1.clone();
      shelf2.position.y = 0.78;
      const ice = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 12), pbrMat(0xe2e8f0, 0.15, 0.9));
      ice.position.set(-0.18, 0.93, 0);
      const btl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.34, 8), pbrMat(0x16a34a, 0.2));
      btl.position.set(0.18, 0.98, 0.05);
      [
        [-0.4, -0.22],
        [0.4, -0.22],
        [-0.4, 0.22],
        [0.4, 0.22],
      ].forEach(([lx, lz]) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.84, 6), pbrMat(0xf59e0b, 0.2, 0.9));
        pole.position.set(lx, 0.52, lz);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 10), pbrMat(0x1e293b, 0.6));
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(lx, 0.07, lz);
        g.add(pole, wheel);
      });
      g.add(shelf1, shelf2, ice, btl);
      break;
    }

    case 'swivel_chair': {
      // Pushable rolling office swivel chair!
      const seat = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.1, 0.56, 3, 0.04), pbrMat(0x1e293b, 0.55));
      seat.position.y = 0.48;
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.58, 0.1, 3, 0.04), pbrMat(0x0284c7, 0.55));
      back.position.set(0, 0.78, -0.25);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.38, 8), pbrMat(0x94a3b8, 0.2, 0.85));
      stem.position.y = 0.25;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.06, 5), pbrMat(0x0f172a, 0.4));
      base.position.y = 0.06;
      g.add(seat, back, stem, base);
      break;
    }

    case 'dj_booth': {
      const desk = new THREE.Mesh(new RoundedBoxGeometry(2.1, 1.05, 0.9, 3, 0.05), pbrMat(0x1e1b4b, 0.35, 0.4));
      desk.position.y = 0.525;
      const neon = new THREE.Mesh(
        new THREE.BoxGeometry(1.96, 0.12, 0.94),
        new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xf43f5e, emissiveIntensity: 1.8 }),
      );
      neon.position.y = 0.88;
      [-0.45, 0.45].forEach((tx) => {
        const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 16), pbrMat(0x0f172a, 0.2, 0.7));
        deck.position.set(tx, 1.08, 0);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.2, 0.015, 6, 16),
          new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.6 }),
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(tx, 1.11, 0);
        g.add(deck, ring);
      });
      // Twin mega speakers
      [-1.35, 1.35].forEach((sx) => {
        const spk = new THREE.Mesh(new RoundedBoxGeometry(0.55, 1.35, 0.55, 3, 0.04), pbrMat(0x0f172a, 0.5));
        spk.position.set(sx, 0.675, 0);
        const woofer = new THREE.Mesh(
          new THREE.TorusGeometry(0.18, 0.03, 8, 16),
          new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 1.4 }),
        );
        woofer.position.set(sx, 0.85, 0.28);
        g.add(spk, woofer);
      });
      g.add(desk, neon);
      break;
    }

    case 'pool_lounger': {
      const frame = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.22, 2.05, 3, 0.05), pbrMat(0xf8fafc, 0.4));
      frame.position.y = 0.2;
      const mat = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.1, 1.9, 3, 0.04), pbrMat(0x38bdf8, 0.75));
      mat.position.y = 0.34;
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.1, 0.65, 3, 0.04), pbrMat(0x38bdf8, 0.75));
      back.position.set(0, 0.54, -0.78);
      back.rotation.x = 0.6;
      g.add(frame, mat, back);
      break;
    }

    case 'palm_tree': {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 2.9, 8), pbrMat(0x78350f, 0.85));
      trunk.position.y = 1.45;
      trunk.rotation.z = 0.08;
      g.add(trunk);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.05, 1.55, 2, 0.02), pbrMat(0x16a34a, 0.55));
        frond.position.set(Math.sin(a) * 0.78, 2.85, Math.cos(a) * 0.78);
        frond.rotation.y = a;
        frond.rotation.x = 0.32;
        g.add(frond);
      }
      break;
    }

    case 'flamingo': {
      // Giant glossy inflatable pink pool flamingo!
      const pink = pbrMat(0xf472b6, 0.14, 0.15);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.24, 14, 24), pink);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.24;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.82, 10), pink);
      neck.position.set(0, 0.66, 0.58);
      neck.rotation.x = 0.22;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), pink);
      head.position.set(0, 1.06, 0.66);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 8), pbrMat(0x0f172a, 0.3));
      beak.rotation.x = Math.PI * 0.65;
      beak.position.set(0, 1.0, 0.84);
      g.add(ring, neck, head, beak);
      break;
    }

    case 'tiki_bar': {
      const counter = new THREE.Mesh(new RoundedBoxGeometry(2.6, 1.05, 0.9, 3, 0.04), pbrMat(0x78350f, 0.65));
      counter.position.y = 0.525;
      const top = new THREE.Mesh(new RoundedBoxGeometry(2.75, 0.1, 1.04, 2, 0.02), pbrMat(0xfef3c7, 0.2));
      top.position.y = 1.08;
      const neonSign = new THREE.Mesh(
        new RoundedBoxGeometry(1.5, 0.65, 0.08, 2, 0.02),
        new THREE.MeshStandardMaterial({
          map: getSignTexture('pool_neon'),
          emissive: 0xf472b6,
          emissiveMap: getSignTexture('pool_neon'),
          emissiveIntensity: 1.2,
        }),
      );
      neonSign.position.set(0, 2.25, 0);
      [-1.15, 1.15].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), pbrMat(0x92400e, 0.7));
        post.position.set(px, 1.2, 0);
        g.add(post);
      });
      g.add(counter, top, neonSign);
      break;
    }

    case 'light_switch': {
      const plate = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.28, 0.06, 2, 0.015), pbrMat(0xf8fafc, 0.3));
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.1, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.8 }),
      );
      g.add(plate, led);
      break;
    }

    case 'grand_piano': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.42, 1.55, 3, 0.05), pbrMat(0x111827, 0.12, 0.35));
      body.position.y = 0.88;
      body.castShadow = true;
      const lid = new THREE.Mesh(new RoundedBoxGeometry(1.82, 0.06, 1.46, 2, 0.02), pbrMat(0x111827, 0.1, 0.4));
      lid.position.set(0, 1.32, -0.15);
      lid.rotation.x = -0.35;
      const keysWhite = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.08, 0.32, 2, 0.01), pbrMat(0xffffff, 0.2));
      keysWhite.position.set(0, 0.82, 0.72);
      for (let kx = -0.62; kx <= 0.62; kx += 0.16) {
        const bk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.18), pbrMat(0x0f172a, 0.3));
        bk.position.set(kx, 0.86, 0.65);
        g.add(bk);
      }
      [
        [-0.78, -0.58],
        [0.78, -0.58],
        [-0.78, 0.56],
        [0.78, 0.56],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.035, 0.76, 8), pbrMat(0x111827, 0.2));
        leg.position.set(lx, 0.38, lz);
        g.add(leg);
      });
      g.add(body, lid, keysWhite);
      break;
    }

    case 'tiered_cake': {
      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.8, 20), pbrMat(0xfff1f2, 0.6));
      table.position.y = 0.4;
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.28, 18), pbrMat(0xfffbeb, 0.5));
      t1.position.y = 0.94;
      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.25, 16), pbrMat(0xfbcfe8, 0.5));
      t2.position.y = 1.2;
      const t3 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.22, 14), pbrMat(0xfffbeb, 0.5));
      t3.position.y = 1.43;
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), pbrMat(0xef4444, 0.18));
      cherry.position.y = 1.6;
      g.add(table, t1, t2, t3, cherry);
      break;
    }

    case 'microwave_counter': {
      const counter = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.88, 0.84, 3, 0.03), pbrMat(0xfef3c7, 0.45));
      counter.position.y = 0.44;
      counter.castShadow = true;
      const top = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.08, 0.9, 2, 0.02), pbrMat(0xf8fafc, 0.18));
      top.position.y = 0.9;
      const mw = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.44, 0.48, 3, 0.03), pbrMat(0xf43f5e, 0.25, 0.3));
      mw.position.set(-0.4, 1.15, -0.08);
      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(0.46, 0.3),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9 }),
      );
      glass.position.set(-0.48, 1.15, 0.17);
      g.add(counter, top, mw, glass);
      break;
    }

    case 'jacuzzi': {
      const tub = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.5, 0.68, 24), pbrMat(0xf8fafc, 0.22));
      tub.position.y = 0.34;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.14, 10, 24), pbrMat(0xe0f2fe, 0.18));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.66;
      const water = new THREE.Mesh(
        new THREE.CircleGeometry(1.28, 24),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x06b6d4,
          emissiveIntensity: 0.55,
          roughness: 0.08,
        }),
      );
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.6;
      g.add(tub, rim, water);
      break;
    }

    case 'shower_faucet': {
      const sink = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.84, 0.66, 3, 0.04), pbrMat(0xf8fafc, 0.2));
      sink.position.y = 0.42;
      const mirror = new THREE.Mesh(
        new RoundedBoxGeometry(1.1, 1.0, 0.06, 2, 0.02),
        pbrMat(0xbae6fd, 0.05, 0.85),
      );
      mirror.position.set(0, 1.5, -0.28);
      const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 8), pbrMat(0xe2e8f0, 0.12, 0.9));
      tap.position.set(0, 0.96, -0.14);
      g.add(sink, mirror, tap);
      break;
    }

    case 'champagne_tower': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.82, 20), pbrMat(0xfef3c7, 0.3));
      base.position.y = 0.41;
      g.add(base);
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.82,
        roughness: 0.06,
      });
      // 3-tier glittering champagne glass pyramid!
      const tiers: [number, number][] = [
        [0.96, 6],
        [1.18, 3],
        [1.4, 1],
      ];
      tiers.forEach(([ty, count]) => {
        for (let i = 0; i < count; i++) {
          const a = (i / Math.max(1, count)) * Math.PI * 2;
          const r = count === 1 ? 0 : count === 3 ? 0.14 : 0.28;
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.04, 0.2, 10), glassMat);
          cup.position.set(Math.cos(a) * r, ty, Math.sin(a) * r);
          g.add(cup);
        }
      });
      break;
    }

    case 'bookshelf': {
      const frame = new THREE.Mesh(new RoundedBoxGeometry(1.8, 2.2, 0.5, 3, 0.03), pbrMat(0x92400e, 0.55));
      frame.position.y = 1.1;
      frame.castShadow = true;
      g.add(frame);
      const colors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xec4899, 0x8b5cf6];
      for (let sy = 0.45; sy <= 1.8; sy += 0.45) {
        for (let bx = -0.68; bx <= 0.68; bx += 0.2) {
          const bk = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.32, 0.38),
            pbrMat(colors[Math.abs(Math.round(bx * 10 + sy * 10)) % colors.length], 0.6),
          );
          bk.position.set(bx, sy, 0.08);
          g.add(bk);
        }
      }
      break;
    }
  }

  return g;
}

/**
 * Factory: Sculpted Props (LatheGeometry Porcelain Vase, Golden Cat, Trophy, Champagne Bucket, etc.)
 */
export type PropKind =
  | 'vase'
  | 'pillow'
  | 'takeout'
  | 'alarm_clock'
  | 'wine_bottle'
  | 'cream_pie'
  | 'hot_sauce'
  | 'soap_bottle'
  | 'golden_cat'
  | 'hidden_receipt'
  | 'slipper';

let cachedVaseGeo: THREE.LatheGeometry | null = null;
function getLatheVaseGeo(): THREE.LatheGeometry {
  if (cachedVaseGeo) return cachedVaseGeo;
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.13, 0.02),
    new THREE.Vector2(0.23, 0.2),
    new THREE.Vector2(0.24, 0.36),
    new THREE.Vector2(0.14, 0.5),
    new THREE.Vector2(0.085, 0.6),
    new THREE.Vector2(0.125, 0.7),
    new THREE.Vector2(0.11, 0.71),
  ];
  cachedVaseGeo = new THREE.LatheGeometry(pts, 18);
  return cachedVaseGeo;
}

export function createPropMesh(kind: PropKind): THREE.Group {
  const g = new THREE.Group();
  g.name = `prop_${kind}`;

  switch (kind) {
    case 'vase': {
      const vaseMesh = new THREE.Mesh(getLatheVaseGeo(), pbrMat(0xf8fafc, 0.14, 0.12));
      vaseMesh.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.238, 0.238, 0.14, 18), pbrMat(0x1d4ed8, 0.16, 0.15));
      band.position.y = 0.29;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.018, 8, 18), pbrMat(0x1d4ed8, 0.16));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.7;
      g.add(vaseMesh, band, rim);
      break;
    }

    case 'pillow': {
      const mesh = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.17, 0.44, 4, 0.07), pbrMat(0xfb7185, 0.85));
      mesh.position.y = 0.1;
      mesh.castShadow = true;
      g.add(mesh);
      break;
    }

    case 'takeout': {
      const box = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.22, 0.24, 2, 0.02), pbrMat(0xfef3c7, 0.75));
      box.position.y = 0.11;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.06, 0.25), pbrMat(0xef4444, 0.6));
      band.position.y = 0.13;
      g.add(box, band);
      break;
    }

    case 'alarm_clock': {
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 16), pbrMat(0xdc2626, 0.25, 0.3));
      dial.rotation.x = Math.PI / 2;
      dial.position.y = 0.18;
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      face.position.set(0, 0.18, 0.055);
      [-0.12, 0.12].forEach((bx) => {
        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), pbrMat(0xfbbf24, 0.16, 0.9));
        bell.position.set(bx, 0.34, 0);
        g.add(bell);
      });
      g.add(dial, face);
      break;
    }

    case 'wine_bottle': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.34, 12), pbrMat(0x14532d, 0.14, 0.15));
      body.position.y = 0.17;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 0.18, 10), pbrMat(0x14532d, 0.14, 0.15));
      neck.position.y = 0.42;
      const label = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.12, 12), pbrMat(0xfef3c7, 0.6));
      label.position.y = 0.18;
      g.add(body, neck, label);
      break;
    }

    case 'cream_pie': {
      // Iconic slapstick whipped-cream pie with a red cherry on top!
      const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.07, 16), pbrMat(0xcbd5e1, 0.2, 0.85));
      tin.position.y = 0.04;
      const cream = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        pbrMat(0xfffbeb, 0.45),
      );
      cream.position.y = 0.06;
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), pbrMat(0xef4444, 0.18));
      cherry.position.y = 0.28;
      g.add(tin, cream, cherry);
      break;
    }

    case 'hot_sauce': {
      // Glowing fiery Ghost Pepper Hot Sauce bottle!
      const btl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.32, 12), pbrMat(0xdc2626, 0.18));
      btl.position.y = 0.16;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 8), pbrMat(0xfacc15, 0.3));
      cap.position.y = 0.38;
      const flame = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.065),
        new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xef4444, emissiveIntensity: 1.5 }),
      );
      flame.position.set(0, 0.17, 0.085);
      g.add(btl, cap, flame);
      break;
    }

    case 'soap_bottle': {
      // Pink mega-bubble liquid bottle!
      const btl = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.32, 0.12, 3, 0.03), pbrMat(0xf472b6, 0.25));
      btl.position.y = 0.16;
      const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8), pbrMat(0xffffff, 0.3));
      pump.position.y = 0.35;
      g.add(btl, pump);
      break;
    }

    case 'golden_cat': {
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xb45309,
        emissiveIntensity: 0.48,
        roughness: 0.12,
        metalness: 0.94,
      });
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), goldMat);
      torso.scale.set(1, 1.2, 0.9);
      torso.position.y = 0.24;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), goldMat);
      head.position.y = 0.54;
      [-0.11, 0.11].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.15, 6), goldMat);
        ear.position.set(ex, 0.72, 0);
        g.add(ear);
      });
      const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.16, 6, 8), goldMat);
      paw.position.set(0.21, 0.46, 0.08);
      paw.rotation.z = -0.35;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 8, 14), pbrMat(0xdc2626, 0.4));
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.4;
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), goldMat);
      bell.position.set(0, 0.38, 0.17);
      g.add(torso, head, paw, collar, bell);
      break;
    }

    case 'hidden_receipt': {
      const paper = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.02, 0.34),
        new THREE.MeshStandardMaterial({
          map: getSignTexture('receipt'),
          emissive: 0xf472b6,
          emissiveIntensity: 0.45,
        }),
      );
      paper.position.y = 0.02;
      g.add(paper);
      break;
    }

    case 'slipper': {
      const sole = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.04, 0.32, 2, 0.015), pbrMat(0xf8fafc, 0.7));
      const strap = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.06, 0.14, 2, 0.02), pbrMat(0x38bdf8, 0.6));
      strap.position.set(0, 0.04, 0.03);
      g.add(sole, strap);
      break;
    }
  }

  return g;
}

export function createEvidenceMesh(twist: TwistId): THREE.Group {
  const g = new THREE.Group();
  g.name = `evidence_${twist}`;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.5, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  g.add(ring);

  if (twist === 'classic') {
    const boxBase = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.12, 0.28, 3, 0.02), pbrMat(0x881337, 0.7));
    boxBase.position.set(-0.14, 0.07, 0.06);
    const boxLid = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.14, 0.05, 2, 0.015), pbrMat(0x9f1239, 0.7));
    boxLid.position.set(-0.14, 0.19, -0.07);
    boxLid.rotation.x = -0.35;
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11),
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.35,
        roughness: 0.04,
        metalness: 0.7,
      }),
    );
    diamond.position.set(-0.14, 0.21, 0.06);
    const frame = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.28, 0.04, 2, 0.01), pbrMat(0xf59e0b, 0.18, 0.9));
    frame.position.set(0.22, 0.15, -0.04);
    frame.rotation.y = -0.35;
    const photo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.22),
      new THREE.MeshBasicMaterial({ map: getSignTexture('photo_heart') }),
    );
    photo.position.set(0.22, 0.15, -0.018);
    photo.rotation.y = -0.35;
    g.add(boxBase, boxLid, diamond, frame, photo);
  } else if (twist === 'misunderstanding') {
    const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.26, 0.18, 18), pbrMat(0xfbcfe8, 0.65));
    cake.position.set(-0.12, 0.1, 0.05);
    const frosting = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 18), pbrMat(0xffffff, 0.5));
    frosting.position.set(-0.12, 0.2, 0.05);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.17, 8), pbrMat(0x38bdf8, 0.4));
    candle.position.set(-0.12, 0.3, 0.05);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.11, 8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 2.0 }),
    );
    flame.position.set(-0.12, 0.43, 0.05);
    const gift = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.24, 0.28, 3, 0.02), pbrMat(0xec4899, 0.45));
    gift.position.set(0.22, 0.13, -0.04);
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.06), pbrMat(0xfef08a, 0.3));
    ribbon.position.set(0.22, 0.13, -0.04);
    g.add(cake, frosting, candle, flame, gift, ribbon);
  } else if (twist === 'espionage') {
    const folder = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.04, 0.3),
      new THREE.MeshStandardMaterial({ map: getSignTexture('top_secret'), roughness: 0.65 }),
    );
    folder.position.set(-0.1, 0.03, 0.06);
    const usb = new THREE.Mesh(
      new RoundedBoxGeometry(0.11, 0.06, 0.26, 2, 0.015),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 1.6,
      }),
    );
    usb.position.set(-0.1, 0.09, 0.08);
    const laptopBase = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.03, 0.24, 2, 0.008), pbrMat(0x1e293b, 0.25, 0.65));
    laptopBase.position.set(0.22, 0.03, -0.04);
    const laptopScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.24, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 1.5 }),
    );
    laptopScreen.position.set(0.22, 0.15, -0.15);
    laptopScreen.rotation.x = -0.2;
    g.add(folder, usb, laptopBase, laptopScreen);
  } else {
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.36, 18), pbrMat(0xdc2626, 0.45));
    bucket.position.set(0, 0.19, 0);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.12, 18), pbrMat(0xffffff, 0.5));
    stripe.position.set(0, 0.19, 0);
    g.add(bucket, stripe);
    [
      [-0.08, 0.4, 0.05],
      [0.09, 0.42, -0.04],
      [0, 0.44, 0.08],
      [-0.06, 0.41, -0.08],
      [0.08, 0.39, 0.07],
    ].forEach(([dx, dy, dz]) => {
      const leg = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), pbrMat(0xd97706, 0.72));
      leg.scale.set(1.25, 0.85, 0.9);
      leg.position.set(dx, dy, dz);
      g.add(leg);
    });
  }

  return g;
}

export function createGadgetMesh(kind: GadgetId): THREE.Group {
  const g = new THREE.Group();
  g.name = `gadget_${kind}`;

  switch (kind) {
    case 'rubber_duck': {
      const yellow = pbrMat(0xfacc15, 0.28);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), yellow);
      body.scale.set(1, 0.8, 1.25);
      body.position.y = 0.13;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), yellow);
      head.position.set(0, 0.26, 0.11);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 8), pbrMat(0xf97316, 0.35));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.24, 0.23);
      g.add(body, head, beak);
      break;
    }

    case 'banana_peel': {
      const puddle = new THREE.Mesh(
        new THREE.CircleGeometry(0.62, 20),
        new THREE.MeshStandardMaterial({
          color: 0xbae6fd,
          transparent: true,
          opacity: 0.75,
          roughness: 0.04,
          metalness: 0.35,
        }),
      );
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.y = 0.025;
      g.add(puddle);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const peel = new THREE.Mesh(new RoundedBoxGeometry(0.095, 0.04, 0.36, 2, 0.015), pbrMat(0xfacc15, 0.3));
        peel.position.set(Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15);
        peel.rotation.y = -a + Math.PI / 2;
        peel.rotation.x = 0.3;
        g.add(peel);
      }
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 6), pbrMat(0x713f12, 0.7));
      stem.position.y = 0.12;
      g.add(stem);
      break;
    }

    case 'housekeeping_cart': {
      const frame = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.78, 0.52, 3, 0.03), pbrMat(0x475569, 0.35, 0.55));
      frame.position.y = 0.52;
      const towels = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.24, 0.36, 3, 0.04), pbrMat(0xf8fafc, 0.85));
      towels.position.set(-0.14, 1.02, 0);
      const spray = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 10), pbrMat(0x38bdf8, 0.3));
      spray.position.set(0.24, 1.01, 0.05);
      const bag = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.6, 0.44, 2, 0.03), pbrMat(0xca8a04, 0.7));
      bag.position.set(0.52, 0.56, 0);
      g.add(frame, towels, spray, bag);
      break;
    }

    case 'rc_vacuum': {
      const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.11, 20), pbrMat(0xf1f5f9, 0.18, 0.45));
      puck.position.y = 0.06;
      const topAccent = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 16), pbrMat(0x0f172a, 0.2, 0.6));
      topAccent.position.y = 0.12;
      const camTurret = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.08, 0.1, 2, 0.02), pbrMat(0xef4444, 0.3));
      camTurret.position.set(0, 0.16, 0.12);
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 2.0 }),
      );
      led.position.set(0, 0.17, 0.18);
      g.add(puck, topAccent, camTurret, led);
      break;
    }

    case 'mini_drone': {
      const core = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.1, 0.28, 3, 0.025), pbrMat(0x1e293b, 0.25, 0.6));
      const lens = new THREE.Mesh(
        new THREE.SphereGeometry(0.052, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.8 }),
      );
      lens.position.set(0, -0.04, 0.14);
      g.add(core, lens);
      const rotorOffsets: [number, number][] = [
        [-0.24, -0.22],
        [0.24, -0.22],
        [-0.24, 0.22],
        [0.24, 0.22],
      ];
      rotorOffsets.forEach(([rx, rz]) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.26), pbrMat(0x64748b, 0.3, 0.7));
        arm.position.set(rx * 0.5, 0.02, rz * 0.5);
        arm.rotation.y = Math.atan2(rx, rz);
        const blade = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 0.015, 14),
          new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.65 }),
        );
        blade.position.set(rx, 0.06, rz);
        blade.name = 'rotor';
        g.add(arm, blade);
      });
      break;
    }
  }

  return g;
}

export function createChandelierMesh(): THREE.Group {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8), pbrMat(0xd97706, 0.2, 0.9));
  rod.position.y = -0.275;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.042, 10, 22), pbrMat(0xf59e0b, 0.18, 0.9));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.58;
  g.add(rod, ring);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bulb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.095),
      new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xfde047,
        emissiveIntensity: 1.8,
      }),
    );
    bulb.position.set(Math.cos(a) * 0.58, -0.62, Math.sin(a) * 0.58);
    g.add(bulb);
  }
  return g;
}

export function createVisionConeMesh(range: number, halfAngleRad: number): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  const segs = 24;
  for (let i = 0; i <= segs; i++) {
    const a = -halfAngleRad + (i / segs) * halfAngleRad * 2;
    shape.lineTo(Math.sin(a) * range, Math.cos(a) * range);
  }
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(Math.PI / 2);

  const mat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.04;
  return mesh;
}

export function createStatusBubbleSprite(): {
  sprite: THREE.Sprite;
  setLabel: (text: string, bg: string, fg?: string) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.88, 0.88, 1);
  sprite.visible = false;

  let lastKey = '';
  const setLabel = (text: string, bg: string, fg = '#ffffff') => {
    if (!text) {
      sprite.visible = false;
      lastKey = '';
      return;
    }
    const key = `${text}|${bg}|${fg}`;
    sprite.visible = true;
    if (key === lastKey) return;
    lastKey = key;

    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(64, 54, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(48, 86);
    ctx.lineTo(64, 114);
    ctx.lineTo(80, 86);
    ctx.closePath();
    ctx.fill();

    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(64, 54, 42, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 64, 56);
    texture.needsUpdate = true;
  };

  return { sprite, setLabel };
}

/**
 * Floating bobbing 3D World-Space Prank Toy Badge (so players immediately spot every hilarious contraption!)
 */
export function createPrankIconBadge(emoji: string, bgColor = '#f59e0b'): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = '#1e1b4b';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 58, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(48, 40, 10, 0, Math.PI * 2);
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 64, 61);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  spr.scale.set(0.76, 0.76, 1);
  return spr;
}

/**
 * Retractable Mirrored Disco Ball + 4 Rotating Rainbow Floor Spotlights!
 */
export function createDiscoBallRig(): THREE.Group {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8), pbrMat(0xe2e8f0, 0.2, 0.9));
  rod.position.y = 0.7;
  const ball = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.42, 1),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xc084fc,
      emissiveIntensity: 0.8,
      roughness: 0.05,
      metalness: 0.95,
      flatShading: true,
    }),
  );
  g.add(rod, ball);

  const beamColors = [0xf43f5e, 0x38bdf8, 0xfacc15, 0x34d399];
  beamColors.forEach((col, i) => {
    const a = (i / 4) * Math.PI * 2;
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(1.4, 4.6, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.position.set(Math.cos(a) * 1.1, -2.1, Math.sin(a) * 1.1);
    beam.rotation.z = Math.cos(a) * 0.42;
    beam.rotation.x = -Math.sin(a) * 0.42;
    g.add(beam);
  });
  return g;
}

/**
 * Real 3D Living Sunset Resort Exterior around the Penthouse:
 * Animated sunset ocean plane, 3D illuminated skyline towers, swaying balcony palms,
 * floating colorful hot-air balloon & cruising neon paparazzi blimp!
 */
export interface SunsetExteriorRig {
  group: THREE.Group;
  oceanMesh: THREE.Mesh;
  blimp: THREE.Group;
  balloon: THREE.Group;
  palms: THREE.Group[];
}

export function createSunsetResortExterior(isBlackout: boolean): SunsetExteriorRig {
  const group = new THREE.Group();

  // 1. Vast Glistening Sunset Resort Ocean far below the Penthouse Tower
  const oceanGeo = new THREE.PlaneGeometry(240, 240, 24, 24);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: isBlackout ? 0x0b1730 : 0x0e7490,
    emissive: isBlackout ? 0x091020 : 0x1e3a8a,
    emissiveIntensity: 0.28,
    roughness: 0.14,
    metalness: 0.45,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.set(2, -9.5, 0);
  group.add(oceanMesh);

  // Golden sunset shimmer strip across the distant bay!
  const sunStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 95),
    new THREE.MeshBasicMaterial({
      color: isBlackout ? 0x60a5fa : 0xfde047,
      transparent: true,
      opacity: isBlackout ? 0.12 : 0.25,
    }),
  );
  sunStrip.rotation.x = -Math.PI / 2;
  sunStrip.position.set(16, -9.4, 46);
  group.add(sunStrip);

  // 2. Distant 3D Resort Skyscrapers Ring set far back on the sunset horizon!
  const towerColors = [0x4c1d95, 0x3b2f6e, 0x5b21b6, 0x2e3b7a, 0x6b21a8];
  const winMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const towerSpecs: [number, number, number, number, number][] = [
    [-54, -36, 5.5, 22, 5.5],
    [-58, -8, 5, 18, 5],
    [-50, 26, 6, 25, 6],
    [-30, 52, 6.5, 20, 6],
    [18, 54, 7, 26, 6],
    [52, 36, 6, 22, 6],
    [56, 8, 6.5, 25, 6.5],
    [52, -26, 5.5, 20, 5.5],
    [28, -50, 6.5, 23, 5.5],
    [-12, -52, 6, 19, 5.5],
  ];
  towerSpecs.forEach(([tx, tz, tw, th, td], idx) => {
    const tGroup = new THREE.Group();
    const tBody = new THREE.Mesh(
      new THREE.BoxGeometry(tw, th, td),
      pbrMat(towerColors[idx % towerColors.length], 0.65, 0.15),
    );
    tBody.position.y = -9.5 + th / 2;
    tGroup.add(tBody);

    // Subtle glowing resort window bands
    for (let wy = 2; wy < th - 3; wy += 3.8) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.1, 0.36, td + 0.1), winMat);
      strip.position.y = -7.5 + wy;
      tGroup.add(strip);
    }
    // Glowing rooftop beacon
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 8),
      new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0xf472b6 : 0x38bdf8 }),
    );
    beacon.position.y = -9.5 + th + 0.6;
    tGroup.add(beacon);

    tGroup.position.set(tx, 0, tz);
    group.add(tGroup);
  });

  // 3. Lush Swaying 3D Tropical Palm Trees hugging the Sunset Terrace Perimeter!
  const palms: THREE.Group[] = [];
  const palmSpots: [number, number][] = [
    [-11.8, 14.3],
    [6.2, 14.3],
    [19.2, 14.2],
    [21.4, -0.5],
    [-17.4, 2.0],
  ];
  palmSpots.forEach(([px, pz], idx) => {
    const palm = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.24, 3.6, 8),
      pbrMat(0x92400e, 0.8),
    );
    trunk.position.y = 1.6;
    trunk.rotation.z = idx % 2 === 0 ? 0.12 : -0.12;
    palm.add(trunk);

    const crown = new THREE.Group();
    crown.position.set(idx % 2 === 0 ? -0.2 : 0.2, 3.35, 0);
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 2.1, 5),
        pbrMat(0x16a34a, 0.55),
      );
      frond.scale.set(1.0, 1.0, 0.26);
      frond.position.set(Math.cos(a) * 0.9, 0.1, Math.sin(a) * 0.9);
      frond.rotation.z = -Math.cos(a) * 1.15;
      frond.rotation.x = Math.sin(a) * 1.15;
      crown.add(frond);
    }
    palm.add(crown);
    palm.position.set(px, -0.6, pz);
    group.add(palm);
    palms.push(palm);
  });

  // 4. Floating Striped Hot-Air Balloon drifting peacefully over the Sunset Bay!
  const balloon = new THREE.Group();
  const envColors = [0xf43f5e, 0xfacc15, 0x38bdf8, 0xfb923c];
  for (let i = 0; i < 4; i++) {
    const slice = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 14, 12, (i / 4) * Math.PI * 2, Math.PI / 2),
      pbrMat(envColors[i], 0.4),
    );
    slice.scale.set(1, 1.25, 1);
    balloon.add(slice);
  }
  const basket = new THREE.Mesh(new RoundedBoxGeometry(0.85, 0.7, 0.85, 2, 0.05), pbrMat(0x92400e, 0.8));
  basket.position.y = -3.2;
  balloon.add(basket);
  balloon.position.set(24, 10.5, 24);
  group.add(balloon);

  // 5. Cruising Neon Paparazzi Blimp ("808 LIVE!") circling in the sunset sky!
  const blimp = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1.55, 16, 12), pbrMat(0xf8fafc, 0.25, 0.2));
  hull.scale.set(2.4, 0.95, 0.95);
  const stripe = new THREE.Mesh(
    new THREE.TorusGeometry(1.52, 0.16, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
  );
  stripe.rotation.y = Math.PI / 2;
  const gondola = new THREE.Mesh(
    new RoundedBoxGeometry(1.5, 0.52, 0.62, 2, 0.08),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  gondola.position.y = -1.55;
  blimp.add(hull, stripe, gondola);
  blimp.position.set(-18, 12.5, 26);
  group.add(blimp);

  return { group, oceanMesh, blimp, balloon, palms };
}
