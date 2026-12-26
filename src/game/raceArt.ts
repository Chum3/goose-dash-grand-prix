import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { denimMat, fabricMat, foliagePbrMat, glossMat, matteMat, metalMat, plasterPbrMat, plushMat, stonePbrMat, woodPbrMat, woolMat } from './gooseArt';
import { getKnitFabricNormalMap } from './pbrTextures';
import { buildExtraAnimalBody, ExtraAnimalSpecies } from './extraAnimalsArt';

/**
 * Boutique Toybox Storybook 3D Animal & Prop Art Library — 15 Distinct Playable Animals!
 * (Animal Crossing × Party Animals × Untitled Goose Game craftsmanship!)
 * - Sculpted LatheGeometry torsos, curved TubeGeometry necks/ears/tails
 * - Glossy double-catchlight sparkle eyes + rosy cheek blushes
 * - Detailed outfits & iconic back-view charm
 * - Hip-parented legs inside bodyGroup so jumping, flipping & belly-sliding stay 100% cohesive!
 */

export type AnimalSpecies = 'goose' | 'corgi' | 'bunny' | 'pig' | 'sheep' | ExtraAnimalSpecies;
export type AnimalCategory = 'air_water' | 'agile' | 'power';
export type GaitStyle = 'waddle' | 'quadruped' | 'hop' | 'penguin' | 'owl';

export type EcoShortcutKind =
  | 'river_dive'
  | 'bamboo_climb'
  | 'burrow_warren'
  | 'boulder_smash'
  | 'sky_thermal'
  | 'glacier_slide'
  | 'mud_geyser'
  | 'alpine_ridge';

export interface AnimalSpec {
  id: AnimalSpecies;
  name: string;
  emoji: string;
  category: AnimalCategory;
  gait: GaitStyle;
  tagline: string;
  passiveName: string;
  passiveDesc: string;
  skillName: string;
  skillEmoji: string;
  skillDesc: string;
  skillCooldown: number;
  dotColor: string;
  cardAccent: string;
  shortcutBadges: string[];
  topSpeed: number;
  accel: number;
  turnRate: number;
  weight: number;
  bodyRadius: number;
  bodyHeight: number;
  jumpPower: number;
  maxStamina: number;
  staminaDrain: number;
  staminaRegen: number;
  canGlide: boolean;
  canDoubleJump: boolean;
  lovesMud: boolean;
  woolArmor: boolean;
  lovesWater: boolean;
  canBurrow: boolean;
  canSmash: boolean;
  canClimbBamboo: boolean;
  canIceSlide: boolean;
  slideMaster: boolean;
  carveTurbo: boolean;
  uphillImmune: boolean;
  bananaImmune: boolean;
  draftMult: number;
  bars: { speed: number; stamina: number; power: number; agility: number };
}

export type EcoAffinity = 'master' | 'adapt' | 'struggle' | 'blocked';

export function getAnimalShortcutAffinity(spec: AnimalSpec, kind: EcoShortcutKind): EcoAffinity {
  switch (kind) {
    case 'river_dive':
      // Genuine cliff-drop deep river: swimmers dominate, gliders can soar over, pure land animals get lifebuoy-rescued!
      if (spec.lovesWater) return 'master';
      if (spec.canGlide) return 'adapt';
      return 'blocked';
    case 'bamboo_climb':
      // Vertical swaying bamboo stalks: bamboo climbers dominate, flyers can glide treetops, heavy/non-climbers slide down!
      if (spec.canClimbBamboo) return 'master';
      if (spec.canGlide) return 'adapt';
      return 'blocked';
    case 'burrow_warren':
      // Open to ALL! Tiny burrowers zip through, medium/slide animals duck & slide, giants scrape the ceiling!
      if (spec.canBurrow) return 'master';
      if (spec.bodyHeight <= 1.15 || spec.slideMaster) return 'adapt';
      return 'struggle';
    case 'boulder_smash':
      // Open to ALL! Heavyweights smash straight through, high jumpers/flyers vault over, light ground runners stumble crates!
      if (spec.canSmash) return 'master';
      if (spec.canGlide || spec.canDoubleJump || spec.jumpPower >= 12) return 'adapt';
      return 'struggle';
    case 'sky_thermal':
      // Open to ALL! Flyers & double-jumpers rule the sky islands, nimble sprinters use jump-pads, heavyweights drop low!
      if (spec.canGlide || spec.canDoubleJump) return 'master';
      if (spec.weight <= 1.15) return 'adapt';
      return 'struggle';
    case 'glacier_slide':
      // Open to ALL! Ice/drift pros carve at max speed, light pawed drift fast, heavy/webbed skate & wobble (unless belly-sliding!)
      if (spec.canIceSlide || spec.slideMaster) return 'master';
      if (spec.carveTurbo || spec.weight <= 0.9) return 'adapt';
      return 'struggle';
    case 'mud_geyser':
      // Open to ALL! Mud lovers surge + full stamina, jumpers/flyers hop across pink whoopee cushions, clean-freaks squelch!
      if (spec.lovesMud || spec.id === 'frog') return 'master';
      if (spec.canGlide || spec.canDoubleJump || spec.jumpPower >= 11.5) return 'adapt';
      return 'struggle';
    case 'alpine_ridge':
      // Open to ALL! Mountain climbers charge uphill effortlessly, agile jumpers climb well, short-legged/heavy sweat uphill then rocket downhill!
      if (spec.uphillImmune) return 'master';
      if (spec.canGlide || spec.canDoubleJump || spec.jumpPower >= 11.5) return 'adapt';
      return 'struggle';
  }
}

export function canAnimalPassShortcut(spec: AnimalSpec, kind: EcoShortcutKind): boolean {
  return getAnimalShortcutAffinity(spec, kind) !== 'blocked';
}

export interface TerrainAdaptStat {
  key: 'water' | 'air' | 'burrow' | 'mud' | 'ice' | 'climb';
  icon: string;
  label: string;
  effect: string;
  score: number; // 1..5
  grade: 'S' | 'A' | 'B' | 'C';
}

/**
 * Computes 6 strictly orthogonal ecological terrain adaptation stats (1..5 + S/A/B/C grade)
 * with ZERO overlap against base stats (`速`平路极速 / `耐`续航 / `力`撞击破障 / `敏`转向加速):
 * - 🌊 水路: river & ford swimming speed / stamina recovery
 * - 💨 空中: thermal updrafts, jump ramps & aerial glide/double-jump lift
 * - 🕳️ 钻洞: low burrow & hedge tunnel clearance speed
 * - 🟤 泥沼: mud puddle & volcanic mud-spa grip/boost
 * - 🧊 冰面: icy glacier & snow traction / ice-slide speed
 * - ⛰️ 攀爬: vertical bamboo canopy & steep uphill climb retention
 */
export function getAnimalTerrainRatings(spec: AnimalSpec): TerrainAdaptStat[] {
  const toGrade = (s: number): 'S' | 'A' | 'B' | 'C' => (s >= 5 ? 'S' : s === 4 ? 'A' : s === 3 ? 'B' : 'C');

  const waterScore = spec.lovesWater ? 5 : spec.canGlide ? 3 : 1;
  const airScore = spec.canGlide || spec.canDoubleJump ? 5 : spec.jumpPower >= 11.2 ? 4 : 2;
  const burrowScore = spec.canBurrow ? 5 : spec.bodyHeight <= 1.08 || spec.slideMaster ? 4 : 2;
  const mudScore = spec.lovesMud || spec.id === 'frog' ? 5 : spec.canGlide || spec.canDoubleJump ? 3 : 1;
  const iceScore = spec.canIceSlide || spec.slideMaster ? 5 : spec.carveTurbo ? 4 : 2;
  const climbScore = spec.canClimbBamboo || spec.uphillImmune ? 5 : spec.jumpPower >= 11.5 ? 3 : 2;

  return [
    { key: 'water', icon: '🌊', label: '水路', effect: '河道/浅滩涉水提速与回气', score: waterScore, grade: toGrade(waterScore) },
    { key: 'air', icon: '💨', label: '空中', effect: '跳台/风洞滞空滑翔与二段跳', score: airScore, grade: toGrade(airScore) },
    { key: 'burrow', icon: '🕳️', label: '钻洞', effect: '矮树篱与兔洞密道通行速度', score: burrowScore, grade: toGrade(burrowScore) },
    { key: 'mud', icon: '🟤', label: '泥沼', effect: '泥潭/温泉泥沼防黏脚或加速', score: mudScore, grade: toGrade(mudScore) },
    { key: 'ice', icon: '🧊', label: '冰面', effect: '冰川与雪道防打滑与冰滑速度', score: iceScore, grade: toGrade(iceScore) },
    { key: 'climb', icon: '⛰️', label: '攀爬', effect: '垂直竹林攀爬与陡坡不掉速', score: climbScore, grade: toGrade(climbScore) },
  ];
}

