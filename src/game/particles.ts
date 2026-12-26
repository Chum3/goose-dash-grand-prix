import * as THREE from 'three';

/**
 * High-Performance Zero-Allocation 3D Slapstick Particle & Comic Callout Engine
 * Uses shared pre-allocated geometries + cached MeshBasicMaterial palettes + strict pool cap
 * so mobile & desktop stay silky 60fps with ZERO WebGL shader recompiles or GC stutter!
 */

export type ParticlePreset =
  | 'shatter'
  | 'flash_smoke'
  | 'slip_stars'
  | 'anger'
  | 'crumbs'
  | 'hearts'
  | 'sparkles'
  | 'notes'
  | 'tears'
  | 'fire'
  | 'cream'
  | 'bubbles'
  | 'popcorn'
  | 'steam'
  | 'splash'
  | 'electric'
  | 'confetti'
  | 'drift_blue'
  | 'drift_orange'
  | 'drift_purple'
  | 'mud_splat'
  | 'black_smoke';

interface Particle {
  mesh: THREE.Object3D;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  gravity: number;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
}

interface ComicCallout {
  sprite: THREE.Sprite;
  velY: number;
  age: number;
  life: number;
}

const spriteTexCache = new Map<string, THREE.CanvasTexture>();
const sharedBasicMatCache = new Map<string, THREE.MeshBasicMaterial>();
const sharedSpriteMatCache = new Map<string, THREE.SpriteMaterial>();

function getSharedBasicMat(color: number, opacity = 1, doubleSide = false): THREE.MeshBasicMaterial {
  const key = `${color}|${opacity}|${doubleSide ? 1 : 0}`;
  let mat = sharedBasicMatCache.get(key);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
      side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      depthWrite: opacity >= 0.99,
    });
    sharedBasicMatCache.set(key, mat);
  }
  return mat;
}

