import { ITEMS_BY_ID } from '../data/items';
import type { ActiveContract, CapturedPhoto } from '../data/types';
import { audio } from '../game/audio';
import { PHOTO_FILTER_LABELS } from '../game/cameraSystem';
import type { HudSnapshot, MinimapSnapshot } from '../game/engine';

export class HudView {
  private root: HTMLElement;
  private contract: ActiveContract;
  private onAbort: () => void;
  private onSelectPocket: (idx: number) => void;

  private toastEl!: HTMLElement;
  private danmakuLane!: HTMLElement;
  private comboPillEl!: HTMLElement;
  private stuntListEl!: HTMLElement;
  private grappleOverlay!: HTMLElement;
  private bulletTimeMask!: HTMLElement;
  private flashOverlay!: HTMLElement;
  private shutterOverlay!: HTMLElement;
  private goldenBanner!: HTMLElement;
  private viewfinderLayer!: HTMLElement;
  private wardrobeOverlay!: HTMLElement;
  private polaroidSlot!: HTMLElement;
  private minimapWrap!: HTMLElement;
  private minimapCanvas!: HTMLCanvasElement;
  private minimapCtx!: CanvasRenderingContext2D;
  private topLeftStatus!: HTMLElement;
  private topRightStatus!: HTMLElement;
  private centerPrompt!: HTMLElement;
  private actionStripEl!: HTMLElement;
  private pocketBarEl!: HTMLElement;
  private hotbarEl!: HTMLElement;
  private staminaFill!: HTMLElement;
  private controlsHint!: HTMLElement;
  private caughtSplash!: HTMLElement;

  private toastTimer: number | null = null;
  private polaroidTimer: number | null = null;

