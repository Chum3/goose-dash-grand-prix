import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { audio } from './audio';
import { buildCourtyardStage, type CourtyardCollider, type CourtyardStage } from './courtyard';
import {
  createGooseCharacter,
  createGuideBeacon,
  createToyPropMesh,
  createWorldTagSprite,
  type GooseCharacterRig,
  type GooseRole,
  type GuideBeaconRig,
  type ToyPropKind,
} from './gooseMeshes';
import { ParticleSystem } from './particles';

/**
 * Untitled-Goose-Game × Paparazzi Slapstick Sandbox Engine!
 * Zero clumsy mode switching:
 * - WASD: snappy squash-and-stretch cartoon sprint
 * - Left-Click / E: instant grab / steal wig or hat / pull chair / throw straight to mouse cursor / kick sprinkler
 * - Space: "嘎!!" Goose Startle Shout + Comedy Dive-Bump (startles Chef's cake flying, knocks NPCs into pool!)
 * - Right-Click / F: Instant Crash-Zoom Close-Up Meme Photo Snap with auto-baked hilarious tabloid caption!
 * - 1 / 2 / 3: Spawn Toy Chaos Gadgets (Screaming Duck / Banana Peel / Spring Boxing Glove!)
 */

export interface ChecklistTask {
  id: string;
  icon: string;
  text: string;
  hint: string;
  reward: number;
  done: boolean;
}

export interface MemePhoto {
  id: string;
  dataUrl: string;
  caption: string;
  subTags: string[];
  score: number;
  rank: 'S+' | 'S' | 'A' | 'B';
  timestamp: number;
}

export interface GooseHudState {
  started: boolean;
  holdingLabel: string | null;
  actionHint: string | null;
  directorStepTitle: string;
  directorStepBody: string;
  snapNowUrgent: boolean;
  snapTargetHint: string;
  tasks: ChecklistTask[];
  completedCount: number;
  allActsDone: boolean;
  chaosCombo: number;
  chaosComboTimer: number;
  photos: MemePhoto[];
  totalCash: number;
  flashAlpha: number;
  gadgetCooldowns: [number, number, number];
}

export interface SlapstickCallbacks {
  onHudUpdate: (hud: GooseHudState) => void;
  onToast: (msg: string) => void;
  onMemeSnapped: (photo: MemePhoto) => void;
  onDanmaku: (text: string) => void;
  onTaskCompleted: (task: ChecklistTask) => void;
}

interface ToyPropEntity {
  id: string;
  kind: ToyPropKind;
  label: string;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotY: number;
  resting: boolean;
  heldByHero: boolean;
  heldByNpcId: string | null;
  inPool: boolean;
  isOn: boolean;
  thrownByHero: boolean;
  ownerNpcId?: string;
  tagSprite?: THREE.Sprite;
}

type CastState =
  | 'IDLE_ACT'
  | 'WALK'
  | 'SIT_VIP'
  | 'CHASE_HERO'
  | 'STARTLED'
  | 'BUTT_FALL'
  | 'CREAM_BLIND'
  | 'FIRE_SPRINT'
  | 'IN_POOL'
  | 'ELECTROCUTED'
  | 'DISCO'
  | 'ARGUING'
  | 'SLIPPED';

interface CastNpc {
  id: string;
  role: Exclude<GooseRole, 'hero'>;
  name: string;
  rig: GooseCharacterRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  state: CastState;
  stateTimer: number;
  targetPos: THREE.Vector3;
  walkPhase: number;
  speechTimer: number;
  idleChatTimer: number;
  fxTimer: number;
  jumpVelY: number;
  hasHeadwear: boolean;
  hasShades: boolean;
  carryingPropId: string | null;
  arguePartnerId: string | null;
  // Persistent funny visual gag timers (stackable for huge meme scores!)
  gags: {
    bald: boolean;
    cream: number;
    afro: number;
    fire: number;
    pool: number;
    disco: number;
    boxers: number;
    arguing: number;
    airborne: number;
  };
}

const PROP_LABELS: Record<ToyPropKind, string> = {
  vip_wig: '顶流假发',
  vip_shades: '明星大墨镜',
  guard_cap: '保安大盖帽',
  chef_hat: '大厨高帽',
  vip_chair: 'VIP 高脚椅',
  cream_cake: '奶油大蛋糕',
  chili_bottle: '魔鬼变态辣酱',
  boombox: '迪斯科收音机',
  diva_phone: '名媛自拍手机',
  banana_peel: '滑溜香蕉皮',
  pizza_box: '热腾腾披萨盒',
  rubber_duck: '尖叫玩具鸭',
  beach_ball: '沙滩大彩球',
  champagne_vase: '青花瓷花瓶',
};

function makeInitialTasks(): ChecklistTask[] {
  return [
    {
      id: 'wig_pool',
      icon: '🦱',
      text: '扯飞顶流假发并扔进泳池',
      hint: '靠近红毯顶流按左键/E扯假发，再朝泳池左键扔进去！',
      reward: 350,
      done: false,
    },
    {
      id: 'chair_pull',
      icon: '🪑',
      text: '拔走顶流椅子看他摔露爱心裤衩',
      hint: '把VIP圆桌旁红椅子抱走，等顶流回来一屁股坐空！',
      reward: 350,
      done: false,
    },
    {
      id: 'cake_splat',
      icon: '🍰',
      text: '让奶油蛋糕精准糊在谁脸上',
      hint: '趁大厨端蛋糕时按 Space「嘎!!」吓飞蛋糕，或亲手拿蛋糕左键砸脸！',
      reward: 350,
      done: false,
    },
    {
      id: 'electric_afro',
      icon: '⚡',
      text: '洒水器+收音机丢水洼电出爆炸头',
      hint: '按 E 踢开西侧草坪洒水器，再把收音机丢进蓝水洼电翻路人！',
      reward: 450,
      done: false,
    },
    {
      id: 'chili_pool',
      icon: '🔥',
      text: '变态辣酱让目标喷火扎进泳池',
      hint: '拿起桌上红辣酱瓶，左键砸人或砸VIP餐桌，看他喷火跳水！',
      reward: 400,
      done: false,
    },
    {
      id: 'frame_argue',
      icon: '🤬',
      text: '嫁祸甩锅！看顶流和保安当场吵架',
      hint: '把偷来的顶流假发直接扔到保安脚边，看顶流指着保安破口大骂！',
      reward: 450,
      done: false,
    },
  ];
}

