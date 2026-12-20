import { CHALLENGES } from '../data/challenges';
import { HEADLINES } from '../data/headlines';
import { CAPTURE_ITEMS, GADGET_ITEMS, ITEMS_BY_ID } from '../data/items';
import {
  ENVIRONMENT_MODIFIERS,
  PERSONALITY_MODIFIERS,
  TWIST_MODIFIERS,
} from '../data/modifiers';
import { STAGES } from '../data/stages';
import { getPaparazziRank } from '../data/stunts';
import type {
  ActiveContract,
  EnvironmentId,
  GadgetId,
  ItemDef,
  ItemId,
  PersonalityId,
  SavedPhotoEntry,
  StageId,
  TwistId,
} from '../data/types';
import { audio } from '../game/audio';
import { saveStore } from '../state/saveStore';

export interface LobbyCallbacks {
  getContract: () => ActiveContract;
  onSelectStage: (stageId: StageId) => void;
  onRerollContract: () => void;
  onSetManualContract: (
    twist?: TwistId,
    personality?: PersonalityId,
    environment?: EnvironmentId,
  ) => void;
  onStartRun: () => void;
}

type DrawerKind = null | 'shop' | 'challenges' | 'compendium' | 'dev';

export class LobbyView {
  private root: HTMLElement;
  private cb: LobbyCallbacks;
  private activeDrawer: DrawerKind = null;
  private wipeConfirm = false;
  private lightboxPhoto: SavedPhotoEntry | null = null;
  private unsubscribe: (() => void) | null = null;
  private noticeText = '';
  private noticeTimer: number | null = null;

  constructor(root: HTMLElement, cb: LobbyCallbacks) {
    this.root = root;
    this.cb = cb;
    this.unsubscribe = saveStore.subscribe(() => this.render());
    this.render();
  }

  destroy(): void {
    if (this.unsubscribe) this.unsubscribe();
    if (this.noticeTimer) window.clearTimeout(this.noticeTimer);
  }

  private flashNotice(msg: string): void {
    this.noticeText = msg;
    this.render();
    if (this.noticeTimer) window.clearTimeout(this.noticeTimer);
    this.noticeTimer = window.setTimeout(() => {
      this.noticeText = '';
      this.render();
    }, 2400);
  }

