import { ARTIFACT_IDS, ARTIFACT_MAP } from './artifacts';
import { RNG } from './rng';
import type {
  ArtifactDef,
  BattleMods,
  CombatStats,
  Race,
  RaceBonus,
  ShopState,
  TeamSnapshot,
  UnitDef,
  UnitInstance,
  UnitVisual,
} from './types';
import { RACE_INFO, RACE_ORDER, RACE_UNITS, SHOP_UNITS, UNIT_MAP } from './units';

export const RARITY_WEIGHTS: Record<string, number> = { common: 5, rare: 3.1, epic: 1.5, legendary: 0.55 };
export const ARTIFACT_WEIGHTS: Record<string, number> = { rare: 4, epic: 2, legendary: 0.7 };

export function starStatMult(star: number): number {
  return 1 + 0.55 * Math.max(0, star - 1);
}

export function abilityPowerMult(star: number): number {
  return 1 + 0.4 * Math.max(0, star - 1);
}

export function raceCounts(units: UnitInstance[]): Record<Race, number> {
  const counts = RACE_ORDER.reduce(
    (acc, race) => {
      acc[race] = 0;
      return acc;
    },
    {} as Record<Race, number>,
  );
  for (const u of units) {
    const def = UNIT_MAP[u.unitId];
    if (def && !def.hidden) counts[def.race] += 1;
  }
  return counts;
}

export function synergyTierFor(count: number, race: Race): { tier: number; count: number; bonus: RaceBonus } | null {
  const tiers = RACE_INFO[race].synergies;
  let out: { tier: number; count: number; bonus: RaceBonus } | null = null;
  tiers.forEach((t, i) => {
    if (count >= t.count) out = { tier: i, count: t.count, bonus: t.bonus };
  });
  return out;
}

export interface SynergySummary {
  race: Race;
  count: number;
  activeCount: number;
  activeDesc: string[];
  nextCount: number | null;
  nextDesc: string | null;
}

export function summarizeSynergies(units: UnitInstance[]): SynergySummary[] {
  const counts = raceCounts(units);
  return RACE_ORDER.map((race) => {
    const count = counts[race];
    const info = RACE_INFO[race];
    const active = info.synergies.filter((s) => count >= s.count);
    const next = info.synergies.find((s) => count < s.count) ?? null;
    return {
      race,
      count,
      activeCount: active.length,
      activeDesc: active.map((s) => s.desc),
      nextCount: next ? next.count : null,
      nextDesc: next ? next.desc : null,
    };
  });
}

export interface BuildStatsOptions {
  raceCount?: number;
  mods?: BattleMods;
  masteryBonus?: number;
  summon?: { hpPct?: number; attackPct?: number; star?: number };
}

