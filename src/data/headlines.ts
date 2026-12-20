import type { HeadlineDef, NetizenComment, PhotoRank, RunSummary } from './types';

export const HEADLINES: HeadlineDef[] = [
  // ==================== 被捕失败类 (Caught — 4 条) ====================
  {
    id: 'caught_slipper',
    title: '震惊！偷拍者反被拖鞋拍晕',
    subtitle: '808 房内传出清脆回响，某知名狗仔的职业生涯止步于一只 42 码酒店棉拖。',
    stamp: '当场社死',
    category: 'caught',
    priority: 100,
    match: (r) => r.outcome === 'caught' && r.contract.personality.id === 'martial_artist',
  },
  {
    id: 'caught_guard',
    title: '五星级酒店安保立大功：走廊擒获野生狗仔',
    subtitle: '保安大哥表示：“他推着保洁车举单反的样子实在太可疑了，我不抓他抓谁？”',
    stamp: '喜提银手镯',
    category: 'caught',
    priority: 95,
    match: (r) => r.outcome === 'caught' && Boolean(r.caughtReason?.includes('保安')),
  },
  {
    id: 'caught_espionage',
    title: '离奇失踪？808 房狗仔误闯特工密谈现场',
    subtitle: '相机储存卡已被格式化，当事人只拿到一笔封口打车费和一张热敷眼罩。',
    stamp: '机密抹除',
    category: 'caught',
    priority: 94,
    match: (r) => r.outcome === 'caught' && r.contract.twist.id === 'espionage',
  },
  {
    id: 'caught_generic',
    title: '出师未捷机先没！808 房偷拍惨遭反杀',
    subtitle: '目标夺走相机后顺手给狗仔拍了张鼻青脸肿自拍，并热情送上了退房服务。',
    stamp: '相机被抢',
    category: 'caught',
    priority: 90,
    match: (r) => r.outcome === 'caught',
  },

  // ==================== 碎花瓶与物理爆款类 (Viral — 12 条) ====================
  {
    id: 'viral_grapple_selfie',
    title: '逆天反杀！狗仔被按倒瞬间贴脸盲闪拍下顶流怒目鼻孔神照',
    subtitle: '高清广角怼脸实拍：暴怒睫毛根根分明，当事人气到当场宣布退出热搜！',
    stamp: '贴脸反杀',
    category: 'viral',
    priority: 94,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.grappleSelfie),
  },
  {
    id: 'viral_cake_assassin',
    title: '生日惊魂！808 房三层蛋糕突然炸出野生狗仔吓飞顶流',
    subtitle: '酒店烘焙师委屈声明：配方里真的只放了奶油和草莓，没放带单反的男人！',
    stamp: '蛋糕刺客',
    category: 'viral',
    priority: 93,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.cakeAmbush),
  },
  {
    id: 'viral_electrocuted_afro',
    title: '发廊倒闭预警！808 房顶流湿身触电炸出史诗级非洲爆炸头',
    subtitle: '高清无码实拍曝光：十万伏特自然卷自带焦香黑烟，造型师连夜辞职！',
    stamp: '十万伏特',
    category: 'viral',
    priority: 92,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.electrocutedAfro),
  },
  {
    id: 'viral_pool_splash',
    title: '年度爆笑跳水！顶流套着小黄鸭泳圈在 808 无边泳池疯狂扑腾',
    subtitle: '火烈鸟游泳圈旁惊现落汤顶流，据目击者称跳水前嘴里还在往外喷火！',
    stamp: '泳池名画',
    category: 'viral',
    priority: 91,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.poolSplash),
  },
  {
    id: 'viral_combo_nuke',
    title: '社死连环核爆！狗仔狂叠整蛊连招把 808 豪宅变成喜剧片场',
    subtitle: '奶油派、迪斯科、爆米花、泡泡海齐飞——热搜榜前十被同一场偷拍彻底霸屏！',
    stamp: '热搜核爆',
    category: 'viral',
    priority: 89,
    match: (r) => r.outcome === 'escaped' && (r.maxPrankCombo ?? 0) >= 3 && (r.bestPhoto?.score.totalScore ?? 0) >= 650,
  },
  {
    id: 'viral_broken_vase',
    title: '瓷片横飞！808 房天价花瓶碎裂瞬间定格绝世惊恐脸',
    subtitle: '虽然赔了酒店两百块维修费，但这张自带电影质感的表情包已血洗热搜榜首！',
    stamp: '爆款出圈',
    category: 'viral',
    priority: 88,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.brokenVasePanic),
  },
  {
    id: 'viral_banana_airborne',
    title: '牛顿连夜辞职！808 房顶流踩香蕉皮原地起飞实拍',
    subtitle: '业内摄影师盛赞：滞空高度 1.4 米，旋转角度堪比花样滑冰冬奥金牌。',
    stamp: '物理喜剧',
    category: 'viral',
    priority: 87,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.slippedAirborne),
  },
  {
    id: 'viral_family_photo',
    title: '808 房惊现世纪全家福：顶流、绯闻对象、保安与外卖员同框！',
    subtitle: '画面过于热闹，吃瓜群众一时分不清到底是恋情曝光还是酒店年度团建。',
    stamp: '世纪同框',
    category: 'viral',
    priority: 86,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.familyPhoto),
  },
  {
    id: 'viral_hairline',
    title: '发际线危机！808 房神秘人物闪光灯下痛失假发',
    subtitle: '比恋情更震撼的真相浮出水面——原来那头浓密秀发是可拆卸磁吸款！',
    stamp: '头等大事',
    category: 'viral',
    priority: 84,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.hairPanicShot),
  },
  {
    id: 'viral_drama_cry',
    title: '演技炸裂！808 房目标被拍后当场抱膝飙泪引来全楼围观',
    subtitle: '哭声穿透三层隔音玻璃，隔壁住客误以为酒店免费放映八点档苦情大戏。',
    stamp: '戏精本精',
    category: 'viral',
    priority: 83,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.cryingShot),
  },
  {
    id: 'viral_vase_chaos',
    title: '拆迁办式偷拍！侦探逃生途中连撞多件酒店古董瓷器',
    subtitle: '大堂经理含泪清点碎片：“这哪是狗仔，这分明是来搞室内爆破的！”',
    stamp: '赔款警告',
    category: 'viral',
    priority: 62,
    match: (r) => r.outcome === 'escaped' && r.brokenVasesCount >= 2,
  },

  // ==================== 剧本反转类 (Twist — 7 条) ====================
  {
    id: 'twist_misunderstanding_conscience',
    title: '反转暖闻！侦探发现隐藏收据后拒发黑料，揭秘 808 房惊喜派对',
    subtitle: '原来不是出轨，而是偷偷筹备的生日惊喜！委托人感动加钱，行业良心值拉满。',
    stamp: '良心侦探',
    category: 'twist',
    priority: 85,
    match: (r) =>
      r.outcome === 'escaped' &&
      r.contract.twist.id === 'misunderstanding' &&
      r.foundHiddenReceipt,
  },
  {
    id: 'twist_misunderstanding_oops',
    title: '大型社死乌龙！狗仔把生日惊喜当绯闻乱爆惨遭索赔',
    subtitle: '当事人晒出蛋糕店小票怒斥造谣，本刊编辑连夜倒贴尴尬误伤费并公开滑跪。',
    stamp: '乌龙翻车',
    category: 'twist',
    priority: 85,
    match: (r) =>
      r.outcome === 'escaped' &&
      r.contract.twist.id === 'misunderstanding' &&
      !r.foundHiddenReceipt &&
      Boolean(r.bestPhoto && (r.bestPhoto.tags.targetA || r.bestPhoto.tags.targetB)),
  },
  {
    id: 'twist_espionage_scoop',
    title: '娱乐版改发国际版！808 房红色机密 U 盘交易铁证曝光',
    subtitle: '本来只想拍个八卦，结果顺手破获了年度商业谍战大案，赏金直接翻倍！',
    stamp: '绝密铁证',
    category: 'twist',
    priority: 82,
    match: (r) =>
      r.outcome === 'escaped' &&
      r.contract.twist.id === 'espionage' &&
      Boolean(r.bestPhoto?.tags.evidence),
  },
  {
    id: 'twist_espionage_escape',
    title: '密室惊魂！狗仔在重重围堵下从谍战现场全身而退',
    subtitle: '虽然差点被保安和神秘人包饺子，但成功把底片带出 808 房已是传奇。',
    stamp: '绝地逃生',
    category: 'twist',
    priority: 64,
    match: (r) => r.outcome === 'escaped' && r.contract.twist.id === 'espionage',
  },
  {
    id: 'twist_chicken_feast',
    title: '自律人设崩塌！808 房深夜惊现全家桶炸鸡狂炫现场',
    subtitle: '白天直播只吃三片生菜叶，半夜套房满嘴脆皮鸡油——粉丝直呼“这也太真实了”！',
    stamp: '深夜放毒',
    category: 'twist',
    priority: 81,
    match: (r) =>
      r.outcome === 'escaped' &&
      r.contract.twist.id === 'wrong_room' &&
      Boolean(r.bestPhoto?.tags.evidence),
  },
  {
    id: 'twist_chicken_smell',
    title: '走错房间？侦探潜入 808 房只闻到满屋蒜香炸鸡味',
    subtitle: '当事人一边啃鸡翅一边疑惑地看着镜头：“哥们，你要不要也来一块？”',
    stamp: '走错片场',
    category: 'twist',
    priority: 63,
    match: (r) => r.outcome === 'escaped' && r.contract.twist.id === 'wrong_room',
  },
  {
    id: 'twist_sticky_fingers',
    title: '拍八卦还是搞副业？808 房纯金招财猫离奇失踪案',
    subtitle: '照片交了，套房里的限量招财猫也跟着侦探一起坐电梯下楼了。',
    stamp: '顺手牵羊',
    category: 'viral',
    priority: 68,
    match: (r) => r.outcome === 'escaped' && r.stoleHighValueLoot,
  },

  // ==================== 翻车糊图 / 抽象艺术类 (Disaster — 5 条) ====================
  {
    id: 'disaster_bedside_lamp',
    title: '重金聘请的侦探在 808 房潜心考察床头灯',
    subtitle: '委托人盯着高清灯罩照片陷入长达三分钟的沉默：“这灯确实挺复古的哈。”',
    stamp: '翻车艺术',
    category: 'disaster',
    priority: 80,
    match: (r) =>
      r.outcome === 'escaped' &&
      Boolean(r.bestPhoto?.tags.disasterArt) &&
      r.contract.environment.id !== 'blackout',
  },
  {
    id: 'disaster_blackout_art',
    title: '极简主义摄影展：《停电 808 房的一抹漆黑》',
    subtitle: '评审团高度赞扬了这份纯粹的黑色构图，并建议侦探下次记得买个闪光灯。',
    stamp: '一片漆黑',
    category: 'disaster',
    priority: 81,
    match: (r) =>
      r.outcome === 'escaped' &&
      Boolean(r.bestPhoto?.tags.disasterArt) &&
      r.contract.environment.id === 'blackout',
  },
  {
    id: 'disaster_no_photo',
    title: '白跑一趟！侦探 808 房一日游居然一张照片都没按',
    subtitle: '据本人辩称：“我主要是进去感受一下五星级套房的空气湿度。”',
    stamp: '空手而归',
    category: 'disaster',
    priority: 82,
    match: (r) => r.outcome === 'escaped' && !r.bestPhoto,
  },
  {
    id: 'disaster_low_rc',
    title: '床底灰尘深度调研报告：扫地机视角迷失 808 房',
    subtitle: '没拍到明星正脸，倒是帮酒店保洁阿姨发现了床底下三只失踪袜子。',
    stamp: '低空翻车',
    category: 'disaster',
    priority: 79,
    match: (r) =>
      r.outcome === 'escaped' &&
      Boolean(r.bestPhoto?.tags.disasterArt && r.bestPhoto.tags.shotFromRC === 'vacuum'),
  },
  {
    id: 'disaster_ceiling',
    title: '震惊！某狗仔花费巨资只为给酒店水晶吊灯拍写真',
    subtitle: '构图端正、曝光精准、主体明确——唯一的缺点是画面里一个活人都没有。',
    stamp: '室内装潢',
    category: 'disaster',
    priority: 78,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.disasterArt),
  },

  // ==================== 极限惊恐类 (Extreme — 3 条) ====================
  {
    id: 'extreme_knife_edge',
    title: '贴脸开大！不足两米绝命抓拍，目标狰狞表情高清直出',
    subtitle: '这已不是偷拍，这是把镜头直接怼进鼻孔的战地记者级操作！',
    stamp: '刀尖舔血',
    category: 'extreme',
    priority: 77,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.closeDanger),
  },
  {
    id: 'extreme_panic',
    title: '生死时速！808 房目标飞扑瞬间被定格成年度名画',
    subtitle: '从照片里仿佛能听见那声撕心裂肺的“把相机给我留下——！”',
    stamp: '极限抓拍',
    category: 'extreme',
    priority: 74,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.extremePanic),
  },
  {
    id: 'extreme_wax_drift',
    title: '808 房秋名山车神！刚打蜡的地板上演惊险漂移逃生',
    subtitle: '狗仔与目标在客厅双双侧滑过弯，连茶几上的抱枕都被尾流吹飞了。',
    stamp: '秋名山逃生',
    category: 'extreme',
    priority: 69,
    match: (r) =>
      r.outcome === 'escaped' &&
      r.contract.environment.id === 'waxed_floor' &&
      r.triggeredChaseAlert,
  },

  // ==================== 满分实锤与常规成片类 (Perfect & Normal — 6 条) ====================
  {
    id: 'perfect_ghost_scoop',
    title: '神鬼莫测！幽灵狗仔零惊动拿下 808 房双人铁证',
    subtitle: '直到登上明早头条，套房里的两位主角还以为昨晚睡得安稳无比。',
    stamp: '幽灵神作',
    category: 'perfect',
    priority: 76,
    match: (r) =>
      r.outcome === 'escaped' &&
      !r.triggeredChaseAlert &&
      Boolean(r.bestPhoto?.tags.bothTargets && r.bestPhoto?.tags.evidence),
  },
  {
    id: 'perfect_drone_aerial',
    title: '天降正义！高空无人机上帝视角完美锁定 808 房大瓜',
    subtitle: '目标抬头怒扔抱枕未果，只能眼睁睁看着四轴飞行器扬长而去。',
    stamp: '空中特写',
    category: 'perfect',
    priority: 73,
    match: (r) =>
      r.outcome === 'escaped' &&
      r.bestPhoto?.tags.shotFromRC === 'drone' &&
      Boolean(r.bestPhoto?.tags.bothTargets),
  },
  {
    id: 'perfect_classic',
    title: '铁证如山！808 房双人同框与关键证物高清曝光',
    subtitle: '构图堪比普利策新闻奖，公关团队连夜加班已开始准备三千字澄清小作文。',
    stamp: '独家实锤',
    category: 'perfect',
    priority: 72,
    match: (r) =>
      r.outcome === 'escaped' &&
      Boolean(r.bestPhoto?.tags.bothTargets && r.bestPhoto?.tags.evidence),
  },
  {
    id: 'normal_both_targets',
    title: '夜会 808！神秘双人深夜同框照流出引发全网猜测',
    subtitle: '虽然没拍全桌面证物，但两位主角的表情已经足够营销号连写十篇长文。',
    stamp: '劲爆绯闻',
    category: 'normal',
    priority: 60,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.bothTargets),
  },
  {
    id: 'normal_single_target',
    title: '独行疑云：808 房惊现熟面孔，另一半身影成谜',
    subtitle: '只拍到其中一位的正/侧脸，网友纷纷放大背景玻璃反光开启列文虎克模式。',
    stamp: '半锤瓜田',
    category: 'normal',
    priority: 50,
    match: (r) =>
      r.outcome === 'escaped' &&
      Boolean(r.bestPhoto && (r.bestPhoto.tags.targetA || r.bestPhoto.tags.targetB)),
  },
  {
    id: 'normal_evidence_only',
    title: '人去桌留证！808 房桌面神秘物品特写引发热议',
    subtitle: '主角刚好躲出镜头外，但桌上的关键证物已经足够让吃瓜群众脑补一整部连续剧。',
    stamp: '关键物证',
    category: 'normal',
    priority: 45,
    match: (r) => r.outcome === 'escaped' && Boolean(r.bestPhoto?.tags.evidence),
  },
];

