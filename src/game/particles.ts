import * as THREE from 'three';

/**
 * Juicy 3D Slapstick Particle & Comic Callout Engine
 * Supports fire breath, whipped cream splats, pink soap bubbles, popcorn explosions,
 * disco notes, porcelain shatter, steam clouds, starbursts, rain streaks & floating comic popups!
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
  | 'confetti';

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

export class ParticleSystem {
  private scene: THREE.Scene;
  private particles: Particle[] = [];
  private callouts: ComicCallout[] = [];
  private rainDrops: THREE.Mesh[] = [];

  private boxGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  private puffGeo = new THREE.SphereGeometry(0.17, 8, 8);
  private starGeo = new THREE.OctahedronGeometry(0.12);

  constructor(scene: THREE.Scene, withRain = false) {
    this.scene = scene;
    if (withRain) {
      this.setupRain();
    }
  }

  private setupRain(): void {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.45,
    });
    const geo = new THREE.BoxGeometry(0.022, 0.55, 0.022);
    for (let i = 0; i < 65; i++) {
      const drop = new THREE.Mesh(geo, mat);
      drop.position.set(-16 + Math.random() * 34, Math.random() * 6, 4 + Math.random() * 10);
      drop.rotation.z = 0.14;
      this.scene.add(drop);
      this.rainDrops.push(drop);
    }
  }

  emitBurst(origin: THREE.Vector3, preset: ParticlePreset, countOverride?: number): void {
    const defaults: Record<ParticlePreset, number> = {
      shatter: 16,
      flash_smoke: 10,
      slip_stars: 12,
      anger: 5,
      crumbs: 7,
      hearts: 4,
      sparkles: 4,
      notes: 5,
      tears: 6,
      fire: 10,
      cream: 14,
      bubbles: 12,
      popcorn: 24,
      steam: 8,
      splash: 16,
      electric: 18,
      confetti: 26,
    };
    const count = countOverride ?? defaults[preset];

    for (let i = 0; i < count; i++) {
      let mesh: THREE.Object3D;
      const vel = new THREE.Vector3();
      const rotVel = new THREE.Vector3();
      let gravity = 8.5;
      let life = 0.8;
      let startScale = 1;
      let endScale = 0.06;

      const angle = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 3.6;

      if (preset === 'fire') {
        const col = i % 3 === 0 ? 0xfff3a8 : i % 2 === 0 ? 0xff9f2e : 0xff5a2c;
        mesh = new THREE.Mesh(
          this.puffGeo,
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.82 }),
        );
        vel.set(Math.cos(angle) * 2.0, 1.6 + Math.random() * 2.0, Math.sin(angle) * 2.0);
        gravity = -1.6;
        life = 0.48;
        startScale = 0.55;
        endScale = 1.45;
      } else if (preset === 'cream') {
        mesh = new THREE.Mesh(
          this.puffGeo,
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xfff9e8 : 0xfdecc8,
            transparent: true,
            opacity: 0.72,
          }),
        );
        vel.set(Math.cos(angle) * (spd * 0.75), 1.3 + Math.random() * 1.4, Math.sin(angle) * (spd * 0.75));
        gravity = 4.2;
        life = 0.52;
        startScale = 0.65;
        endScale = 1.35;
      } else if (preset === 'bubbles') {
        mesh = new THREE.Mesh(
          this.puffGeo,
          new THREE.MeshStandardMaterial({
            color: i % 2 === 0 ? 0xf9a8d4 : 0xa5f3fc,
            roughness: 0.05,
            metalness: 0.2,
            transparent: true,
            opacity: 0.75,
          }),
        );
        vel.set(Math.cos(angle) * 1.8, 1.4 + Math.random() * 1.8, Math.sin(angle) * 1.8);
        gravity = -0.8;
        life = 1.35;
        startScale = 0.55;
        endScale = 1.65;
      } else if (preset === 'popcorn') {
        mesh = new THREE.Mesh(
          this.puffGeo,
          new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xfef08a : 0xfffbeb }),
        );
        vel.set(Math.cos(angle) * (spd * 1.35), 4.2 + Math.random() * 3.2, Math.sin(angle) * (spd * 1.35));
        gravity = 12.5;
        life = 1.1;
        startScale = 0.55;
        endScale = 0.2;
      } else if (preset === 'steam') {
        mesh = new THREE.Mesh(
          this.puffGeo,
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }),
        );
        vel.set((Math.random() - 0.5) * 2.0, 1.2 + Math.random() * 1.4, (Math.random() - 0.5) * 2.0);
        gravity = -0.7;
        life = 1.5;
        startScale = 1.2;
        endScale = 3.8;
      } else if (preset === 'splash') {
        mesh = new THREE.Mesh(
          this.puffGeo,
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xe0f2fe, transparent: true, opacity: 0.85 }),
        );
        vel.set(Math.cos(angle) * (spd * 1.2), 3.6 + Math.random() * 2.8, Math.sin(angle) * (spd * 1.2));
        gravity = 12.0;
        life = 0.85;
        startScale = 0.8;
        endScale = 0.15;
      } else if (preset === 'electric') {
        const col = i % 3 === 0 ? 0xfef08a : i % 2 === 0 ? 0x22d3ee : 0xffffff;
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.32, 0.06),
          new THREE.MeshBasicMaterial({ color: col }),
        );
        vel.set(Math.cos(angle) * (spd * 1.4), 1.6 + Math.random() * 2.8, Math.sin(angle) * (spd * 1.4));
        rotVel.set(Math.random() * 22, Math.random() * 22, Math.random() * 22);
        gravity = 2.0;
        life = 0.45;
        startScale = 1.25;
        endScale = 0.1;
      } else if (preset === 'confetti') {
        const colors = [0xf43f5e, 0xfacc15, 0x38bdf8, 0x34d399, 0xc084fc, 0xfb923c];
        mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(0.16, 0.1),
          new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide }),
        );
        vel.set(Math.cos(angle) * (spd * 1.3), 3.8 + Math.random() * 3.0, Math.sin(angle) * (spd * 1.3));
        rotVel.set(Math.random() * 14, Math.random() * 14, Math.random() * 14);
        gravity = 3.2;
        life = 1.6;
        startScale = 1.1;
        endScale = 0.85;
      } else if (preset === 'shatter') {
        const isDust = i < 5;
        mesh = new THREE.Mesh(
          isDust ? this.puffGeo : this.boxGeo,
          new THREE.MeshBasicMaterial({
            color: isDust ? 0xf8fafc : i % 2 === 0 ? 0x2563eb : 0xffffff,
            transparent: true,
            opacity: isDust ? 0.65 : 1,
          }),
        );
        vel.set(Math.cos(angle) * spd * 1.1, isDust ? 1.4 : 2.8 + Math.random() * 2.5, Math.sin(angle) * spd * 1.1);
        rotVel.set(Math.random() * 14, Math.random() * 14, Math.random() * 14);
        gravity = isDust ? -0.5 : 12.5;
        life = isDust ? 0.65 : 0.85;
        startScale = isDust ? 0.6 : 1.0;
        endScale = isDust ? 2.4 : 0.1;
      } else if (preset === 'flash_smoke') {
        mesh = new THREE.Mesh(
          this.puffGeo,
          new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.45 }),
        );
        vel.set((Math.random() - 0.5) * 2.2, 0.9 + Math.random() * 1.1, (Math.random() - 0.5) * 2.2);
        gravity = -0.7;
        life = 1.1;
        startScale = 0.8;
        endScale = 2.6;
      } else if (preset === 'slip_stars') {
        mesh = new THREE.Mesh(
          this.starGeo,
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde047 : 0xf97316 }),
        );
        vel.set(Math.cos(angle) * spd * 1.2, 2.6 + Math.random() * 2.6, Math.sin(angle) * spd * 1.2);
        rotVel.set(8, 12, 8);
        gravity = 7.5;
        life = 0.9;
        startScale = 1.2;
        endScale = 0.1;
      } else if (preset === 'crumbs') {
        mesh = new THREE.Mesh(
          this.boxGeo,
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xd97706 : 0xf59e0b }),
        );
        vel.set(Math.cos(angle) * 1.4, 1.4 + Math.random() * 1.2, Math.sin(angle) * 1.4);
        gravity = 9.0;
        life = 0.55;
        startScale = 0.5;
        endScale = 0.08;
      } else if (preset === 'tears') {
        mesh = new THREE.Mesh(
          this.puffGeo,
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 }),
        );
        vel.set(Math.cos(angle) * 1.8, 1.8 + Math.random() * 1.4, Math.sin(angle) * 1.8);
        gravity = 9.5;
        life = 0.65;
        startScale = 0.45;
        endScale = 0.05;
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
        const mat = new THREE.SpriteMaterial({
          map: getEmojiSpriteTexture(emoji, col),
          transparent: true,
          depthWrite: false,
        });
        mesh = new THREE.Sprite(mat);
        vel.set((Math.random() - 0.5) * 1.6, 1.4 + Math.random() * 1.2, (Math.random() - 0.5) * 1.6);
        gravity = -0.35;
        life = 0.95;
        startScale = 0.42;
        endScale = 0.62;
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
    sprite.scale.set(2.2, 0.72, 1);
    this.scene.add(sprite);

    this.callouts.push({
      sprite,
      velY: 0.72,
      age: 0,
      life: 1.7,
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
      const sc = p.startScale + (p.endScale - p.startScale) * t;
      p.mesh.scale.setScalar(Math.max(0.01, sc));

      const mat = (p.mesh as THREE.Mesh).material as THREE.Material & { opacity?: number };
      if (mat && typeof mat.opacity === 'number') {
        mat.opacity = Math.max(0, 1 - t * t);
      }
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
      c.sprite.scale.set(2.2 * pop, 0.72 * pop, 1);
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
