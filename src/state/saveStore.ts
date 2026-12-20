import { CHALLENGES } from '../data/challenges';
import { computePhotoRank, generateNetizenComments, selectHeadline } from '../data/headlines';
import { ITEMS_BY_ID } from '../data/items';
import type {
  CaptureId,
  GadgetId,
  ItemId,
  RunSummary,
  SaveData,
  SavedPhotoEntry,
  SettlementResult,
} from '../data/types';

const STORAGE_KEY = 'caught_red_handed_save_v1';
const MAX_ALBUM_PHOTOS = 12;

function createDefaultSave(): SaveData {
  return {
    version: 1,
    cash: 500,
    ownedItems: ['old_phone'],
    loadout: {
      capture: 'old_phone',
      gadgets: [],
    },
    completedChallenges: [],
    unlockedHeadlines: [],
    album: [],
    totalRuns: 0,
    totalEscapes: 0,
    lifetimeEarnings: 500,
  };
}

class SaveStore {
  private data: SaveData;
  private listeners = new Set<() => void>();

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const def = createDefaultSave();
      const owned = Array.isArray(parsed.ownedItems)
        ? (parsed.ownedItems.filter((id) => Boolean(ITEMS_BY_ID[id as ItemId])) as ItemId[])
        : def.ownedItems;
      if (!owned.includes('old_phone')) owned.unshift('old_phone');

      const capture: CaptureId =
        parsed.loadout?.capture && owned.includes(parsed.loadout.capture)
          ? parsed.loadout.capture
          : 'old_phone';

      const gadgets: GadgetId[] = Array.isArray(parsed.loadout?.gadgets)
        ? (parsed.loadout.gadgets
            .filter(
              (id): id is GadgetId =>
                owned.includes(id as ItemId) && ITEMS_BY_ID[id as ItemId]?.slot === 'gadget',
            )
            .slice(0, 2) as GadgetId[])
        : [];

