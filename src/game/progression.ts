import type { Race, RunState, UnitInstance } from './types';
import { RACE_ORDER } from './units';

export interface UpgradeDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
  levels: { cost: number; desc: string }[];
}

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'team',
    name: 'Warband Banner',
    icon: 'users',
    desc: 'Expand the number of creatures you can command in battle.',
    levels: [
      { cost: 120, desc: 'Warband size 5 → 6' },
      { cost: 260, desc: 'Warband size 6 → 7' },
    ],
  },
  {
    id: 'vitality',
    name: 'Heartstone',
    icon: 'heart',
    desc: 'Gain extra hearts at the start of every campaign and Rift run.',
    levels: [
      { cost: 80, desc: '+1 starting heart (4 total)' },
      { cost: 180, desc: '+1 more starting heart (5 total)' },
    ],
  },
  {
    id: 'warchest',
    name: 'War Chest',
    icon: 'coins',
    desc: 'Carry more gold home from every victory.',
    levels: [
      { cost: 70, desc: '+10% battle gold' },
      { cost: 140, desc: '+20% battle gold' },
      { cost: 240, desc: '+30% battle gold' },
    ],
  },
  {
    id: 'insight',
    name: "Scholar's Tome",
    icon: 'book',
    desc: 'Earn more account experience from every battle.',
    levels: [
      { cost: 60, desc: '+15% battle XP' },
      { cost: 150, desc: '+30% battle XP' },
    ],
  },
  {
    id: 'reroll',
    name: 'Lucky Dice',
    icon: 'dice',
    desc: 'The camp quartermaster offers a cheaper shop reroll.',
    levels: [{ cost: 90, desc: 'Reroll cost reduced by 1 gold (minimum 1)' }],
  },
];

export const UPGRADE_MAP: Record<string, UpgradeDef> = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));

export const BASE_TEAM_SIZE = 5;
export const MAX_TEAM_SIZE = 7;
export const RESERVE_SIZE = 8;

export function getTeamSize(upgrades: Record<string, number>): number {
  return Math.min(MAX_TEAM_SIZE, BASE_TEAM_SIZE + (upgrades.team ?? 0));
}

export function getRunHearts(upgrades: Record<string, number>): number {
  return 3 + (upgrades.vitality ?? 0);
}

export function getRerollCost(upgrades: Record<string, number>): number {
  return Math.max(1, 2 - (upgrades.reroll ?? 0));
}

export function getGoldMult(upgrades: Record<string, number>): number {
  return 1 + 0.1 * (upgrades.warchest ?? 0);
}

export function getXpMult(upgrades: Record<string, number>): number {
  return 1 + 0.15 * (upgrades.insight ?? 0);
}

// ——— Account level ———

export function levelInfo(xp: number): { level: number; into: number; need: number; start: number; next: number; progress: number } {
  let level = 1;
  let start = 0;
  let need = 100;
  while (level < 40 && xp >= start + need) {
    start += need;
    level += 1;
    need = 100 + (level - 1) * 50;
  }
  return { level, into: xp - start, need, start, next: start + need, progress: Math.min(1, (xp - start) / need) };
}

// ——— Race mastery ———

export const MASTERY_NAMES = ['Novice', 'Adept', 'Veteran', 'Elite', 'Master', 'Mythic'];
export const MASTERY_XP = [0, 60, 160, 320, 560, 900];
export const MASTERY_MAX = MASTERY_XP.length - 1;

export function masteryInfo(xp: number): { level: number; name: string; bonus: number; progress: number; into: number; need: number } {
  let level = 0;
  while (level < MASTERY_MAX && xp >= MASTERY_XP[level + 1]) level += 1;
  const start = MASTERY_XP[level];
  const end = level < MASTERY_MAX ? MASTERY_XP[level + 1] : MASTERY_XP[level];
  return {
    level: level + 1,
    name: MASTERY_NAMES[level],
    bonus: level * 0.02,
    progress: level >= MASTERY_MAX ? 1 : Math.min(1, (xp - start) / Math.max(1, end - start)),
    into: xp - start,
    need: Math.max(0, end - start),
  };
}

export function masteryBonus(xp: number): number {
  return masteryInfo(xp).bonus;
}

// ——— Quests ———