export const ANIMAL_SPECS: AnimalSpec[] = [
  {
    id: 'goose',
    name: '侦探大鹅',
    emoji: '🦢',
    category: 'air_water',
    gait: 'waddle',
    tagline: '低空滑翔专家 · 飞越泥潭还爱冲水渠',
    passiveName: '扑棱滑翔翼',
    passiveDesc: '跳起按住空格展开双翅低空滑翔，飞进风洞高台！涉水渠自动提速回气！',
    skillName: '霸道大鹅三连暴走嘎',
    skillEmoji: '🪽',
    skillDesc: '狂飙 2.8 秒连爆 3 道超大声波震晕周围对手，直接撞碎木箱还能顺嘴抢走对手道具或赃物！',
    skillCooldown: 5.4,
    dotColor: '#f07832',
    cardAccent: '#f5a962',
    shortcutBadges: ['🌊 跳崖深水', '💨 断桥滑翔'],
    topSpeed: 19.72,
    accel: 19.8,
    turnRate: 2.12,
    weight: 1.05,
    bodyRadius: 0.66,
    bodyHeight: 1.3,
    jumpPower: 10.6,
    maxStamina: 136,
    staminaDrain: 19.5,
    staminaRegen: 24,
    canGlide: true,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: true,
    canBurrow: false,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 3, stamina: 4, power: 3, agility: 4 },
  },
  {
    id: 'corgi',
    name: '短腿柯基',
    emoji: '🐶',
    category: 'agile',
    gait: 'quadruped',
    tagline: '短跑电臀王 · 极速钻树篱矮洞',
    passiveName: '涡轮小短腿',
    passiveDesc: '极速高达 20.7 且起步爆发强，矮身直接钻过树篱洞捷径！记得边冲刺边吃苹果续航！',
    skillName: '电臀魅惑乱方向',
    skillEmoji: '🍑',
    skillDesc: '瞬间回满体力狂飙 2.7 秒！发散魅惑光环让 8 米内对手犯花痴方向盘左右乱扭，沿途连撒爱心陷阱！',
    skillCooldown: 5.2,
    dotColor: '#d98a47',
    cardAccent: '#f3b778',
    shortcutBadges: ['🕳️ 地下兔洞', '🧊 冰川滑道'],
    topSpeed: 20.69,
    accel: 24.4,
    turnRate: 2.28,
    weight: 0.9,
    bodyRadius: 0.62,
    bodyHeight: 0.92,
    jumpPower: 9.2,
    maxStamina: 106,
    staminaDrain: 23.5,
    staminaRegen: 23,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: false,
    canBurrow: true,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: true,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 5, stamina: 2, power: 2, agility: 4 },
  },
  {
    id: 'bunny',
    name: '奶油垂耳兔',
    emoji: '🐰',
    category: 'agile',
    gait: 'hop',
    tagline: '空中二段跳 · 树篱钻洞+夺空环特技王',
    passiveName: '兔子二段蹬空',
    passiveDesc: '自由空中二段跳轻松飞进空中加速环，娇小身材还能直接钻树篱捷径！',
    skillName: '月宫三连跳萝卜雨',
    skillEmoji: '🥕',
    skillDesc: '进入 3.0 秒低重力月宫三连跳！每次腾空自动齐射追踪萝卜导弹，落地引爆 6.5 米地震冲击波！',
    skillCooldown: 5.4,
    dotColor: '#e69ea8',
    cardAccent: '#f7c5cc',
    shortcutBadges: ['🕳️ 地下兔洞', '💨 断桥飞翔'],
    topSpeed: 19.76,
    accel: 21.6,
    turnRate: 2.24,
    weight: 0.82,
    bodyRadius: 0.58,
    bodyHeight: 0.98,
    jumpPower: 12.6,
    maxStamina: 128,
    staminaDrain: 20.5,
    staminaRegen: 23,
    canGlide: false,
    canDoubleJump: true,
    lovesMud: false,
    woolArmor: false,
    lovesWater: false,
    canBurrow: true,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 4, stamina: 3, power: 2, agility: 5 },
  },
  {
    id: 'pig',
    name: '圆滚滚小猪',
    emoji: '🐷',
    category: 'power',
    gait: 'quadruped',
    tagline: '破墙撞木箱 · 泥潭越跑越快',
    passiveName: '泥巴SPA & 破墙怪力',
    passiveDesc: '直撞捷径木箱路障瞬间粉碎并爆冲！踩进泥潭不但不减速反而加速+狂回体力！',
    skillName: '磁吸肉弹保龄球',
    skillEmoji: '🎳',
    skillDesc: '变身巨型磁吸粉球狂飙 3.2 秒自动追撞对手，每撞飞 1 人续时 0.8s，结束引爆大地震！',
    skillCooldown: 5.1,
    dotColor: '#e592a2',
    cardAccent: '#f7b2be',
    shortcutBadges: ['🪨 巨石破墙', '🟤 温泉泥沼'],
    topSpeed: 18.96,
    accel: 18.2,
    turnRate: 1.92,
    weight: 1.95,
    bodyRadius: 0.84,
    bodyHeight: 1.15,
    jumpPower: 8.4,
    maxStamina: 148,
    staminaDrain: 18.5,
    staminaRegen: 24,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: true,
    woolArmor: false,
    lovesWater: false,
    canBurrow: false,
    canSmash: true,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 3, stamina: 4, power: 5, agility: 2 },
  },
  {
    id: 'sheep',
    name: '棉花糖小羊',
    emoji: '🐑',
    category: 'power',
    gait: 'quadruped',
    tagline: '超长耐力永动机 · 爬坡无视减速',
    passiveName: '高山永动机',
    passiveDesc: '体力上限高达 215、冲刺几乎不累，上陡坡完全不掉速！厚羊毛让眩晕减半！',
    skillName: '弹弹棉花糖金钟罩',
    skillEmoji: '☁️',
    skillDesc: '展开 3.8 秒无敌反伤大毛球！反弹一切道具与撞击，对手一碰就被弹飞并触发你的弹球涡轮加速！',
    skillCooldown: 5.5,
    dotColor: '#6fa4be',
    cardAccent: '#a8d3e8',
    shortcutBadges: ['⛰️ 峭壁陡坡', '🧊 冰川滑道'],
    topSpeed: 19.39,
    accel: 17.0,
    turnRate: 1.94,
    weight: 1.35,
    bodyRadius: 0.78,
    bodyHeight: 1.14,
    jumpPower: 9.8,
    maxStamina: 215,
    staminaDrain: 11.5,
    staminaRegen: 38,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: true,
    lovesWater: false,
    canBurrow: false,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: true,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: true,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 3, stamina: 5, power: 4, agility: 3 },
  },
  {
    id: 'cat',
    name: '忍者橘猫',
    emoji: '🐱',
    category: 'agile',
    gait: 'quadruped',
    tagline: '香蕉皮免疫 · 影闪瞬步+超强弯道',
    passiveName: '九命猫爪步',
    passiveDesc: '踩香蕉皮自动后空翻稳落零打滑！压弯出弯自动触发涡轮加速，身轻高跳还能钻矮洞！',
    skillName: '忍术·瞬身替身木桩',
    skillEmoji: '⚡',
    skillDesc: '无视地形障碍瞬间向前闪现 21.5 米斩晕沿途对手并冲刺 2.45 秒，原地留下巨型忍者木桩绊倒追兵！',
    skillCooldown: 5.1,
    dotColor: '#ee8f3d',
    cardAccent: '#f9bc7a',
    shortcutBadges: ['🎋 竹林飞檐', '🕳️ 地下兔洞', '🍌 香蕉免疫'],
    topSpeed: 20.72,
    accel: 25.2,
    turnRate: 2.42,
    weight: 0.78,
    bodyRadius: 0.58,
    bodyHeight: 0.94,
    jumpPower: 12.8,
    maxStamina: 114,
    staminaDrain: 22.0,
    staminaRegen: 25,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: false,
    canBurrow: true,
    canSmash: false,
    canClimbBamboo: true,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: true,
    uphillImmune: false,
    bananaImmune: true,
    draftMult: 1.0,
    bars: { speed: 5, stamina: 2, power: 2, agility: 5 },
  },
  {
    id: 'duck',
    name: '冲浪小黄鸭',
    emoji: '🦆',
    category: 'air_water',
    gait: 'waddle',
    tagline: '召唤暴雨改写天气 · 水路狂飙冲浪王',
    passiveName: '泳圈水路之王',
    passiveDesc: '踩进水渠捷径直接狂飙提速并快速回气！跳起长按空格同样可低空滑翔！',
    skillName: '全图暴雨洪水',
    skillEmoji: '🌧️',
    skillDesc: '召唤 3.7 秒全图暴雨让赛道积水！自己与水路动物全速冲浪回气，非水路对手打滑减速！',
    skillCooldown: 5.8,
    dotColor: '#f2c12e',
    cardAccent: '#fbe07b',
    shortcutBadges: ['🌊 跳崖深水', '💨 断桥滑翔'],
    topSpeed: 19.14,
    accel: 20.2,
    turnRate: 2.12,
    weight: 0.94,
    bodyRadius: 0.65,
    bodyHeight: 1.08,
    jumpPower: 10.4,
    maxStamina: 138,
    staminaDrain: 19.8,
    staminaRegen: 24,
    canGlide: true,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: true,
    canBurrow: false,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 3, stamina: 4, power: 2, agility: 4 },
  },
  {
    id: 'fox',
    name: '狡猾赤狐',
    emoji: '🦊',
    category: 'agile',
    gait: 'quadruped',
    tagline: '2.2倍尾流反超 · 顺手偷道具专家',
    passiveName: '赤狐尾流猎手',
    passiveDesc: '躲在对手身后吸尾流提速是别人的 2.2 倍！过弯出弯自带涡轮，丝滑钻过树篱洞！',
    skillName: '狐仙乾坤大挪移',
    skillEmoji: '🦊',
    skillDesc: '锁住前方 34 米内对手瞬间「互换位置」并狂飙 2.3 秒！若自己已是第 1 名则变出神秘道具疾风冲刺！',
    skillCooldown: 5.6,
    dotColor: '#dd612e',
    cardAccent: '#f2956b',
    shortcutBadges: ['🎋 竹林飞檐', '🕳️ 地下兔洞', '🌀 2.2倍尾流'],
    topSpeed: 20.34,
    accel: 22.4,
    turnRate: 2.34,
    weight: 0.88,
    bodyRadius: 0.64,
    bodyHeight: 0.98,
    jumpPower: 11.0,
    maxStamina: 116,
    staminaDrain: 22.0,
    staminaRegen: 23,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: false,
    canBurrow: true,
    canSmash: false,
    canClimbBamboo: true,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: true,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 2.2,
    bars: { speed: 5, stamina: 3, power: 2, agility: 5 },
  },
  {
    id: 'panda',
    name: '功夫熊猫',
    emoji: '🐼',
    category: 'power',
    gait: 'quadruped',
    tagline: '太极重装坦克 · 破墙泥潭爬坡三全能',
    passiveName: '太极滚滚神功',
    passiveDesc: '2.15 吨超重体型！撞碎木箱、踩泥潭、爬大陡坡全部提速不掉速，对撞把对手弹飞！',
    skillName: '太极吸速归零场',
    skillEmoji: '☯️',
    skillDesc: '展开 3.4 秒 10 米太极八卦场：强行把周围比自己快的对手多余速度吸到自己身上，实现速度反超！',
    skillCooldown: 5.2,
    dotColor: '#3a424d',
    cardAccent: '#8fa3b0',
    shortcutBadges: ['🎋 竹林飞檐', '🪨 巨石破墙', '🟤 温泉泥沼'],
    topSpeed: 18.98,
    accel: 17.6,
    turnRate: 1.88,
    weight: 2.15,
    bodyRadius: 0.88,
    bodyHeight: 1.18,
    jumpPower: 9.0,
    maxStamina: 162,
    staminaDrain: 17.0,
    staminaRegen: 26,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: true,
    woolArmor: false,
    lovesWater: false,
    canBurrow: false,
    canSmash: true,
    canClimbBamboo: true,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: true,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 3, stamina: 4, power: 5, agility: 2 },
  },
  {
    id: 'penguin',
    name: '极地企鹅',
    emoji: '🐧',
    category: 'air_water',
    gait: 'penguin',
    tagline: '冰面肚皮大师 · 滑铲超远钻洞+水路狂飙',
    passiveName: '极地肚皮滑行',
    passiveDesc: '肚皮滑铲 [F/I] 摩擦阻力仅别人 30%，能超长距离丝滑穿过矮洞捷径！踩水渠飙速！',
    skillName: '冰封万里极速滑道',
    skillEmoji: '🧊',
    skillDesc: '化身极速冰鱼雷在赛道连续铺设 6 块宽体滑冰跑道！冰系动物踩上极速狂飙，追兵踩上原地打转滑飞！',
    skillCooldown: 5.2,
    dotColor: '#2d6fa8',
    cardAccent: '#7bbce8',
    shortcutBadges: ['🌊 跳崖深水', '🧊 冰川滑道'],
    topSpeed: 19.25,
    accel: 18.8,
    turnRate: 2.02,
    weight: 1.12,
    bodyRadius: 0.64,
    bodyHeight: 1.1,
    jumpPower: 9.4,
    maxStamina: 136,
    staminaDrain: 19.5,
    staminaRegen: 24,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: true,
    canBurrow: false,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: true,
    slideMaster: true,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 4, stamina: 4, power: 3, agility: 4 },
  },
  {
    id: 'frog',
    name: '弹簧跳跳蛙',
    emoji: '🐸',
    category: 'air_water',
    gait: 'hop',
    tagline: '全游最高 15 米巨跳 · 长舌弹弓拉人反超',
    passiveName: '超级弹簧后腿',
    passiveDesc: '全游最高跳跃力 + 空中二段跳！轻松一跃钻过空中加速环、跨过拖拉机，水渠还能加速！',
    skillName: '28米长舌互换弹弓',
    skillEmoji: '👅',
    skillDesc: '甩出可视粉色长舌死锁前方 28 米内对手，将其硬生生向后扯退 10 米同时把自己凌空弹射反超！',
    skillCooldown: 5.1,
    dotColor: '#4fa84b',
    cardAccent: '#93dd84',
    shortcutBadges: ['🌊 跳崖深水', '💨 断桥飞翔', '🟤 温泉泥沼'],
    topSpeed: 19.02,
    accel: 21.4,
    turnRate: 2.18,
    weight: 0.8,
    bodyRadius: 0.56,
    bodyHeight: 0.88,
    jumpPower: 15.2,
    maxStamina: 118,
    staminaDrain: 21,
    staminaRegen: 23,
    canGlide: false,
    canDoubleJump: true,
    lovesMud: true,
    woolArmor: false,
    lovesWater: true,
    canBurrow: false,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 3, stamina: 3, power: 2, agility: 5 },
  },
  {
    id: 'hamster',
    name: '闪电仓鼠',
    emoji: '🐹',
    category: 'agile',
    gait: 'quadruped',
    tagline: '全游最快起步 · 无敌黄金仓鼠球',
    passiveName: '跑轮永动 & 迷你体型',
    passiveDesc: '起步加速度全游第一（25.6！）且耐力优秀！超迷你体型丝滑钻树篱洞、爬坡不减速！',
    skillName: '量子吸果仓鼠球连击',
    skillEmoji: '🔮',
    skillDesc: '钻进无敌黄金仓鼠球狂吸 14 米内苹果！每吸入 1 颗苹果自动再加速 +2.4 并延长无敌球时间 +0.38 秒！',
    skillCooldown: 6.6,
    dotColor: '#e2a357',
    cardAccent: '#f7d094',
    shortcutBadges: ['🕳️ 地下兔洞', '⛰️ 峭壁陡坡'],
    topSpeed: 18.3,
    accel: 25.6,
    turnRate: 2.44,
    weight: 0.68,
    bodyRadius: 0.48,
    bodyHeight: 0.78,
    jumpPower: 9.8,
    maxStamina: 152,
    staminaDrain: 16.5,
    staminaRegen: 28,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: false,
    canBurrow: true,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: true,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 3, stamina: 4, power: 1, agility: 5 },
  },
  {
    id: 'shiba',
    name: '秋名柴犬',
    emoji: '🐕',
    category: 'agile',
    gait: 'quadruped',
    tagline: '弯道压弯之王 · 甩尾爆喷氮气',
    passiveName: '秋名山弯道之王',
    passiveDesc: '高速压弯切线 [F/I+方向] 极速蓄满弯道能量，回正瞬间喷出猛烈氮气！爬坡不减速！',
    skillName: '秋名山排水渠飘移',
    skillEmoji: '🔥',
    skillDesc: '进入 2.9 秒轨道抓地飘移态：过弯转向 1.9 倍零掉速、转弯越急提速越猛，出弯引爆尾焰轰飞对手！',
    skillCooldown: 5.8,
    dotColor: '#d9813b',
    cardAccent: '#f2b174',
    shortcutBadges: ['⛰️ 峭壁陡坡', '🧊 冰川滑道', '⚡ 压弯氮气'],
    topSpeed: 20.68,
    accel: 21.6,
    turnRate: 2.38,
    weight: 1.08,
    bodyRadius: 0.68,
    bodyHeight: 1.02,
    jumpPower: 10.0,
    maxStamina: 128,
    staminaDrain: 20.5,
    staminaRegen: 24,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: false,
    canBurrow: false,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: true,
    slideMaster: false,
    carveTurbo: true,
    uphillImmune: true,
    bananaImmune: false,
    draftMult: 1.25,
    bars: { speed: 5, stamina: 4, power: 3, agility: 5 },
  },
  {
    id: 'owl',
    name: '博士猫头鹰',
    emoji: '🦉',
    category: 'air_water',
    gait: 'owl',
    tagline: '二段跳+滑翔制空霸主 · 召唤顺风龙卷',
    passiveName: '高空滑翔霸主',
    passiveDesc: '全游唯一同时拥有二段跳 + 滑翔翼！踩上升风洞直冲云霄连穿空中加速环俯视全场！',
    skillName: '高空巡航双飓风制空',
    skillEmoji: '🌪️',
    skillDesc: '升空 3.2 米无视所有地面障碍/泥潭/摆臂极速巡航 3.4 秒，同时向下齐发两道羽毛龙卷风清场！',
    skillCooldown: 5.5,
    dotColor: '#7e634b',
    cardAccent: '#bfa284',
    shortcutBadges: ['💨 断桥飞翔霸主', '💍 双跳+滑翔制空'],
    topSpeed: 19.54,
    accel: 20.0,
    turnRate: 2.16,
    weight: 0.92,
    bodyRadius: 0.64,
    bodyHeight: 1.08,
    jumpPower: 12.2,
    maxStamina: 140,
    staminaDrain: 19.0,
    staminaRegen: 25,
    canGlide: true,
    canDoubleJump: true,
    lovesMud: false,
    woolArmor: false,
    lovesWater: false,
    canBurrow: false,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 4, stamina: 4, power: 2, agility: 5 },
  },
  {
    id: 'bull',
    name: '斗牛狂暴大牛',
    emoji: '🐂',
    category: 'power',
    gait: 'quadruped',
    tagline: '全游最高极速与体重 · 蛮牛破墙挑飞对手',
    passiveName: '重装直线战车',
    passiveDesc: '极速高达 21.3、体重 2.5 吨！直撞木箱捷径瞬间轰碎并爆发加速！注意起步慢弯大提前切线！',
    skillName: '绝对直线霸体冲锋',
    skillEmoji: '🐂',
    skillDesc: '3.4 秒彻底无视泥潭/草地/斜坡与一切控场减速，极速猛冲挑飞木箱与对手！但期间转向大幅锁死！',
    skillCooldown: 5.7,
    dotColor: '#b3382c',
    cardAccent: '#e26c60',
    shortcutBadges: ['🪨 巨石破墙', '⛰️ 峭壁陡坡'],
    topSpeed: 21.26,
    accel: 14.6,
    turnRate: 1.66,
    weight: 2.5,
    bodyRadius: 0.92,
    bodyHeight: 1.24,
    jumpPower: 8.2,
    maxStamina: 146,
    staminaDrain: 21.5,
    staminaRegen: 20,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: false,
    canBurrow: false,
    canSmash: true,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: true,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 5, stamina: 4, power: 5, agility: 1 },
  },
  // ==================== 10 BRAND-NEW BALANCED STORYBOOK RACERS (TOTAL 25!) ====================
  {
    id: 'capybara',
    name: '佛系卡皮巴拉',
    emoji: '🍊',
    category: 'air_water',
    gait: 'quadruped',
    tagline: '水泥双栖耐力王 · 12米禁武佛系结界',
    passiveName: '橘子禅定体质',
    passiveDesc: '水路与泥沼皆大幅提速回气，超高耐力且被撞晕时长减半！平路爆发偏温和！',
    skillName: '佛系禁武和平结界',
    skillEmoji: '🍊',
    skillDesc: '展开 4.2 秒 12 米禅定领域！领域内对手全部佛系沉默：禁止拍打冲刺、禁用道具且大招冷却暂停！',
    skillCooldown: 5.6,
    dotColor: '#9c724e',
    cardAccent: '#cfa37a',
    shortcutBadges: ['🌊 跳崖深水', '🟤 温泉泥沼'],
    topSpeed: 18.56,
    accel: 17.6,
    turnRate: 2.0,
    weight: 1.55,
    bodyRadius: 0.78,
    bodyHeight: 1.06,
    jumpPower: 8.8,
    maxStamina: 195,
    staminaDrain: 15.5,
    staminaRegen: 26,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: true,
    woolArmor: true,
    lovesWater: true,
    canBurrow: false,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 3, stamina: 5, power: 3, agility: 3 },
  },
  {
    id: 'kangaroo',
    name: '拳击袋鼠',
    emoji: '🦘',
    category: 'agile',
    gait: 'hop',
    tagline: '二段跳反杀拳王 · 谁超车就吃上勾拳',
    passiveName: '弹簧铁拳后腿',
    passiveDesc: '自带空中二段跳轻松飞跃跳台与高空环，同时拥有不俗力量能硬碰硬！耐力偏中等！',
    skillName: '拳王反超自动KO',
    skillEmoji: '🥊',
    skillDesc: '开启 3.8 秒拳王金钟领域！任何对手靠近或试图超车都会触发自动上勾拳击飞，每次 KO 送道具+回气 40%！',
    skillCooldown: 5.4,
    dotColor: '#d69048',
    cardAccent: '#f0b878',
    shortcutBadges: ['💨 断桥飞翔', '⛰️ 峭壁陡坡'],
    topSpeed: 19.6,
    accel: 19.2,
    turnRate: 1.98,
    weight: 1.42,
    bodyRadius: 0.72,
    bodyHeight: 1.24,
    jumpPower: 13.0,
    maxStamina: 118,
    staminaDrain: 24,
    staminaRegen: 20,
    canGlide: false,
    canDoubleJump: true,
    lovesMud: false,
    woolArmor: false,
    lovesWater: false,
    canBurrow: false,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 4, stamina: 3, power: 4, agility: 3 },
  },
  {
    id: 'hedgehog',
    name: '音速刺猬',
    emoji: '🦔',
    category: 'agile',
    gait: 'quadruped',
    tagline: '极速钻洞冲锋 · 个人时间快进加速',
    passiveName: '超音速小跑鞋',
    passiveDesc: '极速高达 20.3、钻洞与压弯出弯涡轮拉满！但耐力偏短且身轻怕被重装顶飞！',
    skillName: '超音速时间膨胀',
    skillEmoji: '⏱️',
    skillDesc: '开启 3.2 秒个人时间快进！拍打连击永不掉层、边冲刺边 2.4 倍回气、滑铲冷却 3 倍速刷新！',
    skillCooldown: 5.6,
    dotColor: '#6d4d3a',
    cardAccent: '#b58b6f',
    shortcutBadges: ['🕳️ 地下兔洞', '🧊 冰川滑道'],
    topSpeed: 20.26,
    accel: 24.4,
    turnRate: 2.34,
    weight: 0.78,
    bodyRadius: 0.56,
    bodyHeight: 0.86,
    jumpPower: 9.8,
    maxStamina: 102,
    staminaDrain: 24.5,
    staminaRegen: 22,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: false,
    canBurrow: true,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: true,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 5, stamina: 2, power: 2, agility: 5 },
  },
  {
    id: 'alpaca',
    name: '吐口水羊驼',
    emoji: '🦙',
    category: 'power',
    gait: 'quadruped',
    tagline: '安第斯登山耐力王 · 跨全图制裁第 1 名',
    passiveName: '高原铁肺爬坡',
    passiveDesc: '陡坡与泥沼完全不掉速、耐力高达 192 冲刺持久，身体厚实抗撞！',
    skillName: '全图领跑精准制裁',
    skillEmoji: '💦',
    skillDesc: '锁定领跑者空降彩虹口水云并溅晕前方近敌，自身同步高原狂飙 3.0 秒回气 55%！',
    skillCooldown: 5.2,
    dotColor: '#d67e56',
    cardAccent: '#f2c799',
    shortcutBadges: ['⛰️ 峭壁陡坡', '🟤 温泉泥沼'],
    topSpeed: 19.86,
    accel: 19.6,
    turnRate: 2.04,
    weight: 1.62,
    bodyRadius: 0.78,
    bodyHeight: 1.38,
    jumpPower: 9.4,
    maxStamina: 192,
    staminaDrain: 15.5,
    staminaRegen: 27,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: true,
    woolArmor: false,
    lovesWater: false,
    canBurrow: false,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: true,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 4, stamina: 5, power: 4, agility: 2 },
  },
  {
    id: 'koala',
    name: '树袋考拉',
    emoji: '🐨',
    category: 'power',
    gait: 'quadruped',
    tagline: '竹林攀爬高手 · 26米空降骑背白嫖',
    passiveName: '尤加利抱树爪',
    passiveDesc: '轻松爬上竹林天梯捷径，厚绒毛让受击眩晕减半、耐力充沛！',
    skillName: '跨距寄生骑背吸血',
    skillEmoji: '🐨',
    skillDesc: '瞬间空降骑到前方 28 米对手背上白嫖 3.0 秒车速并抽干耐力，下背踩晕对手借力飞跃 10 米反超！',
    skillCooldown: 5.0,
    dotColor: '#7a8a99',
    cardAccent: '#b0bfcc',
    shortcutBadges: ['🎋 竹林天梯'],
    topSpeed: 19.67,
    accel: 18.2,
    turnRate: 2.04,
    weight: 1.5,
    bodyRadius: 0.74,
    bodyHeight: 1.08,
    jumpPower: 9.6,
    maxStamina: 174,
    staminaDrain: 16.5,
    staminaRegen: 25,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: true,
    lovesWater: false,
    canBurrow: false,
    canSmash: false,
    canClimbBamboo: true,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 3, stamina: 4, power: 4, agility: 3 },
  },
  {
    id: 'raccoon',
    name: '偷菜浣熊',
    emoji: '🦝',
    category: 'agile',
    gait: 'quadruped',
    tagline: '香蕉免疫怪盗 · 黑客全图掉包道具',
    passiveName: '侠盗轻功猫步',
    passiveDesc: '踩到香蕉皮直接空翻免疫并提速，擅长钻树篱兔洞与压弯加速！力量较低怕重撞！',
    skillName: '野餐篮道具黑客掉包',
    skillEmoji: '🎭',
    skillDesc: '黑入前方 38 米所有对手野餐篮换成香蕉皮、抢走顶级道具，并开启 2.4 秒怪盗潜行狂飙！',
    skillCooldown: 5.2,
    dotColor: '#6e7075',
    cardAccent: '#a8abb0',
    shortcutBadges: ['🕳️ 地下兔洞', '🧊 冰川滑道'],
    topSpeed: 19.5,
    accel: 22.9,
    turnRate: 2.37,
    weight: 0.86,
    bodyRadius: 0.6,
    bodyHeight: 0.94,
    jumpPower: 10.2,
    maxStamina: 125,
    staminaDrain: 20.5,
    staminaRegen: 24,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: false,
    canBurrow: true,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: true,
    uphillImmune: false,
    bananaImmune: true,
    draftMult: 1.0,
    bars: { speed: 4, stamina: 3, power: 2, agility: 5 },
  },
  {
    id: 'flamingo',
    name: '芭蕾火烈鸟',
    emoji: '🦩',
    category: 'air_water',
    gait: 'waddle',
    tagline: '水空双栖舞者 · 改写全场低重力节奏',
    passiveName: '优雅涉水滑翔翼',
    passiveDesc: '水路顺水疾驰 + 空中长按跳键低空滑翔，转向极其丝滑！身轻怕被重装顶飞！',
    skillName: '全赛道失重华尔兹',
    skillEmoji: '🩰',
    skillDesc: '将整个赛道的重力减半持续 3.7 秒！火烈鸟优雅滑翔飞跃捷径，不会滑翔的重装对手起跳全飘在半空！',
    skillCooldown: 6.3,
    dotColor: '#ec7c96',
    cardAccent: '#fab5c4',
    shortcutBadges: ['🌊 跳崖深水', '💨 断桥飞翔'],
    topSpeed: 19.4,
    accel: 20.2,
    turnRate: 2.26,
    weight: 0.88,
    bodyRadius: 0.6,
    bodyHeight: 1.32,
    jumpPower: 10.6,
    maxStamina: 122,
    staminaDrain: 21.0,
    staminaRegen: 23,
    canGlide: true,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: true,
    canBurrow: false,
    canSmash: false,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 4, stamina: 3, power: 2, agility: 5 },
  },
  {
    id: 'polarbear',
    name: '冰川北极熊',
    emoji: '🐻‍❄️',
    category: 'power',
    gait: 'quadruped',
    tagline: '冰水双霸巨坦 · 冻结对手体力条',
    passiveName: '极地破冰霸主',
    passiveDesc: '冰川高速不打滑、深水顺流疾游，2.18 吨巨力轻松撞碎木箱与顶飞对手！弯道偏沉！',
    skillName: '极寒永冬耐力冻结',
    skillEmoji: '❄️',
    skillDesc: '引爆 14 米极寒领域！范围内对手耐力冻成零且 3.2 秒无法恢复冲刺，北极熊免疫破冰狂奔 3.2 秒！',
    skillCooldown: 5.3,
    dotColor: '#569ec8',
    cardAccent: '#a4d6f2',
    shortcutBadges: ['🧊 冰川滑道', '🌊 跳崖深水'],
    topSpeed: 19.4,
    accel: 17.5,
    turnRate: 1.84,
    weight: 2.18,
    bodyRadius: 0.88,
    bodyHeight: 1.24,
    jumpPower: 8.4,
    maxStamina: 168,
    staminaDrain: 18.0,
    staminaRegen: 23,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: true,
    canBurrow: false,
    canSmash: true,
    canClimbBamboo: false,
    canIceSlide: true,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 3, stamina: 4, power: 5, agility: 2 },
  },
  {
    id: 'squirrel',
    name: '坚果松鼠',
    emoji: '🐿️',
    category: 'agile',
    gait: 'hop',
    tagline: '钻洞爬竹双绝 · 真假苹果心理博弈',
    passiveName: '森林飞毛腿',
    passiveDesc: '钻兔洞与爬竹林天梯双 S 专精、超高灵活度与远跳能力！全游最轻最怕硬撞！',
    skillName: '真假苹果心理局',
    skillEmoji: '🍎',
    skillDesc: '眼前刷出 3 颗真红苹果自己狂吃回气变巨兽，同时在身后洒下 4 颗外表一样的「爆裂假苹果」专坑贪吃追兵！',
    skillCooldown: 5.1,
    dotColor: '#c46432',
    cardAccent: '#eb9f6a',
    shortcutBadges: ['🕳️ 地下兔洞', '🎋 竹林天梯'],
    topSpeed: 19.72,
    accel: 23.4,
    turnRate: 2.42,
    weight: 0.68,
    bodyRadius: 0.54,
    bodyHeight: 0.86,
    jumpPower: 11.4,
    maxStamina: 102,
    staminaDrain: 23.5,
    staminaRegen: 23,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: false,
    woolArmor: false,
    lovesWater: false,
    canBurrow: true,
    canSmash: false,
    canClimbBamboo: true,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 4, stamina: 3, power: 1, agility: 5 },
  },
  {
    id: 'hippo',
    name: '河马坦克',
    emoji: '🦛',
    category: 'power',
    gait: 'quadruped',
    tagline: '水泥巨无霸 · 1.85倍巨兽堵路+震跳打断',
    passiveName: '重装水陆坦途',
    passiveDesc: '水路与泥沼全速横推、2.38 吨巨无霸轻碰就能把对手顶飞上天！转向笨重且跳跃最低！',
    skillName: '1.85倍巨兽堵路震跳',
    skillEmoji: '🦛',
    skillDesc: '3.4 秒原地膨胀成 1.85 倍巨无霸堵住半条赛道，节奏重踏让 10 米内对手被迫震跳腾空、打断全部冲刺滑铲！',
    skillCooldown: 5.3,
    dotColor: '#8d79a6',
    cardAccent: '#beaed4',
    shortcutBadges: ['🌊 跳崖深水', '🟤 温泉泥沼'],
    topSpeed: 19.1,
    accel: 17.2,
    turnRate: 1.78,
    weight: 2.38,
    bodyRadius: 0.92,
    bodyHeight: 1.2,
    jumpPower: 7.8,
    maxStamina: 172,
    staminaDrain: 18.0,
    staminaRegen: 23,
    canGlide: false,
    canDoubleJump: false,
    lovesMud: true,
    woolArmor: false,
    lovesWater: true,
    canBurrow: false,
    canSmash: true,
    canClimbBamboo: false,
    canIceSlide: false,
    slideMaster: false,
    carveTurbo: false,
    uphillImmune: false,
    bananaImmune: false,
    draftMult: 1.0,
    bars: { speed: 3, stamina: 4, power: 5, agility: 1 },
  },
];