      return {
        version: 1,
        cash: typeof parsed.cash === 'number' && Number.isFinite(parsed.cash) ? Math.max(0, Math.round(parsed.cash)) : def.cash,
        ownedItems: owned,
        loadout: { capture, gadgets },
        completedChallenges: Array.isArray(parsed.completedChallenges) ? parsed.completedChallenges : [],
        unlockedHeadlines: Array.isArray(parsed.unlockedHeadlines) ? parsed.unlockedHeadlines : [],
        album: Array.isArray(parsed.album) ? parsed.album.slice(0, MAX_ALBUM_PHOTOS) : [],
        totalRuns: typeof parsed.totalRuns === 'number' ? parsed.totalRuns : 0,
        totalEscapes: typeof parsed.totalEscapes === 'number' ? parsed.totalEscapes : 0,
        lifetimeEarnings: typeof parsed.lifetimeEarnings === 'number' ? parsed.lifetimeEarnings : def.cash,
      };
    } catch {
      return createDefaultSave();
    }
  }

  private persist(): void {
    // Handle QuotaExceededError gracefully by trimming oldest photos if needed
    let attempt = 0;
    while (attempt <= MAX_ALBUM_PHOTOS + 1) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
        return;
      } catch (err) {
        const isQuota =
          err instanceof DOMException &&
          (err.name === 'QuotaExceededError' ||
            err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
            err.code === 22);
        if (isQuota && this.data.album.length > 0) {
          this.data.album.pop(); // evict oldest screenshot
          attempt++;
        } else {
          console.warn('[SaveStore] Failed to persist save:', err);
          return;
        }
      }
    }
  }

  private notify(): void {
    this.persist();
    for (const cb of this.listeners) cb();
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  getData(): SaveData {
    return this.data;
  }

  isOwned(id: ItemId): boolean {
    return this.data.ownedItems.includes(id);
  }

  isEquipped(id: ItemId): boolean {
    return this.data.loadout.capture === id || this.data.loadout.gadgets.includes(id as GadgetId);
  }

  buyItem(id: ItemId): { ok: boolean; reason?: string } {
    const def = ITEMS_BY_ID[id];
    if (!def) return { ok: false, reason: '无效装备' };
    if (this.isOwned(id)) return { ok: false, reason: '已拥有' };
    if (this.data.cash < def.price) return { ok: false, reason: '资金不足' };

    this.data.cash -= def.price;
    this.data.ownedItems.push(id);
    // Auto-equip newly bought capture or gadget if slot available
    if (def.slot === 'capture') {
      this.data.loadout.capture = id as CaptureId;
    } else if (this.data.loadout.gadgets.length < 2) {
      this.data.loadout.gadgets.push(id as GadgetId);
    }
    this.notify();
    return { ok: true };
  }

  equipItem(id: ItemId): { ok: boolean; reason?: string } {
    const def = ITEMS_BY_ID[id];
    if (!def || !this.isOwned(id)) return { ok: false, reason: '尚未拥有' };
    if (def.slot === 'capture') {
      this.data.loadout.capture = id as CaptureId;
      this.notify();
      return { ok: true };
    }
    const gid = id as GadgetId;
    if (this.data.loadout.gadgets.includes(gid)) {
      return { ok: true };
    }
    if (this.data.loadout.gadgets.length >= 2) {
      // Replace second slot to feel responsive
      this.data.loadout.gadgets[1] = gid;
    } else {
      this.data.loadout.gadgets.push(gid);
    }
    this.notify();
    return { ok: true };
  }

  unequipGadget(id: GadgetId): void {
    this.data.loadout.gadgets = this.data.loadout.gadgets.filter((g) => g !== id);
    this.notify();
  }

  // Dev Test Drawer utilities
  addTestCash(amount: number): void {
    this.data.cash += amount;
    this.notify();
  }

  unlockAllItems(): void {
    const allIds = Object.keys(ITEMS_BY_ID) as ItemId[];
    for (const id of allIds) {
      if (!this.data.ownedItems.includes(id)) {
        this.data.ownedItems.push(id);
      }
    }
    this.notify();
  }

  resetSave(): void {
    this.data = createDefaultSave();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    this.notify();
  }

  /**
   * Core economy & anti-frustration settlement logic:
   * - Escaped:
   *     finalIncome = Math.round(photoScore * totalMultiplier)
   *                 + newChallengeBonus
   *                 + viralBonus (+400 if brokenVasePanic)
   *                 + lootBonus (+350 if stole high-value ornament)
   *                 + conscienceBonus (+450 if misunderstanding twist + hidden receipt)
   *                 - propertyDamagePenalty (200 * brokenVasesCount)
   *                 - awkwardPenalty (350 if misunderstanding twist + NO receipt + photographed targets)
   * - Caught (失败不白打):
   *     Consolation fee ¥120 ~ ¥260 scaled by infiltration/alert progress, no penalty, unlocks caught headline.
   */
  settleRun(run: RunSummary): SettlementResult {
    this.data.totalRuns += 1;
    if (run.outcome === 'escaped') {
      this.data.totalEscapes += 1;
    }

    const headline = selectHeadline(run);
    const rank = computePhotoRank(run);
    const comments = generateNetizenComments(run);
    const isNewHeadline = !this.data.unlockedHeadlines.includes(headline.id);
    if (isNewHeadline) {
      this.data.unlockedHeadlines.push(headline.id);
    }

    const newlyCompletedChallenges = CHALLENGES.filter(
      (ch) => !this.data.completedChallenges.includes(ch.id) && ch.check(run),
    );
    for (const ch of newlyCompletedChallenges) {
      this.data.completedChallenges.push(ch.id);
    }

    const challengeBonus = newlyCompletedChallenges.reduce((sum, ch) => sum + ch.reward, 0);
    const rawStuntBonus = (run.completedStunts ?? []).reduce((sum, s) => sum + s.reward, 0);

    let basePhotoIncome = 0;
    let stuntBonus = 0;
    let viralBonus = 0;
    let lootBonus = 0;
    let conscienceBonus = 0;
    let propertyDamagePenalty = 0;
    let awkwardPenalty = 0;
    let consolationFee = 0;
    let finalIncome = 0;

    if (run.outcome === 'caught') {
      // 失败不白打：按潜入与惊吓进度发放 ¥120 ~ ¥260 保底安抚费
      const progressFactor = Math.min(
        1,
        run.maxAlertProgress * 0.55 +
          (run.bestPhoto ? 0.3 : 0) +
          Math.min(0.15, run.durationSec / 60),
      );
      consolationFee = Math.round(120 + progressFactor * 140);
      stuntBonus = Math.round(rawStuntBonus * 0.5);
      finalIncome = consolationFee + stuntBonus + challengeBonus;
    } else {
      const rawScore = run.bestPhoto ? run.bestPhoto.score.totalScore : 0;
      basePhotoIncome = Math.round(rawScore * run.contract.totalMultiplier);
      stuntBonus = rawStuntBonus;

      // 赔偿转流量：拍到碎裂花瓶 + 目标惊恐脸，额外奖励 +¥400
      if (run.bestPhoto?.tags.brokenVasePanic) {
        viralBonus = 400;
      }

      if (run.stoleHighValueLoot) {
        lootBonus = 350;
      }

      // 乌龙·秘密惊喜：找到隐藏收据发良心奖金，否则硬交目标照扣误伤费
      if (run.contract.twist.id === 'misunderstanding') {
        if (run.foundHiddenReceipt) {
          conscienceBonus = 450;
        } else if (run.bestPhoto && (run.bestPhoto.tags.targetA || run.bestPhoto.tags.targetB)) {
          awkwardPenalty = 350;
        }
      }

      // 打碎花瓶默认赔 ¥200 / 个
      propertyDamagePenalty = run.brokenVasesCount * 200;

      finalIncome =
        basePhotoIncome +
        stuntBonus +
        challengeBonus +
        viralBonus +
        lootBonus +
        conscienceBonus -
        propertyDamagePenalty -
        awkwardPenalty;
    }

    this.data.cash = Math.max(0, this.data.cash + finalIncome);
    if (finalIncome > 0) {
      this.data.lifetimeEarnings = (this.data.lifetimeEarnings ?? 0) + finalIncome;
    }

    // Save photo into recent 12 album if one was captured
    if (run.bestPhoto?.dataUrl) {
      const now = new Date();
      const dateStr = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(
        2,
        '0',
      )}:${String(now.getMinutes()).padStart(2, '0')}`;
      const entry: SavedPhotoEntry = {
        id: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        dataUrl: run.bestPhoto.dataUrl,
        headlineTitle: headline.title,
        stageName: run.contract.stage.name,
        rank,
        score: run.bestPhoto.score.totalScore,
        dateStr,
        tags: run.bestPhoto.score.labels.slice(0, 4),
        outcome: run.outcome,
      };
      this.data.album.unshift(entry);
      if (this.data.album.length > MAX_ALBUM_PHOTOS) {
        this.data.album = this.data.album.slice(0, MAX_ALBUM_PHOTOS);
      }
    }

    this.notify();

    return {
      run,
      headline,
      rank,
      comments,
      isNewHeadline,
      newlyCompletedChallenges,
      basePhotoIncome,
      stuntBonus,
      challengeBonus,
      viralBonus,
      lootBonus,
      conscienceBonus,
      propertyDamagePenalty,
      awkwardPenalty,
      consolationFee,
      finalIncome,
      newTotalCash: this.data.cash,
    };
  }
}

export const saveStore = new SaveStore();
