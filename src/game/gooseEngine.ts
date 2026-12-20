import * as THREE from 'three';
import { audio } from './audio';
import {
  createDetectiveGoose,
  createVillageItemMesh,
  createVillagerMesh,
  DetectiveGooseRig,
  VillageItemKind,
  VillagerRig,
  VillagerRole,
} from './gooseArt';
import { ParticleSystem } from './particles';
import { buildVillageStage, VillageCollider, VillageStage } from './villageStage';

export type CameraViewMode = 'storybook' | 'shoulder';

export interface GooseTaskItem {
  id: string;
  label: string;
  hint: string;
  done: boolean;
}

export interface PolaroidPhoto {
  id: string;
  dataUrl: string;
  caption: string;
  subline: string;
  timestamp: number;
  isScoop: boolean;
}

export interface GooseHudSnapshot {
  started: boolean;
  cameraMode: CameraViewMode;
  crouching: boolean;
  inBush: boolean;
  inPond: boolean;
  carryingLabel: string | null;
  promptText: string | null;
  tasks: GooseTaskItem[];
  completedCount: number;
  photoCount: number;
  allDone: boolean;
}

export interface GooseEngineCallbacks {
  onHudUpdate: (snap: GooseHudSnapshot) => void;
  onTaskChecked: (task: GooseTaskItem) => void;
  onPolaroidSnapped: (photo: PolaroidPhoto) => void;
  onWhisper: (text: string) => void;
}

interface VillageProp {
  id: string;
  kind: VillageItemKind;
  name: string;
  heavy: boolean;
  owner: VillagerRole | null;
  mesh: THREE.Group;
  homePos: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotY: number;
  resting: boolean;
  inPond: boolean;
  inBush: boolean;
  heldBy: 'goose' | VillagerRole | null;
}

interface FlyingTart {
  mesh: THREE.Group;
  start: THREE.Vector3;
  end: THREE.Vector3;
  t: number;
  duration: number;
  targetCeleb: boolean;
}

type VillagerAIState =
  | 'idle'
  | 'patrol'
  | 'sit'
  | 'deliver'
  | 'investigate'
  | 'fix_tap'
  | 'chase_goose'
  | 'fetch_item'
  | 'return_item'
  | 'pond_despair'
  | 'locked_out'
  | 'shock'
  | 'fallen'
  | 'wet_shake'
  | 'cream_blind';

interface VillagerEntity {
  role: VillagerRole;
  name: string;
  rig: VillagerRig;
  pos: THREE.Vector3;
  yaw: number;
  state: VillagerAIState;
  stateTimer: number;
  targetPos: THREE.Vector3;
  targetPropId: string | null;
  carryingPropId: string | null;
  hasHat: boolean;
  hasShades: boolean;
  isWet: boolean;
  isCreamed: boolean;
  graceTimer: number;
  patrolIdx: number;
  walkCycle: number;
  waypoints: THREE.Vector3[];
}

const INITIAL_TASKS: Omit<GooseTaskItem, 'done'>[] = [
  {
    id: 'wet_celebrity',
    label: '弄湿明星先生',
    hint: '拧开花园红水龙头，再把明星引到喷水口或池塘边',
  },
  {
    id: 'radio_pond',
    label: '把园丁的收音机拖进池塘',
    hint: '钻进花园咬住花盆桌上的红收音机，一路拖下木栈道',
  },
  {
    id: 'tart_face',
    label: '吓得服务生把奶油派扣明星脸上',
    hint: '等服务生端派走近明星（或按服务铃叫他），贴近按 Space「嘎!!」',
  },
  {
    id: 'steal_toupee',
    label: '扯走明星假发并藏进灌木或池塘',
    hint: '贴近明星按 左键/E 扯下假发，叼进灌木丛或扔进池塘',
  },
  {
    id: 'lock_gardener',
    label: '把园丁老伯锁在花园门外',
    hint: '把园丁引出白栅栏门（比如在门外「嘎!!」或拖走收音机），再关上门',
  },
  {
    id: 'snap_scoop',
    label: '拍下一张社死头版拍立得',
    hint: '有人湿身、秃头、糊派、摔倒或被锁门外时，按 右键 / F 抓拍！',
  },
];

export class GooseEngine {
  private container: HTMLElement;
  private callbacks: GooseEngineCallbacks;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private stage: VillageStage;
  private particles: ParticleSystem;

  private goose: DetectiveGooseRig;
  private goosePos = new THREE.Vector3(-2.6, 0, 2.5);
  private gooseYaw = 0.65;
  private gooseVel = new THREE.Vector3();
  private gooseCrouching = false;
  private gooseInBush = false;
  private gooseInPond = false;
  private gooseWalkPhase = 0;
  private gooseHonkAnim = 0;
  private gooseReachAnim = 0;
  private gooseFootstepTimer = 0;
  private carriedPropId: string | null = null;
  private honkCooldown = 0;

  private tapOn = false;
  private gateOpen = true;

  private props: VillageProp[] = [];
  private villagers: VillagerEntity[] = [];
  private flyingTarts: FlyingTart[] = [];
  private tasks: GooseTaskItem[] = [];
  private photos: PolaroidPhoto[] = [];

  private started = false;
  private cameraMode: CameraViewMode = 'storybook';
  private camYaw = 0.22; // Gentle 3/4 diagonal angle framing pond, garden & café!
  private camDist = 16.8;
  private camLookSmooth = new THREE.Vector3(-1.5, 0.75, 0.8);
  private camPosSmooth = new THREE.Vector3(2.2, 7.6, 16.8);
  private screenShake = 0;

  private keys = new Set<string>();
  private clock = new THREE.Clock();
  private elapsed = 0;
  private rafId = 0;
  private hudTimer = 0;
  private disposed = false;

  // Reusable math temporaries
  private tmpForward = new THREE.Vector3();
  private tmpRight = new THREE.Vector3();
  private tmpMove = new THREE.Vector3();

