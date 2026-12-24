import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { fabricMat, glossMat, matteMat, metalMat, plushMat, woolMat } from './gooseArt';

/**
 * 10 Brand-New Hand-Sculpted Toybox 3D Racing Animals!
 * Every animal features Lathe/Tube/RoundedBox silhouettes, velvet plush/wool PBR sheen,
 * clearcoat double-catchlight eyes, hip-parented articulated limbs, dynamic tails/ears/wings,
 * and unmistakable iconic back-view charm during gameplay!
 */

export interface ExtraAnimalBuildResult {
  bodyY: number;
  lootPos: [number, number, number];
  cosmeticPos: [number, number, number];
  tailPivot: THREE.Group | null;
  scarfPivot: THREE.Group | null;
}

const eyeDarkMat = glossMat(0x1b1716, 0.06);
const eyeShineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const eyeScleraMat = glossMat(0xfdfaf4, 0.22);
const cheekBlushMat = matteMat(0xf499a0, 0.9);

function addSparkleEye(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  radius = 0.038,
  irisColor = 0x1b1716,
  withSclera = false,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const side = x >= 0 ? 1 : -1;

  if (withSclera) {
    const sc = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.38, 12, 10), eyeScleraMat);
    sc.scale.set(1.0, 1.08, 0.72);
    g.add(sc);
  }
  const irisMat = irisColor === 0x1b1716 ? eyeDarkMat : glossMat(irisColor, 0.08);
  const iris = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), irisMat);
  iris.scale.set(0.95, 1.08, 0.85);
  iris.position.z = withSclera ? radius * 0.42 : 0;
  g.add(iris);

  if (irisColor !== 0x1b1716) {
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.56, 10, 8), eyeDarkMat);
    pupil.scale.set(0.62, 1.15, 0.6);
    pupil.position.z = (withSclera ? radius * 0.42 : 0) + radius * 0.62;
    g.add(pupil);
  }

  const glint1 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.36, 8, 8), eyeShineMat);
  glint1.position.set(-side * radius * 0.24, radius * 0.34, radius * (withSclera ? 1.18 : 0.78));
  const glint2 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.18, 6, 6), eyeShineMat);
  glint2.position.set(side * radius * 0.26, -radius * 0.24, radius * (withSclera ? 1.15 : 0.76));
  g.add(glint1, glint2);

  parent.add(g);
  return g;
}

function addRosyCheek(parent: THREE.Object3D, x: number, y: number, z: number, rx = 0.055, ry = 0.034): void {
  const cheek = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cheekBlushMat);
  cheek.scale.set(rx, ry, 0.02);
  cheek.position.set(x, y, z);
  cheek.rotation.y = x > 0 ? 0.35 : -0.35;
  parent.add(cheek);
}

export type ExtraAnimalSpecies =
  | 'cat'
  | 'duck'
  | 'fox'
  | 'panda'
  | 'penguin'
  | 'frog'
  | 'hamster'
  | 'shiba'
  | 'owl'
  | 'bull'
  | 'capybara'
  | 'kangaroo'
  | 'hedgehog'
  | 'alpaca'
  | 'koala'
  | 'raccoon'
  | 'flamingo'
  | 'polarbear'
  | 'squirrel'
  | 'hippo';