export function getAnimalSpec(species: AnimalSpecies): AnimalSpec {
  return ANIMAL_SPECS.find((a) => a.id === species) ?? ANIMAL_SPECS[0];
}

export type LootKind = 'baguette' | 'sunhat' | 'toupee' | 'trophy';

export interface LootMeta {
  kind: LootKind;
  name: string;
  emoji: string;
  perk: string;
}

export const LOOT_METAS: Record<LootKind, LootMeta> = {
  baguette: { kind: 'baguette', name: '硬邦邦大法棍', emoji: '🥖', perk: '撞人一棍子把对手拍飞！' },
  sunhat: { kind: 'sunhat', name: '园丁老伯草帽', emoji: '👒', perk: '替你挡下一次蜜蜂/南瓜/香蕉皮！' },
  toupee: { kind: 'toupee', name: '明星油头假发', emoji: '💇', perk: '自带巨星光环速度 +1.3！' },
  trophy: { kind: 'trophy', name: '村长金奖杯', emoji: '🏆', perk: '叼着冲线解锁隐藏头版头条！' },
};

export type CosmeticHatId = 'none' | 'crown' | 'shades' | 'mushroom' | 'ribbon' | 'halo' | 'viking' | 'trophy_hat';

export interface CosmeticHatMeta {
  id: CosmeticHatId;
  name: string;
  emoji: string;
  unlockHint?: string;
}

export const COSMETIC_HATS: CosmeticHatMeta[] = [
  { id: 'none', name: '原版造型', emoji: '✨' },
  { id: 'crown', name: '黄金皇冠', emoji: '👑' },
  { id: 'shades', name: '墨镜大佬', emoji: '🕶️' },
  { id: 'mushroom', name: '红蘑菇帽', emoji: '🍄' },
  { id: 'ribbon', name: '蝴蝶结', emoji: '🎀' },
  { id: 'halo', name: '圣光天使环', emoji: '😇', unlockHint: '完赛 1 场解锁' },
  { id: 'viking', name: '维京牛角盔', emoji: '🪖', unlockHint: '撞飞 3 名对手解锁' },
  { id: 'trophy_hat', name: '冠军金杯冠', emoji: '🏆', unlockHint: '夺冠 1 次解锁' },
];

export type BoostTrailId = 'classic' | 'rainbow' | 'sakura' | 'lightning' | 'gold_star';

export interface BoostTrailMeta {
  id: BoostTrailId;
  name: string;
  emoji: string;
  colors: [number, number, number];
  unlockHint?: string;
}

export const BOOST_TRAILS: BoostTrailMeta[] = [
  { id: 'classic', name: '经典流光', emoji: '💨', colors: [0xfff6d4, 0xffd27a, 0xffe4a8] },
  { id: 'rainbow', name: '彩虹糖果', emoji: '🌈', colors: [0xff6b9d, 0xffe066, 0x4fd1ff], unlockHint: '完赛 1 场解锁' },
  { id: 'sakura', name: '樱吹雪', emoji: '🌸', colors: [0xffb7d5, 0xffe0ee, 0xf779a8], unlockHint: '吃满 12 颗苹果解锁' },
  { id: 'lightning', name: '紫电漂移', emoji: '⚡', colors: [0xc084fc, 0x7c3aed, 0x67e8f9], unlockHint: '漂移小喷 3 次解锁' },
  { id: 'gold_star', name: '冠军星河', emoji: '🌟', colors: [0xfde047, 0xf59e0b, 0xfffbeb], unlockHint: '夺冠 1 次解锁' },
];

export type EmoteId = 'laugh' | 'taunt' | 'crown' | 'panic' | 'fire' | 'clap';

export interface EmoteMeta {
  id: EmoteId;
  key: string;
  emoji: string;
  label: string;
  bubbleBg: string;
}

