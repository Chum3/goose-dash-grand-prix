import { audio } from '../game/audio';
import { GooseHudSnapshot, GooseTaskItem, PolaroidPhoto } from '../game/gooseEngine';

export interface StationeryHudCallbacks {
  onStart: () => void;
  onReset: () => void;
  onToggleCamera: () => void;
  onSnapClick: () => void;
  getPhotos: () => PolaroidPhoto[];
}

/**
 * Minimalist Untitled-Goose-Game Inspired Creased-Paper Stationery HUD
 * - 95% unobstructed matte-pastel 3D world!
 * - Zero neon clutter, zero floating nametags, zero noisy danmaku!
 * - Foldable cream-paper To-Do List (Tab), subtle Polaroid slide-in, and Scrapbook viewer.
 */
export class StationeryHud {
  private root: HTMLElement;
  private cb: StationeryHudCallbacks;

  private titleOverlay!: HTMLElement;
  private hudLayer!: HTMLElement;
  private listCard!: HTMLElement;
  private listToggleBtn!: HTMLButtonElement;
  private listItemsEl!: HTMLElement;
  private camBtn!: HTMLButtonElement;
  private albumBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private promptPill!: HTMLElement;
  private whisperEl!: HTMLElement;
  private polaroidPopup!: HTMLElement;
  private flashEl!: HTMLElement;
  private albumModal!: HTMLElement;
  private allDoneBanner!: HTMLElement;

  private listOpen = true;
  private whisperTimer: number | null = null;
  private polaroidTimer: number | null = null;
  private lastTaskSignature = '';

  constructor(container: HTMLElement, callbacks: StationeryHudCallbacks) {
    this.cb = callbacks;
    this.root = document.createElement('div');
    this.root.className = 'st-root';
    container.innerHTML = '';
    container.appendChild(this.root);

    this.buildDom();
    this.bindKeys();
  }

