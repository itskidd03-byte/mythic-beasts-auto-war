import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ARTIFACT_MAP, ARTIFACTS } from '../game/artifacts';
import { REALM_MAP, activeSnapshotFromTeam, endlessModifier, generateCampaignBlueprint, generateEndlessBlueprint, campaignRewards, endlessRewards, isRealmUnlocked } from '../game/campaign';
import { BattleEngine, simulateBattle } from '../game/engine';
import {
  ACHIEVEMENT_MAP,
  ACHIEVEMENTS,
  ARENA_TIERS,
  DAILY_REWARDS,
  MASTERY_XP,
  QUESTS,
  SEASON,
  THEME_MAP,
  UPGRADE_MAP,
  dailyPreview,
  dateKey,
  getRerollCost,
  getRunHearts,
  getTeamSize,
  getArenaTier,
  getGoldMult,
  getXpMult,
  levelInfo,
  makeDailyLog,
  masteryBonus,
  type AchievementView,
  type CampaignProgress,
  type CosmeticState,
  type DailyState,
  type PlayerStats,
  type Preset,
  type QuestLog,
  type QuestMetric,
  type SettingsState,
} from '../game/progression';
import { RNG, hashString, newSeed, randomHex, uid as makeUid } from '../game/rng';
import {
  countCopies,
  availableShopUnits,
  buildCombatStats,
  raceCounts,
  rollShop,
  sanitizeSnapshot,
  sellValue,
  snapshotsFromTeam,
  warbandPower,
} from '../game/team';
import type {
  ArtifactDef,
  BattleConfig,
  BattleContext,
  BattleOutcome,
  BattleResultData,
  BattleSideSetup,
  CombatantSetup,
  Race,
  RunState,
  Screen,
  ShopState,
  Side,
  Star,
  TeamSnapshot,
  UnitInstance,
} from '../game/types';
import { RACE_ORDER, SHOP_UNITS, STARTER_IDS, UNIT_MAP } from '../game/units';
import {
  isOnlineConfigured,
  onlineFindOpponents,
  onlineGetProfile,
  onlineLeaderboard,
  onlineRecentMatches,
  onlineRegister,
  onlineReportMatch,
  onlineSaveTeam,
  type ArenaProfile,
  type LadderEntry,
  type RecentMatch,
  type ReplayPayload,
  type RivalEntry,
} from '../lib/online';

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'gold' | 'danger';
}

export interface ArenaState {
  ladder: LadderEntry[];
  rivals: RivalEntry[];
  recent: RecentMatch[];
  loaded: boolean;
  loading: boolean;
  error: string | null;
}

export interface OnlineState {
  playerId: string | null;
  secret: string | null;
  name: string;
  profile: ArenaProfile | null;
  loading: boolean;
  error: string | null;
}

export interface PendingArenaReport {
  id: string;
  opponentId: string;
  win: boolean;
  seed: number;
  replay: ReplayPayload;
  beforeRating: number;
}

export interface GameState {
  // transient
  screen: Screen;
  selectedRealmId: string;
  battle: BattleConfig | null;
  battleResult: BattleResultData | null;
  pendingArenaReport: PendingArenaReport | null;
  toasts: Toast[];
  // account (persisted)
  name: string;
  xp: number;
  gold: number;
  /** Evolution Motes: currency spent to evolve creatures. */
  motes: number;
  team: (UnitInstance | null)[];
  reserve: (UnitInstance | null)[];
  artifacts: Record<string, number>;
  upgrades: Record<string, number>;
  presets: Preset[];
  campaign: CampaignProgress;
  discovered: string[];
  mastery: Record<Race, number>;
  achievementsClaimed: string[];
  quests: QuestLog;
  daily: DailyState;
  cosmetics: CosmeticState;
  seasonRewardsClaimed: string[];
  stats: PlayerStats;
  settings: SettingsState;
  // online (partly persisted)
  online: OnlineState;
  arena: ArenaState;

  // actions
  go: (screen: Screen) => void;
  selectRealm: (realmId: string) => void;
  pushToast: (text: string, tone?: Toast['tone']) => void;
  removeToast: (id: number) => void;
  ensureFreshDay: () => void;
  claimDaily: () => void;
  buyUpgrade: (id: string) => void;
  buyRelicWithGold: (id: string) => void;
  claimQuest: (id: string) => void;
  claimAchievement: (id: string) => void;
  buyTheme: (id: string) => void;
  equipTheme: (id: string) => void;
  claimSeasonReward: (tierId: string) => void;
  savePreset: (index: number) => void;
  loadPreset: (index: number) => void;
  swapTeamSlots: (a: number, b: number) => void;
  moveToReserve: (slot: number) => void;
  deployFromReserve: (reserveIndex: number, targetSlot?: number) => void;
  sellUnit: (zone: 'team' | 'reserve', index: number) => void;
  equipArtifact: (targetUid: string, artifactId: string | null) => void;
  /** Evolve one owned creature to its next stage (needs evolution XP + Motes). */
  evolveUnit: (uid: string) => void;
  startRun: (mode: 'campaign' | 'endless', kingdomId?: string) => void;
  abandonRun: () => void;
  buyUnit: (offerIndex: number) => void;
  buyShopRelic: (offerIndex: number) => void;
  rerollShop: () => void;
  toggleShopLock: () => void;
  startCampaignBattle: () => void;
  startEndlessBattle: () => void;
  challengeOpponent: (rival: RivalEntry) => Promise<void>;
  replayMatch: (match: RecentMatch) => void;
  settleBattle: (outcome: BattleOutcome) => void;
  openChest: () => void;
  submitPendingArenaReport: (report: PendingArenaReport) => Promise<void>;
  retryArenaReport: () => void;
  continueAfterBattle: () => void;
  initArena: () => Promise<void>;
  restoreArena: () => Promise<void>;
  refreshArena: () => Promise<void>;
  updateDefense: (rename?: string) => Promise<boolean>;
  resetProgress: () => void;
  setSetting: <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => void;
}

let toastSeq = 1;

function emptyTeam(): (UnitInstance | null)[] {
  return [null, null, null, null, null, null, null];
}

function emptyReserve(): (UnitInstance | null)[] {
  return [null, null, null, null, null, null, null, null];
}

function starterInstance(unitId: string, slot: number, prefix = 'start'): UnitInstance {
  return { uid: `${prefix}_${unitId}`, unitId, star: 1, artifactId: null };
}

export function starterTeam(): (UnitInstance | null)[] {
  const team = emptyTeam();
  STARTER_IDS.forEach((unitId, i) => {
    if (i < 5) team[i] = { ...starterInstance(unitId, i), evoXp: 0 };
  });
  return team;
}

function freshProgress(keepName = false): Pick<
  GameState,
  'name' | 'xp' | 'gold' | 'motes' | 'team' | 'reserve' | 'artifacts' | 'upgrades' | 'presets' | 'campaign' | 'discovered' | 'mastery' | 'achievementsClaimed' | 'quests' | 'daily' | 'cosmetics' | 'seasonRewardsClaimed' | 'stats' | 'settings'
> {
  const team = starterTeam();
  const presetTeam = team.map((inst) => (inst ? { ...inst, uid: `preset_${inst.unitId}` } : null));
  return {
    name: keepName ? '' : 'Wanderer',
    xp: 0,
    gold: 45,
    motes: 30,
    team,
    reserve: emptyReserve(),
    artifacts: {},
    upgrades: {},
    presets: [
      { name: 'Preset A', team: presetTeam },
      { name: 'Preset B', team: emptyTeam() },
    ],
    campaign: { cleared: {}, bossesDefeated: 0, runsCompleted: 0, bestEndless: 0, run: null },
    discovered: [...STARTER_IDS],
    mastery: { orc: 0, elf: 0, demon: 0, phantom: 0, dragon: 0, golem: 0 },
    achievementsClaimed: [],
    quests: makeDailyLog(),
    daily: { lastClaim: null, streak: 0 },
    cosmetics: { owned: ['sanctum'], activeTheme: 'sanctum' },
    seasonRewardsClaimed: [],
    stats: {
      battlesWon: 0,
      battlesLost: 0,
      pveWins: 0,
      arenaMatches: 0,
      arenaWins: 0,
      peakRating: 0,
      unitsBought: 0,
      relicsBought: 0,
      unitsMerged: 0,
      maxStreak: 0,
      goldEarned: 0,
      evolutions: 0,
      apex: 0,
    },
    settings: { sound: true, quality: 'auto', cameraShake: true },
  };
}