export const EMOTE_LIST: EmoteMeta[] = [
  { id: 'laugh', key: '1', emoji: '😂', label: '哈哈', bubbleBg: '#fef9c3' },
  { id: 'taunt', key: '2', emoji: '😤', label: '吃尾气', bubbleBg: '#ffedd5' },
  { id: 'crown', key: '3', emoji: '👑', label: '承让', bubbleBg: '#fef3c7' },
  { id: 'panic', key: '4', emoji: '😱', label: '救命', bubbleBg: '#fee2e2' },
  { id: 'fire', key: '5', emoji: '🔥', label: '冲鸭', bubbleBg: '#fce7f3' },
  { id: 'clap', key: '6', emoji: '👏', label: '666', bubbleBg: '#dcfce7' },
];

export interface RacerRig {
  species: AnimalSpecies;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  legs: THREE.Group[]; // [FL, FR, BL, BR] or [L, R] — cleanly parented inside bodyGroup!
  extras: THREE.Group[]; // wings / floppy ears / tail
  eyes: THREE.Group[]; // For periodic adorable blinking!
  tailPivot: THREE.Group | null; // For happy tail wagging!
  scarfPivot: THREE.Group | null; // For wind-fluttering scarf tails!
  lootMount: THREE.Group;
  cosmeticMount: THREE.Group;
  honkRing: THREE.Mesh;
  boostTrail: THREE.Group;
  bubbleShell: THREE.Mesh;
  woolShield: THREE.Mesh;
  hamsterBall: THREE.Mesh;
  surfWave: THREE.Group;
  feverCrown: THREE.Mesh;
  contactShadow: THREE.Mesh;
  baseBodyY: number;
  thoughtSprite: THREE.Sprite;
  setThought: (icon: string, bg?: string) => void;
}

// ==================== PROCEDURAL CACHED TEXTURES & SCULPT HELPERS ====================
let cachedWickerTex: THREE.CanvasTexture | null = null;
let cachedGinghamTex: THREE.CanvasTexture | null = null;
let cachedQuestionTex: THREE.CanvasTexture | null = null;
let cachedAoDiscTex: THREE.CanvasTexture | null = null;

function getSoftAoDiscTex(): THREE.CanvasTexture {
  if (cachedAoDiscTex) return cachedAoDiscTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  grad.addColorStop(0, 'rgba(18, 28, 42, 0.62)');
  grad.addColorStop(0.48, 'rgba(20, 30, 44, 0.34)');
  grad.addColorStop(0.82, 'rgba(20, 30, 44, 0.10)');
  grad.addColorStop(1, 'rgba(20, 30, 44, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  cachedAoDiscTex = tex;
  return tex;
}

function getWickerTexture(): THREE.CanvasTexture {
  if (cachedWickerTex) return cachedWickerTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#cfa063';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    for (let x = 0; x < 128; x += 16) {
      const alt = ((x + y) / 16) % 2 === 0;
      ctx.fillStyle = alt ? '#dfb477' : '#ba884b';
      ctx.fillRect(x + 1, y + 2, 14, 12);
      ctx.fillStyle = 'rgba(92, 58, 22, 0.25)';
      ctx.fillRect(x, y, 16, 2);
      ctx.fillRect(x, y, 2, 16);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedWickerTex = tex;
  return tex;
}

function getGinghamTexture(): THREE.CanvasTexture {
  if (cachedGinghamTex) return cachedGinghamTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff9f2';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(214, 78, 66, 0.45)';
  ctx.fillRect(0, 0, 64, 16);
  ctx.fillRect(0, 32, 64, 16);
  ctx.fillRect(0, 0, 16, 64);
  ctx.fillRect(32, 0, 16, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedGinghamTex = tex;
  return tex;
}

function getQuestionBadgeTexture(): THREE.CanvasTexture {
  if (cachedQuestionTex) return cachedQuestionTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f6cc52';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff9e6';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = '#b94430';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 64, 69);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedQuestionTex = tex;
  return tex;
}

const eyeDarkMat = glossMat(0x1c1817, 0.08);
const eyeShineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const eyeScleraMat = glossMat(0xfdfaf4, 0.25);
const cheekBlushMat = matteMat(0xf499a0, 0.92);

function addSparkleEye(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  radius = 0.036,
  withSclera = false,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const side = x >= 0 ? 1 : -1;

  if (withSclera) {
    const sc = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.38, 12, 10), eyeScleraMat);
    sc.scale.set(1.0, 1.08, 0.72);
    g.add(sc);
  }

  const iris = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), eyeDarkMat);
  iris.scale.set(0.95, 1.08, 0.85);
  iris.position.z = withSclera ? radius * 0.42 : 0;
  g.add(iris);

  // Crisp primary specular catchlight dot (gives instant Pixar/Animal-Crossing soul!)
  const glint1 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.36, 8, 8), eyeShineMat);
  glint1.position.set(-side * radius * 0.24, radius * 0.34, radius * (withSclera ? 1.15 : 0.76));
  // Tiny secondary bottom catchlight
  const glint2 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.18, 6, 6), eyeShineMat);
  glint2.position.set(side * radius * 0.26, -radius * 0.24, radius * (withSclera ? 1.12 : 0.75));
  g.add(glint1, glint2);

  parent.add(g);
  return g;
}


function addRosyCheek(parent: THREE.Object3D, x: number, y: number, z: number, rx = 0.055, ry = 0.034): void {
  const cheek = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cheekBlushMat);
  cheek.scale.set(rx, ry, 0.02);
  cheek.position.set(x, y, z);
  cheek.rotation.y = x > 0 ? 0.35 : -0.35;
  parent.add(cheek);
}

const thoughtTexCache = new Map<string, { tex: THREE.CanvasTexture; isWide: boolean }>();