  private buildDom(): void {
    this.root.innerHTML = `
      <div class="st-flash" id="st-flash"></div>

      <!-- Serene Title Overlay right over the living lakeside village -->
      <div class="st-title-wrap" id="st-title-wrap">
        <div class="st-title-card">
          <div class="st-title-badge">LAKE GARDEN &amp; CAFÉ</div>
          <h1 class="st-title-h1">侦探大鹅 · 抓拍大作战</h1>
          <p class="st-title-sub">今天天气真好，正适合搞点小破坏，再顺手拍张头版拍立得。</p>
          <button class="st-start-btn" id="st-start-btn">▶ 开始捣蛋</button>
          <div class="st-title-keys">WASD 移动 · Shift 俯身钻洞 · 左键/E 咬住互动 · Space 嘎!! · 右键/F 拍立得</div>
        </div>
      </div>

      <!-- Minimalist In-Game Stationery HUD (95% pure open world!) -->
      <div class="st-hud hidden" id="st-hud">
        <!-- Top-Left: Foldable Creased Cream Paper To-Do List -->
        <div class="st-todo-dock">
          <button class="st-paper-pill" id="st-list-toggle" title="展开/收起捣蛋清单 (Tab)">
            📝 捣蛋清单 <span id="st-list-count">0/6</span>
          </button>
          <div class="st-paper-sheet" id="st-list-card">
            <div class="st-sheet-head">今日捣蛋计划</div>
            <ul class="st-task-list" id="st-task-list"></ul>
          </div>
        </div>

        <!-- Top-Center: Gentle Paper Whisper Toast -->
        <div class="st-whisper hidden" id="st-whisper"></div>

        <!-- Top-Right: Clean Round Utility Buttons -->
        <div class="st-top-actions">
          <button class="st-paper-pill" id="st-cam-btn" title="切换视角 (V)">🎥 长焦绘本</button>
          <button class="st-paper-pill" id="st-snap-btn" title="抓拍拍立得 (右键 / F)">📸 拍照</button>
          <button class="st-paper-pill" id="st-album-btn" title="查看拍立得剪报集">🖼 剪报 (0)</button>
          <button class="st-icon-pill" id="st-reset-btn" title="重置小镇">🔄</button>
          <button class="st-icon-pill" id="st-mute-btn" title="开关音效">🔊</button>
        </div>

        <!-- All Tasks Done Subtle Celebration Ribbon -->
        <div class="st-alldone hidden" id="st-alldone">
          ✨ 全部 6 项捣蛋达成！你就是湖畔小镇最令人类头疼的侦探大鹅！
        </div>

        <!-- Bottom-Center: Single Contextual Interaction Pill + Ultra-Clean Key Strip -->
        <div class="st-bottom-stack">
          <div class="st-prompt hidden" id="st-prompt"></div>
          <div class="st-keybar">
            <span><b>WASD</b> 移动</span>
            <span><b>Shift</b> 俯身钻洞</span>
            <span><b>左键/E</b> 咬/拖/互动</span>
            <span><b>Space</b> 嘎!!</span>
            <span><b>右键/F</b> 拍立得</span>
            <span><b>Q/R</b> 旋转</span>
            <span><b>V</b> 切视角</span>
            <span><b>Tab</b> 清单</span>
          </div>
        </div>

        <!-- Bottom-Right: Tilted Storybook Polaroid Slide-in -->
        <div class="st-polaroid-pop hidden" id="st-polaroid-pop"></div>
      </div>

      <!-- Cream-Paper Polaroid Scrapbook Modal -->
      <div class="st-modal-backdrop hidden" id="st-album-modal">
        <div class="st-album-sheet">
          <div class="st-album-head">
            <div>
              <h2>📸 侦探大鹅 · 拍立得剪报集</h2>
              <p>每次右键 / F 抓拍都会珍藏在这里，点击图片可保存高清拍立得</p>
            </div>
            <button class="st-close-btn" id="st-album-close">✕</button>
          </div>
          <div class="st-album-grid" id="st-album-grid"></div>
        </div>
      </div>
    `;

    this.titleOverlay = this.root.querySelector('#st-title-wrap')!;
    this.hudLayer = this.root.querySelector('#st-hud')!;
    this.listCard = this.root.querySelector('#st-list-card')!;
    this.listToggleBtn = this.root.querySelector('#st-list-toggle')!;
    this.listItemsEl = this.root.querySelector('#st-task-list')!;
    this.camBtn = this.root.querySelector('#st-cam-btn')!;
    this.albumBtn = this.root.querySelector('#st-album-btn')!;
    this.muteBtn = this.root.querySelector('#st-mute-btn')!;
    this.promptPill = this.root.querySelector('#st-prompt')!;
    this.whisperEl = this.root.querySelector('#st-whisper')!;
    this.polaroidPopup = this.root.querySelector('#st-polaroid-pop')!;
    this.flashEl = this.root.querySelector('#st-flash')!;
    this.albumModal = this.root.querySelector('#st-album-modal')!;
    this.allDoneBanner = this.root.querySelector('#st-alldone')!;

    this.root.querySelector('#st-start-btn')!.addEventListener('click', () => {
      this.cb.onStart();
    });

    this.listToggleBtn.addEventListener('click', () => {
      this.listOpen = !this.listOpen;
      this.listCard.classList.toggle('collapsed', !this.listOpen);
    });

    this.camBtn.addEventListener('click', () => {
      this.cb.onToggleCamera();
    });

    this.root.querySelector('#st-snap-btn')!.addEventListener('click', () => {
      this.cb.onSnapClick();
    });

    this.albumBtn.addEventListener('click', () => {
      this.openAlbum();
    });

    this.root.querySelector('#st-reset-btn')!.addEventListener('click', () => {
      this.cb.onReset();
      this.showWhisper('小镇已恢复整洁——继续你的恶作剧吧！');
    });

    this.muteBtn.addEventListener('click', () => {
      const next = !audio.isMuted();
      audio.setMuted(next);
      this.muteBtn.textContent = next ? '🔇' : '🔊';
    });

    this.root.querySelector('#st-album-close')!.addEventListener('click', () => {
      this.albumModal.classList.add('hidden');
    });

    this.albumModal.addEventListener('click', (e) => {
      if (e.target === this.albumModal) {
        this.albumModal.classList.add('hidden');
      }
    });
  }

