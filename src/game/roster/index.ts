import type { AbilityDef, Race, Rarity, Role, UnitDef } from '../types';
import { RNG, hashString } from '../rng';
import { ALL_ANIMS, ALL_FRAMES, ALL_HEADS, ALL_SURFACES, ALL_TAILS, makeAnatomySet, type AnatomyDef, type FrameId } from './anatomySpec';
import { AbilityNames, NameRegistry, levenshtein } from './names';
import {
  EVO_COST, EVO_XP_NEED, RARITY_COST_BASE, STAGE_ABILITY_MULT, STAGE_STAT_MULT, UNLOCK_LEVEL,
  buildAbilityKit, describeAbility, makeStats, motifFor, ROLE_BASE, RARITY_MULT,
} from './abilities';

export const ROSTER_RACES: Race[] = ['orc', 'elf', 'demon', 'phantom', 'dragon', 'golem'];
export const SPECIES_PER_RACE = 50;
export const FORMS_PER_SPECIES = 3;
export const TOTAL_SPECIES = ROSTER_RACES.length * SPECIES_PER_RACE; // 300
export const TOTAL_FORMS = TOTAL_SPECIES * FORMS_PER_SPECIES; // 900

export const STAGE_LABEL: Record<1 | 2 | 3, string> = { 1: 'Stage I', 2: 'Stage II', 3: 'Stage III' };
export const STAGE_INFO: Record<1 | 2 | 3, { name: string; blurb: string }> = {
  1: { name: 'Base Form', blurb: 'The first form. Bought in camp, or earned as a battle reward.' },
  2: { name: 'Evolved Form', blurb: 'A rebuilt body, a new combat role, a new signature ability and new movement.' },
  3: { name: 'Apex Form', blurb: 'The final evolution: a new silhouette, an ultimate passive and a finishing active.' },
};

const ROLES: Role[] = ['tank', 'melee', 'ranged', 'assassin', 'support', 'healer', 'summoner', 'control'];
const RARITIES: Rarity[] = ['common', 'rare', 'epic', 'legendary'];
const RARITY_INDEX: Record<Rarity, number> = { common: 0, rare: 1, epic: 2, legendary: 3 };

export const ROLE_SHORT: Record<Role, string> = {
  tank: 'Tank', melee: 'Melee', ranged: 'Ranged', assassin: 'Assassin', support: 'Support', healer: 'Healer', summoner: 'Summoner', control: 'Control',
};

export interface SpeciesDef {
  id: string;
  no: number;
  race: Race;
  rarity: Rarity;
  /** Biome / habitat phrase. */
  biome: string;
  /** Species concept phrase (descriptor + ecological niche). */
  concept: string;
  forms: [UnitDef, UnitDef, UnitDef];
}

const HABITATS: Record<Race, string[]> = {
  orc: ['ashen steppes', 'mud-choked war camps', 'shattered siege lines', 'smoking iron pits', 'thorn-walled barrows', 'bog iron marshes', 'red canyon badlands', 'burnt drum-fields'],
  elf: ['moonlit silverleaf groves', 'hanging moss gardens', 'starlit river valleys', 'elder-root clearings', 'mist-wrapped orchid boughs', 'sunken fern hollows', 'wind-combed reedlands', 'ancient amber woods'],
  demon: ['cinder abyssal rifts', 'brimstone calderas', 'bone-littered torture halls', 'ember-choked chasms', 'scorched obsidian flats', 'the screaming vents', 'ashfall strongholds', 'molten undercrofts'],
  phantom: ['hollowmere crypts', 'forgotten battlefields', 'drowned bell towers', 'pale fog barrows', 'mirror-still meres', 'the whispering veil', 'sunken ossuaries', 'cold candle crypts'],
  dragon: ['drakespire crags', 'storm-lashed sea cliffs', 'volcanic calderas', 'glacier-carved fjords', 'sun-baked dune seas', 'fossil-rich badlands', 'cloud-piercing spires', 'blackwater lagoons'],
  golem: ['runebound vaults', 'collapsed titan forges', 'crystal-lit caverns', 'quarry ruins', 'sunken foundries', 'moss-covered monoliths', 'fault-line workshops', 'ancient moldering kilns'],
};

