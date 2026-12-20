import * as THREE from 'three';
import type { ActiveContract } from '../data/types';
import { audio } from './audio';
import {
  createCharacterMesh,
  createDeliveryMesh,
  createGuardMesh,
  createStatusBubbleSprite,
  createVisionConeMesh,
  type CharacterRig,
} from './meshes';
import type { ParticleSystem } from './particles';
import {
  hasLineOfSight,
  resolveCircleColliders,
  type BoxCollider,
  type PhysicsProp,
  type PhysicsWorld,
} from './physics';

export type NpcRole = 'targetA' | 'targetB' | 'guard' | 'delivery';

export type NpcState =
  | 'PATROL'
  | 'SKIT'
  | 'INVESTIGATE'
  | 'CHASE'
  | 'BLINDED'
  | 'SLIPPED_AIRBORNE'
  | 'SLIPPED_GROUND'
  | 'HAIR_PANIC'
  | 'CRYING'
  | 'TIDY_UP'
  | 'DELIVERY_GAWK'
  | 'CREAM_FACE'
  | 'FIRE_MOUTH'
  | 'DISCO_DANCE'
  | 'SOAKED_FOAM'
  | 'ELECTROCUTED'
  | 'IN_POOL';

export type PrankFlag =
  | 'cream'
  | 'fire'
  | 'foam'
  | 'disco'
  | 'airborne'
  | 'bald'
  | 'blind'
  | 'crying'
  | 'afro'
  | 'pool';

export interface NpcEntity {
  id: string;
  role: NpcRole;
  displayName: string;
  rig: CharacterRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  state: NpcState;
  stateTimer: number;
  suspicion: number;
  visionRange: number;
  visionHalfAngle: number;
  baseSpeed: number;
  chaseSpeed: number;
  visionCone: THREE.Mesh;
  bubble: ReturnType<typeof createStatusBubbleSprite>;
  waypoints: THREE.Vector3[];
  waypointIdx: number;
  investigateTarget: THREE.Vector3 | null;
  tidyTarget: PhysicsProp | null;
  droppedWigPos: THREE.Vector3 | null;
  droppedWigMesh: THREE.Object3D | null;
  projectileCooldown: number;
  walkPhase: number;
  blinkTimer: number;
  skitFxTimer: number;
  prankFxTimer: number;
  speechTimer: number;
  ambientChatTimer: number;
  airborneVelY: number;
  hostile: boolean;
  /** Persistent hilarious prank visual stack (allows Cream + Fire + Afro + Pool combos!) */
  prankTimers: Partial<Record<PrankFlag, number>>;
}

/**
 * Multi-Zone Penthouse Waypoint Steering across the 36m × 26m map
 * Corridor doorway at (-10.0, 4.1) & Kitchen service door at (-10.0, -8.3)
 */
function getSteerTarget(from: THREE.Vector3, goal: THREE.Vector3): THREE.Vector3 {
  const fromCorr = from.x < -10.0;
  const goalCorr = goal.x < -10.0;

  // Crossing Corridor <-> Penthouse
  if (fromCorr !== goalCorr) {
    const useNorthDoor = Math.abs(from.z - -8.3) + Math.abs(goal.z - -8.3) <
      Math.abs(from.z - 4.1) + Math.abs(goal.z - 4.1);
    const doorZ = useNorthDoor ? -8.3 : 4.1;
    if (Math.abs(from.z - doorZ) > 0.9) {
      return new THREE.Vector3(fromCorr ? -11.6 : -8.4, 0, doorZ);
    }
    return new THREE.Vector3(fromCorr ? -8.4 : -11.6, 0, doorZ);
  }

  // Navigating around the Master Suite <-> Spa half wall at Z = 2.0 (X > 9.2)
  const fromSpa = from.x > 9.2 && from.z > 2.0;
  const goalSpa = goal.x > 9.2 && goal.z > 2.0;
  if (fromSpa !== goalSpa && from.x > 8.6 && goal.x > 8.6) {
    return new THREE.Vector3(7.4, 0, fromSpa ? 3.5 : 0.4);
  }

  return goal;
}

export interface NpcUpdateContext {
  dt: number;
  playerPos: THREE.Vector3;
  playerCrouching: boolean;
  playerHidden: boolean;
  playerDisguised: boolean;
  playerGraceActive: boolean;
  manualLightsOff: boolean;
  doorClosed: boolean;
  foamFloodActive: boolean;
  evidenceSpiked: boolean;
  onEvidenceEatenSpiked: (npc: NpcEntity) => void;
  onDoorKickedOpen: () => void;
  dronePos: THREE.Vector3 | null;
  vacuumPos: THREE.Vector3 | null;
  colliders: BoxCollider[];
  physics: PhysicsWorld;
  particles: ParticleSystem;
  contract: ActiveContract;
  thunderMaskActive: boolean;
  onAlertTriggered: (npc: NpcEntity, level: 'suspicious' | 'chase') => void;
  onToast: (msg: string) => void;
  onPrankEvent?: (label: string, bonus: number, danmaku?: string) => void;
  onPlayerCaught: (byNpc: NpcEntity) => void;
  onVacuumKicked: (byNpc: NpcEntity) => void;
}

export class NpcManager {
  npcs: NpcEntity[] = [];
  private scene: THREE.Scene;
  private contract: ActiveContract;

  constructor(scene: THREE.Scene, contract: ActiveContract) {
    this.scene = scene;
    this.contract = contract;
    this.spawnAll();
  }

  private spawnAll(): void {
    const pers = this.contract.personality.id;
    const env = this.contract.environment.id;
    const twist = this.contract.twist.id;

    const nearsightedMult = pers === 'nearsighted' ? 0.52 : 1.0;
    const martialSpeedMult = pers === 'martial_artist' ? 1.25 : 1.0;
    const spyBoost = twist === 'espionage' ? 1.14 : 1.0;
    const strictGuardBoost = env === 'strict_patrol' ? 1.24 : 1.0;

    // 1. Target A — hangs out around Master Suite Evidence Table, Lounge Piano, Cake & Pool!
    this.addNpc({
      id: 'targetA',
      role: 'targetA',
      displayName: '顶流男星A',
      rig: createCharacterMesh('targetA', {
        withRemovableWig: pers === 'hairline_guardian',
        twist,
      }),
      startPos: new THREE.Vector3(10.8, 0, -2.8),
      yaw: 1.5,
      initialState: 'SKIT',
      visionRange: 6.8 * nearsightedMult,
      visionHalfAngle: 0.56,
      baseSpeed: 2.35,
      chaseSpeed: 4.55 * martialSpeedMult * spyBoost,
      hostile: true,
      waypoints: [
        new THREE.Vector3(10.8, 0, -2.8), // Master Evidence Table (Skit!)
        new THREE.Vector3(3.2, 0, 1.5), // Champagne Lounge
        new THREE.Vector3(-2.6, 0, -6.2), // Kitchen Cake Buffet
        new THREE.Vector3(3.5, 0, 6.2), // Pool Terrace DJ area
        new THREE.Vector3(10.8, 0, 5.4), // Luxury Spa
      ],
    });

    // 2. Target B — roams Master Suite, Spa, Champagne Tower & Terrace!
    this.addNpc({
      id: 'targetB',
      role: 'targetB',
      displayName: '绯闻搭档B',
      rig: createCharacterMesh('targetB', {
        withRemovableWig: pers === 'hairline_guardian',
        twist,
      }),
      startPos: new THREE.Vector3(13.5, 0, -2.8),
      yaw: -1.5,
      initialState: 'SKIT',
      visionRange: 6.4 * nearsightedMult,
      visionHalfAngle: 0.54,
      baseSpeed: 2.25,
      chaseSpeed: 4.35 * martialSpeedMult * spyBoost,
      hostile: true,
      waypoints: [
        new THREE.Vector3(13.5, 0, -2.8), // Master Evidence Table (Skit!)
        new THREE.Vector3(12.0, 0, -6.4), // Near Massage Bed
        new THREE.Vector3(14.5, 0, 4.6), // Near Spa Jacuzzi
        new THREE.Vector3(0.4, 0, 3.8), // Near Champagne Tower
      ],
    });

    // 3. Corridor Security Guard — patrols grand corridor (starts way North away from player!)
    const guardWaypoints =
      env === 'strict_patrol'
        ? [
            new THREE.Vector3(-13.0, 0, -10.0),
            new THREE.Vector3(-12.6, 0, 3.8),
            new THREE.Vector3(-6.2, 0, 3.8),
            new THREE.Vector3(-3.0, 0, -5.5),
            new THREE.Vector3(-12.8, 0, -8.3),
          ]
        : [
            new THREE.Vector3(-13.0, 0, -10.5),
            new THREE.Vector3(-12.8, 0, -3.0),
            new THREE.Vector3(-12.4, 0, 3.8),
            new THREE.Vector3(-13.2, 0, -7.0),
          ];

    this.addNpc({
      id: 'guard',
      role: 'guard',
      displayName: '酒店保安',
      rig: createGuardMesh(),
      startPos: new THREE.Vector3(-13.0, 0, -9.8),
      yaw: 0,
      initialState: 'PATROL',
      visionRange: 6.8 * (env === 'strict_patrol' ? 1.12 : 1.0),
      visionHalfAngle: 0.56,
      baseSpeed: 2.15 * strictGuardBoost,
      chaseSpeed: 4.45 * strictGuardBoost * spyBoost,
      hostile: true,
      waypoints: guardWaypoints,
    });

    // 4. Delivery Guy — wanders corridor & rushes in when summoned for Family Portrait!
    this.addNpc({
      id: 'delivery',
      role: 'delivery',
      displayName: '外卖小哥',
      rig: createDeliveryMesh(),
      startPos: new THREE.Vector3(-14.2, 0, -11.0),
      yaw: 0,
      initialState: 'PATROL',
      visionRange: 4.0,
      visionHalfAngle: 0.5,
      baseSpeed: 2.5,
      chaseSpeed: 3.2,
      hostile: false,
      waypoints: [
        new THREE.Vector3(-14.2, 0, -11.0),
        new THREE.Vector3(-14.2, 0, -4.0),
        new THREE.Vector3(-11.8, 0, 1.5),
        new THREE.Vector3(-14.0, 0, -9.0),
      ],
    });

    // Stage 2 (Midnight Gala): 2nd Security Guard patrolling the interior Lounge & Kitchen!
    if (this.contract.stage.id === 'office_24f') {
      this.addNpc({
        id: 'guard_lounge',
        role: 'guard',
        displayName: '内场保安队长',
        rig: createGuardMesh(),
        startPos: new THREE.Vector3(3.2, 0, -4.5),
        yaw: -Math.PI / 2,
        initialState: 'PATROL',
        visionRange: 7.0,
        visionHalfAngle: 0.56,
        baseSpeed: 2.35,
        chaseSpeed: 4.65 * spyBoost,
        hostile: true,
        waypoints: [
          new THREE.Vector3(3.2, 0, -4.5),
          new THREE.Vector3(-4.0, 0, -5.5),
          new THREE.Vector3(-1.5, 0, 4.5),
          new THREE.Vector3(7.2, 0, 4.2),
        ],
      });
    }

    // Stage 3 (Neon Pool Party): Extra Poolside Party Guest adding extra chaos & Family Portrait combos!
    if (this.contract.stage.id === 'pool_party') {
      this.addNpc({
        id: 'party_guest',
        role: 'delivery',
        displayName: '派对显眼包',
        rig: createDeliveryMesh(),
        startPos: new THREE.Vector3(2.2, 0, 7.2),
        yaw: Math.PI,
        initialState: 'PATROL',
        visionRange: 4.2,
        visionHalfAngle: 0.5,
        baseSpeed: 2.3,
        chaseSpeed: 3.4,
        hostile: false,
        waypoints: [
          new THREE.Vector3(2.2, 0, 7.2),
          new THREE.Vector3(-5.5, 0, 5.8),
          new THREE.Vector3(1.2, 0, 2.8),
          new THREE.Vector3(10.5, 0, 5.8),
        ],
      });
    }
  }

