import { audio } from '../game/audio';
import type { ChecklistTask, GooseHudState, MemePhoto } from '../game/slapstickEngine';

export interface GooseHudCallbacks {
  onStart: () => void;
  onReset: () => void;
  onSnapClick: () => void;
  onUseGadget: (slot: 0 | 1 | 2) => void;
}

export class GooseHudView {
  private root: HTMLElement;
  private cb: GooseHudCallbacks;

  private titleOverlay!: HTMLElement;
  private playShell!: HTMLElement;
  private flashEl!: HTMLElement;
  private danmakuLane!: HTMLElement;
  private directorBannerEl!: HTMLElement;
  private snapUrgentEl!: HTMLElement;
  private notebookBody!: HTMLElement;
  private taskCountEl!: HTMLElement;
  private cashEl!: HTMLElement;
  private comboEl!: HTMLElement;
  private magBtnEl!: HTMLElement;
  private polaroidRail!: HTMLElement;
  private toastEl!: HTMLElement;
  private actionHintEl!: HTMLElement;
  private snapHintEl!: HTMLElement;
  private gadgetBtns: HTMLButtonElement[] = [];
  private modalHost!: HTMLElement;

  private toastTimer: number | null = null;
  private notebookCollapsed = true;
  private latestState: GooseHudState | null = null;

