import type { Race, RaceBonus, Role, UnitDef, UnitVisual } from './types';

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

function v(style: string, scale: number, primary: string, secondary: string, accent: string, glow?: string): UnitVisual {
  return { style, scale, primary, secondary, accent, glow };
}

export const UNITS: UnitDef[] = [
  // ——— ORCS ———
  {
    id: 'ironhide_grunt',
    name: 'Ironhide Grunt',
    race: 'orc',
    role: 'tank',
    rarity: 'common',
    cost: 3,
    unlockLevel: 1,
    lore: 'The first through the gate and the last to leave it. Ironhide Grunts measure a good day by the shields they have broken.',
    base: { hp: 940, attack: 52, attackSpeed: 0.8, armor: 34, moveSpeed: 2.8, crit: 0.04, range: 1.25, radius: 0.58 },
    abilities: [
      {
        name: 'Shield Bash',
        desc: 'Bashes a foe for 100% Attack, stuns it for 1.2s, and raises a shield equal to 12% Health for 5s.',
        cooldown: 5.5,
        effects: [
          { kind: 'damage', target: 'target', mult: 1.0, stun: 1.2 },
          { kind: 'buff', target: 'self', shieldPct: 0.12, duration: 5 },
        ],
      },
      { name: 'Hold the Line', desc: 'Taunts all enemies for 4s at the start of battle.', trigger: 'battleStart', effects: [{ kind: 'status', target: 'self', taunt: 4 }] },
    ],
    visual: v('grunt', 1.0, '#6fa33f', '#3d3a43', '#e0ad48', '#ffd36b'),
  },
  {
    id: 'bloodfang_berserker',
    name: 'Bloodfang Berserker',
    race: 'orc',
    role: 'melee',
    rarity: 'common',
    cost: 3,
    unlockLevel: 1,
    lore: 'He threw away his shield long ago. A Bloodfang fights closest to the enemy line, where the blood is thickest.',
    base: { hp: 640, attack: 84, attackSpeed: 1.0, armor: 14, moveSpeed: 3.5, crit: 0.1, range: 1.2, radius: 0.48 },
    abilities: [
      {
        name: 'Whirlwind',
        desc: 'Sweeps all nearby enemies for 95% Attack and heals for 25% of damage dealt.',
        cooldown: 4.6,
        effects: [{ kind: 'damage', target: 'allEnemies', radius: 1.8, mult: 0.95, lifesteal: 0.25 }],
      },
      { name: 'Bloodbath', desc: 'On a kill, heals for 20% of maximum Health.', trigger: 'onKill', effects: [{ kind: 'heal', target: 'self', healPct: 0.2 }] },
    ],
    visual: v('berserker', 1.0, '#82b84b', '#7a2f25', '#ffd36b', '#ffb347'),
  },
  {
    id: 'tuskgore_raider',
    name: 'Tuskgore Raider',
    race: 'orc',
    role: 'assassin',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 1,
    lore: 'The raider marks the weakest foe in the enemy camp, then carves a straight line to it.',
    base: { hp: 560, attack: 78, attackSpeed: 1.05, armor: 12, moveSpeed: 4.0, crit: 0.16, range: 1.2, radius: 0.45 },
    abilities: [
      {
        name: 'Gore Rush',
        desc: 'Rushes the weakest backline foe for 190% Attack, stuns it for 0.8s, and deals 50% more to foes below 35% Health.',
        cooldown: 6.0,
        effects: [
          { kind: 'dash', target: 'backlineEnemy', untargetable: 0.3 },
          { kind: 'damage', target: 'target', mult: 1.9, stun: 0.8, execute: 0.35 },
        ],
      },
    ],
    visual: v('raider', 0.98, '#6b9e42', '#4a3628', '#e8b04a', '#ffd36b'),
  },
  {
    id: 'duskwood_hunter',
    name: 'Duskwood Hunter',
    race: 'orc',
    role: 'ranged',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 2,
    lore: 'Patient beyond measure, a Duskwood Hunter tracks a target for days before loosing a single iron-tipped bolt.',
    base: { hp: 470, attack: 74, attackSpeed: 0.95, armor: 10, moveSpeed: 3.1, crit: 0.18, range: 6.2, radius: 0.43 },
    abilities: [
      {
        name: 'Piercing Shot',
        desc: 'Fires a heavy bolt for 190% Attack as magic damage, ignoring half of the target s Armor.',
        cooldown: 4.2,
        effects: [{ kind: 'damage', target: 'target', mult: 1.9, magic: true }],
      },
    ],
    visual: v('hunter', 0.96, '#5d8c3a', '#353029', '#d99a3a', '#ffcf6b'),
  },
  {
    id: 'skullcaller_shaman',
    name: 'Skullcaller Shaman',
    race: 'orc',
    role: 'support',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 4,
    lore: 'The ancestors answer when the skulls rattle. A Skullcaller turns grief into strength and strength into victory.',
    base: { hp: 520, attack: 58, attackSpeed: 0.8, armor: 14, moveSpeed: 3.1, crit: 0.05, range: 5.8, radius: 0.45 },
    abilities: [
      {
        name: 'Ancestral Surge',
        desc: 'Grants all allies +22% Attack and +15% Attack Speed for 6s, and heals the most injured ally for 7% of their Health.',
        cooldown: 6.5,
        effects: [
          { kind: 'buff', target: 'allAllies', attackPct: 0.22, aspdPct: 0.15, duration: 6 },
          { kind: 'heal', target: 'lowestAlly', healPct: 0.07 },
        ],
      },
      {
        name: 'Vengeance Rite',
        desc: 'When an ally falls, grants all allies +10% Attack for 5s.',
        trigger: 'onAllyDeath',
        cooldown: 4,
        effects: [{ kind: 'buff', target: 'allAllies', attackPct: 0.1, duration: 5 }],
      },
    ],
    visual: v('shaman', 0.98, '#6c9f45', '#3c2a4a', '#d8b05a', '#a5ff8a'),
  },
  {
    id: 'warhorn_chief',
    name: 'Warhorn Chief',
    race: 'orc',
    role: 'support',
    rarity: 'epic',
    cost: 5,
    unlockLevel: 3,
    lore: 'When the great horn sounds, broken lines reform. The chief asks for one more push, and the warband gives it.',
    base: { hp: 850, attack: 66, attackSpeed: 0.82, armor: 30, moveSpeed: 3.0, crit: 0.06, range: 1.3, radius: 0.55 },
    abilities: [
      {
        name: 'Warhorn',
        desc: 'Grants all allies +25% Attack, +20% Attack Speed, and an 8% Health shield for 6s.',
        cooldown: 8.0,
        effects: [{ kind: 'buff', target: 'allAllies', attackPct: 0.25, aspdPct: 0.2, shieldPct: 0.08, duration: 6 }],
      },
      {
        name: 'Rally',
        desc: 'At battle start, grants all allies +10% Attack for 8s.',
        trigger: 'battleStart',
        effects: [{ kind: 'buff', target: 'allAllies', attackPct: 0.1, duration: 8 }],
      },
    ],
    visual: v('chief', 1.08, '#74a844', '#5b2f22', '#f2bc4f', '#ffd36b'),
  },
  {
    id: 'razorback_warboar',
    name: 'Razorback Warboar',
    race: 'orc',
    role: 'melee',
    rarity: 'epic',
    cost: 5,
    unlockLevel: 5,
    lore: 'Saddled with iron plates and fed on ember-root, the Razorback charges first and asks questions never.',
    base: { hp: 760, attack: 88, attackSpeed: 1.0, armor: 22, moveSpeed: 3.9, crit: 0.12, range: 1.25, radius: 0.6 },
    abilities: [
      {
        name: 'Boar Charge',
        desc: 'Charges a foe for 160% Attack, stuns it for 0.8s, and gains +25% Attack Speed for 4s.',
        cooldown: 5.5,
        effects: [
          { kind: 'dash', target: 'target', untargetable: 0.2 },
          { kind: 'damage', target: 'target', mult: 1.6, stun: 0.8 },
          { kind: 'buff', target: 'self', aspdPct: 0.25, duration: 4 },
        ],
      },
      {
        name: 'Frenzied Hide',
        desc: 'When struck, gains +10 Armor for 6s (4s cooldown).',
        trigger: 'onDamaged',
        cooldown: 4.0,
        effects: [{ kind: 'buff', target: 'self', armor: 10, duration: 6 }],
      },
    ],
    visual: v('boar', 1.08, '#5a7d3a', '#4a2d24', '#e8b04a', '#ffb347'),
  },
  {
    id: 'siege_brute',
    name: 'Siege Brute',
    race: 'orc',
    role: 'tank',
    rarity: 'legendary',
    cost: 7,
    unlockLevel: 6,
    lore: 'They built a battering ram with tusks. Siege Brutes do not break formations; they break the ground the formation stands on.',
    base: { hp: 1550, attack: 86, attackSpeed: 0.65, armor: 48, moveSpeed: 2.4, crit: 0.05, range: 1.4, radius: 0.72 },
    abilities: [
      {
        name: 'Earthshaker',
        desc: 'Slams the ground, dealing 105% Attack to nearby enemies, stunning them for 0.7s, and raising a 20% Health shield for 5s.',
        cooldown: 6.5,
        effects: [
          { kind: 'damage', target: 'allEnemies', center: 'self', radius: 3.3, mult: 1.05, stun: 0.7 },
          { kind: 'buff', target: 'self', shieldPct: 0.2, duration: 5 },
        ],
      },
      {
        name: 'Unbroken',
        desc: 'Once per battle, when falling below 35% Health, heals 25% Health and raises a 20% Health shield for 6s.',
        trigger: 'onLowHealth',
        hpThreshold: 0.35,
        once: true,
        effects: [
          { kind: 'heal', target: 'self', healPct: 0.25 },
          { kind: 'buff', target: 'self', shieldPct: 0.2, duration: 6 },
        ],
      },
    ],
    visual: v('brute', 1.22, '#6c9e43', '#4c3a31', '#f0b54a', '#ffb347'),
  },
  {
    id: 'boss_orc_warlord',
    name: 'Grokmar, Orc Warlord',
    race: 'orc',
    role: 'tank',
    rarity: 'legendary',
    cost: 0,
    unlockLevel: 99,
    boss: true,
    bossTitle: 'Orc Warlord',
    lore: 'Grokmar has broken a hundred shields and taken a thousand blows. Every scar makes him stronger.',
    base: { hp: 3600, attack: 112, attackSpeed: 0.82, armor: 42, moveSpeed: 2.7, crit: 0.12, range: 1.6, radius: 0.86 },
    abilities: [
      {
        name: "Warlord's Cleave",
        desc: 'Cleaves a wide arc for 120% Attack to nearby enemies and heals for 20% of damage dealt.',
        cooldown: 4.5,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'target', radius: 2.7, mult: 1.2, lifesteal: 0.2 }],
      },
      {
        name: 'Rally the Horde',
        desc: 'When an ally falls, grants remaining allies +15% Attack and +10% Attack Speed for 6s.',
        trigger: 'onAllyDeath',
        cooldown: 3,
        effects: [{ kind: 'buff', target: 'allAllies', attackPct: 0.15, aspdPct: 0.1, duration: 6 }],
      },
    ],
    phases: [
      {
        threshold: 0.66,
        name: 'Horn of Carnage',
        text: 'Grokmar summons a Tuskgore Raider and whips the horde into a frenzy!',
        effects: [
          { kind: 'summon', unitId: 'tuskgore_raider', count: 1, hpPct: 0.55, attackPct: 0.6 },
          { kind: 'buff', target: 'allAllies', attackPct: 0.25, aspdPct: 0.2, duration: 99 },
        ],
      },
      {
        threshold: 0.33,
        name: 'Unstoppable Warlord',
        text: 'The ground splits beneath Grokmar s fist!',
        effects: [
          { kind: 'buff', target: 'self', shieldPct: 0.25, duration: 99 },
          { kind: 'damage', target: 'allEnemies', center: 'self', radius: 4.4, mult: 1.2 },
          { kind: 'status', target: 'allEnemies', stun: 0.8 },
        ],
      },
    ],
    visual: v('boss', 1.82, '#6f9f3d', '#4a2f22', '#f3b84a', '#ffb347'),
  },
  // ——— ELVES ———
  {
    id: 'moonlit_archer',
    name: 'Moonlit Archer',
    race: 'elf',
    role: 'ranged',
    rarity: 'common',
    cost: 3,
    unlockLevel: 1,
    lore: 'She does not count arrows. She counts heartbeats between them.',
    base: { hp: 420, attack: 66, attackSpeed: 1.0, armor: 8, moveSpeed: 3.2, crit: 0.18, range: 6.4, radius: 0.42 },
    abilities: [
      {
        name: 'Twin Volley',
        desc: 'Looses two arrows at a foe, each dealing 82% Attack.',
        cooldown: 4.5,
        effects: [{ kind: 'damage', target: 'target', mult: 0.82, hits: 2 }],
      },
    ],
    visual: v('archer', 0.96, '#f0d5c1', '#3e7d68', '#a5f2d6', '#7cf5d0'),
  },
  {
    id: 'thornblade_stalker',
    name: 'Thornblade Stalker',
    race: 'elf',
    role: 'assassin',
    rarity: 'common',
    cost: 3,
    unlockLevel: 1,
    lore: 'A drop of venom from the Thornwood is enough. The Stalker carries enough for a whole warband.',
    base: { hp: 500, attack: 72, attackSpeed: 1.15, armor: 8, moveSpeed: 4.1, crit: 0.2, range: 1.15, radius: 0.4 },
    abilities: [
      {
        name: 'Venom Strike',
        desc: 'Darts to the weakest backline foe and strikes for 145% Attack, poisoning it for 6s.',
        cooldown: 5.0,
        effects: [
          { kind: 'dash', target: 'backlineEnemy', untargetable: 0.25 },
          { kind: 'damage', target: 'target', mult: 1.45, poison: 0.22 },
        ],
      },
    ],
    visual: v('stalker', 0.94, '#e9cdb8', '#2d4a3b', '#8df2a4', '#7cf5d0'),
  },
  {
    id: 'sylvian_druid',
    name: 'Sylvian Druid',
    race: 'elf',
    role: 'healer',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 1,
    lore: 'Where the druid walks, moss spreads over old wounds. She asks the forest for help, and the forest listens.',
    base: { hp: 520, attack: 56, attackSpeed: 0.8, armor: 12, moveSpeed: 3.0, crit: 0.05, range: 5.6, radius: 0.45 },
    abilities: [
      {
        name: "Nature's Bloom",
        desc: 'Heals the most injured ally for 14% of their Health plus 80% Attack, cleanses them, and grants +12% Attack for 5s.',
        cooldown: 5.5,
        effects: [
          { kind: 'heal', target: 'lowestAlly', healPct: 0.14, mult: 0.8, cleanse: true },
          { kind: 'buff', target: 'lowestAlly', attackPct: 0.12, duration: 5 },
        ],
      },
    ],
    visual: v('druid', 1.0, '#e6c8ad', '#3f6b45', '#c8ef7a', '#b6ff8a'),
  },
  {
    id: 'starfire_magus',
    name: 'Starfire Magus',
    race: 'elf',
    role: 'ranged',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 2,
    lore: 'The stars are not distant lights to a Magus. They are kindling.',
    base: { hp: 430, attack: 84, attackSpeed: 0.8, armor: 8, moveSpeed: 3.0, crit: 0.15, range: 7.0, radius: 0.42 },
    abilities: [
      {
        name: 'Starfall',
        desc: 'Calls starfire onto a foe and nearby enemies for 110% Attack as magic damage.',
        cooldown: 5.5,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'target', radius: 1.9, mult: 1.1, magic: true }],
      },
    ],
    visual: v('magus', 1.0, '#f0d8c6', '#3a3a7a', '#9cd8ff', '#a6c8ff'),
  },
  {
    id: 'spirit_healer',
    name: 'Spirit Healer',
    race: 'elf',
    role: 'healer',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 4,
    lore: 'Her lantern holds the last spark of every elf who fell in the wood. She lends that light to the living.',
    base: { hp: 510, attack: 52, attackSpeed: 0.82, armor: 12, moveSpeed: 3.0, crit: 0.05, range: 5.8, radius: 0.42 },
    abilities: [
      {
        name: 'Radiant Mending',
        desc: 'Heals the most injured ally for 20% of their Health plus 60% Attack.',
        cooldown: 5.0,
        effects: [{ kind: 'heal', target: 'lowestAlly', healPct: 0.2, mult: 0.6 }],
      },
      {
        name: 'Guiding Light',
        desc: 'When an ally falls, heals all remaining allies for 6% of their Health.',
        trigger: 'onAllyDeath',
        cooldown: 2.5,
        effects: [{ kind: 'heal', target: 'allAllies', healPct: 0.06 }],
      },
    ],
    visual: v('healer', 0.98, '#f5dece', '#e8e2c8', '#ffe08a', '#fff1b0'),
  },
  {
    id: 'elder_treant',
    name: 'Elder Treant',
    race: 'elf',
    role: 'tank',
    rarity: 'epic',
    cost: 5,
    unlockLevel: 3,
    lore: 'It was old when the first moon rose. When it speaks, the forest shakes; when it walks, the forest follows.',
    base: { hp: 1400, attack: 64, attackSpeed: 0.62, armor: 42, moveSpeed: 2.2, crit: 0.03, range: 1.4, radius: 0.72 },
    abilities: [
      {
        name: 'Roots of Wrath',
        desc: 'Erupts roots around itself, dealing 90% Attack to nearby enemies and stunning them for 1.0s.',
        cooldown: 6.5,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'self', radius: 2.8, mult: 0.9, stun: 1.0 }],
      },
      {
        name: 'Deep Roots',
        desc: 'Taunts enemies for 4.5s at the start of battle.',
        trigger: 'battleStart',
        effects: [{ kind: 'status', target: 'self', taunt: 4.5 }],
      },
      {
        name: 'Bark Skin',
        desc: 'Once per battle, below 35% Health it heals 15% Health and gains a 20% Health shield for 6s.',
        trigger: 'onLowHealth',
        hpThreshold: 0.35,
        once: true,
        effects: [
          { kind: 'heal', target: 'self', healPct: 0.15 },
          { kind: 'buff', target: 'self', shieldPct: 0.2, duration: 6 },
        ],
      },
    ],
    visual: v('treant', 1.35, '#6b8a4a', '#4a3628', '#b8ef7a', '#b6ff8a'),
  },
  {
    id: 'gladeshadow_warden',
    name: 'Gladeshadow Warden',
    race: 'elf',
    role: 'tank',
    rarity: 'epic',
    cost: 5,
    unlockLevel: 5,
    lore: 'The Warden carries a shield cut from living ironwood. It has never been broken, though many have tried.',
    base: { hp: 1050, attack: 76, attackSpeed: 0.88, armor: 32, moveSpeed: 3.1, crit: 0.1, range: 1.3, radius: 0.55 },
    abilities: [
      {
        name: 'Thorned Bulwark',
        desc: 'Gains a 20% Health shield and +20 Armor for 5s, taunts for 4s, and strikes a foe for 105% Attack.',
        cooldown: 5.5,
        effects: [
          { kind: 'buff', target: 'self', shieldPct: 0.2, armor: 20, duration: 5 },
          { kind: 'status', target: 'self', taunt: 4 },
          { kind: 'damage', target: 'target', mult: 1.05 },
        ],
      },
      {
        name: 'Riposte',
        desc: 'When struck, lashes back for 65% Attack (2.6s cooldown).',
        trigger: 'onDamaged',
        cooldown: 2.6,
        effects: [{ kind: 'damage', target: 'target', mult: 0.65 }],
      },
    ],
    visual: v('warden', 1.06, '#e6c8ad', '#2f5a4a', '#b8ef7a', '#9cf2c8'),
  },
  {
    id: 'phoenix_ranger',
    name: 'Phoenix Ranger',
    race: 'elf',
    role: 'ranged',
    rarity: 'legendary',
    cost: 7,
    unlockLevel: 6,
    lore: 'She bound her soul to a dying phoenix and asked only to carry its fire a little farther. Now she is a dawn that never fades.',
    base: { hp: 720, attack: 98, attackSpeed: 1.05, armor: 16, moveSpeed: 3.5, crit: 0.22, range: 7.0, radius: 0.5 },
    abilities: [
      {
        name: 'Solar Flare',
        desc: 'Engulfs a foe and nearby enemies in sunfire for 125% Attack as magic damage, burning them for 4s.',
        cooldown: 5.0,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'target', radius: 2.2, mult: 1.25, magic: true, burn: 0.18 }],
      },
      {
        name: 'Rebirth',
        desc: 'Once per battle, below 40% Health it cleanses itself, heals 40% Health, and gains +30% Attack Speed for 6s.',
        trigger: 'onLowHealth',
        hpThreshold: 0.4,
        once: true,
        effects: [
          { kind: 'status', target: 'self', cleanse: true },
          { kind: 'heal', target: 'self', healPct: 0.4 },
          { kind: 'buff', target: 'self', aspdPct: 0.3, duration: 6 },
        ],
      },
    ],
    visual: v('phoenix', 1.05, '#ffd9a0', '#b33a1f', '#ffb347', '#ffdd7a'),
  },
  {
    id: 'boss_elven_archmage',
    name: 'Elyndra, Elven Archmage',
    race: 'elf',
    role: 'ranged',
    rarity: 'legendary',
    cost: 0,
    unlockLevel: 99,
    boss: true,
    bossTitle: 'Elven Archmage',
    lore: 'Elyndra has read every book in Silverleaf and written the ones that were missing. The heavens answer when she raises her staff.',
    base: { hp: 3100, attack: 110, attackSpeed: 0.82, armor: 24, moveSpeed: 2.8, crit: 0.15, range: 7.5, radius: 0.76 },
    abilities: [
      {
        name: 'Astral Tempest',
        desc: 'Calls down a storm on a foe and nearby enemies for 105% Attack as magic damage and slows them by 25% for 4s.',
        cooldown: 4.2,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'target', radius: 2.2, mult: 1.05, magic: true, slow: 0.25 }],
      },
      {
        name: 'Arcane Ward',
        desc: 'At battle start, raises a shield equal to 18% Health.',
        trigger: 'battleStart',
        effects: [{ kind: 'buff', target: 'self', shieldPct: 0.18, duration: 99 }],
      },
    ],
    phases: [
      {
        threshold: 0.66,
        name: 'Sylvan Wrath',
        text: 'Elyndra calls a Gladeshadow Warden from the roots and mends her wounds!',
        effects: [
          { kind: 'summon', unitId: 'gladeshadow_warden', count: 1, hpPct: 0.55, attackPct: 0.55 },
          { kind: 'heal', target: 'self', healPct: 0.06 },
        ],
      },
      {
        threshold: 0.33,
        name: 'Celestial Nova',
        text: 'A newborn star blooms above the arena!',
        effects: [
          { kind: 'damage', target: 'allEnemies', center: 'self', radius: 4.6, mult: 1.25, magic: true, slow: 0.35 },
          { kind: 'buff', target: 'self', aspdPct: 0.25, duration: 10 },
        ],
      },
    ],
    visual: v('boss', 1.75, '#f0d8c6', '#2e3f7a', '#9cd8ff', '#a6c8ff'),
  },
  // ——— DEMONS ———
  {
    id: 'cinder_imp',
    name: 'Cinder Imp',
    race: 'demon',
    role: 'ranged',
    rarity: 'common',
    cost: 3,
    unlockLevel: 1,
    lore: 'Small, spiteful, and already on fire. Cinder Imps find the chaos they cause hilarious.',
    base: { hp: 390, attack: 64, attackSpeed: 1.05, armor: 6, moveSpeed: 3.4, crit: 0.1, range: 5.6, radius: 0.36 },
    abilities: [
      {
        name: 'Fireball',
        desc: 'Hurls a fireball for 155% Attack as magic damage and burns the target for 4s.',
        cooldown: 4.0,
        effects: [{ kind: 'damage', target: 'target', mult: 1.55, magic: true, burn: 0.2 }],
      },
    ],
    visual: v('imp', 0.82, '#d9533c', '#5a2520', '#ffb347', '#ffb347'),
  },
  {
    id: 'flameclaw_hellknight',
    name: 'Flameclaw Hellknight',
    race: 'demon',
    role: 'tank',
    rarity: 'common',
    cost: 3,
    unlockLevel: 1,
    lore: 'Its armor was forged in the first furnace of the Abyss. The knight inside has long since become part of the flame.',
    base: { hp: 980, attack: 58, attackSpeed: 0.78, armor: 36, moveSpeed: 2.7, crit: 0.05, range: 1.25, radius: 0.6 },
    abilities: [
      {
        name: 'Hellfire Brand',
        desc: 'Brands a foe for 105% Attack as magic damage, burning it for 4s and cursing it to take 20% more damage for 5s.',
        cooldown: 5.5,
        effects: [{ kind: 'damage', target: 'target', mult: 1.05, magic: true, burn: 0.22, curse: 0.2 }],
      },
      {
        name: 'Infernal Challenge',
        desc: 'Taunts all enemies for 4s at the start of battle.',
        trigger: 'battleStart',
        effects: [{ kind: 'status', target: 'self', taunt: 4 }],
      },
    ],
    visual: v('hellknight', 1.1, '#c94b36', '#2d2b33', '#ffad3d', '#ff8c3a'),
  },
  {
    id: 'bloodrite_warlock',
    name: 'Bloodrite Warlock',
    race: 'demon',
    role: 'control',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 1,
    lore: 'The warlock writes a name in blood and the universe adjusts its plans.',
    base: { hp: 470, attack: 70, attackSpeed: 0.8, armor: 8, moveSpeed: 3.0, crit: 0.08, range: 6.4, radius: 0.42 },
    abilities: [
      {
        name: 'Blood Curse',
        desc: 'Curses a foe to take 30% more damage for 5s, then deals 90% Attack as magic damage.',
        cooldown: 5.5,
        effects: [
          { kind: 'status', target: 'target', curse: 0.3 },
          { kind: 'damage', target: 'target', mult: 0.9, magic: true },
        ],
      },
    ],
    visual: v('warlock', 1.0, '#a83f42', '#3a1f45', '#ff8b4a', '#ff6b5a'),
  },
  {
    id: 'infernal_hound',
    name: 'Infernal Hound',
    race: 'demon',
    role: 'assassin',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 2,
    lore: 'Once it has your scent, distance stops meaning anything.',
    base: { hp: 570, attack: 80, attackSpeed: 1.1, armor: 12, moveSpeed: 4.3, crit: 0.15, range: 1.2, radius: 0.48 },
    abilities: [
      {
        name: 'Infernal Pounce',
        desc: 'Leaps onto the weakest backline foe for 165% Attack, burning it for 4s.',
        cooldown: 5.5,
        effects: [
          { kind: 'dash', target: 'backlineEnemy', untargetable: 0.25 },
          { kind: 'damage', target: 'target', mult: 1.65, burn: 0.2 },
        ],
      },
      {
        name: 'Feed on Flames',
        desc: 'On a kill, heals for 15% of maximum Health.',
        trigger: 'onKill',
        effects: [{ kind: 'heal', target: 'self', healPct: 0.15 }],
      },
    ],
    visual: v('hound', 0.98, '#74302a', '#2b1c1c', '#ff9d3d', '#ff8c3a'),
  },
  {
    id: 'soul_eater',
    name: 'Soul Eater',
    race: 'demon',
    role: 'melee',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 4,
    lore: 'It does not chew. It simply opens its maw and something inside you goes quiet.',
    base: { hp: 700, attack: 86, attackSpeed: 0.95, armor: 18, moveSpeed: 3.3, crit: 0.12, range: 1.25, radius: 0.5 },
    abilities: [
      {
        name: 'Soul Rend',
        desc: 'Rends a foe for 165% Attack, healing for 50% of damage dealt. Deals 50% more to foes below 30% Health.',
        cooldown: 4.8,
        effects: [{ kind: 'damage', target: 'target', mult: 1.65, lifesteal: 0.5, execute: 0.3 }],
      },
    ],
    visual: v('souleater', 1.02, '#8d3a46', '#2f2230', '#ff6f61', '#ff6b5a'),
  },
  {
    id: 'ashen_siren',
    name: 'Ashen Siren',
    race: 'demon',
    role: 'support',
    rarity: 'epic',
    cost: 5,
    unlockLevel: 3,
    lore: 'Her song smells of woodsmoke and last chances. Enemies slow to listen; allies remember why they fight.',
    base: { hp: 580, attack: 68, attackSpeed: 0.85, armor: 10, moveSpeed: 3.1, crit: 0.1, range: 6.0, radius: 0.44 },
    abilities: [
      {
        name: 'Alluring Embers',
        desc: 'Charms all enemies, slowing them by 30% for 4s, and grants all allies +18% Attack for 6s.',
        cooldown: 6.5,
        effects: [
          { kind: 'status', target: 'allEnemies', slow: 0.3 },
          { kind: 'buff', target: 'allAllies', attackPct: 0.18, duration: 6 },
        ],
      },
    ],
    visual: v('siren', 1.02, '#d45a55', '#3d224d', '#ffb86b', '#ff8c9a'),
  },
  {
    id: 'magma_brute',
    name: 'Magma Brute',
    race: 'demon',
    role: 'tank',
    rarity: 'epic',
    cost: 5,
    unlockLevel: 5,
    lore: 'The Abyss recycled a mountain and gave it a temper. Magma Brutes leave footprints that glow for a week.',
    base: { hp: 1450, attack: 70, attackSpeed: 0.68, armor: 44, moveSpeed: 2.5, crit: 0.04, range: 1.35, radius: 0.68 },
    abilities: [
      {
        name: 'Eruption',
        desc: 'Erupts molten rock around itself, dealing 95% Attack to nearby enemies and burning them for 4s.',
        cooldown: 6.5,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'self', radius: 2.9, mult: 0.95, burn: 0.18 }],
      },
      {
        name: 'Molten Hide',
        desc: 'Taunts all enemies for 4s at the start of battle.',
        trigger: 'battleStart',
        effects: [{ kind: 'status', target: 'self', taunt: 4 }],
      },
    ],
    visual: v('brute', 1.18, '#6b2f2c', '#2a1f22', '#ff9b3d', '#ff7a2e'),
  },
  {
    id: 'dread_champion',
    name: 'Dread Champion',
    race: 'demon',
    role: 'melee',
    rarity: 'legendary',
    cost: 7,
    unlockLevel: 6,
    lore: 'Every arena has a champion. The Dread Champion has been champion of the Abyss for nine hundred years, and he is bored.',
    base: { hp: 1150, attack: 110, attackSpeed: 1.0, armor: 28, moveSpeed: 3.6, crit: 0.2, range: 1.35, radius: 0.62 },
    abilities: [
      {
        name: 'Infernal Judgment',
        desc: 'Strikes a foe for 215% Attack, healing for 30% of damage dealt. Deals 50% more to foes below 40% Health.',
        cooldown: 5.5,
        effects: [{ kind: 'damage', target: 'target', mult: 2.15, lifesteal: 0.3, execute: 0.4 }],
      },
      {
        name: 'Dominion',
        desc: 'On a kill, gains +15% Attack and +12% Attack Speed for 8s.',
        trigger: 'onKill',
        effects: [{ kind: 'buff', target: 'self', attackPct: 0.15, aspdPct: 0.12, duration: 8 }],
      },
    ],
    visual: v('champion', 1.14, '#8f2f31', '#2c2230', '#ffb347', '#ff7a2e'),
  },
  {
    id: 'boss_demon_overlord',
    name: 'Malzareth, Demon Overlord',
    race: 'demon',
    role: 'melee',
    rarity: 'legendary',
    cost: 0,
    unlockLevel: 99,
    boss: true,
    bossTitle: 'Demon Overlord',
    lore: 'Malzareth owns nine hundred titles and answers to none of them. When he steps into the arena, the torches bow away from him.',
    base: { hp: 3800, attack: 118, attackSpeed: 0.85, armor: 34, moveSpeed: 2.9, crit: 0.15, range: 1.5, radius: 0.86 },
    abilities: [
      {
        name: 'Abyssal Flames',
        desc: 'Engulfs a foe and nearby enemies for 115% Attack as magic damage, burning and cursing them.',
        cooldown: 4.4,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'target', radius: 2.5, mult: 1.15, magic: true, burn: 0.22, curse: 0.2 }],
      },
    ],
    phases: [
      {
        threshold: 0.66,
        name: 'Gates of the Abyss',
        text: 'Two Cinder Imps scramble through a tear in the air. Malzareth wraps himself in hellfire.',
        effects: [
          { kind: 'summon', unitId: 'cinder_imp', count: 2, hpPct: 0.55, attackPct: 0.55 },
          { kind: 'buff', target: 'self', shieldPct: 0.15, duration: 99 },
        ],
      },
      {
        threshold: 0.33,
        name: 'Infernal Ascension',
        text: 'Malzareth sheds his mortal shape and the arena turns to glass!',
        effects: [
          { kind: 'buff', target: 'self', attackPct: 0.3, aspdPct: 0.25, duration: 99 },
          { kind: 'damage', target: 'allEnemies', center: 'self', radius: 4.4, mult: 1.25, burn: 0.25 },
          { kind: 'heal', target: 'self', healPct: 0.1 },
        ],
      },
    ],
    visual: v('boss', 1.9, '#8a2d2e', '#2a1d33', '#ffb347', '#ff6b3a'),
  },
  // ——— PHANTOMS ———
  {
    id: 'lost_soul',
    name: 'Lost Soul',
    race: 'phantom',
    role: 'ranged',
    rarity: 'common',
    cost: 3,
    unlockLevel: 1,
    lore: 'It forgot its name, its face, and where it was going. It remembers only how to reach for the living.',
    base: { hp: 400, attack: 64, attackSpeed: 0.95, armor: 6, moveSpeed: 3.2, crit: 0.1, range: 5.8, radius: 0.38 },
    abilities: [
      {
        name: 'Soul Wisp',
        desc: 'Launches a wisp for 150% Attack as magic damage and slows the target by 20% for 4s.',
        cooldown: 4.0,
        effects: [{ kind: 'damage', target: 'target', mult: 1.5, magic: true, slow: 0.2 }],
      },
    ],
    visual: v('soul', 0.9, '#8fe3ff', '#3d3970', '#d6c8ff', '#8fe3ff'),
  },
  {
    id: 'grave_wraith',
    name: 'Grave Wraith',
    race: 'phantom',
    role: 'assassin',
    rarity: 'common',
    cost: 3,
    unlockLevel: 1,
    lore: 'Cold spots follow it. So do the last breaths of everyone it has visited.',
    base: { hp: 520, attack: 74, attackSpeed: 1.08, armor: 8, moveSpeed: 4.0, crit: 0.18, range: 1.2, radius: 0.42 },
    abilities: [
      {
        name: 'Grave Step',
        desc: 'Steps through shadow to the weakest backline foe, striking for 175% Attack and cursing it to take 20% more damage for 5s.',
        cooldown: 5.5,
        effects: [
          { kind: 'dash', target: 'backlineEnemy', untargetable: 0.35 },
          { kind: 'damage', target: 'target', mult: 1.75, curse: 0.2 },
        ],
      },
    ],
    visual: v('wraith', 0.98, '#8e9dff', '#2e2c54', '#d8d0ff', '#9aa8ff'),
  },
  {
    id: 'banshee',
    name: 'Banshee',
    race: 'phantom',
    role: 'control',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 1,
    lore: 'She sang at her own funeral. Everyone who heard it joined her soon after.',
    base: { hp: 480, attack: 68, attackSpeed: 0.82, armor: 8, moveSpeed: 3.0, crit: 0.08, range: 6.0, radius: 0.42 },
    abilities: [
      {
        name: 'Wail of Ruin',
        desc: 'Stuns all enemies for 0.7s and wails for 65% Attack as magic damage, slowing them by 25% for 4s.',
        cooldown: 6.0,
        effects: [
          { kind: 'status', target: 'allEnemies', stun: 0.7 },
          { kind: 'damage', target: 'allEnemies', mult: 0.65, magic: true, slow: 0.25 },
        ],
      },
    ],
    visual: v('banshee', 1.02, '#b7c7ff', '#3a3567', '#e5deff', '#a9c8ff'),
  },
  {
    id: 'shadeblade',
    name: 'Shadeblade',
    race: 'phantom',
    role: 'assassin',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 2,
    lore: 'Three cuts, one breath. The Shadeblade considers that generous.',
    base: { hp: 540, attack: 84, attackSpeed: 1.2, armor: 8, moveSpeed: 4.3, crit: 0.24, range: 1.15, radius: 0.4 },
    abilities: [
      {
        name: 'Umbral Cross',
        desc: 'Melts into shadow and strikes the weakest backline foe three times for 62% Attack each.',
        cooldown: 4.6,
        effects: [
          { kind: 'dash', target: 'backlineEnemy', untargetable: 0.2 },
          { kind: 'damage', target: 'target', mult: 0.62, hits: 3 },
        ],
      },
    ],
    visual: v('shadeblade', 0.95, '#7684e8', '#1f1e3d', '#c2d5ff', '#8f9cff'),
  },
  {
    id: 'hollow_specter',
    name: 'Hollow Specter',
    race: 'phantom',
    role: 'tank',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 4,
    lore: 'An empty suit of armor remembers the knight who wore it. It remembers standing its ground most of all.',
    base: { hp: 1150, attack: 56, attackSpeed: 0.72, armor: 30, moveSpeed: 2.8, crit: 0.04, range: 1.25, radius: 0.58 },
    abilities: [
      {
        name: 'Soul Shield',
        desc: 'Raises a 22% Health shield for 5s, taunts for 4s, and chills a foe for 90% Attack as magic damage, slowing it by 25%.',
        cooldown: 6.0,
        effects: [
          { kind: 'buff', target: 'self', shieldPct: 0.22, duration: 5 },
          { kind: 'status', target: 'self', taunt: 4 },
          { kind: 'damage', target: 'target', mult: 0.9, magic: true, slow: 0.25 },
        ],
      },
    ],
    visual: v('specter', 1.08, '#8a9ad6', '#343052', '#cfe0ff', '#9db5ff'),
  },
  {
    id: 'soul_guardian',
    name: 'Soul Guardian',
    race: 'phantom',
    role: 'support',
    rarity: 'epic',
    cost: 5,
    unlockLevel: 3,
    lore: 'It stood at the gate of Hollowmere for a thousand years. It has not forgotten how to protect.',
    base: { hp: 900, attack: 62, attackSpeed: 0.8, armor: 26, moveSpeed: 2.9, crit: 0.06, range: 5.8, radius: 0.52 },
    abilities: [
      {
        name: 'Soulward',
        desc: 'Grants all allies an 11% Health shield for 6s and heals the most injured ally for 10% of their Health.',
        cooldown: 5.8,
        effects: [
          { kind: 'shield', target: 'allAllies', shieldPct: 0.11 },
          { kind: 'heal', target: 'lowestAlly', healPct: 0.1 },
        ],
      },
      {
        name: 'Eternal Vigil',
        desc: 'When an ally falls, grants all remaining allies a 7% Health shield.',
        trigger: 'onAllyDeath',
        cooldown: 2.5,
        effects: [{ kind: 'shield', target: 'allAllies', shieldPct: 0.07 }],
      },
    ],
    visual: v('guardian', 1.12, '#9fb5ea', '#40406e', '#e8dcff', '#a9c8ff'),
  },
  {
    id: 'bone_regent',
    name: 'Bone Regent',
    race: 'phantom',
    role: 'summoner',
    rarity: 'epic',
    cost: 5,
    unlockLevel: 5,
    lore: 'The Regent does not dig graves. He knocks politely, and the occupants answer.',
    base: { hp: 620, attack: 70, attackSpeed: 0.82, armor: 12, moveSpeed: 3.0, crit: 0.08, range: 6.2, radius: 0.45 },
    abilities: [
      {
        name: 'Raise Dead',
        desc: 'Raises two skeletal soldiers to fight beside it.',
        cooldown: 6.5,
        effects: [{ kind: 'summon', unitId: 'summon_skeleton', count: 2, hpPct: 0.55, attackPct: 0.7 }],
      },
      {
        name: 'Grave Legion',
        desc: 'At battle start, raises one skeletal soldier.',
        trigger: 'battleStart',
        effects: [{ kind: 'summon', unitId: 'summon_skeleton', count: 1, hpPct: 0.5, attackPct: 0.6 }],
      },
    ],
    visual: v('regent', 1.02, '#a7c4ff', '#2f2b57', '#d8c27a', '#a9c8ff'),
  },
  {
    id: 'dread_reaper',
    name: 'Dread Reaper',
    race: 'phantom',
    role: 'melee',
    rarity: 'legendary',
    cost: 7,
    unlockLevel: 6,
    lore: 'It harvests where the battle is thickest. The scythe remembers every soul it has taken, and whispers their names to the next.',
    base: { hp: 920, attack: 104, attackSpeed: 1.05, armor: 22, moveSpeed: 3.8, crit: 0.22, range: 1.3, radius: 0.5 },
    abilities: [
      {
        name: 'Reaping Harvest',
        desc: 'Sweeps nearby enemies for 130% Attack, healing for 30% of damage dealt. Deals 50% more to foes below 35% Health.',
        cooldown: 5.2,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'target', radius: 2.3, mult: 1.3, lifesteal: 0.3, execute: 0.35 }],
      },
      {
        name: 'Soul Harvest',
        desc: 'On a kill, heals 20% Health and gains +15% Attack for 8s.',
        trigger: 'onKill',
        cooldown: 1.5,
        effects: [
          { kind: 'heal', target: 'self', healPct: 0.2 },
          { kind: 'buff', target: 'self', attackPct: 0.15, duration: 8 },
        ],
      },
    ],
    visual: v('reaper', 1.16, '#9aa5ff', '#221f40', '#d7b56a', '#a9b5ff'),
  },
  {
    id: 'summon_skeleton',
    name: 'Skeletal Soldier',
    race: 'phantom',
    role: 'melee',
    rarity: 'common',
    cost: 0,
    unlockLevel: 99,
    hidden: true,
    lore: 'It remembers holding a sword. That is enough.',
    base: { hp: 360, attack: 52, attackSpeed: 1.0, armor: 6, moveSpeed: 3.6, crit: 0.05, range: 1.15, radius: 0.38 },
    abilities: [],
    visual: v('skeleton', 0.9, '#d8d2bd', '#35304f', '#8fe3ff', '#a9c8ff'),
  },
  {
    id: 'boss_phantom_king',
    name: 'Morvane, Phantom King',
    race: 'phantom',
    role: 'control',
    rarity: 'legendary',
    cost: 0,
    unlockLevel: 99,
    boss: true,
    bossTitle: 'Phantom King',
    lore: 'Morvane ruled Hollowmere in life and saw no reason to stop in death. His crown is the only warm thing left in the crypts.',
    base: { hp: 3550, attack: 114, attackSpeed: 0.86, armor: 28, moveSpeed: 2.8, crit: 0.16, range: 6.5, radius: 0.82 },
    abilities: [
      {
        name: 'Spectral Decree',
        desc: 'Decrees doom on a foe and nearby enemies for 110% Attack as magic damage, slowing them by 25% and cursing them for 5s.',
        cooldown: 4.5,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'target', radius: 2.4, mult: 1.1, magic: true, slow: 0.25, curse: 0.2 }],
      },
    ],
    phases: [
      {
        threshold: 0.66,
        name: 'Call the Fallen',
        text: 'Two skeletal soldiers claw out of the arena floor. Morvane s crown blazes with cold light.',
        effects: [
          { kind: 'summon', unitId: 'summon_skeleton', count: 2, hpPct: 0.65, attackPct: 0.75 },
          { kind: 'buff', target: 'self', shieldPct: 0.15, duration: 99 },
        ],
      },
      {
        threshold: 0.33,
        name: 'Eternal Night',
        text: 'The torches gutter out. For a heartbeat, there is only the King.',
        effects: [
          { kind: 'damage', target: 'allEnemies', center: 'self', radius: 5.0, mult: 1.3, magic: true },
          { kind: 'status', target: 'allEnemies', stun: 1.0 },
          { kind: 'buff', target: 'self', aspdPct: 0.25, duration: 10 },
        ],
      },
    ],
    visual: v('boss', 1.85, '#b3beff', '#27234a', '#e2c27a', '#9fb5ff'),
  },
  // ——— DRAGONS ———
  {
    id: 'emberwing_hatchling',
    name: 'Emberwing Hatchling',
    race: 'dragon',
    role: 'ranged',
    rarity: 'common',
    cost: 3,
    unlockLevel: 1,
    lore: 'It has not learned to be frightening yet. The scorch marks on its perch suggest it is working on it.',
    base: { hp: 460, attack: 68, attackSpeed: 0.9, armor: 14, moveSpeed: 3.0, crit: 0.08, range: 5.2, radius: 0.42 },
    abilities: [
      {
        name: 'Ember Puff',
        desc: 'Puffs a hot coal at a foe for 150% Attack as magic damage and burns it for 4s.',
        cooldown: 4.0,
        effects: [{ kind: 'damage', target: 'target', mult: 1.5, magic: true, burn: 0.15 }],
      },
    ],
    visual: v('hatchling', 0.82, '#e2673a', '#f2c15a', '#ffe08a', '#ff9d3d'),
  },
  {
    id: 'fen_wyvern',
    name: 'Fen Wyvern',
    race: 'dragon',
    role: 'assassin',
    rarity: 'common',
    cost: 3,
    unlockLevel: 1,
    lore: 'Fen Wyverns hunt from a height. In the arena, the back row is the highest perch available.',
    base: { hp: 580, attack: 78, attackSpeed: 1.0, armor: 16, moveSpeed: 4.0, crit: 0.14, range: 1.25, radius: 0.52 },
    abilities: [
      {
        name: 'Talon Dive',
        desc: 'Dives onto the weakest backline foe for 175% Attack and poisons it for 6s.',
        cooldown: 5.5,
        effects: [
          { kind: 'dash', target: 'backlineEnemy', untargetable: 0.3 },
          { kind: 'damage', target: 'target', mult: 1.75, poison: 0.16 },
        ],
      },
    ],
    visual: v('wyvern', 0.98, '#5d9a6b', '#3d4f38', '#d9e36a', '#b6ff8a'),
  },
  {
    id: 'frostfang_drake',
    name: 'Frostfang Drake',
    race: 'dragon',
    role: 'control',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 1,
    lore: 'Its breath turns waterfalls into bridges. Frostfang Drakes are patient enough to wait for you to use them.',
    base: { hp: 600, attack: 72, attackSpeed: 0.86, armor: 20, moveSpeed: 3.0, crit: 0.08, range: 5.8, radius: 0.52 },
    abilities: [
      {
        name: 'Glacial Breath',
        desc: 'Breathes ice over a foe and nearby enemies for 105% Attack as magic damage, slowing them by 30% for 4s and freezing them for 0.4s.',
        cooldown: 5.5,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'target', radius: 2.0, mult: 1.05, magic: true, slow: 0.3, stun: 0.4 }],
      },
    ],
    visual: v('frost', 1.02, '#8bcbe8', '#e9f7ff', '#a9ecff', '#9cdcff'),
  },
  {
    id: 'cindermaw_dragon',
    name: 'Cindermaw Dragon',
    race: 'dragon',
    role: 'ranged',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 2,
    lore: 'The Cindermaw cooks its prey from the inside out. It considers this a courtesy.',
    base: { hp: 540, attack: 86, attackSpeed: 0.9, armor: 18, moveSpeed: 3.1, crit: 0.1, range: 6.2, radius: 0.55 },
    abilities: [
      {
        name: 'Cinder Breath',
        desc: 'Sets a foe and nearby enemies alight for 120% Attack as magic damage, burning them for 4s.',
        cooldown: 5.0,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'target', radius: 1.9, mult: 1.2, magic: true, burn: 0.2 }],
      },
    ],
    visual: v('cinder', 1.04, '#c84a2b', '#f3a44a', '#ffe08a', '#ff8f3d'),
  },
  {
    id: 'tempest_dragon',
    name: 'Tempest Dragon',
    race: 'dragon',
    role: 'ranged',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 4,
    lore: 'It flies in the eye of its own storm. Lightning follows it like an eager hound.',
    base: { hp: 560, attack: 84, attackSpeed: 0.95, armor: 16, moveSpeed: 3.3, crit: 0.14, range: 6.6, radius: 0.55 },
    abilities: [
      {
        name: 'Chain Lightning',
        desc: 'Strikes a foe for 130% Attack as magic damage, then arcs to two more foes for 85% each.',
        cooldown: 5.2,
        effects: [
          { kind: 'damage', target: 'target', mult: 1.3, magic: true },
          { kind: 'damage', target: 'randomEnemy', mult: 0.85, magic: true },
          { kind: 'damage', target: 'randomEnemy', mult: 0.85, magic: true },
        ],
      },
    ],
    visual: v('tempest', 1.04, '#6d5bd1', '#e7d46b', '#fff19a', '#b9a6ff'),
  },
  {
    id: 'nightshade_dragon',
    name: 'Nightshade Dragon',
    race: 'dragon',
    role: 'assassin',
    rarity: 'epic',
    cost: 5,
    unlockLevel: 3,
    lore: 'It does not roar. It arrives, and then there is a shadow where the enemy healer used to be.',
    base: { hp: 680, attack: 92, attackSpeed: 1.05, armor: 18, moveSpeed: 4.0, crit: 0.22, range: 1.35, radius: 0.58 },
    abilities: [
      {
        name: 'Umbral Rend',
        desc: 'Slips behind the weakest backline foe and rends it for 200% Attack, cursing it to take 25% more damage for 5s.',
        cooldown: 5.2,
        effects: [
          { kind: 'dash', target: 'backlineEnemy', untargetable: 0.35 },
          { kind: 'damage', target: 'target', mult: 2.0, curse: 0.25 },
        ],
      },
    ],
    visual: v('nightshade', 1.08, '#3b2f6e', '#a58bff', '#d8c8ff', '#a58bff'),
  },
  {
    id: 'elder_mountain_dragon',
    name: 'Elder Mountain Dragon',
    race: 'dragon',
    role: 'tank',
    rarity: 'epic',
    cost: 5,
    unlockLevel: 5,
    lore: 'It sleeps under Drakespire with a small forest on its back. When it wakes, the mountain wakes with it.',
    base: { hp: 1650, attack: 78, attackSpeed: 0.66, armor: 50, moveSpeed: 2.4, crit: 0.05, range: 1.5, radius: 0.82 },
    abilities: [
      {
        name: "Mountain's Roar",
        desc: 'Roars at nearby enemies for 100% Attack, stunning them for 0.8s, and gains a 12% Health shield for 5s.',
        cooldown: 6.5,
        effects: [
          { kind: 'damage', target: 'allEnemies', center: 'self', radius: 3.1, mult: 1.0, stun: 0.8 },
          { kind: 'buff', target: 'self', shieldPct: 0.12, duration: 5 },
        ],
      },
      {
        name: 'Tectonic Presence',
        desc: 'Taunts all enemies for 4.5s at the start of battle.',
        trigger: 'battleStart',
        effects: [{ kind: 'status', target: 'self', taunt: 4.5 }],
      },
    ],
    visual: v('elder', 1.35, '#6b8a7a', '#b8a178', '#e8c770', '#ffd36b'),
  },
  {
    id: 'dawnscale_dragon',
    name: 'Dawnscale Dragon',
    race: 'dragon',
    role: 'healer',
    rarity: 'legendary',
    cost: 7,
    unlockLevel: 6,
    lore: 'The first light of morning is said to be the shine of a Dawnscale s wing. It heals those it deems worthy, which is to say, its friends.',
    base: { hp: 900, attack: 92, attackSpeed: 0.9, armor: 24, moveSpeed: 3.4, crit: 0.12, range: 6.2, radius: 0.65 },
    abilities: [
      {
        name: 'Dawnfire',
        desc: 'Bathes all allies in healing light for 10% of their Health, then scorches a foe and nearby enemies for 115% Attack as magic damage, burning them for 4s.',
        cooldown: 5.5,
        effects: [
          { kind: 'heal', target: 'allAllies', healPct: 0.1 },
          { kind: 'damage', target: 'allEnemies', center: 'target', radius: 2.1, mult: 1.15, magic: true, burn: 0.15 },
        ],
      },
      {
        name: 'Solar Embrace',
        desc: 'When an ally falls, heals all remaining allies for 6% of their Health.',
        trigger: 'onAllyDeath',
        cooldown: 2.5,
        effects: [{ kind: 'heal', target: 'allAllies', healPct: 0.06 }],
      },
    ],
    visual: v('dawnscale', 1.2, '#f2d98a', '#fff4d6', '#ffd36b', '#fff1b0'),
  },
  {
    id: 'boss_ancient_dragon',
    name: 'Vaelthar, Ancient Dragon',
    race: 'dragon',
    role: 'ranged',
    rarity: 'legendary',
    cost: 0,
    unlockLevel: 99,
    boss: true,
    bossTitle: 'Ancient Dragon',
    lore: 'Vaelthar has watched six kingdoms rise and fall from the same ledge. He is not angry with you. He is simply hungry.',
    base: { hp: 4300, attack: 122, attackSpeed: 0.78, armor: 46, moveSpeed: 2.6, crit: 0.14, range: 6.8, radius: 0.95 },
    abilities: [
      {
        name: 'Cataclysm Breath',
        desc: 'Breathes ruin on a foe and nearby enemies for 120% Attack as magic damage, burning them for 4s.',
        cooldown: 4.6,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'target', radius: 2.5, mult: 1.2, magic: true, burn: 0.22 }],
      },
    ],
    phases: [
      {
        threshold: 0.66,
        name: 'Wingstorm',
        text: 'Vaelthar beats his wings and a hurricane of embers sweeps the arena!',
        effects: [
          { kind: 'damage', target: 'allEnemies', center: 'self', radius: 4.2, mult: 0.85 },
          { kind: 'status', target: 'allEnemies', stun: 0.8 },
          { kind: 'buff', target: 'self', shieldPct: 0.12, duration: 99 },
        ],
      },
      {
        threshold: 0.33,
        name: 'Ancient Fury',
        text: 'The mountain itself seems to inhale as Vaelthar gathers his fire!',
        effects: [
          { kind: 'buff', target: 'self', attackPct: 0.3, aspdPct: 0.25, duration: 99 },
          { kind: 'damage', target: 'allEnemies', center: 'target', radius: 2.8, mult: 1.35, burn: 0.25 },
        ],
      },
    ],
    visual: v('boss', 2.0, '#a8482c', '#d9a13f', '#ffe08a', '#ff8f3d'),
  },
  // ——— GOLEMS ———
  {
    id: 'pebble_sentinel',
    name: 'Pebble Sentinel',
    race: 'golem',
    role: 'tank',
    rarity: 'common',
    cost: 3,
    unlockLevel: 1,
    lore: 'Small for a golem, which still makes it taller than most doors. It takes its job very seriously.',
    base: { hp: 1000, attack: 48, attackSpeed: 0.72, armor: 38, moveSpeed: 2.6, crit: 0.03, range: 1.2, radius: 0.58 },
    abilities: [
      {
        name: 'Stone Guard',
        desc: 'Strikes a foe for 90% Attack, gains a 18% Health shield for 5s, and taunts for 4s.',
        cooldown: 5.8,
        effects: [
          { kind: 'damage', target: 'target', mult: 0.9 },
          { kind: 'buff', target: 'self', shieldPct: 0.18, duration: 5 },
          { kind: 'status', target: 'self', taunt: 4 },
        ],
      },
    ],
    visual: v('pebble', 0.95, '#8b8e92', '#5f646b', '#77d7ff', '#77d7ff'),
  },
  {
    id: 'rune_golem',
    name: 'Rune Golem',
    race: 'golem',
    role: 'melee',
    rarity: 'common',
    cost: 3,
    unlockLevel: 1,
    lore: 'The runes on its knuckles glow brighter just before it punches. This is the only warning it gives.',
    base: { hp: 760, attack: 66, attackSpeed: 0.8, armor: 30, moveSpeed: 2.8, crit: 0.05, range: 1.25, radius: 0.56 },
    abilities: [
      {
        name: 'Runic Slam',
        desc: 'Slams a foe for 145% Attack and stuns it for 0.8s.',
        cooldown: 5.0,
        effects: [{ kind: 'damage', target: 'target', mult: 1.45, stun: 0.8 }],
      },
    ],
    visual: v('rune', 1.0, '#757d83', '#4c5258', '#69d6ff', '#69d6ff'),
  },
  {
    id: 'ironclad_golem',
    name: 'Ironclad Golem',
    race: 'golem',
    role: 'tank',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 1,
    lore: 'The forge masters built it to guard the vault door. Then they realized the door was the weaker of the two.',
    base: { hp: 1250, attack: 60, attackSpeed: 0.75, armor: 48, moveSpeed: 2.6, crit: 0.04, range: 1.25, radius: 0.63 },
    abilities: [
      {
        name: 'Iron Bulwark',
        desc: 'Strikes a foe for 100% Attack, gains a 20% Health shield for 5s, and taunts for 4s.',
        cooldown: 6.0,
        effects: [
          { kind: 'damage', target: 'target', mult: 1.0 },
          { kind: 'buff', target: 'self', shieldPct: 0.2, duration: 5 },
          { kind: 'status', target: 'self', taunt: 4 },
        ],
      },
      {
        name: 'Retaliate',
        desc: 'When struck, strikes back for 60% Attack (2.8s cooldown).',
        trigger: 'onDamaged',
        cooldown: 2.8,
        effects: [{ kind: 'damage', target: 'target', mult: 0.6 }],
      },
    ],
    visual: v('iron', 1.08, '#7a828c', '#3d434b', '#ffb347', '#ffb347'),
  },
  {
    id: 'crystal_golem',
    name: 'Crystal Golem',
    race: 'golem',
    role: 'ranged',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 2,
    lore: 'A walking geode with a talent for throwing pieces of itself at people. It always grows back.',
    base: { hp: 680, attack: 78, attackSpeed: 0.8, armor: 26, moveSpeed: 2.8, crit: 0.1, range: 6.0, radius: 0.55 },
    abilities: [
      {
        name: 'Prism Shard',
        desc: 'Fires a crystal shard for 145% Attack as magic damage, then a second shard at another foe for 85%.',
        cooldown: 4.8,
        effects: [
          { kind: 'damage', target: 'target', mult: 1.45, magic: true },
          { kind: 'damage', target: 'randomEnemy', mult: 0.85, magic: true },
        ],
      },
    ],
    visual: v('crystal', 1.05, '#8a7de0', '#d8d4ff', '#b9f2ff', '#b9f2ff'),
  },
  {
    id: 'magma_golem',
    name: 'Magma Golem',
    race: 'golem',
    role: 'melee',
    rarity: 'rare',
    cost: 4,
    unlockLevel: 4,
    lore: 'It was carved from a volcano s throat and told to calm down. It has not managed it yet.',
    base: { hp: 1100, attack: 74, attackSpeed: 0.76, armor: 36, moveSpeed: 2.7, crit: 0.06, range: 1.3, radius: 0.65 },
    abilities: [
      {
        name: 'Molten Fist',
        desc: 'Punches a foe for 155% Attack, burning it for 4s.',
        cooldown: 4.8,
        effects: [{ kind: 'damage', target: 'target', mult: 1.55, burn: 0.2 }],
      },
      {
        name: 'Meltdown',
        desc: 'Once per battle, below 40% Health it bursts for 90% Attack to nearby enemies and burns them for 4s.',
        trigger: 'onLowHealth',
        hpThreshold: 0.4,
        once: true,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'self', radius: 2.7, mult: 0.9, burn: 0.2 }],
      },
    ],
    visual: v('magma', 1.12, '#5a3a34', '#2a2222', '#ff943d', '#ff7a2e'),
  },
  {
    id: 'arcane_construct',
    name: 'Arcane Construct',
    race: 'golem',
    role: 'support',
    rarity: 'epic',
    cost: 5,
    unlockLevel: 3,
    lore: 'It has no legs and no mouth. It hums instead, and the hum makes everyone around it faster.',
    base: { hp: 640, attack: 72, attackSpeed: 0.86, armor: 16, moveSpeed: 3.0, crit: 0.08, range: 6.2, radius: 0.5 },
    abilities: [
      {
        name: 'Arcane Infusion',
        desc: 'Grants all allies +20% Attack Speed and +12% Attack for 6s, and shields the most injured ally for 16% of their Health.',
        cooldown: 6.0,
        effects: [
          { kind: 'buff', target: 'allAllies', aspdPct: 0.2, attackPct: 0.12, duration: 6 },
          { kind: 'shield', target: 'lowestAlly', shieldPct: 0.16 },
        ],
      },
    ],
    visual: v('arcane', 1.02, '#4d6e9e', '#c9a85c', '#7fe3ff', '#7fe3ff'),
  },
  {
    id: 'siege_guardian',
    name: 'Siege Guardian',
    race: 'golem',
    role: 'tank',
    rarity: 'epic',
    cost: 5,
    unlockLevel: 5,
    lore: 'The old empires built walls to keep enemies out. Then they built Siege Guardians to keep the walls safe.',
    base: { hp: 1750, attack: 68, attackSpeed: 0.62, armor: 55, moveSpeed: 2.3, crit: 0.03, range: 1.4, radius: 0.72 },
    abilities: [
      {
        name: "Guardian's Wrath",
        desc: 'Quakes the ground for 95% Attack to nearby enemies, stunning them for 0.7s, gains a 15% Health shield, and taunts for 4s.',
        cooldown: 6.2,
        effects: [
          { kind: 'damage', target: 'allEnemies', center: 'self', radius: 2.9, mult: 0.95, stun: 0.7 },
          { kind: 'buff', target: 'self', shieldPct: 0.15, duration: 5 },
          { kind: 'status', target: 'self', taunt: 4 },
        ],
      },
    ],
    visual: v('guardian', 1.22, '#6c7780', '#4a4e55', '#f0b54a', '#ffd36b'),
  },
  {
    id: 'rune_colossus',
    name: 'Rune Colossus',
    race: 'golem',
    role: 'melee',
    rarity: 'legendary',
    cost: 7,
    unlockLevel: 6,
    lore: 'The Colossus was a mountain pass once. Then it stood up. Travelers still give the valley a wide berth.',
    base: { hp: 1700, attack: 96, attackSpeed: 0.74, armor: 48, moveSpeed: 2.6, crit: 0.08, range: 1.45, radius: 0.78 },
    abilities: [
      {
        name: 'Colossal Quake',
        desc: 'Slams the arena, dealing 120% Attack to nearby enemies and stunning them for 1.0s.',
        cooldown: 6.0,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'self', radius: 3.2, mult: 1.2, stun: 1.0 }],
      },
      {
        name: 'Ancient Core',
        desc: 'Once per battle, below 35% Health it gains a 25% Health shield, +20% Attack, and +20% Attack Speed for 10s.',
        trigger: 'onLowHealth',
        hpThreshold: 0.35,
        once: true,
        effects: [{ kind: 'buff', target: 'self', shieldPct: 0.25, attackPct: 0.2, aspdPct: 0.2, duration: 10 }],
      },
    ],
    visual: v('colossus', 1.3, '#6f7a7e', '#c9b27a', '#8fe8ff', '#8fe8ff'),
  },
  {
    id: 'boss_titan_golem',
    name: 'Titan Golem, the First Forged',
    race: 'golem',
    role: 'tank',
    rarity: 'legendary',
    cost: 0,
    unlockLevel: 99,
    boss: true,
    bossTitle: 'Titan Golem',
    lore: 'Before the kingdoms had names, the Titan was forged to hold up the sky. It has been holding up the arena ever since.',
    base: { hp: 4800, attack: 118, attackSpeed: 0.68, armor: 62, moveSpeed: 2.3, crit: 0.06, range: 1.7, radius: 1.0 },
    abilities: [
      {
        name: 'Tectonic Slam',
        desc: 'Slams the ground for 110% Attack to nearby enemies, stunning them for 0.9s.',
        cooldown: 4.8,
        effects: [{ kind: 'damage', target: 'allEnemies', center: 'self', radius: 3.4, mult: 1.1, stun: 0.9 }],
      },
      {
        name: 'Living Fortress',
        desc: 'At battle start, raises a 15% Health shield and taunts for 5s.',
        trigger: 'battleStart',
        effects: [
          { kind: 'buff', target: 'self', shieldPct: 0.15, duration: 99 },
          { kind: 'status', target: 'self', taunt: 5 },
        ],
      },
    ],
    phases: [
      {
        threshold: 0.66,
        name: 'Core Overdrive',
        text: 'The Titan s rune core flares white-hot and the arena buckles under its next step!',
        effects: [
          { kind: 'buff', target: 'self', aspdPct: 0.25, attackPct: 0.15, duration: 99 },
          { kind: 'damage', target: 'allEnemies', center: 'self', radius: 4.0, mult: 0.8 },
        ],
      },
      {
        threshold: 0.33,
        name: 'Cataclysm Core',
        text: 'The first golem opens its chest. Every rune in the ruins answers at once.',
        effects: [
          { kind: 'buff', target: 'self', shieldPct: 0.25, duration: 99 },
          { kind: 'damage', target: 'allEnemies', center: 'self', radius: 5.0, mult: 1.35 },
          { kind: 'status', target: 'allEnemies', stun: 1.2 },
        ],
      },
    ],
    visual: v('boss', 2.1, '#66727b', '#c9b27a', '#8fe8ff', '#8fe8ff'),
  },
  // MORE_UNITS
];

