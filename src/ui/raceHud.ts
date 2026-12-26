import { audio } from '../game/audio';
import { getInviteShareUrl } from '../game/netClient';
import {
  ANIMAL_SPECS,
  AnimalCategory,
  AnimalSpec,
  AnimalSpecies,
  BOOST_TRAILS,
  BoostTrailId,
  COSMETIC_HATS,
  CosmeticHatId,
  EMOTE_LIST,
  EmoteId,
  getAnimalTerrainRatings,
} from '../game/raceArt';
import { LiveStandingEntry, PlayerHudUnit, RaceFinishSummary, RaceHudSnapshot } from '../game/raceEngine';
import { getTrackPreviewSvgPath, TRACK_THEME_LIST, TRACK_THEMES, TrackThemeId } from '../game/raceTrack';
import { renderAnimalAvatarSvg, UI_ICONS } from './raceIcons';

export interface RaceHudCallbacks {
  onSelectTheme: (theme: TrackThemeId) => void;
  onSetPlayerCount: (count: 1 | 2) => void;
  onSelectAnimal: (species: AnimalSpecies, slot: 1 | 2) => void;
  onSelectHat: (hat: CosmeticHatId) => void;
  onSelectTrail: (trail: BoostTrailId) => void;
  onTriggerEmote: (emote: EmoteId) => void;
  onSetLaps: (laps: number) => void;
  onStartRace: () => void;
  onStartGrandPrixCup: () => void;
  onAdvanceCupRace: () => void;
  onReturnToSelect: () => void;
  onToggleCamera: () => void;
  onCycleQuality: () => void;
  onUseItem: () => void;
  onUseSkill: () => void;
  onUseDive: () => void;
  onToggleAutoRun: () => void;
  onTouchSteer: (val: number) => void;
  onTouchThrottle: (val: number) => void;
  onTouchSprint: (held: boolean) => void;
  onTouchCarve: (held: boolean) => void;
  onTouchJump: (held: boolean) => void;
  onSetPlayerName: (name: string) => void;
  onCreateOnlineRoom: () => void;
  onJoinOnlineRoom: (code: string) => void;
  onLeaveOnlineRoom: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const t = Math.floor((sec * 10) % 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${t}`;
}

function ordinalSuffix(rank: number): string {
  if (rank === 1) return 'st';
  if (rank === 2) return 'nd';
  if (rank === 3) return 'rd';
  return 'th';
}

const TRACK_UI_STYLE: Record<TrackThemeId, { bg: string; accent: string; short: string }> = {
  village: { bg: 'linear-gradient(155deg, #6ec45e 0%, #3d8345 100%)', accent: '#48934b', short: '湖畔村' },
  seaside_harbor: { bg: 'linear-gradient(155deg, #32bed4 0%, #1d7aa6 100%)', accent: '#1e88ad', short: '海港' },
  autumn_farm: { bg: 'linear-gradient(155deg, #f09242 0%, #c44a2f 100%)', accent: '#d15634', short: '南瓜谷' },
  snow_onsen: { bg: 'linear-gradient(155deg, #74c2f0 0%, #3d7cb8 100%)', accent: '#3d82bd', short: '雪温泉' },
  desert_canyon: { bg: 'linear-gradient(155deg, #f2a24e 0%, #c96230 100%)', accent: '#cf6b32', short: '沙漠谷' },
  sakura_sky: { bg: 'linear-gradient(155deg, #f79ab8 0%, #d45d8a 100%)', accent: '#d6608b', short: '樱花云' },
  akina_pass: { bg: 'linear-gradient(155deg, #5d78a6 0%, #2f4368 100%)', accent: '#3d5685', short: '秋名山' },
};

const ANIMAL_CARD_BG: Record<AnimalSpecies, string> = {
  goose: 'linear-gradient(160deg, #ffbe5c 0%, #f07d38 100%)',
  corgi: 'linear-gradient(160deg, #ffd166 0%, #e08434 100%)',
  bunny: 'linear-gradient(160deg, #ffb4c8 0%, #e07094 100%)',
  pig: 'linear-gradient(160deg, #ff9ebb 0%, #dc6388 100%)',
  sheep: 'linear-gradient(160deg, #7ad2f0 0%, #4490bd 100%)',
  cat: 'linear-gradient(160deg, #ffb36b 0%, #e36c24 100%)',
  duck: 'linear-gradient(160deg, #ffe566 0%, #f0ab1d 100%)',
  fox: 'linear-gradient(160deg, #ff9666 0%, #cf4c1e 100%)',
  panda: 'linear-gradient(160deg, #86d496 0%, #3d7d52 100%)',
  penguin: 'linear-gradient(160deg, #74c7f7 0%, #2b6fb3 100%)',
  frog: 'linear-gradient(160deg, #8ee878 0%, #3c9b3c 100%)',
  hamster: 'linear-gradient(160deg, #ffe094 0%, #d9913b 100%)',
  shiba: 'linear-gradient(160deg, #ffbf75 0%, #cc6d29 100%)',
  owl: 'linear-gradient(160deg, #c9a788 0%, #7a573d 100%)',
  bull: 'linear-gradient(160deg, #f27466 0%, #a82822 100%)',
  capybara: 'linear-gradient(160deg, #d9ae7e 0%, #8f633e 100%)',
  kangaroo: 'linear-gradient(160deg, #f0b26c 0%, #b8682c 100%)',
  hedgehog: 'linear-gradient(160deg, #a8826b 0%, #5c3f30 100%)',
  alpaca: 'linear-gradient(160deg, #f09e7c 0%, #c45242 100%)',
  koala: 'linear-gradient(160deg, #aebac6 0%, #6c7a88 100%)',
  raccoon: 'linear-gradient(160deg, #98a29e 0%, #4b5458 100%)',
  flamingo: 'linear-gradient(160deg, #fda4ba 0%, #dc6384 100%)',
  polarbear: 'linear-gradient(160deg, #9ad6f5 0%, #4c94c8 100%)',
  squirrel: 'linear-gradient(160deg, #e8965c 0%, #a84d22 100%)',
  hippo: 'linear-gradient(160deg, #baa8d4 0%, #7a6494 100%)',
};

function renderStatBar(label: string, val: number, cls: string, tip: string): string {
  const pct = Math.round((val / 5) * 100);
  return `
    <div class="rc-stat-chip" title="${tip}">
      <span class="rc-stat-lbl">${label}</span>
      <span class="rc-stat-bar"><i class="${cls}" style="width:${pct}%"></i></span>
    </div>
  `;
}

function renderBioRibbon(a: AnimalSpec, expanded = false): string {
  const terrains = getAnimalTerrainRatings(a)
    .map((t) => {
      const pct = Math.round((t.score / 5) * 100);
      return `
        <div class="rc-ter-chip grade-${t.grade.toLowerCase()}" title="${t.label}（${t.effect}）：${t.score}/5 (${t.grade})">
          <span class="rc-ter-lbl">${t.icon} ${t.label}</span>
          <span class="rc-ter-bar"><i style="width:${pct}%"></i></span>
          <em class="rc-ter-grade">${t.grade}</em>
        </div>
      `;
    })
    .join('');

  return `
    <div class="rc-bio-top">
      <div class="rc-bio-id">
        <span class="rc-bio-name">${a.emoji} ${a.name}</span>
        <span class="rc-bio-tagline">${a.tagline}</span>
      </div>
      <div class="rc-bio-right">
        <div class="rc-bio-stats">
          ${renderStatBar('速', a.bars.speed, 'spd', '平路极速上限')}
          ${renderStatBar('耐', a.bars.stamina, 'sta', '拍打冲刺与滑翔耐力续航')}
          ${renderStatBar('力', a.bars.power, 'pwr', '碰撞击飞与撞碎木箱/巨石威力')}
          ${renderStatBar('敏', a.bars.agility, 'agi', '过弯转向灵活度与起步加速')}
        </div>
        <button class="rc-bio-more-btn" type="button" data-action="toggle-bio">${expanded ? '收起 ▾' : '技能详情 ▴'}</button>
      </div>
    </div>
    <div class="rc-terrain-row">
      <span class="rc-terrain-head">路况适应</span>
      <div class="rc-terrain-grid">${terrains}</div>
    </div>
    <div class="rc-bio-line ${expanded ? '' : 'hidden'}">
      <span class="rc-bio-feat"><em class="rc-tag-passive">天赋</em> <b>${a.passiveName}</b> · ${a.passiveDesc}</span>
      <span class="rc-bio-feat"><em class="rc-tag-skill">大招</em> <b>${a.skillEmoji} ${a.skillName}</b> · ${a.skillDesc}</span>
    </div>
  `;
}

function renderFiveApples(): string {
  return new Array(5)
    .fill(0)
    .map(() => `<span class="rc-apple-pip">${UI_ICONS.applePip}</span>`)
    .join('');
}

export class RaceHud {
  private root: HTMLElement;
  private cb: RaceHudCallbacks;

  private speedLinesEl!: HTMLElement;
  private edgeAuraEl!: HTMLElement;
  private selectWrap!: HTMLElement;
  private pcTitleEl!: HTMLElement;
  private pcTagEl!: HTMLElement;
  private pcDescEl!: HTMLElement;
  private pcBestEl!: HTMLElement;
  private bioPanel!: HTMLElement;
  private animalRowEl!: HTMLElement;
  private p2PickRow!: HTMLElement;
  private shortcutHintEl!: HTMLElement;
  private race1pLayer!: HTMLElement;
  private race2pLayer!: HTMLElement;

  private rankMedalEl!: HTMLElement;
  private rankVal!: HTMLElement;
  private rankOrd!: HTMLElement;
  private lapVal!: HTMLElement;
  private timeVal!: HTMLElement;
  private trackChip!: HTMLElement;
  private itemBox!: HTMLElement;
  private camBtn!: HTMLButtonElement;
  private camBtnSpan!: HTMLElement | null;
  private qualityBtn!: HTMLButtonElement;
  private qualityTagEl!: HTMLElement | null;
  private qualityBtnSpan!: HTMLElement | null;
  private lobbyQualityBtn!: HTMLButtonElement;
  private lobbyQualityTagEl!: HTMLElement | null;
  private lobbyQualitySpan!: HTMLElement | null;
  private autoRunBtn!: HTMLButtonElement;
  private autoRunBtnSpan!: HTMLElement | null;
  private muteBtn!: HTMLButtonElement;
  private countdownEl!: HTMLElement;
  private trickBanner!: HTMLElement;
  private eventPill!: HTMLElement;
  private statusTray!: HTMLElement;
  private lastStatusTrayKey = '';
  private finishStandingsEl: HTMLElement | null = null;
  private lastFinishStandingsKey = '';
  private bountyPill!: HTMLElement;
  private lootBadge!: HTMLElement;
  private whisperEl!: HTMLElement;
  private speedEl!: HTMLElement;
  private speedArcPath!: SVGPathElement;
  private comboBadge!: HTMLElement;
  private appleRow!: HTMLElement;
  private staminaTrack!: HTMLElement;
  private staminaFill!: HTMLElement;
  private staminaLabel!: HTMLElement;
  private staminaHealBadge!: HTMLElement;
  private skillBtn!: HTMLButtonElement;
  private skillLabelEl!: HTMLElement | null;
  private skillCdEl!: HTMLElement | null;
  private skillFill!: HTMLElement;
  private diveBtn!: HTMLButtonElement;
  private diveLabelEl!: HTMLElement | null;
  private diveCdEl!: HTMLElement | null;
  private diveFill!: HTMLElement;
  private draftWrap!: HTMLElement;
  private minimapShortcutsG!: SVGGElement;
  private minimapShadowPath!: SVGPathElement;
  private minimapPath!: SVGPathElement;
  private minimapStartDot!: SVGCircleElement;
  private minimapDotsG!: SVGGElement;
  private minimapDotEls: SVGCircleElement[] = [];
  private standingsWrap!: HTMLElement;
  private standingsList!: HTMLElement;
  private standingsToggleBtn!: HTMLButtonElement;
  private standingsTitleEl!: HTMLElement;
  private standings2pList!: HTMLElement;
  private keybarEl!: HTMLElement;
  private standingsCollapsed = typeof window !== 'undefined' && (window.innerWidth <= 960 || window.innerHeight <= 540);
  private lastStandingsKey = '';
  private standingsRowPools = new WeakMap<
    HTMLElement,
    {
      row: HTMLDivElement;
      pos: HTMLSpanElement;
      emo: HTMLSpanElement;
      name: HTMLSpanElement;
      tag: HTMLElement;
      gap: HTMLSpanElement;
      barFill: HTMLElement;
    }[]
  >();
  private finishModal!: HTMLElement;

  // Online Multiplayer Lobby UI Refs
  private onlineCard!: HTMLElement;
  private onlineSetupEl!: HTMLElement;
  private onlineRoomEl!: HTMLElement;
  private onlineCodeBadge!: HTMLElement;
  private onlineStatusEl!: HTMLElement;
  private onlineRosterEl!: HTMLElement;
  private nickInput!: HTMLInputElement;
  private codeInput!: HTMLInputElement;
  private startBtn!: HTMLButtonElement;
  private startBtnMain!: HTMLElement;
  private startBtnSub!: HTMLElement;
  private onlineDrawerOpen = false;
  private lastOnlineRoomKey = '';

  // Mobile Multi-Touch Virtual Gamepad Refs
  private tSkillBtn!: HTMLButtonElement;
  private tSkillIco!: HTMLElement;
  private tSkillLbl!: HTMLElement;
  private tDiveBtn!: HTMLButtonElement;
  private tDiveLbl!: HTMLElement;
  private tItemBtn!: HTMLButtonElement;
  private tItemIco!: HTMLElement;
  private tJumpBtn!: HTMLButtonElement;
  private tJumpLbl!: HTMLElement;
  private tSprintBtn!: HTMLButtonElement;
  private tSprintLbl!: HTMLElement;

  // 2P Split-Screen HUD containers
  private splitP1Top!: HTMLElement;
  private splitP2Top!: HTMLElement;
  private splitP1Bot!: HTMLElement;
  private splitP2Bot!: HTMLElement;

  private whisperTimer: number | null = null;
  private lastMinimapKey: string | null = null;
  private lastSelectedBio: AnimalSpecies | null = null;
  private bioExpanded = true;
  private lastItemKind: string | null = null;
  private lastCountdownVal = 0;

  constructor(container: HTMLElement, callbacks: RaceHudCallbacks) {
    this.cb = callbacks;
    this.root = document.createElement('div');
    this.root.className = 'rc-root';
    container.innerHTML = '';
    container.appendChild(this.root);
    this.buildDom();
  }

  private buildDom(): void {
    const trackCards = TRACK_THEME_LIST.map((id) => {
      const t = TRACK_THEMES[id];
      const st = TRACK_UI_STYLE[id];
      const svgPath = getTrackPreviewSvgPath(id, 42, 6);
      return `
        <button class="rc-track-card ${id === 'village' ? 'active' : ''}"
                data-theme="${id}"
                title="${t.name} · ${t.tag}"
                style="--tk-bg:${st.bg};--tk-accent:${st.accent};">
          <div class="rc-tk-svg-wrap">
            <svg viewBox="0 0 42 42" aria-hidden="true">
              <path d="${svgPath}" fill="none" stroke="rgba(16,24,28,0.4)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
              <path d="${svgPath}" fill="none" stroke="#fffdf7" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
          <span class="rc-tk-name">${st.short}</span>
        </button>
      `;
    }).join('');

    const animalCards = ANIMAL_SPECS.map(
      (a) => `
      <button class="rc-animal-btn ${a.id === 'goose' ? 'active' : ''}"
              data-species="${a.id}"
              data-cat="${a.category}"
              style="--ac-bg:${ANIMAL_CARD_BG[a.id]};">
        <span class="rc-a-avatar">${renderAnimalAvatarSvg(a.id)}</span>
        <span class="rc-a-name">${a.name}</span>
      </button>
    `,
    ).join('');

    const p2Cards = ANIMAL_SPECS.map(
      (a) => `
      <button class="rc-p2-btn ${a.id === 'corgi' ? 'active' : ''}" data-p2="${a.id}">${a.emoji} ${a.name}</button>
    `,
    ).join('');

    const hatBtns = COSMETIC_HATS.map(
      (h) => `
      <button class="rc-hat-btn ${h.id === 'none' ? 'active' : ''}" data-hat="${h.id}" title="${h.unlockHint ?? h.name}">${h.emoji} ${h.name}</button>
    `,
    ).join('');

    const trailBtns = BOOST_TRAILS.map(
      (t) => `
      <button class="rc-trail-btn ${t.id === 'classic' ? 'active' : ''}" data-trail="${t.id}" title="${t.unlockHint ?? t.name}">${t.emoji} ${t.name}</button>
    `,
    ).join('');

    const emoteBtns = EMOTE_LIST.map(
      (em) => `
      <button class="rc-emote-btn" type="button" data-emote="${em.id}" title="快捷表情 [${em.key}] ${em.label}">${em.emoji}</button>
    `,
    ).join('');

    const defaultTrack = TRACK_THEMES.village;

    this.root.innerHTML = `
      <!-- Subtle Speed-Lines & Fever/Glide Screen-Edge Aura -->
      <div class="rc-fx-layer">
        <div class="rc-speed-lines" id="rc-speed-lines"></div>
        <div class="rc-edge-aura" id="rc-edge-aura"></div>
      </div>

      <!-- FULL-BLEED CONSOLE ARCADE LOBBY (ZERO SAAS SIDEBAR — 85% OPEN SUNLIT 3D STAGE!) -->
      <div class="rc-select-wrap" id="rc-select-wrap">
        <!-- Top-Left: Floating Sculpted Arcade Wordmark + Quick Mode/Lap Switches -->
        <div class="rc-logo-corner">
          <div class="rc-logo-lockup">
            <div class="rc-logo-eyebrow">${UI_ICONS.trophy} ANIMAL GRAND PRIX</div>
            <h1 class="rc-logo-title">鹅冲冲!</h1>
            <div class="rc-logo-sub">乡间动物喜剧大竞速</div>
          </div>
          <div class="rc-quick-switches">
            <div class="rc-arcade-seg" id="rc-mode-toggle">
              <button class="rc-mode-btn active" data-players="1">单人</button>
              <button class="rc-mode-btn" data-mode="cup" id="rc-mode-cup">🏆 杯赛</button>
              <button class="rc-mode-btn" data-players="2">双人分屏</button>
              <button class="rc-mode-btn" data-mode="online" id="rc-mode-online">🌐 联机</button>
            </div>
            <div class="rc-arcade-seg" id="rc-lap-toggle">
              <button class="rc-lap-btn active" data-laps="2">2 圈</button>
              <button class="rc-lap-btn" data-laps="3">3 圈</button>
            </div>
            <button class="rc-pill-btn rc-lobby-qbtn" id="rc-lobby-quality-btn" type="button" title="切换画质：高 / 中 / 低"><b class="rc-q-tag" id="rc-lobby-q-tag">高</b><span> · 60fps</span></button>
          </div>

          <!-- Compact Floating Online Multiplayer Room Card -->
          <div class="rc-online-card hidden" id="rc-online-card">
            <div class="rc-online-setup" id="rc-online-setup">
              <div class="rc-online-row">
                <input class="rc-online-input rc-nick" id="rc-nick-input" type="text" maxlength="10" placeholder="你的昵称" />
                <button class="rc-online-btn create" id="rc-room-create" type="button">➕ 开房</button>
              </div>
              <div class="rc-online-row">
                <input class="rc-online-input rc-code" id="rc-room-code-input" type="text" maxlength="6" placeholder="输入房间号如 G808" />
                <button class="rc-online-btn join" id="rc-room-join" type="button">加入房间</button>
              </div>
            </div>
            <div class="rc-online-room hidden" id="rc-online-room">
              <div class="rc-online-code-bar">
                <span class="rc-online-code-badge" id="rc-online-code-badge">🌐 房间 ----</span>
                <button class="rc-online-btn copy" id="rc-room-copy" type="button">📋 邀请链接</button>
                <button class="rc-online-btn leave" id="rc-room-leave" type="button">退出</button>
              </div>
              <div class="rc-online-roster" id="rc-online-roster"></div>
              <div class="rc-online-emotes" title="联机大厅斗图表情（好友实时可见！）">${emoteBtns}</div>
              <div class="rc-online-status" id="rc-online-status">连接中…</div>
            </div>
          </div>
        </div>

        <!-- Top-Right: Nintendo Cup Style Floating Circuit Switcher -->
        <div class="rc-cup-corner">
          <div class="rc-cup-banner">
            <div class="rc-cup-banner-left">
              <span class="rc-pc-title" id="rc-pc-title">${defaultTrack.emoji} ${defaultTrack.name}</span>
              <span class="rc-pc-tag" id="rc-pc-tag">${defaultTrack.tag}</span>
            </div>
            <span class="rc-pc-best" id="rc-pc-best">${UI_ICONS.trophy} 待刷纪录</span>
          </div>
          <div class="rc-track-strip" id="rc-theme-row">${trackCards}</div>
          <div class="rc-pc-desc" id="rc-pc-desc">${defaultTrack.desc}</div>
        </div>

        <!-- Bottom-Left/Center: Floating Pop-Out 15-Animal Arcade Carousel + Category Filter + 3D Hat Wardrobe -->
        <div class="rc-racer-dock">
          <div class="rc-wardrobe-row">
            <div class="rc-cat-row" id="rc-cat-row">
              <button class="rc-cat-btn active" data-cat="all">全部 25</button>
              <button class="rc-cat-btn" data-cat="air_water">🪽 飞翔涉水</button>
              <button class="rc-cat-btn" data-cat="agile">🐾 钻洞敏捷</button>
              <button class="rc-cat-btn" data-cat="power">💥 蛮力重装</button>
            </div>
            <div class="rc-hat-row" id="rc-hat-row">
              <span class="rc-hat-tag">3D头饰</span>
              <div class="rc-hat-list">${hatBtns}</div>
            </div>
            <div class="rc-hat-row rc-trail-row" id="rc-trail-row">
              <span class="rc-hat-tag">冲刺拖尾</span>
              <div class="rc-hat-list">${trailBtns}</div>
            </div>
            <div class="rc-p2-row hidden" id="rc-p2-row">
              <span class="rc-p2-tag">P2 右屏</span>
              <div class="rc-p2-list">${p2Cards}</div>
            </div>
          </div>

          <div class="rc-bio-ribbon" id="rc-bio-panel">${renderBioRibbon(ANIMAL_SPECS[0], true)}</div>
          <div class="rc-carousel-shell">
            <div class="rc-animal-row rc-animal-grid" id="rc-animal-row">${animalCards}</div>
            <button class="rc-grid-scroll-hint" id="rc-grid-scroll-hint" type="button">⌄ 向下滑看全部 25 只动物</button>
          </div>
        </div>

        <!-- Bottom-Right: Juicy Skewed Arcade LAUNCH Button + Clean Key Hints -->
        <div class="rc-launch-corner">
          <button class="rc-go-btn" id="rc-start-btn">
            <span class="rc-go-shine"></span>
            <span class="rc-go-inner">
              ${UI_ICONS.flag}
              <span class="rc-go-main">开始起跑</span>
              <em class="rc-go-sub">GO!</em>
            </span>
          </button>
          <div class="rc-mini-controls" id="rc-select-controls">
            <span><b>WASD</b> 转向</span>
            <span><b>L/Shift</b> 拍打加速</span>
            <span><b>F/I</b> 滑铲·压弯</span>
            <span><b>Space</b> 跳</span>
            <span><b>J/K</b> 道具·大招</span>
          </div>
        </div>
      </div>

      <!-- Shared Countdown, Mid-Air Trick & Event Whisper -->
      <div class="rc-whisper hidden" id="rc-whisper"></div>
      <div class="rc-countdown hidden" id="rc-countdown">3</div>
      <div class="rc-trick-banner hidden" id="rc-trick-banner">✨ 空中快按跳键耍翻滚特技!!</div>

      <!-- EXPRESSIVE MARIO-KART × SPLATOON ARCADE 1P IN-RACE HUD -->
      <div class="rc-hud hidden" id="rc-hud-1p">
        <!-- Top-Left: Giant Floating Sculptural Rank Number + Checkered Lap Ribbon -->
        <div class="rc-tl-cluster">
          <div class="rc-rank-group">
            <div class="rc-rank-sculpt first" id="rc-rank-medal">
              <span class="rc-rank-num" id="rc-rank-val">1</span>
              <span class="rc-rank-ord" id="rc-rank-ord">st</span>
            </div>
            <div class="rc-lap-stack">
              <div class="rc-lap-ribbon">
                <span class="rc-lap-check"></span>
                <span class="rc-lap-text" id="rc-lap-val">第 1 / 2 圈</span>
                <span class="rc-time-text" id="rc-time-val">00:00.0</span>
              </div>
              <span class="rc-track-chip" id="rc-track-chip">🌿 英伦湖畔村 · 经典均衡</span>
            </div>
          </div>
          <div class="rc-bounty-pill hidden" id="rc-bounty-pill"></div>
          <div class="rc-event-pill hidden" id="rc-event-pill"></div>
        </div>

        <!-- Top-Center: Mario-Kart Spinning Sunburst Item Orb + Live Active Skill Debuff/Rule Tray -->
        <button class="rc-item-orb empty" id="rc-item-box" title="按 J / E / 左键使用野餐篮道具">
          <span class="rc-orb-ring">
            <span class="rc-orb-rays"></span>
            <span class="rc-item-emoji">🧺</span>
          </span>
          <span class="rc-item-caption">空野餐篮</span>
        </button>
        <div class="rc-status-tray hidden" id="rc-status-tray"></div>

        <!-- Top-Right: Crisp White-Ringed Arcade Utility Circles + Compact Quick-Emote Strip -->
        <div class="rc-top-right">
          <div class="rc-race-emotes" title="按 1-6 发送 3D 搞笑表情气泡">${emoteBtns}</div>
          <button class="rc-pill-btn" id="rc-quality-btn" title="切换画质：高 / 中 / 低"><b class="rc-q-tag" id="rc-q-tag">高</b><span>·60</span></button>
          <button class="rc-pill-btn" id="rc-autorun-btn" title="自动前进开关 (T)">${UI_ICONS.bolt}<span>手动</span></button>
          <button class="rc-pill-btn" id="rc-cam-btn" title="切换视角 (V)">${UI_ICONS.camera}<span>近景</span></button>
          <button class="rc-icon-btn" id="rc-reset-btn" title="重新起跑">${UI_ICONS.replay}</button>
          <button class="rc-icon-btn" id="rc-back-btn" title="返回选角选赛道">${UI_ICONS.home}</button>
          <button class="rc-icon-btn" id="rc-mute-btn" title="开关音效">${UI_ICONS.soundOn}</button>
        </div>

        <!-- Right-Edge Broadcast Live Animal Standings Leaderboard -->
        <div class="rc-standings" id="rc-standings">
          <button class="rc-st-head" id="rc-st-toggle" type="button" title="展开/收起实时排行榜">
            <span class="rc-st-title">🏆 实时排行</span>
            <span class="rc-st-caret">▾</span>
          </button>
          <div class="rc-st-list" id="rc-st-list"></div>
        </div>

        <!-- Bottom-Left: Sculptural Slanted Racing Telemetry Cluster (ZERO Beige SaaS Box!) -->
        <div class="rc-bottom-left">
          <div class="rc-shortcut-hint hidden" id="rc-shortcut-hint"></div>
          <div class="rc-loot-pill hidden" id="rc-loot-badge"></div>
          <div class="rc-draft-wrap hidden" id="rc-draft-wrap">
            <span class="rc-draft-label" id="rc-draft-label">💨 蹭尾流加速</span>
            <div class="rc-draft-track"><div class="rc-draft-fill" id="rc-draft-fill"></div></div>
          </div>

          <div class="rc-arcade-cluster">
            <!-- Left: Glossy Arcade Speedometer + Slap Combo Badge + 5 Juicy Apples -->
            <div class="rc-tach-pod">
              <span class="rc-combo-badge hidden" id="rc-combo-badge">x2</span>
              <div class="rc-speed-gauge">
                <svg viewBox="0 0 88 50" class="rc-speed-svg" aria-hidden="true">
                  <defs>
                    <linearGradient id="rc-speed-grad" x1="0%" y1="100%" x2="100%" y2="0%">
                      <stop offset="0%" stop-color="#34d399" />
                      <stop offset="52%" stop-color="#fbbf24" />
                      <stop offset="100%" stop-color="#ff4f28" />
                    </linearGradient>
                  </defs>
                  <path d="M 10 42 A 34 34 0 0 1 78 42" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="8" stroke-linecap="round" />
                  <path id="rc-speed-arc" d="M 10 42 A 34 34 0 0 1 78 42" fill="none" stroke="url(#rc-speed-grad)" stroke-width="8" stroke-linecap="round" stroke-dasharray="106.8" stroke-dashoffset="106.8" />
                </svg>
                <div class="rc-speed-readout">
                  <span id="rc-speed-val">0</span>
                  <small>km/h</small>
                </div>
              </div>
              <div class="rc-apple-row" id="rc-apple-row" title="吃红苹果回 38% 体力！集满 5 颗变身巨兽！">${renderFiveApples()}</div>
            </div>

            <!-- Right: Slanted Arcade Big Skill + Glowing Energy Stamina Tube + Slide/Carve Pod -->
            <div class="rc-action-stack">
              <button class="rc-skill-pill ready" id="rc-skill-btn" title="按 K / Q / 鼠标右键释放动物大招">
                <div class="rc-skill-fill" id="rc-skill-fill"></div>
                <span id="rc-skill-label">🪽 霸道大鹅三连嘎</span>
                <small id="rc-skill-cd">K / 右键</small>
              </button>

              <div class="rc-sub-row">
                <div class="rc-stamina-wrap">
                  <div class="rc-stamina-head-row">
                    <span class="rc-stamina-head" id="rc-stamina-label">💨 体力 · 吃🍎回气</span>
                    <span class="rc-stamina-heal hidden" id="rc-stamina-heal">🍎 +体力!</span>
                  </div>
                  <div class="rc-stamina-track" id="rc-stamina-track">
                    <div class="rc-stamina-fill" id="rc-stamina-fill"></div>
                  </div>
                </div>
                <button class="rc-dive-pill ready" id="rc-dive-btn" title="直道按 F/I 飞扑滑铲；弯道按住 F/I 极限压弯甩尾！">
                  <div class="rc-dive-fill" id="rc-dive-fill"></div>
                  <span id="rc-dive-label">滑铲/压弯</span>
                  <small id="rc-dive-cd">F/I</small>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Bottom-Center: Ultra-Clean Dark-Ink Key Hint Bar (auto-fades after 5s of racing!) -->
        <div class="rc-keybar" id="rc-keybar">
          <span><kbd>WASD</kbd>转向</span>
          <span><kbd>L/Shift</kbd>拍打加速</span>
          <span><kbd>F/I</kbd>滑铲/压弯</span>
          <span><kbd>Space</kbd>跳/骑背</span>
          <span><kbd>J</kbd>道具</span>
          <span><kbd>K</kbd>大招</span>
        </div>

        <!-- Bottom-Right: Species-Aware Ecological Circuit Radar -->
        <div class="rc-minimap">
          <span class="rc-compass-n">N</span>
          <svg id="rc-minimap-svg" viewBox="0 0 120 120">
            <g id="rc-minimap-shortcuts"></g>
            <path id="rc-minimap-shadow" fill="none" stroke="rgba(12,18,24,0.62)" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round" />
            <path id="rc-minimap-path" fill="none" stroke="rgba(255,252,244,0.94)" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round" />
            <circle id="rc-minimap-start" cx="60" cy="60" r="4.2" fill="#ffcf48" stroke="#1b2229" stroke-width="1.8" />
            <g id="rc-minimap-dots"></g>
          </svg>
          <span class="rc-mm-legend">✦ 金亮线=主场生态</span>
        </div>

        <!-- Mobile Multi-Touch Virtual Gamepad (Auto-shown on touch & mobile viewports!) -->
        <div class="rc-touch-pad" id="rc-touch-pad">
          <div class="rc-joy-zone">
            <div class="rc-joy-base" id="rc-joy-base">
              <span class="rc-joy-arrow up">▲</span>
              <span class="rc-joy-arrow down">▼</span>
              <span class="rc-joy-arrow left">◀</span>
              <span class="rc-joy-arrow right">▶</span>
              <div class="rc-joy-knob" id="rc-joy-knob"></div>
            </div>
          </div>

          <div class="rc-touch-actions">
            <button class="rc-tbtn rc-tbtn-item empty" id="rc-tbtn-item" type="button">
              <span class="rc-tbtn-ico" id="rc-titem-ico">🧺</span>
              <span class="rc-tbtn-lbl">道具</span>
            </button>
            <button class="rc-tbtn rc-tbtn-dive ready" id="rc-tbtn-dive" type="button">
              <span class="rc-tbtn-ico">💨</span>
              <span class="rc-tbtn-lbl" id="rc-tdive-lbl">滑铲/压弯</span>
            </button>
            <button class="rc-tbtn rc-tbtn-skill ready" id="rc-tbtn-skill" type="button">
              <span class="rc-tbtn-ico" id="rc-tskill-ico">🪽</span>
              <span class="rc-tbtn-lbl" id="rc-tskill-lbl">大招</span>
            </button>
            <button class="rc-tbtn rc-tbtn-sprint" id="rc-tbtn-sprint" type="button">
              <span class="rc-tbtn-ico">👋</span>
              <span class="rc-tbtn-lbl" id="rc-tsprint-lbl">拍打</span>
            </button>
            <button class="rc-tbtn rc-tbtn-jump" id="rc-tbtn-jump" type="button">
              <span class="rc-tbtn-ico">⬆️</span>
              <span class="rc-tbtn-lbl" id="rc-tjump-lbl">跳/滑翔</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 2P Local Split-Screen HUD -->
      <div class="rc-split-hud hidden" id="rc-hud-2p">
        <div class="rc-split-divider"></div>
        <div class="rc-split-actions">
          <button class="rc-icon-btn" id="rc-2p-reset" title="重开双人赛">${UI_ICONS.replay}</button>
          <button class="rc-icon-btn" id="rc-2p-back" title="返回选角">${UI_ICONS.home}</button>
        </div>
        <div class="rc-standings rc-standings-2p" id="rc-standings-2p">
          <div class="rc-st-list" id="rc-st-list-2p"></div>
        </div>
        <div class="rc-split-half left">
          <div class="rc-split-top" id="rc-s1-top"></div>
          <div class="rc-split-bot" id="rc-s1-bot"></div>
          <div class="rc-split-keys">P1: <b>WASD</b> 跑 · <b>左Shift</b> 拍打 · <b>F</b> 滑铲/压弯 · <b>Space</b> 跳 · <b>E</b> 道具 · <b>Q</b> 大招</div>
        </div>
        <div class="rc-split-half right">
          <div class="rc-split-top" id="rc-s2-top"></div>
          <div class="rc-split-bot" id="rc-s2-bot"></div>
          <div class="rc-split-keys">P2: <b>↑↓←→</b> 跑 · <b>L/右Shift</b> 拍打 · <b>I</b> 滑铲/压弯 · <b>Enter</b> 跳 · <b>J</b> 道具 · <b>K</b> 大招</div>
        </div>
      </div>

      <!-- Finish-Line Weekend Gazette & Dual-Polaroid Modal -->
      <div class="rc-modal-backdrop hidden" id="rc-finish-modal"></div>
    `;

    this.speedLinesEl = this.root.querySelector('#rc-speed-lines')!;
    this.edgeAuraEl = this.root.querySelector('#rc-edge-aura')!;
    this.selectWrap = this.root.querySelector('#rc-select-wrap')!;
    this.pcTitleEl = this.root.querySelector('#rc-pc-title')!;
    this.pcTagEl = this.root.querySelector('#rc-pc-tag')!;
    this.pcDescEl = this.root.querySelector('#rc-pc-desc')!;
    this.pcBestEl = this.root.querySelector('#rc-pc-best')!;
    this.bioPanel = this.root.querySelector('#rc-bio-panel')!;
    this.animalRowEl = this.root.querySelector('#rc-animal-row')!;
    this.p2PickRow = this.root.querySelector('#rc-p2-row')!;
    this.shortcutHintEl = this.root.querySelector('#rc-shortcut-hint')!;
    this.race1pLayer = this.root.querySelector('#rc-hud-1p')!;
    this.race2pLayer = this.root.querySelector('#rc-hud-2p')!;

    this.rankMedalEl = this.root.querySelector('#rc-rank-medal')!;
    this.rankVal = this.root.querySelector('#rc-rank-val')!;
    this.rankOrd = this.root.querySelector('#rc-rank-ord')!;
    this.lapVal = this.root.querySelector('#rc-lap-val')!;
    this.timeVal = this.root.querySelector('#rc-time-val')!;
    this.trackChip = this.root.querySelector('#rc-track-chip')!;
    this.itemBox = this.root.querySelector('#rc-item-box')!;
    this.camBtn = this.root.querySelector('#rc-cam-btn')!;
    this.camBtnSpan = this.camBtn.querySelector('span');
    this.qualityBtn = this.root.querySelector('#rc-quality-btn')!;
    this.qualityTagEl = this.root.querySelector('#rc-q-tag');
    this.qualityBtnSpan = this.qualityBtn.querySelector('span');
    this.lobbyQualityBtn = this.root.querySelector('#rc-lobby-quality-btn')!;
    this.lobbyQualityTagEl = this.root.querySelector('#rc-lobby-q-tag');
    this.lobbyQualitySpan = this.lobbyQualityBtn.querySelector('span');
    this.autoRunBtn = this.root.querySelector('#rc-autorun-btn')!;
    this.autoRunBtnSpan = this.autoRunBtn.querySelector('span');
    this.muteBtn = this.root.querySelector('#rc-mute-btn')!;
    this.countdownEl = this.root.querySelector('#rc-countdown')!;
    this.trickBanner = this.root.querySelector('#rc-trick-banner')!;
    this.eventPill = this.root.querySelector('#rc-event-pill')!;
    this.statusTray = this.root.querySelector('#rc-status-tray')!;
    this.bountyPill = this.root.querySelector('#rc-bounty-pill')!;
    this.lootBadge = this.root.querySelector('#rc-loot-badge')!;
    this.whisperEl = this.root.querySelector('#rc-whisper')!;
    this.speedEl = this.root.querySelector('#rc-speed-val')!;
    this.speedArcPath = this.root.querySelector('#rc-speed-arc')!;
    this.comboBadge = this.root.querySelector('#rc-combo-badge')!;
    this.appleRow = this.root.querySelector('#rc-apple-row')!;
    this.staminaTrack = this.root.querySelector('#rc-stamina-track')!;
    this.staminaFill = this.root.querySelector('#rc-stamina-fill')!;
    this.staminaLabel = this.root.querySelector('#rc-stamina-label')!;
    this.staminaHealBadge = this.root.querySelector('#rc-stamina-heal')!;
    this.skillBtn = this.root.querySelector('#rc-skill-btn')!;
    this.skillLabelEl = this.root.querySelector('#rc-skill-label');
    this.skillCdEl = this.root.querySelector('#rc-skill-cd');
    this.skillFill = this.root.querySelector('#rc-skill-fill')!;
    this.diveBtn = this.root.querySelector('#rc-dive-btn')!;
    this.diveLabelEl = this.root.querySelector('#rc-dive-label');
    this.diveCdEl = this.root.querySelector('#rc-dive-cd');
    this.diveFill = this.root.querySelector('#rc-dive-fill')!;
    this.draftWrap = this.root.querySelector('#rc-draft-wrap')!;
    this.minimapShortcutsG = this.root.querySelector('#rc-minimap-shortcuts')!;
    this.minimapShadowPath = this.root.querySelector('#rc-minimap-shadow')!;
    this.minimapPath = this.root.querySelector('#rc-minimap-path')!;
    this.minimapStartDot = this.root.querySelector('#rc-minimap-start')!;
    this.minimapDotsG = this.root.querySelector('#rc-minimap-dots')!;
    this.standingsWrap = this.root.querySelector('#rc-standings')!;
    this.standingsList = this.root.querySelector('#rc-st-list')!;
    this.standingsToggleBtn = this.root.querySelector('#rc-st-toggle')!;
    this.standingsTitleEl = this.standingsToggleBtn.querySelector('.rc-st-title')!;
    this.standings2pList = this.root.querySelector('#rc-st-list-2p')!;
    this.keybarEl = this.root.querySelector('#rc-keybar')!;
    this.standingsWrap.classList.toggle('collapsed', this.standingsCollapsed);
    this.finishModal = this.root.querySelector('#rc-finish-modal')!;
    this.onlineCard = this.root.querySelector('#rc-online-card')!;
    this.onlineSetupEl = this.root.querySelector('#rc-online-setup')!;
    this.onlineRoomEl = this.root.querySelector('#rc-online-room')!;
    this.onlineCodeBadge = this.root.querySelector('#rc-online-code-badge')!;
    this.onlineStatusEl = this.root.querySelector('#rc-online-status')!;
    this.onlineRosterEl = this.root.querySelector('#rc-online-roster')!;
    this.nickInput = this.root.querySelector('#rc-nick-input')!;
    this.codeInput = this.root.querySelector('#rc-room-code-input')!;
    this.startBtn = this.root.querySelector('#rc-start-btn')!;
    this.startBtnMain = this.root.querySelector('.rc-go-main')!;
    this.startBtnSub = this.root.querySelector('.rc-go-sub')!;
    this.tSkillBtn = this.root.querySelector('#rc-tbtn-skill')!;
    this.tSkillIco = this.root.querySelector('#rc-tskill-ico')!;
    this.tSkillLbl = this.root.querySelector('#rc-tskill-lbl')!;
    this.tDiveBtn = this.root.querySelector('#rc-tbtn-dive')!;
    this.tDiveLbl = this.root.querySelector('#rc-tdive-lbl')!;
    this.tItemBtn = this.root.querySelector('#rc-tbtn-item')!;
    this.tItemIco = this.root.querySelector('#rc-titem-ico')!;
    this.tJumpBtn = this.root.querySelector('#rc-tbtn-jump')!;
    this.tJumpLbl = this.root.querySelector('#rc-tjump-lbl')!;
    this.tSprintBtn = this.root.querySelector('#rc-tbtn-sprint')!;
    this.tSprintLbl = this.root.querySelector('#rc-tsprint-lbl')!;
    this.splitP1Top = this.root.querySelector('#rc-s1-top')!;
    this.splitP2Top = this.root.querySelector('#rc-s2-top')!;
    this.splitP1Bot = this.root.querySelector('#rc-s1-bot')!;
    this.splitP2Bot = this.root.querySelector('#rc-s2-bot')!;

    this.root.querySelectorAll<HTMLButtonElement>('.rc-track-card').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onSelectTheme(btn.dataset.theme as TrackThemeId));
    });
    this.root.querySelectorAll<HTMLButtonElement>('.rc-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.mode === 'cup') {
          this.onlineDrawerOpen = false;
          this.onlineCard.classList.add('hidden');
          this.cb.onStartGrandPrixCup();
          return;
        }
        if (btn.dataset.mode === 'online') {
          this.onlineDrawerOpen = !this.onlineDrawerOpen;
          this.onlineCard.classList.toggle('hidden', !this.onlineDrawerOpen);
          btn.classList.toggle('active', this.onlineDrawerOpen);
          return;
        }
        this.onlineDrawerOpen = false;
        this.onlineCard.classList.add('hidden');
        this.cb.onSetPlayerCount(Number(btn.dataset.players) === 2 ? 2 : 1);
      });
    });

    this.nickInput.addEventListener('change', () => {
      this.cb.onSetPlayerName(this.nickInput.value);
    });
    this.nickInput.addEventListener('keydown', (e) => e.stopPropagation());
    this.codeInput.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') this.cb.onJoinOnlineRoom(this.codeInput.value);
    });
    this.root.querySelector('#rc-room-create')!.addEventListener('click', () => {
      if (this.nickInput.value.trim()) this.cb.onSetPlayerName(this.nickInput.value);
      this.cb.onCreateOnlineRoom();
    });
    this.root.querySelector('#rc-room-join')!.addEventListener('click', () => {
      if (this.nickInput.value.trim()) this.cb.onSetPlayerName(this.nickInput.value);
      this.cb.onJoinOnlineRoom(this.codeInput.value);
    });
    this.root.querySelector('#rc-room-leave')!.addEventListener('click', () => {
      this.cb.onLeaveOnlineRoom();
    });
    this.root.querySelector('#rc-room-copy')!.addEventListener('click', async () => {
      const code = this.onlineCodeBadge.dataset.code || '';
      if (!code) return;
      const url = getInviteShareUrl(code);
      try {
        await navigator.clipboard.writeText(url);
        this.showWhisper(`📋 已复制房间【${code}】邀请链接！发给微信/QQ好友点开即联机！`);
      } catch {
        this.showWhisper(`🌐 邀请好友打开网址并输入房间号：${code}`);
      }
    });
    this.root.querySelectorAll<HTMLButtonElement>('.rc-cat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = (btn.dataset.cat ?? 'all') as 'all' | AnimalCategory;
        this.root.querySelectorAll<HTMLButtonElement>('.rc-cat-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        this.root.querySelectorAll<HTMLButtonElement>('.rc-animal-btn').forEach((card) => {
          const show = cat === 'all' || card.dataset.cat === cat;
          card.classList.toggle('hidden', !show);
        });
        this.animalRowEl.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
        requestAnimationFrame(() => this.animalRowEl.dispatchEvent(new Event('scroll')));
      });
    });

    this.root.querySelector('#rc-car-prev')?.addEventListener('click', () => {
      this.animalRowEl.scrollBy({ left: -310, behavior: 'smooth' });
    });
    this.root.querySelector('#rc-car-next')?.addEventListener('click', () => {
      this.animalRowEl.scrollBy({ left: 310, behavior: 'smooth' });
    });

    const scrollHintBtn = this.root.querySelector<HTMLButtonElement>('#rc-grid-scroll-hint');
    const syncGridScrollHint = () => {
      if (!scrollHintBtn) return;
      const el = this.animalRowEl;
      const maxScroll = el.scrollHeight - el.clientHeight;
      if (maxScroll <= 10) {
        scrollHintBtn.classList.add('hidden');
        return;
      }
      scrollHintBtn.classList.remove('hidden');
      const atBottom = el.scrollTop >= maxScroll - 10;
      scrollHintBtn.classList.toggle('at-bottom', atBottom);
      scrollHintBtn.textContent = atBottom ? '⌃ 已看完全部动物 · 点此回顶部' : '⌄ 向下滑看更多动物（共 25 只）';
    };
    this.animalRowEl.addEventListener('scroll', syncGridScrollHint, { passive: true });
    scrollHintBtn?.addEventListener('click', () => {
      const el = this.animalRowEl;
      const maxScroll = el.scrollHeight - el.clientHeight;
      if (el.scrollTop >= maxScroll - 10) {
        el.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ top: 102, behavior: 'smooth' });
      }
    });
    window.addEventListener('resize', syncGridScrollHint);
    requestAnimationFrame(syncGridScrollHint);

    this.bioPanel.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest('[data-action="toggle-bio"]');
      if (!btn) return;
      this.bioExpanded = !this.bioExpanded;
      const spec = ANIMAL_SPECS.find((a) => a.id === (this.lastSelectedBio ?? 'goose'));
      if (spec) this.bioPanel.innerHTML = renderBioRibbon(spec, this.bioExpanded);
    });

    this.root.querySelectorAll<HTMLButtonElement>('.rc-animal-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onSelectAnimal(btn.dataset.species as AnimalSpecies, 1);
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('.rc-p2-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onSelectAnimal(btn.dataset.p2 as AnimalSpecies, 2));
    });
    this.root.querySelectorAll<HTMLButtonElement>('.rc-hat-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onSelectHat(btn.dataset.hat as CosmeticHatId));
    });
    this.root.querySelectorAll<HTMLButtonElement>('.rc-trail-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onSelectTrail(btn.dataset.trail as BoostTrailId));
    });
    this.root.querySelectorAll<HTMLButtonElement>('.rc-emote-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onTriggerEmote(btn.dataset.emote as EmoteId));
    });
    this.root.querySelectorAll<HTMLButtonElement>('.rc-lap-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onSetLaps(Number(btn.dataset.laps) || 2));
    });

    this.root.querySelector('#rc-start-btn')!.addEventListener('click', () => {
      this.finishModal.classList.add('hidden');
      this.cb.onStartRace();
    });

    this.itemBox.addEventListener('click', () => this.cb.onUseItem());
    this.skillBtn.addEventListener('click', () => this.cb.onUseSkill());
    this.diveBtn.addEventListener('click', () => this.cb.onUseDive());
    this.autoRunBtn.addEventListener('click', () => this.cb.onToggleAutoRun());
    this.camBtn.addEventListener('click', () => this.cb.onToggleCamera());
    this.qualityBtn.addEventListener('click', () => this.cb.onCycleQuality());
    this.lobbyQualityBtn.addEventListener('click', () => this.cb.onCycleQuality());

    const doReset = () => {
      this.finishModal.classList.add('hidden');
      this.cb.onStartRace();
    };
    const doBack = () => {
      this.finishModal.classList.add('hidden');
      this.cb.onReturnToSelect();
    };
    this.standingsToggleBtn.addEventListener('click', () => {
      this.standingsCollapsed = !this.standingsCollapsed;
      this.standingsWrap.classList.toggle('collapsed', this.standingsCollapsed);
    });

    this.root.querySelector('#rc-reset-btn')!.addEventListener('click', doReset);
    this.root.querySelector('#rc-back-btn')!.addEventListener('click', doBack);
    this.root.querySelector('#rc-2p-reset')!.addEventListener('click', doReset);
    this.root.querySelector('#rc-2p-back')!.addEventListener('click', doBack);

    this.muteBtn.addEventListener('click', () => {
      const m = !audio.isMuted();
      audio.setMuted(m);
      this.muteBtn.innerHTML = m ? UI_ICONS.soundOff : UI_ICONS.soundOn;
    });

    this.bindTouchControls();
  }

  private bindTouchControls(): void {
    const joyBase = this.root.querySelector<HTMLElement>('#rc-joy-base')!;
    const joyKnob = this.root.querySelector<HTMLElement>('#rc-joy-knob')!;
    let joyPointerId: number | null = null;

    const updateJoy = (clientX: number, clientY: number) => {
      const rect = joyBase.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = Math.max(24, rect.width * 0.35);
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(dist, maxR);
      const ang = Math.atan2(dy, dx);
      const kx = Math.cos(ang) * clampedDist;
      const ky = Math.sin(ang) * clampedDist;
      joyKnob.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;

      // Clamped normalized coordinates (-1..+1) so 45° diagonal push reaches FULL forward speed & full steering!
      const nx = kx / maxR;
      const ny = ky / maxR;

      // Engine convention: steer > 0 = LEFT (KeyA), steer < 0 = RIGHT (KeyD)
      const rawSteer = -nx / 0.78;
      const steer = Math.abs(nx) < 0.08 ? 0 : Math.max(-1, Math.min(1, rawSteer));

      // Engine convention: throttle > 0 = FORWARD (push UP), throttle < 0 = BRAKE / REVERSE (pull DOWN)
      let throttle = 0;
      if (ny < -0.14) {
        throttle = Math.min(1, (-ny - 0.14) / 0.56);
      } else if (ny > 0.2) {
        throttle = -Math.min(1, (ny - 0.2) / 0.58);
      }

      joyBase.classList.toggle('fwd', throttle > 0.05);
      joyBase.classList.toggle('rev', throttle < -0.05);
      joyBase.querySelector('.rc-joy-arrow.up')?.classList.toggle('lit', throttle > 0.05);
      joyBase.querySelector('.rc-joy-arrow.down')?.classList.toggle('lit', throttle < -0.05);
      joyBase.querySelector('.rc-joy-arrow.left')?.classList.toggle('lit', steer > 0.12);
      joyBase.querySelector('.rc-joy-arrow.right')?.classList.toggle('lit', steer < -0.12);

      this.cb.onTouchSteer(steer);
      this.cb.onTouchThrottle(throttle);
    };

    const resetJoy = () => {
      joyPointerId = null;
      joyBase.classList.remove('active', 'fwd', 'rev');
      joyBase.querySelectorAll('.rc-joy-arrow').forEach((el) => el.classList.remove('lit'));
      joyKnob.style.transform = 'translate3d(0, 0, 0)';
      this.cb.onTouchSteer(0);
      this.cb.onTouchThrottle(0);
    };

    joyBase.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      joyPointerId = e.pointerId;
      try {
        joyBase.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic pointer capture failure
      }
      joyBase.classList.add('active');
      updateJoy(e.clientX, e.clientY);
    });
    joyBase.addEventListener('pointermove', (e) => {
      if (e.pointerId !== joyPointerId) return;
      e.preventDefault();
      updateJoy(e.clientX, e.clientY);
    });
    joyBase.addEventListener('pointerup', (e) => {
      if (e.pointerId === joyPointerId) resetJoy();
    });
    joyBase.addEventListener('pointercancel', (e) => {
      if (e.pointerId === joyPointerId) resetJoy();
    });
    joyBase.addEventListener('lostpointercapture', () => {
      if (joyPointerId !== null) resetJoy();
    });

    const bindHoldBtn = (btn: HTMLButtonElement, onHold: (held: boolean) => void) => {
      let pid: number | null = null;
      const release = () => {
        if (pid === null) return;
        pid = null;
        btn.classList.remove('pressed');
        onHold(false);
      };
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        audio.unlock();
        pid = e.pointerId;
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        btn.classList.add('pressed');
        onHold(true);
      });
      btn.addEventListener('pointerup', (e) => {
        if (e.pointerId === pid) release();
      });
      btn.addEventListener('pointercancel', (e) => {
        if (e.pointerId === pid) release();
      });
      btn.addEventListener('lostpointercapture', release);
    };

    bindHoldBtn(this.tSprintBtn, (held) => this.cb.onTouchSprint(held));
    bindHoldBtn(this.tDiveBtn, (held) => this.cb.onTouchCarve(held));
    bindHoldBtn(this.tJumpBtn, (held) => this.cb.onTouchJump(held));

    // Zero-latency tap triggers for Big Skill & Picnic Item!
    this.tSkillBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      this.cb.onUseSkill();
    });
    this.tItemBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      this.cb.onUseItem();
    });
  }

  public update(snap: RaceHudSnapshot): void {
    const isSelect = snap.phase === 'select';
    const isFinished = snap.phase === 'finished';
    this.selectWrap.classList.toggle('hidden', !isSelect);
    // Hide in-race HUD (including floating live standings!) during Finish Modal so nothing overlaps!
    this.race1pLayer.classList.toggle('hidden', isSelect || isFinished || snap.playerCount === 2);
    this.race2pLayer.classList.toggle('hidden', isSelect || isFinished || snap.playerCount === 1);

    // Live-update Finish Modal leaderboard as remaining AI / online pets continue racing & cross the finish line!
    if (isFinished && this.finishStandingsEl && !this.finishModal.classList.contains('hidden')) {
      const finKey = snap.standings
        .map((s) => `${s.rank}:${s.species}:${s.finished ? (s.finishTime ?? 0).toFixed(1) : `run:${Math.round(s.progressPct)}`}`)
        .join('|');
      if (finKey !== this.lastFinishStandingsKey) {
        this.lastFinishStandingsKey = finKey;
        this.finishStandingsEl.innerHTML = snap.standings
          .map(
            (s) => `
        <div class="rc-fin-row ${s.playerSlot > 0 ? 'me' : ''}">
          <span class="rc-fin-rank">#${s.rank}</span>
          <span class="rc-fin-avatar">${renderAnimalAvatarSvg(s.species)}</span>
          <span class="rc-fin-who">${s.name}${s.playerSlot === 1 ? ' (P1)' : s.playerSlot === 2 ? ' (P2)' : ''} ${s.lootEmoji ?? ''}</span>
          <span class="rc-fin-time">${s.finished && s.finishTime !== null ? formatTime(s.finishTime) : `冲刺中 ${Math.round(s.progressPct)}%`}</span>
        </div>
      `,
          )
          .join('');
      }
      return;
    }

    if (isSelect) {
      this.speedLinesEl.style.opacity = '0';
      this.edgeAuraEl.className = 'rc-edge-aura';
      this.countdownEl.classList.add('hidden');
      this.trickBanner.classList.add('hidden');

      this.root.querySelectorAll<HTMLButtonElement>('.rc-track-card').forEach((b) => {
        b.classList.toggle('active', b.dataset.theme === snap.themeId);
      });
      const onl = snap.online;
      const isConn = onl.status === 'connected';
      const isConnecting = onl.status === 'connecting';
      const inOnlineMode = isConn || isConnecting || this.onlineDrawerOpen;
      this.onlineCard.classList.toggle('hidden', !inOnlineMode);
      this.root.querySelectorAll<HTMLButtonElement>('.rc-mode-btn').forEach((b) => {
        if (b.dataset.mode === 'online') {
          b.classList.toggle('active', inOnlineMode);
        } else {
          b.classList.toggle('active', !inOnlineMode && Number(b.dataset.players) === snap.playerCount);
        }
      });

      if (document.activeElement !== this.nickInput && !this.nickInput.value) {
        this.nickInput.value = snap.playerName;
      }
      const inRoom = isConn || isConnecting;
      this.onlineSetupEl.classList.toggle('hidden', inRoom);
      this.onlineRoomEl.classList.toggle('hidden', !inRoom);
      if (inRoom) {
        this.onlineCodeBadge.textContent = `🌐 房号 ${onl.roomCode ?? '----'}`;
        this.onlineCodeBadge.dataset.code = onl.roomCode ?? '';
        const roomKey = `${onl.status}_${onl.isHost}_${onl.errorMsg ?? ''}_${onl.players.map((p) => `${p.id}:${p.species}:${p.name}`).join('|')}`;
        if (roomKey !== this.lastOnlineRoomKey) {
          this.lastOnlineRoomKey = roomKey;
          this.onlineRosterEl.innerHTML = onl.players
            .map((p) => {
              const sp = ANIMAL_SPECS.find((a) => a.id === p.species);
              const isMe = p.id === onl.myPeerId;
              const isHost = p.id === onl.hostId;
              return `<span class="rc-online-peer ${isMe ? 'me' : ''}">${isHost ? '👑' : ''}${sp?.emoji ?? '🦢'} ${p.name}</span>`;
            })
            .join('');
          this.onlineStatusEl.textContent = onl.errorMsg
            ? `⚠️ ${onl.errorMsg}`
            : isConnecting
              ? '⏳ 正在连接云端联机房间…'
              : onl.isHost
                ? `👑 你是房主（${onl.players.length}/5人）· 点右下角发车！`
                : `✅ 已加入房间（${onl.players.length}/5人）· 等待房主发车…`;
        }
      } else if (onl.errorMsg) {
        this.lastOnlineRoomKey = '';
      }

      if (isConn && !onl.isHost) {
        this.startBtn.disabled = true;
        this.startBtnMain.textContent = '等待房主';
        this.startBtnSub.textContent = 'WAIT';
      } else {
        this.startBtn.disabled = false;
        this.startBtnMain.textContent = isConn ? '联机起跑' : '开始起跑';
        this.startBtnSub.textContent = 'GO!';
      }
      this.root.querySelectorAll<HTMLButtonElement>('.rc-lap-btn').forEach((b) => {
        b.classList.toggle('active', Number(b.dataset.laps) === snap.totalLaps);
      });
      this.root.querySelectorAll<HTMLButtonElement>('.rc-animal-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.species === snap.selectedSpecies);
      });
      this.root.querySelectorAll<HTMLButtonElement>('.rc-hat-btn').forEach((b) => {
        const id = b.dataset.hat as CosmeticHatId;
        const unlocked = snap.unlockedHats.includes(id);
        b.classList.toggle('active', id === snap.selectedHat);
        b.classList.toggle('locked', !unlocked);
      });
      this.root.querySelectorAll<HTMLButtonElement>('.rc-trail-btn').forEach((b) => {
        const id = b.dataset.trail as BoostTrailId;
        const unlocked = snap.unlockedTrails.includes(id);
        b.classList.toggle('active', id === snap.selectedTrail);
        b.classList.toggle('locked', !unlocked);
      });
      this.p2PickRow.classList.toggle('hidden', snap.playerCount !== 2);
      this.root.querySelectorAll<HTMLButtonElement>('.rc-p2-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.p2 === snap.p2Species);
        b.disabled = b.dataset.p2 === snap.selectedSpecies;
      });

      this.pcTitleEl.textContent = `${snap.themeEmoji} ${snap.themeName}`;
      this.pcTagEl.textContent = snap.themeTag;
      this.pcTagEl.style.background = TRACK_UI_STYLE[snap.themeId].accent;
      this.pcDescEl.textContent = snap.themeDesc;
      this.pcBestEl.innerHTML = snap.bestTimeSec
        ? `${UI_ICONS.trophy} <b>${formatTime(snap.bestTimeSec)}</b>`
        : `${UI_ICONS.trophy} 待刷纪录`;

      const ctrlText = this.root.querySelector('#rc-select-controls');
      if (ctrlText) {
        ctrlText.innerHTML =
          snap.playerCount === 2
            ? `<span>P1 <b>WASD·Shift拍打·F·E/Q</b></span><span>P2 <b>方向键·L拍打·I·J/K</b></span>`
            : `<span><b>WASD</b> 转向</span><span><b>L/Shift</b> 拍打加速</span><span><b>F/I</b> 滑铲·压弯</span><span><b>Space</b> 跳</span><span><b>J/K</b> 道具·大招</span>`;
      }
      if (this.lastSelectedBio !== snap.selectedSpecies) {
        this.lastSelectedBio = snap.selectedSpecies;
        const spec = ANIMAL_SPECS.find((a) => a.id === snap.selectedSpecies);
        if (spec) this.bioPanel.innerHTML = renderBioRibbon(spec, this.bioExpanded);
      }
      return;
    }

    if (snap.phase === 'countdown' && snap.countdownNum > 0) {
      if (this.lastCountdownVal !== snap.countdownNum) {
        this.lastCountdownVal = snap.countdownNum;
        this.countdownEl.textContent = String(snap.countdownNum);
        this.countdownEl.classList.remove('hidden');
        this.countdownEl.style.animation = 'none';
        void this.countdownEl.offsetWidth;
        this.countdownEl.style.animation = '';
      }
    } else {
      this.lastCountdownVal = 0;
      this.countdownEl.classList.add('hidden');
    }

    const anyTrick = snap.p1.canAirTrick || Boolean(snap.p2 && snap.p2.canAirTrick);
    this.trickBanner.classList.toggle('hidden', !anyTrick);

    if (snap.playerCount === 2 && snap.p2) {
      this.speedLinesEl.style.opacity = '0';
      this.edgeAuraEl.className = 'rc-edge-aura';
      this.renderSplitHalf(this.splitP1Top, this.splitP1Bot, snap.p1, snap.totalLaps, 'P1');
      this.renderSplitHalf(this.splitP2Top, this.splitP2Bot, snap.p2, snap.totalLaps, 'P2');
      this.updateStandings(this.standings2pList, snap.standings, true);
      return;
    }

    // 1P Arcade HUD Update
    const p1 = snap.p1;
    this.speedLinesEl.style.opacity =
      snap.phase === 'racing' ? String((p1.speedIntensity * 0.36).toFixed(2)) : '0';
    this.edgeAuraEl.className =
      p1.feverActive
        ? 'rc-edge-aura fever'
        : p1.gliding
          ? 'rc-edge-aura gliding'
          : snap.lowGravity && snap.phase === 'racing'
            ? 'rc-edge-aura lowgrav'
            : 'rc-edge-aura';

    this.rankVal.textContent = String(p1.rank);
    this.rankOrd.textContent = ordinalSuffix(p1.rank);
    this.standingsTitleEl.textContent = this.standingsCollapsed ? `🏆 第${p1.rank}名` : '🏆 实时排行';
    this.rankMedalEl.className =
      'rc-rank-sculpt ' + (p1.rank === 1 ? 'first' : p1.rank === 2 ? 'second' : p1.rank === 3 ? 'third' : 'pack');
    this.lapVal.textContent = snap.finalLapActive ? `🔥 FINAL ${p1.lap}/${snap.totalLaps}` : `LAP ${p1.lap}/${snap.totalLaps}`;
    this.lapVal.parentElement?.classList.toggle('final-lap', snap.finalLapActive);
    this.timeVal.textContent = formatTime(snap.raceTime);
    this.trackChip.textContent = `${snap.themeEmoji} ${snap.themeName} · ${snap.themeTag}`;

    const isReversing = p1.speedKmh < 0;
    this.speedEl.textContent = isReversing ? `-${Math.abs(p1.speedKmh)}` : String(p1.speedKmh);
    const arcPct = Math.min(1, Math.abs(p1.speedKmh) / 74);
    this.speedArcPath.style.strokeDashoffset = (106.8 * (1 - arcPct)).toFixed(1);
    this.speedArcPath.style.stroke = isReversing ? '#ff5a3c' : p1.feverActive ? '#ffe04a' : 'url(#rc-speed-grad)';
    if (p1.slapCombo >= 2 && p1.sprinting) {
      this.comboBadge.textContent = p1.slapCombo >= 5 ? `🔥 x${p1.slapCombo}` : `⚡ x${p1.slapCombo}`;
      this.comboBadge.className = `rc-combo-badge ${p1.slapCombo >= 4 ? 'hot' : ''}`;
    } else {
      this.comboBadge.className = 'rc-combo-badge hidden';
    }

    if (this.camBtnSpan) this.camBtnSpan.textContent = snap.camMode === 'close' ? '近景' : '广角';
    const qLbl = snap.graphicsQuality === 'high' ? '高' : snap.graphicsQuality === 'medium' ? '中' : '低';
    if (this.qualityTagEl) this.qualityTagEl.textContent = qLbl;
    if (this.qualityBtnSpan) this.qualityBtnSpan.textContent = `·${snap.fps}`;
    if (this.lobbyQualityTagEl) this.lobbyQualityTagEl.textContent = qLbl;
    if (this.lobbyQualitySpan) this.lobbyQualitySpan.textContent = ` · ${snap.fps}fps`;
    if (this.autoRunBtnSpan) this.autoRunBtnSpan.textContent = snap.autoRun ? '自动跑' : '手动';
    this.autoRunBtn.classList.toggle('active-toggle', snap.autoRun);

    // Auto-hide static Bounty & Event pills after opening 4s so the sky stays serene & uncluttered!
    const showBounty = Boolean(snap.bounty) && (snap.raceTime < 4.2 || Boolean(snap.bounty?.done && snap.raceTime < 12));
    if (showBounty && snap.bounty) {
      this.bountyPill.textContent = snap.bounty.done
        ? `🏅 悬赏达成：${snap.bounty.label}`
        : `🎯 ${snap.bounty.label} (${snap.bounty.progress}/${snap.bounty.target})`;
      this.bountyPill.classList.toggle('done', snap.bounty.done);
      this.bountyPill.classList.remove('hidden');
    } else {
      this.bountyPill.classList.add('hidden');
    }

    this.keybarEl.classList.toggle('faded', snap.phase === 'racing' && snap.raceTime > 3.5);

    const showEventPill = Boolean(snap.activeEventLabel) && snap.raceTime < 4.0;
    if (showEventPill && snap.activeEventLabel) {
      this.eventPill.textContent = snap.activeEventLabel;
      this.eventPill.classList.remove('hidden');
    } else {
      this.eventPill.classList.add('hidden');
    }

    const statuses = p1.activeStatuses ?? [];
    const statusKey = statuses.map((s) => `${s.tone}:${s.text}`).join('|');
    if (statusKey !== this.lastStatusTrayKey) {
      this.lastStatusTrayKey = statusKey;
      if (statuses.length === 0 || snap.phase !== 'racing') {
        this.statusTray.classList.add('hidden');
        this.statusTray.innerHTML = '';
      } else {
        this.statusTray.classList.remove('hidden');
        this.statusTray.innerHTML = statuses
          .map((s) => `<span class="rc-status-chip ${s.tone}">${s.text}</span>`)
          .join('');
      }
    }

    // Hide noisy center-bottom shortcut & stolen-loot popups (3D signage + animal mesh already show them clearly).
    this.shortcutHintEl.className = 'rc-shortcut-hint hidden';
    this.lootBadge.classList.add('hidden');

    const itemKey = p1.heldItem ? p1.heldItem.kind : null;
    if (itemKey !== this.lastItemKind) {
      this.lastItemKind = itemKey;
      if (p1.heldItem) {
        this.itemBox.className = 'rc-item-orb filled-pop';
        this.itemBox.innerHTML = `
          <span class="rc-orb-ring">
            <span class="rc-orb-rays"></span>
            <span class="rc-item-emoji">${p1.heldItem.emoji}</span>
            <kbd class="rc-orb-key">J</kbd>
          </span>
          <span class="rc-item-caption">${p1.heldItem.name}</span>
        `;
      } else {
        this.itemBox.className = 'rc-item-orb empty';
        this.itemBox.innerHTML = `
          <span class="rc-orb-ring">
            <span class="rc-orb-rays"></span>
            <span class="rc-item-emoji">🧺</span>
          </span>
          <span class="rc-item-caption">空野餐篮</span>
        `;
      }
    }

    const healing = p1.staminaHealFlash > 0.04;
    const burning = !healing && p1.sprinting && p1.slapCombo >= 3;
    this.staminaFill.style.width = `${Math.round(p1.staminaRatio * 100)}%`;
    this.staminaFill.classList.toggle('low', !healing && (p1.staminaRatio < 0.28 || p1.panting));
    this.staminaFill.classList.toggle('gliding', !healing && !burning && (p1.gliding || p1.diving || p1.carving));
    this.staminaFill.classList.toggle('sprinting', !healing && p1.sprinting);
    this.staminaFill.classList.toggle('burning', burning);
    this.staminaFill.classList.toggle('healing', healing);
    this.staminaTrack.classList.toggle('heal-flash', healing);
    this.staminaTrack.classList.toggle('burning', burning);
    this.staminaHealBadge.classList.toggle('hidden', !healing);

    if (p1.panting) this.staminaLabel.textContent = '🥵 喘气中 · 吃🍎回气';
    else if (p1.carving) {
      this.staminaLabel.textContent =
        p1.species === 'goose' || p1.species === 'duck' || p1.species === 'owl'
          ? '🪽 45° 展翅压弯！'
          : p1.species === 'bunny' || p1.species === 'frog'
            ? '🐰 侧蹬急变向！'
            : '🐾 四爪甩尾切弯！';
    } else if (p1.diving) this.staminaLabel.textContent = '🐧 肚皮惯性滑铲中';
    else if (p1.gliding) this.staminaLabel.textContent = '🪽 低空滑翔中！';
    else if (p1.slapCombo >= 6) this.staminaLabel.textContent = '⚡ 6连拍超音速!!';
    else if (p1.slapCombo >= 4) this.staminaLabel.textContent = `🔥 ${p1.slapCombo}连拍红温!`;
    else if (p1.slapCombo >= 2) this.staminaLabel.textContent = `👋 ${p1.slapCombo}连拍加速!!`;
    else if (p1.sprinting) this.staminaLabel.textContent = '👋 拍打加速中!';
    else this.staminaLabel.textContent = '👋 连拍加速 · 🍎回气';

    const skLabel = this.skillLabelEl;
    const skCd = this.skillCdEl;
    if (skLabel) skLabel.textContent = `${p1.skillEmoji} ${p1.skillName}`;
    this.skillFill.style.width = `${Math.round(p1.skillCdRatio * 100)}%`;
    if (p1.skillActive) {
      this.skillBtn.className = 'rc-skill-pill active';
      if (skCd) skCd.textContent = '生效中!';
    } else if (p1.skillCdSec > 0.05) {
      this.skillBtn.className = 'rc-skill-pill cooling';
      if (skCd) skCd.textContent = `${p1.skillCdSec.toFixed(1)}s`;
    } else {
      this.skillBtn.className = 'rc-skill-pill ready';
      if (skCd) skCd.textContent = 'K / 右键';
    }

    const diveLabel = this.diveLabelEl;
    const diveCd = this.diveCdEl;
    this.diveFill.style.width = `${Math.round(p1.diveCdRatio * 100)}%`;
    if (p1.carving) {
      this.diveBtn.className = 'rc-dive-pill active';
      if (diveLabel) {
        diveLabel.textContent =
          p1.species === 'goose' ? '展翅压弯' : p1.species === 'bunny' ? '侧蹬变向' : '甩尾压弯';
      }
      if (diveCd) diveCd.textContent = '切弯!';
    } else if (p1.diving) {
      this.diveBtn.className = 'rc-dive-pill active';
      if (diveLabel) diveLabel.textContent = '肚皮滑铲';
      if (diveCd) diveCd.textContent = '滑行!';
    } else if (p1.diveCdSec > 0.05) {
      this.diveBtn.className = 'rc-dive-pill cooling';
      if (diveLabel) diveLabel.textContent = '滑铲/压弯';
      if (diveCd) diveCd.textContent = `${p1.diveCdSec.toFixed(1)}s`;
    } else {
      this.diveBtn.className = 'rc-dive-pill ready';
      if (diveLabel) diveLabel.textContent = '滑铲/压弯';
      if (diveCd) diveCd.textContent = 'F/I';
    }

    if (p1.feverActive) {
      if (!this.appleRow.classList.contains('fever')) {
        this.appleRow.className = 'rc-apple-row fever';
        this.appleRow.textContent = '🌟 巨兽狂热!';
      }
    } else {
      if (this.appleRow.classList.contains('fever') || this.appleRow.children.length !== 5) {
        this.appleRow.className = 'rc-apple-row';
        this.appleRow.innerHTML = renderFiveApples();
      }
      for (let i = 0; i < 5; i++) {
        this.appleRow.children[i]?.classList.toggle('on', i < p1.appleCount);
      }
    }

    // Keep bottom-center completely clear of popups during racing
    this.draftWrap.classList.add('hidden');

    this.updateStandings(this.standingsList, snap.standings, false);
    this.updateMinimap(snap);
    this.updateTouchButtons(p1);
  }

  private updateStandings(listEl: HTMLElement, standings: LiveStandingEntry[], isSplit: boolean): void {
    const key =
      (isSplit ? '2p|' : '1p|') +
      standings
        .map(
          (s) =>
            `${s.rank}:${s.species}:${s.name}:${s.gapMeters}:${s.finished ? 1 : 0}:${Math.round(s.progressPct)}:${s.playerSlot}`,
        )
        .join('|');
    if (this.lastStandingsKey === key) return;
    this.lastStandingsKey = key;

    // Persistent DOM row pool — ZERO innerHTML recreation / layout thrash during racing!
    let pool = this.standingsRowPools.get(listEl);
    if (!pool) {
      pool = [];
      this.standingsRowPools.set(listEl, pool);
    }
    while (pool.length < standings.length) {
      const row = document.createElement('div');
      const pos = document.createElement('span');
      pos.className = 'rc-st-pos';
      const emo = document.createElement('span');
      emo.className = 'rc-st-emo';
      const name = document.createElement('span');
      name.className = 'rc-st-name';
      const tag = document.createElement('em');
      const gap = document.createElement('span');
      gap.className = 'rc-st-gap';
      const bar = document.createElement('span');
      bar.className = 'rc-st-bar';
      const barFill = document.createElement('i');
      bar.appendChild(barFill);
      row.append(pos, emo, name, tag, gap, bar);
      listEl.appendChild(row);
      pool.push({ row, pos, emo, name, tag, gap, barFill });
    }
    for (let i = 0; i < pool.length; i++) {
      const slot = pool[i];
      if (i >= standings.length) {
        slot.row.style.display = 'none';
        continue;
      }
      const s = standings[i];
      const isMe = s.playerSlot === 1;
      const isP2 = s.playerSlot === 2;
      slot.row.style.display = '';
      slot.row.className = `rc-st-row rank-${s.rank}${isMe ? ' is-me' : ''}${isP2 ? ' is-p2' : ''}${s.finished ? ' is-fin' : ''}`;
      slot.pos.textContent = String(s.rank);
      slot.emo.textContent = s.emoji;
      slot.name.textContent = s.name;
      if (isSplit) {
        if (isMe) {
          slot.tag.className = 'rc-st-tag p1';
          slot.tag.textContent = 'P1';
          slot.tag.style.display = '';
        } else if (isP2) {
          slot.tag.className = 'rc-st-tag p2';
          slot.tag.textContent = 'P2';
          slot.tag.style.display = '';
        } else {
          slot.tag.style.display = 'none';
        }
      } else if (isMe) {
        slot.tag.className = 'rc-st-tag me';
        slot.tag.textContent = '我';
        slot.tag.style.display = '';
      } else if (s.isRemote) {
        slot.tag.className = 'rc-st-tag net';
        slot.tag.textContent = '网';
        slot.tag.style.display = '';
      } else {
        slot.tag.style.display = 'none';
      }
      slot.gap.textContent =
        s.finished && s.finishTime !== null
          ? `🏁${formatTime(s.finishTime)}`
          : s.rank === 1
            ? '👑领跑'
            : `-${s.gapMeters}m`;
      slot.barFill.style.width = `${s.progressPct.toFixed(1)}%`;
      slot.barFill.style.background = s.dotColor;
    }
  }

  private updateTouchButtons(p1: PlayerHudUnit): void {
    this.tSkillIco.textContent = p1.skillEmoji;
    if (p1.skillActive) {
      this.tSkillBtn.className = 'rc-tbtn rc-tbtn-skill active';
      this.tSkillLbl.textContent = '生效中!';
    } else if (p1.skillCdSec > 0.05) {
      this.tSkillBtn.className = 'rc-tbtn rc-tbtn-skill cooling';
      this.tSkillLbl.textContent = `${p1.skillCdSec.toFixed(1)}s`;
    } else {
      this.tSkillBtn.className = 'rc-tbtn rc-tbtn-skill ready';
      this.tSkillLbl.textContent = '大招';
    }

    if (p1.carving) {
      this.tDiveBtn.classList.add('active');
      this.tDiveBtn.classList.remove('cooling');
      this.tDiveLbl.textContent = '压弯中';
    } else if (p1.diving) {
      this.tDiveBtn.classList.add('active');
      this.tDiveBtn.classList.remove('cooling');
      this.tDiveLbl.textContent = '滑铲中';
    } else if (p1.diveCdSec > 0.05) {
      this.tDiveBtn.classList.add('cooling');
      this.tDiveBtn.classList.remove('active');
      this.tDiveLbl.textContent = `${p1.diveCdSec.toFixed(1)}s`;
    } else {
      this.tDiveBtn.classList.remove('active', 'cooling');
      this.tDiveLbl.textContent = '滑铲/压弯';
    }

    if (p1.heldItem) {
      this.tItemBtn.classList.remove('empty');
      this.tItemBtn.classList.add('filled');
      this.tItemIco.textContent = p1.heldItem.emoji;
    } else {
      this.tItemBtn.classList.add('empty');
      this.tItemBtn.classList.remove('filled');
      this.tItemIco.textContent = '🧺';
    }

    this.tJumpBtn.classList.toggle('trick-ready', p1.canAirTrick);
    if (p1.canAirTrick) this.tJumpLbl.textContent = '✨ 特技!';
    else if (p1.gliding) this.tJumpLbl.textContent = '🪽 滑翔';
    else if (p1.species === 'goose' || p1.species === 'duck' || p1.species === 'owl') this.tJumpLbl.textContent = '跳/滑翔';
    else if (p1.species === 'bunny' || p1.species === 'frog') this.tJumpLbl.textContent = '二段跳';
    else this.tJumpLbl.textContent = '跳跃';

    this.tSprintBtn.classList.toggle('active', p1.sprinting);
    this.tSprintBtn.classList.toggle('hot', p1.slapCombo >= 4);
    this.tSprintBtn.classList.toggle('cooling', p1.panting);
    this.tSprintLbl.textContent = p1.slapCombo >= 2 ? `连拍 x${p1.slapCombo}` : '拍打';
  }

  private renderSplitHalf(
    topEl: HTMLElement,
    botEl: HTMLElement,
    u: PlayerHudUnit,
    totalLaps: number,
    label: 'P1' | 'P2',
  ): void {
    topEl.innerHTML = `
      <span class="rc-sp-badge ${label === 'P1' ? 'p1' : 'p2'}">${label} ${u.emoji} #${u.rank}</span>
      <span class="rc-sp-pill">LAP ${u.lap}/${totalLaps}</span>
      <span class="rc-sp-pill">${u.heldItem ? `${u.heldItem.emoji} ${u.heldItem.name}` : '🧺 空'}</span>
      ${u.stolenLoot ? `<span class="rc-sp-loot">${u.stolenLoot.emoji}</span>` : ''}
    `;
    const skStatus = u.skillActive ? '生效!' : u.skillCdSec > 0.05 ? `${u.skillCdSec.toFixed(1)}s` : '就绪';
    botEl.innerHTML = `
      <div class="rc-sp-mini-row">
        <span class="rc-sp-pill">${u.speedKmh} km/h</span>
        <span class="rc-sp-pill">🍎 ${u.feverActive ? '巨兽!' : `${u.appleCount}/5`}</span>
        <span class="rc-sp-pill">${u.skillEmoji} ${skStatus}</span>
      </div>
      <div class="rc-stamina-track" style="width:146px">
        <div class="rc-stamina-fill ${u.panting ? 'low' : ''}" style="width:${Math.round(u.staminaRatio * 100)}%"></div>
      </div>
    `;
  }

  private updateMinimap(snap: RaceHudSnapshot): void {
    const b = snap.minimapBounds;
    const spanX = Math.max(1, b.maxX - b.minX);
    const spanZ = Math.max(1, b.maxZ - b.minZ);
    const scale = 92 / Math.max(spanX, spanZ);
    const ox = (120 - spanX * scale) / 2;
    const oz = (120 - spanZ * scale) / 2;
    const toSvg = (x: number, z: number) => ({
      sx: ox + (x - b.minX) * scale,
      sy: oz + (z - b.minZ) * scale,
    });

    const mmKey = `${snap.themeId}_${snap.selectedSpecies}_${snap.minimapShortcuts.length}_${snap.minimapShortcuts[0]?.points[0]?.x.toFixed(0) ?? 0}`;
    if (this.lastMinimapKey !== mmKey && snap.minimapTrack.length > 0) {
      this.lastMinimapKey = mmKey;
      const d =
        snap.minimapTrack
          .map((pt, i) => {
            const { sx, sy } = toSvg(pt.x, pt.z);
            return `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`;
          })
          .join(' ') + ' Z';
      this.minimapShadowPath.setAttribute('d', d);
      this.minimapPath.setAttribute('d', d);
      // 4-tier species-aware ecological habitat styling on minimap (master > adapt > struggle > blocked)
      const affOrder: Record<string, number> = { blocked: 0, struggle: 1, adapt: 2, master: 3 };
      const sortedSc = [...snap.minimapShortcuts].sort((a, b) => (affOrder[a.affinity] ?? 0) - (affOrder[b.affinity] ?? 0));
      this.minimapShortcutsG.innerHTML = sortedSc
        .map((sc) => {
          const sd = sc.points
            .map((pt, i) => {
              const { sx, sy } = toSvg(pt.x, pt.z);
              return `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`;
            })
            .join(' ');
          if (sc.affinity === 'master') {
            return `
              <path d="${sd}" fill="none" stroke="rgba(255,250,210,0.92)" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round" />
              <path d="${sd}" fill="none" stroke="${sc.color}" stroke-width="3.6" stroke-dasharray="4.5 2.8" stroke-linecap="round" stroke-linejoin="round" />
            `;
          }
          if (sc.affinity === 'adapt') {
            return `
              <path d="${sd}" fill="none" stroke="rgba(218,248,255,0.68)" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" />
              <path d="${sd}" fill="none" stroke="${sc.color}" stroke-opacity="0.88" stroke-width="2.8" stroke-dasharray="3.5 3.0" stroke-linecap="round" stroke-linejoin="round" />
            `;
          }
          if (sc.affinity === 'struggle') {
            return `
              <path d="${sd}" fill="none" stroke="rgba(24,30,38,0.46)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" />
              <path d="${sd}" fill="none" stroke="${sc.color}" stroke-opacity="0.58" stroke-width="2.2" stroke-dasharray="2.5 3.2" stroke-linecap="round" stroke-linejoin="round" />
            `;
          }
          return `
            <path d="${sd}" fill="none" stroke="rgba(16,24,34,0.42)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
            <path d="${sd}" fill="none" stroke="${sc.color}" stroke-opacity="0.24" stroke-width="1.6" stroke-dasharray="2 4" stroke-linecap="round" stroke-linejoin="round" />
          `;
        })
        .join('');
      const st = toSvg(snap.minimapStart.x, snap.minimapStart.z);
      this.minimapStartDot.setAttribute('cx', st.sx.toFixed(1));
      this.minimapStartDot.setAttribute('cy', st.sy.toFixed(1));
    }

    // Persistent SVG circle nodes — ZERO SVG innerHTML re-parse 10x/sec!
    const svgNS = 'http://www.w3.org/2000/svg';
    while (this.minimapDotEls.length < snap.minimapDots.length) {
      const c = document.createElementNS(svgNS, 'circle');
      this.minimapDotsG.appendChild(c);
      this.minimapDotEls.push(c);
    }
    for (let i = 0; i < this.minimapDotEls.length; i++) {
      const c = this.minimapDotEls[i];
      if (i >= snap.minimapDots.length) {
        c.style.display = 'none';
        continue;
      }
      const dot = snap.minimapDots[i];
      const { sx, sy } = toSvg(dot.x, dot.z);
      c.style.display = '';
      c.setAttribute('cx', sx.toFixed(1));
      c.setAttribute('cy', sy.toFixed(1));
      if (dot.playerSlot > 0) {
        c.setAttribute('r', '6.8');
        c.setAttribute('fill', '#fffdf8');
        c.setAttribute('stroke', dot.playerSlot === 1 ? '#ff4f33' : '#2f82e6');
        c.setAttribute('stroke-width', '3');
      } else {
        c.setAttribute('r', '4.2');
        c.setAttribute('fill', dot.color);
        c.setAttribute('stroke', '#162028');
        c.setAttribute('stroke-width', '1.4');
      }
    }
  }

  public showWhisper(text: string): void {
    const isDanger = text.startsWith('⚠️');
    this.whisperEl.textContent = text;
    this.whisperEl.classList.toggle('danger', isDanger);
    this.whisperEl.classList.remove('hidden');
    if (this.whisperTimer) window.clearTimeout(this.whisperTimer);
    this.whisperTimer = window.setTimeout(() => {
      this.whisperEl.classList.add('hidden');
    }, isDanger ? 2600 : 2100);
  }

  public showFinish(summary: RaceFinishSummary): void {
    const medal = summary.rank === 1 ? '🥇' : summary.rank === 2 ? '🥈' : summary.rank === 3 ? '🥉' : '🏅';
    const headlineTitle =
      summary.playerCount === 2
        ? `🏆 胜者：${summary.winnerLabel}！`
        : `第 ${summary.rank} 名 · ${['冠军！', '亚军！', '季军！', '第四名', '第五名', '第六名', '第七名', '第八名'][summary.rank - 1] ?? ''}`;

    const rows = summary.standings
      .map(
        (s) => `
        <div class="rc-fin-row ${s.playerSlot > 0 ? 'me' : ''}">
          <span class="rc-fin-rank">#${s.rank}</span>
          <span class="rc-fin-avatar">${renderAnimalAvatarSvg(s.species)}</span>
          <span class="rc-fin-who">${s.name}${s.playerSlot === 1 ? ' (P1)' : s.playerSlot === 2 ? ' (P2)' : ''} ${s.loot ? s.loot.emoji : ''}</span>
          <span class="rc-fin-time">${s.finishTime !== null ? formatTime(s.finishTime) : '冲刺中'}</span>
        </div>
      `,
      )
      .join('');

    const candidHtml = summary.candidMoment
      ? `
        <div class="rc-polaroid rc-pol-candid">
          <span class="rc-pol-badge candid">最佳社死瞬间</span>
          <img src="${summary.candidMoment.dataUrl}" alt="${summary.candidMoment.caption}" />
          <div class="rc-pol-title">${summary.candidMoment.caption}</div>
        </div>
      `
      : '';

    const unlockBannerHtml =
      summary.newlyUnlocked && summary.newlyUnlocked.length > 0
        ? `
        <div class="rc-unlock-banner">
          <span>🎉 生涯新解锁：</span>
          ${summary.newlyUnlocked.map((u) => `<b class="rc-unlock-chip">${u}</b>`).join('')}
        </div>
      `
        : '';

    const cupBannerHtml = summary.cupInfo
      ? `
        <div class="rc-cup-summary-bar">
          <div class="rc-cup-sum-head">
            <span>🏆 ${summary.cupInfo.cupName} · 第 ${summary.cupInfo.round}/${summary.cupInfo.totalRounds} 站</span>
            <b>${summary.cupInfo.cupFinished ? summary.cupInfo.cupMedal : `累计 ${summary.cupInfo.playerPoints} 分 · 总排第 ${summary.cupInfo.cupRank} 名`}</b>
          </div>
          <div class="rc-cup-sum-top3">
            ${summary.cupInfo.cupStandings
              .slice(0, 3)
              .map(
                (c, i) =>
                  `<span class="rc-cup-chip ${c.isPlayer ? 'me' : ''}">${['🥇', '🥈', '🥉'][i]} ${c.emoji} ${c.name} <b>${c.points}分</b></span>`,
              )
              .join('')}
          </div>
        </div>
      `
      : '';

    const primaryBtnLabel = summary.cupInfo
      ? summary.cupInfo.cupFinished
        ? '🏆 再战三连杯'
        : `➡️ 第 ${summary.cupInfo.round + 1}/3 站：${summary.cupInfo.nextTrackName}`
      : '再跑一局';

    this.finishModal.innerHTML = `
      <div class="rc-finish-sheet">
        <div class="rc-gazette-masthead">
          <span class="rc-gazette-name">THE COUNTRYSIDE GAZETTE · 乡间动物竞速周末特刊</span>
          <span class="rc-gazette-issue">${summary.themeName} 专版</span>
        </div>

        <div class="rc-finish-grid">
          <div class="rc-finish-photo-col">
            <div class="rc-polaroid">
              <span class="rc-pol-badge">${summary.stolenLoot ? '赃物头版' : '冲线抓拍'}</span>
              <img src="${summary.photoDataUrl}" alt="${summary.headline}" />
              <div class="rc-pol-title">${summary.headline}</div>
              <div class="rc-pol-sub">${summary.subline}</div>
            </div>
            ${candidHtml}
            <a class="rc-dl-link" href="${summary.photoDataUrl}" download="goose_dash_finish.jpg">💾 保存冲线拍立得</a>
          </div>

          <div class="rc-finish-info-col">
            <div class="rc-medal-head">
              <span class="rc-medal">${medal}</span>
              <div>
                <h2>${headlineTitle} ${summary.bounty?.done ? '<span class="rc-bounty-medal">🏅 最佳整活王</span>' : ''}</h2>
                <div class="rc-time-summary">
                  ${summary.themeName} · 用时 <b>${formatTime(summary.finishTime)}</b>
                  ${summary.isNewBest ? '<span class="rc-new-best">✨ 新纪录（幽灵车已保存）</span>' : summary.bestTime ? ` · 最佳 ${formatTime(summary.bestTime)}` : ''}
                </div>
              </div>
            </div>
            ${unlockBannerHtml}
            ${cupBannerHtml}
            <div class="rc-finish-standings" id="rc-finish-standings">${rows}</div>
            <div class="rc-finish-actions">
              <button class="rc-start-btn" id="rc-again-btn">${UI_ICONS.flag}<span>${primaryBtnLabel}</span></button>
              <button class="rc-sec-btn" id="rc-switch-btn">${UI_ICONS.home}<span>换赛道 / 换动物</span></button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.finishStandingsEl = this.finishModal.querySelector('#rc-finish-standings');
    this.lastFinishStandingsKey = '';
    this.finishModal.classList.remove('hidden');
    this.finishModal.querySelector('#rc-again-btn')!.addEventListener('click', () => {
      this.finishStandingsEl = null;
      this.finishModal.classList.add('hidden');
      if (summary.cupInfo) this.cb.onAdvanceCupRace();
      else this.cb.onStartRace();
    });
    this.finishModal.querySelector('#rc-switch-btn')!.addEventListener('click', () => {
      this.finishStandingsEl = null;
      this.finishModal.classList.add('hidden');
      this.cb.onReturnToSelect();
    });
  }
}
