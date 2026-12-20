import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { ActiveContract } from '../data/types';
import { createCharacterMesh, createGuardMesh, type CharacterRig } from './meshes';
import { ParticleSystem } from './particles';
import { PhysicsWorld } from './physics';
import { buildRoom808, type Room808Map } from './room808';

/**
 * Bright, Vibrant Sunlit Sunset Resort Showcase behind the Lobby!
 * Smoothly sweeps over the 6-zone Grand Penthouse: Sunset Pool + Pink Flamingo + Champagne Lounge + Piano + Master Suite!
 */
export class LobbyDiorama {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private envRT: THREE.WebGLRenderTarget;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private contract: ActiveContract;

  private room!: Room808Map;
  private particles!: ParticleSystem;
  private targetA!: CharacterRig;
  private targetB!: CharacterRig;
  private guard!: CharacterRig;

  private animId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private fxTimer = 0.8;
  private lightningTimer = 4.2;

  constructor(container: HTMLElement, contract: ActiveContract) {
    this.container = container;
    this.contract = contract;

    const w = container.clientWidth || window.innerWidth;
    const h = Math.max(1, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.2, 160);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.15, 0.3, 1.18);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.rebuildScene();
    window.addEventListener('resize', this.onResize);
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  updateContract(contract: ActiveContract): void {
    this.contract = contract;
    this.rebuildScene();
  }

  private rebuildScene(): void {
    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }
    const isBlackout = this.contract.environment.id === 'blackout';
    this.scene.environmentIntensity = isBlackout ? 0.14 : 0.24;
    this.renderer.toneMappingExposure = isBlackout ? 0.92 : 1.0;

    const noopPhysics = new PhysicsWorld(this.scene, {
      onSoundEmitted: () => {},
      onVaseBroken: () => {},
      onPropKnocked: () => {},
      onProjectileHitPlayer: () => {},
      onProjectileHitDrone: () => {},
    });

    this.room = buildRoom808(this.scene, noopPhysics, this.contract);
    this.particles = new ParticleSystem(this.scene, this.contract.environment.id === 'thunderstorm');

    const withWig = this.contract.personality.id === 'hairline_guardian';
    this.targetA = createCharacterMesh('targetA', {
      withRemovableWig: withWig,
      twist: this.contract.twist.id,
    });
    this.targetA.root.position.set(10.8, 0, -2.8);
    this.targetA.root.rotation.y = 1.5;
    this.scene.add(this.targetA.root);

    this.targetB = createCharacterMesh('targetB', {
      withRemovableWig: withWig,
      twist: this.contract.twist.id,
    });
    this.targetB.root.position.set(13.5, 0, -2.8);
    this.targetB.root.rotation.y = -1.5;
    this.scene.add(this.targetB.root);

    this.guard = createGuardMesh();
    this.guard.root.position.set(-13.0, 0, 0);
    this.scene.add(this.guard.root);
  }

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  private loop = (now: number) => {
    this.animId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // Scenic resort sweep framing the Pool, Flamingo, Champagne Lounge, Piano & Master Suite!
    const angle = Math.sin(this.elapsed * 0.14) * 0.42;
    this.camera.position.set(
      2.2 + Math.sin(angle) * 16.5,
      11.8 + Math.sin(this.elapsed * 0.25) * 0.5,
      18.5 * Math.cos(angle) + 3.2,
    );
    this.camera.lookAt(2.4, 1.0, 0.8);

    this.room.lootMesh.rotation.y += dt * 1.6;
    if (this.room.poolWaterTex) {
      this.room.poolWaterTex.offset.x += dt * 0.08;
      this.room.poolWaterTex.offset.y += dt * 0.05;
    }
    if (this.room.flamingoMesh) {
      this.room.flamingoMesh.position.y = 0.14 + Math.sin(this.elapsed * 2.1) * 0.055;
      this.room.flamingoMesh.rotation.y += dt * 0.25;
    }

    // Animate 3D Sunset Resort Exterior (cruising blimp, drifting balloon, swaying palms, bobbing prank badges!)
    const ext = this.room.exterior;
    const blimpAng = this.elapsed * 0.11;
    ext.blimp.position.set(Math.cos(blimpAng) * 32, 12.2 + Math.sin(this.elapsed * 0.7) * 0.6, Math.sin(blimpAng) * 28);
    ext.blimp.rotation.y = -blimpAng;
    ext.balloon.position.y = 10.4 + Math.sin(this.elapsed * 0.55) * 1.1;
    ext.balloon.rotation.y += dt * 0.15;
    ext.palms.forEach((p, idx) => {
      p.rotation.z = Math.sin(this.elapsed * 1.5 + idx * 1.1) * 0.055;
    });
    this.room.prankBadges.forEach((b, idx) => {
      b.sprite.position.y = b.baseY + Math.sin(this.elapsed * 3.0 + idx * 0.8) * 0.14;
    });

    const gz = Math.sin(this.elapsed * 0.42) * 6.5;
    this.guard.root.position.set(-13.0, 0, gz);
    this.guard.root.rotation.y = Math.cos(this.elapsed * 0.42) > 0 ? 0 : Math.PI;
    const gSwing = Math.sin(this.elapsed * 6.5) * 0.45;
    this.guard.leftLeg.rotation.x = gSwing;
    this.guard.rightLeg.rotation.x = -gSwing;

    const t = this.elapsed * 3.5;
    const twist = this.contract.twist.id;
    if (twist === 'wrong_room') {
      this.targetA.rightArm.rotation.x = -1.45 + Math.sin(t * 2.2) * 0.4;
      this.targetB.rightArm.rotation.x = -1.45 + Math.cos(t * 2.2) * 0.4;
    } else if (twist === 'classic') {
      this.targetA.rightArm.rotation.x = -1.15 + Math.sin(t) * 0.25;
      this.targetB.rightArm.rotation.x = -1.15 + Math.sin(t) * 0.25;
    }

    this.fxTimer -= dt;
    if (this.fxTimer <= 0) {
      this.fxTimer = 1.6;
      if (twist === 'classic') this.particles.emitBurst(new THREE.Vector3(12.2, 1.8, -2.8), 'hearts', 2);
      else if (twist === 'wrong_room') this.particles.emitBurst(new THREE.Vector3(11.4, 1.5, -2.8), 'crumbs', 4);
      else this.particles.emitBurst(new THREE.Vector3(12.2, 1.4, -2.8), 'sparkles', 2);
    }

    if (this.contract.environment.id === 'thunderstorm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 5.5 + Math.random() * 4.0;
        this.room.lightningLight.intensity = 3.2;
      } else {
        this.room.lightningLight.intensity = Math.max(0, this.room.lightningLight.intensity - dt * 10);
      }
    }

    this.particles.update(dt);
    this.composer.render();
  };

  dispose(): void {
    cancelAnimationFrame(this.animId);
    window.removeEventListener('resize', this.onResize);
    this.composer.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
