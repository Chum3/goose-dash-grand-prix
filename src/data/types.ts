export type ItemSlot = 'capture' | 'gadget';

export type StageId = 'suite_808' | 'office_24f' | 'pool_party';

export interface StageDef {
  id: StageId;
  code: string;
  name: string;
  subtitle: string;
  stars: number;
  bountyMult: number;
  accent: string;
  icon: string;
  highlight: string;
  lootName: string;
  doorbellLabel: string;
  gadgetHint: string;
}

export type CaptureId = 'old_phone' | 'telephoto' | 'silent_shutter' | 'retro_flash';
export type GadgetId =
  | 'rubber_duck'
  | 'banana_peel'
  | 'housekeeping_cart'
  | 'rc_vacuum'
  | 'mini_drone';
export type ItemId = CaptureId | GadgetId;

export interface ItemDef {
  id: ItemId;
  name: string;
  slot: ItemSlot;
  price: number;
  icon: string;
  tagline: string;
  description: string;
  pros: string[];
  cons: string[];
  fov?: number;
  maxShots?: number;
  noiseRadius?: number;
  flashStrength?: number;
  blindDuration?: number;
  swayAmount?: number;
  optimalDistMin?: number;
  optimalDistMax?: number;
  noPanicBonus?: boolean;
  charges?: number;
  isRC?: 'vacuum' | 'drone';
}

export type TwistId = 'classic' | 'misunderstanding' | 'espionage' | 'wrong_room';
export type PersonalityId =
  | 'nearsighted'
  | 'ocd'
  | 'hairline_guardian'
  | 'martial_artist'
  | 'drama_queen';
export type EnvironmentId = 'blackout' | 'waxed_floor' | 'thunderstorm' | 'strict_patrol';
export type ModifierPool = 'twist' | 'personality' | 'environment';

export interface ModifierDef<T extends string = string> {
  id: T;
  pool: ModifierPool;
  name: string;
  shortTag: string;
  description: string;
  multiplier: number;
  weight: number;
  icon: string;
  accent: string;
}

export interface ActiveContract {
  stage: StageDef;
  twist: ModifierDef<TwistId>;
  personality: ModifierDef<PersonalityId>;
  environment: ModifierDef<EnvironmentId>;
  totalMultiplier: number;
}

export interface PhotoTags {
  targetA: boolean;
  targetB: boolean;
  targetAFront: boolean;
  targetBFront: boolean;
  bothTargets: boolean;
  evidence: boolean;
  guardInFrame: boolean;
  deliveryInFrame: boolean;
  familyPhoto: boolean;
  extremePanic: boolean;
  closeDanger: boolean;
  slippedAirborne: boolean;
  brokenVasePanic: boolean;
  hairPanicShot: boolean;
  cryingShot: boolean;
  electrocutedAfro?: boolean;
  poolSplash?: boolean;
  grappleSelfie?: boolean;
  cakeAmbush?: boolean;
  peakTimingBonus?: boolean;
  disasterArt: boolean;
  shotFromRC: 'vacuum' | 'drone' | null;
}

export type PhotoFilterMode = 'standard' | 'noir' | 'nightvision' | 'comic';

export interface StuntMissionDef {
  id: string;
  icon: string;
  title: string;
  shortDesc: string;
  reward: number;
}

export interface PhotoScoreBreakdown {
  baseTargetScore: number;
  frontFaceBonus: number;
  bothTargetsBonus: number;
  evidenceBonus: number;
  compositionBonus: number;
  extremePanicBonus: number;
  totalScore: number;
  labels: string[];
}

export interface CapturedPhoto {
  dataUrl: string;
  timestamp: number;
  score: PhotoScoreBreakdown;
  tags: PhotoTags;
  captureDevice: CaptureId;
}

export interface RunSummary {
  outcome: 'escaped' | 'caught';
  caughtReason?: string;
  contract: ActiveContract;
  bestPhoto: CapturedPhoto | null;
  allPhotos?: CapturedPhoto[];
  allPhotosCount: number;
  maxPrankCombo?: number;
  completedStunts?: StuntMissionDef[];
  triggeredChaseAlert: boolean;
  maxAlertProgress: number;
  brokenVasesCount: number;
  stoleHighValueLoot: boolean;
  foundHiddenReceipt: boolean;
  slippedNpcCount: number;
  durationSec: number;
}

export interface ChallengeDef {
  id: string;
  name: string;
  description: string;
  hiddenHint?: string;
  reward: number;
  hidden: boolean;
  icon: string;
  check: (run: RunSummary) => boolean;
}

export type HeadlineCategory =
  | 'perfect'
  | 'extreme'
  | 'disaster'
  | 'twist'
  | 'viral'
  | 'caught'
  | 'normal';

export interface HeadlineDef {
  id: string;
  title: string;
  subtitle: string;
  stamp: string;
  category: HeadlineCategory;
  priority: number;
  match: (run: RunSummary) => boolean;
}

export interface NetizenComment {
  user: string;
  avatar: string;
  text: string;
  likes: number;
}

export type PhotoRank = 'S+' | 'S' | 'A' | 'B' | 'C' | '翻车王';

export interface SettlementResult {
  run: RunSummary;
  headline: HeadlineDef;
  rank: PhotoRank;
  comments: NetizenComment[];
  isNewHeadline: boolean;
  newlyCompletedChallenges: ChallengeDef[];
  basePhotoIncome: number;
  stuntBonus: number;
  challengeBonus: number;
  viralBonus: number;
  lootBonus: number;
  conscienceBonus: number;
  propertyDamagePenalty: number;
  awkwardPenalty: number;
  consolationFee: number;
  finalIncome: number;
  newTotalCash: number;
}

export interface SavedPhotoEntry {
  id: string;
  dataUrl: string;
  headlineTitle: string;
  stageName: string;
  rank: PhotoRank;
  score: number;
  dateStr: string;
  tags: string[];
  outcome: 'escaped' | 'caught';
}

export interface SaveData {
  version: number;
  cash: number;
  ownedItems: ItemId[];
  loadout: {
    capture: CaptureId;
    gadgets: GadgetId[];
  };
  completedChallenges: string[];
  unlockedHeadlines: string[];
  album: SavedPhotoEntry[];
  totalRuns: number;
  totalEscapes: number;
  lifetimeEarnings?: number;
}
