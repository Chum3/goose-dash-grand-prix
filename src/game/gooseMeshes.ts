import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { getFaceTexture, type FaceMood } from './textures';

/**
 * Untitled-Goose-Game × Pixar Slapstick Cartoon Character & Toy Factory
 * Every character has crisp dark-plum toon outlines, squash-stretch body pivot,
 * real removable hats/wigs/shades/props, gleaming bald dome, heart-print boxers,
 * and hyper-readable 3D comedy gags!
 */

const OUTLINE_MAT = new THREE.MeshBasicMaterial({
  color: 0x22162b,
  side: THREE.BackSide,
});

export function addInkOutline(mesh: THREE.Mesh, scale = 1.06): void {
  const o = new THREE.Mesh(mesh.geometry, OUTLINE_MAT);
  o.scale.setScalar(scale);
  mesh.add(o);
}

export function toyMat(color: number, roughness = 0.42, metalness = 0.06): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export type GooseRole = 'hero' | 'vip' | 'diva' | 'guard' | 'chef' | 'delivery';

export interface GooseCharacterRig {
  root: THREE.Group;
  squashGroup: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  carrySocket: THREE.Group;
  headWearGroup: THREE.Group;
  baldStrand: THREE.Group;
  shadesGroup: THREE.Group;
  heartBoxers: THREE.Mesh;
  creamFace: THREE.Group;
  afroGroup: THREE.Group;
  xrayGroup: THREE.Group;
  flameCone: THREE.Group;
  duckTube: THREE.Group;
  starsOrbit: THREE.Group;
  sweatDrops: THREE.Group;
  shoutRing: THREE.Mesh;
  headAnchor: THREE.Object3D;
  speechSprite: THREE.Sprite;
  setSpeech: (text: string, bg?: string) => void;
  setMood: (mood: FaceMood) => void;
}