function getCachedThoughtTexture(icon: string, bg: string): { tex: THREE.CanvasTexture; isWide: boolean } {
  const key = `${icon}|${bg}`;
  const hit = thoughtTexCache.get(key);
  if (hit) return hit;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 112;
  const ctx = c.getContext('2d')!;
  const drawRoundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  const isWide = /[\u4e00-\u9fa5]/.test(icon) || icon.length > 4;
  if (isWide) {
    drawRoundRect(8, 14, 240, 68, 34);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(28, 36, 44, 0.88)';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(116, 82);
    ctx.lineTo(140, 82);
    ctx.lineTo(128, 102);
    ctx.closePath();
    ctx.fillStyle = 'rgba(28, 36, 44, 0.88)';
    ctx.fill();

    ctx.fillStyle = '#1b242c';
    ctx.font = icon.length > 7 ? '900 24px "Microsoft YaHei", sans-serif' : '900 28px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, 128, 49);
  } else {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(128, 46, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(30, 38, 46, 0.25)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(120, 96, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#293038';
    ctx.font = '900 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, 128, 48);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const entry = { tex, isWide };
  if (thoughtTexCache.size > 96) {
    const firstKey = thoughtTexCache.keys().next().value;
    if (firstKey) {
      thoughtTexCache.get(firstKey)?.tex.dispose();
      thoughtTexCache.delete(firstKey);
    }
  }
  thoughtTexCache.set(key, entry);
  return entry;
}

function makeThoughtSprite(): { sprite: THREE.Sprite; setThought: (icon: string, bg?: string) => void } {
  const mat = new THREE.SpriteMaterial({ transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(0, 1.98, 0);
  sprite.scale.set(0.76, 0.76, 1);
  sprite.visible = false;

  let last = '';
  const setThought = (icon: string, bg = '#fbf9f3') => {
    if (!icon) {
      sprite.visible = false;
      last = '';
      return;
    }
    const key = `${icon}|${bg}`;
    sprite.visible = true;
    if (key === last) return;
    last = key;
    const { tex, isWide } = getCachedThoughtTexture(icon, bg);
    mat.map = tex;
    mat.needsUpdate = true;
    if (isWide) sprite.scale.set(2.25, 0.96, 1);
    else sprite.scale.set(1.22, 0.56, 1);
  };
  return { sprite, setThought };
}

// ==================== 5 BOUTIQUE TOYBOX SCULPTED ANIMALS ====================
export function createRacerAnimal(species: AnimalSpecies): RacerRig {
  const root = new THREE.Group();

  // Soft feathered radial ambient-occlusion contact shadow (grounds plush toy firmly onto cobblestones!)
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 1.62),
    new THREE.MeshBasicMaterial({ map: getSoftAoDiscTex(), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.032;
  root.add(shadow);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const headGroup = new THREE.Group();
  const legs: THREE.Group[] = [];
  const extras: THREE.Group[] = [];
  const eyes: THREE.Group[] = [];
  let tailPivot: THREE.Group | null = null;
  let scarfPivot: THREE.Group | null = null;
  let lootMountPos: [number, number, number] = [0, species === 'goose' ? 0.64 : 0.34, species === 'goose' ? 0.22 : 0.16];
  let cosmeticMountPos: [number, number, number] = [0, species === 'goose' ? 0.77 : 0.32, species === 'goose' ? 0.11 : 0.02];

  if (species === 'goose') {
    // 🦢 DETECTIVE GOOSE — Velvet-plush pear body, S-curved swan neck, layered feather wings, fluttering red scarf!
    bodyGroup.position.y = 0.48;
    const white = plushMat(0xfdfaf3, 0.76);
    const softCream = plushMat(0xf3ebda, 0.82);
    const orange = glossMat(0xf27a2c, 0.22);
    const hatMat = fabricMat(0x8a6443);
    const scarfMat = fabricMat(0xc94a36);
    const scarfStripe = fabricMat(0xf3d47a);
    const brass = metalMat(0xecc458);

    // Sculpted Webbed Orange Feet (hip-parented cleanly to bodyGroup!)
    [-0.14, 0.14].forEach((lx) => {
      const fg = new THREE.Group();
      fg.position.set(lx, -0.18, 0.02);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.19, 6, 10), orange);
      shin.position.y = -0.12;
      shin.castShadow = true;
      // 3 Sculpted Webbed Toes!
      const footBase = new THREE.Group();
      footBase.position.set(0, -0.27, 0.02);
      [-0.35, 0, 0.35].forEach((ang) => {
        const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.14, 5, 8), orange);
        toe.rotation.x = Math.PI / 2;
        toe.rotation.z = ang;
        toe.position.set(-Math.sin(ang) * 0.06, 0, Math.cos(ang) * 0.075);
        footBase.add(toe);
      });
      const web = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.05, 0.024, 6), orange);
      web.scale.set(1.1, 1, 1.3);
      web.position.set(0, -0.006, 0.08);
      footBase.add(web);
      fg.add(shin, footBase);
      bodyGroup.add(fg);
      legs.push(fg);
    });

    // Plump LatheGeometry Sculpted Goose Body (smooth pear breast -> upturned rump!)
    const bodyPts = [
      new THREE.Vector2(0.0, -0.52),
      new THREE.Vector2(0.14, -0.46),
      new THREE.Vector2(0.28, -0.3),
      new THREE.Vector2(0.35, -0.04),
      new THREE.Vector2(0.34, 0.24),
      new THREE.Vector2(0.24, 0.44),
      new THREE.Vector2(0.0, 0.52),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 24), white);
    torso.rotation.x = Math.PI / 2;
    torso.scale.set(0.95, 1.0, 0.86);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyGroup.add(torso);

    // Sculpted 3-Feather Perky Upturned Tail!
    [
      [0, 0.14, -0.5, 0, 0.22],
      [-0.09, 0.11, -0.48, 0.26, 0.18],
      [0.09, 0.11, -0.48, -0.26, 0.18],
    ].forEach(([tx, ty, tz, rz, r]) => {
      const f = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), softCream);
      f.scale.set(0.62, 0.35, 1.65);
      f.position.set(tx, ty, tz);
      f.rotation.set(0.45, rz, 0);
      f.castShadow = true;
      bodyGroup.add(f);
    });

    // Layered Contoured Wings with Feather Tips!
    [-1, 1].forEach((side) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.29, 0.06, 0.02);
      const mainW = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), white);
      mainW.scale.set(0.28, 0.68, 1.38);
      mainW.position.set(side * 0.04, -0.02, -0.08);
      mainW.castShadow = true;
      wg.add(mainW);
      // 3 overlapping feather tips along rear edge
      [-0.08, 0.0, 0.08].forEach((fy, idx) => {
        const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.18, 5, 8), softCream);
        tip.rotation.x = Math.PI / 2 - 0.12;
        tip.position.set(side * 0.05, fy - 0.03, -0.32 - idx * 0.03);
        wg.add(tip);
      });
      bodyGroup.add(wg);
      extras.push(wg);
    });

    // Cozy Knitted Crimson Scarf with 2 Animated Fluttering Tails + Brass Clasp!
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.05, 10, 22), scarfMat);
    scarfRing.rotation.x = Math.PI / 2 + 0.18;
    scarfRing.position.set(0, 0.24, 0.32);
    scarfRing.castShadow = true;
    const chestPin = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 12), brass);
    chestPin.rotation.x = Math.PI / 2;
    chestPin.position.set(0, 0.22, 0.47);
    bodyGroup.add(scarfRing, chestPin);

    scarfPivot = new THREE.Group();
    // Seated cleanly ABOVE the goose's plump back (`y = 0.32`) so scarf tails flutter freely with ZERO torso clipping!
    scarfPivot.position.set(0, 0.315, 0.24);
    const tailCurveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, 0.01, 0.02),
      new THREE.Vector3(-0.11, 0.045, -0.18),
      new THREE.Vector3(-0.15, 0.02, -0.42),
    ]);
    const scarfTailA = new THREE.Mesh(new THREE.TubeGeometry(tailCurveA, 14, 0.044, 8, false), scarfMat);
    scarfTailA.scale.set(1.2, 0.42, 1);
    const scarfStripeA = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.036, 0.045), scarfStripe);
    scarfStripeA.position.set(-0.14, 0.028, -0.35);
    const tailCurveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.05, 0.01, 0.02),
      new THREE.Vector3(0.12, 0.04, -0.15),
      new THREE.Vector3(0.15, 0.01, -0.34),
    ]);
    const scarfTailB = new THREE.Mesh(new THREE.TubeGeometry(tailCurveB, 12, 0.036, 8, false), scarfMat);
    scarfTailB.scale.set(1.2, 0.4, 1);
    scarfPivot.add(scarfTailA, scarfStripeA, scarfTailB);
    bodyGroup.add(scarfPivot);

    // Sculpted neck-base breast feather ruff for seamless silhouette flow!
    const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), white);
    ruff.scale.set(1.05, 0.72, 1.05);
    ruff.position.set(0, 0.16, 0.28);
    bodyGroup.add(ruff);

    // Graceful S-Curved Goose Neck (`TubeGeometry`) + Expressive Head!
    headGroup.position.set(0, 0.16, 0.28);
    bodyGroup.add(headGroup);

    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.0, -0.02),
      new THREE.Vector3(0, 0.18, 0.07),
      new THREE.Vector3(0, 0.38, 0.03),
      new THREE.Vector3(0, 0.54, 0.11),
    ]);
    const neckMesh = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 18, 0.105, 14, false), white);
    neckMesh.castShadow = true;
    neckMesh.receiveShadow = true;
    headGroup.add(neckMesh);

    // Sculpted Goose Head + Cute Cheek Puffs + Mischievous Expressive Brows!
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.165, 20, 16), white);
    cranium.scale.set(0.96, 0.94, 1.16);
    cranium.position.set(0, 0.56, 0.13);
    cranium.castShadow = true;
    cranium.receiveShadow = true;
    headGroup.add(cranium);

    eyes.push(addSparkleEye(headGroup, -0.105, 0.59, 0.24, 0.032));
    eyes.push(addSparkleEye(headGroup, 0.105, 0.59, 0.24, 0.032));
    addRosyCheek(headGroup, -0.115, 0.53, 0.24, 0.044, 0.028);
    addRosyCheek(headGroup, 0.115, 0.53, 0.24, 0.044, 0.028);
    // Cute confident slanted eyebrows!
    [-1, 1].forEach((side) => {
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.055, 4, 6), matteMat(0x523f31));
      brow.rotation.z = Math.PI / 2 - side * 0.24;
      brow.position.set(side * 0.092, 0.642, 0.24);
      headGroup.add(brow);
    });

    // Rounded Sculpted Two-Part Orange Duckbill (not a sharp spiky cone!)
    const upperBill = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.15, 8, 12), orange);
    upperBill.rotation.x = Math.PI / 2 + 0.06;
    upperBill.scale.set(1.18, 1.0, 0.58);
    upperBill.position.set(0, 0.555, 0.34);
    upperBill.castShadow = true;
    const lowerBill = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.12, 8, 10), orange);
    lowerBill.rotation.x = Math.PI / 2 - 0.12;
    lowerBill.scale.set(1.06, 1.0, 0.42);
    lowerBill.position.set(0, 0.515, 0.31);
    headGroup.add(upperBill, lowerBill);

    // Stylish Tilted Detective Fedora with Ribbon & Brass Pin!
    const hatG = new THREE.Group();
    hatG.position.set(0, 0.69, 0.11);
    hatG.rotation.set(-0.06, 0, -0.1);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.028, 22), hatMat);
    brim.castShadow = true;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 0.12, 18), hatMat);
    crown.position.y = 0.065;
    crown.castShadow = true;
    const crownTop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 8), hatMat);
    crownTop.scale.set(1, 0.3, 1);
    crownTop.position.y = 0.125;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.032, 18), scarfMat);
    band.position.y = 0.03;
    const badge = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), brass);
    badge.position.set(0.08, 0.04, 0.13);
    hatG.add(brim, crown, crownTop, band, badge);
    headGroup.add(hatG);
  } else if (species === 'corgi') {
    // 🐶 CORGI — Velvet plush caramel bread-loaf, fluffy white heart-shaped peach-butt, pink paw pads, bat ears!
    bodyGroup.position.y = 0.44;
    const fur = plushMat(0xe29244, 0.8);
    const darkFur = plushMat(0xc4732c, 0.84);
    const cream = plushMat(0xfffaf0, 0.82);
    const pinkPad = glossMat(0xf39ca8, 0.34);
    const bandanaMat = fabricMat(0xd14c3c);
    const gold = metalMat(0xf0c756);

    // 4 Chubby Stubby Corgi Legs with White Socks & Pink Paw Pads! (parented to bodyGroup!)
    const legOffsets: [number, number][] = [
      [-0.21, 0.3],
      [0.21, 0.3],
      [-0.22, -0.32],
      [0.22, -0.32],
    ];
    for (const [lx, lz] of legOffsets) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.18, lz);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.086, 0.12, 8, 12), fur);
      thigh.position.y = -0.05;
      thigh.castShadow = true;
      const sock = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.1, 8, 12), cream);
      sock.position.set(0, -0.15, 0.015);
      sock.castShadow = true;
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), pinkPad);
      pad.scale.set(1.1, 0.4, 1.1);
      pad.position.set(0, -0.24, -0.01);
      lg.add(thigh, sock, pad);
      bodyGroup.add(lg);
      legs.push(lg);
    }

    // Plump Rounded Bread-Loaf Body + Cream Fluffy Chest Ruff + Heart-Shaped Peach Butt!!
    const loaf = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.46, 0.94, 6, 0.22), fur);
    loaf.castShadow = true;
    loaf.receiveShadow = true;
    const saddle = new THREE.Mesh(SphereGeoSquash(0.32, 1.02, 0.48, 1.38), darkFur);
    saddle.position.set(0, 0.14, -0.02);
    const belly = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.24, 0.84, 4, 0.11), cream);
    belly.position.set(0, -0.12, 0.02);
    const chestFluff = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), cream);
    chestFluff.scale.set(1.04, 0.96, 0.82);
    chestFluff.position.set(0, 0.02, 0.42);

    // Iconic Adorable Fluffy Heart-Shaped Corgi Butt + Animated Wagging Bobtail!
    const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 12), cream);
    cheekL.position.set(-0.125, 0.01, -0.45);
    const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 12), cream);
    cheekR.position.set(0.125, 0.01, -0.45);
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.15, -0.5);
    const nub = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), woolMat(0xfefaf0));
    nub.position.set(0, 0.02, -0.07);
    nub.castShadow = true;
    tailPivot.add(nub);
    bodyGroup.add(loaf, saddle, belly, chestFluff, cheekL, cheekR, tailPivot);

    // Red Neckerchief Bandana + Gold Collar Tag
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.048, 10, 20), bandanaMat);
    collar.rotation.x = Math.PI / 2 + 0.35;
    collar.position.set(0, 0.14, 0.38);
    const scarfTri = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 4), bandanaMat);
    scarfTri.rotation.x = Math.PI - 0.18;
    scarfTri.rotation.y = Math.PI / 4;
    scarfTri.scale.set(1.1, 1, 0.35);
    scarfTri.position.set(0, 0.01, 0.56);
    const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 12), gold);
    tag.rotation.x = Math.PI / 2;
    tag.position.set(0, 0.04, 0.62);
    bodyGroup.add(collar, scarfTri, tag);

    // Expressive Sculpted Corgi Head + White Forehead Blaze + Smiling Tongue + Huge Rounded Ears!
    headGroup.position.set(0, 0.32, 0.43);
    bodyGroup.add(headGroup);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), fur);
    skull.scale.set(1.06, 0.96, 1.02);
    skull.castShadow = true;
    skull.receiveShadow = true;
    // White forehead blaze stripe between the eyes!
    const blaze = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.18, 6, 10), cream);
    blaze.position.set(0, 0.11, 0.24);
    blaze.rotation.x = -0.35;
    // Plump white cheek jowls & muzzle!
    [-0.12, 0.12].forEach((cx) => {
      const jowl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), cream);
      jowl.position.set(cx, -0.07, 0.21);
      headGroup.add(jowl);
    });
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 14), cream);
    snout.scale.set(1.12, 0.82, 1.24);
    snout.position.set(0, -0.05, 0.27);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), eyeDarkMat);
    nose.scale.set(1.18, 0.85, 0.9);
    nose.position.set(0, -0.01, 0.41);
    // Cute happy pink tongue peeking out!
    const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.05, 6, 8), glossMat(0xf47a8b, 0.32));
    tongue.rotation.x = 0.45;
    tongue.position.set(0, -0.11, 0.36);

    eyes.push(addSparkleEye(headGroup, -0.115, 0.06, 0.245, 0.038));
    eyes.push(addSparkleEye(headGroup, 0.115, 0.06, 0.245, 0.038));
    addRosyCheek(headGroup, -0.16, -0.01, 0.24, 0.054, 0.034);
    addRosyCheek(headGroup, 0.16, -0.01, 0.24, 0.054, 0.034);
    // Iconic adorable Shiba/Corgi cream dot eyebrows!
    [-0.1, 0.1].forEach((bx) => {
      const brow = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), cream);
      brow.scale.set(1.25, 0.72, 0.55);
      brow.position.set(bx, 0.145, 0.23);
      headGroup.add(brow);
    });

    // Oversized Sculpted Rounded-Tip Bat Ears with Soft Peach Inner Cups!
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.2, 0.19, -0.02);
      eg.rotation.z = -side * 0.32;
      const earOuter = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.19, 8, 12), fur);
      earOuter.scale.set(1.05, 1.0, 0.42);
      earOuter.position.y = 0.12;
      earOuter.castShadow = true;
      const earInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.13, 6, 10), pinkPad);
      earInner.scale.set(1.0, 1.0, 0.35);
      earInner.position.set(0, 0.11, 0.028);
      eg.add(earOuter, earInner);
      headGroup.add(eg);
      extras.push(eg);
    });

    headGroup.add(skull, blaze, snout, nose, tongue);
  } else if (species === 'bunny') {
    // 🐰 CREAM LOP BUNNY — Velvety plush pear body, sage knit vest + carrot backpack, cotton tail, lop ears!
    bodyGroup.position.y = 0.46;
    const cream = plushMat(0xfaeede, 0.82);
    const warmCream = plushMat(0xeddcc8, 0.84);
    const peach = plushMat(0xf2aab2, 0.82);
    const vestMat = fabricMat(0x6d9968);
    const carrotOrange = glossMat(0xee7b32, 0.28);

    // 4 Nimble Bunny Paws (big springy back feet, parented to bodyGroup!)
    const legOffsets: [number, number][] = [
      [-0.17, 0.25],
      [0.17, 0.25],
      [-0.22, -0.25],
      [0.22, -0.25],
    ];
    for (const [lx, lz] of legOffsets) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.18, lz);
      const isBack = lz < 0;
      const limb = new THREE.Mesh(
        new THREE.CapsuleGeometry(isBack ? 0.088 : 0.068, isBack ? 0.16 : 0.14, 8, 12),
        cream,
      );
      limb.position.y = -0.1;
      limb.castShadow = true;
      lg.add(limb);
      if (isBack) {
        const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.15, 6, 10), cream);
        foot.rotation.x = Math.PI / 2;
        foot.position.set(0, -0.22, 0.08);
        foot.castShadow = true;
        lg.add(foot);
      }
      bodyGroup.add(lg);
      legs.push(lg);
    }

    // Soft Sculpted Pear Bunny Body
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), cream);
    torso.scale.set(0.94, 0.9, 1.24);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyGroup.add(torso);

    // Cozy Sage-Green Knit Vest + Adorable Miniature Carrot Backpack on Back!
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.38, 20), vestMat);
    vest.rotation.x = Math.PI / 2;
    vest.scale.set(1.02, 1.0, 0.96);
    vest.position.set(0, 0.02, 0.08);
    vest.castShadow = true;
    const pack = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.24, 0.16, 4, 0.06), matteMat(0xcfa068));
    pack.position.set(0, 0.26, -0.06);
    pack.rotation.x = -0.25;
    pack.castShadow = true;
    const miniCar = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 10), carrotOrange);
    miniCar.rotation.set(0.3, 0, -0.35);
    miniCar.position.set(0.05, 0.36, -0.08);
    const miniLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), matteMat(0x619950));
    miniLeaf.position.set(0.09, 0.45, -0.05);
    bodyGroup.add(vest, pack, miniCar, miniLeaf);

    // Extra-Fluffy Felted-Wool Multi-Puff Cotton-Ball Bunny Tail (animated wiggle!)
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.05, -0.47);
    const tailWool = woolMat(0xffffff);
    [
      [0, 0, 0, 0.16],
      [-0.08, 0.04, -0.02, 0.11],
      [0.08, 0.04, -0.02, 0.11],
      [0, 0.08, -0.04, 0.11],
    ].forEach(([tx, ty, tz, r]) => {
      const pf = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), tailWool);
      pf.position.set(tx, ty, tz);
      pf.castShadow = true;
      tailPivot!.add(pf);
    });
    bodyGroup.add(tailPivot);

    // Expressive Sculpted Bunny Head + Chubby Cheeks + Cute Y-Smile + Gracefully Drooping Lop Ears!
    headGroup.position.set(0, 0.34, 0.33);
    bodyGroup.add(headGroup);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.265, 22, 18), cream);
    skull.scale.set(1.06, 0.98, 1.04);
    skull.castShadow = true;
    skull.receiveShadow = true;
    [-0.14, 0.14].forEach((cx) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), warmCream);
      puff.position.set(cx, -0.06, 0.17);
      headGroup.add(puff);
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), glossMat(0xeb8d99, 0.28));
    nose.scale.set(1.25, 0.82, 0.9);
    nose.position.set(0, -0.02, 0.27);
    eyes.push(addSparkleEye(headGroup, -0.11, 0.05, 0.23, 0.036));
    eyes.push(addSparkleEye(headGroup, 0.11, 0.05, 0.23, 0.036));
    addRosyCheek(headGroup, -0.16, -0.02, 0.22, 0.052, 0.034);
    addRosyCheek(headGroup, 0.16, -0.02, 0.22, 0.052, 0.034);

    // Gracefully Curved Soft Lop-Ears (with pink inner lining!)
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.16, 0.18, -0.02);
      const earCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.13, 0.08, -0.08),
        new THREE.Vector3(side * 0.22, -0.06, -0.18),
        new THREE.Vector3(side * 0.18, -0.22, -0.22),
      ]);
      const earMesh = new THREE.Mesh(new THREE.TubeGeometry(earCurve, 16, 0.068, 12, false), cream);
      earMesh.scale.set(1.05, 1.0, 0.62);
      earMesh.castShadow = true;
      const earTip = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), cream);
      earTip.scale.set(1.05, 1.15, 0.65);
      earTip.position.set(side * 0.18, -0.23, -0.14);
      const innerEar = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), peach);
      innerEar.scale.set(0.85, 1.6, 0.4);
      innerEar.position.set(side * 0.17, -0.12, -0.11);
      eg.add(earMesh, earTip, innerEar);
      headGroup.add(eg);
      extras.push(eg);
    });
    headGroup.add(skull, nose);
  } else if (species === 'pig') {
    // 🐷 PLUMP PIGLET — Velvet peach-pink round belly, denim farm overalls + brass buttons, corkscrew tail!
    bodyGroup.position.y = 0.48;
    const pink = plushMat(0xf5b1ba, 0.76);
    const snoutMat = glossMat(0xe98595, 0.22);
    const hoofMat = glossMat(0x4a3c3a, 0.24);
    const denimCloth = denimMat();
    const shirtWhite = fabricMat(0xfdfaf3);
    const brass = metalMat(0xf0c756);
    const strawMat = fabricMat(0xe2bc75);
    const ribbonMat = fabricMat(0xcf5240);

    const legOffsets: [number, number][] = [
      [-0.22, 0.28],
      [0.22, 0.28],
      [-0.22, -0.28],
      [0.22, -0.28],
    ];
    for (const [lx, lz] of legOffsets) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.18, lz);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.14, 8, 12), pink);
      leg.position.y = -0.09;
      leg.castShadow = true;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.075, 12), hoofMat);
      hoof.position.y = -0.22;
      lg.add(leg, hoof);
      bodyGroup.add(lg);
      legs.push(lg);
    }

    // Ultra-Round Plump Piglet Body
    const barrel = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 20), pink);
    barrel.scale.set(1.02, 0.95, 1.2);
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    bodyGroup.add(barrel);

    // Puffed White Farm T-Shirt Collar + Textured Denim Overalls + Mini Radish Peeking Out Back Pocket!!
    const shirtBand = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.075, 10, 22), shirtWhite);
    shirtBand.rotation.x = Math.PI / 2 + 0.12;
    shirtBand.position.set(0, 0.12, 0.26);
    const pants = new THREE.Mesh(
      new THREE.SphereGeometry(0.474, 24, 16, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
      denimCloth,
    );
    pants.scale.set(1.02, 0.95, 1.18);
    pants.position.y = 0.01;
    pants.castShadow = true;
    const strapL = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.048, 8, 22, Math.PI * 0.85), denimCloth);
    strapL.rotation.set(0.15, Math.PI / 2 - 0.24, 0.2);
    strapL.position.set(-0.14, 0.04, 0.02);
    const strapR = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.048, 8, 22, Math.PI * 0.85), denimCloth);
    strapR.rotation.set(0.15, Math.PI / 2 + 0.24, -0.2);
    strapR.position.set(0.14, 0.04, 0.02);
    const pocket = new THREE.Mesh(new RoundedBoxGeometry(0.25, 0.18, 0.05, 3, 0.02), denimCloth);
    pocket.position.set(0, -0.02, -0.53);
    // Cute baby red radish peeking out of Piglet's denim back pocket!
    const radishBulb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), glossMat(0xe04f5f, 0.25));
    radishBulb.position.set(0.04, 0.08, -0.53);
    const radishLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.1, 6), matteMat(0x5da14f));
    radishLeaf.position.set(0.05, 0.16, -0.53);
    radishLeaf.rotation.z = -0.3;
    [-0.14, 0.14].forEach((bx) => {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.026, 12), brass);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(bx, 0.18, 0.48);
      bodyGroup.add(btn);
    });
    bodyGroup.add(shirtBand, pants, strapL, strapR, pocket, radishBulb, radishLeaf);

    // Animated Wiggling Corkscrew Curly Piggy Tail (`TubeGeometry` helix!)
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.1, -0.53);
    const spiralPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const a = t * Math.PI * 3.2;
      spiralPts.push(new THREE.Vector3(Math.cos(a) * (0.055 - t * 0.015), Math.sin(a) * 0.055, -t * 0.15));
    }
    const curlTail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 20, 0.024, 8, false),
      snoutMat,
    );
    tailPivot.add(curlTail);
    bodyGroup.add(tailPivot);

    // Chubby Expressive Piglet Head + Glossy Snout + Straw Farmer Sunhat!
    headGroup.position.set(0, 0.22, 0.45);
    bodyGroup.add(headGroup);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3, 22, 18), pink);
    skull.scale.set(1.05, 0.96, 1.0);
    skull.castShadow = true;
    skull.receiveShadow = true;
    const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.06, 8, 16), snoutMat);
    snout.rotation.z = Math.PI / 2;
    snout.scale.set(0.86, 1.18, 0.9);
    snout.position.set(0, -0.03, 0.28);
    snout.castShadow = true;
    [-0.044, 0.044].forEach((nx) => {
      const n = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), hoofMat);
      n.scale.set(0.85, 1.3, 0.6);
      n.position.set(nx, -0.03, 0.365);
      headGroup.add(n);
    });
    eyes.push(addSparkleEye(headGroup, -0.125, 0.08, 0.25, 0.036));
    eyes.push(addSparkleEye(headGroup, 0.125, 0.08, 0.25, 0.036));
    addRosyCheek(headGroup, -0.18, -0.01, 0.23, 0.056, 0.036);
    addRosyCheek(headGroup, 0.18, -0.01, 0.23, 0.056, 0.036);

    // Cute Folded Floppy Pig Ears
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.22, 0.2, 0.04);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), snoutMat);
      ear.scale.set(0.92, 0.38, 1.25);
      ear.rotation.set(0.55, side * 0.25, -side * 0.48);
      ear.position.set(side * 0.04, 0.02, 0.05);
      ear.castShadow = true;
      eg.add(ear);
      headGroup.add(eg);
      extras.push(eg);
    });

    // Woven Straw Farmer Sunhat with Crimson Ribbon!
    const hatG = new THREE.Group();
    hatG.position.set(0, 0.26, -0.02);
    hatG.rotation.x = -0.1;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.33, 0.026, 22), strawMat);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), strawMat);
    dome.position.y = 0.01;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.022, 8, 20), ribbonMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = 0.035;
    hatG.add(brim, dome, rib);
    headGroup.add(hatG);
    headGroup.add(skull, snout);
  } else if (species === 'sheep') {
    // 🐑 MARSHMALLOW CLOUD SHEEP — 18 felted needle-wool puffs, soulful sclera eyes, sky-blue collar & gleaming brass cowbell!
    bodyGroup.position.y = 0.48;
    const wool = woolMat(0xfdfaf3);
    const woolWarm = woolMat(0xf2ead9);
    const dark = plushMat(0x363a42, 0.78);
    const collarMat = fabricMat(0x5b95b4);
    const brass = metalMat(0xf2ca56);

    const legOffsets: [number, number][] = [
      [-0.21, 0.28],
      [0.21, 0.28],
      [-0.21, -0.28],
      [0.21, -0.28],
    ];
    for (const [lx, lz] of legOffsets) {
      const lg = new THREE.Group();
      lg.position.set(lx, -0.18, lz);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.19, 8, 10), dark);
      leg.position.y = -0.12;
      leg.castShadow = true;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.055, 10), glossMat(0x25282e, 0.25));
      hoof.position.y = -0.24;
      lg.add(leg, hoof);
      bodyGroup.add(lg);
      legs.push(lg);
    }

    // Lush Sculpted 18-Puff Cloud Wool Body!
    const puffs: [number, number, number, number, boolean][] = [
      [0, 0.06, 0, 0.42, false],
      [-0.24, 0.06, 0.24, 0.26, false],
      [0.24, 0.06, 0.24, 0.26, false],
      [-0.26, 0.05, -0.02, 0.27, true],
      [0.26, 0.05, -0.02, 0.27, true],
      [-0.24, 0.05, -0.28, 0.27, false],
      [0.24, 0.05, -0.28, 0.27, false],
      [0, 0.14, -0.38, 0.25, true],
      [0, -0.02, -0.4, 0.21, false],
      [0, 0.26, 0.16, 0.24, false],
      [0, 0.28, -0.1, 0.26, true],
      [-0.17, 0.24, 0.02, 0.22, false],
      [0.17, 0.24, 0.02, 0.22, false],
      [-0.15, 0.22, -0.24, 0.22, false],
      [0.15, 0.22, -0.24, 0.22, false],
      [0, 0.02, 0.32, 0.25, true],
      [-0.14, -0.08, 0.16, 0.21, true],
      [0.14, -0.08, 0.16, 0.21, true],
    ];
    for (const [px, py, pz, r, warm] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), warm ? woolWarm : wool);
      m.position.set(px, py, pz);
      m.castShadow = true;
      m.receiveShadow = true;
      bodyGroup.add(m);
    }
    // Cute pom-pom wool tail (animated wiggle!)
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.08, -0.54);
    const tailPuff = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), wool);
    tailPuff.position.z = -0.04;
    tailPuff.castShadow = true;
    tailPivot.add(tailPuff);
    bodyGroup.add(tailPivot);

    // Sky-Blue Leather Collar + Sculpted Brass Swiss Cowbell!
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 20), collarMat);
    collar.rotation.x = Math.PI / 2 + 0.25;
    collar.position.set(0, 0.08, 0.37);
    const bellCup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.076, 0.11, 14), brass);
    bellCup.position.set(0, -0.06, 0.55);
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), brass);
    clapper.position.set(0, -0.125, 0.55);
    bodyGroup.add(collar, bellCup, clapper);

    // Expressive Charcoal Sheep Head + Curly Wool Bangs + Soulful Eyes!
    headGroup.position.set(0, 0.25, 0.46);
    bodyGroup.add(headGroup);

    const face = new THREE.Mesh(new THREE.SphereGeometry(0.235, 20, 16), dark);
    face.scale.set(0.96, 0.94, 1.14);
    face.castShadow = true;
    face.receiveShadow = true;
    // Curly Wool Forelock Cloud on Head!
    [
      [0, 0.19, 0.02, 0.155],
      [-0.1, 0.16, 0.07, 0.11],
      [0.1, 0.16, 0.07, 0.11],
      [0, 0.16, -0.09, 0.135],
    ].forEach(([cx, cy, cz, r]) => {
      const cw = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), wool);
      cw.position.set(cx, cy, cz);
      cw.castShadow = true;
      headGroup.add(cw);
    });

    eyes.push(addSparkleEye(headGroup, -0.095, 0.04, 0.215, 0.032, true));
    eyes.push(addSparkleEye(headGroup, 0.095, 0.04, 0.215, 0.032, true));
    addRosyCheek(headGroup, -0.13, -0.03, 0.21, 0.044, 0.028);
    addRosyCheek(headGroup, 0.13, -0.03, 0.21, 0.044, 0.028);

    const pinkNose = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), glossMat(0xea9aa4, 0.3));
    pinkNose.scale.set(1.2, 0.78, 0.8);
    pinkNose.position.set(0, -0.04, 0.265);
    headGroup.add(pinkNose);

    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.21, 0.07, 0.0);
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.16, 8, 10), dark);
      ear.scale.set(1.0, 1.0, 0.55);
      ear.rotation.z = side * 1.18;
      ear.position.set(side * 0.07, -0.02, 0);
      ear.castShadow = true;
      eg.add(ear);
      headGroup.add(eg);
      extras.push(eg);
    });
    headGroup.add(face);
  } else {
    // 10 Brand-New Hand-Sculpted Toybox Animals!
    const extraRes = buildExtraAnimalBody(species, bodyGroup, headGroup, legs, extras, eyes);
    bodyGroup.position.y = extraRes.bodyY;
    lootMountPos = extraRes.lootPos;
    cosmeticMountPos = extraRes.cosmeticPos;
    tailPivot = extraRes.tailPivot;
    scarfPivot = extraRes.scarfPivot;
  }

  // Subtle Crisp White Honk/Shockwave Ring
  const honkRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.62, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  honkRing.rotation.x = -Math.PI / 2;
  honkRing.position.y = 0.55;
  root.add(honkRing);

  // Sleek Warm Wind-Streak Chevrons behind animal when boosting!
  const boostTrail = new THREE.Group();
  boostTrail.visible = false;
  const trailMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc, transparent: true, opacity: 0.72 });
  [-0.36, 0, 0.36].forEach((tx, idx) => {
    const streak = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.68 + idx * 0.08, 4, 8), trailMat);
    streak.rotation.x = Math.PI / 2;
    streak.position.set(tx, 0.44 + (idx === 1 ? 0.12 : 0), -0.92);
    boostTrail.add(streak);
  });
  root.add(boostTrail);

  const { sprite: thoughtSprite, setThought } = makeThoughtSprite();
  root.add(thoughtSprite);

  // Loot socket & Player Silly Cosmetic Hat mount!
  const lootMount = new THREE.Group();
  lootMount.position.set(lootMountPos[0], lootMountPos[1], lootMountPos[2]);
  headGroup.add(lootMount);

  const cosmeticMount = new THREE.Group();
  cosmeticMount.position.set(cosmeticMountPos[0], cosmeticMountPos[1], cosmeticMountPos[2]);
  headGroup.add(cosmeticMount);

  // Translucent Iridescent Giant Soap Bubble Shell
  const bubbleShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.98, 24, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xc2eff7,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  bubbleShell.position.y = 0.72;
  bubbleShell.visible = false;
  root.add(bubbleShell);

  // Fluffy Bouncy Wool Shield (Sheep Active Skill!)
  const woolShield = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 20, 16),
    new THREE.MeshBasicMaterial({
      color: 0xfff8e6,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  );
  woolShield.position.y = 0.65;
  woolShield.visible = false;
  root.add(woolShield);

  // Glowing Golden Hamster Ball (Hamster Active Skill!)
  const hamsterBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.96, 22, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xffe484,
      emissive: 0xd69620,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    }),
  );
  hamsterBall.position.y = 0.62;
  hamsterBall.visible = false;
  root.add(hamsterBall);

  // Sparkling Aqua Surfboard & Wave Crest (Duck Active Skill!)
  const surfWave = new THREE.Group();
  const board = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.09, 1.48, 4, 0.04), glossMat(0x28b5e8, 0.14));
  board.position.set(0, 0.08, 0.06);
  const stripe = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.1, 1.32, 2, 0.02), glossMat(0xffe066, 0.2));
  stripe.position.set(0, 0.085, 0.06);
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xeafbff, transparent: true, opacity: 0.85 });
  [-0.42, 0.42].forEach((sx) => {
    const spray = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), foamMat);
    spray.scale.set(0.6, 0.75, 1.8);
    spray.position.set(sx, 0.16, -0.35);
    surfWave.add(spray);
  });
  surfWave.add(board, stripe);
  surfWave.visible = false;
  root.add(surfWave);

  // Gleaming Gold Fever Halo Ring
  const feverCrown = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.055, 10, 28),
    metalMat(0xf7cc4e, 0.2, 0.75),
  );
  feverCrown.rotation.x = Math.PI / 2;
  feverCrown.position.y = 0.08;
  feverCrown.visible = false;
  root.add(feverCrown);

  const baseBodyY = bodyGroup.position.y;

  return {
    species,
    root,
    bodyGroup,
    headGroup,
    legs,
    extras,
    eyes,
    tailPivot,
    scarfPivot,
    lootMount,
    cosmeticMount,
    honkRing,
    boostTrail,
    bubbleShell,
    woolShield,
    hamsterBall,
    surfWave,
    feverCrown,
    contactShadow: shadow,
    baseBodyY,
    thoughtSprite,
    setThought,
  };
}

