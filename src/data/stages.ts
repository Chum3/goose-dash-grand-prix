import type { StageDef, StageId } from './types';

export const STAGES: StageDef[] = [
  {
    id: 'suite_808',
    code: 'GRAND PRANK 01',
    name: '808 日落顶层豪宅',
    subtitle: '36×26m 六大区域整蛊游乐场 · 奶油派/变态辣/泡泡海/迪斯科钢琴',
    stars: 1,
    bountyMult: 1.0,
    accent: '#f59e0b',
    icon: '🏖️',
    highlight: '厨房蛋糕奶油派、微波炉爆米花炸弹、鬼畜迪斯科钢琴、温泉泡泡海、圆桌下变态辣酱、香槟塔雪崩与无边泳池！',
    lootName: '纯金招财猫',
    doorbellLabel: '按响豪宅门铃（召唤外卖小哥进场拍全家福）',
    gadgetHint: 'E 收进整蛊口袋不摔碎 · 按住左键瞄准鼠标落点抛投 · C 吹口哨',
  },
  {
    id: 'office_24f',
    code: 'GRAND PRANK 02',
    name: '午夜黑金盛典 · 进阶',
    subtitle: '午夜霓虹夜场 + 双保安严防巡逻 · 1.25x 高额悬赏',
    stars: 2,
    bountyMult: 1.25,
    accent: '#38bdf8',
    icon: '🌙',
    highlight: '深夜黑金灯光氛围 + 客厅新增第 2 名巡逻保安！利用关门拍脸、蛋糕埋伏与触电连招杀出重围！',
    lootName: '纯金年度大奖杯',
    doorbellLabel: '按响门铃呼叫外卖小哥',
    gadgetHint: '双保安巡逻！善用翻滚撞车保龄球和藏身蛋糕突袭',
  },
  {
    id: 'pool_party',
    code: 'GRAND PRANK 03',
    name: '霓虹泳池狂欢 · 终极',
    subtitle: '霓虹派对灯光 + 全场道具加倍 + 神秘派对宾客 · 1.5x 顶格赏金',
    stars: 3,
    bountyMult: 1.5,
    accent: '#ec4899',
    icon: '🪩',
    highlight: '海量奶油派/辣酱/泡泡液满地刷新 + 泳池常驻派对狂欢灯光与额外宾客，轻松打出 5 连社死核爆！',
    lootName: '钻石香槟金桶',
    doorbellLabel: '呼叫池畔特调外送员',
    gadgetHint: '在泳池边撞飞或辣翻宾客，抓拍全员落水套小黄鸭名画',
  },
];

export const STAGES_BY_ID: Record<StageId, StageDef> = STAGES.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<StageId, StageDef>,
);