const CONCEPT_ADJ: Record<Race, string[]> = {
  orc: ['Ash-Hide', 'Ironjaw', 'Mudscale', 'Bloodmane', 'Bonehock', 'Cinderback', 'Slagmaw', 'Thornhide', 'Stormtusk', 'Sootpelt', 'Rustgut', 'Grimhoof'],
  elf: ['Moonpetal', 'Silverfrond', 'Duskglade', 'Starfletch', 'Dewveil', 'Thornwhisper', 'Amberwing', 'Mistroot', 'Sunspear', 'Briarheart', 'Glimmerdew', 'Willowshade'],
  demon: ['Emberclaw', 'Gravetusk', 'Brimscale', 'Hexhorn', 'Slagspine', 'Sootwing', 'Cinderjaw', 'Dreadmaw', 'Bileskin', 'Pyrehood', 'Scorchvein', 'Riftborn'],
  phantom: ['Hollow', 'Pale', 'Wailing', 'Veilbound', 'Cinderveil', 'Gloam', 'Shadewoven', 'Grave-Mist', 'Duskbound', 'Coldflame', 'Sorrow', 'Murk'],
  dragon: ['Stormscale', 'Emberdrake', 'Rimefin', 'Dunecrest', 'Cragwing', 'Tidefang', 'Voltcrown', 'Slagscale', 'Gloomhorn', 'Sunspine', 'Frostmaw', 'Skyrend'],
  golem: ['Rune', 'Crystalframe', 'Slate', 'Ironroot', 'Moltencore', 'Monolith', 'Geode', 'Brassbound', 'Basalt', 'Chalk', 'Emberforged', 'Tideglass'],
};

const CONCEPT_NOUN: Record<Race, string[]> = {
  orc: ['war-drum beast', 'trench marauder', 'siege crawler', 'bog stalker', 'horde ravager', 'camp guardian', 'mire sovereign', 'battlefield omen'],
  elf: ['grove warden', 'blossom spirit', 'canopy watcher', 'glade singer', 'root wanderer', 'petal trickster', 'moonlit herald', 'thicket keeper'],
  demon: ['pit horror', 'brimstone predator', 'soul feeder', 'hellgate brute', 'ash revenant', 'torment weaver', 'cinder fiend', 'abyss howler'],
  phantom: ['grave wisp', 'veil wanderer', 'bell-tower mourner', 'fog stalker', 'crypt keeper', 'lost spirit', 'pale echo', 'tomb shroud'],
  dragon: ['sky tyrant', 'caldera wyrm', 'tide serpent', 'dune sovereign', 'crag hunter', 'storm herald', 'hoard guardian', 'rime drake'],
  golem: ['vault sentinel', 'runebound construct', 'quarry colossus', 'forge automaton', 'crystal core', 'kiln warden', 'stone bulwark', 'iron relic'],
};

const FRAME_NOUN: Record<FrameId, string> = {
  biped: 'two-legged walker', brute: 'hulking bruiser', colossus: 'towering colossus', quadruped: 'four-legged beast',
  stag: 'crowned stalking beast', raptor: 'two-legged predator', centaur: 'four-legged noble', serpent: 'coiling serpent',
  leviathan: 'world-scale leviathan', worm: 'segmented crawler', insect: 'many-legged insectoid', arachnid: 'eight-legged skitterer',
  crab: 'shell-armoured crawler', avian: 'winged hunter', piscine: 'fin-backed swimmer', manta: 'wide-winged glider',
  floating: 'floating core', drifter: 'drifting spirit', flora: 'rooted plant beast', crystal: 'living crystal growth', amoeba: 'ooze-bodied blob',
};

const MOTIF_WORD: Record<string, string> = {
  flame: 'ember', frost: 'rime', venom: 'venom', thorn: 'bramble', tide: 'tide', stone: 'stone', storm: 'storm', shadow: 'gloom', radiance: 'radiance', blood: 'blood', gale: 'gale',
};

