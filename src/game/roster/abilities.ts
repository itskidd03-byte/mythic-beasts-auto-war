import type { AbilityDef, BaseStats, EffectDef, Race, Rarity, Role, TargetKey, Trigger } from '../types';
import type { AnatomyDef } from './anatomySpec';
import type { RNG } from '../rng';
import type { AbilityNames } from './names';

export type Motif = 'flame' | 'frost' | 'venom' | 'thorn' | 'tide' | 'stone' | 'storm' | 'shadow' | 'radiance' | 'blood' | 'gale';

const MOTIF_COLOR: Record<Motif, string> = {
  flame: 'burning', frost: 'freezing', venom: 'venomous', thorn: 'thorned', tide: 'crushing', stone: 'shattering',
  storm: 'shocking', shadow: 'withering', radiance: 'searing', blood: 'bleeding', gale: 'piercing',
};

/** Pick an ability flavour from the creature's anatomy and race. */
export function motifFor(race: Race, a: AnatomyDef): Motif {
  const surfs = a.surface;
  const backs = a.backs.join(',');
  if (surfs === 'ember') return 'flame';
  if (surfs === 'crystal' || backs.includes('icicles')) return 'frost';
  if (surfs === 'ooze' || surfs === 'chitin') return 'venom';
  if (surfs === 'bark' || surfs === 'lichen' || backs.includes('fungi') || backs.includes('blooms') || backs.includes('roots')) return 'thorn';
  if (backs.includes('fins') || backs.includes('sail') || ['piscine', 'manta', 'leviathan'].includes(a.frame)) return 'tide';
  if (surfs === 'stone' || surfs === 'metal' || surfs === 'plate') return 'stone';
  if (a.ghost || race === 'phantom') return 'shadow';
  if (backs.includes('wings') || a.frame === 'avian') return race === 'dragon' ? 'flame' : 'gale';
  if (backs.includes('halo')) return 'radiance';
  switch (race) {
    case 'orc': return 'blood';
    case 'elf': return 'thorn';
    case 'demon': return 'flame';
    case 'dragon': return a.frame === 'piscine' || a.frame === 'manta' ? 'tide' : 'flame';
    case 'golem': return a.frame === 'floating' ? 'storm' : 'stone';
    default: return 'shadow';
  }
}

/** Status package applied by damaging abilities, keyed by motif. */
function motifStatus(m: Motif, scale: number): Partial<EffectDef> {
  switch (m) {
    case 'flame': return { burn: r3(0.34 * scale) };
    case 'frost': return { slow: 0.28 };
    case 'venom': return { poison: r3(0.32 * scale) };
    case 'thorn': return { slow: 0.2, lifesteal: 0.22 };
    case 'tide': return { slow: 0.24, magic: true };
    case 'stone': return { stun: r3(0.65 + 0.15 * (scale - 1)) };
    case 'storm': return { magic: true, curse: r3(0.16 * scale) };
    case 'shadow': return { curse: r3(0.2 * scale) };
    case 'radiance': return { magic: true, curse: 0.14 };
    case 'blood': return { lifesteal: r3(0.28 * scale) };
    case 'gale': return { magic: true, slow: 0.22 };
  }
}
function motifStatusDesc(m: Motif, scale: number): string {
  switch (m) {
    case 'flame': return `burns for ${Math.round(0.34 * scale * 100)}% Attack per second (4s)`;
    case 'frost': return 'slows by 28% (4s)';
    case 'venom': return `poisons for ${Math.round(0.32 * scale * 100)}% Attack per second (6s)`;
    case 'thorn': return 'slows by 20% and heals for 22% of damage dealt';
    case 'tide': return 'magic damage that slows by 24% (4s)';
    case 'stone': return `stuns for ${(0.65 + 0.15 * (scale - 1)).toFixed(2)}s`;
    case 'storm': return `magic damage that makes the victim take ${Math.round(0.16 * scale * 100)}% more damage (5s)`;
    case 'shadow': return `makes the victim take ${Math.round(0.2 * scale * 100)}% more damage (5s)`;
    case 'radiance': return 'magic damage that makes the victim take 14% more damage (5s)';
    case 'blood': return `heals for ${Math.round(0.28 * scale * 100)}% of damage dealt`;
    case 'gale': return 'magic damage that slows by 22% (4s)';
  }
}