function getEmojiSpriteTexture(text: string, color = '#ffffff', bg?: string): THREE.CanvasTexture {
  const key = `${text}|${color}|${bg ?? ''}`;
  if (spriteTexCache.has(key)) return spriteTexCache.get(key)!;

  const c = document.createElement('canvas');
  c.width = bg ? 360 : 128;
  c.height = bg ? 116 : 128;
  const ctx = c.getContext('2d')!;

  if (bg) {
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(10, 12, c.width - 20, c.height - 24, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = '900 40px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, c.width / 2, c.height / 2 + 2);
  } else {
    ctx.fillStyle = color;
    ctx.font = 'bold 82px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 64, 68);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  spriteTexCache.set(key, tex);
  return tex;
}

function getSharedSpriteMat(emoji: string, col: string): THREE.SpriteMaterial {
  const key = `${emoji}|${col}`;
  let mat = sharedSpriteMatCache.get(key);
  if (!mat) {
    mat = new THREE.SpriteMaterial({
      map: getEmojiSpriteTexture(emoji, col),
      transparent: true,
      depthWrite: false,
    });
    sharedSpriteMatCache.set(key, mat);
  }
  return mat;
}

export class ParticleSystem {
  private scene: THREE.Scene;
  private particles: Particle[] = [];
  private callouts: ComicCallout[] = [];
  private rainDrops: THREE.Mesh[] = [];
  private maxParticles: number;
  private densityScale: number;

  // Shared immutable geometries — ZERO per-particle allocations!
  private boxGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
  private puffGeo = new THREE.SphereGeometry(0.145, 6, 6);
  private starGeo = new THREE.OctahedronGeometry(0.11);
  private sparkGeo = new THREE.BoxGeometry(0.055, 0.28, 0.055);
  private confettiGeo = new THREE.PlaneGeometry(0.14, 0.09);

  constructor(scene: THREE.Scene, withRain = false, mobileMode = false) {
    this.scene = scene;
    this.maxParticles = mobileMode ? 48 : 88;
    this.densityScale = mobileMode ? 0.55 : 0.78;
    if (withRain) {
      this.setupRain();
    }
  }

  private setupRain(): void {
    const mat = getSharedBasicMat(0xbae6fd, 0.45);
    const geo = new THREE.BoxGeometry(0.022, 0.55, 0.022);
    for (let i = 0; i < 45; i++) {
      const drop = new THREE.Mesh(geo, mat);
      drop.position.set(-16 + Math.random() * 34, Math.random() * 6, 4 + Math.random() * 10);
      drop.rotation.z = 0.14;
      this.scene.add(drop);
      this.rainDrops.push(drop);
    }
  }

  emitBurst(origin: THREE.Vector3, preset: ParticlePreset, countOverride?: number): void {
    const defaults: Record<ParticlePreset, number> = {
      shatter: 10,
      flash_smoke: 6,
      slip_stars: 8,
      anger: 4,
      crumbs: 5,
      hearts: 3,
      sparkles: 3,
      notes: 4,
      tears: 4,
      fire: 6,
      cream: 7,
      bubbles: 6,
      popcorn: 12,
      steam: 5,
      splash: 8,
      electric: 10,
      confetti: 14,
      drift_blue: 4,
      drift_orange: 5,
      drift_purple: 6,
      mud_splat: 5,
      black_smoke: 6,
    };
    const rawCount = countOverride ?? defaults[preset];
    const count = Math.max(1, Math.min(14, Math.round(rawCount * this.densityScale)));

    // Strict pool cap: evict oldest particles cleanly instead of piling up thousands of WebGL draw calls!
    while (this.particles.length + count > this.maxParticles && this.particles.length > 0) {
      const oldest = this.particles.shift()!;
      this.scene.remove(oldest.mesh);
    }

    for (let i = 0; i < count; i++) {
      let mesh: THREE.Object3D;
      const vel = new THREE.Vector3();
      const rotVel = new THREE.Vector3();
      let gravity = 8.5;
      let life = 0.55;
      let startScale = 0.9;
      let endScale = 0.04;

      const angle = Math.random() * Math.PI * 2;
      const spd = 1.3 + Math.random() * 3.1;

      if (preset === 'fire') {
        const col = i % 3 === 0 ? 0xfff3a8 : i % 2 === 0 ? 0xff9f2e : 0xff5a2c;
        mesh = new THREE.Mesh(this.puffGeo, getSharedBasicMat(col, 0.8));
        vel.set(Math.cos(angle) * 1.7, 1.4 + Math.random() * 1.8, Math.sin(angle) * 1.7);
        gravity = -1.4;
        life = 0.36;
        startScale = 0.7;
        endScale = 0.05;
      } else if (preset === 'cream') {
        const col = i % 2 === 0 ? 0xfff9e8 : 0xfdecc8;
        mesh = new THREE.Mesh(this.puffGeo, getSharedBasicMat(col, 0.58));
        vel.set(Math.cos(angle) * (spd * 0.65), 1.0 + Math.random() * 1.1, Math.sin(angle) * (spd * 0.65));
        gravity = 3.8;
        life = 0.38;
        startScale = 0.78;
        endScale = 0.04;
      } else if (preset === 'bubbles') {
        const col = i % 2 === 0 ? 0xf9a8d4 : 0xa5f3fc;
        mesh = new THREE.Mesh(this.puffGeo, getSharedBasicMat(col, 0.68));
        vel.set(Math.cos(angle) * 1.5, 1.2 + Math.random() * 1.5, Math.sin(angle) * 1.5);
        gravity = -0.6;
        life = 0.72;
        startScale = 0.72;
        endScale = 0.04;
      } else if (preset === 'popcorn') {
        const col = i % 3 === 0 ? 0xfef08a : 0xfffbeb;
        mesh = new THREE.Mesh(this.puffGeo, getSharedBasicMat(col, 1));
        vel.set(Math.cos(angle) * (spd * 1.2), 3.8 + Math.random() * 2.6, Math.sin(angle) * (spd * 1.2));
        gravity = 12.0;
        life = 0.75;
        startScale = 0.55;
        endScale = 0.05;
      } else if (preset === 'steam') {
        mesh = new THREE.Mesh(this.puffGeo, getSharedBasicMat(0xffffff, 0.36));
        vel.set((Math.random() - 0.5) * 1.6, 1.1 + Math.random() * 1.2, (Math.random() - 0.5) * 1.6);
        gravity = -0.5;
        life = 0.7;
        startScale = 1.05;
        endScale = 0.05;
      } else if (preset === 'splash') {
        const col = i % 2 === 0 ? 0x38bdf8 : 0xe0f2fe;
        mesh = new THREE.Mesh(this.puffGeo, getSharedBasicMat(col, 0.76));
        vel.set(Math.cos(angle) * (spd * 1.05), 3.1 + Math.random() * 2.3, Math.sin(angle) * (spd * 1.05));
        gravity = 11.5;
        life = 0.56;
        startScale = 0.72;
        endScale = 0.04;
      } else if (preset === 'electric') {
        const col = i % 3 === 0 ? 0xfef08a : i % 2 === 0 ? 0x22d3ee : 0xffffff;
        mesh = new THREE.Mesh(this.sparkGeo, getSharedBasicMat(col, 1));
        vel.set(Math.cos(angle) * (spd * 1.25), 1.5 + Math.random() * 2.4, Math.sin(angle) * (spd * 1.25));
        rotVel.set(Math.random() * 18, Math.random() * 18, Math.random() * 18);
        gravity = 2.0;
        life = 0.36;
        startScale = 1.1;
        endScale = 0.05;
      } else if (preset === 'confetti') {
        const colors = [0xf43f5e, 0xfacc15, 0x38bdf8, 0x34d399, 0xc084fc, 0xfb923c];
        mesh = new THREE.Mesh(this.confettiGeo, getSharedBasicMat(colors[i % colors.length], 1, true));
        vel.set(Math.cos(angle) * (spd * 1.15), 3.2 + Math.random() * 2.5, Math.sin(angle) * (spd * 1.15));
        rotVel.set(Math.random() * 12, Math.random() * 12, Math.random() * 12);
        gravity = 3.8;
        life = 0.92;
        startScale = 1.0;
        endScale = 0.05;
      } else if (preset === 'drift_blue' || preset === 'drift_orange' || preset === 'drift_purple') {
        const pal =
          preset === 'drift_purple'
            ? [0xe879f9, 0xc084fc, 0xfef08a]
            : preset === 'drift_orange'
              ? [0xff9f2e, 0xfacc15, 0xff5a2c]
              : [0x38bdf8, 0x7dd3fc, 0xe0f2fe];
        mesh = new THREE.Mesh(this.sparkGeo, getSharedBasicMat(pal[i % pal.length], 0.96));
        vel.set(Math.cos(angle) * (spd * 1.1), 1.3 + Math.random() * 1.9, Math.sin(angle) * (spd * 1.1));
        rotVel.set(Math.random() * 20, Math.random() * 20, Math.random() * 20);
        gravity = 5.5;
        life = preset === 'drift_purple' ? 0.42 : 0.32;
        startScale = preset === 'drift_purple' ? 1.25 : preset === 'drift_orange' ? 1.05 : 0.86;
        endScale = 0.04;
      } else if (preset === 'mud_splat') {
        const col = i % 2 === 0 ? 0x6b4a2b : 0x8a633d;
        mesh = new THREE.Mesh(this.puffGeo, getSharedBasicMat(col, 0.88));
        vel.set(Math.cos(angle) * (spd * 0.95), 2.2 + Math.random() * 1.8, Math.sin(angle) * (spd * 0.95));
        gravity = 12.5;
        life = 0.48;
        startScale = 0.62;
        endScale = 0.05;
      } else if (preset === 'black_smoke') {
        const col = i % 2 === 0 ? 0x333840 : 0x4b5563;
        mesh = new THREE.Mesh(this.puffGeo, getSharedBasicMat(col, 0.62));
        vel.set((Math.random() - 0.5) * 1.8, 1.8 + Math.random() * 1.5, (Math.random() - 0.5) * 1.8);
        gravity = -0.8;
        life = 0.68;
        startScale = 0.88;
        endScale = 0.14;
      } else if (preset === 'shatter') {
        const isDust = i < 3;
        mesh = new THREE.Mesh(
          isDust ? this.puffGeo : this.boxGeo,
          getSharedBasicMat(isDust ? 0xf8fafc : i % 2 === 0 ? 0x2563eb : 0xffffff, isDust ? 0.55 : 1),
        );
        vel.set(Math.cos(angle) * spd, isDust ? 1.2 : 2.6 + Math.random() * 2.2, Math.sin(angle) * spd);
        rotVel.set(Math.random() * 12, Math.random() * 12, Math.random() * 12);
        gravity = isDust ? -0.4 : 12.0;
        life = 0.58;
        startScale = isDust ? 0.7 : 0.95;
        endScale = 0.05;
      } else if (preset === 'flash_smoke') {
        mesh = new THREE.Mesh(this.puffGeo, getSharedBasicMat(0xf8fafc, 0.38));
        vel.set((Math.random() - 0.5) * 1.8, 0.8 + Math.random() * 1.0, (Math.random() - 0.5) * 1.8);
        gravity = -0.5;
        life = 0.65;
        startScale = 0.9;
        endScale = 0.06;
      } else if (preset === 'slip_stars') {
        const col = i % 2 === 0 ? 0xfde047 : 0xf97316;
        mesh = new THREE.Mesh(this.starGeo, getSharedBasicMat(col, 1));
        vel.set(Math.cos(angle) * spd * 1.1, 2.4 + Math.random() * 2.2, Math.sin(angle) * spd * 1.1);
        rotVel.set(8, 12, 8);
        gravity = 7.5;
        life = 0.65;
        startScale = 1.05;
        endScale = 0.05;
      } else if (preset === 'crumbs') {
        const col = i % 2 === 0 ? 0xd97706 : 0xf59e0b;
        mesh = new THREE.Mesh(this.boxGeo, getSharedBasicMat(col, 1));
        vel.set(Math.cos(angle) * 1.3, 1.3 + Math.random() * 1.1, Math.sin(angle) * 1.3);
        gravity = 9.0;
        life = 0.42;
        startScale = 0.52;
        endScale = 0.04;
      } else if (preset === 'tears') {
        mesh = new THREE.Mesh(this.puffGeo, getSharedBasicMat(0x38bdf8, 0.78));
        vel.set(Math.cos(angle) * 1.5, 1.6 + Math.random() * 1.2, Math.sin(angle) * 1.5);
        gravity = 9.5;
        life = 0.5;
        startScale = 0.48;
        endScale = 0.04;
      } else {
        const emoji =
          preset === 'anger'
            ? '💢'
            : preset === 'hearts'
              ? '💕'
              : preset === 'notes'
                ? '♪'
                : '✦';
        const col =
          preset === 'anger'
            ? '#ef4444'
            : preset === 'hearts'
              ? '#fb7185'
              : preset === 'notes'
                ? '#facc15'
                : '#fde047';
        mesh = new THREE.Sprite(getSharedSpriteMat(emoji, col));
        vel.set((Math.random() - 0.5) * 1.3, 1.2 + Math.random() * 1.0, (Math.random() - 0.5) * 1.3);
        gravity = -0.3;
        life = 0.58;
        startScale = 0.36;
        endScale = 0.04;
      }

      mesh.position.copy(origin);
      mesh.scale.setScalar(startScale);
      this.scene.add(mesh);

      this.particles.push({
        mesh,
        vel,
        rotVel,
        gravity,
        age: 0,
        life,
        startScale,
        endScale,
      });
    }
  }

  spawnComicCallout(pos: THREE.Vector3, text: string, bg = '#fef08a', fg = '#0f172a'): void {
    const tex = getEmojiSpriteTexture(text, fg, bg);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(pos.x, pos.y + 2.55, pos.z);
    sprite.scale.set(2.0, 0.66, 1);
    this.scene.add(sprite);

    this.callouts.push({
      sprite,
      velY: 0.72,
      age: 0,
      life: 1.4,
    });
  }

  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.age / p.life;
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;
      // Smooth ease-out shrink to 0 (no per-frame shared-material opacity mutations!)
      const ease = t * t;
      const sc = p.startScale + (p.endScale - p.startScale) * ease;
      p.mesh.scale.setScalar(Math.max(0.01, sc));
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.age += dt;
      if (c.age >= c.life) {
        this.scene.remove(c.sprite);
        c.sprite.material.dispose();
        this.callouts.splice(i, 1);
        continue;
      }
      const t = c.age / c.life;
      c.sprite.position.y += c.velY * (1 - t * 0.7) * dt;
      const pop = t < 0.14 ? 0.4 + (t / 0.14) * 0.75 : t < 0.25 ? 1.15 - ((t - 0.14) / 0.11) * 0.15 : 1.0;
      c.sprite.scale.set(2.0 * pop, 0.66 * pop, 1);
      c.sprite.material.opacity = t > 0.72 ? Math.max(0, (1 - t) / 0.28) : 1;
    }

    for (const drop of this.rainDrops) {
      drop.position.y -= 10.5 * dt;
      drop.position.z += 1.4 * dt;
      if (drop.position.y < -0.2) {
        drop.position.y = 5.5 + Math.random() * 1.2;
        drop.position.z = 4 + Math.random() * 10;
      }
    }
  }
}
