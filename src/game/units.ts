import type { Race, RaceBonus, Role, UnitDef } from './types';

export const RACE_ORDER: Race[] = ['orc', 'elf', 'demon', 'phantom', 'dragon', 'golem'];

export interface RaceSynergyTier {
  count: number;
  desc: string;
  bonus: RaceBonus;
}

export interface RaceInfo {
  name: string;
  singular: string;
  color: string;
  color2: string;
  passiveName: string;
  passiveDesc: string;
  synergyTitle: string;
  synergies: RaceSynergyTier[];
  beats: Race;
  weakTo: Race;
  lore: string;
}

export const RACE_INFO: Record<Race, RaceInfo> = {
  orc: {
    name: 'Orcs',
    singular: 'Orc',
    color: '#7fb541',
    color2: '#c98f3a',
    passiveName: 'Bloodrage',
    passiveDesc: 'Gains +6% Attack each time it takes direct damage (up to 8 stacks). Gains +12% Attack when an ally falls.',
    synergyTitle: 'Warband Fury',
    synergies: [
      { count: 2, desc: 'Orcs gain +14% Attack.', bonus: { attackPct: 0.14 } },
      { count: 4, desc: 'Orcs gain +30% Attack, +12% Health, and 12% lifesteal.', bonus: { attackPct: 0.3, hpPct: 0.12, lifesteal: 0.12 } },
    ],
    beats: 'golem',
    weakTo: 'phantom',
    lore: 'Born in the ash plains, orcs turn every wound into a reason to swing harder. They crush stone and iron, but spectral blades cut through their fury.',
  },
  elf: {
    name: 'Elves',
    singular: 'Elf',
    color: '#5fd7b0',
    color2: '#9ee7ff',
    passiveName: 'Keen Senses',
    passiveDesc: '+10% Critical Chance.',
    synergyTitle: 'Moonlit Precision',
    synergies: [
      { count: 2, desc: 'Elves gain +12% Critical Chance and +10% Attack Speed.', bonus: { crit: 0.12, aspdPct: 0.1 } },
      { count: 4, desc: 'Elves gain +25% Critical Chance and +22% Attack Speed.', bonus: { crit: 0.25, aspdPct: 0.22 } },
    ],
    beats: 'demon',
    weakTo: 'dragon',
    lore: 'The forest remembers every oath. Elves strike with perfect timing, mending their kin and banishing demonfire with cold starlight.',
  },
  demon: {
    name: 'Demons',
    singular: 'Demon',
    color: '#ef5a3c',
    color2: '#ffb347',
    passiveName: 'Infernal Brand',
    passiveDesc: 'Basic attacks burn for 6% Attack per second for 3s.',
    synergyTitle: 'Infernal Pact',
    synergies: [
      { count: 2, desc: "Demons' burn damage is increased by 50%.", bonus: { burnPct: 0.5 } },
      { count: 4, desc: "Demons' burn damage is increased by 100% and they gain +15% Attack.", bonus: { burnPct: 1.0, attackPct: 0.15 } },
    ],
    beats: 'phantom',
    weakTo: 'elf',
    lore: 'Every demon carries a piece of the Cinder Abyss inside its chest. Their fire clings to spirit and flesh alike, but elven magic sears them clean.',
  },
  phantom: {
    name: 'Phantoms',
    singular: 'Phantom',
    color: '#a58bff',
    color2: '#6fe3ff',
    passiveName: 'Incorporeal',
    passiveDesc: '15% Dodge. Once per battle, falling below 35% Health phases it out of reach for 1.5s.',
    synergyTitle: 'Eternal Shade',
    synergies: [
      { count: 2, desc: 'Phantoms gain +12% Dodge.', bonus: { dodge: 0.12 } },
      { count: 4, desc: 'Phantoms gain +22% Dodge and +15% Attack Speed.', bonus: { dodge: 0.22, aspdPct: 0.15 } },
    ],
    beats: 'orc',
    weakTo: 'demon',
    lore: 'Hollowmere keeps its dead restless. Phantoms slip between strikes and rise again from broken bone, yet demonfire eats the soul itself.',
  },
  dragon: {
    name: 'Dragons',
    singular: 'Dragon',
    color: '#ff8a3d',
    color2: '#ffd66b',
    passiveName: 'Apex Predator',
    passiveDesc: 'Basic attacks splash 25% of their damage onto enemies near the target.',
    synergyTitle: 'Apex Flight',
    synergies: [
      { count: 2, desc: 'Dragons gain +15% Attack.', bonus: { attackPct: 0.15 } },
      { count: 4, desc: 'Dragons gain +28% Attack and splash an extra 25% damage.', bonus: { attackPct: 0.28, splashPct: 0.25 } },
    ],
    beats: 'elf',
    weakTo: 'golem',
    lore: 'From Drakespire s peak they rule the sky. Dragonfire scatters elven formations, but runed golem hide shrugs off flame and claw.',
  },
  golem: {
    name: 'Golems',
    singular: 'Golem',
    color: '#63a8c9',
    color2: '#d7b57a',
    passiveName: 'Living Stone',
    passiveDesc: 'Takes 12% less damage. Starts battle with a shield equal to 10% of maximum Health.',
    synergyTitle: 'Forged Bulwark',
    synergies: [
      { count: 2, desc: 'Golems gain +20% Armor and +10% Health.', bonus: { armorPct: 0.2, hpPct: 0.1 } },
      { count: 4, desc: 'Golems gain +40% Armor, +22% Health, and an extra 12% starting shield.', bonus: { armorPct: 0.4, hpPct: 0.22, shieldPct: 0.12 } },
    ],
    beats: 'dragon',
    weakTo: 'orc',
    lore: 'Older than the kingdoms, the Runebound golems guard forgotten vaults. Their stone bodies break dragonfire, while orcish hammers crack them apart.',
  },
};