  constructor(
    root: HTMLElement,
    contract: ActiveContract,
    onAbort: () => void,
    onSelectPocket: (idx: number) => void,
  ) {
    this.root = root;
    this.contract = contract;
    this.onAbort = onAbort;
    this.onSelectPocket = onSelectPocket;
    this.mount();
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="hud-shell">
        <div class="hud-flash" id="hud-flash"></div>
        <div class="shutter-blades" id="shutter-blades"></div>
        <div class="bullet-time-vignette" id="bullet-time-vignette"></div>
        <div class="hud-danmaku-lane" id="hud-danmaku"></div>
        <div class="golden-shot-banner" id="golden-banner">🌟 GOLDEN SHOT · 黄金社死名画！</div>

        <div class="hud-wardrobe-mask" id="hud-wardrobe-mask">
          <div class="louver-slats"></div>
          <div class="wardrobe-hint">🧥 百叶窗偷窥中 · 移动鼠标观察 · <kbd>E</kbd> 走出 / <kbd>Tab</kbd> 遥控</div>
        </div>
        <div class="hud-viewfinder" id="hud-viewfinder"></div>

        <!-- Clean Top Bar -->
        <div class="hud-top">
          <div class="hud-mission-compact">
            <div class="hud-room-title">
              ${this.contract.stage.icon} ${this.contract.stage.name}
              <span class="hud-mult">×${this.contract.totalMultiplier.toFixed(2)}</span>
            </div>
            <div class="hud-mod-pills">
              <span class="mod-pill">${this.contract.twist.icon}${this.contract.twist.shortTag}</span>
              <span class="mod-pill">${this.contract.personality.icon}${this.contract.personality.shortTag}</span>
              <span class="mod-pill">${this.contract.environment.icon}${this.contract.environment.shortTag}</span>
            </div>
            <div class="hud-live-badges" id="hud-top-left"></div>
            <div class="hud-combo-pill" id="hud-combo"></div>
            <div class="hud-stunt-list" id="hud-stunt-list"></div>
          </div>

          <div class="hud-right-compact">
            <div class="hud-status-row">
              <div id="hud-top-right"></div>
              <button class="hud-mini-btn" id="hud-mute">${audio.isMuted() ? '🔇' : '🔊'}</button>
              <button class="hud-mini-btn danger" id="hud-abort">大厅</button>
            </div>
            <div class="hud-minimap-wrap" id="hud-minimap-wrap">
              <canvas id="hud-minimap" width="164" height="118"></canvas>
            </div>
          </div>
        </div>

        <div class="hud-caught-splash" id="hud-caught-splash"></div>
        <div class="hud-grapple-overlay" id="hud-grapple"></div>
        <div class="hud-polaroid-slot" id="hud-polaroid"></div>

        <div class="hud-bottom">
          <div class="hud-single-toast" id="hud-toast"></div>
          <div class="hud-center-prompt" id="hud-center-prompt"></div>
          <div class="hud-action-strip" id="hud-action-strip">
            <div class="stamina-wrap" title="Space 翻滚体力">
              <span class="stamina-lbl">⚡ 翻滚</span>
              <div class="stamina-track"><div class="stamina-fill" id="stamina-fill" style="width:100%"></div></div>
            </div>
            <div class="pocket-bar" id="hud-pocket"></div>
          </div>
          <div class="hud-hotbar" id="hud-hotbar"></div>
          <div class="hud-controls-hint" id="hud-controls-hint">
            <span><kbd>WASD</kbd>移动</span>
            <span><kbd>Q/R</kbd>转视角</span>
            <span><kbd>Shift</kbd>潜行</span>
            <span><kbd>Space</kbd>翻滚/快门</span>
            <span><kbd>E</kbd>整蛊/收口袋</span>
            <span><kbd>左键按住</kbd>瞄准扔</span>
            <span><kbd>C</kbd>吹口哨</span>
            <span><kbd>右键/F</kbd>相机</span>
          </div>
        </div>
      </div>
    `;

    this.toastEl = this.root.querySelector('#hud-toast')!;
    this.danmakuLane = this.root.querySelector('#hud-danmaku')!;
    this.comboPillEl = this.root.querySelector('#hud-combo')!;
    this.stuntListEl = this.root.querySelector('#hud-stunt-list')!;
    this.grappleOverlay = this.root.querySelector('#hud-grapple')!;
    this.bulletTimeMask = this.root.querySelector('#bullet-time-vignette')!;
    this.flashOverlay = this.root.querySelector('#hud-flash')!;
    this.shutterOverlay = this.root.querySelector('#shutter-blades')!;
    this.goldenBanner = this.root.querySelector('#golden-banner')!;
    this.viewfinderLayer = this.root.querySelector('#hud-viewfinder')!;
    this.wardrobeOverlay = this.root.querySelector('#hud-wardrobe-mask')!;
    this.polaroidSlot = this.root.querySelector('#hud-polaroid')!;
    this.minimapWrap = this.root.querySelector('#hud-minimap-wrap')!;
    this.minimapCanvas = this.root.querySelector('#hud-minimap') as HTMLCanvasElement;
    this.minimapCtx = this.minimapCanvas.getContext('2d')!;
    this.topLeftStatus = this.root.querySelector('#hud-top-left')!;
    this.topRightStatus = this.root.querySelector('#hud-top-right')!;
    this.centerPrompt = this.root.querySelector('#hud-center-prompt')!;
    this.actionStripEl = this.root.querySelector('#hud-action-strip')!;
    this.pocketBarEl = this.root.querySelector('#hud-pocket')!;
    this.hotbarEl = this.root.querySelector('#hud-hotbar')!;
    this.staminaFill = this.root.querySelector('#stamina-fill')!;
    this.controlsHint = this.root.querySelector('#hud-controls-hint')!;
    this.caughtSplash = this.root.querySelector('#hud-caught-splash')!;

    this.root.querySelector('#hud-abort')?.addEventListener('click', () => this.onAbort());
    this.root.querySelector('#hud-mute')?.addEventListener('click', (e) => {
      audio.setMuted(!audio.isMuted());
      (e.currentTarget as HTMLElement).textContent = audio.isMuted() ? '🔇' : '🔊';
    });
  }

  showPolaroid(photo: CapturedPhoto, isGolden: boolean): void {
    if (this.polaroidTimer) window.clearTimeout(this.polaroidTimer);
    const chips = photo.score.labels.slice(0, 2);
    this.polaroidSlot.innerHTML = `
      <div class="polaroid-card ${isGolden ? 'golden' : ''} pop-in">
        <div class="polaroid-img-wrap">
          <img src="${photo.dataUrl}" alt="刚刚抓拍" />
          <span class="polaroid-score-stamp">${isGolden ? '★ ' : ''}${photo.score.totalScore} 分</span>
        </div>
        <div class="polaroid-tags">
          ${chips.length > 0 ? chips.map((c) => `<span>${c}</span>`).join('') : '<span>已收入底片</span>'}
        </div>
      </div>
    `;
    this.polaroidTimer = window.setTimeout(() => {
      const card = this.polaroidSlot.querySelector('.polaroid-card');
      card?.classList.add('pop-out');
      window.setTimeout(() => {
        this.polaroidSlot.innerHTML = '';
      }, 320);
    }, 3000);
  }

  spawnDanmaku(text: string): void {
    const chip = document.createElement('div');
    chip.className = 'danmaku-chip';
    chip.textContent = text;
    const laneIdx = Math.floor(Math.random() * 3);
    chip.style.top = `${14 + laneIdx * 28}px`;
    this.danmakuLane.appendChild(chip);
    window.setTimeout(() => chip.remove(), 5800);
  }

  pushToast(msg: string): void {
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('show');
    }, 2800);
  }

  update(hud: HudSnapshot): void {
    this.flashOverlay.style.opacity = String(Math.min(1, hud.flashAlpha));
    this.shutterOverlay.classList.toggle('snap', hud.shutterBlink);
    this.goldenBanner.classList.toggle('show', hud.goldenShotActive);
    this.bulletTimeMask.classList.toggle('active', hud.bulletTimeActive);
    this.wardrobeOverlay.classList.toggle('active', hud.viewMode === 'wardrobe_peek');

    // Live Prank Combo Meter!
    if (hud.prankCombo > 0 && hud.prankComboTimer > 0) {
      const pct = Math.max(0, Math.min(100, (hud.prankComboTimer / 12.5) * 100));
      this.comboPillEl.className = 'hud-combo-pill active';
      this.comboPillEl.innerHTML = `
        <div class="combo-head">
          <span>🔥 ${hud.prankCombo}x 整蛊连击</span>
          <small>${hud.prankComboLabel}</small>
        </div>
        <div class="combo-track"><div class="combo-fill" style="width:${pct.toFixed(0)}%"></div></div>
      `;
    } else {
      this.comboPillEl.className = 'hud-combo-pill';
      this.comboPillEl.innerHTML = '';
    }

    const isAimMode = hud.viewMode === 'viewfinder' || hud.viewMode === 'rc';
    this.minimapWrap.style.display = hud.viewMode === 'isometric' ? 'block' : 'none';
    this.danmakuLane.style.display = isAimMode ? 'none' : 'block';
    this.stuntListEl.style.display = isAimMode ? 'none' : 'flex';
    this.controlsHint.style.display = isAimMode ? 'none' : 'flex';
    this.actionStripEl.style.display = isAimMode ? 'none' : 'flex';
    this.centerPrompt.style.display = isAimMode ? 'none' : 'block';

    // Live CSS preview matching the baked JPG photo filter while in Viewfinder/RC!
    const canvasRoot = document.getElementById('canvas-root');
    if (canvasRoot) {
      const fMap = {
        standard: '',
        noir: 'grayscale(100%) contrast(140%) brightness(105%)',
        nightvision: 'sepia(100%) hue-rotate(72deg) saturate(260%) brightness(106%)',
        comic: 'saturate(185%) contrast(120%)',
      };
      canvasRoot.style.filter = isAimMode ? fMap[hud.photoFilter] : '';
    }

    // Live Hitman/Goose-Style 3-Stunt Mission Checklist!
    this.stuntListEl.innerHTML = hud.stunts
      .map(
        (s) => `
        <div class="stunt-row ${s.done ? 'done' : ''}" title="${s.def.shortDesc}">
          <span class="stunt-check">${s.done ? '✅' : '☐'}</span>
          <span class="stunt-title">${s.def.icon} ${s.def.title}</span>
          <span class="stunt-reward">+¥${s.def.reward}</span>
        </div>
      `,
      )
      .join('');

    // Camera Tug-of-War Second-Chance QTE Overlay!
    if (hud.grappleActive) {
      this.grappleOverlay.className = 'hud-grapple-overlay active';
      this.grappleOverlay.innerHTML = `
        <div class="grapple-card">
          <div class="grapple-badge">💥 抢相机拉锯战！剩余 ${hud.grappleTimeLeft.toFixed(1)}s</div>
          <h3>${hud.grappleCaptorName} 拽住了你的相机！</h3>
          <p>狂按 <kbd>SPACE</kbd> 或狂点 <kbd>左键</kbd> 挣脱并贴脸盲闪反杀！</p>
          <div class="grapple-track"><div class="grapple-fill" style="width:${hud.grappleProgress}%"></div></div>
        </div>
      `;
    } else {
      this.grappleOverlay.className = 'hud-grapple-overlay';
      this.grappleOverlay.innerHTML = '';
    }

    this.staminaFill.style.width = `${hud.stamina}%`;
    this.staminaFill.style.background = hud.stamina < 34 ? '#ef4444' : '#34d399';

    // Prank Pocket Inventory Bar!
    if (hud.pocket.length === 0) {
      this.pocketBarEl.innerHTML = `<span class="pocket-empty">🎒 整蛊口袋 0/4（按 E 收集花瓶/奶油派/辣酱）</span>`;
    } else {
      this.pocketBarEl.innerHTML = `
        <span class="pocket-lbl">${hud.aimingThrow ? '🎯 松开左键抛投!' : '🎒 按住左键扔 [X切换]'}</span>
        ${hud.pocket
          .map(
            (p, idx) => `
          <button class="pocket-slot ${p.selected ? 'selected' : ''}" data-pidx="${idx}" title="${p.name}">
            ${p.icon}<span>${p.name}</span>
          </button>
        `,
          )
          .join('')}
      `;
      this.pocketBarEl.querySelectorAll<HTMLElement>('[data-pidx]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.onSelectPocket(Number(btn.dataset.pidx));
        });
      });
    }

    const badges: string[] = [];
    if (hud.hotPursuitActive) badges.push('<span class="mini-badge warn">🚨爆款到手·速撤离</span>');
    if (hud.hiddenInCake) badges.push('<span class="mini-badge hold">🎂蛋糕埋伏中</span>');
    if (hud.crouching) badges.push('<span class="mini-badge stealth">蹲伏</span>');
    if (hud.disguised) badges.push('<span class="mini-badge disguise">🧹保洁伪装</span>');
    if (hud.stoleLoot) badges.push('<span class="mini-badge loot">🐱已偷宝物</span>');
    if (this.contract.twist.id === 'misunderstanding') {
      badges.push(
        hud.foundReceipt
          ? '<span class="mini-badge receipt-ok">🧾已查收据</span>'
          : '<span class="mini-badge receipt-warn">⚠️找厨房收据</span>',
      );
    }
    if (hud.brokenVases > 0) badges.push(`<span class="mini-badge warn">🏺×${hud.brokenVases}</span>`);
    if (hud.thunderMaskActive) badges.push('<span class="mini-badge thunder">⛈️雷声掩护</span>');
    this.topLeftStatus.innerHTML = badges.join('');

    const alertMap = {
      safe: { text: '🟢 潜行', cls: 'safe' },
      suspicious: { text: '🟡 怀疑?', cls: 'suspicious' },
      chase: { text: '🔴 追逃!', cls: 'chase' },
    }[hud.alertLevel];

    this.topRightStatus.innerHTML = `
      <span class="alert-pill ${alertMap.cls}">${alertMap.text}</span>
      <span class="shot-chip">📷${hud.shotsLeft}/${hud.maxShots} · ⭐${hud.bestPhotoScore}</span>
    `;

    if (hud.interactPrompt || hud.extractHoldProgress > 0) {
      const barHtml =
        hud.extractHoldProgress > 0
          ? `<div class="hold-bar"><div class="hold-bar-fill" style="width:${Math.round(hud.extractHoldProgress * 100)}%"></div></div>`
          : '';
      this.centerPrompt.innerHTML = `
        <div class="interact-pill">
          <div>${hud.interactPrompt ?? '撬锁撤离中...'}</div>
          ${barHtml}
        </div>
      `;
    } else {
      this.centerPrompt.innerHTML = '';
    }

    if (hud.caughtBanner) {
      this.caughtSplash.innerHTML = `
        <div class="caught-card">
          <div class="caught-icon">💥📸</div>
          <h2>相机被抢！</h2>
          <p>${hud.caughtBanner}</p>
        </div>
      `;
      this.caughtSplash.classList.add('visible');
    } else {
      this.caughtSplash.classList.remove('visible');
    }

    if (isAimMode) {
      const capDef = ITEMS_BY_ID[hud.captureId];
      const isTele = hud.viewMode === 'viewfinder' && hud.captureId === 'telephoto';
      const isRC = hud.viewMode === 'rc';
      const live = hud.liveDetection;
      const modeTitle = isRC
        ? hud.rcKind === 'drone'
          ? '🚁 航拍 (Tab退)'
          : '🤖 低拍 (Tab退)'
        : `${capDef.icon} ${capDef.name} ${live?.zoomLabel ?? '1.0x'}`;

      const afBoxesHtml = (live?.afBoxes ?? [])
        .map(
          (b) => `
          <div class="af-box ${b.kind}" style="left:${b.xPct.toFixed(1)}%;top:${b.yPct.toFixed(1)}%;width:${b.sizePx}px;height:${b.sizePx}px;">
            <span class="af-tag">${b.label}</span>
          </div>
        `,
        )
        .join('');

      this.viewfinderLayer.className = `hud-viewfinder active ${isTele ? 'telephoto-mask' : ''} ${isRC ? 'rc-tint' : ''}`;
      this.viewfinderLayer.innerHTML = `
        <div class="af-layer">${afBoxesHtml}</div>
        <div class="vf-frame">
          <div class="vf-corner tl"></div>
          <div class="vf-corner tr"></div>
          <div class="vf-corner bl"></div>
          <div class="vf-corner br"></div>
          <div class="vf-crosshair ${live?.peakMomentActive ? 'peak' : ''}">
            ${live?.peakMomentActive ? `<span class="vf-peak-tag">★ 黄金时机 ×1.35!</span>` : ''}
          </div>
          <div class="vf-top-meta">
            <span class="vf-rec"><i class="rec-dot"></i> ${modeTitle}</span>
            <span class="vf-filter-pill" title="按 Z 切换实拍滤镜">[Z] ${PHOTO_FILTER_LABELS[hud.photoFilter]}</span>
            <span class="vf-focus-wrap" title="按住 Shift 开启子弹时间慢镜">
              ${hud.bulletTimeActive ? '⏱️ 慢镜中!' : '⏱️ Shift慢镜'}
              <i class="vf-focus-track"><b style="width:${hud.focusMeter}%"></b></i>
            </span>
            <span class="vf-est">预计 ${live?.estimatedScore ?? 0} 分</span>
          </div>
          ${hud.rcStunned && isRC ? `<div class="vf-stunned">⚡ 信号干扰！遥控设备重启中……</div>` : ''}
          <div class="vf-bottom-stack">
            <div class="vf-scoop-ticker">${live?.liveHeadlinePreview ?? '🔍 移动镜头瞄准目标，按左键或空格抓拍！'}</div>
            <div class="vf-indicators">
              <span class="vf-led ${live?.targetA ? 'on' : ''}">目标A</span>
              <span class="vf-led ${live?.targetB ? 'on' : ''}">目标B</span>
              <span class="vf-led ${live?.evidence ? 'on' : ''}">证据</span>
              ${live?.electrocutedAfro ? `<span class="vf-led hot">⚡爆炸头+460!</span>` : ''}
              ${live?.poolSplash ? `<span class="vf-led hot">🏊落水+420!</span>` : ''}
              ${live?.guardOrDelivery ? `<span class="vf-led bonus">全家福!</span>` : ''}
              ${live?.extremePanic ? `<span class="vf-led hot">🔥极限+200</span>` : ''}
              ${live?.slippedAirborne ? `<span class="vf-led hot">🍌腾空!</span>` : ''}
              ${live?.brokenVasePanic ? `<span class="vf-led hot">💥碎瓶爆款!</span>` : ''}
            </div>
          </div>
        </div>
      `;
    } else {
      this.viewfinderLayer.className = 'hud-viewfinder';
      this.viewfinderLayer.innerHTML = '';
    }

    if (hud.viewMode === 'isometric') {
      this.drawMinimap(hud.minimap);
    }

    const capDef = ITEMS_BY_ID[hud.captureId];
    const gadgetHtml = [0, 1]
      .map((i) => {
        const g = hud.gadgets[i];
        if (!g) {
          return `<div class="hotbar-slot empty"><span class="hk">${i + 1}</span><span class="h-name">空槽</span></div>`;
        }
        const def = ITEMS_BY_ID[g.id];
        const sub = g.stunned
          ? '重启中'
          : g.id === 'housekeeping_cart'
            ? g.active
              ? '伪装/敲门'
              : '切换伪装'
            : def.isRC
              ? g.deployed
                ? 'Tab视角'
                : '部署'
              : `×${g.charges}`;
        return `
          <div class="hotbar-slot ${g.active ? 'active' : ''} ${g.stunned ? 'stunned' : ''}">
            <span class="hk">${i + 1}</span>
            <span class="h-icon">${def.icon}</span>
            <div class="h-info">
              <div class="h-name">${def.name}</div>
              <div class="h-sub">${sub}</div>
            </div>
          </div>
        `;
      })
      .join('');

    const rcSlotHtml = hud.rcAvailable
      ? `
        <div class="hotbar-slot rc-slot ${hud.viewMode === 'rc' ? 'active' : ''}">
          <span class="hk">Tab</span>
          <span class="h-icon">${hud.rcKind === 'drone' ? '🚁' : '🤖'}</span>
          <div class="h-info">
            <div class="h-name">遥控</div>
            <div class="h-sub">${hud.viewMode === 'rc' ? '控制中' : '切换'}</div>
          </div>
        </div>
      `
      : '';

    this.hotbarEl.innerHTML = `
      <div class="hotbar-slot capture-slot ${hud.viewMode === 'viewfinder' ? 'active' : ''}">
        <span class="hk">F/右键</span>
        <span class="h-icon">${capDef.icon}</span>
        <div class="h-info">
          <div class="h-name">${capDef.name}</div>
          <div class="h-sub">${hud.shotsLeft}/${hud.maxShots}</div>
        </div>
      </div>
      ${gadgetHtml}
      ${rcSlotHtml}
    `;
  }

  private drawMinimap(m: MinimapSnapshot): void {
    const ctx = this.minimapCtx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const { minX, maxX, minZ, maxZ } = m.bounds;
    const spanX = maxX - minX;
    const spanZ = maxZ - minZ;

    const toX = (wx: number) => 6 + ((wx - minX) / spanX) * (w - 12);
    const toY = (wz: number) => 6 + ((wz - minZ) / spanZ) * (h - 12);
    const scaleX = (w - 12) / spanX;
    const scaleZ = (h - 12) / spanZ;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(12, 20, 36, 0.9)';
    ctx.fillRect(0, 0, w, h);

    // 6 Colored Resort Zones!
    // Corridor
    ctx.fillStyle = 'rgba(190, 24, 93, 0.25)';
    ctx.fillRect(toX(-16), toY(-13), 6 * scaleX, 26 * scaleZ);
    // Kitchen (NW)
    ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
    ctx.fillRect(toX(-10), toY(-13), 13 * scaleX, 10 * scaleZ);
    // Lounge (Center)
    ctx.fillStyle = 'rgba(20, 184, 166, 0.16)';
    ctx.fillRect(toX(-10), toY(-3), 15.4 * scaleX, 8.5 * scaleZ);
    // Master Suite (NE)
    ctx.fillStyle = 'rgba(251, 113, 133, 0.16)';
    ctx.fillRect(toX(5.4), toY(-13), 14.6 * scaleX, 15 * scaleZ);
    // Spa (SE)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.fillRect(toX(6), toY(2), 14 * scaleX, 11 * scaleZ);
    // Sunset Pool (South)
    ctx.fillStyle = 'rgba(6, 182, 212, 0.58)';
    ctx.fillRect(toX(-6.7), toY(7.5), 7.8 * scaleX, 4.2 * scaleZ);

    // Outer & Major Interior Walls
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(toX(-16), toY(-13), w - 12, h - 12);
    ctx.beginPath();
    ctx.moveTo(toX(-10), toY(-13));
    ctx.lineTo(toX(-10), toY(-9.5));
    ctx.moveTo(toX(-10), toY(-7.2));
    ctx.lineTo(toX(-10), toY(2.8));
    ctx.moveTo(toX(-10), toY(5.4));
    ctx.lineTo(toX(-10), toY(13));
    ctx.moveTo(toX(9.2), toY(2.0));
    ctx.lineTo(toX(20), toY(2.0));
    ctx.stroke();

    // Exit pad
    ctx.fillStyle = '#34d399';
    ctx.fillRect(toX(m.exitPos.x) - 2.5, toY(m.exitPos.z) - 5, 5, 10);

    // Wardrobes
    ctx.fillStyle = '#f59e0b';
    for (const wd of m.wardrobes) {
      ctx.fillRect(toX(wd.x) - 2.5, toY(wd.z) - 2.5, 5, 5);
    }

    if (m.lootPos) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(toX(m.lootPos.x), toY(m.lootPos.z), 3.0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (m.receiptPos) {
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(toX(m.receiptPos.x), toY(m.receiptPos.z), 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Evidence Table ring
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(toX(12.2), toY(-2.8), 4.0, 0, Math.PI * 2);
    ctx.stroke();

    for (const npc of m.npcs) {
      const nx = toX(npc.x);
      const ny = toY(npc.z);
      if (npc.role !== 'delivery' && npc.state !== 'BLINDED' && npc.state !== 'SLIPPED_AIRBORNE') {
        const coneR = npc.visionRange * scaleX;
        const centerA = Math.atan2(Math.cos(npc.yaw), Math.sin(npc.yaw));
        ctx.fillStyle =
          npc.state === 'CHASE'
            ? 'rgba(239, 68, 68, 0.38)'
            : npc.state === 'INVESTIGATE'
              ? 'rgba(249, 115, 22, 0.3)'
              : 'rgba(250, 204, 21, 0.22)';
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.arc(nx, ny, coneR, centerA - npc.visionHalfAngle, centerA + npc.visionHalfAngle);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle =
        npc.role === 'delivery'
          ? '#facc15'
          : npc.role === 'guard'
            ? '#60a5fa'
            : npc.state === 'CHASE'
              ? '#ef4444'
              : '#fb7185';
      ctx.beginPath();
      ctx.arc(nx, ny, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (m.rcPos) {
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(toX(m.rcPos.x), toY(m.rcPos.z), 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    const px = toX(m.playerX);
    const py = toY(m.playerZ);
    const pa = Math.atan2(Math.cos(m.playerYaw), Math.sin(m.playerYaw));
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(pa);
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.moveTo(5.0, 0);
    ctx.lineTo(-3.4, -3.0);
    ctx.lineTo(-1.8, 0);
    ctx.lineTo(-3.4, 3.0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