  constructor(root: HTMLElement, cb: GooseHudCallbacks) {
    this.root = root;
    this.cb = cb;
    this.mount();
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="gh-root">
        <div class="gh-flash" id="gh-flash"></div>
        <div class="gh-danmaku-lane" id="gh-danmaku"></div>

        <!-- Instant-Joy Title Overlay floating right over the living sunlit 3D Courtyard -->
        <div class="gh-title-overlay" id="gh-title">
          <div class="gh-title-card">
            <div class="gh-badge">CAUGHT RED-HANDED · 大鹅风整蛊偷拍喜剧</div>
            <h1>📸 抓拍大作战：808 庭院大闹剧</h1>
            <p class="gh-pitch">
              扯顶流假发扔泳池、拔走椅子看他露裤衩、吓飞大厨奶油蛋糕、收音机丢水洼电出爆炸头、嫁祸保安看两人吵架——随时<strong>右键一键推近拍沙雕表情包</strong>！
            </p>
            <div class="gh-key-cards">
              <div><kbd>WASD</kbd><span>Q弹小跑</span></div>
              <div><kbd>左键 / E</kbd><span>一键抢·拿·秒扔·捣蛋</span></div>
              <div><kbd>Space</kbd><span>嘎!! 惊吓怪叫撞飞</span></div>
              <div><kbd>右键 / F</kbd><span>特写秒拍表情包</span></div>
            </div>
            <button class="gh-play-btn" id="gh-start-btn">▶ 冲进庭院开闹！</button>
          </div>
        </div>

        <!-- Clean In-Game Play HUD -->
        <div class="gh-play-shell" id="gh-play-shell" style="display:none">
          <!-- Top-Left: Compact Collapsible Act Checklist (collapsed by default so stage stays wide open!) -->
          <div class="gh-notebook">
            <div class="gh-nb-head" id="gh-nb-toggle" title="点击展开/折叠全部 6 幕清单">
              <span>📒 6幕清单 <em id="gh-task-count">0/6</em></span>
              <span class="gh-nb-arrow">▾</span>
            </div>
            <div class="gh-nb-body" id="gh-nb-body" style="display:none"></div>
            <div class="gh-combo-bar" id="gh-combo"></div>
          </div>

          <!-- Top-Center: CRYSTAL-CLEAR SINGLE ACTIVE GOAL BANNER (Zero guesswork, instant direction!) -->
          <div class="gh-director-wrap">
            <div class="gh-director-banner" id="gh-director-banner"></div>
            <div class="gh-snap-urgent" id="gh-snap-urgent">📸 绝佳名场面！立刻按「右键 / F」拍表情包！</div>
          </div>

          <!-- Top-Right: Cash, Magazine Button, Reset & Mute -->
          <div class="gh-top-right">
            <div class="gh-cash-pill">💰 ¥<strong id="gh-cash">500</strong></div>
            <button class="gh-top-btn mag" id="gh-mag-btn">📰 四格画报 (0)</button>
            <button class="gh-top-btn" id="gh-reset-btn" title="重置所有NPC和道具再来一轮">🔄 重置</button>
            <button class="gh-top-btn icon" id="gh-mute-btn">${audio.isMuted() ? '🔇' : '🔊'}</button>
          </div>

          <!-- Bottom-Right: Live Polaroid Meme Wall -->
          <div class="gh-polaroid-rail" id="gh-polaroids"></div>

          <!-- Bottom-Center: Context Hint + Snap Target + 3 Instant Toy Gadgets -->
          <div class="gh-bottom-dock">
            <div class="gh-toast" id="gh-toast"></div>
            <div class="gh-action-hint" id="gh-action-hint"></div>
            <div class="gh-snap-pill" id="gh-snap-hint">📸 右键随时抓拍沙雕表情包！</div>
            <div class="gh-toy-bar">
              <button class="gh-toy-btn" data-toy="0"><kbd>1</kbd> 🦆 尖叫鸭引怪</button>
              <button class="gh-toy-btn" data-toy="1"><kbd>2</kbd> 🍌 铺香蕉皮</button>
              <button class="gh-toy-btn" data-toy="2"><kbd>3</kbd> 🥊 弹簧冲击波</button>
              <button class="gh-toy-btn snap" id="gh-snap-btn"><kbd>右键/F</kbd> 📸 秒拍表情包</button>
            </div>
            <div class="gh-mini-keys">
              <span><kbd>WASD</kbd>跑</span>
              <span><kbd>左键/E</kbd>抢帽子·拔椅子·拿起秒扔</span>
              <span><kbd>Space</kbd>嘎!!吓飞蛋糕/推进泳池</span>
              <span><kbd>Q/R</kbd>转镜头</span>
            </div>
          </div>
        </div>

        <div class="gh-modal-host" id="gh-modal-host"></div>
      </div>
    `;

    this.titleOverlay = this.root.querySelector('#gh-title')!;
    this.playShell = this.root.querySelector('#gh-play-shell')!;
    this.flashEl = this.root.querySelector('#gh-flash')!;
    this.danmakuLane = this.root.querySelector('#gh-danmaku')!;
    this.directorBannerEl = this.root.querySelector('#gh-director-banner')!;
    this.snapUrgentEl = this.root.querySelector('#gh-snap-urgent')!;
    this.notebookBody = this.root.querySelector('#gh-nb-body')!;
    this.taskCountEl = this.root.querySelector('#gh-task-count')!;
    this.cashEl = this.root.querySelector('#gh-cash')!;
    this.comboEl = this.root.querySelector('#gh-combo')!;
    this.magBtnEl = this.root.querySelector('#gh-mag-btn')!;
    this.polaroidRail = this.root.querySelector('#gh-polaroids')!;
    this.toastEl = this.root.querySelector('#gh-toast')!;
    this.actionHintEl = this.root.querySelector('#gh-action-hint')!;
    this.snapHintEl = this.root.querySelector('#gh-snap-hint')!;
    this.modalHost = this.root.querySelector('#gh-modal-host')!;
    this.gadgetBtns = Array.from(this.root.querySelectorAll<HTMLButtonElement>('[data-toy]'));

    this.root.querySelector('#gh-start-btn')?.addEventListener('click', () => this.cb.onStart());
    this.root.querySelector('#gh-reset-btn')?.addEventListener('click', () => this.cb.onReset());
    this.root.querySelector('#gh-snap-btn')?.addEventListener('click', () => this.cb.onSnapClick());
    this.root.querySelector('#gh-mag-btn')?.addEventListener('click', () => this.openMagazineModal());
    this.root.querySelector('#gh-mute-btn')?.addEventListener('click', (e) => {
      audio.setMuted(!audio.isMuted());
      (e.currentTarget as HTMLElement).textContent = audio.isMuted() ? '🔇' : '🔊';
    });
    this.root.querySelector('#gh-nb-toggle')?.addEventListener('click', () => {
      this.notebookCollapsed = !this.notebookCollapsed;
      this.notebookBody.style.display = this.notebookCollapsed ? 'none' : 'flex';
    });
    this.gadgetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.dataset.toy) as 0 | 1 | 2;
        this.cb.onUseGadget(slot);
      });
    });
  }

  pushToast(msg: string): void {
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('show'), 2800);
  }

  spawnDanmaku(text: string): void {
    const el = document.createElement('div');
    el.className = 'gh-danmaku-chip';
    el.textContent = text;
    el.style.top = `${10 + Math.floor(Math.random() * 2) * 30}px`;
    this.danmakuLane.appendChild(el);
    window.setTimeout(() => el.remove(), 5600);
  }

  onTaskCompleted(task: ChecklistTask): void {
    this.pushToast(`🎉 清单达成！【${task.icon} ${task.text}】赏金 +¥${task.reward}！`);
    if (this.latestState && this.latestState.tasks.every((t) => t.done)) {
      window.setTimeout(() => {
        this.pushToast('👑 6 条捣蛋清单全满贯！快点右上角「📰 四格画报」欣赏你的社死特刊！');
      }, 1500);
    }
  }

  onMemeSnapped(_photo: MemePhoto): void {
    // Polaroid rail auto-refreshes via update(); trigger pop animation!
    this.polaroidRail.classList.remove('pop');
    void this.polaroidRail.offsetWidth;
    this.polaroidRail.classList.add('pop');
  }

  update(state: GooseHudState): void {
    this.latestState = state;
    this.flashEl.style.opacity = String(Math.min(1, state.flashAlpha));
    this.titleOverlay.style.display = state.started ? 'none' : 'flex';
    this.playShell.style.display = state.started ? 'block' : 'none';
    if (!state.started) return;

    this.taskCountEl.textContent = `${state.completedCount}/${state.tasks.length}`;
    this.cashEl.textContent = state.totalCash.toLocaleString();
    this.magBtnEl.textContent = `📰 四格画报 (${state.photos.length})`;
    this.magBtnEl.classList.toggle('glow', state.photos.length > 0 || state.allActsDone);

    this.directorBannerEl.innerHTML = `
      <div class="gh-dir-title">${state.directorStepTitle}</div>
      <div class="gh-dir-body">${state.directorStepBody}</div>
    `;
    this.snapUrgentEl.style.display = state.snapNowUrgent ? 'inline-block' : 'none';

    this.notebookBody.innerHTML = state.tasks
      .map(
        (t) => `
        <div class="gh-task ${t.done ? 'done' : ''}" title="${t.hint}">
          <span class="gh-chk">${t.done ? '✅' : '☐'}</span>
          <span class="gh-ttxt">${t.icon} ${t.text}</span>
          <span class="gh-trew">+¥${t.reward}</span>
        </div>
      `,
      )
      .join('');

    if (state.chaosCombo >= 2 && state.chaosComboTimer > 0) {
      this.comboEl.style.display = 'block';
      this.comboEl.textContent = `🔥 ${state.chaosCombo}x 连锁大乱斗！`;
    } else {
      this.comboEl.style.display = 'none';
    }

    if (state.actionHint) {
      this.actionHintEl.style.display = 'inline-block';
      this.actionHintEl.textContent = state.actionHint;
    } else {
      this.actionHintEl.style.display = 'none';
    }
    this.snapHintEl.textContent = state.snapTargetHint;

    const labels = ['🦆 尖叫鸭', '🍌 香蕉皮', '🥊 弹簧波'];
    this.gadgetBtns.forEach((btn, idx) => {
      const cd = state.gadgetCooldowns[idx];
      btn.disabled = cd > 0;
      btn.innerHTML = `<kbd>${idx + 1}</kbd> ${labels[idx]}${cd > 0 ? ` (${cd.toFixed(0)}s)` : ''}`;
    });

    // Live Polaroid Meme Thumbnails in Bottom-Right!
    this.polaroidRail.innerHTML = state.photos
      .slice(0, 3)
      .map(
        (p, idx) => `
        <button class="gh-polaroid" data-pidx="${idx}" title="${p.caption}">
          <img src="${p.dataUrl}" alt="${p.caption}" />
          <span class="gh-p-rank rank-${p.rank.replace('+', 'p')}">${p.rank}</span>
        </button>
      `,
      )
      .join('');
    this.polaroidRail.querySelectorAll<HTMLButtonElement>('[data-pidx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const photo = state.photos[Number(btn.dataset.pidx)];
        if (photo) this.openSingleLightbox(photo);
      });
    });
  }

  private openSingleLightbox(photo: MemePhoto): void {
    this.modalHost.innerHTML = `
      <div class="magazine-backdrop" id="gh-lb-close">
        <div class="gh-lb-card" onclick="event.stopPropagation()">
          <img src="${photo.dataUrl}" alt="${photo.caption}" />
          <div class="gh-lb-meta">
            <h3>${photo.caption}</h3>
            <div class="gh-lb-tags">
              <span class="chip accent">${photo.rank} · ${photo.score}分</span>
              ${photo.subTags.map((t) => `<span class="chip">${t}</span>`).join('')}
            </div>
            <div class="gh-lb-actions">
              <a class="btn-primary" href="${photo.dataUrl}" download="808_meme_${photo.score}.jpg">💾 保存这张表情包</a>
              <button class="btn-secondary" id="gh-lb-x">继续捣蛋</button>
            </div>
          </div>
        </div>
      </div>
    `;
    const close = () => {
      this.modalHost.innerHTML = '';
    };
    this.modalHost.querySelector('#gh-lb-close')?.addEventListener('click', close);
    this.modalHost.querySelector('#gh-lb-x')?.addEventListener('click', close);
  }

  private openMagazineModal(): void {
    const state = this.latestState;
    if (!state) return;
    const photos = state.photos.slice(0, 4);
    const totalScore = photos.reduce((s, p) => s + p.score, 0);

    this.modalHost.innerHTML = `
      <div class="magazine-backdrop" id="gh-mag-close">
        <article class="gh-magazine" onclick="event.stopPropagation()">
          <header class="gh-mag-head">
            <div class="gh-mag-meta">
              <span>808 庭院大闹剧 · 特刊号外</span>
              <span>捣蛋清单：${state.completedCount}/${state.tasks.length} 达成</span>
              <span>累计赏金：¥${state.totalCash.toLocaleString()}</span>
            </div>
            <h2>📰《每日吃瓜周刊》四格社死名画特辑</h2>
            <p>${photos.length > 0 ? `本期精选 ${photos.length} 张独家神图，全网热度总分 ${totalScore}！点击任意照片可保存表情包！` : '你还没有拍下表情包呢！回到庭院按「右键」秒拍一张吧！'}</p>
          </header>

          <div class="gh-mag-grid">
            ${
              photos.length > 0
                ? photos
                    .map(
                      (p) => `
                  <a class="gh-mag-cell" href="${p.dataUrl}" download="808_scoop_${p.score}.jpg" title="点击下载保存表情包">
                    <img src="${p.dataUrl}" alt="${p.caption}" />
                    <div class="gh-mag-cap">
                      <strong>${p.caption}</strong>
                      <span>${p.rank} · ${p.score}分 · 💾保存</span>
                    </div>
                  </a>
                `,
                    )
                    .join('')
                : `<div class="gh-mag-empty">📸 按 <strong>鼠标右键</strong> 或 <strong>F</strong>，镜头会自动推近出糗目标秒拍高清沙雕表情包！</div>`
            }
          </div>

          <footer class="gh-mag-foot">
            <button class="btn-secondary" id="gh-mag-reset">🔄 重置庭院再来一轮</button>
            <button class="btn-primary" id="gh-mag-resume">▶ 返回庭院继续捣蛋！</button>
          </footer>
        </article>
      </div>
    `;

    const close = () => {
      this.modalHost.innerHTML = '';
    };
    this.modalHost.querySelector('#gh-mag-close')?.addEventListener('click', close);
    this.modalHost.querySelector('#gh-mag-resume')?.addEventListener('click', close);
    this.modalHost.querySelector('#gh-mag-reset')?.addEventListener('click', () => {
      close();
      this.cb.onReset();
    });
  }
}