function r3(n: number): number {
  return Math.round(n * 1000) / 1000;
}
function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Base stat lines for each combat role at stage 1. */
export const ROLE_BASE: Record<Role, BaseStats> = {
  tank: { hp: 980, attack: 54, attackSpeed: 0.78, armor: 34, moveSpeed: 2.8, crit: 0.04, range: 1.3, radius: 0.6 },
  melee: { hp: 700, attack: 86, attackSpeed: 1.0, armor: 16, moveSpeed: 3.5, crit: 0.1, range: 1.25, radius: 0.5 },
  ranged: { hp: 470, attack: 74, attackSpeed: 0.92, armor: 10, moveSpeed: 3.1, crit: 0.12, range: 6.0, radius: 0.44 },
  support: { hp: 590, attack: 62, attackSpeed: 0.86, armor: 14, moveSpeed: 3.0, crit: 0.06, range: 5.8, radius: 0.46 },
  healer: { hp: 550, attack: 56, attackSpeed: 0.84, armor: 12, moveSpeed: 3.0, crit: 0.05, range: 5.8, radius: 0.45 },
  summoner: { hp: 610, attack: 68, attackSpeed: 0.86, armor: 12, moveSpeed: 3.0, crit: 0.07, range: 6.0, radius: 0.46 },
  assassin: { hp: 570, attack: 84, attackSpeed: 1.12, armor: 10, moveSpeed: 4.1, crit: 0.2, range: 1.2, radius: 0.44 },
  control: { hp: 590, attack: 68, attackSpeed: 0.86, armor: 10, moveSpeed: 3.0, crit: 0.08, range: 6.0, radius: 0.45 },
};

export const RARITY_MULT: Record<Rarity, number> = { common: 1, rare: 1.06, epic: 1.12, legendary: 1.18 };
export const RARITY_COST_BASE: Record<Rarity, number> = { common: 3, rare: 5, epic: 7, legendary: 9 };
export const STAGE_STAT_MULT = [1, 1.62, 2.55];
export const STAGE_ABILITY_MULT = [1, 1.3, 1.62];
export const EVO_XP_NEED: Record<Rarity, [number, number]> = { common: [55, 130], rare: [70, 165], epic: [85, 200], legendary: [100, 240] };
export const EVO_COST: Record<Rarity, [number, number]> = { common: [12, 34], rare: [16, 46], epic: [20, 58], legendary: [26, 72] };
export const UNLOCK_LEVEL: Record<Rarity, number> = { common: 1, rare: 2, epic: 3, legendary: 5 };

/** Build the base stats for a form. */
export function makeStats(role: Role, stage: 1 | 2 | 3, rarity: Rarity, rng: RNG): BaseStats {
  const b = ROLE_BASE[role];
  const sm = STAGE_STAT_MULT[stage - 1];
  const rm = RARITY_MULT[rarity];
  const jitter = 0.94 + rng.next() * 0.12;
  const statJitter = 0.95 + rng.next() * 0.1;
  return {
    hp: Math.round((b.hp * sm * rm * jitter) / 5) * 5,
    attack: Math.round(b.attack * sm * rm * (2 - jitter * 0.92)),
    attackSpeed: r3(b.attackSpeed * (0.97 + rng.next() * 0.06)),
    armor: Math.round(b.armor * (1 + (sm - 1) * 0.55) * (0.95 + statJitter * 0.05)),
    moveSpeed: r2(b.moveSpeed * (0.97 + rng.next() * 0.06) * (stage === 3 ? 1.03 : 1)),
    crit: r3(Math.min(0.35, b.crit * (1 + (stage - 1) * 0.14))),
    range: b.range > 2 ? r2(b.range * (0.96 + rng.next() * 0.08)) : r2(b.range * (0.96 + rng.next() * 0.08)),
    radius: r2(b.radius * (0.95 + stage * 0.03)),
  };
}

