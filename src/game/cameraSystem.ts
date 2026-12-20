import * as THREE from 'three';
import { getCaptureItem } from '../data/items';
import type {
  CaptureId,
  CapturedPhoto,
  PhotoFilterMode,
  PhotoScoreBreakdown,
  PhotoTags,
} from '../data/types';
import { createViewmodelCamera } from './meshes';
import type { NpcManager, NpcRole } from './npcs';
import type { PhysicsWorld } from './physics';
import type { Room808Map, WardrobeSpot } from './room808';

export type CameraViewMode = 'isometric' | 'viewfinder' | 'rc' | 'wardrobe_peek';

export interface AfTrackBox {
  id: string;
  label: string;
  xPct: number;
  yPct: number;
  sizePx: number;
  kind: 'target' | 'evidence' | 'bonus' | 'hot';
}

export interface LiveDetectionStatus {
  targetA: boolean;
  targetB: boolean;
  evidence: boolean;
  guardOrDelivery: boolean;
  extremePanic: boolean;
  slippedAirborne: boolean;
  brokenVasePanic: boolean;
  electrocutedAfro: boolean;
  poolSplash: boolean;
  peakMomentActive: boolean;
  filterMode: PhotoFilterMode;
  estimatedScore: number;
  liveHeadlinePreview: string;
  afBoxes: AfTrackBox[];
  zoomLabel: string;
}

export const PHOTO_FILTER_LABELS: Record<PhotoFilterMode, string> = {
  standard: '高清原片',
  noir: '黑白胶片',
  nightvision: '狗仔夜视',
  comic: '高饱漫画',
};

export class CameraSystem {
  camera: THREE.PerspectiveCamera;
  mode: CameraViewMode = 'isometric';
  yaw = Math.PI / 2;
  pitch = 0;
  zoomOffset = 0;
  wardrobePeekYawOffset = 0;
  photoFilter: PhotoFilterMode = 'standard';

  // Free 360° Exploration Orbit & Scroll Zoom!
  isoOrbitYaw = 0; // 0 = camera south looking north
  isoDistance = 10.6; // closer, punchier Pixar figurine framing!

  private captureId: CaptureId;
  private flashLight: THREE.PointLight;
  private viewmodel: THREE.Group;
  private recoil = 0;
  private raycaster = new THREE.Raycaster();
  private frustum = new THREE.Frustum();
  private projScreenMatrix = new THREE.Matrix4();
  private swayTime = 0;
  private currentIsoPos = new THREE.Vector3(-14.2, 8.8, 17.5);
  private currentIsoLook = new THREE.Vector3(-14.2, 0.9, 8.2);

  constructor(scene: THREE.Scene, aspect: number, captureId: CaptureId) {
    this.captureId = captureId;
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.1, 130);
    this.flashLight = new THREE.PointLight(0xffffff, 0, 24, 1.15);
    scene.add(this.flashLight);