  constructor(container: HTMLElement, callbacks: GooseEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    // 1. Soft painterly Untitled-Goose-Game Renderer (preserveDrawingBuffer for crisp Polaroids!)
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping; // Authentic crisp matte pastel hues!
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // 2. Serene Warm Afternoon Pastel Scene & Soft Horizon Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xeaf0e6);
    this.scene.fog = new THREE.Fog(0xeaf0e6, 38, 86);

    // 3. Narrow Telephoto Storybook Camera (27° FOV at low ~22° elevation!)
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(27, aspect, 0.3, 150);

    // 4. Painterly Warm Afternoon Lighting (long soft diagonal shadows, cool lavender-sage fill!)
    const ambient = new THREE.AmbientLight(0xf6f2e8, 0.44);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xf8f6ef, 0x7b9176, 0.52);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4e0, 1.08);
    sun.position.set(16, 22, 13);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 65;
    sun.shadow.camera.left = -20;
    sun.shadow.camera.right = 20;
    sun.shadow.camera.top = 18;
    sun.shadow.camera.bottom = -18;
    sun.shadow.bias = -0.0004;
    this.scene.add(sun);

    // 5. Build Lakeside Garden & Café Village Diorama
    this.stage = buildVillageStage();
    this.scene.add(this.stage.root);

    // 6. Subtle Particle System (splashes, cream puff, radio notes)
    this.particles = new ParticleSystem(this.scene);

    // 7. Create Detective Goose Hero
    this.goose = createDetectiveGoose();
    this.scene.add(this.goose.root);

    // 8. Populate Props, Villagers & Tasks
    this.resetWorld(false);

    // 9. Bind Events & Start Render Loop
    this.bindEvents();
    this.clock.start();
    this.loop();
  }

  public startPlaying(): void {
    audio.unlock();
    this.started = true;
    this.gooseHonk();
    this.emitHud();
  }

  public toggleCameraMode(): void {
    this.cameraMode = this.cameraMode === 'storybook' ? 'shoulder' : 'storybook';
    if (this.cameraMode === 'shoulder') {
      this.camera.fov = 44;
      this.callbacks.onWhisper('已切换：贴身越肩第三人称视角（再按 V 切回长焦绘本视角）');
    } else {
      this.camera.fov = 27;
      this.callbacks.onWhisper('已切换：捣蛋鹅低机位长焦绘本视角');
    }
    this.camera.updateProjectionMatrix();
    this.emitHud();
  }

  public resetWorld(keepStarted = true): void {
    // Clear existing dynamic meshes
    for (const p of this.props) this.scene.remove(p.mesh);
    for (const v of this.villagers) this.scene.remove(v.rig.root);
    for (const ft of this.flyingTarts) this.scene.remove(ft.mesh);
    this.props = [];
    this.villagers = [];
    this.flyingTarts = [];

    this.goosePos.set(-2.6, 0, 2.4);
    this.gooseYaw = 0.65;
    this.gooseVel.set(0, 0, 0);
    this.gooseCrouching = false;
    this.carriedPropId = null;
    this.tapOn = false;
    this.gateOpen = true;
    this.camYaw = 0.22;
    this.camDist = 16.8;

    this.tasks = INITIAL_TASKS.map((t) => ({ ...t, done: false }));
    if (!keepStarted) {
      this.started = false;
    }

    // Spawn Interactive Village Props (with resting=true so tabletop items stay neatly perched!)
    this.spawnProp('radio', 'radio', '老伯的红收音机', true, 'gardener', -8.8, 0.83, -6.7);
    this.spawnProp('keys', 'keys', '花园黄铜钥匙', false, 'gardener', -7.6, 0.83, -6.65);
    this.spawnProp('cabbage', 'cabbage', '大颗圆白菜', false, 'gardener', -6.8, 0.0, -5.0);
    this.spawnProp('chair', 'chair', '明星的红咖啡椅', true, 'celebrity', 6.4, 0.0, 0.55, Math.PI);
    this.spawnProp('espresso', 'espresso', '浓缩咖啡杯', false, 'celebrity', 6.1, 0.86, -0.55);
    this.spawnProp('trophy', 'trophy', '年度金奖杯', false, 'celebrity', 6.75, 0.86, -0.25);
    this.spawnProp('counter_tart', 'cream_tart', '奶油草莓派', false, 'waiter', 5.8, 0.95, -5.05);

    // Spawn 3 Expressive Storybook Villagers
    const gardenerRig = createVillagerMesh('gardener');
    this.scene.add(gardenerRig.root);
    this.villagers.push({
      role: 'gardener',
      name: '园丁老伯',
      rig: gardenerRig,
      pos: new THREE.Vector3(-5.8, 0, -3.6),
      yaw: 0.4,
      state: 'patrol',
      stateTimer: 1.5,
      targetPos: new THREE.Vector3(-4.2, 0, -4.6),
      targetPropId: null,
      carryingPropId: null,
      hasHat: true,
      hasShades: false,
      isWet: false,
      isCreamed: false,
      graceTimer: 0,
      patrolIdx: 0,
      walkCycle: 0,
      waypoints: [
        new THREE.Vector3(-4.2, 0, -4.5),
        new THREE.Vector3(-8.2, 0, -5.3),
        new THREE.Vector3(-8.5, 0, -1.6),
        new THREE.Vector3(-3.0, 0, -5.2),
      ],
    });

    const celebRig = createVillagerMesh('celebrity');
    this.scene.add(celebRig.root);
    this.villagers.push({
      role: 'celebrity',
      name: '明星先生',
      rig: celebRig,
      pos: new THREE.Vector3(6.4, 0, 0.55),
      yaw: Math.PI,
      state: 'sit',
      stateTimer: 99,
      targetPos: new THREE.Vector3(6.4, 0, 0.55),
      targetPropId: null,
      carryingPropId: null,
      hasHat: true,
      hasShades: true,
      isWet: false,
      isCreamed: false,
      graceTimer: 0,
      patrolIdx: 0,
      walkCycle: 0,
      waypoints: [new THREE.Vector3(6.4, 0, 0.55)],
    });

    const waiterRig = createVillagerMesh('waiter');
    this.scene.add(waiterRig.root);
    this.villagers.push({
      role: 'waiter',
      name: '服务生小哥',
      rig: waiterRig,
      pos: new THREE.Vector3(5.6, 0, -4.0),
      yaw: 0.2,
      state: 'deliver',
      stateTimer: 0.5,
      targetPos: new THREE.Vector3(5.7, 0, -1.5),
      targetPropId: null,
      carryingPropId: 'counter_tart',
      hasHat: true,
      hasShades: false,
      isWet: false,
      isCreamed: false,
      graceTimer: 0,
      patrolIdx: 0,
      walkCycle: 0,
      waypoints: [
        new THREE.Vector3(5.6, 0, -4.0),
        new THREE.Vector3(5.3, 0, -1.4),
      ],
    });

    // Attach initial Cream Tart cleanly to Waiter's hands!
    const tart = this.findProp('counter_tart');
    if (tart) {
      tart.heldBy = 'waiter';
      tart.resting = false;
    }

    this.syncMeshesImmediate();
    this.emitHud();
  }

  private spawnProp(
    id: string,
    kind: VillageItemKind,
    name: string,
    heavy: boolean,
    owner: VillagerRole | null,
    x: number,
    y: number,
    z: number,
    rotY = 0,
  ): VillageProp {
    const mesh = createVillageItemMesh(kind);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    this.scene.add(mesh);
    const prop: VillageProp = {
      id,
      kind,
      name,
      heavy,
      owner,
      mesh,
      homePos: new THREE.Vector3(x, y, z),
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      rotY,
      resting: true,
      inPond: false,
      inBush: false,
      heldBy: null,
    };
    this.props.push(prop);
    return prop;
  }

  private findProp(id: string | null): VillageProp | undefined {
    if (!id) return undefined;
    return this.props.find((p) => p.id === id);
  }

  private getVillager(role: VillagerRole): VillagerEntity {
    return this.villagers.find((v) => v.role === role)!;
  }

  private completeTask(id: string): void {
    const task = this.tasks.find((t) => t.id === id);
    if (!task || task.done) return;
    task.done = true;
    audio.playEscapeSuccess();
    this.callbacks.onTaskChecked(task);
    this.emitHud();
  }

  // ==================== INPUT HANDLING ====================
  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    const code = e.code;
    this.keys.add(code);

    if (!this.started) {
      if (code === 'Space' || code === 'Enter') {
        e.preventDefault();
        this.startPlaying();
      }
      return;
    }

    if (code === 'Space') {
      e.preventDefault();
      this.gooseHonk();
    } else if (code === 'KeyE') {
      e.preventDefault();
      this.gooseInteract();
    } else if (code === 'KeyF') {
      e.preventDefault();
      this.snapPolaroid();
    } else if (code === 'KeyV') {
      e.preventDefault();
      this.toggleCameraMode();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (!this.started) return;
    if (e.target !== this.renderer.domElement) return;
    audio.unlock();
    if (e.button === 0) {
      this.gooseInteract();
    } else if (e.button === 2) {
      e.preventDefault();
      this.snapPolaroid();
    }
  };

  private handleContextMenu = (e: MouseEvent) => {
    if (e.target === this.renderer.domElement) {
      e.preventDefault();
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (!this.started) return;
    if (this.cameraMode !== 'storybook') return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.008, 12.2, 22.0);
  };

  private handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('contextmenu', this.handleContextMenu);
    window.addEventListener('wheel', this.handleWheel, { passive: true });
    window.addEventListener('resize', this.handleResize);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('wheel', this.handleWheel);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
  }

  // ==================== GOOSE ACTIONS: HONK / BITE / DRAG / SNAP ====================
  public gooseHonk(): void {
    if (this.honkCooldown > 0) return;
    this.honkCooldown = 0.28;
    this.gooseHonkAnim = 0.34;
    audio.playGooseHonk(this.gooseCrouching ? -0.35 : 0.1);

    // 1. Check Waiter carrying a Cream Tart -> Startled Tart Launch onto Celebrity!!
    const waiter = this.getVillager('waiter');
    const celeb = this.getVillager('celebrity');
    if (waiter.pos.distanceTo(this.goosePos) < 4.2 && waiter.carryingPropId) {
      const tart = this.findProp(waiter.carryingPropId);
      if (tart && tart.kind === 'cream_tart') {
        waiter.carryingPropId = null;
        tart.heldBy = null;
        this.launchStartledTart(waiter, celeb, tart);
      }
    }

    // 2. React Celebrity (spill espresso / walk to inspect honk -> lurable into sprinkler!)
    const celebDist = celeb.pos.distanceTo(this.goosePos);
    if (celebDist < 5.6 && celeb.state !== 'fallen' && celeb.state !== 'cream_blind') {
      audio.playVoiceChirp('gasp');
      celeb.rig.setThought('!', '#fef3c7');
      // If startled up close while wearing shades, pop shades loose onto the ground!
      if (celebDist < 3.4 && celeb.hasShades) {
        celeb.hasShades = false;
        celeb.rig.shadesGroup.visible = false;
        const sh = this.spawnProp(
          `shades_${Date.now()}`,
          'shades',
          '明星的墨镜',
          false,
          'celebrity',
          celeb.pos.x + (Math.random() - 0.5) * 0.8,
          1.2,
          celeb.pos.z + 0.65,
        );
        sh.resting = false;
        sh.vel.set((Math.random() - 0.5) * 2.4, 3.2, 2.2);
      }
      // If goose is NOT hidden in bush, Celebrity walks toward the honk annoyed (great for luring into water!)
      if (celeb.state === 'sit' || celeb.state === 'idle') {
        celeb.state = 'investigate';
        celeb.stateTimer = 4.5;
        celeb.targetPos.copy(this.goosePos);
        // Clamp target away from pond water
        this.clampOutOfPond(celeb.targetPos);
      }
    }

    // 3. React Gardener (comes to inspect honk — key way to lure him outside his garden gate!)
    const gardener = this.getVillager('gardener');
    const gDist = gardener.pos.distanceTo(this.goosePos);
    if (
      gDist < 6.4 &&
      gardener.state !== 'chase_goose' &&
      gardener.state !== 'fix_tap' &&
      gardener.state !== 'locked_out'
    ) {
      audio.playVoiceChirp('huh');
      gardener.state = 'investigate';
      gardener.stateTimer = 5.0;
      gardener.targetPos.copy(this.goosePos);
      this.clampOutOfPond(gardener.targetPos);
      gardener.rig.setThought('?', '#fbf9f3');
    }
  }

  private launchStartledTart(waiter: VillagerEntity, celeb: VillagerEntity, tart: VillageProp): void {
    audio.playVoiceChirp('gasp');
    audio.playSpringBoing();
    waiter.state = 'shock';
    waiter.stateTimer = 2.0;
    waiter.rig.setThought('!', '#fee2e2');

    // Remove the old ground prop and launch a clean parabolic flying tart mesh!
    this.scene.remove(tart.mesh);
    this.props = this.props.filter((p) => p.id !== tart.id);

    const fMesh = createVillageItemMesh('cream_tart');
    const start = waiter.pos.clone().add(new THREE.Vector3(0, 1.35, 0));
    fMesh.position.copy(start);
    this.scene.add(fMesh);

    const hitCeleb = waiter.pos.distanceTo(celeb.pos) < 7.2;
    const end = hitCeleb
      ? celeb.pos.clone().add(new THREE.Vector3(0, 1.52, 0))
      : waiter.pos.clone().add(new THREE.Vector3(Math.sin(waiter.yaw) * 2.5, 0.05, Math.cos(waiter.yaw) * 2.5));

    this.flyingTarts.push({
      mesh: fMesh,
      start,
      end,
      t: 0,
      duration: 0.44,
      targetCeleb: hitCeleb,
    });
  }

  public gooseInteract(): void {
    this.gooseReachAnim = 0.25;

    // 1. If already holding or dragging something -> drop / release cleanly!
    if (this.carriedPropId) {
      const prop = this.findProp(this.carriedPropId);
      this.carriedPropId = null;
      if (prop) {
        prop.heldBy = null;
        prop.resting = false;
        const dropFwd = prop.heavy ? 0.85 : 0.72;
        prop.pos.set(
          this.goosePos.x + Math.sin(this.gooseYaw) * dropFwd,
          prop.heavy ? 0.0 : 0.65,
          this.goosePos.z + Math.cos(this.gooseYaw) * dropFwd,
        );
        if (!prop.heavy) {
          prop.vel.set(Math.sin(this.gooseYaw) * 2.4, 2.3, Math.cos(this.gooseYaw) * 2.4);
        } else {
          prop.vel.set(0, 0, 0);
        }
        audio.playPickup();
        this.checkPropLocations(prop);
      }
      this.emitHud();
      return;
    }

    // 2. Check highest-priority interactive action near Goose!
    const ctx = this.findBestInteraction();
    if (!ctx) {
      // Cheeky playful nibble if nothing in reach
      audio.playPickup();
      return;
    }

    if (ctx.type === 'snatch_toupee') {
      const celeb = this.getVillager('celebrity');
      celeb.hasHat = false;
      celeb.rig.hatGroup.visible = false;
      celeb.rig.baldPatch.visible = true;
      celeb.state = 'shock';
      celeb.stateTimer = 1.4;
      celeb.graceTimer = 2.0;
      celeb.rig.setThought('!', '#fee2e2');
      audio.playVoiceChirp('gasp');
      audio.playSpringBoing();
      const wig = this.spawnProp(
        `toupee_${Date.now()}`,
        'toupee',
        '明星的油头假发',
        false,
        'celebrity',
        this.goosePos.x,
        0.9,
        this.goosePos.z,
      );
      wig.heldBy = 'goose';
      wig.resting = false;
      this.carriedPropId = wig.id;
      this.callbacks.onWhisper('哈哈！扯下明星假发了！快叼进灌木丛或扔进池塘！');
      this.emitHud();
      return;
    }

    if (ctx.type === 'snatch_sunhat') {
      const gard = this.getVillager('gardener');
      gard.hasHat = false;
      gard.rig.hatGroup.visible = false;
      gard.state = 'shock';
      gard.stateTimer = 1.25;
      gard.graceTimer = 1.8;
      gard.rig.setThought('🎩', '#fef3c7');
      audio.playVoiceChirp('angry');
      const hat = this.spawnProp(
        `sunhat_${Date.now()}`,
        'sunhat',
        '园丁老伯的草帽',
        false,
        'gardener',
        this.goosePos.x,
        0.9,
        this.goosePos.z,
      );
      hat.heldBy = 'goose';
      hat.resting = false;
      this.carriedPropId = hat.id;
      this.callbacks.onWhisper('叼走园丁草帽！他现在满脑子只想追回来！');
      this.emitHud();
      return;
    }

    if (ctx.type === 'tap') {
      this.tapOn = !this.tapOn;
      audio.playWaterTap(this.tapOn);
      if (this.tapOn) {
        this.callbacks.onWhisper('水龙头拧开了！花园小径正在喷水，园丁马上过来关！');
      } else {
        this.callbacks.onWhisper('水龙头已拧紧。');
      }
      this.emitHud();
      return;
    }

    if (ctx.type === 'gate') {
      this.gateOpen = !this.gateOpen;
      audio.playGateClack();
      this.callbacks.onWhisper(this.gateOpen ? '白栅栏门推开了！' : '咔嗒！白栅栏门已关紧！');
      this.checkGardenerLockedOut();
      this.emitHud();
      return;
    }

    if (ctx.type === 'bell') {
      audio.playBellDing();
      this.stage.bellMesh.scale.set(1.18, 0.82, 1.18);
      const waiter = this.getVillager('waiter');
      if (waiter.state !== 'shock') {
        waiter.state = 'deliver';
        waiter.stateTimer = 0.2;
        waiter.rig.setThought('🍰', '#fbf9f3');
        // Ensure a fresh cream tart is ready in Waiter's hands!
        if (!waiter.carryingPropId) {
          const fresh = this.spawnProp(
            `tart_${Date.now()}`,
            'cream_tart',
            '奶油草莓派',
            false,
            'waiter',
            waiter.pos.x,
            1.1,
            waiter.pos.z,
          );
          fresh.heldBy = 'waiter';
          fresh.resting = false;
          waiter.carryingPropId = fresh.id;
        }
        waiter.pos.set(5.4, 0, -4.1);
      }
      this.callbacks.onWhisper('叮铃！服务生端着新奶油派向明星走去了！');
      return;
    }

    if (ctx.type === 'prop' && ctx.prop) {
      const prop = ctx.prop;
      // If a villager is currently carrying it, wait; otherwise grab/drag it!
      if (prop.heldBy && prop.heldBy !== 'goose') return;
      prop.heldBy = 'goose';
      prop.resting = false;
      prop.inPond = false;
      prop.inBush = false;
      this.carriedPropId = prop.id;
      audio.playPickup();

      // If Celebrity is currently sitting on this chair -> TOPPLE HIM BACKWARDS!!
      if (prop.kind === 'chair') {
        const celeb = this.getVillager('celebrity');
        if (celeb.state === 'sit' && celeb.pos.distanceTo(prop.pos) < 1.2) {
          celeb.state = 'fallen';
          celeb.stateTimer = 3.2;
          celeb.rig.setThought('🪑', '#fee2e2');
          audio.playBananaSlip();
          audio.playVoiceChirp('gasp');
          this.particles.emitBurst(celeb.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'slip_stars', 10);
          this.callbacks.onWhisper('哈哈哈哈！一把抽走椅子，明星一屁股坐空了！');
        }
      }
      this.emitHud();
    }
  }

  private findBestInteraction():
    | { type: 'snatch_toupee' | 'snatch_sunhat' | 'tap' | 'gate' | 'bell'; label: string }
    | { type: 'prop'; prop: VillageProp; label: string }
    | null {
    if (this.carriedPropId) return null;

    const celeb = this.getVillager('celebrity');
    if (celeb.hasHat && celeb.pos.distanceTo(this.goosePos) < 1.75) {
      return { type: 'snatch_toupee', label: '左键 / E 扯下明星的假发！' };
    }

    const gard = this.getVillager('gardener');
    if (gard.hasHat && gard.pos.distanceTo(this.goosePos) < 1.65) {
      return { type: 'snatch_sunhat', label: '左键 / E 叼走园丁的草帽！' };
    }

    if (this.goosePos.distanceTo(this.stage.tapPos) < 1.75) {
      return { type: 'tap', label: this.tapOn ? '左键 / E 拧紧红水龙头' : '左键 / E 拧开红水龙头（喷水！）' };
    }

    if (this.goosePos.distanceTo(this.stage.gatePos) < 1.95) {
      return { type: 'gate', label: this.gateOpen ? '左键 / E 关上白栅栏门' : '左键 / E 推开白栅栏门' };
    }

    const bellGround = new THREE.Vector3(this.stage.bellPos.x, 0, this.stage.bellPos.z);
    if (this.goosePos.distanceTo(bellGround) < 1.85) {
      return { type: 'bell', label: '左键 / E 敲响服务铃（叫服务生端派）' };
    }

    let bestProp: VillageProp | null = null;
    let bestDist = 1.95;
    for (const p of this.props) {
      if (p.heldBy) continue;
      const d = Math.hypot(p.pos.x - this.goosePos.x, p.pos.z - this.goosePos.z);
      if (d < bestDist) {
        bestDist = d;
        bestProp = p;
      }
    }
    if (bestProp) {
      return {
        type: 'prop',
        prop: bestProp,
        label: bestProp.heavy ? `左键 / E 咬住拖拽【${bestProp.name}】` : `左键 / E 叼起【${bestProp.name}】`,
      };
    }

    // Also provide helpful context if standing right next to the secret crawl-hole while standing up!
    if (!this.gooseCrouching && this.goosePos.distanceTo(this.stage.crawlHolePos) < 1.55) {
      return null;
    }

    return null;
  }

  // ==================== STORYBOOK POLAROID SNAPSHOT (RIGHT-CLICK / F) ====================
  public snapPolaroid(): void {
    audio.playShutter(false, false);

    // Choose the funniest active subject to frame cleanly in a crisp low-angle Polaroid!
    const celeb = this.getVillager('celebrity');
    const gard = this.getVillager('gardener');
    const radio = this.findProp('radio');

    let focusPos = celeb.pos.clone();
    let focusYaw = celeb.yaw;
    let caption = '《午后大鹅闲逛记》';
    let subline = '湖畔花园与露天咖啡馆 · 侦探随拍';
    let isScoop = false;

    const celebHumiliated =
      !celeb.hasHat || celeb.isWet || celeb.isCreamed || celeb.state === 'fallen' || celeb.state === 'shock';
    const gardHumiliated = gard.state === 'locked_out' || gard.state === 'pond_despair' || !gard.hasHat;

    // Pick closest humiliated subject, or nearest subject overall
    const cDist = celeb.pos.distanceTo(this.goosePos);
    const gDist = gard.pos.distanceTo(this.goosePos);

    if (celebHumiliated && (!gardHumiliated || cDist <= gDist + 3)) {
      focusPos.copy(celeb.pos);
      focusYaw = celeb.yaw;
      isScoop = true;
      const tags: string[] = [];
      if (!celeb.hasHat) tags.push('光头现形');
      if (celeb.isCreamed) tags.push('满脸奶油派');
      if (celeb.isWet) tags.push('落汤鸡湿身');
      if (celeb.state === 'fallen') tags.push('坐空摔翻');
      caption =
        tags.length >= 2
          ? `《头版特报！明星${tags.slice(0, 2).join('+')}》`
          : `《震惊！大明星当众${tags[0] ?? '惊慌失措'}》`;
      subline = '湖畔咖啡馆独家偷拍 · 侦探大鹅供稿';
    } else if (gardHumiliated) {
      focusPos.copy(gard.pos);
      focusYaw = gard.yaw;
      isScoop = true;
      if (gard.state === 'locked_out') {
        caption = '《园丁老伯惨被大鹅锁在自家花园外》';
      } else if (gard.state === 'pond_despair') {
        caption = '《收音机漂在鸭池中央，老伯望水兴叹》';
      } else {
        caption = '《园丁老伯草帽失踪案：嫌疑人是一只鹅》';
      }
      subline = '菜园铁门外实拍 · 侦探大鹅供稿';
    } else if (radio && radio.inPond) {
      focusPos.copy(radio.pos);
      focusYaw = 0.3;
      isScoop = true;
      caption = '《谁把收音机泡进鸭子池塘了？》';
      subline = '池塘木栈道现场 · 侦探大鹅供稿';
    } else if (cDist < gDist) {
      focusPos.copy(celeb.pos);
      focusYaw = celeb.yaw;
      caption = '《大明星悠闲喝咖啡（还不知道大难临头）》';
    } else {
      focusPos.copy(gard.pos);
      focusYaw = gard.yaw;
      caption = '《园丁老伯悉心照料菜园》';
    }

    // Build a crisp low-angle telephoto Polaroid camera positioned at a 3/4 FRONT angle of the subject's face!
    const snapCam = new THREE.PerspectiveCamera(32, this.camera.aspect, 0.3, 120);
    const frontAngle = focusYaw + 0.48;
    const camOffset = new THREE.Vector3(Math.sin(frontAngle) * 5.2, 2.05, Math.cos(frontAngle) * 5.2);
    snapCam.position.copy(focusPos).add(camOffset);
    snapCam.lookAt(focusPos.x, focusPos.y + 1.05, focusPos.z);

    // Render synchronously right before toDataURL so the Polaroid is NEVER black!
    this.renderer.render(this.scene, snapCam);
    const dataUrl = this.renderer.domElement.toDataURL('image/jpeg', 0.84);
    // Restore live view immediately
    this.renderer.render(this.scene, this.camera);

    const photo: PolaroidPhoto = {
      id: `pol_${Date.now()}`,
      dataUrl,
      caption,
      subline,
      timestamp: Date.now(),
      isScoop,
    };
    this.photos.unshift(photo);
    if (this.photos.length > 18) this.photos.pop();

    this.callbacks.onPolaroidSnapped(photo);
    if (isScoop) {
      this.completeTask('snap_scoop');
    } else {
      this.callbacks.onWhisper('拍立得已显影！先整蛊让他们出糗再拍就能上《头版》哦！');
    }
    this.emitHud();
  }

  public getPhotos(): PolaroidPhoto[] {
    return this.photos;
  }

  // ==================== MAIN SIMULATION LOOP ====================
  private loop = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    this.stage.update(this.elapsed, dt, this.tapOn, this.gateOpen);
    this.stage.bellMesh.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 10));

    if (this.started) {
      this.updateGoose(dt);
      this.updateVillagers(dt);
      this.updateProps(dt);
      this.updateFlyingTarts(dt);
      this.updatePianoMood(dt);
    } else {
      // Gentle living diorama idle animation on title screen
      this.updateTitleDiorama(dt);
    }

    this.particles.update(dt);
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);

    this.hudTimer += dt;
    if (this.hudTimer >= 0.1) {
      this.hudTimer = 0;
      this.emitHud();
    }
  };

  private updateTitleDiorama(dt: number): void {
    // Gentle goose breathing & curious head turn on title screen
    this.goose.root.position.copy(this.goosePos);
    this.goose.root.rotation.y = this.gooseYaw;
    this.goose.headGroup.rotation.y = Math.sin(this.elapsed * 1.4) * 0.32;
    this.goose.neckPivot.rotation.x = 0.08 + Math.sin(this.elapsed * 2.1) * 0.05;
    this.goose.bodyGroup.position.y = 0.44 + Math.sin(this.elapsed * 2.5) * 0.015;

    // Gentle villager idle animations
    for (const v of this.villagers) {
      v.rig.root.position.copy(v.pos);
      v.rig.root.rotation.y = v.yaw;
      if (v.state === 'sit') {
        v.rig.body.position.y = -0.32;
        v.rig.leftLeg.rotation.x = -1.35;
        v.rig.rightLeg.rotation.x = -1.35;
      }
      v.rig.head.rotation.y = Math.sin(this.elapsed * 1.1 + v.patrolIdx) * 0.22;
    }
    this.updateProps(dt);
  }

  private updateGoose(dt: number): void {
    this.honkCooldown = Math.max(0, this.honkCooldown - dt);
    this.gooseHonkAnim = Math.max(0, this.gooseHonkAnim - dt);
    this.gooseReachAnim = Math.max(0, this.gooseReachAnim - dt);

    // Optional Q / R smooth camera orbit in storybook view
    if (this.cameraMode === 'storybook') {
      if (this.keys.has('KeyQ')) this.camYaw -= dt * 1.35;
      if (this.keys.has('KeyR')) this.camYaw += dt * 1.35;
    }

    this.gooseCrouching = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    // Camera-relative movement direction
    let ix = 0;
    let iz = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    this.camera.getWorldDirection(this.tmpForward);
    this.tmpForward.y = 0;
    if (this.tmpForward.lengthSq() < 0.001) this.tmpForward.set(0, 0, -1);
    this.tmpForward.normalize();
    this.tmpRight.set(-this.tmpForward.z, 0, this.tmpForward.x);

    this.tmpMove.set(0, 0, 0);
    this.tmpMove.addScaledVector(this.tmpForward, iz);
    this.tmpMove.addScaledVector(this.tmpRight, ix);

    const carried = this.findProp(this.carriedPropId);
    const baseSpeed = carried?.heavy ? 3.55 : this.gooseCrouching ? 3.9 : this.gooseInPond ? 4.3 : 5.6;

    if (this.tmpMove.lengthSq() > 0.001) {
      this.tmpMove.normalize();
      this.gooseVel.lerp(this.tmpMove.multiplyScalar(baseSpeed), Math.min(1, dt * 14));
      const targetYaw = Math.atan2(this.gooseVel.x, this.gooseVel.z);
      this.gooseYaw = this.lerpAngle(this.gooseYaw, targetYaw, Math.min(1, dt * 13));
    } else {
      this.gooseVel.lerp(new THREE.Vector3(0, 0, 0), Math.min(1, dt * 14));
    }

    // Apply collision-safe movement (with crouch-under crawl-hole support!)
    const nextX = this.goosePos.x + this.gooseVel.x * dt;
    const nextZ = this.goosePos.z + this.gooseVel.z * dt;
    const resolved = this.resolveEntityCollision(nextX, nextZ, 0.34, true, this.gooseCrouching);
    this.goosePos.x = resolved.x;
    this.goosePos.z = resolved.z;

    // Check Pond swimming & Bush hiding
    const wasInPond = this.gooseInPond;
    this.gooseInPond = this.isPointInPond(this.goosePos.x, this.goosePos.z);
    if (this.gooseInPond && !wasInPond) {
      audio.playPoolSplash();
      this.particles.emitBurst(this.goosePos.clone().add(new THREE.Vector3(0, 0.2, 0)), 'splash', 8);
    }

    this.gooseInBush = false;
    for (const b of this.stage.bushes) {
      const d = Math.hypot(this.goosePos.x - b.pos.x, this.goosePos.z - b.pos.z);
      if (d < b.radius) {
        if (this.gooseCrouching) this.gooseInBush = true;
        // Subtle bush rustle when Goose moves through!
        if (this.gooseVel.length() > 0.5) {
          b.mesh.rotation.z = Math.sin(this.elapsed * 22) * 0.07;
        } else {
          b.mesh.rotation.z *= 0.85;
        }
      } else {
        b.mesh.rotation.z *= 0.88;
      }
    }

    // Expressive Goose Procedural Animation!
    const speed = this.gooseVel.length();
    if (speed > 0.3) {
      this.gooseWalkPhase += dt * (this.gooseCrouching ? 10.5 : 14.5);
      this.gooseFootstepTimer -= dt;
      if (this.gooseFootstepTimer <= 0) {
        this.gooseFootstepTimer = this.gooseInPond ? 0.34 : this.gooseCrouching ? 0.28 : 0.2;
        if (!this.gooseInPond) {
          audio.playFootstep(this.gooseCrouching, false);
        } else {
          this.particles.emitBurst(this.goosePos.clone().add(new THREE.Vector3(0, 0.08, 0)), 'bubbles', 2);
        }
      }
    }

    this.goose.root.position.set(this.goosePos.x, this.gooseInPond ? -0.1 : 0, this.goosePos.z);
    this.goose.root.rotation.y = this.gooseYaw;

    // Feet waddle
    const footSwing = speed > 0.25 ? Math.sin(this.gooseWalkPhase) * 0.65 : 0;
    this.goose.leftFoot.rotation.x = footSwing;
    this.goose.rightFoot.rotation.x = -footSwing;

    // Plump body waddle & crouch dip
    const targetBodyY = this.gooseCrouching ? 0.34 : 0.44 + (speed > 0.3 ? Math.abs(Math.sin(this.gooseWalkPhase)) * 0.045 : 0);
    this.goose.bodyGroup.position.y += (targetBodyY - this.goose.bodyGroup.position.y) * Math.min(1, dt * 14);
    this.goose.bodyGroup.rotation.z = speed > 0.25 ? Math.sin(this.gooseWalkPhase) * 0.09 : 0;

    // Wings flap joyfully when sprinting or honking!
    const wingLift =
      this.gooseHonkAnim > 0
        ? 0.62
        : !this.gooseCrouching && speed > 4.2
          ? 0.28 + Math.sin(this.gooseWalkPhase * 1.4) * 0.16
          : 0.05;
    this.goose.leftWing.rotation.z = -wingLift;
    this.goose.rightWing.rotation.z = wingLift;

    // Graceful neck articulation (duck low on Shift, lean forward on bite/reach, stretch tall on HONK!)
    const targetNeckX =
      this.gooseHonkAnim > 0
        ? -0.22
        : this.gooseReachAnim > 0
          ? 0.85
          : this.gooseCrouching
            ? 1.05
            : carried?.heavy
              ? 0.55
              : 0.12;
    this.goose.neckPivot.rotation.x += (targetNeckX - this.goose.neckPivot.rotation.x) * Math.min(1, dt * 16);

    // Beak opens wide on HONK!
    const beakOpen = this.gooseHonkAnim > 0 ? Math.sin((this.gooseHonkAnim / 0.34) * Math.PI) : 0;
    this.goose.upperBeak.rotation.x = -beakOpen * 0.38;
    this.goose.lowerBeak.rotation.x = beakOpen * 0.45;

    // Subtle crisp white HONK ripple ring!
    if (this.gooseHonkAnim > 0) {
      const p = 1 - this.gooseHonkAnim / 0.34;
      this.goose.honkRing.scale.setScalar(1 + p * 3.8);
      (this.goose.honkRing.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.75;
    } else {
      (this.goose.honkRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }
  }

  // ==================== REACTIVE CAT-AND-MOUSE VILLAGER AI ====================
  private updateVillagers(dt: number): void {
    const celeb = this.getVillager('celebrity');
    const gard = this.getVillager('gardener');
    const waiter = this.getVillager('waiter');

    this.updateGardenerAI(gard, dt);
    this.updateCelebrityAI(celeb, dt);
    this.updateWaiterAI(waiter, celeb, dt);

    // Animate all 3 villagers smoothly
    for (const v of this.villagers) {
      v.graceTimer = Math.max(0, v.graceTimer - dt);
      v.rig.root.position.copy(v.pos);
      v.rig.root.rotation.y = v.yaw;

      // Wet check: anyone walking through the active sprinkler splash zone gets SOAKED!
      if (
        this.tapOn &&
        Math.hypot(v.pos.x - this.stage.splashCenter.x, v.pos.z - this.stage.splashCenter.z) < this.stage.splashRadius
      ) {
        if (!v.isWet) {
          v.isWet = true;
          v.rig.wetDrops.visible = true;
          audio.playPoolSplash();
          audio.playVoiceChirp('gasp');
          this.particles.emitBurst(v.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'splash', 12);
          if (v.role === 'celebrity') {
            v.state = 'wet_shake';
            v.stateTimer = 3.2;
            v.rig.setThought('💧', '#e0f2fe');
            this.completeTask('wet_celebrity');
            this.callbacks.onWhisper('哈哈！明星被花园喷水淋成落汤鸡了！快右键/F抓拍！');
          }
        }
      }

      // Apply expressive procedural pose per state
      this.animateVillagerRig(v, dt);
    }
  }

  private updateGardenerAI(g: VillagerEntity, dt: number): void {
    if (g.state === 'shock') {
      g.stateTimer -= dt;
      if (g.stateTimer <= 0) g.state = 'patrol';
      return;
    }

    const insideGarden = this.isPointInGarden(g.pos.x, g.pos.z);

    // Check if Gardener is locked outside his garden while the gate is CLOSED!
    if (!insideGarden && !this.gateOpen) {
      g.state = 'locked_out';
      g.rig.setThought('🔒', '#fee2e2');
      // Walk up to the outside of the closed White Garden Gate & rattle it!
      const gateOutside = new THREE.Vector3(-0.62, 0, -3.65);
      const dist = this.moveVillagerToward(g, gateOutside, 2.35, dt);
      if (dist < 0.35) {
        g.yaw = this.lerpAngle(g.yaw, -Math.PI / 2, Math.min(1, dt * 8));
        this.completeTask('lock_gardener');
      }
      return;
    }

    // If previously locked out and gate opens again, celebrate & head back in!
    if (g.state === 'locked_out' && this.gateOpen) {
      g.state = 'patrol';
      g.rig.setThought('', '#fbf9f3');
    }

    // Priority 1: If Water Tap is ON and reachable -> march over and shut it off!
    if (this.tapOn && (insideGarden || this.gateOpen)) {
      g.state = 'fix_tap';
      g.rig.setThought('💧', '#e0f2fe');
      const tapStand = new THREE.Vector3(-8.45, 0, -4.4);
      const d = this.moveVillagerWithGateRouting(g, tapStand, 2.7, dt);
      if (d < 0.45) {
        g.yaw = this.lerpAngle(g.yaw, -Math.PI / 2, Math.min(1, dt * 8));
        g.stateTimer += dt;
        if (g.stateTimer > 2.2) {
          this.tapOn = false;
          audio.playWaterTap(false);
          g.stateTimer = 0;
          g.state = 'patrol';
          g.rig.setThought('', '#fbf9f3');
        }
      } else {
        g.stateTimer = 0;
      }
      return;
    }

    // Priority 2: If carrying his stolen item back home -> neatly place it back!
    if (g.carryingPropId) {
      const prop = this.findProp(g.carryingPropId);
      if (!prop) {
        g.carryingPropId = null;
        g.state = 'patrol';
        return;
      }
      g.state = 'return_item';
      const returnTarget = prop.kind === 'sunhat' ? new THREE.Vector3(-6.2, 0, -4.2) : prop.homePos.clone().add(new THREE.Vector3(0, 0, 1.05));
      const d = this.moveVillagerWithGateRouting(g, returnTarget, 2.4, dt);
      if (d < 0.55) {
        if (prop.kind === 'sunhat') {
          g.hasHat = true;
          g.rig.hatGroup.visible = true;
          this.scene.remove(prop.mesh);
          this.props = this.props.filter((p) => p.id !== prop.id);
        } else {
          prop.heldBy = null;
          prop.pos.copy(prop.homePos);
          prop.resting = true;
          prop.vel.set(0, 0, 0);
        }
        g.carryingPropId = null;
        g.state = 'patrol';
        g.rig.setThought('', '#fbf9f3');
        audio.playPickup();
      }
      return;
    }

    // Priority 3: Check if any of Gardener's prized items (Radio / Sunhat / Keys) are displaced or stolen!
    const displaced = this.props.find(
      (p) =>
        p.owner === 'gardener' &&
        (p.heldBy === 'goose' || p.pos.distanceTo(p.homePos) > 1.35) &&
        !p.inBush,
    );
    if (displaced) {
      if (displaced.inPond) {
        // Despair at the wooden dock edge waving hands!!
        g.state = 'pond_despair';
        g.rig.setThought(displaced.kind === 'radio' ? '📻' : '🎩', '#fef3c7');
        const dockEdge = new THREE.Vector3(-4.2, 0, 4.4);
        const d = this.moveVillagerWithGateRouting(g, dockEdge, 2.55, dt);
        if (d < 0.5) {
          g.yaw = this.lerpAngle(g.yaw, -Math.PI / 2, Math.min(1, dt * 8));
        }
        return;
      }

      if (displaced.heldBy === 'goose' && !this.gooseInBush) {
        g.state = 'chase_goose';
        g.rig.setThought('!', '#fee2e2');
        const chasePt = this.goosePos.clone();
        this.clampOutOfPond(chasePt);
        const d = this.moveVillagerWithGateRouting(g, chasePt, 3.35, dt);
        if (d < 1.15 && g.graceTimer <= 0 && !this.gooseInPond) {
          // Politely reclaim item from Goose!
          this.carriedPropId = null;
          displaced.heldBy = 'gardener';
          g.carryingPropId = displaced.id;
          g.state = 'return_item';
          audio.playVoiceChirp('angry');
          this.callbacks.onWhisper('园丁老伯把东西抢回去了！试试钻洞或绕灌木甩开他！');
        }
        return;
      }

      if (!displaced.heldBy) {
        g.state = 'fetch_item';
        g.rig.setThought('?', '#fbf9f3');
        const d = this.moveVillagerWithGateRouting(g, displaced.pos, 2.55, dt);
        if (d < 0.85) {
          displaced.heldBy = 'gardener';
          g.carryingPropId = displaced.id;
          g.state = 'return_item';
        }
        return;
      }
    }

    // Priority 4: Investigate a Goose HONK!
    if (g.state === 'investigate') {
      g.stateTimer -= dt;
      const d = this.moveVillagerWithGateRouting(g, g.targetPos, 2.45, dt);
      if (d < 0.7 || g.stateTimer <= 0) {
        g.state = 'patrol';
        g.rig.setThought('', '#fbf9f3');
      }
      return;
    }

    // Default: Calmly tend his vegetable garden!
    g.state = 'patrol';
    g.rig.setThought('', '#fbf9f3');
    const wp = g.waypoints[g.patrolIdx % g.waypoints.length];
    const d = this.moveVillagerWithGateRouting(g, wp, 1.7, dt);
    if (d < 0.45) {
      g.stateTimer -= dt;
      if (g.stateTimer <= 0) {
        g.patrolIdx = (g.patrolIdx + 1) % g.waypoints.length;
        g.stateTimer = 2.4;
      }
    }
  }

  private updateCelebrityAI(c: VillagerEntity, dt: number): void {
    // Timed comedic states
    if (c.state === 'shock' || c.state === 'fallen' || c.state === 'wet_shake' || c.state === 'cream_blind') {
      c.stateTimer -= dt;
      if (c.stateTimer <= 0) {
        c.state = 'idle';
        c.rig.setThought('', '#fbf9f3');
      }
      return;
    }

    // Returning reclaimed item
    if (c.carryingPropId) {
      const prop = this.findProp(c.carryingPropId);
      if (!prop) {
        c.carryingPropId = null;
        c.state = 'idle';
        return;
      }
      if (prop.kind === 'toupee' || prop.kind === 'shades') {
        // Put wig or shades straight back onto Celebrity's head/face!
        if (prop.kind === 'toupee') {
          c.hasHat = true;
          c.rig.hatGroup.visible = true;
          c.rig.baldPatch.visible = false;
        } else {
          c.hasShades = true;
          c.rig.shadesGroup.visible = true;
        }
        this.scene.remove(prop.mesh);
        this.props = this.props.filter((p) => p.id !== prop.id);
        c.carryingPropId = null;
        c.state = 'idle';
        c.rig.setThought('', '#fbf9f3');
        return;
      }
      const d = this.moveVillagerToward(c, prop.homePos.clone().add(new THREE.Vector3(0, 0, 0.9)), 2.4, dt);
      if (d < 0.65) {
        prop.heldBy = null;
        prop.pos.copy(prop.homePos);
        prop.resting = true;
        c.carryingPropId = null;
        c.state = 'idle';
        c.rig.setThought('', '#fbf9f3');
      }
      return;
    }

    // Priority 1: Chase stolen Toupee, Trophy, or Shades!
    const stolen = this.props.find(
      (p) =>
        p.owner === 'celebrity' &&
        p.kind !== 'chair' &&
        (p.heldBy === 'goose' || p.pos.distanceTo(p.homePos) > 1.5) &&
        !p.inBush &&
        !p.inPond,
    );
    if (stolen) {
      if (stolen.heldBy === 'goose' && !this.gooseInBush) {
        c.state = 'chase_goose';
        c.rig.setThought(stolen.kind === 'toupee' ? '🎩' : '!', '#fee2e2');
        const target = this.goosePos.clone();
        this.clampOutOfPond(target);
        const d = this.moveVillagerToward(c, target, 3.2, dt);
        if (d < 1.15 && c.graceTimer <= 0 && !this.gooseInPond) {
          this.carriedPropId = null;
          stolen.heldBy = 'celebrity';
          c.carryingPropId = stolen.id;
          audio.playVoiceChirp('angry');
        }
        return;
      } else if (!stolen.heldBy) {
        c.state = 'fetch_item';
        c.rig.setThought('?', '#fbf9f3');
        const d = this.moveVillagerToward(c, stolen.pos, 2.55, dt);
        if (d < 0.85) {
          stolen.heldBy = 'celebrity';
          c.carryingPropId = stolen.id;
        }
        return;
      }
    }

    // Priority 2: Investigate Goose HONK! (Lets player lure Celebrity across the sprinkler splash zone!)
    if (c.state === 'investigate') {
      c.stateTimer -= dt;
      const d = this.moveVillagerToward(c, c.targetPos, 2.45, dt);
      if (d < 0.7 || c.stateTimer <= 0) {
        c.state = 'idle';
        c.rig.setThought('', '#fbf9f3');
      }
      return;
    }

    // Default: Return to Café Chair and sit smugly!
    const chair = this.findProp('chair');
    const seatSpot = new THREE.Vector3(6.4, 0, 0.55);
    if (c.state === 'sit') {
      // If chair got dragged away while sitting, stay upright/fall!
      if (!chair || chair.pos.distanceTo(seatSpot) > 0.9) {
        c.state = 'idle';
      }
      return;
    }

    const d = this.moveVillagerToward(c, seatSpot, 2.1, dt);
    if (d < 0.35) {
      c.yaw = this.lerpAngle(c.yaw, Math.PI, Math.min(1, dt * 8));
      if (chair && chair.pos.distanceTo(seatSpot) < 0.85 && !chair.heldBy) {
        c.state = 'sit';
      } else {
        // Chair was pulled away -> tries to sit on thin air and falls backward!!
        c.state = 'fallen';
        c.stateTimer = 3.0;
        c.rig.setThought('🪑', '#fee2e2');
        audio.playBananaSlip();
        audio.playVoiceChirp('gasp');
        this.particles.emitBurst(c.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'slip_stars', 10);
      }
    }
  }

  private updateWaiterAI(w: VillagerEntity, celeb: VillagerEntity, dt: number): void {
    if (w.state === 'shock') {
      w.stateTimer -= dt;
      if (w.stateTimer <= 0) {
        w.state = 'deliver';
        w.rig.setThought('', '#fbf9f3');
      }
      return;
    }

    const counterStand = new THREE.Vector3(5.4, 0, -4.05);
    const serveSpot = new THREE.Vector3(5.55, 0, -1.25);

    if (w.carryingPropId) {
      // Walk steadily from Counter to Celebrity Table carrying fresh Cream Tart!
      w.state = 'deliver';
      const d = this.moveVillagerToward(w, serveSpot, 1.85, dt);
      if (d < 0.45) {
        w.stateTimer += dt;
        // Pause politely beside Celebrity for 2.6s (generous comedy window to HONK!) before heading back for another tart
        w.yaw = this.lerpAngle(w.yaw, Math.atan2(celeb.pos.x - w.pos.x, celeb.pos.z - w.pos.z), Math.min(1, dt * 8));
        if (w.stateTimer > 2.6) {
          const tart = this.findProp(w.carryingPropId);
          if (tart) {
            this.scene.remove(tart.mesh);
            this.props = this.props.filter((p) => p.id !== tart.id);
          }
          w.carryingPropId = null;
          w.stateTimer = 0;
        }
      } else {
        w.stateTimer = 0;
      }
    } else {
      // Walk back to Café Counter to pick up a fresh Cream Tart!
      const d = this.moveVillagerToward(w, counterStand, 2.05, dt);
      if (d < 0.45) {
        w.stateTimer += dt;
        if (w.stateTimer > 1.6) {
          const fresh = this.spawnProp(
            `tart_${Date.now()}`,
            'cream_tart',
            '奶油草莓派',
            false,
            'waiter',
            w.pos.x,
            1.1,
            w.pos.z,
          );
          fresh.heldBy = 'waiter';
          fresh.resting = false;
          w.carryingPropId = fresh.id;
          w.stateTimer = 0;
        }
      }
    }
  }

  private moveVillagerWithGateRouting(v: VillagerEntity, dest: THREE.Vector3, speed: number, dt: number): number {
    const startIn = this.isPointInGarden(v.pos.x, v.pos.z);
    const destIn = this.isPointInGarden(dest.x, dest.z);
    if (startIn !== destIn) {
      // Route cleanly through the White Garden Gate!
      const gateWay = startIn ? new THREE.Vector3(-0.7, 0, -3.65) : new THREE.Vector3(-2.1, 0, -3.65);
      if (Math.abs(v.pos.x - -1.4) > 0.75 || Math.abs(v.pos.z - -3.65) > 0.85) {
        const approach = startIn ? new THREE.Vector3(-2.05, 0, -3.65) : new THREE.Vector3(-0.75, 0, -3.65);
        if (v.pos.distanceTo(approach) > 0.45) {
          this.moveVillagerToward(v, approach, speed, dt);
          return v.pos.distanceTo(dest);
        }
      }
      this.moveVillagerToward(v, gateWay, speed, dt);
      return v.pos.distanceTo(dest);
    }
    return this.moveVillagerToward(v, dest, speed, dt);
  }

  private moveVillagerToward(v: VillagerEntity, dest: THREE.Vector3, speed: number, dt: number): number {
    const dx = dest.x - v.pos.x;
    const dz = dest.z - v.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.12) return dist;

    const nx = dx / dist;
    const nz = dz / dist;
    const step = Math.min(dist, speed * dt);
    const nextX = v.pos.x + nx * step;
    const nextZ = v.pos.z + nz * step;

    // Humans cannot wade into the Pond or crouch under the Secret Crawl-Hole!
    const clamped = this.resolveEntityCollision(nextX, nextZ, 0.42, false, false);
    if (!this.isPointInPond(clamped.x, clamped.z)) {
      v.pos.x = clamped.x;
      v.pos.z = clamped.z;
    }

    const desiredYaw = Math.atan2(nx, nz);
    v.yaw = this.lerpAngle(v.yaw, desiredYaw, Math.min(1, dt * 10));
    v.walkCycle += dt * speed * 3.8;
    return Math.hypot(dest.x - v.pos.x, dest.z - v.pos.z);
  }

  private animateVillagerRig(v: VillagerEntity, dt: number): void {
    const r = v.rig;
    // Reset default transforms softly
    let targetBodyY = 0;
    let targetBodyX = 0;
    let lArmX = 0;
    let rArmX = 0;
    let lLegX = 0;
    let rLegX = 0;

    if (v.state === 'sit') {
      targetBodyY = -0.32;
      lLegX = -1.35;
      rLegX = -1.35;
      lArmX = -0.55;
      rArmX = -0.55;
    } else if (v.state === 'fallen') {
      targetBodyY = -0.52;
      targetBodyX = -1.38;
      lLegX = -0.5 + Math.sin(this.elapsed * 14) * 0.45;
      rLegX = -0.5 - Math.sin(this.elapsed * 14) * 0.45;
      lArmX = -1.8 + Math.sin(this.elapsed * 12) * 0.35;
      rArmX = -1.8 - Math.sin(this.elapsed * 12) * 0.35;
    } else if (v.state === 'fix_tap' && v.pos.distanceTo(new THREE.Vector3(-8.45, 0, -4.4)) < 0.7) {
      targetBodyX = 0.58; // Bending down over the water tap!
      lArmX = -0.9;
      rArmX = -0.9 + Math.sin(this.elapsed * 11) * 0.25;
    } else if (v.state === 'shock' || v.state === 'wet_shake' || v.state === 'cream_blind') {
      targetBodyY = Math.abs(Math.sin(this.elapsed * 12)) * 0.14;
      lArmX = -2.4 + Math.sin(this.elapsed * 18) * 0.3;
      rArmX = -2.4 - Math.sin(this.elapsed * 18) * 0.3;
    } else if (v.state === 'locked_out' || v.state === 'pond_despair') {
      lArmX = -1.4 + Math.sin(this.elapsed * 11) * 0.55;
      rArmX = -1.4 - Math.sin(this.elapsed * 11) * 0.55;
    } else {
      // Walking or chasing swing
      const sw = Math.sin(v.walkCycle);
      const isChasing = v.state === 'chase_goose';
      lLegX = sw * (isChasing ? 0.65 : 0.42);
      rLegX = -sw * (isChasing ? 0.65 : 0.42);
      if (v.carryingPropId) {
        lArmX = -1.1;
        rArmX = -1.1;
      } else if (isChasing) {
        lArmX = -1.6 + sw * 0.45;
        rArmX = -1.6 - sw * 0.45;
      } else {
        lArmX = -sw * 0.35;
        rArmX = sw * 0.35;
      }
    }

    const k = Math.min(1, dt * 12);
    r.body.position.y += (targetBodyY - r.body.position.y) * k;
    r.body.rotation.x += (targetBodyX - r.body.rotation.x) * k;
    r.leftArm.rotation.x += (lArmX - r.leftArm.rotation.x) * k;
    r.rightArm.rotation.x += (rArmX - r.rightArm.rotation.x) * k;
    r.leftLeg.rotation.x += (lLegX - r.leftLeg.rotation.x) * k;
    r.rightLeg.rotation.x += (rLegX - r.rightLeg.rotation.x) * k;
  }

  // ==================== PROPS & FLYING CREAM TART PHYSICS ====================
  private updateProps(dt: number): void {
    const beakWorld = new THREE.Vector3();
    this.goose.beakSocket.getWorldPosition(beakWorld);

    for (const p of this.props) {
      if (p.heldBy === 'goose') {
        if (p.heavy) {
          // Physical dragging slightly ahead of beak on the ground!
          const anchorX = this.goosePos.x + Math.sin(this.gooseYaw) * 0.85;
          const anchorZ = this.goosePos.z + Math.cos(this.gooseYaw) * 0.85;
          p.pos.x += (anchorX - p.pos.x) * Math.min(1, dt * 11);
          p.pos.z += (anchorZ - p.pos.z) * Math.min(1, dt * 11);
          p.pos.y = this.isPointInPond(p.pos.x, p.pos.z) ? 0.04 : 0.0;
          p.rotY = this.lerpAngle(p.rotY, this.gooseYaw, Math.min(1, dt * 8));
          // Check if dragged straight into the Pond!
          this.checkPropLocations(p);
        } else {
          p.pos.copy(beakWorld);
          p.rotY = this.gooseYaw;
        }
        p.mesh.position.copy(p.pos);
        p.mesh.rotation.y = p.rotY;
        continue;
      }

      if (p.heldBy) {
        const holder = this.getVillager(p.heldBy);
        const hPos = new THREE.Vector3();
        holder.rig.handSocket.getWorldPosition(hPos);
        p.pos.copy(hPos);
        p.mesh.position.copy(p.pos);
        p.mesh.rotation.y = holder.yaw;
        continue;
      }

      // Free ground/floating physics (only when NOT cleanly resting on a table!)
      if (!p.resting) {
        p.vel.y -= 14.5 * dt;
        p.pos.addScaledVector(p.vel, dt);
        const groundY = p.inPond ? 0.04 : 0.0;
        if (p.pos.y <= groundY) {
          p.pos.y = groundY;
          p.vel.y = 0;
          p.vel.x *= 0.72;
          p.vel.z *= 0.72;
          if (Math.hypot(p.vel.x, p.vel.z) < 0.08) {
            p.vel.set(0, 0, 0);
            p.resting = true;
            this.checkPropLocations(p);
          }
        }
      }

      // Gentle buoyant bobbing if floating in the Duck Pond!
      if (p.inPond) {
        p.mesh.position.set(p.pos.x, 0.06 + Math.sin(this.elapsed * 3.1 + p.pos.x) * 0.03, p.pos.z);
        p.mesh.rotation.z = Math.sin(this.elapsed * 2.2 + p.pos.z) * 0.08;
      } else {
        p.mesh.position.copy(p.pos);
        p.mesh.rotation.z = 0;
      }
      p.mesh.rotation.y = p.rotY;

      // Subtle music notes floating off the Gardener's Radio when on land!
      if (p.kind === 'radio' && !p.inPond && Math.random() < dt * 1.4) {
        this.particles.emitBurst(p.pos.clone().add(new THREE.Vector3(0, 0.36, 0)), 'notes', 1);
      }
    }
  }

  private checkPropLocations(p: VillageProp): void {
    const nowPond = this.isPointInPond(p.pos.x, p.pos.z);
    if (nowPond && !p.inPond) {
      p.inPond = true;
      audio.playPoolSplash();
      this.particles.emitBurst(p.pos.clone().add(new THREE.Vector3(0, 0.15, 0)), 'splash', 14);
      if (p.kind === 'radio') {
        this.completeTask('radio_pond');
        this.callbacks.onWhisper('扑通！园丁的红收音机掉进鸭子池塘里了！');
      }
      if (p.kind === 'toupee') {
        this.completeTask('steal_toupee');
        this.callbacks.onWhisper('哈哈！明星的假发漂在池塘水面上了！');
      }
    }

    p.inBush = this.stage.bushes.some((b) => Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z) < b.radius + 0.15);
    if (p.inBush && p.kind === 'toupee') {
      this.completeTask('steal_toupee');
      this.callbacks.onWhisper('漂亮！明星假发成功藏进灌木丛了！');
    }
  }

  private updateFlyingTarts(dt: number): void {
    for (let i = this.flyingTarts.length - 1; i >= 0; i--) {
      const ft = this.flyingTarts[i];
      ft.t += dt / ft.duration;
      const t = Math.min(1, ft.t);
      ft.mesh.position.lerpVectors(ft.start, ft.end, t);
      ft.mesh.position.y += Math.sin(t * Math.PI) * 1.6;
      ft.mesh.rotation.x += dt * 12;

      if (t >= 1) {
        this.scene.remove(ft.mesh);
        this.flyingTarts.splice(i, 1);
        audio.playPieSplat();
        this.particles.emitBurst(ft.end.clone(), 'cream', 16);
        this.screenShake = 0.2;

        if (ft.targetCeleb) {
          const celeb = this.getVillager('celebrity');
          celeb.isCreamed = true;
          celeb.rig.creamSplat.visible = true;
          celeb.state = 'cream_blind';
          celeb.stateTimer = 4.2;
          celeb.rig.setThought('🍰', '#fef3c7');
          audio.playVoiceChirp('gasp');
          this.completeTask('tart_face');
          this.callbacks.onWhisper('啪叽!! 奶油草莓派精准糊明星一脸！快右键/F拍立得！');
        }
      }
    }
  }

  private checkGardenerLockedOut(): void {
    const g = this.getVillager('gardener');
    if (!this.gateOpen && !this.isPointInGarden(g.pos.x, g.pos.z)) {
      this.completeTask('lock_gardener');
      this.callbacks.onWhisper('咔嗒！园丁老伯被你锁在花园白栅栏门外了！');
    }
  }

  // ==================== REACTIVE DEBUSSY SOLO PIANO ====================
  private updatePianoMood(dt: number): void {
    const anyChasing = this.villagers.some((v) => v.state === 'chase_goose');
    const anyAlert = this.villagers.some(
      (v) => v.state === 'investigate' || v.state === 'fix_tap' || v.state === 'locked_out' || v.state === 'pond_despair',
    );
    const moving = this.gooseVel.length() > 0.5;
    const mood = anyChasing ? 'chase' : anyAlert || this.carriedPropId ? 'mischief' : moving ? 'sneak' : 'calm';
    audio.tickGoosePiano(dt, mood);
  }

  // ==================== LOW-ANGLE TELEPHOTO & OVER-THE-SHOULDER CAMERA ====================
  private updateCamera(dt: number): void {
    if (!this.started) {
      // Serene low-angle storybook vista framing the Detective Goose proudly above the title card!
      const angle = 0.24 + Math.sin(this.elapsed * 0.2) * 0.12;
      const dist = 14.8;
      const targetPos = new THREE.Vector3(
        this.goosePos.x + Math.sin(angle) * dist + 1.2,
        5.8,
        this.goosePos.z + Math.cos(angle) * dist + 1.4,
      );
      const targetLook = new THREE.Vector3(this.goosePos.x + 1.1, 0.2, this.goosePos.z - 0.6);
      this.camPosSmooth.lerp(targetPos, Math.min(1, dt * 4));
      this.camLookSmooth.lerp(targetLook, Math.min(1, dt * 4));
      this.camera.position.copy(this.camPosSmooth);
      this.camera.lookAt(this.camLookSmooth);
      return;
    }

    if (this.cameraMode === 'shoulder') {
      // Close intimate 3rd-person Over-the-Shoulder camera behind Detective Goose!
      const backX = -Math.sin(this.gooseYaw) * 5.4;
      const backZ = -Math.cos(this.gooseYaw) * 5.4;
      const desiredPos = new THREE.Vector3(this.goosePos.x + backX, 2.35, this.goosePos.z + backZ);
      const desiredLook = new THREE.Vector3(
        this.goosePos.x + Math.sin(this.gooseYaw) * 2.6,
        0.95,
        this.goosePos.z + Math.cos(this.gooseYaw) * 2.6,
      );
      this.camPosSmooth.lerp(desiredPos, Math.min(1, dt * 5.5));
      this.camLookSmooth.lerp(desiredLook, Math.min(1, dt * 7.5));
    } else {
      // Iconic Untitled-Goose-Game Low Telephoto Camera (~22° elevation, 27° FOV)!
      // Gently leads focus toward nearest reacting villager so comedy stays framed beautifully!
      const focus = this.goosePos.clone();
      let closestActive: VillagerEntity | null = null;
      let bestD = 8.5;
      for (const v of this.villagers) {
        const d = v.pos.distanceTo(this.goosePos);
        if (d < bestD && v.state !== 'patrol' && v.state !== 'sit') {
          bestD = d;
          closestActive = v;
        }
      }
      if (closestActive) {
        focus.lerp(closestActive.pos, 0.24);
      }

      const horiz = this.camDist;
      const height = this.camDist * 0.415; // ~22.5° elevation — tall charming silhouettes, ZERO bird's-eye look!
      const desiredPos = new THREE.Vector3(
        focus.x + Math.sin(this.camYaw) * horiz,
        height,
        focus.z + Math.cos(this.camYaw) * horiz,
      );
      const desiredLook = new THREE.Vector3(focus.x, 0.85, focus.z - 0.35);

      this.camPosSmooth.lerp(desiredPos, Math.min(1, dt * 6.5));
      this.camLookSmooth.lerp(desiredLook, Math.min(1, dt * 7.5));
    }

    this.camera.position.copy(this.camPosSmooth);
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt);
      this.camera.position.x += (Math.random() - 0.5) * this.screenShake * 0.5;
      this.camera.position.y += (Math.random() - 0.5) * this.screenShake * 0.5;
    }
    this.camera.lookAt(this.camLookSmooth);
  }

  // ==================== COLLISION & SPATIAL HELPERS ====================
  private resolveEntityCollision(
    x: number,
    z: number,
    radius: number,
    isGoose: boolean,
    crouching: boolean,
  ): { x: number; z: number } {
    let rx = THREE.MathUtils.clamp(x, this.stage.bounds.minX + radius, this.stage.bounds.maxX - radius);
    let rz = THREE.MathUtils.clamp(z, this.stage.bounds.minZ + radius, this.stage.bounds.maxZ - radius);

    for (const c of this.stage.colliders) {
      if (this.shouldSkipCollider(c, isGoose, crouching)) continue;
      const closestX = THREE.MathUtils.clamp(rx, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(rz, c.minZ, c.maxZ);
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          rx += (dx / dist) * push;
          rz += (dz / dist) * push;
        } else {
          // Inside AABB fallback: push along shallowest axis
          const penL = Math.abs(rx - c.minX);
          const penR = Math.abs(c.maxX - rx);
          const penT = Math.abs(rz - c.minZ);
          const penB = Math.abs(c.maxZ - rz);
          const m = Math.min(penL, penR, penT, penB);
          if (m === penL) rx = c.minX - radius;
          else if (m === penR) rx = c.maxX + radius;
          else if (m === penT) rz = c.minZ - radius;
          else rz = c.maxZ + radius;
        }
      }
    }
    return { x: rx, z: rz };
  }

  private shouldSkipCollider(c: VillageCollider, isGoose: boolean, crouching: boolean): boolean {
    if (c.dynamicGate && this.gateOpen) return true;
    if (c.allowCrouchUnder && isGoose && crouching) return true;
    return false;
  }

  private isPointInPond(x: number, z: number): boolean {
    const p = this.stage.pondBounds;
    return x > p.minX + 0.15 && x < p.maxX - 0.15 && z > p.minZ + 0.15 && z < p.maxZ - 0.15;
  }

  private isPointInGarden(x: number, z: number): boolean {
    const g = this.stage.gardenBounds;
    return x > g.minX && x < g.maxX && z > g.minZ && z < g.maxZ;
  }

  private clampOutOfPond(pt: THREE.Vector3): void {
    const p = this.stage.pondBounds;
    if (pt.x < p.maxX + 0.5 && pt.z > p.minZ - 0.5) {
      pt.x = Math.max(pt.x, p.maxX + 0.65);
    }
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  private syncMeshesImmediate(): void {
    this.goose.root.position.copy(this.goosePos);
    this.goose.root.rotation.y = this.gooseYaw;
    for (const v of this.villagers) {
      v.rig.root.position.copy(v.pos);
      v.rig.root.rotation.y = v.yaw;
    }
  }

  private emitHud(): void {
    const carried = this.findProp(this.carriedPropId);
    let promptText: string | null = null;
    if (carried) {
      promptText = carried.heavy
        ? `正在拖拽【${carried.name}】· 再按 左键/E 松嘴`
        : `嘴里叼着【${carried.name}】· 再按 左键/E 丢下`;
    } else {
      const best = this.findBestInteraction();
      if (best) {
        promptText = best.label;
      } else if (!this.gooseCrouching && this.goosePos.distanceTo(this.stage.crawlHolePos) < 1.65) {
        promptText = '按住 Shift 低头钻过树篱暗洞！';
      }
    }

    const completedCount = this.tasks.filter((t) => t.done).length;
    this.callbacks.onHudUpdate({
      started: this.started,
      cameraMode: this.cameraMode,
      crouching: this.gooseCrouching,
      inBush: this.gooseInBush,
      inPond: this.gooseInPond,
      carryingLabel: carried ? carried.name : null,
      promptText,
      tasks: this.tasks.map((t) => ({ ...t })),
      completedCount,
      photoCount: this.photos.length,
      allDone: completedCount === this.tasks.length,
    });
  }
}