interface ActivePlan {
  effects: EffectDef[];
  cooldown: number;
}

/** Build the active ability's effects for a role/stage/motif/variant. */
function activePlan(role: Role, stage: 1 | 2 | 3, motif: Motif, variant: number, summonId: string | null, v: number): ActivePlan {
  const p = STAGE_ABILITY_MULT[stage - 1] * v;
  const st = motifStatus(motif, stage === 1 ? 1 : stage === 2 ? 1.15 : 1.32);
  const cdCut = (stage - 1) * 0.35;
  const e: EffectDef[] = [];
  let cd = 5;
  const dmg = (mult: number, extra: Partial<EffectDef> = {}): EffectDef => ({ kind: 'damage', target: 'target', mult: r3(mult * p), ...extra });
  const stat = (mult: number, extra: Partial<EffectDef> = {}): EffectDef => ({ kind: 'damage', target: 'target', mult: r3(mult * p), ...st, ...extra });

  switch (role) {
    case 'tank': {
      if (variant === 0) {
        e.push(stat(0.9, { taunt: 3.4, radius: 1.5, center: 'target' }), { kind: 'shield', target: 'self', shieldPct: r3(0.16 + 0.05 * (stage - 1) + (v - 1) * 0.05) });
        cd = 6.0;
      } else if (variant === 1) {
        e.push(stat(0.75, { radius: 1.8, center: 'target', taunt: 2.8, stun: Math.max(st.stun ?? 0, 0.5 + 0.12 * (stage - 1)) }), { kind: 'buff', target: 'self', armor: r3(0.28 + 0.06 * (stage - 1)), duration: 4.5 });
        cd = 6.4;
      } else {
        e.push({ kind: 'shield', target: 'self', shieldPct: r3(0.2 + 0.05 * (stage - 1)) }, { kind: 'buff', target: 'allAllies', armor: r3(0.2 + 0.04 * (stage - 1)), attackPct: r3(0.1 + 0.03 * (stage - 1)), duration: 5 }, { kind: 'status', target: 'target', taunt: 3, ...(st.slow ? { slow: st.slow } : {}) });
        cd = 7.0;
      }
      break;
    }
    case 'melee': {
      if (variant === 0) {
        e.push(stat(1.95, { lifesteal: Math.max(st.lifesteal ?? 0, r3(0.2 + 0.05 * (stage - 1))) }));
        cd = 4.6;
      } else if (variant === 1) {
        e.push({ kind: 'dash', target: 'target' }, stat(1.5, { radius: 1.35, center: 'target' }));
        cd = 5.2;
      } else {
        e.push(stat(1.1, { hits: 2 + (stage === 3 ? 1 : 0), execute: r3(0.27 + 0.03 * (stage - 1)) }));
        cd = 4.8;
      }
      break;
    }
    case 'ranged': {
      if (variant === 0) {
        e.push({ ...stat(1.65, { magic: true }), target: 'target' });
        cd = 4.9;
      } else if (variant === 1) {
        e.push({ ...stat(1.9, { magic: true }), target: 'backlineEnemy' });
        cd = 5.4;
      } else {
        e.push(stat(0.78, { hits: 2 + stage, magic: true, target: 'randomEnemy' }));
        cd = 4.9;
      }
      break;
    }
    case 'assassin': {
      if (variant === 0) {
        e.push({ kind: 'dash', target: 'target' }, stat(2.2, { execute: r3(0.28 + 0.03 * (stage - 1)) }));
        cd = 5.0;
      } else if (variant === 1) {
        e.push({ ...stat(2.45, { lifesteal: 0.32 }), target: 'lowestEnemy' });
        cd = 5.6;
      } else {
        e.push(stat(1.35, { hits: 2, execute: r3(0.24 + 0.03 * (stage - 1)), target: 'lowestEnemy' }));
        cd = 4.8;
      }
      break;
    }
    case 'support': {
      if (variant === 0) {
        e.push(
          { kind: 'buff', target: 'allAllies', attackPct: r3(0.12 + 0.035 * (stage - 1) + (v - 1) * 0.05), aspdPct: r3(0.08 + 0.03 * (stage - 1)), duration: 5 },
          { kind: 'shield', target: 'allAllies', shieldPct: r3(0.05 + 0.02 * (stage - 1)) },
        );
        cd = 7.2;
      } else if (variant === 1) {
        e.push(
          { kind: 'buff', target: 'allAllies', attackPct: r3(0.08 + 0.03 * (stage - 1)), armor: r3(0.18 + 0.05 * (stage - 1)), duration: 5.5 },
          { kind: 'status', target: 'allAllies', cleanse: true },
        );
        cd = 7.5;
      } else {
        e.push(
          { kind: 'status', target: 'allEnemies', slow: 0.3, curse: r3(0.14 + 0.03 * (stage - 1)) },
          { kind: 'buff', target: 'allAllies', aspdPct: r3(0.14 + 0.04 * (stage - 1)), attackPct: r3(0.06 + 0.02 * (stage - 1)), duration: 4.5 },
        );
        cd = 7.0;
      }
      break;
    }
    case 'healer': {
      if (variant === 0) {
        e.push(
          { kind: 'heal', target: 'lowestAlly', mult: r3(1.45 * p) },
          { kind: 'shield', target: 'lowestAlly', shieldPct: r3(0.075 + 0.02 * (stage - 1)) },
        );
        cd = 5.2;
      } else if (variant === 1) {
        e.push({ kind: 'heal', target: 'allAllies', mult: r3(0.68 * p) }, { kind: 'status', target: 'allAllies', cleanse: true });
        cd = 6.4;
      } else {
        e.push(
          { kind: 'heal', target: 'lowestAlly', mult: r3(1.8 * p + (v - 1) * 2) },
          { kind: 'buff', target: 'lowestAlly', armor: r3(0.18 + 0.04 * (stage - 1)), attackPct: 0.1, duration: 4 },
        );
        cd = 5.0;
      }
      break;
    }
    case 'summoner': {
      const sid = summonId ?? '';
      const up = 1 + 0.06 * (stage - 1);
      if (variant === 0) {
        e.push(
          { kind: 'summon', unitId: sid, count: 1, hpPct: r3(0.5 * up * v), attackPct: r3(0.48 * up * v) },
          stat(1.2),
        );
        cd = 7.0;
      } else if (variant === 1) {
        e.push(
          { kind: 'summon', unitId: sid, count: stage === 3 ? 2 : 1, hpPct: r3(0.44 * up * v), attackPct: r3(0.42 * up * v) },
          { kind: 'buff', target: 'allAllies', attackPct: r3(0.09 + 0.03 * (stage - 1)), duration: 4 },
        );
        cd = 7.5;
      } else {
        e.push(
          { kind: 'summon', unitId: sid, count: 1, hpPct: r3(0.55 * up * v), attackPct: r3(0.52 * up * v) },
          { kind: 'status', target: 'allEnemies', slow: 0.25, ...(motif === 'venom' ? { poison: r3(0.18 * up) } : {}) },
        );
        cd = 6.8;
      }
      break;
    }
    case 'control': {
      if (variant === 0) {
        e.push({ kind: 'status', target: 'target', stun: r3(1.15 + 0.2 * (stage - 1)), slow: 0.25 }, stat(1.2));
        cd = 5.8;
      } else if (variant === 1) {
        e.push(stat(1.3, { radius: 2.0, center: 'target', slow: 0.35, magic: true }));
        cd = 6.0;
      } else {
        e.push({ kind: 'status', target: 'backlineEnemy', stun: r3(1.4 + 0.2 * (stage - 1)), curse: r3(0.18 + 0.04 * (stage - 1)) }, { ...stat(1.75, { magic: true }), target: 'backlineEnemy' });
        cd = 6.2;
      }
      break;
    }
  }

  // Stage 3 final forms add a finishing touch to their signature active.
  if (stage === 3) {
    if (role === 'tank') e.push({ kind: 'shield', target: 'allAllies', shieldPct: 0.05 });
    if (role === 'melee' || role === 'assassin') e.push({ kind: 'buff', target: 'self', aspdPct: 0.14, duration: 4 });
    if (role === 'ranged') e.push({ kind: 'buff', target: 'self', crit: 0.12, duration: 5 });
    if (role === 'healer') e.push({ kind: 'buff', target: 'allAllies', armor: 0.12, duration: 4 });
    if (role === 'support') e.push({ kind: 'shield', target: 'allAllies', shieldPct: 0.05 });
    if (role === 'control') e.push({ kind: 'status', target: 'allEnemies', slow: 0.18 });
    if (role === 'summoner') e.push({ kind: 'buff', target: 'allAllies', aspdPct: 0.1, duration: 4 });
  }
  return { effects: e, cooldown: r2(Math.max(3.4, cd - cdCut + (v - 1) * 0.8)) };
}