  render(): void {
    const save = saveStore.getData();
    const contract = this.cb.getContract();
    const cap = ITEMS_BY_ID[save.loadout.capture];
    const gadgets = save.loadout.gadgets.map((id) => ITEMS_BY_ID[id]);
    const rankInfo = getPaparazziRank(save);

    this.root.innerHTML = `
      <div class="game-lobby">
        <!-- Floating Top Game Header (Never obscures the 3D Stage!) -->
        <header class="gl-topbar">
          <div class="gl-brand">
            <span class="gl-logo-tag">CAUGHT RED-HANDED</span>
            <h1 class="gl-title">抓拍大作战</h1>
            <span class="gl-rank-pill" title="根据累计收益、挑战与图鉴晋升">${rankInfo.icon} Lv.${rankInfo.level} ${rankInfo.title}</span>
          </div>

          <div class="gl-nav">
            <div class="gl-cash">💰 <strong>¥${save.cash.toLocaleString()}</strong></div>
            <button class="gl-nav-btn ${this.activeDrawer === 'shop' ? 'active' : ''}" data-drawer="shop">
              🛍 装备库 <em>${cap.icon}${gadgets.map((g) => g.icon).join('')}</em>
            </button>
            <button class="gl-nav-btn ${this.activeDrawer === 'challenges' ? 'active' : ''}" data-drawer="challenges">
              🏆 挑战 <em>${save.completedChallenges.length}/${CHALLENGES.length}</em>
            </button>
            <button class="gl-nav-btn ${this.activeDrawer === 'compendium' ? 'active' : ''}" data-drawer="compendium">
              📰 图鉴 <em>${save.unlockedHeadlines.length}/${HEADLINES.length}</em>
            </button>
            <button class="gl-nav-btn dev ${this.activeDrawer === 'dev' ? 'active' : ''}" data-drawer="dev" title="测试模式">
              🛠
            </button>
            <button class="gl-nav-btn icon-only" id="btn-mute" title="开关音效">
              ${audio.isMuted() ? '🔇' : '🔊'}
            </button>
          </div>
        </header>

        ${this.noticeText ? `<div class="gl-notice">${this.noticeText}</div>` : ''}

        <!-- Center Stage Title Watermark floating delicately over open 3D scene -->
        <div class="gl-stage-hero ${this.activeDrawer ? 'dimmed' : ''}">
          <span class="hero-code" style="--stage-accent:${contract.stage.accent}">${contract.stage.code} · ${'★'.repeat(contract.stage.stars)}</span>
          <h2 class="hero-name">${contract.stage.icon} ${contract.stage.name}</h2>
          <p class="hero-sub">${contract.stage.highlight}</p>
        </div>

        <!-- Floating Bottom Play Dock — Always 100% Visible at Every Resolution! -->
        <footer class="gl-bottom-dock">
          <div class="gl-stage-pills">
            ${STAGES.map(
              (s) => `
              <button class="stage-pill ${contract.stage.id === s.id ? 'active' : ''}" data-stage="${s.id}" style="--stage-accent:${s.accent}">
                <span class="sp-icon">${s.icon}</span>
                <span class="sp-text">
                  <strong>${s.name}</strong>
                  <small>赏金 ×${s.bountyMult.toFixed(2)} · ${'★'.repeat(s.stars)}</small>
                </span>
              </button>
            `,
            ).join('')}
          </div>

          <div class="gl-launch-row">
            <div class="gl-contract-strip">
              <span class="c-chip" style="--mc:${contract.twist.accent}" title="${contract.twist.description}">
                ${contract.twist.icon} ${contract.twist.name}
              </span>
              <span class="c-chip" style="--mc:${contract.personality.accent}" title="${contract.personality.description}">
                ${contract.personality.icon} ${contract.personality.name}
              </span>
              <span class="c-chip" style="--mc:${contract.environment.accent}" title="${contract.environment.description}">
                ${contract.environment.icon} ${contract.environment.name}
              </span>
              <span class="c-mult">总倍率 <strong>×${contract.totalMultiplier.toFixed(2)}</strong></span>
              <button class="btn-reroll-mini" id="btn-reroll" title="重抽三池词条">🎲 重抽</button>
            </div>

            <button class="btn-play-giant" id="btn-start">
              ▶ 开始潜入
            </button>
          </div>
        </footer>

        <!-- Sleek Slide-Over Glass Drawer (Shop / Challenges / Compendium / Dev) -->
        ${
          this.activeDrawer
            ? `
          <div class="drawer-backdrop" id="drawer-backdrop">
            <aside class="slide-drawer" onclick="event.stopPropagation()">
              <div class="drawer-head">
                <h3>${this.getDrawerTitle(this.activeDrawer)}</h3>
                <button class="drawer-close" id="btn-drawer-close">✕</button>
              </div>
              <div class="drawer-body">
                ${this.renderDrawerContent(this.activeDrawer, cap, gadgets, contract)}
              </div>
            </aside>
          </div>
        `
            : ''
        }

        ${
          this.lightboxPhoto
            ? `
          <div class="lightbox-backdrop" id="lightbox-close">
            <div class="lightbox-card" onclick="event.stopPropagation()">
              <img src="${this.lightboxPhoto.dataUrl}" alt="抓拍原图" />
              <div class="lightbox-meta">
                <h3>${this.lightboxPhoto.headlineTitle}</h3>
                <div class="lightbox-tags">
                  <span class="chip accent">${this.lightboxPhoto.rank ?? 'A'} 级 · ${this.lightboxPhoto.score} 分</span>
                  <span class="chip">${this.lightboxPhoto.stageName ?? '808 套房'}</span>
                  <span class="chip">${this.lightboxPhoto.dateStr}</span>
                  ${this.lightboxPhoto.tags.map((t) => `<span class="chip">${t}</span>`).join('')}
                </div>
                <button class="btn-secondary" id="btn-lightbox-x">关闭大图</button>
              </div>
            </div>
          </div>
        `
            : ''
        }
      </div>
    `;

    this.bindDomEvents();
  }