function xpResult(xpBefore: number, gain: number): { xp: number; levelBefore: number; levelAfter: number; bonusGold: number; unlocked: typeof SHOP_UNITS } {
  const levelBefore = levelInfo(xpBefore).level;
  const xp = Math.max(0, xpBefore + Math.max(0, Math.round(gain)));
  const levelAfter = levelInfo(xp).level;
  const gained = Math.max(0, levelAfter - levelBefore);
  return {
    xp,
    levelBefore,
    levelAfter,
    bonusGold: gained * 15,
    unlocked: gained > 0 ? SHOP_UNITS.filter((u) => u.unlockLevel > levelBefore && u.unlockLevel <= levelAfter) : [],
  };
}

function addQuestProgress(log: QuestLog, deltas: Partial<Record<QuestMetric, number>>): QuestLog {
  const today = dateKey();
  const base = log.date === today ? log : makeDailyLog(today);
  const progress = { ...base.progress };
  for (const q of QUESTS) {
    const add = deltas[q.metric] ?? 0;
    if (add > 0) {
      const cur = progress[q.id] ?? 0;
      if (cur < q.target) progress[q.id] = Math.min(q.target, cur + add);
    }
  }
  return { date: today, progress, claimed: [...base.claimed] };
}

function findOpenSlot(team: (UnitInstance | null)[], reserve: (UnitInstance | null)[], teamSize: number): { zone: 'team' | 'reserve'; index: number } | null {
  for (let i = 0; i < teamSize; i++) if (!team[i]) return { zone: 'team', index: i };
  for (let i = 0; i < reserve.length; i++) if (!reserve[i]) return { zone: 'reserve', index: i };
  return null;
}

/** Three identical creatures at the same star merge into one at the next star. Repeats while possible. */
function mergeGroups(
  teamIn: (UnitInstance | null)[],
  reserveIn: (UnitInstance | null)[],
  artifactsIn: Record<string, number>,
  teamSize: number,
): { team: (UnitInstance | null)[]; reserve: (UnitInstance | null)[]; artifacts: Record<string, number>; merges: string[] } {
  const team = [...teamIn];
  const reserve = [...reserveIn];
  const artifacts = { ...artifactsIn };
  const merges: string[] = [];
  let guard = 0;
  let changed = true;
  while (changed && guard < 24) {
    changed = false;
    guard += 1;
    for (const star of [1, 2] as const) {
      const groups = new Map<string, { zone: 'team' | 'reserve'; index: number; inst: UnitInstance }[]>();
      for (let i = 0; i < teamSize; i++) {
        const inst = team[i];
        if (inst && inst.star === star) {
          const list = groups.get(inst.unitId) ?? [];
          list.push({ zone: 'team', index: i, inst });
          groups.set(inst.unitId, list);
        }
      }
      for (let i = 0; i < reserve.length; i++) {
        const inst = reserve[i];
        if (inst && inst.star === star) {
          const list = groups.get(inst.unitId) ?? [];
          list.push({ zone: 'reserve', index: i, inst });
          groups.set(inst.unitId, list);
        }
      }
      for (const [unitId, group] of groups) {
        if (group.length < 3) continue;
        const [a, b, c] = group;
        for (const g of [b, c]) {
          if (g.inst.artifactId) artifacts[g.inst.artifactId] = (artifacts[g.inst.artifactId] ?? 0) + 1;
          if (g.zone === 'team') team[g.index] = null;
          else reserve[g.index] = null;
        }
        const mergedEvoXp = Math.max(a.inst.evoXp ?? 0, b.inst.evoXp ?? 0, c.inst.evoXp ?? 0);
        const merged: UnitInstance = { uid: a.inst.uid, unitId, star: (star + 1) as Star, artifactId: a.inst.artifactId ?? null, evoXp: mergedEvoXp };
        if (a.zone === 'team') team[a.index] = merged;
        else reserve[a.index] = merged;
        merges.push(`${UNIT_MAP[unitId]?.name ?? unitId} ★${star + 1}`);
        changed = true;
        break;
      }
      if (changed) break;
    }
  }
  return { team, reserve, artifacts, merges };
}

function cleanPlayerName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9 _-]/g, '').trim().slice(0, 20);
  return cleaned.length >= 2 ? cleaned : 'Wanderer';
}

function masteryMap(mastery: Record<Race, number>): Partial<Record<Race, number>> {
  const out: Partial<Record<Race, number>> = {};
  for (const race of RACE_ORDER) out[race] = masteryBonus(mastery[race] ?? 0);
  return out;
}

function playerSideFromTeam(team: (UnitInstance | null)[], teamSize: number, name: string): BattleSideSetup {
  const units: CombatantSetup[] = [];
  for (let i = 0; i < teamSize; i++) {
    const inst = team[i];
    if (!inst) continue;
    units.push({ uid: `p_${inst.uid}`, unitId: inst.unitId, star: inst.star, artifactId: inst.artifactId ?? null, slot: i });
  }
  return { name, units };
}

function setupsFromSnapshot(snaps: TeamSnapshot[], prefix: 'p' | 'e'): CombatantSetup[] {
  return snaps.map((t, i) => ({
    uid: `${prefix}_r${i}_${t.slot}`,
    unitId: t.unitId,
    star: t.star,
    artifactId: t.artifactId ?? null,
    slot: t.slot,
  }));
}

function snapshotFromSetup(units: CombatantSetup[]): TeamSnapshot[] {
  return units.map((u) => ({ unitId: u.unitId, star: u.star, artifactId: u.artifactId ?? null, slot: u.slot }));
}

function placementFromDistance(units: { slot: number }[]): number {
  return units.reduce((best, u) => Math.max(best, u.slot >= 3 ? u.slot - 3 : 0), 0);
}