const RACE_FLAVOR: Record<Race, string[]> = {
  orc: [
    'Its hide is thick enough to turn a spear, and it answers any challenge with a low, rattling growl.',
    'It follows the warband drums and settles disputes by headbutting the nearest rock.',
    'Old campaigners say its tusks are carved with the names of every battle it has survived.',
    'It hoards scrap iron and chews it like tough root, which may explain the teeth.',
  ],
  elf: [
    'It drinks only from rain caught in folded leaves and grows quieter the closer danger comes.',
    'Its steps leave small flowers in the mud, though it would rather you did not mention this.',
    'It hums the oldest verses of the grove and can name every root beneath its feet.',
    'Moonlight lingers on its petals long after the moon has gone.',
  ],
  demon: [
    'It was stitched together in a caldera and remembers the furnace the way other creatures remember a mother.',
    'The embers around it lean toward it, as if listening for orders.',
    'It collects the last breath of fallen foes and keeps them in the hollows of its bones.',
    'Its shadow writhes a half-second behind, and it never casts the same shape twice.',
  ],
  phantom: [
    'It is said to be the unfinished business of someone who forgot their own name.',
    'Those who stand too long near it begin to hear a bell that is not there.',
    'It flickers when it thinks no one is watching, as if half of it is somewhere else.',
    'Its voice sounds like a memory of a voice, and it seldom speaks twice.',
  ],
  dragon: [
    'Its scales ring softly when the wind changes, a sound shepherds have learned to fear.',
    'It sleeps on its hoard for exactly one year and wakes hungry enough to eat the year after.',
    'The heat it carries melts frost across a whole valley in a single morning.',
    'It marks its range with clawed stones and returns to each one every season.',
  ],
  golem: [
    'Runes on its body rearrange themselves when it is thinking, which is not often, but at length.',
    'It was cast for a purpose its makers forgot, and it has been looking for that purpose ever since.',
    'Its joints grind a slow rhythm that echoes through the vaults long after it passes.',
    'It collects broken things and holds them together with the patience of stone.',
  ],
};

const STAGE_2_DEEDS = [
  'has outgrown the shape of its youth', 'has traded its first body for something stranger', 'has shed its old outline like a husk',
  'carries the memory of its first shape in bones it no longer owns',
];
const STAGE_3_DEEDS = [
  'Apex of its line', 'Final shape of its lineage', 'Last hand of its evolution', 'Crown of its bloodline',
];

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

function raceRarityBags(): Record<Race, Rarity[]> {
  const out = {} as Record<Race, Rarity[]>;
  const counts: [Rarity, number][] = [['common', 25], ['rare', 15], ['epic', 7], ['legendary', 3]];
  for (const race of ROSTER_RACES) {
    const bag: Rarity[] = [];
    for (const [r, n] of counts) for (let i = 0; i < n; i++) bag.push(r);
    out[race] = new RNG(hashString(`mythic-rarity-${race}`)).shuffle(bag);
  }
  return out;
}

function roleAt(speciesIndex: number, raceIndex: number, stageIdx: number): Role {
  return ROLES[((speciesIndex * 3 + stageIdx) * 3 + raceIndex * 5) % ROLES.length];
}

function loreFor(race: Race, stage: 1 | 2 | 3, name: string, prevName: string, speciesName: string, concept: string, habitat: string, frame: FrameId, role: Role, motifWord: string, k: number, rarity: Rarity): string {
  const flavor = RACE_FLAVOR[race][(k + RARITY_INDEX[rarity]) % RACE_FLAVOR[race].length];
  const art = /^[aeiou]/i.test(concept) ? 'an' : 'a';
  if (stage === 1) {
    return `${name} is ${art} ${concept} of the ${habitat}, built like a ${FRAME_NOUN[frame]}. ${flavor}`;
  }
  if (stage === 2) {
    const deed = STAGE_2_DEEDS[(k + RARITY_INDEX[rarity]) % STAGE_2_DEEDS.length];
    return `Once the ${prevName}, ${name} ${deed}. It now fights as a ${ROLE_SHORT[role].toLowerCase()} ${FRAME_NOUN[frame]}, turning its old ${motifWord} nature into a sharply different weapon.`;
  }
  const deed = STAGE_3_DEEDS[(k + RARITY_INDEX[rarity]) % STAGE_3_DEEDS.length];
  return `${deed}: ${name} rises from the ${prevName} as a ${ROLE_SHORT[role].toLowerCase()} ${FRAME_NOUN[frame]} of the ${habitat}. ${flavor}`;
}

export interface RosterBuild {
  species: SpeciesDef[];
  forms: UnitDef[];
}

let cached: RosterBuild | null = null;