export function createGooseCharacter(role: GooseRole): GooseCharacterRig {
  const root = new THREE.Group();
  const squashGroup = new THREE.Group();
  root.add(squashGroup);

  const body = new THREE.Group();
  squashGroup.add(body);

  // Ground contact drop-shadow blob (never looks floating!)
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 20),
    new THREE.MeshBasicMaterial({
      color: 0x1e1b4b,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const palettes: Record<
    GooseRole,
    { torso: number; pants: number; skin: number; shoe: number; accent: number }
  > = {
    hero: { torso: 0xf59e0b, pants: 0x1e293b, skin: 0xffd7ba, shoe: 0x7c2d12, accent: 0xef4444 },
    vip: { torso: 0xe11d48, pants: 0x1e1b4b, skin: 0xffd8be, shoe: 0x18181b, accent: 0xfde047 },
    diva: { torso: 0xec4899, pants: 0xf472b6, skin: 0xffe4d0, shoe: 0xbe185d, accent: 0xfef08a },
    guard: { torso: 0x2563eb, pants: 0x0f172a, skin: 0xf5cba7, shoe: 0x111827, accent: 0xfbbf24 },
    chef: { torso: 0xffffff, pants: 0x334155, skin: 0xffd4b2, shoe: 0x1f2937, accent: 0xef4444 },
    delivery: { torso: 0xfacc15, pants: 0x1f2937, skin: 0xffd6b3, shoe: 0x18181b, accent: 0x0284c7 },
  };
  const pal = palettes[role];

  // Cute chunky legs & shoes
  const legGeo = new THREE.CapsuleGeometry(0.11, 0.28, 6, 10);
  const shoeGeo = new RoundedBoxGeometry(0.18, 0.11, 0.29, 3, 0.04);
  const legMat = toyMat(pal.pants, 0.55);
  const shoeMat = toyMat(pal.shoe, 0.35);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.48, 0);
  const ll = new THREE.Mesh(legGeo, legMat);
  ll.position.y = -0.19;
  ll.castShadow = true;
  addInkOutline(ll, 1.09);
  const ls = new THREE.Mesh(shoeGeo, shoeMat);
  ls.position.set(0, -0.42, 0.05);
  leftLeg.add(ll, ls);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.48, 0);
  const rl = new THREE.Mesh(legGeo, legMat);
  rl.position.y = -0.19;
  rl.castShadow = true;
  addInkOutline(rl, 1.09);
  const rs = new THREE.Mesh(shoeGeo, shoeMat);
  rs.position.set(0, -0.42, 0.05);
  rightLeg.add(rl, rs);
  body.add(leftLeg, rightLeg);

  // Hilarious Heart-Print Boxer Shorts (shown when VIP falls flat / chair pulled!)
  const boxerCanvas = document.createElement('canvas');
  boxerCanvas.width = 128;
  boxerCanvas.height = 64;
  const bctx = boxerCanvas.getContext('2d')!;
  bctx.fillStyle = '#ffffff';
  bctx.fillRect(0, 0, 128, 64);
  bctx.fillStyle = '#ef4444';
  bctx.font = 'bold 26px sans-serif';
  bctx.fillText('♥ ♥ ♥ ♥', 8, 42);
  const boxerTex = new THREE.CanvasTexture(boxerCanvas);
  boxerTex.colorSpace = THREE.SRGBColorSpace;
  const heartBoxers = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.29, 0.24, 14),
    new THREE.MeshStandardMaterial({ map: boxerTex, roughness: 0.6 }),
  );
  heartBoxers.position.y = 0.52;
  heartBoxers.visible = false;
  body.add(heartBoxers);

  // Chunky Torso (Chef & Guard get adorable round bellies, Diva gets flared summer dress!)
  const torsoGeo =
    role === 'diva'
      ? new THREE.CylinderGeometry(0.21, 0.42, 0.74, 14)
      : role === 'guard' || role === 'chef'
        ? new THREE.SphereGeometry(0.36, 16, 14)
        : new RoundedBoxGeometry(0.54, 0.62, 0.36, 4, 0.11);
  const torso = new THREE.Mesh(torsoGeo, toyMat(pal.torso, 0.45));
  torso.position.y = role === 'guard' || role === 'chef' ? 0.84 : 0.82;
  if (role === 'guard' || role === 'chef') torso.scale.set(0.95, 1.05, 0.88);
  torso.castShadow = true;
  addInkOutline(torso, 1.055);
  body.add(torso);

  // Outfit Personality Accents
  if (role === 'hero') {
    // Cheeky red paparazzi scarf + dangling mini camera on chest!
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 16), toyMat(0xef4444, 0.5));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.12;
    const camBox = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.14, 0.11, 2, 0.02), toyMat(0x1e293b, 0.25, 0.5));
    camBox.position.set(0, 0.86, 0.22);
    const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 12), toyMat(0x38bdf8, 0.1, 0.6));
    camLens.rotation.x = Math.PI / 2;
    camLens.position.set(0, 0.86, 0.29);
    body.add(scarf, camBox, camLens);
  } else if (role === 'vip') {
    const tie = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.34, 0.05, 2, 0.02), toyMat(0xfde047, 0.25, 0.4));
    tie.position.set(0, 0.85, 0.2);
    body.add(tie);
  } else if (role === 'chef') {
    const neckerchief = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 16), toyMat(0xef4444, 0.5));
    neckerchief.rotation.x = Math.PI / 2;
    neckerchief.position.y = 1.12;
    body.add(neckerchief);
  } else if (role === 'guard') {
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), toyMat(0xfbbf24, 0.18, 0.85));
    badge.position.set(0.16, 0.96, 0.29);
    body.add(badge);
  } else if (role === 'delivery') {
    const backpack = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.46, 0.32, 3, 0.05), toyMat(0xf59e0b, 0.35));
    backpack.position.set(0, 0.92, -0.32);
    addInkOutline(backpack, 1.05);
    body.add(backpack);
  }

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.3, 6, 10);
  const armMat = toyMat(pal.torso, 0.48);
  const handMat = toyMat(pal.skin, 0.45);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.36, 1.06, 0);
  const la = new THREE.Mesh(armGeo, armMat);
  la.position.y = -0.18;
  addInkOutline(la, 1.09);
  const lh = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), handMat);
  lh.position.y = -0.38;
  leftArm.add(la, lh);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 1.06, 0);
  const ra = new THREE.Mesh(armGeo, armMat);
  ra.position.y = -0.18;
  addInkOutline(ra, 1.09);
  const rh = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), handMat);
  rh.position.y = -0.38;
  rightArm.add(ra, rh);
  body.add(leftArm, rightArm);

  // Carry socket right in front of hands (so stolen wigs, cakes, chairs, radios are clearly held!)
  const carrySocket = new THREE.Group();
  carrySocket.position.set(0, 0.96, 0.56);
  body.add(carrySocket);

  // Oversized Pixar Chibi Head (0.34m radius for MAXIMUM readable comedy expressions!)
  const head = new THREE.Group();
  head.position.set(0, 1.46, 0);
  body.add(head);

  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 22, 18),
    toyMat(pal.skin, role === 'vip' ? 0.12 : 0.42), // VIP has extra-shiny bald dome!
  );
  headMesh.castShadow = true;
  addInkOutline(headMesh, 1.055);
  head.add(headMesh);

  // Shiny bald head glint + single hilarious curly hair strand (revealed when VIP's wig is snatched!)
  const baldStrand = new THREE.Group();
  baldStrand.visible = false;
  const glint = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  glint.scale.set(1.3, 0.45, 0.8);
  glint.position.set(-0.11, 0.31, 0.12);
  const curl = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.018, 6, 12, Math.PI * 1.4),
    toyMat(0x18181b, 0.6),
  );
  curl.position.set(0, 0.39, 0.04);
  baldStrand.add(glint, curl);
  head.add(baldStrand);

  // Chef's comical big handlebar mustache!
  if (role === 'chef') {
    [-0.1, 0.1].forEach((mx) => {
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.11, 4, 8), toyMat(0x292524, 0.6));
      stache.rotation.z = mx < 0 ? 1.2 : -1.2;
      stache.position.set(mx, -0.07, 0.34);
      head.add(stache);
    });
  }

  // Expressive Canvas Face Plate
  const faceMat = new THREE.MeshBasicMaterial({
    map: getFaceTexture(role === 'vip' ? 'smug' : 'calm', false),
    transparent: true,
    depthWrite: false,
  });
  const facePlate = new THREE.Mesh(
    new THREE.SphereGeometry(0.349, 14, 12, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.22, Math.PI * 0.56),
    faceMat,
  );
  head.add(facePlate);

  // 3D Detachable Star Sunglasses (for VIP)
  const shadesGroup = new THREE.Group();
  shadesGroup.visible = role === 'vip';
  const lensMat = toyMat(0x0f172a, 0.08, 0.75);
  [-0.12, 0.12].forEach((sx) => {
    const lens = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.1, 0.05, 2, 0.02), lensMat);
    lens.position.set(sx, 0.04, 0.33);
    shadesGroup.add(lens);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.04), toyMat(0xfde047, 0.2, 0.8));
  bridge.position.set(0, 0.05, 0.34);
  shadesGroup.add(bridge);
  head.add(shadesGroup);

  // Headwear / Removable Wigs & Hats!
  const headWearGroup = new THREE.Group();
  head.add(headWearGroup);

  if (role === 'hero') {
    // Mischievous Paparazzi Bucket/Detective Hat with bright yellow PRESS card!
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 18), toyMat(0x78350f, 0.65));
    brim.position.y = 0.21;
    addInkOutline(brim, 1.05);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.24, 14), toyMat(0x92400e, 0.65));
    crown.position.y = 0.32;
    addInkOutline(crown, 1.06);
    const pressCard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.02), toyMat(0xfef08a, 0.3));
    pressCard.position.set(0.16, 0.3, 0.24);
    pressCard.rotation.z = -0.22;
    headWearGroup.add(brim, crown, pressCard);
  } else if (role === 'vip') {
    const wigCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      toyMat(0x1c1917, 0.35),
    );
    wigCap.position.y = 0.06;
    const pomp = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.22, 0.4, 4, 0.08), toyMat(0x1c1917, 0.3));
    pomp.position.set(0, 0.28, 0.12);
    pomp.rotation.x = -0.22;
    addInkOutline(pomp, 1.06);
    headWearGroup.add(wigCap, pomp);
  } else if (role === 'diva') {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.33, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      toyMat(0x7c2d12, 0.45),
    );
    hair.position.y = 0.04;
    const sunBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.035, 20), toyMat(0xfef3c7, 0.7));
    sunBrim.position.y = 0.22;
    addInkOutline(sunBrim, 1.04);
    const sunTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.16, 14), toyMat(0xfef3c7, 0.7));
    sunTop.position.y = 0.3;
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.06, 14), toyMat(0xec4899, 0.4));
    ribbon.position.y = 0.25;
    headWearGroup.add(hair, sunBrim, sunTop, ribbon);
  } else if (role === 'guard') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.29, 0.18, 14), toyMat(0x1d4ed8, 0.45));
    cap.position.y = 0.25;
    addInkOutline(cap, 1.06);
    const visor = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.04, 0.24, 2, 0.01), toyMat(0x0f172a, 0.25));
    visor.position.set(0, 0.18, 0.22);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), toyMat(0xfbbf24, 0.18, 0.8));
    star.position.set(0, 0.27, 0.3);
    headWearGroup.add(cap, visor, star);
  } else if (role === 'chef') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.22, 14), toyMat(0xffffff, 0.5));
    base.position.y = 0.28;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), toyMat(0xffffff, 0.5));
    puff.scale.set(1.05, 0.82, 1.05);
    puff.position.y = 0.48;
    addInkOutline(puff, 1.06);
    headWearGroup.add(base, puff);
  } else if (role === 'delivery') {
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
      toyMat(0xfacc15, 0.22),
    );
    helm.position.y = 0.05;
    addInkOutline(helm, 1.05);
    [-0.16, 0.16].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 6), toyMat(0xf59e0b, 0.3));
      ear.position.set(ex, 0.36, 0.02);
      headWearGroup.add(ear);
    });
    headWearGroup.add(helm);
  }

  // ==================== 3D SLAPSTICK GAG ATTACHMENTS ====================
  // 1. Whipped Cream + Cherry Face Splat
  const creamFace = new THREE.Group();
  creamFace.visible = false;
  const cMat = toyMat(0xfffbeb, 0.32);
  const cMain = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), cMat);
  cMain.scale.set(1.18, 0.96, 0.55);
  cMain.position.set(0, 0, 0.3);
  const cDrip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), cMat);
  cDrip.position.set(-0.14, -0.18, 0.28);
  const cCherry = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), toyMat(0xef4444, 0.15));
  cCherry.position.set(0, 0.18, 0.38);
  creamFace.add(cMain, cDrip, cCherry);
  head.add(creamFace);

  // 2. Giant Charred Electrocuted Afro!
  const afroGroup = new THREE.Group();
  afroGroup.visible = false;
  const afroMat = toyMat(0x18181b, 0.92);
  const aCore = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), afroMat);
  aCore.position.set(0, 0.26, -0.02);
  addInkOutline(aCore, 1.04);
  afroGroup.add(aCore);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), afroMat);
    puff.position.set(Math.cos(a) * 0.38, 0.24 + (i % 3) * 0.1, Math.sin(a) * 0.38);
    afroGroup.add(puff);
  }
  head.add(afroGroup);

  // 3. Cartoon Flashing Neon X-Ray Skeleton!
  const xrayGroup = new THREE.Group();
  xrayGroup.visible = false;
  const xMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.08), xMat);
  spine.position.set(0, 0.85, 0.22);
  xrayGroup.add(spine);
  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.44 - r * 0.04, 0.045, 0.06), xMat);
    rib.position.set(0, 1.04 - r * 0.11, 0.23);
    xrayGroup.add(rib);
  }
  body.add(xrayGroup);

  // 4. Jet-Flame Mouth Cone!
  const flameCone = new THREE.Group();
  flameCone.visible = false;
  flameCone.position.set(0, -0.08, 0.35);
  const fOut = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 1.25, 10),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.88 }),
  );
  fOut.rotation.x = Math.PI / 2;
  fOut.position.z = 0.62;
  const fIn = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.84, 10),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  );
  fIn.rotation.x = Math.PI / 2;
  fIn.position.z = 0.42;
  flameCone.add(fOut, fIn);
  head.add(flameCone);

  // 5. Yellow Duck Inflatable Swim Tube (for Pool Splash!)
  const duckTube = new THREE.Group();
  duckTube.visible = false;
  const tube = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.14, 10, 20), toyMat(0xfacc15, 0.2));
  tube.rotation.x = Math.PI / 2;
  tube.position.y = 0.65;
  addInkOutline(tube, 1.05);
  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), toyMat(0xfacc15, 0.2));
  dHead.position.set(0, 0.88, 0.46);
  const dBeak = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.13, 8), toyMat(0xf97316, 0.3));
  dBeak.rotation.x = Math.PI / 2;
  dBeak.position.set(0, 0.86, 0.6);
  duckTube.add(tube, dHead, dBeak);
  body.add(duckTube);

  // 6. Orbiting Dizzy Stars!
  const starsOrbit = new THREE.Group();
  starsOrbit.position.y = 0.54;
  starsOrbit.visible = false;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const st = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde047 : 0xf97316 }),
    );
    st.position.set(Math.cos(a) * 0.44, Math.sin(a * 2) * 0.05, Math.sin(a) * 0.44);
    starsOrbit.add(st);
  }
  head.add(starsOrbit);

  // 7. Sweat Drops (when arguing / panicked)
  const sweatDrops = new THREE.Group();
  sweatDrops.visible = false;
  [-0.36, 0.36].forEach((sx) => {
    const drop = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    drop.position.set(sx, 0.28, 0.1);
    drop.rotation.z = sx < 0 ? 0.5 : -0.5;
    sweatDrops.add(drop);
  });
  head.add(sweatDrops);

  // 8. Expanding Comic Shout Ring for Hero's "嘎!!" Startle!
  const shoutRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.72, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  shoutRing.rotation.x = -Math.PI / 2;
  shoutRing.position.y = 0.08;
  root.add(shoutRing);

  const headAnchor = new THREE.Object3D();
  headAnchor.position.set(0, 1.5, 0);
  body.add(headAnchor);

  // Comic Speech Bubble Sprite
  const sc = document.createElement('canvas');
  sc.width = 440;
  sc.height = 100;
  const sctx = sc.getContext('2d')!;
  const stex = new THREE.CanvasTexture(sc);
  stex.colorSpace = THREE.SRGBColorSpace;
  const speechSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: stex, transparent: true, depthTest: true, depthWrite: false }),
  );
  speechSprite.position.set(0, 2.55, 0);
  speechSprite.scale.set(2.55, 0.58, 1);
  speechSprite.visible = false;
  root.add(speechSprite);

  let lastSpeechKey = '';
  const setSpeech = (text: string, bg = '#fffbeb') => {
    if (!text) {
      speechSprite.visible = false;
      lastSpeechKey = '';
      return;
    }
    const key = `${text}|${bg}`;
    speechSprite.visible = true;
    if (key === lastSpeechKey) return;
    lastSpeechKey = key;
    sctx.clearRect(0, 0, 440, 100);
    sctx.fillStyle = bg;
    sctx.strokeStyle = '#1e1b4b';
    sctx.lineWidth = 7;
    sctx.beginPath();
    sctx.roundRect(10, 10, 420, 74, 26);
    sctx.fill();
    sctx.stroke();
    sctx.fillStyle = bg === '#ef4444' ? '#ffffff' : '#0f172a';
    sctx.font = '900 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText(text, 220, 48);
    stex.needsUpdate = true;
  };

  let curMood: FaceMood = role === 'vip' ? 'smug' : 'calm';
  const setMood = (mood: FaceMood) => {
    if (mood === curMood) return;
    curMood = mood;
    faceMat.map = getFaceTexture(mood, false);
    faceMat.needsUpdate = true;
  };

  return {
    root,
    squashGroup,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    carrySocket,
    headWearGroup,
    baldStrand,
    shadesGroup,
    heartBoxers,
    creamFace,
    afroGroup,
    xrayGroup,
    flameCone,
    duckTube,
    starsOrbit,
    sweatDrops,
    shoutRing,
    headAnchor,
    speechSprite,
    setSpeech,
    setMood,
  };
}

