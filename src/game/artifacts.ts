import type { ArtifactDef } from './types';

export const ARTIFACTS: ArtifactDef[] = [
  {
    id: 'blood_chalice',
    name: 'Blood Chalice',
    rarity: 'rare',
    cost: 5,
    icon: 'cup',
    desc: '+15% lifesteal. The bearer heals for a share of all damage dealt.',
    mods: { lifesteal: 0.15 },
  },
  {
    id: 'war_drum',
    name: 'War Drum',
    rarity: 'rare',
    cost: 5,
    icon: 'drum',
    desc: '+18% Attack Speed.',
    mods: { aspdPct: 0.18 },
  },
  {
    id: 'titan_plate',
    name: 'Titan Plate',
    rarity: 'epic',
    cost: 6,
    icon: 'shield',
    desc: '+18% Health and +30% Armor.',
    mods: { hpPct: 0.18, armorPct: 0.3 },
  },
  {
    id: 'assassins_fang',
    name: "Assassin's Fang",
    rarity: 'rare',
    cost: 5,
    icon: 'fang',
    desc: '+25% Critical Chance.',
    mods: { crit: 0.25 },
  },
  {
    id: 'phoenix_feather',
    name: 'Phoenix Feather',
    rarity: 'legendary',
    cost: 8,
    icon: 'feather',
    desc: 'Once per battle, the bearer revives with 35% Health after falling.',
    mods: { revivePct: 0.35 },
  },
  {
    id: 'storm_totem',
    name: 'Storm Totem',
    rarity: 'epic',
    cost: 6,
    icon: 'totem',
    desc: '+25% ability power. All ability damage, healing, and shields are stronger.',
    mods: { abilityPct: 0.25 },
  },
  {
    id: 'thorned_hide',
    name: 'Thorned Hide',
    rarity: 'rare',
    cost: 5,
    icon: 'thorn',
    desc: 'Returns 20% of direct damage taken to the attacker.',
    mods: { thornsPct: 0.2 },
  },
  {
    id: 'crystal_heart',
    name: 'Crystal Heart',
    rarity: 'rare',
    cost: 5,
    icon: 'heart',
    desc: '+25% Health.',
    mods: { hpPct: 0.25 },
  },
  {
    id: 'ember_ring',
    name: 'Ember Ring',
    rarity: 'epic',
    cost: 6,
    icon: 'flame',
    desc: 'Basic attacks burn for an extra 8% Attack per second for 4s.',
    mods: { burnOnHitPct: 0.08 },
  },
  {
    id: 'frost_shard',
    name: 'Frost Shard',
    rarity: 'rare',
    cost: 5,
    icon: 'snow',
    desc: 'Basic attacks slow the target by 25% for 3s.',
    mods: { slowOnHitPct: 0.25 },
  },
  {
    id: 'aegis_charm',
    name: 'Aegis Charm',
    rarity: 'epic',
    cost: 6,
    icon: 'charm',
    desc: 'Starts battle with a shield equal to 22% of maximum Health.',
    mods: { shieldPct: 0.22 },
  },
  {
    id: 'void_lantern',
    name: 'Void Lantern',
    rarity: 'legendary',
    cost: 8,
    icon: 'lantern',
    desc: '+15% Dodge and takes 8% less damage.',
    mods: { dodge: 0.15, damageReductionPct: 0.08 },
  },
  {
    id: 'crown_of_ages',
    name: 'Crown of Ages',
    rarity: 'legendary',
    cost: 9,
    icon: 'crown',
    desc: '+12% Health, +12% Attack, and +10% Attack Speed.',
    mods: { hpPct: 0.12, attackPct: 0.12, aspdPct: 0.1 },
  },
];

export const ARTIFACT_MAP: Record<string, ArtifactDef> = Object.fromEntries(ARTIFACTS.map((a) => [a.id, a]));

export function getArtifact(id: string | null | undefined): ArtifactDef | undefined {
  return id ? ARTIFACT_MAP[id] : undefined;
}

export const ARTIFACT_IDS = ARTIFACTS.map((a) => a.id);
