import type { CaptureId, GadgetId, ItemDef, ItemId } from './types';

export const ITEMS: ItemDef[] = [
  // ==================== 拍摄设备 (Capture Devices — 携带 1 件) ====================
  {
    id: 'old_phone',
    name: '旧手机',
    slot: 'capture',
    price: 0,
    icon: '📱',
    tagline: '自带无法关闭的亮瞎闪光灯',
    description: '二手直板机，出厂默认强制闪光和超大“咔嚓”音效。近距离成片稳，但按下去的瞬间全场都会回头看你。',
    pros: ['免费自带，随时可用', '可触发极限惊恐抓拍 (+200)', '近距离构图容易掌控'],
    cons: ['近距必闪且必惊动周边目标', '远距离拍摄得分衰减明显'],
    fov: 58,
    maxShots: 3,
    noiseRadius: 10.5,
    flashStrength: 1.0,
    blindDuration: 0,
    swayAmount: 0.002,
    optimalDistMin: 1.4,
    optimalDistMax: 6.2,
    noPanicBonus: false,
  },
  {
    id: 'telephoto',
    name: '长焦偷拍镜',
    slot: 'capture',
    price: 3800,
    icon: '🔭',
    tagline: '隔岸观火 2.4x 超远狙击',
    description: '高倍率长焦大炮镜头，能隔着半开放隔断把卧室拍得一清二楚。缺点是视野极窄且带呼吸手晃，蹲下可稳住镜头。',
    pros: ['2.4x 高倍拉近，远距离满分构图', '隔断外即可出片，安全距离极佳'],
    cons: ['取景框大幅收窄', '举镜自带轻微手晃（Shift蹲伏减轻）'],
    fov: 25,
    maxShots: 3,
    noiseRadius: 5.5,
    flashStrength: 0.35,
    blindDuration: 0,
    swayAmount: 0.016,
    optimalDistMin: 4.0,
    optimalDistMax: 16.5,
    noPanicBonus: false,
  },
  {
    id: 'silent_shutter',
    name: '静音电子快门',
    slot: 'capture',
    price: 8000,
    icon: '🤫',
    tagline: '无闪无声五连拍，自动选最佳',
    description: '狗仔界顶级静音黑科技。无闪光、几乎零噪音，支持单局最多 5 次连拍并自动择优提交最高分照片。',
    pros: ['无闪光不惊动目标，幽灵潜行神器', '可连拍 5 张自动取最高分'],
    cons: ['无法触发「极限抓拍 (+200)」惊恐加成'],
    fov: 52,
    maxShots: 5,
    noiseRadius: 1.1,
    flashStrength: 0,
    blindDuration: 0,
    swayAmount: 0.001,
    optimalDistMin: 1.8,
    optimalDistMax: 9.5,
    noPanicBonus: true,
  },
  {
    id: 'retro_flash',
    name: '复古强闪光灯',
    slot: 'capture',
    price: 9500,
    icon: '⚡',
    tagline: '闪瞎全场 3 秒僵直，逃生利器',
    description: '老式镁粉级强光闪灯！正面拍照能把目标当场闪懵僵直 3 秒，同时照亮停电黑屋，但巨响会引来更远处的保安。',
    pros: ['强光致盲前方目标僵直 3 秒', '停电环境瞬间打亮全屋出大片'],
    cons: ['动静极大，会吸引超大范围 NPC 赶来'],
    fov: 56,
    maxShots: 3,
    noiseRadius: 19.0,
    flashStrength: 2.6,
    blindDuration: 3.0,
    swayAmount: 0.003,
    optimalDistMin: 1.2,
    optimalDistMax: 8.5,
    noPanicBonus: false,
  },

  // ==================== 辅助装备 (Gadgets — 最多携带 2 件) ====================
  {
    id: 'rubber_duck',
    name: '发声玩具鸭',
    slot: 'gadget',
    price: 500,
    icon: '🦆',
    tagline: '扔出连叫 3 声“嘎嘎嘎”引怪',
    description: '廉价但魔性的塑料尖叫鸭。按下装备键向前抛出，落地后连续发出 3 次超大声波圈，把卧室里的目标轻松勾出来。',
    pros: ['性价比之王，2 发备弹', '连续 3 次大范围声波诱饵'],
    cons: ['也会把走廊保安一并吸引过来'],
    charges: 2,
  },
  {
    id: 'banana_peel',
    name: '香蕉皮/润肤露',
    slot: 'gadget',
    price: 1200,
    icon: '🍌',
    tagline: '地面打滑陷阱，追兵直接起飞',
    description: '在脚下铺设一滩极其顺滑的香蕉皮与润肤露混合物。任何踩上的 NPC 都会滑倒腾空旋转摔飞，顺便送上爆笑抓拍机会！',
    pros: ['打断追击并让 NPC 腾空摔飞', '抓拍腾空瞬间解锁物理喜剧高分'],
    cons: ['每局 2 份，需提前预判追击路线'],
    charges: 2,
  },
  {
    id: 'housekeeping_cart',
    name: '保洁推车与工牌',
    slot: 'gadget',
    price: 2500,
    icon: '🧹',
    tagline: '正面晃过保安 + 敲门“客房保洁”',
    description: '切换伪装推起保洁推车，正面路过走廊保安也不会被警戒！靠近套房门或隔断再按装备键还能大喊“客房保洁”诱出目标。',
    pros: ['伪装状态下走廊保安完全无视你', '可敲门喊话诱出目标与外卖员'],
    cons: ['一旦举起相机或剧烈撞家具立刻穿帮', '推车移速略微降低'],
    charges: 99,
  },
  {
    id: 'rc_vacuum',
    name: '遥控扫地机',
    slot: 'gadget',
    price: 5500,
    icon: '🤖',
    tagline: 'Tab 切低视角，钻床底偷拍',
    description: '放出一台改装针孔镜头的扫地机器人，按 Tab/V 切换超低贴地视角，轻松钻进大床与茶几底下无声取证！',
    pros: ['可钻床底/茶几底，超隐蔽低视角抓拍', '本体藏衣柜也能远程操作'],
    cons: ['挡住目标去路会被目标一脚踹飞并宕机几秒'],
    charges: 1,
    isRC: 'vacuum',
  },
  {
    id: 'mini_drone',
    name: '迷你狗仔无人机',
    slot: 'gadget',
    price: 15000,
    icon: '🚁',
    tagline: 'Tab 切空中航拍，无视隔断家具',
    description: '顶级狗仔空中利器！升空后按 Tab/V 切换高空俯拍视角，轻松翻越半开放隔断俯瞰全场，轻松构图全家福。',
    pros: ['无视地面障碍与隔断，顶级俯拍构图', '轻松把双目标与关键证据一网打尽'],
    cons: ['自带嗡嗡螺旋桨噪音，滞留过近会招致 NPC 扔抱枕防空'],
    charges: 1,
    isRC: 'drone',
  },
];

export const ITEMS_BY_ID: Record<ItemId, ItemDef> = ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ItemId, ItemDef>,
);

export const CAPTURE_ITEMS: ItemDef[] = ITEMS.filter((i) => i.slot === 'capture');
export const GADGET_ITEMS: ItemDef[] = ITEMS.filter((i) => i.slot === 'gadget');

export function getCaptureItem(id: CaptureId): ItemDef {
  return ITEMS_BY_ID[id];
}

export function getGadgetItem(id: GadgetId): ItemDef {
  return ITEMS_BY_ID[id];
}