function SphereGeoSquash(r: number, sx: number, sy: number, sz: number): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(r, 16, 12);
  geo.scale(sx, sy, sz);
  return geo;
}

// ==================== DELUXE TOYBOX PROPS, ITEMS & TRACTOR ====================
export function createPicnicItemBoxMesh(): THREE.Group {
  const g = new THREE.Group();
  const wickerMat = new THREE.MeshStandardMaterial({
    map: getWickerTexture(),
    normalMap: getKnitFabricNormalMap(),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.82,
    metalness: 0.0,
  });
  const ginghamMat = new THREE.MeshPhysicalMaterial({
    map: getGinghamTexture(),
    normalMap: getKnitFabricNormalMap(),
    normalScale: new THREE.Vector2(0.55, 0.55),
    sheen: 0.6,
    sheenRoughness: 0.65,
    roughness: 0.88,
    metalness: 0.0,
  });
  const woodTrim = woodPbrMat(0xdcb078);

  // Tapered Woven Wicker Picnic Basket
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.64, 0.78, 4, 0.1), wickerMat);
  base.castShadow = true;
  base.receiveShadow = true;
  const cloth = new THREE.Mesh(new RoundedBoxGeometry(0.99, 0.14, 0.85, 3, 0.05), ginghamMat);
  cloth.position.y = 0.28;
  cloth.castShadow = true;
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.98, 0.16, 0.84, 4, 0.07), wickerMat);
  lid.position.y = 0.37;
  lid.castShadow = true;
  lid.receiveShadow = true;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 10, 22, Math.PI), woodTrim);
  handle.position.y = 0.42;
  handle.castShadow = true;

  // Crisp Gold `?` Medallion Badges on Front & Back!
  const badgeMat = new THREE.MeshBasicMaterial({ map: getQuestionBadgeTexture(), transparent: true });
  [-0.4, 0.4].forEach((bz) => {
    const med = new THREE.Mesh(new THREE.CircleGeometry(0.26, 20), badgeMat);
    med.position.set(0, 0.02, bz);
    if (bz < 0) med.rotation.y = Math.PI;
    g.add(med);
  });

  g.add(base, cloth, lid, handle);
  return g;
}


export function createBananaPeelMesh(): THREE.Group {
  const g = new THREE.Group();
  const yellow = glossMat(0xf5cf4c, 0.38);
  const tipMat = matteMat(0x5c432b);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.3, 0),
      new THREE.Vector3(ca * 0.16, 0.2, sa * 0.16),
      new THREE.Vector3(ca * 0.34, 0.06, sa * 0.34),
      new THREE.Vector3(ca * 0.44, 0.1, sa * 0.44),
    ]);
    const peel = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.055, 8, false), yellow);
    peel.scale.set(1, 0.65, 1);
    peel.castShadow = true;
    g.add(peel);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, 0.14, 10), tipMat);
  stem.position.y = 0.35;
  g.add(stem);
  return g;
}