interface PassivePlan {
  trigger: Trigger;
  chance?: number;
  once?: boolean;
  hpThreshold?: number;
  effects: EffectDef[];
}

function passivePlan(role: Role, stage: 1 | 2 | 3, variants: number, v: number, summonId: string | null): PassivePlan | null {
  const strong = stage === 3;
  const mid = stage === 2;
  const k = 1 + (stage - 1) * 0.35;
  const vv = 0.94 + (v - 1) * 0.9;
  const sum = (count: number): EffectDef => ({ kind: 'summon', unitId: summonId ?? '', count, hpPct: r3((strong ? 0.6 : mid ? 0.45 : 0.3) * vv), attackPct: r3((strong ? 0.6 : mid ? 0.45 : 0.3) * vv) });

  if (strong) {
    // Final-form ultimate passives (once per battle each).
    switch (role) {
      case 'tank': return { trigger: 'onLowHealth', hpThreshold: 0.45, once: true, effects: [{ kind: 'shield', target: 'self', shieldPct: 0.3 }, { kind: 'buff', target: 'self', armor: 0.5, duration: 6 }, { kind: 'status', target: 'allEnemies', slow: 0.25 }] };
      case 'melee': return { trigger: 'onKill', once: true, effects: [{ kind: 'buff', target: 'self', attackPct: 0.35, aspdPct: 0.25, duration: 8 }, { kind: 'heal', target: 'self', mult: 0.9 }] };
      case 'ranged': return { trigger: 'battleStart', once: true, effects: [{ kind: 'buff', target: 'self', attackPct: 0.25, crit: 0.2, aspdPct: 0.2, duration: 10 }] };
      case 'assassin': return { trigger: 'battleStart', once: true, effects: [{ kind: 'buff', target: 'self', crit: 0.3, attackPct: 0.2, aspdPct: 0.15, duration: 8 }] };
      case 'support': return { trigger: 'battleStart', once: true, effects: [{ kind: 'buff', target: 'allAllies', attackPct: 0.2, aspdPct: 0.15, armor: 0.2, duration: 8 }, { kind: 'shield', target: 'allAllies', shieldPct: 0.08 }] };
      case 'healer': return { trigger: 'onAllyDeath', once: true, effects: [{ kind: 'heal', target: 'allAllies', mult: 1.3 }, { kind: 'status', target: 'allAllies', cleanse: true }] };
      case 'summoner': return { trigger: 'battleStart', once: true, effects: [sum(2), { kind: 'buff', target: 'allAllies', attackPct: 0.12, duration: 8 }] };
      case 'control': return { trigger: 'battleStart', once: true, effects: [{ kind: 'status', target: 'allEnemies', slow: 0.35, curse: 0.2 }] };
    }
  }

  // Stage 1 (sometimes) and stage 2 (always): role-flavoured triggered passives.
  switch (role) {
    case 'tank':
      return variants % 2 === 0
        ? { trigger: 'onDamaged', chance: 0.35 + 0.1 * (stage - 1), once: !mid, effects: [{ kind: 'buff', target: 'self', armor: r3(0.18 * k * vv), duration: 3.5 }] }
        : { trigger: 'battleStart', once: true, effects: [{ kind: 'shield', target: 'self', shieldPct: r3(0.1 * k * vv) }] };
    case 'melee':
      return variants % 2 === 0
        ? { trigger: 'onKill', chance: mid ? 1 : 0.6, once: !mid, effects: [{ kind: 'buff', target: 'self', attackPct: r3(0.14 * k * vv), duration: 5 }] }
        : { trigger: 'battleStart', once: true, effects: [{ kind: 'buff', target: 'self', attackPct: r3(0.1 * k * vv), duration: 8 }] };
    case 'ranged':
      return variants % 2 === 0
        ? { trigger: 'battleStart', once: true, effects: [{ kind: 'buff', target: 'self', crit: r3(0.1 * k * vv), aspdPct: r3(0.08 * k * vv), duration: 8 }] }
        : { trigger: 'onKill', chance: mid ? 1 : 0.55, once: !mid, effects: [{ kind: 'buff', target: 'self', aspdPct: r3(0.14 * k * vv), duration: 5 }] };
    case 'assassin':
      return variants % 2 === 0
        ? { trigger: 'onKill', chance: mid ? 1 : 0.65, once: !mid, effects: [{ kind: 'buff', target: 'self', attackPct: r3(0.16 * k * vv), crit: r3(0.08 * k * vv), duration: 5 }] }
        : { trigger: 'battleStart', once: true, effects: [{ kind: 'buff', target: 'self', crit: r3(0.12 * k * vv), duration: 8 }] };
    case 'support':
      return variants % 2 === 0
        ? { trigger: 'battleStart', once: true, effects: [{ kind: 'buff', target: 'allAllies', attackPct: r3(0.06 * k * vv), duration: 8 }] }
        : { trigger: 'onAllyDeath', once: true, effects: [{ kind: 'shield', target: 'allAllies', shieldPct: r3(0.07 * k * vv) }] };
    case 'healer':
      return variants % 2 === 0
        ? { trigger: 'onAllyDeath', once: true, effects: [{ kind: 'heal', target: 'allAllies', mult: r3(0.5 * k * vv) }] }
        : { trigger: 'battleStart', once: true, effects: [{ kind: 'shield', target: 'allAllies', shieldPct: r3(0.055 * k * vv) }] };
    case 'summoner':
      return variants % 2 === 0
        ? { trigger: 'battleStart', once: true, effects: [sum(1)] }
        : { trigger: 'onAllyDeath', once: true, effects: [sum(1)] };
    case 'control':
      return variants % 2 === 0
        ? { trigger: 'battleStart', once: true, effects: [{ kind: 'status', target: 'allEnemies', slow: r3(0.14 * k * vv) }] }
        : { trigger: 'onDamaged', chance: 0.3 + 0.1 * (stage - 1), once: !mid, effects: [{ kind: 'status', target: 'target', curse: r3(0.12 * k * vv) }] };
  }
}