export function buildCombatStats(unitId: string, star: number, artifactId: string | null | undefined, opts: BuildStatsOptions = {}): CombatStats {
  const def = UNIT_MAP[unitId];
  if (!def) throw new Error(`Unknown unit ${unitId}`);
  const base = def.base;
  const s = Math.min(3, Math.max(1, star));
  const sm = starStatMult(s);
  const mods = opts.mods ?? {};
  const art = artifactId ? ARTIFACT_MAP[artifactId]?.mods : undefined;
  const syn = synergyTierFor(opts.raceCount ?? 0, def.race)?.bonus ?? {};
  const mastery = opts.masteryBonus ?? 0;

  const hpPct = (syn.hpPct ?? 0) + (art?.hpPct ?? 0) + (mods.hpPct ?? 0) + mastery;
  const attackPct = (syn.attackPct ?? 0) + (art?.attackPct ?? 0) + (mods.attackPct ?? 0) + mastery;
  const armorPct = (syn.armorPct ?? 0) + (art?.armorPct ?? 0) + (mods.armorPct ?? 0);
  const aspdPct = (syn.aspdPct ?? 0) + (art?.aspdPct ?? 0) + (mods.aspdPct ?? 0);

  let maxHp = base.hp * sm * (1 + hpPct);
  let attack = base.attack * sm * (1 + attackPct);
  if (opts.summon) {
    maxHp *= opts.summon.hpPct ?? 0.6;
    attack *= opts.summon.attackPct ?? 0.6;
  }

  const isElf = def.race === 'elf';
  const isPhantom = def.race === 'phantom';
  const isGolem = def.race === 'golem';
  const isDragon = def.race === 'dragon';

  return {
    maxHp: Math.round(maxHp),
    attack: Math.round(attack),
    attackSpeed: base.attackSpeed * (1 + aspdPct),
    armor: Math.round((base.armor * (1 + 0.12 * (s - 1)) + (mods.armor ?? 0)) * (1 + armorPct)),
    moveSpeed: base.moveSpeed,
    crit: Math.min(0.85, base.crit + (isElf ? 0.1 : 0) + (syn.crit ?? 0) + (art?.crit ?? 0)),
    range: base.range,
    radius: base.radius,
    dodge: Math.min(0.6, (isPhantom ? 0.15 : 0) + (syn.dodge ?? 0) + (art?.dodge ?? 0) + (mods.dodge ?? 0)),
    lifesteal: (syn.lifesteal ?? 0) + (art?.lifesteal ?? 0) + (mods.lifesteal ?? 0),
    thorns: art?.thornsPct ?? 0,
    abilityPct: (art?.abilityPct ?? 0) + (mods.abilityPct ?? 0),
    damageReduction: Math.min(0.6, (isGolem ? 0.12 : 0) + (art?.damageReductionPct ?? 0)),
    splashPct: (isDragon ? 0.25 : 0) + (syn.splashPct ?? 0),
    critDmg: 1.75,
    burnOnHitPct: art?.burnOnHitPct ?? 0,
    slowOnHitPct: art?.slowOnHitPct ?? 0,
    revivePct: art?.revivePct ?? 0,
    startShieldPct: (isGolem ? 0.1 : 0) + (syn.shieldPct ?? 0) + (art?.shieldPct ?? 0) + (mods.shieldPct ?? 0),
    damagePct: mods.damagePct ?? 0,
    burnPct: syn.burnPct ?? 0,
  };
}

export function activeInstances(team: (UnitInstance | null)[], teamSize: number): UnitInstance[] {
  const out: UnitInstance[] = [];
  for (let i = 0; i < teamSize; i++) {
    const inst = team[i];
    if (inst) out.push(inst);
  }
  return out;
}

export function reserveInstances(reserve: (UnitInstance | null)[]): UnitInstance[] {
  return reserve.filter((x): x is UnitInstance => !!x);
}

/** Combat stats for a warband instance, including its team's active race synergy. */
export function instanceStats(inst: UnitInstance, raceCount: number, mastery = 0): CombatStats {
  return buildCombatStats(inst.unitId, inst.star, inst.artifactId, { raceCount, masteryBonus: mastery });
}

export function unitPower(stats: CombatStats): number {
  const dps = stats.attack * stats.attackSpeed * (1 + stats.crit * 0.65) * (1 + stats.damagePct);
  const bulk = stats.maxHp * (1 + stats.armor / 140) * (1 + stats.damageReduction) * (1 + stats.dodge * 0.8);
  const utility = 1 + stats.abilityPct * 0.6 + stats.lifesteal * 0.5 + stats.startShieldPct * 0.8 + stats.splashPct * 0.4;
  return Math.round((bulk * 0.34 + dps * 7) * utility);
}

export function warbandPower(team: (UnitInstance | null)[], teamSize: number): number {
  const units = activeInstances(team, teamSize);
  const counts = raceCounts(units);
  return units.reduce((sum, inst) => {
    const def = UNIT_MAP[inst.unitId];
    if (!def) return sum;
    return sum + unitPower(instanceStats(inst, counts[def.race]));
  }, 0);
}

export function snapshotPower(units: TeamSnapshot[]): number {
  const counts = RACE_ORDER.reduce(
    (acc, race) => {
      acc[race] = 0;
      return acc;
    },
    {} as Record<Race, number>,
  );
  for (const u of units) {
    const def = UNIT_MAP[u.unitId];
    if (def) counts[def.race] += 1;
  }
  return units.reduce((sum, u) => {
    const def = UNIT_MAP[u.unitId];
    if (!def) return sum;
    const stats = buildCombatStats(u.unitId, u.star, u.artifactId, { raceCount: counts[def.race] });
    return sum + unitPower(stats);
  }, 0);
}

export function sellValue(inst: UnitInstance): number {
  const def = UNIT_MAP[inst.unitId];
  if (!def) return 1;
  return Math.max(1, Math.round(def.cost * Math.pow(3, inst.star - 1) * 0.65));
}