const initialProgress = freshProgress();

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      screen: 'home',
      selectedRealmId: 'ashen_steppes',
      battle: null,
      battleResult: null,
      pendingArenaReport: null,
      toasts: [],
      ...initialProgress,
      online: {
        playerId: null,
        secret: null,
        name: 'Wanderer',
        profile: null,
        loading: false,
        error: null,
      },
      arena: { ladder: [], rivals: [], recent: [], loaded: false, loading: false, error: null },

      go: (screen) => set({ screen }),
      selectRealm: (realmId) => set({ selectedRealmId: realmId }),
      pushToast: (text, tone = 'info') => {
        const id = toastSeq++;
        set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
        window.setTimeout(() => get().removeToast(id), 3600);
      },
      removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
      setSetting: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),

      ensureFreshDay: () => {
        const today = dateKey();
        if (get().quests.date !== today) set((s) => ({ quests: addQuestProgress(s.quests, {}) }));
      },

      claimDaily: () => {
        const s = get();
        const today = dateKey();
        const preview = dailyPreview(s.daily, today);
        if (!preview.canClaim) {
          s.pushToast('Today’s gift is already claimed. Return tomorrow.', 'info');
          return;
        }
        const reward = DAILY_REWARDS[preview.index];
        set({
          gold: s.gold + reward,
          daily: { lastClaim: today, streak: preview.streakAfter },
          stats: { ...s.stats, goldEarned: s.stats.goldEarned + reward },
        });
        s.pushToast(`Day ${preview.nextDay} gift claimed: +${reward} gold.`, 'gold');
      },

      buyUpgrade: (id) => {
        const s = get();
        const def = UPGRADE_MAP[id];
        if (!def) return;
        const level = s.upgrades[id] ?? 0;
        if (level >= def.levels.length) {
          s.pushToast(`${def.name} is already fully upgraded.`, 'info');
          return;
        }
        const cost = def.levels[level].cost;
        if (s.gold < cost) {
          s.pushToast(`Need ${cost - s.gold} more gold for ${def.name}.`, 'danger');
          return;
        }
        set({ gold: s.gold - cost, upgrades: { ...s.upgrades, [id]: level + 1 } });
        s.pushToast(`${def.name} upgraded: ${def.levels[level].desc}.`, 'success');
      },

      buyRelicWithGold: (id) => {
        const s = get();
        const def = ARTIFACT_MAP[id];
        if (!def) return;
        if (s.gold < def.cost) {
          s.pushToast(`Need ${def.cost - s.gold} more gold for ${def.name}.`, 'danger');
          return;
        }
        set({
          gold: s.gold - def.cost,
          artifacts: { ...s.artifacts, [id]: (s.artifacts[id] ?? 0) + 1 },
          stats: { ...s.stats, relicsBought: s.stats.relicsBought + 1 },
        });
        s.pushToast(`${def.name} added to your relic satchel.`, 'gold');
      },

      claimQuest: (id) => {
        get().ensureFreshDay();
        const s = get();
        const def = QUESTS.find((q) => q.id === id);
        if (!def) return;
        const progress = s.quests.progress[id] ?? 0;
        if (s.quests.claimed.includes(id)) return;
        if (progress < def.target) {
          s.pushToast('That quest is not complete yet.', 'info');
          return;
        }
        const xr = xpResult(s.xp, def.rewardXp);
        set({
          quests: { ...s.quests, claimed: [...s.quests.claimed, id] },
          gold: s.gold + def.rewardGold + xr.bonusGold,
          xp: xr.xp,
        });
        s.pushToast(`Quest complete: +${def.rewardGold} gold, +${def.rewardXp} XP.`, 'gold');
        if (xr.levelAfter > xr.levelBefore) s.pushToast(`Level ${xr.levelAfter} reached!`, 'success');
      },

      claimAchievement: (id) => {
        const s = get();
        const def = ACHIEVEMENT_MAP[id];
        if (!def || s.achievementsClaimed.includes(id)) return;
        const view: AchievementView = {
          stats: s.stats,
          cleared: s.campaign.cleared,
          discoveredCount: s.discovered.length,
          bossesDefeated: s.campaign.bossesDefeated,
          bestEndless: s.campaign.bestEndless,
        };
        const { value, target } = def.progress(view);
        if (value < target) {
          s.pushToast('That achievement is not complete yet.', 'info');
          return;
        }
        set({
          achievementsClaimed: [...s.achievementsClaimed, id],
          gold: s.gold + def.rewardGold,
          stats: { ...s.stats, goldEarned: s.stats.goldEarned + def.rewardGold },
        });
        s.pushToast(`Achievement claimed: +${def.rewardGold} gold.`, 'gold');
      },

      buyTheme: (id) => {
        const s = get();
        const theme = THEME_MAP[id];
        if (!theme) return;
        if (s.cosmetics.owned.includes(id)) {
          set({ cosmetics: { ...s.cosmetics, activeTheme: id } });
          s.pushToast(`${theme.name} equipped.`, 'success');
          return;
        }
        if (s.gold < theme.price) {
          s.pushToast(`Need ${theme.price - s.gold} more gold for ${theme.name}.`, 'danger');
          return;
        }
        set({
          gold: s.gold - theme.price,
          cosmetics: { owned: [...s.cosmetics.owned, id], activeTheme: id },
        });
        s.pushToast(`${theme.name} unlocked and equipped.`, 'gold');
      },

      equipTheme: (id) => {
        const s = get();
        if (!s.cosmetics.owned.includes(id)) return;
        set({ cosmetics: { ...s.cosmetics, activeTheme: id } });
        s.pushToast(`${THEME_MAP[id]?.name ?? 'Theme'} equipped.`, 'success');
      },

      claimSeasonReward: (tierId) => {
        const s = get();
        const tier = ARENA_TIERS.find((t) => t.id === tierId);
        if (!tier) return;
        const key = `${SEASON.id}:${tierId}`;
        const rating = s.online.profile?.rating ?? 0;
        if (s.seasonRewardsClaimed.includes(key)) return;
        if (rating < tier.min) {
          s.pushToast(`Reach ${tier.name} (${tier.min} rating) to claim this reward.`, 'info');
          return;
        }
        set({
          seasonRewardsClaimed: [...s.seasonRewardsClaimed, key],
          gold: s.gold + tier.rewardGold,
          stats: { ...s.stats, goldEarned: s.stats.goldEarned + tier.rewardGold },
        });
        s.pushToast(`${tier.name} season reward claimed: +${tier.rewardGold} gold.`, 'gold');
      },

      savePreset: (index) => {
        const s = get();
        if (index !== 0 && index !== 1) return;
        const presets = s.presets.map((p, i) => (i === index ? { ...p, team: s.team.map((inst) => (inst ? { ...inst } : null)) } : p));
        set({ presets });
        s.pushToast(`Current warband saved to ${presets[index].name}.`, 'success');
      },

      loadPreset: (index) => {
        const s = get();
        const preset = s.presets[index];
        if (!preset) return;
        const teamSize = getTeamSize(s.upgrades);
        const lands: (UnitInstance | null)[] = [];
        for (const inst of preset.team) lands.push(inst ? { ...inst } : null);
        // Collect every relic currently equipped so it can be reassigned cleanly.
        const arts: Record<string, number> = { ...s.artifacts };
        for (const inst of [...s.team, ...s.reserve]) {
          if (inst?.artifactId) arts[inst.artifactId] = (arts[inst.artifactId] ?? 0) + 1;
        }
        const newTeam = emptyTeam();
        const newReserve = emptyReserve();
        let ok = true;
        for (let i = 0; i < lands.length; i++) {
          const inst = lands[i];
          if (!inst) continue;
          const def = UNIT_MAP[inst.unitId];
          if (!def || def.boss || def.hidden) continue;
          let targetSlot = -1;
          if (i < teamSize && !newTeam[i]) targetSlot = i;
          else {
            for (let j = 0; j < teamSize; j++) {
              if (!newTeam[j]) {
                targetSlot = j;
                break;
              }
            }
          }
          let zone: 'team' | 'reserve' = 'team';
          if (targetSlot < 0) {
            zone = 'reserve';
            for (let j = 0; j < newReserve.length; j++) {
              if (!newReserve[j]) {
                targetSlot = j;
                break;
              }
            }
          }
          if (targetSlot < 0) {
            ok = false;
            break;
          }
          let artifactId: string | null = null;
          if (inst.artifactId && (arts[inst.artifactId] ?? 0) > 0) {
            arts[inst.artifactId] -= 1;
            artifactId = inst.artifactId;
          }
          const placed: UnitInstance = { uid: makeUid('u'), unitId: inst.unitId, star: Math.min(3, Math.max(1, inst.star)) as Star, artifactId };
          if (zone === 'team') newTeam[targetSlot] = placed;
          else newReserve[targetSlot] = placed;
        }
        if (!ok) {
          s.pushToast('No room to load that preset. Free a slot in your warband or reserve.', 'danger');
          return;
        }
        set({ team: newTeam, reserve: newReserve, artifacts: arts });
        s.pushToast(`${preset.name} loaded.`, 'success');
      },

      swapTeamSlots: (a, b) => {
        const s = get();
        const teamSize = getTeamSize(s.upgrades);
        if (a === b || a < 0 || b < 0 || a >= teamSize || b >= teamSize) return;
        const team = [...s.team];
        [team[a], team[b]] = [team[b], team[a]];
        set({ team });
      },

      moveToReserve: (slot) => {
        const s = get();
        const inst = s.team[slot];
        if (!inst) return;
        const idx = s.reserve.findIndex((r) => r === null);
        if (idx < 0) {
          s.pushToast('The reserve is full. Sell or deploy another creature first.', 'danger');
          return;
        }
        const team = [...s.team];
        const reserve = [...s.reserve];
        team[slot] = null;
        reserve[idx] = inst;
        set({ team, reserve });
      },

      deployFromReserve: (reserveIndex, targetSlot) => {
        const s = get();
        const inst = s.reserve[reserveIndex];
        if (!inst) return;
        const teamSize = getTeamSize(s.upgrades);
        const team = [...s.team];
        const reserve = [...s.reserve];
        if (targetSlot !== undefined && targetSlot >= 0 && targetSlot < teamSize) {
          const displaced = team[targetSlot];
          team[targetSlot] = inst;
          reserve[reserveIndex] = displaced ?? null;
          set({ team, reserve });
          return;
        }
        let slot = -1;
        for (let i = 0; i < teamSize; i++) {
          if (!team[i]) {
            slot = i;
            break;
          }
        }
        if (slot < 0) {
          s.pushToast('Your warband is full. Select a warband slot as the swap target, or move a creature to the reserve.', 'danger');
          return;
        }
        team[slot] = inst;
        reserve[reserveIndex] = null;
        set({ team, reserve });
      },

      sellUnit: (zone, index) => {
        const s = get();
        const arr = zone === 'team' ? s.team : s.reserve;
        const inst = arr[index];
        if (!inst) return;
        const value = sellValue(inst);
        const arts = { ...s.artifacts };
        if (inst.artifactId) arts[inst.artifactId] = (arts[inst.artifactId] ?? 0) + 1;
        const next = [...arr];
        next[index] = null;
        set({
          team: zone === 'team' ? next : s.team,
          reserve: zone === 'reserve' ? next : s.reserve,
          artifacts: arts,
          gold: s.gold + value,
          stats: { ...s.stats, goldEarned: s.stats.goldEarned + value },
        });
        s.pushToast(`${UNIT_MAP[inst.unitId]?.name ?? 'Creature'} sold for ${value} gold.`, 'gold');
      },

      equipArtifact: (targetUid, artifactId) => {
        const s = get();
        let zone: 'team' | 'reserve' | null = null;
        let index = -1;
        const ti = s.team.findIndex((u) => u?.uid === targetUid);
        if (ti >= 0) {
          zone = 'team';
          index = ti;
        } else {
          const ri = s.reserve.findIndex((u) => u?.uid === targetUid);
          if (ri >= 0) {
            zone = 'reserve';
            index = ri;
          }
        }
        if (!zone || index < 0) return;
        const inst = zone === 'team' ? s.team[index] : s.reserve[index];
        if (!inst) return;
        const current = inst.artifactId ?? null;
        const arts = { ...s.artifacts };
        let nextArtifact: string | null = null;
        if (artifactId && artifactId !== current) {
          if ((arts[artifactId] ?? 0) <= 0) {
            s.pushToast('No spare copy of that relic is in your satchel.', 'danger');
            return;
          }
          if (current) arts[current] = (arts[current] ?? 0) + 1;
          arts[artifactId] -= 1;
          nextArtifact = artifactId;
        } else if (current) {
          arts[current] = (arts[current] ?? 0) + 1;
          nextArtifact = null;
        } else {
          return;
        }
        const updated: UnitInstance = { ...inst, artifactId: nextArtifact };
        const next = [...(zone === 'team' ? s.team : s.reserve)];
        next[index] = updated;
        set({
          artifacts: arts,
          team: zone === 'team' ? next : s.team,
          reserve: zone === 'reserve' ? next : s.reserve,
        });
        s.pushToast(nextArtifact ? `${ARTIFACT_MAP[nextArtifact]?.name ?? 'Relic'} equipped.` : 'Relic returned to satchel.', 'success');
      },

      evolveUnit: (uid) => {
        const s = get();
        let zone: 'team' | 'reserve' | null = null;
        let index = -1;
        const ti = s.team.findIndex((u) => u?.uid === uid);
        if (ti >= 0) {
          zone = 'team';
          index = ti;
        } else {
          const ri = s.reserve.findIndex((u) => u?.uid === uid);
          if (ri >= 0) {
            zone = 'reserve';
            index = ri;
          }
        }
        if (!zone || index < 0) return;
        const arr = zone === 'team' ? s.team : s.reserve;
        const inst = arr[index];
        if (!inst) return;
        const def = UNIT_MAP[inst.unitId];
        if (!def || !def.evolvesTo || !def.evoXpNeed || !def.evoCost) {
          s.pushToast(`${def?.name ?? 'This creature'} has reached its final form.`, 'info');
          return;
        }
        const nextDef = UNIT_MAP[def.evolvesTo];
        if (!nextDef) return;
        const xp = inst.evoXp ?? 0;
        if (xp < def.evoXpNeed) {
          s.pushToast(`${def.name} needs ${def.evoXpNeed - xp} more evolution XP. Battle with it in your warband.`, 'danger');
          return;
        }
        if (s.motes < def.evoCost) {
          s.pushToast(`Need ${def.evoCost - s.motes} more Evolution Motes to evolve ${def.name}.`, 'danger');
          return;
        }
        // Identity, star level, artifact and leftover evolution XP carry over.
        const evolved: UnitInstance = { ...inst, unitId: nextDef.id, evoXp: Math.max(0, xp - def.evoXpNeed) };
        const nextArr = [...arr];
        nextArr[index] = evolved;
        set({
          team: zone === 'team' ? nextArr : s.team,
          reserve: zone === 'reserve' ? nextArr : s.reserve,
          motes: s.motes - def.evoCost,
          discovered: s.discovered.includes(nextDef.id) ? s.discovered : [...s.discovered, nextDef.id],
          stats: { ...s.stats, evolutions: (s.stats.evolutions ?? 0) + 1, apex: (s.stats.apex ?? 0) + (nextDef.stage === 3 ? 1 : 0) },
        });
        s.pushToast(`${def.name} evolved into ${nextDef.name}!`, 'success');
      },

      startRun: (mode, kingdomId) => {
        const s = get();
        if (s.campaign.run) {
          s.pushToast('You already have an active run. Continue it or abandon it first.', 'info');
          return;
        }
        const teamSize = getTeamSize(s.upgrades);
        if (!playerSideFromTeam(s.team, teamSize, s.name).units.length) {
          s.pushToast('Recruit at least one creature before starting a run.', 'danger');
          return;
        }
        const level = levelInfo(s.xp).level;
        const hearts = getRunHearts(s.upgrades);
        const seed = newSeed();
        if (mode === 'campaign') {
          const realm = kingdomId ? REALM_MAP[kingdomId] : undefined;
          if (!realm) return;
          if (!isRealmUnlocked(realm.id, s.campaign.cleared)) {
            s.pushToast('Clear the previous realm to unlock this kingdom.', 'danger');
            return;
          }
          const run: RunState = {
            mode: 'campaign',
            kingdomId: realm.id,
            stage: 1,
            hearts,
            maxHearts: hearts,
            shop: rollShop(level, newSeed(), 2),
            seed,
            startedAt: Date.now(),
          };
          set({ campaign: { ...s.campaign, run }, selectedRealmId: realm.id, screen: 'campaign' });
          s.pushToast(`Campaign begun in ${realm.name}.`, 'success');
        } else {
          const run: RunState = {
            mode: 'endless',
            stage: 1,
            hearts,
            maxHearts: hearts,
            shop: rollShop(level, newSeed(), 2),
            seed,
            modifierId: endlessModifier(1).id,
            startedAt: Date.now(),
          };
          set({ campaign: { ...s.campaign, run }, screen: 'campaign' });
          s.pushToast('Entered the Endless Rift. Survive as many waves as you can.', 'success');
        }
      },

      abandonRun: () => {
        const s = get();
        if (!s.campaign.run) return;
        set({ campaign: { ...s.campaign, run: null } });
        s.pushToast('Run abandoned. Your warband and gold are safe.', 'info');
      },

      buyUnit: (offerIndex) => {
        const s = get();
        const run = s.campaign.run;
        if (!run) return;
        const unitId = run.shop.unitOffers[offerIndex];
        if (!unitId) return;
        const def = UNIT_MAP[unitId];
        if (!def) return;
        if (s.gold < def.cost) {
          s.pushToast(`Need ${def.cost - s.gold} more gold for ${def.name}.`, 'danger');
          return;
        }
        const teamSize = getTeamSize(s.upgrades);
        const open = findOpenSlot(s.team, s.reserve, teamSize);
        if (!open) {
          s.pushToast('No room for another creature. Sell one or expand your warband first.', 'danger');
          return;
        }
        const inst: UnitInstance = { uid: makeUid('u'), unitId, star: 1, artifactId: null, evoXp: 0 };
        const team = [...s.team];
        const reserve = [...s.reserve];
        if (open.zone === 'team') team[open.index] = inst;
        else reserve[open.index] = inst;
        const merged = mergeGroups(team, reserve, s.artifacts, teamSize);
        const offers = [...run.shop.unitOffers];
        offers[offerIndex] = '';
        const newRun: RunState = { ...run, shop: { ...run.shop, unitOffers: offers } };
        const isNew = !s.discovered.includes(unitId);
        set({
          gold: s.gold - def.cost,
          team: merged.team,
          reserve: merged.reserve,
          artifacts: merged.artifacts,
          discovered: isNew ? [...s.discovered, unitId] : s.discovered,
          stats: {
            ...s.stats,
            unitsBought: s.stats.unitsBought + 1,
            unitsMerged: s.stats.unitsMerged + merged.merges.length,
          },
          campaign: { ...s.campaign, run: newRun },
          quests: addQuestProgress(s.quests, { recruits: 1 }),
        });
        if (merged.merges.length) {
          s.pushToast(`Three copies merged into ${merged.merges.join(', ')}!`, 'gold');
        } else {
          s.pushToast(`${def.name} recruited for ${def.cost} gold.`, 'gold');
        }
        if (isNew) s.pushToast(`${def.name} added to your collection.`, 'success');
      },

      buyShopRelic: (offerIndex) => {
        const s = get();
        const run = s.campaign.run;
        if (!run) return;
        const artifactId = run.shop.relicOffers[offerIndex];
        if (!artifactId) return;
        const def = ARTIFACT_MAP[artifactId];
        if (!def) return;
        if (s.gold < def.cost) {
          s.pushToast(`Need ${def.cost - s.gold} more gold for ${def.name}.`, 'danger');
          return;
        }
        const relicOffers = [...run.shop.relicOffers];
        relicOffers[offerIndex] = '';
        set({
          gold: s.gold - def.cost,
          artifacts: { ...s.artifacts, [artifactId]: (s.artifacts[artifactId] ?? 0) + 1 },
          stats: { ...s.stats, relicsBought: s.stats.relicsBought + 1 },
          campaign: { ...s.campaign, run: { ...run, shop: { ...run.shop, relicOffers } } },
        });
        s.pushToast(`${def.name} added to your relic satchel.`, 'gold');
      },

      rerollShop: () => {
        const s = get();
        const run = s.campaign.run;
        if (!run) return;
        const cost = getRerollCost(s.upgrades);
        if (s.gold < cost) {
          s.pushToast(`A reroll costs ${cost} gold.`, 'danger');
          return;
        }
        const level = levelInfo(s.xp).level;
        const fresh = rollShop(level, newSeed(), run.shop.relicOffers.length || 2);
        set({
          gold: s.gold - cost,
          campaign: {
            ...s.campaign,
            run: { ...run, shop: { ...fresh, rerolls: run.shop.rerolls + 1 } },
          },
        });
      },

      toggleShopLock: () => {
        const s = get();
        const run = s.campaign.run;
        if (!run) return;
        const locked = !run.shop.locked;
        set({ campaign: { ...s.campaign, run: { ...run, shop: { ...run.shop, locked } } } });
        s.pushToast(locked ? 'Shop locked. Offers will stay after the next battle.' : 'Shop unlocked.', 'info');
      },

      startCampaignBattle: () => {
        const s = get();
        const run = s.campaign.run;
        if (!run || run.mode !== 'campaign' || !run.kingdomId) return;
        const realm = REALM_MAP[run.kingdomId];
        if (!realm) return;
        const stage = realm.stages.find((st) => st.stage === run.stage);
        if (!stage) return;
        const teamSize = getTeamSize(s.upgrades);
        const player = playerSideFromTeam(s.team, teamSize, `${s.name}'s Warband`);
        if (!player.units.length) {
          s.pushToast('Your warband is empty. Deploy at least one creature first.', 'danger');
          return;
        }
        const seed = newSeed();
        const bp = generateCampaignBlueprint(realm, stage, seed);
        const enemy: BattleSideSetup = {
          name: bp.name,
          units: bp.team.map((t, i) => ({ uid: `e${i}_${t.slot}`, unitId: t.unitId, star: t.star, artifactId: t.artifactId ?? null, slot: t.slot })),
          mods: bp.enemyMods,
        };
        const ctx: BattleContext = {
          kingdomId: realm.id,
          stage: stage.stage,
          tier: realm.tier,
          enemyModifierId: stage.modifierId,
          enemyPower: bp.power,
          enemyRace: realm.race,
        };
        const config: BattleConfig = {
          mode: 'campaign',
          seed,
          title: realm.name,
          subtitle: stage.kind === 'boss' ? `Boss · ${bp.name}` : `${stage.name}${bp.enemyModifierId ? ` · ${bp.subtitle}` : ''}`,
          player,
          enemy,
          playerMastery: masteryMap(s.mastery),
          themeId: s.cosmetics.activeTheme,
          context: ctx,
        };
        set({ battle: config, battleResult: null, pendingArenaReport: null, screen: 'battle' });
      },

      startEndlessBattle: () => {
        const s = get();
        const run = s.campaign.run;
        if (!run || run.mode !== 'endless') return;
        const teamSize = getTeamSize(s.upgrades);
        const player = playerSideFromTeam(s.team, teamSize, `${s.name}'s Warband`);
        if (!player.units.length) {
          s.pushToast('Your warband is empty. Deploy at least one creature first.', 'danger');
          return;
        }
        const wave = run.stage;
        const seed = hashString(`${run.seed}:wave:${wave}`);
        const bp = generateEndlessBlueprint(wave, seed);
        const mod = endlessModifier(wave);
        const enemy: BattleSideSetup = {
          name: bp.name,
          units: bp.team.map((t, i) => ({ uid: `e${i}_${t.slot}`, unitId: t.unitId, star: t.star, artifactId: t.artifactId ?? null, slot: t.slot })),
          mods: bp.enemyMods,
        };
        const config: BattleConfig = {
          mode: 'endless',
          seed,
          title: 'Endless Rift',
          subtitle: `Wave ${wave} · ${mod.name}`,
          player,
          enemy,
          globalMods: bp.globalMods,
          playerMastery: masteryMap(s.mastery),
          themeId: s.cosmetics.activeTheme,
          context: { wave, tier: Math.min(6, 1 + Math.floor(wave / 2)), globalModifierId: bp.globalModifierId, enemyPower: bp.power },
        };
        set({ battle: config, battleResult: null, pendingArenaReport: null, screen: 'battle' });
      },

      challengeOpponent: async (rival) => {
        const s = get();
        const teamSize = getTeamSize(s.upgrades);
        const player = playerSideFromTeam(s.team, teamSize, `${s.name}'s Warband`);
        if (!player.units.length) {
          s.pushToast('Recruit at least one creature before entering the arena.', 'danger');
          return;
        }
        if (!s.online.playerId || !s.online.secret) {
          s.pushToast('Enter the arena to set up your challenger identity first.', 'danger');
          return;
        }
        const snaps = sanitizeSnapshot(rival.team);
        if (!snaps.length) {
          s.pushToast('That rival has no valid defense warband posted yet.', 'danger');
          return;
        }
        try {
          const saved = await onlineSaveTeam({
            playerId: s.online.playerId,
            secret: s.online.secret,
            name: cleanPlayerName(s.name),
            team: snapshotsFromTeam(s.team, teamSize),
            power: warbandPower(s.team, teamSize),
            season: SEASON.id,
          });
          set({ online: { ...s.online, profile: saved, name: saved.name } });
        } catch (err) {
          s.pushToast((err as Error).message || 'Could not publish your defense team.', 'danger');
          return;
        }
        const seed = newSeed();
        const config: BattleConfig = {
          mode: 'arena',
          seed,
          title: 'Online Arena',
          subtitle: `Ranked · ${SEASON.name}`,
          player,
          enemy: { name: rival.name, units: setupsFromSnapshot(snaps, 'e') },
          playerMastery: masteryMap(s.mastery),
          themeId: s.cosmetics.activeTheme,
          context: { opponentId: rival.id, enemyPower: rival.power, tier: undefined },
        };
        set({ battle: config, battleResult: null, pendingArenaReport: null, screen: 'battle' });
      },

      replayMatch: (match) => {
        const s = get();
        if (!match.replay) {
          s.pushToast('This match has no replay data.', 'info');
          return;
        }
        const p = sanitizeSnapshot(match.replay.playerUnits);
        const e = sanitizeSnapshot(match.replay.enemyUnits);
        if (!p.length || !e.length) {
          s.pushToast('This replay is missing a valid formation.', 'danger');
          return;
        }
        const seed = match.replay.seed || match.seed || 1;
        const config: BattleConfig = {
          mode: 'replay',
          seed,
          title: 'Arena Replay',
          subtitle: `${match.replay.playerName} vs ${match.replay.enemyName}`,
          player: { name: match.replay.playerName, units: setupsFromSnapshot(p, 'p') },
          enemy: { name: match.replay.enemyName, units: setupsFromSnapshot(e, 'e') },
          themeId: s.cosmetics.activeTheme,
        };
        set({ battle: config, battleResult: null, pendingArenaReport: null, screen: 'battle' });
      },

      settleBattle: (outcome) => {
        const s = get();
        const config = s.battle;
        if (!config || s.battleResult) return;
        const mode = config.mode;
        const win = outcome.winner === 0;

        if (mode === 'replay' || mode === 'preview') {
          const title = mode === 'replay' ? (win ? 'Challenger Prevails' : 'Opponent Prevails') : 'Preview Complete';
          set({
            battleResult: {
              outcome,
              mode,
              title,
              rewards: { gold: 0, xp: 0, motes: 0 },
              lines: [mode === 'replay' ? `${win ? config.player.name : config.enemy.name} wins the replay.` : 'Preview complete.'],
              nextLabel: mode === 'replay' ? 'Back to Arena' : 'Leave',
              rating: null,
            },
          });
          return;
        }

        let goldBase = 0;
        let xpBase = 0;
        let chestChance = 0;
        let chestGold = 0;
        let chestXp = 0;
        let chestArtifact: string | null = null;
        let chestMotes = 0;
        /** Evolution Motes earned this battle. */
        let motesBase = 0;
        const lines: string[] = [];
        const title = win ? 'Victory' : 'Defeat';
        let nextLabel = 'Continue';
        const run0 = s.campaign.run;
        const cleared = { ...s.campaign.cleared };
        let bossesDefeated = s.campaign.bossesDefeated;
        let runsCompleted = s.campaign.runsCompleted;
        let bestEndless = s.campaign.bestEndless;
        let nextRun: RunState | null = run0;
        const mastery = { ...s.mastery };
        const races = new Set<Race>();
        for (const u of config.player.units) {
          const d = UNIT_MAP[u.unitId];
          if (d) races.add(d.race);
        }
        const isBossEncounter = config.enemy.units.some((u) => UNIT_MAP[u.unitId]?.boss);
        let chestTier = config.context?.tier ?? 1;

        if (mode === 'campaign') {
          const realm = run0?.kingdomId ? REALM_MAP[run0.kingdomId] : undefined;
          const stage = realm && run0 ? realm.stages.find((st) => st.stage === run0.stage) : undefined;
          if (realm && stage && run0) {
            chestTier = realm.tier;
            if (win) {
              const info = campaignRewards(realm, stage);
              goldBase = Math.round(info.gold * getGoldMult(s.upgrades));
              xpBase = Math.round(info.xp * getXpMult(s.upgrades));
              chestChance = info.chestChance;
              motesBase = 5 + realm.tier * 2 + (stage.kind === 'boss' ? 8 : 0);
              cleared[realm.id] = Math.max(cleared[realm.id] ?? 0, stage.stage);
              if (stage.kind === 'boss') {
                bossesDefeated += 1;
                runsCompleted += 1;
                lines.push(`${realm.name} conquered! Its boss has fallen.`);
              } else {
                lines.push(`${stage.name} cleared in ${realm.name}.`);
              }
              const gain = 14 + realm.tier * 4;
              for (const r of races) mastery[r] = (mastery[r] ?? 0) + gain;
              if (races.size) lines.push(`+${gain} race mastery XP for your battle races.`);
            } else {
              xpBase = 6 + realm.tier * 2;
              motesBase = 2;
              for (const r of races) mastery[r] = (mastery[r] ?? 0) + 4 + realm.tier;
              lines.push('Your warband retreats to camp.');
            }
          } else {
            nextRun = null;
          }
        } else if (mode === 'endless') {
          const wave = run0?.mode === 'endless' ? run0.stage : config.context?.wave ?? 1;
          chestTier = Math.min(6, 1 + Math.floor(wave / 2));
          if (win) {
            const info = endlessRewards(wave, isBossEncounter);
            goldBase = Math.round(info.gold * getGoldMult(s.upgrades));
            xpBase = Math.round(info.xp * getXpMult(s.upgrades));
            chestChance = info.chestChance;
            motesBase = 4 + Math.min(10, Math.ceil(wave * 0.6)) + (isBossEncounter ? 6 : 0);
            bestEndless = Math.max(bestEndless, wave);
            lines.push(`Wave ${wave}${isBossEncounter ? ' boss' : ''} survived.`);
            const gain = 12 + Math.min(28, wave * 2);
            for (const r of races) mastery[r] = (mastery[r] ?? 0) + gain;
          } else {
            xpBase = 6 + Math.min(20, wave * 2);
            motesBase = 2;
            for (const r of races) mastery[r] = (mastery[r] ?? 0) + 4 + Math.min(10, wave);
            lines.push(`Wave ${wave} overwhelmed your warband.`);
          }
        } else if (mode === 'arena') {
          goldBase = Math.round((win ? 18 : 6) * getGoldMult(s.upgrades));
          xpBase = Math.round((win ? 32 : 12) * getXpMult(s.upgrades));
          motesBase = win ? 10 : 4;
          const gain = win ? 18 : 6;
          for (const r of races) mastery[r] = (mastery[r] ?? 0) + gain;
          lines.push(win ? 'Ranked battle won against a rival commander.' : 'Ranked battle lost. Regroup and challenge again.');
        }

        const rng = new RNG((config.seed ^ (win ? 0x9e3779b9 : 0x85ebca6b) ^ Math.floor((config.context?.stage ?? config.context?.wave ?? 1) * 7919)) >>> 0);
        let hasChest = false;
        if (win && chestChance > 0 && rng.chance(chestChance)) {
          hasChest = true;
          chestGold = 8 + chestTier * 3 + rng.int(0, 6);
          chestXp = 10 + chestTier * 3;
          chestMotes = 4 + chestTier * 2;
          if (rng.chance(0.32 + (isBossEncounter ? 0.35 : 0))) chestArtifact = rng.pick(ARTIFACTS).id;
        }

        const totalGoldShown = goldBase + chestGold;
        const totalXpGain = xpBase + chestXp;
        const totalMotes = motesBase + chestMotes;
        const xr = xpResult(s.xp, totalXpGain);
        const newLevel = xr.levelAfter;

        // ——— Evolution XP: deployed creatures gain XP toward their next stage ———
        const evoBase = mode === 'campaign'
          ? (win ? 20 + chestTier * 4 + (isBossEncounter ? 6 : 0) : 8 + chestTier)
          : mode === 'endless'
            ? (win ? 20 + Math.min(16, Math.ceil((run0?.stage ?? 1) * 1.5)) + (isBossEncounter ? 6 : 0) : 8 + Math.min(10, run0?.stage ?? 1))
            : (win ? 26 : 10);
        const deployedBySlot = new Map<number, string>();
        for (const u of config.player.units) {
          if (typeof u.slot === 'number') deployedBySlot.set(u.slot, u.unitId);
        }
        let evoLineGain = 0;
        const readyNames: string[] = [];
        const teamWithEvo = s.team.map((inst, slot) => {
          if (!inst || deployedBySlot.get(slot) !== inst.unitId) return inst;
          const def = UNIT_MAP[inst.unitId];
          if (!def || !def.evoXpNeed) return inst;
          const stageFactor = def.stage === 2 ? 0.75 : 1;
          const gain = Math.max(1, Math.round(evoBase * stageFactor));
          const before = inst.evoXp ?? 0;
          const after = Math.min(def.evoXpNeed, before + gain);
          evoLineGain = Math.max(evoLineGain, gain);
          if (after >= def.evoXpNeed && before < def.evoXpNeed) readyNames.push(def.name);
          return { ...inst, evoXp: after };
        });
        if (evoLineGain > 0) {
          lines.push(`Warband gains +${evoLineGain} evolution XP per deployed creature.`);
          if (readyNames.length) lines.push(`${readyNames.slice(0, 3).join(', ')}${readyNames.length > 3 ? ` +${readyNames.length - 3} more` : ''} ready to evolve in the Warband screen.`);
        }

        if (mode === 'campaign' && run0) {
          if (win) {
            if (isBossEncounter) {
              nextRun = null;
            } else {
              const nextStage = run0.stage + 1;
              nextRun = {
                ...run0,
                stage: nextStage,
                shop: run0.shop.locked ? run0.shop : rollShop(newLevel, newSeed(), 2),
              };
            }
          } else {
            const hearts = run0.hearts - 1;
            if (hearts <= 0) {
              nextRun = null;
              lines.push('The run is over. Your warband lives to fight again.');
            } else {
              nextRun = { ...run0, hearts, shop: run0.shop.locked ? run0.shop : rollShop(newLevel, newSeed(), 2) };
              lines.push(`${hearts} heart${hearts === 1 ? '' : 's'} remaining.`);
            }
          }
          nextLabel = nextRun ? 'Return to Camp' : 'Return to Campaign';
        } else if (mode === 'endless' && run0 && run0.mode === 'endless') {
          const wave = run0.stage;
          if (win) {
            const nextWave = wave + 1;
            nextRun = {
              ...run0,
              stage: nextWave,
              modifierId: endlessModifier(nextWave).id,
              shop: run0.shop.locked ? run0.shop : rollShop(newLevel, newSeed(), 2),
            };
            lines.push(`Next: Wave ${nextWave} · ${endlessModifier(nextWave).name}.`);
          } else {
            const hearts = run0.hearts - 1;
            if (hearts <= 0) {
              nextRun = null;
              lines.push(`The Rift claims this run at Wave ${wave}.`);
            } else {
              nextRun = { ...run0, hearts, shop: run0.shop.locked ? run0.shop : rollShop(newLevel, newSeed(), 2) };
              lines.push(`${hearts} heart${hearts === 1 ? '' : 's'} remaining.`);
            }
          }
          nextLabel = nextRun ? 'Return to Rift Camp' : 'Return to Campaign';
        } else if (mode === 'arena') {
          nextLabel = 'Return to Arena';
        }

        const newArtifacts = { ...s.artifacts };
        if (chestArtifact) newArtifacts[chestArtifact] = (newArtifacts[chestArtifact] ?? 0) + 1;

        const allLines = [...lines, `+${totalGoldShown} gold · +${totalXpGain} account XP · +${totalMotes} Evolution Motes`];
        if (hasChest) allLines.push(`Reward chest found: ${chestGold} gold${chestMotes ? `, ${chestMotes} Motes` : ''}${chestArtifact ? ` and ${ARTIFACT_MAP[chestArtifact].name}` : ''}.`);
        if (xr.bonusGold > 0) allLines.push(`Level ${xr.levelAfter} reached! +${xr.bonusGold} gold and new recruitment options.`);
        if (xr.unlocked.length) allLines.push(`New recruits unlocked: ${xr.unlocked.slice(0, 3).map((u) => u.name).join(', ')}${xr.unlocked.length > 3 ? ` and ${xr.unlocked.length - 3} more` : ''}.`);

        const beforeRating = s.online.profile?.rating ?? 1000;
        let rating: BattleResultData['rating'] = null;
        let pending: PendingArenaReport | null = null;
        if (mode === 'arena') {
          if (s.online.playerId && s.online.secret && config.context?.opponentId) {
            pending = {
              id: makeUid('report'),
              opponentId: config.context.opponentId,
              win,
              seed: config.seed,
              beforeRating,
              replay: {
                playerUnits: snapshotFromSetup(config.player.units),
                enemyUnits: snapshotFromSetup(config.enemy.units),
                seed: config.seed,
                playerName: cleanPlayerName(s.name),
                enemyName: config.enemy.name,
              },
            };
            rating = { before: beforeRating, after: beforeRating, delta: 0, status: 'saving' };
            allLines.push('Sealing the result with the arena chronicle…');
          } else {
            rating = {
              before: beforeRating,
              after: beforeRating,
              delta: 0,
              status: 'error',
              message: 'Arena identity was not available, so this battle was not rated.',
            };
          }
        }

        const stats: PlayerStats = {
          ...s.stats,
          battlesWon: s.stats.battlesWon + (win ? 1 : 0),
          battlesLost: s.stats.battlesLost + (win ? 0 : 1),
          pveWins: s.stats.pveWins + (win && mode !== 'arena' ? 1 : 0),
          arenaMatches: s.stats.arenaMatches + (mode === 'arena' ? 1 : 0),
          arenaWins: s.stats.arenaWins + (mode === 'arena' && win ? 1 : 0),
          goldEarned: s.stats.goldEarned + totalGoldShown + xr.bonusGold,
        };

        set({
          gold: s.gold + totalGoldShown + xr.bonusGold,
          motes: s.motes + totalMotes,
          xp: xr.xp,
          team: teamWithEvo,
          artifacts: newArtifacts,
          mastery,
          stats,
          quests: addQuestProgress(s.quests, { battles: 1, wins: win ? 1 : 0 }),
          campaign: { ...s.campaign, cleared, bossesDefeated, runsCompleted, bestEndless, run: nextRun },
          pendingArenaReport: pending,
          battleResult: {
            outcome,
            mode,
            title,
            rewards: { gold: totalGoldShown, xp: totalXpGain, motes: totalMotes },
            chest: hasChest ? { gold: chestGold, xp: chestXp, artifactId: chestArtifact, opened: false } : undefined,
            rating,
            lines: allLines,
            nextLabel,
          },
        });
        if (pending) void get().submitPendingArenaReport(pending);
      },

      openChest: () => {
        const s = get();
        if (!s.battleResult?.chest || s.battleResult.chest.opened) return;
        set({ battleResult: { ...s.battleResult, chest: { ...s.battleResult.chest, opened: true } } });
      },

      submitPendingArenaReport: async (report) => {
        const s = get();
        if (!s.online.playerId || !s.online.secret) return;
        try {
          const res = await onlineReportMatch({
            playerId: s.online.playerId,
            secret: s.online.secret,
            opponentId: report.opponentId,
            win: report.win,
            seed: report.seed,
            replay: report.replay,
            season: SEASON.id,
          });
          set((state) => {
            const profile: ArenaProfile = state.online.profile
              ? {
                  ...state.online.profile,
                  rating: res.rating,
                  wins: res.wins,
                  losses: res.losses,
                  streak: res.streak,
                  best_streak: res.best_streak,
                }
              : {
                  id: state.online.playerId ?? '',
                  name: state.online.name,
                  rating: res.rating,
                  wins: res.wins,
                  losses: res.losses,
                  streak: res.streak,
                  best_streak: res.best_streak,
                  power: 0,
                  team: [],
                  season: SEASON.id,
                };
            const stillRelevant = state.pendingArenaReport?.id === report.id;
            let battleResult = state.battleResult;
            if (stillRelevant && battleResult && battleResult.rating) {
              const delta = res.delta;
              battleResult = {
                ...battleResult,
                rating: { before: report.beforeRating, after: res.rating, delta, status: 'saved' },
                lines: battleResult.lines.map((line) =>
                  line.startsWith('Sealing the result')
                    ? `Rating ${delta >= 0 ? '+' : ''}${delta} · Now ${res.rating} (${getArenaTier(res.rating).name}).`
                    : line,
                ),
              };
            }
            return {
              online: { ...state.online, profile },
              stats: {
                ...state.stats,
                peakRating: Math.max(state.stats.peakRating, res.rating),
                maxStreak: Math.max(state.stats.maxStreak, res.streak),
              },
              pendingArenaReport: stillRelevant ? null : state.pendingArenaReport,
              battleResult,
            };
          });
          void get().refreshArena();
        } catch (err) {
          const message = (err as Error).message || 'Could not save the arena result.';
          set((state) => {
            if (state.pendingArenaReport?.id !== report.id) return {};
            if (!state.battleResult || !state.battleResult.rating) return {};
            return { battleResult: { ...state.battleResult, rating: { ...state.battleResult.rating, status: 'error', message } } };
          });
        }
      },

      retryArenaReport: () => {
        const s = get();
        const pending = s.pendingArenaReport;
        if (!pending) {
          s.pushToast('There is no unsaved arena result to retry.', 'info');
          return;
        }
        if (s.battleResult?.rating) {
          set({ battleResult: { ...s.battleResult, rating: { ...s.battleResult.rating, status: 'saving', message: undefined } } });
        }
        void s.submitPendingArenaReport(pending);
      },

      continueAfterBattle: () => {
        const s = get();
        const br = s.battleResult;
        if (!br) return;
        if (br.mode === 'arena' && br.rating?.status === 'saving') {
          s.pushToast('Sealing the result with the arena chronicle. One moment…', 'info');
          return;
        }
        const dest: Screen = br.mode === 'arena' || br.mode === 'replay' || br.mode === 'preview' ? 'arena' : 'campaign';
        set({ screen: dest, battle: null, battleResult: null, pendingArenaReport: null });
      },

      refreshArena: async () => {
        const s = get();
        if (!isOnlineConfigured) {
          set({ arena: { ...s.arena, loading: false, loaded: true, error: 'The online arena is not configured on this build.' } });
          return;
        }
        if (!s.online.playerId || !s.online.secret) return;
        set({ arena: { ...s.arena, loading: true, error: null } });
        try {
          const [ladder, rivals, recent] = await Promise.all([
            onlineLeaderboard(SEASON.id, 50),
            onlineFindOpponents(s.online.playerId, s.online.secret, SEASON.id, 10),
            onlineRecentMatches(s.online.playerId, s.online.secret, SEASON.id, 20),
          ]);
          set({
            arena: {
              ladder,
              rivals: rivals.filter((r) => sanitizeSnapshot(r.team).length > 0),
              recent,
              loaded: true,
              loading: false,
              error: null,
            },
          });
        } catch (err) {
          set({ arena: { ...get().arena, loading: false, loaded: true, error: (err as Error).message || 'Could not load the arena.' } });
        }
      },

      restoreArena: async () => {
        const s = get();
        if (!isOnlineConfigured || s.online.profile) return;
        if (!s.online.playerId || !s.online.secret) return;
        try {
          const profile = await onlineGetProfile(s.online.playerId, s.online.secret);
          set({ online: { ...get().online, profile, name: profile.name, error: null } });
          await get().refreshArena();
        } catch (err) {
          const msg = (err as Error).message || '';
          if (/not recognized|credentials/i.test(msg)) {
            set({ online: { ...get().online, playerId: null, secret: null, profile: null } });
          }
        }
      },

      initArena: async () => {
        const s = get();
        if (s.online.loading) return;
        if (!isOnlineConfigured) {
          const message = 'The online arena is not configured on this build. Add the Supabase URL and publishable key to enable ranked play.';
          set({ online: { ...s.online, loading: false, error: message }, arena: { ...s.arena, loading: false, loaded: true, error: message } });
          return;
        }
        const teamSize = getTeamSize(s.upgrades);
        const snaps = snapshotsFromTeam(s.team, teamSize);
        if (!snaps.length) {
          const message = 'Recruit at least one creature before entering the arena.';
          set({ online: { ...s.online, loading: false, error: message }, arena: { ...s.arena, loading: false, error: message } });
          return;
        }
        set({ online: { ...s.online, loading: true, error: null }, arena: { ...s.arena, loading: true, error: null } });
        const name = cleanPlayerName(s.name);
        const power = warbandPower(s.team, teamSize);
        try {
          let playerId = s.online.playerId;
          let secret = s.online.secret;
          if (!playerId || !secret) {
            secret = randomHex(32);
            const reg = await onlineRegister(name, secret, SEASON.id);
            playerId = reg.id;
          }
          const publish = () => onlineSaveTeam({ playerId: playerId as string, secret: secret as string, name, team: snaps, power, season: SEASON.id });
          let saved: ArenaProfile;
          try {
            saved = await publish();
          } catch (firstErr) {
            const msg = (firstErr as Error).message || '';
            if (/not recognized|credentials/i.test(msg)) {
              secret = randomHex(32);
              const reg = await onlineRegister(name, secret, SEASON.id);
              playerId = reg.id;
              saved = await publish();
            } else {
              throw firstErr;
            }
          }
          set({
            online: { ...get().online, playerId, secret, name: saved.name, profile: saved, loading: false, error: null },
            arena: { ...get().arena, loading: false, error: null },
          });
          await get().refreshArena();
        } catch (err) {
          const message = (err as Error).message || 'Could not reach the arena server.';
          set({ online: { ...get().online, loading: false, error: message }, arena: { ...get().arena, loading: false, loaded: true, error: message } });
        }
      },

      updateDefense: async (rename) => {
        const s = get();
        const name = rename !== undefined ? cleanPlayerName(rename) : cleanPlayerName(s.name);
        if (!isOnlineConfigured) {
          s.pushToast('The online arena is not configured on this build.', 'danger');
          return false;
        }
        const teamSize = getTeamSize(s.upgrades);
        const snaps = snapshotsFromTeam(s.team, teamSize);
        if (!snaps.length) {
          s.pushToast('Recruit at least one creature before posting a defense team.', 'danger');
          return false;
        }
        if (!s.online.playerId || !s.online.secret || !s.online.profile) {
          if (rename !== undefined) set({ name });
          await get().initArena();
          return !!get().online.profile;
        }
        try {
          const saved = await onlineSaveTeam({
            playerId: s.online.playerId,
            secret: s.online.secret,
            name,
            team: snaps,
            power: warbandPower(s.team, teamSize),
            season: SEASON.id,
          });
          set({ name: saved.name, online: { ...s.online, name: saved.name, profile: saved, error: null } });
          s.pushToast('Defense warband posted to the arena.', 'success');
          await get().refreshArena();
          return true;
        } catch (err) {
          s.pushToast((err as Error).message || 'Could not publish your defense team.', 'danger');
          return false;
        }
      },

      resetProgress: () => {
        const s = get();
        set({
          ...freshProgress(),
          screen: 'home',
          battle: null,
          battleResult: null,
          pendingArenaReport: null,
          toasts: s.toasts,
        });
        s.pushToast('Local progress reset. Arena rating and identity were kept.', 'info');
      },
    }),
    {
      name: 'mythic-beasts-save-v2',
      version: 1,
      partialize: (s) => ({
        name: s.name,
        xp: s.xp,
        gold: s.gold,
        motes: s.motes,
        team: s.team,
        reserve: s.reserve,
        artifacts: s.artifacts,
        upgrades: s.upgrades,
        presets: s.presets,
        campaign: s.campaign,
        discovered: s.discovered,
        mastery: s.mastery,
        achievementsClaimed: s.achievementsClaimed,
        quests: s.quests,
        daily: s.daily,
        cosmetics: s.cosmetics,
        seasonRewardsClaimed: s.seasonRewardsClaimed,
        stats: s.stats,
        settings: s.settings,
        online: { playerId: s.online.playerId, secret: s.online.secret, name: s.online.name },
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<GameState>;
        return {
          ...current,
          ...p,
          online: { ...current.online, ...(p.online ?? {}) },
          arena: current.arena,
          settings: { ...current.settings, ...(p.settings ?? {}) },
          campaign: { ...current.campaign, ...(p.campaign ?? {}) },
          cosmetics: { ...current.cosmetics, ...(p.cosmetics ?? {}) },
          stats: { ...current.stats, ...(p.stats ?? {}) },
          screen: 'home',
          battle: null,
          battleResult: null,
          pendingArenaReport: null,
          toasts: [],
        };
      },
    },
  ),
);

export function getAchievementView(s: GameState): AchievementView {
  return {
    stats: s.stats,
    cleared: s.campaign.cleared,
    discoveredCount: s.discovered.length,
    bossesDefeated: s.campaign.bossesDefeated,
    bestEndless: s.campaign.bestEndless,
  };
}

export function remainingUnlockedUnits(level: number): typeof SHOP_UNITS {
  return SHOP_UNITS.filter((u) => u.unlockLevel > level);
}

export function achievementProgress(s: GameState, id: string): { value: number; target: number } {
  const def = ACHIEVEMENT_MAP[id];
  if (!def) return { value: 0, target: 1 };
  return def.progress(getAchievementView(s));
}

export const ALL_ACHIEVEMENTS = ACHIEVEMENTS;
export const MASTERY_STEPS = MASTERY_XP;
