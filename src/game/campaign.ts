import { RNG } from './rng';
import { raceCounts, snapshotPower } from './team';
import type { BattleMods, Race, RealmDef, StageDef, TeamSnapshot, UnitDef, UnitInstance } from './types';
import { RACE_INFO, RACE_ORDER, RACE_UNITS, UNIT_MAP } from './units';

export interface ModifierDef {
  id: string;
  name: string;
  desc: string;
  mods: BattleMods;
}

export const ENEMY_MODIFIERS: Record<string, ModifierDef> = {
  battle_fury: { id: 'battle_fury', name: 'Frenzied', desc: 'Enemies gain +12% Attack and deal 4% more damage.', mods: { attackPct: 0.12, damagePct: 0.04 } },
  iron_hide: { id: 'iron_hide', name: 'Ironhide', desc: 'Enemies gain +10% Health, +8 Armor, and +12% Armor.', mods: { hpPct: 0.1, armor: 8, armorPct: 0.12 } },
  warded: { id: 'warded', name: 'Warded', desc: 'Enemies gain +12% Health and a 10% starting shield.', mods: { hpPct: 0.12, shieldPct: 0.1 } },
  swift: { id: 'swift', name: 'Swift', desc: 'Enemies gain +15% Attack Speed and +6% Dodge.', mods: { aspdPct: 0.15, dodge: 0.06 } },
  blood_pact: { id: 'blood_pact', name: 'Blood Pact', desc: 'Enemies gain +8% Attack and 10% lifesteal.', mods: { attackPct: 0.08, lifesteal: 0.1 } },
};

export const ENDLESS_MODIFIERS: ModifierDef[] = [
  { id: 'blood_moon', name: 'Blood Moon', desc: 'All units gain +10% lifesteal and +10% Attack.', mods: { lifesteal: 0.1, attackPct: 0.1 } },
  { id: 'mana_surge', name: 'Mana Surge', desc: 'All abilities are 30% stronger.', mods: { abilityPct: 0.3 } },
  { id: 'war_fever', name: 'War Fever', desc: 'All units gain +22% Attack Speed.', mods: { aspdPct: 0.22 } },
  { id: 'titan_blood', name: 'Titan Blood', desc: 'All units gain +20% Health.', mods: { hpPct: 0.2 } },
  { id: 'executioners', name: "Executioner's Edge", desc: 'All units gain +16% Attack and deal 8% more damage.', mods: { attackPct: 0.16, damagePct: 0.08 } },
  { id: 'shrouded', name: 'Shrouded Arena', desc: 'All units gain +10% Dodge.', mods: { dodge: 0.1 } },
];

const ELITE_STAGES: { name: string; desc: string; modifierId: string }[] = [
  { name: 'Ironhide Vanguard', desc: 'An armored vanguard blocks the road.', modifierId: 'iron_hide' },
  { name: 'Frenzied Raiders', desc: 'The enemy fights with wild abandon.', modifierId: 'battle_fury' },
  { name: 'Gilded Phalanx', desc: 'Warded champions hold the line.', modifierId: 'warded' },
  { name: 'Swift Hunters', desc: 'Fast hunters strike before you can react.', modifierId: 'swift' },
  { name: 'Bloodbound Pack', desc: 'A blood pact fuels the enemy advance.', modifierId: 'blood_pact' },
];

function stageSet(names: [string, string, string, string], descs: [string, string, string, string], mods: [string, string]): StageDef[] {
  return [
    { stage: 1, name: names[0], kind: 'skirmish', desc: descs[0] },
    { stage: 2, name: names[1], kind: 'elite', desc: descs[1], modifierId: mods[0] },
    { stage: 3, name: names[2], kind: 'elite', desc: descs[2], modifierId: mods[1] },
    { stage: 4, name: names[3], kind: 'boss', desc: descs[3] },
  ];
}