// ——— Ability descriptions ———

function targetLabel(t: TargetKey | undefined, enemy: boolean): string {
  switch (t) {
    case 'allEnemies': return 'all enemies';
    case 'randomEnemy': return 'random enemies';
    case 'lowestEnemy': return 'the lowest-Health enemy';
    case 'farthestEnemy': return 'the farthest enemy';
    case 'backlineEnemy': return 'the enemy backline';
    case 'self': return 'itself';
    case 'lowestAlly': return 'the lowest-Health ally';
    case 'lowestOtherAlly': return 'the weakest other ally';
    case 'allAllies': return 'all allies';
    case 'otherAllies': return 'other allies';
    default: return enemy ? 'the target' : 'the target';
  }
}

const ENEMY_TARGETS: (TargetKey | undefined)[] = [undefined, 'target', 'allEnemies', 'randomEnemy', 'lowestEnemy', 'farthestEnemy', 'backlineEnemy'];

function statusText(e: EffectDef): string {
  const bits: string[] = [];
  if (e.cleanse) bits.push('cleanses all debuffs');
  if (e.stun) bits.push(`stuns for ${e.stun.toFixed(2)}s`);
  if (e.slow) bits.push(`slows by ${Math.round(e.slow * 100)}% (4s)`);
  if (e.burn) bits.push(`burns for ${Math.round(e.burn * 100)}% Attack per second (4s)`);
  if (e.poison) bits.push(`poisons for ${Math.round(e.poison * 100)}% Attack per second (6s)`);
  if (e.curse) bits.push(`makes the victim take ${Math.round(e.curse * 100)}% more damage (5s)`);
  if (e.taunt) bits.push(`taunts for ${e.taunt.toFixed(1)}s`);
  if (e.lifesteal && !e.mult) bits.push(`heals for ${Math.round(e.lifesteal * 100)}% of damage dealt`);
  if (e.untargetable) bits.push(`becomes untargetable for ${e.untargetable.toFixed(1)}s`);
  return bits.join(', ');
}