export function selectHeadline(run: RunSummary): HeadlineDef {
  const sorted = [...HEADLINES].sort((a, b) => b.priority - a.priority);
  const picked = sorted.find((h) => h.match(run)) ?? HEADLINES[HEADLINES.length - 1];
  if (run.contract.stage.id === 'suite_808') return picked;
  // Dynamically adapt location references for Stage 2 (24F Office) & Stage 3 (Pool Party)!
  const loc = run.contract.stage.id === 'office_24f' ? '24楼写字楼' : '顶层泳池派对';
  return {
    ...picked,
    title: picked.title.replace(/808\s*房/g, loc).replace(/808/g, loc),
    subtitle: picked.subtitle.replace(/808\s*房/g, loc).replace(/808/g, loc),
  };
}

export function computePhotoRank(run: RunSummary): PhotoRank {
  if (run.outcome === 'caught') return '翻车王';
  if (!run.bestPhoto || run.bestPhoto.tags.disasterArt) return '翻车王';
  const s = run.bestPhoto.score.totalScore;
  if (s >= 1150) return 'S+';
  if (s >= 880) return 'S';
  if (s >= 620) return 'A';
  if (s >= 380) return 'B';
  return 'C';
}

export function generateNetizenComments(run: RunSummary): NetizenComment[] {
  const pool: NetizenComment[] = [];
  const tags = run.bestPhoto?.tags;

  if (run.outcome === 'caught') {
    pool.push(
      { user: '吃瓜群众小王', avatar: '🍉', text: '哈哈哈狗仔反杀名场面，下次记得带香蕉皮啊哥们！', likes: 9421 },
      { user: '前排卖花生', avatar: '🥜', text: '保安大哥这个擒拿动作标准得能进教材，建议加鸡腿。', likes: 5210 },
      { user: '摄影器材党', avatar: '📷', text: '心疼那台相机，不过起码平台还给了封口打车费，不亏！', likes: 3180 },
    );
    return pool;
  }

  if (tags?.slippedAirborne) {
    pool.push({
      user: '牛顿棺材板按不住',
      avatar: '🍎',
      text: '这个腾空滞空高度我给满分，香蕉皮才是本年度最佳摄影助理！',
      likes: 28410,
    });
  }
  if (tags?.brokenVasePanic) {
    pool.push({
      user: '热搜运营小妹',
      avatar: '🔥',
      text: '碎裂瓷片+惊恐大嘴同框，酒店赔200块但流量赚翻了，年度表情包预定！',
      likes: 19300,
    });
  }
  if (tags?.familyPhoto) {
    pool.push({
      user: '列文虎克本克',
      avatar: '🧐',
      text: '最离谱的是画面里还有保安和外卖小哥，不知道的以为在拍贺岁片！',
      likes: 24500,
    });
  }
  if (tags?.hairPanicShot) {
    pool.push({
      user: '植发机构官方号',
      avatar: '💈',
      text: '别管恋情了！假发飞起来那一瞬间反光刺瞎了我的双眼！',
      likes: 31200,
    });
  }
  if (tags?.cryingShot) {
    pool.push({
      user: '影评人老张',
      avatar: '🎬',
      text: '蹲地飙泪那段爆发力直接吊打去年的偶像剧，奥斯卡欠他一座小金人。',
      likes: 15820,
    });
  }
  if (tags?.closeDanger) {
    pool.push({
      user: '战地记者阿强',
      avatar: '⚡',
      text: '不足两米贴脸开大还能全身而退，摄影师你是开了二段翻滚吗？！',
      likes: 21700,
    });
  }
  if (tags?.disasterArt || !run.bestPhoto) {
    pool.push(
      { user: '室内设计总监', avatar: '🛋️', text: '构图非常克制，完美展现了酒店灯具与壁纸的质感——就是一个人影没有。', likes: 16400 },
      { user: '委托人本人', avatar: '😤', text: '我花重金请你去拍大瓜，你就给我交回来一张灯罩写真？？退钱！', likes: 22900 },
    );
  }
  if (run.contract.twist.id === 'wrong_room' && tags?.evidence) {
    pool.push({
      user: '减脂餐受害者',
      avatar: '🍗',
      text: '白天直播啃菜叶，半夜套房炫全家桶炸鸡！塌房塌得我好饿啊！',
      likes: 27800,
    });
  }
  if (run.contract.twist.id === 'misunderstanding') {
    pool.push(
      run.foundHiddenReceipt
        ? { user: '感动中国观众', avatar: '🎂', text: '查到生日惊喜小票立马改写暖心头条，这才是业界良心狗仔！', likes: 34200 }
        : { user: '法务部实习生', avatar: '⚖️', text: '人家只是准备生日惊喜啊喂！不翻收据就乱爆，误伤费活该哈哈哈！', likes: 18400 },
    );
  }
  if (run.stoleHighValueLoot) {
    pool.push({
      user: '酒店大堂经理',
      avatar: '🐱',
      text: `监控查到了！拍照片顺手把我们镇店「${run.contract.stage.lootName}」揣兜里了是吧？！`,
      likes: 14100,
    });
  }
  if (!run.triggeredChaseAlert && tags && (tags.targetA || tags.targetB)) {
    pool.push({
      user: '潜行游戏老粉',
      avatar: '👻',
      text: '全程零惊动神不知鬼不觉出片，这波幽灵狗仔操作我愿称你为最强！',
      likes: 19650,
    });
  }

  // Fallback lively comments to always fill 3 slots
  const fallbacks: NetizenComment[] = [
    {
      user: '深夜睡不着',
      avatar: '🦉',
      text: `在「${run.contract.stage.name}」拍到这种清晰度的现场照，公关部今晚别想睡了！`,
      likes: 8740,
    },
    {
      user: '显微镜女孩',
      avatar: '🔍',
      text: '放大背景细节我直接笑喷，这绝对是今年最离谱的八卦头条！',
      likes: 6320,
    },
    {
      user: '匿名业内人士',
      avatar: '🕶️',
      text: '刚打听了一下，当事人现在还在满楼找把相机带跑的那个风衣男。',
      likes: 4890,
    },
  ];
  for (const fb of fallbacks) {
    if (pool.length >= 3) break;
    pool.push(fb);
  }
  return pool.slice(0, 3);
}
