import * as THREE from 'three';
import { ITEMS_BY_ID } from '../data/items';
import type { GadgetId } from '../data/types';
import { audio } from './audio';
import { createGadgetMesh } from './meshes';
import type { NpcEntity, NpcManager } from './npcs';
import type { ParticleSystem } from './particles';
import { resolveCircleColliders, type BoxCollider, type PhysicsWorld } from './physics';

interface ActiveDuck {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  landed: boolean;
  squeaksLeft: number;
  squeakTimer: number;
}

interface ActiveTrap {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  used: boolean;
}

export interface RCUnit {
  kind: 'vacuum' | 'drone';
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  pitch: number;
  stunTimer: number;
  buzzTimer: number;
}

export interface GadgetSlotState {
  id: GadgetId;
  charges: number;
  active: boolean;
  deployed: boolean;
  stunned: boolean;
}

export class GadgetManager {
  slots: GadgetSlotState[] = [];
  ducks: ActiveDuck[] = [];
  traps: ActiveTrap[] = [];
  rcUnit: RCUnit | null = null;
  disguiseActive = false;

  private scene: THREE.Scene;
  private knockCooldown = 0;

  constructor(scene: THREE.Scene, equippedGadgets: GadgetId[]) {
    this.scene = scene;
    this.slots = equippedGadgets.map((id) => ({
      id,
      charges: ITEMS_BY_ID[id]?.charges ?? 1,
      active: false,
      deployed: false,
      stunned: false,
    }));
  }

  hasRCDeployed(): boolean {
    return this.rcUnit !== null;
  }

  getActiveRC(): RCUnit | null {
    return this.rcUnit;
  }

  blowDisguise(particles: ParticleSystem, playerPos: THREE.Vector3, onToast: (msg: string) => void): void {
    if (!this.disguiseActive) return;
    this.disguiseActive = false;
    for (const s of this.slots) {
      if (s.id === 'housekeeping_cart') s.active = false;
    }
    audio.playAlert('suspicious');
    particles.spawnComicCallout(playerPos, '伪装穿帮!!', '#ef4444', '#ffffff');
    onToast('🚨 穿帮啦！举起相机暴露了保洁伪装！');
  }