/** Build the complete 300-species / 900-form roster. Deterministic: every load produces the same creatures. */
export function getRoster(): RosterBuild {
  if (cached) return cached;

  const nameRegistry = new NameRegistry();
  const abilityNames = new AbilityNames(new RNG(hashString('mythic-ability-names-v1')));
  const usedKits = new Set<string>();
  const claim = (sig: string): boolean => {
    if (usedKits.has(sig)) return false;
    usedKits.add(sig);
    return true;
  };
  const bags = raceRarityBags();
  const species: SpeciesDef[] = [];
  const forms: UnitDef[] = [];
  const usedSpeciesNo = new Set<string>();

  ROSTER_RACES.forEach((race, raceIndex) => {
    for (let k = 0; k < SPECIES_PER_RACE; k++) {
      const no = raceIndex * SPECIES_PER_RACE + k + 1;
      const speciesId = `sp_${pad3(no)}`;
      const rarity = bags[race][k];
      const rIdx = RARITY_INDEX[rarity];
      const rng = new RNG(hashString(`mythic-species-v1-${race}-${k}`));
      const anatomies = makeAnatomySet(race, k, rIdx, rng);

      // Unique species concept (descriptor + niche), no two species share the same pair.
      const adj = CONCEPT_ADJ[race][(k * 5 + rIdx) % CONCEPT_ADJ[race].length];
      const nounIdx = (Math.floor(k / CONCEPT_ADJ[race].length) + k * 3 + raceIndex) % CONCEPT_NOUN[race].length;
      let concept = `${adj} ${CONCEPT_NOUN[race][nounIdx]}`;
      for (let step = 1; step < CONCEPT_NOUN[race].length && usedSpeciesNo.has(concept); step++) {
        concept = `${adj} ${CONCEPT_NOUN[race][(nounIdx + step) % CONCEPT_NOUN[race].length]}`;
      }
      usedSpeciesNo.add(concept);
      const habitat = HABITATS[race][(k * 3 + rIdx) % HABITATS[race].length];

      const names = [nameRegistry.unique(new RNG(hashString(`mythic-name-v1-${race}-${k}-1`)), race), nameRegistry.unique(new RNG(hashString(`mythic-name-v1-${race}-${k}-2`)), race), nameRegistry.unique(new RNG(hashString(`mythic-name-v1-${race}-${k}-3`)), race)];

      // Brood summon: a stage-1 form of the same race, always a different species.
      const broodK = (k * 7 + 11) % SPECIES_PER_RACE;
      const summonId = `s${pad3(raceIndex * SPECIES_PER_RACE + (broodK === k ? (k + 1) % SPECIES_PER_RACE : broodK) + 1)}_1`;

      const trio: UnitDef[] = [];
      for (let si = 0; si < 3; si++) {
        const stage = (si + 1) as 1 | 2 | 3;
        const anat = anatomies[si];
        const role = roleAt(k, raceIndex, si);
        const motif = motifFor(race, anat);
        const statsRng = new RNG(hashString(`mythic-stats-v1-${race}-${k}-${stage}`));
        const base = makeStats(role, stage, rarity, statsRng);
        const kit = buildAbilityKit({
          role, stage, motif, variant: (k + si * 2 + rIdx) % 3, summonId: role === 'summoner' ? summonId : summonId,
          names: abilityNames, rng: new RNG(hashString(`mythic-kit-v1-${race}-${k}-${stage}`)), claim, speciesSeed: k + rIdx,
        });
        const costBase = RARITY_COST_BASE[rarity];
        const cost = stage === 1 ? costBase : stage === 2 ? Math.round(costBase * 2.2) : Math.round(costBase * 3.6);
        const prevName = si === 0 ? names[0] : names[si - 1];
        const def: UnitDef = {
          id: `s${pad3(no)}_${stage}`,
          name: names[si],
          race,
          role,
          rarity,
          cost,
          unlockLevel: stage === 1 ? UNLOCK_LEVEL[rarity] : 1,
          lore: loreFor(race, stage, names[si], prevName, names[0], concept, habitat, anat.frame, role, MOTIF_WORD[motif], k, rarity),
          base,
          abilities: kit,
          visual: { style: anat.frame, scale: anat.size, primary: anat.primary, secondary: anat.secondary, accent: anat.accent, glow: anat.glow },
          speciesId,
          speciesNo: no,
          stage,
          evolvesTo: stage < 3 ? `s${pad3(no)}_${stage + 1}` : undefined,
          evoXpNeed: stage < 3 ? EVO_XP_NEED[rarity][si] : undefined,
          evoCost: stage < 3 ? EVO_COST[rarity][si] : undefined,
          anatomy: anat,
        };
        trio.push(def);
      }
      const speciesDef: SpeciesDef = { id: speciesId, no, race, rarity, biome: habitat, concept, forms: trio as [UnitDef, UnitDef, UnitDef] };
      species.push(speciesDef);
      forms.push(...trio);
    }
  });

  cached = { species, forms };
  return cached;
}