export const UNIT_MAP: Record<string, UnitDef> = Object.fromEntries(UNITS.map((u) => [u.id, u]));
export const RACE_UNITS: Record<Race, UnitDef[]> = RACE_ORDER.reduce(
  (acc, race) => {
    acc[race] = UNITS.filter((u) => u.race === race && !u.hidden && !u.boss);
    return acc;
  },
  {} as Record<Race, UnitDef[]>,
);
export const SHOP_UNITS: UnitDef[] = UNITS.filter((u) => !u.hidden && !u.boss);
export const BOSS_UNITS: UnitDef[] = UNITS.filter((u) => u.boss);
export const SUMMON_UNITS: UnitDef[] = UNITS.filter((u) => u.hidden);
export const RACE_COUNTS: Record<Race, number> = RACE_ORDER.reduce(
  (acc, race) => {
    acc[race] = RACE_UNITS[race].length;
    return acc;
  },
  {} as Record<Race, number>,
);

export function getUnitDef(id: string): UnitDef | undefined {
  return UNIT_MAP[id];
}

// ——— Roster-expansion additions ———
// The six realm bosses and the skeleton summon remain as separate encounter units.
// Boss phase summons that used to call retired shop units now call stage-1 forms of the new roster.
const LEGACY_SUMMON_REMAP: Record<string, string> = {
  tuskgore_raider: 's002_1',
  gladeshadow_warden: 's055_1',
  cinder_imp: 's104_1',
};

/** Boss encounters + hidden summons, with summon references pointed at the new roster. */
export const LEGACY_SPECIALS: UnitDef[] = UNITS.filter((u) => u.boss || u.id === 'summon_skeleton').map((u) => ({
  ...u,
  abilities: u.abilities.map((a) => ({
    ...a,
    effects: a.effects.map((e) => (e.kind === 'summon' && e.unitId && LEGACY_SUMMON_REMAP[e.unitId] ? { ...e, unitId: LEGACY_SUMMON_REMAP[e.unitId] } : e)),
  })),
  phases: u.phases?.map((p) => ({
    ...p,
    effects: p.effects.map((e) => (e.kind === 'summon' && e.unitId && LEGACY_SUMMON_REMAP[e.unitId] ? { ...e, unitId: LEGACY_SUMMON_REMAP[e.unitId] } : e)),
  })),
}));