export function buildExtraAnimalBody(
  species: ExtraAnimalSpecies,
  bodyGroup: THREE.Group,
  headGroup: THREE.Group,
  legs: THREE.Group[],
  extras: THREE.Group[],
  eyes: THREE.Group[],
): ExtraAnimalBuildResult {
  let tailPivot: THREE.Group | null = null;
  let scarfPivot: THREE.Group | null = null;

  if (species === 'cat') {
    // 🐱 ORANGE CHONKY TABBY CAT — Plump marmalade loaf, upright striped tail, emerald slit eyes, gold bell collar!
    bodyGroup.position.y = 0.46;
    const orange = plushMat(0xf09a42, 0.78);
    const stripe = plushMat(0xc46922, 0.82);
    const cream = plushMat(0xfff7ea, 0.8);
    const pink = glossMat(0xf29ca8, 0.3);
    const collarMat = fabricMat(0xd6453b);
    const gold = metalMat(0xf7cc4c);

    for (const [lx, lz] of [[-0.2, 0.28], [0.2, 0.28], [-0.21, -0.28], [0.21, -0.28]] as [number, number][]) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.17, lz);
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.16, 8, 12), orange);
      limb.position.y = -0.08;
      limb.castShadow = true;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), cream);
      paw.scale.set(1, 0.72, 1.15);
      paw.position.set(0, -0.21, 0.02);
      lg.add(limb, paw);
      bodyGroup.add(lg);
      legs.push(lg);
    }

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.39, 24, 18), orange);
    torso.scale.set(0.96, 0.88, 1.24);
    torso.castShadow = true;
    torso.receiveShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), cream);
    belly.scale.set(0.9, 0.75, 1.15);
    belly.position.set(0, -0.09, 0.08);
    bodyGroup.add(torso, belly);

    // Tabby back stripes!
    [-0.18, 0.0, 0.18].forEach((sz) => {
      const st = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.036, 8, 18, Math.PI * 0.9), stripe);
      st.position.set(0, 0.06, sz);
      st.rotation.z = Math.PI * 0.05;
      bodyGroup.add(st);
    });

    // Iconic Tall Curved Striped Cat Tail (waves happily from behind!)
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.14, -0.44);
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.24, -0.16),
      new THREE.Vector3(0, 0.52, -0.1),
      new THREE.Vector3(0, 0.64, -0.2),
    ]);
    const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 18, 0.058, 10, false), orange);
    tailMesh.castShadow = true;
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), cream);
    tailTip.position.set(0, 0.64, -0.2);
    tailPivot.add(tailMesh, tailTip);
    bodyGroup.add(tailPivot);

    // Red Collar + Gleaming Gold Jingle Bell!
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.042, 8, 20), collarMat);
    collar.rotation.x = Math.PI / 2 + 0.3;
    collar.position.set(0, 0.14, 0.35);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), gold);
    bell.position.set(0, 0.05, 0.54);
    bodyGroup.add(collar, bell);

    headGroup.position.set(0, 0.3, 0.4);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), orange);
    skull.scale.set(1.12, 0.96, 1.0);
    skull.castShadow = true;
    skull.receiveShadow = true;
    [-0.11, 0.11].forEach((cx) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), cream);
      puff.position.set(cx, -0.07, 0.2);
      headGroup.add(puff);
    });
    // Forehead tabby "M" stripes
    [-0.06, 0, 0.06].forEach((fx) => {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.08, 4, 6), stripe);
      m.position.set(fx, 0.16, 0.23);
      m.rotation.x = -0.35;
      headGroup.add(m);
    });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.042, 3), pink);
    nose.rotation.x = Math.PI;
    nose.position.set(0, -0.02, 0.295);
    eyes.push(addSparkleEye(headGroup, -0.115, 0.05, 0.245, 0.044, 0x45b868));
    eyes.push(addSparkleEye(headGroup, 0.115, 0.05, 0.245, 0.044, 0x45b868));
    addRosyCheek(headGroup, -0.175, -0.02, 0.22, 0.052, 0.03);
    addRosyCheek(headGroup, 0.175, -0.02, 0.22, 0.052, 0.03);
    // Pointy cat ears + whiskers!
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.19, 0.2, -0.01);
      eg.rotation.z = -side * 0.24;
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 4), orange);
      ear.scale.set(1.0, 1.0, 0.55);
      ear.position.y = 0.08;
      ear.castShadow = true;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 4), pink);
      inner.scale.set(1, 1, 0.4);
      inner.position.set(0, 0.06, 0.03);
      eg.add(ear, inner);
      headGroup.add(eg);
      extras.push(eg);
      // 2 whisker strands each side
      [-0.02, -0.065].forEach((wy, wi) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 5), matteMat(0xfdfaf4));
        w.rotation.z = Math.PI / 2 + side * (wi === 0 ? -0.1 : 0.12);
        w.position.set(side * 0.24, wy, 0.21);
        headGroup.add(w);
      });
    });
    headGroup.add(skull, nose);
    return { bodyY: 0.46, lootPos: [0, 0.34, 0.16], cosmeticPos: [0, 0.3, 0.02], tailPivot, scarfPivot };
  }

  if (species === 'duck') {
    // 🦆 SURFER RUBBER DUCK — Sunny yellow plush body, red-white striped swim ring, teal surf goggles!
    bodyGroup.position.y = 0.45;
    const yellow = plushMat(0xffd43b, 0.72);
    const warmYel = plushMat(0xf5bc24, 0.78);
    const orange = glossMat(0xf57324, 0.2);
    const ringRed = glossMat(0xe84c3d, 0.2);
    const ringWhite = glossMat(0xfffdf8, 0.22);
    const goggleTeal = glossMat(0x2ebcd4, 0.14);

    [-0.15, 0.15].forEach((lx) => {
      const fg = new THREE.Group();
      fg.position.set(lx, -0.18, 0.02);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.14, 6, 10), orange);
      shin.position.y = -0.09;
      shin.castShadow = true;
      const flipper = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.06, 0.03, 6), orange);
      flipper.scale.set(1.1, 1, 1.35);
      flipper.position.set(0, -0.22, 0.08);
      fg.add(shin, flipper);
      bodyGroup.add(fg);
      legs.push(fg);
    });

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 18), yellow);
    torso.scale.set(0.98, 0.86, 1.24);
    torso.castShadow = true;
    torso.receiveShadow = true;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 12), warmYel);
    tail.rotation.x = -Math.PI * 0.65;
    tail.position.set(0, 0.12, -0.45);
    tail.castShadow = true;

    // Iconic Glossy Striped Swim-Ring Floatie around Duck's plump tummy!
    const floatie = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.115, 14, 28), ringRed);
    floatie.rotation.x = Math.PI / 2;
    floatie.scale.set(1.0, 1.15, 1.0);
    floatie.position.y = -0.02;
    floatie.castShadow = true;
    for (let s = 0; s < 4; s++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.118, 12, 8, Math.PI * 0.18), ringWhite);
      band.rotation.x = Math.PI / 2;
      band.rotation.z = (s * Math.PI) / 2;
      band.scale.set(1.0, 1.15, 1.0);
      band.position.y = -0.02;
      bodyGroup.add(band);
    }
    bodyGroup.add(torso, tail, floatie);

    // Flapping Plush Duck Wings
    [-1, 1].forEach((side) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.32, 0.1, -0.02);
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), warmYel);
      w.scale.set(0.3, 0.65, 1.28);
      w.position.set(side * 0.04, 0, -0.04);
      w.castShadow = true;
      wg.add(w);
      bodyGroup.add(wg);
      extras.push(wg);
    });

    headGroup.position.set(0, 0.34, 0.25);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 18), yellow);
    skull.scale.set(1.02, 0.96, 1.06);
    skull.castShadow = true;
    skull.receiveShadow = true;
    // Cute duck head hair tuft!
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 8), warmYel);
    tuft.position.set(0, 0.27, 0.02);
    tuft.rotation.x = -0.25;
    // Rounded wide orange duckbill!
    const bill = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.14, 8, 14), orange);
    bill.rotation.z = Math.PI / 2;
    bill.scale.set(0.65, 1.12, 1.25);
    bill.position.set(0, -0.02, 0.26);
    bill.castShadow = true;
    eyes.push(addSparkleEye(headGroup, -0.11, 0.05, 0.21, 0.038));
    eyes.push(addSparkleEye(headGroup, 0.11, 0.05, 0.21, 0.038));
    addRosyCheek(headGroup, -0.155, -0.02, 0.2, 0.048, 0.03);
    addRosyCheek(headGroup, 0.155, -0.02, 0.2, 0.048, 0.03);

    // Retro Teal Swim Goggles resting on forehead!
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.022, 6, 22), fabricMat(0x283742));
    strap.rotation.x = Math.PI / 2 - 0.32;
    strap.position.set(0, 0.13, 0.0);
    [-0.085, 0.085].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.016, 8, 16), ringWhite);
      rim.position.set(gx, 0.16, 0.185);
      rim.rotation.x = -0.35;
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.058, 14), goggleTeal);
      lens.position.set(gx, 0.16, 0.195);
      lens.rotation.x = -0.35;
      headGroup.add(rim, lens);
    });
    headGroup.add(skull, tuft, bill, strap);
    return { bodyY: 0.45, lootPos: [0, 0.28, 0.2], cosmeticPos: [0, 0.26, 0.0], tailPivot, scarfPivot };
  }

  if (species === 'fox') {
    // 🦊 SLY RED FOX — Sleek russet coat, huge fluffy white-tipped brush tail, black-tipped ears, emerald scarf!
    bodyGroup.position.y = 0.46;
    const russet = plushMat(0xe66a2e, 0.78);
    const cream = plushMat(0xfff9f0, 0.8);
    const darkSock = plushMat(0x2c2726, 0.82);
    const scarfMat = fabricMat(0x3a9465);

    for (const [lx, lz] of [[-0.18, 0.3], [0.18, 0.3], [-0.19, -0.3], [0.19, -0.3]] as [number, number][]) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.17, lz);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.12, 8, 10), russet);
      upper.position.y = -0.05;
      upper.castShadow = true;
      const sock = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.12, 8, 10), darkSock);
      sock.position.y = -0.17;
      sock.castShadow = true;
      lg.add(upper, sock);
      bodyGroup.add(lg);
      legs.push(lg);
    }

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.35, 22, 18), russet);
    torso.scale.set(0.86, 0.84, 1.34);
    torso.castShadow = true;
    torso.receiveShadow = true;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), cream);
    chest.scale.set(0.95, 1.0, 0.8);
    chest.position.set(0, 0.01, 0.38);
    bodyGroup.add(torso, chest);

    // Enormous Luxurious Plumed White-Tipped Fox Tail!! (Iconic rear silhouette!)
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.08, -0.45);
    const tailMain = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), russet);
    tailMain.scale.set(0.88, 0.88, 1.95);
    tailMain.position.set(0, 0.06, -0.34);
    tailMain.rotation.x = 0.18;
    tailMain.castShadow = true;
    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 14), woolMat(0xfffbf4));
    tailTip.rotation.x = -Math.PI * 0.5 + 0.18;
    tailTip.position.set(0, 0.13, -0.78);
    tailTip.castShadow = true;
    tailPivot.add(tailMain, tailTip);
    bodyGroup.add(tailPivot);

    // Emerald Adventurer Bandana Scarf with Fluttering Tail!
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.048, 8, 20), scarfMat);
    scarfRing.rotation.x = Math.PI / 2 + 0.32;
    scarfRing.position.set(0, 0.16, 0.36);
    scarfPivot = new THREE.Group();
    scarfPivot.position.set(0, 0.18, 0.24);
    const sTail = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.04, 0.42, 2, 0.015), scarfMat);
    sTail.position.set(0.08, 0.02, -0.2);
    sTail.rotation.y = 0.2;
    scarfPivot.add(sTail);
    bodyGroup.add(scarfRing, scarfPivot);

    headGroup.position.set(0, 0.3, 0.43);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.255, 22, 18), russet);
    skull.scale.set(1.14, 0.92, 1.02);
    skull.castShadow = true;
    skull.receiveShadow = true;
    // Cheek ruffs + pointed fox snout!
    [-0.16, 0.16].forEach((cx) => {
      const ruff = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 8), cream);
      ruff.rotation.z = cx > 0 ? -Math.PI / 2 : Math.PI / 2;
      ruff.position.set(cx * 1.15, -0.05, 0.12);
      headGroup.add(ruff);
    });
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 14), cream);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.04, 0.31);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), eyeDarkMat);
    nose.position.set(0, -0.025, 0.45);
    eyes.push(addSparkleEye(headGroup, -0.105, 0.05, 0.22, 0.036, 0xd48e24));
    eyes.push(addSparkleEye(headGroup, 0.105, 0.05, 0.22, 0.036, 0xd48e24));
    addRosyCheek(headGroup, -0.15, -0.02, 0.21, 0.046, 0.028);
    addRosyCheek(headGroup, 0.15, -0.02, 0.21, 0.046, 0.028);
    // Tall Black-Tipped Fox Ears!
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.18, 0.19, -0.02);
      eg.rotation.z = -side * 0.22;
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 8), russet);
      ear.scale.set(1, 1, 0.52);
      ear.position.y = 0.12;
      ear.castShadow = true;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.13, 8), darkSock);
      tip.scale.set(1, 1, 0.54);
      tip.position.y = 0.22;
      const inn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.17, 6), cream);
      inn.scale.set(1, 1, 0.35);
      inn.position.set(0, 0.09, 0.03);
      eg.add(ear, tip, inn);
      headGroup.add(eg);
      extras.push(eg);
    });
    headGroup.add(skull, snout, nose);
    return { bodyY: 0.46, lootPos: [0, 0.32, 0.18], cosmeticPos: [0, 0.27, 0.0], tailPivot, scarfPivot };
  }

  if (species === 'panda') {
    // 🐼 KUNG-FU ROUNDS PANDA — Plump white belly, charcoal shoulder wrap, crimson martial headband, bamboo sprig!
    bodyGroup.position.y = 0.5;
    const white = plushMat(0xfdfbf6, 0.8);
    const black = plushMat(0x282b30, 0.8);
    const bandRed = fabricMat(0xd63e32);
    const bambooGreen = glossMat(0x5da846, 0.3);

    for (const [lx, lz] of [[-0.24, 0.28], [0.24, 0.28], [-0.24, -0.28], [0.24, -0.28]] as [number, number][]) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.2, lz);
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.14, 8, 12), black);
      limb.position.y = -0.1;
      limb.castShadow = true;
      lg.add(limb);
      bodyGroup.add(lg);
      legs.push(lg);
    }

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.47, 24, 20), white);
    torso.scale.set(1.05, 0.96, 1.18);
    torso.castShadow = true;
    torso.receiveShadow = true;
    // Signature Black Panda Shoulder Saddle!
    const shoulder = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.125, 12, 24), black);
    shoulder.rotation.x = Math.PI / 2 + 0.12;
    shoulder.position.set(0, 0.08, 0.18);
    shoulder.castShadow = true;
    // Cute white pom tail
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.04, -0.54);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), black);
    tail.position.z = -0.05;
    tailPivot.add(tail);
    bodyGroup.add(torso, shoulder, tailPivot);

    headGroup.position.set(0, 0.3, 0.42);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.31, 24, 18), white);
    skull.scale.set(1.12, 0.98, 1.0);
    skull.castShadow = true;
    skull.receiveShadow = true;
    // Oval black panda eye patches!
    [-1, 1].forEach((side) => {
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), black);
      patch.scale.set(0.95, 1.25, 0.45);
      patch.rotation.z = side * 0.32;
      patch.position.set(side * 0.125, 0.05, 0.25);
      headGroup.add(patch);
      // Round black panda ears
      const eg = new THREE.Group();
      eg.position.set(side * 0.23, 0.24, -0.02);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), black);
      ear.scale.set(1, 1, 0.65);
      ear.castShadow = true;
      eg.add(ear);
      headGroup.add(eg);
      extras.push(eg);
    });
    eyes.push(addSparkleEye(headGroup, -0.12, 0.055, 0.285, 0.035, 0x1b1716, true));
    eyes.push(addSparkleEye(headGroup, 0.12, 0.055, 0.285, 0.035, 0x1b1716, true));
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), eyeDarkMat);
    nose.scale.set(1.3, 0.85, 0.8);
    nose.position.set(0, -0.04, 0.31);
    addRosyCheek(headGroup, -0.19, -0.04, 0.24, 0.054, 0.034);
    addRosyCheek(headGroup, 0.19, -0.04, 0.24, 0.054, 0.034);

    // Kung-Fu Crimson Headband with Animated Fluttering Twin Ribbons!
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.036, 8, 24), bandRed);
    headband.rotation.x = Math.PI / 2 - 0.12;
    headband.position.y = 0.15;
    scarfPivot = new THREE.Group();
    scarfPivot.position.set(0, 0.16, -0.3);
    [-0.07, 0.07].forEach((rx, idx) => {
      const rib = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.026, 0.42, 2, 0.01), bandRed);
      rib.position.set(rx, -0.04 * idx, -0.2);
      rib.rotation.y = idx === 0 ? -0.2 : 0.22;
      scarfPivot!.add(rib);
    });
    headGroup.add(headband, scarfPivot);

    // Bamboo Sprig tucked jauntily in mouth!
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 8), bambooGreen);
    stalk.rotation.set(0.2, 0, -1.15);
    stalk.position.set(0.14, -0.09, 0.29);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), bambooGreen);
    leaf.scale.set(1.6, 0.3, 0.65);
    leaf.position.set(0.27, -0.05, 0.32);
    headGroup.add(skull, nose, stalk, leaf);
    return { bodyY: 0.5, lootPos: [0, 0.36, 0.18], cosmeticPos: [0, 0.32, 0.0], tailPivot, scarfPivot };
  }

  if (species === 'penguin') {
    // 🐧 SKIING PENGUIN CHICK — Tuxedo navy coat, snow teardrop tummy, pom-pom knit beanie, mini yellow skis on back!
    bodyGroup.position.y = 0.44;
    const navy = plushMat(0x273549, 0.72);
    const snow = plushMat(0xfdfeff, 0.76);
    const goldBlush = plushMat(0xffbd4a, 0.8);
    const orange = glossMat(0xf4842c, 0.22);
    const beanieBlue = fabricMat(0x3ca6d6);
    const skiYellow = glossMat(0xffd23f, 0.18);

    [-0.14, 0.14].forEach((lx) => {
      const fg = new THREE.Group();
      fg.position.set(lx, -0.2, 0.02);
      const foot = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.055, 0.22, 3, 0.025), orange);
      foot.position.set(0, -0.2, 0.06);
      foot.castShadow = true;
      fg.add(foot);
      bodyGroup.add(fg);
      legs.push(fg);
    });

    // Plump Teardrop Penguin Torso
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.32, 14, 22), navy);
    torso.scale.set(1.02, 1.0, 0.96);
    torso.position.y = 0.12;
    torso.castShadow = true;
    torso.receiveShadow = true;
    const tummy = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.28, 12, 18), snow);
    tummy.scale.set(0.95, 0.96, 0.65);
    tummy.position.set(0, 0.09, 0.17);
    const neckGlow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), goldBlush);
    neckGlow.scale.set(1.05, 0.42, 0.65);
    neckGlow.position.set(0, 0.31, 0.18);

    // Crossed Miniature Yellow Skis strapped onto Penguin's back!! (Unmistakable from behind!)
    [-1, 1].forEach((side) => {
      const ski = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.72, 0.028, 2, 0.012), skiYellow);
      ski.position.set(side * 0.02, 0.14, -0.33);
      ski.rotation.z = side * 0.32;
      ski.castShadow = true;
      bodyGroup.add(ski);
    });
    bodyGroup.add(torso, tummy, neckGlow);

    // Sleek Flipper Wings!
    [-1, 1].forEach((side) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.32, 0.24, 0.02);
      const fl = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.32, 8, 10), navy);
      fl.scale.set(0.45, 1.0, 1.15);
      fl.rotation.z = side * 0.25;
      fl.position.set(side * 0.04, -0.14, 0);
      fl.castShadow = true;
      wg.add(fl);
      bodyGroup.add(wg);
      extras.push(wg);
    });

    headGroup.position.set(0, 0.48, 0.04);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.245, 22, 18), navy);
    skull.castShadow = true;
    skull.receiveShadow = true;
    // White heart-shaped face mask
    [-0.08, 0.08].forEach((fx) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), snow);
      m.scale.set(0.95, 1.05, 0.6);
      m.position.set(fx, -0.02, 0.17);
      headGroup.add(m);
    });
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.19, 12), orange);
    beak.rotation.x = Math.PI / 2 + 0.1;
    beak.scale.set(1.1, 1, 0.65);
    beak.position.set(0, -0.03, 0.28);
    eyes.push(addSparkleEye(headGroup, -0.1, 0.05, 0.22, 0.035));
    eyes.push(addSparkleEye(headGroup, 0.1, 0.05, 0.22, 0.035));
    addRosyCheek(headGroup, -0.145, -0.02, 0.21, 0.046, 0.028);
    addRosyCheek(headGroup, 0.145, -0.02, 0.21, 0.046, 0.028);

    // Cozy Knitted Sky-Blue Pom-Pom Beanie!
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.048, 10, 22), woolMat(0xffffff));
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 0.14;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), beanieBlue);
    cap.position.y = 0.15;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), woolMat(0xffffff));
    pom.position.y = 0.39;
    headGroup.add(skull, beak, cuff, cap, pom);
    return { bodyY: 0.44, lootPos: [0, 0.32, 0.18], cosmeticPos: [0, 0.42, 0.0], tailPivot, scarfPivot };
  }

  if (species === 'frog') {
    // 🐸 SPRING FROG — Glossy leaf-green body, giant dome perch-eyes, puffy cream throat, lily-pad hat!
    bodyGroup.position.y = 0.42;
    const green = glossMat(0x52bd48, 0.32);
    const darkGreen = glossMat(0x3a9436, 0.38);
    const bellyCream = matteMat(0xeef5be, 0.72);
    const lilyMat = matteMat(0x46a648, 0.7);
    const flowerPink = glossMat(0xff7fa4, 0.24);

    // Front little arms + HUGE coiled spring hind frog legs!
    const fOffsets: [number, number, boolean][] = [
      [-0.24, 0.26, false],
      [0.24, 0.26, false],
      [-0.3, -0.2, true],
      [0.3, -0.2, true],
    ];
    for (const [lx, lz, isHind] of fOffsets) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.1, lz);
      const thigh = new THREE.Mesh(
        new THREE.SphereGeometry(isHind ? 0.145 : 0.075, 12, 10),
        isHind ? darkGreen : green,
      );
      thigh.scale.set(0.85, 0.9, isHind ? 1.45 : 1.0);
      thigh.position.y = -0.06;
      thigh.castShadow = true;
      const web = new THREE.Mesh(new THREE.CylinderGeometry(isHind ? 0.13 : 0.075, 0.05, 0.03, 5), green);
      web.scale.set(1.1, 1, 1.4);
      web.position.set(0, -0.22, isHind ? 0.12 : 0.06);
      lg.add(thigh, web);
      bodyGroup.add(lg);
      legs.push(lg);
    }

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.4, 22, 18), green);
    torso.scale.set(1.12, 0.82, 1.15);
    torso.castShadow = true;
    torso.receiveShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), bellyCream);
    belly.scale.set(1.05, 0.7, 1.05);
    belly.position.set(0, -0.1, 0.08);
    bodyGroup.add(torso, belly);

    headGroup.position.set(0, 0.26, 0.24);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3, 22, 18), green);
    skull.scale.set(1.22, 0.76, 1.04);
    skull.castShadow = true;
    skull.receiveShadow = true;
    const throat = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), bellyCream);
    throat.scale.set(1.15, 0.72, 0.92);
    throat.position.set(0, -0.11, 0.14);
    // Iconic Giant Perched Frog Dome Eyes on top of head!
    [-0.17, 0.17].forEach((ex) => {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), green);
      dome.position.set(ex, 0.22, 0.1);
      dome.castShadow = true;
      headGroup.add(dome);
      eyes.push(addSparkleEye(headGroup, ex, 0.24, 0.19, 0.058, 0x1b1716, true));
    });
    addRosyCheek(headGroup, -0.24, -0.02, 0.2, 0.062, 0.036);
    addRosyCheek(headGroup, 0.24, -0.02, 0.2, 0.062, 0.036);

    // Cute Lily-Pad Hat with Pink Lotus Blossom!
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.03, 20, 1, false, 0.25, Math.PI * 1.85), lilyMat);
    pad.position.set(0, 0.32, -0.06);
    pad.rotation.x = -0.14;
    pad.castShadow = true;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), flowerPink);
      pet.scale.set(1, 0.6, 1.4);
      pet.position.set(Math.cos(a) * 0.06 - 0.1, 0.37, Math.sin(a) * 0.06 - 0.08);
      headGroup.add(pet);
    }
    headGroup.add(skull, throat, pad);
    return { bodyY: 0.42, lootPos: [0, 0.38, 0.12], cosmeticPos: [0, 0.36, -0.04], tailPivot, scarfPivot };
  }

  if (species === 'hamster') {
    // 🐹 CHUBBY HAMSTER — Ultra-round honey puffball, giant stuffed white cheeks, sunflower-seed backpack!
    bodyGroup.position.y = 0.4;
    const honey = plushMat(0xf0b254, 0.8);
    const cream = plushMat(0xfffaf0, 0.82);
    const pink = glossMat(0xf59ea8, 0.34);
    const bagMat = fabricMat(0x5d8d58);

    for (const [lx, lz] of [[-0.17, 0.2], [0.17, 0.2], [-0.18, -0.2], [0.18, -0.2]] as [number, number][]) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.16, lz);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), pink);
      paw.scale.set(1, 0.72, 1.25);
      paw.position.y = -0.14;
      paw.castShadow = true;
      lg.add(paw);
      bodyGroup.add(lg);
      legs.push(lg);
    }

    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.41, 24, 20), honey);
    ball.scale.set(1.06, 0.96, 1.12);
    ball.castShadow = true;
    ball.receiveShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 14), cream);
    belly.position.set(0, -0.05, 0.1);
    const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.45, 6, 10), plushMat(0xc47e28, 0.82));
    stripe.rotation.x = Math.PI / 2;
    stripe.position.set(0, 0.36, -0.02);
    // Tiny cute green seed satchel backpack!
    const pack = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.22, 0.16, 4, 0.06), bagMat);
    pack.position.set(0, 0.18, -0.38);
    pack.rotation.x = -0.35;
    pack.castShadow = true;
    const seed = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 8), glossMat(0x2d3238, 0.2));
    seed.position.set(0.04, 0.32, -0.38);
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.05, -0.46);
    const nub = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), pink);
    tailPivot.add(nub);
    bodyGroup.add(ball, belly, stripe, pack, seed, tailPivot);

    headGroup.position.set(0, 0.2, 0.32);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.25, 22, 18), honey);
    skull.scale.set(1.1, 0.96, 0.98);
    skull.castShadow = true;
    skull.receiveShadow = true;
    // GIANT stuffed white hamster food-pouch cheeks!!
    [-0.17, 0.17].forEach((cx) => {
      const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), cream);
      pouch.scale.set(1.08, 0.96, 0.95);
      pouch.position.set(cx, -0.06, 0.16);
      pouch.castShadow = true;
      headGroup.add(pouch);
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), pink);
    nose.position.set(0, -0.02, 0.26);
    eyes.push(addSparkleEye(headGroup, -0.105, 0.065, 0.22, 0.04));
    eyes.push(addSparkleEye(headGroup, 0.105, 0.065, 0.22, 0.04));
    addRosyCheek(headGroup, -0.22, -0.03, 0.22, 0.055, 0.036);
    addRosyCheek(headGroup, 0.22, -0.03, 0.22, 0.055, 0.036);
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.18, 0.19, 0.0);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), honey);
      ear.scale.set(1, 1, 0.45);
      const inn = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), pink);
      inn.scale.set(1, 1, 0.4);
      inn.position.z = 0.025;
      eg.add(ear, inn);
      headGroup.add(eg);
      extras.push(eg);
    });
    headGroup.add(skull, nose);
    return { bodyY: 0.4, lootPos: [0, 0.3, 0.14], cosmeticPos: [0, 0.26, 0.0], tailPivot, scarfPivot };
  }

  if (species === 'shiba') {
    // 🐕 DRIFT RACER SHIBA INU — Taller athletic golden Shiba, donut curled tail, aviator goggles & racing scarf!
    bodyGroup.position.y = 0.5;
    const gold = plushMat(0xe8a048, 0.78);
    const cream = plushMat(0xfffaf2, 0.82);
    const scarfMat = fabricMat(0x2868b8);
    const goggleBrass = metalMat(0xe8bc48);
    const lensBlue = glossMat(0x42c2eb, 0.12);

    for (const [lx, lz] of [[-0.2, 0.33], [0.2, 0.33], [-0.21, -0.33], [0.21, -0.33]] as [number, number][]) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.18, lz);
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.2, 8, 12), gold);
      limb.position.y = -0.1;
      limb.castShadow = true;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), cream);
      paw.position.set(0, -0.24, 0.02);
      lg.add(limb, paw);
      bodyGroup.add(lg);
      legs.push(lg);
    }

    const torso = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.44, 0.96, 6, 0.2), gold);
    torso.castShadow = true;
    torso.receiveShadow = true;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), cream);
    chest.position.set(0, -0.02, 0.42);
    // Iconic Curled Donut Shiba Tail resting over rump!!
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.22, -0.45);
    const donut = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.075, 10, 18), gold);
    donut.rotation.y = Math.PI / 2;
    donut.position.set(0, 0.08, -0.06);
    donut.castShadow = true;
    tailPivot.add(donut);
    bodyGroup.add(torso, chest, tailPivot);

    // Cobalt Racing Scarf with Fluttering Tail!
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.048, 8, 20), scarfMat);
    scarfRing.rotation.x = Math.PI / 2 + 0.32;
    scarfRing.position.set(0, 0.16, 0.38);
    scarfPivot = new THREE.Group();
    scarfPivot.position.set(0, 0.2, 0.26);
    const sEnd = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.04, 0.46, 2, 0.015), scarfMat);
    sEnd.position.set(-0.08, 0.02, -0.22);
    scarfPivot.add(sEnd);
    bodyGroup.add(scarfRing, scarfPivot);

    headGroup.position.set(0, 0.34, 0.44);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.27, 22, 18), gold);
    skull.scale.set(1.08, 0.96, 1.02);
    skull.castShadow = true;
    skull.receiveShadow = true;
    [-0.13, 0.13].forEach((cx) => {
      const j = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), cream);
      j.position.set(cx, -0.07, 0.2);
      headGroup.add(j);
    });
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), cream);
    snout.scale.set(1.05, 0.82, 1.32);
    snout.position.set(0, -0.05, 0.28);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), eyeDarkMat);
    nose.position.set(0, -0.015, 0.42);
    eyes.push(addSparkleEye(headGroup, -0.11, 0.055, 0.24, 0.036));
    eyes.push(addSparkleEye(headGroup, 0.11, 0.055, 0.24, 0.036));
    [-0.1, 0.1].forEach((bx) => {
      const brow = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), cream);
      brow.scale.set(1.3, 0.72, 0.55);
      brow.position.set(bx, 0.135, 0.235);
      headGroup.add(brow);
    });
    // Retro Aviator Goggles perched on Shiba's forehead!
    const gStrap = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.022, 6, 22), fabricMat(0x4a3425));
    gStrap.rotation.x = Math.PI / 2 - 0.35;
    gStrap.position.set(0, 0.15, -0.01);
    [-0.09, 0.09].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 8, 16), goggleBrass);
      rim.position.set(gx, 0.18, 0.21);
      rim.rotation.x = -0.35;
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.062, 14), lensBlue);
      lens.position.set(gx, 0.18, 0.22);
      lens.rotation.x = -0.35;
      headGroup.add(rim, lens);
    });
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.19, 0.2, -0.02);
      eg.rotation.z = -side * 0.22;
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.21, 6), gold);
      ear.scale.set(1, 1, 0.55);
      ear.position.y = 0.09;
      ear.castShadow = true;
      eg.add(ear);
      headGroup.add(eg);
      extras.push(eg);
    });
    headGroup.add(skull, snout, nose, gStrap);
    return { bodyY: 0.5, lootPos: [0, 0.36, 0.16], cosmeticPos: [0, 0.3, 0.0], tailPivot, scarfPivot };
  }

  if (species === 'owl') {
    // 🦉 SCHOLAR OWL — Plump chestnut plumage, cream heart facial disc, golden round spectacles, mortarboard cap!
    bodyGroup.position.y = 0.48;
    const brown = plushMat(0x8e6242, 0.8);
    const darkBrown = plushMat(0x69452c, 0.84);
    const cream = plushMat(0xfaefd8, 0.8);
    const gold = metalMat(0xf2ca52);
    const capMat = fabricMat(0x27303b);

    [-0.14, 0.14].forEach((lx) => {
      const fg = new THREE.Group();
      fg.position.set(lx, -0.22, 0.02);
      const talon = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.12, 6, 8), glossMat(0xe89b32, 0.28));
      talon.rotation.x = Math.PI / 2;
      talon.position.set(0, -0.18, 0.06);
      fg.add(talon);
      bodyGroup.add(fg);
      legs.push(fg);
    });

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), brown);
    torso.scale.set(0.98, 1.12, 0.96);
    torso.position.y = 0.08;
    torso.castShadow = true;
    torso.receiveShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 14), cream);
    belly.scale.set(0.95, 1.05, 0.65);
    belly.position.set(0, 0.04, 0.21);
    const tail = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.08, 0.3, 2, 0.03), darkBrown);
    tail.position.set(0, -0.14, -0.38);
    tail.rotation.x = -0.35;
    bodyGroup.add(torso, belly, tail);

    // Wide Soaring Owl Wings!
    [-1, 1].forEach((side) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.34, 0.18, -0.02);
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), darkBrown);
      wing.scale.set(0.26, 0.82, 1.38);
      wing.position.set(side * 0.04, -0.05, -0.06);
      wing.castShadow = true;
      wg.add(wing);
      bodyGroup.add(wg);
      extras.push(wg);
    });

    headGroup.position.set(0, 0.48, 0.06);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.27, 22, 18), brown);
    skull.scale.set(1.08, 0.94, 0.96);
    skull.castShadow = true;
    skull.receiveShadow = true;
    // Cream owl facial discs
    [-0.1, 0.1].forEach((fx) => {
      const disc = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), cream);
      disc.scale.set(1, 1, 0.45);
      disc.position.set(fx, 0.02, 0.21);
      headGroup.add(disc);
    });
    eyes.push(addSparkleEye(headGroup, -0.105, 0.04, 0.24, 0.052, 0xf2a829));
    eyes.push(addSparkleEye(headGroup, 0.105, 0.04, 0.24, 0.052, 0xf2a829));
    // Gold Round Scholar Spectacles!
    [-0.105, 0.105].forEach((gx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 8, 18), gold);
      ring.position.set(gx, 0.04, 0.28);
      headGroup.add(ring);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.016, 0.016), gold);
    bridge.position.set(0, 0.05, 0.28);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 6), glossMat(0xf0a024, 0.24));
    beak.rotation.x = Math.PI / 2 + 0.35;
    beak.position.set(0, -0.03, 0.28);
    // Ear feather tufts
    [-1, 1].forEach((side) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.19, 6), darkBrown);
      tuft.position.set(side * 0.2, 0.22, 0.0);
      tuft.rotation.z = -side * 0.42;
      headGroup.add(tuft);
    });
    // Scholar Mortarboard Graduation Cap + Gold Tassel!
    const board = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.032, 0.38, 2, 0.01), capMat);
    board.position.y = 0.27;
    board.rotation.y = Math.PI / 4;
    board.castShadow = true;
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.025, 0.18, 6), gold);
    tassel.position.set(0.22, 0.2, 0.08);
    headGroup.add(skull, bridge, beak, board, tassel);
    return { bodyY: 0.48, lootPos: [0, 0.34, 0.14], cosmeticPos: [0, 0.31, 0.0], tailPivot, scarfPivot };
  }

  if (species === 'capybara') {
    bodyGroup.position.y = 0.45;
    const fur = plushMat(0x9c724e, 0.84);
    const darkFur = plushMat(0x6e4e34, 0.86);
    const orangeFruit = glossMat(0xf58426, 0.24);
    const leafMat = matteMat(0x56a64b, 0.72);
    for (const [lx, lz] of [[-0.22, 0.28], [0.22, 0.28], [-0.22, -0.3], [0.22, -0.3]] as [number, number][]) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.17, lz);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.15, 8, 12), darkFur);
      leg.position.y = -0.09;
      leg.castShadow = true;
      lg.add(leg);
      bodyGroup.add(lg);
      legs.push(lg);
    }
    const loaf = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.5, 1.02, 6, 0.24), fur);
    loaf.castShadow = true;
    loaf.receiveShadow = true;
    const towel = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.08, 0.34, 3, 0.03), fabricMat(0xfdf7ea));
    towel.position.set(0, 0.26, -0.12);
    bodyGroup.add(loaf, towel);
    headGroup.position.set(0, 0.28, 0.48);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.36, 0.56, 5, 0.16), fur);
    skull.castShadow = true;
    const snout = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.26, 0.22, 4, 0.09), darkFur);
    snout.position.set(0, -0.04, 0.26);
    eyes.push(addSparkleEye(headGroup, -0.16, 0.06, 0.12, 0.034));
    eyes.push(addSparkleEye(headGroup, 0.16, 0.06, 0.12, 0.034));
    [-0.16, 0.16].forEach((ex) => {
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.025, 0.05), fur);
      lid.position.set(ex, 0.09, 0.13);
      headGroup.add(lid);
    });
    addRosyCheek(headGroup, -0.18, -0.02, 0.16, 0.05, 0.032);
    addRosyCheek(headGroup, 0.18, -0.02, 0.16, 0.05, 0.032);
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.18, 0.18, -0.12);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), darkFur);
      ear.scale.set(0.7, 1.0, 0.5);
      eg.add(ear);
      headGroup.add(eg);
      extras.push(eg);
    });
    const yuzu = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), orangeFruit);
    yuzu.scale.set(1.08, 0.88, 1.08);
    yuzu.position.set(0, 0.26, 0.02);
    yuzu.castShadow = true;
    const yLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), leafMat);
    yLeaf.scale.set(1.4, 0.35, 0.7);
    yLeaf.position.set(0.06, 0.36, 0.02);
    yLeaf.rotation.z = 0.35;
    headGroup.add(skull, snout, yuzu, yLeaf);
    return { bodyY: 0.45, lootPos: [0, 0.28, 0.18], cosmeticPos: [0, 0.38, 0.02], tailPivot, scarfPivot };
  }

  if (species === 'kangaroo') {
    bodyGroup.position.y = 0.52;
    const fur = plushMat(0xd69048, 0.8);
    const cream = plushMat(0xfbeed6, 0.82);
    const gloveRed = glossMat(0xdc382c, 0.25);
    const legSpecs: [number, number, boolean][] = [[-0.2, 0.24, false], [0.2, 0.24, false], [-0.24, -0.22, true], [0.24, -0.22, true]];
    for (const [lx, lz, isBack] of legSpecs) {
      const lg = new THREE.Group();
      lg.position.set(lx, isBack ? -0.18 : -0.02, lz);
      if (isBack) {
        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.22, 8, 12), fur);
        thigh.position.y = -0.12;
        thigh.castShadow = true;
        const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.26, 8, 10), fur);
        foot.rotation.x = Math.PI / 2;
        foot.position.set(0, -0.28, 0.14);
        lg.add(thigh, foot);
      } else {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 6, 10), fur);
        arm.rotation.x = -0.6;
        arm.position.set(0, -0.05, 0.08);
        const glove = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), gloveRed);
        glove.position.set(0, -0.1, 0.2);
        glove.castShadow = true;
        lg.add(arm, glove);
      }
      bodyGroup.add(lg);
      legs.push(lg);
    }
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), fur);
    torso.scale.set(0.92, 1.12, 1.12);
    torso.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), cream);
    belly.position.set(0, -0.04, 0.16);
    const joey = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), fur);
    joey.position.set(0, -0.02, 0.44);
    const jEarL = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.07, 4, 6), fur);
    jEarL.position.set(-0.06, 0.09, 0.44);
    const jEarR = jEarL.clone();
    jEarR.position.x = 0.06;
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.12, -0.36);
    const tCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.14, -0.32), new THREE.Vector3(0, -0.06, -0.68)]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 12, 0.09, 8, false), fur);
    tail.castShadow = true;
    tailPivot.add(tail);
    bodyGroup.add(torso, belly, joey, jEarL, jEarR, tailPivot);
    headGroup.position.set(0, 0.42, 0.28);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), fur);
    skull.scale.set(0.94, 0.96, 1.24);
    skull.castShadow = true;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), eyeDarkMat);
    nose.position.set(0, -0.02, 0.3);
    eyes.push(addSparkleEye(headGroup, -0.11, 0.06, 0.2, 0.036));
    eyes.push(addSparkleEye(headGroup, 0.11, 0.06, 0.2, 0.036));
    addRosyCheek(headGroup, -0.14, -0.02, 0.18, 0.048, 0.03);
    addRosyCheek(headGroup, 0.14, -0.02, 0.18, 0.048, 0.03);
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.13, 0.2, -0.04);
      eg.rotation.z = -side * 0.22;
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.22, 6, 10), fur);
      ear.position.y = 0.14;
      eg.add(ear);
      headGroup.add(eg);
      extras.push(eg);
    });
    headGroup.add(skull, nose);
    return { bodyY: 0.52, lootPos: [0, 0.24, 0.2], cosmeticPos: [0, 0.26, 0.0], tailPivot, scarfPivot };
  }

  if (species === 'hedgehog') {
    bodyGroup.position.y = 0.4;
    const quillMat = plushMat(0x5e4232, 0.86);
    const tipMat = plushMat(0x8c6850, 0.82);
    const cream = plushMat(0xf8e9d2, 0.8);
    const shoeRed = glossMat(0xe54236, 0.22);
    for (const [lx, lz] of [[-0.18, 0.22], [0.18, 0.22], [-0.19, -0.22], [0.19, -0.22]] as [number, number][]) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.16, lz);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.1, 6, 8), cream);
      leg.position.y = -0.06;
      const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.09, 0.22, 3, 0.035), shoeRed);
      shoe.position.set(0, -0.17, 0.04);
      shoe.castShadow = true;
      lg.add(leg, shoe);
      bodyGroup.add(lg);
      legs.push(lg);
    }
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 16), cream);
    body.scale.set(1.04, 0.92, 1.15);
    body.castShadow = true;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), quillMat);
    shell.scale.set(1.04, 0.96, 1.18);
    shell.position.set(0, 0.04, -0.05);
    shell.castShadow = true;
    bodyGroup.add(body, shell);
    for (let i = 0; i < 16; i++) {
      const row = Math.floor(i / 4);
      const col = (i % 4) - 1.5;
      const q = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.28, 6), i % 2 === 0 ? quillMat : tipMat);
      q.position.set(col * 0.19, 0.34 - row * 0.06, 0.05 - row * 0.16);
      q.rotation.set(-0.78 - row * 0.15, 0, -col * 0.26);
      q.castShadow = true;
      bodyGroup.add(q);
    }
    headGroup.position.set(0, 0.12, 0.38);
    bodyGroup.add(headGroup);
    const face = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 16), cream);
    face.rotation.x = Math.PI / 2;
    face.position.set(0, -0.02, 0.12);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), eyeDarkMat);
    nose.position.set(0, -0.02, 0.33);
    eyes.push(addSparkleEye(headGroup, -0.11, 0.05, 0.14, 0.036));
    eyes.push(addSparkleEye(headGroup, 0.11, 0.05, 0.14, 0.036));
    addRosyCheek(headGroup, -0.15, -0.02, 0.14, 0.045, 0.03);
    addRosyCheek(headGroup, 0.15, -0.02, 0.14, 0.045, 0.03);
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.18, 0.14, -0.02);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), tipMat);
      ear.scale.set(0.9, 1.0, 0.45);
      eg.add(ear);
      headGroup.add(eg);
      extras.push(eg);
    });
    headGroup.add(face, nose);
    return { bodyY: 0.4, lootPos: [0, 0.2, 0.26], cosmeticPos: [0, 0.22, -0.04], tailPivot, scarfPivot };
  }

  if (species === 'alpaca') {
    bodyGroup.position.y = 0.56;
    const wool = woolMat(0xfdf7eb);
    const ponchoRed = fabricMat(0xd64f42);
    const ponchoGold = fabricMat(0xf0bd42);
    const ponchoTeal = fabricMat(0x3a9498);
    for (const [lx, lz] of [[-0.2, 0.28], [0.2, 0.28], [-0.2, -0.28], [0.2, -0.28]] as [number, number][]) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.22, lz);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.28, 8, 10), wool);
      leg.position.y = -0.16;
      leg.castShadow = true;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.066, 0.07, 8), eyeDarkMat);
      hoof.position.y = -0.32;
      lg.add(leg, hoof);
      bodyGroup.add(lg);
      legs.push(lg);
    }
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 16), wool);
    torso.scale.set(0.95, 0.94, 1.28);
    torso.castShadow = true;
    const poncho = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.24, 0.56, 3, 0.08), ponchoRed);
    poncho.position.set(0, 0.18, -0.02);
    const stripeA = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.07, 0.16, 2, 0.02), ponchoGold);
    stripeA.position.set(0, 0.22, -0.02);
    const stripeB = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.06, 0.08, 2, 0.02), ponchoTeal);
    stripeB.position.set(0, 0.16, 0.18);
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.1, -0.5);
    tailPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), wool));
    bodyGroup.add(torso, poncho, stripeA, stripeB, tailPivot);
    headGroup.position.set(0, 0.34, 0.34);
    bodyGroup.add(headGroup);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.54, 14), wool);
    neck.position.set(0, 0.24, 0.02);
    neck.castShadow = true;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), wool);
    skull.position.set(0, 0.54, 0.08);
    skull.scale.set(0.95, 0.96, 1.15);
    const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), wool);
    bangs.position.set(0, 0.68, 0.14);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), plushMat(0xf2dcc8, 0.8));
    snout.position.set(0, 0.49, 0.28);
    eyes.push(addSparkleEye(headGroup, -0.1, 0.56, 0.24, 0.034));
    eyes.push(addSparkleEye(headGroup, 0.1, 0.56, 0.24, 0.034));
    addRosyCheek(headGroup, -0.14, 0.5, 0.22, 0.044, 0.028);
    addRosyCheek(headGroup, 0.14, 0.5, 0.22, 0.044, 0.028);
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.14, 0.72, 0.02);
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 6, 8), wool);
      ear.position.y = 0.08;
      eg.add(ear);
      headGroup.add(eg);
      extras.push(eg);
    });
    headGroup.add(neck, skull, bangs, snout);
    return { bodyY: 0.56, lootPos: [0, 0.48, 0.34], cosmeticPos: [0, 0.76, 0.08], tailPivot, scarfPivot };
  }

  if (species === 'koala') {
    bodyGroup.position.y = 0.46;
    const grey = plushMat(0x969fa8, 0.84);
    const white = woolMat(0xf8f9fb);
    const noseMat = glossMat(0x282c34, 0.18);
    const leafMat = matteMat(0x5ea66a, 0.72);
    for (const [lx, lz] of [[-0.22, 0.24], [0.22, 0.24], [-0.22, -0.26], [0.22, -0.26]] as [number, number][]) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.17, lz);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.15, 8, 12), grey);
      leg.position.y = -0.1;
      leg.castShadow = true;
      lg.add(leg);
      bodyGroup.add(lg);
      legs.push(lg);
    }
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.41, 22, 18), grey);
    torso.scale.set(1.02, 0.96, 1.14);
    torso.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), white);
    belly.position.set(0, -0.05, 0.14);
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.52, 6), matteMat(0x7c5a3c));
    twig.position.set(0.06, 0.32, -0.16);
    twig.rotation.z = -0.35;
    for (let lf = 0; lf < 4; lf++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), leafMat);
      leaf.scale.set(1.3, 0.35, 0.85);
      leaf.position.set(-0.04 + lf * 0.07, 0.38 + (lf % 2) * 0.08, -0.2 - lf * 0.03);
      bodyGroup.add(leaf);
    }
    bodyGroup.add(torso, belly, twig);
    headGroup.position.set(0, 0.28, 0.36);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), grey);
    skull.scale.set(1.08, 0.96, 0.98);
    skull.castShadow = true;
    const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.09, 6, 10), noseMat);
    nose.position.set(0, -0.02, 0.26);
    eyes.push(addSparkleEye(headGroup, -0.12, 0.05, 0.23, 0.036));
    eyes.push(addSparkleEye(headGroup, 0.12, 0.05, 0.23, 0.036));
    addRosyCheek(headGroup, -0.17, -0.03, 0.21, 0.05, 0.032);
    addRosyCheek(headGroup, 0.17, -0.03, 0.21, 0.05, 0.032);
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.27, 0.14, -0.02);
      const outer = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), grey);
      outer.scale.set(1.0, 1.0, 0.45);
      const fluff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), white);
      fluff.scale.set(1.0, 1.0, 0.42);
      fluff.position.z = 0.035;
      eg.add(outer, fluff);
      headGroup.add(eg);
      extras.push(eg);
    });
    headGroup.add(skull, nose);
    return { bodyY: 0.46, lootPos: [0, 0.12, 0.3], cosmeticPos: [0, 0.28, 0.0], tailPivot, scarfPivot };
  }

  if (species === 'raccoon') {
    bodyGroup.position.y = 0.45;
    const grey = plushMat(0x88847e, 0.82);
    const dark = plushMat(0x32343a, 0.84);
    const cream = plushMat(0xf5f2eb, 0.8);
    const scarfGreen = fabricMat(0x4a9b62);
    for (const [lx, lz] of [[-0.2, 0.26], [0.2, 0.26], [-0.2, -0.28], [0.2, -0.28]] as [number, number][]) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.17, lz);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.16, 8, 10), dark);
      leg.position.y = -0.09;
      leg.castShadow = true;
      lg.add(leg);
      bodyGroup.add(lg);
      legs.push(lg);
    }
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 16), grey);
    torso.scale.set(0.98, 0.94, 1.24);
    torso.castShadow = true;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.052, 8, 18), scarfGreen);
    collar.rotation.x = Math.PI / 2 + 0.25;
    collar.position.set(0, 0.14, 0.34);
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.04, -0.46);
    for (let s = 0; s < 5; s++) {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(0.135 - s * 0.012, 12, 10), s % 2 === 0 ? grey : dark);
      seg.position.set(0, 0.05 + s * 0.03, -0.08 - s * 0.12);
      seg.castShadow = true;
      tailPivot.add(seg);
    }
    bodyGroup.add(torso, collar, tailPivot);
    headGroup.position.set(0, 0.26, 0.42);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), grey);
    skull.scale.set(1.12, 0.94, 1.0);
    const mask = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.14, 0.14, 3, 0.05), dark);
    mask.position.set(0, 0.04, 0.19);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 12), cream);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.05, 0.26);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), eyeDarkMat);
    nose.position.set(0, -0.04, 0.39);
    eyes.push(addSparkleEye(headGroup, -0.11, 0.05, 0.25, 0.036, 0x1b1716, true));
    eyes.push(addSparkleEye(headGroup, 0.11, 0.05, 0.25, 0.036, 0x1b1716, true));
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.19, 0.2, -0.02);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.17, 10), grey);
      ear.rotation.z = -side * 0.22;
      eg.add(ear);
      headGroup.add(eg);
      extras.push(eg);
    });
    headGroup.add(skull, mask, snout, nose);
    return { bodyY: 0.45, lootPos: [0, 0.08, 0.36], cosmeticPos: [0, 0.26, 0.0], tailPivot, scarfPivot };
  }

  if (species === 'flamingo') {
    bodyGroup.position.y = 0.56;
    const pink = plushMat(0xf58ca0, 0.76);
    const lightPink = plushMat(0xfdc2ce, 0.78);
    const legPink = glossMat(0xe86e86, 0.32);
    const beakTip = glossMat(0x24262e, 0.18);
    [-0.14, 0.14].forEach((lx) => {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.2, 0.0);
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.36, 8), legPink);
      shin.position.y = -0.16;
      const foot = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.08, 3), legPink);
      foot.rotation.x = Math.PI / 2;
      foot.position.set(0, -0.34, 0.06);
      lg.add(shin, foot);
      bodyGroup.add(lg);
      legs.push(lg);
    });
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), pink);
    torso.scale.set(0.88, 0.9, 1.32);
    torso.castShadow = true;
    const tutu = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.22, 16), lightPink);
    tutu.position.set(0, -0.06, -0.08);
    bodyGroup.add(torso, tutu);
    [-1, 1].forEach((side) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.28, 0.08, 0.02);
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), lightPink);
      wing.scale.set(0.32, 0.85, 1.65);
      wing.position.set(side * 0.08, -0.04, -0.1);
      wing.castShadow = true;
      wg.add(wing);
      bodyGroup.add(wg);
      extras.push(wg);
    });
    headGroup.position.set(0, 0.22, 0.34);
    bodyGroup.add(headGroup);
    const neckCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.26, -0.08), new THREE.Vector3(0, 0.56, 0.04), new THREE.Vector3(0, 0.72, 0.14)]);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 14, 0.072, 10, false), pink);
    neck.castShadow = true;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), pink);
    skull.position.set(0, 0.74, 0.16);
    const beakBase = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.16, 10), lightPink);
    beakBase.rotation.x = Math.PI / 2 + 0.35;
    beakBase.position.set(0, 0.71, 0.32);
    const beakHook = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.14, 8), beakTip);
    beakHook.rotation.x = Math.PI - 0.15;
    beakHook.position.set(0, 0.62, 0.39);
    eyes.push(addSparkleEye(headGroup, -0.1, 0.77, 0.26, 0.03));
    eyes.push(addSparkleEye(headGroup, 0.1, 0.77, 0.26, 0.03));
    headGroup.add(neck, skull, beakBase, beakHook);
    return { bodyY: 0.56, lootPos: [0, 0.65, 0.38], cosmeticPos: [0, 0.89, 0.16], tailPivot, scarfPivot };
  }

  if (species === 'polarbear') {
    bodyGroup.position.y = 0.52;
    const snowFur = plushMat(0xf4f8fc, 0.82);
    const iceBlue = fabricMat(0x52a8dc);
    for (const [lx, lz] of [[-0.27, 0.3], [0.27, 0.3], [-0.27, -0.32], [0.27, -0.32]] as [number, number][]) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.2, lz);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.19, 8, 12), snowFur);
      leg.position.y = -0.12;
      leg.castShadow = true;
      lg.add(leg);
      bodyGroup.add(lg);
      legs.push(lg);
    }
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.49, 24, 20), snowFur);
    torso.scale.set(1.08, 0.96, 1.24);
    torso.castShadow = true;
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.075, 10, 22), iceBlue);
    scarfRing.rotation.x = Math.PI / 2 + 0.25;
    scarfRing.position.set(0, 0.18, 0.42);
    scarfPivot = new THREE.Group();
    scarfPivot.position.set(0, 0.26, 0.34);
    const scarfEnd = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.045, 0.44, 2, 0.02), iceBlue);
    scarfEnd.position.set(0.16, 0.1, -0.24);
    scarfPivot.add(scarfEnd);
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.08, -0.6);
    tailPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), snowFur));
    bodyGroup.add(torso, scarfRing, scarfPivot, tailPivot);
    headGroup.position.set(0, 0.32, 0.5);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 16), snowFur);
    skull.scale.set(1.06, 0.96, 1.06);
    skull.castShadow = true;
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), snowFur);
    muzzle.scale.set(1.05, 0.86, 1.25);
    muzzle.position.set(0, -0.06, 0.26);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), eyeDarkMat);
    nose.position.set(0, -0.01, 0.4);
    eyes.push(addSparkleEye(headGroup, -0.13, 0.07, 0.26, 0.036));
    eyes.push(addSparkleEye(headGroup, 0.13, 0.07, 0.26, 0.036));
    addRosyCheek(headGroup, -0.19, -0.01, 0.23, 0.056, 0.035);
    addRosyCheek(headGroup, 0.19, -0.01, 0.23, 0.056, 0.035);
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.22, 0.23, -0.02);
      eg.add(new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), snowFur));
      headGroup.add(eg);
      extras.push(eg);
    });
    headGroup.add(skull, muzzle, nose);
    return { bodyY: 0.52, lootPos: [0, 0.16, 0.38], cosmeticPos: [0, 0.3, 0.0], tailPivot, scarfPivot };
  }

  if (species === 'squirrel') {
    bodyGroup.position.y = 0.42;
    const auburn = plushMat(0xc46432, 0.8);
    const cream = plushMat(0xfdf2dc, 0.82);
    const acornCap = matteMat(0x6c482c, 0.86);
    const acornNut = glossMat(0x9c6838, 0.32);
    for (const [lx, lz] of [[-0.16, 0.22], [0.16, 0.22], [-0.18, -0.22], [0.18, -0.22]] as [number, number][]) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.16, lz);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.13, 6, 10), auburn);
      leg.position.y = -0.08;
      lg.add(leg);
      bodyGroup.add(lg);
      legs.push(lg);
    }
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), auburn);
    torso.scale.set(0.92, 0.94, 1.18);
    torso.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), cream);
    belly.position.set(0, -0.04, 0.12);
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.06, -0.34);
    const tCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.24, -0.22), new THREE.Vector3(0, 0.58, -0.12), new THREE.Vector3(0, 0.68, -0.34)]);
    const bigTail = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 16, 0.165, 10, false), auburn);
    bigTail.castShadow = true;
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), cream);
    tailTip.position.set(0, 0.68, -0.34);
    tailPivot.add(bigTail, tailTip);
    const acorn = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), acornNut);
    acorn.scale.set(1, 1.25, 1);
    acorn.position.set(0, 0.26, 0.02);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), acornCap);
    cap.position.set(0, 0.34, 0.02);
    bodyGroup.add(torso, belly, tailPivot, acorn, cap);
    headGroup.position.set(0, 0.26, 0.32);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 14), auburn);
    [-0.14, 0.14].forEach((cx) => {
      const ch = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), cream);
      ch.position.set(cx, -0.06, 0.14);
      headGroup.add(ch);
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeDarkMat);
    nose.position.set(0, -0.02, 0.24);
    eyes.push(addSparkleEye(headGroup, -0.1, 0.05, 0.2, 0.036));
    eyes.push(addSparkleEye(headGroup, 0.1, 0.05, 0.2, 0.036));
    addRosyCheek(headGroup, -0.16, -0.03, 0.18, 0.048, 0.03);
    addRosyCheek(headGroup, 0.16, -0.03, 0.18, 0.048, 0.03);
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.14, 0.2, -0.02);
      eg.add(new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.17, 8), auburn));
      headGroup.add(eg);
      extras.push(eg);
    });
    headGroup.add(skull, nose);
    return { bodyY: 0.42, lootPos: [0, 0.1, 0.26], cosmeticPos: [0, 0.25, 0.0], tailPivot, scarfPivot };
  }

  if (species === 'hippo') {
    bodyGroup.position.y = 0.5;
    const skin = plushMat(0x9282a6, 0.78);
    const snoutPink = plushMat(0xb69ebc, 0.8);
    const toothMat = glossMat(0xfffdf8, 0.18);
    const lilyMat = matteMat(0x52a656, 0.68);
    for (const [lx, lz] of [[-0.28, 0.3], [0.28, 0.3], [-0.28, -0.32], [0.28, -0.32]] as [number, number][]) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.2, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.14, 0.28, 12), skin);
      leg.position.y = -0.14;
      leg.castShadow = true;
      lg.add(leg);
      bodyGroup.add(lg);
      legs.push(lg);
    }
    const barrel = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 20), skin);
    barrel.scale.set(1.12, 0.96, 1.24);
    barrel.castShadow = true;
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.04, -0.62);
    tailPivot.add(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 6), skin));
    bodyGroup.add(barrel, tailPivot);
    headGroup.position.set(0, 0.26, 0.52);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), skin);
    skull.scale.set(1.08, 0.94, 1.0);
    const bigSnout = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.28, 0.34, 4, 0.12), snoutPink);
    bigSnout.position.set(0, -0.07, 0.24);
    bigSnout.castShadow = true;
    [-0.12, 0.12].forEach((tx) => {
      const tooth = new THREE.Mesh(new RoundedBoxGeometry(0.065, 0.09, 0.05, 2, 0.015), toothMat);
      tooth.position.set(tx, -0.2, 0.36);
      headGroup.add(tooth);
    });
    const lilyHat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.035, 16), lilyMat);
    lilyHat.position.set(0, 0.3, -0.02);
    lilyHat.rotation.z = -0.12;
    eyes.push(addSparkleEye(headGroup, -0.15, 0.1, 0.24, 0.038));
    eyes.push(addSparkleEye(headGroup, 0.15, 0.1, 0.24, 0.038));
    addRosyCheek(headGroup, -0.22, 0.0, 0.22, 0.06, 0.036);
    addRosyCheek(headGroup, 0.22, 0.0, 0.22, 0.06, 0.036);
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.22, 0.24, -0.06);
      eg.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), snoutPink));
      headGroup.add(eg);
      extras.push(eg);
    });
    headGroup.add(skull, bigSnout, lilyHat);
    return { bodyY: 0.5, lootPos: [0, 0.14, 0.4], cosmeticPos: [0, 0.32, 0.0], tailPivot, scarfPivot };
  }

  // 🐂 CHARGING MINI BULL — Muscular mahogany body, ivory golden-tipped horns, brass nose ring, fluttering red cape!
  bodyGroup.position.y = 0.5;
  const hide = plushMat(0x5c3828, 0.8);
  const darkHide = plushMat(0x3f2419, 0.84);
  const muzzleMat = plushMat(0xcfa082, 0.82);
  const hornIvory = glossMat(0xfff7e2, 0.2);
  const brass = metalMat(0xf5cb4c);
  const capeRed = fabricMat(0xd9362c);

  for (const [lx, lz] of [[-0.25, 0.32], [0.25, 0.32], [-0.25, -0.32], [0.25, -0.32]] as [number, number][]) {
    const lg = new THREE.Group();
    lg.position.set(lx, -0.18, lz);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.17, 8, 12), hide);
    leg.position.y = -0.1;
    leg.castShadow = true;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.095, 0.08, 12), glossMat(0x231d1b, 0.22));
    hoof.position.y = -0.25;
    lg.add(leg, hoof);
    bodyGroup.add(lg);
    legs.push(lg);
  }

  const barrel = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 20), hide);
  barrel.scale.set(1.06, 0.98, 1.24);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), darkHide);
  hump.position.set(0, 0.16, 0.2);
  hump.castShadow = true;

  // Dramatic Fluttering Crimson Matador Cape on Bull's back!!
  scarfPivot = new THREE.Group();
  scarfPivot.position.set(0, 0.36, 0.16);
  const cape = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.045, 0.78, 3, 0.02), capeRed);
  cape.position.set(0, 0.04, -0.36);
  cape.rotation.x = 0.18;
  cape.castShadow = true;
  scarfPivot.add(cape);

  tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.08, -0.56);
  const tRope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.35, 6), hide);
  tRope.rotation.x = 0.45;
  tRope.position.set(0, -0.12, -0.08);
  const tTuft = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), darkHide);
  tTuft.position.set(0, -0.28, -0.16);
  tailPivot.add(tRope, tTuft);
  bodyGroup.add(barrel, hump, scarfPivot, tailPivot);

  headGroup.position.set(0, 0.28, 0.48);
  bodyGroup.add(headGroup);
  const skull = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.4, 0.44, 5, 0.16), hide);
  skull.castShadow = true;
  skull.receiveShadow = true;
  const muzzle = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.22, 0.24, 4, 0.09), muzzleMat);
  muzzle.position.set(0, -0.08, 0.22);
  // Gleaming Brass Bull Nose Ring!
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 8, 18), brass);
  ring.position.set(0, -0.14, 0.34);
  eyes.push(addSparkleEye(headGroup, -0.14, 0.07, 0.22, 0.036));
  eyes.push(addSparkleEye(headGroup, 0.14, 0.07, 0.22, 0.036));
  // Fierce comic furrowed brows
  [-1, 1].forEach((side) => {
    const brow = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.032, 0.04, 2, 0.01), darkHide);
    brow.position.set(side * 0.13, 0.13, 0.23);
    brow.rotation.z = -side * 0.28;
    headGroup.add(brow);
    // Curved Sculpted Ivory Bull Horns!
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.19, 0.16, 0.0),
      new THREE.Vector3(side * 0.36, 0.22, 0.05),
      new THREE.Vector3(side * 0.42, 0.38, 0.12),
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 12, 0.052, 8, false), hornIvory);
    horn.castShadow = true;
    headGroup.add(horn);
    const eg = new THREE.Group();
    eg.position.set(side * 0.23, 0.06, -0.02);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), hide);
    ear.scale.set(1.3, 0.55, 0.65);
    eg.add(ear);
    headGroup.add(eg);
    extras.push(eg);
  });
  headGroup.add(skull, muzzle, ring);
  return { bodyY: 0.5, lootPos: [0, 0.32, 0.18], cosmeticPos: [0, 0.26, 0.0], tailPivot, scarfPivot };
}