/** Starter warband: two orcs (tank + melee) and three elves (assassin, ranged, healer), all Stage I forms. */
export function getStarterIds(): string[] {
  const { forms } = getRoster();
  const s1 = forms.filter((f) => f.stage === 1);
  const want: [Race, Role][] = [['orc', 'tank'], ['orc', 'melee'], ['elf', 'assassin'], ['elf', 'ranged'], ['elf', 'healer']];
  const picked: string[] = [];
  const usedSpecies = new Set<string>();
  for (const [race, role] of want) {
    let found = s1.find((f) => f.race === race && f.role === role && !usedSpecies.has(f.speciesId!));
    if (!found) found = s1.find((f) => f.role === role && !usedSpecies.has(f.speciesId!));
    if (!found) found = s1.find((f) => !usedSpecies.has(f.speciesId!));
    if (found) {
      picked.push(found.id);
      usedSpecies.add(found.speciesId!);
    }
  }
  return picked;
}

/** Build an apex anatomy override for a boss encounter unit (not part of the collectible 900). */
export function makeBossAnatomy(boss: UnitDef, index: number): AnatomyDef {
  const raceIndex = ROSTER_RACES.indexOf(boss.race);
  const rng = new RNG(hashString(`mythic-boss-v1-${boss.id}`));
  const base = makeAnatomySet(boss.race, index * 7 + 3, 3, rng)[2];
  const extraBacks: Record<string, string> = {
    boss_orc_warlord: 'banners', boss_elven_archmage: 'orbs', boss_demon_overlord: 'wings',
    boss_phantom_king: 'eyeStalks', boss_ancient_dragon: 'sail', boss_titan_golem: 'crystalCrown',
  };
  const extra = extraBacks[boss.id];
  const backs: AnatomyDef['backs'] = [...base.backs];
  if (extra === 'crystalCrown') { if (!backs.includes('crystals')) backs.push('crystals'); }
  else if (extra && (extra === 'wings' || extra === 'sail' || extra === 'orbs' || extra === 'eyeStalks' || extra === 'banners') && !backs.includes(extra as AnatomyDef['backs'][number])) backs.push(extra as AnatomyDef['backs'][number]);
  return {
    ...base,
    crown: true,
    halo: boss.race === 'elf' || boss.race === 'phantom' || boss.race === 'golem' || boss.race === 'dragon',
    twinHead: boss.id === 'boss_demon_overlord',
    backs: backs.slice(0, 4),
    size: Math.max(1.3, base.size * 1.06),
    width: base.width * 1.08,
    height: base.height * 1.08,
    primary: boss.visual.primary,
    secondary: boss.visual.secondary,
    accent: boss.visual.accent,
    glow: boss.visual.glow ?? base.glow,
    ghost: boss.id === 'boss_phantom_king',
    stage: 3,
    variant: index,
  };
}

// ——— Validation ———

export interface RosterReport {
  ok: boolean;
  totalSpecies: number;
  totalForms: number;
  speciesPerRace: Record<Race, number>;
  formsPerStage: Record<string, number>;
  rolesPerStage: Record<string, Record<string, number>>;
  rarities: Record<Rarity, number>;
  uniqueNames: number;
  nearNameClashes: string[];
  duplicateAbilityKits: number;
  duplicateAbilityNames: number;
  duplicateAnatomySignatures: number;
  uniqueAbilityNames: number;
  uniqueKits: number;
  uniqueAnatomySignatures: number;
  framesUsed: number;
  headsUsed: number;
  surfacesUsed: number;
  animsUsed: number;
  rolesUsed: number;
  missingLinks: string[];
  summonRefsOk: boolean;
  problems: string[];
}