export type QuestMetric = 'wins' | 'recruits' | 'battles';

export interface QuestDef {
  id: string;
  name: string;
  desc: string;
  metric: QuestMetric;
  target: number;
  rewardGold: number;
  rewardXp: number;
}

export const QUESTS: QuestDef[] = [
  { id: 'daily_wins', name: 'Taste of Victory', desc: 'Win 2 battles in any mode.', metric: 'wins', target: 2, rewardGold: 45, rewardXp: 30 },
  { id: 'daily_recruits', name: 'Fill the Ranks', desc: 'Recruit 3 creatures from the War Camp shop.', metric: 'recruits', target: 3, rewardGold: 30, rewardXp: 25 },
  { id: 'daily_battles', name: 'Into the Fray', desc: 'Fight 4 battles in any mode.', metric: 'battles', target: 4, rewardGold: 35, rewardXp: 25 },
];

export interface QuestLog {
  date: string;
  progress: Record<string, number>;
  claimed: string[];
}

export interface DailyState {
  lastClaim: string | null;
  streak: number;
}

export const DAILY_REWARDS = [20, 30, 40, 60, 80, 100, 160];

export function dateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function dayDiff(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86400000);
}

export function makeDailyLog(date = dateKey()): QuestLog {
  return { date, progress: {}, claimed: [] };
}

/** Returns the 1-based daily cycle day for display and which reward index that maps to. */
export function dailyPreview(daily: DailyState, today = dateKey()): { canClaim: boolean; nextDay: number; index: number; streakAfter: number } {
  if (daily.lastClaim === today) {
    const nextDay = (daily.streak % 7) + 1;
    return { canClaim: false, nextDay, index: nextDay - 1, streakAfter: daily.streak };
  }
  let streak = daily.streak;
  if (!daily.lastClaim) streak = 0;
  else {
    const diff = dayDiff(daily.lastClaim, today);
    if (diff !== 1) streak = 0;
  }
  const nextStreak = streak + 1;
  const day = ((nextStreak - 1) % 7) + 1;
  return { canClaim: true, nextDay: day, index: day - 1, streakAfter: nextStreak };
}

// ——— Achievements ———

export interface PlayerStats {
  battlesWon: number;
  battlesLost: number;
  pveWins: number;
  arenaMatches: number;
  arenaWins: number;
  peakRating: number;
  unitsBought: number;
  relicsBought: number;
  unitsMerged: number;
  maxStreak: number;
  goldEarned: number;
  /** Number of creature evolutions performed. */
  evolutions: number;
  /** Number of Stage III apex forms reached. */
  apex: number;
}

export interface AchievementView {
  stats: PlayerStats;
  cleared: Record<string, number>;
  discoveredCount: number;
  bossesDefeated: number;
  bestEndless: number;
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  rewardGold: number;
  progress: (v: AchievementView) => { value: number; target: number };
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_blood', name: 'First Blood', desc: 'Win your first battle.', icon: 'swords', rewardGold: 30, progress: (v) => ({ value: v.stats.battlesWon, target: 1 }) },
  { id: 'evolved', name: 'Star-Forged', desc: 'Merge three identical creatures into a star-upgraded beast.', icon: 'sparkles', rewardGold: 40, progress: (v) => ({ value: v.stats.unitsMerged, target: 1 }) },
  { id: 'evolver', name: 'Evolution Adept', desc: 'Evolve a creature into its next form.', icon: 'sparkles', rewardGold: 60, progress: (v) => ({ value: v.stats.evolutions ?? 0, target: 1 }) },
  { id: 'apex', name: 'Apex Ascendant', desc: 'Raise a creature to its Stage III apex form.', icon: 'crown', rewardGold: 150, progress: (v) => ({ value: v.stats.apex ?? 0, target: 1 }) },
  { id: 'steppes', name: 'Steppes Conqueror', desc: 'Defeat Grokmar in the Ashen Steppes.', icon: 'flag', rewardGold: 60, progress: (v) => ({ value: v.cleared.ashen_steppes ?? 0, target: 4 }) },
  { id: 'boss_slayer', name: 'Kingdom Breaker', desc: 'Defeat any realm boss.', icon: 'crown', rewardGold: 50, progress: (v) => ({ value: v.bossesDefeated, target: 1 }) },
  { id: 'collector', name: 'Beast Collector', desc: 'Recruit 12 different creatures.', icon: 'book', rewardGold: 80, progress: (v) => ({ value: v.discoveredCount, target: 12 }) },
  { id: 'arena_first', name: 'Arena Contender', desc: 'Complete an online arena match.', icon: 'trophy', rewardGold: 40, progress: (v) => ({ value: v.stats.arenaMatches, target: 1 }) },
  { id: 'arena_gold', name: 'Golden Gladiator', desc: 'Reach 1250 arena rating in a season.', icon: 'medal', rewardGold: 80, progress: (v) => ({ value: v.stats.peakRating, target: 1250 }) },
  { id: 'rift_10', name: 'Rift Delver', desc: 'Survive 10 waves in the Endless Rift.', icon: 'vortex', rewardGold: 120, progress: (v) => ({ value: v.bestEndless, target: 10 }) },
  { id: 'veteran', name: 'Seasoned Commander', desc: 'Win 25 battles.', icon: 'shield', rewardGold: 100, progress: (v) => ({ value: v.stats.battlesWon, target: 25 }) },
  { id: 'menagerie', name: 'Mythic Menagerie', desc: 'Collect all 900 forms of the 300 species.', icon: 'gem', rewardGold: 500, progress: (v) => ({ value: v.discoveredCount, target: 900 }) },
];

