import * as THREE from 'three';
import type { FurnitureKind, PropKind } from './meshes';
import { createFurnitureMesh, createPropMesh } from './meshes';
import { audio } from './audio';

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  underClearance?: number;
  blocksVision: boolean;
  blocksPlayer: boolean;
  mesh?: THREE.Object3D;
}

export interface PhysicsProp {
  id: string;
  kind: PropKind;
  mesh: THREE.Group;
  homePos: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  radius: number;
  fragile: boolean;
  broken: boolean;
  asleep: boolean;
  knockedOver: boolean;
  pickupable: boolean;
  inPocket: boolean;
  thrownByPlayer: boolean;
  shardGroup?: THREE.Group;
}

export interface PushableCart {
  id: string;
  kind: 'bar_cart' | 'swivel_chair';
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  radius: number;
}

export interface ThrownProjectile {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  target: 'player' | 'drone';
  life: number;
}

export interface SoundPulse {
  mesh: THREE.Mesh;
  origin: THREE.Vector3;
  maxRadius: number;
  age: number;
  duration: number;
  color: number;
}

export function resolveCircleColliders(
  pos: THREE.Vector3,
  radius: number,
  colliders: BoxCollider[],
  options?: { isLowRC?: boolean; isAerial?: boolean },
): void {
  for (let pass = 0; pass < 3; pass++) {
    for (const c of colliders) {
      if (!c.blocksPlayer) continue;
      if (options?.isLowRC && c.underClearance && c.underClearance >= 0.32) continue;
      if (options?.isAerial && c.height < 2.25) continue;

      const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          pos.x += (dx / dist) * overlap;
          pos.z += (dz / dist) * overlap;
        } else {
          const penLeft = Math.abs(pos.x - c.minX);
          const penRight = Math.abs(c.maxX - pos.x);
          const penTop = Math.abs(pos.z - c.minZ);
          const penBottom = Math.abs(c.maxZ - pos.z);
          const m = Math.min(penLeft, penRight, penTop, penBottom);
          if (m === penLeft) pos.x = c.minX - radius;
          else if (m === penRight) pos.x = c.maxX + radius;
          else if (m === penTop) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }
  }
}

export function hasLineOfSight(
  from: THREE.Vector3,
  to: THREE.Vector3,
  colliders: BoxCollider[],
  targetCrouching: boolean,
): boolean {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.01) return true;

  const steps = Math.ceil(dist / 0.32);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = from.x + dx * t;
    const pz = from.z + dz * t;
    for (const c of colliders) {
      if (!c.blocksVision) continue;
      if (c.height <= 1.05 && !targetCrouching) continue;
      if (px >= c.minX && px <= c.maxX && pz >= c.minZ && pz <= c.maxZ) {
        return false;
      }
    }
  }
  return true;
}

export interface PhysicsCallbacks {
  onSoundEmitted: (origin: THREE.Vector3, radius: number, source: string, color?: number) => void;
  onVaseBroken: (prop: PhysicsProp) => void;
  onPropKnocked: (prop: PhysicsProp) => void;
  onPropPrankSplash?: (prop: PhysicsProp, impactPos: THREE.Vector3) => void;
  onProjectileHitPlayer: () => void;
  onProjectileHitDrone: () => void;
}

/**
 * Computes an exact high-arc ballistic launch velocity from `origin` to `target`
 * so thrown vases/pies sail smoothly OVER sofas & partitions to your exact cursor target!
 */
export function computeBallisticVelocity(
  origin: THREE.Vector3,
  target: THREE.Vector3,
  gravity = 16.5,
): { vel: THREE.Vector3; flightTime: number } {
  const dx = target.x - origin.x;
  const dz = target.z - origin.z;
  const dist = Math.max(1.2, Math.hypot(dx, dz));
  const flightTime = Math.max(0.38, Math.min(1.05, 0.32 + dist * 0.062));
  const vx = dx / flightTime;
  const vz = dz / flightTime;
  const dy = 0.05 - origin.y;
  const vy = (dy + 0.5 * gravity * flightTime * flightTime) / flightTime;
  return { vel: new THREE.Vector3(vx, vy, vz), flightTime };
}