export type ToyPropKind =
  | 'vip_wig'
  | 'vip_shades'
  | 'guard_cap'
  | 'chef_hat'
  | 'vip_chair'
  | 'cream_cake'
  | 'chili_bottle'
  | 'boombox'
  | 'diva_phone'
  | 'banana_peel'
  | 'pizza_box'
  | 'rubber_duck'
  | 'beach_ball'
  | 'champagne_vase';

/**
 * Grabbable / Stealable / Throwable Cartoon Toy Props with crisp outlines!
 */
export function createToyPropMesh(kind: ToyPropKind): THREE.Group {
  const g = new THREE.Group();

  switch (kind) {
    case 'vip_wig': {
      const pomp = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.24, 0.44, 4, 0.09), toyMat(0x1c1917, 0.35));
      pomp.position.y = 0.14;
      addInkOutline(pomp, 1.07);
      g.add(pomp);
      break;
    }
    case 'vip_shades': {
      const bar = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.13, 0.08, 2, 0.02), toyMat(0x0f172a, 0.1, 0.7));
      bar.position.y = 0.1;
      addInkOutline(bar, 1.08);
      g.add(bar);
      break;
    }
    case 'guard_cap': {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.18, 12), toyMat(0x1d4ed8, 0.45));
      c.position.y = 0.11;
      addInkOutline(c, 1.07);
      const vis = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.04, 0.22, 2, 0.01), toyMat(0x0f172a, 0.3));
      vis.position.set(0, 0.05, 0.2);
      g.add(c, vis);
      break;
    }
    case 'chef_hat': {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), toyMat(0xffffff, 0.5));
      puff.position.y = 0.24;
      addInkOutline(puff, 1.07);
      g.add(puff);
      break;
    }
    case 'vip_chair': {
      // Iconic Pullable Luxury Patio Chair!
      const seat = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.1, 0.74, 3, 0.03), toyMat(0xe11d48, 0.45));
      seat.position.y = 0.48;
      seat.castShadow = true;
      addInkOutline(seat, 1.05);
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.68, 0.1, 3, 0.03), toyMat(0xe11d48, 0.45));
      back.position.set(0, 0.84, -0.32);
      back.castShadow = true;
      addInkOutline(back, 1.05);
      const legMat = toyMat(0xf59e0b, 0.25, 0.7);
      [
        [-0.31, -0.31],
        [0.31, -0.31],
        [-0.31, 0.31],
        [0.31, 0.31],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.035, 0.48, 8), legMat);
        leg.position.set(lx, 0.24, lz);
        g.add(leg);
      });
      g.add(seat, back);
      break;
    }
    case 'cream_cake': {
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.04, 16), toyMat(0xe2e8f0, 0.2, 0.7));
      tray.position.y = 0.03;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.22, 16), toyMat(0xfffbeb, 0.4));
      base.position.y = 0.16;
      addInkOutline(base, 1.06);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.16, 16), toyMat(0xfbcfe8, 0.4));
      top.position.y = 0.34;
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), toyMat(0xef4444, 0.15));
      cherry.position.y = 0.46;
      g.add(tray, base, top, cherry);
      break;
    }
    case 'chili_bottle': {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.42, 12), toyMat(0xdc2626, 0.2));
      b.position.y = 0.21;
      addInkOutline(b, 1.07);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.14, 10), toyMat(0x16a34a, 0.3));
      neck.position.y = 0.46;
      const lbl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.18), toyMat(0xfef08a, 0.4));
      lbl.position.y = 0.22;
      g.add(b, neck, lbl);
      break;
    }
    case 'boombox': {
      const box = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.34, 0.26, 3, 0.05), toyMat(0x7c3aed, 0.3, 0.35));
      box.position.y = 0.2;
      box.castShadow = true;
      addInkOutline(box, 1.05);
      [-0.19, 0.19].forEach((sx) => {
        const spk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 14), toyMat(0x0f172a, 0.3));
        spk.rotation.x = Math.PI / 2;
        spk.position.set(sx, 0.2, 0.13);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.11, 0.018, 6, 14),
          new THREE.MeshBasicMaterial({ color: 0xfde047 }),
        );
        ring.position.set(sx, 0.2, 0.15);
        g.add(spk, ring);
      });
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 12, Math.PI), toyMat(0xe2e8f0, 0.2, 0.8));
      handle.position.set(0, 0.36, 0);
      g.add(box, handle);
      break;
    }
    case 'diva_phone': {
      const ph = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.28, 0.035, 2, 0.01), toyMat(0xf472b6, 0.2, 0.5));
      ph.position.y = 0.15;
      addInkOutline(ph, 1.09);
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.13, 0.23),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      );
      scr.position.set(0, 0.15, 0.02);
      g.add(ph, scr);
      break;
    }
    case 'banana_peel': {
      const mat = toyMat(0xfacc15, 0.35);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.26, 4, 8), mat);
        p.position.set(Math.cos(a) * 0.14, 0.08, Math.sin(a) * 0.14);
        p.rotation.z = Math.cos(a) * 1.1;
        p.rotation.x = -Math.sin(a) * 1.1;
        addInkOutline(p, 1.08);
        g.add(p);
      }
      break;
    }
    case 'pizza_box': {
      const bx = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.09, 0.5, 2, 0.015), toyMat(0xfef3c7, 0.65));
      bx.position.y = 0.06;
      addInkOutline(bx, 1.05);
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.15, 12), toyMat(0xef4444, 0.5));
      dot.rotation.x = -Math.PI / 2;
      dot.position.y = 0.11;
      g.add(bx, dot);
      break;
    }
    case 'rubber_duck': {
      const dMat = toyMat(0xfde047, 0.25);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), dMat);
      b.scale.set(1.15, 0.85, 1.3);
      b.position.y = 0.16;
      addInkOutline(b, 1.07);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), dMat);
      h.position.set(0, 0.32, 0.14);
      const bk = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 8), toyMat(0xf97316, 0.3));
      bk.rotation.x = Math.PI / 2;
      bk.position.set(0, 0.3, 0.27);
      g.add(b, h, bk);
      break;
    }
    case 'beach_ball': {
      const colors = [0xef4444, 0xfacc15, 0x38bdf8, 0xffffff];
      for (let i = 0; i < 4; i++) {
        const s = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 14, 12, (i / 4) * Math.PI * 2, Math.PI / 2),
          toyMat(colors[i], 0.2),
        );
        s.position.y = 0.36;
        g.add(s);
      }
      break;
    }
    case 'champagne_vase': {
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.56, 14), toyMat(0x60a5fa, 0.2, 0.2));
      v.position.y = 0.28;
      addInkOutline(v, 1.06);
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.12, 14), toyMat(0xffffff, 0.2));
      stripe.position.y = 0.32;
      g.add(v, stripe);
      break;
    }
  }
  return g;
}