export const REALMS: RealmDef[] = [
  {
    id: 'ashen_steppes',
    name: 'Ashen Steppes',
    subtitle: 'Kingdom of the Orc Hordes',
    race: 'orc',
    tier: 1,
    bossId: 'boss_orc_warlord',
    lore: 'Smoke hangs over the red grass. Orc warbands duel for the favor of Grokmar, and the strongest earn a place in his fighting pit.',
    image: '/art/realm-ashen.jpg',
    accent: '#f0b04a',
    accent2: '#7fb541',
    stages: stageSet(
      ['Border Skirmish', 'Ironhide Vanguard', 'Blood on the Rocks', "Warlord's Pit"],
      ['Orc scouts probe the pass. A good place to test a new warband.', 'Armored grunts block the trail under an ironhide charm.', 'Frenzied raiders fight beneath a bleeding sky.', 'Grokmar the Orc Warlord waits at the bottom of his pit.'],
      ['iron_hide', 'battle_fury'],
    ),
  },
  {
    id: 'silverleaf_reach',
    name: 'Silverleaf Reach',
    subtitle: 'Kingdom of the Moonlit Court',
    race: 'elf',
    tier: 2,
    bossId: 'boss_elven_archmage',
    lore: 'Silverleaf keeps no standing army. Every tree, every archer, and every whispered spell is part of one long defense.',
    image: '/art/realm-silverleaf.jpg',
    accent: '#8ef2d2',
    accent2: '#9cd8ff',
    stages: stageSet(
      ['Whispering Border', 'Thorned Ambush', 'Moonwell Ritual', "The Archmage's Spire"],
      ['Elven scouts slip between the silver trunks.', 'Stalkers and archers spring from the undergrowth.', 'Spellcasters draw power from the moonwell.', 'Elyndra the Elven Archmage guards the highest spire.'],
      ['swift', 'warded'],
    ),
  },
  {
    id: 'cinder_abyss',
    name: 'Cinder Abyss',
    subtitle: 'Kingdom of the Demon Legions',
    race: 'demon',
    tier: 3,
    bossId: 'boss_demon_overlord',
    lore: 'A kingdom built on bridges of black glass above a lake of fire. Every legion answers to Malzareth, and every legion wants his throne.',
    image: '/art/realm-cinder.jpg',
    accent: '#ff9d5c',
    accent2: '#ef5a3c',
    stages: stageSet(
      ['Ashgate', 'Hound Packs', 'The Burning Stair', 'Throne of Cinders'],
      ['Demon outriders test the gate of ash.', 'Infernal hounds hunt in eager packs.', 'Flames climb the stair to the throne.', 'Malzareth the Demon Overlord rises from his throne.'],
      ['battle_fury', 'blood_pact'],
    ),
  },
  {
    id: 'hollowmere_crypts',
    name: 'Hollowmere Crypts',
    subtitle: 'Kingdom of the Restless Dead',
    race: 'phantom',
    tier: 4,
    bossId: 'boss_phantom_king',
    lore: 'The living left Hollowmere centuries ago. The dead stayed, kept their court, and elected a king who never intended to die in the first place.',
    image: '/art/realm-hollowmere.jpg',
    accent: '#b9a6ff',
    accent2: '#7fe3ff',
    stages: stageSet(
      ['Pale Causeway', 'Charnel Vigil', 'The Screaming Vault', 'Court of the Last King'],
      ['Wraiths drift across the fogbound causeway.', 'A ghostly vigil guards the old ossuary.', 'Something in the vault has been waiting to scream.', 'Morvane the Phantom King holds his final court.'],
      ['warded', 'swift'],
    ),
  },
  {
    id: 'drakespire_peaks',
    name: 'Drakespire Peaks',
    subtitle: 'Aerie of the Dragon Flights',
    race: 'dragon',
    tier: 5,
    bossId: 'boss_ancient_dragon',
    lore: 'Above the clouds, the dragon flights nest on Drakespire. They do not conquer. They simply take what they want and dare the world to object.',
    image: '/art/realm-drakespire.jpg',
    accent: '#ffbf6b',
    accent2: '#ff8a3d',
    stages: stageSet(
      ['Windscar Ledge', 'Wyvern Roost', 'The Molten Stair', "Vaelthar's Aerie"],
      ['Young drakes circle the windswept ledge.', 'A wyvern roost wakes at your approach.', 'Heat rolls down the stair from the volcano throat.', 'Vaelthar the Ancient Dragon unfolds his wings.'],
      ['blood_pact', 'battle_fury'],
    ),
  },
  {
    id: 'titanfall_ruins',
    name: 'Titanfall Ruins',
    subtitle: 'Vault of the First Forged',
    race: 'golem',
    tier: 6,
    bossId: 'boss_titan_golem',
    lore: 'The oldest kingdom is a ruin because its guardian is still doing its job. The First Forged was told to protect the vault. No one ever told it to stop.',
    image: '/art/realm-titan.jpg',
    accent: '#8fe8ff',
    accent2: '#e0b45f',
    stages: stageSet(
      ['Outer Runes', 'Iron Watch', 'The Deep Forge', 'Heart of the First Forged'],
      ['Old runes flicker awake along the outer wall.', 'The iron watch turns its head in unison.', 'The deep forge still burns with stolen dragonfire.', 'The Titan Golem, First Forged, opens its rune core.'],
      ['iron_hide', 'warded'],
    ),
  },
];