  useSlot(
    slotIndex: number,
    playerPos: THREE.Vector3,
    playerYaw: number,
    npcs: NpcManager,
    physics: PhysicsWorld,
    particles: ParticleSystem,
    onToast: (msg: string) => void,
  ): { toggledRC?: boolean } {
    const slot = this.slots[slotIndex];
    if (!slot) return {};

    switch (slot.id) {
      case 'rubber_duck': {
        if (slot.charges <= 0) {
          onToast('🦆 发声玩具鸭已经用完啦！');
          return {};
        }
        slot.charges--;
        const mesh = createGadgetMesh('rubber_duck');
        const start = new THREE.Vector3(playerPos.x, 1.15, playerPos.z);
        mesh.position.copy(start);
        this.scene.add(mesh);

        const forward = new THREE.Vector3(Math.sin(playerYaw), 0, Math.cos(playerYaw));
        this.ducks.push({
          mesh,
          pos: start,
          vel: new THREE.Vector3(forward.x * 7.5, 4.0, forward.z * 7.5),
          landed: false,
          squeaksLeft: 3,
          squeakTimer: 0.15,
        });
        audio.playDuckSqueak();
        onToast(`🦆 扔出发声玩具鸭！（剩余 ${slot.charges}）`);
        return {};
      }

      case 'banana_peel': {
        if (slot.charges <= 0) {
          onToast('🍌 香蕉皮陷阱已经铺完了！');
          return {};
        }
        slot.charges--;
        const mesh = createGadgetMesh('banana_peel');
        const dropPos = new THREE.Vector3(
          playerPos.x + Math.sin(playerYaw) * 0.9,
          0.02,
          playerPos.z + Math.cos(playerYaw) * 0.9,
        );
        mesh.position.copy(dropPos);
        this.scene.add(mesh);
        this.traps.push({ mesh, pos: dropPos, used: false });
        audio.playPickup();
        particles.emitBurst(dropPos.clone().add(new THREE.Vector3(0, 0.2, 0)), 'sparkles', 4);
        onToast(`🍌 铺设滑溜香蕉皮陷阱！（剩余 ${slot.charges}）`);
        return {};
      }

      case 'housekeeping_cart': {
        if (!this.disguiseActive) {
          this.disguiseActive = true;
          slot.active = true;
          audio.playPickup();
          particles.spawnComicCallout(playerPos, '变身保洁!', '#34d399', '#0f172a');
          onToast('🧹 启用保洁推车伪装！保安不会盘查你，再按一次可敲门诱敌！');
        } else {
          if (this.knockCooldown <= 0) {
            this.knockCooldown = 4.5;
            audio.playKnock();
            audio.playVoiceChirp('housekeeping');
            physics.spawnSoundPulse(playerPos, 9.5, 0x34d399);
            particles.spawnComicCallout(playerPos, '客房保洁!!', '#34d399', '#0f172a');
            npcs.lureTargetTo(new THREE.Vector3(3.6, 0, 2.2), particles);
            npcs.summonDeliveryToSuite(new THREE.Vector3(-4.2, 0, 2.8), particles);
            onToast('🚪 “您好，客房保洁！” — 目标和外卖员都好奇地走出来查看了！');
          } else {
            this.disguiseActive = false;
            slot.active = false;
            onToast('🧹 已收起保洁推车。');
          }
        }
        return {};
      }

      case 'rc_vacuum': {
        if (!this.rcUnit || this.rcUnit.kind !== 'vacuum') {
          if (this.rcUnit) this.scene.remove(this.rcUnit.mesh);
          const mesh = createGadgetMesh('rc_vacuum');
          const spawn = new THREE.Vector3(
            playerPos.x + Math.sin(playerYaw) * 0.85,
            0.02,
            playerPos.z + Math.cos(playerYaw) * 0.85,
          );
          mesh.position.copy(spawn);
          this.scene.add(mesh);
          this.rcUnit = {
            kind: 'vacuum',
            mesh,
            pos: spawn,
            vel: new THREE.Vector3(),
            yaw: playerYaw,
            pitch: 0.1,
            stunTimer: 0,
            buzzTimer: 0,
          };
          slot.deployed = true;
          slot.active = true;
          audio.playPickup();
          onToast('🤖 遥控扫地机已出动！按 Tab 或 V 切换低视角钻床底偷拍！');
          return { toggledRC: true };
        }
        return { toggledRC: true };
      }

      case 'mini_drone': {
        if (!this.rcUnit || this.rcUnit.kind !== 'drone') {
          if (this.rcUnit) this.scene.remove(this.rcUnit.mesh);
          const mesh = createGadgetMesh('mini_drone');
          const spawn = new THREE.Vector3(
            playerPos.x + Math.sin(playerYaw) * 0.8,
            2.52,
            playerPos.z + Math.cos(playerYaw) * 0.8,
          );
          mesh.position.copy(spawn);
          this.scene.add(mesh);
          this.rcUnit = {
            kind: 'drone',
            mesh,
            pos: spawn,
            vel: new THREE.Vector3(),
            yaw: playerYaw,
            pitch: -0.45,
            stunTimer: 0,
            buzzTimer: 0,
          };
          slot.deployed = true;
          slot.active = true;
          audio.playPickup();
          onToast('🚁 迷你狗仔无人机升空！按 Tab 或 V 切换航拍视角，小心 NPC 扔抱枕防空！');
          return { toggledRC: true };
        }
        return { toggledRC: true };
      }
    }
  }

