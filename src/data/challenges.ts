import type { ChallengeDef } from './types';

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'main_scoop',
    name: '常规主线 · 808 房实锤',
    description: '单张照片同时拍到「两名目标 + 桌面关键证据物」，并成功从撤离门逃离。',
    reward: 600,
    hidden: false,
    icon: '📸',
    check: (run) =>
      run.outcome === 'escaped' &&
      Boolean(run.bestPhoto?.tags.bothTargets && run.bestPhoto?.tags.evidence),
  },
  {
    id: 'ghost_paparazzi',
    name: '幽灵狗仔',
    description: '成功拍到至少一名目标并逃离，且整局全程从未触发任何 NPC 的「!」追逐状态。',
    reward: 900,
    hidden: false,
    icon: '👻',
    check: (run) =>
      run.outcome === 'escaped' &&
      !run.triggeredChaseAlert &&
      Boolean(run.bestPhoto && (run.bestPhoto.tags.targetA || run.bestPhoto.tags.targetB)),
  },
  {
    id: 'knife_edge',
    name: '刀尖舔血',
    description: '在距离目标小于 2 米且正被追击的瞬间，拍到目标正脸并最终成功逃生。',
    reward: 1000,
    hidden: false,
    icon: '🔥',
    check: (run) => run.outcome === 'escaped' && Boolean(run.bestPhoto?.tags.closeDanger),
  },
  {
    id: 'slapstick_master',
    name: '物理喜剧大师',
    description: '成功抓拍到 NPC 踩中陷阱滑倒或被撞飞腾空的离地瞬间，并带着照片撤离。',
    reward: 1100,
    hidden: false,
    icon: '🍌',
    check: (run) => run.outcome === 'escaped' && Boolean(run.bestPhoto?.tags.slippedAirborne),
  },
  {
    id: 'family_portrait',
    name: '全家福构图',
    description: '单张照片同时拍到「两名目标 + 走廊保安或外卖员」同框，并全身而退。',
    reward: 1400,
    hidden: false,
    icon: '👨‍👩‍👧‍👦',
    check: (run) => run.outcome === 'escaped' && Boolean(run.bestPhoto?.tags.familyPhoto),
  },
  {
    id: 'sticky_fingers',
    name: '顺手牵羊',
    description: '在客厅展示台拿走高价摆件「纯金招财猫」，并平安带着它通过撤离门。',
    reward: 800,
    hidden: false,
    icon: '🐱',
    check: (run) => run.outcome === 'escaped' && run.stoleHighValueLoot,
  },
  {
    id: 'disaster_art',
    name: '隐藏 · 翻车艺术',
    description: '只拍到水晶吊灯、天花板或家具局部（零目标、零证据）就理直气壮地提交撤离。',
    hiddenHint: '？？？据说某位侦探收了高额委托费，交上去的却是酒店室内装修考察报告……',
    reward: 750,
    hidden: true,
    icon: '💡',
    check: (run) => run.outcome === 'escaped' && Boolean(run.bestPhoto?.tags.disasterArt),
  },
];