  private bindKeys(): void {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Tab') {
        e.preventDefault();
        this.listOpen = !this.listOpen;
        this.listCard.classList.toggle('collapsed', !this.listOpen);
      } else if (e.code === 'Escape') {
        this.albumModal.classList.add('hidden');
      }
    });
  }

  public update(snap: GooseHudSnapshot): void {
    this.titleOverlay.classList.toggle('hidden', snap.started);
    this.hudLayer.classList.toggle('hidden', !snap.started);
    if (!snap.started) return;

    const countSpan = this.root.querySelector('#st-list-count');
    if (countSpan) countSpan.textContent = `${snap.completedCount}/${snap.tasks.length}`;

    this.camBtn.textContent = snap.cameraMode === 'storybook' ? '🎥 长焦绘本' : '🎥 越肩视角';
    this.albumBtn.textContent = `🖼 剪报 (${snap.photoCount})`;
    this.allDoneBanner.classList.toggle('hidden', !snap.allDone);

    // Update contextual prompt pill ONLY when near an interactable or holding something
    if (snap.promptText) {
      this.promptPill.textContent = snap.promptText;
      this.promptPill.classList.remove('hidden');
    } else if (snap.inBush) {
      this.promptPill.textContent = '🌿 已藏身灌木丛 · 人类看不见你！（按 Space 突袭「嘎!!」）';
      this.promptPill.classList.remove('hidden');
    } else if (snap.inPond) {
      this.promptPill.textContent = '💧 池塘畅游中 · 人类下不了水！';
      this.promptPill.classList.remove('hidden');
    } else {
      this.promptPill.classList.add('hidden');
    }

    // Only re-render list DOM when task states change
    const sig = snap.tasks.map((t) => `${t.id}:${t.done ? 1 : 0}`).join('|');
    if (sig !== this.lastTaskSignature) {
      this.lastTaskSignature = sig;
      this.listItemsEl.innerHTML = snap.tasks
        .map(
          (t) => `
          <li class="st-task-item ${t.done ? 'done' : ''}">
            <span class="st-check">${t.done ? '✓' : '○'}</span>
            <div class="st-task-copy">
              <div class="st-task-label">${t.label}</div>
              ${!t.done ? `<div class="st-task-hint">${t.hint}</div>` : ''}
            </div>
          </li>
        `,
        )
        .join('');
    }
  }

  public onTaskChecked(task: GooseTaskItem): void {
    // Gently unfold list briefly so player enjoys the crisp ink strikethrough!
    this.listOpen = true;
    this.listCard.classList.remove('collapsed');
    this.showWhisper(`✓ 划掉一项：${task.label}！`);
  }

  public showWhisper(text: string): void {
    this.whisperEl.textContent = text;
    this.whisperEl.classList.remove('hidden');
    if (this.whisperTimer) window.clearTimeout(this.whisperTimer);
    this.whisperTimer = window.setTimeout(() => {
      this.whisperEl.classList.add('hidden');
    }, 3600);
  }

  public onPolaroidSnapped(photo: PolaroidPhoto): void {
    // Brief warm camera shutter flash
    this.flashEl.classList.remove('active');
    void this.flashEl.offsetWidth;
    this.flashEl.classList.add('active');

    this.polaroidPopup.innerHTML = `
      <div class="st-pol-card" id="st-pol-latest">
        ${photo.isScoop ? '<span class="st-pol-stamp">头版特报</span>' : ''}
        <img src="${photo.dataUrl}" alt="${photo.caption}" />
        <div class="st-pol-cap">${photo.caption}</div>
        <div class="st-pol-sub">${photo.subline}</div>
      </div>
    `;
    this.polaroidPopup.classList.remove('hidden');
    this.polaroidPopup.querySelector('#st-pol-latest')?.addEventListener('click', () => {
      this.openAlbum();
    });

    if (this.polaroidTimer) window.clearTimeout(this.polaroidTimer);
    this.polaroidTimer = window.setTimeout(() => {
      this.polaroidPopup.classList.add('hidden');
    }, 5200);
  }

  private openAlbum(): void {
    const photos = this.cb.getPhotos();
    const grid = this.root.querySelector('#st-album-grid')!;
    if (photos.length === 0) {
      grid.innerHTML = `<div class="st-album-empty">还没有拍下任何拍立得哦～<br/>在游戏里按 <b>鼠标右键</b> 或 <b>F</b> 随时记录社死瞬间！</div>`;
    } else {
      grid.innerHTML = photos
        .map(
          (p, i) => `
          <div class="st-album-pol" data-idx="${i}">
            ${p.isScoop ? '<span class="st-pol-stamp">头版</span>' : ''}
            <img src="${p.dataUrl}" alt="${p.caption}" />
            <div class="st-pol-cap">${p.caption}</div>
            <div class="st-pol-row">
              <span>${p.subline}</span>
              <a class="st-dl-btn" href="${p.dataUrl}" download="goose_scoop_${i + 1}.jpg">保存</a>
            </div>
          </div>
        `,
        )
        .join('');
    }
    this.albumModal.classList.remove('hidden');
  }
}