export const ROLE_LABEL: Record<Role, string> = {
  tank: 'Tank',
  melee: 'Melee DPS',
  ranged: 'Ranged DPS',
  support: 'Support',
  healer: 'Healer',
  summoner: 'Summoner',
  assassin: 'Assassin',
  control: 'Control',
};

export const RARITY_COLOR = {
  common: '#9ca7b8',
  rare: '#59b6ff',
  epic: '#c27dff',
  legendary: '#ffc552',
} as const;

export const RARITY_LABEL = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
} as const;

// —————————————————————————————————————————————
//  ROSTER EXPANSION: this module now serves the 300-species / 900-form roster.
//  Boss encounters and the hidden summon come from legacy.ts.
// —————————————————————————————————————————————
import { LEGACY_SPECIALS } from './legacy';
import {
  getRoster, getStarterIds, makeBossAnatomy, validateRoster,
  SPECIES_PER_RACE, FORMS_PER_SPECIES, TOTAL_SPECIES, TOTAL_FORMS, ROSTER_RACES,
  STAGE_LABEL, STAGE_INFO, formStageLabel, type SpeciesDef, type RosterReport,
} from './roster';

const roster = getRoster();

/** All 300 species, each with its three evolution forms. */
export const SPECIES: SpeciesDef[] = roster.species;
/** All 900 collectible forms (300 species × 3 stages). */
export const ALL_FORMS: UnitDef[] = roster.forms;
const BOSS_FORMS: UnitDef[] = LEGACY_SPECIALS.filter((u) => u.boss).map((u, i) => ({ ...u, anatomy: makeBossAnatomy(u, i) }));
const SUMMON_FORMS: UnitDef[] = LEGACY_SPECIALS.filter((u) => u.hidden);

/** Every unit the engine knows: 900 collectible forms + 6 realm bosses + 1 hidden summon. */
export const UNITS: UnitDef[] = [...ALL_FORMS, ...BOSS_FORMS, ...SUMMON_FORMS];
export const UNIT_MAP: Record<string, UnitDef> = Object.fromEntries(UNITS.map((u) => [u.id, u]));
export const RACE_UNITS: Record<Race, UnitDef[]> = RACE_ORDER.reduce(
  (acc, race) => {
    acc[race] = ALL_FORMS.filter((u) => u.race === race);
    return acc;
  },
  {} as Record<Race, UnitDef[]>,
);
/** Shop stock: Stage I forms only. Higher stages are reached by evolving. */
export const SHOP_UNITS: UnitDef[] = ALL_FORMS.filter((u) => u.stage === 1);
export const BOSS_UNITS: UnitDef[] = BOSS_FORMS;
export const SUMMON_UNITS: UnitDef[] = SUMMON_FORMS;
/** Species per race (50). */
export const RACE_COUNTS: Record<Race, number> = RACE_ORDER.reduce(
  (acc, race) => {
    acc[race] = SPECIES.filter((s) => s.race === race).length;
    return acc;
  },
  {} as Record<Race, number>,
);
/** Collectible forms per race (150). */
export const RACE_FORM_COUNTS: Record<Race, number> = RACE_ORDER.reduce(
  (acc, race) => {
    acc[race] = RACE_UNITS[race].length;
    return acc;
  },
  {} as Record<Race, number>,
);
export const SPECIES_MAP: Record<string, SpeciesDef> = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
/** Initial warband: Stage I forms of two orc and three elf species. */
export const STARTER_IDS: string[] = getStarterIds();

export function getUnitDef(id: string): UnitDef | undefined {
  return UNIT_MAP[id];
}

export { validateRoster, SPECIES_PER_RACE, FORMS_PER_SPECIES, TOTAL_SPECIES, TOTAL_FORMS, ROSTER_RACES, STAGE_LABEL, STAGE_INFO, formStageLabel };
export type { SpeciesDef, RosterReport };