export const ACHIEVEMENT_MAP: Record<string, AchievementDef> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

// ——— Cosmetics (arena themes) ———

export interface ThemeDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  bgTop: string;
  bgBottom: string;
  ground: string;
  tileA: string;
  tileB: string;
  rim: string;
  accent: string;
  glow: string;
  fog: string;
  pillar: string;
  banner: string;
  skyA: string;
  skyB: string;
}

export const THEMES: ThemeDef[] = [
  {
    id: 'sanctum',
    name: 'Sanctum of Embers',
    desc: 'The founding arena. Warm sandstone, bronze braziers, and a midnight sky.',
    price: 0,
    bgTop: '#131b2b', bgBottom: '#070a10', ground: '#3a2c2c', tileA: '#4a3730', tileB: '#2b2529',
    rim: '#c89852', accent: '#f6c76a', glow: '#ffb347', fog: '#120e14', pillar: '#5a4a42', banner: '#8f2f3c', skyA: '#1a2a44', skyB: '#070910',
  },
  {
    id: 'silverleaf',
    name: 'Silverleaf Glade',
    desc: 'An ancient moonlit ring where the trees lean in to listen.',
    price: 180,
    bgTop: '#102a2a', bgBottom: '#06101a', ground: '#243a36', tileA: '#2f4d45', tileB: '#1b2c33',
    rim: '#86c8ab', accent: '#b9ffe0', glow: '#6ff2d0', fog: '#08151a', pillar: '#435d54', banner: '#2e7a68', skyA: '#163b52', skyB: '#060d17',
  },
  {
    id: 'cinder',
    name: 'Cinder Abyss',
    desc: 'Basalt bridges over a lake of slow, bright fire.',
    price: 220,
    bgTop: '#2a1210', bgBottom: '#0d0709', ground: '#33201f', tileA: '#4b2622', tileB: '#22171a',
    rim: '#ff8a3d', accent: '#ffc06b', glow: '#ff5a2e', fog: '#1c0b0b', pillar: '#4a2a27', banner: '#a52a24', skyA: '#3d1615', skyB: '#090507',
  },
  {
    id: 'hollowmere',
    name: 'Hollowmere Crypts',
    desc: 'Pale mist, cold runes, and whispers between the pillars.',
    price: 200,
    bgTop: '#191632', bgBottom: '#07061a', ground: '#262342', tileA: '#34305a', tileB: '#1b1933',
    rim: '#9b8cff', accent: '#c7e6ff', glow: '#8fa8ff', fog: '#0c0b1e', pillar: '#36325a', banner: '#4a3a8a', skyA: '#242a55', skyB: '#070614',
  },
  {
    id: 'drakespire',
    name: 'Drakespire Peak',
    desc: 'A windswept mountaintop forge within reach of dragon wings.',
    price: 240,
    bgTop: '#1e2c3a', bgBottom: '#0c0f14', ground: '#3b3b3a', tileA: '#544741', tileB: '#2a2c32',
    rim: '#ffb45e', accent: '#ffe2a8', glow: '#ff9d3d', fog: '#15161a', pillar: '#4f4a4a', banner: '#9a3a28', skyA: '#4a3540', skyB: '#0b0d14',
  },
  {
    id: 'titanforge',
    name: 'Runebound Vault',
    desc: 'The first forge, lit by a rune core that has never gone dark.',
    price: 260,
    bgTop: '#13252a', bgBottom: '#071014', ground: '#273538', tileA: '#32474a', tileB: '#1b282c',
    rim: '#e0b45f', accent: '#9fe8ff', glow: '#6fdcff', fog: '#0a1618', pillar: '#405256', banner: '#8f6a32', skyA: '#1d3e4a', skyB: '#071015',
  },
  {
    id: 'umbral',
    name: 'Umbral Court',
    desc: 'An obsidian throne hall for commanders who have nothing left to prove.',
    price: 320,
    bgTop: '#24132e', bgBottom: '#08050f', ground: '#2a2038', tileA: '#3a2a4d', tileB: '#1a1526',
    rim: '#f0b45a', accent: '#ffd88a', glow: '#c27dff', fog: '#120a1c', pillar: '#3c2e52', banner: '#5a2c7a', skyA: '#341c45', skyB: '#08050f',
  },
];