export const REALM_MAP: Record<string, RealmDef> = Object.fromEntries(REALMS.map((r) => [r.id, r]));

export function isRealmUnlocked(realmId: string, cleared: Record<string, number>): boolean {
  const idx = REALMS.findIndex((r) => r.id === realmId);
  if (idx <= 0) return true;
  const prev = REALMS[idx - 1];
  return (cleared[prev.id] ?? 0) >= 4;
}

export function secondaryRaceFor(primary: Race, tier: number): Race {
  const idx = RACE_ORDER.indexOf(primary);
  return RACE_ORDER[(idx + tier) % 6];
}

function pickWeightedUnique(pool: UnitDef[], weights: (u: UnitDef) => number, count: number, rng: RNG, exclude: Set<string>): UnitDef[] {
  const out: UnitDef[] = [];
  let guard = 0;
  while (out.length < count && guard < 200) {
    guard += 1;
    const candidates = pool.filter((u) => !exclude.has(u.id));
    if (!candidates.length) break;
    const ws = candidates.map((u) => Math.max(0.01, weights(u)));
    const total = ws.reduce((a, b) => a + b, 0);
    let roll = rng.next() * total;
    let chosen = candidates[candidates.length - 1];
    for (let i = 0; i < candidates.length; i++) {
      roll -= ws[i];
      if (roll <= 0) {
        chosen = candidates[i];
        break;
      }
    }
    out.push(chosen);
    exclude.add(chosen.id);
  }
  return out;
}

/** Enemy evolution stage by campaign tier: tiers 1–2 Stage I, tiers 3–4 Stage II, tiers 5–6 Stage III. */
export function stageBandForTier(tier: number): 1 | 2 | 3 {
  return tier <= 2 ? 1 : tier <= 4 ? 2 : 3;
}

/** Endless Rift enemy evolution stage by wave. */
export function stageBandForWave(wave: number): 1 | 2 | 3 {
  return wave <= 5 ? 1 : wave <= 11 ? 2 : 3;
}

function pickEnemyDefs(primary: Race, secondary: Race, count: number, rng: RNG, exclude: Set<string> = new Set(), stage: 1 | 2 | 3 = 1): UnitDef[] {
  const racePool = secondary !== primary ? [...RACE_UNITS[primary], ...RACE_UNITS[secondary]] : [...RACE_UNITS[primary]];
  const pool = racePool.filter((u) => (u.stage ?? 1) === stage);
  const raceWeight = (u: UnitDef) => (u.race === primary ? 3.4 : u.race === secondary ? 1.15 : 0);
  const picked: UnitDef[] = [];
  const ex = new Set(exclude);
  const frontline = pool.filter((u) => u.race === primary && (u.role === 'tank' || u.role === 'melee'));
  picked.push(...pickWeightedUnique(frontline.length ? frontline : pool, raceWeight, Math.min(1, count), rng, ex));
  if (count >= 4) {
    const support = pool.filter((u) => u.role === 'healer' || u.role === 'support');
    picked.push(...pickWeightedUnique(support.length ? support : pool, raceWeight, 1, rng, ex));
  }
  picked.push(...pickWeightedUnique(pool, raceWeight, count - picked.length, rng, ex));
  if (picked.length < count) picked.push(...pickWeightedUnique(pool, () => 1, count - picked.length, rng, ex));
  return picked.slice(0, count);
}

const FRONT_ROLES = new Set(['tank', 'melee', 'assassin']);
const ROLE_PRIORITY: Record<string, number> = { tank: 0, melee: 1, assassin: 2, support: 3, summoner: 4, control: 5, healer: 6, ranged: 7 };