export function createRollingPumpkinMesh(): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.62, 24, 16);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let vx = p.getX(i);
    let vy = p.getY(i);
    let vz = p.getZ(i);
    const ang = Math.atan2(vz, vx);
    const rad = Math.hypot(vx, vz);
    const rib = 1.0 + Math.abs(Math.sin(ang * 5)) * 0.14;
    const dimple = rad < 0.24 ? -0.1 * (1 - rad / 0.24) : 0;
    p.setXYZ(i, vx * rib, vy * 0.78 + dimple * Math.sign(vy || 1), vz * rib);
  }
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, glossMat(0xeb7a2e, 0.32));
  body.castShadow = true;
  body.receiveShadow = true;
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.42, 0),
    new THREE.Vector3(0.05, 0.58, 0.02),
    new THREE.Vector3(0.18, 0.66, -0.04),
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 10, 0.055, 8, false), woodPbrMat(0x5d824b));
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), foliagePbrMat(0x528e3d));
  leaf.scale.set(1.25, 0.18, 0.9);
  leaf.position.set(0.18, 0.46, 0.1);
  g.add(body, stem, leaf);
  return g;
}


export function createGoldenAppleMesh(): THREE.Group {
  const g = new THREE.Group();
  // Genuine Dimpled Apple LatheGeometry with Glossy Crimson Skin!
  const pts = [
    new THREE.Vector2(0.0, -0.22),
    new THREE.Vector2(0.14, -0.28),
    new THREE.Vector2(0.29, -0.18),
    new THREE.Vector2(0.34, 0.04),
    new THREE.Vector2(0.28, 0.25),
    new THREE.Vector2(0.12, 0.29),
    new THREE.Vector2(0.0, 0.2),
  ];
  const apple = new THREE.Mesh(new THREE.LatheGeometry(pts, 22), glossMat(0xe54638, 0.16));
  apple.castShadow = true;
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, 0),
    new THREE.Vector3(0.03, 0.34, 0),
    new THREE.Vector3(0.08, 0.4, 0.02),
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 8, 0.024, 6, false), matteMat(0x6e4f37));
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), glossMat(0x69a84f, 0.35));
  leaf.scale.set(1.35, 0.28, 0.72);
  leaf.position.set(0.14, 0.35, 0);
  leaf.rotation.z = 0.42;
  const aoDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.86),
    new THREE.MeshBasicMaterial({ map: getSoftAoDiscTex(), transparent: true, depthWrite: false, opacity: 0.72 }),
  );
  aoDisc.rotation.x = -Math.PI / 2;
  aoDisc.position.y = -0.42;
  g.add(apple, stem, leaf, aoDisc);
  return g;
}


export function createSoapBubbleMesh(): THREE.Group {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.SphereGeometry(0.74, 22, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xbaf0fc,
      roughness: 0.06,
      metalness: 0.08,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
  );
  const glint = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 }),
  );
  glint.position.set(-0.24, 0.28, 0.46);
  g.add(outer, glint);
  return g;
}


export function createBeeSwarmMesh(): THREE.Group {
  const g = new THREE.Group();
  const yellow = glossMat(0xf7cd45, 0.32);
  const dark = glossMat(0x282a30, 0.3);
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 });
  const offsets: [number, number, number][] = [
    [0, 0.2, 0],
    [-0.42, 0.0, 0.26],
    [0.44, 0.08, -0.22],
    [0.05, -0.22, 0.35],
    [-0.28, 0.34, -0.3],
  ];
  for (const [bx, by, bz] of offsets) {
    const bee = new THREE.Group();
    bee.position.set(bx, by, bz);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), yellow);
    body.scale.set(0.92, 0.92, 1.35);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.075, 12), dark);
    stripe.rotation.x = Math.PI / 2;
    const w1 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), wingMat);
    w1.scale.set(1.35, 0.18, 0.72);
    w1.position.set(-0.1, 0.11, 0);
    const w2 = w1.clone();
    w2.position.x = 0.1;
    bee.add(body, stripe, w1, w2);
    g.add(bee);
  }
  return g;
}


export function createHayBaleMesh(): THREE.Group {
  const g = new THREE.Group();
  const strawMat = woodPbrMat(0xf0cd74);
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 1.38, 22), strawMat);
  straw.rotation.z = Math.PI / 2;
  straw.castShadow = true;
  straw.receiveShadow = true;
  const bandMat = fabricMat(0xb07634);
  [-0.4, 0.4].forEach((bx) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.048, 8, 22), bandMat);
    band.rotation.y = Math.PI / 2;
    band.position.x = bx;
    g.add(band);
  });
  // Sculpted protruding golden straw spiral rings on both ends!
  [-0.7, 0.7].forEach((ex) => {
    const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.09, 6, 16), strawMat);
    swirl.rotation.y = Math.PI / 2;
    swirl.position.x = ex;
    g.add(swirl);
  });
  g.add(straw);
  return g;
}


export function createVillageLootMesh(kind: LootKind): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'baguette') {
    const bread = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.74, 8, 14), plasterPbrMat(0xe5a44c));
    bread.rotation.z = Math.PI / 2;
    bread.castShadow = true;
    const scoreMat = plasterPbrMat(0xb8742a);
    [-0.2, 0, 0.2].forEach((sx) => {
      const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.14, 4, 6), scoreMat);
      s.position.set(sx, 0.1, 0);
      s.rotation.set(Math.PI / 2, 0, 0.45);
      g.add(s);
    });
    g.add(bread);
  } else if (kind === 'sunhat') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.41, 0.03, 22), fabricMat(0xe0b76d));
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), fabricMat(0xe0b76d));
    crown.position.y = 0.02;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.026, 8, 20), fabricMat(0x527d8e));
    rib.rotation.x = Math.PI / 2;
    rib.position.y = 0.045;
    brim.castShadow = true;
    g.add(brim, crown, rib);
  } else if (kind === 'toupee') {
    const wig = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.18, 0.38, 5, 0.09), glossMat(0x272322, 0.24));
    wig.position.y = 0.08;
    const curl = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.18, 6, 10), glossMat(0x272322, 0.24));
    curl.rotation.z = Math.PI / 2;
    curl.position.set(0, 0.15, 0.16);
    wig.castShadow = true;
    g.add(wig, curl);
  } else {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.1, 14), glossMat(0x4a3b32, 0.3));
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.12, 10), metalMat(0xf0c954));
    stem.position.y = 0.1;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.09, 0.26, 16), metalMat(0xf0c954));
    cup.position.y = 0.27;
    cup.castShadow = true;
    [-0.18, 0.18].forEach((hx) => {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 14), metalMat(0xf0c954));
      handle.position.set(hx, 0.28, 0);
      g.add(handle);
    });
    g.add(base, stem, cup);
  }
  return g;
}


export function createVillageTractorMesh(): THREE.Group {
  const g = new THREE.Group();
  const red = glossMat(0xd45643, 0.34);
  const dark = matteMat(0x343a40, 0.72);
  const cream = matteMat(0xfaf3e3, 0.8);
  const tireMat = matteMat(0x2c3035, 0.9);
  const hubMat = metalMat(0xf0c756, 0.3, 0.55);
  const glass = glossMat(0xfff6c4, 0.12);

  // Rounded Vintage Tractor Hood + Brass Radiator Grille + Twin Headlights!
  const hood = new THREE.Mesh(new RoundedBoxGeometry(1.48, 1.12, 2.25, 4, 0.22), red);
  hood.position.set(0, 1.18, 0.72);
  hood.castShadow = true;
  const grille = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.76, 0.12, 2, 0.04), hubMat);
  grille.position.set(0, 1.15, 1.84);
  [-0.58, 0.58].forEach((hx) => {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.22, 14), dark);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(hx, 1.35, 1.72);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 14), glass);
    lens.position.set(hx, 1.35, 1.84);
    g.add(lamp, lens);
  });

  // Open Cab Roll-Frame + Seat + Steering Wheel + Roof!
  const deck = new THREE.Mesh(new RoundedBoxGeometry(1.64, 0.52, 1.45, 3, 0.1), red);
  deck.position.set(0, 1.12, -0.85);
  deck.castShadow = true;
  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.5, 0.52, 3, 0.1), dark);
  seat.position.set(0, 1.56, -1.02);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 16), dark);
  wheel.rotation.x = Math.PI / 3;
  wheel.position.set(0, 1.76, -0.25);
  [
    [-0.72, -1.42],
    [0.72, -1.42],
    [-0.72, -0.28],
    [0.72, -0.28],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.25, 10), dark);
    post.position.set(px, 1.9, pz);
    g.add(post);
  });
  const roof = new THREE.Mesh(new RoundedBoxGeometry(1.88, 0.18, 1.65, 3, 0.07), cream);
  roof.position.set(0, 2.54, -0.85);
  roof.castShadow = true;
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.05, 12), dark);
  chimney.position.set(0.45, 2.08, 1.28);
  g.add(hood, grille, deck, seat, wheel, roof, chimney);

  // Big Treaded Rear Wheels + Front Wheels with Yellow Hubs
  const makeWheel = (r: number, w: number, x: number, y: number, z: number) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 20), tireMat);
    t.rotation.z = Math.PI / 2;
    t.castShadow = true;
    const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.48, w + 0.05, 14), hubMat);
    h.rotation.z = Math.PI / 2;
    wg.add(t, h);
    g.add(wg);
  };
  makeWheel(0.9, 0.48, -1.04, 0.9, -0.85);
  makeWheel(0.9, 0.48, 1.04, 0.9, -0.85);
  makeWheel(0.54, 0.36, -0.94, 0.54, 1.28);
  makeWheel(0.54, 0.36, 0.94, 0.54, 1.28);
  return g;
}


export function createCosmeticHatMesh(hatId: CosmeticHatId): THREE.Group {
  const g = new THREE.Group();
  if (hatId === 'none') return g;
  if (hatId === 'crown') {
    const gold = metalMat(0xf7ca48, 0.18, 0.9);
    const velvet = fabricMat(0xb93c3c);
    const pearl = glossMat(0xfffdf8, 0.1);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.145, 0.11, 18), gold);
    base.position.y = 0.06;
    base.castShadow = true;
    const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), velvet);
    cushion.scale.set(1, 0.65, 1);
    cushion.position.y = 0.1;
    g.add(base, cushion);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.12, 8), gold);
      tip.position.set(Math.cos(a) * 0.14, 0.15, Math.sin(a) * 0.14);
      tip.castShadow = true;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pearl);
      p.position.set(Math.cos(a) * 0.14, 0.215, Math.sin(a) * 0.14);
      g.add(tip, p);
    }
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), glossMat(0xe03b49, 0.08));
    gem.position.set(0, 0.07, 0.16);
    g.add(gem);
  } else if (hatId === 'shades') {
    const dark = glossMat(0x181c22, 0.08);
    const gold = metalMat(0xf0c858, 0.24, 0.72);
    [-0.105, 0.105].forEach((sx) => {
      const lens = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.09, 0.045, 3, 0.025), dark);
      lens.position.set(sx, -0.2, 0.23);
      const rim = new THREE.Mesh(new RoundedBoxGeometry(0.162, 0.102, 0.036, 3, 0.025), gold);
      rim.position.set(sx, -0.2, 0.22);
      g.add(rim, lens);
    });
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.022, 0.036), gold);
    br.position.set(0, -0.185, 0.23);
    g.add(br);
  } else if (hatId === 'mushroom') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      glossMat(0xde5644, 0.36),
    );
    cap.position.y = 0.01;
    const gills = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.03, 18), matteMat(0xf7ecd7));
    gills.position.y = 0.015;
    const dotMat = matteMat(0xfffdf6, 0.8);
    [
      [0, 0.295, 0],
      [-0.18, 0.17, 0.15],
      [0.18, 0.17, -0.13],
      [0.14, 0.18, 0.16],
      [-0.15, 0.16, -0.16],
    ].forEach(([dx, dy, dz]) => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), dotMat);
      d.position.set(dx, dy, dz);
      g.add(d);
    });
    g.add(cap, gills);
  } else if (hatId === 'ribbon') {
    const pink = glossMat(0xee7894, 0.35);
    const knotMat = glossMat(0xd95676, 0.32);
    [-1, 1].forEach((side) => {
      const loop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), pink);
      loop.scale.set(1.25, 0.82, 0.55);
      loop.position.set(side * 0.12, 0.11, 0.02);
      loop.rotation.z = -side * 0.22;
      g.add(loop);
    });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), knotMat);
    knot.position.set(0, 0.1, 0.03);
    g.add(knot);
  } else if (hatId === 'halo') {
    const glowGold = new THREE.MeshStandardMaterial({
      color: 0xffe985,
      emissive: 0xf5b82e,
      emissiveIntensity: 0.7,
      roughness: 0.18,
      metalness: 0.72,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 12, 26), glowGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.28;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), glowGold);
    star.position.set(0, 0.28, 0.21);
    g.add(ring, star);
  } else if (hatId === 'viking') {
    const steel = metalMat(0x8a95a6, 0.34, 0.72);
    const goldBand = metalMat(0xe5b84b, 0.26, 0.8);
    const hornMat = matteMat(0xf5edd6, 0.65);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      steel,
    );
    dome.position.y = 0.01;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.05, 18), goldBand);
    band.position.y = 0.035;
    g.add(dome, band);
    [-1, 1].forEach((side) => {
      const horn1 = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 10), hornMat);
      horn1.position.set(side * 0.25, 0.15, 0.0);
      horn1.rotation.z = -side * 0.68;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.13, 8), hornMat);
      tip.position.set(side * 0.35, 0.28, 0.0);
      tip.rotation.z = -side * 0.22;
      g.add(horn1, tip);
    });
  } else if (hatId === 'trophy_hat') {
    const gold = metalMat(0xffd24d, 0.16, 0.92);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.06, 16), metalMat(0x523620, 0.5, 0.2));
    base.position.y = 0.04;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.065, 0.11, 12), gold);
    stem.position.y = 0.12;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.075, 0.17, 16), gold);
    cup.position.y = 0.24;
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.018, 8, 14, Math.PI * 1.2), gold);
      ear.position.set(side * 0.15, 0.25, 0);
      ear.rotation.z = side > 0 ? -Math.PI * 0.6 : Math.PI * 0.6;
      g.add(ear);
    });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), glossMat(0x38bdf8, 0.08));
    gem.position.set(0, 0.35, 0);
    g.add(base, stem, cup, gem);
  }
  return g;
}


export function createCharmHeartMesh(): THREE.Group {
  const g = new THREE.Group();
  const pink = glossMat(0xf06b90, 0.25);
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), pink);
  s1.position.set(-0.13, 0.12, 0);
  const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), pink);
  s2.position.set(0.13, 0.12, 0);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.38, 14), pink);
  tip.rotation.x = Math.PI;
  tip.position.y = -0.12;
  g.add(s1, s2, tip);
  return g;
}


export function createMiniCarrotMesh(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.52, 14), glossMat(0xee7f32, 0.34));
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.14;
  body.castShadow = true;
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.25, 8), matteMat(0x639e4f));
  leaf.rotation.x = -Math.PI / 2;
  leaf.position.set(0, 0.15, -0.32);
  g.add(body, leaf);
  return g;
}


// ==================== ECOLOGICAL SHORTCUT & NEW ITEM 3D PROPS ====================
export function createShortcutSignMesh(icon: string, label: string, bgHex: string, subLabel?: string): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = subLabel ? 192 : 148;
  const ctx = c.getContext('2d')!;

  // Healing Untitled-Goose-Game matte cream-paper village signboard with soft pastel header band!
  ctx.fillStyle = '#fbf7ee';
  ctx.strokeStyle = bgHex;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(14, 14, c.width - 28, c.height - 28, 38);
  ctx.fill();
  ctx.stroke();

  // Soft pastel accent header band across top half
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(22, 22, c.width - 44, subLabel ? 96 : c.height - 44, 28);
  ctx.fillStyle = bgHex;
  ctx.fill();
  ctx.restore();

  const mainY = subLabel ? 72 : c.height * 0.52;
  ctx.fillStyle = '#fffdf8';
  ctx.font = '900 52px "Microsoft YaHei", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(32,42,38,0.22)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 3;
  ctx.fillText(`${icon} ${label}`, c.width / 2, mainY, c.width - 64);

  if (subLabel) {
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = 'rgba(18, 28, 38, 0.72)';
    ctx.beginPath();
    ctx.roundRect(54, 114, c.width - 108, 46, 23);
    ctx.fill();
    ctx.fillStyle = '#ffe56b';
    ctx.font = '900 28px "Microsoft YaHei", system-ui, sans-serif';
    ctx.fillText(subLabel, c.width / 2, 138, c.width - 136);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  sprite.scale.set(5.4, subLabel ? 2.02 : 1.56, 1);
  g.add(sprite);
  return g;
}