export class SlapstickEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private envRT: THREE.WebGLRenderTarget;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private stage: CourtyardStage;
  private particles: ParticleSystem;
  private callbacks: SlapstickCallbacks;

  // Playable Goose-Style Paparazzi Hero
  private heroRig: GooseCharacterRig;
  private heroPos = new THREE.Vector3(-0.6, 0, -0.6);
  private heroVel = new THREE.Vector3();
  private heroYaw = 0.6;
  private heroWalkPhase = 0;
  private heroBonkTimer = 0;
  private stealGraceTimer = 0;
  private heroLungeTimer = 0;
  private heroLungeDir = new THREE.Vector3(0, 0, 1);
  private shoutAnimTimer = 0;
  private heldProp: ToyPropEntity | null = null;
  private dustTimer = 0;

  // Living 5-Character Courtyard Cast & Interactive Physical Toys
  private cast: CastNpc[] = [];
  private props: ToyPropEntity[] = [];
  private vipFoodSpiked = false;
  private discoTimer = 0;
  private chefBakeTimer = 5.0;

  // Crisp 3D Hover/Target Photo Focus Ring + Giant Bouncing Director Guide Arrow & Ground Trail!
  private photoFocusRing: THREE.Mesh;
  private guideBeacon: GuideBeaconRig;
  private trailDots: THREE.Mesh[] = [];
  private worldTags: THREE.Sprite[] = [];
  private sprinklerTag!: THREE.Sprite;
  private snapUrgentTimer = 0;
  private directorTitle = '';
  private directorBody = '';
  private hoveredNpc: CastNpc | null = null;
  private mouseClientX = 0;
  private mouseClientY = 0;
  private raycaster = new THREE.Raycaster();

  // Camera State (Silky Courtyard Diorama + Instant Crash-Zoom Meme Snap!)
  private camZoom = 15.8;
  private camOrbit = 0;
  private camCurPos = new THREE.Vector3(0, 12.8, 13.5);
  private camCurLook = new THREE.Vector3(0, 0.7, -0.4);
  private crashZoomTimer = 0;
  private crashZoomPos = new THREE.Vector3();
  private crashZoomLook = new THREE.Vector3();
  private flashLight: THREE.PointLight;
  private flashAlpha = 0;
  private freezeTimer = 0;
  private shakeStrength = 0;

  // Game Progress & Toy Gadget Cooldowns
  private started = false;
  private tasks: ChecklistTask[] = makeInitialTasks();
  private photos: MemePhoto[] = [];
  private totalCash = 500;
  private chaosCombo = 0;
  private chaosComboTimer = 0;
  private gadgetCooldowns: [number, number, number] = [0, 0, 0];

  private keys = new Set<string>();
  private animId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudTimer = 0;

  constructor(container: HTMLElement, initialCash: number, callbacks: SlapstickCallbacks) {
    this.container = container;
    this.totalCash = initialCash;
    this.callbacks = callbacks;

    const w = container.clientWidth || window.innerWidth;
    const h = Math.max(1, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.24;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.15, 160);
    this.flashLight = new THREE.PointLight(0xffffff, 0, 18, 1.2);
    this.scene.add(this.flashLight);

    this.particles = new ParticleSystem(this.scene, false);
    this.stage = buildCourtyardStage(this.scene);

    // Golden ground focus ring indicating who Right-Click Meme-Snap will zoom onto!
    this.photoFocusRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.78, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.photoFocusRing.rotation.x = -Math.PI / 2;
    this.photoFocusRing.position.y = 0.05;
    this.scene.add(this.photoFocusRing);

    // Giant Bouncing 3D Golden Guide Beacon Arrow + Glowing Breadcrumb Dots!
    this.guideBeacon = createGuideBeacon();
    this.guideBeacon.group.visible = false;
    this.scene.add(this.guideBeacon.group);

    const dotGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    for (let i = 0; i < 8; i++) {
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.visible = false;
      this.trailDots.push(dot);
      this.scene.add(dot);
    }

    // Crisp floating label right above the Lawn Sprinkler!
    this.sprinklerTag = createWorldTagSprite('💦 洒水器', 'rgba(2, 132, 199, 0.9)', '#ffffff');
    this.sprinklerTag.position.set(this.stage.sprinklerPos.x, 1.15, this.stage.sprinklerPos.z);
    this.scene.add(this.sprinklerTag);
    this.worldTags.push(this.sprinklerTag);

    this.heroRig = createGooseCharacter('hero');
    this.heroRig.root.position.copy(this.heroPos);
    this.heroRig.root.rotation.y = this.heroYaw;
    this.scene.add(this.heroRig.root);

    this.spawnCastAndToys();
    this.bindEvents();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  startPlaying(): void {
    audio.unlock();
    this.started = true;
    audio.playEscapeSuccess();
    this.heroRig.setSpeech('准备开闹!! 嘎!', '#fde047');
    window.setTimeout(() => this.heroRig.setSpeech(''), 2000);
    this.pushHud();
  }

  resetCourtyard(): void {
    // Cleanly reset cast & toys for a fresh comedy round while keeping cash & photos!
    for (const c of this.cast) this.scene.remove(c.rig.root);
    for (const p of this.props) this.scene.remove(p.mesh);
    this.cast = [];
    this.props = [];
    this.heldProp = null;
    this.vipFoodSpiked = false;
    this.discoTimer = 0;
    this.stage.discoBall.visible = false;
    this.heroPos.set(-0.6, 0, -0.6);
    this.heroVel.set(0, 0, 0);
    this.tasks = makeInitialTasks();
    this.spawnCastAndToys();
    this.callbacks.onToast('🔄 808 庭院派对已重置！再来一场爆笑捣蛋！');
    this.pushHud();
  }

  getPhotos(): MemePhoto[] {
    return this.photos;
  }

  getTasks(): ChecklistTask[] {
    return this.tasks;
  }

  getTotalCash(): number {
    return this.totalCash;
  }

  useToyGadget(slot: 0 | 1 | 2): void {
    if (!this.started) return;
    if (this.gadgetCooldowns[slot] > 0) {
      this.callbacks.onToast(`⏳ 玩具冷却中 (${this.gadgetCooldowns[slot].toFixed(1)}s)`);
      return;
    }
    audio.unlock();
    const dropPos = new THREE.Vector3(
      this.heroPos.x + Math.sin(this.heroYaw) * 1.1,
      0.4,
      this.heroPos.z + Math.cos(this.heroYaw) * 1.1,
    );

    if (slot === 0) {
      // 1: Screaming Rubber Duck — lures EVERY nearby NPC over right away!
      this.gadgetCooldowns[0] = 6.0;
      const duck = this.addProp(`duck_${Date.now()}`, 'rubber_duck', dropPos);
      duck.vel.set(Math.sin(this.heroYaw) * 5.2, 3.2, Math.cos(this.heroYaw) * 5.2);
      audio.playDuckSqueak();
      this.particles.spawnComicCallout(dropPos, '🦆 嘎嘎嘎!!', '#fde047', '#0f172a');
      for (const npc of this.cast) {
        if (npc.state === 'IDLE_ACT' || npc.state === 'WALK') {
          npc.state = 'WALK';
          npc.targetPos.copy(dropPos);
          this.npcSpeak(npc, '哪来的尖叫鸭?!', 2.4);
        }
      }
      this.callbacks.onToast('🦆 扔出尖叫鸭！周围所有人好奇围过来了！');
    } else if (slot === 1) {
      // 2: Instant Slippery Banana Peel right behind/in front of you!
      this.gadgetCooldowns[1] = 4.0;
      this.addProp(`banana_${Date.now()}`, 'banana_peel', new THREE.Vector3(dropPos.x, 0.03, dropPos.z));
      audio.playPickup();
      this.particles.spawnComicCallout(dropPos, '🍌 香蕉皮已埋伏!', '#facc15', '#0f172a');
      this.callbacks.onToast('🍌 地上铺好超滑香蕉皮！引路人踩上去起飞吧！');
    } else if (slot === 2) {
      // 3: Mega Spring Punch / Shockwave! Sends ALL nearby props & NPCs flying comically!
      this.gadgetCooldowns[2] = 7.5;
      audio.playSpringBoing();
      this.shakeStrength = Math.max(this.shakeStrength, 0.35);
      this.particles.emitBurst(this.heroPos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'confetti', 24);
      this.particles.spawnComicCallout(this.heroPos, '🥊 弹簧大乱斗!!', '#f43f5e', '#ffffff');
      for (const npc of this.cast) {
        const d = Math.hypot(npc.pos.x - this.heroPos.x, npc.pos.z - this.heroPos.z);
        if (d < 4.5) {
          const ang = Math.atan2(npc.pos.x - this.heroPos.x, npc.pos.z - this.heroPos.z);
          this.launchNpcAirborne(npc, Math.sin(ang) * 6.8, Math.cos(ang) * 6.8, '🥊 弹簧弹飞!!');
        }
      }
      this.callbacks.onToast('🥊 弹簧拳击冲击波！周围的人全部喜剧起飞！');
    }
    this.pushHud();
  }

  dispose(): void {
    cancelAnimationFrame(this.animId);
    this.unbindEvents();
    this.envRT.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  // ==================== CAST & TOYS SETUP ====================
  private addProp(
    id: string,
    kind: ToyPropKind,
    pos: THREE.Vector3,
    ownerNpcId?: string,
    tagLabel?: string,
  ): ToyPropEntity {
    const mesh = createToyPropMesh(kind);
    mesh.position.copy(pos);
    this.scene.add(mesh);

    let tagSprite: THREE.Sprite | undefined;
    if (tagLabel) {
      tagSprite = createWorldTagSprite(tagLabel, 'rgba(30, 27, 75, 0.88)', '#fef08a');
      tagSprite.position.set(0, 1.05, 0);
      mesh.add(tagSprite);
      this.worldTags.push(tagSprite);
    }

    const p: ToyPropEntity = {
      id,
      kind,
      label: PROP_LABELS[kind],
      mesh,
      pos: pos.clone(),
      vel: new THREE.Vector3(),
      rotY: 0,
      resting: true,
      heldByHero: false,
      heldByNpcId: null,
      inPool: false,
      isOn: false,
      thrownByHero: false,
      ownerNpcId,
      tagSprite,
    };
    this.props.push(p);
    return p;
  }

  private spawnCastAndToys(): void {
    this.worldTags = [this.sprinklerTag];
    const mkNpc = (
      id: string,
      role: Exclude<GooseRole, 'hero'>,
      name: string,
      x: number,
      z: number,
      yaw: number,
    ): CastNpc => {
      const rig = createGooseCharacter(role);
      rig.root.position.set(x, 0, z);
      rig.root.rotation.y = yaw;
      const nameTag = createWorldTagSprite(name, 'rgba(15, 23, 42, 0.82)', '#ffffff');
      nameTag.position.set(0, 2.08, 0);
      nameTag.scale.set(1.25, 0.34, 1);
      rig.root.add(nameTag);
      this.worldTags.push(nameTag);
      this.scene.add(rig.root);
      const npc: CastNpc = {
        id,
        role,
        name,
        rig,
        pos: new THREE.Vector3(x, 0, z),
        vel: new THREE.Vector3(),
        yaw,
        state: 'IDLE_ACT',
        stateTimer: 2.5 + Math.random() * 2,
        targetPos: new THREE.Vector3(x, 0, z),
        walkPhase: Math.random() * 6,
        speechTimer: 0,
        idleChatTimer: 1.5 + Math.random() * 3.5,
        fxTimer: 0,
        jumpVelY: 0,
        hasHeadwear: true,
        hasShades: role === 'vip',
        carryingPropId: null,
        arguePartnerId: null,
        gags: {
          bald: false,
          cream: 0,
          afro: 0,
          fire: 0,
          pool: 0,
          disco: 0,
          boxers: 0,
          arguing: 0,
          airborne: 0,
        },
      };
      this.cast.push(npc);
      return npc;
    };

    // ALL 5 HILARIOUS CHARACTERS VISIBLE RIGHT ON FRAME 1!
    mkNpc('vip', 'vip', '陆顶流', 6.2, -3.9, 0.8);
    mkNpc('diva', 'diva', '苏名媛', 4.6, 2.2, -1.8);
    mkNpc('guard', 'guard', '保安老王', -4.8, -0.4, 1.3);
    const chef = mkNpc('chef', 'chef', '托尼大厨', -4.6, -3.1, 1.5);
    mkNpc('delivery', 'delivery', '外卖阿强', -1.8, -2.2, 0.3);

    // Interactive Pullable VIP Chair right at VIP Dining Table!
    this.addProp('vip_chair', 'vip_chair', this.stage.vipSitAnchor.clone(), undefined, '🪑 红椅子');
    // Cream Cake carried right away by the clumsy Chef!
    const chefCake = this.addProp('chef_cake_0', 'cream_cake', chef.pos.clone());
    chefCake.heldByNpcId = chef.id;
    chef.carryingPropId = chefCake.id;
    chef.rig.carrySocket.add(chefCake.mesh);
    chefCake.mesh.position.set(0, 0, 0);

    // Buffet Toys proudly visible ON TOP OF the red buffet table (resting = true so they NEVER fall through!)
    this.addProp('cake_table', 'cream_cake', new THREE.Vector3(-2.3, 0.92, -4.5), undefined, '🍰 奶油蛋糕');
    this.addProp('chili_1', 'chili_bottle', new THREE.Vector3(-4.1, 0.92, -4.5), undefined, '🌶️ 变态辣酱');
    this.addProp('boombox', 'boombox', new THREE.Vector3(-3.2, 0.92, -4.5), undefined, '📻 收音机');
    this.addProp('banana_init', 'banana_peel', new THREE.Vector3(1.5, 0.03, -1.4));
    this.addProp('beach_ball', 'beach_ball', new THREE.Vector3(1.8, 0.03, 0.8));
    this.addProp('vase_1', 'champagne_vase', new THREE.Vector3(3.6, 0.03, -5.6));
    this.addProp('pizza_1', 'pizza_box', new THREE.Vector3(-1.4, 0.03, -2.8));
  }

  private npcSpeak(npc: CastNpc, text: string, dur = 2.6, bg = '#fffbeb'): void {
    npc.rig.setSpeech(text, bg);
    npc.speechTimer = dur;
  }

  private completeTask(id: string): void {
    const task = this.tasks.find((t) => t.id === id && !t.done);
    if (!task) return;
    task.done = true;
    this.totalCash += task.reward;
    this.snapUrgentTimer = 4.5;
    audio.playEscapeSuccess();
    this.particles.emitBurst(this.heroPos.clone().add(new THREE.Vector3(0, 1.8, 0)), 'confetti', 28);
    this.particles.spawnComicCallout(this.heroPos, `✅ ${task.icon} +¥${task.reward}!`, '#4ade80', '#0f172a');
    this.callbacks.onTaskCompleted(task);
    this.callbacks.onDanmaku(`✅ 捣蛋达成！【${task.text}】赏金 +¥${task.reward}！右键秒拍留念！`);
    this.pushHud();
  }

  private bumpCombo(danmaku?: string): void {
    this.chaosCombo++;
    this.chaosComboTimer = 11.0;
    audio.playComboChime(this.chaosCombo);
    if (danmaku) this.callbacks.onDanmaku(danmaku);
  }

  // ==================== DIRECT GOOSE ACTIONS ====================
  /**
   * LEFT-CLICK or E: Effortless Goose-style Grab / Steal Wig / Pull Chair / Kick Sprinkler / Toss to Cursor!
   */
  private handlePrimaryAction(useMouseAim: boolean): void {
    if (!this.started || this.heroBonkTimer > 0) return;
    audio.unlock();

    // 1. If holding an item -> INSTANTLY THROW IT TOWARD MOUSE CURSOR (or forward)!
    if (this.heldProp) {
      this.throwHeldProp(useMouseAim);
      return;
    }

    // 2. Check stealing directly off an NPC (Wig / Shades / Guard Cap / Chef Hat / Diva Phone)!
    let bestNpc: CastNpc | null = null;
    let bestNpcD = 2.0;
    for (const npc of this.cast) {
      if (npc.state === 'IN_POOL') continue;
      const d = Math.hypot(npc.pos.x - this.heroPos.x, npc.pos.z - this.heroPos.z);
      if (d < bestNpcD) {
        bestNpcD = d;
        bestNpc = npc;
      }
    }
    if (bestNpc) {
      if (bestNpc.role === 'vip' && bestNpc.hasHeadwear) {
        this.stealHeadwearFromNpc(bestNpc, 'vip_wig');
        return;
      }
      if (bestNpc.role === 'vip' && bestNpc.hasShades) {
        bestNpc.hasShades = false;
        bestNpc.rig.shadesGroup.visible = false;
        const shades = this.addProp(`shades_${Date.now()}`, 'vip_shades', bestNpc.pos.clone(), bestNpc.id);
        this.pickUpProp(shades);
        this.npcSpeak(bestNpc, '哎！我墨镜呢?!', 2.6, '#fde047');
        this.callbacks.onToast('🕶️ 一把扯掉了陆顶流的明星大墨镜！快扔进泳池！');
        return;
      }
      if (bestNpc.role === 'guard' && bestNpc.hasHeadwear) {
        this.stealHeadwearFromNpc(bestNpc, 'guard_cap');
        return;
      }
      if (bestNpc.role === 'chef' && bestNpc.hasHeadwear) {
        this.stealHeadwearFromNpc(bestNpc, 'chef_hat');
        return;
      }
    }

    // 3. Check kicking on the Lawn Sprinkler!
    if (Math.hypot(this.stage.sprinklerPos.x - this.heroPos.x, this.stage.sprinklerPos.z - this.heroPos.z) < 1.85) {
      const nextOn = !this.stage.sprinklerActive;
      this.stage.setSprinklerActive(nextOn);
      audio.playPoolSplash();
      this.particles.emitBurst(this.stage.sprinklerPos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'splash', 16);
      this.particles.spawnComicCallout(
        this.stage.sprinklerPos,
        nextOn ? '💦 洒水器全开!' : '关闭洒水器',
        '#38bdf8',
        '#0f172a',
      );
      this.callbacks.onToast(
        nextOn ? '💦 洒水器喷出大水洼！（快把「迪斯科收音机」丢进水洼电出爆炸头！）' : '💧 关掉了洒水器。',
      );
      return;
    }

    // 4. Check grabbing the nearest Toy Prop (Chair, Cake, Chili, Boombox, Dropped Wig, etc.)!
    let bestProp: ToyPropEntity | null = null;
    let bestPropD = 2.1;
    for (const p of this.props) {
      if (p.heldByHero || p.heldByNpcId) continue;
      const d = Math.hypot(p.pos.x - this.heroPos.x, p.pos.z - this.heroPos.z);
      if (d < bestPropD) {
        bestPropD = d;
        bestProp = p;
      }
    }
    if (bestProp) {
      // SPECIAL GAG: Pulling the VIP Chair right out from under a sitting VIP!!
      if (bestProp.kind === 'vip_chair') {
        const vip = this.cast.find((n) => n.role === 'vip');
        if (vip && (vip.state === 'SIT_VIP' || Math.hypot(vip.pos.x - bestProp.pos.x, vip.pos.z - bestProp.pos.z) < 1.35)) {
          this.triggerVipButtFall(vip);
        } else if (vip && (vip.state === 'IDLE_ACT' || vip.state === 'WALK')) {
          // Immediately coax VIP to come sit down at the missing chair so the joke pays off in 2 seconds!
          vip.state = 'WALK';
          vip.targetPos.copy(this.stage.vipSitAnchor);
          vip.stateTimer = 7.0;
          this.npcSpeak(vip, '站累了，回圆桌坐一下~', 2.4);
        }
      }
      this.pickUpProp(bestProp);
      return;
    }

    // Fallback: cheeky little goose hop & honk!
    this.triggerGooseShoutLunge();
  }

  private stealHeadwearFromNpc(npc: CastNpc, kind: 'vip_wig' | 'guard_cap' | 'chef_hat'): void {
    npc.hasHeadwear = false;
    npc.rig.headWearGroup.visible = false;
    if (npc.role === 'vip') {
      npc.rig.baldStrand.visible = true;
      npc.gags.bald = true;
    }
    const item = this.addProp(`${kind}_${Date.now()}`, kind, npc.pos.clone(), npc.id);
    this.pickUpProp(item);

    audio.playSpringBoing();
    audio.playVoiceChirp('gasp');
    this.particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 'slip_stars', 12);
    this.particles.spawnComicCallout(
      npc.pos,
      kind === 'vip_wig' ? '🦱 秃了!! 假发飞了!!' : '🎩 帽子被抢了!!',
      '#fde047',
      '#0f172a',
    );
    this.npcSpeak(
      npc,
      kind === 'vip_wig' ? '啊!! 我的假发!! 别拍我光头!!' : '站住!! 把我帽子还来!!',
      3.5,
      '#ef4444',
    );
    // Victim jumps sky-high in comical shock FIRST (1.4s) + 2.6s grace so they NEVER insta-reclaim!
    this.stealGraceTimer = 2.6;
    npc.state = 'STARTLED';
    npc.stateTimer = 1.4;
    npc.jumpVelY = 6.5;
    const awayAng = Math.atan2(npc.pos.x - this.heroPos.x, npc.pos.z - this.heroPos.z);
    npc.vel.set(Math.sin(awayAng) * 2.2, 0, Math.cos(awayAng) * 2.2);
    npc.rig.squashGroup.scale.set(0.75, 1.38, 0.75);
    this.bumpCombo(
      kind === 'vip_wig'
        ? '哈哈哈哈哈陆顶流的假发被扯下来了！！反光锃亮的光头！！'
        : `${npc.name}的帽子被顺走了哈哈哈`,
    );
    this.callbacks.onToast(
      kind === 'vip_wig'
        ? '🦱 偷走陆顶流的假发啦！（左键朝「泳池」扔进去，或扔给「保安」嫁祸让他俩吵架！）'
        : `🎩 偷走了${npc.name}的帽子！左键朝鼠标方向乱扔捣蛋！`,
    );
  }

  private pickUpProp(prop: ToyPropEntity): void {
    this.heldProp = prop;
    prop.heldByHero = true;
    prop.resting = false;
    prop.inPool = false;
    prop.vel.set(0, 0, 0);
    if (prop.tagSprite) prop.tagSprite.visible = false;
    this.heroRig.carrySocket.add(prop.mesh);
    prop.mesh.position.set(0, 0, 0);
    prop.mesh.rotation.set(0, 0, 0);
    audio.playPickup();
    this.heroRig.squashGroup.scale.set(1.2, 0.82, 1.2);
    this.callbacks.onToast(`✋ 拿到了【${prop.label}】！跟着金色大箭头方向点「左键 / E」直接甩出去！`);
    this.pushHud();
  }

  private throwHeldProp(useMouseAim: boolean): void {
    const prop = this.heldProp;
    if (!prop) return;
    this.heldProp = null;
    prop.heldByHero = false;
    prop.resting = false;
    prop.thrownByHero = true;
    if (prop.tagSprite) prop.tagSprite.visible = true;

    // Detach back to world scene cleanly
    this.scene.add(prop.mesh);
    const startPos = new THREE.Vector3(this.heroPos.x, 1.15, this.heroPos.z);
    prop.pos.copy(startPos);
    prop.mesh.position.copy(startPos);

    // Aim toward mouse cursor (or hero forward) WITH gentle Smart Magnetic Comedy Aim-Assist!
    let targetX = this.heroPos.x + Math.sin(this.heroYaw) * 5.2;
    let targetZ = this.heroPos.z + Math.cos(this.heroYaw) * 5.2;

    if (useMouseAim) {
      const hit = this.screenToGround(this.mouseClientX, this.mouseClientY);
      if (hit) {
        const dx = hit.x - this.heroPos.x;
        const dz = hit.z - this.heroPos.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.35) {
          const clamped = Math.max(2.0, Math.min(9.8, d));
          targetX = this.heroPos.x + (dx / d) * clamped;
          targetZ = this.heroPos.z + (dz / d) * clamped;
        }
      }
    }

    // Magnetic Snap Assist onto obvious comedy targets within 3.0m so pranks NEVER miss frustratingly!
    if (prop.kind === 'cream_cake' || prop.kind === 'chili_bottle') {
      let closestNpc: CastNpc | null = null;
      let bestD = 3.2;
      for (const npc of this.cast) {
        if (npc.state === 'IN_POOL') continue;
        const d = Math.hypot(npc.pos.x - targetX, npc.pos.z - targetZ);
        if (d < bestD) {
          bestD = d;
          closestNpc = npc;
        }
      }
      if (closestNpc) {
        targetX = closestNpc.pos.x;
        targetZ = closestNpc.pos.z;
      }
    } else if (prop.kind === 'boombox' && this.stage.sprinklerActive) {
      if (Math.hypot(this.stage.sprinklerPos.x - targetX, this.stage.sprinklerPos.z - targetZ) < 3.6) {
        targetX = this.stage.sprinklerPos.x;
        targetZ = this.stage.sprinklerPos.z;
      }
    } else if (prop.kind === 'vip_wig') {
      const guard = this.cast.find((n) => n.role === 'guard');
      if (guard && Math.hypot(guard.pos.x - targetX, guard.pos.z - targetZ) < 2.8) {
        targetX = guard.pos.x;
        targetZ = guard.pos.z;
      } else if (Math.hypot(this.stage.poolCenter.x - targetX, this.stage.poolCenter.z - targetZ) < 3.6) {
        targetX = this.stage.poolCenter.x;
        targetZ = this.stage.poolCenter.z;
      }
    }

    const dx = targetX - startPos.x;
    const dz = targetZ - startPos.z;
    this.heroYaw = Math.atan2(dx, dz);
    this.heroRig.root.rotation.y = this.heroYaw;

    const flightTime = 0.56;
    const g = 18.0;
    prop.vel.set(
      dx / flightTime,
      (0.1 - startPos.y + 0.5 * g * flightTime * flightTime) / flightTime,
      dz / flightTime,
    );

    if (prop.kind === 'boombox') {
      prop.isOn = true;
      this.activateBoomboxDisco(new THREE.Vector3(targetX, 0, targetZ));
    }

    this.heroRig.squashGroup.scale.set(0.84, 1.24, 0.84);
    audio.playKnock();
    this.pushHud();
  }

  /**
   * SPACE: Signature Goose Startle Shout ("嘎!!") + Comedy Dive-Bump!
   */
  private triggerGooseShoutLunge(): void {
    if (!this.started || this.heroBonkTimer > 0) return;
    audio.unlock();
    this.shoutAnimTimer = 0.45;
    this.heroLungeTimer = 0.22;
    this.heroLungeDir.set(Math.sin(this.heroYaw), 0, Math.cos(this.heroYaw));
    this.heroRig.squashGroup.scale.set(0.76, 1.38, 0.76);
    audio.playDuckSqueak();
    this.particles.spawnComicCallout(this.heroPos, '📣 嘎!! 看镜头!!', '#fde047', '#0f172a');

    // Startle EVERY NPC within 3.6m!
    for (const npc of this.cast) {
      if (npc.state === 'IN_POOL') continue;
      const d = Math.hypot(npc.pos.x - this.heroPos.x, npc.pos.z - this.heroPos.z);
      if (d < 3.65) {
        const pushAng = Math.atan2(npc.pos.x - this.heroPos.x, npc.pos.z - this.heroPos.z);

        // 1. Startling the Chef launches his Cream Cake straight onto the nearest other person (usually the VIP!)
        if (npc.role === 'chef' && npc.carryingPropId) {
          const cake = this.props.find((p) => p.id === npc.carryingPropId);
          if (cake) {
            npc.carryingPropId = null;
            cake.heldByNpcId = null;
            cake.resting = false;
            cake.thrownByHero = true;
            this.scene.add(cake.mesh);
            cake.pos.set(npc.pos.x, 1.4, npc.pos.z);
            cake.mesh.position.copy(cake.pos);

            // Auto-aim flying cake toward VIP or nearest other NPC for guaranteed slapstick laughs!!
            const victim =
              this.cast.find((o) => o.role === 'vip' && o.state !== 'IN_POOL') ??
              this.cast.find((o) => o.id !== npc.id && o.state !== 'IN_POOL');
            if (victim) {
              const dx = victim.pos.x - cake.pos.x;
              const dz = victim.pos.z - cake.pos.z;
              const t = 0.55;
              cake.vel.set(dx / t, (1.4 - cake.pos.y + 0.5 * 18 * t * t) / t, dz / t);
            } else {
              cake.vel.set(Math.sin(npc.yaw) * 6, 6, Math.cos(npc.yaw) * 6);
            }
            this.npcSpeak(npc, '哎呀！！我蛋糕飞了！！', 2.8, '#fde047');
            this.callbacks.onToast('🎂 吓坏大厨！奶油蛋糕呈完美抛物线飞出去了！！');
          }
        }

        // 2. Startling Diva pops her pink Selfie Phone right out of her hands!
        if (npc.role === 'diva' && !this.props.some((p) => p.kind === 'diva_phone')) {
          const phone = this.addProp(`phone_${Date.now()}`, 'diva_phone', new THREE.Vector3(npc.pos.x, 1.4, npc.pos.z));
          phone.vel.set(-npc.pos.x * 0.9, 5.2, (this.stage.poolCenter.z - npc.pos.z) * 1.1);
          this.npcSpeak(npc, '呀！！我手机飞进泳池了！！', 2.8, '#f472b6');
        }

        // 3. Standing near the Swimming Pool? Splash straight in!!
        if (this.isNearPoolEdge(npc.pos)) {
          this.splashNpcIntoPool(npc);
          continue;
        }

        // Otherwise comical 1.2m startled hop!
        npc.state = 'STARTLED';
        npc.stateTimer = 1.05;
        npc.jumpVelY = 6.2;
        npc.vel.set(Math.sin(pushAng) * 2.4, 0, Math.cos(pushAng) * 2.4);
        npc.rig.squashGroup.scale.set(0.75, 1.38, 0.75);
        this.npcSpeak(npc, '妈呀吓我一跳!!', 2.0, '#fef08a');
        audio.playVoiceChirp('gasp');
      }
    }

    // Kick any loose Toy Props flying!
    for (const p of this.props) {
      if (p.heldByHero || p.heldByNpcId) continue;
      const d = Math.hypot(p.pos.x - this.heroPos.x, p.pos.z - this.heroPos.z);
      if (d < 2.2) {
        const ang = Math.atan2(p.pos.x - this.heroPos.x, p.pos.z - this.heroPos.z);
        p.resting = false;
        p.vel.set(Math.sin(ang) * 7.5, 4.2, Math.cos(ang) * 7.5);
        p.thrownByHero = true;
        audio.playBonk();
      }
    }
  }

  // ==================== INSTANT CRASH-ZOOM ONE-CLICK MEME PHOTO SNAP!! ====================
  /**
   * RIGHT-CLICK or F: Zero clunky 1st-person aiming!
   * Automatically crash-zooms straight onto the funniest/hovered NPC's face,
   * snaps a crisp real close-up JPG with an auto-baked hilarious meme caption banner!
   */
  snapInstantMemePhoto(): void {
    if (!this.started) return;
    audio.unlock();

    const subject = this.pickBestPhotoSubject();
    if (!subject) return;

    // Elevated crisp portrait Crash-Zoom angle (looks down cleanly over tables/chairs so faces are NEVER blocked!)
    const facePos = new THREE.Vector3(subject.pos.x, subject.pos.y + 1.32, subject.pos.z);
    const camAngle =
      subject.state === 'IN_POOL' || subject.state === 'ARGUING'
        ? Math.atan2(this.camCurPos.x - subject.pos.x, this.camCurPos.z - subject.pos.z)
        : subject.yaw + 0.18;
    const zoomDist = 2.95;
    const snapCamPos = new THREE.Vector3(
      subject.pos.x + Math.sin(camAngle) * zoomDist,
      subject.pos.y + 2.68,
      subject.pos.z + Math.cos(camAngle) * zoomDist,
    );

    const prevPos = this.camera.position.clone();
    const prevQuat = this.camera.quaternion.clone();
    const prevFov = this.camera.fov;
    const prevRingVis = this.photoFocusRing.visible;
    const prevBeaconVis = this.guideBeacon.group.visible;
    const prevHeroVis = this.heroRig.root.visible;
    const prevTagVis = this.worldTags.map((t) => t.visible);

    this.photoFocusRing.visible = false;
    this.guideBeacon.group.visible = false;
    this.heroRig.root.visible = false;
    this.trailDots.forEach((d) => (d.visible = false));
    this.worldTags.forEach((t) => (t.visible = false));
    this.snapUrgentTimer = 0;

    this.camera.fov = 38;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(snapCamPos);
    this.camera.lookAt(facePos);
    this.flashLight.position.copy(snapCamPos);
    this.flashLight.intensity = 4.2;

    this.renderer.render(this.scene, this.camera);
    const { caption, subTags, score, rank } = this.scoreMemeSubject(subject);
    const bakedDataUrl = this.bakeMemeCaptionOntoCanvas(this.renderer.domElement, caption, rank, score);

    // Restore camera & helpers cleanly!
    this.flashLight.intensity = 0;
    this.photoFocusRing.visible = prevRingVis;
    this.guideBeacon.group.visible = prevBeaconVis;
    this.heroRig.root.visible = prevHeroVis;
    this.worldTags.forEach((t, i) => (t.visible = prevTagVis[i]));
    this.camera.position.copy(prevPos);
    this.camera.quaternion.copy(prevQuat);
    this.camera.fov = prevFov;
    this.camera.updateProjectionMatrix();

    this.crashZoomPos.copy(snapCamPos);
    this.crashZoomLook.copy(facePos);
    this.crashZoomTimer = 0.28;
    this.freezeTimer = 0.1;
    this.flashAlpha = 0.85;
    this.shakeStrength = 0.2;
    audio.playShutter(false, score >= 650);

    const photo: MemePhoto = {
      id: `meme_${Date.now()}`,
      dataUrl: bakedDataUrl,
      caption,
      subTags,
      score,
      rank,
      timestamp: Date.now(),
    };
    this.photos.unshift(photo);
    if (this.photos.length > 12) this.photos.pop();
    const earned = Math.round(score * 0.45);
    this.totalCash += earned;

    this.callbacks.onMemeSnapped(photo);
    this.callbacks.onToast(`📸 抓拍成功【${rank} · ${score}分】+¥${earned}！${caption}`);
    this.callbacks.onDanmaku(`📸 新表情包出炉：「${caption}」(${rank} 级神图!)`);
    this.pushHud();
  }

  private bakeMemeCaptionOntoCanvas(
    source: HTMLCanvasElement,
    caption: string,
    rank: MemePhoto['rank'],
    score: number,
  ): string {
    const out = document.createElement('canvas');
    const w = 640;
    const h = 440;
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d')!;

    // Center-crop source canvas onto 640x440 glossy magazine frame
    const srcAspect = source.width / Math.max(1, source.height);
    const dstAspect = w / h;
    let sx = 0;
    let sy = 0;
    let sw = source.width;
    let sh = source.height;
    if (srcAspect > dstAspect) {
      sw = source.height * dstAspect;
      sx = (source.width - sw) * 0.5;
    } else {
      sh = source.width / dstAspect;
      sy = (source.height - sh) * 0.5;
    }
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, w, h);

    // Subtle crisp magazine bottom gradient bar + huge funny yellow/white meme subtitle!
    const grad = ctx.createLinearGradient(0, h - 105, 0, h);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0)');
    grad.addColorStop(0.45, 'rgba(15, 23, 42, 0.78)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.94)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h - 105, w, 105);

    // Tabloid top-left corner stamp
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(14, 14, 152, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('● 808 独家抓拍', 24, 37);

    // Rank badge top-right
    ctx.fillStyle = rank === 'S+' ? '#f59e0b' : rank === 'S' ? '#ec4899' : '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(w - 118, 14, 104, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${rank} · ${score}`, w - 66, 39);

    // Huge meme headline caption at bottom!
    ctx.font = '900 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText(caption, w / 2, h - 26);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(caption, w / 2, h - 26);

    return out.toDataURL('image/jpeg', 0.78);
  }

  private scoreMemeSubject(npc: CastNpc): {
    caption: string;
    subTags: string[];
    score: number;
    rank: MemePhoto['rank'];
  } {
    let score = 220;
    const subTags: string[] = [];
    const g = npc.gags;

    if (g.afro > 0) {
      score += 360;
      subTags.push('⚡焦黑爆炸头');
    }
    if (g.pool > 0 || npc.state === 'IN_POOL') {
      score += 320;
      subTags.push('🏊落水套鸭圈');
    }
    if (g.cream > 0) {
      score += 260;
      subTags.push('🍰满脸奶油');
    }
    if (g.fire > 0 || npc.state === 'FIRE_SPRINT') {
      score += 300;
      subTags.push('🔥喷火狂奔');
    }
    if (g.bald) {
      score += 280;
      subTags.push('🦱反光秃顶');
    }
    if (g.boxers > 0 || npc.state === 'BUTT_FALL') {
      score += 280;
      subTags.push('🩲爱心裤衩');
    }
    if (g.arguing > 0 || npc.state === 'ARGUING') {
      score += 340;
      subTags.push('🤬当场撕逼');
    }
    if (g.disco > 0 || npc.state === 'DISCO') {
      score += 220;
      subTags.push('🪩魔性蹦迪');
    }
    if (g.airborne > 0 || npc.state === 'STARTLED' || npc.state === 'SLIPPED') {
      score += 250;
      subTags.push('🍌腾空起飞');
    }

    // Bonus for multiple chaotic gags stacked on the same victim!
    if (subTags.length >= 2) score += 240;
    if (subTags.length >= 3) score += 320;

    let caption = `《${npc.name}在808庭院惬意度假日常》`;
    if (g.afro > 0 && (g.cream > 0 || g.pool > 0)) {
      caption = `《核爆丑照！${npc.name}顶着焦黑爆炸头狼狈落水！》`;
    } else if (g.afro > 0) {
      caption = `《十万伏特！${npc.name}触电炸出史诗级非洲爆炸头！》`;
    } else if (g.arguing > 0 || npc.state === 'ARGUING') {
      caption = `《惊天内讧！${npc.name}因一顶假发当场破口大骂！》`;
    } else if (g.bald && (g.pool > 0 || npc.state === 'IN_POOL')) {
      caption = `《年度封神！陆顶流光头掉泳池还套小黄鸭！》`;
    } else if (g.boxers > 0 || npc.state === 'BUTT_FALL') {
      caption = `《社死实锤！${npc.name}坐空摔出爱心红裤衩！》`;
    } else if (g.fire > 0 || npc.state === 'FIRE_SPRINT') {
      caption = `《变态辣暴走！${npc.name}嘴喷烈焰狂奔跳水！》`;
    } else if (g.cream > 0) {
      caption = `《精准糊脸！${npc.name}喜提顶配奶油樱桃面膜！》`;
    } else if (g.pool > 0 || npc.state === 'IN_POOL') {
      caption = `《噗通！${npc.name}掉进无边泳池抱着小黄鸭喊救命！》`;
    } else if (g.bald) {
      caption = `《震惊全网！陆顶流浓密秀发竟是可拆卸磁吸款！》`;
    } else if (g.disco > 0 || npc.state === 'DISCO') {
      caption = `《形象全无！${npc.name}情不自禁狂跳广场迪斯科！》`;
    } else if (subTags.length > 0) {
      caption = `《独家抓拍！${npc.name}当场出糗名场面！》`;
    }

    const rank: MemePhoto['rank'] = score >= 820 ? 'S+' : score >= 560 ? 'S' : score >= 380 ? 'A' : 'B';
    return { caption, subTags, score, rank };
  }

  private pickBestPhotoSubject(): CastNpc | null {
    if (this.hoveredNpc) return this.hoveredNpc;
    let best: CastNpc | null = null;
    let bestScore = -1;
    for (const npc of this.cast) {
      const s = this.scoreMemeSubject(npc).score;
      const distBonus = Math.max(0, 80 - npc.pos.distanceTo(this.heroPos) * 8);
      if (s + distBonus > bestScore) {
        bestScore = s + distBonus;
        best = npc;
      }
    }
    return best;
  }

  // ==================== SLAPSTICK GAG EFFECTS ====================
  private triggerVipButtFall(vip: CastNpc): void {
    vip.state = 'BUTT_FALL';
    vip.stateTimer = 3.2;
    vip.gags.boxers = 16.0;
    vip.rig.heartBoxers.visible = true;
    vip.rig.starsOrbit.visible = true;
    audio.playBananaSlip();
    audio.playBonk();
    this.particles.emitBurst(vip.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'slip_stars', 16);
    this.particles.spawnComicCallout(vip.pos, '🪑 坐空啦!! 露裤衩了!!', '#f43f5e', '#ffffff');
    this.npcSpeak(vip, '哎哟我屁股!! 谁拔我椅子!!', 3.4, '#ef4444');
    this.bumpCombo('哈哈哈哈哈谁把陆顶流椅子拔了！摔出红爱心裤衩了！！');
    this.completeTask('chair_pull');
  }

  private applyCreamSplat(npc: CastNpc): void {
    npc.state = 'CREAM_BLIND';
    npc.stateTimer = 4.6;
    npc.gags.cream = 16.0;
    npc.rig.creamFace.visible = true;
    this.freezeTimer = 0.06;
    audio.playPieSplat();
    audio.playVoiceChirp('gasp');
    this.particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 'cream', 24);
    this.particles.spawnComicCallout(npc.pos, '🍰 SMACK!! 奶油糊脸!', '#fffbeb', '#be185d');
    this.npcSpeak(npc, '呜哇!! 满脸都是奶油看不见了!', 3.2, '#fbcfe8');
    this.bumpCombo(`精准暴击！${npc.name}满脸奶油樱桃瞎晃中！右键秒拍！`);
    this.completeTask('cake_splat');
  }

  private applyChiliFire(npc: CastNpc): void {
    npc.state = 'FIRE_SPRINT';
    npc.stateTimer = 7.0;
    npc.gags.fire = 10.0;
    npc.rig.flameCone.visible = true;
    audio.playAlert('chase');
    audio.playVoiceChirp('gasp');
    this.particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 'fire', 20);
    this.particles.spawnComicCallout(npc.pos, '🔥 辣喷火啦!! 冲向泳池!', '#ef4444', '#fef08a');
    this.npcSpeak(npc, '辣死啦着火啦!! 快跳泳池灭火!!', 3.4, '#ef4444');
    this.bumpCombo(`卧槽！${npc.name}吃魔鬼辣酱嘴喷烈火狂奔冲向泳池！！`);
  }

  private splashNpcIntoPool(npc: CastNpc): void {
    if (npc.state === 'IN_POOL') return;
    const wasOnFire = npc.gags.fire > 0 || npc.state === 'FIRE_SPRINT';
    npc.state = 'IN_POOL';
    npc.stateTimer = 6.5;
    npc.gags.pool = 14.0;
    npc.gags.fire = 0;
    npc.rig.flameCone.visible = false;
    npc.rig.duckTube.visible = true;

    const slotX = npc.role === 'vip' ? 0.9 : npc.role === 'diva' ? -0.4 : npc.role === 'guard' ? 1.8 : -1.5;
    npc.pos.set(slotX, 0, 3.2);
    npc.rig.root.position.set(npc.pos.x, -0.36, npc.pos.z);
    npc.rig.body.rotation.set(0, 0, 0);
    audio.playPoolSplash();
    this.particles.emitBurst(new THREE.Vector3(npc.pos.x, 0.35, npc.pos.z), 'splash', 28);
    if (wasOnFire) {
      this.particles.emitBurst(new THREE.Vector3(npc.pos.x, 1.0, npc.pos.z), 'steam', 18);
      this.completeTask('chili_pool');
    }
    this.particles.spawnComicCallout(
      npc.pos,
      wasOnFire ? '🔥→🏊 火烧跳水灭火!!' : '🏊 噗通落水套鸭圈!',
      '#38bdf8',
      '#0f172a',
    );
    this.npcSpeak(npc, wasOnFire ? '嘶——终于凉快了救命!' : '救命呀我不会游泳!!', 3.5, '#bae6fd');
    this.bumpCombo(
      wasOnFire
        ? `神级名场面！！${npc.name}嘴喷烈火一头扎进泳池冒白烟！！`
        : `哈哈哈哈${npc.name}掉进泳池套着小黄鸭扑腾！快右键抓拍！`,
    );
  }

  private applyElectrocution(npc: CastNpc): void {
    npc.state = 'ELECTROCUTED';
    npc.stateTimer = 2.6;
    npc.gags.afro = 45.0;
    npc.rig.headWearGroup.visible = false;
    npc.rig.baldStrand.visible = false;
    npc.rig.afroGroup.visible = true;
    npc.rig.xrayGroup.visible = true;
    audio.playElectricZap();
    this.particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 'electric', 26);
    this.particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 'flash_smoke', 12);
    this.particles.spawnComicCallout(npc.pos, '⚡ 滋滋滋!! 焦黑爆炸头!', '#fef08a', '#0f172a');
    this.npcSpeak(npc, '滋滋滋!! 我的发型炸焦了!!', 3.4, '#fde047');
    this.bumpCombo(`⚡热搜核爆！${npc.name}水洼触电炸成非洲焦黑爆炸头！！`);
    this.completeTask('electric_afro');
  }

  private activateBoomboxDisco(origin: THREE.Vector3): void {
    this.discoTimer = 8.5;
    this.stage.discoBall.visible = true;
    this.particles.emitBurst(origin.clone().add(new THREE.Vector3(0, 0.8, 0)), 'notes', 12);
    this.particles.emitBurst(origin.clone().add(new THREE.Vector3(0, 1.2, 0)), 'confetti', 18);
    for (const npc of this.cast) {
      if (npc.state === 'IN_POOL' || npc.state === 'ELECTROCUTED' || npc.state === 'FIRE_SPRINT') continue;
      if (Math.hypot(npc.pos.x - origin.x, npc.pos.z - origin.z) < 7.5) {
        npc.state = 'DISCO';
        npc.stateTimer = 6.5;
        npc.gags.disco = 10.0;
        this.npcSpeak(npc, '这神曲太上头了!! 摇起来!', 2.8, '#e9d5ff');
      }
    }
  }

  private launchNpcAirborne(npc: CastNpc, vx: number, vz: number, callout: string): void {
    if (npc.state === 'IN_POOL') return;
    npc.state = 'SLIPPED';
    npc.stateTimer = 1.5;
    npc.gags.airborne = 3.0;
    npc.jumpVelY = 7.0;
    npc.vel.set(vx, 0, vz);
    audio.playBananaSlip();
    this.particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 'slip_stars', 12);
    this.particles.spawnComicCallout(npc.pos, callout, '#fde047', '#0f172a');
    this.npcSpeak(npc, '哇啊啊我起飞了!!', 2.2, '#fde047');
  }

  private isNearPoolEdge(pos: THREE.Vector3): boolean {
    const b = this.stage.poolBounds;
    return pos.x > b.minX - 1.35 && pos.x < b.maxX + 1.35 && pos.z > b.minZ - 1.35 && pos.z < b.maxZ + 1.35;
  }

  private isInsidePool(pos: THREE.Vector3): boolean {
    const b = this.stage.poolBounds;
    return pos.x > b.minX && pos.x < b.maxX && pos.z > b.minZ && pos.z < b.maxZ;
  }

  // ==================== INPUT EVENTS ====================
  private screenToGround(clientX: number, clientY: number): THREE.Vector3 | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    const hit = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit) ? hit : null;
  }

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.started) return;
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
    const first = !this.keys.has(code);
    this.keys.add(code);
    if (!first) return;

    if (code === 'KeyE') this.handlePrimaryAction(false);
    else if (code === 'Space') this.triggerGooseShoutLunge();
    else if (code === 'KeyF') this.snapInstantMemePhoto();
    else if (code === 'Digit1') this.useToyGadget(0);
    else if (code === 'Digit2') this.useToyGadget(1);
    else if (code === 'Digit3') this.useToyGadget(2);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent) => {
    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;
  };

  private onMouseDown = (e: MouseEvent) => {
    if (!this.started) return;
    if ((e.target as HTMLElement)?.closest('button, .magazine-backdrop, .gh-polaroid')) return;
    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;

    if (e.button === 2) {
      e.preventDefault();
      this.snapInstantMemePhoto();
    } else if (e.button === 0) {
      this.handlePrimaryAction(true);
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (!this.started) return;
    this.camZoom = Math.max(11.0, Math.min(20.5, this.camZoom + (e.deltaY > 0 ? 0.9 : -0.9)));
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('contextmenu', this.onContextMenu);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('contextmenu', this.onContextMenu);
  }

  // ==================== COLLISION HELPERS ====================
  private resolveBoundsAndColliders(pos: THREE.Vector3, radius: number, allowPool = false): void {
    const b = this.stage.bounds;
    pos.x = Math.max(b.minX + radius, Math.min(b.maxX - radius, pos.x));
    pos.z = Math.max(b.minZ + radius, Math.min(b.maxZ - radius, pos.z));
    for (const c of this.stage.colliders) {
      if (allowPool && c.isPool) continue;
      this.pushOutCircleBox(pos, radius, c);
    }
  }

  private pushOutCircleBox(pos: THREE.Vector3, r: number, c: CourtyardCollider): void {
    const cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
    const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return;
    if (d2 > 1e-6) {
      const d = Math.sqrt(d2);
      pos.x += (dx / d) * (r - d);
      pos.z += (dz / d) * (r - d);
    } else {
      const left = Math.abs(pos.x - c.minX);
      const right = Math.abs(c.maxX - pos.x);
      const top = Math.abs(pos.z - c.minZ);
      const bottom = Math.abs(c.maxZ - pos.z);
      const m = Math.min(left, right, top, bottom);
      if (m === left) pos.x = c.minX - r;
      else if (m === right) pos.x = c.maxX + r;
      else if (m === top) pos.z = c.minZ - r;
      else pos.z = c.maxZ + r;
    }
  }

  // ==================== MAIN SIMULATION LOOP ====================
  private loop = (now: number) => {
    this.animId = requestAnimationFrame(this.loop);
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.tick(rawDt);
  };

  private tick(rawDt: number): void {
    this.elapsed += rawDt;
    this.flashAlpha = Math.max(0, this.flashAlpha - rawDt * 3.0);
    this.shakeStrength = Math.max(0, this.shakeStrength - rawDt * 1.8);
    for (let i = 0; i < 3; i++) {
      if (this.gadgetCooldowns[i] > 0) this.gadgetCooldowns[i] = Math.max(0, this.gadgetCooldowns[i] - rawDt);
    }
    if (this.chaosComboTimer > 0) {
      this.chaosComboTimer -= rawDt;
      if (this.chaosComboTimer <= 0) this.chaosCombo = 0;
    }
    if (this.snapUrgentTimer > 0) {
      this.snapUrgentTimer = Math.max(0, this.snapUrgentTimer - rawDt);
    }
    if (this.stealGraceTimer > 0) {
      this.stealGraceTimer = Math.max(0, this.stealGraceTimer - rawDt);
    }

    if (this.freezeTimer > 0) {
      this.freezeTimer -= rawDt;
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const dt = rawDt;

    // 1. Living Courtyard Props (Water caustics, Pink Flamingo, Palms, Sprinkler jets, Disco Ball!)
    this.stage.poolWaterTex.offset.x += dt * 0.07;
    this.stage.poolWaterTex.offset.y += dt * 0.04;
    this.stage.flamingo.position.y = 0.14 + Math.sin(this.elapsed * 2.2) * 0.055;
    this.stage.flamingo.rotation.y += dt * 0.25;
    this.stage.palms.forEach((p, i) => {
      p.rotation.z = Math.sin(this.elapsed * 1.6 + i) * 0.05;
    });

    if (this.stage.sprinklerActive) {
      this.stage.sprinklerHead.rotation.y += dt * 11.0;
      if (Math.random() < dt * 12) {
        this.particles.emitBurst(this.stage.sprinklerPos.clone().add(new THREE.Vector3(0, 0.35, 0)), 'splash', 2);
      }
    }

    if (this.discoTimer > 0) {
      this.discoTimer -= dt;
      this.stage.discoBall.visible = true;
      this.stage.discoBall.position.y += (3.4 - this.stage.discoBall.position.y) * Math.min(1, dt * 4.5);
      this.stage.discoBall.rotation.y += dt * 3.0;
    } else if (this.stage.discoBall.visible) {
      this.stage.discoBall.position.y += dt * 3.5;
      if (this.stage.discoBall.position.y > 6.1) this.stage.discoBall.visible = false;
    }

    // 2. Hero Movement & Juicy Squash-Stretch Animation
    if (this.started) {
      if (this.keys.has('KeyQ')) this.camOrbit -= 1.6 * dt;
      if (this.keys.has('KeyR')) this.camOrbit += 1.6 * dt;
      this.updateHero(dt);
    }

    // 3. Physical Toy Props (Arcs, Pool Splash, Cake Face-Splat, Radio Electrocution, Blame Framing!)
    this.updateProps(dt);

    // 4. Living 5-NPC Comedy Cast AI
    this.updateCast(dt);

    // 5. Update 6-Act Comedy Director Guide Arrow + Hovered Photo Focus Ring + Camera Framing!
    this.updateDirectorGuide();
    this.updatePhotoFocusRing();
    this.updateCamera(dt);

    // 6. Adaptive Music & Particles
    this.particles.update(dt);
    if (this.started) {
      const anyChase = this.cast.some((n) => n.state === 'CHASE_HERO' || n.state === 'FIRE_SPRINT');
      const bgm = this.discoTimer > 0 ? 'disco' : anyChase ? 'chase' : 'stealth';
      audio.tickDynamicBgm(rawDt, bgm);
    }

    this.renderer.render(this.scene, this.camera);

    this.hudTimer -= rawDt;
    if (this.hudTimer <= 0) {
      this.hudTimer = 0.08;
      this.pushHud();
    }
  }

  private updateHero(dt: number): void {
    // Recover squash-stretch elastically back to (1,1,1)!
    this.heroRig.squashGroup.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 11));

    // Expanding comic shout ring visual
    if (this.shoutAnimTimer > 0) {
      this.shoutAnimTimer -= dt;
      const t = 1 - Math.max(0, this.shoutAnimTimer / 0.45);
      this.heroRig.shoutRing.scale.setScalar(1 + t * 5.2);
      (this.heroRig.shoutRing.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
    } else {
      (this.heroRig.shoutRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    if (this.heroBonkTimer > 0) {
      this.heroBonkTimer -= dt;
      this.heroPos.addScaledVector(this.heroVel, dt);
      this.heroVel.multiplyScalar(0.88);
      this.resolveBoundsAndColliders(this.heroPos, 0.42);
      this.heroRig.root.position.copy(this.heroPos);
      this.heroRig.starsOrbit.visible = true;
      this.heroRig.starsOrbit.rotation.y += dt * 9;
      this.heroRig.setMood('blinded');
      if (this.heroBonkTimer <= 0) {
        this.heroRig.starsOrbit.visible = false;
        this.heroRig.setMood('calm');
      }
      return;
    }

    if (this.heroLungeTimer > 0) {
      this.heroLungeTimer -= dt;
      this.heroVel.copy(this.heroLungeDir).multiplyScalar(8.5);
    } else {
      let ix = 0;
      let iz = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

      const cosO = Math.cos(this.camOrbit);
      const sinO = Math.sin(this.camOrbit);
      let mx = ix * cosO + iz * sinO;
      let mz = -ix * sinO + iz * cosO;
      const len = Math.hypot(mx, mz);
      if (len > 0) {
        mx /= len;
        mz /= len;
      }
      const maxSpd = this.heldProp?.kind === 'vip_chair' ? 5.2 : 6.4;
      this.heroVel.x += (mx * maxSpd - this.heroVel.x) * Math.min(1, dt * 16);
      this.heroVel.z += (mz * maxSpd - this.heroVel.z) * Math.min(1, dt * 16);
    }

    this.heroPos.x += this.heroVel.x * dt;
    this.heroPos.z += this.heroVel.z * dt;
    this.resolveBoundsAndColliders(this.heroPos, 0.42);

    const spd = Math.hypot(this.heroVel.x, this.heroVel.z);
    if (spd > 0.3) {
      const targetYaw = Math.atan2(this.heroVel.x, this.heroVel.z);
      let diff = targetYaw - this.heroYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heroYaw += diff * Math.min(1, dt * 15);
      this.heroWalkPhase += dt * spd * 3.0;
      const sw = Math.sin(this.heroWalkPhase) * 0.65;
      this.heroRig.leftLeg.rotation.x = sw;
      this.heroRig.rightLeg.rotation.x = -sw;
      this.heroRig.leftArm.rotation.x = this.heldProp ? -1.4 : -sw * 0.85;
      this.heroRig.rightArm.rotation.x = this.heldProp ? -1.4 : sw * 0.85;
      this.heroRig.body.position.y = Math.abs(Math.sin(this.heroWalkPhase)) * 0.1;
      this.heroRig.body.rotation.x = 0.14;

      this.dustTimer -= dt;
      if (this.dustTimer <= 0 && spd > 3.5) {
        this.dustTimer = 0.22;
        this.particles.emitBurst(new THREE.Vector3(this.heroPos.x, 0.1, this.heroPos.z), 'flash_smoke', 1);
      }
    } else {
      this.heroRig.leftLeg.rotation.x *= 0.8;
      this.heroRig.rightLeg.rotation.x *= 0.8;
      this.heroRig.leftArm.rotation.x = this.heldProp ? -1.4 : 0;
      this.heroRig.rightArm.rotation.x = this.heldProp ? -1.4 : 0;
      this.heroRig.body.position.y = Math.sin(this.elapsed * 4) * 0.025;
      this.heroRig.body.rotation.x *= 0.85;
    }

    this.heroRig.root.position.copy(this.heroPos);
    this.heroRig.root.rotation.y = this.heroYaw;
  }

  private updateProps(dt: number): void {
    for (const p of this.props) {
      if (p.heldByHero || p.heldByNpcId) continue;

      if (p.inPool) {
        // Bob gently on the turquoise pool water!
        p.pos.y = 0.14 + Math.sin(this.elapsed * 2.8 + p.pos.x) * 0.04;
        p.mesh.position.copy(p.pos);
        p.mesh.rotation.y += dt * 0.5;
        continue;
      }

      if (!p.resting && (p.vel.lengthSq() > 0.01 || p.pos.y > 0.04)) {
        p.vel.y -= 18.0 * dt;
        p.pos.addScaledVector(p.vel, dt);
        p.mesh.rotation.y += dt * 4.2;

        // Midair / impact collision with NPCs!
        if (p.thrownByHero && p.pos.y < 2.0) {
          for (const npc of this.cast) {
            if (npc.state === 'IN_POOL') continue;
            if (Math.hypot(p.pos.x - npc.pos.x, p.pos.z - npc.pos.z) < 0.95) {
              if (p.kind === 'cream_cake') {
                p.thrownByHero = false;
                p.resting = true;
                p.vel.set(0, 0, 0);
                p.pos.set(-2.3, 0.92, -4.5); // respawns proudly on top of buffet!
                p.mesh.position.copy(p.pos);
                this.applyCreamSplat(npc);
                break;
              }
              if (p.kind === 'chili_bottle') {
                p.thrownByHero = false;
                p.resting = true;
                p.vel.set(0, 0, 0);
                p.pos.set(-4.1, 0.92, -4.5);
                p.mesh.position.copy(p.pos);
                this.applyChiliFire(npc);
                break;
              }
              if (p.kind === 'beach_ball' || p.kind === 'vip_chair' || p.kind === 'champagne_vase') {
                p.thrownByHero = false;
                const ang = Math.atan2(p.vel.x, p.vel.z);
                this.launchNpcAirborne(npc, Math.sin(ang) * 5.2, Math.cos(ang) * 5.2, '💥 精准砸飞!!');
                p.vel.multiplyScalar(-0.3);
                break;
              }
            }
          }
        }

        // Check landing on VIP Dining Table with Chili Bottle -> Spikes his steak!
        if (
          p.kind === 'chili_bottle' &&
          p.thrownByHero &&
          Math.hypot(p.pos.x - this.stage.vipFoodPos.x, p.pos.z - this.stage.vipFoodPos.z) < 1.4
        ) {
          this.vipFoodSpiked = true;
          p.thrownByHero = false;
          p.vel.set(0, 0, 0);
          this.particles.emitBurst(this.stage.vipFoodPos.clone(), 'fire', 12);
          this.particles.spawnComicCallout(this.stage.vipFoodPos, '🌶️ 牛排已下变态辣!', '#ef4444', '#fef08a');
          this.callbacks.onToast('🌶️ 陆顶流的牛排被下满变态辣！等他坐下吃一口直接喷火跳水！');
        }

        // Check landing in the Swimming Pool!
        if (p.pos.y <= 0.16 && this.isInsidePool(p.pos)) {
          p.inPool = true;
          p.thrownByHero = false;
          p.vel.set(0, 0, 0);
          audio.playPoolSplash();
          this.particles.emitBurst(p.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 'splash', 16);
          if (p.kind === 'vip_wig') {
            this.completeTask('wig_pool');
            this.particles.spawnComicCallout(p.pos, '🦱 假发落水飘走啦!!', '#38bdf8', '#0f172a');
            const vip = this.cast.find((n) => n.role === 'vip');
            if (vip) this.npcSpeak(vip, '不！！我的十万块高定假发！！', 3.5, '#ef4444');
          } else if (p.kind === 'boombox') {
            // Throwing Boombox right into the pool electrocutes anyone swimming!
            this.cast.forEach((npc) => {
              if (npc.state === 'IN_POOL' || this.isNearPoolEdge(npc.pos)) {
                this.applyElectrocution(npc);
              }
            });
          }
        } else if (p.pos.y <= 0.03) {
          p.pos.y = 0.03;
          if (Math.abs(p.vel.y) > 2.2) {
            p.vel.y *= -0.35;
            p.vel.x *= 0.55;
            p.vel.z *= 0.55;
            audio.playPropCrash(p.kind === 'champagne_vase');
          } else {
            p.vel.set(0, 0, 0);
            p.thrownByHero = false;
          }

          // CHAIN REACTION #1: Boombox lands inside the Sprinkler Wet Puddle -> ELECTROCUTE AFRO!!
          if (
            p.kind === 'boombox' &&
            this.stage.sprinklerActive &&
            Math.hypot(p.pos.x - this.stage.sprinklerPos.x, p.pos.z - this.stage.sprinklerPos.z) <
              this.stage.puddleRadius + 0.8
          ) {
            this.particles.emitBurst(p.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 'electric', 28);
            let zapped = 0;
            for (const npc of this.cast) {
              if (Math.hypot(npc.pos.x - this.stage.sprinklerPos.x, npc.pos.z - this.stage.sprinklerPos.z) < 5.2) {
                this.applyElectrocution(npc);
                zapped++;
              }
            }
            if (zapped === 0) {
              this.callbacks.onToast('⚡ 滋滋滋！收音机通电了！按 1 扔尖叫鸭把人引到蓝水洼电出爆炸头！');
            }
          }

          // CHAIN REACTION #2: FRAMING / BLAME SHIFT! Drop stolen VIP Wig near Guard or Diva -> ARGUE!!
          if (p.kind === 'vip_wig') {
            const vip = this.cast.find((n) => n.role === 'vip');
            const patsy = this.cast.find(
              (n) =>
                n.role !== 'vip' &&
                n.state !== 'IN_POOL' &&
                Math.hypot(n.pos.x - p.pos.x, n.pos.z - p.pos.z) < 2.6,
            );
            if (vip && patsy && vip.state !== 'IN_POOL' && vip.state !== 'ARGUING') {
              this.startBlameArgument(vip, patsy);
            }
          }
        }

        // Clamp inside courtyard walls
        const b = this.stage.bounds;
        if (p.pos.x < b.minX + 0.3 || p.pos.x > b.maxX - 0.3) p.vel.x *= -0.5;
        if (p.pos.z < b.minZ + 0.3 || p.pos.z > b.maxZ - 0.3) p.vel.z *= -0.5;
        p.pos.x = Math.max(b.minX + 0.3, Math.min(b.maxX - 0.3, p.pos.x));
        p.pos.z = Math.max(b.minZ + 0.3, Math.min(b.maxZ - 0.3, p.pos.z));
        p.mesh.position.copy(p.pos);
      }

      // Live electrical puddle hazard if Boombox is ALREADY sitting in the active wet puddle!
      if (
        p.kind === 'boombox' &&
        this.stage.sprinklerActive &&
        Math.hypot(p.pos.x - this.stage.sprinklerPos.x, p.pos.z - this.stage.sprinklerPos.z) <
          this.stage.puddleRadius + 0.7
      ) {
        for (const npc of this.cast) {
          if (
            npc.state !== 'ELECTROCUTED' &&
            npc.gags.afro <= 0 &&
            Math.hypot(npc.pos.x - this.stage.sprinklerPos.x, npc.pos.z - this.stage.sprinklerPos.z) <
              this.stage.puddleRadius
          ) {
            this.applyElectrocution(npc);
          }
        }
      }

      // Armed Banana Peels slip ANY NPC who walks over them!
      if (p.kind === 'banana_peel' && p.vel.lengthSq() < 0.05) {
        for (const npc of this.cast) {
          if (npc.state === 'SLIPPED' || npc.state === 'IN_POOL' || npc.state === 'BUTT_FALL') continue;
          if (Math.hypot(npc.pos.x - p.pos.x, npc.pos.z - p.pos.z) < 0.72) {
            p.pos.set(99, -5, 99);
            p.mesh.visible = false;
            this.launchNpcAirborne(npc, Math.sin(npc.yaw) * 5.8, Math.cos(npc.yaw) * 5.8, '🍌 踩香蕉皮起飞!!');
            break;
          }
        }
      }
    }
  }

  private startBlameArgument(vip: CastNpc, patsy: CastNpc): void {
    vip.state = 'ARGUING';
    vip.stateTimer = 7.5;
    vip.arguePartnerId = patsy.id;
    vip.gags.arguing = 9.0;

    patsy.state = 'ARGUING';
    patsy.stateTimer = 7.5;
    patsy.arguePartnerId = vip.id;
    patsy.gags.arguing = 9.0;

    // Position them facing each other angrily!
    const midX = (vip.pos.x + patsy.pos.x) * 0.5;
    const midZ = (vip.pos.z + patsy.pos.z) * 0.5;
    vip.targetPos.set(midX + 0.85, 0, midZ);
    patsy.targetPos.set(midX - 0.85, 0, midZ);

    this.npcSpeak(vip, `好啊${patsy.name}！原来是你偷我假发!!`, 4.0, '#ef4444');
    this.npcSpeak(patsy, '冤枉啊！真是从天上掉下来的!!', 4.0, '#fde047');
    audio.playAlert('chase');
    this.particles.emitBurst(patsy.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 'anger', 6);
    this.bumpCombo(`🔥 完美嫁祸！！陆顶流和${patsy.name}为了假发当场撕逼吵起来了！！快右键抓拍！`);
    this.completeTask('frame_argue');
  }

  // ==================== LIVING 5-NPC COMEDY CAST AI ====================
  private updateCast(dt: number): void {
    // Periodically have Chef bake & carry a fresh Cream Cake across the courtyard!
    this.chefBakeTimer -= dt;
    if (this.chefBakeTimer <= 0) {
      this.chefBakeTimer = 9.0;
      const chef = this.cast.find((n) => n.role === 'chef');
      if (chef && !chef.carryingPropId && (chef.state === 'IDLE_ACT' || chef.state === 'WALK')) {
        const freshCake = this.addProp(`chef_cake_${Date.now()}`, 'cream_cake', chef.pos.clone());
        freshCake.heldByNpcId = chef.id;
        chef.carryingPropId = freshCake.id;
        chef.rig.carrySocket.add(freshCake.mesh);
        freshCake.mesh.position.set(0, 0, 0);
        chef.state = 'WALK';
        chef.targetPos.set(3.2, 0, -2.5);
        this.npcSpeak(chef, '刚出炉的奶油蛋糕来咯~', 2.4);
      }
    }

    for (const npc of this.cast) {
      // Elastic squash-stretch recovery
      npc.rig.squashGroup.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 10));

      // Decay persistent gag timers
      if (npc.gags.cream > 0) npc.gags.cream = Math.max(0, npc.gags.cream - dt);
      if (npc.gags.afro > 0) npc.gags.afro = Math.max(0, npc.gags.afro - dt);
      if (npc.gags.fire > 0) npc.gags.fire = Math.max(0, npc.gags.fire - dt);
      if (npc.gags.pool > 0) npc.gags.pool = Math.max(0, npc.gags.pool - dt);
      if (npc.gags.disco > 0) npc.gags.disco = Math.max(0, npc.gags.disco - dt);
      if (npc.gags.boxers > 0) npc.gags.boxers = Math.max(0, npc.gags.boxers - dt);
      if (npc.gags.arguing > 0) npc.gags.arguing = Math.max(0, npc.gags.arguing - dt);
      if (npc.gags.airborne > 0) npc.gags.airborne = Math.max(0, npc.gags.airborne - dt);

      npc.rig.creamFace.visible = npc.gags.cream > 0;
      npc.rig.afroGroup.visible = npc.gags.afro > 0;
      npc.rig.heartBoxers.visible = npc.gags.boxers > 0;
      npc.rig.flameCone.visible = npc.state === 'FIRE_SPRINT';
      npc.rig.duckTube.visible = npc.state === 'IN_POOL';
      npc.rig.xrayGroup.visible = npc.state === 'ELECTROCUTED' && Math.floor(performance.now() / 65) % 2 === 0;
      npc.rig.sweatDrops.visible = npc.state === 'ARGUING' || npc.state === 'CHASE_HERO';

      // Speech decay + lively ambient lines!
      if (npc.speechTimer > 0) {
        npc.speechTimer -= dt;
        if (npc.speechTimer <= 0) npc.rig.setSpeech('');
      } else if (npc.state === 'IDLE_ACT' || npc.state === 'SIT_VIP') {
        npc.idleChatTimer -= dt;
        if (npc.idleChatTimer <= 0) {
          npc.idleChatTimer = 5.5 + Math.random() * 5.0;
          const chatter: Record<CastNpc['role'], string[]> = {
            vip: ['本少爷的头发真飘逸~', '这红毯配我太帅了!', '坐下来尝尝我的牛排~'],
            diva: ['咔嚓~泳池大片拍起来!', '今天妆容绝对100分~', '小粉火烈鸟好可爱呀!'],
            guard: ['站岗好饿…想去偷吃蛋糕', '808庭院禁止捣乱!', '嗯？刚才谁在草丛里?'],
            chef: ['今天奶油打得特别蓬松~', '哇谁把辣酱放这儿了?'],
            delivery: ['808豪宅外卖送到咯~', '好香啊我也想吃一口~'],
          };
          const arr = chatter[npc.role];
          this.npcSpeak(npc, arr[Math.floor(Math.random() * arr.length)], 2.4);
        }
      }

      // Dynamic facial mood
      if (npc.state === 'ELECTROCUTED' || npc.state === 'BUTT_FALL') npc.rig.setMood('blinded');
      else if (npc.state === 'FIRE_SPRINT') npc.rig.setMood('spicy');
      else if (npc.state === 'DISCO') npc.rig.setMood('disco');
      else if (
        npc.state === 'STARTLED' ||
        npc.state === 'SLIPPED' ||
        npc.state === 'IN_POOL' ||
        npc.state === 'CREAM_BLIND' ||
        npc.state === 'CHASE_HERO' ||
        npc.state === 'ARGUING'
      ) {
        npc.rig.setMood('panic');
      } else {
        npc.rig.setMood(npc.role === 'vip' ? 'smug' : 'calm');
      }

      // ==================== STATE BEHAVIORS ====================
      if (npc.state === 'ELECTROCUTED') {
        npc.stateTimer -= dt;
        const j = performance.now() * 0.08;
        npc.rig.body.position.set(Math.sin(j) * 0.09, Math.abs(Math.cos(j)) * 0.14, Math.cos(j) * 0.09);
        npc.rig.leftArm.rotation.x = -2.4;
        npc.rig.rightArm.rotation.x = -2.4;
        if (npc.stateTimer <= 0) {
          npc.rig.body.position.set(0, 0, 0);
          npc.state = 'IDLE_ACT';
          npc.stateTimer = 2.0;
        }
        continue;
      }

      if (npc.state === 'IN_POOL') {
        npc.stateTimer -= dt;
        const t = performance.now() * 0.014;
        npc.rig.root.position.set(npc.pos.x, -0.36 + Math.sin(t) * 0.08, npc.pos.z);
        npc.rig.leftArm.rotation.x = -2.2 + Math.sin(t * 2) * 0.85;
        npc.rig.rightArm.rotation.x = -2.2 - Math.sin(t * 2) * 0.85;
        npc.yaw += dt * 1.1;
        npc.rig.root.rotation.y = npc.yaw;
        npc.fxTimer -= dt;
        if (npc.fxTimer <= 0) {
          npc.fxTimer = 0.5;
          this.particles.emitBurst(new THREE.Vector3(npc.pos.x, 0.25, npc.pos.z), 'splash', 4);
        }
        if (npc.stateTimer <= 0) {
          npc.pos.set(npc.pos.x > 0 ? 3.8 : -3.8, 0, 2.8);
          npc.rig.root.position.copy(npc.pos);
          npc.state = 'IDLE_ACT';
          npc.stateTimer = 1.5;
        }
        continue;
      }

      if (npc.state === 'BUTT_FALL') {
        npc.stateTimer -= dt;
        npc.rig.body.rotation.x = -Math.PI * 0.44;
        npc.rig.body.position.y = 0.28;
        npc.rig.leftLeg.rotation.x = -0.9 + Math.sin(performance.now() * 0.025) * 0.4;
        npc.rig.rightLeg.rotation.x = -0.9 - Math.sin(performance.now() * 0.025) * 0.4;
        npc.rig.starsOrbit.visible = true;
        npc.rig.starsOrbit.rotation.y += dt * 8;
        if (npc.stateTimer <= 0) {
          npc.rig.body.rotation.x = 0;
          npc.rig.body.position.y = 0;
          npc.rig.starsOrbit.visible = false;
          npc.state = 'CHASE_HERO';
          npc.stateTimer = 5.0;
        }
        continue;
      }

      if (npc.state === 'STARTLED' || npc.state === 'SLIPPED') {
        npc.stateTimer -= dt;
        npc.jumpVelY -= 15.0 * dt;
        npc.pos.y = Math.max(0, npc.pos.y + npc.jumpVelY * dt);
        npc.pos.x += npc.vel.x * dt;
        npc.pos.z += npc.vel.z * dt;
        this.resolveBoundsAndColliders(npc.pos, 0.4, npc.state === 'SLIPPED');

        if (npc.state === 'SLIPPED' && this.isInsidePool(npc.pos)) {
          this.splashNpcIntoPool(npc);
          continue;
        }
        npc.rig.root.position.copy(npc.pos);
        if (npc.state === 'SLIPPED') {
          npc.rig.body.rotation.x += dt * 9.0;
        }
        npc.rig.leftArm.rotation.x = -2.6;
        npc.rig.rightArm.rotation.x = -2.6;

        if (npc.pos.y <= 0.02 && npc.jumpVelY < 0) {
          npc.pos.y = 0;
          npc.rig.body.rotation.x = 0;
          npc.rig.root.position.copy(npc.pos);
          if (npc.stateTimer <= 0) {
            if (this.heldProp?.ownerNpcId === npc.id) {
              npc.state = 'CHASE_HERO';
              npc.stateTimer = 8.0;
            } else {
              npc.state = 'IDLE_ACT';
              npc.stateTimer = 1.5;
            }
          }
        }
        continue;
      }

      if (npc.state === 'CREAM_BLIND') {
        npc.stateTimer -= dt;
        npc.yaw += dt * 2.5 * Math.sin(performance.now() * 0.0035);
        const blindStep = new THREE.Vector3(npc.pos.x + Math.sin(npc.yaw) * 2.2, 0, npc.pos.z + Math.cos(npc.yaw) * 2.2);
        this.moveNpcToward(npc, blindStep, 2.2, dt);
        npc.rig.leftArm.rotation.x = -2.1 + Math.sin(performance.now() * 0.02) * 0.6;
        npc.rig.rightArm.rotation.x = -2.1 - Math.sin(performance.now() * 0.02) * 0.6;
        if (this.isNearPoolEdge(npc.pos) && Math.random() < dt * 1.8) {
          this.splashNpcIntoPool(npc);
          continue;
        }
        if (npc.stateTimer <= 0) {
          npc.state = 'IDLE_ACT';
          npc.stateTimer = 2.0;
        }
        continue;
      }

      if (npc.state === 'FIRE_SPRINT') {
        npc.stateTimer -= dt;
        npc.fxTimer -= dt;
        if (npc.fxTimer <= 0) {
          npc.fxTimer = 0.12;
          this.particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.45, 0)), 'fire', 3);
        }
        // Sprint straight into the Swimming Pool to cool down!
        const poolTarget = new THREE.Vector3(0.4, 0, 1.4);
        this.moveNpcToward(npc, poolTarget, 5.8, dt);
        npc.rig.leftArm.rotation.x = -2.6;
        npc.rig.rightArm.rotation.x = -2.6;
        if (npc.pos.distanceTo(poolTarget) < 1.35) {
          this.splashNpcIntoPool(npc);
          continue;
        }
        if (npc.stateTimer <= 0) {
          npc.state = 'IDLE_ACT';
          npc.stateTimer = 1.5;
        }
        continue;
      }

      if (npc.state === 'DISCO') {
        npc.stateTimer -= dt;
        const t = performance.now() * 0.012;
        npc.rig.body.position.y = Math.abs(Math.sin(t)) * 0.22;
        npc.rig.body.rotation.z = Math.sin(t) * 0.24;
        npc.rig.leftArm.rotation.x = Math.sin(t) > 0 ? -2.7 : -0.4;
        npc.rig.rightArm.rotation.x = Math.sin(t) > 0 ? -0.4 : -2.7;
        npc.rig.leftLeg.rotation.x = Math.sin(t) * 0.6;
        npc.rig.rightLeg.rotation.x = -Math.sin(t) * 0.6;
        npc.yaw += dt * 1.5;
        npc.rig.root.rotation.y = npc.yaw;
        if (npc.stateTimer <= 0) {
          npc.rig.body.position.y = 0;
          npc.rig.body.rotation.z = 0;
          npc.state = 'IDLE_ACT';
          npc.stateTimer = 2.0;
        }
        continue;
      }

      if (npc.state === 'ARGUING') {
        npc.stateTimer -= dt;
        const partner = this.cast.find((n) => n.id === npc.arguePartnerId);
        if (partner) {
          const dist = npc.pos.distanceTo(partner.pos);
          if (dist > 1.75) {
            this.moveNpcToward(npc, partner.pos, 3.6, dt);
          } else {
            npc.yaw = Math.atan2(partner.pos.x - npc.pos.x, partner.pos.z - npc.pos.z);
            npc.rig.root.rotation.y = npc.yaw;
            const t = performance.now() * 0.018;
            npc.rig.body.position.y = Math.abs(Math.sin(t)) * 0.16;
            npc.rig.rightArm.rotation.x = -1.7 + Math.sin(t * 2) * 0.55;
            npc.rig.leftArm.rotation.x = -1.2 - Math.sin(t * 2) * 0.4;
            if (Math.random() < dt * 2.5) {
              this.particles.emitBurst(npc.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), 'anger', 1);
            }
          }
        }
        if (npc.stateTimer <= 0) {
          npc.rig.body.position.y = 0;
          npc.arguePartnerId = null;
          npc.state = 'IDLE_ACT';
          npc.stateTimer = 2.0;
        }
        continue;
      }

      if (npc.state === 'CHASE_HERO') {
        npc.stateTimer -= dt;
        this.moveNpcToward(npc, this.heroPos, 4.4, dt);
        // Comical non-punishing BONK when catching hero (respects stealGraceTimer so snatching always feels great!)
        if (this.heroBonkTimer <= 0 && this.stealGraceTimer <= 0 && npc.pos.distanceTo(this.heroPos) < 0.98) {
          const ang = Math.atan2(this.heroPos.x - npc.pos.x, this.heroPos.z - npc.pos.z);
          this.heroVel.set(Math.sin(ang) * 8.0, 0, Math.cos(ang) * 8.0);
          this.heroBonkTimer = 0.75;
          audio.playBonk();
          this.particles.emitBurst(this.heroPos.clone().add(new THREE.Vector3(0, 1.3, 0)), 'slip_stars', 12);
          this.particles.spawnComicCallout(this.heroPos, '💥 哎哟被拍飞了!', '#f43f5e', '#ffffff');
          // Drop whatever hero was holding so they can snatch it back or steal again!
          if (this.heldProp && this.heldProp.ownerNpcId === npc.id) {
            this.scene.remove(this.heldProp.mesh);
            this.props = this.props.filter((p) => p !== this.heldProp);
            this.heldProp = null;
            npc.hasHeadwear = true;
            npc.rig.headWearGroup.visible = true;
            npc.rig.baldStrand.visible = false;
            npc.gags.bald = false;
            this.npcSpeak(npc, '哼！抢回来了！小屁孩!', 2.6, '#fde047');
          }
          npc.state = 'IDLE_ACT';
          npc.stateTimer = 2.5;
        }
        if (npc.stateTimer <= 0) {
          npc.state = 'IDLE_ACT';
          npc.stateTimer = 2.0;
        }
        continue;
      }

      if (npc.state === 'SIT_VIP') {
        npc.stateTimer -= dt;
        npc.rig.body.position.y = -0.26;
        npc.rig.leftLeg.rotation.x = -1.2;
        npc.rig.rightLeg.rotation.x = -1.2;
        npc.rig.rightArm.rotation.x = -1.2 + Math.sin(this.elapsed * 5) * 0.3;
        // If his steak was spiked with Ghost Pepper -> EXPLODE INTO FIRE SPRINT!!
        if (this.vipFoodSpiked && npc.stateTimer < 3.6) {
          this.vipFoodSpiked = false;
          npc.rig.body.position.y = 0;
          npc.rig.leftLeg.rotation.x = 0;
          npc.rig.rightLeg.rotation.x = 0;
          this.applyChiliFire(npc);
          continue;
        }
        if (npc.stateTimer <= 0) {
          npc.rig.body.position.y = 0;
          npc.rig.leftLeg.rotation.x = 0;
          npc.rig.rightLeg.rotation.x = 0;
          npc.state = 'IDLE_ACT';
          npc.stateTimer = 1.5;
        }
        continue;
      }

      // IDLE_ACT & WALK Living Routines!
      if (npc.state === 'IDLE_ACT') {
        npc.stateTimer -= dt;
        npc.rig.body.position.y = Math.sin(this.elapsed * 4 + npc.walkPhase) * 0.03;
        npc.rig.leftLeg.rotation.x *= 0.85;
        npc.rig.rightLeg.rotation.x *= 0.85;
        if (npc.role === 'diva') {
          npc.rig.rightArm.rotation.x = -1.6 + Math.sin(this.elapsed * 3) * 0.15;
        } else if (npc.role === 'vip') {
          npc.rig.rightArm.rotation.x = -1.1 + Math.sin(this.elapsed * 3.5) * 0.25;
        }

        if (npc.stateTimer <= 0) {
          // Pick next lively courtyard destination!
          const spots: Record<CastNpc['role'], [number, number][]> = {
            vip: [
              [this.stage.vipSitAnchor.x, this.stage.vipSitAnchor.z], // Go sit on VIP Chair!
              [6.5, -4.3], // Flex in front of Vanity Mirror!
              [3.2, -0.4], // Stroll past Pool!
            ],
            diva: [
              [4.5, 2.2], // Poolside selfie!
              [2.6, 0.5], // North edge of Pool!
              [-0.8, -3.4], // Check Buffet!
            ],
            guard: [
              [-5.5, 1.5], // Walk right through Sprinkler lawn!
              [-2.2, -1.2], // Center patio patrol!
              [2.2, -3.5], // Near VIP carpet!
            ],
            chef: [
              [-5.4, -3.5], // BBQ grill!
              [-2.4, -3.2], // Buffet table!
              [2.5, -2.5], // Carry cake toward VIP!
            ],
            delivery: [
              [-3.6, 1.8], // Near Sprinkler!
              [1.2, -1.5], // Center courtyard!
              [-5.8, -2.0], // Near Chef!
            ],
          };
          const list = spots[npc.role];
          const [tx, tz] = list[Math.floor(Math.random() * list.length)];
          npc.targetPos.set(tx, 0, tz);
          npc.state = 'WALK';
          npc.stateTimer = 7.0;
        }
        continue;
      }

      if (npc.state === 'WALK') {
        npc.stateTimer -= dt;
        this.moveNpcToward(npc, npc.targetPos, 2.3, dt);
        if (npc.pos.distanceTo(npc.targetPos) < 0.55 || npc.stateTimer <= 0) {
          // SPECIAL GAG: VIP tries to sit at his dining table!
          if (npc.role === 'vip' && npc.pos.distanceTo(this.stage.vipSitAnchor) < 0.85) {
            const chair = this.props.find((p) => p.kind === 'vip_chair');
            const chairHere =
              chair && !chair.heldByHero && chair.pos.distanceTo(this.stage.vipSitAnchor) < 0.95;
            if (chairHere) {
              npc.state = 'SIT_VIP';
              npc.stateTimer = 5.0;
              npc.yaw = Math.PI;
              npc.rig.root.rotation.y = npc.yaw;
              this.npcSpeak(npc, '啊~坐下吃顿大餐~', 2.4);
            } else {
              // CHAIR WAS PULLED AWAY!! Hilarious butt-fall exposing heart boxers!!
              this.triggerVipButtFall(npc);
            }
          } else {
            npc.state = 'IDLE_ACT';
            npc.stateTimer = 2.4 + Math.random() * 2.2;
          }
        }
      }
    }
  }

  private moveNpcToward(npc: CastNpc, goal: THREE.Vector3, speed: number, dt: number): void {
    const dx = goal.x - npc.pos.x;
    const dz = goal.z - npc.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.05) {
      npc.pos.x += (dx / dist) * speed * dt;
      npc.pos.z += (dz / dist) * speed * dt;
      this.resolveBoundsAndColliders(npc.pos, 0.42);
      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - npc.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      npc.yaw += diff * Math.min(1, dt * 10);
    }
    npc.walkPhase += dt * speed * 3.2;
    const sw = Math.sin(npc.walkPhase) * 0.58;
    npc.rig.leftLeg.rotation.x = sw;
    npc.rig.rightLeg.rotation.x = -sw;
    npc.rig.leftArm.rotation.x = npc.carryingPropId ? -1.4 : -sw * 0.7;
    npc.rig.rightArm.rotation.x = npc.carryingPropId ? -1.4 : sw * 0.7;
    npc.rig.body.position.y = Math.abs(Math.sin(npc.walkPhase)) * 0.09;
    npc.rig.root.position.copy(npc.pos);
    npc.rig.root.rotation.y = npc.yaw;
  }

  /**
   * Live 6-Act Guided Comedy Director!
   * Computes the EXACT next funny beat, hovers the Giant Bouncing 3D Golden Arrow directly over it,
   * and lays down glowing breadcrumb dots from the player's feet straight to the target!
   */
  private updateDirectorGuide(): void {
    if (!this.started) {
      this.guideBeacon.group.visible = false;
      this.trailDots.forEach((d) => (d.visible = false));
      return;
    }

    const nextIdx = this.tasks.findIndex((t) => !t.done);
    if (nextIdx === -1) {
      this.directorTitle = '👑 全 6 幕爆笑杀青！';
      this.directorBody = '点击右上角「📰 四格画报」查看你的社死特刊，或在庭院自由捣蛋！';
      this.guideBeacon.group.visible = false;
      this.trailDots.forEach((d) => (d.visible = false));
      return;
    }

    const actNum = nextIdx + 1;
    const task = this.tasks[nextIdx];
    const vip = this.cast.find((n) => n.role === 'vip');
    const guard = this.cast.find((n) => n.role === 'guard');
    const chef = this.cast.find((n) => n.role === 'chef');

    let beaconPos: THREE.Vector3 | null = null;
    let beaconLabel = '目标!';

    if (task.id === 'wig_pool') {
      this.directorTitle = `🎬 第 ${actNum}/6 幕 · 假发大劫案`;
      if (this.heldProp?.kind === 'vip_wig') {
        this.directorBody = '👉 干得好！跑向金色箭头，按【左键】把假发扔进蓝色泳池！';
        beaconPos = this.stage.poolCenter;
        beaconLabel = '扔进泳池!!';
      } else if (vip && vip.hasHeadwear) {
        this.directorBody = '跑向箭头指的「陆顶流」，靠近按【左键 / E】一把扯飞他的假发！';
        beaconPos = vip.pos;
        beaconLabel = '按左键扯假发!';
      } else {
        const droppedWig = this.props.find((p) => p.kind === 'vip_wig');
        beaconPos = droppedWig ? droppedWig.pos : this.stage.poolCenter;
        beaconLabel = '捡起假发扔泳池!';
        this.directorBody = '捡起地上的假发，按【左键】扔进蓝色泳池！';
      }
    } else if (task.id === 'chair_pull') {
      this.directorTitle = `🎬 第 ${actNum}/6 幕 · 拔凳子社死秀`;
      const chair = this.props.find((p) => p.kind === 'vip_chair');
      if (this.heldProp?.kind === 'vip_chair') {
        this.directorBody = '👉 椅子抱走了！快看「陆顶流」走回圆桌一屁股坐空摔露爱心裤衩！';
        beaconPos = vip ? vip.pos : this.stage.vipSitAnchor;
        beaconLabel = '等着看他摔空!';
      } else if (chair) {
        this.directorBody = '跑到红毯圆桌旁，按【左键 / E】抱走「🪑红椅子」！';
        beaconPos = chair.pos;
        beaconLabel = '按左键抱走椅子!';
      }
    } else if (task.id === 'cake_splat') {
      this.directorTitle = `🎬 第 ${actNum}/6 幕 · 奶油蛋糕糊脸`;
      const tableCake = this.props.find((p) => p.kind === 'cream_cake' && !p.heldByNpcId);
      if (this.heldProp?.kind === 'cream_cake') {
        this.directorBody = '👉 瞄准「陆顶流」或任意路人，按【左键】把奶油蛋糕精准糊脸！';
        beaconPos = vip ? vip.pos : this.cast[0].pos;
        beaconLabel = '左键砸脸!';
      } else if (chef && chef.carryingPropId) {
        this.directorBody = '靠近端蛋糕的「托尼大厨」按【Space 嘎!!】吓飞蛋糕（或去桌边拿蛋糕砸人）！';
        beaconPos = chef.pos;
        beaconLabel = '按 Space 吓飞蛋糕!';
      } else if (tableCake) {
        this.directorBody = '去自助餐桌拿「🍰奶油蛋糕」，按【左键】砸向任意路人！';
        beaconPos = tableCake.pos;
        beaconLabel = '按左键拿蛋糕!';
      }
    } else if (task.id === 'electric_afro') {
      this.directorTitle = `🎬 第 ${actNum}/6 幕 · 十万伏特爆炸头`;
      const radio = this.props.find((p) => p.kind === 'boombox');
      if (!this.stage.sprinklerActive) {
        this.directorBody = '先跑到左边草坪，按【左键 / E】踢开「💦洒水器」造出蓝水洼！';
        beaconPos = this.stage.sprinklerPos;
        beaconLabel = '左键踢开洒水器!';
      } else if (this.heldProp?.kind === 'boombox') {
        this.directorBody = '👉 把手里的「📻收音机」按【左键】丢进蓝色水洼，电出焦黑爆炸头！';
        beaconPos = this.stage.sprinklerPos;
        beaconLabel = '左键丢进水洼!';
      } else if (
        radio &&
        Math.hypot(radio.pos.x - this.stage.sprinklerPos.x, radio.pos.z - this.stage.sprinklerPos.z) < 3.4
      ) {
        this.directorBody = '⚡ 水洼已通电！按【1】扔尖叫鸭把路人引到水洼里当场电出爆炸头！';
        beaconPos = this.stage.sprinklerPos;
        beaconLabel = '按 1 引人踩水洼!';
      } else if (radio) {
        this.directorBody = '👉 水洼造好了！去自助餐桌拿「📻收音机」再丢进蓝水洼！';
        beaconPos = radio.pos;
        beaconLabel = '左键拿收音机!';
      }
    } else if (task.id === 'chili_pool') {
      this.directorTitle = `🎬 第 ${actNum}/6 幕 · 喷火扎进泳池`;
      const chili = this.props.find((p) => p.kind === 'chili_bottle');
      if (this.heldProp?.kind === 'chili_bottle') {
        this.directorBody = '👉 对准「陆顶流」按【左键】扔变态辣酱，看他嘴喷烈火狂奔跳泳池！';
        beaconPos = vip ? vip.pos : this.cast[0].pos;
        beaconLabel = '左键砸变态辣!';
      } else if (chili) {
        this.directorBody = '去自助餐桌拿「🌶️变态辣酱」，左键砸向顶流看他喷火跳水！';
        beaconPos = chili.pos;
        beaconLabel = '左键拿辣酱!';
      }
    } else if (task.id === 'frame_argue') {
      this.directorTitle = `🎬 第 ${actNum}/6 幕 · 嫁祸撕逼大戏`;
      const wig = this.props.find((p) => p.kind === 'vip_wig');
      if (this.heldProp?.kind === 'vip_wig') {
        this.directorBody = '👉 跑向「保安老王」按【左键】把假发扔在他脚边，看顶流和他当场撕逼！';
        beaconPos = guard ? guard.pos : this.cast[2].pos;
        beaconLabel = '左键扔给保安嫁祸!';
      } else if (vip && vip.hasHeadwear) {
        this.directorBody = '先去扯下「陆顶流」的假发，再扔到保安老王脚下嫁祸给他！';
        beaconPos = vip.pos;
        beaconLabel = '左键扯假发!';
      } else if (wig) {
        this.directorBody = '去把「假发」捡回来，扔到保安老王脚下看两人互相指鼻大骂！';
        beaconPos = wig.pos;
        beaconLabel = '捡回假发嫁祸!';
      }
    }

    if (beaconPos) {
      this.guideBeacon.group.visible = true;
      this.guideBeacon.group.position.set(beaconPos.x, 0, beaconPos.z);
      this.guideBeacon.arrow.position.y = 2.75 + Math.sin(this.elapsed * 6.5) * 0.34;
      this.guideBeacon.arrow.rotation.y += 0.04;
      const pulse = 1 + Math.sin(this.elapsed * 7) * 0.12;
      this.guideBeacon.ring.scale.setScalar(pulse);
      this.guideBeacon.setLabel(beaconLabel);

      // Glowing yellow breadcrumb trail from Hero straight to the active objective!
      const dx = beaconPos.x - this.heroPos.x;
      const dz = beaconPos.z - this.heroPos.z;
      const dist = Math.hypot(dx, dz);
      this.trailDots.forEach((dot, i) => {
        if (dist < 1.8) {
          dot.visible = false;
          return;
        }
        dot.visible = true;
        const frac = ((i + 0.5 + ((this.elapsed * 1.4) % 1)) / this.trailDots.length) * 0.85;
        dot.position.set(this.heroPos.x + dx * frac, 0.14, this.heroPos.z + dz * frac);
      });
    } else {
      this.guideBeacon.group.visible = false;
      this.trailDots.forEach((d) => (d.visible = false));
    }
  }

  private updatePhotoFocusRing(): void {
    this.hoveredNpc = null;
    if (this.started) {
      const hit = this.screenToGround(this.mouseClientX, this.mouseClientY);
      if (hit) {
        let bestD = 2.1;
        for (const npc of this.cast) {
          const d = Math.hypot(npc.pos.x - hit.x, npc.pos.z - hit.z);
          if (d < bestD) {
            bestD = d;
            this.hoveredNpc = npc;
          }
        }
      }
    }
    const target = this.pickBestPhotoSubject();
    if (target && this.started) {
      this.photoFocusRing.visible = true;
      this.photoFocusRing.position.set(target.pos.x, 0.06, target.pos.z);
      const pulse = 1 + Math.sin(this.elapsed * 8) * 0.08;
      this.photoFocusRing.scale.setScalar(pulse);
    } else {
      this.photoFocusRing.visible = false;
    }
  }

  private updateCamera(dt: number): void {
    if (this.crashZoomTimer > 0) {
      this.crashZoomTimer -= dt;
      this.camCurPos.lerp(this.crashZoomPos, Math.min(1, dt * 20));
      this.camCurLook.lerp(this.crashZoomLook, Math.min(1, dt * 20));
    } else if (!this.started) {
      // Lively title showcase gently gliding over the bustling courtyard!
      const ang = Math.sin(this.elapsed * 0.22) * 0.35;
      this.camCurPos.set(Math.sin(ang) * 14.5, 11.4, Math.cos(ang) * 14.5);
      this.camCurLook.set(0, 0.7, -0.5);
    } else {
      // Tight, responsive Goose-style courtyard follow camera — ALWAYS sees the whole neighborhood!
      const followX = this.heroPos.x * 0.45;
      const followZ = this.heroPos.z * 0.38;
      const desiredPos = new THREE.Vector3(
        followX + Math.sin(this.camOrbit) * this.camZoom * 0.76,
        this.camZoom * 0.76,
        followZ + Math.cos(this.camOrbit) * this.camZoom * 0.84,
      );
      const desiredLook = new THREE.Vector3(followX, 0.55, followZ - 0.5);
      this.camCurPos.lerp(desiredPos, Math.min(1, dt * 7.5));
      this.camCurLook.lerp(desiredLook, Math.min(1, dt * 8.5));
    }

    const sx = (Math.random() - 0.5) * this.shakeStrength * 0.45;
    const sy = (Math.random() - 0.5) * this.shakeStrength * 0.45;
    this.camera.position.set(this.camCurPos.x + sx, this.camCurPos.y + sy, this.camCurPos.z);
    this.camera.lookAt(this.camCurLook);
  }

  // ==================== HUD SNAPSHOT ====================
  private getContextHint(): string | null {
    if (!this.started) return null;
    if (this.heldProp) {
      return `[左键 / E] 把「${this.heldProp.label}」精准甩向鼠标位置！`;
    }
    for (const npc of this.cast) {
      if (npc.state === 'IN_POOL') continue;
      if (Math.hypot(npc.pos.x - this.heroPos.x, npc.pos.z - this.heroPos.z) < 2.0) {
        if (npc.role === 'vip' && npc.hasHeadwear) return '[左键 / E] 🦱 一把扯飞陆顶流的假发！';
        if (npc.role === 'vip' && npc.hasShades) return '[左键 / E] 🕶️ 偷走陆顶流的明星墨镜！';
        if (npc.role === 'guard' && npc.hasHeadwear) return '[左键 / E] 🎩 偷走保安老王的大盖帽！';
        if (npc.role === 'chef' && npc.hasHeadwear) return '[左键 / E] 👨‍🍳 偷走大厨高帽 · [Space] 吓飞他的蛋糕！';
        return `[Space] 📣 怪叫吓跳「${npc.name}」！`;
      }
    }
    if (Math.hypot(this.stage.sprinklerPos.x - this.heroPos.x, this.stage.sprinklerPos.z - this.heroPos.z) < 1.85) {
      return this.stage.sprinklerActive
        ? '[左键 / E] 💧 关掉草坪洒水器'
        : '[左键 / E] 💦 踢开草坪洒水器（造水洼配合收音机电人！）';
    }
    for (const p of this.props) {
      if (p.heldByHero || p.heldByNpcId) continue;
      if (Math.hypot(p.pos.x - this.heroPos.x, p.pos.z - this.heroPos.z) < 2.1) {
        return `[左键 / E] ✋ 顺手拿起「${p.label}」`;
      }
    }
    return null;
  }

  private pushHud(): void {
    const subj = this.pickBestPhotoSubject();
    const subjInfo = subj ? this.scoreMemeSubject(subj) : null;
    const snapTargetHint =
      subj && subjInfo
        ? `📸 右键秒拍：${subj.name}${subjInfo.subTags.length ? ` (${subjInfo.subTags.slice(0, 2).join('+')})` : ''} · 预计 ${subjInfo.score}分`
        : '📸 右键随时抓拍沙雕表情包！';

    this.callbacks.onHudUpdate({
      started: this.started,
      holdingLabel: this.heldProp ? this.heldProp.label : null,
      actionHint: this.getContextHint(),
      directorStepTitle: this.directorTitle,
      directorStepBody: this.directorBody,
      snapNowUrgent: this.snapUrgentTimer > 0,
      snapTargetHint,
      tasks: this.tasks.map((t) => ({ ...t })),
      completedCount: this.tasks.filter((t) => t.done).length,
      allActsDone: this.tasks.every((t) => t.done),
      chaosCombo: this.chaosCombo,
      chaosComboTimer: this.chaosComboTimer,
      photos: this.photos.slice(0, 4),
      totalCash: this.totalCash,
      flashAlpha: this.flashAlpha,
      gadgetCooldowns: [...this.gadgetCooldowns] as [number, number, number],
    });
  }
}