/**
 * Crisp Floating 3D Nametag / Toy Label (so you IMMEDIATELY recognize every character & interactive toy!)
 */
export function createWorldTagSprite(text: string, bg = 'rgba(15, 23, 42, 0.84)', fg = '#fef08a'): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 68;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.strokeStyle = '#1e1b4b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 52, 22);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = '900 26px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 35);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
  );
  spr.scale.set(1.55, 0.41, 1);
  return spr;
}

/**
 * Giant Bouncing 3D Golden Director Arrow + Pulsing Ground Ring!
 * Always hovers over the EXACT next person, toy, or drop zone so the player is NEVER lost!
 */
export interface GuideBeaconRig {
  group: THREE.Group;
  arrow: THREE.Group;
  ring: THREE.Mesh;
  labelSprite: THREE.Sprite;
  setLabel: (text: string) => void;
}

export function createGuideBeacon(): GuideBeaconRig {
  const group = new THREE.Group();

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 1.02, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  group.add(ring);

  const arrow = new THREE.Group();
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.72, 10),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
  );
  cone.rotation.x = Math.PI;
  addInkOutline(cone, 1.09);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.17, 0.56, 10),
    new THREE.MeshBasicMaterial({ color: 0xf97316 }),
  );
  shaft.position.y = 0.52;
  addInkOutline(shaft, 1.1);
  arrow.add(cone, shaft);
  arrow.position.y = 2.85;
  group.add(arrow);

  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 84;
  const ctx = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const labelSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
  );
  labelSprite.position.y = 3.95;
  labelSprite.scale.set(2.55, 0.6, 1);
  group.add(labelSprite);

  let lastText = '';
  const setLabel = (text: string) => {
    if (text === lastText) return;
    lastText = text;
    ctx.clearRect(0, 0, 360, 84);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(10, 10, 340, 64, 24);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 180, 44);
    tex.needsUpdate = true;
  };

  return { group, arrow, ring, labelSprite, setLabel };
}