  private getDrawerTitle(d: DrawerKind): string {
    if (d === 'shop') return '🛍 暗网装备库 & 出战配装';
    if (d === 'challenges') return '🏆 狗仔挑战清单';
    if (d === 'compendium') return '📰 社死八卦图鉴 & 抓拍相册';
    return '🛠 开发者测试模式';
  }

  private renderDrawerContent(
    d: DrawerKind,
    cap: ItemDef,
    gadgets: ItemDef[],
    contract: ActiveContract,
  ): string {
    const save = saveStore.getData();
    if (d === 'shop') {
      return `
        <div class="loadout-strip">
          <div class="slot-box capture">
            <span class="slot-label">📷 拍摄 (1/1)</span>
            <div class="slot-val">${cap.icon} ${cap.name}</div>
          </div>
          <div class="slot-box ${gadgets[0] ? 'filled' : 'empty'}">
            <span class="slot-label">键 [1] 装备</span>
            ${
              gadgets[0]
                ? `<div class="slot-val">${gadgets[0].icon} ${gadgets[0].name} <button class="mini-unequip" data-unequip="${gadgets[0].id}">✕</button></div>`
                : `<div class="slot-val muted">空槽位</div>`
            }
          </div>
          <div class="slot-box ${gadgets[1] ? 'filled' : 'empty'}">
            <span class="slot-label">键 [2] 装备</span>
            ${
              gadgets[1]
                ? `<div class="slot-val">${gadgets[1].icon} ${gadgets[1].name} <button class="mini-unequip" data-unequip="${gadgets[1].id}">✕</button></div>`
                : `<div class="slot-val muted">空槽位</div>`
            }
          </div>
        </div>
        <h4 class="shop-section-title">📷 拍摄设备（单局限带 1 件）</h4>
        <div class="item-grid">${CAPTURE_ITEMS.map((i) => this.renderItemCard(i)).join('')}</div>
        <h4 class="shop-section-title">🎒 辅助装备（最多带 2 件）</h4>
        <div class="item-grid">${GADGET_ITEMS.map((i) => this.renderItemCard(i)).join('')}</div>
      `;
    }

    if (d === 'challenges') {
      return `
        <div class="challenge-list">
          ${CHALLENGES.map((ch) => {
            const done = save.completedChallenges.includes(ch.id);
            const masked = ch.hidden && !done;
            return `
              <div class="challenge-card ${done ? 'done' : ''} ${masked ? 'hidden-ch' : ''}">
                <div class="ch-icon">${masked ? '❓' : ch.icon}</div>
                <div class="ch-body">
                  <div class="ch-head">
                    <h4>${masked ? '隐藏挑战 · ???' : ch.name}</h4>
                    <span class="ch-reward">${done ? '✔ 已达成' : `+¥${ch.reward}`}</span>
                  </div>
                  <p>${masked ? ch.hiddenHint : ch.description}</p>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    if (d === 'compendium') {
      return `
        <h4 class="shop-section-title">🖼 最近抓拍相册（最多 12 张实拍）</h4>
        ${
          save.album.length === 0
            ? `<div class="empty-box">暂无实拍存档！进场按右键/F举起相机、左键/空格抓拍即可自动收录！</div>`
            : `<div class="album-grid">
                ${save.album
                  .map(
                    (photo, idx) => `
                  <div class="album-card" data-photo-idx="${idx}">
                    <div class="album-thumb">
                      <img src="${photo.dataUrl}" alt="${photo.headlineTitle}" />
                      <span class="album-score">${photo.rank ?? 'A'} · ${photo.score}</span>
                    </div>
                    <div class="album-meta">
                      <div class="album-title">${photo.headlineTitle}</div>
                      <div class="album-date">${photo.stageName ?? '808 套房'} · ${photo.dateStr}</div>
                    </div>
                  </div>
                `,
                  )
                  .join('')}
              </div>`
        }
        <h4 class="shop-section-title">📰 毒舌头条图鉴（${save.unlockedHeadlines.length}/${HEADLINES.length}）</h4>
        <div class="headline-grid">
          ${HEADLINES.map((h) => {
            const unlocked = save.unlockedHeadlines.includes(h.id);
            return `
              <div class="headline-entry ${unlocked ? 'unlocked' : 'locked'}">
                <div class="hl-head">
                  <span class="hl-stamp">${unlocked ? h.stamp : '未收录'}</span>
                </div>
                <h4>${unlocked ? `《${h.title}》` : '《████████████》'}</h4>
                <p>${unlocked ? h.subtitle : '触发对应剧情或特殊构图解锁'}</p>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    // Dev Test Drawer
    return `
      <div class="dev-panel-full">
        <p class="dev-tip">修改下方三池词条后，背后的 3D 关卡实景会实时同步刷新！</p>
        <div class="dev-row">
          <button class="btn-dev" id="btn-dev-cash">💵 +¥10,000 测试资金</button>
          <button class="btn-dev" id="btn-dev-unlock">🔓 一键解锁全装备</button>
        </div>
        <div class="dev-selects">
          <label>
            <span>剧本反转池</span>
            <select id="dev-twist">
              ${TWIST_MODIFIERS.map(
                (m) =>
                  `<option value="${m.id}" ${contract.twist.id === m.id ? 'selected' : ''}>${m.icon} ${m.name} (×${m.multiplier})</option>`,
              ).join('')}
            </select>
          </label>
          <label>
            <span>NPC 性格池</span>
            <select id="dev-personality">
              ${PERSONALITY_MODIFIERS.map(
                (m) =>
                  `<option value="${m.id}" ${contract.personality.id === m.id ? 'selected' : ''}>${m.icon} ${m.name} (×${m.multiplier})</option>`,
              ).join('')}
            </select>
          </label>
          <label>
            <span>环境突变池</span>
            <select id="dev-env">
              ${ENVIRONMENT_MODIFIERS.map(
                (m) =>
                  `<option value="${m.id}" ${contract.environment.id === m.id ? 'selected' : ''}>${m.icon} ${m.name} (×${m.multiplier})</option>`,
              ).join('')}
            </select>
          </label>
        </div>
        <div class="dev-mod-preview">
          <div><strong>${contract.twist.icon} ${contract.twist.name}：</strong>${contract.twist.description}</div>
          <div><strong>${contract.personality.icon} ${contract.personality.name}：</strong>${contract.personality.description}</div>
          <div><strong>${contract.environment.icon} ${contract.environment.name}：</strong>${contract.environment.description}</div>
        </div>
        <button class="btn-dev danger" id="btn-dev-wipe">
          ${this.wipeConfirm ? '⚠️ 确认清空所有本地存档？再点一次' : '🗑 清空本地存档'}
        </button>
      </div>
    `;
  }

  private renderItemCard(item: ItemDef): string {
    const owned = saveStore.isOwned(item.id);
    const equipped = saveStore.isEquipped(item.id);
    const canAfford = saveStore.getData().cash >= item.price;

    let actionBtn = '';
    if (!owned) {
      actionBtn = `<button class="btn-item buy ${canAfford ? '' : 'disabled'}" data-buy="${item.id}" ${canAfford ? '' : 'disabled'}>购买 ¥${item.price.toLocaleString()}</button>`;
    } else if (equipped) {
      actionBtn =
        item.slot === 'gadget'
          ? `<button class="btn-item equipped" data-unequip="${item.id}">✔ 已装备（卸下）</button>`
          : `<button class="btn-item equipped" disabled>✔ 当前携带</button>`;
    } else {
      actionBtn = `<button class="btn-item equip" data-equip="${item.id}">装备出战</button>`;
    }

    return `
      <article class="item-card ${equipped ? 'equipped' : ''}">
        <div class="item-head">
          <span class="item-icon">${item.icon}</span>
          <div>
            <h4>${item.name}</h4>
            <span class="item-tagline">${item.tagline}</span>
          </div>
          <span class="item-price">${item.price === 0 ? '免费' : `¥${item.price.toLocaleString()}`}</span>
        </div>
        <p class="item-desc">${item.description}</p>
        <div class="item-traits">
          ${item.pros.map((p) => `<span class="trait pro">+ ${p}</span>`).join('')}
          ${item.cons.map((c) => `<span class="trait con">- ${c}</span>`).join('')}
        </div>
        <div class="item-footer">${actionBtn}</div>
      </article>
    `;
  }

  private bindDomEvents(): void {
    this.root.querySelector('#btn-start')?.addEventListener('click', () => {
      audio.unlock();
      audio.playPickup();
      this.cb.onStartRun();
    });

    this.root.querySelector('#btn-reroll')?.addEventListener('click', () => {
      audio.unlock();
      audio.playKnock();
      this.cb.onRerollContract();
      this.render();
    });

    this.root.querySelector('#btn-mute')?.addEventListener('click', () => {
      audio.setMuted(!audio.isMuted());
      this.render();
    });

    this.root.querySelectorAll<HTMLElement>('[data-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.unlock();
        audio.playPickup();
        this.cb.onSelectStage(btn.dataset.stage as StageId);
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.drawer as DrawerKind;
        this.activeDrawer = this.activeDrawer === target ? null : target;
        this.wipeConfirm = false;
        this.render();
      });
    });

