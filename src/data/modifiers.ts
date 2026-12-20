import { STAGES_BY_ID } from './stages';
import type {
  ActiveContract,
  EnvironmentId,
  ModifierDef,
  PersonalityId,
  StageId,
  TwistId,
} from './types';

export const TWIST_MODIFIERS: ModifierDef<TwistId>[] = [
  {
    id: 'classic',
    pool: 'twist',
    name: '经典实锤局',
    shortTag: '经典实锤',
    description: '原汁原味的 808 绯闻现场，桌面放着丝绒钻戒盒与亲密合照。抓拍同框即可交差！',
    multiplier: 1.0,
    weight: 50,
    icon: '💍',
    accent: '#f59e0b',
  },
  {
    id: 'misunderstanding',
    pool: 'twist',
    name: '乌龙·秘密惊喜',
    shortTag: '乌龙惊喜',
    description:
      '其实是在秘密筹备生日惊喜！未找到套房内「隐藏收据」就硬交照会扣 ¥350 误伤费；找到收据后逃离则改领 ¥450 良心奖金！',
    multiplier: 1.25,
    weight: 20,
    icon: '🎂',
    accent: '#ec4899',
  },
  {
    id: 'espionage',
    pool: 'twist',
    name: '案中案·谍影重重',
    shortTag: '谍影重重',
    description:
      '桌面证据换成「红色机密 U 盘」！目标警惕度飙升、走廊保安会迅速联动包抄，但赏金倍率极高。',
    multiplier: 1.6,
    weight: 15,
    icon: '🕵️',
    accent: '#ef4444',
  },
  {
    id: 'wrong_room',
    pool: 'twist',
    name: '走错门·深夜偷吃',
    shortTag: '深夜偷吃',
    description:
      '根本不是绯闻，而是自律人设顶流半夜狂啃全家桶炸鸡！桌面换成罪恶炸鸡桶，拍到依然是年度大瓜。',
    multiplier: 1.15,
    weight: 15,
    icon: '🍗',
    accent: '#fb923c',
  },
];

export const PERSONALITY_MODIFIERS: ModifierDef<PersonalityId>[] = [
  {
    id: 'nearsighted',
    pool: 'personality',
    name: '高度近视',
    shortTag: '高度近视',
    description: '目标视野长度减半（远处看不清你），但一旦贴近 2.6 米内立刻原地暴走追击！',
    multiplier: 1.05,
    weight: 20,
    icon: '👓',
    accent: '#38bdf8',
  },
  {
    id: 'ocd',
    pool: 'personality',
    name: '强迫症',
    shortTag: '强迫症',
    description: '只要听到或看到花瓶/抱枕/外卖盒倒地，目标必定忍不住跑过去亲手扶正，极易调虎离山！',
    multiplier: 1.15,
    weight: 20,
    icon: '📐',
    accent: '#34d399',
  },
  {
    id: 'hairline_guardian',
    pool: 'personality',
    name: '发际线守护者',
    shortTag: '护发狂魔',
    description: '目标戴着精致假发/礼帽；一旦被拍照惊吓，假发飞走后必先满屋发疯找帽子，再开始追人！',
    multiplier: 1.2,
    weight: 20,
    icon: '🎩',
    accent: '#a78bfa',
  },
  {
    id: 'martial_artist',
    pool: 'personality',
    name: '练家子',
    shortTag: '练家子',
    description: '目标移速提升 25%，追逃途中还会远程飞掷拖鞋与抱枕砸人（被砸中会短暂踉跄减速）！',
    multiplier: 1.35,
    weight: 20,
    icon: '🥋',
    accent: '#f43f5e',
  },
  {
    id: 'drama_queen',
    pool: 'personality',
    name: '戏精玻璃心',
    shortTag: '戏精哭包',
    description: '被拍瞬间直接蹲地放声嚎哭，超高分贝哭声立刻把走廊保安和外卖员全都招进房间！',
    multiplier: 1.25,
    weight: 20,
    icon: '😭',
    accent: '#facc15',
  },
];

export const ENVIRONMENT_MODIFIERS: ModifierDef<EnvironmentId>[] = [
  {
    id: 'blackout',
    pool: 'environment',
    name: '临时停电',
    shortTag: '临时停电',
    description: '酒店主照明熄灭，全屋仅余应急红灯、走廊微光与你的相机闪光灯，气氛拉满。',
    multiplier: 1.25,
    weight: 25,
    icon: '🕯️',
    accent: '#6366f1',
  },
  {
    id: 'waxed_floor',
    pool: 'environment',
    name: '地板刚打蜡',
    shortTag: '打蜡漂移',
    description: '套房实木地板刚打完蜡，摩擦力骤降！急停转向时你和追击的 NPC 都会顺滑漂移刹不住车。',
    multiplier: 1.2,
    weight: 25,
    icon: '✨',
    accent: '#2dd4bf',
  },
  {
    id: 'thunderstorm',
    pool: 'environment',
    name: '雷暴夜',
    shortTag: '雷暴夜',
    description: '窗外每隔数秒划过闪电照亮全屋，紧随其后的雷鸣可短暂遮蔽你的脚步声与快门声！',
    multiplier: 1.15,
    weight: 25,
    icon: '⛈️',
    accent: '#60a5fa',
  },
  {
    id: 'strict_patrol',
    pool: 'environment',
    name: '深夜严查',
    shortTag: '深夜严查',
    description: '保安巡逻加密且会深入客厅检查，同时走廊撤离门已落锁，需长按 E 键 2 秒撬开才能撤离！',
    multiplier: 1.35,
    weight: 25,
    icon: '🚨',
    accent: '#ef4444',
  },
];

function weightedPick<T extends string>(list: ModifierDef<T>[]): ModifierDef<T> {
  const totalWeight = list.reduce((sum, item) => sum + item.weight, 0);
  let r = Math.random() * totalWeight;
  for (const item of list) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return list[0];
}

export function buildContract(
  stageId: StageId = 'suite_808',
  twistId?: TwistId,
  personalityId?: PersonalityId,
  environmentId?: EnvironmentId,
): ActiveContract {
  const stage = STAGES_BY_ID[stageId] ?? STAGES_BY_ID.suite_808;
  const twist =
    (twistId && TWIST_MODIFIERS.find((m) => m.id === twistId)) || weightedPick(TWIST_MODIFIERS);
  const personality =
    (personalityId && PERSONALITY_MODIFIERS.find((m) => m.id === personalityId)) ||
    weightedPick(PERSONALITY_MODIFIERS);
  const environment =
    (environmentId && ENVIRONMENT_MODIFIERS.find((m) => m.id === environmentId)) ||
    weightedPick(ENVIRONMENT_MODIFIERS);

  const totalMultiplier =
    Math.round(
      stage.bountyMult * twist.multiplier * personality.multiplier * environment.multiplier * 100,
    ) / 100;

  return {
    stage,
    twist,
    personality,
    environment,
    totalMultiplier,
  };
}
