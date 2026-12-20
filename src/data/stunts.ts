import type { SaveData, StuntMissionDef } from './types';

/**
 * Hitman / Untitled-Goose-Game Inspired Director's Stunt Missions!
 * Every run deals 3 hilarious, bite-sized multi-step prank objectives that check off live with cash payouts!
 */
export const STUNT_POOL: StuntMissionDef[] = [
  {
    id: 'stunt_electro_afro',
    icon: '⚡',
    title: '雷电法王',
    shortDesc: '用泡泡/花洒弄湿 NPC 后，拉电闸或砸闹钟电出爆炸头',
    reward: 420,
  },
  {
    id: 'stunt_fire_pool',
    icon: '🏊',
    title: '火烧连营跳泳池',
    shortDesc: '让任意 NPC 吃辣喷火或被撞飞掉进无边泳池',
    reward: 450,
  },
  {
    id: 'stunt_cake_assassin',
    icon: '🎂',
    title: '蛋糕刺客惊魂',
    shortDesc: '躲进厨房巨型蛋糕，按 Space 炸出吓飞路过的人',
    reward: 380,
  },
  {
    id: 'stunt_cream_headshot',
    icon: '🍰',
    title: '奶油大侠糊脸',
    shortDesc: '把奶油派收进口袋，左键远抛精准糊 NPC 一脸',
    reward: 320,
  },
  {
    id: 'stunt_disco_party',
    icon: '🪩',
    title: '808 蹦迪总监',
    shortDesc: '用钢琴或泳池 DJ 台让至少 2 名 NPC 原地蹦迪',
    reward: 340,
  },
  {
    id: 'stunt_bowling_domino',
    icon: '🎳',
    title: '豪宅保龄球全倒',
    shortDesc: '翻滚撞飞酒水推车或利用链式碰撞撞翻 NPC',
    reward: 360,
  },
  {
    id: 'stunt_door_bonk',
    icon: '🚪',
    title: '关门拍脸暴击',
    shortDesc: '在追兵逼近大门口时按 E 狠狠摔门砸晕对方',
    reward: 300,
  },
  {
    id: 'stunt_peak_shutter',
    icon: '⏱️',
    title: '黄金慢镜神抓拍',
    shortDesc: '在取景框中按住 Shift 子弹时间，拍下 ≥650 分神图',
    reward: 400,
  },
  {
    id: 'stunt_combo_three',
    icon: '🔥',
    title: '三连社死核爆',
    shortDesc: '连续叠加整蛊达成 3x 以上整蛊连击',
    reward: 380,
  },
];

export function rollRunStunts(): StuntMissionDef[] {
  const pool = [...STUNT_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

export interface PaparazziRankInfo {
  title: string;
  icon: string;
  level: number;
  nextThreshold: number | null;
}

export function getPaparazziRank(save: SaveData): PaparazziRankInfo {
  const score =
    (save.lifetimeEarnings ?? save.cash) +
    save.completedChallenges.length * 1800 +
    save.unlockedHeadlines.length * 350;

  if (score >= 40000) return { title: '传奇整蛊教父', icon: '👑', level: 6, nextThreshold: null };
  if (score >= 22000) return { title: '热搜制造机', icon: '🔥', level: 5, nextThreshold: 40000 };
  if (score >= 11000) return { title: '金牌暗拍王', icon: '🏆', level: 4, nextThreshold: 22000 };
  if (score >= 5000) return { title: '绯闻狙击手', icon: '📸', level: 3, nextThreshold: 11000 };
  if (score >= 1800) return { title: '娱乐见习生', icon: '🗞️', level: 2, nextThreshold: 5000 };
  return { title: '实习小狗仔', icon: '🧢', level: 1, nextThreshold: 1800 };
}