function assignFormation(defs: UnitDef[], rng: RNG, boss?: UnitDef): TeamSnapshot[] {
  const slots: (UnitDef | null)[] = Array(7).fill(null);
  const freeFront = boss ? [1, 2] : [0, 1, 2];
  const freeBack = [3, 4, 5, 6];
  if (boss) slots[0] = boss;
  const shuffled = rng.shuffle(defs).sort((a, b) => (ROLE_PRIORITY[a.role] ?? 9) - (ROLE_PRIORITY[b.role] ?? 9));
  for (const def of shuffled) {
    const wantsFront = FRONT_ROLES.has(def.role);
    let slot: number | undefined;
    if (wantsFront && freeFront.length) slot = freeFront.shift();
    else if (!wantsFront && freeBack.length) slot = freeBack.shift();
    else if (freeFront.length) slot = freeFront.shift();
    else if (freeBack.length) slot = freeBack.shift();
    if (slot !== undefined) slots[slot] = def;
  }
  const team: TeamSnapshot[] = [];
  slots.forEach((def, slot) => {
    if (def) team.push({ unitId: def.id, star: 1, artifactId: null, slot });
  });
  return team;
}

export interface EnemyBlueprint {
  team: TeamSnapshot[];
  name: string;
  kind: 'skirmish' | 'elite' | 'boss' | 'endless';
  power: number;
  enemyModifierId?: string;
  globalModifierId?: string;
  bossId?: string;
  subtitle: string;
  enemyMods: BattleMods;
  globalMods?: BattleMods;
  stageName: string;
}

function clampStar(value: number): number {
  return Math.min(3, Math.max(1, value));
}

export function generateCampaignBlueprint(realm: RealmDef, stage: StageDef, seed: number): EnemyBlueprint {
  const rng = new RNG(seed);
  const isBoss = stage.kind === 'boss';
  const secondary = secondaryRaceFor(realm.race, realm.tier);
  // Enemy strength scales through evolution stages by tier (Stage I → II → III) instead of star rank.
  const star = 1;
  const tierScale = realm.tier - 1;

  if (isBoss) {
    const bossDef = UNIT_MAP[realm.bossId];
    const totalSize = Math.min(7, 3 + realm.tier);
    const minions = pickEnemyDefs(realm.race, secondary, Math.max(0, totalSize - 1), rng, new Set([bossDef.id]), stageBandForTier(realm.tier));
    const team = assignFormation(minions, rng, bossDef);
    for (const t of team) {
      if (t.unitId === bossDef.id) t.star = 1;
      else t.star = star;
    }
    const power = 0.56 + tierScale * 0.075;
    const enemyMods: BattleMods = { hpPct: power - 1, attackPct: power - 1 };
    return {
      team,
      name: bossDef.name,
      kind: 'boss',
      bossId: bossDef.id,
      power: Math.round(snapshotPower(team) * power),
      subtitle: bossDef.bossTitle ?? stage.name,
      enemyMods,
      stageName: stage.name,
    };
  }

  const size = Math.min(7, 2 + Math.ceil(realm.tier * 0.7) + Math.floor(stage.stage * 0.5));
  const defs = pickEnemyDefs(realm.race, secondary, size, rng, new Set(), stageBandForTier(realm.tier));
  const team = assignFormation(defs, rng);
  for (const t of team) t.star = star;
  const isElite = stage.kind === 'elite';
  const power = 0.55 + tierScale * 0.075 + (stage.stage - 1) * 0.03 + (isElite ? 0.02 : 0);
  const enemyMods: BattleMods = { hpPct: power - 1, attackPct: power - 1 };
  const mod = stage.modifierId ? ENEMY_MODIFIERS[stage.modifierId] : undefined;
  if (mod) {
    for (const [key, value] of Object.entries(mod.mods)) {
      const k = key as keyof BattleMods;
      (enemyMods as Record<string, number>)[k] = (enemyMods[k] ?? 0) + (value ?? 0);
    }
  }
  const names: Record<string, string[]> = {
    orc: ['Ashen Scouts', 'Cinderfang Warband', 'Redgrass Marauders'],
    elf: ['Silverleaf Sentinels', 'Moonlit Rangers', 'Thornwood Vigil'],
    demon: ['Emberclaw Legion', 'Abyssal Outriders', 'Cinderborn Pack'],
    phantom: ['Hollowmere Wraiths', 'Pale Choir', 'Cryptbound Watch'],
    dragon: ['Drakespire Flight', 'Emberwing Brood', 'Stormscale Hunters'],
    golem: ['Runebound Wardens', 'Iron Watch', 'Vault Sentinels'],
  };
  const poolNames = names[realm.race];
  const name = isElite && mod ? mod.name : rng.pick(poolNames);
  return {
    team,
    name,
    kind: isElite ? 'elite' : 'skirmish',
    power: Math.round(snapshotPower(team) * power),
    enemyModifierId: stage.modifierId,
    subtitle: isElite && mod ? mod.name : stage.kind === 'skirmish' ? 'Skirmish' : 'Elite Encounter',
    enemyMods,
    stageName: stage.name,
  };
}

