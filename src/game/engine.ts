import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { getCaptureItem } from '../data/items';
import { rollRunStunts } from '../data/stunts';
import type {
  ActiveContract,
  CaptureId,
  CapturedPhoto,
  GadgetId,
  PhotoFilterMode,
  RunSummary,
  StuntMissionDef,
} from '../data/types';
import { audio } from './audio';
import {
  CameraSystem,
  PHOTO_FILTER_LABELS,
  type CameraViewMode,
  type LiveDetectionStatus,
} from './cameraSystem';
import { GadgetManager, type GadgetSlotState } from './gadgets';
import { createCharacterMesh, type CharacterRig, type PropKind } from './meshes';
import { NpcManager, type NpcEntity, type NpcRole, type NpcState } from './npcs';
import { ParticleSystem } from './particles';
import { PhysicsWorld, resolveCircleColliders, type PhysicsProp } from './physics';
import { buildRoom808, type Room808Map, type SandboxDevice, type WardrobeSpot } from './room808';
import { getSignTexture } from './textures';

export interface MinimapNpc {
  role: NpcRole;
  x: number;
  z: number;
  yaw: number;
  state: NpcState;
  visionRange: number;
  visionHalfAngle: number;
}

export interface MinimapSnapshot {
  stageId: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  playerX: number;
  playerZ: number;
  playerYaw: number;
  npcs: MinimapNpc[];
  lootPos: { x: number; z: number } | null;
  receiptPos: { x: number; z: number } | null;
  rcPos: { x: number; z: number; kind: 'vacuum' | 'drone' } | null;
  wardrobes: { x: number; z: number }[];
  exitPos: { x: number; z: number };
}

export interface PocketItemView {
  id: string;
  kind: PropKind;
  icon: string;
  name: string;
  selected: boolean;
}

export interface HudSnapshot {
  viewMode: CameraViewMode;
  captureId: CaptureId;
  shotsLeft: number;
  maxShots: number;
  bestPhotoScore: number;
  alertLevel: 'safe' | 'suspicious' | 'chase';
  crouching: boolean;
  rolling: boolean;
  aimingThrow: boolean;
  stamina: number;
  focusMeter: number;
  bulletTimeActive: boolean;
  prankCombo: number;
  prankComboTimer: number;
  prankComboLabel: string;
  stunts: { def: StuntMissionDef; done: boolean }[];
  grappleActive: boolean;
  grappleProgress: number;
  grappleTimeLeft: number;
  grappleCaptorName: string;
  hotPursuitActive: boolean;
  hiddenInCake: boolean;
  photoFilter: PhotoFilterMode;
  hiddenInWardrobe: boolean;
  disguised: boolean;
  pocket: PocketItemView[];
  stoleLoot: boolean;
  foundReceipt: boolean;
  brokenVases: number;
  rcAvailable: boolean;
  rcKind: 'vacuum' | 'drone' | null;
  rcStunned: boolean;
  gadgets: GadgetSlotState[];
  interactPrompt: string | null;
  extractHoldProgress: number;
  liveDetection: LiveDetectionStatus | null;
  flashAlpha: number;
  shutterBlink: boolean;
  goldenShotActive: boolean;
  thunderMaskActive: boolean;
  caughtBanner: string | null;
  minimap: MinimapSnapshot;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onPhotoSnapped: (photo: CapturedPhoto, isGolden: boolean) => void;
  onToast: (msg: string) => void;
  onDanmaku?: (text: string) => void;
  onRunFinished: (summary: RunSummary) => void;
}