/** Run the QC checks over the roster. */
export function validateRoster(forms: UnitDef[], species: SpeciesDef[]): RosterReport {
  const problems: string[] = [];
  const speciesPerRace = { orc: 0, elf: 0, demon: 0, phantom: 0, dragon: 0, golem: 0 } as Record<Race, number>;
  const formsPerStage: Record<string, number> = { '1': 0, '2': 0, '3': 0 };
  const rolesPerStage: Record<string, Record<string, number>> = { '1': {}, '2': {}, '3': {} };
  const rarities = { common: 0, rare: 0, epic: 0, legendary: 0 } as Record<Rarity, number>;
  for (const sp of species) speciesPerRace[sp.race] += 1;

  const names = new Map<string, string>();
  const kits = new Map<string, string>();
  const anatomySigs = new Map<string, string>();
  const abilityNames = new Map<string, string>();
  const frames = new Set<string>();
  const heads = new Set<string>();
  const surfaces = new Set<string>();
  const anims = new Set<string>();
  const roles = new Set<string>();
  const missingLinks: string[] = [];
  let summonRefsOk = true;
  let duplicateAbilityNameCount = 0;
  const allIds = new Set(forms.map((f) => f.id));
  const stage1ByRace = new Map<Race, UnitDef[]>();
  for (const f of forms) {
    if (f.stage === 1) {
      const arr = stage1ByRace.get(f.race) ?? [];
      arr.push(f);
      stage1ByRace.set(f.race, arr);
    }
  }

  for (const f of forms) {
    formsPerStage[String(f.stage)] = (formsPerStage[String(f.stage)] ?? 0) + 1;
    rarities[f.rarity] += 1;
    rolesPerStage[String(f.stage)][f.role] = (rolesPerStage[String(f.stage)][f.role] ?? 0) + 1;
    frames.add(f.anatomy!.frame);
    heads.add(f.anatomy!.head);
    surfaces.add(f.anatomy!.surface);
    anims.add(f.anatomy!.anim);
    roles.add(f.role);

    const low = f.name.toLowerCase();
    if (names.has(low)) problems.push(`Duplicate monster name: ${f.name}`);
    names.set(low, f.id);

    const kitSig = f.abilities.map((a) => `${a.trigger ?? 'active'}|${a.cooldown ?? ''}|${a.chance ?? ''}|${a.once ? 1 : 0}|${a.hpThreshold ?? ''}|${JSON.stringify(a.effects)}`).join('||');
    if (kits.has(kitSig)) problems.push(`Duplicate ability kit: ${f.name} (${f.id}) and ${kits.get(kitSig)}`);
    kits.set(kitSig, f.id);

    const aSig = [f.anatomy!.frame, f.anatomy!.head, f.anatomy!.surface, f.anatomy!.backs.slice().sort().join('+'), f.anatomy!.tail, f.anatomy!.arms, f.anatomy!.limbs, f.anatomy!.limbType, f.anatomy!.eyes, f.anatomy!.ghost ? 'g' : '', f.anatomy!.crown ? 'c' : '', f.anatomy!.halo ? 'h' : '', f.anatomy!.twinHead ? 't' : '', f.anatomy!.primary, f.anatomy!.secondary, f.anatomy!.accent, f.anatomy!.variant].join('|');
    if (anatomySigs.has(aSig)) problems.push(`Duplicate anatomy signature: ${f.name} (${f.id}) and ${anatomySigs.get(aSig)}`);
    anatomySigs.set(aSig, f.id);

    for (const a of f.abilities) {
      const an = a.name.toLowerCase();
      const prev = abilityNames.get(an);
      if (prev) {
        duplicateAbilityNameCount += 1;
        problems.push(`Duplicate ability name: ${a.name}`);
      } else {
        abilityNames.set(an, f.id);
      }
      if (/^Secret Art/i.test(a.name)) problems.push(`Fallback ability name used on ${f.id}`);
      for (const e of a.effects) {
        if (e.kind === 'summon') {
          if (!e.unitId || !allIds.has(e.unitId)) {
            summonRefsOk = false;
            problems.push(`Bad summon ref on ${f.id}: ${e.unitId}`);
          } else {
            const target = forms.find((x) => x.id === e.unitId)!;
            if (target.race !== f.race) { summonRefsOk = false; problems.push(`Summon race mismatch on ${f.id}`); }
            if (target.stage !== 1) { summonRefsOk = false; problems.push(`Summon not Stage I on ${f.id}`); }
          }
        }
      }
      if (a.desc.length < 10) problems.push(`Empty ability description on ${f.id}`);
    }

    if (f.stage! < 3 && (!f.evolvesTo || !allIds.has(f.evolvesTo) || f.evoXpNeed === undefined || f.evoCost === undefined)) missingLinks.push(`${f.id} -> ${f.evolvesTo}`);
    if (f.stage! > 1) {
      const prev = f.id.replace(/_(\d)$/, (_m, s) => `_${Number(s) - 1}`);
      const prevDef = forms.find((x) => x.id === prev);
      if (!prevDef || prevDef.evolvesTo !== f.id) missingLinks.push(`${prev} -> ${f.id}`);
    }
    if (f.stage === 1 && (f.unlockLevel < 1 || f.cost <= 0)) problems.push(`Bad shop data on ${f.id}`);
  }

  // Near-duplicate names (Levenshtein distance <= 2).
  const nearNameClashes: string[] = [];
  const nameList = [...names.keys()];
  for (let i = 0; i < nameList.length; i++) {
    for (let j = i + 1; j < nameList.length; j++) {
      const a = nameList[i], b = nameList[j];
      if (Math.abs(a.length - b.length) > 2) continue;
      if (a[0] !== b[0] && levenshtein(a.slice(0, 4), b.slice(0, 4)) > 2) continue;
      if (levenshtein(a, b) <= 2) nearNameClashes.push(`${names.get(a)} "${a}" ~ ${names.get(b)} "${b}" (d=${levenshtein(a, b)})`);
    }
  }
  if (nearNameClashes.length) problems.push(`${nearNameClashes.length} near-duplicate monster name pairs (edit distance <= 2)`);
  if (forms.length !== TOTAL_FORMS) problems.push(`Expected ${TOTAL_FORMS} forms, got ${forms.length}`);
  if (species.length !== TOTAL_SPECIES) problems.push(`Expected ${TOTAL_SPECIES} species, got ${species.length}`);
  for (const race of ROSTER_RACES) if (speciesPerRace[race] !== SPECIES_PER_RACE) problems.push(`Race ${race} has ${speciesPerRace[race]} species`);
  for (const st of ['1', '2', '3'] as const) if (formsPerStage[st] !== TOTAL_SPECIES) problems.push(`Stage ${st} has ${formsPerStage[st]} forms`);
  if (missingLinks.length) problems.push(`${missingLinks.length} broken evolution links`);

  return {
    ok: problems.length === 0,
    totalSpecies: species.length,
    totalForms: forms.length,
    speciesPerRace,
    formsPerStage,
    rolesPerStage,
    rarities,
    uniqueNames: names.size,
    nearNameClashes,
    duplicateAbilityKits: forms.length - kits.size,
    duplicateAbilityNames: duplicateAbilityNameCount,
    duplicateAnatomySignatures: forms.length - anatomySigs.size,
    uniqueAbilityNames: abilityNames.size,
    uniqueKits: kits.size,
    uniqueAnatomySignatures: anatomySigs.size,
    framesUsed: frames.size,
    headsUsed: heads.size,
    surfacesUsed: surfaces.size,
    animsUsed: anims.size,
    rolesUsed: roles.size,
    missingLinks,
    summonRefsOk,
    problems,
  };
}

/** Re-exported so tooling can reference the full descriptor vocabulary. */
export const ANATOMY_VOCAB = {
  frames: ALL_FRAMES.length, heads: ALL_HEADS.length, backs: 22, tails: ALL_TAILS.length, surfaces: ALL_SURFACES.length, anims: ALL_ANIMS.length,
};

/** Stage labels for the form cards. */
export function formStageLabel(stage: 1 | 2 | 3 | undefined): string {
  return stage ? STAGE_LABEL[stage] : 'Encounter';
}

export { ROLE_BASE, RARITY_MULT, STAGE_STAT_MULT, STAGE_ABILITY_MULT, describeAbility };
export type { AbilityDef };