export function endlessModifier(wave: number): ModifierDef {
  return ENDLESS_MODIFIERS[(wave - 1) % ENDLESS_MODIFIERS.length];
}

export function endlessRace(wave: number, seed: number): Race {
  return RACE_ORDER[(Math.floor(Math.abs(seed) / 7) + wave - 1) % RACE_ORDER.length];
}

export function generateEndlessBlueprint(wave: number, seed: number): EnemyBlueprint {
  const rng = new RNG(seed);
  const bossWave = wave % 5 === 0;
  const role = endlessRace(wave, seed);
  const secondary = RACE_ORDER[(RACE_ORDER.indexOf(role) + 2) % 6];
  const global = endlessModifier(wave);
  // Star rank rises when the enemy evolution stage is already maxed, keeping the wave curve smooth.
  const star = clampStar(wave < 12 ? 1 : wave < 20 ? 2 : 3);
  const scale = 0.74 + (wave - 1) * 0.09 + (bossWave ? 0.02 : 0);
  let team: TeamSnapshot[];
  let name: string;
  let bossId: string | undefined;
  let kind: EnemyBlueprint['kind'] = bossWave ? 'boss' : 'endless';

  if (bossWave) {
    const bossIdx = Math.floor((wave - 1) / 5) % REALMS.length;
    const bossDef = UNIT_MAP[REALMS[bossIdx].bossId];
    bossId = bossDef.id;
    const size = Math.min(7, 3 + Math.floor(wave / 5));
    const defs = pickEnemyDefs(bossDef.race, secondary, Math.max(0, size - 1), rng, new Set([bossDef.id]), stageBandForWave(wave));
    team = assignFormation(defs, rng, bossDef);
    for (const t of team) t.star = t.unitId === bossDef.id ? 1 : star;
    name = bossDef.name;
  } else {
    const size = Math.min(7, 2 + Math.ceil(wave / 3));
    const defs = pickEnemyDefs(role, secondary, size, rng, new Set(), stageBandForWave(wave));
    team = assignFormation(defs, rng);
    for (const t of team) t.star = star;
    name = `${RACE_INFO[role].name} Riftspawn`;
  }

  const enemyMods: BattleMods = { hpPct: scale - 1, attackPct: scale - 1 };
  return {
    team,
    name,
    kind,
    power: Math.round(snapshotPower(team) * scale),
    bossId,
    globalModifierId: global.id,
    globalMods: global.mods,
    enemyMods,
    subtitle: `Wave ${wave} · ${global.name}`,
    stageName: `Wave ${wave}`,
  };
}

export interface RewardInfo {
  gold: number;
  xp: number;
  chestChance: number;
}

export function campaignRewards(realm: RealmDef, stage: StageDef): RewardInfo {
  const boss = stage.kind === 'boss';
  const elite = stage.kind === 'elite';
  return {
    gold: 7 + realm.tier * 2 + stage.stage + (elite ? 2 : 0) + (boss ? 10 : 0),
    xp: 24 + realm.tier * 7 + stage.stage * 4 + (boss ? 25 : 0) + (elite ? 6 : 0),
    chestChance: boss ? 1 : elite ? 0.6 : 0.28,
  };
}

export function endlessRewards(wave: number, boss: boolean): RewardInfo {
  return {
    gold: Math.round(6 + wave * 1.6 + (boss ? 8 : 0)),
    xp: Math.round(18 + wave * 4 + (boss ? 15 : 0)),
    chestChance: Math.min(0.85, 0.22 + (boss ? 0.5 : 0) + wave * 0.015),
  };
}

export function activeSnapshotFromTeam(team: (UnitInstance | null)[], teamSize: number): TeamSnapshot[] {
  const out: TeamSnapshot[] = [];
  for (let i = 0; i < teamSize; i++) {
    const inst = team[i];
    if (inst) out.push({ unitId: inst.unitId, star: inst.star, artifactId: inst.artifactId ?? null, slot: i });
  }
  return out;
}

export function snapshotRaceCounts(team: TeamSnapshot[]): Record<Race, number> {
  const fake: UnitInstance[] = team.map((t, i) => ({ uid: `s${i}`, unitId: t.unitId, star: Math.min(3, Math.max(1, t.star)) as 1 | 2 | 3, artifactId: t.artifactId ?? null }));
  return raceCounts(fake);
}