  private addNpc(cfg: {
    id: string;
    role: NpcRole;
    displayName: string;
    rig: CharacterRig;
    startPos: THREE.Vector3;
    yaw: number;
    initialState: NpcState;
    visionRange: number;
    visionHalfAngle: number;
    baseSpeed: number;
    chaseSpeed: number;
    hostile: boolean;
    waypoints: THREE.Vector3[];
  }): void {
    cfg.rig.root.position.copy(cfg.startPos);
    cfg.rig.root.rotation.y = cfg.yaw;
    this.scene.add(cfg.rig.root);

    const visionCone = createVisionConeMesh(cfg.visionRange, cfg.visionHalfAngle);
    if (!cfg.hostile) {
      (visionCone.material as THREE.MeshBasicMaterial).color.setHex(0x38bdf8);
      (visionCone.material as THREE.MeshBasicMaterial).opacity = 0.12;
    }
    cfg.rig.root.add(visionCone);

    const bubble = createStatusBubbleSprite();
    bubble.sprite.position.set(0, 2.52, 0);
    cfg.rig.root.add(bubble.sprite);

    this.npcs.push({
      id: cfg.id,
      role: cfg.role,
      displayName: cfg.displayName,
      rig: cfg.rig,
      pos: cfg.startPos.clone(),
      vel: new THREE.Vector3(),
      yaw: cfg.yaw,
      state: cfg.initialState,
      stateTimer: cfg.initialState === 'SKIT' ? 6.5 : 0,
      suspicion: 0,
      visionRange: cfg.visionRange,
      visionHalfAngle: cfg.visionHalfAngle,
      baseSpeed: cfg.baseSpeed,
      chaseSpeed: cfg.chaseSpeed,
      visionCone,
      bubble,
      waypoints: cfg.waypoints,
      waypointIdx: 0,
      investigateTarget: null,
      tidyTarget: null,
      droppedWigPos: null,
      droppedWigMesh: null,
      projectileCooldown: 1.5,
      walkPhase: Math.random() * Math.PI * 2,
      blinkTimer: 2 + Math.random() * 3,
      skitFxTimer: 1.0,
      prankFxTimer: 0.2,
      speechTimer: 0,
      ambientChatTimer: 2.5 + Math.random() * 4.5,
      airborneVelY: 0,
      hostile: cfg.hostile,
      prankTimers: {},
    });
  }

  private speak(npc: NpcEntity, text: string, duration = 2.8): void {
    npc.rig.setSpeech(text);
    npc.speechTimer = duration;
  }

  isAnyDiscoActive(): boolean {
    return this.npcs.some((n) => n.state === 'DISCO_DANCE');
  }

  getByRole(role: NpcRole): NpcEntity | undefined {
    return this.npcs.find((n) => n.role === role);
  }

  getActivePranks(npc: NpcEntity): PrankFlag[] {
    return (Object.keys(npc.prankTimers) as PrankFlag[]).filter(
      (k) => (npc.prankTimers[k] ?? 0) > 0,
    );
  }

  isAnyChasing(): boolean {
    return this.npcs.some((n) => n.hostile && n.state === 'CHASE');
  }

  getMaxAlertLevel(): 'safe' | 'suspicious' | 'chase' {
    if (this.isAnyChasing()) return 'chase';
    if (this.npcs.some((n) => n.hostile && (n.state === 'INVESTIGATE' || n.suspicion > 0.25))) {
      return 'suspicious';
    }
    return 'safe';
  }

  getMaxSuspicionProgress(): number {
    let m = 0;
    for (const n of this.npcs) {
      if (!n.hostile) continue;
      if (n.state === 'CHASE') return 1;
      if (n.suspicion > m) m = n.suspicion;
    }
    return m;
  }