function effectText(e: EffectDef): string {
  const enemy = ENEMY_TARGETS.includes(e.target);
  const who = targetLabel(e.target, enemy);
  switch (e.kind) {
    case 'damage': {
      const dots = (e.hits ?? 1) > 1 ? ` ×${e.hits}` : '';
      const parts: string[] = [];
      parts.push(`deals ${Math.round((e.mult ?? 1) * 100)}% Attack${e.magic ? ' magic' : ''} damage to ${who}${dots}${e.radius ? ` in a ${e.radius}-unit area` : ''}`);
      if (e.execute) parts.push(`deals +50% damage to targets below ${Math.round(e.execute * 100)}% Health`);
      if (e.lifesteal) parts.push(`heals for ${Math.round(e.lifesteal * 100)}% of damage dealt`);
      const st = statusText({ ...e, mult: 0, lifesteal: 0 });
      if (st) parts.push(st);
      return parts.join(', ');
    }
    case 'heal':
      return `heals ${who} for ${Math.round((e.mult ?? 1) * 100)}% Attack${e.healPct ? ` (or ${Math.round(e.healPct * 100)}% max Health)` : ''}`;
    case 'shield':
      return `grants ${who} a shield worth ${Math.round((e.shieldPct ?? 0.1) * 100)}% maximum Health`;
    case 'buff': {
      const bits: string[] = [];
      if (e.attackPct) bits.push(`+${Math.round(e.attackPct * 100)}% Attack`);
      if (e.aspdPct) bits.push(`+${Math.round(e.aspdPct * 100)}% Attack Speed`);
      if (e.armor) bits.push(`+${Math.round(e.armor * 100)}% Armor`);
      if (e.crit) bits.push(`+${Math.round(e.crit * 100)}% Crit`);
      if (e.duration) bits.push(`for ${e.duration}s`);
      return `grants ${who} ${bits.join(', ')}`;
    }
    case 'status': {
      const st = statusText(e);
      if (e.cleanse && st === 'cleanses all debuffs') return `cleanses all debuffs on ${who}`;
      return st ? `${st} on ${who}` : '';
    }
    case 'summon':
      return `summons ${e.count ?? 1} ally${(e.count ?? 1) > 1 ? 's' : ''} (${Math.round((e.hpPct ?? 0.5) * 100)}% Health, ${Math.round((e.attackPct ?? 0.5) * 100)}% Attack)`;
    default:
      return '';
  }
}