    this.viewmodel = createViewmodelCamera(captureId);
    this.viewmodel.scale.setScalar(0.76);
    this.viewmodel.position.set(0.175, -0.17, -0.42);
    this.viewmodel.rotation.set(0.08, -0.22, 0.04);
    this.viewmodel.visible = false;
    this.camera.add(this.viewmodel);
    scene.add(this.camera);
  }

  triggerRecoil(): void {
    this.recoil = 1.0;
  }

  cycleFilter(): PhotoFilterMode {
    const order: PhotoFilterMode[] = ['standard', 'comic', 'noir', 'nightvision'];
    const idx = (order.indexOf(this.photoFilter) + 1) % order.length;
    this.photoFilter = order[idx];
    return this.photoFilter;
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  adjustZoom(deltaY: number): void {
    if (this.mode === 'viewfinder') {
      const step = deltaY > 0 ? 2.5 : -2.5;
      this.zoomOffset = Math.max(-7, Math.min(8, this.zoomOffset + step));
    } else if (this.mode === 'isometric') {
      const step = deltaY > 0 ? 0.95 : -0.95;
      this.isoDistance = Math.max(7.4, Math.min(16.5, this.isoDistance + step));
    }
  }

  getCurrentZoomMultiplier(): string {
    const baseFov = getCaptureItem(this.captureId).fov ?? 56;
    const eff = Math.max(17, Math.min(68, baseFov + this.zoomOffset));
    return `${(58 / eff).toFixed(1)}x`;
  }

  /**
   * Raycasts normalized screen mouse coordinates onto the ground plane y = 0.05
   * for crisp cursor-aimed ballistic prank throws!
   */
  screenToGround(clientX: number, clientY: number, dom: HTMLElement): THREE.Vector3 | null {
    const rect = dom.getBoundingClientRect();
    const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.05);
    const hit = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(groundPlane, hit) ? hit : null;
  }

  updateTransform(
    dt: number,
    playerPos: THREE.Vector3,
    playerCrouching: boolean,
    isChasing: boolean,
    wardrobe: WardrobeSpot | null,
    rcPos: THREE.Vector3 | null,
    rcKind: 'vacuum' | 'drone' | null,
    rcYaw: number,
    rcPitch: number,
    shakeStrength: number,
  ): void {
    const item = getCaptureItem(this.captureId);
    this.swayTime += dt;
    this.recoil = Math.max(0, this.recoil - dt * 5.5);

    this.viewmodel.visible = this.mode === 'viewfinder';
    if (this.viewmodel.visible) {
      this.viewmodel.position.set(
        0.15 + Math.sin(this.swayTime * 1.8) * 0.004,
        -0.155 + Math.cos(this.swayTime * 2.2) * 0.004 - this.recoil * 0.02,
        -0.39 + this.recoil * 0.055,
      );
      this.viewmodel.rotation.x = 0.08 + this.recoil * 0.12;
      const barrel = this.viewmodel.getObjectByName('zoom_barrel');
      if (barrel) {
        barrel.position.z = -0.15 + this.zoomOffset * 0.005;
      }
    }

    if (this.mode === 'isometric') {
      const targetFov = isChasing ? 53 : 45;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
        this.camera.updateProjectionMatrix();
      }
      const horiz = this.isoDistance * 0.72;
      const height = this.isoDistance * 0.78;
      const desiredPos = new THREE.Vector3(
        playerPos.x + Math.sin(this.isoOrbitYaw) * horiz,
        height,
        playerPos.z + Math.cos(this.isoOrbitYaw) * horiz,
      );
      const desiredLook = new THREE.Vector3(playerPos.x, 1.0, playerPos.z);
      const smooth = Math.min(1, dt * 8.5);
      this.currentIsoPos.lerp(desiredPos, smooth);
      this.currentIsoLook.lerp(desiredLook, smooth);

      this.camera.position.copy(this.currentIsoPos);
      if (shakeStrength > 0.001) {
        this.camera.position.x += (Math.random() - 0.5) * shakeStrength;
        this.camera.position.y += (Math.random() - 0.5) * shakeStrength;
      }
      this.camera.lookAt(this.currentIsoLook);
    } else if (this.mode === 'wardrobe_peek' && wardrobe) {
      const targetFov = 58;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 12);
        this.camera.updateProjectionMatrix();
      }
      const fwdX = Math.sin(wardrobe.facingYaw);
      const fwdZ = Math.cos(wardrobe.facingYaw);
      this.camera.position.set(wardrobe.pos.x + fwdX * 0.52, 1.54, wardrobe.pos.z + fwdZ * 0.52);
      const baseCamYaw = wardrobe.facingYaw - Math.PI;
      const euler = new THREE.Euler(-0.08, baseCamYaw + this.wardrobePeekYawOffset, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(euler);
    } else if (this.mode === 'viewfinder') {
      const baseFov = item.fov ?? 56;
      const targetFov = Math.max(17, Math.min(68, baseFov + this.zoomOffset));
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 14);
        this.camera.updateProjectionMatrix();
      }
      const eyeY = playerCrouching ? 0.98 : 1.56;
      this.camera.position.set(playerPos.x, eyeY, playerPos.z);

      const swayBase = (item.swayAmount ?? 0.002) * (playerCrouching ? 0.45 : 1.0);
      const swayYaw = Math.sin(this.swayTime * 1.9) * swayBase + Math.cos(this.swayTime * 3.1) * swayBase * 0.4;
      const swayPitch = Math.cos(this.swayTime * 2.3) * swayBase * 0.8;
      const euler = new THREE.Euler(this.pitch + swayPitch, this.yaw + swayYaw, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(euler);
    } else if (this.mode === 'rc' && rcPos) {
      const targetFov = rcKind === 'vacuum' ? 66 : 62;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 12);
        this.camera.updateProjectionMatrix();
      }
      const eyeOffsetY = rcKind === 'vacuum' ? 0.24 : -0.14;
      this.camera.position.set(rcPos.x, rcPos.y + eyeOffsetY, rcPos.z);
      const euler = new THREE.Euler(rcPitch, rcYaw + Math.PI, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(euler);
    }
  }

  evaluateFrame(
    npcs: NpcManager,
    room: Room808Map,
    physics: PhysicsWorld,
    rcKind: 'vacuum' | 'drone' | null,
  ): {
    tags: PhotoTags;
    score: PhotoScoreBreakdown;
    visibleRoles: Set<NpcRole>;
    live: LiveDetectionStatus;
  } {
    this.camera.updateMatrixWorld();
    this.camera.updateProjectionMatrix();
    this.projScreenMatrix.multiplyMatrices(
      this.camera.projectionMatrix,
      this.camera.matrixWorldInverse,
    );
    this.frustum.setFromProjectionMatrix(this.projScreenMatrix);

    const camPos = this.camera.position.clone();
    const item = getCaptureItem(this.captureId);
    const cropBound = this.captureId === 'telephoto' && this.mode === 'viewfinder' ? 0.72 : 0.92;

    const projectIfVisible = (
      worldPt: THREE.Vector3,
    ): { visible: boolean; ndcX: number; ndcY: number; ndcDist: number; dist: number } => {
      if (!this.frustum.containsPoint(worldPt)) {
        return { visible: false, ndcX: 0, ndcY: 0, ndcDist: 99, dist: 99 };
      }
      const ndc = worldPt.clone().project(this.camera);
      if (Math.abs(ndc.x) > cropBound || Math.abs(ndc.y) > cropBound || ndc.z > 1 || ndc.z < -1) {
        return { visible: false, ndcX: 0, ndcY: 0, ndcDist: 99, dist: 99 };
      }

      const dir = new THREE.Vector3().subVectors(worldPt, camPos);
      const dist = dir.length();
      if (dist < 0.25) return { visible: false, ndcX: 0, ndcY: 0, ndcDist: 99, dist: 99 };
      dir.divideScalar(dist);

      this.raycaster.set(camPos, dir);
      this.raycaster.far = dist - 0.28;
      const hits = this.raycaster.intersectObjects(room.opaqueRayTargets, true);
      if (hits.length > 0) {
        return { visible: false, ndcX: 0, ndcY: 0, ndcDist: 99, dist: 99 };
      }

      return {
        visible: true,
        ndcX: ndc.x,
        ndcY: ndc.y,
        ndcDist: Math.hypot(ndc.x, ndc.y),
        dist,
      };
    };

    const visibleRoles = new Set<NpcRole>();
    const afBoxes: AfTrackBox[] = [];
    const tags: PhotoTags = {
      targetA: false,
      targetB: false,
      targetAFront: false,
      targetBFront: false,
      bothTargets: false,
      evidence: false,
      guardInFrame: false,
      deliveryInFrame: false,
      familyPhoto: false,
      extremePanic: false,
      closeDanger: false,
      slippedAirborne: false,
      brokenVasePanic: false,
      hairPanicShot: false,
      cryingShot: false,
      electrocutedAfro: false,
      poolSplash: false,
      disasterArt: false,
      shotFromRC: this.mode === 'rc' ? rcKind : null,
    };

    let baseTargetScore = 0;
    let frontFaceBonus = 0;
    let bestCenterScore = 0;
    let bestDistScore = 0;
    let anyPanickedTargetVisible = false;
    let prankBonusTotal = 0;
    const prankLabels: string[] = [];

    for (const npc of npcs.npcs) {
      const headWorld = new THREE.Vector3();
      npc.rig.headAnchor.getWorldPosition(headWorld);
      const chestWorld = new THREE.Vector3(npc.pos.x, npc.pos.y + 1.0, npc.pos.z);

      let vis = projectIfVisible(headWorld);
      if (!vis.visible) vis = projectIfVisible(chestWorld);
      if (!vis.visible) continue;

      visibleRoles.add(npc.role);

      const npcFwd = new THREE.Vector3(Math.sin(npc.yaw), 0, Math.cos(npc.yaw));
      const toCam = new THREE.Vector3(camPos.x - npc.pos.x, 0, camPos.z - npc.pos.z).normalize();
      const isFrontFace = npcFwd.dot(toCam) > 0.28;

      const xPct = (vis.ndcX * 0.5 + 0.5) * 100;
      const yPct = (-vis.ndcY * 0.5 + 0.5) * 100;
      const boxSize = Math.max(54, Math.min(150, Math.round(330 / Math.max(1.8, vis.dist))));

      // Detect hilarious Prank Victim states & Multi-Prank Combos!
      const activePranks = npcs.getActivePranks(npc);
      let prankTag = '';
      if (npc.state === 'SLIPPED_AIRBORNE') {
        tags.slippedAirborne = true;
        prankBonusTotal += 320;
        prankTag = '🍌 腾空起飞!';
        if (!prankLabels.includes('腾空起飞 +320')) prankLabels.push('腾空起飞 +320');
      }
      if (npc.state === 'CREAM_FACE' || activePranks.includes('cream')) {
        anyPanickedTargetVisible = true;
        prankBonusTotal += 300;
        prankTag = '🍰 奶油洗脸!';
        if (!prankLabels.includes('奶油洗脸 +300')) prankLabels.push('奶油洗脸 +300');
      }
      if (npc.state === 'FIRE_MOUTH' || activePranks.includes('fire')) {
        anyPanickedTargetVisible = true;
        prankBonusTotal += 380;
        prankTag = '🔥 变态辣喷火!';
        if (!prankLabels.includes('喷火名场面 +380')) prankLabels.push('喷火名场面 +380');
      }
      if (npc.state === 'DISCO_DANCE' || activePranks.includes('disco')) {
        anyPanickedTargetVisible = true;
        prankBonusTotal += 320;
        prankTag = '🕺 社死迪斯科!';
        if (!prankLabels.includes('社死迪斯科 +320')) prankLabels.push('社死迪斯科 +320');
      }
      if (npc.state === 'SOAKED_FOAM' || activePranks.includes('foam')) {
        anyPanickedTargetVisible = true;
        prankBonusTotal += 280;
        prankTag = '🫧 泡泡落汤鸡!';
        if (!prankLabels.includes('泡泡落汤鸡 +280')) prankLabels.push('泡泡落汤鸡 +280');
      }
      if (npc.state === 'ELECTROCUTED' || activePranks.includes('afro')) {
        anyPanickedTargetVisible = true;
        tags.electrocutedAfro = true;
        prankBonusTotal += 460;
        prankTag = '⚡ 触电爆炸头!!';
        if (!prankLabels.includes('触电爆炸头 +460')) prankLabels.push('触电爆炸头 +460');
      }
      if (npc.state === 'IN_POOL' || activePranks.includes('pool')) {
        anyPanickedTargetVisible = true;
        tags.poolSplash = true;
        prankBonusTotal += 420;
        prankTag = '🏊 顶流落水鸭圈!';
        if (!prankLabels.includes('泳池落水 +420')) prankLabels.push('泳池落水 +420');
      }
      if (activePranks.length >= 2) {
        prankBonusTotal += 380;
        prankTag = `💥 ${activePranks.length}重社死连击!`;
        if (!prankLabels.includes('社死连环暴击 +380')) prankLabels.push('社死连环暴击 +380');
      }

      if (npc.role === 'guard') {
        tags.guardInFrame = true;
        afBoxes.push({
          id: npc.id,
          label: prankTag || 'AF: 酒店保安',
          xPct,
          yPct,
          sizePx: boxSize,
          kind: prankTag ? 'hot' : 'bonus',
        });
      } else if (npc.role === 'delivery') {
        tags.deliveryInFrame = true;
        afBoxes.push({
          id: npc.id,
          label: prankTag || 'AF: 外卖小哥',
          xPct,
          yPct,
          sizePx: boxSize,
          kind: prankTag ? 'hot' : 'bonus',
        });
      } else if (npc.role === 'targetA' || npc.role === 'targetB') {
        if (npc.role === 'targetA') {
          tags.targetA = true;
          tags.targetAFront = isFrontFace;
        } else {
          tags.targetB = true;
          tags.targetBFront = isFrontFace;
        }

        baseTargetScore += 180;
        if (isFrontFace) frontFaceBonus += 100;

        const centerFactor = Math.max(0, 1 - vis.ndcDist / 0.85);
        bestCenterScore = Math.max(bestCenterScore, Math.round(centerFactor * 95));

        const minOpt = item.optimalDistMin ?? 1.5;
        const maxOpt = item.optimalDistMax ?? 8.5;
        let distFactor = 1.0;
        if (vis.dist < minOpt) distFactor = Math.max(0.4, vis.dist / minOpt);
        else if (vis.dist > maxOpt) distFactor = Math.max(0.25, 1 - (vis.dist - maxOpt) / 10.0);
        bestDistScore = Math.max(bestDistScore, Math.round(distFactor * 85));

        let boxKind: AfTrackBox['kind'] = prankTag ? 'hot' : 'target';
        let label = prankTag || `${npc.displayName}${isFrontFace ? '·正脸' : ''}`;

        if (npc.state === 'CHASE') {
          anyPanickedTargetVisible = true;
          if (!item.noPanicBonus) {
            tags.extremePanic = true;
            boxKind = 'hot';
            if (!prankTag) label = `🔥 极限抓拍! ${npc.displayName}`;
          }
          if (isFrontFace && vis.dist < 2.2) {
            tags.closeDanger = true;
            label = `⚡ 刀尖舔血 ${vis.dist.toFixed(1)}m!`;
          }
        }
        if (npc.state === 'BLINDED' || npc.state === 'SLIPPED_GROUND') {
          anyPanickedTargetVisible = true;
        }
        if (npc.state === 'HAIR_PANIC') {
          tags.hairPanicShot = true;
          anyPanickedTargetVisible = true;
          boxKind = 'hot';
          label = `🎩 假发危机!`;
        }
        if (npc.state === 'CRYING') {
          tags.cryingShot = true;
          anyPanickedTargetVisible = true;
          boxKind = 'hot';
          label = `😭 戏精飙泪!`;
        }

        afBoxes.push({ id: npc.id, label, xPct, yPct, sizePx: boxSize, kind: boxKind });
      }
    }

    const evPoint = room.evidencePos.clone().add(new THREE.Vector3(0, 0.22, 0));
    const evVis = projectIfVisible(evPoint);
    if (evVis.visible) {
      tags.evidence = true;
      afBoxes.push({
        id: 'evidence',
        label: '★ 关键证据 +240',
        xPct: (evVis.ndcX * 0.5 + 0.5) * 100,
        yPct: (-evVis.ndcY * 0.5 + 0.5) * 100,
        sizePx: Math.max(58, Math.min(120, Math.round(280 / Math.max(1.8, evVis.dist)))),
        kind: 'evidence',
      });
    }

    let brokenVaseVisible = false;
    for (const p of physics.props) {
      if (p.broken && p.shardGroup) {
        const shardPt = p.shardGroup.position.clone().add(new THREE.Vector3(0, 0.14, 0));
        const sv = projectIfVisible(shardPt);
        if (sv.visible) {
          brokenVaseVisible = true;
          afBoxes.push({
            id: p.id,
            label: '💥 碎花瓶爆款点',
            xPct: (sv.ndcX * 0.5 + 0.5) * 100,
            yPct: (-sv.ndcY * 0.5 + 0.5) * 100,
            sizePx: 68,
            kind: 'hot',
          });
          break;
        }
      }
    }

    tags.bothTargets = tags.targetA && tags.targetB;
    tags.familyPhoto = tags.bothTargets && (tags.guardInFrame || tags.deliveryInFrame);
    tags.brokenVasePanic = brokenVaseVisible && anyPanickedTargetVisible;
    tags.disasterArt = !tags.targetA && !tags.targetB && !tags.evidence && prankBonusTotal === 0;

    const bothTargetsBonus = tags.bothTargets ? 320 : 0;
    const evidenceBonus = tags.evidence ? 240 : 0;
    const compositionBonus =
      tags.targetA || tags.targetB ? bestCenterScore + bestDistScore : tags.evidence ? 70 : 25;
    const extremePanicBonus = tags.extremePanic ? 200 : 0;

    let comedyExtra = prankBonusTotal;
    if (tags.familyPhoto) comedyExtra += 280;
    if (tags.hairPanicShot) comedyExtra += 160;
    if (tags.cryingShot) comedyExtra += 160;

    const peakMomentActive = Boolean(
      tags.slippedAirborne ||
        tags.electrocutedAfro ||
        tags.poolSplash ||
        prankLabels.some((l) => l.includes('喷火') || l.includes('奶油')),
    );
    if (peakMomentActive) {
      tags.peakTimingBonus = true;
    }

    const rawTotal =
      baseTargetScore +
      frontFaceBonus +
      bothTargetsBonus +
      evidenceBonus +
      compositionBonus +
      extremePanicBonus +
      comedyExtra;
    const totalScore = peakMomentActive ? Math.round(rawTotal * 1.35) : rawTotal;

    const labels: string[] = [...prankLabels];
    if (peakMomentActive) labels.unshift('★ 黄金抓拍时机 ×1.35');
    if (tags.bothTargets) labels.push('双目标同框 +320');
    else if (tags.targetA || tags.targetB) labels.push('目标入镜 +180');
    if (frontFaceBonus > 0) labels.push(`正脸特写 +${frontFaceBonus}`);
    if (tags.evidence) labels.push('关键证据 +240');
    if (tags.extremePanic) labels.push('极限抓拍 +200');
    if (tags.closeDanger) labels.push('刀尖舔血!');
    if (tags.brokenVasePanic) labels.push('碎瓶惊恐爆款!');
    if (tags.familyPhoto) labels.push('世纪全家福 +280');
    if (tags.hairPanicShot) labels.push('假发危机 +160');
    if (tags.cryingShot) labels.push('戏精飙泪 +160');
    if (tags.disasterArt) labels.push('抽象翻车艺术');

    const liveHeadlinePreview = tags.electrocutedAfro
      ? '⚡ 锁定头条：《顶流湿身触电炸出史诗爆炸头！》'
      : tags.poolSplash
        ? '🏊 锁定头条：《顶流套小黄鸭泳池扑腾实拍！》'
        : tags.slippedAirborne
          ? '🍌 锁定头条：《牛顿连夜辞职！原地起飞定格！》'
          : tags.brokenVasePanic
            ? '💥 锁定头条：《天价花瓶碎裂瞬间绝世惊恐脸！》'
            : prankBonusTotal >= 500
              ? '🔥 锁定头条：《808 豪宅社死连环核爆大戏！》'
              : tags.bothTargets && tags.evidence
                ? '📰 锁定头条：《双人+证据完美实锤，稳登头版！》'
                : tags.targetA || tags.targetB
                  ? '📸 已锁定目标，试着先整蛊再拍分更高！'
                  : '🔍 移动镜头寻找目标，按住 Shift 开启子弹时间慢镜！';

    return {
      tags,
      score: {
        baseTargetScore,
        frontFaceBonus,
        bothTargetsBonus,
        evidenceBonus,
        compositionBonus,
        extremePanicBonus,
        totalScore,
        labels,
      },
      visibleRoles,
      live: {
        targetA: tags.targetA,
        targetB: tags.targetB,
        evidence: tags.evidence,
        guardOrDelivery: tags.guardInFrame || tags.deliveryInFrame,
        extremePanic: tags.extremePanic,
        slippedAirborne: tags.slippedAirborne,
        brokenVasePanic: tags.brokenVasePanic,
        electrocutedAfro: Boolean(tags.electrocutedAfro),
        poolSplash: Boolean(tags.poolSplash),
        peakMomentActive,
        filterMode: this.photoFilter,
        estimatedScore: totalScore,
        liveHeadlinePreview,
        afBoxes,
        zoomLabel: this.getCurrentZoomMultiplier(),
      },
    };
  }

  private encodeCanvasWithFilter(source: HTMLCanvasElement): string {
    if (this.photoFilter === 'standard') {
      return source.toDataURL('image/jpeg', 0.65);
    }
    const c = document.createElement('canvas');
    c.width = source.width;
    c.height = source.height;
    const ctx = c.getContext('2d');
    if (!ctx) return source.toDataURL('image/jpeg', 0.65);
    const filterCss: Record<PhotoFilterMode, string> = {
      standard: 'none',
      noir: 'grayscale(100%) contrast(142%) brightness(106%)',
      nightvision: 'sepia(100%) hue-rotate(72deg) saturate(280%) brightness(108%) contrast(118%)',
      comic: 'saturate(195%) contrast(124%) brightness(104%)',
    };
    ctx.filter = filterCss[this.photoFilter];
    ctx.drawImage(source, 0, 0);
    ctx.filter = 'none';
    ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`808 SCOOP · ${PHOTO_FILTER_LABELS[this.photoFilter]}`, 18, c.height - 18);
    return c.toDataURL('image/jpeg', 0.65);
  }

  capturePhoto(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    npcs: NpcManager,
    room: Room808Map,
    physics: PhysicsWorld,
    playerMesh: THREE.Object3D,
    rcKind: 'vacuum' | 'drone' | null,
  ): { photo: CapturedPhoto; visibleRoles: Set<NpcRole> } {
    const item = getCaptureItem(this.captureId);

    const prevShell = room.firstPersonShellGroup.visible;
    const prevPlayerVis = playerMesh.visible;
    const prevVmVis = this.viewmodel.visible;
    room.setFirstPersonShellVisible(true);
    this.viewmodel.visible = false;
    if (this.mode === 'viewfinder') {
      playerMesh.visible = false;
    }

    const flashStr = item.flashStrength ?? 0;
    if (flashStr > 0 && this.mode !== 'rc') {
      this.flashLight.position.copy(this.camera.position);
      this.flashLight.intensity = flashStr * 4.2;
    }

    const evalRes = this.evaluateFrame(npcs, room, physics, rcKind);
    renderer.render(scene, this.camera);
    const dataUrl = this.encodeCanvasWithFilter(renderer.domElement);

    this.flashLight.intensity = 0;
    room.setFirstPersonShellVisible(prevShell);
    playerMesh.visible = prevPlayerVis;
    this.viewmodel.visible = prevVmVis;

    return {
      photo: {
        dataUrl,
        timestamp: Date.now(),
        score: evalRes.score,
        tags: evalRes.tags,
        captureDevice: this.captureId,
      },
      visibleRoles: evalRes.visibleRoles,
    };
  }

  /**
   * Hilarious Point-Blank Furious-Face Counter-Selfie when winning the Camera Grapple QTE!
   */
  captureGrappleSelfie(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    captorPos: THREE.Vector3,
    captorYaw: number,
    room: Room808Map,
    playerMesh: THREE.Object3D,
  ): CapturedPhoto {
    const prevPos = this.camera.position.clone();
    const prevQuat = this.camera.quaternion.clone();
    const prevFov = this.camera.fov;
    const prevShell = room.firstPersonShellGroup.visible;
    const prevPlayerVis = playerMesh.visible;
    const prevVmVis = this.viewmodel.visible;

    room.setFirstPersonShellVisible(true);
    playerMesh.visible = false;
    this.viewmodel.visible = false;

    const headPt = new THREE.Vector3(captorPos.x, 1.54, captorPos.z);
    const camSpot = new THREE.Vector3(
      captorPos.x + Math.sin(captorYaw) * 0.92,
      1.38,
      captorPos.z + Math.cos(captorYaw) * 0.92,
    );
    this.camera.fov = 62;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(camSpot);
    this.camera.lookAt(headPt);

    this.flashLight.position.copy(camSpot);
    this.flashLight.intensity = 5.5;
    renderer.render(scene, this.camera);
    const dataUrl = this.encodeCanvasWithFilter(renderer.domElement);

    this.flashLight.intensity = 0;
    this.camera.position.copy(prevPos);
    this.camera.quaternion.copy(prevQuat);
    this.camera.fov = prevFov;
    this.camera.updateProjectionMatrix();
    room.setFirstPersonShellVisible(prevShell);
    playerMesh.visible = prevPlayerVis;
    this.viewmodel.visible = prevVmVis;

    return {
      dataUrl,
      timestamp: Date.now(),
      captureDevice: this.captureId,
      tags: {
        targetA: true,
        targetB: false,
        targetAFront: true,
        targetBFront: false,
        bothTargets: false,
        evidence: false,
        guardInFrame: false,
        deliveryInFrame: false,
        familyPhoto: false,
        extremePanic: true,
        closeDanger: true,
        slippedAirborne: false,
        brokenVasePanic: false,
        hairPanicShot: false,
        cryingShot: false,
        grappleSelfie: true,
        disasterArt: false,
        shotFromRC: null,
      },
      score: {
        baseTargetScore: 220,
        frontFaceBonus: 140,
        bothTargetsBonus: 0,
        evidenceBonus: 0,
        compositionBonus: 120,
        extremePanicBonus: 260,
        totalScore: 740,
        labels: ['💥 抢机贴脸反杀 +480', '🔥 暴怒怼脸特写 +260'],
      },
    };
  }
}
