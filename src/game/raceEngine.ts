import * as THREE from 'three';
import { audio } from './audio';
import { CinemaPostPipeline, createCinemaComposer, GraphicsQuality } from './cinemaShaders';
import { createStorybookEnvMap } from './gooseArt';
import { ParticleSystem } from './particles';
import {
  generateRoomCode,
  HostBotPose,
  OnlineClient,
  OnlinePlayerInfo,
  OnlineRoomSnapshot,
  OnlineStartPacket,
  RemoteEventPacket,
  RemotePosePacket,
} from './netClient';
import {
  ANIMAL_SPECS,
  AnimalSpec,
  AnimalSpecies,
  BOOST_TRAILS,
  BoostTrailId,
  canAnimalPassShortcut,
  COSMETIC_HATS,
  CosmeticHatId,
  createBananaPeelMesh,
  createBeeSwarmMesh,
  createCharmHeartMesh,
  createCosmeticHatMesh,
  createGoldenAppleMesh,
  createMiniCarrotMesh,
  createNameplateSprite,
  createRacerAnimal,
  createRollingPumpkinMesh,
  createSoapBubbleMesh,
  createTornadoItemMesh,
  createVillageLootMesh,
  EcoAffinity,
  EMOTE_LIST,
  EmoteId,
  getAnimalShortcutAffinity,
  LOOT_METAS,
  LootKind,
  LootMeta,
  RacerRig,
} from './raceArt';
import { buildRaceTrack, RaceTrack, TRACK_MUTATORS, TRACK_THEMES, TrackMutatorId, TrackThemeId } from './raceTrack';
import { applySpeciesLobbyShowcase, getSpeciesRunProfile } from './speciesAnimations';

export type RacePhase = 'select' | 'countdown' | 'racing' | 'finished';
export type RaceItemKind =
  | 'chili'
  | 'banana'
  | 'honk'
  | 'pumpkin'
  | 'bubble'
  | 'bees'
  | 'magnet'
  | 'feather_tornado'
  | 'apple_shower'
  | 'firework_rocket'
  | 'thunder_cloud'
  | 'mega_spring'
  | 'ice_bomb'
  | 'ghost_cloak'
  | 'swap_ray';
export type ChaseCamMode = 'close' | 'wide';

export interface RaceItemMeta {
  kind: RaceItemKind;
  name: string;
  emoji: string;
  desc: string;
}

export const RACE_ITEMS: Record<RaceItemKind, RaceItemMeta> = {
  chili: { kind: 'chili', name: '变态辣辣椒', emoji: '🌶️', desc: '喷火狂飙 3.4 秒+满体力，撞飞挡路对手！' },
  banana: { kind: 'banana', name: '三连香蕉阵', emoji: '🍌', desc: '身后横铺 3 根连环香蕉皮并小跳加速！' },
  honk: { kind: 'honk', name: '震天大喇叭', emoji: '📣', desc: '16 米金光音爆震飞对手、震碎威胁并冲刺！' },
  pumpkin: { kind: 'pumpkin', name: '追踪大南瓜', emoji: '🎃', desc: '自动锁 lane 滚出保龄南瓜连撞 2 名对手！' },
  bubble: { kind: 'bubble', name: '追踪肥皂泡', emoji: '🫧', desc: '强力追踪把前车裹进泡泡浮空 2.3 秒！' },
  bees: { kind: 'bees', name: '暴躁蜜蜂群', emoji: '🐝', desc: '极速锁定头名直扑头顶蛰飞三米高！' },
  magnet: { kind: 'magnet', name: '超级吸尘器', emoji: '🧲', desc: '18 米狂吸苹果与道具盒，吸慢对手并冲刺！' },
  feather_tornado: { kind: 'feather_tornado', name: '追踪龙卷风', emoji: '🌪️', desc: '高速追踪龙卷风沿赛道大扫荡卷飞前车！' },
  apple_shower: { kind: 'apple_shower', name: '超级苹果雨', emoji: '🍎', desc: '瞬间回 70% 体力+1 苹果并在眼前洒下 4 颗金苹果！' },
  firework_rocket: { kind: 'firework_rocket', name: '烟花窜天猴', emoji: '🚀', desc: '3.2 秒无敌低空烟花火箭狂飙，自动过弯撞飞对手！' },
  thunder_cloud: { kind: 'thunder_cloud', name: '乌云劈头雷', emoji: '⚡', desc: '召唤天雷齐劈前方全部对手，震晕并缩小成迷你豆丁！' },
  mega_spring: { kind: 'mega_spring', name: '飞天大弹簧', emoji: '🎁', desc: '自己飞天加速翻滚特技，并在身后埋下坑人弹射弹簧！' },
  ice_bomb: { kind: 'ice_bomb', name: '急冻寒冰弹', emoji: '🧊', desc: '发射追踪冰晶炸出 7.5 米寒霜新星，冻住一片对手！' },
  ghost_cloak: { kind: 'ghost_cloak', name: '隐身偷家披风', emoji: '👻', desc: '4.2 秒幽灵无敌穿墙无视陷阱，顺手偷走对手道具！' },
  swap_ray: { kind: 'swap_ray', name: '整蛊互换枪', emoji: '🛸', desc: '发射紫光射线与前方 75 米内对手瞬间互换位置！' },
};

export interface StandingEntry {
  species: AnimalSpecies;
  name: string;
  emoji: string;
  playerSlot: 0 | 1 | 2;
  rank: number;
  finishTime: number | null;
  progress: number;
  loot: LootMeta | null;
}

export interface RaceBounty {
  id: 'hit_rivals' | 'steal_loot' | 'piggyback' | 'air_trick' | 'apple_fever';
  label: string;
  target: number;
  progress: number;
  done: boolean;
}

export interface CandidMoment {
  dataUrl: string;
  caption: string;
}

export interface CupSummaryInfo {
  cupName: string;
  round: number;
  totalRounds: number;
  playerPoints: number;
  cupFinished: boolean;
  cupRank: number;
  cupMedal: '🥇 金杯冠军' | '🥈 银杯亚军' | '🥉 铜杯季军' | '🏅 完赛纪念';
  unlockedTrophies: number;
  nextTrackName: string | null;
  cupStandings: { species: AnimalSpecies; emoji: string; name: string; points: number; isPlayer: boolean }[];
}

export interface CareerProfile {
  races: number;
  wins: number;
  knockFlies: number;
  apples: number;
  drifts: number;
}

export interface RaceFinishSummary {
  playerCount: 1 | 2;
  winnerLabel: string;
  rank: number;
  p2Rank: number | null;
  totalRacers: number;
  finishTime: number;
  bestTime: number | null;
  isNewBest: boolean;
  playerSpec: AnimalSpec;
  stolenLoot: LootMeta | null;
  bounty: RaceBounty | null;
  candidMoment: CandidMoment | null;
  standings: StandingEntry[];
  photoDataUrl: string;
  headline: string;
  subline: string;
  themeName: string;
  cupInfo: CupSummaryInfo | null;
  newlyUnlocked: string[];
}

export interface PlayerHudUnit {
  slot: 1 | 2;
  species: AnimalSpecies;
  name: string;
  emoji: string;
  lap: number;
  rank: number;
  speedKmh: number;
  heldItem: RaceItemMeta | null;
  stolenLoot: LootMeta | null;
  draftCharge: number;
  draftingName: string | null;
  diving: boolean;
  carving: boolean;
  diveCdSec: number;
  diveCdRatio: number;
  staminaRatio: number;
  staminaHealFlash: number;
  panting: boolean;
  sprinting: boolean;
  slapCombo: number;
  gliding: boolean;
  ridingName: string | null;
  riddenBy: string | null;
  skillName: string;
  skillEmoji: string;
  skillCdSec: number;
  skillCdRatio: number;
  skillActive: boolean;
  appleCount: number;
  feverActive: boolean;
  canAirTrick: boolean;
  speedIntensity: number;
  nearShortcutHint: { text: string; affinity: EcoAffinity } | null;
  activeStatuses: { text: string; tone: 'debuff' | 'rule' | 'buff' }[];
}

export interface LiveStandingEntry {
  rank: number;
  species: AnimalSpecies;
  emoji: string;
  name: string;
  dotColor: string;
  playerSlot: 0 | 1 | 2;
  isRemote: boolean;
  progressPct: number;
  gapMeters: number;
  finished: boolean;
  finishTime: number | null;
  lootEmoji?: string;
}

export interface RaceHudSnapshot {
  phase: RacePhase;
  playerCount: 1 | 2;
  themeId: TrackThemeId;
  themeName: string;
  themeEmoji: string;
  themeTag: string;
  themeDesc: string;
  lowGravity: boolean;
  slippery: boolean;
  bestTimeSec: number | null;
  selectedSpecies: AnimalSpecies;
  selectedHat: CosmeticHatId;
  selectedTrail: BoostTrailId;
  unlockedHats: CosmeticHatId[];
  unlockedTrails: BoostTrailId[];
  career: CareerProfile;
  finalLapActive: boolean;
  p2Species: AnimalSpecies;
  totalLaps: number;
  countdownNum: number;
  totalRacers: number;
  raceTime: number;
  autoRun: boolean;
  camMode: ChaseCamMode;
  graphicsQuality: GraphicsQuality;
  fps: number;
  activeEventLabel: string | null;
  bounty: RaceBounty | null;
  online: OnlineRoomSnapshot;
  playerName: string;
  cupActive: boolean;
  cupRound: number;
  cupTotalRounds: number;
  cupTrophies: number;
  hasGhost: boolean;
  p1: PlayerHudUnit;
  p2: PlayerHudUnit | null;
  standings: LiveStandingEntry[];
  minimapTrack: { x: number; z: number }[];
  minimapShortcuts: { kind: string; color: string; affinity: EcoAffinity; points: { x: number; z: number }[] }[];
  minimapBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  minimapStart: { x: number; z: number };
  minimapDots: { x: number; z: number; color: string; playerSlot: 0 | 1 | 2 }[];
}

export interface RaceEngineCallbacks {
  onHudUpdate: (snap: RaceHudSnapshot) => void;
  onWhisper: (text: string) => void;
  onFinish: (summary: RaceFinishSummary) => void;
}

interface RacerState {
  spec: AnimalSpec;
  displayName: string;
  playerSlot: 0 | 1 | 2; // 0 = AI or Remote Peer, 1 = P1, 2 = P2
  remotePeerId: string | null;
  netTargetPos: THREE.Vector3 | null;
  netTargetYaw: number;
  netTargetYOff: number;
  netVelX: number;
  netVelZ: number;
  netLastRx: number;
  rig: RacerRig;
  pos: THREE.Vector3;
  yOffset: number;
  vy: number;
  yaw: number;
  steerSmooth: number;
  speed: number;
  lateralVel: number;
  jumpBufferTimer: number;
  coyoteTimer: number;
  squashY: number;
  squashVel: number;
  visualScale: number;
  slopePitch: number;
  prevAirborne: boolean;
  trackS: number;
  lastTrackS: number;
  lap: number;
  totalProgress: number;
  finished: boolean;
  finishTime: number | null;
  heldItem: RaceItemKind | null;
  stolenLoot: LootKind | null;
  // Piggyback Riding!
  ridingTarget: AnimalSpecies | null;
  rideTimer: number;
  rideImmunity: number;
  // Bio-Racing Stamina, Tap-to-Slap Spur, Passive & Active Skills
  stamina: number;
  staminaHealFlash: number;
  pantTimer: number;
  sprinting: boolean;
  spurTimer: number;
  spurRegenDelay: number;
  slapCombo: number;
  slapComboTimer: number;
  tinyTimer: number;
  gateCd: number;
  whoopeeCd: number;
  gliding: boolean;
  flapSfxTimer: number;
  doubleJumpReady: boolean;
  skillCd: number;
  skillActiveTimer: number;
  skillPulseTimer: number;
  aiSkillDelay: number;
  // Comedy & Stunt states
  apples: number;
  feverTimer: number;
  bubbleTimer: number;
  airborneFromRamp: boolean;
  trickReady: boolean;
  trickQueued: boolean;
  diveTimer: number;
  diveCd: number;
  diveMaxCd: number;
  diveSlippery: boolean;
  diveCornerMode: boolean;
  wasDiving: boolean;
  carving: number; // -1 = right carve, 0 = none, +1 = left carve
  carveCharge: number; // 0..2.2 -> 3-tier Mario Kart Drift Spark Mini-Turbo (Blue / Orange / Ultra Purple!)
  carveTier: number; // 0, 1 (blue), 2 (orange), 3 (purple)
  carveSfxTimer: number;
  stepSfxTimer: number;
  ringPassCd: number;
  wallThudCd: number;
  turnHoldTimer: number;
  prevWantSprint: boolean;
  draftCharge: number;
  draftingName: string | null;
  boostTimer: number;
  chiliTimer: number;
  magnetTimer: number;
  rocketTimer: number;
  ghostTimer: number;
  freezeTimer: number;
  zenSilenceTimer: number;
  frostLockTimer: number;
  spinTimer: number;
  charmTimer: number;
  bunnyHopsLeft: number;
  flipTimer: number;
  mudTimer: number;
  laneFeedbackCd: number;
  honkAnim: number;
  honkCd: number;
  bumpCd: number;
  inWater: boolean;
  launchedTimer: number;
  launchedSplatDone: boolean;
  jiggleX: number;
  jiggleVelX: number;
  jiggleZ: number;
  jiggleVelZ: number;
  ragdollBounceDone: boolean;
  thoughtTimer: number;
  walkPhase: number;
  // AI personality
  aiLane: number;
  aiLaneTimer: number;
  aiItemDelay: number;
  aiSkill: number;
}

interface ActiveBanana {
  id: number;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  ownerSpecies: AnimalSpecies;
  grace: number;
}

interface ActivePumpkin {
  id: number;
  kind?: 'pumpkin' | 'carrot' | 'ice_bomb';
  hitsLeft?: number;
  s: number;
  lateral: number;
  speed: number;
  life: number;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  ownerSpecies: AnimalSpecies;
}

interface ActiveBubbleProj {
  id: number;
  s: number;
  lateral: number;
  speed: number;
  life: number;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  ownerSpecies: AnimalSpecies;
}

interface ActiveBeeSwarm {
  id: number;
  targetSpecies: AnimalSpecies;
  ownerSpecies: AnimalSpecies;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  phase: 'chase' | 'circle';
  timer: number;
}

interface CamRigState {
  cam: THREE.PerspectiveCamera;
  posSmooth: THREE.Vector3;
  lookSmooth: THREE.Vector3;
  yawSmooth: number;
  rollSmooth: number;
}

interface ActiveCharmTrap {
  id: number;
  kind: 'heart' | 'carrot' | 'ice' | 'log_decoy' | 'spring_pad' | 'acorn' | 'fake_apple';
  pos: THREE.Vector3;
  mesh: THREE.Group;
  ownerSpecies: AnimalSpecies;
  life: number;
  grace: number;
}

interface ActiveTornado {
  id: number;
  s: number;
  lateral: number;
  speed: number;
  life: number;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  ownerSpecies: AnimalSpecies;
}

interface DroppedApple {
  id: number;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  life: number;
}

const BOUNTY_POOL: { id: RaceBounty['id']; label: string; target: number }[] = [
  { id: 'hit_rivals', label: '用大招/道具撞飞对手 2 次', target: 2 },
  { id: 'steal_loot', label: '路边顺手偷走 1 件村里赃物', target: 1 },
  { id: 'piggyback', label: '跳到对手背上骑背蹭车 1 次', target: 1 },
  { id: 'air_trick', label: '踩蘑菇/温泉起飞耍出 1 次空中特技', target: 1 },
  { id: 'apple_fever', label: '吃满 5 颗红苹果变身 1 次巨兽', target: 1 },
];

const BEST_TIME_KEY = 'goose_dash_best_v3';

export class RaceEngine {
  private container: HTMLElement;
  private cb: RaceEngineCallbacks;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private postFx!: CinemaPostPipeline;
  private warmTone = 1.0;
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  // Dramatic Lower Golden-Hour Cross-Raking Sun (+X right, low +Y, forward -Z) for long sculptural shadows!
  private sunOffset = new THREE.Vector3(28, 11.4, -15);
  private cam1: CamRigState;
  private cam2: CamRigState;
  private track!: RaceTrack;
  private particles: ParticleSystem;
  private rainGroup: THREE.Group;
  private rainDrops: THREE.Mesh[] = [];

  private phase: RacePhase = 'select';
  private playerCount: 1 | 2 = 1;
  private themeId: TrackThemeId = 'village';
  private selectedSpecies: AnimalSpecies = 'goose';
  private selectedHat: CosmeticHatId = 'none';
  private selectedTrail: BoostTrailId = 'classic';
  private career: CareerProfile = { races: 0, wins: 0, knockFlies: 0, apples: 0, drifts: 0 };
  private finalLapTriggered = false;
  private raceKnockFlies = 0;
  private raceDrifts = 0;
  private raceApples = 0;
  private p2Species: AnimalSpecies = 'corgi';
  private totalLaps = 2;
  private camMode: ChaseCamMode = 'close';
  private isMobileEnv = false;
  private autoRun = false;
  private shiftHeld = false;
  // Multi-touch Mobile Gamepad State (proportional 2D analog steering + forward/reverse throttle + holdable action buttons!)
  private touchSteer = 0;
  private touchThrottle = 0;
  private touchSprint = false;
  private touchCarve = false;
  private touchJump = false;

  private racers: RacerState[] = [];
  private bananas: ActiveBanana[] = [];
  private pumpkins: ActivePumpkin[] = [];
  private bubbles: ActiveBubbleProj[] = [];
  private bees: ActiveBeeSwarm[] = [];
  private charmTraps: ActiveCharmTrap[] = [];
  private tornadoes: ActiveTornado[] = [];
  private droppedApples: DroppedApple[] = [];
  private activeTongues: { mesh: THREE.Mesh; life: number }[] = [];
  private fxEffects: { mesh: THREE.Object3D; life: number; maxLife: number; expandRate: number }[] = [];
  private hazardSeq = 1;

  private bounty: RaceBounty | null = null;
  private candidMoment: CandidMoment | null = null;
  private candidCooldown = 0;
  private pendingCandidCaption: string | null = null;
  private candidCaptionSaved: string | null = null;
  private candidCanvas: HTMLCanvasElement | null = null;
  private cachedBestTimeSec: number | null = null;
  private graphicsQuality: GraphicsQuality = 'high';
  private userPinnedQuality = false;
  private emaFrameMs = 16.6;
  private maxFrameMs = 0;
  private slowFrameSec = 0;
  private lastPerfPublish = 0;
  private godRayGroup!: THREE.Group;
  private godRayMats: THREE.ShaderMaterial[] = [];
  private sunMotes!: THREE.Points;
  private sunMotesMat!: THREE.ShaderMaterial;
  private _tmpFocus = new THREE.Vector3();
  private _tmpCamPos = new THREE.Vector3();
  private _tmpCamLook = new THREE.Vector3();
  private _tmpV1 = new THREE.Vector3();
  private _tmpV2 = new THREE.Vector3();

  private countdownTimer = 0;
  private lastCountdownShown = 4;
  private startRevCharge = 0;
  private raceTime = 0;
  private hitStopTimer = 0;
  private screenShake = 0;
  private podiumGroup: THREE.Group | null = null;
  private podiumOrigin = new THREE.Vector3();
  private podiumConfettiTimer = 0;
  private podiumSlots = new Map<RacerState, { pos: THREE.Vector3; yaw: number }>();

  // Pillar 4: Personal-Best Ghost Replay + 3-Race Grand Prix Cup Championship!
  private ghostSamples: [number, number, number, number, number][] = [];
  private ghostRecordBuf: [number, number, number, number, number][] = [];
  private ghostRecordTimer = 0;
  private ghostMesh: THREE.Group | null = null;
  private cupActive = false;
  private cupTracks: TrackThemeId[] = [];
  private cupRoundIdx = 0;
  private cupScores = new Map<AnimalSpecies, number>();
  private cupTrophies = 0;

  // Dynamic Mid-Race Weather & Village Events
  private playerBoostCount = 0;
  private playerTrickCount = 0;
  private playerFeverCount = 0;
  private eventStage = 0;
  private activeEventLabel: string | null = null;
  private windBoostActive = false;
  private sunshowerActive = false;
  private duckFloodTimer = 0;
  private flamingoLowGravTimer = 0;
  private currentMutatorId: TrackMutatorId = 'normal';
  private onlineClient!: OnlineClient;
  private onlinePlayersInRace: OnlinePlayerInfo[] = [];
  private playerName = `选手${Math.floor(10 + Math.random() * 89)}`;

  private keys = new Set<string>();
  private clock = new THREE.Clock();
  private elapsed = 0;
  private rafId = 0;
  private hudTimer = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: RaceEngineCallbacks) {
    this.container = container;
    this.cb = callbacks;

    this.isMobileEnv =
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      Math.min(window.innerWidth, window.innerHeight) <= 540;
    // Keep manual 360° joystick control by default on mobile so pushing UP moves forward & pulling DOWN brakes/reverses!
    // Players can still tap the top-right "自动跑" toggle anytime for one-thumb auto-accelerate.

    this.graphicsQuality = this.isMobileEnv ? 'medium' : 'high';

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isMobileEnv,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.isMobileEnv ? 1.15 : 1.25));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // Prevent permanent white screen if mobile/desktop GPU resets WebGL context!
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.cb.onWhisper('⚠️ 图形上下文短暂重置中，正在自动恢复画面…');
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      const meta = TRACK_THEMES[this.themeId];
      if (this.envRT) this.envRT.dispose();
      this.envRT = createStorybookEnvMap(this.renderer, meta.skyHex, meta.groundHex);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.78;
      this.cb.onWhisper('✨ 画面已自动恢复正常！');
    });

    this.scene = new THREE.Scene();
    this.scene.environmentIntensity = 0.78;

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.cam1 = {
      cam: new THREE.PerspectiveCamera(50, aspect, 0.25, 2400),
      posSmooth: new THREE.Vector3(3.5, 2.5, 35),
      lookSmooth: new THREE.Vector3(0, 0.5, 25),
      yawSmooth: Math.PI,
      rollSmooth: 0,
    };
    this.cam2 = {
      cam: new THREE.PerspectiveCamera(50, aspect * 0.5, 0.25, 2400),
      posSmooth: new THREE.Vector3(-3.5, 2.5, 35),
      lookSmooth: new THREE.Vector3(0, 0.5, 25),
      yawSmooth: Math.PI,
      rollSmooth: 0,
    };

    // Party Animals × Mario Kart 8 Sunlit Toybox Lighting (crisp warm-sun vs cool-azure shadow contrast!)
    this.scene.add(new THREE.AmbientLight(0xfff5e4, 0.08));
    this.hemiLight = new THREE.HemisphereLight(0x8cc8f8, 0x627c4c, 0.52);
    this.scene.add(this.hemiLight);

    // 2. Crisp Sunlit Key Sun with Tight Camera-Forward PCFSoft Shadows (1024px over tight 44m frustum = 4.3cm crisp texels at 60fps!)
    this.sunLight = new THREE.DirectionalLight(0xffefc2, 2.68);
    this.sunLight.position.copy(this.sunOffset);
    this.sunLight.castShadow = true;
    const shadowRes = 1024;
    this.sunLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 112;
    const halfFrust = this.graphicsQuality === 'high' ? 22 : 26;
    this.sunLight.shadow.camera.left = -halfFrust;
    this.sunLight.shadow.camera.right = halfFrust;
    this.sunLight.shadow.camera.top = halfFrust;
    this.sunLight.shadow.camera.bottom = -halfFrust;
    this.sunLight.shadow.bias = -0.00032;
    this.sunLight.shadow.normalBias = 0.018;
    this.sunLight.shadow.radius = 2.4;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // 3. Soft Creamy-Gold Rim Light (Party Animals tactile backlit silhouette separation!)
    this.rimLight = new THREE.DirectionalLight(0xfff1cc, 0.62);
    this.rimLight.position.set(-22, 13, 20);
    this.scene.add(this.rimLight);

    // 4. Crisp Morning Sky Side-Fill Light
    this.fillLight = new THREE.DirectionalLight(0x8ec4f0, 0.28);
    this.fillLight.position.set(-18, 15, -20);
    this.scene.add(this.fillLight);

    // Cinema Post-Processing Pipeline (High: 2x MSAA HDR + Bloom + Tilt-Shift + Filmic Grade | Med: Fast Bloom+Grade | Low: Direct ACES)
    this.postFx = createCinemaComposer(
      this.renderer,
      this.scene,
      this.cam1.cam,
      container.clientWidth || window.innerWidth,
      Math.max(1, container.clientHeight || window.innerHeight),
      this.isMobileEnv ? 0 : 2,
    );
    this.postFx.setQuality(this.graphicsQuality);

    this.particles = new ParticleSystem(this.scene, false, this.isMobileEnv);
    this.buildAtmosphereFX();

    // 3D Live Sunshower Rain Streak Group (toggled on during Sunshower Weather Event!)
    this.rainGroup = new THREE.Group();
    this.rainGroup.visible = false;
    const rainMat = new THREE.MeshBasicMaterial({ color: 0xbce6f5, transparent: true, opacity: 0.52 });
    const rainGeo = new THREE.BoxGeometry(0.035, 0.95, 0.035);
    for (let i = 0; i < 90; i++) {
      const drop = new THREE.Mesh(rainGeo, rainMat);
      drop.position.set((Math.random() - 0.5) * 34, Math.random() * 14, (Math.random() - 0.5) * 34);
      drop.rotation.z = 0.16;
      this.rainGroup.add(drop);
      this.rainDrops.push(drop);
    }
    this.scene.add(this.rainGroup);

    this.onlineClient = new OnlineClient({
      onRoomUpdate: (snap) => {
        if (snap.status === 'connected' && snap.phase === 'lobby') {
          let dirty = false;
          if (snap.themeId !== this.themeId) {
            this.loadTheme(snap.themeId);
            dirty = true;
          }
          if (snap.totalLaps !== this.totalLaps) {
            this.totalLaps = snap.totalLaps;
            dirty = true;
          }
          if (dirty && this.phase === 'select') this.setupGrid();
        }
        this.emitHud();
      },
      onRaceStart: (pkt) => {
        this.startOnlineRaceFromPacket(pkt);
      },
      onRemotePose: (pkt) => {
        this.applyRemotePose(pkt);
      },
      onHostBots: (bots) => {
        this.applyHostBots(bots);
      },
      onRemoteEvent: (pkt) => {
        this.applyRemoteEvent(pkt);
      },
      onBackToLobby: () => {
        this.onlinePlayersInRace = [];
        this.returnToSelect(false);
      },
    });

    this.loadCareerProfile();
    this.loadTheme(this.themeId);
    this.setupGrid();
    this.renderer.compile(this.scene, this.cam1.cam);
    this.bindEvents();
    this.clock.start();
    this.loop();

    // Auto-join friend's invite room if opened with ?room=XXXX!
    try {
      const inviteRoom = new URLSearchParams(window.location.search).get('room');
      if (inviteRoom && inviteRoom.trim().length >= 3) {
        this.joinOnlineRoom(inviteRoom.trim());
      }
    } catch {
      // ignore URL parsing errors
    }
  }

  private disposeObjectGeometries(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
        mesh.geometry.dispose();
      }
    });
  }

  private loadTheme(themeId: TrackThemeId, mutatorId: TrackMutatorId = 'normal', seed?: number): void {
    this.themeId = themeId;
    this.currentMutatorId = mutatorId;
    if (this.track) {
      this.scene.remove(this.track.root);
      // Free old track GPU vertex buffers cleanly to prevent mobile WebGL OOM white-screen crashes!
      this.disposeObjectGeometries(this.track.root);
    }
    this.track = buildRaceTrack(themeId, mutatorId, seed);
    this.scene.add(this.track.root);
    const meta = TRACK_THEMES[themeId];
    this.scene.background = new THREE.Color(meta.skyHex);
    // Biome-specific crystal-clear Ghibli atmospheric depth across ALL 7 maps (NO chalky gray haze!)
    const fogTint =
      themeId === 'village'
        ? new THREE.Color(0xc4e2f6)
        : themeId === 'seaside_harbor'
          ? new THREE.Color(0xa8dcf8)
          : themeId === 'snow_onsen'
            ? new THREE.Color(0xc8e4fc)
            : themeId === 'sakura_sky'
              ? new THREE.Color(0xd6e2fa)
              : themeId === 'akina_pass'
                ? new THREE.Color(0xb8cee2)
                : themeId === 'desert_canyon'
                  ? new THREE.Color(0xf4cc9e)
                  : new THREE.Color(0xf2d8b4); // autumn_farm crisp golden orchard air
    const fogCol = new THREE.Color(meta.skyHex).lerp(fogTint, themeId === 'seaside_harbor' || themeId === 'sakura_sky' ? 0.30 : 0.35);
    const fogDensity =
      themeId === 'seaside_harbor' || themeId === 'sakura_sky'
        ? 0.00078
        : themeId === 'village'
          ? 0.00086
          : themeId === 'snow_onsen'
            ? 0.00090
            : 0.00096;
    this.scene.fog = new THREE.FogExp2(fogCol.getHex(), fogDensity);

    // Studio Ghibli × Mario Kart 8 Calibrated Volumetric Sunlit Lighting across ALL 7 Biomes!
    if (themeId === 'autumn_farm' || themeId === 'desert_canyon') {
      this.warmTone = 0.82;
      this.sunLight.color.setHex(themeId === 'autumn_farm' ? 0xffe4ae : 0xffe0a4);
      this.sunLight.intensity = 2.66;
      this.sunOffset.set(25, 14.8, -14);
      this.hemiLight.color.setHex(0x82baf2);
      this.hemiLight.groundColor.setHex(themeId === 'autumn_farm' ? 0x745836 : 0x865636);
      this.hemiLight.intensity = 0.48;
      this.rimLight.color.setHex(0xffe8be);
      this.rimLight.intensity = 0.56;
      this.fillLight.color.setHex(0x7cb6e8);
      this.fillLight.intensity = 0.24;
    } else if (themeId === 'snow_onsen') {
      this.warmTone = 0.34;
      this.sunLight.color.setHex(0xfff2da);
      this.sunLight.intensity = 2.50;
      this.sunOffset.set(24, 15.6, -15);
      this.hemiLight.color.setHex(0x78bcf5);
      this.hemiLight.groundColor.setHex(0x587ca0);
      this.hemiLight.intensity = 0.50;
      this.rimLight.color.setHex(0xe8f7ff);
      this.rimLight.intensity = 0.56;
      this.fillLight.color.setHex(0x7cb8ec);
      this.fillLight.intensity = 0.25;
    } else if (themeId === 'seaside_harbor') {
      this.warmTone = 0.58;
      this.sunLight.color.setHex(0xffefc8);
      this.sunLight.intensity = 2.64;
      this.sunOffset.set(24, 15.4, -15);
      this.hemiLight.color.setHex(0x72c0f6);
      this.hemiLight.groundColor.setHex(0x32788e);
      this.hemiLight.intensity = 0.50;
      this.rimLight.color.setHex(0xfff4d4);
      this.rimLight.intensity = 0.56;
      this.fillLight.color.setHex(0x74bce8);
      this.fillLight.intensity = 0.25;
    } else if (themeId === 'akina_pass') {
      // Mount Haruna Scenic Mountain Pass — warm golden mountain sunlight + lucid cool-indigo cedar gorge shadows!
      this.warmTone = 0.54;
      this.sunLight.color.setHex(0xffdcb8);
      this.sunLight.intensity = 2.60;
      this.sunOffset.set(25, 14.6, -15);
      this.hemiLight.color.setHex(0x72a8de);
      this.hemiLight.groundColor.setHex(0x365442);
      this.hemiLight.intensity = 0.50;
      this.rimLight.color.setHex(0xffd6a4);
      this.rimLight.intensity = 0.62;
      this.fillLight.color.setHex(0x72a6dc);
      this.fillLight.intensity = 0.26;
    } else if (themeId === 'sakura_sky') {
      this.warmTone = 0.56;
      this.sunLight.color.setHex(0xffeed6);
      this.sunLight.intensity = 2.60;
      this.sunOffset.set(24, 15.8, -14);
      this.hemiLight.color.setHex(0x88c4f8);
      this.hemiLight.groundColor.setHex(0x8e6e90);
      this.hemiLight.intensity = 0.50;
      this.rimLight.color.setHex(0xffe0ee);
      this.rimLight.intensity = 0.58;
      this.fillLight.color.setHex(0x8cc2f4);
      this.fillLight.intensity = 0.24;
    } else {
      // Village Studio Ghibli × Untitled Goose Game Crystal-Clear Morning — warm honey sun vs lucid cerulean sky shadows!
      this.warmTone = 0.70;
      this.sunLight.color.setHex(0xfff0c6);
      this.sunLight.intensity = 2.58;
      this.sunOffset.set(24, 15.2, -14);
      this.hemiLight.color.setHex(0x76b8f5);
      this.hemiLight.groundColor.setHex(0x487044);
      this.hemiLight.intensity = 0.48;
      this.rimLight.color.setHex(0xfff1cc);
      this.rimLight.intensity = 0.56;
      this.fillLight.color.setHex(0x7cb8ee);
      this.fillLight.intensity = 0.24;
    }

    if (this.envRT) {
      this.envRT.dispose();
    }
    this.envRT = createStorybookEnvMap(this.renderer, meta.skyHex, meta.groundHex);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.72;
    this.updateAtmosphereTheme(themeId);
    this.cachedBestTimeSec = this.getSavedBestTime(this.themeId, this.totalLaps);
  }

  private buildAtmosphereFX(): void {
    // 1. Volumetric Diagonal Morning Sun God Rays (5 soft feathered additive shafts streaming near sun!)
    this.godRayGroup = new THREE.Group();
    const shaftGeo = new THREE.PlaneGeometry(7.5, 42);
    const rayOffsets: [number, number, number, number][] = [
      [16, 17, -14, 0.0],
      [25, 19, -22, 1.3],
      [8, 16, -24, 2.5],
      [31, 18, -8, 3.8],
      [18, 20, -32, 5.1],
    ];
    for (const [rx, ry, rz, phase] of rayOffsets) {
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: phase },
          uColor: { value: new THREE.Color(0xfff1c4) },
          uOpacity: { value: 0.11 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uPhase;
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          void main() {
            float xEdge = sin(vUv.x * 3.14159265);
            xEdge = pow(max(xEdge, 0.0), 2.2);
            float yFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
            float shimmer = 0.76 + 0.24 * sin(uTime * 0.65 + uPhase + vUv.x * 3.0);
            float a = xEdge * yFade * shimmer * uOpacity;
            gl_FragColor = vec4(uColor * a, a);
          }
        `,
      });
      const mesh = new THREE.Mesh(shaftGeo, mat);
      mesh.position.set(rx, ry, rz);
      mesh.rotation.set(0.28, -0.58, -0.42);
      this.godRayGroup.add(mesh);
      this.godRayMats.push(mat);
    }
    this.scene.add(this.godRayGroup);

    // 2. 140 Floating Golden Sun-Motes / Meadow Petals (1 single GPU draw call Points bokeh!)
    const count = this.isMobileEnv ? 72 : 140;
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = 0.6 + Math.random() * 11.5;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 44;
      seeds[i * 3] = Math.random() * 6.2831;
      seeds[i * 3 + 1] = 0.7 + Math.random() * 1.1;
      seeds[i * 3 + 2] = Math.random();
    }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    mGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

    this.sunMotesMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uColorA: { value: new THREE.Color(0xfff4bd) },
        uColorB: { value: new THREE.Color(0xffd4e5) },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        varying float vMix;
        void main() {
          vec3 p = position;
          float t = uTime * (0.45 + aSeed.y * 0.28) + aSeed.x;
          p.x += sin(t) * 1.4;
          p.y += cos(t * 0.72) * 0.85;
          p.z += cos(t * 0.85) * 1.4;
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          float dist = max(1.0, -mvPos.z);
          gl_PointSize = clamp((28.0 * aSeed.y * uPixelRatio) / dist, 2.5, 13.0);
          vAlpha = (0.35 + 0.55 * (sin(uTime * 1.8 + aSeed.x * 2.0) * 0.5 + 0.5)) * smoothstep(38.0, 8.0, dist);
          vMix = aSeed.z;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying float vAlpha;
        varying float vMix;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float glow = pow(1.0 - d, 2.1);
          vec3 c = mix(uColorA, uColorB, step(0.74, vMix));
          gl_FragColor = vec4(c, glow * vAlpha * 0.72);
        }
      `,
    });
    this.sunMotes = new THREE.Points(mGeo, this.sunMotesMat);
    this.sunMotes.frustumCulled = false;
    this.scene.add(this.sunMotes);
  }

  private updateAtmosphereTheme(themeId: TrackThemeId): void {
    if (!this.sunMotesMat) return;
    if (themeId === 'sakura_sky') {
      this.sunMotesMat.uniforms.uColorA.value.setHex(0xffc0d8);
      this.sunMotesMat.uniforms.uColorB.value.setHex(0xfff0f5);
      for (const m of this.godRayMats) { m.uniforms.uColor.value.setHex(0xffe6f0); m.uniforms.uOpacity.value = 0.11; }
    } else if (themeId === 'snow_onsen') {
      this.sunMotesMat.uniforms.uColorA.value.setHex(0xe8f8ff);
      this.sunMotesMat.uniforms.uColorB.value.setHex(0xffffff);
      for (const m of this.godRayMats) { m.uniforms.uColor.value.setHex(0xdcf2ff); m.uniforms.uOpacity.value = 0.09; }
    } else if (themeId === 'autumn_farm' || themeId === 'desert_canyon') {
      this.sunMotesMat.uniforms.uColorA.value.setHex(0xffd27a);
      this.sunMotesMat.uniforms.uColorB.value.setHex(0xff9b54);
      for (const m of this.godRayMats) { m.uniforms.uColor.value.setHex(0xffe0a4); m.uniforms.uOpacity.value = 0.12; }
    } else if (themeId === 'akina_pass') {
      this.sunMotesMat.uniforms.uColorA.value.setHex(0xffd28a);
      this.sunMotesMat.uniforms.uColorB.value.setHex(0xb8d8ff);
      for (const m of this.godRayMats) { m.uniforms.uColor.value.setHex(0xffd09c); m.uniforms.uOpacity.value = 0.08; }
    } else {
      // Village & Seaside Harbor: luminous sunlit golden pollen + soft white dandelion fluff!
      this.sunMotesMat.uniforms.uColorA.value.setHex(0xfff2b2);
      this.sunMotesMat.uniforms.uColorB.value.setHex(0xfffaf0);
      for (const m of this.godRayMats) { m.uniforms.uColor.value.setHex(0xfff0be); m.uniforms.uOpacity.value = 0.11; }
    }
  }

  public cycleGraphicsQuality(): void {
    const order: GraphicsQuality[] = ['high', 'medium', 'low'];
    const next = order[(order.indexOf(this.graphicsQuality) + 1) % order.length];
    this.userPinnedQuality = true;
    this.applyGraphicsQuality(next);
    const label = next === 'high' ? '✨ 高画质（柔影 + 移轴光晕 + 丁达尔光柱）' : next === 'medium' ? '⚡ 中画质（均衡柔影 + 轻光晕）' : '🚀 低画质（极速省电模式）';
    this.cb.onWhisper(`已切换至 ${label}`);
    this.emitHud();
  }

  private applyGraphicsQuality(q: GraphicsQuality): void {
    this.graphicsQuality = q;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const dprCap = q === 'high' ? (this.isMobileEnv ? 1.15 : 1.25) : q === 'medium' ? 1.05 : 0.95;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, dprCap));
    this.renderer.shadowMap.type = q === 'low' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

    const shadowRes = q === 'low' ? 512 : 1024;
    const halfFrust = q === 'high' ? 22 : 26;
    if (this.sunLight.shadow.mapSize.x !== shadowRes) {
      this.sunLight.shadow.mapSize.set(shadowRes, shadowRes);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    this.sunLight.shadow.camera.left = -halfFrust;
    this.sunLight.shadow.camera.right = halfFrust;
    this.sunLight.shadow.camera.top = halfFrust;
    this.sunLight.shadow.camera.bottom = -halfFrust;
    this.sunLight.shadow.camera.updateProjectionMatrix();

    this.postFx.setQuality(q);
    this.postFx.setSize(w, h);
    if (this.godRayGroup) this.godRayGroup.visible = q !== 'low';
    if (this.sunMotes) {
      this.sunMotes.visible = q !== 'low';
      this.sunMotesMat.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
    }
  }

  private updateSunShadowTarget(focusPos: THREE.Vector3): void {
    // Texel-snapped dynamic shadow frustum tracks the player so shadows stay razor-crisp everywhere on track!
    const snap = 0.25;
    const fx = Math.round(focusPos.x / snap) * snap;
    const fy = Math.round(focusPos.y / snap) * snap;
    const fz = Math.round(focusPos.z / snap) * snap;
    this.sunLight.target.position.set(fx, fy, fz);
    this.sunLight.position.set(fx + this.sunOffset.x, fy + this.sunOffset.y, fz + this.sunOffset.z);
    this.sunLight.target.updateMatrixWorld();
  }

  private getSavedBestTime(themeId: TrackThemeId, laps: number): number | null {
    try {
      const raw = localStorage.getItem(`${BEST_TIME_KEY}_${themeId}_${laps}`);
      return raw ? parseFloat(raw) : null;
    } catch {
      return null;
    }
  }

  // ==================== PUBLIC API FOR HUD ====================
  public setPlayerName(name: string): void {
    const clean = name.trim().slice(0, 12);
    if (!clean) return;
    this.playerName = clean;
    this.onlineClient.sendProfile({ name: this.playerName, species: this.selectedSpecies, hat: this.selectedHat });
    this.emitHud();
  }

  public createOnlineRoom(): void {
    audio.unlock();
    const code = generateRoomCode();
    this.playerCount = 1;
    this.onlineClient.joinRoom(code, { name: this.playerName, species: this.selectedSpecies, hat: this.selectedHat });
    audio.playPickup();
    this.cb.onWhisper(`🌐 正在创建联机房间【${code}】… 好友输入房间号或点链接即可加入！`);
    this.emitHud();
  }

  public joinOnlineRoom(code: string): void {
    audio.unlock();
    const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (clean.length < 2) {
      this.cb.onWhisper('⚠️ 请输入至少 2 位房间号（例如 G808）');
      return;
    }
    this.playerCount = 1;
    this.onlineClient.joinRoom(clean, { name: this.playerName, species: this.selectedSpecies, hat: this.selectedHat });
    audio.playPickup();
    this.cb.onWhisper(`🌐 正在加入联机房间【${clean}】…`);
    this.emitHud();
  }

  public leaveOnlineRoom(): void {
    this.onlineClient.disconnect();
    this.onlinePlayersInRace = [];
    this.cb.onWhisper('🔌 已离开在线联机房间，切回单机模式');
    if (this.phase !== 'select') this.returnToSelect(false);
    else this.emitHud();
  }

  public selectTheme(themeId: TrackThemeId): void {
    audio.unlock();
    const snap = this.onlineClient.getSnapshot();
    if (snap.status === 'connected' && !snap.isHost) {
      this.cb.onWhisper('👑 只有房主可以切换赛道哦！');
      return;
    }
    this.loadTheme(themeId);
    this.setupGrid();
    if (snap.status === 'connected' && snap.isHost) {
      this.onlineClient.sendRoomConfig(themeId, this.totalLaps);
    }
    audio.playPickup();
    this.emitHud();
  }

  public setPlayerCount(count: 1 | 2): void {
    audio.unlock();
    if (count === 2 && this.onlineClient.isConnected()) {
      this.onlineClient.disconnect();
      this.onlinePlayersInRace = [];
    }
    this.playerCount = count;
    if (count === 2 && this.p2Species === this.selectedSpecies) {
      this.p2Species = ANIMAL_SPECS.find((a) => a.id !== this.selectedSpecies)!.id;
    }
    this.setupGrid();
    audio.playPickup();
    this.emitHud();
  }

  public selectAnimal(species: AnimalSpecies, slot: 1 | 2 = 1): void {
    audio.unlock();
    if (slot === 1) {
      this.selectedSpecies = species;
      if (this.playerCount === 2 && this.p2Species === species) {
        this.p2Species = ANIMAL_SPECS.find((a) => a.id !== species)!.id;
      }
      if (this.onlineClient.isConnected()) {
        this.onlineClient.sendProfile({ name: this.playerName, species: this.selectedSpecies, hat: this.selectedHat });
      }
    } else {
      if (species === this.selectedSpecies) return;
      this.p2Species = species;
    }
    audio.playAnimalVoice(species);
    this.setupGrid();
    const r = this.getPlayer(slot);
    if (r) {
      r.vy = 5.4;
      r.honkAnim = 0.35;
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'sparkles', 8);
    }
    this.emitHud();
  }

  private loadCareerProfile(): void {
    try {
      const raw = localStorage.getItem('goose_dash_career_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CareerProfile>;
        this.career = {
          races: Number(parsed.races) || 0,
          wins: Number(parsed.wins) || 0,
          knockFlies: Number(parsed.knockFlies) || 0,
          apples: Number(parsed.apples) || 0,
          drifts: Number(parsed.drifts) || 0,
        };
      }
      const savedTrail = localStorage.getItem('goose_dash_trail_v1') as BoostTrailId | null;
      if (savedTrail && BOOST_TRAILS.some((t) => t.id === savedTrail) && this.getUnlockedTrails().includes(savedTrail)) {
        this.selectedTrail = savedTrail;
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveCareerProfile(): void {
    try {
      localStorage.setItem('goose_dash_career_v1', JSON.stringify(this.career));
    } catch {
      // ignore
    }
  }

  private getUnlockedHats(): CosmeticHatId[] {
    const list: CosmeticHatId[] = ['none', 'crown', 'shades', 'mushroom', 'ribbon'];
    if (this.career.races >= 1) list.push('halo');
    if (this.career.knockFlies >= 3) list.push('viking');
    if (this.career.wins >= 1 || this.cupTrophies >= 1) list.push('trophy_hat');
    return list;
  }

  private getUnlockedTrails(): BoostTrailId[] {
    const list: BoostTrailId[] = ['classic'];
    if (this.career.races >= 1) list.push('rainbow');
    if (this.career.apples >= 12) list.push('sakura');
    if (this.career.drifts >= 3) list.push('lightning');
    if (this.career.wins >= 1 || this.cupTrophies >= 1) list.push('gold_star');
    return list;
  }

  private applyBoostTrailColors(rig: RacerRig, trailId: BoostTrailId): void {
    const meta = BOOST_TRAILS.find((t) => t.id === trailId) ?? BOOST_TRAILS[0];
    let idx = 0;
    rig.boostTrail.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.material && 'color' in m.material) {
        const hex = meta.colors[idx % meta.colors.length];
        (m.material as THREE.MeshBasicMaterial).color.setHex(hex);
        idx++;
      }
    });
  }

  public selectTrail(trailId: BoostTrailId): void {
    audio.unlock();
    if (!this.getUnlockedTrails().includes(trailId)) {
      const meta = BOOST_TRAILS.find((t) => t.id === trailId);
      this.cb.onWhisper(`🔒 【${meta?.name ?? trailId}】尚未解锁：${meta?.unlockHint ?? '继续比赛解锁'}`);
      return;
    }
    this.selectedTrail = trailId;
    try {
      localStorage.setItem('goose_dash_trail_v1', trailId);
    } catch {
      // ignore
    }
    audio.playPickup();
    const p1 = this.getPlayer(1);
    if (p1) {
      this.applyBoostTrailColors(p1.rig, trailId);
      p1.boostTimer = Math.max(p1.boostTimer, 0.75);
      p1.vy = 3.8;
      this.particles.emitBurst(p1.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 'sparkles', 10);
    }
    this.emitHud();
  }

  public triggerEmote(emoteId: EmoteId): void {
    audio.unlock();
    const p1 = this.getPlayer(1);
    if (!p1) return;
    const meta = EMOTE_LIST.find((e) => e.id === emoteId) ?? EMOTE_LIST[0];
    this.setThought(p1, `${meta.emoji} ${meta.label}`, meta.bubbleBg, 2.2);
    p1.honkAnim = 0.45;
    p1.jiggleVelZ += 9.5;
    p1.jiggleVelX += (Math.random() < 0.5 ? -1 : 1) * 7.0;
    if (p1.yOffset <= 0.05) {
      p1.vy = Math.max(p1.vy, 4.4);
      p1.squashY = 1.24;
    }
    audio.playEmoteChirp(meta.id);
    this.particles.emitBurst(p1.pos.clone().add(new THREE.Vector3(0, 1.25, 0)), 'sparkles', 6);
    if (this.onlineClient.isConnected()) {
      this.onlineClient.sendEvent({ kind: 'emote', emoteId: meta.id });
    }
  }

  public selectHat(hatId: CosmeticHatId): void {
    audio.unlock();
    if (!this.getUnlockedHats().includes(hatId)) {
      const meta = COSMETIC_HATS.find((h) => h.id === hatId);
      this.cb.onWhisper(`🔒 【${meta?.name ?? hatId}】尚未解锁：${meta?.unlockHint ?? '继续比赛解锁'}`);
      return;
    }
    this.selectedHat = hatId;
    if (this.onlineClient.isConnected()) {
      this.onlineClient.sendProfile({ name: this.playerName, species: this.selectedSpecies, hat: this.selectedHat });
    }
    audio.playPickup();
    const p1 = this.getPlayer(1);
    if (p1) {
      p1.rig.cosmeticMount.clear();
      p1.rig.cosmeticMount.add(createCosmeticHatMesh(hatId));
      p1.vy = 4.2;
      this.particles.emitBurst(p1.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'sparkles', 8);
    }
    this.emitHud();
  }

  public setTotalLaps(laps: number): void {
    const snap = this.onlineClient.getSnapshot();
    if (snap.status === 'connected' && !snap.isHost) {
      this.cb.onWhisper('👑 只有房主可以修改圈数哦！');
      return;
    }
    this.totalLaps = laps;
    this.cachedBestTimeSec = this.getSavedBestTime(this.themeId, this.totalLaps);
    if (snap.status === 'connected' && snap.isHost) {
      this.onlineClient.sendRoomConfig(this.themeId, this.totalLaps);
    }
    this.emitHud();
  }

  public startRace(): void {
    audio.unlock();
    const snap = this.onlineClient.getSnapshot();
    if (snap.status === 'connected') {
      if (!snap.isHost) {
        this.cb.onWhisper('👑 等待房主发车开赛！你可以先换好最强的动物和帽子！');
        return;
      }
      this.cupActive = false;
      const rolledMutator = TRACK_MUTATORS[Math.floor(Math.random() * TRACK_MUTATORS.length)];
      const seed = Math.floor(Math.random() * 1_000_000) + 1;
      this.onlineClient.sendStartRace(seed, rolledMutator.id, this.themeId, this.totalLaps);
      return;
    }
    this.cupActive = false;
    this.cupTracks = [];
    this.cupRoundIdx = 0;
    this.cupScores.clear();
    const rolledMutator = TRACK_MUTATORS[Math.floor(Math.random() * TRACK_MUTATORS.length)];
    const seed = Math.floor(Math.random() * 1_000_000) + 1;
    this.onlinePlayersInRace = [];
    this.beginRaceInternal(this.themeId, this.totalLaps, rolledMutator.id, seed);
  }

  /** Launches a 3-Track Grand Prix Cup Championship starting from the currently selected track! */
  public startGrandPrixCup(): void {
    audio.unlock();
    if (this.onlineClient.isConnected()) {
      this.onlineClient.disconnect();
      this.onlinePlayersInRace = [];
    }
    this.playerCount = 1;
    const allOrder: TrackThemeId[] = [
      'village',
      'autumn_farm',
      'akina_pass',
      'snow_onsen',
      'seaside_harbor',
      'desert_canyon',
      'sakura_sky',
    ];
    const startIdx = Math.max(0, allOrder.indexOf(this.themeId));
    this.cupTracks = [
      allOrder[startIdx],
      allOrder[(startIdx + 1) % allOrder.length],
      allOrder[(startIdx + 2) % allOrder.length],
    ];
    this.cupActive = true;
    this.cupRoundIdx = 0;
    this.cupScores.clear();
    this.loadCupTrophies();
    const rolledMutator = TRACK_MUTATORS[Math.floor(Math.random() * TRACK_MUTATORS.length)];
    const seed = Math.floor(Math.random() * 1_000_000) + 1;
    this.onlinePlayersInRace = [];
    this.beginRaceInternal(this.cupTracks[0], this.totalLaps, rolledMutator.id, seed);
    this.cb.onWhisper(`🏆 乡间大奖赛三连杯开跑！第 1/3 站：${TRACK_THEMES[this.cupTracks[0]].name}`);
  }

  /** Advances to the next circuit in an active 3-Race Grand Prix Cup! */
  public advanceCupRace(): void {
    if (!this.cupActive || this.cupRoundIdx >= this.cupTracks.length - 1) {
      this.startGrandPrixCup();
      return;
    }
    this.cupRoundIdx++;
    const nextTheme = this.cupTracks[this.cupRoundIdx];
    this.themeId = nextTheme;
    const rolledMutator = TRACK_MUTATORS[Math.floor(Math.random() * TRACK_MUTATORS.length)];
    const seed = Math.floor(Math.random() * 1_000_000) + 1;
    this.onlinePlayersInRace = [];
    this.beginRaceInternal(nextTheme, this.totalLaps, rolledMutator.id, seed);
    this.cb.onWhisper(`🏆 大奖赛第 ${this.cupRoundIdx + 1}/3 站：${TRACK_THEMES[nextTheme].name}！`);
  }

  private startOnlineRaceFromPacket(pkt: OnlineStartPacket): void {
    this.playerCount = 1;
    this.onlinePlayersInRace = pkt.players;
    this.beginRaceInternal(pkt.themeId, pkt.totalLaps, pkt.mutatorId, pkt.seed);
  }

  private beginRaceInternal(
    themeId: TrackThemeId,
    totalLaps: number,
    mutatorId: TrackMutatorId,
    seed: number,
  ): void {
    this.clearTouchInputs();
    this.totalLaps = totalLaps;
    const rolledMutator = TRACK_MUTATORS.find((m) => m.id === mutatorId) ?? TRACK_MUTATORS[0];
    this.loadTheme(themeId, rolledMutator.id, seed);
    this.setupGrid(seed);
    // Pre-compile all world & animal GPU shaders during countdown start so first corner never stutters!
    this.renderer.compile(this.scene, this.cam1.cam);
    this.phase = 'countdown';
    this.countdownTimer = 3.2;
    this.lastCountdownShown = 4;
    this.startRevCharge = 0;
    this.clearWinnerPodium();
    this.setupGhostReplay(themeId, totalLaps);
    this.raceTime = 0;
    this.playerBoostCount = 0;
    this.playerTrickCount = 0;
    this.playerFeverCount = 0;
    this.eventStage = 0;
    this.activeEventLabel = `${rolledMutator.emoji} ${rolledMutator.name}`;
    this.windBoostActive = rolledMutator.id === 'wind_storm';
    this.sunshowerActive = false;
    this.duckFloodTimer = 0;
    this.flamingoLowGravTimer = 0;
    this.rainGroup.visible = false;
    this.track.windmillTurbo = rolledMutator.id === 'wind_storm';
    this.track.tractor.active = false;
    this.candidMoment = null;
    this.candidCooldown = 0;
    this.pendingCandidCaption = null;
    this.candidCaptionSaved = null;
    const pick = BOUNTY_POOL[seed % BOUNTY_POOL.length];
    this.bounty = { ...pick, progress: 0, done: false };
    this.setArchLanterns(0);
    const onlineTag = this.onlinePlayersInRace.length > 1 ? `🌐 ${this.onlinePlayersInRace.length}人联机开赛！` : '';
    this.cb.onWhisper(`${onlineTag}${rolledMutator.emoji} 本局奇遇【${rolledMutator.name}】：${rolledMutator.desc}`);
    this.emitHud();
  }

  public returnToSelect(broadcastOnline = true): void {
    this.clearWinnerPodium();
    this.clearGhostReplay();
    this.cupActive = false;
    this.loadCupTrophies();
    const snap = this.onlineClient.getSnapshot();
    if (broadcastOnline && snap.status === 'connected' && snap.isHost) {
      this.onlineClient.sendBackLobby();
    }
    this.phase = 'select';
    this.onlinePlayersInRace = [];
    this.clearTouchInputs();
    this.sunshowerActive = false;
    this.duckFloodTimer = 0;
    this.flamingoLowGravTimer = 0;
    this.rainGroup.visible = false;
    this.track.tractor.active = false;
    this.setupGrid();
    this.setArchLanterns(0);
    this.emitHud();
  }

  // ==================== MULTI-TOUCH MOBILE GAMEPAD API ====================
  public setTouchSteer(val: number): void {
    this.touchSteer = THREE.MathUtils.clamp(val, -1, 1);
  }

  public setTouchThrottle(val: number): void {
    this.touchThrottle = THREE.MathUtils.clamp(val, -1, 1);
  }

  public setTouchSprint(held: boolean): void {
    if (held) audio.unlock();
    const wasHeld = this.touchSprint;
    this.touchSprint = held;
    // Tap-to-Slap Sprint: tapping the button triggers an instant boost burst (no need to hold)!
    if (held && !wasHeld && this.phase === 'racing') {
      const p1 = this.getPlayer(1);
      if (p1) this.triggerAnimalSlap(p1);
    }
  }

  /**
   * Escalating Tap-to-Slap Sprint (`拍打启动冲刺，冲刺期间连续扣耐力，跑得越快扣得越快`)!
   * Slapping does NOT deduct an instant chunk of stamina; instead it puts the animal into sprint
   * (climbing gears x1 → x6), and stamina continuously drains during sprint scaled by actual speed!
   */
  public triggerAnimalSlap(r: RacerState): void {
    if (r.finished || r.bubbleTimer > 0 || r.spinTimer > 0 || r.ridingTarget || r.diveTimer > 0) return;
    if (r.zenSilenceTimer > 0) {
      if (r.playerSlot > 0) this.cb.onWhisper('⚠️ 佛系沉默中：暂时无法拍打冲刺！');
      return;
    }
    if (r.frostLockTimer > 0) {
      if (r.playerSlot > 0) this.cb.onWhisper('⚠️ 体力被北极熊冻住：解冻前无法冲刺！');
      return;
    }
    if (r.pantTimer > 0) {
      if (r.playerSlot > 0) audio.playPantBreath();
      return;
    }
    if (r.stamina < 2.0 && r.skillActiveTimer <= 0 && r.feverTimer <= 0 && r.chiliTimer <= 0) {
      r.pantTimer = 1.15;
      r.spurTimer = 0;
      r.slapCombo = 0;
      r.slapComboTimer = 0;
      if (r.playerSlot > 0) audio.playPantBreath();
      return;
    }
    const nextCombo = r.slapComboTimer > 0 ? Math.min(6, r.slapCombo + 1) : 1;
    r.slapCombo = nextCombo;
    r.slapComboTimer = 3.0;
    // Generous, tactile sprint duration: 2.4s per slap, smoothly extending up to 3.4s on chained slaps!
    r.spurTimer = Math.min(3.4, Math.max(r.spurTimer + 0.55, 2.4));
    r.spurRegenDelay = Math.max(r.spurRegenDelay, r.spurTimer + 0.25);

    const comboBonus = 2.6 + r.slapCombo * 2.35; // x1: +4.95 -> x6: +16.7 m/s supersonic!!
    const spurCap = r.spec.topSpeed + this.track.theme.speedBonus + comboBonus;
    r.speed = Math.min(spurCap + 2.4, Math.max(r.speed + 2.8 + r.slapCombo * 0.95, r.spec.topSpeed + comboBonus * 0.72));
    r.squashY = Math.min(1.36, 1.18 + r.slapCombo * 0.03);
    const pKind = r.slapCombo >= 5 ? 'fire' : r.slapCombo >= 3 ? 'sparkles' : 'cream';
    this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.45, 0)), pKind, 5 + r.slapCombo * 2);
    if (r.playerSlot > 0) {
      audio.playAnimalSlap(r.slapCombo);
      const badge = r.slapCombo >= 6 ? '⚡x6' : r.slapCombo >= 4 ? `🔥x${r.slapCombo}` : `👋x${r.slapCombo}`;
      this.setThought(r, badge, r.slapCombo >= 5 ? '#fee2e2' : '#fef3c7', 0.65);
      if (r.slapCombo === 6) this.screenShake = Math.max(this.screenShake, 0.1);
    }
  }

  public setTouchCarve(held: boolean): void {
    if (held) audio.unlock();
    const wasHeld = this.touchCarve;
    this.touchCarve = held;
    if (held && !wasHeld && this.phase === 'racing') {
      this.handleDiveOrCarvePress(1);
    }
  }

  public setTouchJump(held: boolean): void {
    if (held) audio.unlock();
    const wasHeld = this.touchJump;
    this.touchJump = held;
    if (held && !wasHeld && this.phase === 'racing') {
      const p1 = this.getPlayer(1);
      if (p1) this.triggerJumpFor(p1);
    }
  }

  public clearTouchInputs(): void {
    this.touchSteer = 0;
    this.touchThrottle = 0;
    this.touchSprint = false;
    this.touchCarve = false;
    this.touchJump = false;
  }

  public toggleCameraMode(): void {
    this.camMode = this.camMode === 'close' ? 'wide' : 'close';
    this.emitHud();
  }

  public toggleAutoRun(): void {
    this.autoRun = !this.autoRun;
    this.emitHud();
  }

  public usePlayerItem(slot: 1 | 2 = 1): void {
    if (this.phase !== 'racing') return;
    const p = this.getPlayer(slot);
    if (!p || !p.heldItem) return;
    if (p.zenSilenceTimer > 0) {
      if (slot === 1) this.cb.onWhisper('⚠️ 佛系沉默生效中，暂时禁止使用道具！');
      return;
    }
    this.activateItem(p);
  }

  public usePlayerSkill(slot: 1 | 2 = 1): void {
    if (this.phase !== 'racing') return;
    const p = this.getPlayer(slot);
    if (!p) return;
    if (p.skillCd > 0) return;
    this.activateAnimalSkill(p);
  }

  public usePlayerDive(slot: 1 | 2 = 1): void {
    if (this.phase !== 'racing') return;
    const p = this.getPlayer(slot);
    if (!p) return;
    this.triggerBellyDive(p);
  }

  private handleDiveOrCarvePress(slot: 1 | 2): void {
    const p = this.getPlayer(slot);
    if (!p) return;
    const allowArrows = this.playerCount === 1 && slot === 1;
    const leftHeld =
      slot === 1
        ? this.keys.has('KeyA') || (allowArrows && this.keys.has('ArrowLeft'))
        : this.keys.has('ArrowLeft');
    const rightHeld =
      slot === 1
        ? this.keys.has('KeyD') || (allowArrows && this.keys.has('ArrowRight'))
        : this.keys.has('ArrowRight');
    const isSteering = leftHeld !== rightHeld || (slot === 1 && Math.abs(this.touchSteer) > 0.22);
    // Turning on ground at speed -> hold F/I enters Species Corner Carving (no accidental belly flop!)
    if (isSteering && p.yOffset <= 0.16 && p.speed > 5.8 && p.spinTimer <= 0 && p.bubbleTimer <= 0) {
      p.squashY = 0.86;
      if (p.spec.id === 'goose') audio.playWingFlap();
      else audio.playPickup();
      return;
    }
    // Straightaway or mid-air -> classic Belly Dive!
    this.triggerBellyDive(p, false);
  }

  private triggerBellyDive(r: RacerState, cornerMode = false): void {
    if (r.diveTimer > 0 || r.diveCd > 0 || r.bubbleTimer > 0 || r.spinTimer > 0 || r.ridingTarget || r.pantTimer > 0) return;
    if (r.stamina <= 1) {
      if (r.playerSlot > 0) {
        audio.playPantBreath();
      }
      return;
    }
    const isSlip = this.track.theme.slippery || this.sunshowerActive || r.mudTimer > 0 || r.spec.slideMaster;
    const isSlidePro = r.spec.slideMaster || r.spec.id === 'corgi';
    r.diveSlippery = isSlip;
    r.diveCornerMode = cornerMode;
    r.diveTimer = (r.spec.slideMaster ? 1.15 : isSlidePro ? 0.84 : 0.68) + (isSlip ? 0.34 : 0);
    r.diveCd = r.diveMaxCd;
    r.wasDiving = true;
    r.sprinting = false;
    r.stamina = Math.max(0, r.stamina - (r.spec.slideMaster ? 7 : 12));
    if (r.stamina <= 0) {
      r.pantTimer = 1.45;
    }
    r.squashY = 0.78;
    // Realistic momentum dive: uses EXISTING speed (ZERO fake flat-ground rocket boost!)
    // Only gives a gentle forward pounce from near-standstill so diving never feels stuck.
    if (r.yOffset <= 0.1) r.vy = Math.max(r.vy, cornerMode ? 2.2 : 3.2);
    else r.vy = Math.max(r.vy, 1.4);
    if (r.speed < 7.5) r.speed = Math.min(7.5, r.speed + 2.4);
    this.particles.emitBurst(
      r.pos.clone().add(new THREE.Vector3(0, r.yOffset + 0.2, 0)),
      isSlip ? 'splash' : 'crumbs',
      8,
    );
    if (r.playerSlot > 0) {
      audio.playBellyDive(isSlip);
      if (isSlip) {
        this.setThought(r, '🐧', '#e0f2fe', 1.1);
      }
    }
  }

  public triggerPlayerTaunt(slot: 1 | 2 = 1): void {
    if (this.phase !== 'racing' && this.phase !== 'countdown') return;
    const p = this.getPlayer(slot);
    if (!p || p.honkCd > 0) return;
    this.doAnimalTaunt(p, false);
  }

  // ==================== GRID SETUP ====================
  private setupGrid(seed?: number): void {
    for (const r of this.racers) {
      this.scene.remove(r.rig.root);
      this.disposeObjectGeometries(r.rig.root);
    }
    for (const b of this.bananas) this.scene.remove(b.mesh);
    for (const pk of this.pumpkins) this.scene.remove(pk.mesh);
    for (const bb of this.bubbles) this.scene.remove(bb.mesh);
    for (const bs of this.bees) this.scene.remove(bs.mesh);
    for (const ct of this.charmTraps) this.scene.remove(ct.mesh);
    for (const tn of this.tornadoes) this.scene.remove(tn.mesh);
    for (const da of this.droppedApples) this.scene.remove(da.mesh);
    for (const tg of this.activeTongues) this.scene.remove(tg.mesh);
    for (const fx of this.fxEffects) this.scene.remove(fx.mesh);
    this.racers = [];
    this.bananas = [];
    this.pumpkins = [];
    this.bubbles = [];
    this.bees = [];
    this.charmTraps = [];
    this.tornadoes = [];
    this.droppedApples = [];
    this.activeTongues = [];
    this.fxEffects = [];

    this.finalLapTriggered = false;
    this.raceKnockFlies = 0;
    this.raceDrifts = 0;
    this.raceApples = 0;
    this.track.setFinalLapOverdrive(false);
    for (const box of this.track.itemBoxes) {
      box.respawnTimer = 0;
      box.mesh.visible = true;
    }
    for (const ap of this.track.apples) {
      ap.respawnTimer = 0;
      ap.mesh.visible = true;
    }
    for (const lt of this.track.lootSpawns) {
      lt.respawnTimer = 0;
      lt.mesh.visible = true;
    }
    for (const sg of this.track.smashGates) {
      sg.brokenTimer = 0;
      for (const c of sg.crates) {
        c.mesh.visible = true;
        c.mesh.position.copy(c.homePos);
        c.mesh.rotation.set(0, c.homeRotY, 0);
        c.mesh.scale.setScalar(1);
      }
    }

    // Deterministic seeded shuffle when racing online so AI slots match cleanly across peers!
    let sRand = (seed ?? Math.floor(Math.random() * 1_000_000) + 1) >>> 0;
    const gridRand = () => {
      sRand = (sRand + 0x6d2b79f5) | 0;
      let t = Math.imul(sRand ^ (sRand >>> 15), 1 | sRand);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    interface GridEntry {
      spec: AnimalSpec;
      slot: 0 | 1 | 2;
      displayName: string;
      hat: CosmeticHatId;
      remotePeerId: string | null;
    }
    const ordered: GridEntry[] = [];
    const onlineSnap = this.onlineClient.getSnapshot();
    const useOnlineRoster = this.onlinePlayersInRace.length > 0 && onlineSnap.status === 'connected';

    if (useOnlineRoster) {
      const takenIds = new Set<AnimalSpecies>();
      for (const op of this.onlinePlayersInRace) {
        const sp = ANIMAL_SPECS.find((s) => s.id === op.species) ?? ANIMAL_SPECS[0];
        takenIds.add(sp.id);
        const isSelf = op.id === onlineSnap.myPeerId;
        ordered.push({
          spec: sp,
          slot: isSelf ? 1 : 0,
          displayName: op.name || sp.name,
          hat: op.hat || 'none',
          remotePeerId: isSelf ? null : op.id,
        });
      }
      const pool = ANIMAL_SPECS.filter((s) => !takenIds.has(s.id)).sort(() => gridRand() - 0.5);
      while (ordered.length < 8 && pool.length > 0) {
        const sp = pool.shift()!;
        ordered.push({ spec: sp, slot: 0, displayName: sp.name, hat: 'none', remotePeerId: null });
      }
    } else {
      const p1Spec = ANIMAL_SPECS.find((s) => s.id === this.selectedSpecies) ?? ANIMAL_SPECS[0];
      const p2Spec = this.playerCount === 2 ? ANIMAL_SPECS.find((s) => s.id === this.p2Species) ?? ANIMAL_SPECS[1] : null;
      const pool = ANIMAL_SPECS.filter((s) => s.id !== p1Spec.id && (!p2Spec || s.id !== p2Spec.id));
      const shuffled = [...pool].sort(() => gridRand() - 0.5);
      const aiPicks: AnimalSpec[] = [];
      // Pick 2 from each archetype first so every 8-racer match has balanced power/air_water/agile rivals!
      for (let round = 0; round < 2; round++) {
        for (const cat of ['power', 'air_water', 'agile'] as const) {
          const pick = shuffled.find((a) => a.category === cat && !aiPicks.includes(a));
          if (pick) aiPicks.push(pick);
        }
      }
      for (const a of shuffled) {
        if (aiPicks.length >= 7) break;
        if (!aiPicks.includes(a)) aiPicks.push(a);
      }
      const p1Name = onlineSnap.status === 'connected' ? this.playerName : p1Spec.name;
      if (p2Spec !== null) {
        ordered.push(
          { spec: p1Spec, slot: 1, displayName: p1Spec.name, hat: this.selectedHat, remotePeerId: null },
          { spec: p2Spec, slot: 2, displayName: p2Spec.name, hat: 'none', remotePeerId: null },
          { spec: aiPicks[0], slot: 0, displayName: aiPicks[0].name, hat: 'none', remotePeerId: null },
          { spec: aiPicks[1], slot: 0, displayName: aiPicks[1].name, hat: 'none', remotePeerId: null },
          { spec: aiPicks[2], slot: 0, displayName: aiPicks[2].name, hat: 'none', remotePeerId: null },
          { spec: aiPicks[3], slot: 0, displayName: aiPicks[3].name, hat: 'none', remotePeerId: null },
          { spec: aiPicks[4], slot: 0, displayName: aiPicks[4].name, hat: 'none', remotePeerId: null },
          { spec: aiPicks[5], slot: 0, displayName: aiPicks[5].name, hat: 'none', remotePeerId: null },
        );
      } else {
        ordered.push(
          { spec: aiPicks[0], slot: 0, displayName: aiPicks[0].name, hat: 'none', remotePeerId: null },
          { spec: aiPicks[1], slot: 0, displayName: aiPicks[1].name, hat: 'none', remotePeerId: null },
          { spec: p1Spec, slot: 1, displayName: p1Name, hat: this.selectedHat, remotePeerId: null },
          { spec: aiPicks[2], slot: 0, displayName: aiPicks[2].name, hat: 'none', remotePeerId: null },
          { spec: aiPicks[3], slot: 0, displayName: aiPicks[3].name, hat: 'none', remotePeerId: null },
          { spec: aiPicks[4], slot: 0, displayName: aiPicks[4].name, hat: 'none', remotePeerId: null },
          { spec: aiPicks[5], slot: 0, displayName: aiPicks[5].name, hat: 'none', remotePeerId: null },
          { spec: aiPicks[6], slot: 0, displayName: aiPicks[6].name, hat: 'none', remotePeerId: null },
        );
      }
    }

    const gridSlots: [number, number][] =
      this.playerCount === 2 && !useOnlineRoster
        ? [
            [-3.8, -2.0],
            [-3.8, 2.0],
            [-7.4, -3.2],
            [-7.4, 0.0],
            [-7.4, 3.2],
            [-11.0, -3.2],
            [-11.0, 0.0],
            [-11.0, 3.2],
          ]
        : [
            [-7.2, -3.5],
            [-7.2, 3.5],
            [-3.8, 0.0],
            [-10.6, -2.2],
            [-10.6, 2.2],
            [-14.0, -3.6],
            [-14.0, 0.0],
            [-14.0, 3.6],
          ];

    ordered.forEach(({ spec, slot, displayName, hat, remotePeerId }, idx) => {
      const [sOff, lat] = gridSlots[idx % gridSlots.length];
      const startS = (this.track.totalLength + sOff) % this.track.totalLength;
      const f = this.track.sampleAt(startS);
      const pos = f.point.clone().addScaledVector(f.right, lat);
      const yaw = Math.atan2(f.tangent.x, f.tangent.z);
      const rig = createRacerAnimal(spec.id);
      if (hat !== 'none') {
        rig.cosmeticMount.add(createCosmeticHatMesh(hat));
      }
      if (remotePeerId) {
        const np = createNameplateSprite(`🌐 ${displayName}`, spec.dotColor);
        np.position.set(0, spec.bodyHeight + 1.12, 0);
        rig.root.add(np);
      }
      rig.root.position.copy(pos);
      rig.root.rotation.y = yaw;
      // Disable per-submesh frustum culling on racer rigs so giant-scaled (1.48x–1.85x) animals NEVER vanish near viewport edges!
      rig.root.traverse((obj) => {
        obj.frustumCulled = false;
      });
      this.scene.add(rig.root);

      this.racers.push({
        spec,
        displayName,
        playerSlot: slot,
        remotePeerId,
        netTargetPos: remotePeerId || (useOnlineRoster && !onlineSnap.isHost && slot === 0) ? pos.clone() : null,
        netTargetYaw: yaw,
        netTargetYOff: 0,
        netVelX: 0,
        netVelZ: 0,
        netLastRx: 0,
        rig,
        pos,
        yOffset: 0,
        vy: 0,
        yaw,
        steerSmooth: 0,
        speed: 0,
        lateralVel: 0,
        jumpBufferTimer: 0,
        coyoteTimer: 0.13,
        squashY: 1,
        squashVel: 0,
        visualScale: 1,
        slopePitch: 0,
        prevAirborne: false,
        trackS: startS,
        lastTrackS: startS,
        lap: 1,
        totalProgress: sOff,
        finished: false,
        finishTime: null,
        heldItem: null,
        stolenLoot: null,
        ridingTarget: null,
        rideTimer: 0,
        rideImmunity: 0,
        stamina: spec.maxStamina,
        staminaHealFlash: 0,
        pantTimer: 0,
        sprinting: false,
        spurTimer: 0,
        spurRegenDelay: 0,
        slapCombo: 0,
        slapComboTimer: 0,
        tinyTimer: 0,
        gateCd: 0,
        whoopeeCd: 0,
        gliding: false,
        flapSfxTimer: 0,
        doubleJumpReady: spec.canDoubleJump,
        skillCd: 0,
        skillActiveTimer: 0,
        skillPulseTimer: 0,
        aiSkillDelay: 4.5 + idx * 2.1,
        apples: 0,
        feverTimer: 0,
        bubbleTimer: 0,
        airborneFromRamp: false,
        trickReady: false,
        trickQueued: false,
        diveTimer: 0,
        diveCd: 0,
        diveMaxCd: spec.slideMaster ? 1.25 : spec.id === 'corgi' ? 1.55 : 2.3,
        diveSlippery: false,
        diveCornerMode: false,
        wasDiving: false,
        carving: 0,
        carveCharge: 0,
        carveTier: 0,
        carveSfxTimer: 0,
        stepSfxTimer: 0,
        ringPassCd: 0,
        wallThudCd: 0,
        turnHoldTimer: 0,
        prevWantSprint: false,
        draftCharge: 0,
        draftingName: null,
        boostTimer: 0,
        chiliTimer: 0,
        magnetTimer: 0,
        rocketTimer: 0,
        ghostTimer: 0,
        freezeTimer: 0,
        zenSilenceTimer: 0,
        frostLockTimer: 0,
        spinTimer: 0,
        charmTimer: 0,
        bunnyHopsLeft: 0,
        flipTimer: 0,
        mudTimer: 0,
        laneFeedbackCd: 0,
        honkAnim: 0,
        honkCd: 0,
        bumpCd: 0,
        inWater: false,
        launchedTimer: 0,
        launchedSplatDone: false,
        jiggleX: 0,
        jiggleVelX: 0,
        jiggleZ: 0,
        jiggleVelZ: 0,
        ragdollBounceDone: false,
        thoughtTimer: 0,
        walkPhase: idx * 1.1,
        aiLane: lat * 0.65,
        aiLaneTimer: 1.5 + idx * 0.4,
        aiItemDelay: 1.8,
        aiSkill: 0.94 + (idx % 4) * 0.032,
      });
    });

    const p1 = this.getPlayer(1);
    const p2 = this.getPlayer(2);
    if (p1) {
      this.applyBoostTrailColors(p1.rig, this.selectedTrail);
      this.cam1.yawSmooth = p1.yaw;
      this.cam1.rollSmooth = 0;
    }
    if (p2) {
      this.cam2.yawSmooth = p2.yaw;
      this.cam2.rollSmooth = 0;
    }
  }

  private getPlayer(slot: 1 | 2 = 1): RacerState | undefined {
    return this.racers.find((r) => r.playerSlot === slot);
  }

  private setArchLanterns(stage: 0 | 1 | 2 | 3): void {
    const colors = [0x4b5563, 0xd65b4a, 0xf2bf49, 0x67a359];
    this.track.startLanterns.forEach((m, i) => {
      const mat = m.material as THREE.MeshBasicMaterial;
      if (stage === 3) mat.color.setHex(colors[3]);
      else if (stage === 2 && i < 2) mat.color.setHex(colors[2]);
      else if (stage === 1 && i < 1) mat.color.setHex(colors[1]);
      else mat.color.setHex(colors[0]);
    });
  }

  // ==================== INPUT HANDLING (1P TWO-HAND + 2P SPLIT-SCREEN + BUFFERING & COYOTE TIME) ====================
  private triggerJumpFor(p: RacerState): void {
    if (p.bubbleTimer > 0) return;

    // Buffer jump input for 0.16s so pressing Space right before touching down ALWAYS jumps crisply!
    p.jumpBufferTimer = 0.16;

    // Springboard leap off a rival's back when Piggyback Riding!!
    if (p.ridingTarget) {
      p.ridingTarget = null;
      p.rideTimer = 0;
      p.rideImmunity = 1.6;
      p.vy = this.track.theme.lowGravity ? 12.6 : 11.4;
      p.squashY = 1.28;
      p.jumpBufferTimer = 0;
      p.boostTimer = Math.max(p.boostTimer, 1.15);
      p.speed = Math.max(p.speed, p.spec.topSpeed + 5.2);
      audio.playSpringBoing();
      audio.playAnimalVoice(p.spec.id);
      this.cb.onWhisper(`🤠 ${p.spec.name}一脚蹬背起飞，顺风车加速弹出!!`);
      return;
    }

    // Mid-Air Stunt Trick (more forgiving height window!)
    if (p.trickReady && p.yOffset > 0.35) {
      p.trickReady = false;
      p.trickQueued = true;
      p.flipTimer = 0.62;
      p.squashY = 1.22;
      p.jumpBufferTimer = 0;
      if (p.playerSlot === 1) this.playerTrickCount++;
      audio.playBoostChime();
      audio.playAnimalVoice(p.spec.id);
      this.setThought(p, '✨', '#fef3c7', 1.2);
      this.particles.emitBurst(p.pos.clone().add(new THREE.Vector3(0, p.yOffset + 0.6, 0)), 'confetti', 14);
      this.cb.onWhisper(`✨ ${p.spec.name}空中翻滚特技成功！落地超级加速!!`);
      return;
    }

    // Ground Hop (with Coyote Time!) OR Bunny Free Double-Jump!
    if ((p.yOffset <= 0.08 || p.coyoteTimer > 0) && p.spinTimer <= 0) {
      const gravMult = this.track.theme.lowGravity ? 1.08 : 1.0;
      p.vy = p.spec.jumpPower * gravMult * (this.windBoostActive ? 1.15 : 1.0);
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.squashY = 1.28;
      p.doubleJumpReady = p.spec.canDoubleJump;
      audio.playSpringBoing();
      this.particles.emitBurst(p.pos.clone().add(new THREE.Vector3(0, 0.1, 0)), 'crumbs', 4);
    } else if (p.spec.canDoubleJump && p.doubleJumpReady && p.yOffset > 0.12) {
      p.doubleJumpReady = false;
      p.jumpBufferTimer = 0;
      p.vy = this.track.theme.lowGravity ? 11.4 : 10.8;
      p.squashY = 1.25;
      p.flipTimer = 0.55;
      p.trickQueued = true;
      audio.playSpringBoing();
      audio.playAnimalVoice('bunny');
      this.particles.emitBurst(p.pos.clone().add(new THREE.Vector3(0, p.yOffset, 0)), 'sparkles', 8);
    }
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Shift' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.shiftKey) {
      this.shiftHeld = true;
      if (e.code === 'ShiftRight' || e.code === 'ShiftLeft') e.preventDefault();
    }
    if (e.repeat) return;
    if (e.code) this.keys.add(e.code);

    if (e.code === 'KeyV') {
      e.preventDefault();
      this.toggleCameraMode();
      return;
    }
    if (e.code === 'KeyT' && this.playerCount === 1) {
      e.preventDefault();
      this.toggleAutoRun();
      return;
    }
    if (e.code === 'KeyP' && this.phase === 'racing') {
      e.preventDefault();
      const p1 = this.getPlayer(1);
      if (p1) {
        audio.playShutter(false, false);
        this.captureCandidMoment(p1, `《${p1.spec.name}赛道随手抓拍》`, true);
        this.cb.onWhisper('📸 咔嚓！已抓拍一张赛道名场面存入赛后剪报！');
      }
      return;
    }

    if (this.phase === 'select') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        this.startRace();
      }
      return;
    }

    if (this.phase !== 'racing') return;

    if (this.playerCount === 2) {
      // 2P Split-Screen Dedicated Keys:
      // P1: WASD + Space (jump) + LeftShift/C (sprint) + F (belly dive) + E (item) + Q (skill) + H (taunt)
      // P2: Arrows + Enter/Numpad0 (jump) + L/RightShift (sprint) + I/Numpad3 (belly dive) + J/Numpad1 (item) + K/Numpad2 (skill)
      const p1 = this.getPlayer(1);
      const p2 = this.getPlayer(2);
      if (e.code === 'Space' && p1) {
        e.preventDefault();
        this.triggerJumpFor(p1);
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        this.usePlayerItem(1);
      } else if (e.code === 'KeyQ') {
        e.preventDefault();
        this.usePlayerSkill(1);
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        this.handleDiveOrCarvePress(1);
      } else if (e.code === 'KeyH') {
        e.preventDefault();
        this.triggerPlayerTaunt(1);
      } else if ((e.code === 'Enter' || e.code === 'Numpad0') && p2) {
        e.preventDefault();
        this.triggerJumpFor(p2);
      } else if (e.code === 'KeyJ' || e.code === 'Numpad1') {
        e.preventDefault();
        this.usePlayerItem(2);
      } else if (e.code === 'KeyK' || e.code === 'Numpad2') {
        e.preventDefault();
        this.usePlayerSkill(2);
      } else if (e.code === 'KeyI' || e.code === 'Numpad3') {
        e.preventDefault();
        this.handleDiveOrCarvePress(2);
      } else if (e.code === 'ShiftLeft' || e.code === 'KeyC') {
        e.preventDefault();
        if (p1) this.triggerAnimalSlap(p1);
      } else if (e.code === 'ShiftRight' || e.code === 'KeyL') {
        e.preventDefault();
        if (p2) this.triggerAnimalSlap(p2);
      } else if (e.code === 'KeyU') {
        e.preventDefault();
        this.triggerPlayerTaunt(2);
      }
      return;
    }

    // 1P Ergonomic Two-Hand Controls (WASD + Space + L/Shift Tap-to-Slap Boost + F/I Dive/Corner-Carve + J Item + K Skill)
    const p1 = this.getPlayer(1);
    if (e.code === 'Space' && p1) {
      e.preventDefault();
      this.triggerJumpFor(p1);
    } else if (e.code === 'KeyL' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') {
      e.preventDefault();
      if (p1) this.triggerAnimalSlap(p1);
    } else if (e.code === 'KeyF' || e.code === 'KeyI' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
      e.preventDefault();
      this.handleDiveOrCarvePress(1);
    } else if (e.code === 'KeyJ' || e.code === 'KeyE' || e.code === 'KeyZ') {
      e.preventDefault();
      this.usePlayerItem(1);
    } else if (e.code === 'KeyK' || e.code === 'KeyQ' || e.code === 'KeyX') {
      e.preventDefault();
      this.usePlayerSkill(1);
    } else if (e.code === 'KeyU' || e.code === 'KeyH') {
      e.preventDefault();
      this.triggerPlayerTaunt(1);
    } else if (e.code.startsWith('Digit')) {
      const idx = Number(e.code.slice(5)) - 1;
      if (idx >= 0 && idx < EMOTE_LIST.length) {
        this.triggerEmote(EMOTE_LIST[idx].id);
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    if (e.code) this.keys.delete(e.code);
    this.shiftHeld = e.shiftKey;
  };

  private handleBlur = () => {
    this.keys.clear();
    this.shiftHeld = false;
    this.clearTouchInputs();
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (e.target !== this.renderer.domElement) return;
    audio.unlock();
    if (this.phase !== 'racing' || this.playerCount !== 1) return;
    if (e.button === 0) this.usePlayerItem(1);
    else if (e.button === 2) {
      e.preventDefault();
      this.usePlayerSkill(1);
    }
  };

  private handleContextMenu = (e: MouseEvent) => {
    if (e.target === this.renderer.domElement) e.preventDefault();
  };

  private handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h);
    this.postFx.setSize(w, h);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('contextmenu', this.handleContextMenu);
    window.addEventListener('resize', this.handleResize);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('resize', this.handleResize);
    if (this.envRT) this.envRT.dispose();
    this.onlineClient.disconnect();
    this.postFx.dispose();
    this.renderer.dispose();
  }

  // ==================== MAIN LOOP + SPLIT-SCREEN RENDERER ====================
  private loop = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const frameStartMs = performance.now();
    const rawDt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += rawDt;

    const dt = this.hitStopTimer > 0 ? rawDt * 0.22 : rawDt;
    if (this.hitStopTimer > 0) this.hitStopTimer = Math.max(0, this.hitStopTimer - rawDt);

    this.track.update(this.elapsed, dt, this.cam1.cam.position, this.cam1.cam);
    this.updateRain(dt);
    if (this.sunMotes && this.sunMotes.visible) {
      this.sunMotesMat.uniforms.uTime.value = this.elapsed;
      const p1m = this.getPlayer(1);
      if (p1m) {
        this.sunMotes.position.set(p1m.pos.x, p1m.pos.y, p1m.pos.z);
        if (this.godRayGroup && this.godRayGroup.visible) {
          this.godRayGroup.position.set(p1m.pos.x, p1m.pos.y, p1m.pos.z);
          for (const gm of this.godRayMats) gm.uniforms.uTime.value = this.elapsed;
        }
      }
    }

    if (this.phase === 'select') {
      this.updateSelectShowcase(dt);
    } else if (this.phase === 'countdown') {
      this.updateCountdown(dt);
    } else if (this.phase === 'racing') {
      this.raceTime += dt;
      this.candidCooldown = Math.max(0, this.candidCooldown - dt);
      this.updateRacers(dt);
      this.updateGhostReplay(dt);
      this.updateHazards(dt);
      this.maybeTriggerVillageEvent();
      const p1 = this.getPlayer(1);
      audio.tickRaceBgm(
        dt,
        Boolean(p1 && (p1.chiliTimer > 0 || p1.feverTimer > 0 || p1.boostTimer > 0)),
        this.themeId,
        this.finalLapTriggered,
      );
    } else if (this.phase === 'finished') {
      // Keep raceTime ticking until ALL remaining AI / online racers cross the finish line so every pet records its real finishTime!
      if (this.racers.some((r) => !r.finished)) {
        this.raceTime += dt;
      }
      this.updateRacers(dt);
      this.updateGhostReplay(dt);
      this.updateHazards(dt);
    }

    this.particles.update(dt);
    this.renderFrame(rawDt);

    // Zero-stall candid snapshot: fast 360x202 GPU blit of the ALREADY-rendered frame (NO 2nd render, NO toDataURL stall!)
    if (this.pendingCandidCaption && !this.isMobileEnv) {
      this.blitCandidThumbnail(this.pendingCandidCaption);
      this.pendingCandidCaption = null;
    }

    // Adaptive Frame-Time Performance Governor (gentle: only auto-steps down if unpinned & sustained <24fps for 3s!)
    const frameMs = Math.max(0.5, rawDt * 1000);
    this.emaFrameMs = this.emaFrameMs * 0.92 + frameMs * 0.08;
    const cpuFrameMs = performance.now() - frameStartMs;
    if (cpuFrameMs > this.maxFrameMs && this.elapsed > 2.5) this.maxFrameMs = cpuFrameMs;
    if (!this.userPinnedQuality && this.graphicsQuality !== 'low' && this.elapsed > 3.5) {
      if (this.emaFrameMs > 42) {
        this.slowFrameSec += rawDt;
        if (this.slowFrameSec > 3.0) {
          this.slowFrameSec = 0;
          this.applyGraphicsQuality(this.graphicsQuality === 'high' ? 'medium' : 'low');
        }
      } else {
        this.slowFrameSec = Math.max(0, this.slowFrameSec - rawDt * 0.5);
      }
    }
    if (this.elapsed - this.lastPerfPublish > 0.35) {
      this.lastPerfPublish = this.elapsed;
      (window as unknown as Record<string, unknown>).__goosePerf = {
        fps: Math.round(1000 / Math.max(1, this.emaFrameMs)),
        emaFrameMs: Number(this.emaFrameMs.toFixed(1)),
        maxCpuMs: Number(this.maxFrameMs.toFixed(1)),
        calls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
        programs: this.renderer.info.programs?.length ?? 0,
        graphicsQuality: this.graphicsQuality,
      };
    }

    this.hudTimer += rawDt;
    if (this.hudTimer >= 0.1) {
      this.hudTimer = 0;
      this.emitHud();
    }
  };

  private renderFrame(dt: number): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const p1 = this.getPlayer(1);
    const p2 = this.getPlayer(2);

    if (p1) {
      // Aim tight camera-forward PCFSoft shadow box right where the player is looking for razor-sharp shadows!
      const leadDist = this.phase === 'select' ? 2.5 : 11.0;
      this._tmpFocus.set(
        p1.pos.x + Math.sin(p1.yaw) * leadDist,
        p1.pos.y,
        p1.pos.z + Math.cos(p1.yaw) * leadDist,
      );
      this.updateSunShadowTarget(this._tmpFocus);
    }

    if (this.playerCount === 2 && this.phase !== 'select' && p1 && p2) {
      // Crisp 2-Player Local Split-Screen via ScissorTest!
      const halfW = Math.floor(w / 2);
      this.renderer.setScissorTest(true);

      const a1 = halfW / h;
      if (Math.abs(this.cam1.cam.aspect - a1) > 0.001) {
        this.cam1.cam.aspect = a1;
        this.cam1.cam.updateProjectionMatrix();
      }
      this.updateSingleCamera(this.cam1, p1, dt);
      this.renderer.setViewport(0, 0, halfW, h);
      this.renderer.setScissor(0, 0, halfW, h);
      this.renderer.render(this.scene, this.cam1.cam);

      const a2 = (w - halfW) / h;
      if (Math.abs(this.cam2.cam.aspect - a2) > 0.001) {
        this.cam2.cam.aspect = a2;
        this.cam2.cam.updateProjectionMatrix();
      }
      this.updateSingleCamera(this.cam2, p2, dt);
      this.renderer.setViewport(halfW, 0, w - halfW, h);
      this.renderer.setScissor(halfW, 0, w - halfW, h);
      this.renderer.render(this.scene, this.cam2.cam);

      this.renderer.setScissorTest(false);
    } else {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, w, h);
      const a = w / h;
      if (Math.abs(this.cam1.cam.aspect - a) > 0.001) {
        this.cam1.cam.aspect = a;
        this.cam1.cam.updateProjectionMatrix();
      }
      if (p1) this.updateSingleCamera(this.cam1, p1, dt);
      if (this.graphicsQuality === 'low') {
        // Direct ACES Filmic single-pass render on Low quality -> ultra-fast battery-saver mode!
        this.renderer.render(this.scene, this.cam1.cam);
      } else {
        const speedFx =
          this.phase === 'racing' && p1
            ? THREE.MathUtils.clamp(
                (p1.chiliTimer > 0 || p1.feverTimer > 0 || p1.rocketTimer > 0 ? 1.0 : p1.boostTimer > 0 || p1.sprinting ? 0.62 : 0) +
                  THREE.MathUtils.clamp((p1.speed - 18.5) / 10, 0, 0.45),
                0,
                1,
              )
            : 0;
        const bloomBoost = this.phase === 'racing' && p1 && (p1.chiliTimer > 0 || p1.feverTimer > 0 || p1.rocketTimer > 0) ? 1.0 : 0.0;
        this.postFx.updateFx(speedFx, this.elapsed, this.warmTone, bloomBoost);
        this.postFx.composer.render();
      }
    }
  }

  private updateRain(dt: number): void {
    const floodActive = this.duckFloodTimer > 0;
    if (floodActive) {
      this.duckFloodTimer = Math.max(0, this.duckFloodTimer - dt);
      this.rainGroup.visible = true;
    } else if (!this.sunshowerActive) {
      this.rainGroup.visible = false;
    }
    if (this.flamingoLowGravTimer > 0) {
      this.flamingoLowGravTimer = Math.max(0, this.flamingoLowGravTimer - dt);
    }
    if (!this.sunshowerActive && !floodActive) return;
    const p1 = this.getPlayer(1);
    if (p1) {
      this.rainGroup.position.set(p1.pos.x, p1.pos.y, p1.pos.z);
    }
    for (const drop of this.rainDrops) {
      drop.position.y -= 24 * dt;
      drop.position.x -= 3.2 * dt;
      if (drop.position.y < -1) {
        drop.position.y = 12 + Math.random() * 4;
        drop.position.x = (Math.random() - 0.5) * 34;
        drop.position.z = (Math.random() - 0.5) * 34;
      }
    }
  }

  private maybeTriggerVillageEvent(): void {
    const lead = this.racers.reduce((a, b) => (a.totalProgress > b.totalProgress ? a : b));
    const totalRaceDist = this.track.totalLength * this.totalLaps;
    const threshold = this.eventStage === 0 ? totalRaceDist * 0.32 : this.eventStage === 1 ? totalRaceDist * 0.68 : Infinity;
    if (lead.totalProgress < threshold) return;
    this.eventStage++;

    const roll = Math.floor(Math.random() * 8);
    audio.playFeverFanfare();
    if (roll === 0) {
      this.sunshowerActive = true;
      this.rainGroup.visible = true;
      this.activeEventLabel = '🌦️ 突发太阳雨（涉水/泥潭动物加速！）';
      this.cb.onWhisper('🌦️ 突发奇遇：乡间下起太阳雨！鹅鸭青蛙企鹅小猪熊猫如鱼得水狂飙!!');
    } else if (roll === 1) {
      this.track.tractor.active = true;
      this.activeEventLabel = '🚜 老农拖拉机上路（注意躲避！）';
      this.cb.onWhisper('🚜 突发奇遇：老农开着红拖拉机慢悠悠上赛道啦，快绕开或跳过它!!');
    } else if (roll === 2) {
      this.windBoostActive = true;
      this.track.windmillTurbo = true;
      this.activeEventLabel = '🌬️ 大风车顺风起飞（跳更高+红苹果刷新！）';
      for (const ap of this.track.apples) {
        ap.respawnTimer = 0;
        ap.mesh.visible = true;
      }
      this.cb.onWhisper('🌬️ 突发奇遇：大风车狂风吹落满地红苹果！全员跳跃更高+顺风加速!!');
    } else if (roll === 3) {
      for (const box of this.track.itemBoxes) {
        box.respawnTimer = 0;
        box.mesh.visible = true;
      }
      this.activeEventLabel = '🧺 野餐篮大放送（全场道具狂欢！）';
      this.cb.onWhisper('🧺 突发奇遇：野餐篮瞬间刷满！肥皂泡、龙卷风和蜜蜂大战开始!!');
    } else if (roll === 4) {
      // Hilarious Banana Sky-Drop right ahead of the pack!
      for (let k = 0; k < 8; k++) {
        const s = (lead.trackS + 14 + k * 8.5) % this.track.totalLength;
        const f = this.track.sampleAt(s);
        const lat = (Math.random() - 0.5) * (this.track.halfWidth * 1.35);
        const bPos = f.point.clone().addScaledVector(f.right, lat);
        bPos.y = f.y + 0.05;
        const bm = createBananaPeelMesh();
        bm.position.copy(bPos);
        this.scene.add(bm);
        this.bananas.push({ id: this.hazardSeq++, pos: bPos, mesh: bm, ownerSpecies: 'goose', grace: 0 });
      }
      this.activeEventLabel = '🍌 天降香蕉皮雨（忍者橘猫偷笑！）';
      this.cb.onWhisper('🍌 爆笑奇遇：路边猴子往赛道空投 8 根香蕉皮！注意脚下（橘猫直接免疫）!!');
    } else if (roll === 5) {
      // Golden Apple Sky Shower right ahead of all human players!
      const p1 = this.getPlayer(1) ?? lead;
      for (let k = 0; k < 8; k++) {
        const s = (p1.trackS + 10 + k * 5.2) % this.track.totalLength;
        const f = this.track.sampleAt(s);
        const lat = Math.sin(k * 1.3) * 2.4;
        const pos = f.point.clone().addScaledVector(f.right, lat);
        pos.y = f.y + 0.65;
        const m = createGoldenAppleMesh();
        m.position.copy(pos);
        this.scene.add(m);
        this.droppedApples.push({ id: this.hazardSeq++, pos, mesh: m, life: 12.0 });
      }
      this.activeEventLabel = '🍎 黄金苹果天降（快抢吃变巨兽！）';
      this.cb.onWhisper('🍎 突发奇遇：天空下起红苹果雨！吃满 5 颗回满体力直接变身巨兽!!');
    } else if (roll === 6) {
      // Giant Cheese Stampede — speeds up rolling cheese wheels!
      for (const cw of this.track.cheeseWheels) {
        cw.speed = Math.sign(cw.speed) * 17.5;
      }
      this.activeEventLabel = '🧀 巨型芝士大雪崩（芝士狂滚！）';
      this.cb.onWhisper('🧀 搞笑奇遇：山顶芝士坊大门被撞开，巨型瑞士芝士车轮加速满场狂滚!!');
    } else {
      // Royal Bee Swarm targets current 1st place!
      const standings = this.computeStandings();
      const first = standings[0];
      const mesh = createBeeSwarmMesh();
      const startPos = lead.pos.clone().add(new THREE.Vector3(0, 7.5, -6));
      mesh.position.copy(startPos);
      this.scene.add(mesh);
      this.bees.push({
        id: this.hazardSeq++,
        targetSpecies: first.species,
        ownerSpecies: first.species,
        pos: startPos,
        mesh,
        phase: 'chase',
        timer: 0.7,
      });
      this.activeEventLabel = `🐝 蜂窝暴走（直扑第1名 ${first.name}！）`;
      this.cb.onWhisper(`🐝 突发奇遇：路边野蜂窝炸了！暴躁蜜蜂群直扑第一名【${first.name}】!!`);
    }
  }

  private updateSelectShowcase(dt: number): void {
    for (const r of this.racers) {
      const sqForce = (1.0 - r.squashY) * 200 - r.squashVel * 16;
      r.squashVel += sqForce * dt;
      r.squashY = THREE.MathUtils.clamp(r.squashY + r.squashVel * dt, 0.72, 1.35);

      if (r.yOffset > 0 || r.vy > 0) {
        r.vy -= 26 * dt;
        r.yOffset += r.vy * dt;
        if (r.yOffset <= 0) {
          r.yOffset = 0;
          r.vy = 0;
          r.squashY = 0.8;
        }
      }
      r.honkAnim = Math.max(0, r.honkAnim - dt);
      r.rig.root.position.set(r.pos.x, r.pos.y + r.yOffset, r.pos.z);

      // 25 Unmistakably Distinct Species Lobby Showcase Routines!
      const t = this.elapsed + r.walkPhase * 1.4;
      const res = applySpeciesLobbyShowcase({
        species: r.spec.id,
        rig: r.rig,
        elapsed: this.elapsed,
        phaseOffset: r.walkPhase * 1.4,
        dt,
        honkAnim: r.honkAnim,
        yOffset: r.yOffset,
        isHero: r.playerSlot > 0,
        onTriggerHop: (vy, sq) => {
          r.vy = vy;
          r.squashY = sq;
        },
      });

      // Hero animal faces 3/4 toward camera; species yaw offset adds Corgi wiggle, Flamingo pirouette, Shiba swagger, etc.!
      const honkSpin = r.honkAnim > 0.15 ? Math.sin((r.honkAnim / 0.65) * Math.PI) * 0.42 : 0;
      const desiredYaw =
        r.playerSlot > 0
          ? Math.atan2(this.cam1.posSmooth.x - r.pos.x, this.cam1.posSmooth.z - r.pos.z) - 0.18 + honkSpin + res.yawOffset
          : r.yaw + Math.sin(t * 0.7) * 0.18 + res.yawOffset * 0.5;
      r.rig.root.rotation.y = this.lerpAngle(r.rig.root.rotation.y, desiredYaw, Math.min(1, dt * 8));

      const invSq = 1 / Math.sqrt(Math.max(0.55, r.squashY));
      const breath = 1.0 + Math.sin(t * 2.8) * 0.018;
      r.rig.root.scale.set(invSq * breath, r.squashY / breath, invSq * breath);

      this.animateLivingDetails(r, res.excited ? 0.95 : 0.32, res.sleepyEyes);
      this.animateHonkRing(r);
    }
  }

  private updateCountdown(dt: number): void {
    this.countdownTimer -= dt;
    const num = Math.ceil(this.countdownTimer);
    if (num < this.lastCountdownShown && num >= 1 && num <= 3) {
      this.lastCountdownShown = num;
      audio.playCountdownTone(false);
      this.setArchLanterns(num === 3 ? 1 : 2);
      for (const r of this.racers) {
        r.vy = 3.2;
        r.squashY = 1.24;
      }
      this.emitHud();
    }

    for (const r of this.racers) {
      r.vy -= 24 * dt;
      r.yOffset = Math.max(0, r.yOffset + r.vy * dt);
      if (r.yOffset === 0) r.vy = 0;
      r.honkAnim = Math.max(0, r.honkAnim - dt);
      r.honkCd = Math.max(0, r.honkCd - dt);
      if (r.launchedTimer > 0) {
        r.launchedTimer = Math.max(0, r.launchedTimer - dt);
        if (r.launchedTimer <= 0) r.launchedSplatDone = false;
      }
      const sqForce = (1.0 - r.squashY) * 200 - r.squashVel * 16;
      r.squashVel += sqForce * dt;
      r.squashY = THREE.MathUtils.clamp(r.squashY + r.squashVel * dt, 0.72, 1.35);
      const invSq = 1 / Math.sqrt(Math.max(0.55, r.squashY));
      r.rig.root.scale.set(invSq, r.squashY, invSq);
      r.rig.root.position.set(r.pos.x, r.pos.y + r.yOffset, r.pos.z);

      // Eager Sprinter's Ready-Stance during 3-2-1: crouched lean + revving feet + flaring wings/ears!
      const t = this.elapsed * 16 + r.walkPhase;
      const urgency = THREE.MathUtils.clamp(1.2 - this.countdownTimer / 3.2, 0.25, 1.0);
      r.rig.bodyGroup.rotation.x = 0.16 * urgency + Math.sin(t * 0.5) * 0.05;
      r.rig.bodyGroup.rotation.z = Math.sin(t) * 0.1 * urgency;
      r.rig.bodyGroup.position.y = r.rig.baseBodyY * (1 - 0.12 * urgency) + Math.abs(Math.sin(t)) * 0.04;
      r.rig.headGroup.rotation.x = -0.18 * urgency;
      r.rig.headGroup.rotation.y = Math.sin(t * 0.35) * 0.14;
      r.rig.legs.forEach((leg, i) => {
        leg.rotation.x = Math.sin(t * 1.4 + i * Math.PI) * 0.52 * urgency;
      });
      const isWinged = r.spec.gait === 'waddle' || r.spec.gait === 'owl' || r.spec.gait === 'penguin';
      if (isWinged) {
        const wFlap = 0.36 + Math.sin(t * 1.5) * 0.36 * urgency;
        if (r.rig.extras[0]) r.rig.extras[0].rotation.z = -wFlap;
        if (r.rig.extras[1]) r.rig.extras[1].rotation.z = wFlap;
      }
      this.animateLivingDetails(r, 0.85);
      this.animateHonkRing(r);
    }

      const p1 = this.getPlayer(1);
      // Mario Kart Perfect-Start Rev Gauge: hold throttle during the final ~1.95s ("2 -> 1 -> GO!") for a rocket launch!
      const p1HoldingGas =
        !this.autoRun &&
        (this.keys.has('KeyW') || this.touchThrottle > 0.25 || (this.playerCount === 1 && this.keys.has('ArrowUp')));
      if (p1 && p1HoldingGas && this.countdownTimer <= 2.35) {
        this.startRevCharge += dt;
        if (Math.random() < dt * 10) {
          const isOverheating = this.startRevCharge > 1.55;
          this.particles.emitBurst(
            p1.pos.clone().add(new THREE.Vector3(0, 0.22, 0)),
            isOverheating ? 'black_smoke' : this.startRevCharge >= 0.45 ? 'drift_orange' : 'drift_blue',
            1,
          );
        }
      } else if (this.startRevCharge > 0) {
        this.startRevCharge = Math.max(0, this.startRevCharge - dt * 0.8);
      }

    if (this.countdownTimer <= 0) {
      this.phase = 'racing';
      this.lastCountdownShown = 0;
      this.setArchLanterns(3);
      audio.playCountdownTone(true);
      if (p1) {
        if (this.autoRun || (this.startRevCharge >= 0.35 && this.startRevCharge <= 1.48)) {
          // 🚀 PERFECT START ROCKET LAUNCH!
          p1.boostTimer = 1.25;
          p1.speed = Math.max(p1.spec.topSpeed + 5.8, 19.5);
          p1.squashY = 1.34;
          this.screenShake = Math.max(this.screenShake, 0.14);
          this.playerBoostCount++;
          audio.playPerfectStart();
          this.particles.emitBurst(p1.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'fire', 12);
          this.particles.emitBurst(p1.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 'confetti', 10);
          this.setThought(p1, '🚀', '#fef3c7', 1.2);
          this.cb.onWhisper('🚀 完美起步！弹射喷火起飞！');
        } else if (this.startRevCharge > 1.62) {
          // 💨 Hilarious Mario Kart Over-Rev Stall Comedy (held gas way too early!)
          p1.speed = 3.5;
          p1.squashY = 0.74;
          p1.spinTimer = 0.48;
          audio.playOverRevStall();
          this.particles.emitBurst(p1.pos.clone().add(new THREE.Vector3(0, 0.45, 0)), 'black_smoke', 10);
          this.setThought(p1, '💨', '#e2e8f0', 1.1);
          this.cb.onWhisper('💨 油门踩太早憋火冒黑烟啦！倒数“2”时再踩触发完美起步！');
        } else if (p1HoldingGas) {
          p1.boostTimer = 0.65;
          p1.speed = 16.5;
          this.playerBoostCount++;
          audio.playBoostChime();
        }
      }
      this.startRevCharge = 0;
      this.emitHud();
    }
  }

  // ==================== RACER PHYSICS, PIGGYBACK, SHORTCUTS & LOOT ====================
  private updateRacers(dt: number): void {
    const p1 = this.getPlayer(1);
    const onlineSnap = this.onlineClient.getSnapshot();
    const isOnline = this.onlineClient.isConnected() && this.onlinePlayersInRace.length > 0;
    const isNonHostOnline = isOnline && !onlineSnap.isHost;

    // In online mode, rubber-band Host AI against the AVERAGE progress of ALL human players (fair to every peer!)
    let playerProg = p1 ? p1.totalProgress : 0;
    if (isOnline) {
      let sum = 0;
      let cnt = 0;
      for (const hr of this.racers) {
        if (hr.playerSlot > 0 || hr.remotePeerId) {
          sum += hr.totalProgress;
          cnt++;
        }
      }
      if (cnt > 0) playerProg = sum / cnt;
    }

    for (const r of this.racers) {
      r.honkAnim = Math.max(0, r.honkAnim - dt);
      r.honkCd = Math.max(0, r.honkCd - dt);
      if (r.launchedTimer > 0) {
        r.launchedTimer = Math.max(0, r.launchedTimer - dt);
        if (r.launchedTimer <= 0) r.launchedSplatDone = false;
      }
      r.bumpCd = Math.max(0, r.bumpCd - dt);
      r.boostTimer = Math.max(0, r.boostTimer - dt);
      r.chiliTimer = Math.max(0, r.chiliTimer - dt);
      r.magnetTimer = Math.max(0, r.magnetTimer - dt);
      r.rocketTimer = Math.max(0, r.rocketTimer - dt);
      r.ghostTimer = Math.max(0, r.ghostTimer - dt);
      r.freezeTimer = Math.max(0, r.freezeTimer - dt);
      r.zenSilenceTimer = Math.max(0, r.zenSilenceTimer - dt);
      r.frostLockTimer = Math.max(0, r.frostLockTimer - dt);
      r.feverTimer = Math.max(0, r.feverTimer - dt);
      r.mudTimer = Math.max(0, r.mudTimer - dt);
      r.laneFeedbackCd = Math.max(0, r.laneFeedbackCd - dt);
      r.flipTimer = Math.max(0, r.flipTimer - dt);
      r.rideImmunity = Math.max(0, r.rideImmunity - dt);
      r.staminaHealFlash = Math.max(0, r.staminaHealFlash - dt);
      const hedgehogTimeScale = r.spec.id === 'hedgehog' && r.skillActiveTimer > 0 ? 3.0 : 1.0;
      if (r.zenSilenceTimer <= 0) {
        r.skillCd = Math.max(0, r.skillCd - dt);
      }
      r.skillActiveTimer = Math.max(0, r.skillActiveTimer - dt);
      r.diveTimer = Math.max(0, r.diveTimer - dt);
      r.diveCd = Math.max(0, r.diveCd - dt * hedgehogTimeScale);
      r.charmTimer = Math.max(0, r.charmTimer - dt);
      r.carveSfxTimer = Math.max(0, r.carveSfxTimer - dt);
      r.ringPassCd = Math.max(0, r.ringPassCd - dt);
      r.wallThudCd = Math.max(0, r.wallThudCd - dt);
      r.spurTimer = Math.max(0, r.spurTimer - dt);
      r.spurRegenDelay = Math.max(0, r.spurRegenDelay - dt);
      if (r.slapComboTimer > 0) {
        // Hedgehog Time-Dilation freezes slap combo decay so speed gears never drop!
        if (!(r.spec.id === 'hedgehog' && r.skillActiveTimer > 0)) {
          r.slapComboTimer = Math.max(0, r.slapComboTimer - dt);
          if (r.slapComboTimer <= 0) r.slapCombo = 0;
        }
      }
      r.tinyTimer = Math.max(0, r.tinyTimer - dt);
      r.gateCd = Math.max(0, r.gateCd - dt);
      r.whoopeeCd = Math.max(0, r.whoopeeCd - dt);
      if (r.wasDiving && r.diveTimer <= 0) {
        r.wasDiving = false;
        r.squashY = 1.24; // Snappy spring back onto feet after belly slide!
      }
      r.flapSfxTimer = Math.max(0, r.flapSfxTimer - dt);
      r.jumpBufferTimer = Math.max(0, r.jumpBufferTimer - dt);
      if (r.yOffset <= 0.08) r.coyoteTimer = 0.13;
      else r.coyoteTimer = Math.max(0, r.coyoteTimer - dt);

      // Critically-damped squash-and-stretch spring for snappy tactile game feel!
      const sqForce = (1.0 - r.squashY) * 220 - r.squashVel * 17.5;
      r.squashVel += sqForce * dt;
      r.squashY = THREE.MathUtils.clamp(r.squashY + r.squashVel * dt, 0.68, 1.38);

      if (r.thoughtTimer > 0) {
        r.thoughtTimer -= dt;
        if (r.thoughtTimer <= 0) r.rig.setThought('', '#fbf9f3');
      }

      // Remote Online Friend OR Host-Authoritative AI Bot (on non-host clients):
      // Velocity-Extrapolated 80ms Jitter-Buffer Smoothing so EVERY peer glides silky-smooth over Wi-Fi/mobile jitter!
      const isHostSyncedBot = isNonHostOnline && r.playerSlot === 0 && !r.remotePeerId;
      if ((r.remotePeerId || isHostSyncedBot) && r.netTargetPos) {
        const dtSinceRx = Math.min(0.085, Math.max(0, this.elapsed - r.netLastRx));
        const extX = r.netTargetPos.x + r.netVelX * dtSinceRx;
        const extY = r.netTargetPos.y;
        const extZ = r.netTargetPos.z + r.netVelZ * dtSinceRx;
        const distJump = Math.hypot(extX - r.pos.x, extZ - r.pos.z);
        const lerpAlpha = distJump > 18 ? 1 : Math.min(1, dt * 15);
        r.pos.x += (extX - r.pos.x) * lerpAlpha;
        r.pos.y += (extY - r.pos.y) * lerpAlpha;
        r.pos.z += (extZ - r.pos.z) * lerpAlpha;
        r.yaw = this.lerpAngle(r.yaw, r.netTargetYaw, Math.min(1, dt * 16));
        r.yOffset += (r.netTargetYOff - r.yOffset) * Math.min(1, dt * 16);
        r.rig.bubbleShell.visible = r.bubbleTimer > 0;
        r.rig.woolShield.visible = r.spec.id === 'sheep' && r.skillActiveTimer > 0;
        r.rig.hamsterBall.visible = r.spec.id === 'hamster' && r.skillActiveTimer > 0;
        r.rig.surfWave.visible = r.spec.id === 'duck' && r.skillActiveTimer > 0;
        this.animateRacer(r, r.steerSmooth, dt);
        continue;
      }

      // Racers already seated on the 3D Winner's Podium celebrate happily in place!
      const podSlot = this.podiumSlots.get(r);
      if (podSlot && r.finished) {
        r.pos.copy(podSlot.pos);
        r.yOffset = 0;
        r.yaw = podSlot.yaw;
        r.speed = 0;
        r.rig.root.position.copy(r.pos);
        r.rig.root.rotation.y = r.yaw;
        this.animateRacer(r, 0, dt);
        continue;
      }

      this.tickActiveAnimalSkill(r, dt);

      // Piggyback Riding Mode!! Perch right on host's back & regen stamina rapidly! (Koala Parasite Ride siphons host stamina & kicks off!)
      if (r.ridingTarget) {
        const host = this.racers.find((x) => x.spec.id === r.ridingTarget);
        r.rideTimer -= dt;
        const isKoalaParasite = r.spec.id === 'koala' && r.skillActiveTimer > 0;
        if (!host || (!isKoalaParasite && (host.bubbleTimer > 0 || host.spinTimer > 0)) || r.rideTimer <= 0) {
          if (host && r.spec.id === 'koala') {
            this.applyStun(host, 0.85, 6.4, '🐨 被踩晕超车');
            if (host.playerSlot > 0) this.cb.onWhisper(`⚠️ 被【${r.spec.name}】蹬背踩晕反超！`);
            const passF = this.track.sampleAt((host.trackS + 10.0) % this.track.totalLength);
            r.pos.copy(passF.point);
            r.trackS = passF.s;
            r.lastTrackS = passF.s;
            r.totalProgress = host.totalProgress + 10.0;
            r.speed = Math.max(r.speed, r.spec.topSpeed + 9.2);
            r.boostTimer = Math.max(r.boostTimer, 2.2);
            if (r.playerSlot === 1) this.snapCameraNear(r);
          }
          r.ridingTarget = null;
          r.rideImmunity = 1.5;
          r.vy = 6.8;
          r.boostTimer = Math.max(r.boostTimer, 1.0);
        } else {
          r.pos.copy(host.pos);
          r.yOffset = host.yOffset + 1.08;
          r.yaw = host.yaw;
          r.speed = host.speed;
          r.trackS = host.trackS;
          r.totalProgress = host.totalProgress + 0.05;
          r.lap = host.lap;
          r.stamina = Math.min(r.spec.maxStamina, r.stamina + 55 * dt);
          if (isKoalaParasite) {
            host.stamina = Math.max(0, host.stamina - 34 * dt);
            if (Math.random() < dt * 10) {
              this.particles.emitBurst(host.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 'sparkles', 1);
            }
          }
          r.pantTimer = 0;
          this.animateRacer(r, 0, dt);
          continue;
        }
      }

      const proj = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS);
      const scProj = this.track.projectToShortcut(r.pos.x, r.pos.z);
      const onShortcutCorridor =
        scProj !== null &&
        Math.abs(scProj.lateral) < scProj.corridor.halfWidth + 1.4 &&
        (Math.abs(proj.lateral) > this.track.halfWidth - 2.2 || (scProj.t > 0.08 && scProj.t < 0.92));

      r.lastTrackS = r.trackS;
      if (onShortcutCorridor && scProj) {
        const cor = scProj.corridor;
        let span = cor.sEnd - cor.sStart;
        if (span < 0) span += this.track.totalLength;
        r.trackS = (cor.sStart + span * scProj.t) % this.track.totalLength;
      } else {
        r.trackS = proj.s;
      }

      let ds = r.trackS - r.lastTrackS;
      if (ds < -this.track.totalLength * 0.5) {
        ds += this.track.totalLength;
        if ((this.phase === 'racing' || this.phase === 'finished') && !r.finished && r.totalProgress > this.track.totalLength * 0.45) {
          r.lap++;
          if (this.phase === 'racing' && r.playerSlot > 0 && r.lap === this.totalLaps) {
            if (!this.finalLapTriggered) {
              this.finalLapTriggered = true;
              this.track.setFinalLapOverdrive(true);
              audio.playFinalLapFanfare();
              this.activeEventLabel = '🔥 FINAL LAP · 决胜超频（加速带强化 + 全图苹果刷新！）';
              this.cb.onWhisper('🔥 FINAL LAP 最后一圈！配乐提速变调 · 跨桥霓虹开启 · 紫金加速带超频!!');
            } else {
              audio.playCountdownTone(true);
            }
          } else if (this.phase === 'racing' && r.playerSlot > 0 && r.lap < this.totalLaps) {
            audio.playCountdownTone(true);
          }
          if (r.lap > this.totalLaps && !r.finished) {
            r.finished = true;
            r.finishTime = this.raceTime;
            r.totalProgress = Math.max(r.totalProgress + ds, this.track.totalLength * this.totalLaps);
            if (r.playerSlot === 1 && this.onlineClient.isConnected()) {
              // Force-send final finish packet IMMEDIATELY so all online friends lock in our exact rank & time!
              this.sendLocalPose(r, true);
            }
            if (this.phase === 'racing') {
              if (this.playerCount === 1 && r.playerSlot === 1) {
                this.finishPlayerRace(r);
              } else if (this.playerCount === 2 && r.playerSlot > 0) {
                // In 2P split-screen, finish race when first human crosses the line!
                this.finishPlayerRace(r);
              }
            } else {
              // Immediately push updated standings to Finish Modal the exact moment another pet crosses the line!
              this.emitHud();
            }
            ds = 0;
          }
        }
      } else if (ds > this.track.totalLength * 0.5) {
        ds -= this.track.totalLength;
      }
      r.totalProgress += ds;

      // Trapped inside Giant Soap Bubble!
      if (r.bubbleTimer > 0) {
        r.bubbleTimer = Math.max(0, r.bubbleTimer - dt);
        r.rig.bubbleShell.visible = true;
        r.yOffset += (2.15 + Math.sin(this.elapsed * 6) * 0.22 - r.yOffset) * Math.min(1, dt * 8);
        r.speed *= Math.max(0, 1 - dt * 4.2);
        r.diveTimer = 0;
        r.draftCharge = 0;
        r.draftingName = null;
        if (r.bubbleTimer <= 0) {
          r.rig.bubbleShell.visible = false;
          audio.playBubblePop();
          this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), 'bubbles', 14);
        }
        this.animateRacer(r, 0, dt);
        continue;
      } else {
        r.rig.bubbleShell.visible = false;
      }

      // Read Controls for P1, P2, or AI!
      let throttle = 0;
      let steerInput = 0;
      let wantSprint = false;
      let holdCarve = false;
      let holdSpace = false;

      if (r.playerSlot === 1 && !r.finished && this.phase === 'racing') {
        const allowArrows = this.playerCount === 1;
        const keyDown = this.keys.has('KeyS') || (allowArrows && this.keys.has('ArrowDown'));
        const keyUp = this.keys.has('KeyW') || (allowArrows && this.keys.has('ArrowUp'));
        if (keyDown) {
          throttle = -0.85;
        } else if (this.touchThrottle < -0.04) {
          throttle = this.touchThrottle;
        } else if (keyUp) {
          throttle = 1;
        } else if (this.touchThrottle > 0.04) {
          throttle = this.touchThrottle;
        } else if (this.autoRun) {
          throttle = 0.92;
        }
        // Pulling backward intentionally brakes immediately even out of a slap-sprint burst!
        if (throttle < -0.05) {
          r.spurTimer = 0;
          r.slapCombo = 0;
          if (r.diveTimer > 0 && r.spec.id !== 'penguin') r.diveTimer = 0;
        } else if (r.spurTimer > 0 && r.pantTimer <= 0) {
          // Tapping Slap-Sprint always propels forward cleanly even if thumb briefly lifts!
          throttle = Math.max(throttle, 1);
        }
        // Firework Rocket autopilot-assisted forward flight!
        if (r.rocketTimer > 0) {
          throttle = 1;
        }
        if (this.keys.has('KeyA') || (allowArrows && this.keys.has('ArrowLeft'))) steerInput += 1;
        if (this.keys.has('KeyD') || (allowArrows && this.keys.has('ArrowRight'))) steerInput -= 1;
        if (Math.abs(this.touchSteer) > 0.03) {
          steerInput = THREE.MathUtils.clamp(steerInput + this.touchSteer, -1, 1);
        }
        wantSprint =
          this.touchSprint ||
          this.keys.has('ShiftLeft') ||
          this.keys.has('KeyC') ||
          (this.playerCount === 1 && (this.shiftHeld || this.keys.has('ShiftRight') || this.keys.has('KeyL')));
        holdCarve =
          this.touchCarve ||
          this.keys.has('KeyF') ||
          (this.playerCount === 1 &&
            (this.keys.has('KeyI') || this.keys.has('ControlLeft') || this.keys.has('ControlRight')));
        holdSpace = this.touchJump || this.keys.has('Space');
      } else if (r.playerSlot === 2 && !r.finished && this.phase === 'racing') {
        if (this.keys.has('ArrowDown')) throttle = -0.6;
        else if (this.keys.has('ArrowUp')) throttle = 1;
        if (this.keys.has('ArrowLeft')) steerInput += 1;
        if (this.keys.has('ArrowRight')) steerInput -= 1;
        wantSprint = this.keys.has('ShiftRight') || this.keys.has('KeyL');
        holdCarve = this.keys.has('KeyI') || this.keys.has('Numpad3');
        holdSpace = this.keys.has('Enter') || this.keys.has('Numpad0');
      } else {
        const ai = this.computeAIControls(r, proj.lateral, dt);
        throttle = ai.throttle;
        steerInput = ai.steer;
        wantSprint = ai.wantSprint;
        holdCarve = Math.abs(steerInput) > 0.72 && r.speed > 13.5;
      }

      // Corgi Charm光环: playfully scrambles victim's steering left-right with floating hearts!
      if (r.charmTimer > 0) {
        steerInput = THREE.MathUtils.clamp(-steerInput * 0.75 + Math.sin(this.elapsed * 11 + r.walkPhase) * 0.55, -1, 1);
        if (Math.random() < dt * 8) {
          this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'hearts', 1);
        }
      }

      // Crisp steering curve: snappy turn-in & instant release settle (zero mushy oversteer!),
      // with authentic icy glide feel on Snow Onsen, Glacier Shortcut (non-ice animals!), or Sunshower rain!
      const onGlacierStruggle =
        onShortcutCorridor &&
        scProj !== null &&
        scProj.corridor.kind === 'glacier_slide' &&
        getAnimalShortcutAffinity(r.spec, 'glacier_slide') === 'struggle';
      const isSlippery = this.track.theme.slippery || this.sunshowerActive || onGlacierStruggle;
      const steerLerp =
        steerInput === 0
          ? Math.min(1, dt * (onGlacierStruggle ? 7.5 : isSlippery ? 15.5 : 24.0))
          : Math.min(1, dt * (onGlacierStruggle ? 6.5 : isSlippery ? 11.5 : 16.0));
      r.steerSmooth += (steerInput - r.steerSmooth) * steerLerp;

      // Track vertical slope pitch + downhill gravity momentum!
      const slopeSin = THREE.MathUtils.clamp(proj.frame.tangent.y, -0.45, 0.45);
      r.slopePitch += (-Math.asin(slopeSin) - r.slopePitch) * Math.min(1, dt * 11.5);

      // Pack Slipstream (跟跑蹭尾流): running right behind a rival builds FREE speed & stamina regen!
      let draftTarget: RacerState | null = null;
      if (this.phase === 'racing' && r.spinTimer <= 0 && r.speed > 7.5) {
        const myFx = Math.sin(r.yaw);
        const myFz = Math.cos(r.yaw);
        let bestDraftD = 11.5;
        for (const o of this.racers) {
          if (o === r || o.bubbleTimer > 0 || o.ridingTarget) continue;
          const dx = o.pos.x - r.pos.x;
          const dz = o.pos.z - r.pos.z;
          const d = Math.hypot(dx, dz);
          if (d < 1.9 || d > bestDraftD) continue;
          const align = (dx * myFx + dz * myFz) / d;
          const sameDir = Math.cos(this.normalizeAngle(o.yaw - r.yaw));
          if (align > 0.84 && sameDir > 0.55) {
            bestDraftD = d;
            draftTarget = o;
          }
        }
      }
      if (draftTarget) {
        r.draftCharge = Math.min(1, r.draftCharge + dt * 0.92);
        r.draftingName = draftTarget.spec.name;
        if (r.playerSlot > 0 && r.draftCharge > 0.45 && Math.random() < dt * 5) {
          this.particles.emitBurst(
            r.pos.clone().add(new THREE.Vector3(0, 0.55, 0)),
            r.draftCharge >= 0.78 ? 'sparkles' : 'cream',
            1,
          );
        }
      } else {
        r.draftCharge = Math.max(0, r.draftCharge - dt * 1.45);
        if (r.draftCharge <= 0.02) r.draftingName = null;
      }

      if (r.spinTimer > 0) {
        r.spinTimer = Math.max(0, r.spinTimer - dt);
        r.speed *= Math.max(0, 1 - dt * 3.5);
        r.diveTimer = 0;
        r.carving = 0;
        r.sprinting = false;
        r.turnHoldTimer = 0;
        r.prevWantSprint = wantSprint;
      } else {
        r.sprinting = false;
        r.prevWantSprint = wantSprint;

        // Panting exhaustion: clears naturally after catching breath (or instantly on eating a red apple!)
        if (r.pantTimer > 0) {
          if (Math.random() < dt * 7) {
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'splash', 1);
          }
          r.pantTimer = Math.max(0, r.pantTimer - dt);
          if (r.pantTimer <= 0) {
            r.stamina = Math.max(r.stamina, r.spec.maxStamina * 0.42);
          }
        }

        // Escalating Tap-to-Slap Sprint: continuous speed-scaled stamina burn DURING sprint!
        // NOTE: Penguin's Ice Torpedo ultimate overrides belly-slide friction so it ROCKETS forward!
        r.turnHoldTimer = 0;
        const penguinUlt = r.spec.id === 'penguin' && r.skillActiveTimer > 0;
        const isDiving = r.diveTimer > 0 && !penguinUlt;
        r.sprinting = !isDiving && r.spurTimer > 0 && r.pantTimer <= 0;
        if (r.sprinting) {
          if (r.playerSlot > 0 && Math.random() < dt * (6 + r.slapCombo * 1.8)) {
            const pk = r.slapCombo >= 5 ? 'fire' : r.slapCombo >= 3 ? 'sparkles' : 'cream';
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), pk, 1);
          }
          // Balanced speed-scaled stamina burn: chill & sustainable at x1-x2 (~0.55x), fiery redline at x5-x6 (~2.0x)!
          if (r.skillActiveTimer <= 0 && r.feverTimer <= 0 && r.chiliTimer <= 0) {
            const excessSpeed = Math.max(0, r.speed - r.spec.topSpeed);
            const speedMult =
              0.32 + Math.pow(excessSpeed / 9.5, 1.45) * 0.62 + Math.max(0, r.slapCombo - 1) * 0.08;
            r.stamina = Math.max(0, r.stamina - r.spec.staminaDrain * speedMult * dt);
            if (r.stamina <= 0.1) {
              r.stamina = 0;
              r.pantTimer = 1.15;
              r.spurTimer = 0;
              r.sprinting = false;
              r.slapCombo = 0;
              r.slapComboTimer = 0;
              this.setThought(r, '🥵', '#fee2e2', 1.15);
              if (r.playerSlot > 0) audio.playPantBreath();
            }
          }
        }
        // AI rhythmic tap-to-slap boost on straightaways!
        if (
          r.playerSlot === 0 &&
          wantSprint &&
          r.spurTimer <= 0.05 &&
          r.pantTimer <= 0 &&
          r.zenSilenceTimer <= 0 &&
          r.frostLockTimer <= 0 &&
          r.stamina > r.spec.maxStamina * 0.45 &&
          Math.random() < dt * 1.4
        ) {
          this.triggerAnimalSlap(r);
        }
        if (
          !isDiving &&
          holdCarve &&
          Math.abs(steerInput) > 0.12 &&
          r.speed > 5.8 &&
          r.yOffset <= 0.18 &&
          r.bubbleTimer <= 0
        ) {
          r.carving = Math.sign(steerInput);
        } else {
          r.carving = 0;
        }
        const isCarving = r.carving !== 0;

        // Universal 3-Tier Mario Kart Drift Spark Mini-Turbo (Blue -> Orange -> Ultra Purple!) + Species Specialists Charge 1.38x Faster!
        if (isCarving) {
          const chargeRate = r.spec.carveTurbo ? (r.spec.id === 'shiba' ? 1.65 : 1.38) : 1.0;
          r.carveCharge = Math.min(2.2, r.carveCharge + dt * chargeRate);
          const nextTier = r.carveCharge >= 1.85 ? 3 : r.carveCharge >= 1.18 ? 2 : r.carveCharge >= 0.52 ? 1 : 0;
          if (nextTier > r.carveTier) {
            r.carveTier = nextTier;
            r.squashY = 1.14 + nextTier * 0.04;
            if (r.playerSlot > 0) {
              audio.playDriftTierChime(nextTier as 1 | 2 | 3);
              if (nextTier === 3) this.setThought(r, '💜⚡', '#f3e8ff', 0.85);
            }
          }
          if ((r.spec.id === 'goose' || r.spec.id === 'owl' || r.spec.id === 'duck') && r.playerSlot > 0 && r.carveSfxTimer <= 0) {
            r.carveSfxTimer = 0.28;
            audio.playWingFlap();
          }
          if (r.playerSlot === 1 && r.carveTier >= 1) {
            const surf = this.themeId === 'akina_pass' ? 'asphalt' : this.themeId === 'snow_onsen' ? 'snow' : 'dirt';
            audio.tickDriftScreech(dt, r.carveTier, surf);
          }
          if (Math.random() < dt * (16 + r.carveTier * 6)) {
            const sparkPreset =
              r.carveTier >= 3
                ? 'drift_purple'
                : r.carveTier === 2
                  ? 'drift_orange'
                  : r.carveTier === 1
                    ? 'drift_blue'
                    : isSlippery
                      ? 'splash'
                      : 'crumbs';
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.16, 0)), sparkPreset, 1);
          }
        } else if (r.carveCharge > 0) {
          if (r.carveTier >= 1 && r.speed > 6.5) {
            // Release accumulated drift sparks into Tier 1 / 2 / 3 Mini-Turbo + Unified Energy Loop (refills stamina & shaves Ult cooldown!)
            const specBonus = r.spec.carveTurbo ? (r.spec.id === 'shiba' ? 1.4 : 0.8) : 0;
            const boostAdd = (r.carveTier === 3 ? 6.4 : r.carveTier === 2 ? 4.6 : 3.0) + specBonus;
            const boostDur = r.carveTier === 3 ? 1.55 : r.carveTier === 2 ? 1.05 : 0.68;
            r.boostTimer = Math.max(r.boostTimer, boostDur);
            r.speed = Math.max(r.speed, r.spec.topSpeed + boostAdd);
            r.squashY = 1.18 + r.carveTier * 0.06;
            if (r.frostLockTimer <= 0) {
              const stamRefund = r.carveTier === 3 ? 0.75 : r.carveTier === 2 ? 0.48 : 0.28;
              r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * stamRefund);
              r.pantTimer = 0;
            }
            if (r.zenSilenceTimer <= 0) {
              const cdCut = r.carveTier === 3 ? 4.5 : r.carveTier === 2 ? 2.8 : 1.5;
              r.skillCd = Math.max(0, r.skillCd - cdCut);
            }
            const burstPreset = r.carveTier >= 3 ? 'drift_purple' : r.carveTier === 2 ? 'drift_orange' : 'drift_blue';
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), burstPreset, 8 + r.carveTier * 3);
            if (r.playerSlot > 0) {
              if (r.playerSlot === 1) this.raceDrifts++;
              audio.playBoostChime();
              r.jiggleVelZ -= 10.5;
              if (r.carveTier >= 2) this.screenShake = Math.max(this.screenShake, r.carveTier === 3 ? 0.16 : 0.09);
              if (r.carveTier === 3) {
                this.hitStopTimer = Math.max(this.hitStopTimer, 0.036);
                this.setThought(r, '⚡超级漂移!', '#f3e8ff', 1.1);
              } else if (r.carveTier === 2) {
                this.setThought(r, '🔥橙火冲刺', '#ffedd5', 0.85);
              }
            }
          }
          r.carveCharge = 0;
          r.carveTier = 0;
        }

        // Terrain-distinct tactile footsteps & continuous surface trails (water spray, mud splats, snow glints, wood/stone taps!)
        r.stepSfxTimer = Math.max(0, r.stepSfxTimer - dt);
        if (r.yOffset <= 0.12 && Math.abs(r.speed) > 4.5 && !r.finished) {
          const surface: 'stone' | 'dirt' | 'water' | 'snow' | 'wood' | 'mud' = r.inWater
            ? 'water'
            : r.mudTimer > 0
              ? 'mud'
              : this.themeId === 'snow_onsen'
                ? 'snow'
                : this.themeId === 'seaside_harbor'
                  ? 'wood'
                  : this.themeId === 'akina_pass' || this.themeId === 'sakura_sky'
                    ? 'stone'
                    : 'dirt';
          if (r.playerSlot === 1 && r.stepSfxTimer <= 0) {
            r.stepSfxTimer = Math.max(0.14, 0.34 - Math.min(0.18, Math.abs(r.speed) * 0.008));
            audio.playTerrainStep(surface, surface === 'water' ? 0.08 : 0.045);
          }
          if (Math.random() < dt * (r.inWater ? 14 : r.mudTimer > 0 ? 11 : 4.5)) {
            const trailP =
              surface === 'water'
                ? 'splash'
                : surface === 'mud'
                  ? 'mud_splat'
                  : surface === 'snow'
                    ? 'drift_blue'
                    : 'crumbs';
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.1, 0)), trailP, 1);
          }
        }

        // Smooth stamina regeneration resumes ONLY after sprint burst finishes!
        // Blocked by Polar Bear's Frost-Lock; supercharged by Hedgehog's Time-Dilation!
        const hedgehogTimeActive = r.spec.id === 'hedgehog' && r.skillActiveTimer > 0;
        if (r.frostLockTimer > 0) {
          r.stamina = 0;
          r.spurTimer = 0;
        } else if (hedgehogTimeActive) {
          r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.staminaRegen * 2.4 * dt);
        } else if (!r.sprinting && r.spurRegenDelay <= 0 && r.pantTimer <= 0 && !isDiving) {
          const downhillRegen = slopeSin < -0.04 ? 1.45 : 1.0;
          const draftRegen = r.draftCharge > 0.35 ? 1.45 : 1.0;
          r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.staminaRegen * downhillRegen * draftRegen * dt);
        }

        // Belly-Dive Slide particles & slippery snow/mud extension!
        if (isDiving) {
          if (r.mudTimer > 0 || isSlippery) r.diveSlippery = true;
          if (Math.random() < dt * 22) {
            this.particles.emitBurst(
              r.pos.clone().add(new THREE.Vector3(0, 0.14, 0)),
              r.diveSlippery ? 'splash' : 'crumbs',
              1,
            );
          }
        }

        const absSpd = Math.abs(r.speed);
        const steerScale = absSpd > 1.8 ? 1 : Math.max(0.55, absSpd / 1.8);
        // Species-specific realistic corner carving + Shiba 1.9x Akina Rail-Grip Drift + Bull Straight-Line Lock!
        const carveMult = r.spec.id === 'bunny' ? 1.62 : r.spec.id === 'goose' ? 1.54 : 1.48;
        const shibaRailMult = r.spec.id === 'shiba' && r.skillActiveTimer > 0 ? 1.9 : 1.0;
        const bullLockMult = r.spec.id === 'bull' && r.skillActiveTimer > 0 ? 0.35 : 1.0;
        const turnMult = Math.max(shibaRailMult, isCarving ? carveMult : isDiving ? 1.18 : 1.0) * bullLockMult;
        r.yaw += r.steerSmooth * r.spec.turnRate * steerScale * turnMult * dt;

        // Very subtle straight-line stability assist when hands are off (and strong track-following guidance during 🚀 Firework Rocket!)
        if (r.rocketTimer > 0) {
          const roadYaw = Math.atan2(proj.frame.tangent.x, proj.frame.tangent.z);
          const centerPull = THREE.MathUtils.clamp(-proj.lateral * 0.08, -0.35, 0.35);
          const angleDiff = this.normalizeAngle(roadYaw + centerPull - r.yaw);
          r.yaw += angleDiff * Math.min(1, dt * (Math.abs(steerInput) > 0.2 ? 1.4 : 4.2));
          if (r.yOffset < 1.35) r.vy = Math.max(r.vy, 4.5);
          else if (r.vy < -0.25) r.vy = -0.25;
          if (Math.random() < dt * 26) {
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, r.yOffset + 0.35, 0)), Math.random() < 0.55 ? 'fire' : 'confetti', 2);
          }
        } else if (r.playerSlot > 0 && r.speed > 7.5 && !isDiving && Math.abs(steerInput) < 0.05) {
          const roadYaw = Math.atan2(proj.frame.tangent.x, proj.frame.tangent.z);
          const angleDiff = this.normalizeAngle(roadYaw - r.yaw);
          if (Math.abs(angleDiff) < 0.55) {
            r.yaw += angleDiff * Math.min(1, dt * 1.05);
          }
        }

        const onGrass = !onShortcutCorridor && Math.abs(proj.lateral) > this.track.halfWidth + 0.18;
        const pigRollActive = r.spec.id === 'pig' && r.skillActiveTimer > 0;
        const pandaRollActive = r.spec.id === 'panda' && r.skillActiveTimer > 0;
        const bullChargeActive = r.spec.id === 'bull' && r.skillActiveTimer > 0;
        const hamsterBallActive = r.spec.id === 'hamster' && r.skillActiveTimer > 0;
        const corgiDashActive = r.spec.id === 'corgi' && r.skillActiveTimer > 0;
        const gooseChargeActive = r.spec.id === 'goose' && r.skillActiveTimer > 0;
        const duckSurfActive = r.spec.id === 'duck' && r.skillActiveTimer > 0;
        const foxDashActive = r.spec.id === 'fox' && r.skillActiveTimer > 0;
        const penguinTorpedoActive = r.spec.id === 'penguin' && r.skillActiveTimer > 0;
        const shibaNitroActive = r.spec.id === 'shiba' && r.skillActiveTimer > 0;
        const owlCycloneActive = r.spec.id === 'owl' && r.skillActiveTimer > 0;
        const sheepShieldActive = r.spec.id === 'sheep' && r.skillActiveTimer > 0;
        const bunnyRocketActive = r.spec.id === 'bunny' && r.skillActiveTimer > 0;
        const catBlinkActive = r.spec.id === 'cat' && r.skillActiveTimer > 0;
        const frogSlingActive = r.spec.id === 'frog' && r.skillActiveTimer > 0;
        const immuneToSlow =
          r.chiliTimer > 0 ||
          r.rocketTimer > 0 ||
          r.ghostTimer > 0 ||
          r.feverTimer > 0 ||
          r.boostTimer > 0 ||
          isDiving ||
          r.skillActiveTimer > 0 ||
          r.yOffset > 0.35;

        // Per-track speed flavor + downhill rush + UPHILL SLOPE DRAG (negated by uphillImmune!) + Fox 2.2x slipstream!
        const downhillBonus = slopeSin < -0.04 && r.yOffset <= 0.15 ? Math.min(3.8, -slopeSin * 15.0) : 0;
        const uphillDrag =
          !r.spec.uphillImmune && !immuneToSlow && slopeSin > 0.035 && r.yOffset <= 0.15
            ? Math.min(3.4, slopeSin * 13.5)
            : 0;
        const draftBonus = r.draftCharge * 3.8 * r.spec.draftMult;
        let topSpd =
          r.spec.topSpeed +
          this.track.theme.speedBonus +
          downhillBonus -
          uphillDrag +
          draftBonus +
          (this.windBoostActive ? 1.5 : 0);
        // Stolen Celebrity Toupee Swag Bonus!
        if (r.stolenLoot === 'toupee') topSpd += 1.35;
        // Sunshower Rain & Duck Rule-Bending Cloudburst Flood!
        if (this.sunshowerActive && (r.spec.lovesWater || r.spec.lovesMud)) topSpd += 2.2;
        if (this.duckFloodTimer > 0) {
          if (r.spec.lovesWater) {
            // Prevent Duck double-dipping flood bonus on top of its own active surf speed!
            if (!duckSurfActive) topSpd += 3.4;
            r.stamina = Math.min(r.spec.maxStamina, r.stamina + 24 * dt);
          } else if (r.yOffset < 0.35 && !this.isShielded(r)) {
            topSpd *= 0.88;
            if (Math.random() < dt * 10) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 'splash', 1);
          }
        }
        // Slightly heavier if someone is piggyback riding on your back!
        const hasRider = this.racers.some((o) => o.ridingTarget === r.spec.id);
        if (hasRider) topSpd *= 0.9;

        if (r.playerSlot === 0) {
          const gap = playerProg - r.totalProgress;
          const rb = THREE.MathUtils.clamp(1 + gap * 0.0042, 0.9, 1.07);
          topSpd *= r.aiSkill * rb;
        }

        if (r.rocketTimer > 0) topSpd += 13.8;
        else if (r.chiliTimer > 0) topSpd += 9.5;
        else if (r.feverTimer > 0) topSpd += 8.2;
        else if (bullChargeActive) topSpd += 10.8;
        else if (frogSlingActive) topSpd += 9.6;
        else if (penguinTorpedoActive) topSpd += 9.4;
        else if (r.spec.id === 'hedgehog' && r.skillActiveTimer > 0) topSpd += 9.0;
        else if (pigRollActive) topSpd += 9.2;
        else if (pandaRollActive) topSpd += 9.2;
        else if (corgiDashActive) topSpd += 8.8;
        else if (bunnyRocketActive) topSpd += 9.0;
        else if (foxDashActive) topSpd += 8.4;
        else if (catBlinkActive) topSpd += 8.5;
        else if (gooseChargeActive) topSpd += 8.0;
        else if (owlCycloneActive) topSpd += 8.8;
        else if (duckSurfActive) topSpd += 8.9;
        else if (r.spec.id === 'polarbear' && r.skillActiveTimer > 0) topSpd += 8.8;
        else if (r.spec.id === 'hippo' && r.skillActiveTimer > 0) topSpd += 8.8;
        else if (r.spec.id === 'koala' && r.skillActiveTimer > 0) topSpd += 8.8;
        else if (shibaNitroActive) topSpd += 8.0 + Math.abs(r.steerSmooth) * 2.8;
        else if (sheepShieldActive) topSpd += 7.8;
        else if (r.spec.id === 'raccoon' && r.skillActiveTimer > 0) topSpd += 8.0;
        else if (r.spec.id === 'alpaca' && r.skillActiveTimer > 0) topSpd += 8.8;
        else if (hamsterBallActive) topSpd += 7.4;
        else if (r.spec.id === 'squirrel' && r.skillActiveTimer > 0) topSpd += 7.2;
        else if (r.spec.id === 'kangaroo' && r.skillActiveTimer > 0) topSpd += 6.8;
        else if (r.spec.id === 'flamingo' && r.skillActiveTimer > 0) topSpd += 6.6;
        else if (r.spec.id === 'capybara' && r.skillActiveTimer > 0) topSpd += 5.8;
        else if (r.boostTimer > 0) topSpd += 5.8;

        // Escalating Tap-to-Slap Combo Bonus (x1: +4.95 -> x6: +16.7 m/s!)
        if (r.sprinting) topSpd += 2.6 + Math.max(1, r.slapCombo) * 2.35;
        if (r.ghostTimer > 0) topSpd += 5.8;
        if (r.tinyTimer > 0) topSpd += 4.5;
        if (r.gliding) topSpd += 3.4;
        if (r.freezeTimer > 0) topSpd *= 0.56;

        // 8 SYSTEMIC EMERGENT ECOLOGICAL HABITAT CORRIDORS (4-tier affinity: master / adapt / struggle / blocked!)
        // Every animal reacts authentically & hilariously to each biome's physics!
        if (onShortcutCorridor && scProj) {
          const cor = scProj.corridor;
          const ck = cor.kind;
          const aff: EcoAffinity = r.feverTimer > 0 ? 'master' : getAnimalShortcutAffinity(r.spec, ck);
          if (aff !== 'blocked') {
            let entryMsg: string | null = null;
            if (ck === 'river_dive') {
              if (aff === 'master') {
                topSpd += r.spec.id === 'duck' ? 9.8 : 8.8;
                r.stamina = Math.min(r.spec.maxStamina, r.stamina + 68 * dt);
                r.pantTimer = 0;
                if (Math.random() < dt * 20) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), 'splash', 2);
                entryMsg = `🌊 水性大爆发！${r.spec.name}纵身潜入深水暗河狂飙回气!!`;
              } else {
                // Glider soaring across river lily pads!
                topSpd += 4.6;
                if (Math.random() < dt * 10) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 'splash', 1);
                entryMsg = `🪽 ${r.spec.name}展翅掠水滑翔飞越暗河!!`;
              }
            } else if (ck === 'bamboo_climb') {
              if (aff === 'master') {
                topSpd += r.spec.id === 'panda' ? 9.2 : 8.2;
                r.stamina = Math.min(r.spec.maxStamina, r.stamina + 48 * dt);
                r.pantTimer = 0;
                if (Math.random() < dt * 14) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'sparkles', 1);
                entryMsg = `🎋 飞檐走壁！${r.spec.name}在翠绿竹林天梯如履平地!!`;
              } else {
                topSpd += 4.5;
                entryMsg = `🪽 ${r.spec.name}借风掠过竹梢天梯!!`;
              }
            } else if (ck === 'burrow_warren') {
              if (aff === 'master') {
                topSpd += 8.0;
                r.stamina = Math.min(r.spec.maxStamina, r.stamina + 42 * dt);
                if (Math.random() < dt * 14) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 'sparkles', 1);
                entryMsg = `🕳️ 钻洞专家！${r.spec.name}丝滑穿梭萤火兔洞狂甩对手!!`;
              } else if (aff === 'adapt' || r.diveTimer > 0 || r.tinyTimer > 0) {
                topSpd += 4.8;
                entryMsg = r.diveTimer > 0
                  ? `🕳️ 漂亮贴地滑铲！${r.spec.name}弯腰极速钻穿兔洞!!`
                  : `🕳️ ${r.spec.name}低头敏捷穿过萤火兔洞！`;
              } else {
                // Giant heavyweights CAN enter — hilariously ducking & brushing mushrooms off ceiling!
                topSpd *= 0.8;
                r.squashY = Math.min(r.squashY, 0.78);
                if (Math.random() < dt * 8) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'crumbs', 1);
                entryMsg = `🕳️ 大块头弯腰挤进兔洞！按 [F/I] 滑铲就能贴地提速！`;
              }
            } else if (ck === 'boulder_smash') {
              if (aff === 'master') {
                topSpd += 8.0;
                r.stamina = Math.min(r.spec.maxStamina, r.stamina + 38 * dt);
                if (Math.random() < dt * 14) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 'crumbs', 2);
                entryMsg = `🪨 重装无双！${r.spec.name}横冲直撞碾碎巨石堡垒!!`;
              } else if (aff === 'adapt') {
                topSpd += 4.6;
                entryMsg = `🪨 轻功飞跃！${r.spec.name}轻松跳越巨石路障抄近路!!`;
              } else {
                topSpd += 1.6;
                entryMsg = `🪨 闯入巨石破墙路！快起跳躲避木箱或开大招破墙！`;
              }
            } else if (ck === 'sky_thermal') {
              if (aff === 'master') {
                topSpd += r.spec.id === 'owl' ? 9.0 : 7.6;
                if (Math.random() < dt * 14) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 'bubbles', 1);
                entryMsg = `💨 制空之王！${r.spec.name}御风横跨三座云端浮岛!!`;
              } else if (aff === 'adapt') {
                topSpd += 4.6;
                entryMsg = `💨 极限跳台！${r.spec.name}踩跳菇冲过云端断桥!!`;
              } else {
                topSpd += 1.5;
                entryMsg = `💨 体重沉沉登云桥！精准踩跳菇冲刺飞跃断崖！`;
              }
            } else if (ck === 'glacier_slide') {
              if (aff === 'master') {
                topSpd += r.spec.id === 'penguin' ? 9.8 : 8.8;
                r.stamina = Math.min(r.spec.maxStamina, r.stamina + 40 * dt);
                if (Math.random() < dt * 18) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 'splash', 2);
                entryMsg = `🧊 极地霸主！${r.spec.name}在冰川半管赛道零阻极限飞驰!!`;
              } else if (aff === 'adapt' || r.diveTimer > 0) {
                topSpd += r.diveTimer > 0 ? 5.2 : 4.6;
                if (Math.random() < dt * 12) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.18, 0)), 'splash', 1);
                entryMsg = r.diveTimer > 0
                  ? `🧊 聪明肚皮冰滑！${r.spec.name}把冰道当雪橇丝滑狂飙!!`
                  : `🧊 ${r.spec.name}冰面高速漂移切线！`;
              } else {
                // Authentic slippery Bambi-on-ice wobble unless they belly-slide!
                r.lateralVel += Math.sin(this.elapsed * 9 + r.walkPhase) * 5.2 * dt;
                if (Math.random() < dt * 10) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.15, 0)), 'splash', 1);
                entryMsg = `🧊 冰道脚滑打漂啦！按 [F/I] 肚皮贴地滑铲瞬间丝滑提速！`;
              }
            } else if (ck === 'mud_geyser') {
              if (aff === 'master') {
                topSpd += 8.4;
                r.stamina = r.spec.maxStamina;
                r.pantTimer = 0;
                if (Math.random() < dt * 16) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), 'crumbs', 2);
                entryMsg = `🟤 泥巴SPA！${r.spec.name}泡进温泉泥沼满体力狂飙!!`;
              } else if (aff === 'adapt' || r.yOffset > 0.35) {
                topSpd += 5.0;
                entryMsg = `🟤 凌波微步！${r.spec.name}连踩放屁垫腾空掠过泥潭!!`;
              } else {
                topSpd *= 0.75;
                if (Math.random() < dt * 10) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.15, 0)), 'crumbs', 1);
                entryMsg = `🟤 温泉泥黏脚减速！连踩粉色放屁垫跳着走还能抢 5 颗苹果！`;
              }
            } else {
              // alpine_ridge: Real Uphill Climb vs Thrilling Downhill Summit Plunge!
              if (aff === 'master') {
                topSpd += r.spec.id === 'sheep' ? 9.0 : 8.2;
                r.stamina = Math.min(r.spec.maxStamina, r.stamina + 46 * dt);
                entryMsg = `⛰️ 登山健将！${r.spec.name}征服羊肠峭壁极速冲顶!!`;
              } else if (aff === 'adapt') {
                topSpd += 4.4;
                entryMsg = `⛰️ ${r.spec.name}灵巧翻越悬崖石阶抄近路!!`;
              } else if (scProj.t < 0.52) {
                // Uphill climb struggle (authentic sweat!)
                topSpd *= 0.78;
                if (Math.random() < dt * 8) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'splash', 1);
                entryMsg = `⛰️ 陡坡爬山呼哧带喘！咬牙冲过山顶下坡就疯狂提速！`;
              } else {
                // Downhill gravity plunge reward!
                topSpd += 5.8;
                if (Math.random() < dt * 12) this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), 'cream', 1);
                entryMsg = `⛰️⚡ 冲过山顶重力俯冲！下坡狂飙加速飞出峭壁!!`;
              }
            }

            if (r.playerSlot > 0 && r.laneFeedbackCd <= 0 && scProj.t > 0.09 && scProj.t < 0.36 && entryMsg) {
              r.laneFeedbackCd = 3.2;
              if (aff === 'master' || aff === 'adapt') audio.playBoostChime();
              this.setThought(r, cor.icon, aff === 'struggle' ? '#fef3c7' : '#dcfce7', 1.1);
            }
          }
        }

        if (r.spec.lovesMud && r.mudTimer > 0) topSpd += 5.2;
        else if (!immuneToSlow) {
          if (r.mudTimer > 0) topSpd *= r.spec.uphillImmune ? 0.86 : 0.6;
          else if (onGrass) topSpd *= 0.85;
        }

        // Authentic Diverse Road Conditions: Tri-Modal Swim/Glide/Dry-Bridge Crossings, Washboard Bumps & Crosswinds!
        r.inWater =
          onShortcutCorridor && scProj !== null && (scProj.corridor.kind === 'river_dive' || scProj.corridor.kind === 'mud_geyser');
        for (const zone of this.track.roadZones) {
          if (proj.s < zone.sStart || proj.s > zone.sEnd) continue;
          if (zone.kind === 'tri_crossing') {
            const bSide = zone.bridgeSide ?? 1;
            const onDryBridge = bSide > 0 ? proj.lateral > 1.85 : proj.lateral < -1.85;
            if (r.yOffset > 0.45) {
              // 🪽 Aerial Glide Route: flyers & jumpers soar across the crossing with high aerial efficiency!
              if (r.spec.canGlide || r.spec.canDoubleJump) {
                topSpd += 5.2;
              }
            } else if (!onDryBridge) {
              r.inWater = true;
              // 🌊 Swim-Direct Water Channel: swimmers surge (+25%), land animals wade slower (-20%)!
              if (Math.random() < dt * 16) {
                this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.16, 0)), 'splash', 1);
              }
              if (r.spec.lovesWater) {
                topSpd += 5.4;
                r.stamina = Math.min(r.spec.maxStamina, r.stamina + dt * 16);
              } else if (!immuneToSlow) {
                topSpd *= 0.78;
              }
            }
          } else if (zone.kind === 'washboard' && r.yOffset < 0.25) {
            // Corrugated Harvest / Dune Washboard Bumps: bouncy suspension & rumble!
            const wavePhase = Math.sin(proj.s * 1.9);
            if (wavePhase > 0.65 && r.yOffset <= 0.05 && r.speed > 7) {
              r.vy = Math.max(r.vy, 3.2);
              if (Math.random() < 0.35) {
                this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.12, 0)), 'crumbs', 1);
              }
            }
            if (!r.spec.uphillImmune && !immuneToSlow) topSpd *= 0.91;
          } else if (zone.kind === 'crosswind') {
            // Sideways Sea-Breeze / Mountain / Sakura Crosswind pushing racers laterally!
            const wDir = zone.windDir ?? 1;
            const push = r.spec.uphillImmune ? 2.6 : r.gliding ? 7.4 : 5.2;
            r.lateralVel += wDir * push * dt;
          } else if (zone.kind === 'gutter_boost' && r.yOffset < 0.25 && Math.abs(proj.lateral) >= 4.75) {
            // 🏔️ Authentic Akina Pass Drainage Gutter-Hook Technique (秋名山排水渠过弯!!):
            // Hugging the concrete inner drainage trench hooks your wheels into the corner -> +5.5 speed, tight grip & stamina regen!
            topSpd += 5.5;
            r.speed = Math.min(topSpd + 3.0, r.speed + 9.5 * dt);
            r.lateralVel *= Math.max(0.55, 1 - dt * 5.2);
            if (r.frostLockTimer <= 0) {
              r.stamina = Math.min(r.spec.maxStamina, r.stamina + 18 * dt);
            }
            if (r.zenSilenceTimer <= 0) {
              r.skillCd = Math.max(0, r.skillCd - 0.65 * dt);
            }
            if (Math.random() < dt * (r.playerSlot > 0 ? 18 : 6)) {
              this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.16, 0)), 'sparkles', 1);
            }
            if (r.playerSlot > 0 && r.thoughtTimer <= 0.25 && r.speed > 13) {
              this.setThought(r, '🔥 排水渠过弯', '#fef3c7', 1.1);
            }
          }
        }

        // Authentic Steep-Slope Physics (thrilling downhill surge vs real uphill effort!)
        if (slopeSin < -0.05) {
          topSpd += Math.min(5.6, -slopeSin * 16.5);
        } else if (slopeSin > 0.06 && !r.spec.uphillImmune && !immuneToSlow) {
          topSpd *= Math.max(0.82, 1 - slopeSin * 0.68);
        }

        if (r.pantTimer > 0) topSpd *= 0.66;

        if (isDiving) {
          // Physically realistic belly slide:
          // - Flat ground NEVER accelerates; friction naturally slows you down!
          // - Penguin (slideMaster) has 70% lower belly-slide friction for ultra-long glides!
          // - Downhill slopes pull you faster naturally via gravity (real sled physics)!
          const baseFriction = r.spec.slideMaster
            ? 0.34
            : r.diveSlippery
              ? 0.38
              : r.spec.id === 'corgi'
                ? 1.1
                : 1.48;
          if (slopeSin < -0.04) {
            const gravAccel = Math.min(11.0, -slopeSin * 27.0);
            const maxSledSpd = r.spec.topSpeed + this.track.theme.speedBonus + 5.5;
            r.speed = Math.min(maxSledSpd, r.speed + (gravAccel - baseFriction * 1.8) * dt);
          } else {
            const uphillSlideDrag = slopeSin > 0.02 ? slopeSin * 7.5 : 0;
            r.speed = Math.max(0, r.speed * Math.max(0, 1 - dt * (baseFriction + uphillSlideDrag)));
          }
        } else if (throttle > 0) {
          const lowEndPunch = r.speed < r.spec.topSpeed * 0.72 ? 1.24 : 1.0;
          const acc =
            (r.chiliTimer > 0 || r.feverTimer > 0 || r.boostTimer > 0 ? r.spec.accel * 1.95 : r.spec.accel * lowEndPunch) +
            downhillBonus * 1.2 +
            draftBonus * 0.6;
          // Realistic mild scrub friction while carving (Shiba during Akina Rail-Drift loses ZERO speed!)
          const carveScrub = shibaNitroActive ? 1.02 : r.spec.carveTurbo ? 0.975 : isSlippery ? 0.96 : 0.93;
          const analogScale = throttle >= 0.88 ? 1.0 : 0.42 + 0.66 * throttle;
          const effectiveTop = (isCarving ? topSpd * carveScrub : topSpd) * analogScale;
          if (r.speed < effectiveTop) r.speed = Math.min(effectiveTop, r.speed + acc * Math.max(0.48, throttle) * dt);
          else r.speed += (effectiveTop - r.speed) * Math.min(1, dt * (isCarving ? 3.2 : 2.4));
        } else if (throttle < 0) {
          // Crisp braking when moving forward, then smooth reverse waddle down to -7.8!
          const brakeRate = r.speed > 0.5 ? 44 : 24;
          const revCap = -7.8 * Math.min(1, Math.abs(throttle) / 0.85);
          if (r.speed > 3.5 && Math.random() < dt * 16) {
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.14, 0)), 'cream', 1);
          }
          r.speed = Math.max(revCap, r.speed + brakeRate * throttle * dt);
        } else {
          r.speed *= Math.max(0, 1 - dt * 1.9);
          if (Math.abs(r.speed) < 0.08) r.speed = 0;
        }
      }

      const fwdX = Math.sin(r.yaw);
      const fwdZ = Math.cos(r.yaw);
      const rightX = -Math.cos(r.yaw);
      const rightZ = Math.sin(r.yaw);

      r.pos.x += (fwdX * r.speed + rightX * r.lateralVel) * dt;
      r.pos.z += (fwdZ * r.speed + rightZ * r.lateralVel) * dt;
      r.lateralVel *= Math.max(0, 1 - dt * (isSlippery ? 5.6 : 8.2));

      // 1) MATHEMATICALLY SEAMLESS UNION BOUNDARY (Main Road ∪ Open Ecological Corridors)!
      // Exact flush-to-fence radius (`halfWidth + 0.92 - rRad`) so ZERO animals clip into white rails or hit air!
      const rRad = this.getRacerHitRadius(r);
      const afterProj = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS);
      const afterSc = this.track.projectToShortcut(r.pos.x, r.pos.z);
      const maxRoadLat = this.track.halfWidth + 0.92 - rRad;
      const insideMainRoad = Math.abs(afterProj.lateral) <= maxRoadLat;
      // Flared entrance/exit funnel at t < 0.09 or t > 0.91 so entering/exiting shortcuts NEVER pinches or snags!
      const mouthFlare = afterSc && (afterSc.t < 0.09 || afterSc.t > 0.91) ? 1.65 : 0;
      const corMaxLat = afterSc ? afterSc.corridor.halfWidth + mouthFlare - rRad * 0.55 : 0;
      const allowedInAfterSc =
        afterSc !== null && (canAnimalPassShortcut(r.spec, afterSc.corridor.kind) || r.feverTimer > 0);

      // Only truly impossible biological barriers (`blocked`: cliff-drop deep river for non-swimmers/non-gliders,
      // vertical bamboo canopy for non-climbers/non-gliders) perform comic bounce-back rescue!
      if (
        afterSc &&
        !allowedInAfterSc &&
        !insideMainRoad &&
        afterSc.t > 0.045 &&
        afterSc.t < 0.94 &&
        Math.abs(afterSc.lateral) < afterSc.corridor.halfWidth + 1.8
      ) {
        const cor = afterSc.corridor;
        const safeSign = Math.sign(afterProj.lateral) || cor.sideSign;
        const safeLat = safeSign * Math.max(1.0, this.track.halfWidth - 2.3);
        r.pos.x = afterProj.frame.point.x + afterProj.frame.right.x * safeLat;
        r.pos.z = afterProj.frame.point.z + afterProj.frame.right.z * safeLat;
        r.pos.y = afterProj.frame.y;
        const roadYaw = Math.atan2(afterProj.frame.tangent.x, afterProj.frame.tangent.z);
        r.yaw = roadYaw;
        r.lateralVel = -safeSign * 4.2;
        r.speed = Math.max(7.2, r.speed * 0.58);
        if (r.laneFeedbackCd <= 0) {
          r.laneFeedbackCd = 2.6;
          if (cor.kind === 'river_dive') {
            r.vy = 9.2;
            r.squashY = 1.24;
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'splash', 16);
            this.setThought(r, '🛟💦', '#e0f2fe', 1.6);
            if (r.playerSlot > 0) {
              audio.playPoolSplash();
              audio.playSpringBoing();
            }
          } else {
            r.vy = 5.6;
            r.squashY = 0.72;
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'crumbs', 12);
            this.setThought(r, '🎋💨', '#dcfce7', 1.6);
            if (r.playerSlot > 0) audio.playBananaSlip();
          }
          if (r.playerSlot > 0) {
            audio.playAnimalVoice(r.spec.id);
            this.screenShake = Math.max(this.screenShake, 0.14);
            this.cb.onWhisper(cor.rejectMsg);
          }
        }
      }

      const insideShortcut = afterSc !== null && allowedInAfterSc && Math.abs(afterSc.lateral) <= corMaxLat;

      // Pure LATERAL-ONLY overshoot slide (NEVER overwrites forward tangential progress => ZERO wall/shortcut sticking!)
      if (!insideMainRoad && !insideShortcut) {
        const roadOver = Math.abs(afterProj.lateral) - maxRoadLat;
        const scOver = afterSc && allowedInAfterSc ? Math.abs(afterSc.lateral) - corMaxLat : Infinity;
        if (afterSc && allowedInAfterSc && scOver < roadOver) {
          const cSign = Math.sign(afterSc.lateral) || 1;
          const push = Math.max(0, scOver);
          r.pos.x -= afterSc.frame.right.x * cSign * push;
          r.pos.z -= afterSc.frame.right.z * cSign * push;
          const corYaw = Math.atan2(afterSc.frame.tangent.x, afterSc.frame.tangent.z);
          const outwardDot = fwdX * afterSc.frame.right.x * cSign + fwdZ * afterSc.frame.right.z * cSign;
          if (outwardDot > 0.05) {
            r.yaw = this.lerpAngle(r.yaw, corYaw, Math.min(1, dt * 11.0));
          }
          if (r.lateralVel * cSign > 0) r.lateralVel = -r.lateralVel * 0.2;
        } else {
          const sign = Math.sign(afterProj.lateral) || 1;
          const push = Math.max(0, roadOver);
          r.pos.x -= afterProj.frame.right.x * sign * push;
          r.pos.z -= afterProj.frame.right.z * sign * push;
          const roadYaw = Math.atan2(afterProj.frame.tangent.x, afterProj.frame.tangent.z);
          const outwardDot = fwdX * afterProj.frame.right.x * sign + fwdZ * afterProj.frame.right.z * sign;
          if (outwardDot > 0.06) {
            r.yaw = this.lerpAngle(r.yaw, roadYaw, Math.min(1, dt * 10.5));
            r.speed = Math.max(5.5, r.speed * Math.max(0.88, 1 - outwardDot * 0.12));
            if (outwardDot > 0.36 && r.speed > 7.5 && r.wallThudCd <= 0) {
              r.wallThudCd = 0.45;
              r.squashY = 0.84;
              r.lateralVel -= sign * 2.4;
              this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'crumbs', 4);
              if (r.playerSlot > 0) {
                audio.playWallThud(Math.min(1.4, r.speed / 16));
                this.screenShake = Math.max(this.screenShake, 0.08);
              }
            }
          }
          if (r.lateralVel * sign > 0) r.lateralVel = -r.lateralVel * 0.25;
        }
      }

      // 2) True 3D World-Y Zero-Snag Solid Obstacle Collision (skipped inside shortcut corridors so animals NEVER snag!)
      const rWorldY = r.pos.y + r.yOffset;
      const rHeight = r.spec.bodyHeight * (r.feverTimer > 0 ? 1.44 : r.tinyTimer > 0 ? 0.64 : 1.0);
      if (!insideShortcut) {
        for (const col of this.track.solidColliders) {
          if (rWorldY > col.y + col.height + 0.12 || rWorldY + rHeight < col.y - 0.1) continue;
          const cdx = r.pos.x - col.x;
          const cdz = r.pos.z - col.z;
          const minSep = rRad + col.radius;
          const dSq = cdx * cdx + cdz * cdz;
          if (dSq < minSep * minSep && dSq > 0.00001) {
            const d = Math.sqrt(dSq);
            const nx = cdx / d;
            const nz = cdz / d;
            const pen = minSep - d;
            r.pos.x += nx * (pen + 0.04);
            r.pos.z += nz * (pen + 0.04);
            const inward = -(fwdX * nx + fwdZ * nz);
            if (inward > 0.12) {
              const sideSign = rightX * nx + rightZ * nz >= 0 ? 1 : -1;
              r.lateralVel += sideSign * Math.max(5.2, inward * 8.0);
              r.yaw = this.lerpAngle(r.yaw, r.yaw + sideSign * 0.35, Math.min(1, dt * 10));
              if (r.wallThudCd <= 0) {
                r.wallThudCd = 0.45;
                r.speed = Math.max(5.5, r.speed * Math.max(0.68, 1 - inward * 0.32));
                r.squashY = 0.84;
                this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.45, 0)), 'crumbs', 4);
                if (r.playerSlot > 0) {
                  audio.playWallThud(Math.min(1.4, inward * r.speed * 0.09));
                  this.screenShake = Math.max(this.screenShake, 0.08);
                }
              }
            }
          }
        }
      }

      const finalSc = this.track.projectToShortcut(r.pos.x, r.pos.z);
      const finalProj = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS);
      // Hard lateral velocity & post-collider boundary guard so NO animal can EVER get flung off-road or off-cliff!
      r.lateralVel = THREE.MathUtils.clamp(r.lateralVel, -14.0, 14.0);
      const allowedInFinalSc =
        finalSc !== null &&
        (canAnimalPassShortcut(r.spec, finalSc.corridor.kind) ||
          (r.feverTimer > 0 && (!finalSc.corridor.elevated || r.yOffset > 0.75 || finalSc.frame.y <= r.pos.y + 1.5)));
      const inSafeScFinal =
        finalSc !== null && allowedInFinalSc && Math.abs(finalSc.lateral) <= finalSc.corridor.halfWidth + 1.5;
      if (!inSafeScFinal && Math.abs(finalProj.lateral) > maxRoadLat + 0.15) {
        const sgn = Math.sign(finalProj.lateral) || 1;
        const clampedLat = sgn * maxRoadLat;
        r.pos.x = finalProj.frame.point.x + finalProj.frame.right.x * clampedLat;
        r.pos.z = finalProj.frame.point.z + finalProj.frame.right.z * clampedLat;
        if (r.lateralVel * sgn > 0) r.lateralVel = 0;
      }
      if (
        finalSc &&
        allowedInFinalSc &&
        finalSc.t > 0.03 &&
        finalSc.t < 0.97 &&
        Math.abs(finalSc.lateral) < finalSc.corridor.halfWidth + 1.4 &&
        (Math.abs(finalProj.lateral) > this.track.halfWidth - 1.2 || finalSc.t > 0.12)
      ) {
        const inSkyGap = Boolean(
          finalSc.corridor.gaps && finalSc.corridor.gaps.some(([a, b]) => finalSc.t > a && finalSc.t < b),
        );
        if (inSkyGap) {
          // Real Mid-Air Sky-Bridge Chasm! Jumping/gliding sails across; walking off drops cleanly below!
          const worldY = r.pos.y + r.yOffset;
          const groundY = finalProj.frame.y;
          r.pos.y = groundY;
          r.yOffset = Math.max(0, worldY - groundY);
        } else {
          const prevGround = r.pos.y;
          const nextGround = finalSc.frame.y;
          // Preserve smooth airborne arc when landing from a sky-gap jump onto Island 2 / Island 3!
          if (r.yOffset > 0.15 && nextGround > prevGround + 0.4) {
            const worldY = prevGround + r.yOffset;
            if (worldY >= nextGround - 1.35) {
              r.pos.y = nextGround;
              r.yOffset = Math.max(0, worldY - nextGround);
            } else {
              // Dropped underneath an elevated sky island -> instant cloud parachute rescue back onto main road!
              r.pos.copy(finalProj.frame.point);
              r.pos.y = finalProj.frame.y;
              r.yOffset = 1.6;
              r.vy = 2.0;
              r.yaw = Math.atan2(finalProj.frame.tangent.x, finalProj.frame.tangent.z);
              r.speed = Math.max(9.0, r.speed);
              if (r.playerSlot === 1) this.snapCameraNear(r);
              this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'cream', 8);
              if (r.playerSlot > 0 && r.laneFeedbackCd <= 0) {
                r.laneFeedbackCd = 2.5;
                audio.playSpringBoing();
                this.cb.onWhisper('☁️ 失足跌落浮空云桥！降落伞火速送回主赛道!!');
              }
            }
          } else if (finalSc.corridor.elevated && nextGround > prevGround + 1.8 && r.yOffset <= 0.15) {
            // Walked underneath an elevated sky deck from ground level -> cleanly return to main road!
            r.pos.copy(finalProj.frame.point);
            r.pos.y = finalProj.frame.y;
            r.yaw = Math.atan2(finalProj.frame.tangent.x, finalProj.frame.tangent.z);
            r.speed = Math.max(9.0, r.speed);
            if (r.playerSlot === 1) this.snapCameraNear(r);
          } else if (finalSc.corridor.kind === 'river_dive' && nextGround < prevGround - 0.22) {
            // Authentic Cliff-Drop Dive off the pier board into the sunken turquoise canyon river (bounded delta!)
            const dropDelta = Math.min(4.2, prevGround - nextGround);
            r.pos.y = nextGround;
            r.yOffset = Math.min(8.5, r.yOffset + dropDelta);
          } else {
            r.pos.y = nextGround;
          }
        }
      } else {
        r.pos.y = finalProj.frame.y;
      }

      // Sloped Wooden Stunt Jump Ramps (`飞跃跳台`): smooth climb up wedge + thrilling launch at the lip!
      for (const ramp of this.track.stuntRamps) {
        const dx = r.pos.x - ramp.pos.x;
        const dz = r.pos.z - ramp.pos.z;
        const along = dx * ramp.tangent.x + dz * ramp.tangent.z;
        const lat = dx * ramp.right.x + dz * ramp.right.z;
        if (Math.abs(lat) <= ramp.halfWidth + 0.35 && along >= -ramp.length * 0.52 && along <= ramp.length * 0.56) {
          const frac = THREE.MathUtils.clamp((along + ramp.length * 0.5) / ramp.length, 0, 1);
          const rampY = ramp.pos.y + (frac * frac * 0.65 + frac * 0.35) * ramp.height;
          if (r.pos.y + r.yOffset <= rampY + 0.65) {
            r.pos.y = Math.max(r.pos.y, rampY);
            r.slopePitch = -0.32;
            if (frac >= 0.78 && r.speed > 7.5 && r.vy < ramp.launchVy * 0.65) {
              const glideBonus = r.spec.canGlide ? 1.8 : 0;
              r.vy = (this.track.theme.lowGravity ? ramp.launchVy * 1.1 : ramp.launchVy) + glideBonus;
              r.speed = Math.max(r.speed, r.spec.topSpeed + 4.4);
              r.squashY = 1.3;
              r.airborneFromRamp = true;
              r.trickReady = true;
              audio.playSpringBoing();
              this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 'confetti', 12);
              if (r.playerSlot > 0 && r.laneFeedbackCd <= 0) {
                r.laneFeedbackCd = 2.6;
                this.cb.onWhisper(
                  r.spec.canGlide
                    ? `🪽 ${r.spec.name}冲上飞跃跳台！长按 Space 滑翔飞跃全程!!`
                    : `🚀 飞跃跳台起飞！空中按 Space 耍翻滚特技落地加速!!`,
                );
              }
            }
          }
        }
      }

      // Vertical Jump, Sakura Sky Low-Gravity, Goose Gliding, Squash Landing & Input Buffering!
      r.gliding = false;
      const wasAirborne = r.prevAirborne;
      const baseGrav = this.track.theme.lowGravity ? 15.8 : 26.0;
      const hedgehogGravMult = r.spec.id === 'hedgehog' && r.skillActiveTimer > 0 ? 1.45 : 1.0;
      const gravity = (this.flamingoLowGravTimer > 0 ? baseGrav * 0.48 : baseGrav) * hedgehogGravMult;
      if (r.yOffset > 0 || r.vy !== 0) {
        r.prevAirborne = true;
        const holdGlide =
          r.spec.canGlide &&
          r.yOffset > 0.25 &&
          r.vy <= 0.5 &&
          ((r.playerSlot > 0 && holdSpace) || (r.playerSlot === 0 && r.yOffset > 0.9));

        if (holdGlide) {
          r.gliding = true;
          const glideFallCap = this.track.theme.lowGravity ? -1.05 : -1.85;
          r.vy = Math.max(r.vy - (this.track.theme.lowGravity ? 4.2 : 6.5) * dt, glideFallCap);
          if (r.playerSlot > 0 && r.flapSfxTimer <= 0) {
            r.flapSfxTimer = 0.26;
            audio.playWingFlap();
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, r.yOffset + 0.3, 0)), 'cream', 1);
          }
        } else {
          r.vy -= gravity * dt;
        }

        const preImpactVy = Math.abs(r.vy);
        r.vy = THREE.MathUtils.clamp(r.vy, -26, 13.8);
        r.yOffset += r.vy * dt;
        // Hard altitude ceiling so stacked springs/wind/low-gravity NEVER launch an animal out of view!
        if (r.yOffset > 6.2) {
          r.yOffset = 6.2;
          if (r.vy > 0) r.vy = 0;
        }
        if (r.yOffset <= 0) {
          r.yOffset = 0;
          r.vy = 0;
          r.gliding = false;
          r.prevAirborne = false;
          r.airborneFromRamp = false;
          r.trickReady = false;
          r.doubleJumpReady = r.spec.canDoubleJump;
          if (wasAirborne && preImpactVy > 3.2) {
            if (r.launchedTimer > 0 && !r.launchedSplatDone) {
              // Comical Party-Animals double-bounce cartoon splat upon crashing back to earth!
              if (!r.ragdollBounceDone && preImpactVy > 6.4) {
                r.ragdollBounceDone = true;
                r.vy = 3.8;
                r.yOffset = 0.08;
                r.squashY = 0.56;
                r.squashVel = 4.6;
                r.jiggleVelX += (Math.random() < 0.5 ? -1 : 1) * 14;
                r.jiggleVelZ += 12;
                audio.playSoftImpact(1.25);
                this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 'slip_stars', 8);
              } else {
                r.launchedSplatDone = true;
                r.ragdollBounceDone = false;
                r.squashY = 0.54;
                r.squashVel = -3.2;
                r.jiggleVelZ += 10;
                audio.playSoftImpact(1.0);
                this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.16, 0)), 'crumbs', 12);
                this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.45, 0)), 'slip_stars', 8);
              }
            } else {
              r.squashY = Math.max(0.68, 1.0 - preImpactVy * 0.026);
              r.jiggleVelZ += preImpactVy * 0.72;
              if (r.playerSlot === 1) {
                audio.playTerrainStep(r.inWater ? 'water' : this.themeId === 'snow_onsen' ? 'snow' : 'dirt', 0.095);
              }
              if (preImpactVy > 5.0) {
                this.particles.emitBurst(
                  r.pos.clone().add(new THREE.Vector3(0, 0.12, 0)),
                  r.inWater ? 'splash' : r.mudTimer > 0 ? 'mud_splat' : 'crumbs',
                  6,
                );
              }
            }
          }
          if (r.trickQueued) {
            r.trickQueued = false;
            r.boostTimer = Math.max(r.boostTimer, r.spec.id === 'bunny' ? 1.65 : 1.45);
            r.speed = Math.max(r.speed, r.spec.topSpeed + 6.5);
            r.squashY = 0.78;
            r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.50);
            if (r.zenSilenceTimer <= 0) r.skillCd = Math.max(0, r.skillCd - 3.0);
            if (r.spec.id === 'bunny' || r.spec.id === 'frog') {
              const rad = r.skillActiveTimer > 0 ? 6.5 : 4.2;
              r.honkAnim = 0.45;
              this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 'confetti', 14);
              for (const o of this.racers) {
                if (o !== r && o.pos.distanceTo(r.pos) < rad) {
                  this.applyStun(o, 0.95, 7.6, r.spec.id === 'bunny' ? '🥕' : '🐸');
                  o.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 6.8;
                  if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
                }
              }
            }
            if (r.playerSlot > 0) {
              if (r.playerSlot === 1) {
                this.playerBoostCount++;
                this.advanceBounty('air_trick');
              }
              audio.playBoostChime();
            }
          }
          // Bunny Moon Triple-Hop: automatically springs into next carrot-firing moon hop!
          if (r.spec.id === 'bunny' && r.bunnyHopsLeft > 0) {
            r.bunnyHopsLeft--;
            r.vy = 13.6;
            r.flipTimer = 0.58;
            r.trickQueued = true;
            r.squashY = 1.32;
            audio.playSpringBoing();
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 'confetti', 12);
            const projB = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS);
            const mC = createMiniCarrotMesh();
            mC.scale.setScalar(1.85);
            const sPos = r.pos.clone().add(new THREE.Vector3(Math.sin(r.yaw) * 1.8, 0.6, Math.cos(r.yaw) * 1.8));
            mC.position.copy(sPos);
            this.scene.add(mC);
            this.pumpkins.push({
              id: this.hazardSeq++,
              s: (projB.s + 2.0) % this.track.totalLength,
              lateral: projB.lateral,
              speed: 40.0,
              life: 3.0,
              pos: sPos,
              mesh: mC,
              ownerSpecies: r.spec.id,
            });
          } else if (r.jumpBufferTimer > 0 && r.spinTimer <= 0 && r.bubbleTimer <= 0) {
            // Execute buffered Space jump IMMEDIATELY upon touching down!
            this.triggerJumpFor(r);
          }
        }
      } else {
        r.prevAirborne = false;
      }

      // Apple & Box Magnet Vacuum (18m Item Vacuum OR Raccoon 16m Thief Vacuum OR Hamster 14m Quantum Ball OR Sheep Shield!)
      if (
        r.magnetTimer > 0 ||
        ((r.spec.id === 'hamster' || r.spec.id === 'sheep' || r.spec.id === 'raccoon') && r.skillActiveTimer > 0)
      ) {
        const pullR =
          r.magnetTimer > 0
            ? 18.0
            : r.spec.id === 'raccoon' && r.skillActiveTimer > 0
              ? 16.0
              : r.spec.id === 'hamster' && r.skillActiveTimer > 0
                ? 14.0
                : 9.5;
        for (const ap of this.track.apples) {
          if (ap.respawnTimer > 0) continue;
          if (ap.pos.distanceTo(r.pos) < pullR) this.collectApple(r, ap);
        }
        for (let di = this.droppedApples.length - 1; di >= 0; di--) {
          const da = this.droppedApples[di];
          if (da.pos.distanceTo(r.pos) < pullR) {
            this.collectApple(r, { respawnTimer: 0, mesh: da.mesh, pos: da.pos });
            this.scene.remove(da.mesh);
            this.droppedApples.splice(di, 1);
          }
        }
        if (r.magnetTimer > 0 && !r.heldItem) {
          for (const box of this.track.itemBoxes) {
            if (box.respawnTimer <= 0 && box.pos.distanceTo(r.pos) < 13.5) {
              box.respawnTimer = 4.2;
              box.mesh.visible = false;
              r.heldItem = this.rollComedyItem(r);
              if (r.playerSlot > 0) {
                audio.playPickup();
              }
              break;
            }
          }
        }
      }

      this.checkTrackTriggers(r, dt);

      if (r.chiliTimer > 0 && Math.random() < dt * (r.playerSlot > 0 ? 12 : 4)) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'fire', 1);
      }
      if (r.ghostTimer > 0 && Math.random() < dt * (r.playerSlot > 0 ? 8 : 3)) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 'bubbles', 1);
      }
      if (r.freezeTimer > 0 && Math.random() < dt * 6) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.65, 0)), 'splash', 1);
      }
      if (r.feverTimer > 0 && Math.random() < dt * (r.playerSlot > 0 ? 8 : 3)) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'sparkles', 1);
      }

      // NaN / Infinity physics invariant safeguard: NEVER allow a bad coordinate to vanish an animal or poison camera!
      this.sanitizeRacerState(r);

      // Broadcast local player pose to Online Room during BOTH racing AND finished phases so rank/finish always syncs!
      if (r.playerSlot === 1 && this.onlineClient.isConnected() && (this.phase === 'racing' || this.phase === 'finished')) {
        this.sendLocalPose(r, false);
      }

      this.animateRacer(r, r.steerSmooth, dt);
    }

    // Host broadcasts authoritative AI bot states at 15Hz so ALL online players see 100% identical rankings!
    if (isOnline && onlineSnap.isHost && (this.phase === 'racing' || this.phase === 'finished')) {
      const botPoses: HostBotPose[] = [];
      for (const br of this.racers) {
        if (br.playerSlot === 0 && !br.remotePeerId) {
          botPoses.push({
            spId: br.spec.id,
            x: br.pos.x,
            y: br.pos.y,
            z: br.pos.z,
            yOff: br.yOffset,
            yaw: br.yaw,
            spd: br.speed,
            lap: br.lap,
            prog: br.totalProgress,
            fin: br.finished,
            finT: br.finishTime,
            sp: br.spinTimer > 0 ? 1 : 0,
            fev: br.feverTimer > 0 ? 1 : 0,
            tiny: br.tinyTimer > 0 ? 1 : 0,
            sk: br.skillActiveTimer > 0 ? 1 : 0,
          });
        }
      }
      if (botPoses.length > 0) {
        this.onlineClient.sendHostBots(botPoses);
      }
    }

    // Racer-to-Racer Interactions: Piggyback Riding, Baguette Whack, Giant Fever Bowling, Bumps!
    for (let i = 0; i < this.racers.length; i++) {
      for (let j = i + 1; j < this.racers.length; j++) {
        const a = this.racers[i];
        const b = this.racers[j];
        if (a.bubbleTimer > 0 || b.bubbleTimer > 0 || a.ridingTarget || b.ridingTarget) continue;
        // 👻 Ghost Cloak phases cleanly right through traffic!
        if (a.ghostTimer > 0 || b.ghostTimer > 0) continue;

        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const dist = Math.hypot(dx, dz);
        const worldYa = a.pos.y + a.yOffset;
        const worldYb = b.pos.y + b.yOffset;
        const dyWorld = Math.abs(worldYa - worldYb);

        // 1. Piggyback Riding Check! Airborne agile animal landing onto grounded rival's back!
        if (dist < 1.35 && dyWorld < 2.2) {
          if (this.tryStartPiggyback(a, b) || this.tryStartPiggyback(b, a)) continue;
        }

        // 1b. Belly-Dive Slide Tackle! Sliding animal trips nearby rival hilariously sideways!
        if (dist < 1.75 && dyWorld < 0.95) {
          if (a.diveTimer > 0 && b.diveTimer <= 0 && b.bumpCd <= 0) {
            b.bumpCd = 0.8;
            b.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 8.4;
            b.vy = Math.max(b.vy, 5.4);
            b.speed *= 0.72;
            audio.playBonk();
            audio.playAnimalVoice(b.spec.id);
            this.setThought(b, '🐧', '#e0f2fe', 1.1);
            this.particles.emitBurst(b.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'slip_stars', 8);
            if (a.playerSlot > 0) {
              if (a.playerSlot === 1) this.advanceBounty('hit_rivals');
            }
            continue;
          }
          if (b.diveTimer > 0 && a.diveTimer <= 0 && a.bumpCd <= 0) {
            a.bumpCd = 0.8;
            a.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 8.4;
            a.vy = Math.max(a.vy, 5.4);
            a.speed *= 0.72;
            audio.playBonk();
            audio.playAnimalVoice(a.spec.id);
            this.setThought(a, '🐧', '#e0f2fe', 1.1);
            this.particles.emitBurst(a.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'slip_stars', 8);
            continue;
          }
        }

        // Exact scaled 3D species-radius zero-clipping collision (true world Y check — zero sky-bridge ghost bumps!)
        const radA = this.getRacerHitRadius(a);
        const radB = this.getRacerHitRadius(b);
        const minD = radA + radB;
        if (dist < minD && dist > 0.0001 && dyWorld < Math.max(a.spec.bodyHeight, b.spec.bodyHeight) * 0.95) {
          const aRam =
            a.feverTimer > 0 ||
            a.rocketTimer > 0 ||
            a.chiliTimer > 0 ||
            ((a.spec.id === 'pig' ||
              a.spec.id === 'panda' ||
              a.spec.id === 'bull' ||
              a.spec.id === 'hedgehog' ||
              a.spec.id === 'polarbear' ||
              a.spec.id === 'hippo') &&
              a.skillActiveTimer > 0);
          const bRam =
            b.feverTimer > 0 ||
            b.rocketTimer > 0 ||
            b.chiliTimer > 0 ||
            ((b.spec.id === 'pig' ||
              b.spec.id === 'panda' ||
              b.spec.id === 'bull' ||
              b.spec.id === 'hedgehog' ||
              b.spec.id === 'polarbear' ||
              b.spec.id === 'hippo') &&
              b.skillActiveTimer > 0);
          if (aRam && !bRam && b.spinTimer <= 0) {
            this.applyStun(b, 1.15, a.spec.id === 'bull' ? 11.2 : 8.8, a.spec.id === 'bull' ? '🐂 撞飞' : '💥 撞飞');
            audio.playBonk();
            audio.playAnimalVoice(b.spec.id);
            if (b.playerSlot > 0) this.cb.onWhisper(`⚠️ 被【${a.spec.name}】重装猛撞顶飞上天！`);
            continue;
          }
          if (bRam && !aRam && a.spinTimer <= 0) {
            this.applyStun(a, 1.15, b.spec.id === 'bull' ? 11.2 : 8.8, b.spec.id === 'bull' ? '🐂 撞飞' : '💥 撞飞');
            audio.playBonk();
            audio.playAnimalVoice(a.spec.id);
            if (a.playerSlot > 0) this.cb.onWhisper(`⚠️ 被【${b.spec.name}】重装猛撞顶飞上天！`);
            continue;
          }

          // Stolen Baguette Bread Melee Whack!!
          if (a.stolenLoot === 'baguette' && a.bumpCd <= 0) {
            a.bumpCd = 0.9;
            b.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 9.5;
            b.vy = 5.5;
            audio.playBonk();
            this.setThought(b, '🥖 拍飞', '#fef3c7', 1.2);
            continue;
          }
          if (b.stolenLoot === 'baguette' && b.bumpCd <= 0) {
            b.bumpCd = 0.9;
            a.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 9.5;
            a.vy = 5.5;
            audio.playBonk();
            this.setThought(a, '🥖 拍飞', '#fef3c7', 1.2);
            continue;
          }

          // 100% strict positional separation + true weight-ratio elastic impulse bounce!
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = minD - dist + 0.03;
          const totalW = a.spec.weight + b.spec.weight;
          const pushA = b.spec.weight / totalW;
          const pushB = a.spec.weight / totalW;

          a.pos.x -= nx * overlap * pushA;
          a.pos.z -= nz * overlap * pushA;
          b.pos.x += nx * overlap * pushB;
          b.pos.z += nz * overlap * pushB;

          if (a.bumpCd <= 0 && b.bumpCd <= 0) {
            // TRUE POWER (`力`) BODY-CHECK KNOCK-FLY MECHANIC!
            // High-power heavyweights (or high-combo sprinters) physically barge-launch weaker rivals flying through the air!
            const aSprinting = a.sprinting || a.spurTimer > 0 || a.boostTimer > 0;
            const bSprinting = b.sprinting || b.spurTimer > 0 || b.boostTimer > 0;
            const aForce = a.spec.bars.power * (aSprinting ? 1.45 : 1.0) + Math.max(0, a.speed - 9) * 0.08 + a.slapCombo * 0.28;
            const bForce = b.spec.bars.power * (bSprinting ? 1.45 : 1.0) + Math.max(0, b.speed - 9) * 0.08 + b.slapCombo * 0.28;
            const forceDiff = aForce - bForce;
            const aKnockFly = forceDiff >= 1.45 && a.speed >= 9.5 && b.spinTimer <= 0 && !this.isShielded(b);
            const bKnockFly = -forceDiff >= 1.45 && b.speed >= 9.5 && a.spinTimer <= 0 && !this.isShielded(a);

            const aRightX = -Math.cos(a.yaw);
            const aRightZ = Math.sin(a.yaw);
            const bRightX = -Math.cos(b.yaw);
            const bRightZ = Math.sin(b.yaw);

            if (aKnockFly || bKnockFly) {
              const attacker = aKnockFly ? a : b;
              const victim = aKnockFly ? b : a;
              const diff = Math.abs(forceDiff);
              const vRightX = aKnockFly ? bRightX : aRightX;
              const vRightZ = aKnockFly ? bRightZ : aRightZ;
              const dirSign = aKnockFly ? 1 : -1;
              const sideDot = (nx * vRightX + nz * vRightZ) * dirSign;
              const sidePush = Math.abs(sideDot) > 0.2 ? Math.sign(sideDot) : Math.random() < 0.5 ? 1 : -1;

              attacker.bumpCd = 0.55;
              victim.bumpCd = 0.85;
              victim.launchedTimer = 1.35;
              victim.launchedSplatDone = false;
              victim.ragdollBounceDone = false;
              victim.jiggleVelX += sidePush * 16;
              victim.jiggleVelZ += 12;
              victim.lateralVel += sidePush * (10.8 + Math.min(5.2, diff * 1.45));
              this.applyStun(victim, 1.05, 8.2 + Math.min(3.8, diff * 0.95), '💫😵');
              attacker.squashY = 1.18;
              attacker.jiggleVelZ -= 9.0;
              attacker.speed = Math.max(attacker.speed, attacker.spec.topSpeed + 1.4);

              const mid = a.pos.clone().add(b.pos).multiplyScalar(0.5);
              mid.y += 0.65;
              this.particles.emitBurst(mid, 'slip_stars', 14);
              this.particles.emitBurst(mid, 'cream', 8);
              audio.playSoftImpact(1.25);
              audio.playAnimalVoice(victim.spec.id);
              if (attacker.playerSlot > 0 || victim.playerSlot > 0) {
                this.hitStopTimer = Math.max(this.hitStopTimer, 0.048);
                this.screenShake = Math.max(this.screenShake, 0.26);
                if (attacker.playerSlot === 1) {
                  this.raceKnockFlies++;
                  this.advanceBounty('hit_rivals');
                } else if (victim.playerSlot === 1) {
                  this.cb.onWhisper(`⚠️ 被大力选手【${attacker.spec.name}】一记铁山靠撞飞上天！`);
                }
              }
              continue;
            }

            a.bumpCd = 0.36;
            b.bumpCd = 0.36;
            // Weight-weighted elastic bump knockback so Bull/Panda/Pig feel genuinely MASSIVE!
            const impulse = 5.6;
            a.lateralVel -= (nx * aRightX + nz * aRightZ) * impulse * pushA * 2.0;
            b.lateralVel += (nx * bRightX + nz * bRightZ) * impulse * pushB * 2.0;
            a.squashY = Math.max(0.76, 1.0 - pushA * 0.32);
            b.squashY = Math.max(0.76, 1.0 - pushB * 0.32);
            if (pushA > 0.65 && a.yOffset <= 0.1) a.vy = Math.max(a.vy, 3.6);
            if (pushB > 0.65 && b.yOffset <= 0.1) b.vy = Math.max(b.vy, 3.6);
            const mid = a.pos.clone().add(b.pos).multiplyScalar(0.5);
            mid.y += 0.6;
            this.particles.emitBurst(mid, 'sparkles', 6);
            if (a.playerSlot > 0 || b.playerSlot > 0) {
              audio.playWallThud(Math.min(1.5, totalW * 0.55));
              this.screenShake = Math.max(this.screenShake, 0.14);
              const rival = a.playerSlot > 0 ? b : a;
              this.setThought(rival, '💢', '#fee2e2', 1.0);
              audio.playAnimalVoice(rival.spec.id);
            }
          }
        }
      }
    }
  }

  private getRacerHitRadius(r: RacerState): number {
    const scale =
      r.feverTimer > 0
        ? 1.44
        : r.tinyTimer > 0
          ? 0.64
          : r.spec.id === 'hippo' && r.skillActiveTimer > 0
            ? 1.82
            : (r.spec.id === 'pig' || r.spec.id === 'panda') && r.skillActiveTimer > 0
              ? 1.32
              : r.spec.id === 'sheep' && r.skillActiveTimer > 0
                ? 1.24
                : r.spec.id === 'bull' && r.skillActiveTimer > 0
                  ? 1.18
                  : 1.0;
    return r.spec.bodyRadius * scale;
  }

  private tryStartPiggyback(rider: RacerState, host: RacerState): boolean {
    if (rider.rideImmunity > 0 || rider.yOffset < 0.32 || rider.vy > 2.2) return false;
    if (host.yOffset > 0.28 || host.spinTimer > 0 || host.skillActiveTimer > 0) return false;
    if (this.racers.some((o) => o.ridingTarget === host.spec.id)) return false;
    // Agile/lighter animals can piggyback onto heavier/normal rivals!
    if (rider.spec.weight > host.spec.weight + 0.25) return false;

    rider.ridingTarget = host.spec.id;
    rider.rideTimer = 2.2;
    rider.vy = 0;
    this.setThought(rider, '🤠', '#fef3c7', 2.0);
    this.setThought(host, '💢', '#fee2e2', 2.0);
    audio.playSpringBoing();
    audio.playAnimalVoice(host.spec.id);
    if (rider.playerSlot > 0 || host.playerSlot > 0) {
      if (rider.playerSlot === 1) {
        this.advanceBounty('piggyback');
        this.captureCandidMoment(rider, `《叠罗汉！${rider.spec.name}骑在${host.spec.name}背上白嫖顺风车》`);
      }
      if (host.playerSlot > 0) {
        this.cb.onWhisper(`⚠️ 【${rider.spec.name}】跳到你背上蹭顺风车啦！开大招可甩飞！`);
      }
    }
    return true;
  }

  private equipVillageLoot(r: RacerState, kind: LootKind): void {
    r.stolenLoot = kind;
    r.rig.lootMount.clear();
    const mesh = createVillageLootMesh(kind);
    r.rig.lootMount.add(mesh);
    if (r.playerSlot > 0) {
      const m = LOOT_METAS[kind];
      audio.playPickup();
      this.setThought(r, m.emoji, '#fef3c7', 1.4);
      if (r.playerSlot === 1) this.advanceBounty('steal_loot');
    }
  }

  private collectApple(r: RacerState, ap: { respawnTimer: number; mesh: THREE.Group; pos: THREE.Vector3 }): void {
    ap.respawnTimer = 8.5;
    ap.mesh.visible = false;
    r.apples++;
    if (r.playerSlot === 1) this.raceApples++;
    r.boostTimer = Math.max(r.boostTimer, 0.34);

    // 🐹 Hamster Quantum Ball Apple-Chain Snowball: every vacuumed apple extends duration +0.38s & surges speed!
    if (r.spec.id === 'hamster' && r.skillActiveTimer > 0) {
      r.skillActiveTimer = Math.min(4.2, r.skillActiveTimer + 0.38);
      r.speed = Math.min(r.spec.topSpeed + 12.5, r.speed + 2.4);
    }

    // Eating crisp red apples restores 38% stamina (min +34), cures panting & shaves -1.5s off Ult cooldown!
    const prevStam = r.stamina;
    const staminaGain = Math.max(34, r.spec.maxStamina * 0.38);
    r.stamina = Math.min(r.spec.maxStamina, r.stamina + staminaGain);
    if (r.zenSilenceTimer <= 0) r.skillCd = Math.max(0, r.skillCd - 1.5);
    r.pantTimer = 0;
    r.staminaHealFlash = 0.72;

    this.particles.emitBurst(ap.pos.clone(), 'sparkles', 8);
    if (r.playerSlot > 0) {
      audio.playApplePickup(r.apples);
      if (r.apples < 5 && r.stamina - prevStam >= 4) {
        this.setThought(r, '🍎+', '#dcfce7', 0.85);
      }
    }

    if (r.apples >= 5) {
      r.apples = 0;
      r.stamina = r.spec.maxStamina; // Full 100% stamina refill on Giant Fever!
      r.pantTimer = 0;
      r.staminaHealFlash = 1.0;
      r.feverTimer = 4.6;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 6.5);
      this.setThought(r, '🌟', '#fef3c7', 2.2);
      if (r.playerSlot > 0) {
        if (r.playerSlot === 1) {
          this.playerFeverCount++;
          this.playerBoostCount++;
          this.advanceBounty('apple_fever');
          this.captureCandidMoment(r, `《巨兽降临！${r.spec.name}吃满红苹果暴走全场》`);
        }
        audio.playFeverFanfare();
        audio.playAnimalVoice(r.spec.id);
        this.cb.onWhisper(`🌟🍎 ${r.spec.name}吃满 5 颗苹果！体力全满 + 巨兽狂热暴走启动!!`);
      }
    }
  }

  private computeAIControls(
    r: RacerState,
    currentLat: number,
    dt: number,
  ): { throttle: number; steer: number; wantSprint: boolean } {
    r.aiLaneTimer -= dt;
    if (r.aiLaneTimer <= 0) {
      r.aiLaneTimer = 1.6 + Math.random() * 2.0;
      r.aiLane = (Math.random() - 0.5) * (this.track.halfWidth * 1.15);
    }

    const lookF = this.track.sampleAt(r.trackS + 13.5);
    let desiredLat = r.aiLane;
    let overrideTargetPt: THREE.Vector3 | null = null;

      // Smart AI Steering into Ecological Corridors: loves `master`, occasionally gambles on `adapt`!
    const aiSc = this.track.projectToShortcut(r.pos.x, r.pos.z);
    if (
      aiSc &&
      canAnimalPassShortcut(r.spec, aiSc.corridor.kind) &&
      aiSc.t < 0.92 &&
      Math.abs(aiSc.lateral) < aiSc.corridor.halfWidth + 1.8
    ) {
      const nextIdx = Math.min(aiSc.corridor.frames.length - 1, Math.floor(aiSc.t * (aiSc.corridor.frames.length - 1)) + 4);
      overrideTargetPt = aiSc.corridor.frames[nextIdx].point.clone();
    } else {
      for (const cor of this.track.shortcutPaths) {
        let dEntry = cor.sStart - r.trackS;
        if (dEntry < -this.track.totalLength * 0.5) dEntry += this.track.totalLength;
        if (dEntry > this.track.totalLength * 0.5) dEntry -= this.track.totalLength;
        const aff = getAnimalShortcutAffinity(r.spec, cor.kind);
        // Smart Species-Routing AI: master specialists eagerly commit to their signature shortcuts; adapt species enter opportunistically!
        const wantsCor = aff === 'master' || (aff === 'adapt' && (cor.id + r.spec.id.length) % 3 !== 0);
        if (wantsCor && dEntry > -5 && dEntry < 34) {
          overrideTargetPt = cor.frames[Math.min(5, cor.frames.length - 1)].point.clone();
          break;
        }
      }
    }

    for (const m of this.track.mudPuddles) {
      if (m.pos.distanceTo(r.pos) < 8.0) {
        desiredLat = r.spec.lovesMud ? m.lateral : m.lateral > 0 ? -2.8 : 2.8;
      }
    }
    for (const sg of this.track.smashGates) {
      if (sg.pos.distanceTo(r.pos) < 13.0) {
        desiredLat = r.spec.canSmash || sg.brokenTimer > 0 ? sg.lateral : sg.lateral > 0 ? -2.4 : 2.4;
      }
    }
    for (const lane of this.track.specialLanes) {
      if (lane.pos.distanceTo(r.pos) < 13.0) {
        if (lane.kind === 'water_lane' && r.spec.lovesWater) desiredLat = lane.lateral;
        else if (lane.kind === 'hedge_tunnel') desiredLat = r.spec.canBurrow ? lane.lateral : lane.lateral > 0 ? -2.4 : 2.4;
        else if (lane.kind === 'updraft_ramp' && (r.spec.canGlide || r.spec.jumpPower >= 12)) desiredLat = lane.lateral;
        else if (lane.kind === 'mud_shortcut' && r.spec.lovesMud) desiredLat = lane.lateral;
      }
    }
    for (const bp of this.track.boostPads) {
      if (bp.pos.distanceTo(r.pos) < 9.5) desiredLat = bp.lateral;
    }

    // Smart AI Tri-Modal Crossing & Chicane Island routing (swimmers -> water, gliders -> ramp, land -> dry bridge!)
    for (const zone of this.track.roadZones) {
      let dAhead = zone.sStart - r.trackS;
      if (dAhead < -this.track.totalLength * 0.5) dAhead += this.track.totalLength;
      if (dAhead > this.track.totalLength * 0.5) dAhead -= this.track.totalLength;
      const insideZone = r.trackS >= zone.sStart - 4 && r.trackS <= zone.sEnd + 2;
      if (zone.kind === 'tri_crossing' && (insideZone || (dAhead > -4 && dAhead < 28))) {
        const bSide = zone.bridgeSide ?? 1;
        if (r.spec.lovesWater || r.spec.canGlide) {
          desiredLat = -bSide * 2.75; // Aim straight for swim channel or launch ramp!
        } else {
          desiredLat = bSide * 4.75; // Land sprinters take the raised dry wooden side-bridge!
        }
      } else if (zone.kind === 'chicane_island' && (insideZone || (dAhead > -2 && dAhead < 24))) {
        desiredLat = currentLat >= 0 ? 4.85 : -4.85;
      }
    }

    const targetPt = overrideTargetPt ?? lookF.point.clone().addScaledVector(lookF.right, desiredLat);
    const desiredYaw = Math.atan2(targetPt.x - r.pos.x, targetPt.z - r.pos.z);
    const diff = this.normalizeAngle(desiredYaw - r.yaw);
    const steer = THREE.MathUtils.clamp(diff * 2.2, -1, 1);
    const wantSprint = Math.abs(diff) < 0.25 && r.stamina > r.spec.maxStamina * 0.52 && r.pantTimer <= 0;

    // Occasionally trigger a fun AI belly-dive on slippery snow/rain or when drafting close!
    if (
      this.phase === 'racing' &&
      r.diveCd <= 0 &&
      r.diveTimer <= 0 &&
      Math.abs(diff) < 0.22 &&
      (this.track.theme.slippery || r.draftCharge > 0.72) &&
      Math.random() < dt * 0.45
    ) {
      this.triggerBellyDive(r);
    }

    if (r.heldItem && this.phase === 'racing' && r.zenSilenceTimer <= 0) {
      r.aiItemDelay -= dt;
      if (r.aiItemDelay <= 0) {
        r.aiItemDelay = 2.4 + Math.random() * 2.0;
        this.activateItem(r);
      }
    }

    if (this.phase === 'racing' && !r.finished && r.skillCd <= 0 && r.zenSilenceTimer <= 0) {
      r.aiSkillDelay -= dt;
      if (r.aiSkillDelay <= 0) {
        r.aiSkillDelay = 8.0 + Math.random() * 5.0;
        this.activateAnimalSkill(r);
      }
    }

    void currentLat;
    return { throttle: 1, steer, wantSprint };
  }

  private checkTrackTriggers(r: RacerState, dt: number): void {
    const rWorldY = r.pos.y + r.yOffset;
    const rRad = this.getRacerHitRadius(r);

    // 0. 🪵 DESTRUCTIBLE CRATE SMASH SHORTCUTS (Strict 3D World-Y check!)
    for (const sg of this.track.smashGates) {
      if (sg.brokenTimer > 0) continue;
      if (rWorldY > sg.pos.y + 2.45 || rWorldY + r.spec.bodyHeight < sg.pos.y - 0.4) continue;
      const dx = r.pos.x - sg.pos.x;
      const dz = r.pos.z - sg.pos.z;
      const gy = sg.group.rotation.y;
      const gfX = Math.sin(gy);
      const gfZ = Math.cos(gy);
      const grX = Math.cos(gy);
      const grZ = -Math.sin(gy);
      const localLat = dx * grX + dz * grZ;
      const localFwd = dx * gfX + dz * gfZ;
      if (Math.abs(localLat) < sg.halfWidth + rRad * 0.7 && Math.abs(localFwd) < sg.depth + rRad) {
        const canBreak =
          r.spec.canSmash ||
          r.chiliTimer > 0 ||
          r.feverTimer > 0 ||
          r.skillActiveTimer > 0;
        if (canBreak) {
          this.track.triggerSmashGate(sg, new THREE.Vector3(Math.sin(r.yaw), 0.25, Math.cos(r.yaw)));
          if (r.playerSlot === 1 && this.onlineClient.isConnected()) {
            this.onlineClient.sendEvent({ kind: 'smash', gateId: sg.id, x: r.pos.x, z: r.pos.z, yaw: r.yaw });
          }
          r.boostTimer = Math.max(r.boostTimer, 1.35);
          r.speed = Math.max(r.speed, r.spec.topSpeed + 6.8);
          r.squashY = 1.24;
          r.stamina = Math.min(r.spec.maxStamina, r.stamina + 34);
          this.particles.emitBurst(sg.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 'crumbs', 18);
          if (r.playerSlot > 0) {
            audio.playCrateSmash();
            audio.playBoostChime();
            this.screenShake = Math.max(this.screenShake, 0.22);
            this.setThought(r, '🪵💥', '#fef3c7', 1.0);
          }
        } else {
          this.track.triggerSmashGate(sg, new THREE.Vector3(Math.sin(r.yaw), 0.25, Math.cos(r.yaw)));
          if (r.bumpCd <= 0) {
            r.bumpCd = 0.65;
            r.speed = Math.max(5.5, r.speed * 0.52);
            r.vy = Math.max(r.vy, 3.6);
            r.squashY = 0.76;
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 'crumbs', 12);
            if (r.playerSlot > 0) {
              audio.playCrateSmash();
              this.screenShake = Math.max(this.screenShake, 0.12);
              this.setThought(r, '🪵💢', '#fee2e2', 1.0);
            }
          }
        }
      }
    }

    // 0b. 💍 AERIAL SKY BOOST RINGS (Gliders / High Jumpers / Updraft flyers soar through for massive turbo!)
    if (r.ringPassCd <= 0) {
      for (const ring of this.track.aerialRings) {
        const dx = r.pos.x - ring.pos.x;
        const dy = r.pos.y + r.yOffset + 0.55 - ring.pos.y;
        const dz = r.pos.z - ring.pos.z;
        if (Math.hypot(dx, dy, dz) < ring.radius) {
          r.ringPassCd = 1.6;
          r.boostTimer = Math.max(r.boostTimer, 1.75);
          r.speed = Math.max(r.speed, r.spec.topSpeed + 8.5);
          r.stamina = Math.min(r.spec.maxStamina, r.stamina + 48);
          r.staminaHealFlash = 0.85;
          r.pantTimer = 0;
          r.vy = Math.max(r.vy, 5.2);
          r.flipTimer = 0.62;
          r.squashY = 1.28;
          this.particles.emitBurst(ring.pos.clone(), 'confetti', 22);
          if (r.playerSlot > 0) {
            if (r.playerSlot === 1) {
              this.playerBoostCount++;
              this.advanceBounty('air_trick');
            }
            audio.playSkyRingChime();
            audio.playAnimalVoice(r.spec.id);
            this.setThought(r, '💍⚡', '#fef3c7', 1.1);
          }
        }
      }
    }

    // 1. Asymmetric Animal-Exclusive Specialty Lanes (Water / Hedge Tunnel / Updraft / Mud)!
    for (const lane of this.track.specialLanes) {
      const dist2D = Math.hypot(r.pos.x - lane.pos.x, r.pos.z - lane.pos.z);
      if (lane.kind === 'water_lane' && r.yOffset < 0.5 && dist2D < lane.radius) {
        if (r.spec.lovesWater) {
          const isDuck = r.spec.id === 'duck';
          r.boostTimer = Math.max(r.boostTimer, isDuck ? 0.9 : 0.65);
          r.speed = Math.max(r.speed, r.spec.topSpeed * (isDuck ? 1.42 : 1.32));
          r.stamina = Math.min(r.spec.maxStamina, r.stamina + (isDuck ? 65 : 42) * dt);
          r.pantTimer = 0;
          if (Math.random() < dt * 16) {
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), 'splash', 2);
          }
          if (r.playerSlot > 0 && r.laneFeedbackCd <= 0) {
            r.laneFeedbackCd = 2.4;
            audio.playBoostChime();
            this.setThought(r, '🌊', '#e0f2fe', 1.0);
          }
        } else if (r.feverTimer <= 0 && r.chiliTimer <= 0) {
          r.speed *= Math.max(0.5, 1 - 1.45 * dt);
          if (Math.random() < dt * 10) {
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 'splash', 1);
          }
        }
      } else if (lane.kind === 'hedge_tunnel' && dist2D < lane.radius) {
        const clearY = lane.clearanceY ?? 1.06;
        const canPassUnder =
          r.spec.canBurrow ||
          r.tinyTimer > 0 ||
          r.diveTimer > 0 ||
          (r.spec.id === 'penguin' && r.skillActiveTimer > 0) ||
          r.spec.bodyHeight <= clearY;
        const jumpingOver = r.yOffset > 1.62;
        if (canPassUnder && !jumpingOver) {
          r.boostTimer = Math.max(r.boostTimer, 1.05);
          r.speed = Math.max(r.speed, r.spec.topSpeed + 5.4);
          if (r.playerSlot > 0 && r.laneFeedbackCd <= 0) {
            r.laneFeedbackCd = 2.4;
            audio.playBoostChime();
            this.setThought(r, '🌿⚡', '#dcfce7', 1.0);
          }
        } else if (!jumpingOver && r.feverTimer <= 0) {
          if (r.bumpCd <= 0) {
            r.bumpCd = 0.9;
            r.speed = Math.max(5.5, r.speed * 0.58);
            r.squashY = 0.68;
            audio.playBonk();
            audio.playAnimalVoice(r.spec.id);
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'crumbs', 10);
            this.setThought(r, '🌿💢', '#fee2e2', 1.0);
            if (r.playerSlot > 0) this.screenShake = Math.max(this.screenShake, 0.1);
          }
        }
      } else if (lane.kind === 'updraft_ramp' && dist2D < lane.radius && Math.abs(rWorldY - lane.pos.y) < 3.4) {
        if (r.yOffset < 3.6 && r.vy < 11.5) {
          const boostVy = r.spec.canGlide ? 16.0 : r.spec.jumpPower >= 12 ? 15.2 : r.spec.weight >= 1.8 ? 11.2 : 12.8;
          r.vy = boostVy;
          r.squashY = 1.32;
          r.airborneFromRamp = true;
          r.trickReady = true;
          r.doubleJumpReady = r.spec.canDoubleJump;
          r.boostTimer = Math.max(r.boostTimer, 1.0);
          this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 'bubbles', 8);
          if (r.playerSlot > 0 && r.laneFeedbackCd <= 0) {
            r.laneFeedbackCd = 2.0;
            audio.playSkillWhoosh();
            this.setThought(r, '💨', '#cffafe', 1.0);
          }
        }
      } else if (lane.kind === 'mud_shortcut' && r.yOffset < 0.5 && dist2D < lane.radius) {
        if (r.spec.lovesMud) {
          r.mudTimer = 0.4;
          r.stamina = r.spec.maxStamina;
          r.staminaHealFlash = 0.7;
          r.pantTimer = 0;
          r.boostTimer = Math.max(r.boostTimer, 0.85);
          if (r.playerSlot > 0 && r.laneFeedbackCd <= 0) {
            r.laneFeedbackCd = 2.4;
            audio.playBoostChime();
            this.setThought(r, '🟤⚡', '#fef3c7', 1.0);
          }
        } else if (r.feverTimer <= 0 && r.chiliTimer <= 0) {
          r.mudTimer = 0.35;
        }
      }
    }

    // 2. Stealable Village Mischief Loot Tables (3D World-Y check!)
    for (const lt of this.track.lootSpawns) {
      if (lt.respawnTimer > 0) continue;
      if (Math.abs(rWorldY - lt.pos.y) < 1.8 && Math.hypot(r.pos.x - lt.pos.x, r.pos.z - lt.pos.z) < 1.35 + rRad * 0.45) {
        lt.respawnTimer = 14.0;
        lt.mesh.visible = false;
        this.particles.emitBurst(lt.pos.clone(), 'sparkles', 10);
        this.equipVillageLoot(r, lt.kind);
      }
    }

    // 3. Turbo Boost Pads (3D World-Y check + Final Lap Overdrive +18% Surge!)
    for (const bp of this.track.boostPads) {
      if (Math.abs(rWorldY - bp.pos.y) < 0.75 && Math.hypot(r.pos.x - bp.pos.x, r.pos.z - bp.pos.z) < bp.radius + rRad * 0.3) {
        if (r.boostTimer < 0.5) {
          const overdrive = this.track.finalLapOverdrive;
          r.boostTimer = overdrive ? 1.55 : 1.2;
          r.speed = Math.max(r.speed, r.spec.topSpeed + (overdrive ? 8.2 : 5.6));
          r.jiggleVelZ -= overdrive ? 11.5 : 7.5;
          if (r.playerSlot > 0) {
            if (r.playerSlot === 1) this.playerBoostCount++;
            audio.playBoostChime();
            this.setThought(r, overdrive ? '🔥⚡ 超频!' : '⚡', overdrive ? '#f3e8ff' : '#fef3c7', 0.95);
            if (overdrive) {
              this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'drift_purple', 10);
            }
          }
        }
      }
    }

    // 4. Spring Mushroom / Hot-Spring Geyser Jump Pads (3D World-Y check!)
    for (const jp of this.track.jumpPads) {
      if (Math.abs(rWorldY - jp.pos.y) < 0.85 && Math.hypot(r.pos.x - jp.pos.x, r.pos.z - jp.pos.z) < jp.radius + rRad * 0.3) {
        r.vy = this.track.theme.lowGravity ? 15.6 : 14.5;
        r.squashY = 1.32;
        r.airborneFromRamp = true;
        r.trickReady = true;
        r.boostTimer = Math.max(r.boostTimer, 0.85);
        jp.mesh.scale.set(1.24, 0.7, 1.24);
        if (r.playerSlot > 0) {
          audio.playSpringBoing();
        } else {
          r.flipTimer = 0.7;
        }
      }
    }
    for (const jp of this.track.jumpPads) {
      jp.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 8));
    }

    // 5. Golden Village Apples (3D vertical check so sky apples require jumping/gliding!)
    for (const ap of this.track.apples) {
      if (ap.respawnTimer > 0) continue;
      const dy = Math.abs(rWorldY + 0.55 - ap.pos.y);
      if (dy < 1.85 && Math.hypot(r.pos.x - ap.pos.x, r.pos.z - ap.pos.z) < (r.feverTimer > 0 ? 1.85 : 1.35)) {
        this.collectApple(r, ap);
      }
    }

    // 6. Regular Mud Puddles (3D World-Y check!)
    if (r.chiliTimer <= 0 && r.feverTimer <= 0) {
      for (const mp of this.track.mudPuddles) {
        if (Math.abs(rWorldY - mp.pos.y) < 0.6 && Math.hypot(r.pos.x - mp.pos.x, r.pos.z - mp.pos.z) < mp.radius) {
          if (r.spec.lovesMud) {
            r.stamina = Math.min(r.spec.maxStamina, r.stamina + 48 * dt);
            r.pantTimer = 0;
          } else if (r.mudTimer <= 0.05 && r.playerSlot > 0) {
            audio.playPoolSplash();
            this.setThought(r, '💦', '#e7e0d6', 0.8);
          }
          r.mudTimer = 0.25;
        }
      }
    }

    // 7. Water Hose Spray
    if (
      Math.abs(rWorldY - this.track.hoseCenter.y) < 0.8 &&
      r.chiliTimer <= 0 &&
      r.feverTimer <= 0 &&
      Math.hypot(r.pos.x - this.track.hoseCenter.x, r.pos.z - this.track.hoseCenter.z) < this.track.hoseRadius
    ) {
      r.lateralVel += Math.sin(this.elapsed * 8) * 3.6 * dt;
      if (Math.random() < dt * 10) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'splash', 2);
      }
    }

    // 8. Mystery Picnic Baskets (3D World-Y check!)
    for (const box of this.track.itemBoxes) {
      if (box.respawnTimer > 0) continue;
      if (Math.abs(rWorldY + 0.5 - box.pos.y) < 1.65 && Math.hypot(r.pos.x - box.pos.x, r.pos.z - box.pos.z) < 1.25 + rRad * 0.55) {
        box.respawnTimer = this.currentMutatorId === 'item_party' ? 2.0 : 4.0;
        box.mesh.visible = false;
        this.particles.emitBurst(box.pos.clone(), 'sparkles', 10);
        if (!r.heldItem) {
          const item = this.rollComedyItem(r);
          r.heldItem = item;
          if (r.playerSlot > 0) {
            audio.playPickup();
          }
        }
      }
    }

    // 9. Rolling Hay Bales & Farmer's Tractor (STRICT POSITIONAL SEPARATION + ORIENTED TRACTOR OBB — ZERO CLIPPING!)
    for (const hb of this.track.hayBales) {
      if (rWorldY > hb.pos.y + 1.05 || rWorldY + r.spec.bodyHeight < hb.pos.y - 1.1) continue;
      const dx = r.pos.x - hb.pos.x;
      const dz = r.pos.z - hb.pos.z;
      const d = Math.hypot(dx, dz);
      const minSep = hb.radius + rRad;
      if (d < minSep && d > 0.0001) {
        const nx = dx / d;
        const nz = dz / d;
        // Always push racer smoothly outside hay bale volume so zero clipping ever happens!
        r.pos.x += nx * (minSep - d + 0.05);
        r.pos.z += nz * (minSep - d + 0.05);
        if (r.bumpCd <= 0) {
          if (this.isShielded(r) || r.chiliTimer > 0 || r.diveTimer > 0) {
            r.bumpCd = 0.4;
            this.particles.emitBurst(hb.pos.clone(), 'crumbs', 10);
          } else {
            r.bumpCd = 0.75;
            r.speed = Math.max(5.5, r.speed * 0.55);
            r.vy = 6.2;
            r.squashY = 0.74;
            audio.playBonk();
            this.particles.emitBurst(hb.pos.clone(), 'crumbs', 12);
            if (r.playerSlot > 0) {
              this.screenShake = Math.max(this.screenShake, 0.14);
              if (this.themeId === 'desert_canyon') {
                this.cb.onWhisper('🌵 哎呀！被沙漠滚滚风滚草弹飞啦！');
              }
            }
          }
        }
      }
    }
    if (this.track.tractor.active && rWorldY < this.track.tractor.pos.y + 2.15 && rWorldY + r.spec.bodyHeight > this.track.tractor.pos.y - 0.2) {
      // Exact Oriented Bounding Box (OBB) for the red tractor (halfW=1.18, halfLen=2.08)!
      const ty = this.track.tractor.mesh.rotation.y;
      const fx = Math.sin(ty);
      const fz = Math.cos(ty);
      const rxT = Math.cos(ty);
      const rzT = -Math.sin(ty);
      const dx = r.pos.x - this.track.tractor.pos.x;
      const dz = r.pos.z - this.track.tractor.pos.z;
      const locLat = dx * rxT + dz * rzT;
      const locFwd = dx * fx + dz * fz;
      const halfW = 1.18 + rRad;
      const halfL = 2.08 + rRad;
      if (Math.abs(locLat) < halfW && Math.abs(locFwd) < halfL) {
        const penLat = halfW - Math.abs(locLat);
        const penFwd = halfL - Math.abs(locFwd);
        if (penLat < penFwd) {
          const s = locLat >= 0 ? 1 : -1;
          r.pos.x += rxT * s * (penLat + 0.06);
          r.pos.z += rzT * s * (penLat + 0.06);
        } else {
          const s = locFwd >= 0 ? 1 : -1;
          r.pos.x += fx * s * (penFwd + 0.06);
          r.pos.z += fz * s * (penFwd + 0.06);
        }
        if (r.bumpCd <= 0) {
          r.bumpCd = 0.85;
          r.vy = 7.4;
          r.speed = Math.max(5.5, r.speed * 0.5);
          r.squashY = 0.72;
          r.lateralVel += (locLat >= 0 ? 1 : -1) * 7.8;
          audio.playBonk();
          audio.playAnimalVoice(r.spec.id);
          this.setThought(r, '🚜', '#fee2e2', 1.2);
          if (r.playerSlot > 0) {
            this.screenShake = Math.max(this.screenShake, 0.2);
            this.cb.onWhisper('🚜 嘟嘟！撞上慢吞吞的老农拖拉机弹飞啦！');
          }
        }
      }
    }

    for (const ch of this.track.chickens) {
      if (ch.stunTimer > 0) continue;
      if (Math.abs(rWorldY - ch.pos.y) < 0.85 && Math.hypot(r.pos.x - ch.pos.x, r.pos.z - ch.pos.z) < 0.65 + rRad) {
        ch.stunTimer = 1.0;
        this.particles.emitBurst(ch.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'cream', 10);
        audio.playDuckSqueak();
        if (!this.isShielded(r) && r.chiliTimer <= 0 && r.diveTimer <= 0) {
          r.speed *= 0.74;
          r.vy = 4.4;
          r.squashY = 0.8;
          if (r.playerSlot > 0 && ch.isCrab) {
            this.setThought(r, '🦀', '#fee2e2', 1.1);
            this.cb.onWhisper('🦀 咔嚓！横行海港的大螃蟹夹了你一口！');
          }
        }
      }
    }

    // 10. 🥊 SPINNING BOXING-GLOVE SWEEPER BARS (Strict 3D World-Y check + exact arm hitbox!)
    if (r.diveTimer <= 0 && r.bumpCd <= 0) {
      for (const sb of this.track.sweeperBars) {
        if (rWorldY > sb.pos.y + 1.38 || rWorldY + r.spec.bodyHeight < sb.pos.y + 0.28) continue;
        const dx = r.pos.x - sb.pos.x;
        const dz = r.pos.z - sb.pos.z;
        const dCenter = Math.hypot(dx, dz);
        if (dCenter > sb.armLen + rRad + 0.35 || dCenter < 0.68) continue;
        const ax = Math.cos(sb.angle);
        const az = -Math.sin(sb.angle);
        const projAlong = dx * ax + dz * az;
        if (Math.abs(projAlong) <= sb.armLen + 0.15) {
          const perpDist = Math.abs(dx * -az + dz * ax);
          if (perpDist < rRad + 0.36) {
            if (this.isShielded(r)) {
              r.bumpCd = 0.4;
              this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 'sparkles', 8);
              audio.playSpringBoing();
            } else {
              r.bumpCd = 0.78;
              const swingSign = sb.angSpeed >= 0 ? 1 : -1;
              r.lateralVel += swingSign * (projAlong >= 0 ? 1 : -1) * 10.5;
              r.vy = 6.8;
              r.speed *= 0.52;
              r.squashY = 0.72;
              this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'slip_stars', 14);
              audio.playBonk();
              audio.playAnimalVoice(r.spec.id);
              this.setThought(r, '🥊💫', '#fee2e2', 1.3);
              if (r.playerSlot > 0) {
                this.screenShake = Math.max(this.screenShake, 0.22);
                this.cb.onWhisper('🥊 咚!! 被大拳击摆臂一拳抡飞！快跳过去或按 [F] 滑铲钻过！');
              }
            }
          }
        }
      }
    }

    // 11. 💨 GIANT PINK WHOOPEE-CUSHION BOUNCE PADS (3D World-Y check!)
    if (r.whoopeeCd <= 0) {
      for (const wp of this.track.whoopeePads) {
        if (Math.abs(rWorldY - wp.pos.y) < 0.8 && Math.hypot(r.pos.x - wp.pos.x, r.pos.z - wp.pos.z) < wp.radius + rRad * 0.25) {
          r.whoopeeCd = 1.0;
          wp.squash = 0.32;
          const bouncyMult = this.currentMutatorId === 'bouncy_world' ? 1.24 : 1.0;
          r.vy = (this.track.theme.lowGravity ? 15.2 : 13.6) * bouncyMult;
          r.boostTimer = Math.max(r.boostTimer, 1.15);
          r.speed = Math.max(r.speed, r.spec.topSpeed + 5.8);
          r.flipTimer = 0.62;
          r.trickReady = true;
          r.squashY = 1.32;
          this.particles.emitBurst(wp.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'confetti', 14);
          if (r.playerSlot > 0) {
            audio.playWhoopeeFart();
            this.setThought(r, '💨🤣', '#fce7f3', 1.3);
          }
        }
      }
    }

    // 12. 🎯 MYSTERY COMEDY ROULETTE GATES (3D World-Y check!)
    if (r.gateCd <= 0) {
      for (const mg of this.track.mysteryGates) {
        if (Math.abs(rWorldY - mg.pos.y) < 3.4 && Math.hypot(r.pos.x - mg.pos.x, r.pos.z - mg.pos.z) < mg.radius) {
          r.gateCd = 3.2;
          this.particles.emitBurst(mg.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 'confetti', 16);
          const pick = Math.floor(Math.random() * 5);
          if (r.playerSlot > 0) audio.playRouletteDing();
          if (pick === 0) {
            r.feverTimer = Math.max(r.feverTimer, 4.2);
            r.stamina = r.spec.maxStamina;
            r.speed = Math.max(r.speed, r.spec.topSpeed + 6.8);
            this.setThought(r, '🌟 巨兽狂热', '#fef3c7', 1.8);
            if (r.playerSlot > 0) this.cb.onWhisper('🎯 盲盒大奖：变身超级巨兽狂奔 4 秒！');
          } else if (pick === 1) {
            r.tinyTimer = 4.2;
            r.speed = Math.max(r.speed, r.spec.topSpeed + 4.8);
            this.setThought(r, '🎈 迷你加速', '#e0f2fe', 1.8);
          } else if (pick === 2) {
            r.boostTimer = Math.max(r.boostTimer, 1.9);
            r.speed = Math.max(r.speed, r.spec.topSpeed + 7.5);
            this.setThought(r, '🚀 火箭推进', '#fef3c7', 1.6);
          } else if (pick === 3) {
            r.heldItem = this.rollComedyItem(r);
            const meta = RACE_ITEMS[r.heldItem];
            this.setThought(r, meta.emoji, '#fef3c7', 1.5);
          } else {
            // Drops 2 cheeky banana peels behind you to prank pursuers!
            [-0.95, 0.95].forEach((sideOff) => {
              const rx = -Math.cos(r.yaw);
              const rz = Math.sin(r.yaw);
              const bPos = new THREE.Vector3(r.pos.x - Math.sin(r.yaw) * 1.8 + rx * sideOff, r.pos.y + 0.05, r.pos.z - Math.cos(r.yaw) * 1.8 + rz * sideOff);
              const bm = createBananaPeelMesh();
              bm.position.copy(bPos);
              this.scene.add(bm);
              this.bananas.push({ id: this.hazardSeq++, pos: bPos, mesh: bm, ownerSpecies: r.spec.id, grace: 0.7 });
            });
            r.boostTimer = Math.max(r.boostTimer, 0.9);
            this.setThought(r, '🍌😈', '#fef3c7', 1.5);
          }
        }
      }
    }

    // 13. 🧀 ROLLING GIANT SWISS CHEESE WHEELS (Strict 3D World-Y + Positional Separation — ZERO CLIPPING!)
    for (const cw of this.track.cheeseWheels) {
      if (rWorldY > cw.pos.y + 1.25 || rWorldY + r.spec.bodyHeight < cw.pos.y - 1.15) continue;
      const dx = r.pos.x - cw.pos.x;
      const dz = r.pos.z - cw.pos.z;
      const d = Math.hypot(dx, dz);
      const minSep = cw.radius + rRad;
      if (d < minSep && d > 0.0001) {
        const nx = dx / d;
        const nz = dz / d;
        r.pos.x += nx * (minSep - d + 0.05);
        r.pos.z += nz * (minSep - d + 0.05);
        if (r.bumpCd <= 0) {
          if (this.isShielded(r) || r.chiliTimer > 0) {
            r.bumpCd = 0.4;
            this.particles.emitBurst(cw.pos.clone(), 'crumbs', 10);
          } else {
            r.bumpCd = 0.78;
            r.speed = Math.max(5.5, r.speed * 0.54);
            r.vy = 6.4;
            r.squashY = 0.68;
            audio.playBonk();
            audio.playAnimalVoice(r.spec.id);
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'crumbs', 12);
            this.setThought(r, '🧀😵', '#fef3c7', 1.3);
            if (r.playerSlot > 0) {
              this.screenShake = Math.max(this.screenShake, 0.18);
              this.cb.onWhisper('🧀 哎呀！被滚滚巨型瑞士芝士压成芝士饼啦！');
            }
          }
        }
      }
    }
  }

  /** Mario Kart 8 Style Rank-Weighted Item Roulette: Leaders get defense/traps, comeback pack gets explosive catch-up items! */
  private rollComedyItem(r: RacerState): RaceItemKind {
    const rank = this.getRankOf(r);
    const weighted: [RaceItemKind, number][] =
      rank <= 1
        ? [
            ['banana', 30],
            ['honk', 22],
            ['apple_shower', 18],
            ['ice_bomb', 14],
            ['ghost_cloak', 10],
            ['mega_spring', 6],
          ]
        : rank <= 3
          ? [
              ['banana', 14],
              ['ice_bomb', 14],
              ['bees', 14],
              ['chili', 14],
              ['magnet', 12],
              ['bubble', 10],
              ['pumpkin', 10],
              ['mega_spring', 6],
              ['ghost_cloak', 6],
            ]
          : rank <= 5
            ? [
                ['chili', 18],
                ['feather_tornado', 15],
                ['bees', 14],
                ['firework_rocket', 12],
                ['ice_bomb', 10],
                ['magnet', 10],
                ['bubble', 8],
                ['pumpkin', 7],
                ['swap_ray', 6],
              ]
            : [
                // Comeback Pack (6th - 8th): high-drama Rockets, Thunder Clouds, Swap Rays & Tornados!
                ['firework_rocket', 26],
                ['thunder_cloud', 20],
                ['swap_ray', 18],
                ['feather_tornado', 14],
                ['chili', 12],
                ['magnet', 10],
              ];
    let totalW = 0;
    for (const [, w] of weighted) totalW += w;
    let roll = Math.random() * totalW;
    for (const [kind, w] of weighted) {
      roll -= w;
      if (roll <= 0) return kind;
    }
    return weighted[0][0];
  }

  // ==================== ITEMS, ANIMAL SKILLS & HAZARDS ====================
  private sendLocalPose(r: RacerState, force = false): void {
    this.onlineClient.sendPose(
      {
        x: r.pos.x,
        y: r.pos.y,
        z: r.pos.z,
        yOff: r.yOffset,
        yaw: r.yaw,
        spd: r.speed,
        st: r.steerSmooth,
        sq: r.squashY,
        d: r.diveTimer > 0 ? 1 : 0,
        c: r.carving,
        sp: r.spinTimer > 0 ? 1 : 0,
        fl: r.flipTimer > 0 ? 1 : 0,
        fev: r.feverTimer > 0 ? 1 : 0,
        tiny: r.tinyTimer > 0 ? 1 : 0,
        sk: r.skillActiveTimer > 0 ? 1 : 0,
        sl: r.slapCombo,
        lap: r.lap,
        prog: r.totalProgress,
        fin: r.finished,
        finT: r.finishTime,
      },
      force,
    );
  }

  private applyRemotePose(pkt: RemotePosePacket): void {
    if (!Number.isFinite(pkt.x) || !Number.isFinite(pkt.y) || !Number.isFinite(pkt.z)) return;
    const r = this.racers.find((x) => x.remotePeerId === pkt.id);
    if (!r) return;
    if (!r.netTargetPos) r.netTargetPos = new THREE.Vector3(pkt.x, pkt.y, pkt.z);
    else r.netTargetPos.set(pkt.x, pkt.y, pkt.z);
    r.netTargetYaw = pkt.yaw;
    r.netTargetYOff = pkt.yOff;
    r.netVelX = Math.sin(pkt.yaw) * pkt.spd;
    r.netVelZ = Math.cos(pkt.yaw) * pkt.spd;
    r.netLastRx = this.elapsed;
    r.speed = pkt.spd;
    r.steerSmooth = pkt.st;
    r.squashY = pkt.sq || 1;
    r.totalProgress = pkt.prog;
    r.lap = pkt.lap;
    // Keep trackS synchronized for accurate item targeting & shortcut projections!
    const normS = ((pkt.prog % this.track.totalLength) + this.track.totalLength) % this.track.totalLength;
    r.lastTrackS = r.trackS;
    r.trackS = normS;
    r.skillActiveTimer = pkt.sk > 0 ? 0.3 : 0;
    r.diveTimer = pkt.d > 0 ? 0.3 : 0;
    r.carving = pkt.c || 0;
    r.feverTimer = pkt.fev > 0 ? 0.3 : 0;
    r.tinyTimer = pkt.tiny > 0 ? 0.3 : 0;
    r.spinTimer = pkt.sp > 0 ? 0.3 : 0;
    r.flipTimer = pkt.fl > 0 ? 0.3 : 0;
    r.slapCombo = pkt.sl || 0;
    if (pkt.fin && !r.finished) {
      r.finished = true;
      r.finishTime = pkt.finT ?? this.raceTime;
      this.cb.onWhisper(`🏁 联机好友【${r.displayName}】冲过终点线啦！`);
    }
  }

  private applyHostBots(bots: HostBotPose[]): void {
    const snap = this.onlineClient.getSnapshot();
    if (snap.isHost) return; // Host is authoritative for AI bots
    for (const bp of bots) {
      if (!Number.isFinite(bp.x) || !Number.isFinite(bp.y) || !Number.isFinite(bp.z)) continue;
      const r = this.racers.find((x) => x.playerSlot === 0 && !x.remotePeerId && x.spec.id === bp.spId);
      if (!r) continue;
      if (!r.netTargetPos) r.netTargetPos = new THREE.Vector3(bp.x, bp.y, bp.z);
      else r.netTargetPos.set(bp.x, bp.y, bp.z);
      r.netTargetYaw = bp.yaw;
      r.netTargetYOff = bp.yOff;
      r.netVelX = Math.sin(bp.yaw) * bp.spd;
      r.netVelZ = Math.cos(bp.yaw) * bp.spd;
      r.netLastRx = this.elapsed;
      r.speed = bp.spd;
      r.lap = bp.lap;
      r.totalProgress = bp.prog;
      const normS = ((bp.prog % this.track.totalLength) + this.track.totalLength) % this.track.totalLength;
      r.lastTrackS = r.trackS;
      r.trackS = normS;
      r.spinTimer = bp.sp > 0 ? 0.3 : 0;
      r.feverTimer = bp.fev > 0 ? 0.3 : 0;
      r.tinyTimer = bp.tiny > 0 ? 0.3 : 0;
      r.skillActiveTimer = bp.sk > 0 ? 0.3 : 0;
      if (bp.fin && !r.finished) {
        r.finished = true;
        r.finishTime = bp.finT ?? this.raceTime;
      }
    }
  }

  private applyRemoteEvent(pkt: RemoteEventPacket): void {
    const r = this.racers.find((x) => x.remotePeerId === pkt.from);
    if (!r) return;
    if (pkt.kind === 'smash' && typeof pkt.gateId === 'number') {
      const sg = this.track.smashGates.find((g) => g.id === pkt.gateId);
      if (sg && sg.brokenTimer <= 0) {
        const yaw = typeof pkt.yaw === 'number' ? pkt.yaw : r.yaw;
        this.track.triggerSmashGate(sg, new THREE.Vector3(Math.sin(yaw), 0.25, Math.cos(yaw)));
        audio.playCrateSmash();
      }
      return;
    }
    if (pkt.kind === 'item' && typeof pkt.itemKind === 'string') {
      r.heldItem = pkt.itemKind as RaceItemKind;
      this.activateItem(r, false);
      return;
    }
    if (pkt.kind === 'skill') {
      this.activateAnimalSkill(r, false);
      return;
    }
    if (pkt.kind === 'emote' && typeof pkt.emoteId === 'string') {
      const meta = EMOTE_LIST.find((e) => e.id === pkt.emoteId) ?? EMOTE_LIST[0];
      this.setThought(r, `${meta.emoji} ${meta.label}`, meta.bubbleBg, 2.2);
      r.honkAnim = 0.45;
      r.jiggleVelZ += 9.0;
      if (r.yOffset <= 0.05) {
        r.vy = Math.max(r.vy, 4.0);
        r.squashY = 1.22;
      }
      audio.playEmoteChirp(meta.id);
    }
  }

  private spawnFxRing(pos: THREE.Vector3, color: number, initRadius: number, expandRate: number, life: number): void {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(initRadius, 0.16, 10, 28),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.copy(pos);
    this.scene.add(ring);
    this.fxEffects.push({ mesh: ring, life, maxLife: life, expandRate });
  }

  private spawnLightningBolt(targetPos: THREE.Vector3): void {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe84d, transparent: true, opacity: 0.95 });
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 16, 6), mat);
    core.position.set(targetPos.x, targetPos.y + 8.0, targetPos.z);
    g.add(core);
    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.85, 16, 8),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.42 }),
    );
    glow.position.copy(core.position);
    g.add(glow);
    this.scene.add(g);
    this.fxEffects.push({ mesh: g, life: 0.5, maxLife: 0.5, expandRate: 0 });
  }

  private createIceCrystalMesh(): THREE.Group {
    const g = new THREE.Group();
    const crys = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.68, 0),
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 0.65,
        roughness: 0.18,
        metalness: 0.2,
      }),
    );
    crys.castShadow = true;
    g.add(crys);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.08, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.82 }),
    );
    halo.rotation.x = Math.PI / 2;
    g.add(halo);
    return g;
  }

  private createSpringTrapMesh(): THREE.Group {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.82, 0.16, 12),
      new THREE.MeshStandardMaterial({ color: 0xd946ef, roughness: 0.35 }),
    );
    base.position.y = 0.08;
    g.add(base);
    const coil = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.1, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.25 }),
    );
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.32;
    g.add(coil);
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0xffe45c, emissive: 0xd97706, emissiveIntensity: 0.3, roughness: 0.3 }),
    );
    top.position.y = 0.52;
    g.add(top);
    return g;
  }

  private activateItem(r: RacerState, broadcast = true): void {
    const kind = r.heldItem;
    if (!kind) return;
    r.heldItem = null;
    if (broadcast && r.playerSlot === 1 && this.onlineClient.isConnected()) {
      this.onlineClient.sendEvent({ kind: 'item', itemKind: kind });
    }

    if (kind === 'chili') {
      r.chiliTimer = 3.4;
      r.stamina = r.spec.maxStamina;
      r.pantTimer = 0;
      r.staminaHealFlash = 0.9;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 9.5);
      this.setThought(r, '🌶️🔥', '#fee2e2', 3.2);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'fire', 22);
      if (r.playerSlot > 0) {
        if (r.playerSlot === 1) this.playerBoostCount++;
        audio.playBoostChime();
        audio.playAnimalVoice(r.spec.id);
      }
    } else if (kind === 'banana') {
      // Wide 3-peel staggered banana barricade + cheeky getaway hop boost!
      const rx = -Math.cos(r.yaw);
      const rz = Math.sin(r.yaw);
      [-1.45, 0, 1.45].forEach((sideOff, idx) => {
        const backDist = 1.7 + (idx === 1 ? 0.5 : 0);
        const bx = r.pos.x - Math.sin(r.yaw) * backDist + rx * sideOff;
        const bz = r.pos.z - Math.cos(r.yaw) * backDist + rz * sideOff;
        const proj = this.track.projectToTrack(bx, bz, r.trackS);
        const mesh = createBananaPeelMesh();
        mesh.scale.setScalar(1.22);
        const bPos = new THREE.Vector3(bx, proj.frame.y + 0.05, bz);
        mesh.position.copy(bPos);
        this.scene.add(mesh);
        this.bananas.push({ id: this.hazardSeq++, pos: bPos, mesh, ownerSpecies: r.spec.id, grace: 0.65 });
      });
      r.boostTimer = Math.max(r.boostTimer, 0.85);
      r.speed = Math.max(r.speed, r.spec.topSpeed + 4.5);
      r.squashY = 1.24;
      this.setThought(r, '🍌😈', '#fef3c7', 1.4);
      if (r.playerSlot > 0) {
        audio.playPickup();
        audio.playSpringBoing();
      }
    } else if (kind === 'honk') {
      this.doAnimalTaunt(r, true);
    } else if (kind === 'pumpkin') {
      const proj = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS);
      const mesh = createRollingPumpkinMesh();
      mesh.scale.setScalar(1.28);
      const startPos = r.pos.clone().add(new THREE.Vector3(Math.sin(r.yaw) * 2.0, 0.65, Math.cos(r.yaw) * 2.0));
      mesh.position.copy(startPos);
      this.scene.add(mesh);
      this.pumpkins.push({
        id: this.hazardSeq++,
        kind: 'pumpkin',
        hitsLeft: 2,
        s: (proj.s + 2.2) % this.track.totalLength,
        lateral: proj.lateral,
        speed: 46.0,
        life: 5.5,
        pos: startPos,
        mesh,
        ownerSpecies: r.spec.id,
      });
      if (r.playerSlot > 0) {
        audio.playSpringBoing();
      }
    } else if (kind === 'bubble') {
      const proj = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS);
      const mesh = createSoapBubbleMesh();
      mesh.scale.setScalar(1.22);
      const startPos = r.pos.clone().add(new THREE.Vector3(Math.sin(r.yaw) * 1.9, 1.0, Math.cos(r.yaw) * 1.9));
      mesh.position.copy(startPos);
      this.scene.add(mesh);
      this.bubbles.push({
        id: this.hazardSeq++,
        s: (proj.s + 2.2) % this.track.totalLength,
        lateral: proj.lateral,
        speed: 44.0,
        life: 5.5,
        pos: startPos,
        mesh,
        ownerSpecies: r.spec.id,
      });
      if (r.playerSlot > 0) {
        audio.playBubblePop();
      }
    } else if (kind === 'bees') {
      const standings = this.computeStandings();
      const targetEntry = standings.find((s) => s.species !== r.spec.id) ?? standings[0];
      const mesh = createBeeSwarmMesh();
      const startPos = r.pos.clone().add(new THREE.Vector3(0, 2.2, 0));
      mesh.position.copy(startPos);
      this.scene.add(mesh);
      this.bees.push({
        id: this.hazardSeq++,
        targetSpecies: targetEntry.species,
        ownerSpecies: r.spec.id,
        pos: startPos,
        mesh,
        phase: 'chase',
        timer: 0.55,
      });
      if (r.playerSlot > 0) {
        audio.playBeeBuzz();
      }
    } else if (kind === 'magnet') {
      r.magnetTimer = 5.0;
      r.boostTimer = Math.max(r.boostTimer, 2.2);
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.4);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 7.2);
      this.setThought(r, '🧲⚡', '#e0f2fe', 3.0);
      this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0x38bdf8, 1.2, 16, 0.5);
      let pulled = 0;
      for (const other of this.racers) {
        if (other !== r && other.pos.distanceTo(r.pos) < 13.5 && !this.isShielded(other)) {
          other.speed *= 0.6;
          this.setThought(other, '🧲😵', '#fee2e2', 1.4);
          pulled++;
        }
      }
      if (r.playerSlot > 0) {
        audio.playBoostChime();
      }
    } else if (kind === 'feather_tornado') {
      this.spawnTornadoFrom(r);
      if (r.playerSlot > 0) {
        audio.playSkillWhoosh();
      }
    } else if (kind === 'apple_shower') {
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.7);
      r.pantTimer = 0;
      r.staminaHealFlash = 1.0;
      r.boostTimer = Math.max(r.boostTimer, 1.8);
      r.speed = Math.max(r.speed, r.spec.topSpeed + 6.0);
      // Immediately grant +1 apple into the player's basket too!
      this.collectApple(r, { respawnTimer: 0, mesh: new THREE.Group(), pos: r.pos.clone() });
      const proj = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS);
      [5.5, 9.0, 12.5, 16.0].forEach((ahead) => {
        const f = this.track.sampleAt((proj.s + ahead) % this.track.totalLength);
        const pos = f.point.clone().addScaledVector(f.right, proj.lateral);
        pos.y = f.y + 0.65;
        const m = createGoldenAppleMesh();
        m.position.copy(pos);
        this.scene.add(m);
        this.droppedApples.push({ id: this.hazardSeq++, pos, mesh: m, life: 10.0 });
      });
      if (r.playerSlot > 0) {
        audio.playFeverFanfare();
        this.setThought(r, '🍎🌧️', '#dcfce7', 1.8);
      }
    } else if (kind === 'firework_rocket') {
      r.rocketTimer = 3.2;
      r.stamina = r.spec.maxStamina;
      r.pantTimer = 0;
      r.staminaHealFlash = 0.9;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 13.8);
      r.vy = Math.max(r.vy, 6.5);
      this.setThought(r, '🚀🎆', '#fef3c7', 3.2);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 'confetti', 26);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'fire', 20);
      if (r.playerSlot > 0) {
        if (r.playerSlot === 1) this.playerBoostCount++;
        this.screenShake = Math.max(this.screenShake, 0.16);
        audio.playFeverFanfare();
        audio.playSkillWhoosh();
      }
    } else if (kind === 'thunder_cloud') {
      let zapped = 0;
      const victims: RacerState[] = [];
      for (const other of this.racers) {
        if (other === r) continue;
        if (other.totalProgress > r.totalProgress - 2.0) victims.push(other);
      }
      // If user is already #1, zap ALL trailing rivals!
      const targets = victims.length > 0 ? victims : this.racers.filter((o) => o !== r);
      for (const t of targets) {
        this.spawnLightningBolt(t.pos);
        this.particles.emitBurst(t.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'slip_stars', 16);
        if (!this.isShielded(t)) {
          this.applyStun(t, 1.25, 7.6, '⚡ 雷劈变迷你');
          t.tinyTimer = Math.max(t.tinyTimer, 3.6);
          t.speed *= 0.52;
          audio.playAnimalVoice(t.spec.id);
          if (t.playerSlot > 0) this.cb.onWhisper(`⚠️ 被【${r.spec.name}】天雷劈中：震晕并缩小成迷你豆丁！`);
          zapped++;
        }
      }
      r.boostTimer = Math.max(r.boostTimer, 1.2);
      this.setThought(r, '⚡🌩️', '#fef3c7', 1.8);
      if (r.playerSlot > 0) {
        this.screenShake = Math.max(this.screenShake, 0.22);
        if (r.playerSlot === 1 && zapped > 0) this.advanceBounty('hit_rivals');
        audio.playCrateSmash();
        audio.playSkillWhoosh();
      }
    } else if (kind === 'mega_spring') {
      r.vy = 16.5;
      r.flipTimer = 0.65;
      r.trickReady = true;
      r.boostTimer = Math.max(r.boostTimer, 2.4);
      r.speed = Math.max(r.speed, r.spec.topSpeed + 8.8);
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.4);
      this.setThought(r, '🎁⬆️', '#fef3c7', 2.0);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'confetti', 20);
      // Drop a glowing bouncy spring trap behind you!
      const bx = r.pos.x - Math.sin(r.yaw) * 2.1;
      const bz = r.pos.z - Math.cos(r.yaw) * 2.1;
      const bProj = this.track.projectToTrack(bx, bz, r.trackS);
      const sm = this.createSpringTrapMesh();
      const sPos = new THREE.Vector3(bx, bProj.frame.y + 0.04, bz);
      sm.position.copy(sPos);
      this.scene.add(sm);
      this.charmTraps.push({
        id: this.hazardSeq++,
        kind: 'spring_pad',
        pos: sPos,
        mesh: sm,
        ownerSpecies: r.spec.id,
        life: 16.0,
        grace: 0.75,
      });
      if (r.playerSlot > 0) {
        audio.playSpringBoing();
        audio.playBoostChime();
      }
    } else if (kind === 'ice_bomb') {
      const proj = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS);
      const mesh = this.createIceCrystalMesh();
      const startPos = r.pos.clone().add(new THREE.Vector3(Math.sin(r.yaw) * 2.0, 0.9, Math.cos(r.yaw) * 2.0));
      mesh.position.copy(startPos);
      this.scene.add(mesh);
      this.pumpkins.push({
        id: this.hazardSeq++,
        kind: 'ice_bomb',
        hitsLeft: 1,
        s: (proj.s + 2.2) % this.track.totalLength,
        lateral: proj.lateral,
        speed: 50.0,
        life: 5.0,
        pos: startPos,
        mesh,
        ownerSpecies: r.spec.id,
      });
      if (r.playerSlot > 0) {
        audio.playSkillWhoosh();
      }
    } else if (kind === 'ghost_cloak') {
      r.ghostTimer = 4.2;
      r.pantTimer = 0;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 6.2);
      this.setThought(r, '👻 幽灵隐身', '#e0f2fe', 4.2);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'bubbles', 20);
      // Steal a held item from a rival if any rival is holding one!
      const victim = this.racers.find((o) => o !== r && o.heldItem !== null);
      if (victim && victim.heldItem) {
        const stolenKind = victim.heldItem;
        victim.heldItem = null;
        r.heldItem = stolenKind;
        this.setThought(victim, '👻 道具被偷', '#e0f2fe', 2.0);
        if (victim.playerSlot > 0) {
          this.cb.onWhisper(`⚠️ 被【${r.spec.name}】幽灵披风顺手偷走了道具！`);
        }
        if (r.playerSlot > 0) {
          audio.playRouletteDing();
        }
      } else {
        r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.6);
        r.staminaHealFlash = 0.9;
        r.boostTimer = Math.max(r.boostTimer, 2.2);
        if (r.playerSlot > 0) {
          audio.playSkillWhoosh();
          audio.playBoostChime();
        }
      }
    } else if (kind === 'swap_ray') {
      let target: RacerState | null = null;
      let bestDelta = 75.0;
      for (const o of this.racers) {
        if (o === r || o.finished || o.bubbleTimer > 0) continue;
        const delta = o.totalProgress - r.totalProgress;
        if (delta > 2.0 && delta < bestDelta) {
          bestDelta = delta;
          target = o;
        }
      }
      if (target) {
        const startPt = r.pos.clone().add(new THREE.Vector3(0, 0.9, 0));
        const endPt = target.pos.clone().add(new THREE.Vector3(0, 0.9, 0));
        const len = Math.max(0.5, startPt.distanceTo(endPt));
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.24, len, 8),
          new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.9 }),
        );
        beam.position.copy(startPt).lerp(endPt, 0.5);
        beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endPt.clone().sub(startPt).normalize());
        this.scene.add(beam);
        this.fxEffects.push({ mesh: beam, life: 0.55, maxLife: 0.55, expandRate: 0 });

        const myPos = r.pos.clone();
        const myS = r.trackS;
        const myLastS = r.lastTrackS;
        const myProg = r.totalProgress;
        const myLap = r.lap;
        const myYaw = r.yaw;

        r.pos.copy(target.pos);
        r.trackS = target.trackS;
        r.lastTrackS = target.lastTrackS;
        r.totalProgress = target.totalProgress;
        r.lap = target.lap;
        r.yaw = target.yaw;
        r.boostTimer = Math.max(r.boostTimer, 1.6);
        r.speed = Math.max(r.speed, r.spec.topSpeed + 6.5);
        if (r.playerSlot === 1) this.snapCameraNear(r);

        target.pos.copy(myPos);
        target.trackS = myS;
        target.lastTrackS = myLastS;
        target.totalProgress = myProg;
        target.lap = myLap;
        target.yaw = myYaw;
        target.spinTimer = Math.max(target.spinTimer, 0.7);
        this.setThought(target, '🛸 位置被互换', '#f3e8ff', 2.4);
        this.setThought(r, '🛸✨', '#f3e8ff', 2.0);
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'confetti', 20);
        if (target.playerSlot > 0) {
          this.cb.onWhisper(`⚠️ 被【${r.spec.name}】整蛊互换枪强行换到了后方！`);
        } else if (r.playerSlot > 0) {
          if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
          audio.playRouletteDing();
          this.cb.onWhisper(`🛸 与【${target.spec.name}】乾坤互换，反超 ${Math.round(bestDelta)} 米！`);
        }
      } else {
        // Already #1 (or nobody within 75m ahead): rearward gravity blast shoves #2 back 14m + victory boost!
        const standings = this.computeStandings();
        const chaserEntry = standings.find((s) => s.species !== r.spec.id);
        const chaser = chaserEntry ? this.racers.find((x) => x.spec.id === chaserEntry.species) : null;
        if (chaser && !chaser.finished && !this.isShielded(chaser)) {
          const backS = (chaser.trackS - 14.0 + this.track.totalLength) % this.track.totalLength;
          const bf = this.track.sampleAt(backS);
          chaser.pos.copy(bf.point);
          chaser.trackS = bf.s;
          chaser.lastTrackS = bf.s;
          chaser.totalProgress = Math.max(0, chaser.totalProgress - 14.0);
          this.applyStun(chaser, 0.9, 6.5, '🛸 被轰退14米');
          if (chaser.playerSlot > 0) this.cb.onWhisper(`⚠️ 被头名【${r.spec.name}】引力冲击炮轰退 14 米！`);
        }
        r.boostTimer = Math.max(r.boostTimer, 2.0);
        r.speed = Math.max(r.speed, r.spec.topSpeed + 7.5);
        this.setThought(r, '🛸👑', '#f3e8ff', 2.0);
        if (r.playerSlot > 0) {
          audio.playBoostChime();
        }
      }
    }
  }

  private spawnTornadoFrom(r: RacerState, latOffset = 0): void {
    const proj = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS);
    const mesh = createTornadoItemMesh();
    const rx = -Math.cos(r.yaw);
    const rz = Math.sin(r.yaw);
    const startPos = r.pos.clone().add(new THREE.Vector3(Math.sin(r.yaw) * 2.2 + rx * latOffset, 0.1, Math.cos(r.yaw) * 2.2 + rz * latOffset));
    mesh.position.copy(startPos);
    this.scene.add(mesh);
    this.tornadoes.push({
      id: this.hazardSeq++,
      s: (proj.s + 2.4) % this.track.totalLength,
      lateral: THREE.MathUtils.clamp(proj.lateral + latOffset, -this.track.halfWidth + 1.4, this.track.halfWidth - 1.4),
      speed: 44.0,
      life: 5.5,
      pos: startPos,
      mesh,
      ownerSpecies: r.spec.id,
    });
  }

  private activateAnimalSkill(r: RacerState, broadcast = true): void {
    if (broadcast && r.playerSlot === 1 && this.onlineClient.isConnected()) {
      this.onlineClient.sendEvent({ kind: 'skill' });
    }
    r.skillCd = r.spec.skillCooldown;
    r.pantTimer = 0;
    audio.playSkillWhoosh();
    audio.playAnimalVoice(r.spec.id);

    // Buck off anyone piggyback riding on our back (except Koala's un-buckable Parasite Ultimate!)
    for (const o of this.racers) {
      if (o.ridingTarget === r.spec.id && !(o.spec.id === 'koala' && o.skillActiveTimer > 0)) {
        o.ridingTarget = null;
        o.rideImmunity = 2.0;
        o.vy = 7.2;
        o.lateralVel = (Math.random() < 0.5 ? -1 : 1) * 7.5;
        this.cb.onWhisper(`💢 ${r.spec.name}发大招把背上的${o.spec.name}直接甩飞！`);
      }
    }

    if (r.spec.id === 'goose') {
      r.skillActiveTimer = 2.8;
      r.skillPulseTimer = 0.01;
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.5);
      r.speed = Math.max(r.speed, r.spec.topSpeed + 8.0);
      this.setThought(r, '🪽 霸道连嘎', '#fef3c7', 2.8);
    } else if (r.spec.id === 'corgi') {
      r.skillActiveTimer = 2.7;
      r.skillPulseTimer = 0.12;
      r.stamina = r.spec.maxStamina;
      r.staminaHealFlash = 0.9;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 8.8);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 'hearts', 18);
      for (const o of this.racers) {
        if (o !== r && o.pos.distanceTo(r.pos) < 8.5) {
          if (!this.isShielded(o)) {
            o.charmTimer = 2.2;
            this.setThought(o, '😍 方向反转', '#fce7f3', 2.4);
            audio.playAnimalVoice(o.spec.id);
            if (o.playerSlot > 0) this.cb.onWhisper(`⚠️ 中了【${r.spec.name}】电臀魅惑：左右方向盘反转！`);
          }
          if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
        }
      }
      this.setThought(r, '🍑 电臀魅惑', '#fce7f3', 2.5);
      if (r.playerSlot > 0) {
        audio.playBoostChime();
      }
    } else if (r.spec.id === 'bunny') {
      r.skillActiveTimer = 3.0;
      r.bunnyHopsLeft = 2; // This first leap + 2 auto moon-hops on landing = Triple-Hop Moon Gravity!
      r.vy = 14.2;
      r.flipTimer = 0.65;
      r.trickQueued = true;
      r.boostTimer = Math.max(r.boostTimer, 2.8);
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.65);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 9.0);
      this.setThought(r, '🥕🌙', '#fef3c7', 2.6);
      audio.playSpringBoing();
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'confetti', 16);
      const proj = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS);
      [-1.5, 1.5].forEach((latOff) => {
        const mesh = createMiniCarrotMesh();
        mesh.scale.setScalar(1.85);
        const startPos = r.pos.clone().add(new THREE.Vector3(Math.sin(r.yaw) * 1.8, 0.6, Math.cos(r.yaw) * 1.8));
        mesh.position.copy(startPos);
        this.scene.add(mesh);
        this.pumpkins.push({
          id: this.hazardSeq++,
          s: (proj.s + 2.0) % this.track.totalLength,
          lateral: THREE.MathUtils.clamp(proj.lateral + latOff, -this.track.halfWidth + 1.2, this.track.halfWidth - 1.2),
          speed: 39.0,
          life: 3.0,
          pos: startPos,
          mesh,
          ownerSpecies: r.spec.id,
        });
      });
    } else if (r.spec.id === 'pig') {
      r.skillActiveTimer = 3.2;
      r.skillPulseTimer = 1;
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.55);
      r.speed = Math.max(r.speed, r.spec.topSpeed + 9.4);
      this.setThought(r, '🎳 保龄冲撞', '#fce7f3', 3.2);
    } else if (r.spec.id === 'sheep') {
      r.skillActiveTimer = 3.8;
      r.stamina = r.spec.maxStamina;
      r.staminaHealFlash = 0.95;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 7.6);
      r.honkAnim = 0.5;
      this.setThought(r, '☁️ 反伤护盾', '#e0f2fe', 3.8);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'confetti', 22);
      if (r.playerSlot > 0) {
        audio.playSpringBoing();
        audio.playBoostChime();
      }
    } else if (r.spec.id === 'cat') {
      r.skillActiveTimer = 2.45;
      const oldPos = r.pos.clone();
      const oldS = r.trackS;
      this.particles.emitBurst(oldPos.clone().add(new THREE.Vector3(0, 0.7, 0)), 'cream', 18);
      const proj = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS);
      const destF = this.track.sampleAt((proj.s + 21.5) % this.track.totalLength);
      const clampedLat = THREE.MathUtils.clamp(proj.lateral, -this.track.halfWidth + 0.9, this.track.halfWidth - 0.9);
      r.pos.copy(destF.point).addScaledVector(destF.right, clampedLat);
      r.pos.y = destF.y;
      r.trackS = destF.s;
      r.totalProgress += 21.5;
      r.boostTimer = Math.max(r.boostTimer, 2.3);
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.55);
      r.staminaHealFlash = 0.8;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 8.5);
      r.squashY = 1.3;
      if (r.playerSlot === 1) this.snapCameraNear(r);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 'sparkles', 22);
      let _slashedUnused = 0;
      void _slashedUnused;
      for (const o of this.racers) {
        if (o === r) continue;
        let ds = o.trackS - oldS;
        if (ds < -this.track.totalLength * 0.5) ds += this.track.totalLength;
        if (ds > -2.5 && ds < 20.5) {
          this.applyStun(o, 1.15, 7.6, '⚡ 瞬身斩晕');
          this.particles.emitBurst(o.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'slip_stars', 12);
          if (o.playerSlot > 0) this.cb.onWhisper(`⚠️ 被【${r.spec.name}】瞬身替身斩晕！`);
          if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
        }
      }
      // Leave a giant Ninja Wooden Substitution Log Decoy right where Cat vanished!
      const logGrp = new THREE.Group();
      const logCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.48, 1.4, 12),
        new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.85 }),
      );
      logCyl.position.y = 0.7;
      logCyl.castShadow = true;
      const leaf = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.45, 6),
        new THREE.MeshStandardMaterial({ color: 0x4ca64c, roughness: 0.7 }),
      );
      leaf.position.set(0.35, 1.15, 0);
      leaf.rotation.z = -0.6;
      logGrp.add(logCyl, leaf);
      logGrp.position.set(oldPos.x, oldPos.y, oldPos.z);
      this.scene.add(logGrp);
      this.charmTraps.push({
        id: this.hazardSeq++,
        kind: 'log_decoy',
        pos: oldPos.clone(),
        mesh: logGrp,
        ownerSpecies: r.spec.id,
        life: 9.0,
        grace: 0.5,
      });
      this.setThought(r, '⚡ 瞬身木桩', '#fef3c7', 1.6);
      if (r.playerSlot > 0) {
        audio.playBoostChime();
      }
    } else if (r.spec.id === 'duck') {
      // 🌧️ GLOBAL CLOUDBURST FLOOD (3.7s track-wide rainstorm!)
      r.skillActiveTimer = 3.7;
      this.duckFloodTimer = Math.max(this.duckFloodTimer, 3.7);
      r.speed = Math.max(r.speed, r.spec.topSpeed + 8.9);
      r.stamina = r.spec.maxStamina;
      r.staminaHealFlash = 0.9;
      this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0x38bdf8, 1.4, 24, 0.72);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'splash', 24);
      this.setThought(r, '🌧️ 全图暴雨', '#e0f2fe', 3.7);
      audio.playPoolSplash();
      this.cb.onWhisper(`🌧️ 【${r.spec.name}】召唤全图暴雨！3.7 秒非水路动物打滑减速！`);
    } else if (r.spec.id === 'fox') {
      // 🦊 POSITION SWAP ("狐仙乾坤大挪移")!!
      r.skillActiveTimer = 2.3;
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.55);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 8.4);
      let swapTarget: RacerState | null = null;
      let bestAhead = 34.0;
      for (const o of this.racers) {
        if (o === r || o.finished || o.bubbleTimer > 0) continue;
        const dProg = o.totalProgress - r.totalProgress;
        if (dProg > 2.5 && dProg < bestAhead) {
          bestAhead = dProg;
          swapTarget = o;
        }
      }
      if (swapTarget) {
        const myPos = r.pos.clone();
        const myS = r.trackS;
        const myLastS = r.lastTrackS;
        const myProg = r.totalProgress;
        const myLap = r.lap;
        const myYaw = r.yaw;

        this.particles.emitBurst(myPos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'fire', 18);
        this.particles.emitBurst(swapTarget.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'sparkles', 20);

        r.pos.copy(swapTarget.pos);
        r.trackS = swapTarget.trackS;
        r.lastTrackS = swapTarget.lastTrackS;
        r.totalProgress = swapTarget.totalProgress;
        r.lap = swapTarget.lap;
        r.yaw = swapTarget.yaw;
        r.squashY = 1.32;
        if (r.playerSlot === 1) this.snapCameraNear(r);

        swapTarget.pos.copy(myPos);
        swapTarget.trackS = myS;
        swapTarget.lastTrackS = myLastS;
        swapTarget.totalProgress = myProg;
        swapTarget.lap = myLap;
        swapTarget.yaw = myYaw;
        swapTarget.spinTimer = Math.max(swapTarget.spinTimer, 0.75);
        this.setThought(swapTarget, '🦊 位置被互换', '#ffedd5', 2.4);
        this.setThought(r, '🦊✨', '#fef3c7', 2.0);
        if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
        if (swapTarget.playerSlot > 0) {
          audio.playRouletteDing();
          this.cb.onWhisper(`⚠️ 中了【${r.spec.name}】乾坤大挪移：你被强行互换到了后方！`);
        } else if (r.playerSlot > 0) {
          audio.playRouletteDing();
          audio.playBoostChime();
          this.cb.onWhisper(`🦊 乾坤大挪移！与【${swapTarget.spec.name}】互换位置！`);
        }
      } else {
        if (!r.heldItem) r.heldItem = this.rollComedyItem(r);
        r.boostTimer = Math.max(r.boostTimer, 2.0);
        this.setThought(r, '🦊🎩', '#ffedd5', 2.0);
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 'sparkles', 18);
        if (r.playerSlot > 0) {
          audio.playBoostChime();
          audio.playPickup();
          const itemTag = r.heldItem ? `【${RACE_ITEMS[r.heldItem].emoji}${RACE_ITEMS[r.heldItem].name}】` : '超级加速';
          this.cb.onWhisper(`🦊 领跑狐仙魔术！凭空变出神秘道具${itemTag}并开启疾风冲刺!!`);
        }
      }
    } else if (r.spec.id === 'panda') {
      // ☯️ TAI-CHI SPEED SIPHON EQUILIBRIUM FIELD (steals excess speed from faster rivals!)
      r.skillActiveTimer = 3.4;
      r.skillPulseTimer = 0.1;
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.55);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 6.4);
      this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 0xe2e8f0, 1.4, 22, 0.72);
      this.setThought(r, '☯️ 太极吸速', '#dcfce7', 3.0);
      if (r.playerSlot > 0) audio.playBoostChime();
    } else if (r.spec.id === 'penguin') {
      r.skillActiveTimer = 3.0;
      r.skillPulseTimer = 0.15;
      r.diveTimer = Math.max(r.diveTimer, 3.0);
      r.diveSlippery = true;
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.55);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 9.4);
      this.setThought(r, '🧊🚀', '#e0f2fe', 2.8);
      audio.playBellyDive(true);
      audio.playBoostChime();
      if (r.playerSlot > 0) this.cb.onWhisper('🧊 极地超音速冰鱼雷！全速贴地狂飙撞碎木箱，身后连撒 5 块滑冰陷阱!!');
    } else if (r.spec.id === 'frog') {
      r.skillActiveTimer = 2.2;
      let target: RacerState | null = null;
      let bestDist = 28.5;
      const fwdX = Math.sin(r.yaw);
      const fwdZ = Math.cos(r.yaw);
      for (const o of this.racers) {
        if (o === r || o.bubbleTimer > 0) continue;
        const dx = o.pos.x - r.pos.x;
        const dz = o.pos.z - r.pos.z;
        const d = Math.hypot(dx, dz);
        const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.1, d);
        if (d < bestDist && dot > 0.25) {
          bestDist = d;
          target = o;
        }
      }
      r.vy = 12.2;
      r.boostTimer = Math.max(r.boostTimer, 2.2);
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.6);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + (target ? 11.2 : 9.6));
      r.flipTimer = 0.6;
      r.trickQueued = true;
      audio.playSpringBoing();
      audio.playBoostChime();
      if (target) {
        // Render visible 3D elastic pink Frog Tongue connecting Frog -> Target!
        const startPt = r.pos.clone().add(new THREE.Vector3(0, r.yOffset + 0.65, 0));
        const endPt = target.pos.clone().add(new THREE.Vector3(0, target.yOffset + 0.65, 0));
        const distT = Math.max(0.5, startPt.distanceTo(endPt));
        const tMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.14, distT, 8),
          new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.35 }),
        );
        tMesh.position.copy(startPt).lerp(endPt, 0.5);
        tMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endPt.clone().sub(startPt).normalize());
        this.scene.add(tMesh);
        this.activeTongues.push({ mesh: tMesh, life: 0.45 });

        // Physically yank the rival 10m BACKWARD behind Frog while slingshotting Frog past them!
        const yankS = (target.trackS - 10.0 + this.track.totalLength) % this.track.totalLength;
        const yf = this.track.sampleAt(yankS);
        target.pos.copy(yf.point);
        target.trackS = yf.s;
        target.lastTrackS = yf.s;
        target.totalProgress = Math.max(0, target.totalProgress - 10.0);
        this.applyStun(target, 1.2, 8.2, '👅 被长舌扯退');
        if (target.heldItem && !r.heldItem) {
          r.heldItem = target.heldItem;
          target.heldItem = null;
        }
        this.particles.emitBurst(endPt, 'hearts', 16);
        if (target.playerSlot > 0) {
          this.cb.onWhisper(`⚠️ 被【${r.spec.name}】长舌钩索硬扯后退 10 米！`);
        } else if (r.playerSlot > 0) {
          if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
        }
      }
      this.setThought(r, '👅🚀', '#dcfce7', 2.0);
    } else if (r.spec.id === 'hamster') {
      r.skillActiveTimer = 2.8;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 7.4);
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.75);
      r.staminaHealFlash = 0.95;
      this.setThought(r, '🔮⚡', '#fef3c7', 2.8);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 'confetti', 20);
      if (r.playerSlot > 0) {
        audio.playBoostChime();
        this.cb.onWhisper('🔮 量子吸果仓鼠球！狂吸 14 米苹果，每吃 1 颗续时 +0.38s 再加速!!');
      }
    } else if (r.spec.id === 'shiba') {
      r.skillActiveTimer = 2.9;
      r.skillPulseTimer = 0.45;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 8.0);
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.6);
      r.staminaHealFlash = 0.9;
      this.setThought(r, '🔥🐕', '#ffedd5', 2.9);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'fire', 20);
      if (r.playerSlot > 0) {
        audio.playBoostChime();
        this.screenShake = Math.max(this.screenShake, 0.14);
        this.cb.onWhisper('🔥 秋名山排水渠飘移！2.9 秒 1.9 倍抓地过弯零掉速，转弯越急提速越猛!!');
      }
    } else if (r.spec.id === 'owl') {
      r.skillActiveTimer = 3.4;
      r.vy = 12.8;
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.55);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 8.8);
      r.trickReady = true;
      this.spawnTornadoFrom(r, -2.2);
      this.spawnTornadoFrom(r, 2.2);
      this.setThought(r, '🌪️🦉', '#e0f2fe', 3.4);
      if (r.playerSlot > 0) {
        audio.playBoostChime();
        this.cb.onWhisper('🌪️ 高空巡航双飓风制空！升空 3.2 米无视一切地面路障并齐发两道龙卷风!!');
      }
    } else if (r.spec.id === 'bull') {
      // 🐂 UNSTOPPABLE STRAIGHT-LINE JUGGERNAUT (immune to all terrain/CC, steering locked tight!)
      r.skillActiveTimer = 3.4;
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.5);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 10.8);
      this.setThought(r, '🐂 直线霸体', '#fee2e2', 3.4);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 'fire', 20);
      if (r.playerSlot > 0) {
        this.screenShake = Math.max(this.screenShake, 0.18);
        audio.playBoostChime();
      }
    } else if (r.spec.id === 'capybara') {
      r.skillActiveTimer = 4.2;
      r.skillPulseTimer = 0.05;
      r.stamina = r.spec.maxStamina;
      r.staminaHealFlash = 0.95;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 5.0);
      this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.45, 0)), 0xf59e0b, 1.4, 24, 0.78);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 'sparkles', 18);
      this.setThought(r, '🍊 佛系结界', '#ffedd5', 4.0);
      for (const o of this.racers) {
        if (o !== r && o.pos.distanceTo(r.pos) < 12.0 && !this.isShielded(o)) {
          o.zenSilenceTimer = Math.max(o.zenSilenceTimer, 1.2);
          o.spurTimer = 0;
          this.setThought(o, '🍊 沉默禁武', '#ffedd5', 2.0);
          if (o.playerSlot > 0) this.cb.onWhisper(`⚠️ 中了【${r.spec.name}】佛系沉默：暂时无法拍打/用道具！`);
        }
      }
      if (r.playerSlot > 0) audio.playBoostChime();
    } else if (r.spec.id === 'kangaroo') {
      r.skillActiveTimer = 3.8;
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.35);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 5.8);
      this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.65, 0)), 0xfb923c, 1.2, 16, 0.55);
      this.setThought(r, '🥊 拳王反杀', '#fef3c7', 3.6);
      audio.playSpringBoing();
      audio.playBoostChime();
    } else if (r.spec.id === 'hedgehog') {
      r.skillActiveTimer = 3.2;
      r.slapCombo = Math.max(r.slapCombo, 3);
      r.slapComboTimer = 3.4;
      r.spurTimer = Math.max(r.spurTimer, 3.2);
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.5);
      r.staminaHealFlash = 0.9;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 9.0);
      this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0x38bdf8, 1.1, 18, 0.5);
      this.setThought(r, '⏱️ 时间膨胀', '#e0f2fe', 3.2);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'sparkles', 18);
      if (r.playerSlot > 0) audio.playBoostChime();
    } else if (r.spec.id === 'alpaca') {
      r.skillActiveTimer = 3.0;
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.55);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 8.8);
      const sorted = [...this.racers].sort((a, b) => b.totalProgress - a.totalProgress);
      const trueLeader = sorted.find((o) => !o.finished) ?? null;
      const leader = trueLeader && trueLeader !== r ? trueLeader : null;
      // Also splash the nearest rival right ahead of Alpaca within 20m so Alpaca climbs consistently from mid-pack!
      const aheadNearest =
        this.racers
          .filter((o) => o !== r && o !== leader && !o.finished && o.totalProgress - r.totalProgress > 1.5 && o.totalProgress - r.totalProgress < 20.0)
          .sort((a, b) => a.totalProgress - b.totalProgress)[0] ?? null;
      this.setThought(r, '🦙🎯', '#e0f2fe', 2.0);
      if (leader) {
        this.spawnFxRing(leader.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 0x38bdf8, 1.0, 18, 0.65);
        this.particles.emitBurst(leader.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 'splash', 24);
        if (!this.isShielded(leader)) {
          leader.speed *= 0.55;
          this.applyStun(leader, 0.85, 6.8, '🦙 遭头名制裁');
          if (leader.heldItem) leader.heldItem = null;
          if (leader.playerSlot > 0) {
            this.cb.onWhisper(`⚠️ 中了【${r.spec.name}】全图制裁：遭口水云震晕并打掉道具！`);
          }
        }
        audio.playBubblePop();
        audio.playAnimalVoice(leader.spec.id);
        if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
        if (r.playerSlot > 0) this.cb.onWhisper(`💦 跨全图制裁领跑者【${leader.spec.name}】！`);
      }
      if (aheadNearest && !this.isShielded(aheadNearest)) {
        this.particles.emitBurst(aheadNearest.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 'splash', 16);
        aheadNearest.speed *= 0.62;
        this.applyStun(aheadNearest, 0.75, 5.8, '🦙 彩虹口水');
        if (aheadNearest.playerSlot > 0) this.cb.onWhisper(`⚠️ 被【${r.spec.name}】顺手一口彩虹口水溅晕！`);
      }
    } else if (r.spec.id === 'koala') {
      r.skillActiveTimer = 3.0;
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.45);
      let host: RacerState | null = null;
      let bestAhead = 28.0;
      for (const o of this.racers) {
        if (o === r || o.finished || o.bubbleTimer > 0) continue;
        const dp = o.totalProgress - r.totalProgress;
        if (dp > 1.0 && dp < bestAhead) {
          bestAhead = dp;
          host = o;
        }
      }
      if (host) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 'confetti', 14);
        r.ridingTarget = host.spec.id;
        r.rideTimer = 3.0;
        r.pos.copy(host.pos);
        r.yOffset = host.yOffset + 1.08;
        if (r.playerSlot === 1) {
          this.advanceBounty('piggyback');
          this.snapCameraNear(r);
        }
        this.setThought(r, '🐨 寄生吸气', '#dcfce7', 3.0);
        this.setThought(host, '🐨 被骑背吸气', '#fee2e2', 3.0);
        audio.playSpringBoing();
        if (host.playerSlot > 0) {
          this.cb.onWhisper(`⚠️ 被【${r.spec.name}】寄生骑背：车速被白嫖且体力持续被抽干！`);
        } else if (r.playerSlot > 0) {
          this.cb.onWhisper(`🐨 空降骑上【${host.spec.name}】后背，正在吸干对方体力！`);
        }
      } else {
        r.speed = Math.max(r.speed, r.spec.topSpeed + 8.8);
        r.stamina = r.spec.maxStamina;
        this.setThought(r, '🌿🐨', '#dcfce7', 2.6);
      }
    } else if (r.spec.id === 'raccoon') {
      r.skillActiveTimer = 2.4;
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.48);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 8.0);
      this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xa78bfa, 1.4, 24, 0.65);
      let stolenBest: RaceItemKind | null = null;
      let hackedCount = 0;
      for (const o of this.racers) {
        if (o === r || o.finished) continue;
        const dp = o.totalProgress - r.totalProgress;
        if (dp > -6.0 && dp < 38.0) {
          let hitThis = false;
          if (o.heldItem && o.heldItem !== 'banana') {
            if (!stolenBest) stolenBest = o.heldItem;
            o.heldItem = 'banana';
            hitThis = true;
            this.setThought(o, '🦝 道具变香蕉', '#ede9fe', 2.4);
            if (o.playerSlot > 0) this.cb.onWhisper(`⚠️ 中了【${r.spec.name}】道具黑客：手中道具被掉包成了香蕉皮！`);
          } else if (o.apples > 0) {
            o.apples--;
            r.apples = Math.min(5, r.apples + 1);
            r.stamina = Math.min(r.spec.maxStamina, r.stamina + 20);
            hitThis = true;
            this.setThought(o, '🦝 苹果被偷', '#ede9fe', 2.0);
            if (o.playerSlot > 0) this.cb.onWhisper(`⚠️ 被【${r.spec.name}】顺手偷走了一颗红苹果！`);
          }
          if (hitThis) {
            hackedCount++;
            this.particles.emitBurst(o.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'sparkles', 10);
          }
        }
      }
      if (stolenBest) {
        r.heldItem = stolenBest;
      } else {
        const elitePool: RaceItemKind[] = ['firework_rocket', 'magnet', 'swap_ray', 'thunder_cloud', 'chili'];
        r.heldItem = elitePool[Math.floor(Math.random() * elitePool.length)];
      }
      this.setThought(r, '🎭 道具掉包', '#ede9fe', 2.0);
      audio.playPickup();
      if (r.playerSlot > 0 && hackedCount > 0) {
        if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
        const m = RACE_ITEMS[r.heldItem];
        this.cb.onWhisper(`🎭 掉包 ${hackedCount} 名对手并顺手抢走【${m.emoji}${m.name}】！`);
      }
    } else if (r.spec.id === 'flamingo') {
      r.skillActiveTimer = 3.7;
      this.flamingoLowGravTimer = Math.max(this.flamingoLowGravTimer, 3.7);
      r.vy = Math.max(r.vy, 9.6);
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.45);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 6.6);
      this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xf472b6, 1.5, 26, 0.72);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 'hearts', 20);
      // Immediately float all grounded rivals upward into low-gravity slow-mo!
      for (const o of this.racers) {
        if (o !== r && !o.finished && o.yOffset < 0.6 && !this.isShielded(o)) {
          o.vy = Math.max(o.vy, 7.6);
          this.setThought(o, '🩰 全场失重', '#fce7f3', 2.2);
        }
      }
      this.setThought(r, '🩰 全场失重', '#fce7f3', 3.7);
      audio.playBoostChime();
      this.cb.onWhisper(`🩰 【${r.spec.name}】发动全场失重！3.7 秒全赛道重力减半！`);
    } else if (r.spec.id === 'polarbear') {
      r.skillActiveTimer = 3.2;
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.55);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 9.0);
      this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.45, 0)), 0x7dd3fc, 1.5, 28, 0.78);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 'splash', 24);
      for (const o of this.racers) {
        if (o !== r && o.pos.distanceTo(r.pos) < 14.0) {
          if (!this.isShielded(o)) {
            o.frostLockTimer = Math.max(o.frostLockTimer, 3.2);
            o.stamina = 0;
            o.spurTimer = 0;
            this.setThought(o, '❄️ 体力冻结', '#e0f2fe', 3.2);
            audio.playAnimalVoice(o.spec.id);
            if (o.playerSlot > 0) {
              this.cb.onWhisper(`⚠️ 中了【${r.spec.name}】耐力冻结：体力清零 3.2 秒无法回气！`);
            }
          }
          if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
        }
      }
      this.setThought(r, '❄️ 极寒永冬', '#e0f2fe', 3.2);
      if (r.playerSlot > 0) {
        this.screenShake = Math.max(this.screenShake, 0.16);
        audio.playBoostChime();
      }
    } else if (r.spec.id === 'squirrel') {
      r.skillActiveTimer = 2.5;
      r.skillPulseTimer = 0.08;
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.35);
      r.speed = Math.max(r.speed, r.spec.topSpeed + 6.5);
      const proj = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS);
      for (let k = 1; k <= 3; k++) {
        const af = this.track.sampleAt((proj.s + 5.5 + k * 4.4) % this.track.totalLength);
        const aPos = af.point.clone().addScaledVector(af.right, proj.lateral);
        aPos.y = af.y + 0.65;
        const am = createGoldenAppleMesh();
        am.position.copy(aPos);
        this.scene.add(am);
        this.droppedApples.push({ id: this.hazardSeq++, pos: aPos, mesh: am, life: 10.0 });
      }
      this.setThought(r, '🍎 真假苹果', '#ffedd5', 2.4);
      if (r.playerSlot > 0) {
        audio.playPickup();
        audio.playBoostChime();
      }
    } else if (r.spec.id === 'hippo') {
      r.skillActiveTimer = 3.4;
      r.skillPulseTimer = 0.01; // Trigger first stomp IMMEDIATELY!
      r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.55);
      r.staminaHealFlash = 0.85;
      r.speed = Math.max(r.speed, r.spec.topSpeed + 8.8);
      this.setThought(r, '🦛 巨兽堵路', '#ede9fe', 3.4);
      audio.playBonk();
      if (r.playerSlot > 0) {
        this.screenShake = Math.max(this.screenShake, 0.18);
        audio.playBoostChime();
      }
    }
  }

  private tickActiveAnimalSkill(r: RacerState, dt: number): void {
    // Piglet Belly-Flop Earthquake Wave right when Bowling Roll finishes!
    if (r.spec.id === 'pig' && r.skillActiveTimer <= 0 && r.skillPulseTimer > 0) {
      r.skillPulseTimer = 0;
      r.honkAnim = 0.5;
      audio.playBonk();
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 'crumbs', 20);
      for (const o of this.racers) {
        if (o !== r && o.pos.distanceTo(r.pos) < 5.5 && o.spinTimer <= 0) {
          this.applyStun(o, 1.05, 8.6, '💥');
          audio.playAnimalVoice(o.spec.id);
          if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
        }
      }
    }

    if (r.skillActiveTimer <= 0) {
      r.rig.woolShield.visible = false;
      r.rig.hamsterBall.visible = false;
      r.rig.surfWave.visible = false;
      return;
    }

    if (r.spec.id === 'goose') {
      r.skillPulseTimer -= dt;
      if (r.skillPulseTimer <= 0) {
        r.skillPulseTimer = 0.72;
        r.honkAnim = 0.44;
        audio.playGooseHonk(0.28);
        for (const o of this.racers) {
          const d = o.pos.distanceTo(r.pos);
          if (o !== r && d < 9.5) {
            this.applyStun(o, 0.95, 7.0, '🦢💢');
            o.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 8.2;
            if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
            if (d < 7.5) {
              if (o.stolenLoot && !r.stolenLoot) {
                const stolen = o.stolenLoot;
                o.stolenLoot = null;
                o.rig.lootMount.clear();
                this.equipVillageLoot(r, stolen);
                this.setThought(o, '🦢 赃物被抢', '#fef3c7', 2.0);
              } else if (o.heldItem && !r.heldItem) {
                r.heldItem = o.heldItem;
                o.heldItem = null;
                this.setThought(o, '🦢 道具被抢', '#fef3c7', 2.2);
                if (o.playerSlot > 0) this.cb.onWhisper(`⚠️ 被【${r.spec.name}】霸道怒嘎抢走了你的道具！`);
              }
            }
          }
        }
      }
    } else if (r.spec.id === 'corgi') {
      if (Math.random() < dt * 22) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'hearts', 1);
      }
      r.skillPulseTimer -= dt;
      if (r.skillPulseTimer <= 0) {
        r.skillPulseTimer = 0.44;
        const zig = Math.sin(this.elapsed * 9) * 0.95;
        const rx = -Math.cos(r.yaw);
        const rz = Math.sin(r.yaw);
        const hPos = new THREE.Vector3(
          r.pos.x - Math.sin(r.yaw) * 1.45 + rx * zig,
          r.pos.y + 0.65,
          r.pos.z - Math.cos(r.yaw) * 1.45 + rz * zig,
        );
        const hm = createCharmHeartMesh();
        hm.position.copy(hPos);
        this.scene.add(hm);
        this.charmTraps.push({
          id: this.hazardSeq++,
          kind: 'heart',
          pos: hPos,
          mesh: hm,
          ownerSpecies: r.spec.id,
          life: 7.5,
          grace: 0.45,
        });
      }
    } else if (r.spec.id === 'pig') {
      if (Math.random() < dt * 20) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 'crumbs', 1);
      }
      let bestTarget: RacerState | null = null;
      let bestD = 14.0;
      const fwdX = Math.sin(r.yaw);
      const fwdZ = Math.cos(r.yaw);
      for (const o of this.racers) {
        if (o === r || o.spinTimer > 0 || o.bubbleTimer > 0) continue;
        const dx = o.pos.x - r.pos.x;
        const dz = o.pos.z - r.pos.z;
        const d = Math.hypot(dx, dz);
        const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.1, d);
        if (d < bestD && dot > 0.25) {
          bestD = d;
          bestTarget = o;
        }
      }
      if (bestTarget) {
        const aimYaw = Math.atan2(bestTarget.pos.x - r.pos.x, bestTarget.pos.z - r.pos.z);
        r.yaw = this.lerpAngle(r.yaw, aimYaw, Math.min(1, dt * 4.5));
      }
      for (const o of this.racers) {
        if (o === r || o.spinTimer > 0 || o.bubbleTimer > 0) continue;
        if (o.pos.distanceTo(r.pos) < 3.45 && Math.abs(o.yOffset - r.yOffset) < 1.4) {
          this.applyStun(o, 1.3, 10.2, '🎳');
          o.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 8.2;
          r.skillActiveTimer = Math.min(4.2, r.skillActiveTimer + 0.8);
          audio.playBonk();
          audio.playBoostChime();
          audio.playAnimalVoice(o.spec.id);
          this.particles.emitBurst(o.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'slip_stars', 14);
          if (r.playerSlot > 0) {
            this.screenShake = 0.2;
            if (r.playerSlot === 1) {
              this.advanceBounty('hit_rivals');
              this.captureCandidMoment(o, `《全倒！${r.spec.name}肉弹保龄球把${o.spec.name}顶飞上天》`);
            }
          } else if (o.playerSlot > 0) {
            this.cb.onWhisper(`⚠️ 被【${r.spec.name}】肉弹保龄球撞飞上天！`);
          }
        }
      }
    } else if (r.spec.id === 'sheep') {
      r.rig.woolShield.visible = true;
      r.rig.woolShield.scale.setScalar(1.12 + Math.sin(this.elapsed * 12) * 0.1);
      for (const o of this.racers) {
        if (o === r || o.bumpCd > 0) continue;
        if (o.pos.distanceTo(r.pos) < 3.4) {
          o.bumpCd = 0.65;
          this.applyStun(o, 0.9, 8.2, '☁️');
          o.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 10.5;
          r.boostTimer = Math.max(r.boostTimer, 1.35);
          r.speed = Math.max(r.speed, r.spec.topSpeed + 8.6);
          audio.playSpringBoing();
          audio.playBoostChime();
          audio.playAnimalVoice(o.spec.id);
          if (r.playerSlot > 0) {
            if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
          } else if (o.playerSlot > 0) {
            this.cb.onWhisper(`⚠️ 撞上【${r.spec.name}】棉花糖反伤护盾被弹飞！`);
          }
        }
      }
    } else if (r.spec.id === 'duck') {
      r.rig.surfWave.visible = true;
      if (Math.random() < dt * 24) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), 'splash', 2);
      }
      for (const o of this.racers) {
        if (o === r || o.bumpCd > 0) continue;
        if (o.pos.distanceTo(r.pos) < 4.6) {
          o.bumpCd = 0.72;
          this.applyStun(o, 0.9, 8.2, '🌊');
          o.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 10.2;
          audio.playPoolSplash();
          if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
        }
      }
    } else if (r.spec.id === 'fox') {
      if (Math.random() < dt * 18) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.45, 0)), 'sparkles', 1);
      }
    } else if (r.spec.id === 'panda') {
      // ☯️ RULE-BENDING: Tai-Chi Speed Siphon (steals excess speed from faster rivals inside 10m!)
      r.skillPulseTimer -= dt;
      if (r.skillPulseTimer <= 0) {
        r.skillPulseTimer = 0.55;
        this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 0xe2e8f0, 1.0, 18, 0.45);
      }
      for (const o of this.racers) {
        if (o === r || o.pos.distanceTo(r.pos) > 10.5) continue;
        if (o.speed > r.speed + 0.5 && !this.isShielded(o)) {
          const transfer = Math.min(6.5, (o.speed - r.speed) * 0.55) * dt * 3.8;
          o.speed = Math.max(7.5, o.speed - transfer);
          r.speed = Math.min(r.spec.topSpeed + 10.5, r.speed + transfer * 1.15);
          if (o.thoughtTimer <= 0.25) {
            this.setThought(o, '☯️ 速度被吸走', '#e2e8f0', 1.4);
            if (o.playerSlot > 0 && o.laneFeedbackCd <= 0) {
              o.laneFeedbackCd = 2.5;
              this.cb.onWhisper(`⚠️ 中了【${r.spec.name}】太极吸速：速度正被吸走！`);
            }
          }
          if (Math.random() < dt * 8) {
            this.particles.emitBurst(o.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 'sparkles', 1);
          }
        }
      }
    } else if (r.spec.id === 'penguin') {
      r.diveTimer = Math.max(r.diveTimer, 0.3);
      if (Math.random() < dt * 24) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 'splash', 2);
      }
      for (const o of this.racers) {
        if (o === r || o.bumpCd > 0) continue;
        if (o.pos.distanceTo(r.pos) < 3.6 && Math.abs(o.yOffset - r.yOffset) < 1.3) {
          o.bumpCd = 0.7;
          this.applyStun(o, 1.05, 8.6, '🧊🐧');
          o.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 9.5;
          audio.playBonk();
          if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
        }
      }
      r.skillPulseTimer -= dt;
      if (r.skillPulseTimer <= 0) {
        r.skillPulseTimer = 0.44;
        const iPos = new THREE.Vector3(
          r.pos.x - Math.sin(r.yaw) * 1.65,
          r.pos.y + 0.08,
          r.pos.z - Math.cos(r.yaw) * 1.65,
        );
        const iceDisc = new THREE.Group();
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(1.75, 1.85, 0.08, 18),
          new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 }),
        );
        iceDisc.add(disc);
        iceDisc.position.copy(iPos);
        this.scene.add(iceDisc);
        this.charmTraps.push({
          id: this.hazardSeq++,
          kind: 'ice',
          pos: iPos,
          mesh: iceDisc,
          ownerSpecies: r.spec.id,
          life: 10.0,
          grace: 0.45,
        });
      }
    } else if (r.spec.id === 'hamster') {
      r.rig.hamsterBall.visible = true;
      r.rig.hamsterBall.rotation.x += dt * 13;
      if (Math.random() < dt * 20) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'sparkles', 2);
      }
      for (const o of this.racers) {
        if (o === r || o.bumpCd > 0) continue;
        if (o.pos.distanceTo(r.pos) < 3.4) {
          o.bumpCd = 0.65;
          this.applyStun(o, 1.0, 8.4, '🔮');
          o.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 9.2;
          audio.playSpringBoing();
          if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
        }
      }
    } else if (r.spec.id === 'shiba') {
      if (Math.random() < dt * 28) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 'fire', 2);
      }
      r.skillPulseTimer -= dt;
      if (r.skillPulseTimer <= 0) {
        r.skillPulseTimer = 0.55;
        for (const o of this.racers) {
          if (o !== r && o.pos.distanceTo(r.pos) < 4.6 && o.bumpCd <= 0) {
            o.bumpCd = 0.7;
            this.applyStun(o, 0.9, 7.2, '🔥');
            o.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 8.4;
            if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
          }
        }
      }
    } else if (r.spec.id === 'owl') {
      // True +3.2m High-Altitude Flight soaring effortlessly above all ground obstacles!
      if (r.yOffset < 3.2) r.vy = Math.max(r.vy, 5.2);
      else if (r.vy < -0.3) r.vy = -0.3;
      if (Math.random() < dt * 20) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, r.yOffset + 0.3, 0)), 'sparkles', 1);
      }
    } else if (r.spec.id === 'bull') {
      if (Math.random() < dt * 26) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 'fire', 2);
      }
      const fwdX = Math.sin(r.yaw);
      const fwdZ = Math.cos(r.yaw);
      for (const o of this.racers) {
        if (o === r || o.spinTimer > 0 || o.bubbleTimer > 0) continue;
        const dx = o.pos.x - r.pos.x;
        const dz = o.pos.z - r.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 11.0 && (dx * fwdX + dz * fwdZ) / Math.max(0.1, d) > 0.55) {
          const aimYaw = Math.atan2(dx, dz);
          r.yaw = this.lerpAngle(r.yaw, aimYaw, Math.min(1, dt * 2.5));
          break;
        }
      }
      for (const o of this.racers) {
        if (o === r || o.spinTimer > 0 || o.bubbleTimer > 0) continue;
        if (o.pos.distanceTo(r.pos) < 3.8 && Math.abs(o.yOffset - r.yOffset) < 1.5) {
          this.applyStun(o, 1.35, 11.8, '🐂');
          o.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 9.6;
          audio.playBonk();
          audio.playAnimalVoice(o.spec.id);
          this.particles.emitBurst(o.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'slip_stars', 16);
          if (r.playerSlot > 0) {
            this.screenShake = Math.max(this.screenShake, 0.22);
            if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
          } else if (o.playerSlot > 0) {
            this.cb.onWhisper(`⚠️ 被【${r.spec.name}】蛮牛双角顶飞三米高！`);
          }
        }
      }
    } else if (r.spec.id === 'capybara') {
      // 🍊 RULE-BENDING: 12m Zen Peace Silence Field!
      r.skillPulseTimer -= dt;
      if (r.skillPulseTimer <= 0) {
        r.skillPulseTimer = 0.75;
        this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 0xfbbf24, 1.2, 22, 0.58);
      }
      for (const o of this.racers) {
        if (o !== r && o.pos.distanceTo(r.pos) < 12.0 && !this.isShielded(o)) {
          const wasSilenced = o.zenSilenceTimer > 0.05;
          o.zenSilenceTimer = Math.max(o.zenSilenceTimer, 0.65);
          o.spurTimer = 0;
          if (o.thoughtTimer <= 0.1) this.setThought(o, '🍊 沉默禁武', '#ffedd5', 1.1);
          if (!wasSilenced && o.playerSlot > 0) {
            this.cb.onWhisper(`⚠️ 中了【${r.spec.name}】佛系沉默：暂时无法拍打/用道具！`);
          }
        }
      }
    } else if (r.spec.id === 'kangaroo') {
      for (const o of this.racers) {
        if (o === r || o.bumpCd > 0 || o.spinTimer > 0) continue;
        if (o.pos.distanceTo(r.pos) < 6.5) {
          o.bumpCd = 1.05;
          this.applyStun(o, 1.2, 11.8, '🥊 上勾拳KO');
          o.lateralVel += (Math.random() < 0.5 ? -1 : 1) * 9.8;
          r.stamina = Math.min(r.spec.maxStamina, r.stamina + r.spec.maxStamina * 0.4);
          r.staminaHealFlash = 0.8;
          if (!r.heldItem) r.heldItem = this.rollComedyItem(r);
          this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 0xfb923c, 1.0, 14, 0.4);
          audio.playBonk();
          audio.playAnimalVoice(o.spec.id);
          this.particles.emitBurst(o.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 'slip_stars', 16);
          if (o.playerSlot > 0) {
            this.cb.onWhisper(`⚠️ 被【${r.spec.name}】拳王反杀：吃了一记上勾拳飞上天！`);
          } else if (r.playerSlot > 0) {
            if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
            this.cb.onWhisper(`🥊 拳王反杀 KO【${o.spec.name}】，回气 40% + 送道具！`);
          }
        }
      }
    } else if (r.spec.id === 'hedgehog') {
      // ⏱️ Personal Time-Dilation sparkles (3x dive CD, frozen slap combo & 2.4x sprint regen handled in physics!)
      if (Math.random() < dt * 24) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 'sparkles', 2);
      }
    } else if (r.spec.id === 'koala') {
      // Parasite ride handled seamlessly in Piggyback loop above!
      if (Math.random() < dt * 10) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 'confetti', 1);
      }
    } else if (r.spec.id === 'raccoon') {
      if (Math.random() < dt * 16) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'sparkles', 1);
      }
    } else if (r.spec.id === 'flamingo') {
      if (Math.random() < dt * 18) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, r.yOffset + 0.4, 0)), 'hearts', 1);
      }
    } else if (r.spec.id === 'polarbear') {
      if (Math.random() < dt * 18) {
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'splash', 2);
      }
    } else if (r.spec.id === 'squirrel') {
      // 🍎 Drops 4 disguised Explosive Decoy Apples behind that look almost identical to real red apples!
      r.skillPulseTimer -= dt;
      if (r.skillPulseTimer <= 0) {
        r.skillPulseTimer = 0.58;
        const aPos = new THREE.Vector3(
          r.pos.x - Math.sin(r.yaw) * 1.5,
          r.pos.y + 0.55,
          r.pos.z - Math.cos(r.yaw) * 1.5,
        );
        const decoyApple = createGoldenAppleMesh();
        decoyApple.scale.setScalar(1.06);
        decoyApple.position.copy(aPos);
        this.scene.add(decoyApple);
        this.charmTraps.push({
          id: this.hazardSeq++,
          kind: 'fake_apple',
          pos: aPos,
          mesh: decoyApple,
          ownerSpecies: r.spec.id,
          life: 11.0,
          grace: 0.55,
        });
      }
    } else if (r.spec.id === 'hippo') {
      // 🦛 1.85x Colossal Titan Rhythmic Stomp: forces all rivals within 10m to bounce airborne & cancels sprints/slides!
      r.skillPulseTimer -= dt;
      if (r.skillPulseTimer <= 0) {
        r.skillPulseTimer = 0.95;
        r.squashY = 0.72;
        this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 0xa78bfa, 1.5, 22, 0.55);
        this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 'crumbs', 16);
        audio.playBonk();
        if (r.playerSlot > 0) this.screenShake = Math.max(this.screenShake, 0.16);
        for (const o of this.racers) {
          if (o !== r && o.pos.distanceTo(r.pos) < 10.0 && o.yOffset < 0.8 && !this.isShielded(o)) {
            o.vy = Math.max(o.vy, 6.4);
            o.spurTimer = 0;
            o.diveTimer = 0;
            o.squashY = 1.24;
            this.setThought(o, '🦛 震跳打断', '#ede9fe', 1.6);
            if (o.playerSlot > 0 && o.laneFeedbackCd <= 0) {
              o.laneFeedbackCd = 2.2;
              this.cb.onWhisper(`⚠️ 被【${r.spec.name}】巨兽重踏震跳：冲刺与滑铲被打断！`);
            }
            if (r.playerSlot === 1) this.advanceBounty('hit_rivals');
          }
        }
      }
    }
  }

  private doAnimalTaunt(r: RacerState, megaWave: boolean): void {
    r.honkCd = 0.55;
    r.honkAnim = megaWave ? 0.65 : 0.32;
    audio.playAnimalVoice(r.spec.id);
    if (megaWave) {
      this.setThought(r, '📣💥', '#fef3c7', 1.6);
      this.spawnFxRing(r.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0xffe45c, 1.4, 28, 0.58);
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'sparkles', 22);
      // Instant sonic burst boost so Mega Horn ALWAYS feels impactful even when alone!
      r.boostTimer = Math.max(r.boostTimer, 1.5);
      r.speed = Math.max(r.speed, r.spec.topSpeed + 6.5);
    }
    const radius = megaWave ? 16.0 : 3.1;
    let blasted = 0;
    for (const other of this.racers) {
      if (other === r) continue;
      if (other.pos.distanceTo(r.pos) < radius) {
        const awayX = other.pos.x - r.pos.x;
        const awayZ = other.pos.z - r.pos.z;
        const sideSign = awayX * -Math.cos(r.yaw) + awayZ * Math.sin(r.yaw) >= 0 ? 1 : -1;
        other.lateralVel += sideSign * (megaWave ? 10.5 : 2.8);
        other.vy = Math.max(other.vy, megaWave ? 8.8 : 3.4);
        if (megaWave) {
          this.applyStun(other, 1.1, 8.8, '📣😵');
          audio.playAnimalVoice(other.spec.id);
          blasted++;
        }
      }
    }
    // Mario Kart Super-Horn defense: shatters nearby incoming bees, bubbles, pumpkins, bananas & tornadoes!
    let clearedHazards = 0;
    if (megaWave) {
      for (let i = this.bees.length - 1; i >= 0; i--) {
        if (this.bees[i].pos.distanceTo(r.pos) < 16.0) {
          this.particles.emitBurst(this.bees[i].pos.clone(), 'sparkles', 10);
          this.scene.remove(this.bees[i].mesh);
          this.bees.splice(i, 1);
          clearedHazards++;
        }
      }
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        if (this.bubbles[i].ownerSpecies !== r.spec.id && this.bubbles[i].pos.distanceTo(r.pos) < 16.0) {
          this.particles.emitBurst(this.bubbles[i].pos.clone(), 'bubbles', 10);
          this.scene.remove(this.bubbles[i].mesh);
          this.bubbles.splice(i, 1);
          clearedHazards++;
        }
      }
      for (let i = this.pumpkins.length - 1; i >= 0; i--) {
        if (this.pumpkins[i].ownerSpecies !== r.spec.id && this.pumpkins[i].pos.distanceTo(r.pos) < 16.0) {
          this.particles.emitBurst(this.pumpkins[i].pos.clone(), 'crumbs', 10);
          this.scene.remove(this.pumpkins[i].mesh);
          this.pumpkins.splice(i, 1);
          clearedHazards++;
        }
      }
      for (let i = this.bananas.length - 1; i >= 0; i--) {
        if (this.bananas[i].pos.distanceTo(r.pos) < 14.0) {
          this.scene.remove(this.bananas[i].mesh);
          this.bananas.splice(i, 1);
          clearedHazards++;
        }
      }
      if (r.playerSlot > 0) {
        this.screenShake = Math.max(this.screenShake, 0.16);
        if (r.playerSlot === 1 && blasted > 0) this.advanceBounty('hit_rivals');
        audio.playBoostChime();
        const detail =
          blasted > 0
            ? `震飞 ${blasted} 名对手`
            : clearedHazards > 0
              ? `震碎 ${clearedHazards} 个危险陷阱`
              : '触发音爆极速推背';
        this.cb.onWhisper(`📣 震天大喇叭全力轰鸣！${detail}并狂飙冲刺!!`);
      }
    }
  }

  private isShielded(r: RacerState): boolean {
    return r.feverTimer > 0 || r.skillActiveTimer > 0 || r.rocketTimer > 0 || r.ghostTimer > 0;
  }

  private applyStun(r: RacerState, duration: number, vy: number, icon: string): void {
    // Stolen Gardener's Sunhat blocks 1 full hit!!
    if (r.stolenLoot === 'sunhat') {
      r.stolenLoot = null;
      r.rig.lootMount.clear();
      audio.playSpringBoing();
      this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'sparkles', 10);
      if (r.playerSlot > 0) this.cb.onWhisper('👒 偷来的园丁草帽替你挡下了一次重击，草帽飞走了！');
      return;
    }
    if (this.isShielded(r)) {
      audio.playSpringBoing();
      return;
    }
    const mult = r.spec.woolArmor ? 0.5 : 1.0;
    r.spinTimer = duration * mult;
    r.vy = vy * (r.spec.woolArmor ? 0.72 : 1.0);
    r.speed *= r.spec.woolArmor ? 0.58 : 0.32;
    if (r.vy >= 6.4) {
      r.launchedTimer = Math.max(r.launchedTimer, 1.25 * mult);
      r.launchedSplatDone = false;
    }
    this.setThought(r, icon, '#fef3c7', 1.5);
  }

  private updateHazards(dt: number): void {
    for (let i = this.bananas.length - 1; i >= 0; i--) {
      const b = this.bananas[i];
      b.grace = Math.max(0, b.grace - dt);
      let consumed = false;
      for (const r of this.racers) {
        if ((b.grace > 0 && r.spec.id === b.ownerSpecies) || r.yOffset > 0.55 || r.ghostTimer > 0) continue;
        if (Math.hypot(r.pos.x - b.pos.x, r.pos.z - b.pos.z) < 1.5) {
          if (r.spec.bananaImmune) {
            // 🐱 Ninja Cat passive: effortless mid-air backflip over banana peel + mini speed burst!
            r.vy = Math.max(r.vy, 6.2);
            r.flipTimer = 0.52;
            r.boostTimer = Math.max(r.boostTimer, 0.8);
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 'sparkles', 10);
            audio.playSpringBoing();
            this.setThought(r, '🐱✨', '#dcfce7', 1.1);
            if (r.playerSlot > 0) this.cb.onWhisper('🐱 九命猫爪步！忍者橘猫空翻免疫香蕉皮还反手加速!!');
          } else {
            this.applyStun(r, 1.1, 5.6, '🍌 踩香蕉滑倒');
            this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 'slip_stars', 12);
            audio.playBananaSlip();
            audio.playAnimalVoice(r.spec.id);
            if (b.ownerSpecies === this.selectedSpecies && r.playerSlot !== 1) {
              this.advanceBounty('hit_rivals');
              this.captureCandidMoment(r, `《滑稽瞬间！${r.spec.name}一脚踩中香蕉皮原地起飞》`);
            }
          }
          consumed = true;
          break;
        }
      }
      if (consumed) {
        this.scene.remove(b.mesh);
        this.bananas.splice(i, 1);
      }
    }

    for (let i = this.pumpkins.length - 1; i >= 0; i--) {
      const pk = this.pumpkins[i];
      pk.life -= dt;
      pk.s = (pk.s + pk.speed * dt) % this.track.totalLength;
      // Smart homing lane tracking for Pumpkins & Ice Bombs!
      const homeRange = pk.kind === 'ice_bomb' ? 42.0 : 36.0;
      let targetLat = pk.lateral;
      let bestDist = homeRange;
      for (const r of this.racers) {
        if (r.spec.id === pk.ownerSpecies || r.ghostTimer > 0) continue;
        const d = r.pos.distanceTo(pk.pos);
        if (d < bestDist) {
          bestDist = d;
          targetLat = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS).lateral;
        }
      }
      pk.lateral += (targetLat - pk.lateral) * Math.min(1, dt * (pk.kind === 'ice_bomb' ? 7.2 : 5.2));
      const f = this.track.sampleAt(pk.s);
      pk.pos.copy(f.point).addScaledVector(f.right, pk.lateral);
      pk.pos.y = f.y + (pk.kind === 'ice_bomb' ? 0.9 : 0.62);
      pk.mesh.position.copy(pk.pos);
      pk.mesh.rotation.y = Math.atan2(f.tangent.x, f.tangent.z);
      pk.mesh.rotation.x += dt * (pk.kind === 'ice_bomb' ? 6 : 11);

      let expired = false;
      for (const r of this.racers) {
        if (r.spec.id === pk.ownerSpecies || r.yOffset > 1.2 || r.ghostTimer > 0 || r.spinTimer > 0) continue;
        const hitR = pk.kind === 'ice_bomb' ? 2.25 : 2.15;
        if (Math.hypot(r.pos.x - pk.pos.x, r.pos.z - pk.pos.z) < hitR) {
          if (pk.kind === 'ice_bomb') {
            // Explode into a massive 7.5m Blizzard Nova freezing ALL rivals in range!
            this.spawnFxRing(pk.pos.clone(), 0x7dd3fc, 1.2, 22, 0.55);
            this.particles.emitBurst(pk.pos.clone(), 'splash', 26);
            audio.playCrateSmash();
            let frozenCnt = 0;
            for (const v of this.racers) {
              if (v.spec.id === pk.ownerSpecies || v.ghostTimer > 0) continue;
              if (v.pos.distanceTo(pk.pos) < 7.5) {
                this.applyStun(v, 1.55, 6.2, '🧊 寒霜冰封');
                v.freezeTimer = Math.max(v.freezeTimer, 2.8);
                audio.playAnimalVoice(v.spec.id);
                if (v.playerSlot > 0) this.cb.onWhisper('⚠️ 被急冻寒冰弹冰封减速 2.8 秒！');
                frozenCnt++;
              }
            }
            if (pk.ownerSpecies === this.selectedSpecies && frozenCnt > 0) {
              this.advanceBounty('hit_rivals');
            }
            expired = true;
            break;
          }
          this.applyStun(r, 1.35, 9.2, '🎃 南瓜撞飞');
          audio.playAnimalVoice(r.spec.id);
          this.particles.emitBurst(pk.pos.clone(), 'crumbs', 18);
          audio.playBonk();
          if (pk.ownerSpecies === this.selectedSpecies && r.playerSlot !== 1) {
            this.advanceBounty('hit_rivals');
          }
          pk.hitsLeft = (pk.hitsLeft ?? 1) - 1;
          if (pk.hitsLeft <= 0) {
            expired = true;
            break;
          }
        }
      }
      if (expired || pk.life <= 0) {
        this.scene.remove(pk.mesh);
        this.pumpkins.splice(i, 1);
      }
    }

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const bb = this.bubbles[i];
      bb.life -= dt;
      bb.s = (bb.s + bb.speed * dt) % this.track.totalLength;
      let targetLat = bb.lateral;
      let bestDist = 42;
      for (const r of this.racers) {
        if (r.spec.id === bb.ownerSpecies || r.ghostTimer > 0) continue;
        const d = r.pos.distanceTo(bb.pos);
        if (d < bestDist) {
          bestDist = d;
          targetLat = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS).lateral;
        }
      }
      bb.lateral += (targetLat - bb.lateral) * Math.min(1, dt * 7.5);
      const f = this.track.sampleAt(bb.s);
      bb.pos.copy(f.point).addScaledVector(f.right, bb.lateral);
      bb.pos.y = f.y + 1.05 + Math.sin(this.elapsed * 6 + bb.id) * 0.22;
      bb.mesh.position.copy(bb.pos);

      let hit = false;
      for (const r of this.racers) {
        if (r.spec.id === bb.ownerSpecies || r.bubbleTimer > 0 || r.ghostTimer > 0) continue;
        if (Math.hypot(r.pos.x - bb.pos.x, r.pos.z - bb.pos.z) < 2.2) {
          if (!this.isShielded(r)) {
            r.bubbleTimer = r.spec.woolArmor ? 1.45 : 2.3;
            this.setThought(r, '🫧 泡泡囚禁', '#e0f2fe', 2.4);
            if (r.playerSlot > 0) {
              this.cb.onWhisper('⚠️ 被追踪肥皂泡裹在半空 2.3 秒！');
            } else if (bb.ownerSpecies === this.selectedSpecies) {
              this.advanceBounty('hit_rivals');
              this.captureCandidMoment(r, `《社会性死亡！${r.spec.name}被肥皂泡裹在半空蹬小短腿》`);
            }
          }
          audio.playBubblePop();
          audio.playAnimalVoice(r.spec.id);
          hit = true;
          break;
        }
      }
      if (hit || bb.life <= 0) {
        this.scene.remove(bb.mesh);
        this.bubbles.splice(i, 1);
      }
    }

    for (let i = this.bees.length - 1; i >= 0; i--) {
      const bs = this.bees[i];
      const victim = this.racers.find((r) => r.spec.id === bs.targetSpecies);
      if (!victim) {
        this.scene.remove(bs.mesh);
        this.bees.splice(i, 1);
        continue;
      }
      const above = victim.pos.clone().add(new THREE.Vector3(0, victim.yOffset + 1.85, 0));
      if (bs.phase === 'chase') {
        const dir = new THREE.Vector3().subVectors(above, bs.pos);
        const d = dir.length();
        if (d < 1.8) {
          bs.phase = 'circle';
          bs.timer = 0.55;
          audio.playBeeBuzz();
          this.setThought(victim, '🐝', '#fef3c7', 1.6);
        } else {
          bs.pos.addScaledVector(dir.normalize(), Math.min(d, 68 * dt));
        }
      } else {
        bs.timer -= dt;
        const a = this.elapsed * 18;
        bs.pos.set(above.x + Math.cos(a) * 0.65, above.y + Math.sin(a * 2) * 0.15, above.z + Math.sin(a) * 0.65);
        if (bs.timer <= 0) {
          this.applyStun(victim, 1.5, 11.5, '🐝 蜜蜂蛰飞');
          audio.playBonk();
          audio.playAnimalVoice(victim.spec.id);
          this.particles.emitBurst(above, 'slip_stars', 16);
          if (victim.playerSlot > 0) {
            this.cb.onWhisper('⚠️ 遭到暴躁蜜蜂群突袭，被蛰飞上天！');
          } else if (bs.ownerSpecies === this.selectedSpecies) {
            this.advanceBounty('hit_rivals');
          }
          this.scene.remove(bs.mesh);
          this.bees.splice(i, 1);
          continue;
        }
      }
      bs.mesh.position.copy(bs.pos);
      bs.mesh.rotation.y += dt * 12;
    }

    // 5. Corgi Charm Hearts & Bunny Mini-Carrots!
    for (let i = this.charmTraps.length - 1; i >= 0; i--) {
      const ct = this.charmTraps[i];
      ct.life -= dt;
      ct.grace = Math.max(0, ct.grace - dt);
      ct.mesh.rotation.y += dt * 3.5;
      if (ct.kind === 'heart') {
        ct.mesh.position.y = ct.pos.y + Math.sin(this.elapsed * 5 + ct.id) * 0.14;
      }
      let hit = false;
      for (const r of this.racers) {
        if ((ct.grace > 0 && r.spec.id === ct.ownerSpecies) || Math.abs(r.pos.y + r.yOffset - ct.pos.y) > 1.2) continue;
        const trigR = ct.kind === 'ice' ? 1.85 : 1.35;
        if (Math.hypot(r.pos.x - ct.pos.x, r.pos.z - ct.pos.z) < trigR) {
          if (ct.kind === 'heart') {
            this.applyStun(r, 0.9, 4.5, '😍 方向反转');
            r.charmTimer = Math.max(r.charmTimer, 1.6);
            this.particles.emitBurst(ct.pos.clone(), 'hearts', 10);
            if (r.playerSlot > 0) this.cb.onWhisper('⚠️ 踩中柯基电臀爱心：方向盘暂时反转！');
            if (ct.ownerSpecies === this.selectedSpecies) this.advanceBounty('hit_rivals');
          } else if (ct.kind === 'ice') {
            // Penguin Ice Runway: Ice specialists ZOOM faster, non-ice rivals spin-slide!
            if (r.spec.canIceSlide || r.spec.slideMaster) {
              r.boostTimer = Math.max(r.boostTimer, 0.75);
              r.speed = Math.max(r.speed, r.spec.topSpeed + 5.5);
              continue; // Ice sheet stays intact!
            }
            this.applyStun(r, 0.95, 4.8, '🧊 踩冰打滑');
            this.particles.emitBurst(ct.pos.clone(), 'splash', 12);
            if (r.playerSlot > 0) this.cb.onWhisper('⚠️ 踩中企鹅冰面陷阱打转滑飞！');
            if (ct.ownerSpecies === this.selectedSpecies) this.advanceBounty('hit_rivals');
          } else if (ct.kind === 'spring_pad') {
            this.applyStun(r, 1.15, 13.8, '🎁 弹簧弹飞');
            r.speed = Math.max(-4, r.speed * 0.35);
            this.particles.emitBurst(ct.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'confetti', 16);
            audio.playSpringBoing();
            if (r.playerSlot > 0) this.cb.onWhisper('⚠️ 踩中大弹簧陷阱被弹飞上天！');
            if (ct.ownerSpecies === this.selectedSpecies) this.advanceBounty('hit_rivals');
          } else if (ct.kind === 'log_decoy') {
            this.applyStun(r, 1.05, 7.6, '🪵 撞替身木桩');
            this.particles.emitBurst(ct.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 'cream', 16);
            audio.playBonk();
            if (r.playerSlot > 0) this.cb.onWhisper('⚠️ 一头撞上忍者橘猫的替身木桩！');
            if (ct.ownerSpecies === this.selectedSpecies) this.advanceBounty('hit_rivals');
          } else if (ct.kind === 'fake_apple') {
            this.applyStun(r, 1.2, 10.4, '🍎 假苹果炸飞');
            this.particles.emitBurst(ct.pos.clone(), 'fire', 16);
            audio.playBonk();
            if (r.playerSlot > 0) this.cb.onWhisper('⚠️ 上当啦！咬中【坚果松鼠】的爆裂假苹果原地炸飞！');
            if (ct.ownerSpecies === this.selectedSpecies) this.advanceBounty('hit_rivals');
          } else if (ct.kind === 'acorn') {
            this.applyStun(r, 1.0, 8.8, '🌰 橡果弹飞');
            this.particles.emitBurst(ct.pos.clone(), 'crumbs', 12);
            audio.playSpringBoing();
            if (ct.ownerSpecies === this.selectedSpecies) this.advanceBounty('hit_rivals');
          } else {
            this.applyStun(r, 0.95, 5.8, '🥕 绊脚萝卜');
            this.particles.emitBurst(ct.pos.clone(), 'crumbs', 10);
            if (ct.ownerSpecies === this.selectedSpecies) this.advanceBounty('hit_rivals');
          }
          audio.playBananaSlip();
          audio.playAnimalVoice(r.spec.id);
          hit = true;
          break;
        }
      }
      if (hit || ct.life <= 0) {
        this.scene.remove(ct.mesh);
        this.charmTraps.splice(i, 1);
      }
    }

    // 5b. Fade out active 3D Frog Tongue tethers & expanding FX shockwaves/lightning/beams!
    for (let i = this.activeTongues.length - 1; i >= 0; i--) {
      const tg = this.activeTongues[i];
      tg.life -= dt;
      tg.mesh.scale.set(Math.max(0.1, tg.life / 0.45), 1, Math.max(0.1, tg.life / 0.45));
      if (tg.life <= 0) {
        this.scene.remove(tg.mesh);
        tg.mesh.geometry.dispose();
        (tg.mesh.material as THREE.Material).dispose();
        this.activeTongues.splice(i, 1);
      }
    }
    for (let i = this.fxEffects.length - 1; i >= 0; i--) {
      const fx = this.fxEffects[i];
      fx.life -= dt;
      if (fx.expandRate > 0) {
        const s = 1 + (1 - fx.life / fx.maxLife) * fx.expandRate * 0.42;
        fx.mesh.scale.set(s, s, 1);
      }
      if (fx.life <= 0) {
        this.scene.remove(fx.mesh);
        fx.mesh.traverse((child) => {
          const m = child as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) {
            if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
            else m.material.dispose();
          }
        });
        this.fxEffects.splice(i, 1);
      }
    }

    // 6. Swirling Tracking Feather Tornadoes (Picnic item & Owl skill!)
    for (let i = this.tornadoes.length - 1; i >= 0; i--) {
      const tn = this.tornadoes[i];
      tn.life -= dt;
      tn.s = (tn.s + tn.speed * dt) % this.track.totalLength;
      let targetLat = tn.lateral;
      let bestDist = 34;
      for (const r of this.racers) {
        if (r.spec.id === tn.ownerSpecies || r.ghostTimer > 0) continue;
        const d = r.pos.distanceTo(tn.pos);
        if (d < bestDist) {
          bestDist = d;
          targetLat = this.track.projectToTrack(r.pos.x, r.pos.z, r.trackS).lateral;
        }
      }
      tn.lateral += (targetLat - tn.lateral) * Math.min(1, dt * 4.2);
      const swayLat = tn.lateral + Math.sin(this.elapsed * 5 + tn.id) * 1.1;
      const f = this.track.sampleAt(tn.s);
      tn.pos.copy(f.point).addScaledVector(f.right, THREE.MathUtils.clamp(swayLat, -this.track.halfWidth + 1.2, this.track.halfWidth - 1.2));
      tn.pos.y = f.y + 0.08;
      tn.mesh.position.copy(tn.pos);
      tn.mesh.rotation.y += dt * 11;
      for (const r of this.racers) {
        if (r.spec.id === tn.ownerSpecies || r.spinTimer > 0 || r.bubbleTimer > 0 || r.ghostTimer > 0) continue;
        if (Math.hypot(r.pos.x - tn.pos.x, r.pos.z - tn.pos.z) < 2.7) {
          this.applyStun(r, 1.1, 9.6, '🌪️ 卷飞上天');
          audio.playSkillWhoosh();
          audio.playAnimalVoice(r.spec.id);
          this.particles.emitBurst(r.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'cream', 12);
          if (r.playerSlot > 0) this.cb.onWhisper('⚠️ 被追踪龙卷风直接卷上天转圈！');
          if (tn.ownerSpecies === this.selectedSpecies) {
            this.advanceBounty('hit_rivals');
          }
        }
      }
      if (tn.life <= 0) {
        this.scene.remove(tn.mesh);
        this.tornadoes.splice(i, 1);
      }
    }

    // 7. Apple Shower Bonus Dropped Apples!
    for (let i = this.droppedApples.length - 1; i >= 0; i--) {
      const da = this.droppedApples[i];
      da.life -= dt;
      da.mesh.rotation.y += dt * 2.5;
      da.mesh.position.y = da.pos.y + Math.sin(this.elapsed * 4 + da.id) * 0.14;
      let eaten = false;
      for (const r of this.racers) {
        if (Math.hypot(r.pos.x - da.pos.x, r.pos.z - da.pos.z) < 1.5) {
          this.collectApple(r, { respawnTimer: 0, mesh: da.mesh, pos: da.pos });
          eaten = true;
          break;
        }
      }
      if (eaten || da.life <= 0) {
        this.scene.remove(da.mesh);
        this.droppedApples.splice(i, 1);
      }
    }
  }

  private advanceBounty(kind: RaceBounty['id']): void {
    if (!this.bounty || this.bounty.done || this.bounty.id !== kind) return;
    this.bounty.progress++;
    if (this.bounty.progress >= this.bounty.target) {
      this.bounty.done = true;
      const p1 = this.getPlayer(1);
      if (p1) {
        p1.boostTimer = Math.max(p1.boostTimer, 1.8);
        p1.stamina = p1.spec.maxStamina;
        p1.pantTimer = 0;
        this.particles.emitBurst(p1.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 'confetti', 20);
      }
      audio.playFeverFanfare();
      this.cb.onWhisper(`🏅 整活悬赏达成：【${this.bounty.label}】！奖励超级冲刺+全满体力！`);
    }
  }

  private captureCandidMoment(focus: RacerState, caption: string, force = false): void {
    // ZERO mid-race GPU stalls! Never call extra renderer.render() or synchronous toDataURL() mid-race.
    // Instead queue a lightweight 360x202 blit right after the current frame finishes, and JPEG-encode ONLY at finish!
    if (this.isMobileEnv && !force) return;
    if (!force && this.candidCooldown > 0) return;
    if (!Number.isFinite(focus.pos.x) || !Number.isFinite(focus.pos.y) || !Number.isFinite(focus.pos.z)) return;
    this.candidCooldown = 7.5;
    this.pendingCandidCaption = caption;
  }

  private blitCandidThumbnail(caption: string): void {
    if (!this.candidCanvas) {
      this.candidCanvas = document.createElement('canvas');
      this.candidCanvas.width = 360;
      this.candidCanvas.height = 202;
    }
    const ctx = this.candidCanvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(this.renderer.domElement, 0, 0, 360, 202);
    this.candidCaptionSaved = caption;
  }

  // ==================== ANIMATION ====================
  private animateRacer(r: RacerState, steer: number, dt: number): void {
    const rig = r.rig;
    rig.root.position.set(r.pos.x, r.pos.y + r.yOffset, r.pos.z);

    const targetScale =
      r.feverTimer > 0
        ? 1.48
        : r.tinyTimer > 0
          ? 0.62 // Hilarious Mystery-Gate Tiny Speedy Mode!!
          : (r.spec.id === 'pig' || r.spec.id === 'panda') && r.skillActiveTimer > 0
            ? 1.36 // Giant Rolling Boulder!!
            : r.spec.id === 'sheep' && r.skillActiveTimer > 0
              ? 1.28
              : r.spec.id === 'hippo' && r.skillActiveTimer > 0
                ? 1.85 // Colossal 1.85x Road-Blocking Hippo Titan!!
                : (r.spec.id === 'bull' || r.spec.id === 'polarbear') && r.skillActiveTimer > 0
                  ? 1.24
                  : 1.0;
    r.visualScale = THREE.MathUtils.clamp(
      (Number.isFinite(r.visualScale) ? r.visualScale : 1.0) +
        (targetScale - (Number.isFinite(r.visualScale) ? r.visualScale : 1.0)) * Math.min(1, dt * 8),
      0.58,
      1.92,
    );
    const sc = r.visualScale;
    // Volume-preserving tactile squash-and-stretch (decoupled from visualScale so scale NEVER drifts or corrupts!)
    const sq = THREE.MathUtils.clamp(Number.isFinite(r.squashY) ? r.squashY : 1.0, 0.68, 1.35);
    const invSq = 1 / Math.sqrt(sq);
    rig.root.scale.set(sc * invSq, sc * sq, sc * invSq);
    rig.feverCrown.visible = r.feverTimer > 0;
    if (r.feverTimer > 0) rig.feverCrown.rotation.z += dt * 4;

    // Ground-pinned dynamic contact shadow (shrinks & softens as racer leaps into the sky for crisp 3D depth!)
    const sh = rig.contactShadow;
    sh.position.y = (0.032 - r.yOffset) / Math.max(0.45, sc * sq);
    const shScale = Math.max(0.32, 1.0 - r.yOffset * 0.09);
    sh.scale.set(shScale, shScale, 1);
    const shMat = sh.material as THREE.MeshBasicMaterial;
    shMat.opacity = 0.44 * Math.max(0.24, 1.0 - r.yOffset * 0.11);

    const isDiving = r.diveTimer > 0;
    const carveDir = r.carving; // +1 = carving left, -1 = carving right
    const isCarving = carveDir !== 0 && !isDiving;

    const spinExtra = r.spinTimer > 0 ? r.spinTimer * Math.PI * 5.2 : 0;
    const isWinged = r.spec.gait === 'waddle' || r.spec.gait === 'owl';
    const carveSlipYaw = isCarving ? carveDir * (isWinged ? 0.18 : 0.34) : 0;
    rig.root.rotation.y = r.yaw + carveSlipYaw + spinExtra;

    const spdRatio = r.bubbleTimer > 0 ? 1.6 : Math.min(1.5, Math.abs(r.speed) / 14);
    const isIdleStanding = spdRatio < 0.08 && r.yOffset <= 0.08 && !isDiving && !r.finished && r.spinTimer <= 0 && r.bubbleTimer <= 0;
    const isSwimming = r.inWater && r.yOffset <= 0.25 && !isDiving;
    const isTurboSlap = r.spurTimer > 0 && r.slapCombo > 0 && !isDiving && r.yOffset <= 0.2;
    const isMunching = r.staminaHealFlash > 0.05;
    const honkFrac = r.honkAnim > 0 ? Math.sin(Math.min(1, r.honkAnim / 0.45) * Math.PI) : 0;
    const walkDir = r.speed < -0.25 ? -1 : 1;
    const runProf = getSpeciesRunProfile(r.spec.id);
    r.walkPhase +=
      walkDir *
      dt *
      (4.2 +
        spdRatio *
          (isCarving ? 26 : isTurboSlap ? 28 + r.slapCombo * 1.6 : isSwimming ? 23 : 20 * runProf.phaseMult));
    const gait = r.spec.gait;

    const isLaunchedAir = r.launchedTimer > 0 && r.yOffset > 0.22;
    const isLaunchedSplat = r.launchedTimer > 0 && r.yOffset <= 0.22;

    // Soft-Body Second-Order Spring Jiggle (Party-Animals style plush inertia wobble on steer, boost & impacts!)
    const targetJiggleX = THREE.MathUtils.clamp(-steer * 0.18 * Math.min(1.2, Math.abs(r.speed) / 14), -0.26, 0.26);
    const targetJiggleZ = r.boostTimer > 0 || r.sprinting ? -0.11 : 0;
    const jForceX = (targetJiggleX - r.jiggleX) * 145 - r.jiggleVelX * 11.5;
    const jForceZ = (targetJiggleZ - r.jiggleZ) * 145 - r.jiggleVelZ * 11.5;
    r.jiggleVelX += jForceX * dt;
    r.jiggleVelZ += jForceZ * dt;
    r.jiggleX = THREE.MathUtils.clamp(r.jiggleX + r.jiggleVelX * dt, -0.45, 0.45);
    r.jiggleZ = THREE.MathUtils.clamp(r.jiggleZ + r.jiggleVelZ * dt, -0.42, 0.42);

    // 1. Expressive Body Pitch (Front/Back Roll, Barrel Tricks, Knocked-Flying Cartwheel, Pancake Splat, Belly Slide, Turbo Lean!)
    if (isLaunchedAir) {
      // Hilarious cartoon knocked-flying head-over-heels tumble!
      rig.bodyGroup.rotation.x += dt * 11.5;
      rig.bodyGroup.rotation.z = Math.sin(this.elapsed * 14 + r.walkPhase) * 0.85;
    } else if (isLaunchedSplat) {
      // Face-down cartoon splat skid before groggily springing back up!
      rig.bodyGroup.rotation.x += (0.88 - rig.bodyGroup.rotation.x) * Math.min(1, dt * 18);
      rig.bodyGroup.rotation.z = Math.sin(this.elapsed * 22) * 0.28;
    } else if (r.spec.id === 'pig' && r.skillActiveTimer > 0) {
      rig.bodyGroup.rotation.x += dt * 16;
    } else if (r.flipTimer > 0) {
      const fp = 1 - r.flipTimer / 0.65;
      if (isWinged) {
        // Winged species perform a sleek aerial BARREL ROLL!
        rig.bodyGroup.rotation.x += (-0.18 - rig.bodyGroup.rotation.x) * Math.min(1, dt * 12);
        rig.bodyGroup.rotation.z = fp * Math.PI * 2;
      } else if (gait === 'hop' || r.spec.id === 'cat' || r.spec.id === 'fox') {
        // Agile species perform a flashy BACKFLIP!
        rig.bodyGroup.rotation.x = -fp * Math.PI * 2;
      } else {
        // Heavy/quadruped species perform a comedic FRONT SOMERSAULT!
        rig.bodyGroup.rotation.x = fp * Math.PI * 2;
      }
    } else if (isDiving) {
      // Hilarious penguin-style flat belly slide!!
      rig.bodyGroup.rotation.x += (1.16 - rig.bodyGroup.rotation.x) * Math.min(1, dt * 18);
    } else if (r.bubbleTimer > 0) {
      rig.bodyGroup.rotation.x = Math.sin(this.elapsed * 11) * 0.42;
    } else if (r.spinTimer > 0) {
      // Dizzy wobbly stumble tilt!
      rig.bodyGroup.rotation.x = Math.sin(this.elapsed * 16) * 0.28;
    } else if (r.pantTimer > 0) {
      rig.bodyGroup.rotation.x = 0.24 + Math.sin(this.elapsed * 14) * 0.14;
    } else if (r.spec.id === 'bull' && r.skillActiveTimer > 0) {
      // Fierce lowered-horns matador charge posture!
      rig.bodyGroup.rotation.x += (0.34 - rig.bodyGroup.rotation.x) * Math.min(1, dt * 14);
    } else if (isSwimming) {
      // Buoyant water-treading pitch (swimmers sleek speedboat tilt, land animals doggy-paddle bob!)
      const swimPitch = r.spec.lovesWater ? -0.14 + Math.sin(this.elapsed * 8) * 0.08 : -0.26 + Math.sin(this.elapsed * 13) * 0.14;
      rig.bodyGroup.rotation.x += (swimPitch - rig.bodyGroup.rotation.x) * Math.min(1, dt * 12);
    } else if (r.finished) {
      // Joyful Victory Celebration Bow & Hop!
      rig.bodyGroup.rotation.x += (Math.sin(this.elapsed * 9.5) * 0.18 - rig.bodyGroup.rotation.x) * Math.min(1, dt * 12);
    } else {
      const airPitch = THREE.MathUtils.clamp(-r.vy * 0.034, -0.42, 0.42);
      const carvePitch = isCarving ? 0.16 : 0;
      const turboLean = isTurboSlap ? 0.14 + Math.min(0.18, r.slapCombo * 0.032) : 0;
      const honkChest = honkFrac > 0 ? -0.16 * honkFrac : 0;
      // Species-Unique Running Spine Pitch & Cadence Flex!
      const gallopFlex =
        r.yOffset <= 0.12 && spdRatio > 0.16
          ? runProf.pitchBias * Math.min(1, spdRatio) + Math.sin(r.walkPhase) * runProf.pitchSwing * spdRatio
          : 0;
      const targetPitch =
        r.yOffset > 0.15 ? airPitch : r.slopePitch + carvePitch + turboLean + honkChest + gallopFlex + airPitch * 0.4;
      rig.bodyGroup.rotation.x += (targetPitch - rig.bodyGroup.rotation.x) * Math.min(1, dt * 16);
    }

    // 2. Expressive Head Animation: Honk Neck-Stretch, Apple Munching, Curious Idle Tilt, Dizzy Wobble & Turn Look!
    const idleCycle = (this.elapsed + r.walkPhase) % 5.6;
    const idleTilt = isIdleStanding && idleCycle > 1.4 && idleCycle < 3.4 ? Math.sin((idleCycle - 1.4) * 1.6) : 0;
    const munchBob = isMunching ? Math.sin(this.elapsed * 30) * 0.26 : 0;
    const targetHeadPitch =
      isLaunchedAir
        ? -0.68 + Math.sin(this.elapsed * 24) * 0.22 // Shocked head snapped skyward while flying!
        : isLaunchedSplat
          ? -0.45 + Math.sin(this.elapsed * 20) * 0.18
          : honkFrac > 0
        ? -0.44 * honkFrac // Classic Untitled-Goose proud skyward HONK stretch!
        : isDiving
          ? -0.74
          : r.spinTimer > 0 || r.bubbleTimer > 0
            ? Math.sin(this.elapsed * 18) * 0.34
            : r.pantTimer > 0
              ? 0.34 + Math.sin(this.elapsed * 14) * 0.14
              : isSwimming
                ? -0.24 + Math.sin(this.elapsed * 10) * 0.08
                : isTurboSlap
                  ? -0.16 + Math.sin(r.walkPhase * 1.5) * 0.1 + munchBob
                  : isCarving
                    ? -0.14
                    : r.yOffset > 0.25
                      ? -0.18
                      : runProf.headPitchBias * Math.min(1, spdRatio) +
                        Math.sin(r.walkPhase) * runProf.headBobAmp * spdRatio +
                        munchBob;
    rig.headGroup.rotation.x += (targetHeadPitch - rig.headGroup.rotation.x) * Math.min(1, dt * 16);
    // Secondary-motion delayed head plush wobble (lags 1 beat behind body jiggle!)
    rig.headGroup.rotation.z = THREE.MathUtils.clamp(rig.headGroup.rotation.z + r.jiggleX * 0.42, -0.58, 0.58);
    rig.headGroup.rotation.x = THREE.MathUtils.clamp(rig.headGroup.rotation.x + r.jiggleZ * 0.36, -0.95, 0.95);
    if (!isLaunchedAir && !isLaunchedSplat && r.flipTimer <= 0) {
      rig.bodyGroup.rotation.z += r.jiggleX * 0.24;
    }

    const targetHeadYaw =
      r.spinTimer > 0
        ? Math.cos(this.elapsed * 16) * 0.55
        : r.finished
          ? Math.sin(this.elapsed * 7.5) * 0.45
          : isIdleStanding
            ? idleTilt * 0.36 + Math.sin(this.elapsed * 1.7) * 0.16
            : isTurboSlap && r.slapCombo >= 4
              ? steer * 0.32 + Math.sin(this.elapsed * 18) * 0.16 // Hyped high-combo head-shake!
              : isCarving
                ? carveDir * (isWinged ? 0.38 : 0.28)
                : steer * 0.34;
    rig.headGroup.rotation.y += (targetHeadYaw - rig.headGroup.rotation.y) * Math.min(1, dt * 14);

    const targetHeadRoll =
      r.spinTimer > 0
        ? Math.sin(this.elapsed * 18) * 0.42
        : isIdleStanding
          ? idleTilt * 0.24
          : isMunching
            ? Math.sin(this.elapsed * 20) * 0.16
            : r.finished
              ? Math.sin(this.elapsed * 9.5) * 0.22
              : -steer * 0.12;
    rig.headGroup.rotation.z += (targetHeadRoll - rig.headGroup.rotation.z) * Math.min(1, dt * 12);

    // 3. Body Bank / Waddle Roll / Glide Soar / Victory Sway!
    if (!(r.flipTimer > 0 && isWinged) && !isLaunchedAir && !isLaunchedSplat) {
      const corgiWiggle = r.spec.id === 'corgi' && r.skillActiveTimer > 0 ? Math.sin(this.elapsed * 28) * 0.35 : 0;
      const waddleRoll =
        !isDiving && !isCarving && r.yOffset <= 0.12
          ? Math.sin(r.walkPhase) * runProf.rollAmp * spdRatio
          : 0;
      const swimRoll = isSwimming ? Math.sin(this.elapsed * 9 + r.walkPhase * 0.3) * 0.16 : 0;
      const glideSway = r.gliding ? Math.sin(this.elapsed * 5.2) * 0.14 - steer * 0.34 : 0;
      const victorySway = r.finished ? Math.sin(this.elapsed * 9.5) * 0.22 : 0;
      const carveLean = isCarving
        ? -carveDir * (isWinged ? 0.64 : gait === 'hop' ? 0.54 : 0.46)
        : -steer * 0.28;
      const targetLean = carveLean + corgiWiggle + waddleRoll + swimRoll + glideSway + victorySway;
      rig.bodyGroup.rotation.z += (targetLean - rig.bodyGroup.rotation.z) * Math.min(1, dt * 14);
    }

    // 4. Species-Tailored Articulated Limb Animation (Swim Paddle, Bubble Panic, Victory Kick, Turbo Gallop, Idle Shift!)
    const sw = Math.sin(r.walkPhase) * (0.2 + spdRatio * (isTurboSlap ? 0.96 : 0.78));
    rig.legs.forEach((leg, i) => {
      if (isLaunchedAir) {
        // Ultra-frantic mid-air cartoon windmill leg flailing!!
        leg.rotation.x = Math.sin(this.elapsed * 38 + i * 1.85) * 1.48;
        leg.rotation.z = (i % 2 === 0 ? -1 : 1) * (0.48 + Math.sin(this.elapsed * 28 + i) * 0.35);
        return;
      }
      if (isLaunchedSplat) {
        // Sprawled-out starfish splat limbs twitching on the pavement!
        leg.rotation.x = i < 2 ? -1.15 : 1.15;
        leg.rotation.z = (i % 2 === 0 ? -1 : 1) * (0.55 + Math.sin(this.elapsed * 24 + i) * 0.16);
        return;
      }
      if (r.bubbleTimer > 0 || r.spinTimer > 0) {
        // Frantic hilarious mid-air bicycle kicking!!
        leg.rotation.x = Math.sin(this.elapsed * 30 + i * 2.1) * 1.15;
        leg.rotation.z = Math.cos(this.elapsed * 22 + i) * 0.32;
        return;
      }
      if (isDiving) {
        leg.rotation.x = -1.2 + Math.sin(this.elapsed * 32 + i * 2.2) * 0.36;
        leg.rotation.z = 0;
        return;
      }
      if (r.finished) {
        // Happy celebratory stepping dance!
        leg.rotation.x = Math.sin(this.elapsed * 14 + i * Math.PI) * 0.62;
        leg.rotation.z = (i % 2 === 0 ? -1 : 1) * 0.14;
        return;
      }
      if (r.gliding) {
        // Sleek tucked-back aerial landing gear!
        leg.rotation.x = -0.82 + Math.sin(this.elapsed * 8 + i) * 0.1;
        leg.rotation.z = 0;
        return;
      }
      if (r.yOffset > 0.25) {
        // Dynamic mid-air tuck / stretch legs (super readable jump silhouette!)
        const isFront = i < 2;
        leg.rotation.x = r.vy > 0 ? (isFront ? -0.62 : 0.72) : isFront ? 0.48 : -0.38;
        leg.rotation.z = 0;
        return;
      }
      if (isSwimming) {
        // Rhythmic webbed-foot flutter kick / doggy-paddle swimming!
        const swimRate = r.spec.lovesWater ? 18 : 24;
        leg.rotation.x = -0.45 + Math.sin(this.elapsed * swimRate + i * Math.PI) * 0.85;
        leg.rotation.z = (i % 2 === 0 ? -1 : 1) * 0.22;
        return;
      }
      if (isIdleStanding) {
        // Subtle living weight-shift foot tap instead of frozen statue!
        const tapBeat = idleCycle > 4.0 && idleCycle < 5.2 ? Math.sin(this.elapsed * 11 + i * Math.PI) * 0.28 : 0;
        leg.rotation.x += (tapBeat - leg.rotation.x) * Math.min(1, dt * 10);
        leg.rotation.z = 0;
        return;
      }
      if (runProf.legMode === 'boxing' && rig.legs.length >= 4) {
        // Kangaroo: front boxing paws tucked in guard throwing rhythmic punches, hind legs spring-bounding!
        if (i < 2) {
          leg.rotation.x = -0.82 + Math.sin(r.walkPhase * 1.6 + i * Math.PI) * 0.42 * spdRatio;
          leg.rotation.z = (i === 0 ? 0.2 : -0.2);
        } else {
          leg.rotation.x = -Math.sin(r.walkPhase) * (0.35 + spdRatio * 1.15);
          leg.rotation.z = 0;
        }
      } else if (runProf.legMode === 'frog_leap' && rig.legs.length >= 4) {
        // Frog: explosive synchronized coiled-spring frog-kick!
        const kick = Math.sin(r.walkPhase);
        leg.rotation.x = i < 2 ? -0.35 + kick * 0.85 * spdRatio : 0.4 - kick * 1.25 * spdRatio;
        leg.rotation.z = (i % 2 === 0 ? -1 : 1) * 0.22;
      } else if (runProf.legMode === 'kungfu' && rig.legs.length >= 4) {
        // Panda: playful martial-arts alternating karate arm swings + steady rolling steps!
        const sign = i % 2 === 0 ? 1 : -1;
        leg.rotation.x = i < 2 ? -0.38 + Math.sin(r.walkPhase) * sign * 0.95 * spdRatio : Math.sin(r.walkPhase) * sign * 0.65 * spdRatio;
        leg.rotation.z = i < 2 ? (i === 0 ? -0.18 : 0.18) : 0;
      } else if (runProf.legMode === 'koala_hug' && rig.legs.length >= 4) {
        // Koala: tree-hugger wide synchronized reach-and-pull bound!
        leg.rotation.x = i < 2 ? Math.sin(r.walkPhase) * 1.05 * spdRatio : -Math.sin(r.walkPhase) * 0.92 * spdRatio;
        leg.rotation.z = i < 2 ? (i === 0 ? -0.24 : 0.24) * Math.max(0.2, Math.cos(r.walkPhase)) : 0;
      } else if (runProf.legMode === 'high_knee') {
        // Alpaca & Flamingo: high-stepping prancing ballet/camelid stride!
        const sign = i % 2 === 0 ? 1 : -1;
        leg.rotation.x = -0.22 + Math.sin(r.walkPhase) * sign * (0.38 + spdRatio * 1.05);
        leg.rotation.z = isCarving ? carveDir * 0.28 : 0;
      } else if (runProf.legMode === 'blur') {
        // Hamster & Hedgehog: ultra-fast cartoon speed-wheel foot blur!
        const sign = i % 2 === 0 ? 1 : -1;
        leg.rotation.x = Math.sin(r.walkPhase * 1.35 + (i < 2 ? 0 : 0.8)) * sign * (0.4 + spdRatio * 1.12);
        leg.rotation.z = isCarving ? carveDir * 0.28 : 0;
      } else if (runProf.legMode === 'heavy_stomp' && rig.legs.length >= 4) {
        // Bull / Polar Bear / Hippo: heavy ground-shaking lumbering stomp!
        const phaseOff = i === 0 ? 0 : i === 1 ? Math.PI : i === 2 ? Math.PI * 0.5 : Math.PI * 1.5;
        leg.rotation.x = Math.sin(r.walkPhase + phaseOff) * (0.28 + spdRatio * 0.72);
        leg.rotation.z = (i % 2 === 0 ? -1 : 1) * 0.14;
      } else if (gait === 'hop' && rig.legs.length === 4) {
        // Synchronized front-pair & hind-pair spring bounding!
        const isFront = i < 2;
        leg.rotation.x = isFront ? sw * 0.98 : -sw * 1.18;
        leg.rotation.z = isCarving ? carveDir * 0.28 : 0;
      } else if (gait === 'quadruped' && rig.legs.length === 4) {
        // Realistic bounding gallop phase at sprint speeds!
        const phaseOff = i === 0 ? 0 : i === 1 ? 0.55 : i === 2 ? Math.PI : Math.PI + 0.55;
        leg.rotation.x = Math.sin(r.walkPhase + phaseOff) * (0.24 + spdRatio * (isTurboSlap ? 0.98 : 0.8));
        leg.rotation.z = isCarving ? carveDir * 0.28 : 0;
      } else {
        const sign = i % 2 === 0 ? 1 : -1;
        leg.rotation.x = sw * sign;
        leg.rotation.z = isCarving ? carveDir * 0.28 : 0;
      }
    });

    // 5. Expressive Wings / Ears / Flippers: Honk Wing-Flare, Turbo Flap, Idle Stretch, Victory Wave!
    if (isWinged || gait === 'penguin') {
      if (r.finished) {
        // Alternating celebratory wing-waving cheer!!
        if (rig.extras[0]) rig.extras[0].rotation.z = -(0.85 + Math.sin(this.elapsed * 13) * 0.52);
        if (rig.extras[1]) rig.extras[1].rotation.z = 0.85 + Math.sin(this.elapsed * 13 + Math.PI) * 0.52;
      } else if (isCarving && isWinged) {
        const outerFlap = 1.1 + Math.sin(this.elapsed * 28) * 0.42;
        const innerRudder = 0.85;
        if (carveDir > 0) {
          if (rig.extras[0]) rig.extras[0].rotation.z = -outerFlap;
          if (rig.extras[1]) rig.extras[1].rotation.z = innerRudder;
        } else {
          if (rig.extras[0]) rig.extras[0].rotation.z = -innerRudder;
          if (rig.extras[1]) rig.extras[1].rotation.z = outerFlap;
        }
      } else {
        const idleStretch = isIdleStanding && idleCycle > 3.6 && idleCycle < 4.7 ? 0.55 + Math.sin(this.elapsed * 14) * 0.35 : 0;
        const flap =
          isLaunchedAir
            ? 1.38 + Math.sin(this.elapsed * 38) * 0.56 // Wild panicked mid-air wing flapping!
            : isLaunchedSplat
              ? 1.12 + Math.sin(this.elapsed * 20) * 0.14
              : honkFrac > 0
            ? 1.12 * honkFrac + Math.sin(this.elapsed * 26) * 0.28 // Wide Untitled-Goose HONK wing spread!!
            : r.bubbleTimer > 0 || r.spinTimer > 0
              ? 0.95 + Math.sin(this.elapsed * 32) * 0.55
              : r.gliding
                ? 1.2 + Math.sin(this.elapsed * 20) * 0.24
                : isDiving
                  ? 0.95 + Math.sin(this.elapsed * 22) * 0.16
                  : isTurboSlap
                    ? 0.72 + Math.sin(this.elapsed * (24 + r.slapCombo * 3)) * 0.54 // Furious slap-sprint flapping!
                    : isSwimming
                      ? 0.48 + Math.sin(this.elapsed * 14) * 0.3
                      : r.chiliTimer > 0 || r.feverTimer > 0 || r.boostTimer > 0 || r.skillActiveTimer > 0 || r.yOffset > 0.2
                        ? 0.68 + Math.sin(r.walkPhase * 1.35) * 0.48
                        : idleStretch > 0
                          ? idleStretch
                          : gait === 'penguin'
                            ? 0.36 + Math.sin(r.walkPhase) * 0.24 * spdRatio
                            : 0.16 + spdRatio * 0.24 + Math.sin(r.walkPhase) * 0.08 * spdRatio;
        if (rig.extras[0]) rig.extras[0].rotation.z = -flap;
        if (rig.extras[1]) rig.extras[1].rotation.z = flap;
      }
    } else if (r.spec.id === 'bunny') {
      const earBob =
        isDiving
          ? 0.62
          : isTurboSlap
            ? 0.48 + Math.sin(r.walkPhase * 1.5) * 0.26
            : Math.sin(r.walkPhase) * 0.3 * spdRatio + (r.yOffset > 0.1 ? 0.42 : 0) + (isMunching ? 0.22 : 0);
      rig.extras.forEach((e, idx) => {
        e.rotation.x = -earBob;
        e.rotation.z = (isCarving ? carveDir * 0.46 : -steer * 0.24) + (isIdleStanding ? (idx === 0 ? 1 : -1) * idleTilt * 0.18 : 0);
      });
    } else {
      rig.extras.forEach((e, idx) => {
        const perk = (isTurboSlap || isMunching || honkFrac > 0 ? 0.34 : 0.18) + Math.sin(r.walkPhase) * 0.16 * spdRatio;
        const baseZ = (idx === 0 ? 1 : -1) * perk;
        e.rotation.z = baseZ + (isCarving ? carveDir * 0.28 : -steer * 0.14);
      });
    }

    // Exact Species Base Ground Height (`rig.baseBodyY`) so EVERY animal's feet sit flush on the road!
    const standingY = rig.baseBodyY;
    const baseBodyY = isDiving
      ? Math.max(0.24, standingY * 0.58)
      : isSwimming
        ? Math.max(0.38, standingY * 0.92) + Math.sin(this.elapsed * 9) * 0.045
        : isCarving
          ? standingY * 0.84
          : standingY;
    const finishDance = r.finished ? Math.abs(Math.sin(this.elapsed * 9.5 + r.walkPhase)) * 0.28 : 0;
    const idleBreath = isIdleStanding ? Math.sin(this.elapsed * 3.0 + r.walkPhase) * 0.022 : 0;
    const rawStep = Math.abs(Math.sin(r.walkPhase));
    const shapedStep = runProf.bouncePower > 1.01 ? Math.pow(rawStep, runProf.bouncePower) : rawStep;
    const bounceY = isDiving || isSwimming
      ? 0
      : finishDance + idleBreath + shapedStep * (runProf.bounceAmp + (isTurboSlap ? 0.032 : 0)) * spdRatio;
    rig.bodyGroup.position.y += (baseBodyY + bounceY - rig.bodyGroup.position.y) * Math.min(1, dt * 18);
    rig.boostTrail.visible =
      r.chiliTimer > 0 ||
      r.rocketTimer > 0 ||
      r.ghostTimer > 0 ||
      r.feverTimer > 0 ||
      r.boostTimer > 0 ||
      r.sprinting ||
      r.skillActiveTimer > 0 ||
      isDiving ||
      r.draftCharge > 0.55;
    // ALWAYS keep bodyGroup visible (Ghost Cloak uses floating bob + cyan bubble shimmer so the animal NEVER vanishes!)
    rig.bodyGroup.visible = true;
    if (r.ghostTimer > 0) {
      rig.bodyGroup.position.y += 0.22 + Math.sin(this.elapsed * 10) * 0.08;
    }
    this.animateLivingDetails(r, spdRatio);
    this.animateHonkRing(r);
  }

  private animateLivingDetails(r: RacerState, spdRatio: number, sleepyEyes = false): void {
    const rig = r.rig;
    // Expressive Cartoon Facial States: wide shock when launched, asymmetric dizzy wobble when stunned, fierce sprint squint, happy victory squint!
    const blinkCycle = (this.elapsed + r.walkPhase * 0.7) % 3.8;
    const shockedWide = r.launchedTimer > 0;
    const dizzyWobble = !shockedWide && (r.spinTimer > 0 || r.freezeTimer > 0);
    const happySquint = !shockedWide && !dizzyWobble && (r.staminaHealFlash > 0.1 || r.honkAnim > 0.12 || r.finished);
    const fierceSprint = !shockedWide && !dizzyWobble && !happySquint && (r.boostTimer > 0 || r.sprinting || r.carveTier >= 2);
    const blinkScaleY = shockedWide
      ? 1.42
      : sleepyEyes
        ? 0.36
        : happySquint
          ? 0.38
          : fierceSprint
            ? 0.68
            : blinkCycle > 3.66
              ? 0.14
              : 1.0;
    const eyeScaleXZ = shockedWide ? 1.34 : fierceSprint ? 1.12 : 1.0;
    rig.eyes.forEach((eye, idx) => {
      if (dizzyWobble) {
        const w = Math.sin(this.elapsed * 22 + idx * Math.PI) * 0.35;
        eye.scale.set(1.0 + w * 0.4, 0.88 - w, 1.0);
      } else {
        eye.scale.set(eyeScaleXZ, blinkScaleY, eyeScaleXZ);
      }
    });
    // Happy wagging Corgi / Piglet / Bunny / Sheep tail (helicopter speed when eating apples or finishing!)
    if (rig.tailPivot) {
      const excited = r.staminaHealFlash > 0.05 || r.finished || r.slapCombo >= 2;
      const wagRate = excited ? 18.0 : 7.5 + spdRatio * 9.0;
      const wagAmp = excited ? 0.52 : 0.28 + spdRatio * 0.16;
      rig.tailPivot.rotation.y = Math.sin(this.elapsed * wagRate + r.walkPhase) * wagAmp;
      rig.tailPivot.rotation.x = Math.sin(this.elapsed * wagRate * 0.5) * (excited ? 0.2 : 0.12);
    }
    // Wind-fluttering Goose scarf tails!
    if (rig.scarfPivot) {
      const flutter = 6.5 + spdRatio * 14.0 + (r.spurTimer > 0 ? 6.0 : 0);
      rig.scarfPivot.rotation.x = 0.08 + spdRatio * 0.24 + Math.sin(this.elapsed * flutter) * 0.14;
      rig.scarfPivot.rotation.y = Math.cos(this.elapsed * flutter * 0.7) * 0.12;
    }
  }

  private animateHonkRing(r: RacerState): void {
    const ring = r.rig.honkRing;
    if (r.honkAnim > 0) {
      const p = 1 - Math.min(1, r.honkAnim / 0.45);
      ring.scale.setScalar(1 + p * 6.5);
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.72;
    } else {
      (ring.material as THREE.MeshBasicMaterial).opacity = 0;
    }
  }

  // ==================== FINISH-LINE POLAROID WITH STOLEN LOOT HEADLINES ====================
  private finishPlayerRace(finisher: RacerState): void {
    this.phase = 'finished';
    this.hitStopTimer = 0.42;
    const standings = this.computeStandings();
    const p1Standing = standings.find((s) => s.playerSlot === 1)!;
    const p2Standing = standings.find((s) => s.playerSlot === 2) ?? null;
    audio.playFinishFanfare(p1Standing.rank);
    audio.playShutter(false, false);

    // Progression & Cosmetic Unlock Evaluation!
    const prevHats = new Set(this.getUnlockedHats());
    const prevTrails = new Set(this.getUnlockedTrails());
    this.career.races += 1;
    if (p1Standing.rank === 1) this.career.wins += 1;
    this.career.knockFlies += this.raceKnockFlies;
    this.career.apples += this.raceApples;
    this.career.drifts += this.raceDrifts;
    this.saveCareerProfile();
    const newlyUnlocked: string[] = [];
    for (const h of this.getUnlockedHats()) {
      if (!prevHats.has(h)) {
        const meta = COSMETIC_HATS.find((m) => m.id === h);
        if (meta) newlyUnlocked.push(`3D头饰 ${meta.emoji} ${meta.name}`);
      }
    }
    for (const tr of this.getUnlockedTrails()) {
      if (!prevTrails.has(tr)) {
        const meta = BOOST_TRAILS.find((m) => m.id === tr);
        if (meta) newlyUnlocked.push(`冲刺拖尾 ${meta.emoji} ${meta.name}`);
      }
    }

    let prevBest: number | null = null;
    try {
      const raw = localStorage.getItem(`${BEST_TIME_KEY}_${this.themeId}_${this.totalLaps}`);
      if (raw) prevBest = parseFloat(raw);
    } catch {
      // ignore
    }
    const isNewBest = prevBest === null || this.raceTime < prevBest;
    const bestTime = isNewBest ? this.raceTime : prevBest;
    if (isNewBest) {
      this.cachedBestTimeSec = bestTime;
      try {
        localStorage.setItem(`${BEST_TIME_KEY}_${this.themeId}_${this.totalLaps}`, this.raceTime.toFixed(2));
      } catch {
        // ignore
      }
      if (this.playerCount === 1 && this.ghostRecordBuf.length >= 6) {
        this.saveGhostReplay(this.themeId, this.totalLaps, this.ghostRecordBuf);
      }
    }

    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, w, h);

    const snapCam = new THREE.PerspectiveCamera(34, w / h, 0.25, 160);
    const frontYaw = finisher.yaw + 0.45;
    snapCam.position.set(
      finisher.pos.x + Math.sin(frontYaw) * 5.2,
      finisher.pos.y + 1.8,
      finisher.pos.z + Math.cos(frontYaw) * 5.2,
    );
    snapCam.lookAt(finisher.pos.x, finisher.pos.y + 0.85, finisher.pos.z);

    this.renderer.render(this.scene, snapCam);
    // Downsample finish polaroid onto fast 768x432 offscreen canvas before JPEG encode!
    const snapOut = document.createElement('canvas');
    snapOut.width = 768;
    snapOut.height = 432;
    const sCtx = snapOut.getContext('2d');
    let photoDataUrl = '';
    if (sCtx) {
      sCtx.drawImage(this.renderer.domElement, 0, 0, 768, 432);
      photoDataUrl = snapOut.toDataURL('image/jpeg', 0.84);
    } else {
      photoDataUrl = this.renderer.domElement.toDataURL('image/jpeg', 0.82);
    }
    if (!this.candidMoment && this.candidCanvas && this.candidCaptionSaved) {
      this.candidMoment = {
        dataUrl: this.candidCanvas.toDataURL('image/jpeg', 0.78),
        caption: this.candidCaptionSaved,
      };
    }

    const lootMeta = finisher.stolenLoot ? LOOT_METAS[finisher.stolenLoot] : null;
    const winnerTag =
      this.playerCount === 2
        ? `${finisher.playerSlot === 1 ? 'P1' : 'P2'} ${finisher.spec.name}`
        : finisher.spec.name;

    let headline = `《头版特报！${winnerTag}在${this.track.theme.name}一路狂飙冲线》`;
    if (lootMeta) {
      headline = `《爆笑头版！${winnerTag}夺冠还顺手偷走了【${lootMeta.name}】》`;
    } else if (p1Standing.rank === 1) {
      headline = `《全场破防！${winnerTag}骑背滑铲一路笑傲${this.track.theme.name}》`;
    } else if (p1Standing.rank >= 4) {
      headline = `《快乐完赛！${winnerTag}表示主要是来乡下看风景顺便偷苹果》`;
    }

    const subline = `${this.track.theme.emoji} ${this.track.theme.name} · ${this.totalLaps} 圈 · 特技 ${this.playerTrickCount} 次 · 巨兽 ${this.playerFeverCount} 次`;

    this.particles.emitBurst(finisher.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 'confetti', 28);
    this.spawnWinnerPodium(standings);

    // Pillar 4: Tally 3-Race Grand Prix Cup Championship Points!
    let cupInfo: CupSummaryInfo | null = null;
    if (this.cupActive && this.cupTracks.length > 0) {
      const ptsTable = [15, 12, 10, 8, 6, 4, 2, 1];
      standings.forEach((st, idx) => {
        const pts = ptsTable[idx] ?? 1;
        this.cupScores.set(st.species, (this.cupScores.get(st.species) ?? 0) + pts);
      });
      const cupStandings = standings
        .map((st) => ({
          species: st.species,
          emoji: st.emoji,
          name: st.name,
          points: this.cupScores.get(st.species) ?? 0,
          isPlayer: st.playerSlot === 1,
        }))
        .sort((a, b) => b.points - a.points);
      const pIdx = Math.max(0, cupStandings.findIndex((c) => c.isPlayer));
      const cupRank = pIdx + 1;
      const cupFinished = this.cupRoundIdx >= this.cupTracks.length - 1;
      const cupMedal: CupSummaryInfo['cupMedal'] =
        cupRank === 1 ? '🥇 金杯冠军' : cupRank === 2 ? '🥈 银杯亚军' : cupRank === 3 ? '🥉 铜杯季军' : '🏅 完赛纪念';
      if (cupFinished && cupRank === 1) {
        this.loadCupTrophies();
        this.cupTrophies++;
        try {
          localStorage.setItem('goose_dash_cup_trophies_v1', String(this.cupTrophies));
        } catch {
          // ignore
        }
      }
      cupInfo = {
        cupName: '乡间大奖赛三连杯',
        round: this.cupRoundIdx + 1,
        totalRounds: this.cupTracks.length,
        playerPoints: cupStandings[pIdx]?.points ?? 0,
        cupFinished,
        cupRank,
        cupMedal,
        unlockedTrophies: this.cupTrophies,
        nextTrackName: !cupFinished ? TRACK_THEMES[this.cupTracks[this.cupRoundIdx + 1]].name : null,
        cupStandings,
      };
    }

    this.cb.onFinish({
      playerCount: this.playerCount,
      winnerLabel: winnerTag,
      rank: p1Standing.rank,
      p2Rank: p2Standing ? p2Standing.rank : null,
      totalRacers: this.racers.length,
      finishTime: this.raceTime,
      bestTime,
      isNewBest,
      playerSpec: finisher.spec,
      stolenLoot: lootMeta,
      bounty: this.bounty ? { ...this.bounty } : null,
      candidMoment: this.candidMoment,
      standings,
      photoDataUrl,
      headline,
      subline,
      themeName: this.track.theme.name,
      cupInfo,
      newlyUnlocked,
    });
    this.emitHud();
  }

  private computeStandings(): StandingEntry[] {
    const sorted = [...this.racers].sort((a, b) => {
      if (a.finished && b.finished) return (a.finishTime ?? 999) - (b.finishTime ?? 999);
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalProgress - a.totalProgress;
    });
    return sorted.map((r, idx) => ({
      species: r.spec.id,
      name: r.displayName || r.spec.name,
      emoji: r.spec.emoji,
      playerSlot: r.playerSlot,
      rank: idx + 1,
      finishTime: r.finishTime,
      progress: r.totalProgress,
      loot: r.stolenLoot ? LOOT_METAS[r.stolenLoot] : null,
    }));
  }

  private getRankOf(r: RacerState): number {
    let rank = 1;
    for (const o of this.racers) {
      if (o === r) continue;
      if (o.finished && (!r.finished || (o.finishTime ?? 999) < (r.finishTime ?? 999))) rank++;
      else if (!o.finished && !r.finished && o.totalProgress > r.totalProgress) rank++;
    }
    return rank;
  }

  private sanitizeRacerState(r: RacerState): void {
    const posBad =
      !Number.isFinite(r.pos.x) ||
      !Number.isFinite(r.pos.y) ||
      !Number.isFinite(r.pos.z) ||
      Math.abs(r.pos.x) > 3000 ||
      Math.abs(r.pos.z) > 3000 ||
      r.pos.y < -40 ||
      r.pos.y > 120;
    if (posBad) {
      const safeS = Number.isFinite(r.trackS) ? r.trackS : 0;
      const sf = this.track.sampleAt(safeS);
      r.pos.copy(sf.point);
      r.pos.y = sf.y;
      r.yaw = Math.atan2(sf.tangent.x, sf.tangent.z);
      r.yOffset = 0;
      r.vy = 0;
      r.speed = 6.0;
      r.lateralVel = 0;
      if (r.playerSlot === 1) this.snapCameraNear(r);
    }
    if (!Number.isFinite(r.yOffset) || r.yOffset < 0 || r.yOffset > 7.5) r.yOffset = THREE.MathUtils.clamp(r.yOffset || 0, 0, 6.2);
    if (!Number.isFinite(r.vy)) r.vy = 0;
    if (!Number.isFinite(r.yaw)) r.yaw = 0;
    if (!Number.isFinite(r.speed)) r.speed = 0;
    if (!Number.isFinite(r.lateralVel)) r.lateralVel = 0;
    if (!Number.isFinite(r.squashY)) r.squashY = 1;
    if (!Number.isFinite(r.squashVel)) r.squashVel = 0;
    if (!Number.isFinite(r.totalProgress)) r.totalProgress = Math.max(0, r.trackS || 0);
  }

  private snapCameraNear(p: RacerState): void {
    const rig = p.playerSlot === 2 ? this.cam2 : this.cam1;
    const isPortrait = rig.cam.aspect < 0.85;
    const dist = (this.camMode === 'close' ? 7.2 : 10.6) + (isPortrait ? 1.85 : 0);
    const height = (this.camMode === 'close' ? 3.05 : 4.65) + (isPortrait ? 0.7 : 0);
    rig.yawSmooth = p.yaw;
    rig.posSmooth.set(
      p.pos.x - Math.sin(p.yaw) * dist,
      p.pos.y + height + p.yOffset * 0.88,
      p.pos.z - Math.cos(p.yaw) * dist,
    );
    rig.lookSmooth.set(
      p.pos.x + Math.sin(p.yaw) * 6.6,
      p.pos.y + 1.0 + p.yOffset * 0.86,
      p.pos.z + Math.cos(p.yaw) * 6.6,
    );
  }

  // ==================== CAMERA (FRAMED SHOWCASE + SILKY VERTICAL-LOCKED CHASE CAM) ====================
  private updateSingleCamera(rig: CamRigState, p: RacerState, dt: number): void {
    this.sanitizeRacerState(p);
    if (
      !Number.isFinite(rig.posSmooth.x) ||
      !Number.isFinite(rig.posSmooth.y) ||
      !Number.isFinite(rig.posSmooth.z) ||
      !Number.isFinite(rig.lookSmooth.x) ||
      !Number.isFinite(rig.lookSmooth.y) ||
      !Number.isFinite(rig.lookSmooth.z)
    ) {
      this.snapCameraNear(p);
    }
    if (this.phase === 'select') {
      // Adaptive Full-Screen Hero Framing for Desktop, Mobile Landscape & Mobile Portrait!
      const isPortrait = rig.cam.aspect < 0.85;
      const sway = Math.sin(this.elapsed * 0.45) * (isPortrait ? 0.45 : 0.65);
      if (isPortrait) {
        // Frame even the shortest animals (Bunny/Hamster/Hedgehog) high in the wide-open upper showcase window with ZERO bottom occlusion!
        this._tmpCamPos.set(p.pos.x + 1.45 + sway, p.pos.y + 2.68, p.pos.z + 6.95);
        this._tmpCamLook.set(p.pos.x, p.pos.y - 0.92, p.pos.z - 0.65);
      } else {
        // Slight right-of-center framing balanced cleanly between Left Dossier Card and Right Track Selector!
        this._tmpCamPos.set(p.pos.x + 1.65 + sway, p.pos.y + 1.88, p.pos.z + 4.65);
        this._tmpCamLook.set(p.pos.x - 0.25, p.pos.y + 0.56, p.pos.z - 1.25);
      }
      rig.posSmooth.lerp(this._tmpCamPos, Math.min(1, dt * 6));
      rig.lookSmooth.lerp(this._tmpCamLook, Math.min(1, dt * 7));
      rig.rollSmooth += (0 - rig.rollSmooth) * Math.min(1, dt * 8);
      const nextFov = rig.cam.fov + ((isPortrait ? 52 : 45) - rig.cam.fov) * Math.min(1, dt * 6);
      if (Math.abs(nextFov - rig.cam.fov) > 0.02) {
        rig.cam.fov = nextFov;
        rig.cam.updateProjectionMatrix();
      }
      rig.cam.position.copy(rig.posSmooth);
      rig.cam.lookAt(rig.lookSmooth);
      return;
    }

    if (this.phase === 'countdown') {
      // Mario Kart 8 Cinematic 3-2-1 Opening Track Flyover swooping seamlessly into the chase cam at GO!
      const isPortrait = rig.cam.aspect < 0.85;
      const tNorm = THREE.MathUtils.clamp(1.0 - this.countdownTimer / 3.2, 0, 1);
      const ease = tNorm * tNorm * (3 - 2 * tNorm);
      const startYaw = p.yaw;
      const distChase = (this.camMode === 'close' ? 7.2 : 10.6) + (isPortrait ? 1.95 : 0);
      const heightChase = (this.camMode === 'close' ? 3.05 : 4.65) + (isPortrait ? 0.72 : 0);
      const endPosX = p.pos.x - Math.sin(startYaw) * distChase;
      const endPosY = p.pos.y + heightChase;
      const endPosZ = p.pos.z - Math.cos(startYaw) * distChase;

      // Unobstructed hero flyover crane swoop right inside the open center track corridor (ZERO start-arch pillar clipping!)
      const sweepAngle = (1 - ease) * 0.28;
      const arcDist = THREE.MathUtils.lerp(distChase + 7.5, distChase, ease);
      const camYaw = startYaw + sweepAngle;
      this._tmpCamPos.set(
        THREE.MathUtils.lerp(p.pos.x - Math.sin(camYaw) * arcDist, endPosX, ease * ease),
        THREE.MathUtils.lerp(p.pos.y + heightChase + 4.4, endPosY, ease),
        THREE.MathUtils.lerp(p.pos.z - Math.cos(camYaw) * arcDist, endPosZ, ease * ease),
      );
      this._tmpCamLook.set(
        p.pos.x + Math.sin(startYaw) * THREE.MathUtils.lerp(4.5, 5.2, ease),
        p.pos.y + THREE.MathUtils.lerp(1.4, 0.9, ease),
        p.pos.z + Math.cos(startYaw) * THREE.MathUtils.lerp(4.5, 5.2, ease),
      );
      rig.posSmooth.copy(this._tmpCamPos);
      rig.lookSmooth.copy(this._tmpCamLook);
      rig.yawSmooth = startYaw;
      rig.cam.position.copy(rig.posSmooth);
      rig.cam.lookAt(rig.lookSmooth);
      return;
    }

    if (this.phase === 'finished') {
      // 3D Winner's Podium Celebration Orbit Camera + periodic golden confetti showers!
      const targetPos = this.podiumGroup ? this.podiumOrigin : p.pos;
      const orbitYaw = (this.podiumGroup ? this.track.sampleAt(0).tangent : new THREE.Vector3(0, 0, 1));
      const baseYaw = Math.atan2(orbitYaw.x, orbitYaw.z);
      const angle = baseYaw + Math.sin(this.elapsed * 0.45) * 0.48;
      this._tmpCamPos.set(
        targetPos.x + Math.sin(angle) * 7.8,
        targetPos.y + 3.1 + Math.sin(this.elapsed * 0.7) * 0.25,
        targetPos.z + Math.cos(angle) * 7.8,
      );
      this._tmpCamLook.set(targetPos.x, targetPos.y + 1.45, targetPos.z);
      rig.posSmooth.lerp(this._tmpCamPos, Math.min(1, dt * 3.5));
      rig.lookSmooth.lerp(this._tmpCamLook, Math.min(1, dt * 4.5));
      rig.cam.position.copy(rig.posSmooth);
      rig.cam.lookAt(rig.lookSmooth);
      this.podiumConfettiTimer -= dt;
      if (this.podiumGroup && this.podiumConfettiTimer <= 0) {
        this.podiumConfettiTimer = 1.1;
        this.particles.emitBurst(targetPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3.5, 3.6, (Math.random() - 0.5) * 1.5)), 'confetti', 12);
      }
      return;
    }

    const aheadF = this.track.sampleAt(p.trackS + 10.5);
    const roadAheadYaw = Math.atan2(aheadF.tangent.x, aheadF.tangent.z);
    const targetCamYaw = this.lerpAngle(p.yaw, roadAheadYaw, 0.24);
    rig.yawSmooth = this.lerpAngle(rig.yawSmooth, targetCamYaw, Math.min(1, dt * 13.5));

    const isPortrait = rig.cam.aspect < 0.85;
    const isBoost = p.chiliTimer > 0 || p.rocketTimer > 0 || p.feverTimer > 0 || p.boostTimer > 0 || p.sprinting;
    // Scale-aware + vertically locked chase cam: pulls back & raises smoothly when animal grows giant (1.48x Fever / 1.85x Hippo)!
    const giantScale = Math.max(1.0, Number.isFinite(p.visualScale) ? p.visualScale : 1.0);
    const giantDist = (giantScale - 1.0) * (isPortrait ? 4.4 : 3.8);
    const giantHeight = (giantScale - 1.0) * 1.55;
    const airPull = Math.min(4.2, p.yOffset * 0.56);
    const dist =
      (this.camMode === 'close' ? 7.2 : 10.6) +
      (isPortrait ? 1.95 : 0) +
      (isBoost ? 0.95 : 0) +
      airPull +
      giantDist;
    const height =
      (this.camMode === 'close' ? 3.05 : 4.65) +
      (isPortrait ? 0.72 : 0) +
      p.yOffset * 0.96 +
      giantHeight -
      (p.diveTimer > 0 ? 0.35 : 0);
    const lookAhead = isPortrait ? 3.9 : 5.6;

    this._tmpCamPos.set(
      p.pos.x - Math.sin(rig.yawSmooth) * dist,
      p.pos.y + height,
      p.pos.z - Math.cos(rig.yawSmooth) * dist,
    );
    this._tmpCamLook.set(
      p.pos.x + Math.sin(rig.yawSmooth) * lookAhead,
      p.pos.y + 0.9 * giantScale + p.yOffset * 0.98 + aheadF.tangent.y * 0.85,
      p.pos.z + Math.cos(rig.yawSmooth) * lookAhead,
    );

    const posAlpha = Math.min(1, dt * 16.5);
    const yAlpha = Math.min(1, dt * 21.0);
    rig.posSmooth.x += (this._tmpCamPos.x - rig.posSmooth.x) * posAlpha;
    rig.posSmooth.y += (this._tmpCamPos.y - rig.posSmooth.y) * yAlpha;
    rig.posSmooth.z += (this._tmpCamPos.z - rig.posSmooth.z) * posAlpha;
    // Hard minimum clearance behind giant animals so camera NEVER clips inside or past a giant mesh on sudden braking/turns!
    const minCamDist = 4.6 * giantScale;
    const camDx = rig.posSmooth.x - p.pos.x;
    const camDz = rig.posSmooth.z - p.pos.z;
    const curCamHoriz = Math.hypot(camDx, camDz);
    if (curCamHoriz < minCamDist) {
      const safeInv = curCamHoriz > 0.05 ? 1 / curCamHoriz : 0;
      const dirX = safeInv > 0 ? camDx * safeInv : -Math.sin(rig.yawSmooth);
      const dirZ = safeInv > 0 ? camDz * safeInv : -Math.cos(rig.yawSmooth);
      rig.posSmooth.x = p.pos.x + dirX * minCamDist;
      rig.posSmooth.z = p.pos.z + dirZ * minCamDist;
    }
    rig.lookSmooth.x += (this._tmpCamLook.x - rig.lookSmooth.x) * Math.min(1, dt * 17.5);
    rig.lookSmooth.y += (this._tmpCamLook.y - rig.lookSmooth.y) * yAlpha;
    rig.lookSmooth.z += (this._tmpCamLook.z - rig.lookSmooth.z) * Math.min(1, dt * 17.5);

    // Subtle dynamic camera banking into turns (deeper expressive bank during species apex carving!)
    const targetRoll = THREE.MathUtils.clamp(-(p.steerSmooth * 0.026 + p.carving * 0.024), -0.052, 0.052);
    rig.rollSmooth += (targetRoll - rig.rollSmooth) * Math.min(1, dt * 8.5);

    const speedRatio = THREE.MathUtils.clamp((p.speed - 12) / 14, 0, 1);
    const slapFov = p.sprinting ? 3.5 + p.slapCombo * 1.65 : 0;
    const targetFov =
      (this.camMode === 'close' ? 51 : 56) +
      (isPortrait ? 12 : 0) +
      speedRatio * 3.2 +
      (p.rocketTimer > 0
        ? 11.0
        : p.chiliTimer > 0 || p.feverTimer > 0
          ? 6.2
          : Math.max(slapFov, p.boostTimer > 0 || p.ghostTimer > 0 || p.skillActiveTimer > 0 || p.draftCharge > 0.65 ? 5.2 : 0));
    const nextFov = rig.cam.fov + (targetFov - rig.cam.fov) * Math.min(1, dt * 7.5);
    if (Math.abs(nextFov - rig.cam.fov) > 0.02) {
      rig.cam.fov = nextFov;
      rig.cam.updateProjectionMatrix();
    }

    rig.cam.position.copy(rig.posSmooth);
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt);
      rig.cam.position.x += (Math.random() - 0.5) * this.screenShake * 0.45;
      rig.cam.position.y += (Math.random() - 0.5) * this.screenShake * 0.45;
    }
    rig.cam.lookAt(rig.lookSmooth);

    // Mathematical NDC Frustum-Lock Guarantee (checks BOTH body center AND giant head crown so giant animals NEVER disappear!)
    rig.cam.updateMatrixWorld();
    const animalCenter = this._tmpV1.set(
      p.pos.x,
      p.pos.y + p.yOffset + 0.68 * giantScale,
      p.pos.z,
    );
    const ndc = this._tmpV2.copy(animalCenter).project(rig.cam);
    if (ndc.z >= 0.99 || ndc.z < -1.0) {
      rig.posSmooth.copy(this._tmpCamPos);
      rig.lookSmooth.copy(animalCenter);
      rig.cam.position.copy(rig.posSmooth);
      rig.cam.lookAt(rig.lookSmooth);
    } else if (Math.abs(ndc.x) > 0.44 || ndc.y > 0.36 || ndc.y < -0.46) {
      const pull = THREE.MathUtils.clamp(
        Math.max((Math.abs(ndc.x) - 0.42) * 1.9, (ndc.y - 0.34) * 2.0, (-0.44 - ndc.y) * 2.0),
        0.3,
        0.95,
      );
      rig.lookSmooth.lerp(animalCenter, pull);
      rig.cam.lookAt(rig.lookSmooth);
    }
    rig.cam.rotateZ(rig.rollSmooth);
  }

  private loadCupTrophies(): void {
    try {
      const raw = localStorage.getItem('goose_dash_cup_trophies_v1');
      this.cupTrophies = raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
    } catch {
      this.cupTrophies = 0;
    }
  }

  private clearGhostReplay(): void {
    this.ghostSamples = [];
    this.ghostRecordBuf = [];
    this.ghostRecordTimer = 0;
    if (this.ghostMesh) {
      this.scene.remove(this.ghostMesh);
      this.disposeObjectGeometries(this.ghostMesh);
      this.ghostMesh = null;
    }
  }

  private saveGhostReplay(themeId: TrackThemeId, laps: number, samples: [number, number, number, number, number][]): void {
    try {
      const compact = samples.slice(0, 750).map(([t, x, y, z, yaw]) => [
        Math.round(t * 100) / 100,
        Math.round(x * 10) / 10,
        Math.round(y * 10) / 10,
        Math.round(z * 10) / 10,
        Math.round(yaw * 100) / 100,
      ]);
      localStorage.setItem(`goose_dash_ghost_v1_${themeId}_${laps}`, JSON.stringify(compact));
    } catch {
      // ignore quota
    }
  }

  private setupGhostReplay(themeId: TrackThemeId, laps: number): void {
    this.clearGhostReplay();
    if (this.playerCount !== 1 || this.onlineClient.isConnected()) return;
    try {
      const raw = localStorage.getItem(`goose_dash_ghost_v1_${themeId}_${laps}`);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length < 4) return;
      this.ghostSamples = parsed as [number, number, number, number, number][];
      // Build a luminous translucent cyan-pearl 3D Ghost Silhouette racing alongside you!
      const g = new THREE.Group();
      const ghostMat = new THREE.MeshStandardMaterial({
        color: 0x99f6e4,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.42,
        roughness: 0.2,
        depthWrite: false,
      });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), ghostMat);
      body.scale.set(0.95, 1.05, 1.25);
      body.position.y = 0.65;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), ghostMat);
      head.position.set(0, 1.28, 0.32);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.62, 0.85, 20),
        new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      g.add(body, head, ring);
      const first = this.ghostSamples[0];
      g.position.set(first[1], first[2], first[3]);
      g.rotation.y = first[4];
      this.scene.add(g);
      this.ghostMesh = g;
    } catch {
      // ignore corrupted storage
    }
  }

  private updateGhostReplay(dt: number): void {
    const p1 = this.getPlayer(1);
    if (p1 && this.playerCount === 1 && !p1.finished) {
      this.ghostRecordTimer += dt;
      if (this.ghostRecordTimer >= 0.18 && this.ghostRecordBuf.length < 750) {
        this.ghostRecordTimer = 0;
        this.ghostRecordBuf.push([this.raceTime, p1.pos.x, p1.pos.y + p1.yOffset, p1.pos.z, p1.yaw]);
      }
    }
    if (!this.ghostMesh || this.ghostSamples.length < 2) return;
    const t = this.raceTime;
    const arr = this.ghostSamples;
    if (t >= arr[arr.length - 1][0]) {
      this.ghostMesh.visible = false;
      return;
    }
    this.ghostMesh.visible = true;
    let lo = 0;
    let hi = arr.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (arr[mid][0] <= t) lo = mid;
      else hi = mid;
    }
    const a = arr[lo];
    const b = arr[hi];
    const span = Math.max(0.001, b[0] - a[0]);
    const frac = THREE.MathUtils.clamp((t - a[0]) / span, 0, 1);
    this.ghostMesh.position.set(
      THREE.MathUtils.lerp(a[1], b[1], frac),
      THREE.MathUtils.lerp(a[2], b[2], frac) + Math.sin(this.elapsed * 6.5) * 0.08,
      THREE.MathUtils.lerp(a[3], b[3], frac),
    );
    this.ghostMesh.rotation.y = this.lerpAngle(a[4], b[4], frac);
  }

  private clearWinnerPodium(): void {
    this.podiumSlots.clear();
    if (this.podiumGroup) {
      this.scene.remove(this.podiumGroup);
      this.disposeObjectGeometries(this.podiumGroup);
      this.podiumGroup = null;
    }
  }

  /** Builds a festive 3D 3-Tier Gold/Silver/Bronze Winner's Podium right on the finish straight! */
  private spawnWinnerPodium(standings: StandingEntry[]): void {
    this.clearWinnerPodium();
    const f0 = this.track.sampleAt(8.5);
    const yaw = Math.atan2(f0.tangent.x, f0.tangent.z);
    const g = new THREE.Group();
    g.position.set(f0.point.x, f0.y + 0.06, f0.point.z);
    g.rotation.y = yaw;
    this.podiumOrigin.copy(g.position);

    const tiers: { x: number; h: number; col: number; badge: string }[] = [
      { x: 0, h: 1.25, col: 0xf5c542, badge: '1' },
      { x: -2.1, h: 0.82, col: 0xd8e2ec, badge: '2' },
      { x: 2.1, h: 0.54, col: 0xd68c54, badge: '3' },
    ];
    for (const t of tiers) {
      const ped = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, t.h, 1.7),
        new THREE.MeshStandardMaterial({ color: t.col, roughness: 0.36, metalness: 0.25 }),
      );
      ped.position.set(t.x, t.h * 0.5, 0);
      ped.castShadow = true;
      ped.receiveShadow = true;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(2.02, 0.12, 1.82),
        new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.5 }),
      );
      cap.position.set(t.x, t.h + 0.06, 0);
      g.add(ped, cap);
    }

    // Reserve 3D pedestal slots for Top 3 finishers (racers already finished hop on immediately; racers still crossing hop on the instant they finish!)
    const top3 = standings.slice(0, 3);
    const used = new Set<RacerState>();
    top3.forEach((st, idx) => {
      const r = this.racers.find((x) => !used.has(x) && x.spec.id === st.species && x.playerSlot === st.playerSlot);
      if (!r) return;
      used.add(r);
      const tier = tiers[idx];
      const worldOffset = new THREE.Vector3(tier.x, tier.h + 0.14, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      const podPos = new THREE.Vector3(g.position.x + worldOffset.x, g.position.y + worldOffset.y, g.position.z + worldOffset.z);
      this.podiumSlots.set(r, { pos: podPos, yaw });
      if (r.finished) {
        r.pos.copy(podPos);
        r.yOffset = 0;
        r.yaw = yaw;
        r.speed = 0;
        r.rig.root.position.copy(r.pos);
        r.rig.root.rotation.y = yaw;
      }
    });

    this.scene.add(g);
    this.podiumGroup = g;
    this.podiumConfettiTimer = 0.2;
  }

  private setThought(r: RacerState, icon: string, bg: string, duration: number): void {
    r.rig.setThought(icon, bg);
    r.thoughtTimer = duration;
  }

  private normalizeAngle(a: number): number {
    let diff = ((a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  private lerpAngle(a: number, b: number, t: number): number {
    return a + this.normalizeAngle(b - a) * t;
  }

  private getNearShortcutHint(p: RacerState): { text: string; affinity: EcoAffinity } | null {
    if (this.phase !== 'racing') return null;
    const total = this.track.totalLength;
    const distAhead = (targetS: number) => {
      let d = targetS - p.trackS;
      if (d < -total * 0.5) d += total;
      if (d > total * 0.5) d -= total;
      return d;
    };
    for (const cor of this.track.shortcutPaths) {
      const d = distAhead(cor.sStart);
      if (d > -2 && d < 46) {
        const sideLabel = cor.sideSign > 0 ? '右侧' : '左侧';
        const aff: EcoAffinity = p.feverTimer > 0 ? 'master' : getAnimalShortcutAffinity(p.spec, cor.kind);
        if (aff === 'master') {
          const tip =
            cor.kind === 'river_dive'
              ? '纵身跳崖潜入深水暗河狂飙！'
              : cor.kind === 'bamboo_climb'
                ? '飞檐走壁爬上翠绿竹林天梯！'
                : cor.kind === 'burrow_warren'
                  ? '钻进萤火兔洞夺取隐秘奖杯！'
                  : cor.kind === 'boulder_smash'
                    ? '撞碎巨石堡垒杀穿绝壁捷径！'
                    : cor.kind === 'sky_thermal'
                      ? '乘风洞起飞横跨三座云端浮岛！'
                      : cor.kind === 'glacier_slide'
                        ? '冰川半管赛道零阻极限飞驰！'
                        : cor.kind === 'mud_geyser'
                          ? '跳进温泉泥沼狂飙+体力全满！'
                          : '征服羊肠陡峭崖壁登顶飞跃！';
          return { affinity: 'master', text: `${cor.icon} ${sideLabel}完美主场【${cor.label} ↗】${tip}` };
        }
        if (aff === 'adapt') {
          const adaptTip =
            cor.kind === 'river_dive'
              ? '展翅掠水滑翔飞跃暗河！'
              : cor.kind === 'bamboo_climb'
                ? '借风滑翔掠过竹梢天梯！'
                : cor.kind === 'burrow_warren'
                  ? '低头或按 F 滑铲丝滑钻洞！'
                  : cor.kind === 'boulder_smash'
                    ? '起跳跨过路障抄近路！'
                    : cor.kind === 'sky_thermal'
                      ? '踩跳菇精准冲过云端断桥！'
                      : cor.kind === 'glacier_slide'
                        ? '高速甩尾切弯冰川赛道！'
                        : cor.kind === 'mud_geyser'
                          ? '连踩放屁垫腾空跳泥潭！'
                          : '灵巧跳跃翻越山崖抄近路！';
          return { affinity: 'adapt', text: `✦ ${sideLabel}技巧可通【${cor.label} ↗】${adaptTip}` };
        }
        if (aff === 'struggle') {
          const strTip =
            cor.kind === 'burrow_warren'
              ? '大体型会弯腰慢走，按 F 滑铲更快！'
              : cor.kind === 'boulder_smash'
                ? '轻体重撞墙减速，跳跃或开大招破关！'
                : cor.kind === 'sky_thermal'
                  ? '体重沉飞不高，精准踩跳菇冲刺！'
                  : cor.kind === 'glacier_slide'
                    ? '冰面打滑漂移！按 F 肚皮滑铲反而丝滑！'
                    : cor.kind === 'mud_geyser'
                      ? '泥潭黏脚，踩粉色放屁垫跳着抢苹果！'
                      : '上坡费力但冲过山顶下坡疯狂加速！';
          return { affinity: 'struggle', text: `⚠️ ${sideLabel}环境挑战【${cor.label} ↗】${strTip}` };
        }
        return { affinity: 'blocked', text: `🔒 ${sideLabel}【${cor.label}】${cor.allowedLabel}（误入将被弹回）` };
      }
    }
    for (const lane of this.track.specialLanes) {
      const d = distAhead(lane.s);
      if (d > 2 && d < 26 && lane.kind === 'updraft_ramp' && (p.spec.canGlide || p.spec.jumpPower >= 12)) {
        return { affinity: 'master', text: '💨 前方风洞起飞：冲向高空黄金加速环！' };
      }
    }
    return null;
  }

  private buildHudUnit(p: RacerState, slot: 1 | 2): PlayerHudUnit {
    const rideHost = p.ridingTarget ? this.racers.find((x) => x.spec.id === p.ridingTarget) : null;
    const riderOnMe = this.racers.find((x) => x.ridingTarget === p.spec.id);
      // Populate live HUD debuff & global rule status chips so player ALWAYS knows what effects are active!
      const activeStatuses: { text: string; tone: 'debuff' | 'rule' | 'buff' }[] = [];
      if (p.zenSilenceTimer > 0) activeStatuses.push({ text: `🍊 佛系沉默 ${p.zenSilenceTimer.toFixed(1)}s（禁拍打/道具）`, tone: 'debuff' });
      if (p.frostLockTimer > 0) activeStatuses.push({ text: `❄️ 体力冻结 ${p.frostLockTimer.toFixed(1)}s（无法回气）`, tone: 'debuff' });
      if (p.charmTimer > 0) activeStatuses.push({ text: `😍 方向反转 ${p.charmTimer.toFixed(1)}s`, tone: 'debuff' });
      if (p.bubbleTimer > 0) activeStatuses.push({ text: `🫧 泡泡囚禁 ${p.bubbleTimer.toFixed(1)}s`, tone: 'debuff' });
      if (p.tinyTimer > 0) activeStatuses.push({ text: `⚡ 迷你缩小 ${p.tinyTimer.toFixed(1)}s`, tone: 'debuff' });
      if (riderOnMe) activeStatuses.push({ text: `🐨 被【${riderOnMe.spec.name}】骑背吸体力`, tone: 'debuff' });
      if (rideHost) activeStatuses.push({ text: `🤠 骑在【${rideHost.spec.name}】背上 · 按跳弹射`, tone: 'buff' });
      if (this.flamingoLowGravTimer > 0) activeStatuses.push({ text: `🩰 全场失重 ${this.flamingoLowGravTimer.toFixed(1)}s（重力减半）`, tone: 'rule' });
      if (this.duckFloodTimer > 0) activeStatuses.push({ text: `🌧️ 全图暴雨 ${this.duckFloodTimer.toFixed(1)}s（非水路打滑）`, tone: 'rule' });
      return {
        slot,
        species: p.spec.id,
        name: p.spec.name,
        emoji: p.spec.emoji,
        lap: Math.min(this.totalLaps, p.lap),
        rank: this.getRankOf(p),
        speedKmh: Math.round(p.speed * 2.4),
        heldItem: p.heldItem ? RACE_ITEMS[p.heldItem] : null,
        stolenLoot: p.stolenLoot ? LOOT_METAS[p.stolenLoot] : null,
        draftCharge: p.draftCharge,
        draftingName: p.draftingName,
        diving: p.diveTimer > 0,
        carving: p.carving !== 0,
        diveCdSec: p.diveCd,
        diveCdRatio: THREE.MathUtils.clamp(1 - p.diveCd / Math.max(0.1, p.diveMaxCd), 0, 1),
        staminaRatio: THREE.MathUtils.clamp(p.stamina / p.spec.maxStamina, 0, 1),
        staminaHealFlash: p.staminaHealFlash,
        panting: p.pantTimer > 0,
        sprinting: p.sprinting,
        slapCombo: p.slapCombo,
        gliding: p.gliding,
        ridingName: rideHost ? rideHost.spec.name : null,
        riddenBy: riderOnMe ? riderOnMe.spec.name : null,
        skillName: p.spec.skillName,
        skillEmoji: p.spec.skillEmoji,
        skillCdSec: p.skillCd,
        skillCdRatio: THREE.MathUtils.clamp(1 - p.skillCd / Math.max(0.1, p.spec.skillCooldown), 0, 1),
        skillActive: p.skillActiveTimer > 0,
        appleCount: p.apples,
        feverActive: p.feverTimer > 0,
        canAirTrick: p.trickReady && p.yOffset > 0.35,
        speedIntensity: THREE.MathUtils.clamp(
          (p.rocketTimer > 0 || p.chiliTimer > 0 || p.feverTimer > 0
            ? 1.0
            : p.boostTimer > 0 || p.ghostTimer > 0 || p.sprinting || p.skillActiveTimer > 0 || p.draftCharge > 0.65
              ? 0.68
              : 0) + THREE.MathUtils.clamp((p.speed - 17.5) / 10, 0, 0.45),
          0,
          1,
        ),
        nearShortcutHint: this.getNearShortcutHint(p),
        activeStatuses,
      };
  }

  private emitHud(): void {
    const p1 = this.getPlayer(1);
    if (!p1) return;
    const p2 = this.playerCount === 2 ? this.getPlayer(2) : undefined;
    const startFrame = this.track.sampleAt(0);
    const totalRaceDist = Math.max(1, this.track.totalLength * this.totalLaps);
    const sortedRacers = [...this.racers].sort((a, b) => {
      if (a.finished && b.finished) return (a.finishTime ?? 999) - (b.finishTime ?? 999);
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalProgress - a.totalProgress;
    });
    const leaderProg = sortedRacers.length > 0 ? sortedRacers[0].totalProgress : 0;
    const standings: LiveStandingEntry[] = sortedRacers.map((r, idx) => ({
      rank: idx + 1,
      species: r.spec.id,
      emoji: r.spec.emoji,
      name: r.displayName || r.spec.name,
      dotColor: r.spec.dotColor,
      playerSlot: r.playerSlot,
      isRemote: Boolean(r.remotePeerId),
      progressPct: THREE.MathUtils.clamp((r.totalProgress / totalRaceDist) * 100, 0, 100),
      gapMeters: idx === 0 ? 0 : Math.max(0, Math.round(leaderProg - r.totalProgress)),
      finished: r.finished,
      finishTime: r.finishTime,
      lootEmoji: r.stolenLoot ? LOOT_METAS[r.stolenLoot].emoji : undefined,
    }));
    this.cb.onHudUpdate({
      phase: this.phase,
      playerCount: this.playerCount,
      themeId: this.themeId,
      themeName: this.track.theme.name,
      themeEmoji: this.track.theme.emoji,
      themeTag: this.track.theme.tag,
      themeDesc: this.track.theme.desc,
      lowGravity: this.track.theme.lowGravity,
      slippery: this.track.theme.slippery,
      bestTimeSec: this.cachedBestTimeSec,
      selectedSpecies: this.selectedSpecies,
      selectedHat: this.selectedHat,
      selectedTrail: this.selectedTrail,
      unlockedHats: this.getUnlockedHats(),
      unlockedTrails: this.getUnlockedTrails(),
      career: { ...this.career },
      finalLapActive: this.finalLapTriggered,
      p2Species: this.p2Species,
      totalLaps: this.totalLaps,
      countdownNum: this.phase === 'countdown' ? Math.max(0, Math.ceil(this.countdownTimer)) : 0,
      totalRacers: this.racers.length,
      raceTime: this.raceTime,
      autoRun: this.autoRun,
      camMode: this.camMode,
      graphicsQuality: this.graphicsQuality,
      fps: Math.round(1000 / Math.max(1, this.emaFrameMs)),
      activeEventLabel: this.activeEventLabel,
      bounty: this.bounty ? { ...this.bounty } : null,
      online: this.onlineClient.getSnapshot(),
      playerName: this.playerName,
      cupActive: this.cupActive,
      cupRound: this.cupRoundIdx + 1,
      cupTotalRounds: this.cupTracks.length || 3,
      cupTrophies: this.cupTrophies,
      hasGhost: this.ghostSamples.length >= 4,
      p1: this.buildHudUnit(p1, 1),
      p2: p2 ? this.buildHudUnit(p2, 2) : null,
      standings,
      minimapTrack: this.track.minimapPoints,
      minimapShortcuts: this.track.minimapShortcuts.map((sc) => ({
        kind: sc.kind,
        color: sc.color,
        affinity: getAnimalShortcutAffinity(p1.spec, sc.kind),
        points: sc.points,
      })),
      minimapBounds: this.track.minimapBounds,
      minimapStart: { x: startFrame.point.x, z: startFrame.point.z },
      minimapDots: this.racers.map((r) => ({
        x: r.pos.x,
        z: r.pos.z,
        color: r.spec.dotColor,
        playerSlot: r.playerSlot,
      })),
    });
  }
}