export function countCopies(unitId: string, star: number, team: (UnitInstance | null)[], reserve: (UnitInstance | null)[]): number {
  let count = 0;
  for (const inst of [...team, ...reserve]) {
    if (inst && inst.unitId === unitId && inst.star === star) count += 1;
  }
  return count;
}

export function unitUnlocked(def: UnitDef, level: number): boolean {
  return level >= def.unlockLevel;
}

export function availableShopUnits(level: number): UnitDef[] {
  return SHOP_UNITS.filter((u) => u.unlockLevel <= level);
}

export function unlockedAtLevel(level: number): UnitDef[] {
  return SHOP_UNITS.filter((u) => u.unlockLevel === level);
}

function weightedPick<T extends { id: string }>(items: T[], weights: number[], rng: RNG, exclude: Set<string>): T | null {
  const pool: { item: T; weight: number }[] = [];
  items.forEach((item, i) => {
    if (!exclude.has(item.id)) pool.push({ item, weight: weights[i] });
  });
  const total = pool.reduce((s, p) => s + p.weight, 0);
  if (total <= 0) return null;
  let roll = rng.next() * total;
  for (const p of pool) {
    roll -= p.weight;
    if (roll <= 0) return p.item;
  }
  return pool[pool.length - 1].item;
}

export function rollShop(level: number, seed: number, relicSlots = 2): ShopState {
  const rng = new RNG(seed);
  const pool = availableShopUnits(level);
  const unitOffers: string[] = [];
  const chosen = new Set<string>();
  for (let i = 0; i < 5; i++) {
    const picked = weightedPick(pool, pool.map((u) => RARITY_WEIGHTS[u.rarity]), rng, chosen);
    if (picked) {
      unitOffers.push(picked.id);
      chosen.add(picked.id);
    }
  }
  const relics = Object.values(ARTIFACT_MAP);
  const relicOffers: string[] = [];
  const relicChosen = new Set<string>();
  for (let i = 0; i < relicSlots; i++) {
    const picked = weightedPick(relics, relics.map((a) => ARTIFACT_WEIGHTS[a.rarity] ?? 1), rng, relicChosen);
    if (picked) {
      relicOffers.push(picked.id);
      relicChosen.add(picked.id);
    }
  }
  return { unitOffers, relicOffers, locked: false, rerolls: 0 };
}

export function relicForSlot(): ArtifactDef[] {
  return ARTIFACT_IDS.map((id) => ARTIFACT_MAP[id]);
}

/** Sanitize a warband snapshot stored by another player before using it in battle. */
export function sanitizeSnapshot(raw: unknown): TeamSnapshot[] {
  if (!Array.isArray(raw)) return [];
  const out: TeamSnapshot[] = [];
  const usedSlots = new Set<number>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const unitId = typeof row.unitId === 'string' ? row.unitId : '';
    const def = UNIT_MAP[unitId];
    if (!def || def.boss || def.hidden) continue;
    let slot = Number(row.slot);
    if (!Number.isFinite(slot) || slot < 0 || slot > 6 || usedSlots.has(slot)) {
      slot = [0, 1, 2, 3, 4, 5, 6].find((s) => !usedSlots.has(s)) ?? -1;
    }
    if (slot < 0) break;
    usedSlots.add(slot);
    const star = Math.min(3, Math.max(1, Math.round(Number(row.star) || 1)));
    const artifactId = typeof row.artifactId === 'string' && ARTIFACT_MAP[row.artifactId] ? row.artifactId : null;
    out.push({ unitId, star, artifactId, slot });
    if (out.length >= 7) break;
  }
  return out.sort((a, b) => a.slot - b.slot);
}

export function snapshotsFromTeam(team: (UnitInstance | null)[], teamSize: number): TeamSnapshot[] {
  const out: TeamSnapshot[] = [];
  for (let i = 0; i < teamSize; i++) {
    const inst = team[i];
    if (inst) out.push({ unitId: inst.unitId, star: inst.star, artifactId: inst.artifactId ?? null, slot: i });
  }
  return out;
}

export function visualFor(unitId: string): UnitVisual | undefined {
  return UNIT_MAP[unitId]?.visual;
}

export function raceLabel(race: Race): string {
  return RACE_INFO[race].singular;
}

export function unitsOfRace(race: Race): UnitDef[] {
  return RACE_UNITS[race];
}