export const THEME_MAP: Record<string, ThemeDef> = Object.fromEntries(THEMES.map((t) => [t.id, t]));

// ——— Arena ranks & season ———

export interface ArenaTier {
  id: string;
  name: string;
  min: number;
  color: string;
  color2: string;
  icon: string;
  rewardGold: number;
}

export const ARENA_TIERS: ArenaTier[] = [
  { id: 'bronze', name: 'Bronze', min: 1000, color: '#c98a5a', color2: '#7a4f35', icon: 'shield', rewardGold: 25 },
  { id: 'silver', name: 'Silver', min: 1100, color: '#cfd8e3', color2: '#7d8a99', icon: 'shield', rewardGold: 50 },
  { id: 'gold', name: 'Gold', min: 1250, color: '#ffd36b', color2: '#b07a24', icon: 'medal', rewardGold: 90 },
  { id: 'platinum', name: 'Platinum', min: 1400, color: '#8ef0e0', color2: '#3a8a8a', icon: 'gem', rewardGold: 140 },
  { id: 'diamond', name: 'Diamond', min: 1550, color: '#8fc8ff', color2: '#3a62b0', icon: 'diamond', rewardGold: 210 },
  { id: 'mythic', name: 'Mythic', min: 1750, color: '#e0a3ff', color2: '#7a2fb0', icon: 'crown', rewardGold: 320 },
];

export const SEASON = {
  id: 's1',
  name: 'Season I · Emberfall',
  endsAt: '2027-01-31T23:59:59Z',
};

export function getArenaTier(rating: number): ArenaTier {
  let out = ARENA_TIERS[0];
  for (const tier of ARENA_TIERS) if (rating >= tier.min) out = tier;
  return out;
}

export function getNextArenaTier(rating: number): ArenaTier | null {
  for (const tier of ARENA_TIERS) if (tier.min > rating) return tier;
  return null;
}

// ——— Saved types ———

export interface Preset {
  name: string;
  team: (UnitInstance | null)[];
}

export interface CampaignProgress {
  cleared: Record<string, number>;
  bossesDefeated: number;
  runsCompleted: number;
  bestEndless: number;
  run: RunState | null;
}

export interface CosmeticState {
  owned: string[];
  activeTheme: string;
}

export interface SettingsState {
  sound: boolean;
  quality: 'auto' | 'low' | 'medium' | 'high';
  cameraShake: boolean;
}

export interface AchievementState {
  claimed: string[];
}

export interface SeasonState {
  claimed: string[];
}

export function ensureMasteryRecord(value: unknown): Record<Race, number> {
  const src = (value ?? {}) as Partial<Record<Race, number>>;
  return RACE_ORDER.reduce(
    (acc, race) => {
      acc[race] = typeof src[race] === 'number' ? src[race] : 0;
      return acc;
    },
    {} as Record<Race, number>,
  );
}