    this.root.querySelector('#drawer-backdrop')?.addEventListener('click', () => {
      this.activeDrawer = null;
      this.render();
    });
    this.root.querySelector('#btn-drawer-close')?.addEventListener('click', () => {
      this.activeDrawer = null;
      this.render();
    });

    this.root.querySelectorAll<HTMLElement>('[data-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.buy as ItemId;
        const res = saveStore.buyItem(id);
        if (res.ok) {
          audio.unlock();
          audio.playEscapeSuccess();
          this.flashNotice(`🎉 已购入并装备「${ITEMS_BY_ID[id].name}」！`);
        } else {
          this.flashNotice(`⚠️ ${res.reason}`);
        }
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.equip as ItemId;
        saveStore.equipItem(id);
        audio.unlock();
        audio.playPickup();
        this.flashNotice(`✔ 已装备「${ITEMS_BY_ID[id].name}」`);
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-unequip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        saveStore.unequipGadget(btn.dataset.unequip as GadgetId);
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-photo-idx]').forEach((card) => {
      card.addEventListener('click', () => {
        const photo = saveStore.getData().album[Number(card.dataset.photoIdx)];
        if (photo) {
          this.lightboxPhoto = photo;
          this.render();
        }
      });
    });

    this.root.querySelector('#lightbox-close')?.addEventListener('click', () => {
      this.lightboxPhoto = null;
      this.render();
    });
    this.root.querySelector('#btn-lightbox-x')?.addEventListener('click', () => {
      this.lightboxPhoto = null;
      this.render();
    });

    this.root.querySelector('#btn-dev-cash')?.addEventListener('click', () => {
      saveStore.addTestCash(10000);
      audio.unlock();
      audio.playPickup();
      this.flashNotice('💵 已到账 +¥10,000 测试资金！');
    });

    this.root.querySelector('#btn-dev-unlock')?.addEventListener('click', () => {
      saveStore.unlockAllItems();
      audio.unlock();
      audio.playEscapeSuccess();
      this.flashNotice('🔓 已解锁全部 9 件装备！');
    });

    const syncDev = () => {
      const twist = (this.root.querySelector('#dev-twist') as HTMLSelectElement | null)?.value as
        | TwistId
        | undefined;
      const pers = (this.root.querySelector('#dev-personality') as HTMLSelectElement | null)
        ?.value as PersonalityId | undefined;
      const env = (this.root.querySelector('#dev-env') as HTMLSelectElement | null)?.value as
        | EnvironmentId
        | undefined;
      this.cb.onSetManualContract(twist, pers, env);
      this.render();
    };
    this.root.querySelector('#dev-twist')?.addEventListener('change', syncDev);
    this.root.querySelector('#dev-personality')?.addEventListener('change', syncDev);
    this.root.querySelector('#dev-env')?.addEventListener('change', syncDev);

    this.root.querySelector('#btn-dev-wipe')?.addEventListener('click', () => {
      if (!this.wipeConfirm) {
        this.wipeConfirm = true;
        this.render();
        return;
      }
      this.wipeConfirm = false;
      saveStore.resetSave();
      this.flashNotice('🗑 已清空所有本地存档！');
    });
  }
}