const MAX_POCKET = 4;

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private envRT: THREE.WebGLRenderTarget;
  private scene: THREE.Scene;
  private contract: ActiveContract;
  private captureId: CaptureId;
  private callbacks: EngineCallbacks;

  private particles: ParticleSystem;
  private physics: PhysicsWorld;
  private room: Room808Map;
  private npcs: NpcManager;
  private gadgets: GadgetManager;
  private camSys: CameraSystem;

  private playerRig: CharacterRig;
  private playerLight: THREE.PointLight | null = null;
  private playerPos = new THREE.Vector3(-14.2, 0, 8.2);
  private playerVel = new THREE.Vector3();
  private playerYaw = 1.9;
  private playerWalkPhase = 0;
  private footstepTimer = 0;
  private playerStaggerTimer = 0;
  private spawnGraceTimer = 1.8;

  // Dive-Roll & Bullet-Time Focus + Live Prank Combo Engine!
  private rollTimer = 0;
  private rollDir = new THREE.Vector3(1, 0, 0);
  private stamina = 100;
  private focusMeter = 100;
  private bulletTimeActive = false;
  private prankCombo = 0;
  private maxPrankCombo = 0;
  private prankComboTimer = 0;
  private prankComboLabel = '';
  private discoVisualTimer = 0;

  // Prank Pocket Inventory (collect up to 4 items with E — NEVER breaks at your feet! Hold LMB/G to aim-throw to cursor!)
  private pocket: PhysicsProp[] = [];
  private selectedPocketIdx = 0;
  private aimingThrow = false;
  private throwAimPoint = new THREE.Vector3(-10, 0.05, 8);
  private mouseClientX = 0;
  private mouseClientY = 0;

  private hiddenWardrobe: WardrobeSpot | null = null;
  private hiddenInCake = false;
  private runStunts: { def: StuntMissionDef; done: boolean }[] = [];
  private grappleActive = false;
  private grappleUsed = false;
  private grappleProgress = 0;
  private grappleTimer = 0;
  private grappleCaptor: NpcEntity | null = null;
  private hotPursuitActive = false;
  private microwaveTimer = 0;
  private microwavePos: THREE.Vector3 | null = null;
  private whistleCooldown = 0;

  private bestPhoto: CapturedPhoto | null = null;
  private allPhotos: CapturedPhoto[] = [];
  private allPhotosCount = 0;
  private shotsLeft: number;
  private maxShots: number;
  private shutterCooldown = 0;
  private triggeredChaseAlert = false;
  private brokenVasesCount = 0;
  private slippedNpcCount = 0;
  private elapsedSec = 0;
  private finished = false;
  private caughtFreezeTimer = 0;
  private caughtByText = '';

  private hitStopTimer = 0;
  private slowMoTimer = 0;
  private shutterBlinkTimer = 0;
  private flashAlpha = 0;
  private shakeStrength = 0;
  private thunderCycleTimer = 6.0;
  private lightningFlashTimer = 0;
  private thunderMaskTimer = 0;
  private sparkleTimer = 0;
  private lightsAutoRestoreTimer = 0;

  private keys = new Set<string>();
  private extractHoldSec = 0;
  private lastMouseX: number | null = null;
  private lastMouseY: number | null = null;
  private animId = 0;
  private lastTime = 0;
  private hudSyncTimer = 0;
  private cachedLiveDetection: LiveDetectionStatus | null = null;

  constructor(
    container: HTMLElement,
    contract: ActiveContract,
    loadout: { capture: CaptureId; gadgets: GadgetId[] },
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.contract = contract;
    this.captureId = loadout.capture;
    this.callbacks = callbacks;

    const capDef = getCaptureItem(this.captureId);
    this.maxShots = capDef.maxShots ?? 3;
    this.shotsLeft = this.maxShots;
    this.runStunts = rollRunStunts().map((def) => ({ def, done: false }));

    const width = container.clientWidth || window.innerWidth;
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = contract.environment.id === 'blackout' ? 0.92 : 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = contract.environment.id === 'blackout' ? 0.14 : 0.24;
    pmrem.dispose();

    this.particles = new ParticleSystem(this.scene, contract.environment.id === 'thunderstorm');

    this.physics = new PhysicsWorld(this.scene, {
      onSoundEmitted: (origin, radius, source, color) => {
        this.emitSound(origin, radius, source, color);
      },
      onVaseBroken: (prop) => {
        this.brokenVasesCount++;
        this.shakeStrength = Math.max(this.shakeStrength, 0.28);
        this.particles.emitBurst(prop.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 'shatter', 18);
        this.particles.spawnComicCallout(
          prop.pos.clone().add(new THREE.Vector3(0, -1.4, 0)),
          '碎啦 -¥200!',
          '#ef4444',
          '#ffffff',
        );
        this.callbacks.onToast('💥 青花瓷远端摔碎引怪！（拍到碎片+惊恐脸逆转 +¥400！）');
      },
      onPropKnocked: (prop) => {
        this.npcs.onPropKnocked(prop, this.particles, this.callbacks.onToast);
      },
      onPropPrankSplash: (prop, impactPos) => {
        this.handlePrankSplash(prop, impactPos);
      },
      onProjectileHitPlayer: () => {
        this.playerStaggerTimer = 1.2;
        this.shakeStrength = Math.max(this.shakeStrength, 0.38);
        this.particles.emitBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.35, 0)), 'slip_stars', 10);
        this.particles.spawnComicCallout(this.playerPos, '哎哟!!', '#f43f5e', '#ffffff');
        this.callbacks.onToast('🩴 被拖鞋砸中！按 Space 可翻滚无敌躲避！');
      },
      onProjectileHitDrone: () => {
        this.gadgets.swatDrone(this.particles, this.callbacks.onToast);
      },
    });

    this.room = buildRoom808(this.scene, this.physics, contract);
    this.playerPos.copy(this.room.playerSpawnPos);

    this.playerRig = createCharacterMesh('player');
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.root);

    if (contract.environment.id === 'blackout') {
      this.playerLight = new THREE.PointLight(0x93c5fd, 1.15, 7.5, 1.35);
      this.playerLight.position.set(this.playerPos.x, 1.4, this.playerPos.z);
      this.scene.add(this.playerLight);
    }

    this.npcs = new NpcManager(this.scene, contract);
    this.gadgets = new GadgetManager(this.scene, loadout.gadgets);
    this.camSys = new CameraSystem(this.scene, width / height, this.captureId);

    // Subtle crisp HDR Bloom (ONLY bright neon/sun/sparkles glow — never blows out walls/floors!)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camSys.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.15, 0.3, 1.18);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.bindEvents();
  }

  start(): void {
    audio.unlock();
    this.lastTime = performance.now();
    this.pushHud();
    const loop = (now: number) => {
      this.animId = requestAnimationFrame(loop);
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.tick(dt);
    };
    this.animId = requestAnimationFrame(loop);
  }

  dispose(): void {
    cancelAnimationFrame(this.animId);
    this.unbindEvents();
    audio.stopDroneLoop();
    this.composer.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  private emitSound(origin: THREE.Vector3, radius: number, source: string, color = 0x38bdf8): void {
    this.physics.spawnSoundPulse(origin, radius, color);
    this.npcs.onSoundHeard(
      origin,
      radius,
      source,
      this.thunderMaskTimer > 0,
      this.particles,
      (npc, level) => this.handleNpcAlert(npc, level),
      this.callbacks.onToast,
    );
  }

  private handleNpcAlert(npc: NpcEntity, level: 'suspicious' | 'chase'): void {
    if (level === 'chase') {
      if (!this.triggeredChaseAlert) {
        this.callbacks.onToast(`🚨 ${npc.displayName}发现你了！快翻滚逃生或摔门挡人！`);
      }
      this.triggeredChaseAlert = true;
      audio.playAlert('chase');
    } else {
      audio.playAlert('suspicious');
    }
  }

  private completeStunt(stuntId: string): void {
    const slot = this.runStunts.find((s) => s.def.id === stuntId && !s.done);
    if (!slot) return;
    slot.done = true;
    audio.playEscapeSuccess();
    this.particles.emitBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.8, 0)), 'confetti', 22);
    this.particles.spawnComicCallout(this.playerPos, `🎬 剧本达成 +¥${slot.def.reward}!`, '#fde047', '#0f172a');
    this.callbacks.onToast(`🏆 达成整蛊剧本「${slot.def.icon} ${slot.def.title}」！结算额外奖励 +¥${slot.def.reward}！`);
    this.callbacks.onDanmaku?.(`🎬 狗仔哥完成了【${slot.def.title}】神级剧本！！+¥${slot.def.reward}！`);
    this.checkHotPursuitTrigger();
  }

  private checkHotPursuitTrigger(): void {
    if (this.hotPursuitActive) return;
    const doneStunts = this.runStunts.filter((s) => s.done).length;
    if ((this.bestPhoto?.score.totalScore ?? 0) >= 650 || doneStunts >= 2) {
      this.hotPursuitActive = true;
      this.callbacks.onDanmaku?.('🚨 爆款神图已锁定！！快冲向走廊绿色电梯交片撤离！！');
      this.callbacks.onToast('🚨 爆款到手！冲回走廊左侧绿色「EXIT 撤离电梯」交片领大赏（或继续整蛊刷分）！');
    }
  }

  private registerPrankCombo(label: string, _bonus: number, danmaku?: string): void {
    this.prankCombo++;
    if (this.prankCombo > this.maxPrankCombo) this.maxPrankCombo = this.prankCombo;
    this.prankComboTimer = 12.5;
    this.prankComboLabel = label;
    audio.playComboChime(this.prankCombo);

    if (label.includes('触电爆炸头')) this.completeStunt('stunt_electro_afro');
    if (label.includes('泳池') || label.includes('落水')) this.completeStunt('stunt_fire_pool');
    if (label.includes('奶油糊脸')) this.completeStunt('stunt_cream_headshot');
    if (label.includes('多米诺') || label.includes('保龄球')) this.completeStunt('stunt_bowling_domino');
    if (label.includes('关门拍脸')) this.completeStunt('stunt_door_bonk');
    if (this.prankCombo >= 3) this.completeStunt('stunt_combo_three');

    if (danmaku) {
      this.callbacks.onDanmaku?.(danmaku);
    }
    if (this.prankCombo === 3) {
      this.callbacks.onDanmaku?.('🔥🔥🔥 3连整蛊核爆！！直播间弹幕刷屏了！！');
    } else if (this.prankCombo >= 5) {
      this.callbacks.onDanmaku?.('👑 年度整蛊之神降临808房！热搜前十全爆！');
    }
  }

  private handlePrankSplash(prop: PhysicsProp, impactPos: THREE.Vector3): void {
    const onPrank = (lbl: string, b: number, dm?: string) => this.registerPrankCombo(lbl, b, dm);
    let hitAnyone = false;
    for (const npc of this.npcs.npcs) {
      if (Math.hypot(npc.pos.x - impactPos.x, npc.pos.z - impactPos.z) < 2.35) {
        hitAnyone = true;
        if (prop.kind === 'cream_pie') {
          this.npcs.applyCreamFace(npc, this.particles, this.callbacks.onToast, onPrank);
        } else if (prop.kind === 'hot_sauce') {
          this.npcs.applyFireMouth(npc, this.particles, this.callbacks.onToast, onPrank);
        } else if (prop.kind === 'soap_bottle') {
          this.npcs.applySoapFoam(npc, this.particles, this.callbacks.onToast, onPrank);
          this.npcs.slipNpc(npc, this.particles, this.callbacks.onToast, onPrank);
          this.slippedNpcCount++;
        } else if (prop.kind === 'alarm_clock') {
          const zapped = this.npcs.electrocuteWetNpcsNear(impactPos, 3.2, this.particles, this.callbacks.onToast, onPrank);
          if (zapped > 0) this.hitStopTimer = 0.08;
        }
      }
    }

    if (prop.kind === 'cream_pie') {
      audio.playPieSplat();
      this.particles.emitBurst(impactPos.clone().add(new THREE.Vector3(0, 0.3, 0)), 'cream', 16);
      if (!hitAnyone) this.callbacks.onToast('🍰 奶油派啪叽砸在地板上！试着直接砸 NPC 脸上！');
    } else if (prop.kind === 'hot_sauce') {
      audio.playPropCrash(true);
      this.particles.emitBurst(impactPos.clone().add(new THREE.Vector3(0, 0.3, 0)), 'fire', 14);
      if (!hitAnyone) this.callbacks.onToast('🌶️ 辣酱瓶砸碎了！直接扔人或按 E 下进证物桌酒食更狠！');
    } else if (prop.kind === 'soap_bottle') {
      audio.playBananaSlip();
      this.particles.emitBurst(impactPos.clone().add(new THREE.Vector3(0, 0.3, 0)), 'bubbles', 18);
      if (!hitAnyone) this.callbacks.onToast('🫧 超级泡泡液炸开一地泡沫！');
    }
    this.emitSound(impactPos, 9.5, 'prank_splash', 0xf472b6);
  }

  // ==================== Events ====================
  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
    this.camSys.resize(w / h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.finished || this.caughtFreezeTimer > 0) return;
    audio.unlock();

    const code = e.code;
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }

    const firstPress = !this.keys.has(code);
    this.keys.add(code);
    if (!firstPress) return;

    if (this.grappleActive) {
      if (code === 'Space' || code === 'KeyE') {
        this.mashGrapple();
      }
      return;
    }

    if (code === 'KeyF') {
      if (!this.hiddenInCake) this.toggleViewfinder();
    } else if (code === 'KeyZ') {
      if (this.camSys.mode === 'viewfinder' || this.camSys.mode === 'rc') {
        const nextF = this.camSys.cycleFilter();
        audio.playPickup();
        this.callbacks.onToast(`🎞️ 已切换相机滤镜：${PHOTO_FILTER_LABELS[nextF]}`);
        this.pushHud();
      }
    } else if (code === 'Space') {
      if (this.hiddenInCake) {
        this.burstOutOfCake();
      } else if (this.camSys.mode === 'viewfinder' || this.camSys.mode === 'rc') {
        this.triggerShutter();
      } else if (this.camSys.mode === 'isometric' && !this.hiddenWardrobe) {
        this.triggerDiveRoll();
      }
    } else if (code === 'KeyE') {
      this.handleInteractPress();
    } else if (code === 'KeyC') {
      this.triggerWhistle();
    } else if (code === 'KeyX' || code === 'Digit3') {
      this.cyclePocketSlot();
    } else if (code === 'KeyG') {
      if (this.camSys.mode === 'isometric' && !this.hiddenWardrobe && !this.hiddenInCake && this.pocket.length > 0) {
        this.aimingThrow = true;
      }
    } else if (code === 'Digit1') {
      this.useGadgetSlot(0);
    } else if (code === 'Digit2') {
      this.useGadgetSlot(1);
    } else if (code === 'Tab' || code === 'KeyV') {
      this.toggleRCView();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'KeyE') this.extractHoldSec = 0;
    if (e.code === 'KeyG' && this.aimingThrow) {
      this.releasePocketThrow();
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.finished || this.caughtFreezeTimer > 0) return;
    if ((e.target as HTMLElement)?.closest('button, .pocket-slot, .hud-mini-btn, .hud-status-row, .hud-hotbar, .drawer-backdrop')) {
      return;
    }
    audio.unlock();

    if (this.grappleActive) {
      if (e.button === 0) this.mashGrapple();
      return;
    }

    if (e.button === 2) {
      e.preventDefault();
      this.aimingThrow = false;
      if (!this.hiddenInCake) this.toggleViewfinder();
    } else if (e.button === 0) {
      if (this.hiddenInCake) {
        this.burstOutOfCake();
      } else if (this.camSys.mode === 'viewfinder' || this.camSys.mode === 'rc') {
        this.triggerShutter();
      } else if (this.camSys.mode === 'isometric' && !this.hiddenWardrobe) {
        if (this.pocket.length > 0) {
          this.mouseClientX = e.clientX;
          this.mouseClientY = e.clientY;
          this.aimingThrow = true;
        } else {
          this.callbacks.onToast('🎒 整蛊口袋为空！靠近花瓶/奶油派/辣酱/泡泡液按 E 收进口袋再扔！');
        }
      }
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0 && this.aimingThrow) {
      this.releasePocketThrow();
    }
  };

  private onWheel = (e: WheelEvent) => {
    this.camSys.adjustZoom(e.deltaY);
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.finished || this.caughtFreezeTimer > 0) return;
    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;

    const isLookMode =
      this.camSys.mode === 'viewfinder' ||
      this.camSys.mode === 'rc' ||
      this.camSys.mode === 'wardrobe_peek';
    if (!isLookMode) {
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      return;
    }

    let dx = 0;
    let dy = 0;
    if (document.pointerLockElement === this.renderer.domElement) {
      dx = e.movementX;
      dy = e.movementY;
    } else {
      if (this.lastMouseX !== null && this.lastMouseY !== null) {
        dx = e.clientX - this.lastMouseX;
        dy = e.clientY - this.lastMouseY;
      }
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    }

    const sens = this.captureId === 'telephoto' && this.camSys.mode === 'viewfinder' ? 0.0024 : 0.0044;
    if (this.camSys.mode === 'viewfinder') {
      this.camSys.yaw -= dx * sens;
      this.camSys.pitch = Math.max(-0.95, Math.min(1.05, this.camSys.pitch - dy * sens));
      this.playerYaw = this.camSys.yaw + Math.PI;
    } else if (this.camSys.mode === 'wardrobe_peek') {
      this.camSys.wardrobePeekYawOffset = Math.max(
        -0.65,
        Math.min(0.65, this.camSys.wardrobePeekYawOffset - dx * 0.0036),
      );
    } else if (this.camSys.mode === 'rc') {
      const rc = this.gadgets.getActiveRC();
      if (rc) {
        rc.yaw -= dx * sens;
        rc.pitch = Math.max(-1.05, Math.min(0.65, rc.pitch - dy * sens));
      }
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('contextmenu', this.onContextMenu);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('contextmenu', this.onContextMenu);
  }

  // ==================== Actions ====================
  selectPocketIndex(idx: number): void {
    if (idx >= 0 && idx < this.pocket.length) {
      this.selectedPocketIdx = idx;
      this.pushHud();
    }
  }

  private cyclePocketSlot(): void {
    if (this.pocket.length <= 1) return;
    this.selectedPocketIdx = (this.selectedPocketIdx + 1) % this.pocket.length;
    audio.playPickup();
    this.callbacks.onToast(`🎒 切换投掷道具：${this.getPropLabel(this.pocket[this.selectedPocketIdx].kind)}`);
    this.pushHud();
  }

  private releasePocketThrow(): void {
    this.aimingThrow = false;
    this.physics.updateThrowArcToTarget(false, this.playerPos, this.throwAimPoint);
    if (this.pocket.length === 0) return;

    const idx = Math.min(this.selectedPocketIdx, this.pocket.length - 1);
    const prop = this.pocket.splice(idx, 1)[0];
    this.selectedPocketIdx = Math.max(0, Math.min(this.selectedPocketIdx, this.pocket.length - 1));

    // Turn player cleanly toward target and launch along high ballistic arc!
    this.playerYaw = Math.atan2(
      this.throwAimPoint.x - this.playerPos.x,
      this.throwAimPoint.z - this.playerPos.z,
    );
    const origin = new THREE.Vector3(this.playerPos.x, 1.32, this.playerPos.z);
    this.physics.throwFromPocket(prop, origin, this.throwAimPoint);
    audio.playKnock();
    this.callbacks.onToast(`🎯 精准抛出了${this.getPropLabel(prop.kind)}！`);
    this.pushHud();
  }

  private triggerWhistle(): void {
    if (this.whistleCooldown > 0 || this.hiddenWardrobe) return;
    this.whistleCooldown = 2.5;
    audio.playVoiceChirp('giggle');
    this.physics.spawnSoundPulse(this.playerPos, 11.5, 0x38bdf8);
    this.particles.spawnComicCallout(this.playerPos, '嘿! 看镜头!', '#38bdf8', '#0f172a');
    const turned = this.npcs.onPlayerWhistle(this.playerPos, this.particles);
    this.callbacks.onToast(
      turned > 0 ? `😗 吹口哨挑衅成功！${turned} 名 NPC 转过正脸看你了！` : '😗 吹了声口哨，但附近没人听见。',
    );
  }

  private triggerDiveRoll(): void {
    if (this.rollTimer > 0 || this.stamina < 34) return;
    this.stamina = Math.max(0, this.stamina - 34);
    this.rollTimer = 0.36;

    let inX = 0;
    let inZ = 0;
    if (this.keys.has('KeyW')) inZ -= 1;
    if (this.keys.has('KeyS')) inZ += 1;
    if (this.keys.has('KeyA')) inX -= 1;
    if (this.keys.has('KeyD')) inX += 1;

    if (inX !== 0 || inZ !== 0) {
      const len = Math.hypot(inX, inZ);
      inX /= len;
      inZ /= len;
      const cosY = Math.cos(this.camSys.isoOrbitYaw);
      const sinY = Math.sin(this.camSys.isoOrbitYaw);
      const wx = inX * cosY + inZ * sinY;
      const wz = -inX * sinY + inZ * cosY;
      this.rollDir.set(wx, 0, wz);
      this.playerYaw = Math.atan2(wx, wz);
    } else {
      this.rollDir.set(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    }

    audio.playFootstep(false, this.contract.environment.id === 'waxed_floor');
    this.particles.emitBurst(this.playerPos.clone().add(new THREE.Vector3(0, 0.25, 0)), 'flash_smoke', 4);
  }

  private toggleViewfinder(): void {
    if (this.hiddenWardrobe) {
      this.callbacks.onToast('🚪 衣柜偷窥中！按 E 出来即可举相机，或按 Tab 遥控设备');
      return;
    }
    if (this.camSys.mode === 'viewfinder') {
      this.camSys.mode = 'isometric';
      this.room.setFirstPersonShellVisible(false);
      this.playerRig.root.visible = true;
    } else {
      if (this.gadgets.disguiseActive) {
        this.gadgets.blowDisguise(this.particles, this.playerPos, this.callbacks.onToast);
      }
      this.camSys.mode = 'viewfinder';
      this.camSys.yaw = this.playerYaw - Math.PI;
      this.camSys.pitch = 0;
      this.lastMouseX = null;
      this.lastMouseY = null;
      this.room.setFirstPersonShellVisible(true);
      this.playerRig.root.visible = false;
    }
    this.pushHud();
  }

  private toggleRCView(): void {
    const rc = this.gadgets.getActiveRC();
    if (!rc) {
      const rcIdx = this.gadgets.slots.findIndex(
        (s) => s.id === 'rc_vacuum' || s.id === 'mini_drone',
      );
      if (rcIdx >= 0) {
        this.useGadgetSlot(rcIdx);
        return;
      }
      this.callbacks.onToast('📡 未携带遥控扫地机或无人机！');
      return;
    }

    if (this.camSys.mode === 'rc') {
      if (this.hiddenWardrobe) {
        this.camSys.mode = 'wardrobe_peek';
        this.room.setFirstPersonShellVisible(true);
        this.playerRig.root.visible = false;
      } else {
        this.camSys.mode = 'isometric';
        this.room.setFirstPersonShellVisible(false);
        this.playerRig.root.visible = true;
      }
    } else {
      this.camSys.mode = 'rc';
      this.lastMouseX = null;
      this.lastMouseY = null;
      this.room.setFirstPersonShellVisible(true);
      this.playerRig.root.visible = !this.hiddenWardrobe;
    }
    this.pushHud();
  }

  private useGadgetSlot(idx: number): void {
    if (this.hiddenWardrobe) {
      const slot = this.gadgets.slots[idx];
      if (!slot || (slot.id !== 'rc_vacuum' && slot.id !== 'mini_drone')) {
        this.callbacks.onToast('🚪 躲衣柜时只能切换遥控装备！');
        return;
      }
    }
    const res = this.gadgets.useSlot(
      idx,
      this.playerPos,
      this.playerYaw,
      this.npcs,
      this.physics,
      this.particles,
      this.callbacks.onToast,
    );
    if (res.toggledRC) this.toggleRCView();
    this.pushHud();
  }

  private triggerShutter(): void {
    if (this.shutterCooldown > 0) return;
    if (this.shotsLeft <= 0) {
      this.callbacks.onToast('📷 快门用完啦！快撤离交片！');
      return;
    }
    const rc = this.gadgets.getActiveRC();
    if (this.camSys.mode === 'rc' && rc && rc.stunTimer > 0) {
      this.callbacks.onToast('⚡ 遥控设备重启中，请稍候！');
      return;
    }

    const item = getCaptureItem(this.captureId);
    const isSilent = this.captureId === 'silent_shutter';
    const isStrongFlash = this.captureId === 'retro_flash';

    this.shotsLeft--;
    this.allPhotosCount++;
    this.shutterCooldown = isSilent ? 0.32 : 0.65;
    this.shutterBlinkTimer = 0.14;
    this.camSys.triggerRecoil();

    const { photo, visibleRoles } = this.camSys.capturePhoto(
      this.renderer,
      this.scene,
      this.npcs,
      this.room,
      this.physics,
      this.playerRig.root,
      this.camSys.mode === 'rc' && rc ? rc.kind : null,
    );

    if (!this.bestPhoto || photo.score.totalScore >= this.bestPhoto.score.totalScore) {
      this.bestPhoto = photo;
    }
    this.allPhotos.push(photo);
    if (this.allPhotos.length > 8) this.allPhotos.shift();

    const isGolden =
      photo.score.totalScore >= 720 ||
      photo.tags.slippedAirborne ||
      photo.tags.brokenVasePanic ||
      photo.tags.closeDanger ||
      photo.tags.familyPhoto ||
      Boolean(photo.tags.electrocutedAfro) ||
      Boolean(photo.tags.poolSplash);

    if (isGolden) {
      this.slowMoTimer = 0.72;
      this.shakeStrength = Math.max(this.shakeStrength, 0.24);
      this.callbacks.onDanmaku?.(`🌟 黄金封面诞生!! 单张狂砍 ${photo.score.totalScore} 分!!`);
    }
    if (this.bulletTimeActive && photo.score.totalScore >= 650) {
      this.completeStunt('stunt_peak_shutter');
    }
    this.checkHotPursuitTrigger();

    this.callbacks.onPhotoSnapped(photo, isGolden);
    this.hitStopTimer = isGolden ? 0.11 : 0.075;
    this.flashAlpha = isSilent ? 0.15 : isStrongFlash ? 0.98 : 0.72;
    audio.playShutter(isSilent, isStrongFlash);

    if (isStrongFlash) {
      const smokeOrigin = this.camSys.camera.position
        .clone()
        .add(new THREE.Vector3(Math.sin(this.playerYaw) * 1.0, -0.1, Math.cos(this.playerYaw) * 1.0));
      this.particles.emitBurst(smokeOrigin, 'flash_smoke', 12);
    }

    const summaryTag =
      photo.score.labels.length > 0 ? photo.score.labels.slice(0, 2).join(' · ') : '已拍摄';
    this.callbacks.onToast(`${isGolden ? '🌟 黄金抓拍！' : '📸 咔嚓！'}${photo.score.totalScore} 分（${summaryTag}）`);

    const camOrigin = this.camSys.mode === 'rc' && rc ? rc.pos.clone() : this.playerPos.clone();
    const noiseRadius = item.noiseRadius ?? 10.0;
    if (!isSilent && this.thunderMaskTimer <= 0) {
      this.physics.spawnSoundPulse(camOrigin, noiseRadius, isStrongFlash ? 0xfef08a : 0xef4444);
    }

    this.npcs.onPhotographed(
      camOrigin,
      visibleRoles,
      {
        silent: isSilent || (this.thunderMaskTimer > 0 && !isStrongFlash && visibleRoles.size === 0),
        blindDuration: item.blindDuration ?? 0,
        noiseRadius,
        isRCShot: this.camSys.mode === 'rc',
      },
      this.particles,
      (npc, level) => this.handleNpcAlert(npc, level),
      this.callbacks.onToast,
    );

    this.pushHud();
  }

  private getNearestInteractable(): {
    kind: 'exit_wardrobe' | 'extract' | 'receipt' | 'loot' | 'sandbox' | 'doorbell' | 'wardrobe' | 'prop';
    label: string;
    wardrobe?: WardrobeSpot;
    prop?: PhysicsProp;
    device?: SandboxDevice;
  } | null {
    if (this.hiddenInCake) {
      return { kind: 'exit_wardrobe', label: '[Space/左键] 🎂 炸出巨型蛋糕吓飞全场！ · [E] 悄悄钻出' };
    }
    if (this.hiddenWardrobe) {
      return { kind: 'exit_wardrobe', label: '[E] 走出藏身衣柜' };
    }

    if (this.playerPos.distanceTo(this.room.extractionDoorPos) < 2.1) {
      const strict = this.contract.environment.id === 'strict_patrol';
      return {
        kind: 'extract',
        label: strict ? '[长按 E 2秒] 撬锁乘电梯撤离' : '[E] 冲进撤离电梯交片结算',
      };
    }

    if (
      this.room.receiptPos &&
      !this.room.receiptCollected &&
      Math.hypot(this.playerPos.x - this.room.receiptPos.x, this.playerPos.z - this.room.receiptPos.z) < 1.8
    ) {
      return { kind: 'receipt', label: '[E] 翻看「隐藏收据」（查明惊喜乌龙）' };
    }

    if (
      !this.room.lootCollected &&
      Math.hypot(this.playerPos.x - this.room.lootPos.x, this.playerPos.z - this.room.lootPos.z) < 1.85
    ) {
      return { kind: 'loot', label: `[E] 顺手牵羊「${this.contract.stage.lootName}」(+¥350)` };
    }

    // Check pocketable props BEFORE sandbox only if very close (so picking up pie next to cake works cleanly!)
    let closestProp: PhysicsProp | null = null;
    let bestPropD = 1.6;
    for (const p of this.physics.props) {
      if (p.broken || !p.pickupable || p.inPocket || !p.asleep) continue;
      const d = Math.hypot(this.playerPos.x - p.pos.x, this.playerPos.z - p.pos.z);
      if (d < bestPropD) {
        bestPropD = d;
        closestProp = p;
      }
    }
    if (closestProp && bestPropD < 1.35) {
      return {
        kind: 'prop',
        label: `[E] 收进口袋：${this.getPropLabel(closestProp.kind)}（按住左键瞄准扔）`,
        prop: closestProp,
      };
    }

    // 12 Interactive Penthouse Prank Contraptions!
    let bestDev: SandboxDevice | null = null;
    let bestDevD = 2.05;
    for (const dev of this.room.sandboxDevices) {
      if (dev.cooldown > 0) continue;
      if (dev.kind === 'spike_food' && this.room.evidenceSpiked) continue;
      const d = Math.hypot(this.playerPos.x - dev.pos.x, this.playerPos.z - dev.pos.z);
      if (d < bestDevD) {
        bestDevD = d;
        bestDev = dev;
      }
    }
    if (bestDev) {
      const label =
        bestDev.kind === 'slam_door'
          ? this.room.doorClosed
            ? '[E] 推开套房大门'
            : '[E] 狠狠摔关大门（挡住追兵！）'
          : bestDev.kind === 'light_switch'
            ? this.room.manualLightsOff
              ? '[E] 重新推上主灯电闸'
              : '[E] 拉下总电闸（漆黑降视野+诱怪）'
            : `[E] ${bestDev.label}`;
      return { kind: 'sandbox', label, device: bestDev };
    }

    if (Math.hypot(this.playerPos.x - this.room.doorbellPos.x, this.playerPos.z - this.room.doorbellPos.z) < 1.7) {
      return { kind: 'doorbell', label: `[E] ${this.contract.stage.doorbellLabel}` };
    }

    for (const w of this.room.wardrobes) {
      if (this.playerPos.distanceTo(w.pos) < 1.75) {
        return { kind: 'wardrobe', label: '[E] 躲进大衣柜（百叶窗偷窥）', wardrobe: w };
      }
    }

    if (closestProp) {
      return {
        kind: 'prop',
        label: `[E] 收进口袋：${this.getPropLabel(closestProp.kind)}（按住左键瞄准扔）`,
        prop: closestProp,
      };
    }

    return null;
  }

  private getPropLabel(kind: PropKind): string {
    const map: Record<PropKind, string> = {
      vase: '青花瓷花瓶',
      pillow: '软抱枕',
      takeout: '外卖盒',
      alarm_clock: '大响闹钟',
      wine_bottle: '红酒瓶',
      cream_pie: '奶油派',
      hot_sauce: '魔鬼变态辣酱',
      soap_bottle: '超级泡泡液',
      golden_cat: '纯金招财猫',
      hidden_receipt: '隐藏收据',
      slipper: '拖鞋',
    };
    return map[kind] ?? '道具';
  }

  private getPropIcon(kind: PropKind): string {
    const map: Record<PropKind, string> = {
      vase: '🏺',
      pillow: '🛋️',
      takeout: '🥡',
      alarm_clock: '⏰',
      wine_bottle: '🍾',
      cream_pie: '🍰',
      hot_sauce: '🌶️',
      soap_bottle: '🫧',
      golden_cat: '🐱',
      hidden_receipt: '🧾',
      slipper: '🩴',
    };
    return map[kind] ?? '📦';
  }

  private handleInteractPress(): void {
    const target = this.getNearestInteractable();
    if (!target) return;

    switch (target.kind) {
      case 'exit_wardrobe': {
        if (this.hiddenInCake) {
          this.hiddenInCake = false;
          this.playerPos.copy(this.room.cakeHideSpot.exitPos);
          this.playerRig.root.visible = true;
          audio.playKnock();
          this.callbacks.onToast('🎂 你悄悄从巨型蛋糕里钻出来了。');
        } else if (this.hiddenWardrobe) {
          this.playerPos.copy(this.hiddenWardrobe.exitPos);
          this.hiddenWardrobe = null;
          this.camSys.mode = 'isometric';
          this.room.setFirstPersonShellVisible(false);
          this.playerRig.root.visible = true;
          audio.playKnock();
        }
        break;
      }

      case 'wardrobe': {
        if (target.wardrobe) {
          this.hiddenWardrobe = target.wardrobe;
          this.playerPos.copy(target.wardrobe.pos);
          this.playerYaw = target.wardrobe.facingYaw;
          this.playerVel.set(0, 0, 0);
          this.playerRig.root.visible = false;
          this.camSys.mode = 'wardrobe_peek';
          this.camSys.wardrobePeekYawOffset = 0;
          this.lastMouseX = null;
          this.room.setFirstPersonShellVisible(true);
          audio.playKnock();
          this.callbacks.onToast('🧥 百叶窗偷窥模式！移动鼠标观察外面（按 E 出来）');
        }
        break;
      }

      case 'extract': {
        if (this.contract.environment.id !== 'strict_patrol') this.finishRun('escaped');
        break;
      }

      case 'prop': {
        if (target.prop) {
          if (this.pocket.length >= MAX_POCKET) {
            this.callbacks.onToast('🎒 整蛊口袋已满 (4/4)！按住左键先扔掉一个吧！');
            break;
          }
          // CLEANLY POCKETS THE PROP — ZERO SHATTER ON PICKUP!
          this.physics.storeInPocket(target.prop);
          this.pocket.push(target.prop);
          this.selectedPocketIdx = this.pocket.length - 1;
          audio.playPickup();
          this.callbacks.onToast(
            `🎒 已把「${this.getPropLabel(target.prop.kind)}」收进口袋！按住鼠标左键瞄准远处投掷！`,
          );
        }
        break;
      }

      case 'sandbox': {
        const dev = target.device;
        if (!dev) break;
        this.triggerSandboxPrank(dev);
        break;
      }

      case 'receipt': {
        this.room.receiptCollected = true;
        if (this.room.receiptMesh) this.room.receiptMesh.visible = false;
        audio.playPickup();
        this.particles.emitBurst(this.room.receiptPos!.clone().add(new THREE.Vector3(0, 0.25, 0)), 'sparkles', 10);
        this.callbacks.onToast('🧾 查明隐藏收据：原来是惊喜生日会！撤离改领 +¥450 良心奖金！');
        break;
      }

      case 'loot': {
        this.room.lootCollected = true;
        this.room.lootMesh.visible = false;
        audio.playPickup();
        this.particles.emitBurst(this.room.lootPos.clone().add(new THREE.Vector3(0, 0.35, 0)), 'sparkles', 12);
        this.particles.spawnComicCallout(this.playerPos, '顺手牵羊 +¥350!', '#facc15', '#0f172a');
        this.callbacks.onToast(`🐱 顺走「${this.contract.stage.lootName}」！平安撤离解锁挑战！`);
        break;
      }

      case 'doorbell': {
        audio.playDoorbell();
        this.emitSound(this.room.doorbellPos, 11.0, 'doorbell', 0x38bdf8);
        this.npcs.summonDeliveryToSuite(new THREE.Vector3(9.5, 0, -2.5), this.particles);
        this.callbacks.onToast('🔔 叮咚！外卖小哥拎着餐袋冲进豪宅了，快抓拍全家福！');
        break;
      }
    }
    this.pushHud();
  }

  private triggerSandboxPrank(dev: SandboxDevice): void {
    const onPrank = (lbl: string, b: number, dm?: string) => this.registerPrankCombo(lbl, b, dm);
    switch (dev.kind) {
      case 'slam_door': {
        const nextClosed = !this.room.doorClosed;
        this.room.setDoorClosed(nextClosed);
        audio.playPropCrash(false);
        this.shakeStrength = Math.max(this.shakeStrength, 0.24);
        const bonked = nextClosed
          ? this.npcs.bonkNearDoor(dev.pos, this.particles, this.callbacks.onToast, onPrank)
          : 0;
        if (bonked === 0) {
          this.callbacks.onToast(nextClosed ? '🚪 砰！狠狠摔关大门把追兵锁门外了！' : '🚪 已推开大门。');
        }
        break;
      }

      case 'light_switch': {
        const turningOff = !this.room.manualLightsOff;
        this.room.setMainLightsPower(!turningOff);
        audio.playKnock();
        // CHAIN REACTION: Short-circuit electrocutes ANY wet / foamed / pool NPC in the penthouse!!
        const zapped = this.npcs.electrocuteWetNpcsNear(new THREE.Vector3(2, 0, 0), 32.0, this.particles, this.callbacks.onToast, onPrank);
        if (zapped > 0) {
          this.shakeStrength = Math.max(this.shakeStrength, 0.36);
          this.hitStopTimer = 0.09;
        }
        if (turningOff) {
          this.lightsAutoRestoreTimer = 12.0;
          this.emitSound(dev.pos, 14.0, 'light_switch', 0x6366f1);
          this.particles.spawnComicCallout(dev.pos, zapped > 0 ? '⚡ 短路电焦爆炸头!!' : '咔哒! 停电啦', '#facc15', '#0f172a');
          if (zapped === 0) {
            this.callbacks.onToast('💡 拉下全屋电闸！NPC 视野骤降（提示：如果有人湿身/沾泡泡会直接短路触电！）');
          }
        } else {
          this.lightsAutoRestoreTimer = 0;
          if (zapped === 0) this.callbacks.onToast('💡 已推上全屋主灯电闸。');
        }
        break;
      }

      case 'piano_disco':
      case 'dj_disco': {
        dev.cooldown = 7.0;
        this.discoVisualTimer = 8.0;
        this.room.discoBall.visible = true;
        this.room.discoBall.position.set(
          dev.kind === 'dj_disco' ? 0.5 : -2.0,
          5.6,
          dev.kind === 'dj_disco' ? 7.6 : 2.0,
        );
        audio.playEscapeSuccess();
        this.emitSound(dev.pos, 17.0, 'duck', 0xa855f7);
        this.particles.emitBurst(dev.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 'notes', 14);
        this.particles.emitBurst(dev.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 'confetti', 22);
        this.particles.spawnComicCallout(
          dev.pos,
          dev.kind === 'piano_disco' ? '🎹 鬼畜电音暴走!!' : '🎧 泳池蹦迪模式!!',
          '#a855f7',
          '#fef08a',
        );
        let danced = 0;
        for (const npc of this.npcs.npcs) {
          if (Math.hypot(npc.pos.x - dev.pos.x, npc.pos.z - dev.pos.z) < 13.5) {
            this.npcs.applyDiscoDance(npc, this.particles, this.callbacks.onToast, onPrank);
            danced++;
          }
        }
        if (danced >= 2) {
          this.completeStunt('stunt_disco_party');
        }
        if (danced === 0) {
          this.registerPrankCombo('🪩 霓虹迪斯科灯球降临', 120, '🪩 霓虹大灯球降落！全员准备蹦迪！');
          this.callbacks.onToast('🎵 魔性神曲响彻全场！正在吸引目标走过来一起社死蹦迪！');
        }
        break;
      }

      case 'tv_scandal': {
        dev.cooldown = 8.0;
        if (this.room.tvScreenMesh) {
          (this.room.tvScreenMesh.material as THREE.MeshBasicMaterial).map = getSignTexture('tv_scandal');
          (this.room.tvScreenMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
        }
        audio.playAlert('suspicious');
        this.emitSound(dev.pos, 18.0, 'duck', 0xef4444);
        this.npcs.lureTargetTo(new THREE.Vector3(-2.4, 0, -1.5), this.particles, '快把黑历史关掉!!');
        this.particles.spawnComicCallout(dev.pos, '⚡ 素颜黑历史直播!', '#ef4444', '#fef08a');
        this.registerPrankCombo('📺 外放黑历史诱敌', 140, '📺 808客厅电视正在公放顶流素颜黑历史哈哈哈');
        this.callbacks.onToast('📺 巨幕电视开始循环播放顶流黑历史！主角气急败坏冲过来了！');
        break;
      }

      case 'champagne_avalanche': {
        dev.cooldown = 14.0;
        if (dev.mesh) dev.mesh.rotation.z = 0.72;
        audio.playPropCrash(true);
        this.shakeStrength = Math.max(this.shakeStrength, 0.32);
        this.particles.emitBurst(dev.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'shatter', 22);
        this.particles.emitBurst(dev.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 'confetti', 20);
        this.particles.spawnComicCallout(dev.pos, '🥂 香槟塔雪崩!!', '#fde047', '#0f172a');
        this.emitSound(dev.pos, 18.0, 'champagne', 0xfacc15);
        this.registerPrankCombo('🥂 香槟塔雪崩', 160, '🥂 哗啦啦！三层香槟塔直接全塌了！');
        this.callbacks.onToast('🥂 哗啦啦！三层香槟塔轰然坍塌，全场 NPC 都被引过来了！');
        break;
      }

      case 'cake_spring': {
        // Hide INSIDE the giant 3-tier birthday cake to stage a Cake Assassin Ambush!
        this.hiddenInCake = true;
        this.playerPos.copy(this.room.cakeHideSpot.pos);
        this.playerVel.set(0, 0, 0);
        this.playerRig.root.visible = false;
        audio.playPickup();
        // Also hand player a fresh throwable Cream Pie!
        if (this.pocket.length < MAX_POCKET) {
          const freshPie = this.physics.addProp(`pie_fresh_${Date.now()}`, 'cream_pie', dev.pos.clone());
          this.physics.storeInPocket(freshPie);
          this.pocket.push(freshPie);
          this.selectedPocketIdx = this.pocket.length - 1;
        }
        this.callbacks.onToast('🎂 已钻进巨型蛋糕埋伏（顺手摸了块奶油派）！按 C 吹口哨引怪，按 Space 炸出惊魂！');
        break;
      }

      case 'microwave_bomb': {
        dev.cooldown = 12.0;
        this.microwaveTimer = 3.0;
        this.microwavePos = dev.pos.clone();
        audio.playDoorbell();
        this.particles.spawnComicCallout(dev.pos, '🍿 3秒后爆米花核爆!', '#f97316', '#ffffff');
        this.callbacks.onToast('🍿 微波炉塞入锡纸倒计时 3 秒！快躲远看烟花引怪！');
        break;
      }

      case 'bubble_jacuzzi': {
        dev.cooldown = 10.0;
        this.room.activateFoamFlood();
        audio.playPoolSplash();
        this.particles.emitBurst(new THREE.Vector3(12.6, 1.0, 7.2), 'bubbles', 30);
        this.particles.spawnComicCallout(dev.pos, '🫧 超级泡泡海爆发!', '#f472b6', '#ffffff');
        this.emitSound(dev.pos, 15.0, 'duck', 0xf472b6);
        this.registerPrankCombo('🫧 粉红泡泡海漫灌', 180, '🫧 温泉浴池泡泡溢满整间浴室！再拉电闸就能电击连击！');
        this.callbacks.onToast('🫧 粉红泡泡海淹没浴室！（绝招：等人踩湿再去拉总电闸可触发「⚡触电爆炸头」！）');
        break;
      }

      case 'rigged_faucet': {
        dev.cooldown = 7.0;
        audio.playPoolSplash();
        this.particles.emitBurst(dev.pos.clone().add(new THREE.Vector3(-0.6, 1.2, 0)), 'splash', 24);
        this.particles.spawnComicCallout(dev.pos, '🚿 高压水柱喷射!!', '#38bdf8', '#0f172a');
        for (const npc of this.npcs.npcs) {
          if (Math.hypot(npc.pos.x - dev.pos.x, npc.pos.z - dev.pos.z) < 5.5) {
            this.npcs.applySoapFoam(npc, this.particles, this.callbacks.onToast, onPrank);
          }
        }
        this.emitSound(dev.pos, 13.0, 'duck', 0x38bdf8);
        break;
      }

      case 'bed_vibrate': {
        dev.cooldown = 7.0;
        audio.playSpringBoing();
        this.shakeStrength = Math.max(this.shakeStrength, 0.3);
        this.particles.emitBurst(new THREE.Vector3(13.5, 1.3, -9.2), 'slip_stars', 16);
        this.particles.spawnComicCallout(dev.pos, '🛏️ 十级疯狂震动!!', '#facc15', '#0f172a');
        for (const npc of this.npcs.npcs) {
          if (Math.hypot(npc.pos.x - 13.5, npc.pos.z - -9.2) < 4.5) {
            this.npcs.slipNpc(npc, this.particles, this.callbacks.onToast, onPrank);
            this.slippedNpcCount++;
          }
        }
        this.emitSound(dev.pos, 14.0, 'duck', 0xf59e0b);
        this.callbacks.onToast('🛏️ 电动按摩床进入十级狂震模式，把卧室里的道具都震飞了！');
        break;
      }

      case 'spike_food': {
        this.room.evidenceSpiked = true;
        audio.playPickup();
        this.particles.emitBurst(this.room.evidencePos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'fire', 12);
        this.particles.spawnComicCallout(this.room.evidencePos, '🌶️ 已下魔鬼辣酱!', '#ef4444', '#fef08a');
        this.registerPrankCombo('🌶️ 圆桌下毒辣酱', 140, '🌶️ 哈哈哈哈他偷偷在顶流酒里倒了一整瓶变态辣！');
        this.callbacks.onToast('🌶️ 搞鬼成功！等目标回到圆桌吃一口，立刻喷火冲向无边泳池跳水！');
        break;
      }
    }
  }

  private finishRun(outcome: 'escaped' | 'caught', caughtReason?: string): void {
    if (this.finished) return;
    this.finished = true;
    audio.stopDroneLoop();
    if (outcome === 'escaped') audio.playEscapeSuccess();
    else audio.playCaughtFail();

    const summary: RunSummary = {
      outcome,
      caughtReason,
      contract: this.contract,
      bestPhoto: this.bestPhoto,
      allPhotos: this.allPhotos,
      allPhotosCount: this.allPhotosCount,
      maxPrankCombo: this.maxPrankCombo,
      completedStunts: this.runStunts.filter((s) => s.done).map((s) => s.def),
      triggeredChaseAlert: this.triggeredChaseAlert,
      maxAlertProgress: this.npcs.getMaxSuspicionProgress(),
      brokenVasesCount: this.brokenVasesCount,
      stoleHighValueLoot: this.room.lootCollected,
      foundHiddenReceipt: this.room.receiptCollected,
      slippedNpcCount: this.slippedNpcCount,
      durationSec: Math.round(this.elapsedSec),
    };
    this.callbacks.onRunFinished(summary);
  }

  private burstOutOfCake(): void {
    if (!this.hiddenInCake) return;
    this.hiddenInCake = false;
    this.playerPos.copy(this.room.cakeHideSpot.exitPos);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.visible = true;
    this.spawnGraceTimer = Math.max(this.spawnGraceTimer, 1.0);
    audio.playSpringBoing();
    audio.playPieSplat();
    this.shakeStrength = Math.max(this.shakeStrength, 0.36);
    const cakeOrigin = this.room.cakeHideSpot.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
    this.particles.emitBurst(cakeOrigin, 'cream', 32);
    this.particles.emitBurst(cakeOrigin, 'confetti', 30);
    this.particles.spawnComicCallout(this.room.cakeHideSpot.pos, '🎂 SURPRISE!! 蛋糕刺客!', '#fffbeb', '#be185d');
    const onPrank = (lbl: string, b: number, dm?: string) => this.registerPrankCombo(lbl, b, dm);
    const hit = this.npcs.triggerCakeAmbushExplosion(
      this.room.cakeHideSpot.pos,
      this.particles,
      this.callbacks.onToast,
      onPrank,
    );
    this.emitSound(this.room.cakeHideSpot.pos, 15.0, 'cake', 0xf472b6);
    if (hit > 0) {
      this.completeStunt('stunt_cake_assassin');
      this.callbacks.onToast(`🎂 蛋糕刺客暴击！一口气吓飞了 ${hit} 名路人并糊满奶油！快按 F 拍大片！`);
    } else {
      this.callbacks.onToast('🎂 砰！你从三层蛋糕里炸出来了！（下次先按 C 吹口哨把人引到蛋糕旁再炸更爽！）');
    }
    this.pushHud();
  }

  private mashGrapple(): void {
    if (!this.grappleActive) return;
    this.grappleProgress = Math.min(100, this.grappleProgress + 24);
    this.shakeStrength = Math.max(this.shakeStrength, 0.25);
    audio.playKnock();
    if (this.grappleProgress >= 100) {
      this.resolveGrappleWin();
    }
    this.pushHud();
  }

  private resolveGrappleWin(): void {
    const captor = this.grappleCaptor;
    this.grappleActive = false;
    this.grappleCaptor = null;
    this.grappleUsed = true;
    this.spawnGraceTimer = 1.6;
    this.flashAlpha = 1.0;
    this.shutterBlinkTimer = 0.16;
    this.slowMoTimer = 0.65;
    audio.playShutter(false, true);

    if (captor) {
      const selfie = this.camSys.captureGrappleSelfie(
        this.renderer,
        this.scene,
        captor.pos,
        captor.yaw,
        this.room,
        this.playerRig.root,
      );
      this.allPhotosCount++;
      this.allPhotos.push(selfie);
      if (this.allPhotos.length > 8) this.allPhotos.shift();
      if (!this.bestPhoto || selfie.score.totalScore >= this.bestPhoto.score.totalScore) {
        this.bestPhoto = selfie;
      }
      this.npcs.blindSingleNpc(captor, 3.4, this.particles);
      this.callbacks.onPhotoSnapped(selfie, true);
      this.registerPrankCombo('💥 抢机贴脸反杀神照!!', 350, `逆天反杀！！狗仔被按倒时盲闪拍下${captor.displayName}暴怒鼻孔神照 (740分)!!`);
      this.callbacks.onToast(`💥 反杀成功！贴脸盲闪拍下 ${captor.displayName} 暴怒神照（+740分），趁他眼瞎快跑！`);
      this.checkHotPursuitTrigger();
    }
    this.pushHud();
  }

  private triggerBustedFail(byNpc: NpcEntity): void {
    this.grappleActive = false;
    this.grappleCaptor = null;
    this.caughtFreezeTimer = 1.45;
    this.caughtByText = `被${byNpc.displayName}当场按倒抢走相机！`;
    this.shakeStrength = 0.52;
    this.camSys.mode = 'isometric';
    this.room.setFirstPersonShellVisible(false);
    this.playerRig.root.visible = true;
    this.playerRig.setFaceMood('panic');
    this.particles.emitBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.3, 0)), 'slip_stars', 16);
    this.particles.spawnComicCallout(this.playerPos, '救命呀相机!!', '#ef4444', '#ffffff');
    audio.playBonk();
    audio.playCaughtFail();
    this.callbacks.onToast(`💥 ${this.caughtByText}`);
    this.pushHud();
  }

  // ==================== Simulation Loop ====================
  private tick(rawDt: number): void {
    if (this.finished) return;

    this.flashAlpha = Math.max(0, this.flashAlpha - rawDt * 2.6);
    this.shakeStrength = Math.max(0, this.shakeStrength - rawDt * 1.4);
    this.shutterBlinkTimer = Math.max(0, this.shutterBlinkTimer - rawDt);
    this.whistleCooldown = Math.max(0, this.whistleCooldown - rawDt);

    // Camera Tug-of-War QTE (Second-Chance Counter-Selfie Struggle!)
    if (this.grappleActive && this.grappleCaptor) {
      this.grappleTimer -= rawDt;
      this.grappleProgress = Math.max(0, this.grappleProgress - rawDt * 14);
      this.particles.update(rawDt * 0.25);
      this.composer.render();
      this.pushHud();
      if (this.grappleTimer <= 0) {
        this.triggerBustedFail(this.grappleCaptor);
      }
      return;
    }

    if (this.caughtFreezeTimer > 0) {
      this.caughtFreezeTimer -= rawDt;
      this.particles.update(rawDt);
      this.composer.render();
      if (this.caughtFreezeTimer <= 0) this.finishRun('caught', this.caughtByText);
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDt;
      this.composer.render();
      this.pushHud();
      return;
    }

    // Bullet-Time Shutter Focus (hold Shift in Viewfinder / RC for 0.36x cinematic slow-mo!)
    const wantsFocus =
      (this.camSys.mode === 'viewfinder' || this.camSys.mode === 'rc') &&
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
      this.focusMeter > (this.bulletTimeActive ? 2 : 12);
    if (wantsFocus && !this.bulletTimeActive) {
      audio.playBulletTimeEnter();
    }
    this.bulletTimeActive = wantsFocus;
    if (this.bulletTimeActive) {
      this.focusMeter = Math.max(0, this.focusMeter - rawDt * 34);
    } else {
      this.focusMeter = Math.min(100, this.focusMeter + rawDt * 22);
    }

    let timeScale = 1.0;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= rawDt;
      timeScale = 0.24;
    } else if (this.bulletTimeActive) {
      timeScale = 0.36;
    }
    const dt = rawDt * timeScale;

    if (this.prankComboTimer > 0) {
      this.prankComboTimer -= rawDt;
      if (this.prankComboTimer <= 0) {
        this.prankCombo = 0;
        this.prankComboLabel = '';
      }
    }

    this.elapsedSec += rawDt;
    this.spawnGraceTimer = Math.max(0, this.spawnGraceTimer - rawDt);
    this.shutterCooldown = Math.max(0, this.shutterCooldown - rawDt);
    this.playerStaggerTimer = Math.max(0, this.playerStaggerTimer - dt);

    // Microwave Popcorn Bomb Countdown!
    if (this.microwaveTimer > 0) {
      this.microwaveTimer -= dt;
      if (this.microwaveTimer <= 0 && this.microwavePos) {
        audio.playPropCrash(true);
        audio.playThunder();
        this.shakeStrength = Math.max(this.shakeStrength, 0.42);
        this.particles.emitBurst(this.microwavePos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'popcorn', 32);
        this.particles.emitBurst(this.microwavePos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'flash_smoke', 12);
        this.particles.spawnComicCallout(this.microwavePos, '🍿 BOOM!! 爆米花漫天飞!', '#facc15', '#0f172a');
        this.emitSound(this.microwavePos, 20.0, 'duck', 0xfacc15);
        this.callbacks.onToast('🍿 砰！！厨房微波炉炸出漫天爆米花，全豪宅的人都跑来看热闹了！');
        this.microwavePos = null;
      }
    }

    for (const dev of this.room.sandboxDevices) {
      if (dev.cooldown > 0) dev.cooldown = Math.max(0, dev.cooldown - rawDt);
    }
    if (this.lightsAutoRestoreTimer > 0) {
      this.lightsAutoRestoreTimer -= dt;
      if (this.lightsAutoRestoreTimer <= 0 && this.contract.environment.id !== 'blackout') {
        this.room.setMainLightsPower(true);
        this.callbacks.onToast('💡 NPC 摸黑推上了总电闸！');
      }
    }

    // Pool, Flamingo, 3D Living Exterior, Disco Ball & Floating Prank Toy Badges Animations!
    if (this.room.poolWaterTex) {
      this.room.poolWaterTex.offset.x += dt * 0.08;
      this.room.poolWaterTex.offset.y += dt * 0.05;
    }
    if (this.room.flamingoMesh) {
      this.room.flamingoMesh.position.y = 0.14 + Math.sin(this.elapsedSec * 2.1) * 0.055;
      this.room.flamingoMesh.rotation.y += dt * 0.28;
      this.room.flamingoMesh.rotation.z = Math.sin(this.elapsedSec * 1.6) * 0.06;
    }
    // 3D Sunset Resort Exterior life (cruising paparazzi blimp, hot-air balloon, swaying palms!)
    const ext = this.room.exterior;
    const blimpAng = this.elapsedSec * 0.1;
    ext.blimp.position.set(
      Math.cos(blimpAng) * 32,
      12.4 + Math.sin(this.elapsedSec * 0.7) * 0.6,
      Math.sin(blimpAng) * 28,
    );
    ext.blimp.rotation.y = -blimpAng;
    ext.balloon.position.y = 10.4 + Math.sin(this.elapsedSec * 0.55) * 1.1;
    ext.balloon.rotation.y += dt * 0.14;
    ext.palms.forEach((p, idx) => {
      p.rotation.z = Math.sin(this.elapsedSec * 1.45 + idx * 1.1) * 0.05;
    });

    // Floating bobbing 3D world-space prank toy badges (hidden in viewfinder/RC so photos stay 100% clean!)
    const showWorldBadges = this.camSys.mode === 'isometric';
    this.room.prankBadges.forEach((b, idx) => {
      const dev = this.room.sandboxDevices.find((d) => d.id === b.deviceId);
      const ready = dev ? dev.cooldown <= 0 && !(dev.kind === 'spike_food' && this.room.evidenceSpiked) : true;
      b.sprite.visible = showWorldBadges && ready;
      if (b.sprite.visible) {
        b.sprite.position.y = b.baseY + Math.sin(this.elapsedSec * 3.2 + idx * 0.8) * 0.14;
      }
    });

    // Retractable Mirrored Disco Ball + Rainbow Spotlights animation!
    if (this.discoVisualTimer > 0) {
      this.discoVisualTimer -= dt;
      this.room.discoBall.visible = true;
      this.room.discoBall.position.y += (3.15 - this.room.discoBall.position.y) * Math.min(1, dt * 4.5);
      this.room.discoBall.rotation.y += dt * 2.8;
    } else if (this.room.discoBall.visible) {
      this.room.discoBall.position.y += dt * 3.5;
      if (this.room.discoBall.position.y > 5.7) {
        this.room.discoBall.visible = false;
      }
    }
    if (!this.room.lootCollected) {
      this.room.lootMesh.rotation.y += dt * 1.8;
      this.room.lootMesh.position.y = this.room.lootPos.y + Math.sin(this.elapsedSec * 3.2) * 0.05;
    }
    if (this.room.receiptMesh && !this.room.receiptCollected) {
      this.room.receiptMesh.position.y = (this.room.receiptPos?.y ?? 0.9) + Math.sin(this.elapsedSec * 4.0) * 0.025;
    }

    // Collectible Spinning Spare Film Rolls (+2 extra shots mid-run!)
    for (const fp of this.room.filmPickups) {
      if (fp.collected) continue;
      fp.mesh.rotation.y += dt * 2.4;
      fp.mesh.position.y = fp.pos.y + Math.sin(this.elapsedSec * 3.5) * 0.07;
      if (
        !this.hiddenWardrobe &&
        !this.hiddenInCake &&
        Math.hypot(this.playerPos.x - fp.pos.x, this.playerPos.z - fp.pos.z) < 1.35
      ) {
        fp.collected = true;
        fp.mesh.visible = false;
        this.shotsLeft += 2;
        this.maxShots += 2;
        audio.playPickup();
        this.particles.emitBurst(fp.pos.clone(), 'sparkles', 14);
        this.particles.spawnComicCallout(this.playerPos, '🎞️ 备用胶卷 +2!', '#fde047', '#0f172a');
        this.callbacks.onToast('🎞️ 捡到一卷备用胶卷！胶卷上限 +2 张，尽情狂拍社死大片！');
      }
    }

    this.sparkleTimer -= rawDt;
    if (this.sparkleTimer <= 0) {
      this.sparkleTimer = 1.6;
      if (!this.room.lootCollected) {
        this.particles.emitBurst(this.room.lootPos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'sparkles', 1);
      }
      if (this.room.foamFloodActive) {
        this.particles.emitBurst(new THREE.Vector3(12.6 + (Math.random() - 0.5) * 3, 0.4, 7.2 + (Math.random() - 0.5) * 3), 'bubbles', 2);
      }
    }

    if (this.contract.environment.id === 'thunderstorm') {
      this.thunderCycleTimer -= dt;
      if (this.thunderCycleTimer <= 0) {
        this.thunderCycleTimer = 9.5 + Math.random() * 4.5;
        this.lightningFlashTimer = 0.32;
        this.thunderMaskTimer = 2.6;
        audio.playThunder();
        this.callbacks.onToast('⛈️ 雷声大作！2.5 秒内掩护你的脚步与快门！');
      }
      this.room.lightningLight.intensity =
        this.lightningFlashTimer > 0 ? (Math.random() > 0.35 ? 3.0 : 0.4) : 0;
      if (this.lightningFlashTimer > 0) this.lightningFlashTimer -= rawDt;
      this.thunderMaskTimer = Math.max(0, this.thunderMaskTimer - dt);
    }

    // 360° Exploration Camera Orbit via Q / R!
    if (this.camSys.mode === 'isometric') {
      if (this.keys.has('KeyQ')) this.camSys.isoOrbitYaw -= 1.85 * rawDt;
      if (this.keys.has('KeyR')) this.camSys.isoOrbitYaw += 1.85 * rawDt;
    }

    if (this.rollTimer <= 0) this.stamina = Math.min(100, this.stamina + rawDt * 26);

    const crouching = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const isWaxed = this.contract.environment.id === 'waxed_floor';

    if (this.camSys.mode === 'rc') {
      this.updateRCControl(dt);
    } else if (!this.hiddenWardrobe && !this.hiddenInCake) {
      this.updatePlayerMovement(dt, crouching, isWaxed);
    }

    this.updateKeyboardLook(rawDt);

    if (this.playerLight) {
      this.playerLight.position.set(this.playerPos.x, 1.45, this.playerPos.z);
    }

    // Mouse-Cursor Aimed 3D Parabolic Throw Arc Preview!
    if (this.aimingThrow && this.pocket.length > 0 && this.camSys.mode === 'isometric' && !this.hiddenWardrobe) {
      const groundHit = this.camSys.screenToGround(
        this.mouseClientX,
        this.mouseClientY,
        this.renderer.domElement,
      );
      if (groundHit) {
        const dx = groundHit.x - this.playerPos.x;
        const dz = groundHit.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        const clampedDist = Math.max(2.0, Math.min(12.5, dist));
        const nx = dist > 0.01 ? dx / dist : Math.sin(this.playerYaw);
        const nz = dist > 0.01 ? dz / dist : Math.cos(this.playerYaw);
        this.throwAimPoint.set(
          Math.max(-15.2, Math.min(19.2, this.playerPos.x + nx * clampedDist)),
          0.05,
          Math.max(-12.2, Math.min(12.2, this.playerPos.z + nz * clampedDist)),
        );
        this.playerYaw = Math.atan2(nx, nz);
        this.playerRig.root.rotation.y = this.playerYaw;
      }
      this.physics.updateThrowArcToTarget(
        true,
        new THREE.Vector3(this.playerPos.x, 1.32, this.playerPos.z),
        this.throwAimPoint,
      );
    } else {
      this.physics.updateThrowArcToTarget(false, this.playerPos, this.throwAimPoint);
    }

    if (
      this.contract.environment.id === 'strict_patrol' &&
      !this.hiddenWardrobe &&
      this.playerPos.distanceTo(this.room.extractionDoorPos) < 2.1 &&
      this.keys.has('KeyE')
    ) {
      this.extractHoldSec += rawDt;
      if (this.extractHoldSec >= 2.0) {
        this.finishRun('escaped');
        return;
      }
    } else {
      this.extractHoldSec = Math.max(0, this.extractHoldSec - rawDt * 2.5);
    }

    if (this.playerRig.disguiseCart) {
      this.playerRig.disguiseCart.visible = this.gadgets.disguiseActive;
    }

    this.gadgets.update(
      dt,
      this.room.colliders,
      this.npcs,
      this.physics,
      this.particles,
      (origin, r, src, col) => this.emitSound(origin, r, src, col),
      () => {
        this.slippedNpcCount++;
      },
      this.callbacks.onToast,
    );

    const rc = this.gadgets.getActiveRC();
    const dronePos = rc && rc.kind === 'drone' && rc.stunTimer <= 0 ? rc.pos : null;
    const vacuumPos = rc && rc.kind === 'vacuum' && rc.stunTimer <= 0 ? rc.pos : null;

    this.physics.update(
      dt,
      this.room.colliders,
      this.playerPos,
      this.rollTimer > 0,
      dronePos,
      // Bowling carts knock over NPCs!
      (cartPos, cartSpd) => {
        if (cartSpd < 2.5) return;
        const onPrank = (lbl: string, b: number, dm?: string) => this.registerPrankCombo(lbl, b, dm);
        for (const npc of this.npcs.npcs) {
          if (Math.hypot(npc.pos.x - cartPos.x, npc.pos.z - cartPos.z) < 0.96) {
            if (this.npcs.slipNpc(npc, this.particles, this.callbacks.onToast, onPrank)) {
              this.slippedNpcCount++;
              this.particles.spawnComicCallout(npc.pos, '保龄球全倒!!', '#facc15', '#0f172a');
            }
          }
        }
      },
      // Midair direct prank throw hits (Cream Pie / Hot Sauce / Soap Bottle / Electric Alarm Clock!)
      (thrownProp) => {
        const onPrank = (lbl: string, b: number, dm?: string) => this.registerPrankCombo(lbl, b, dm);
        for (const npc of this.npcs.npcs) {
          const d = Math.hypot(thrownProp.pos.x - npc.pos.x, thrownProp.pos.z - npc.pos.z);
          if (d < 0.98 && thrownProp.pos.y < 1.95) {
            if (thrownProp.kind === 'cream_pie') {
              this.hitStopTimer = 0.065;
              this.shakeStrength = Math.max(this.shakeStrength, 0.2);
              this.npcs.applyCreamFace(npc, this.particles, this.callbacks.onToast, onPrank);
              return true;
            }
            if (thrownProp.kind === 'hot_sauce') {
              this.hitStopTimer = 0.065;
              this.shakeStrength = Math.max(this.shakeStrength, 0.22);
              this.npcs.applyFireMouth(npc, this.particles, this.callbacks.onToast, onPrank);
              return true;
            }
            if (thrownProp.kind === 'soap_bottle') {
              this.hitStopTimer = 0.06;
              this.npcs.applySoapFoam(npc, this.particles, this.callbacks.onToast, onPrank);
              this.npcs.slipNpc(npc, this.particles, this.callbacks.onToast, onPrank);
              this.slippedNpcCount++;
              return true;
            }
            if (thrownProp.kind === 'alarm_clock') {
              const zapped = this.npcs.electrocuteWetNpcsNear(
                npc.pos,
                2.5,
                this.particles,
                this.callbacks.onToast,
                onPrank,
              );
              if (zapped > 0) {
                this.hitStopTimer = 0.09;
                this.shakeStrength = Math.max(this.shakeStrength, 0.34);
                return true;
              }
            }
          }
        }
        return false;
      },
    );

    const onPrank = (lbl: string, b: number, dm?: string) => this.registerPrankCombo(lbl, b, dm);
    this.npcs.update({
      dt,
      playerPos: this.playerPos,
      playerCrouching: crouching,
      playerHidden: this.hiddenWardrobe !== null || this.hiddenInCake,
      playerDisguised: this.gadgets.disguiseActive,
      playerGraceActive: this.spawnGraceTimer > 0,
      manualLightsOff: this.room.manualLightsOff,
      doorClosed: this.room.doorClosed,
      foamFloodActive: this.room.foamFloodActive,
      evidenceSpiked: this.room.evidenceSpiked,
      onEvidenceEatenSpiked: (npc) => {
        this.room.evidenceSpiked = false;
        this.npcs.applyFireMouth(npc, this.particles, this.callbacks.onToast, onPrank);
      },
      onDoorKickedOpen: () => {
        this.room.setDoorClosed(false);
        audio.playPropCrash(false);
        this.shakeStrength = Math.max(this.shakeStrength, 0.25);
        this.callbacks.onToast('💥 大门被追兵一脚踹开了！');
      },
      dronePos,
      vacuumPos,
      colliders: this.room.colliders,
      physics: this.physics,
      particles: this.particles,
      contract: this.contract,
      thunderMaskActive: this.thunderMaskTimer > 0,
      onAlertTriggered: (npc, level) => this.handleNpcAlert(npc, level),
      onToast: this.callbacks.onToast,
      onPrankEvent: onPrank,
      onPlayerCaught: (byNpc) => {
        if (this.caughtFreezeTimer > 0 || this.rollTimer > 0 || this.grappleActive) return;
        // FIRST CATCH PER RUN -> Hilarious Camera Tug-of-War Second Chance QTE!
        if (!this.grappleUsed) {
          this.grappleActive = true;
          this.grappleCaptor = byNpc;
          this.grappleProgress = 26;
          this.grappleTimer = 2.6;
          this.camSys.mode = 'isometric';
          this.room.setFirstPersonShellVisible(false);
          this.playerRig.root.visible = true;
          this.playerRig.setFaceMood('panic');
          this.shakeStrength = 0.4;
          audio.playAlert('chase');
          this.particles.spawnComicCallout(this.playerPos, '💥 抢相机拉锯战!!', '#facc15', '#0f172a');
          this.callbacks.onToast('💥 相机被拽住了！狂按 SPACE 或左键挣脱并贴脸闪瞎反杀！');
          this.pushHud();
          return;
        }
        this.triggerBustedFail(byNpc);
      },
      onVacuumKicked: (byNpc) => {
        this.gadgets.kickVacuum(byNpc, this.particles, this.callbacks.onToast);
      },
    });

    this.particles.update(dt);

    const alertLvl = this.npcs.getMaxAlertLevel();
    const bgmMode =
      this.discoVisualTimer > 0 || this.npcs.isAnyDiscoActive()
        ? 'disco'
        : alertLvl === 'safe'
          ? 'stealth'
          : alertLvl;
    audio.tickDynamicBgm(rawDt, bgmMode);

    const isChasing = alertLvl === 'chase';
    this.playerRig.setFaceMood(isChasing ? 'panic' : crouching ? 'suspicious' : 'calm');

    this.camSys.updateTransform(
      rawDt,
      this.playerPos,
      crouching,
      isChasing,
      this.hiddenWardrobe,
      rc ? rc.pos : null,
      rc ? rc.kind : null,
      rc ? rc.yaw : 0,
      rc ? rc.pitch : 0,
      this.shakeStrength,
    );

    this.composer.render();

    this.hudSyncTimer -= rawDt;
    if (this.hudSyncTimer <= 0) {
      this.hudSyncTimer = 0.055;
      if (this.camSys.mode === 'viewfinder' || this.camSys.mode === 'rc') {
        const res = this.camSys.evaluateFrame(
          this.npcs,
          this.room,
          this.physics,
          this.camSys.mode === 'rc' && rc ? rc.kind : null,
        );
        this.cachedLiveDetection = res.live;
      } else {
        this.cachedLiveDetection = null;
      }
      this.pushHud();
    }
  }

  private updatePlayerMovement(dt: number, crouching: boolean, isWaxed: boolean): void {
    if (this.rollTimer > 0) {
      this.rollTimer -= dt;
      const rollSpeed = isWaxed ? 10.6 : 9.0;
      this.playerVel.set(this.rollDir.x * rollSpeed, 0, this.rollDir.z * rollSpeed);
      this.playerPos.x += this.playerVel.x * dt;
      this.playerPos.z += this.playerVel.z * dt;
      resolveCircleColliders(this.playerPos, 0.36, this.room.colliders);
      this.physics.bumpPropsNear(this.playerPos, this.playerVel, 0.44, true);

      const progress = 1 - Math.max(0, this.rollTimer / 0.36);
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.playerYaw;
      this.playerRig.body.rotation.x = progress * Math.PI * 2;
      this.playerRig.body.position.y = Math.sin(progress * Math.PI) * 0.45 - 0.15;
      if (this.rollTimer <= 0) {
        this.playerRig.body.rotation.x = 0;
        this.playerRig.body.position.y = 0;
      }
      return;
    }

    let inX = 0;
    let inZ = 0;
    if (this.keys.has('KeyW')) inZ -= 1;
    if (this.keys.has('KeyS')) inZ += 1;
    if (this.keys.has('KeyA')) inX -= 1;
    if (this.keys.has('KeyD')) inX += 1;

    let moveDirX = 0;
    let moveDirZ = 0;

    if (inX !== 0 || inZ !== 0) {
      const len = Math.hypot(inX, inZ);
      inX /= len;
      inZ /= len;

      if (this.camSys.mode === 'viewfinder') {
        const fwdX = -Math.sin(this.camSys.yaw);
        const fwdZ = -Math.cos(this.camSys.yaw);
        const rightX = Math.cos(this.camSys.yaw);
        const rightZ = -Math.sin(this.camSys.yaw);
        moveDirX = fwdX * -inZ + rightX * inX;
        moveDirZ = fwdZ * -inZ + rightZ * inX;
      } else {
        // Movement aligned cleanly with 360° Q/R exploration camera orbit!
        const cosY = Math.cos(this.camSys.isoOrbitYaw);
        const sinY = Math.sin(this.camSys.isoOrbitYaw);
        moveDirX = inX * cosY + inZ * sinY;
        moveDirZ = -inX * sinY + inZ * cosY;
      }
    }

    let maxSpeed = crouching ? 2.8 : 5.4;
    if (this.camSys.mode === 'viewfinder') maxSpeed *= 0.62;
    if (this.gadgets.disguiseActive) maxSpeed *= 0.84;
    if (this.playerStaggerTimer > 0) maxSpeed *= 0.48;

    const accel = isWaxed ? 3.2 : 18.0;
    const decel = isWaxed ? 1.85 : 16.0;
    const targetVx = moveDirX * maxSpeed;
    const targetVz = moveDirZ * maxSpeed;
    const rate = moveDirX !== 0 || moveDirZ !== 0 ? accel : decel;

    this.playerVel.x += (targetVx - this.playerVel.x) * Math.min(1, rate * dt);
    this.playerVel.z += (targetVz - this.playerVel.z) * Math.min(1, rate * dt);

    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.z += this.playerVel.z * dt;
    resolveCircleColliders(this.playerPos, 0.36, this.room.colliders);

    this.physics.bumpPropsNear(this.playerPos, this.playerVel, 0.36, false);

    const speed = Math.hypot(this.playerVel.x, this.playerVel.z);
    let turnDiff = 0;
    if (speed > 0.25 && this.camSys.mode === 'isometric' && !this.aimingThrow) {
      const desiredYaw = Math.atan2(this.playerVel.x, this.playerVel.z);
      let diff = desiredYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      turnDiff = diff;
      this.playerYaw += diff * Math.min(1, dt * 12);
    }

    if (speed > 0.8) {
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.footstepTimer = crouching ? 0.44 : 0.29;
        audio.playFootstep(crouching, isWaxed);
        if (!crouching && speed > 3.8 && !this.gadgets.disguiseActive) {
          this.emitSound(this.playerPos, 3.6, 'footstep', 0x94a3b8);
        }
      }
    }

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.playerRig.body.rotation.x = 0;

    if (speed > 0.2) {
      this.playerWalkPhase += dt * speed * 3.4;
      const swing = Math.sin(this.playerWalkPhase) * 0.58;
      const bounce = Math.abs(Math.sin(this.playerWalkPhase));
      this.playerRig.body.position.y = (crouching ? -0.32 : 0) + bounce * (crouching ? 0.03 : 0.08);
      this.playerRig.body.scale.set(
        crouching ? 1.08 : 1 - bounce * 0.04,
        (crouching ? 0.78 : 1.0) + bounce * 0.05,
        crouching ? 1.08 : 1 - bounce * 0.04,
      );
      const lean = Math.max(-0.35, Math.min(0.35, turnDiff * (isWaxed ? 0.6 : 0.2)));
      this.playerRig.body.rotation.z += (lean - this.playerRig.body.rotation.z) * Math.min(1, dt * 10);

      this.playerRig.leftLeg.rotation.x = swing;
      this.playerRig.rightLeg.rotation.x = -swing;
      this.playerRig.leftArm.rotation.x = -swing * 0.7;
      this.playerRig.rightArm.rotation.x = this.gadgets.disguiseActive ? -1.1 : swing * 0.7;
    } else {
      this.playerRig.body.position.y = crouching ? -0.32 : 0;
      this.playerRig.body.scale.set(crouching ? 1.08 : 1, crouching ? 0.78 : 1, crouching ? 1.08 : 1);
      this.playerRig.body.rotation.z *= 0.85;
      this.playerRig.leftLeg.rotation.x *= 0.82;
      this.playerRig.rightLeg.rotation.x *= 0.82;
    }
  }

  private updateRCControl(dt: number): void {
    const rc = this.gadgets.getActiveRC();
    if (!rc || rc.stunTimer > 0) return;

    let fwd = 0;
    let strafe = 0;
    if (this.keys.has('KeyW')) fwd += 1;
    if (this.keys.has('KeyS')) fwd -= 1;
    if (this.keys.has('KeyD')) strafe += 1;
    if (this.keys.has('KeyA')) strafe -= 1;

    if (fwd !== 0 || strafe !== 0) {
      const len = Math.hypot(fwd, strafe);
      fwd /= len;
      strafe /= len;
      const speed = rc.kind === 'drone' ? 6.0 : 4.8;
      const fx = Math.sin(rc.yaw);
      const fz = Math.cos(rc.yaw);
      const rx = -Math.cos(rc.yaw);
      const rz = Math.sin(rc.yaw);
      rc.pos.x += (fx * fwd + rx * strafe) * speed * dt;
      rc.pos.z += (fz * fwd + rz * strafe) * speed * dt;
      resolveCircleColliders(rc.pos, 0.28, this.room.colliders, {
        isLowRC: rc.kind === 'vacuum',
        isAerial: rc.kind === 'drone',
      });
    }
  }

  private updateKeyboardLook(dt: number): void {
    if (
      this.camSys.mode !== 'viewfinder' &&
      this.camSys.mode !== 'rc' &&
      this.camSys.mode !== 'wardrobe_peek'
    ) {
      return;
    }
    let dYaw = 0;
    let dPitch = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyQ')) dYaw += 1.9 * dt;
    if (this.keys.has('ArrowRight')) dYaw -= 1.9 * dt;
    if (this.keys.has('ArrowUp')) dPitch += 1.3 * dt;
    if (this.keys.has('ArrowDown')) dPitch -= 1.3 * dt;

    if (this.lastMouseX !== null && document.pointerLockElement !== this.renderer.domElement) {
      const w = window.innerWidth || 1280;
      const edge = w * 0.08;
      if (this.lastMouseX < edge) dYaw += 1.55 * (1 - this.lastMouseX / edge) * dt;
      else if (this.lastMouseX > w - edge) dYaw -= 1.55 * (1 - (w - this.lastMouseX) / edge) * dt;
    }

    if (dYaw === 0 && dPitch === 0) return;
    if (this.camSys.mode === 'viewfinder') {
      this.camSys.yaw += dYaw;
      this.camSys.pitch = Math.max(-0.95, Math.min(1.05, this.camSys.pitch + dPitch));
      this.playerYaw = this.camSys.yaw + Math.PI;
    } else if (this.camSys.mode === 'wardrobe_peek') {
      this.camSys.wardrobePeekYawOffset = Math.max(
        -0.65,
        Math.min(0.65, this.camSys.wardrobePeekYawOffset + dYaw * 0.7),
      );
    } else {
      const rc = this.gadgets.getActiveRC();
      if (rc) {
        rc.yaw += dYaw;
        rc.pitch = Math.max(-1.05, Math.min(0.65, rc.pitch + dPitch));
      }
    }
  }

  private pushHud(): void {
    const interact = this.getNearestInteractable();
    const rc = this.gadgets.getActiveRC();

    const minimap: MinimapSnapshot = {
      stageId: this.room.stageId,
      bounds: this.room.worldBounds,
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      npcs: this.npcs.npcs.map((n) => ({
        role: n.role,
        x: n.pos.x,
        z: n.pos.z,
        yaw: n.yaw,
        state: n.state,
        visionRange: n.visionRange,
        visionHalfAngle: n.visionHalfAngle,
      })),
      lootPos: this.room.lootCollected ? null : { x: this.room.lootPos.x, z: this.room.lootPos.z },
      receiptPos:
        this.room.receiptPos && !this.room.receiptCollected
          ? { x: this.room.receiptPos.x, z: this.room.receiptPos.z }
          : null,
      rcPos: rc ? { x: rc.pos.x, z: rc.pos.z, kind: rc.kind } : null,
      wardrobes: this.room.wardrobes.map((w) => ({ x: w.pos.x, z: w.pos.z })),
      exitPos: { x: this.room.extractionDoorPos.x, z: this.room.extractionDoorPos.z },
    };

    const pocketViews: PocketItemView[] = this.pocket.map((p, idx) => ({
      id: p.id,
      kind: p.kind,
      icon: this.getPropIcon(p.kind),
      name: this.getPropLabel(p.kind),
      selected: idx === this.selectedPocketIdx,
    }));

    this.callbacks.onHudUpdate({
      viewMode: this.camSys.mode,
      captureId: this.captureId,
      shotsLeft: this.shotsLeft,
      maxShots: this.maxShots,
      bestPhotoScore: this.bestPhoto?.score.totalScore ?? 0,
      alertLevel: this.npcs.getMaxAlertLevel(),
      crouching: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      rolling: this.rollTimer > 0,
      aimingThrow: this.aimingThrow,
      stamina: Math.round(this.stamina),
      focusMeter: Math.round(this.focusMeter),
      bulletTimeActive: this.bulletTimeActive,
      prankCombo: this.prankCombo,
      prankComboTimer: this.prankComboTimer,
      prankComboLabel: this.prankComboLabel,
      stunts: this.runStunts,
      grappleActive: this.grappleActive,
      grappleProgress: Math.round(this.grappleProgress),
      grappleTimeLeft: Math.max(0, this.grappleTimer),
      grappleCaptorName: this.grappleCaptor?.displayName ?? '',
      hotPursuitActive: this.hotPursuitActive,
      hiddenInCake: this.hiddenInCake,
      photoFilter: this.camSys.photoFilter,
      hiddenInWardrobe: this.hiddenWardrobe !== null,
      disguised: this.gadgets.disguiseActive,
      pocket: pocketViews,
      stoleLoot: this.room.lootCollected,
      foundReceipt: this.room.receiptCollected,
      brokenVases: this.brokenVasesCount,
      rcAvailable:
        this.gadgets.hasRCDeployed() ||
        this.gadgets.slots.some((s) => s.id === 'rc_vacuum' || s.id === 'mini_drone'),
      rcKind: rc ? rc.kind : null,
      rcStunned: Boolean(rc && rc.stunTimer > 0),
      gadgets: this.gadgets.slots.map((s) => ({ ...s })),
      interactPrompt: interact ? interact.label : null,
      extractHoldProgress: Math.min(1, this.extractHoldSec / 2.0),
      liveDetection: this.cachedLiveDetection,
      flashAlpha: this.flashAlpha,
      shutterBlink: this.shutterBlinkTimer > 0,
      goldenShotActive: this.slowMoTimer > 0,
      thunderMaskActive: this.thunderMaskTimer > 0,
      caughtBanner: this.caughtFreezeTimer > 0 ? this.caughtByText : null,
      minimap,
    });
  }
}