  kickVacuum(byNpc: NpcEntity, particles: ParticleSystem, onToast: (msg: string) => void): void {
    if (!this.rcUnit || this.rcUnit.kind !== 'vacuum' || this.rcUnit.stunTimer > 0) return;
    this.rcUnit.stunTimer = 3.8;
    const dx = this.rcUnit.pos.x - byNpc.pos.x;
    const dz = this.rcUnit.pos.z - byNpc.pos.z;
    const len = Math.max(0.1, Math.hypot(dx, dz));
    this.rcUnit.vel.set((dx / len) * 9.5, 4.2, (dz / len) * 9.5);
    audio.playBonk();
    particles.emitBurst(this.rcUnit.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), 'slip_stars', 8);
    onToast(`🦶 挡路了！${byNpc.displayName}一脚把遥控扫地机踹飞了！`);
  }

  swatDrone(particles: ParticleSystem, onToast: (msg: string) => void): void {
    if (!this.rcUnit || this.rcUnit.kind !== 'drone' || this.rcUnit.stunTimer > 0) return;
    this.rcUnit.stunTimer = 3.4;
    this.rcUnit.vel.set((Math.random() - 0.5) * 4, -2.5, (Math.random() - 0.5) * 4);
    particles.emitBurst(this.rcUnit.pos.clone(), 'slip_stars', 10);
    onToast('💥 无人机被防空抱枕击中，正在紧急重启！');
  }

  update(
    dt: number,
    colliders: BoxCollider[],
    npcs: NpcManager,
    physics: PhysicsWorld,
    particles: ParticleSystem,
    onSound: (origin: THREE.Vector3, radius: number, source: string, color?: number) => void,
    onNpcSlipped: () => void,
    onToast: (msg: string) => void,
  ): void {
    this.knockCooldown = Math.max(0, this.knockCooldown - dt);

    for (let i = this.ducks.length - 1; i >= 0; i--) {
      const d = this.ducks[i];
      if (!d.landed) {
        d.vel.y -= 15.5 * dt;
        d.pos.addScaledVector(d.vel, dt);
        resolveCircleColliders(d.pos, 0.22, colliders);
        if (d.pos.y <= 0.02) {
          d.pos.y = 0.02;
          d.landed = true;
          d.vel.set(0, 0, 0);
        }
        d.mesh.position.copy(d.pos);
        d.mesh.rotation.y += dt * 7;
      } else {
        d.squeakTimer -= dt;
        if (d.squeakTimer <= 0 && d.squeaksLeft > 0) {
          d.squeaksLeft--;
          d.squeakTimer = 1.25;
          audio.playDuckSqueak();
          onSound(d.pos, 11.5, 'duck', 0xfacc15);
          particles.emitBurst(d.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 'notes', 4);
          particles.spawnComicCallout(d.pos.clone().add(new THREE.Vector3(0, -1.5, 0)), '嘎!!', '#facc15', '#0f172a');
          d.mesh.scale.set(1.28, 0.74, 1.28);
        }
        d.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 8));
        if (d.squeaksLeft <= 0 && d.squeakTimer < -1.0) {
          this.scene.remove(d.mesh);
          this.ducks.splice(i, 1);
        }
      }
    }

    for (const trap of this.traps) {
      if (trap.used) continue;
      for (const npc of npcs.npcs) {
        if (npc.state === 'SLIPPED_AIRBORNE' || npc.state === 'SLIPPED_GROUND') continue;
        const dist = Math.hypot(npc.pos.x - trap.pos.x, npc.pos.z - trap.pos.z);
        if (dist < 1.05) {
          if (npcs.slipNpc(npc, particles, onToast)) {
            trap.used = true;
            trap.mesh.visible = false;
            onNpcSlipped();
            break;
          }
        }
      }
    }

    const rc = this.rcUnit;
    if (rc) {
      audio.updateDroneLoop(rc.kind === 'drone' && rc.stunTimer <= 0);
      for (const s of this.slots) {
        if (s.id === 'rc_vacuum' || s.id === 'mini_drone') {
          s.stunned = rc.stunTimer > 0;
        }
      }

      if (rc.stunTimer > 0) {
        rc.stunTimer -= dt;
        rc.vel.y -= 13 * dt;
        rc.pos.addScaledVector(rc.vel, dt);
        resolveCircleColliders(rc.pos, 0.28, colliders, {
          isLowRC: rc.kind === 'vacuum',
          isAerial: rc.kind === 'drone',
        });
        if (rc.pos.y <= 0.04) {
          rc.pos.y = 0.04;
          rc.vel.y *= -0.35;
          rc.vel.x *= 0.7;
          rc.vel.z *= 0.7;
        }
        rc.mesh.rotation.x += dt * 10;
        rc.mesh.rotation.z += dt * 8;
        rc.mesh.position.copy(rc.pos);
        if (rc.stunTimer <= 0) {
          rc.mesh.rotation.set(0, rc.yaw, 0);
          rc.vel.set(0, 0, 0);
          if (rc.kind === 'drone') rc.pos.y = 2.52;
        }
      } else {
        if (rc.kind === 'drone') {
          rc.pos.y = 2.52 + Math.sin(performance.now() * 0.008) * 0.05;
          rc.mesh.traverse((obj) => {
            if (obj.name === 'rotor') obj.rotation.y += dt * 36;
          });
          rc.buzzTimer -= dt;
          if (rc.buzzTimer <= 0) {
            rc.buzzTimer = 1.9;
            physics.spawnSoundPulse(new THREE.Vector3(rc.pos.x, 0.1, rc.pos.z), 4.6, 0x38bdf8);
          }
        } else {
          rc.pos.y = 0.02;
        }
        rc.mesh.position.copy(rc.pos);
        rc.mesh.rotation.set(0, rc.yaw, 0);
      }
    } else {
      audio.stopDroneLoop();
    }
  }
}