/** Compose an accurate description from the mechanical effects. */
export function describeAbility(trigger: Trigger, effects: EffectDef[], opts: { cooldown?: number; chance?: number; once?: boolean; hpThreshold?: number }): string {
  const body = effects.map(effectText).filter(Boolean).join(', then ').replace(/, then (?=on )/g, '; ');
  let lead = '';
  switch (trigger) {
    case 'active': lead = ''; break;
    case 'battleStart': lead = 'At battle start, '; break;
    case 'onDamaged': lead = `When damaged${opts.chance ? ` (${Math.round(opts.chance * 100)}% chance)` : ''}, `; break;
    case 'onKill': lead = `After a kill${opts.chance && opts.chance < 1 ? ` (${Math.round(opts.chance * 100)}% chance)` : ''}, `; break;
    case 'onAllyDeath': lead = 'When an ally falls, '; break;
    case 'onDodge': lead = 'When it dodges, '; break;
    case 'onLowHealth': lead = `Once below ${Math.round((opts.hpThreshold ?? 0.4) * 100)}% Health${opts.once ? ' (once per battle)' : ''}, `; break;
  }
  const onceNote = opts.once && trigger !== 'onLowHealth' ? ' (once per battle)' : '';
  const capFirst = lead ? lead : body.charAt(0).toUpperCase();
  const rest = lead ? body : body.slice(1);
  const tail = trigger === 'active' && opts.cooldown ? `. Cooldown ${opts.cooldown}s.` : onceNote ? `${onceNote}.` : '.';
  return `${capFirst}${rest}${tail}`;
}