  // ==================== HILARIOUS PRANK & CHAIN-REACTION TRIGGERS! ====================
  applyCreamFace(
    npc: NpcEntity,
    particles: ParticleSystem,
    onToast: (msg: string) => void,
    onPrankEvent?: (label: string, bonus: number, danmaku?: string) => void,
  ): void {
    npc.prankTimers.cream = 14.0;
    npc.state = 'CREAM_FACE';
    npc.stateTimer = 5.5;
    npc.rig.creamFaceMesh.visible = true;
    npc.bubble.setLabel('🍰', '#fffbeb', '#be185d');
    this.speak(npc, '啊！我眼睛糊住了！', 3.0);
    audio.playPieSplat();
    audio.playVoiceChirp('gasp');
    particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.55, 0)), 'cream', 20);
    particles.spawnComicCallout(npc.pos, 'SMACK!! 糊脸暴击!', '#fffbeb', '#be185d');
    onToast(`🍰 精准糊脸！${npc.displayName}满脸奶油瞎晃中，快抓拍丑照！`);
    onPrankEvent?.('🍰 奶油糊脸暴击', 180, `笑死！${npc.displayName}被奶油派精准糊脸哈哈哈`);
  }

  applyFireMouth(
    npc: NpcEntity,
    particles: ParticleSystem,
    onToast: (msg: string) => void,
    onPrankEvent?: (label: string, bonus: number, danmaku?: string) => void,
  ): void {
    npc.prankTimers.fire = 12.0;
    npc.state = 'FIRE_MOUTH';
    npc.stateTimer = 8.0;
    // Chain Reaction: Sprint straight to the Sunset Infinity Pool to dive in & cool off!!
    npc.investigateTarget = new THREE.Vector3(-2.6, 0, 7.2);
    npc.bubble.setLabel('🔥', '#ef4444', '#fef08a');
    this.speak(npc, '辣死啦！！快找泳池灭火！！', 3.5);
    audio.playAlert('chase');
    audio.playVoiceChirp('gasp');
    particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 'fire', 18);
    particles.spawnComicCallout(npc.pos, '喷火啦!! 冲向泳池!', '#ef4444', '#fef08a');
    onToast(`🔥 变态辣生效！${npc.displayName}喷着烈火狂奔冲向无边泳池，准备拍跳水名画！`);
    onPrankEvent?.('🌶️ 喷火流星狂奔', 220, `卧槽！！${npc.displayName}吃辣喷火往泳池狂奔了！！`);
  }

  applySoapFoam(
    npc: NpcEntity,
    particles: ParticleSystem,
    onToast: (msg: string) => void,
    onPrankEvent?: (label: string, bonus: number, danmaku?: string) => void,
  ): void {
    npc.prankTimers.foam = 16.0;
    npc.rig.foamBubblesGroup.visible = true;
    if (npc.state !== 'SLIPPED_AIRBORNE' && npc.state !== 'IN_POOL') {
      npc.state = 'SOAKED_FOAM';
      npc.stateTimer = 4.2;
    }
    npc.bubble.setLabel('🫧', '#f472b6', '#ffffff');
    this.speak(npc, '全都是泡泡！好滑啊！', 2.8);
    audio.playBananaSlip();
    particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 'bubbles', 18);
    particles.spawnComicCallout(npc.pos, '全都是泡泡!!', '#f472b6', '#ffffff');
    onToast(`🫧 ${npc.displayName}浑身泡泡湿透了！（趁湿扔闹钟/拉电闸可触发「⚡触电爆炸头」连击！）`);
    onPrankEvent?.('🫧 粉红泡泡浴', 160, `哈哈哈${npc.displayName}浑身泡泡变泡泡人了！`);
  }

  applyDiscoDance(
    npc: NpcEntity,
    particles: ParticleSystem,
    onToast: (msg: string) => void,
    onPrankEvent?: (label: string, bonus: number, danmaku?: string) => void,
  ): void {
    npc.prankTimers.disco = 10.5;
    npc.state = 'DISCO_DANCE';
    npc.stateTimer = 7.2;
    npc.bubble.setLabel('🕺', '#a855f7', '#fef08a');
    this.speak(npc, '这节奏太上头！控制不住脚！', 3.2);
    audio.playVoiceChirp('giggle');
    particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 'notes', 12);
    particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 2.0, 0)), 'confetti', 16);
    particles.spawnComicCallout(npc.pos, 'DISCO 狂舞!!', '#a855f7', '#fef08a');
    onToast(`🪩 魔性电音发作！${npc.displayName}在霓虹灯球下狂跳迪斯科！`);
    onPrankEvent?.('🪩 鬼畜迪斯科狂舞', 200, `哈哈哈哈${npc.displayName}在808房跳起广场迪斯科了！`);
  }

  /**
   * CHAIN REACTION: Wet/Foamed NPC + Electricity -> Cartoon X-Ray Flash + Giant 3D Charred Afro!!
   */
  applyElectrocution(
    npc: NpcEntity,
    particles: ParticleSystem,
    onToast: (msg: string) => void,
    onPrankEvent?: (label: string, bonus: number, danmaku?: string) => void,
  ): void {
    npc.state = 'ELECTROCUTED';
    npc.stateTimer = 2.6;
    npc.prankTimers.afro = 45.0; // Charred Afro stays hilarious for 45 seconds!
    npc.rig.wigGroup.visible = false;
    npc.rig.afroGroup.visible = true;
    npc.rig.xrayGroup.visible = true;
    npc.bubble.setLabel('⚡', '#fef08a', '#0f172a');
    this.speak(npc, '滋滋滋！！我的高定发型！！', 3.4);
    audio.playElectricZap();
    particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 'electric', 24);
    particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 'flash_smoke', 12);
    particles.spawnComicCallout(npc.pos, '⚡ 触电爆炸头!!', '#fef08a', '#0f172a');
    onToast(`⚡ 化学连环整蛊！！${npc.displayName}湿身触电炸出巨型焦黑爆炸头！快抓拍！`);
    onPrankEvent?.('⚡ 触电爆炸头连击!!', 350, `热搜爆了！！#808${npc.displayName}触电炸成非洲爆炸头#`);
  }

  electrocuteWetNpcsNear(
    origin: THREE.Vector3,
    radius: number,
    particles: ParticleSystem,
    onToast: (msg: string) => void,
    onPrankEvent?: (label: string, bonus: number, danmaku?: string) => void,
  ): number {
    let zapped = 0;
    for (const npc of this.npcs) {
      const isWet = (npc.prankTimers.foam ?? 0) > 0 || (npc.prankTimers.pool ?? 0) > 0;
      if (!isWet) continue;
      if (Math.hypot(npc.pos.x - origin.x, npc.pos.z - origin.z) <= radius) {
        this.applyElectrocution(npc, particles, onToast, onPrankEvent);
        zapped++;
      }
    }
    return zapped;
  }

  /**
   * CHAIN REACTION: Knocked / Fire-Sprinting NPC plunges straight into the Sunset Infinity Pool!
   */
  splashIntoPool(
    npc: NpcEntity,
    particles: ParticleSystem,
    onToast: (msg: string) => void,
    onPrankEvent?: (label: string, bonus: number, danmaku?: string) => void,
  ): void {
    if (npc.state === 'IN_POOL') return;
    const wasOnFire = (npc.prankTimers.fire ?? 0) > 0;
    npc.state = 'IN_POOL';
    npc.stateTimer = 7.2;
    npc.prankTimers.pool = 16.0;
    npc.prankTimers.foam = Math.max(npc.prankTimers.foam ?? 0, 16.0);
    delete npc.prankTimers.fire;

    // Place cleanly inside the shimmering Infinity Pool beside the Pink Flamingo!
    const offset = npc.role === 'targetB' ? 1.45 : npc.role === 'guard' ? -1.45 : 0.25;
    npc.pos.set(-2.6 + offset, 0, 9.6);
    npc.rig.root.position.set(npc.pos.x, -0.34, npc.pos.z);
    npc.rig.body.rotation.set(0, 0, 0);
    npc.rig.body.position.y = 0;
    npc.rig.poolRingGroup.visible = true;
    npc.bubble.setLabel('🏊', '#38bdf8', '#0f172a');
    this.speak(npc, wasOnFire ? '嘶——终于凉快了救命！' : '救命呀！我不会游泳！！', 4.0);

    audio.playPoolSplash();
    audio.playVoiceChirp('gasp');
    particles.emitBurst(new THREE.Vector3(npc.pos.x, 0.35, npc.pos.z), 'splash', 28);
    if (wasOnFire) {
      particles.emitBurst(new THREE.Vector3(npc.pos.x, 1.0, npc.pos.z), 'steam', 16);
    }
    particles.spawnComicCallout(
      npc.pos,
      wasOnFire ? '🔥→🏊 火烧跳水灭火!!' : '🏊 噗通!! 顶流落水!',
      '#38bdf8',
      '#0f172a',
    );
    onToast(
      wasOnFire
        ? `🔥→🏊 绝世连招！${npc.displayName}火烧屁股一头扎进无边泳池冒白烟！快拍封面照！`
        : `🏊 噗通！！${npc.displayName}掉进无边泳池套着小黄鸭扑腾！快按 F 拍大片！`,
    );
    onPrankEvent?.(
      wasOnFire ? '🔥→🏊 喷火跳水灭火神级连击!!' : '🏊 顶流落水套鸭圈!!',
      wasOnFire ? 420 : 320,
      wasOnFire
        ? `史诗级画面！${npc.displayName}喷火狂奔直接扎进泳池冒蒸汽了哈哈哈`
        : `年度笑话！${npc.displayName}掉进泳池抱着小黄鸭喊救命！！`,
    );
  }

  /**
   * Player whistle/taunt ('C'): makes nearby NPCs spin around facing you with surprised faces!
   */
  onPlayerWhistle(playerPos: THREE.Vector3, particles: ParticleSystem): number {
    let count = 0;
    for (const npc of this.npcs) {
      const dist = Math.hypot(npc.pos.x - playerPos.x, npc.pos.z - playerPos.z);
      if (dist > 11.5) continue;
      if (npc.state === 'SLIPPED_AIRBORNE' || npc.state === 'SLIPPED_GROUND' || npc.state === 'BLINDED') continue;
      // Turn straight toward player for an easy front-face shot!
      npc.yaw = Math.atan2(playerPos.x - npc.pos.x, playerPos.z - npc.pos.z);
      npc.rig.root.rotation.y = npc.yaw;
      if (npc.state === 'PATROL' || npc.state === 'SKIT') {
        npc.state = 'INVESTIGATE';
        npc.investigateTarget = playerPos.clone();
        npc.stateTimer = 4.5;
        npc.bubble.setLabel('?', '#facc15', '#0f172a');
        particles.spawnComicCallout(npc.pos, '谁在吹口哨?', '#fef08a', '#0f172a');
      }
      count++;
    }
    return count;
  }

  /**
   * Slamming the door right in a chaser's face BONK-STUNS them flat!
   */
  bonkNearDoor(
    doorPos: THREE.Vector3,
    particles: ParticleSystem,
    onToast: (msg: string) => void,
    onPrankEvent?: (label: string, bonus: number, danmaku?: string) => void,
  ): number {
    let bonked = 0;
    for (const npc of this.npcs) {
      if (Math.hypot(npc.pos.x - doorPos.x, npc.pos.z - doorPos.z) < 2.55) {
        npc.state = 'SLIPPED_GROUND';
        npc.stateTimer = 2.6;
        npc.rig.body.rotation.set(Math.PI / 2, 0, 0);
        npc.rig.body.position.y = 0.24;
        npc.bubble.setLabel('💫', '#fde047', '#0f172a');
        this.speak(npc, '哎哟！撞扁鼻子了!!', 2.6);
        audio.playBonk();
        particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'slip_stars', 14);
        particles.spawnComicCallout(npc.pos, '🚪 关门拍脸暴击!!', '#facc15', '#0f172a');
        onPrankEvent?.('🚪 关门拍脸暴击', 240, `笑死了！${npc.displayName}追人一头撞在大门板上拍扁了哈哈哈哈`);
        bonked++;
      }
    }
    if (bonked > 0) {
      onToast(`🚪 漂亮！一记狠狠摔门把 ${bonked} 名追兵当场拍晕！`);
    }
    return bonked;
  }

  /**
   * Cake Assassin Ambush: Player explodes out of the Giant Tiered Cake, spraying cream & launching everyone!
   */
  triggerCakeAmbushExplosion(
    cakePos: THREE.Vector3,
    particles: ParticleSystem,
    onToast: (msg: string) => void,
    onPrankEvent?: (label: string, bonus: number, danmaku?: string) => void,
  ): number {
    let hit = 0;
    for (const npc of this.npcs) {
      if (Math.hypot(npc.pos.x - cakePos.x, npc.pos.z - cakePos.z) < 6.0) {
        this.applyCreamFace(npc, particles, onToast, onPrankEvent);
        this.slipNpc(npc, particles, onToast, onPrankEvent);
        this.speak(npc, '蛋糕里怎么蹦出个人!!', 3.0);
        hit++;
      }
    }
    return hit;
  }

  /**
   * Used when winning the Camera Tug-of-War QTE — blasts a point-blank blinding flash!
   */
  blindSingleNpc(npc: NpcEntity, duration: number, particles: ParticleSystem): void {
    npc.state = 'BLINDED';
    npc.stateTimer = duration;
    npc.prankTimers.blind = duration + 1.0;
    npc.rig.blindStars.visible = true;
    npc.bubble.setLabel('💫', '#fde047', '#0f172a');
    this.speak(npc, '啊！！贴脸闪光瞎了！！', 3.0);
    particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 'slip_stars', 14);
    particles.spawnComicCallout(npc.pos, '💥 贴脸反杀闪瞎!!', '#fde047', '#0f172a');
  }

  summonDeliveryToSuite(targetPoint: THREE.Vector3, particles?: ParticleSystem): void {
    const del = this.getByRole('delivery');
    if (!del) return;
    del.state = 'DELIVERY_GAWK';
    del.investigateTarget = targetPoint.clone();
    del.stateTimer = 16.0;
    del.bubble.setLabel('🥡', '#f59e0b', '#0f172a');
    audio.playVoiceChirp('delivery');
    particles?.spawnComicCallout(del.pos, '外卖到啦!', '#facc15', '#0f172a');
  }

  lureTargetTo(point: THREE.Vector3, particles?: ParticleSystem, callout = '谁在敲门?'): void {
    const target = this.getByRole('targetA') ?? this.getByRole('targetB');
    if (!target) return;
    if (target.state === 'PATROL' || target.state === 'SKIT' || target.state === 'INVESTIGATE') {
      target.state = 'INVESTIGATE';
      target.investigateTarget = point.clone();
      target.stateTimer = 7.0;
      target.bubble.setLabel('?', '#facc15', '#0f172a');
      audio.playAlert('suspicious');
      particles?.spawnComicCallout(target.pos, callout, '#fef08a', '#0f172a');
    }
  }

  onSoundHeard(
    origin: THREE.Vector3,
    radius: number,
    source: string,
    thunderMaskActive: boolean,
    particles: ParticleSystem,
    onAlert: (npc: NpcEntity, level: 'suspicious' | 'chase') => void,
    onToast: (msg: string) => void,
  ): void {
    if (thunderMaskActive && (source === 'footstep' || source === 'shutter')) return;

    for (const npc of this.npcs) {
      const dist = Math.hypot(npc.pos.x - origin.x, npc.pos.z - origin.z);
      if (dist > radius) continue;
      if (
        npc.state === 'SLIPPED_AIRBORNE' ||
        npc.state === 'SLIPPED_GROUND' ||
        npc.state === 'BLINDED' ||
        npc.state === 'CREAM_FACE' ||
        npc.state === 'FIRE_MOUTH'
      ) {
        continue;
      }

      if (!npc.hostile) {
        if (source === 'drama_cry' || source === 'shutter_loud' || source === 'vase_shatter' || source === 'champagne') {
          this.summonDeliveryToSuite(origin.clone(), particles);
        }
        continue;
      }

      if (
        source === 'shutter_loud' ||
        source === 'drama_cry' ||
        (this.contract.twist.id === 'espionage' && source === 'shutter')
      ) {
        if (npc.state !== 'CHASE' && npc.state !== 'HAIR_PANIC' && npc.state !== 'CRYING') {
          npc.state = 'CHASE';
          npc.investigateTarget = origin.clone();
          npc.stateTimer = 11.0;
          npc.suspicion = 1;
          particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), 'anger', 3);
          particles.spawnComicCallout(npc.pos, '站住别跑!!', '#ef4444', '#ffffff');
          onAlert(npc, 'chase');
        }
        continue;
      }

      if (npc.state === 'PATROL' || npc.state === 'SKIT' || npc.state === 'INVESTIGATE') {
        npc.state = 'INVESTIGATE';
        npc.investigateTarget = origin.clone();
        npc.stateTimer = 6.5;
        npc.suspicion = Math.max(npc.suspicion, 0.45);
        onAlert(npc, 'suspicious');
        if (source === 'duck') {
          particles.spawnComicCallout(npc.pos, '哪来的尖叫鸭?', '#fef08a', '#0f172a');
          onToast(`🦆 ${npc.displayName}被尖叫鸭勾引过去了！`);
        }
      }
    }
  }

  onPropKnocked(prop: PhysicsProp, particles: ParticleSystem, onToast: (msg: string) => void): void {
    if (this.contract.personality.id !== 'ocd' || prop.broken) return;
    for (const npc of this.npcs) {
      if (npc.role !== 'targetA' && npc.role !== 'targetB') continue;
      if (npc.state === 'PATROL' || npc.state === 'SKIT' || npc.state === 'INVESTIGATE') {
        npc.state = 'TIDY_UP';
        npc.tidyTarget = prop;
        npc.stateTimer = 8.0;
        npc.bubble.setLabel('📐', '#10b981', '#0f172a');
        particles.spawnComicCallout(npc.pos, '强迫症犯了!', '#34d399', '#0f172a');
        onToast(`📐 强迫症发作！${npc.displayName}跑去扶正倒下的道具了！`);
        break;
      }
    }
  }

  onPhotographed(
    cameraPos: THREE.Vector3,
    photographedRoles: Set<NpcRole>,
    options: {
      silent: boolean;
      blindDuration: number;
      noiseRadius: number;
      isRCShot: boolean;
    },
    particles: ParticleSystem,
    onAlert: (npc: NpcEntity, level: 'suspicious' | 'chase') => void,
    onToast: (msg: string) => void,
  ): void {
    if (options.silent) return;
    const pers = this.contract.personality.id;
    let dramaCried = false;

    for (const npc of this.npcs) {
      if (!npc.hostile) continue;
      const dist = Math.hypot(npc.pos.x - cameraPos.x, npc.pos.z - cameraPos.z);
      const inPhoto = photographedRoles.has(npc.role);

      if (options.blindDuration > 0 && (inPhoto || dist < 7.2)) {
        if (pers === 'hairline_guardian' && (npc.role === 'targetA' || npc.role === 'targetB')) {
          this.triggerHairPanic(npc, particles, onToast);
        } else {
          npc.state = 'BLINDED';
          npc.stateTimer = options.blindDuration;
          npc.prankTimers.blind = options.blindDuration + 1.0;
          npc.rig.blindStars.visible = true;
          npc.bubble.setLabel('💫', '#fde047', '#0f172a');
          particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 'slip_stars', 8);
          particles.spawnComicCallout(npc.pos, '啊我瞎了!!', '#fde047', '#0f172a');
          audio.playVoiceChirp('gasp');
          onToast(`⚡ ${npc.displayName}被复古强闪闪懵，僵直 ${options.blindDuration} 秒！`);
        }
        continue;
      }

      if (inPhoto || dist < options.noiseRadius) {
        if (
          pers === 'hairline_guardian' &&
          (npc.role === 'targetA' || npc.role === 'targetB') &&
          npc.rig.wigGroup.visible
        ) {
          this.triggerHairPanic(npc, particles, onToast);
          continue;
        }

        if (pers === 'drama_queen' && (npc.role === 'targetA' || npc.role === 'targetB') && inPhoto) {
          npc.state = 'CRYING';
          npc.stateTimer = 4.2;
          npc.prankTimers.crying = 5.0;
          npc.rig.tearsGroup.visible = true;
          npc.bubble.setLabel('😭', '#38bdf8', '#0f172a');
          dramaCried = true;
          audio.playCrySob();
          particles.spawnComicCallout(npc.pos, '呜哇救命呀!!', '#38bdf8', '#0f172a');
          onToast(`😭 戏精玻璃心！${npc.displayName}蹲地大哭招来全楼围观！`);
          continue;
        }

        // If already in a funny prank state, let them keep acting silly unless direct non-RC shot!
        if (
          npc.state === 'CREAM_FACE' ||
          npc.state === 'FIRE_MOUTH' ||
          npc.state === 'DISCO_DANCE' ||
          npc.state === 'SLIPPED_AIRBORNE'
        ) {
          continue;
        }

        if (options.isRCShot) {
          npc.state = 'INVESTIGATE';
          npc.investigateTarget = cameraPos.clone();
          npc.stateTimer = 6.0;
          particles.spawnComicCallout(npc.pos, '什么玩意?!', '#fef08a', '#0f172a');
          onAlert(npc, 'suspicious');
        } else {
          npc.state = 'CHASE';
          npc.investigateTarget = cameraPos.clone();
          npc.stateTimer = 14.0;
          npc.suspicion = 1;
          particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), 'anger', 4);
          particles.spawnComicCallout(npc.pos, '敢偷拍我!!', '#ef4444', '#ffffff');
          onAlert(npc, 'chase');
        }
      }
    }

    if (dramaCried) {
      const guard = this.getByRole('guard');
      if (guard && guard.state !== 'BLINDED' && guard.state !== 'SLIPPED_AIRBORNE') {
        guard.state = 'CHASE';
        guard.investigateTarget = new THREE.Vector3(11.5, 0, -2.8);
        guard.stateTimer = 14.0;
        guard.suspicion = 1;
        particles.spawnComicCallout(guard.pos, '保安支援!', '#ef4444', '#ffffff');
        onAlert(guard, 'chase');
      }
      this.summonDeliveryToSuite(new THREE.Vector3(10.5, 0, -2.5), particles);
    }
  }

  private triggerHairPanic(npc: NpcEntity, particles: ParticleSystem, onToast: (msg: string) => void): void {
    npc.state = 'HAIR_PANIC';
    npc.stateTimer = 4.6;
    npc.prankTimers.bald = 6.0;
    npc.rig.wigGroup.visible = false;
    npc.bubble.setLabel('🎩', '#a78bfa', '#ffffff');

    const wigDrop = npc.rig.wigGroup.clone();
    wigDrop.visible = true;
    const dropX = Math.max(-8, Math.min(18, npc.pos.x + (Math.random() - 0.5) * 4.0));
    const dropZ = Math.max(-11, Math.min(10, npc.pos.z + (Math.random() - 0.5) * 4.0));
    wigDrop.position.set(dropX, 0.14, dropZ);
    this.scene.add(wigDrop);
    npc.droppedWigPos = new THREE.Vector3(dropX, 0, dropZ);
    npc.droppedWigMesh = wigDrop;

    audio.playVoiceChirp('gasp');
    particles.spawnComicCallout(npc.pos, '我的假发!!', '#a78bfa', '#ffffff');
    onToast(`🎩 发际线核爆！${npc.displayName}假发飞走满屋疯找！`);
  }

  slipNpc(
    npc: NpcEntity,
    particles: ParticleSystem,
    onToast: (msg: string) => void,
    onPrankEvent?: (label: string, bonus: number, danmaku?: string) => void,
  ): boolean {
    if (npc.state === 'SLIPPED_AIRBORNE' || npc.state === 'SLIPPED_GROUND' || npc.state === 'IN_POOL') {
      return false;
    }
    // If right beside the Sunset Infinity Pool, knock them straight into the water!
    if (npc.pos.x > -8.0 && npc.pos.x < 2.6 && npc.pos.z > 5.4) {
      this.splashIntoPool(npc, particles, onToast, onPrankEvent);
      return true;
    }

    npc.state = 'SLIPPED_AIRBORNE';
    npc.stateTimer = 1.55;
    npc.prankTimers.airborne = 3.5;
    npc.airborneVelY = 7.1;
    npc.vel.set(Math.sin(npc.yaw) * 4.5, 0, Math.cos(npc.yaw) * 4.5);
    npc.bubble.setLabel('🍌', '#facc15', '#0f172a');
    this.speak(npc, npc.role === 'delivery' ? '我的披萨啊啊啊!!' : '哇啊啊我起飞了!!', 2.4);

    if (npc.rig.pizzaStackGroup && npc.rig.pizzaStackGroup.visible) {
      npc.rig.pizzaStackGroup.visible = false;
      particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 'crumbs', 18);
      particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 'popcorn', 14);
    }

    audio.playBananaSlip();
    audio.playVoiceChirp('gasp');
    particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 'slip_stars', 14);
    particles.spawnComicCallout(npc.pos, '哇啊啊起飞!!', '#facc15', '#0f172a');
    onToast(`🍌 ${npc.displayName}腾空起飞！按 F + Shift 子弹时间定格社死瞬间！`);
    onPrankEvent?.('🍌 滑倒腾空起飞', 180, `${npc.displayName}踩陷阱原地起飞两米高哈哈哈哈`);
    return true;
  }

  update(ctx: NpcUpdateContext): void {
    const { dt, playerPos, playerCrouching, playerHidden, playerDisguised, colliders, physics, particles } = ctx;
    const isWaxed = ctx.contract.environment.id === 'waxed_floor';
    const pers = ctx.contract.personality.id;
    const twist = ctx.contract.twist.id;
    const espMult = twist === 'espionage' ? 1.5 : 1.0;

    for (const npc of this.npcs) {
      // Decay persistent prank accessory timers
      for (const k of Object.keys(npc.prankTimers) as PrankFlag[]) {
        const rem = (npc.prankTimers[k] ?? 0) - dt;
        if (rem <= 0) delete npc.prankTimers[k];
        else npc.prankTimers[k] = rem;
      }
      npc.rig.creamFaceMesh.visible = (npc.prankTimers.cream ?? 0) > 0;
      npc.rig.foamBubblesGroup.visible = (npc.prankTimers.foam ?? 0) > 0;
      npc.rig.afroGroup.visible = (npc.prankTimers.afro ?? 0) > 0;
      npc.rig.flameBreathGroup.visible = npc.state === 'FIRE_MOUTH';
      npc.rig.poolRingGroup.visible = npc.state === 'IN_POOL';
      if (npc.rig.afroGroup.visible) {
        npc.rig.wigGroup.visible = false;
      }
      if (npc.rig.foamBubblesGroup.visible) {
        npc.rig.foamBubblesGroup.rotation.y += dt * 1.6;
      }
      if (npc.rig.flameBreathGroup.visible) {
        const flick = 0.85 + Math.sin(performance.now() * 0.04) * 0.28;
        npc.rig.flameBreathGroup.scale.set(flick, flick, 0.9 + Math.random() * 0.4);
      }

      // Living NPC speech bubble decay + hilarious ambient idle chatter!
      if (npc.speechTimer > 0) {
        npc.speechTimer -= dt;
        if (npc.speechTimer <= 0) npc.rig.setSpeech('');
      } else if (npc.state === 'PATROL' || npc.state === 'SKIT') {
        npc.ambientChatTimer -= dt;
        if (npc.ambientChatTimer <= 0) {
          npc.ambientChatTimer = 7.5 + Math.random() * 6.5;
          const lines: Record<NpcRole, string[]> = {
            targetA: ['这侧脸简直帅呆了~', '狗仔肯定找不到808房!', '今晚的香槟真不错~', '谁敢拍我我就告他!'],
            targetB: ['帮我拍张泳池火烈鸟~', '嘘！小声点别被发现!', '蛋糕看起来好好吃呀~', '这顶层豪宅视野绝了!'],
            guard: ['站岗好困…想吃爆米花', '808走廊一切正常~', '刚才好像听见鸭子叫?'],
            delivery: ['808房豪华披萨来咯~', '千万别摔了我这四盒披萨!'],
          };
          const pool = lines[npc.role];
          this.speak(npc, pool[Math.floor(Math.random() * pool.length)], 2.6);
        }
      }

      // If Spa Bubble Foam Flood is active and NPC walks into Spa, soak & slip them!
      if (ctx.foamFloodActive && Math.hypot(npc.pos.x - 12.6, npc.pos.z - 7.2) < 4.2) {
        if ((npc.prankTimers.foam ?? 0) <= 0) {
          this.applySoapFoam(npc, particles, ctx.onToast);
          if (Math.random() < 0.65) {
            this.slipNpc(npc, particles, ctx.onToast);
          }
        }
      }

      // Dynamic Face Expression
      npc.blinkTimer -= dt;
      const isBlinking = npc.blinkTimer < 0 && npc.blinkTimer > -0.14;
      if (npc.blinkTimer < -0.14) npc.blinkTimer = 2.4 + Math.random() * 3.2;

      if (npc.state === 'BLINDED') npc.rig.setFaceMood('blinded');
      else if (npc.state === 'CRYING') npc.rig.setFaceMood('crying');
      else if (npc.state === 'FIRE_MOUTH') npc.rig.setFaceMood('spicy');
      else if (npc.state === 'DISCO_DANCE') npc.rig.setFaceMood('disco');
      else if (
        npc.state === 'CHASE' ||
        npc.state === 'SLIPPED_AIRBORNE' ||
        npc.state === 'SLIPPED_GROUND' ||
        npc.state === 'HAIR_PANIC' ||
        npc.state === 'CREAM_FACE' ||
        npc.state === 'ELECTROCUTED' ||
        npc.state === 'IN_POOL'
      ) {
        npc.rig.setFaceMood('panic');
      } else if (npc.state === 'INVESTIGATE' || npc.suspicion > 0.25) npc.rig.setFaceMood('suspicious');
      else if (isBlinking) npc.rig.setFaceMood('blink');
      else npc.rig.setFaceMood(npc.role === 'targetA' ? 'smug' : 'calm');

      if (npc.rig.skitProp) {
        npc.rig.skitProp.visible = npc.state === 'SKIT' || npc.state === 'PATROL';
      }
      npc.rig.blindStars.visible = npc.state === 'BLINDED';
      npc.rig.tearsGroup.visible = npc.state === 'CRYING';
      npc.rig.xrayGroup.visible = npc.state === 'ELECTROCUTED' && Math.floor(performance.now() / 65) % 2 === 0;
      if (npc.state === 'BLINDED') npc.rig.blindStars.rotation.y += dt * 7.2;

      const coneMat = npc.visionCone.material as THREE.MeshBasicMaterial;
      npc.visionCone.visible =
        npc.state !== 'SLIPPED_AIRBORNE' &&
        npc.state !== 'SLIPPED_GROUND' &&
        npc.state !== 'BLINDED' &&
        npc.state !== 'CRYING' &&
        npc.state !== 'CREAM_FACE' &&
        npc.state !== 'DISCO_DANCE' &&
        npc.state !== 'ELECTROCUTED' &&
        npc.state !== 'IN_POOL';
      if (npc.hostile) {
        if (npc.state === 'CHASE') {
          coneMat.color.setHex(0xef4444);
          coneMat.opacity = 0.34;
        } else if (npc.state === 'INVESTIGATE' || npc.suspicion > 0.25) {
          coneMat.color.setHex(0xf97316);
          coneMat.opacity = 0.28;
        } else {
          coneMat.color.setHex(0xfef08a);
          coneMat.opacity = 0.2;
        }
      }

      // ==================== HILARIOUS PRANK VICTIM STATES ====================
      if (npc.state === 'ELECTROCUTED') {
        npc.stateTimer -= dt;
        const j = performance.now() * 0.08;
        npc.rig.body.position.set(Math.sin(j) * 0.09, Math.abs(Math.cos(j)) * 0.12, Math.cos(j * 1.3) * 0.09);
        npc.rig.leftArm.rotation.x = -2.4 + Math.sin(j) * 0.5;
        npc.rig.rightArm.rotation.x = -2.4 - Math.sin(j) * 0.5;
        npc.prankFxTimer -= dt;
        if (npc.prankFxTimer <= 0) {
          npc.prankFxTimer = 0.18;
          particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 'electric', 5);
        }
        if (npc.stateTimer <= 0) {
          npc.rig.body.position.set(0, 0, 0);
          npc.rig.xrayGroup.visible = false;
          npc.state = 'PATROL';
          npc.bubble.setLabel('🦱', '#18181b', '#fef08a');
        }
        continue;
      }

      if (npc.state === 'IN_POOL') {
        npc.stateTimer -= dt;
        const t = performance.now() * 0.012;
        npc.rig.root.position.set(npc.pos.x, -0.36 + Math.sin(t) * 0.07, npc.pos.z);
        npc.rig.leftArm.rotation.x = -2.3 + Math.sin(t * 2.2) * 0.85;
        npc.rig.rightArm.rotation.x = -2.3 - Math.sin(t * 2.2) * 0.85;
        npc.yaw += dt * 0.9;
        npc.rig.root.rotation.y = npc.yaw;
        npc.prankFxTimer -= dt;
        if (npc.prankFxTimer <= 0) {
          npc.prankFxTimer = 0.5;
          particles.emitBurst(new THREE.Vector3(npc.pos.x, 0.25, npc.pos.z), 'splash', 4);
        }
        if (npc.stateTimer <= 0) {
          // Climb out soaked onto the pool terrace deck!
          npc.pos.set(-2.6, 0, 6.5);
          npc.rig.root.position.copy(npc.pos);
          npc.rig.poolRingGroup.visible = false;
          npc.state = 'SOAKED_FOAM';
          npc.stateTimer = 3.0;
          npc.bubble.setLabel('🫧', '#38bdf8', '#0f172a');
        }
        continue;
      }

      if (npc.state === 'CREAM_FACE') {
        npc.stateTimer -= dt;
        // Stagger blindly in circles waving arms!
        npc.yaw += dt * 2.4 * Math.sin(performance.now() * 0.003);
        const blindGoal = new THREE.Vector3(
          npc.pos.x + Math.sin(npc.yaw) * 2.2,
          0,
          npc.pos.z + Math.cos(npc.yaw) * 2.2,
        );
        this.moveTowards(npc, blindGoal, 2.1, dt, colliders, true, physics);
        npc.rig.leftArm.rotation.x = -2.2 + Math.sin(performance.now() * 0.02) * 0.7;
        npc.rig.rightArm.rotation.x = -2.2 - Math.sin(performance.now() * 0.02) * 0.7;
        if (npc.stateTimer <= 0) {
          npc.state = 'PATROL';
          npc.bubble.setLabel('', '');
        }
        continue;
      }

      if (npc.state === 'FIRE_MOUTH') {
        npc.stateTimer -= dt;
        npc.prankFxTimer -= dt;
        if (npc.prankFxTimer <= 0) {
          npc.prankFxTimer = 0.14;
          const mouthPos = new THREE.Vector3(
            npc.pos.x + Math.sin(npc.yaw) * 0.45,
            1.45,
            npc.pos.z + Math.cos(npc.yaw) * 0.45,
          );
          particles.emitBurst(mouthPos, 'fire', 3);
        }
        const coolGoal = npc.investigateTarget ?? new THREE.Vector3(-2.6, 0, 7.2);
        this.moveTowards(npc, coolGoal, npc.chaseSpeed * 1.28, dt, colliders, isWaxed, physics);
        npc.rig.leftArm.rotation.x = -2.5;
        npc.rig.rightArm.rotation.x = -2.5;
        if (npc.pos.distanceTo(coolGoal) < 1.9) {
          this.splashIntoPool(npc, particles, ctx.onToast, ctx.onPrankEvent);
          continue;
        }
        if (npc.stateTimer <= 0) {
          particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 'steam', 8);
          npc.state = 'PATROL';
          npc.bubble.setLabel('', '');
        }
        continue;
      }

      if (npc.state === 'DISCO_DANCE') {
        npc.stateTimer -= dt;
        const t = performance.now() * 0.011;
        npc.rig.body.position.y = Math.abs(Math.sin(t)) * 0.2;
        npc.rig.body.rotation.z = Math.sin(t) * 0.22;
        npc.rig.leftArm.rotation.x = Math.sin(t) > 0 ? -2.7 : -0.4;
        npc.rig.rightArm.rotation.x = Math.sin(t) > 0 ? -0.4 : -2.7;
        npc.rig.leftLeg.rotation.x = Math.sin(t) * 0.55;
        npc.rig.rightLeg.rotation.x = -Math.sin(t) * 0.55;
        npc.yaw += dt * 1.4;
        npc.rig.root.rotation.y = npc.yaw;
        npc.prankFxTimer -= dt;
        if (npc.prankFxTimer <= 0) {
          npc.prankFxTimer = 0.65;
          particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 2.0, 0)), 'notes', 2);
        }
        if (npc.stateTimer <= 0) {
          npc.rig.body.rotation.z = 0;
          npc.rig.body.position.y = 0;
          npc.state = 'PATROL';
          npc.bubble.setLabel('', '');
        }
        continue;
      }

      if (npc.state === 'SOAKED_FOAM') {
        npc.stateTimer -= dt;
        npc.rig.body.rotation.z = Math.sin(performance.now() * 0.025) * 0.14; // shivering!
        npc.prankFxTimer -= dt;
        if (npc.prankFxTimer <= 0) {
          npc.prankFxTimer = 0.45;
          particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 'bubbles', 2);
        }
        if (npc.stateTimer <= 0) {
          npc.rig.body.rotation.z = 0;
          npc.state = 'PATROL';
          npc.bubble.setLabel('', '');
        }
        continue;
      }

      if (npc.state === 'SLIPPED_AIRBORNE') {
        npc.stateTimer -= dt;
        npc.airborneVelY -= 13.5 * dt;
        npc.pos.y = Math.max(0, npc.pos.y + npc.airborneVelY * dt);
        npc.pos.x += npc.vel.x * dt;
        npc.pos.z += npc.vel.z * dt;
        resolveCircleColliders(npc.pos, 0.38, colliders);

        npc.rig.root.position.copy(npc.pos);
        npc.rig.body.rotation.x += dt * 9.5;
        npc.rig.body.rotation.z += dt * 5.2;
        npc.rig.leftArm.rotation.x = -2.6;
        npc.rig.rightArm.rotation.x = -2.6;

        // Airborne NPC DOMINO BOWLING — knocks over other NPCs on contact!!
        for (const other of this.npcs) {
          if (other === npc || other.state === 'SLIPPED_AIRBORNE' || other.state === 'SLIPPED_GROUND' || other.state === 'IN_POOL') {
            continue;
          }
          if (Math.hypot(other.pos.x - npc.pos.x, other.pos.z - npc.pos.z) < 1.05) {
            if (this.slipNpc(other, particles, ctx.onToast, ctx.onPrankEvent)) {
              particles.spawnComicCallout(other.pos, '🎳 多米诺全倒!!', '#facc15', '#0f172a');
              ctx.onPrankEvent?.('🎳 多米诺连环保龄球!!', 280, `卧槽！！${npc.displayName}起飞直接把${other.displayName}撞成保龄球全倒了！！`);
            }
          }
        }

        // Airborne launch over the pool edge -> KER-SPLASH right into the Infinity Pool!
        if (npc.pos.x > -7.2 && npc.pos.x < 1.8 && npc.pos.z > 6.8 && npc.airborneVelY < 2.0) {
          this.splashIntoPool(npc, particles, ctx.onToast, ctx.onPrankEvent);
          continue;
        }

        if (npc.pos.y <= 0.02 && npc.airborneVelY < 0) {
          npc.pos.y = 0;
          npc.state = 'SLIPPED_GROUND';
          npc.stateTimer = 1.65;
          npc.rig.body.rotation.set(Math.PI / 2, 0, 0);
          npc.rig.body.position.y = 0.24;
          audio.playBonk();
          particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), 'slip_stars', 8);
        }
        continue;
      }

      if (npc.state === 'SLIPPED_GROUND') {
        npc.stateTimer -= dt;
        if (npc.stateTimer <= 0) {
          npc.rig.body.rotation.set(0, 0, 0);
          npc.rig.body.position.y = 0;
          npc.state = npc.hostile ? 'CHASE' : 'PATROL';
          npc.stateTimer = 8.0;
          npc.investigateTarget = playerPos.clone();
          npc.bubble.setLabel(npc.hostile ? '!' : '', '#ef4444');
        }
        continue;
      }

      if (npc.state === 'BLINDED') {
        npc.stateTimer -= dt;
        npc.rig.body.position.y = 0;
        npc.rig.body.scale.set(1, 1, 1);
        npc.rig.leftArm.rotation.x = -2.0;
        npc.rig.rightArm.rotation.x = -2.0;
        npc.rig.head.rotation.y = Math.sin(performance.now() * 0.015) * 0.45;
        if (npc.stateTimer <= 0) {
          npc.rig.head.rotation.y = 0;
          npc.state = 'CHASE';
          npc.investigateTarget = playerPos.clone();
          npc.stateTimer = 10.0;
          npc.bubble.setLabel('!', '#ef4444');
        }
        continue;
      }

      if (npc.state === 'CRYING') {
        npc.stateTimer -= dt;
        npc.rig.body.position.y = -0.34;
        npc.rig.head.rotation.x = 0.45;
        npc.rig.leftArm.rotation.x = -1.6;
        npc.rig.rightArm.rotation.x = -1.6;
        if (Math.random() < dt * 3.5) {
          particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'tears', 2);
        }
        if (Math.random() < dt * 1.4) {
          audio.playCrySob();
          physics.spawnSoundPulse(npc.pos, 11.0, 0x38bdf8);
        }
        if (npc.stateTimer <= 0) {
          npc.rig.body.position.y = 0;
          npc.rig.head.rotation.x = 0;
          npc.state = 'CHASE';
          npc.investigateTarget = playerPos.clone();
          npc.stateTimer = 10.0;
          npc.bubble.setLabel('!', '#ef4444');
        }
        continue;
      }

      if (npc.state === 'HAIR_PANIC') {
        npc.stateTimer -= dt;
        const goal = npc.droppedWigPos ?? npc.waypoints[0];
        this.moveTowards(npc, goal, npc.chaseSpeed * 0.92, dt, colliders, isWaxed, physics);
        npc.rig.leftArm.rotation.x = -2.4 + Math.sin(performance.now() * 0.022) * 0.65;
        npc.rig.rightArm.rotation.x = -2.4 - Math.sin(performance.now() * 0.022) * 0.65;

        const distWig = npc.droppedWigPos ? npc.pos.distanceTo(npc.droppedWigPos) : 99;
        if (distWig < 0.75 || npc.stateTimer <= 0) {
          if (npc.droppedWigMesh) {
            this.scene.remove(npc.droppedWigMesh);
            npc.droppedWigMesh = null;
          }
          npc.droppedWigPos = null;
          npc.rig.wigGroup.visible = true;
          npc.state = 'CHASE';
          npc.investigateTarget = playerPos.clone();
          npc.stateTimer = 10.0;
          npc.bubble.setLabel('!', '#ef4444');
          particles.spawnComicCallout(npc.pos, '抓到你了!', '#ef4444', '#ffffff');
          ctx.onToast(`🎩 ${npc.displayName}戴回假发追过来了！`);
        }
        continue;
      }

      if (npc.state === 'TIDY_UP') {
        npc.stateTimer -= dt;
        const prop = npc.tidyTarget;
        if (!prop || prop.broken || !prop.knockedOver || npc.stateTimer <= 0) {
          npc.tidyTarget = null;
          npc.state = 'PATROL';
          npc.bubble.setLabel('', '');
        } else {
          this.moveTowards(npc, prop.pos, npc.baseSpeed * 1.25, dt, colliders, isWaxed, physics);
          if (Math.hypot(npc.pos.x - prop.pos.x, npc.pos.z - prop.pos.z) < 0.85) {
            physics.tidyProp(prop);
            particles.emitBurst(prop.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'sparkles', 5);
            npc.tidyTarget = null;
            npc.state = 'PATROL';
            npc.bubble.setLabel('', '');
          }
        }
      }

      // ==================== Vision Detection ====================
      let seesPlayer = false;
      const guardIgnoresDisguise = npc.role === 'guard' && playerDisguised;
      if (npc.hostile && !playerHidden && !guardIgnoresDisguise && !ctx.playerGraceActive) {
        const dx = playerPos.x - npc.pos.x;
        const dz = playerPos.z - npc.pos.z;
        const dist = Math.hypot(dx, dz);

        const instantCloseRage = pers === 'nearsighted' && dist < 2.6;
        const darkMult = ctx.manualLightsOff ? 0.58 : 1.0;
        const effRange = (playerCrouching ? npc.visionRange * 0.72 : npc.visionRange) * darkMult;

        if (dist < effRange || instantCloseRage) {
          const angleToPlayer = Math.atan2(dx, dz);
          let angleDiff = angleToPlayer - npc.yaw;
          while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
          while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

          const inCone = Math.abs(angleDiff) < npc.visionHalfAngle || dist < 1.35 || instantCloseRage;
          if (inCone && hasLineOfSight(npc.pos, playerPos, colliders, playerCrouching)) {
            seesPlayer = true;
            if (instantCloseRage) npc.suspicion = 1.0;
            else {
              const rate = (dist < 2.8 ? 1.8 : 0.85) * espMult;
              npc.suspicion = Math.min(1.0, npc.suspicion + dt * rate);
            }
            if (npc.suspicion >= 1.0 && npc.state !== 'CHASE') {
              npc.state = 'CHASE';
              npc.stateTimer = 12.0;
              npc.investigateTarget = playerPos.clone();
              particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), 'anger', 4);
              particles.spawnComicCallout(npc.pos, '抓住那狗仔!', '#ef4444', '#ffffff');
              ctx.onAlertTriggered(npc, 'chase');
            } else if (npc.suspicion >= 0.35 && (npc.state === 'PATROL' || npc.state === 'SKIT')) {
              npc.state = 'INVESTIGATE';
              npc.investigateTarget = playerPos.clone();
              npc.stateTimer = 4.5;
              ctx.onAlertTriggered(npc, 'suspicious');
            }
          }
        }
      }

      if (!seesPlayer && npc.state !== 'CHASE') {
        npc.suspicion = Math.max(0, npc.suspicion - dt * 0.32);
      }

      if (ctx.vacuumPos && npc.hostile && (npc.role === 'targetA' || npc.role === 'targetB')) {
        if (Math.hypot(npc.pos.x - ctx.vacuumPos.x, npc.pos.z - ctx.vacuumPos.z) < 0.78) {
          particles.spawnComicCallout(npc.pos, '滚开破机器!', '#f97316', '#ffffff');
          ctx.onVacuumKicked(npc);
        }
      }

      if (
        ctx.dronePos &&
        npc.hostile &&
        (npc.role === 'targetA' || npc.role === 'targetB') &&
        npc.projectileCooldown <= 0
      ) {
        if (Math.hypot(npc.pos.x - ctx.dronePos.x, npc.pos.z - ctx.dronePos.z) < 6.4) {
          npc.projectileCooldown = 2.6;
          npc.yaw = Math.atan2(ctx.dronePos.x - npc.pos.x, ctx.dronePos.z - npc.pos.z);
          physics.spawnProjectile('pillow', new THREE.Vector3(npc.pos.x, 1.35, npc.pos.z), ctx.dronePos, 'drone');
          npc.bubble.setLabel('!', '#ef4444');
          particles.spawnComicCallout(npc.pos, '吃我抱枕防空!', '#fb7185', '#ffffff');
          ctx.onToast(`🛸 ${npc.displayName}发现无人机，抄起抱枕防空！`);
        }
      }
      npc.projectileCooldown = Math.max(0, npc.projectileCooldown - dt);

      // ==================== Movement & Skits ====================
      if (npc.state === 'CHASE') {
        npc.bubble.setLabel('!', '#ef4444');
        if (seesPlayer) {
          npc.investigateTarget = playerPos.clone();
          npc.stateTimer = 9.0;
        } else {
          npc.stateTimer -= dt;
        }

        const goal = npc.investigateTarget ?? playerPos;
        if (ctx.doorClosed && Math.abs(npc.pos.x - -10.0) < 1.2 && Math.abs(npc.pos.z - 4.1) < 1.6) {
          if (Math.random() < dt * 1.1) {
            audio.playKnock();
            particles.spawnComicCallout(npc.pos, '开门!!', '#ef4444', '#ffffff');
          }
          if (Math.random() < dt * 0.45) ctx.onDoorKickedOpen();
        }
        this.moveTowards(npc, goal, npc.chaseSpeed, dt, colliders, isWaxed, physics);

        if (
          pers === 'martial_artist' &&
          (npc.role === 'targetA' || npc.role === 'targetB') &&
          seesPlayer &&
          npc.projectileCooldown <= 0
        ) {
          const distP = Math.hypot(playerPos.x - npc.pos.x, playerPos.z - npc.pos.z);
          if (distP > 2.2 && distP < 8.8) {
            npc.projectileCooldown = 2.5;
            physics.spawnProjectile(
              'slipper',
              new THREE.Vector3(npc.pos.x, 1.3, npc.pos.z),
              new THREE.Vector3(playerPos.x, 1.1, playerPos.z),
              'player',
            );
            particles.spawnComicCallout(npc.pos, '飞鞋警告!', '#f43f5e', '#ffffff');
          }
        }

        if (!playerHidden && Math.hypot(playerPos.x - npc.pos.x, playerPos.z - npc.pos.z) < 0.92) {
          ctx.onPlayerCaught(npc);
          return;
        }

        if (npc.stateTimer <= 0 || (!seesPlayer && npc.pos.distanceTo(goal) < 0.7 && npc.stateTimer < 6.0)) {
          npc.state = 'INVESTIGATE';
          npc.stateTimer = 3.2;
          npc.suspicion = 0.5;
        }
      } else if (npc.state === 'INVESTIGATE') {
        npc.bubble.setLabel('?', '#facc15', '#0f172a');
        npc.stateTimer -= dt;
        if (npc.investigateTarget) {
          const d = Math.hypot(npc.pos.x - npc.investigateTarget.x, npc.pos.z - npc.investigateTarget.z);
          if (d > 0.75) {
            this.moveTowards(npc, npc.investigateTarget, npc.baseSpeed * 1.15, dt, colliders, isWaxed, physics);
          } else {
            npc.yaw += Math.sin(performance.now() * 0.0045) * dt * 1.8;
            npc.rig.root.rotation.y = npc.yaw;
            npc.rig.body.rotation.z *= 0.85;
          }
        }
        if (npc.stateTimer <= 0) {
          npc.state = 'PATROL';
          npc.investigateTarget = null;
          npc.bubble.setLabel('', '');
        }
      } else if (npc.state === 'DELIVERY_GAWK') {
        npc.stateTimer -= dt;
        if (npc.investigateTarget) {
          const d = Math.hypot(npc.pos.x - npc.investigateTarget.x, npc.pos.z - npc.investigateTarget.z);
          if (d > 0.9) {
            this.moveTowards(npc, npc.investigateTarget, npc.baseSpeed * 1.1, dt, colliders, isWaxed, physics);
          } else {
            npc.yaw = Math.atan2(12.2 - npc.pos.x, -2.8 - npc.pos.z);
            npc.rig.root.rotation.y = npc.yaw;
          }
        }
        if (npc.stateTimer <= 0) {
          npc.state = 'PATROL';
          npc.bubble.setLabel('', '');
        }
      } else if (npc.state === 'SKIT') {
        npc.stateTimer -= dt;
        const tablePos = new THREE.Vector3(12.2, 0, -2.8);
        const targetYaw = Math.atan2(tablePos.x - npc.pos.x, tablePos.z - npc.pos.z);
        let diff = targetYaw - npc.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        npc.yaw += diff * Math.min(1, dt * 6);
        npc.rig.root.rotation.y = npc.yaw;

        // If player spiked the Evidence Table food/drinks with Ghost Pepper Hot Sauce -> BOOM FIRE MOUTH!
        if (ctx.evidenceSpiked && npc.stateTimer < 4.5) {
          ctx.onEvidenceEatenSpiked(npc);
          continue;
        }

        const tNow = performance.now() * 0.005;
        npc.rig.leftLeg.rotation.x *= 0.8;
        npc.rig.rightLeg.rotation.x *= 0.8;
        npc.rig.body.rotation.z *= 0.8;

        if (twist === 'wrong_room') {
          npc.rig.rightArm.rotation.x = -1.45 + Math.sin(tNow * 3.2) * 0.45;
          npc.rig.head.rotation.x = Math.sin(tNow * 3.2) * 0.14;
        } else if (twist === 'classic') {
          npc.rig.rightArm.rotation.x = -1.15 + Math.sin(tNow * 1.4) * 0.25;
        } else if (twist === 'espionage') {
          npc.rig.rightArm.rotation.x = -1.0;
          npc.rig.head.rotation.y = Math.sin(tNow * 1.2) * 0.42;
        } else {
          npc.rig.leftArm.rotation.x = -0.9 + Math.sin(tNow * 2.2) * 0.2;
          npc.rig.rightArm.rotation.x = -0.9 - Math.sin(tNow * 2.2) * 0.2;
        }

        npc.skitFxTimer -= dt;
        if (npc.skitFxTimer <= 0) {
          npc.skitFxTimer = 2.4;
          const fxPos = npc.pos.clone().add(new THREE.Vector3(0, 1.75, 0));
          if (twist === 'classic') particles.emitBurst(fxPos, 'hearts', 2);
          else if (twist === 'wrong_room') particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 'crumbs', 5);
          else if (twist === 'misunderstanding') particles.emitBurst(new THREE.Vector3(12.2, 1.25, -2.8), 'sparkles', 3);
        }

        if (npc.stateTimer <= 0) {
          npc.rig.head.rotation.set(0, 0, 0);
          npc.state = 'PATROL';
          npc.waypointIdx = (npc.waypointIdx + 1) % npc.waypoints.length;
        }
      } else if (npc.state === 'PATROL') {
        if (npc.suspicion > 0.2) npc.bubble.setLabel('?', '#facc15', '#0f172a');
        else npc.bubble.setLabel('', '');
        const wp = npc.waypoints[npc.waypointIdx];
        if (Math.hypot(npc.pos.x - wp.x, npc.pos.z - wp.z) < 0.7) {
          if ((npc.role === 'targetA' || npc.role === 'targetB') && npc.waypointIdx === 0) {
            npc.state = 'SKIT';
            npc.stateTimer = 5.5 + Math.random() * 2.0;
            continue;
          }
          npc.stateTimer += dt;
          if (npc.stateTimer > 1.4) {
            npc.stateTimer = 0;
            npc.waypointIdx = (npc.waypointIdx + 1) % npc.waypoints.length;
          }
        } else {
          this.moveTowards(npc, wp, npc.baseSpeed, dt, colliders, isWaxed, physics);
        }
      }
    }
  }

  private moveTowards(
    npc: NpcEntity,
    rawGoal: THREE.Vector3,
    speed: number,
    dt: number,
    colliders: BoxCollider[],
    isWaxed: boolean,
    physics: PhysicsWorld,
  ): void {
    const goal = getSteerTarget(npc.pos, rawGoal);
    const dx = goal.x - npc.pos.x;
    const dz = goal.z - npc.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05) return;

    const desiredVx = (dx / dist) * speed;
    const desiredVz = (dz / dist) * speed;

    const accel = isWaxed ? 2.3 : 14.0;
    const blend = Math.min(1, accel * dt);
    npc.vel.x += (desiredVx - npc.vel.x) * blend;
    npc.vel.z += (desiredVz - npc.vel.z) * blend;

    npc.pos.x += npc.vel.x * dt;
    npc.pos.z += npc.vel.z * dt;
    resolveCircleColliders(npc.pos, 0.36, colliders);

    if (npc.state === 'CHASE') {
      physics.bumpPropsNear(npc.pos, npc.vel, 0.36, false);
    }

    const moveSpeed = Math.hypot(npc.vel.x, npc.vel.z);
    let turnDelta = 0;
    if (moveSpeed > 0.15) {
      const targetYaw = Math.atan2(npc.vel.x, npc.vel.z);
      let diff = targetYaw - npc.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      turnDelta = diff;
      npc.yaw += diff * Math.min(1, dt * 10);
    }

    npc.rig.root.position.copy(npc.pos);
    npc.rig.root.rotation.y = npc.yaw;

    npc.walkPhase += dt * (moveSpeed * 3.6);
    const swing = Math.sin(npc.walkPhase) * (npc.state === 'CHASE' ? 0.9 : 0.48);
    const bounce = Math.abs(Math.sin(npc.walkPhase));
    npc.rig.body.position.y = bounce * (npc.state === 'CHASE' ? 0.11 : 0.05);
    npc.rig.body.scale.set(1 - bounce * 0.05, 1 + bounce * 0.07, 1 - bounce * 0.05);
    const targetLean = Math.max(-0.34, Math.min(0.34, turnDelta * (isWaxed ? 0.55 : 0.22)));
    npc.rig.body.rotation.z += (targetLean - npc.rig.body.rotation.z) * Math.min(1, dt * 9);

    npc.rig.leftLeg.rotation.x = swing;
    npc.rig.rightLeg.rotation.x = -swing;
    npc.rig.leftArm.rotation.x = npc.state === 'CHASE' ? -1.15 + swing * 0.45 : -swing * 0.6;
    npc.rig.rightArm.rotation.x = npc.state === 'CHASE' ? -1.15 - swing * 0.45 : swing * 0.6;
  }
}