export function createDestructibleCrateStackMesh(): {
  group: THREE.Group;
  crates: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const wood = woodPbrMat(0xd49b56);
  const darkWood = woodPbrMat(0x9e6a32);
  const crates: THREE.Mesh[] = [];

  const positions: [number, number, number, number][] = [
    [-1.15, 0.55, 0, 0.04],
    [0.0, 0.55, 0.08, -0.03],
    [1.15, 0.55, -0.04, 0.06],
    [-0.58, 1.58, 0.02, -0.05],
    [0.58, 1.58, -0.02, 0.04],
    [0.0, 2.52, 0, 0.02],
  ];

  for (const [cx, cy, cz, ry] of positions) {
    const box = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.98, 0.96, 2, 0.06), wood);
    box.position.set(cx, cy, cz);
    box.rotation.y = ry;
    box.castShadow = true;
    box.receiveShadow = true;
    // Diagonal wooden plank brace painted on front/back
    const brace = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.14, 1.0), darkWood);
    brace.rotation.z = 0.65;
    box.add(brace);
    group.add(box);
    crates.push(box);
  }
  return { group, crates };
}

export function createUpdraftColumnMesh(): THREE.Group {
  const g = new THREE.Group();
  // Glowing golden-cyan base vent ring
  const baseRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.16, 10, 28),
    new THREE.MeshStandardMaterial({
      color: 0x7ef2f5,
      emissive: 0x2bc4db,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    }),
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.12;
  g.add(baseRing);

  // Swirling ascending translucent air ribbons
  const windMat = new THREE.MeshBasicMaterial({
    color: 0xe6ffff,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (let i = 0; i < 4; i++) {
    const pts: THREE.Vector3[] = [];
    const phase = (i / 4) * Math.PI * 2;
    for (let k = 0; k <= 14; k++) {
      const t = k / 14;
      const a = phase + t * Math.PI * 2.4;
      const r = 1.85 - t * 0.45;
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0.2 + t * 6.8, Math.sin(a) * r));
    }
    const ribbon = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.08, 6, false), windMat);
    g.add(ribbon);
  }
  return g;
}


export function createSkyBoostRingMesh(): THREE.Group {
  const g = new THREE.Group();
  const brassMat = metalMat(0xf0c966, 0.28, 0.55);
  const creamMat = matteMat(0xfcf6e8, 0.72);
  const wingMat = plushMat(0xfffdf8, 0.8);
  const sageMat = matteMat(0x7ca86b, 0.78);

  // Double-beaded warm antique-brass & cream storybook halo ring!
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.28, 0.16, 12, 36), brassMat);
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.08, 10, 32), creamMat);
  g.add(outerRing, innerRim);

  // Soft sunlit pastel sky shimmer ring inside
  const inner = new THREE.Mesh(
    new THREE.RingGeometry(1.48, 1.98, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  g.add(inner);

  // Sculpted feathered goose-wing ornaments flanking left & right of the ring!
  [-1, 1].forEach((side) => {
    const wg = new THREE.Group();
    wg.position.set(side * 2.48, 0.12, 0);
    for (let f = 0; f < 3; f++) {
      const feather = new THREE.Mesh(new THREE.CapsuleGeometry(0.14 - f * 0.02, 0.65 - f * 0.12, 6, 10), wingMat);
      feather.scale.set(1.0, 1.0, 0.35);
      feather.position.set(side * (0.28 + f * 0.08), 0.28 - f * 0.24, 0);
      feather.rotation.z = side * (-0.95 - f * 0.22);
      wg.add(feather);
    }
    const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), sageMat);
    wg.add(clasp);
    g.add(wg);
  });

  // 6 warm golden star studs around the halo
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), brassMat);
    star.position.set(Math.cos(a) * 2.38, Math.sin(a) * 2.38, 0);
    g.add(star);
  }
  return g;
}


export function createTornadoItemMesh(): THREE.Group {
  const g = new THREE.Group();
  const funnelMat = new THREE.MeshBasicMaterial({
    color: 0xeffbff,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const r = 0.45 + t * 0.95;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.11 + t * 0.04, 8, 22), funnelMat);
    ring.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.16 : -0.16);
    ring.position.y = 0.35 + t * 2.6;
    g.add(ring);
  }
  // Swirling comic white feathers caught inside the tornado!
  const featherMat = matteMat(0xffffff);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), featherMat);
    f.scale.set(0.45, 0.2, 1.5);
    f.position.set(Math.cos(a) * 0.9, 0.8 + i * 0.34, Math.sin(a) * 0.9);
    g.add(f);
  }
  return g;
}
// ==================== HAND-CRAFTED STORYBOOK TRACK CONTRAPTIONS ====================
export function createSweeperBarMesh(): { root: THREE.Group; arm: THREE.Group } {
  const root = new THREE.Group();
  const stoneBase = stonePbrMat(0xa5a096);
  const woodMat = woodPbrMat(0xc89a6a);
  const coralMat = matteMat(0xd46a5a, 0.56);
  const creamMat = matteMat(0xfbf5e8, 0.72);
  const brassMat = metalMat(0xe5bf5e, 0.3, 0.55);

  // Carved Stone & Timber Village Fairground Turntable Base with Scalloped Tent Cap!
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.88, 0.34, 8), stoneBase);
  plinth.position.y = 0.17;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 1.05, 14), woodMat);
  ped.position.y = 0.84;
  ped.castShadow = true;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.08, 8, 18), brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.32;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.56, 12), coralMat);
  roof.position.y = 1.64;
  roof.castShadow = true;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), brassMat);
  finial.position.y = 1.98;
  root.add(plinth, ped, collar, roof, finial);

  // Rotating Barber-Pole Wooden Sweeper Arms with Sculpted Padded Boxing-Glove Bumpers (with Thumb + Lace Cuff!)
  const arm = new THREE.Group();
  arm.position.y = 0.9;
  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 3.55, 12), woodMat);
    beam.rotation.z = Math.PI / 2;
    beam.position.x = side * 1.82;
    beam.castShadow = true;
    // Alternating painted fairground stripes along beam
    [1.15, 2.35].forEach((sx) => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.42, 12), creamMat);
      band.rotation.z = Math.PI / 2;
      band.position.x = side * sx;
      arm.add(band);
    });
    // Sculpted plush boxing-glove bumper: main fist + side thumb lobe + padded wristband + brass rivets!
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.54, 18, 14), coralMat);
    glove.scale.set(1.22, 0.96, 1.06);
    glove.position.set(side * 3.85, 0, 0);
    glove.castShadow = true;
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), coralMat);
    thumb.scale.set(1.15, 0.85, 0.85);
    thumb.position.set(side * 3.68, 0.14, side * 0.42);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.34, 14), creamMat);
    cuff.rotation.z = Math.PI / 2;
    cuff.position.set(side * 3.24, 0, 0);
    const cuffTrim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.045, 8, 16), brassMat);
    cuffTrim.rotation.y = Math.PI / 2;
    cuffTrim.position.set(side * 3.08, 0, 0);
    arm.add(beam, glove, thumb, cuff, cuffTrim);
  }
  root.add(arm);
  return { root, arm };
}

export function createWhoopeeCushionMesh(): THREE.Group {
  const g = new THREE.Group();
  const roseMat = matteMat(0xde8294, 0.66);
  const rimMat = matteMat(0xc4677b, 0.72);
  const creamMat = matteMat(0xfdf7ea, 0.76);
  const brassMat = metalMat(0xe5c166, 0.34, 0.5);

  // Plump Quilted Ribbed Vintage Circus Cushion with Stitched Piping Seam!
  const bodyGeo = new THREE.SphereGeometry(1.18, 24, 14);
  const bp = bodyGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const vx = bp.getX(i);
    const vy = bp.getY(i);
    const vz = bp.getZ(i);
    const ang = Math.atan2(vz, vx);
    const pleat = 1.0 + Math.sin(ang * 10) * 0.045;
    bp.setXYZ(i, vx * pleat, vy * 0.28, vz * 1.04 * pleat);
  }
  bodyGeo.computeVertexNormals();
  const pad = new THREE.Mesh(bodyGeo, roseMat);
  pad.position.y = 0.23;
  pad.castShadow = true;
  pad.receiveShadow = true;

  // Rolled cream stitched piping around the cushion waist
  const piping = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.055, 8, 28), creamMat);
  piping.rotation.x = Math.PI / 2;
  piping.scale.set(1.0, 1.04, 1.0);
  piping.position.y = 0.21;

  // Tapered fluted rubber puff-nozzle + brass collar ring!
  const nozzle = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.11, 0.58, 3, 0.045), rimMat);
  nozzle.position.set(0, 0.15, -1.26);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 8, 14), brassMat);
  collar.position.set(0, 0.16, -1.04);

  // Layered storybook cream-and-buttercup medallion button in center!
  const medOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.06, 18), creamMat);
  medOuter.position.y = 0.54;
  const medCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.08, 16), matteMat(0xf4cf6b, 0.58));
  medCenter.position.y = 0.555;
  const button = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), rimMat);
  button.scale.set(1, 0.45, 1);
  button.position.y = 0.6;

  g.add(pad, piping, nozzle, collar, medOuter, medCenter, button);
  return g;
}

export function createMysteryGateMesh(): THREE.Group {
  const g = new THREE.Group();
  const woodPost = woodPbrMat(0xb88b62);
  const stoneFoot = stonePbrMat(0xa6a095);
  const lavender = matteMat(0x9a8ab8, 0.68);
  const brass = metalMat(0xe8c468, 0.32, 0.52);
  const cream = matteMat(0xfbf6ea, 0.78);
  const ivyMat = foliagePbrMat(0x6c9c58);

  // Charming Storybook English-Garden Pergola Fortune Arch with Stone Plinths, Climbing Ivy & Paper Lanterns!
  [-1.78, 1.78].forEach((px, pIdx) => {
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.62, 0.76, 2, 0.07), stoneFoot);
    plinth.position.set(px, 0.31, 0);
    plinth.castShadow = true;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 3.25, 12), woodPost);
    post.position.set(px, 2.0, 0);
    post.castShadow = true;
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.22, 0.64, 2, 0.05), cream);
    cap.position.set(px, 3.66, 0);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), brass);
    orb.position.set(px, 3.92, 0);
    // Climbing woodland ivy leaves hugging each pillar
    for (let iv = 0; iv < 4; iv++) {
      const a = iv * 1.6 + pIdx * 1.2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), ivyMat);
      leaf.scale.set(1.2, 0.75, 0.85);
      leaf.position.set(px + Math.cos(a) * 0.26, 0.9 + iv * 0.68, Math.sin(a) * 0.26);
      g.add(leaf);
    }
    g.add(plinth, post, cap, orb);
  });

  // Double-curved wooden garden pergola arch with warm hanging paper lanterns!
  const archOuter = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.2, 10, 26, Math.PI), cream);
  archOuter.position.y = 3.22;
  archOuter.castShadow = true;
  const archTrim = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.09, 8, 22, Math.PI), lavender);
  archTrim.position.y = 3.22;
  g.add(archOuter, archTrim);

  // 3 soft glowing warm-cream paper lanterns suspended under the arch
  const lanGlow = new THREE.MeshStandardMaterial({
    color: 0xfff5d4,
    emissive: 0xf4c45c,
    emissiveIntensity: 1.15,
    roughness: 0.4,
  });
  [-0.95, 0, 0.95].forEach((lx, i) => {
    const ly = 3.22 + Math.sqrt(Math.max(0.1, 1.56 * 1.56 - lx * lx)) - 0.42;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 6), woodPost);
    cord.position.set(lx, ly + 0.24, 0);
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.22 + (i === 1 ? 0.05 : 0), 12, 10), lanGlow);
    lan.scale.set(1, 1.18, 1);
    lan.position.set(lx, ly, 0);
    g.add(cord, lan);
  });

  // Soft pastel lavender-cream gossamer silk curtain fluttering inside the arch!
  const curtain = new THREE.Mesh(
    new THREE.PlaneGeometry(3.05, 3.05),
    new THREE.MeshBasicMaterial({
      color: 0xd8c8f0,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  curtain.position.y = 1.65;
  g.add(curtain);
  return g;
}

export function createCheeseWheelMesh(): THREE.Group {
  const g = new THREE.Group();
  const cheese = matteMat(0xf2cf66, 0.52);
  const rind = plasterPbrMat(0xd69b42);
  const waxBand = fabricMat(0xc95e4c);
  const holeMat = matteMat(0xc48b2c, 0.85);
  const creamMat = matteMat(0xfcf6e8, 0.76);

  // Artisan Beveled Farmhouse Swiss Cheese Wheel with Waxed Rind & Red Village Dairy Ribbon!
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.76, 26), cheese);
  wheel.rotation.z = Math.PI / 2;
  wheel.castShadow = true;
  wheel.receiveShadow = true;

  // Dual beveled waxed crust rims on both outer edges + red vintage farmhouse belly band!
  [-0.36, 0.36].forEach((rx) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.01, 0.075, 8, 26), rind);
    rim.rotation.y = Math.PI / 2;
    rim.position.x = rx;
    g.add(rim);
  });
  const bellyBand = new THREE.Mesh(new THREE.CylinderGeometry(1.045, 1.045, 0.26, 26, 1, true), waxBand);
  bellyBand.rotation.z = Math.PI / 2;
  g.add(wheel, bellyBand);

  // Cream vintage dairy stamp medallion on both flat faces + recessed Swiss cheese craters!
  [-0.388, 0.388].forEach((fx) => {
    const stamp = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 18), creamMat);
    stamp.rotation.z = Math.PI / 2;
    stamp.position.x = fx;
    const stampRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 18), waxBand);
    stampRim.rotation.y = Math.PI / 2;
    stampRim.position.x = fx + Math.sign(fx) * 0.008;
    g.add(stamp, stampRim);
  });
  [
    [0.375, 0.44, 0.4, 0.17],
    [0.375, -0.46, 0.22, 0.14],
    [0.375, 0.12, -0.58, 0.2],
    [0.375, -0.32, -0.48, 0.13],
    [-0.375, 0.4, -0.42, 0.19],
    [-0.375, -0.45, 0.35, 0.16],
    [-0.375, -0.1, 0.62, 0.14],
  ].forEach(([hx, hy, hz, r]) => {
    const hole = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), holeMat);
    hole.scale.set(0.28, 1, 1);
    hole.position.set(hx, hy, hz);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.022, 6, 12), rind);
    lip.rotation.y = Math.PI / 2;
    lip.position.set(hx + Math.sign(hx) * 0.01, hy, hz);
    g.add(hole, lip);
  });
  return g;
}

/** Crisp floating 3D arcade nameplate badge hovering over online multiplayer friends! */
export function createNameplateSprite(name: string, accent = '#38bdf8'): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(16, 26, 36, 0.84)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(10, 8, 236, 48, 24);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fffdf8';
  ctx.font = '900 28px "Microsoft YaHei", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 10), 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.position.set(0, 2.25, 0);
  sprite.scale.set(1.85, 0.46, 1);
  return sprite;
}