interface RawAbility {
  trigger: Trigger;
  cooldown?: number;
  chance?: number;
  once?: boolean;
  hpThreshold?: number;
  effects: EffectDef[];
}

function rawSignature(list: RawAbility[]): string {
  return list.map((x) => `${x.trigger}|${x.cooldown ?? ''}|${x.chance ?? ''}|${x.once ? 1 : 0}|${x.hpThreshold ?? ''}|${JSON.stringify(x.effects)}`).join('||');
}

function finalizeKit(raw: RawAbility[], names: AbilityNames): AbilityDef[] {
  return raw.map((r) => {
    const name = names.next();
    const def: AbilityDef = {
      name,
      desc: describeAbility(r.trigger, r.effects, { cooldown: r.cooldown, chance: r.chance, once: r.once, hpThreshold: r.hpThreshold }),
      trigger: r.trigger,
      effects: r.effects,
    };
    if (r.cooldown !== undefined) def.cooldown = r.cooldown;
    if (r.chance !== undefined && r.chance < 1) def.chance = r.chance;
    if (r.once) def.once = true;
    if (r.hpThreshold !== undefined) def.hpThreshold = r.hpThreshold;
    return def;
  });
}

export interface AbilityBuildContext {
  role: Role;
  stage: 1 | 2 | 3;
  motif: Motif;
  variant: number;
  summonId: string | null;
  names: AbilityNames;
  rng: RNG;
  /** Returns true when this kit signature has not been used before. */
  claim: (sig: string) => boolean;
  /** Variant index of the species; controls passive choices. */
  speciesSeed: number;
}

/** Build the full ability kit (signature active + optional passive / ultimate passive). */
export function buildAbilityKit(ctx: AbilityBuildContext): AbilityDef[] {
  const { role, stage, motif, variant, summonId, names, rng, claim, speciesSeed } = ctx;
  const includePassive = stage >= 2 || (stage === 1 && (speciesSeed + variant) % 3 !== 0);
  for (let attempt = 0; attempt < 120; attempt++) {
    const v = 0.92 + rng.next() * 0.16 + attempt * 0.0009;
    const act = activePlan(role, stage, motif, variant, summonId, v);
    const raw: RawAbility[] = [{ trigger: 'active', cooldown: act.cooldown, effects: act.effects }];
    if (includePassive) {
      const plan = passivePlan(role, stage, speciesSeed + variant, v, summonId);
      if (plan) raw.push({ ...plan });
    }
    if (claim(rawSignature(raw))) return finalizeKit(raw, names);
  }
  // Last resort (not reached in practice): stretch the cooldown until the kit is unique.
  let tweak = 0;
  for (;;) {
    tweak += 1;
    const v = 0.92 + rng.next() * 0.16;
    const act = activePlan(role, stage, motif, variant, summonId, v);
    const cd = r2(act.cooldown + tweak * 0.013);
    const raw: RawAbility[] = [{ trigger: 'active', cooldown: cd, effects: act.effects }];
    if (includePassive) {
      const plan = passivePlan(role, stage, speciesSeed + variant, v, summonId);
      if (plan) raw.push({ ...plan });
    }
    if (claim(rawSignature(raw))) return finalizeKit(raw, names);
  }
}