export class PhysicsWorld {
  props: PhysicsProp[] = [];
  carts: PushableCart[] = [];
  projectiles: ThrownProjectile[] = [];
  soundPulses: SoundPulse[] = [];
  scene: THREE.Scene;
  callbacks: PhysicsCallbacks;

  // Crisp glowing mouse-aimed 3D parabolic throw trajectory + landing impact ring!
  private arcGroup = new THREE.Group();
  private arcDots: THREE.Mesh[] = [];
  private arcLandingRing: THREE.Mesh;
  private arcOuterNoiseRing: THREE.Mesh;

  constructor(scene: THREE.Scene, callbacks: PhysicsCallbacks) {
    this.scene = scene;
    this.callbacks = callbacks;

    const dotGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < 16; i++) {
      const dot = new THREE.Mesh(dotGeo, dotMat);
      this.arcDots.push(dot);
      this.arcGroup.add(dot);
    }

    this.arcLandingRing = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.52, 28),
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.arcLandingRing.rotation.x = -Math.PI / 2;

    this.arcOuterNoiseRing = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.62, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.arcOuterNoiseRing.rotation.x = -Math.PI / 2;

    this.arcGroup.add(this.arcLandingRing, this.arcOuterNoiseRing);
    this.arcGroup.visible = false;
    this.scene.add(this.arcGroup);
  }

  /**
   * Renders the glowing 3D ballistic throw arc right to the player's aimed floor target!
   */
  updateThrowArcToTarget(visible: boolean, origin: THREE.Vector3, target: THREE.Vector3): void {
    this.arcGroup.visible = visible;
    if (!visible) return;

    const g = 16.5;
    const { vel, flightTime } = computeBallisticVelocity(origin, target, g);
    for (let i = 0; i < this.arcDots.length; i++) {
      const t = ((i + 1) / (this.arcDots.length + 1)) * flightTime;
      this.arcDots[i].position.set(
        origin.x + vel.x * t,
        Math.max(0.1, origin.y + vel.y * t - 0.5 * g * t * t),
        origin.z + vel.z * t,
      );
    }
    this.arcLandingRing.position.set(target.x, 0.06, target.z);
    this.arcOuterNoiseRing.position.set(target.x, 0.055, target.z);
  }

  addProp(
    id: string,
    kind: PropKind,
    pos: THREE.Vector3,
    opts?: { fragile?: boolean; pickupable?: boolean },
  ): PhysicsProp {
    const mesh = createPropMesh(kind);
    mesh.position.copy(pos);
    this.scene.add(mesh);

    const prop: PhysicsProp = {
      id,
      kind,
      mesh,
      homePos: pos.clone(),
      pos: pos.clone(),
      vel: new THREE.Vector3(),
      rotVel: new THREE.Vector3(),
      radius: kind === 'vase' ? 0.34 : 0.3,
      fragile: opts?.fragile ?? kind === 'vase',
      broken: false,
      asleep: true,
      knockedOver: false,
      pickupable: opts?.pickupable ?? true,
      inPocket: false,
      thrownByPlayer: false,
    };
    this.props.push(prop);
    return prop;
  }

  /**
   * Cleanly pockets a prop into player's Prank Inventory (NEVER shatters on pickup!)
   */
  storeInPocket(prop: PhysicsProp): void {
    prop.inPocket = true;
    prop.asleep = true;
    prop.vel.set(0, 0, 0);
    prop.mesh.visible = false;
  }

  /**
   * Hurls a pocketed prop cleanly along a high ballistic arc to `targetPoint`!
   */
  throwFromPocket(prop: PhysicsProp, origin: THREE.Vector3, targetPoint: THREE.Vector3): void {
    prop.inPocket = false;
    prop.broken = false;
    prop.thrownByPlayer = true;
    prop.mesh.visible = true;
    prop.pos.copy(origin);
    prop.mesh.position.copy(origin);

    const { vel } = computeBallisticVelocity(origin, targetPoint, 16.5);
    this.launchProp(prop, vel);
  }

  addPushableCart(id: string, kind: 'bar_cart' | 'swivel_chair', pos: THREE.Vector3): PushableCart {
    const mesh = createFurnitureMesh(kind as FurnitureKind);
    mesh.position.copy(pos);
    this.scene.add(mesh);

    const cart: PushableCart = {
      id,
      kind,
      mesh,
      pos: pos.clone(),
      vel: new THREE.Vector3(),
      radius: kind === 'bar_cart' ? 0.54 : 0.42,
    };
    this.carts.push(cart);
    return cart;
  }

  spawnSoundPulse(origin: THREE.Vector3, maxRadius: number, color = 0x38bdf8): void {
    const geo = new THREE.RingGeometry(0.22, 0.38, 32);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(origin.x, 0.08, origin.z);
    this.scene.add(mesh);

    this.soundPulses.push({
      mesh,
      origin: origin.clone(),
      maxRadius,
      age: 0,
      duration: 0.78,
      color,
    });
  }

  launchProp(prop: PhysicsProp, impulse: THREE.Vector3): void {
    if (prop.broken) return;
    prop.asleep = false;
    prop.vel.copy(impulse);
    prop.rotVel.set(
      (Math.random() - 0.5) * 14,
      (Math.random() - 0.5) * 12,
      (Math.random() - 0.5) * 14,
    );
    if (!prop.knockedOver) {
      prop.knockedOver = true;
      this.callbacks.onPropKnocked(prop);
    }
  }

  bumpPropsNear(moverPos: THREE.Vector3, moverVel: THREE.Vector3, moverRadius: number, isRolling = false): void {
    const speed = Math.hypot(moverVel.x, moverVel.z);
    if (speed < 2.2 && !isRolling) return;

    for (const prop of this.props) {
      if (prop.broken || prop.inPocket) continue;
      // Don't accidentally shatter tabletop vases just walking past them — only floor props or dive-roll!
      if (prop.asleep && prop.pos.y > 0.5 && !isRolling) continue;
      const dx = prop.pos.x - moverPos.x;
      const dz = prop.pos.z - moverPos.z;
      const dist = Math.hypot(dx, dz);
      const minDist = moverRadius + prop.radius + (isRolling ? 0.28 : 0.1);
      if (dist < minDist && prop.pos.y < 1.25) {
        const nx = dist > 0.01 ? dx / dist : 1;
        const nz = dist > 0.01 ? dz / dist : 0;
        const kickPower = Math.min(11.0, (isRolling ? 6.8 : 4.2) + speed * 0.85);
        this.launchProp(
          prop,
          new THREE.Vector3(
            nx * kickPower + moverVel.x * 0.4,
            3.8 + Math.random() * 2.0,
            nz * kickPower + moverVel.z * 0.4,
          ),
        );
        audio.playPropCrash(false);
        this.callbacks.onSoundEmitted(prop.pos, prop.fragile ? 9.0 : 6.5, 'prop_bump', 0xf97316);
      }
    }

    for (const cart of this.carts) {
      const dx = cart.pos.x - moverPos.x;
      const dz = cart.pos.z - moverPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < moverRadius + cart.radius + 0.14) {
        const nx = dist > 0.01 ? dx / dist : 1;
        const nz = dist > 0.01 ? dz / dist : 0;
        const shove = isRolling ? 12.2 : Math.max(6.8, speed * 1.5);
        cart.vel.set(nx * shove, 0, nz * shove);
        audio.playPropCrash(false);
        this.callbacks.onSoundEmitted(cart.pos, 9.5, 'cart_shove', 0xfacc15);
      }
    }
  }

  private shatterVase(prop: PhysicsProp): void {
    if (prop.broken) return;
    prop.broken = true;
    prop.asleep = true;
    prop.mesh.visible = false;

    const shardGroup = new THREE.Group();
    shardGroup.position.set(prop.pos.x, 0.04, prop.pos.z);

    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.2 });

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.3;
      const r = 0.12 + Math.random() * 0.65;
      const shard = new THREE.Mesh(
        new THREE.ConeGeometry(0.08 + Math.random() * 0.07, 0.06, 3),
        i % 2 === 0 ? whiteMat : blueMat,
      );
      shard.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r);
      shard.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      shardGroup.add(shard);
    }

    this.scene.add(shardGroup);
    prop.shardGroup = shardGroup;

    audio.playPropCrash(true);
    this.callbacks.onSoundEmitted(prop.pos, 13.0, 'vase_shatter', 0xef4444);
    this.callbacks.onVaseBroken(prop);
  }

  tidyProp(prop: PhysicsProp): void {
    if (prop.broken) return;
    prop.knockedOver = false;
    prop.asleep = true;
    prop.vel.set(0, 0, 0);
    prop.rotVel.set(0, 0, 0);
    prop.pos.copy(prop.homePos);
    prop.mesh.position.copy(prop.homePos);
    prop.mesh.rotation.set(0, 0, 0);
  }

  spawnProjectile(
    kind: 'slipper' | 'pillow',
    origin: THREE.Vector3,
    targetPos: THREE.Vector3,
    target: 'player' | 'drone',
  ): void {
    const mesh = createPropMesh(kind);
    mesh.position.copy(origin);
    this.scene.add(mesh);

    const dir = new THREE.Vector3().subVectors(targetPos, origin);
    const dist = Math.max(0.5, dir.length());
    dir.normalize();
    const speed = target === 'drone' ? 11.0 : 9.6;
    const vel = dir.multiplyScalar(speed);
    vel.y += Math.min(3.2, dist * 0.32);

    this.projectiles.push({
      mesh,
      pos: origin.clone(),
      vel,
      target,
      life: 2.2,
    });
  }

  update(
    dt: number,
    colliders: BoxCollider[],
    playerPos: THREE.Vector3,
    playerInvuln: boolean,
    dronePos: THREE.Vector3 | null,
    onBowlingHitCheck?: (cartPos: THREE.Vector3, cartSpeed: number) => void,
    onThrownPropMidairCheck?: (prop: PhysicsProp) => boolean,
  ): void {
    for (const prop of this.props) {
      if (prop.broken || prop.inPocket || prop.asleep) continue;

      prop.vel.y -= 16.5 * dt;
      prop.pos.addScaledVector(prop.vel, dt);

      // High-flying thrown props sail cleanly OVER low furniture (< 1.25m)!
      const activeWalls = prop.pos.y > 1.25 ? colliders.filter((c) => c.height > 2.2) : colliders;
      const prevX = prop.pos.x;
      const prevZ = prop.pos.z;
      resolveCircleColliders(prop.pos, prop.radius, activeWalls);
      if (Math.abs(prop.pos.x - prevX) > 0.005) prop.vel.x *= -0.5;
      if (Math.abs(prop.pos.z - prevZ) > 0.005) prop.vel.z *= -0.5;

      // Midair direct prank hit check (Cream Pie / Hot Sauce / Soap Bottle right in an NPC's face!)
      if (prop.thrownByPlayer && onThrownPropMidairCheck && onThrownPropMidairCheck(prop)) {
        prop.thrownByPlayer = false;
        if (prop.kind === 'cream_pie' || prop.kind === 'hot_sauce' || prop.kind === 'soap_bottle') {
          prop.broken = true;
          prop.asleep = true;
          prop.mesh.visible = false;
          continue;
        }
      }

      // Domino chain collision
      if (prop.vel.lengthSq() > 4.0) {
        for (const other of this.props) {
          if (other === prop || other.broken || other.inPocket) continue;
          if (other.pos.distanceTo(prop.pos) < prop.radius + other.radius + 0.14) {
            this.launchProp(other, new THREE.Vector3(prop.vel.x * 0.65, 3.0, prop.vel.z * 0.65));
          }
        }
      }

      if (prop.pos.y <= 0.03) {
        const impactSpeed = Math.abs(prop.vel.y) + Math.hypot(prop.vel.x, prop.vel.z) * 0.5;
        prop.pos.y = 0.03;

        // Special splash prank props explode on impact!
        if (
          prop.thrownByPlayer &&
          (prop.kind === 'cream_pie' || prop.kind === 'hot_sauce' || prop.kind === 'soap_bottle')
        ) {
          prop.thrownByPlayer = false;
          prop.broken = true;
          prop.asleep = true;
          prop.mesh.visible = false;
          this.callbacks.onPropPrankSplash?.(prop, prop.pos.clone());
          continue;
        }

        if (prop.fragile && impactSpeed > 3.0) {
          prop.thrownByPlayer = false;
          this.shatterVase(prop);
          continue;
        }

        if (Math.abs(prop.vel.y) > 1.4) {
          prop.vel.y *= -0.4;
          prop.vel.x *= 0.62;
          prop.vel.z *= 0.62;
          if (prop.kind === 'alarm_clock') {
            audio.playAlert('suspicious');
            this.callbacks.onSoundEmitted(prop.pos, 14.0, 'alarm_throw', 0xfacc15);
            if (prop.thrownByPlayer) {
              this.callbacks.onPropPrankSplash?.(prop, prop.pos.clone());
            }
          } else {
            audio.playPropCrash(false);
            this.callbacks.onSoundEmitted(prop.pos, 9.5, 'prop_throw', 0x38bdf8);
          }
        } else {
          prop.thrownByPlayer = false;
          prop.vel.y = 0;
          prop.vel.x *= Math.pow(0.08, dt);
          prop.vel.z *= Math.pow(0.08, dt);
          prop.rotVel.multiplyScalar(Math.pow(0.05, dt));
          if (prop.vel.lengthSq() < 0.01) {
            prop.vel.set(0, 0, 0);
            prop.asleep = true;
          }
        }
      }

      prop.mesh.position.copy(prop.pos);
      prop.mesh.rotation.x += prop.rotVel.x * dt;
      prop.mesh.rotation.y += prop.rotVel.y * dt;
      prop.mesh.rotation.z += prop.rotVel.z * dt;
    }

    for (const cart of this.carts) {
      const spd = Math.hypot(cart.vel.x, cart.vel.z);
      if (spd < 0.05) continue;
      cart.pos.x += cart.vel.x * dt;
      cart.pos.z += cart.vel.z * dt;
      const px = cart.pos.x;
      const pz = cart.pos.z;
      resolveCircleColliders(cart.pos, cart.radius, colliders);
      if (Math.abs(cart.pos.x - px) > 0.005) cart.vel.x *= -0.5;
      if (Math.abs(cart.pos.z - pz) > 0.005) cart.vel.z *= -0.5;

      if (spd > 2.2) {
        this.bumpPropsNear(cart.pos, cart.vel, cart.radius, false);
        onBowlingHitCheck?.(cart.pos, spd);
      }

      cart.vel.multiplyScalar(Math.pow(0.28, dt));
      cart.mesh.position.copy(cart.pos);
      cart.mesh.rotation.y += (cart.kind === 'swivel_chair' ? spd * 1.4 : spd * 0.25) * dt;
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;
      proj.vel.y -= 9.8 * dt;
      proj.pos.addScaledVector(proj.vel, dt);
      proj.mesh.position.copy(proj.pos);
      proj.mesh.rotation.x += 12 * dt;
      proj.mesh.rotation.z += 9 * dt;

      let remove = proj.life <= 0 || proj.pos.y < 0.05;
      if (!remove && proj.target === 'player' && !playerInvuln) {
        const d = Math.hypot(proj.pos.x - playerPos.x, proj.pos.z - playerPos.z);
        if (d < 0.65 && Math.abs(proj.pos.y - 1.0) < 0.85) {
          audio.playBonk();
          this.callbacks.onProjectileHitPlayer();
          remove = true;
        }
      } else if (!remove && proj.target === 'drone' && dronePos) {
        if (proj.pos.distanceTo(dronePos) < 0.72) {
          audio.playBonk();
          this.callbacks.onProjectileHitDrone();
          remove = true;
        }
      }

      if (remove) {
        this.scene.remove(proj.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.soundPulses.length - 1; i >= 0; i--) {
      const p = this.soundPulses[i];
      p.age += dt;
      const t = p.age / p.duration;
      if (t >= 1) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.soundPulses.splice(i, 1);
        continue;
      }
      const radius = 0.4 + t * p.maxRadius;
      const scale = radius / 0.38;
      p.mesh.scale.set(scale, scale, 1);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.78;
    }
  }
}
