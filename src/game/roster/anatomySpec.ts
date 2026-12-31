import type { Race } from '../types';
import type { RNG } from '../rng';

/**
 * Anatomy descriptor for the 900-form monster roster.
 * Every form gets its own descriptor. The Three.js builder in src/three/anatomy.ts turns each
 * descriptor into a procedural model (body plan, appendages, back structures, tail, face, surface).
 */
export type FrameId =
  | 'biped' | 'brute' | 'quadruped' | 'raptor' | 'serpent' | 'insect' | 'arachnid' | 'crab'
  | 'avian' | 'piscine' | 'manta' | 'floating' | 'drifter' | 'flora' | 'crystal' | 'colossus'
  | 'centaur' | 'amoeba' | 'worm' | 'stag' | 'leviathan';

export type HeadId =
  | 'maw' | 'tusked' | 'beak' | 'antler' | 'horned' | 'frilled' | 'hooded' | 'skull' | 'eyeless'
  | 'manyEye' | 'lantern' | 'flower' | 'hammer' | 'split' | 'visor' | 'spined';

export type BackId =
  | 'spines' | 'frill' | 'wings' | 'sail' | 'crystals' | 'fungi' | 'blooms' | 'vents' | 'halo'
  | 'chimneys' | 'barnacles' | 'icicles' | 'boneCage' | 'roots' | 'banners' | 'orbs' | 'eyeStalks'
  | 'coils' | 'plates' | 'fins' | 'tendrils' | 'tusks';

export type TailId = 'none' | 'whip' | 'club' | 'fin' | 'plume' | 'stinger' | 'twin' | 'coil' | 'pincer' | 'lantern' | 'crystal' | 'tentacle' | 'spikes';
export type ArmId = 'none' | 'claws' | 'hands' | 'blades' | 'scythes' | 'fins' | 'tendrils' | 'pincers' | 'spikes';
export type LimbId = 'claw' | 'hoof' | 'talon' | 'pincer' | 'root' | 'chain' | 'fin' | 'stub';
export type SurfaceId = 'skin' | 'scales' | 'fur' | 'chitin' | 'bark' | 'stone' | 'metal' | 'crystal' | 'ooze' | 'feather' | 'plate' | 'ember' | 'mist' | 'bone' | 'lichen';
export type AnimId = 'brawler' | 'slither' | 'hover' | 'skitter' | 'swoop' | 'stomp' | 'lunge' | 'cast' | 'spin';

export interface AnatomyDef {
  frame: FrameId;
  head: HeadId;
  eyes: number;
  limbs: number;
  limbType: LimbId;
  arms: ArmId;
  backs: BackId[];
  tail: TailId;
  surface: SurfaceId;
  halo: boolean;
  crown: boolean;
  twinHead: boolean;
  /** Extra low detail variant flag for the builder. */
  variant: number;
  stage: 1 | 2 | 3;
  size: number;
  width: number;
  height: number;
  lift: number;
  primary: string;
  secondary: string;
  accent: string;
  glow: string;
  ghost: boolean;
  anim: AnimId;
  seed: number;
}

export const ALL_FRAMES: FrameId[] = [
  'biped', 'brute', 'quadruped', 'raptor', 'serpent', 'insect', 'arachnid', 'crab', 'avian', 'piscine',
  'manta', 'floating', 'drifter', 'flora', 'crystal', 'colossus', 'centaur', 'amoeba', 'worm', 'stag', 'leviathan',
];
export const ALL_HEADS: HeadId[] = ['maw', 'tusked', 'beak', 'antler', 'horned', 'frilled', 'hooded', 'skull', 'eyeless', 'manyEye', 'lantern', 'flower', 'hammer', 'split', 'visor', 'spined'];
export const ALL_BACKS: BackId[] = ['spines', 'frill', 'wings', 'sail', 'crystals', 'fungi', 'blooms', 'vents', 'halo', 'chimneys', 'barnacles', 'icicles', 'boneCage', 'roots', 'banners', 'orbs', 'eyeStalks', 'coils', 'plates', 'fins', 'tendrils', 'tusks'];
export const ALL_TAILS: TailId[] = ['none', 'whip', 'club', 'fin', 'plume', 'stinger', 'twin', 'coil', 'pincer', 'lantern', 'crystal', 'tentacle', 'spikes'];
export const ALL_SURFACES: SurfaceId[] = ['skin', 'scales', 'fur', 'chitin', 'bark', 'stone', 'metal', 'crystal', 'ooze', 'feather', 'plate', 'ember', 'mist', 'bone', 'lichen'];
export const ALL_ANIMS: AnimId[] = ['brawler', 'slither', 'hover', 'skitter', 'swoop', 'stomp', 'lunge', 'cast', 'spin'];

type Chain = [FrameId, FrameId, FrameId];

interface RaceTheme {
  chains: Chain[];
  heads: HeadId[];
  surfaces: SurfaceId[];
  backs: BackId[];
  tails: TailId[];
  armTypes: ArmId[];
  limbTypes: LimbId[];
  primary: string;
  secondary: string;
  accent: string;
  glow: string;
  ghostChance: number;
}

export const RACE_ANATOMY_THEME: Record<Race, RaceTheme> = {
  orc: {
    chains: [
      ['quadruped', 'raptor', 'colossus'],
      ['worm', 'insect', 'brute'],
      ['biped', 'brute', 'colossus'],
      ['quadruped', 'centaur', 'brute'],
      ['crab', 'arachnid', 'colossus'],
      ['insect', 'crab', 'brute'],
      ['worm', 'serpent', 'leviathan'],
      ['quadruped', 'stag', 'colossus'],
      ['raptor', 'centaur', 'colossus'],
    ],
    heads: ['tusked', 'maw', 'spined', 'horned', 'skull', 'frilled', 'hammer', 'visor'],
    surfaces: ['skin', 'fur', 'chitin', 'scales', 'plate', 'lichen', 'bone'],
    backs: ['spines', 'tusks', 'banners', 'sail', 'plates', 'boneCage', 'vents', 'barnacles', 'frill'],
    tails: ['whip', 'club', 'spikes', 'stinger', 'none', 'pincer', 'twin'],
    armTypes: ['claws', 'blades', 'hands', 'spikes', 'scythes'],
    limbTypes: ['claw', 'hoof', 'stub', 'talon', 'pincer'],
    primary: '#7fb541',
    secondary: '#4a3628',
    accent: '#e0ad48',
    glow: '#ffd36b',
    ghostChance: 0,
  },
  elf: {
    chains: [
      ['quadruped', 'stag', 'centaur'],
      ['flora', 'stag', 'colossus'],
      ['avian', 'stag', 'drifter'],
      ['insect', 'avian', 'floating'],
      ['quadruped', 'centaur', 'drifter'],
      ['floating', 'drifter', 'leviathan'],
      ['piscine', 'manta', 'serpent'],
      ['biped', 'centaur', 'flora'],
      ['worm', 'serpent', 'flora'],
    ],
    heads: ['antler', 'flower', 'beak', 'frilled', 'lantern', 'hooded', 'spined', 'manyEye', 'maw'],
    surfaces: ['skin', 'fur', 'bark', 'feather', 'scale' as SurfaceId, 'lichen', 'crystal', 'mist'].filter((s) => s !== 'scale') as SurfaceId[],
    backs: ['blooms', 'fungi', 'wings', 'fins', 'roots', 'frill', 'orbs', 'eyeStalks', 'halo'],
    tails: ['plume', 'fin', 'lantern', 'coil', 'tentacle', 'whip', 'twin'],
    armTypes: ['hands', 'fins', 'tendrils', 'blades', 'claws'],
    limbTypes: ['hoof', 'talon', 'root', 'fin', 'claw', 'stub'],
    primary: '#62cfa0',
    secondary: '#2f4f45',
    accent: '#b9f2c8',
    glow: '#9cf7d6',
    ghostChance: 0.06,
  },
  demon: {
    chains: [
      ['quadruped', 'raptor', 'brute'],
      ['biped', 'brute', 'colossus'],
      ['worm', 'arachnid', 'brute'],
      ['amoeba', 'floating', 'drifter'],
      ['insect', 'crab', 'arachnid'],
      ['serpent', 'centaur', 'leviathan'],
      ['floating', 'amoeba', 'colossus'],
      ['biped', 'raptor', 'drifter'],
      ['quadruped', 'centaur', 'brute'],
    ],
    heads: ['horned', 'skull', 'maw', 'eyeless', 'manyEye', 'split', 'lantern', 'hooded', 'tusked'],
    surfaces: ['skin', 'ember', 'scales', 'bone', 'plate', 'chitin', 'ooze'],
    backs: ['vents', 'spines', 'chimneys', 'wings', 'boneCage', 'tendrils', 'orbs', 'eyeStalks', 'crystals'],
    tails: ['stinger', 'whip', 'spikes', 'club', 'lantern', 'tentacle', 'twin', 'pincer'],
    armTypes: ['claws', 'scythes', 'blades', 'hands', 'tendrils', 'pincers', 'spikes'],
    limbTypes: ['claw', 'talon', 'hoof', 'stub', 'pincer', 'chain'],
    primary: '#d8543c',
    secondary: '#3a1c26',
    accent: '#ffb14a',
    glow: '#ff7a3a',
    ghostChance: 0.04,
  },
  phantom: {
    chains: [
      ['floating', 'drifter', 'leviathan'],
      ['amoeba', 'floating', 'colossus'],
      ['quadruped', 'stag', 'drifter'],
      ['avian', 'manta', 'floating'],
      ['worm', 'serpent', 'leviathan'],
      ['biped', 'centaur', 'drifter'],
      ['piscine', 'manta', 'leviathan'],
      ['arachnid', 'floating', 'colossus'],
      ['crab', 'amoeba', 'drifter'],
    ],
    heads: ['skull', 'hooded', 'eyeless', 'manyEye', 'lantern', 'frilled', 'split', 'spined', 'maw'],
    surfaces: ['mist', 'bone', 'ooze', 'skin', 'crystal', 'plate', 'chitin'],
    backs: ['orbs', 'tendrils', 'eyeStalks', 'boneCage', 'halo', 'wings', 'fins', 'coils', 'banners'],
    tails: ['tentacle', 'lantern', 'whip', 'coil', 'twin', 'fin', 'none', 'plume'],
    armTypes: ['tendrils', 'claws', 'scythes', 'hands', 'fins'],
    limbTypes: ['stub', 'claw', 'talon', 'fin', 'chain'],
    primary: '#9a8cf0',
    secondary: '#24224a',
    accent: '#8fe3ff',
    glow: '#a9c8ff',
    ghostChance: 0.68,
  },
  dragon: {
    chains: [
      ['quadruped', 'raptor', 'leviathan'],
      ['worm', 'serpent', 'leviathan'],
      ['biped', 'raptor', 'colossus'],
      ['piscine', 'manta', 'serpent'],
      ['worm', 'insect', 'serpent'],
      ['crab', 'quadruped', 'colossus'],
      ['avian', 'manta', 'drifter'],
      ['floating', 'serpent', 'leviathan'],
      ['quadruped', 'centaur', 'colossus'],
    ],
    heads: ['horned', 'maw', 'tusked', 'frilled', 'crowned', 'spined', 'visor', 'beak'] as HeadId[],
    surfaces: ['scales', 'plate', 'crystal', 'ember', 'chitin', 'skin', 'feather'],
    backs: ['wings', 'sail', 'fins', 'spines', 'crystals', 'vents', 'icicles', 'frill', 'plates', 'chimneys'],
    tails: ['whip', 'club', 'fin', 'spikes', 'stinger', 'pincer', 'lantern', 'crystal', 'coil'],
    armTypes: ['claws', 'blades', 'scythes', 'pincers', 'fins', 'none'],
    limbTypes: ['claw', 'talon', 'fin', 'hoof', 'pincer'],
    primary: '#ff8a3d',
    secondary: '#3a2626',
    accent: '#ffd66b',
    glow: '#ffb347',
    ghostChance: 0,
  },
  golem: {
    chains: [
      ['crystal', 'brute', 'colossus'],
      ['biped', 'brute', 'colossus'],
      ['crab', 'arachnid', 'colossus'],
      ['floating', 'drifter', 'brute'],
      ['amoeba', 'floating', 'colossus'],
      ['worm', 'arachnid', 'colossus'],
      ['quadruped', 'stag', 'colossus'],
      ['insect', 'crab', 'brute'],
      ['biped', 'centaur', 'colossus'],
    ],
    heads: ['visor', 'hammer', 'lantern', 'manyEye', 'eyeless', 'horned', 'spined', 'maw'],
    surfaces: ['stone', 'metal', 'crystal', 'plate', 'bark', 'lichen', 'ooze', 'obsidian' as SurfaceId].filter((s) => s !== 'obsidian') as SurfaceId[],
    backs: ['crystals', 'chimneys', 'vents', 'gears' as BackId, 'barnacles', 'orbs', 'root' as BackId, 'icicles', 'plates', 'halo'].filter((b) => b !== 'gears' && b !== 'root') as BackId[],
    tails: ['crystal', 'club', 'chain' as TailId, 'lantern', 'none', 'spikes', 'pincer', 'coil'].filter((t) => t !== 'chain') as TailId[],
    armTypes: ['hands', 'claws', 'scythes', 'spikes', 'pincers', 'blades'],
    limbTypes: ['root', 'chain', 'stub', 'claw', 'hoof'],
    primary: '#6fa8c9',
    secondary: '#3a3f4a',
    accent: '#e0b45f',
    glow: '#8fe8ff',
    ghostChance: 0,
  },
};

// Fix the two filtered tables explicitly (kept simple for type safety).
RACE_ANATOMY_THEME.elf.surfaces = ['skin', 'fur', 'bark', 'feather', 'scales', 'lichen', 'crystal', 'mist'];
RACE_ANATOMY_THEME.golem.backs = ['crystals', 'chimneys', 'vents', 'barnacles', 'orbs', 'icicles', 'plates', 'halo', 'sail'];
RACE_ANATOMY_THEME.golem.tails = ['crystal', 'club', 'lantern', 'none', 'spikes', 'pincer', 'coil'];
RACE_ANATOMY_THEME.dragon.heads = ['horned', 'maw', 'tusked', 'frilled', 'lantern', 'spined', 'visor', 'beak', 'manyEye'];

const APEX_BACKS: BackId[] = ['wings', 'crystals', 'halo', 'blooms', 'boneCage', 'banners', 'orbs', 'eyeStalks', 'chimneys', 'vents', 'sail', 'roots', 'tendrils', 'coils'];
const APEX_HEADS: HeadId[] = ['crowned', 'split', 'manyEye', 'horned', 'frilled', 'lantern', 'spined', 'antler', 'hammer', 'visor'].filter((h) => h !== 'crowned') as HeadId[];

interface FrameShape {
  size: [number, number, number];
  width: [number, number, number];
  height: [number, number, number];
  lift: [number, number, number];
  anim: [AnimId, AnimId, AnimId?];
  legs?: [number, number, number];
}

const FRAME_SHAPE: Record<FrameId, FrameShape> = {
  biped: { size: [0.88, 1.0, 1.16], width: [0.92, 1.0, 1.08], height: [0.98, 1.03, 1.08], lift: [0, 0, 0], anim: ['brawler', 'brawler', 'stomp'], legs: [2, 2, 2] },
  brute: { size: [0.98, 1.08, 1.24], width: [1.08, 1.16, 1.26], height: [1.0, 1.02, 1.06], lift: [0, 0, 0], anim: ['brawler', 'stomp', 'stomp'], legs: [2, 2, 2] },
  colossus: { size: [1.12, 1.24, 1.4], width: [1.14, 1.24, 1.36], height: [1.02, 1.06, 1.1], lift: [0, 0, 0], anim: ['brawler', 'stomp', 'stomp'], legs: [2, 2, 2] },
  quadruped: { size: [0.88, 1.0, 1.16], width: [0.95, 1.04, 1.12], height: [0.96, 1.0, 1.04], lift: [0, 0, 0], anim: ['lunge', 'lunge', 'stomp'], legs: [4, 4, 4] },
  stag: { size: [0.9, 1.02, 1.18], width: [0.86, 0.92, 0.98], height: [1.02, 1.08, 1.14], lift: [0, 0, 0], anim: ['lunge', 'swoop', 'lunge'], legs: [4, 4, 4] },
  raptor: { size: [0.9, 1.04, 1.22], width: [0.9, 0.98, 1.06], height: [1.0, 1.06, 1.1], lift: [0, 0, 0], anim: ['lunge', 'lunge', 'swoop'], legs: [2, 2, 2] },
  centaur: { size: [0.98, 1.08, 1.24], width: [0.98, 1.04, 1.12], height: [1.02, 1.06, 1.1], lift: [0, 0, 0], anim: ['lunge', 'lunge', 'brawler'] },
  serpent: { size: [0.9, 1.04, 1.22], width: [0.9, 1.0, 1.12], height: [1.02, 1.08, 1.14], lift: [0, 0, 0], anim: ['slither', 'slither', 'spin'], legs: [0, 0, 0] },
  leviathan: { size: [1.02, 1.14, 1.3], width: [1.0, 1.1, 1.22], height: [1.02, 1.08, 1.12], lift: [0, 0, 0.1], anim: ['slither', 'slither', 'spin'], legs: [0, 0, 0] },
  worm: { size: [0.82, 0.94, 1.08], width: [0.92, 1.0, 1.1], height: [0.96, 1.02, 1.08], lift: [0, 0, 0], anim: ['slither', 'slither', 'stomp'], legs: [0, 0, 0] },
  insect: { size: [0.84, 0.98, 1.12], width: [0.98, 1.06, 1.16], height: [0.94, 0.98, 1.02], lift: [0, 0, 0], anim: ['skitter', 'skitter', 'lunge'], legs: [6, 6, 6] },
  arachnid: { size: [0.92, 1.04, 1.2], width: [1.08, 1.2, 1.3], height: [0.94, 0.98, 1.0], lift: [0, 0, 0], anim: ['skitter', 'skitter', 'lunge'], legs: [8, 8, 8] },
  crab: { size: [0.94, 1.06, 1.2], width: [1.12, 1.24, 1.34], height: [0.92, 0.96, 1.0], lift: [0, 0, 0], anim: ['skitter', 'skitter', 'stomp'], legs: [6, 6, 8] },
  avian: { size: [0.84, 0.98, 1.14], width: [0.92, 1.0, 1.08], height: [1.0, 1.04, 1.08], lift: [0.04, 0.12, 0.2], anim: ['swoop', 'swoop', 'cast'], legs: [2, 2, 2] },
  piscine: { size: [0.86, 0.98, 1.12], width: [0.96, 1.04, 1.12], height: [0.94, 0.98, 1.0], lift: [0.05, 0.1, 0.16], anim: ['slither', 'slither', 'spin'], legs: [0, 0, 0] },
  manta: { size: [0.94, 1.06, 1.2], width: [1.14, 1.28, 1.42], height: [0.9, 0.94, 0.98], lift: [0.1, 0.2, 0.3], anim: ['hover', 'hover', 'spin'], legs: [0, 0, 0] },
  floating: { size: [0.84, 0.98, 1.12], width: [0.94, 1.02, 1.1], height: [1.0, 1.04, 1.08], lift: [0.12, 0.2, 0.28], anim: ['hover', 'hover', 'cast'], legs: [0, 0, 0] },
  drifter: { size: [0.92, 1.06, 1.22], width: [1.04, 1.12, 1.2], height: [1.0, 1.04, 1.08], lift: [0.16, 0.26, 0.38], anim: ['hover', 'hover', 'spin'], legs: [0, 0, 0] },
  flora: { size: [0.88, 1.02, 1.18], width: [0.96, 1.06, 1.16], height: [1.0, 1.05, 1.1], lift: [0, 0, 0], anim: ['cast', 'cast', 'stomp'], legs: [0, 0, 0] },
  crystal: { size: [0.88, 1.02, 1.18], width: [0.96, 1.06, 1.14], height: [1.0, 1.05, 1.1], lift: [0.02, 0.06, 0.12], anim: ['cast', 'stomp', 'spin'], legs: [0, 0, 0] },
  amoeba: { size: [0.88, 1.0, 1.14], width: [1.02, 1.12, 1.2], height: [0.92, 0.96, 0.98], lift: [0.04, 0.08, 0.12], anim: ['hover', 'hover', 'stomp'], legs: [0, 0, 0] },
};

const SERPENT_LIKE: FrameId[] = ['serpent', 'leviathan', 'worm', 'piscine'];
const HOVER_LIKE: FrameId[] = ['floating', 'drifter', 'manta', 'amoeba', 'crystal'];
const CAST_LIKE: FrameId[] = ['flora'];

export function isSerpentFrame(f: FrameId): boolean { return SERPENT_LIKE.includes(f); }
export function isHoverFrame(f: FrameId): boolean { return HOVER_LIKE.includes(f); }
export function isCastFrame(f: FrameId): boolean { return CAST_LIKE.includes(f); }

// ——— Colour helpers ———
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
}
function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}
export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}
export function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360 / 360;
  const ss = Math.max(0, Math.min(1, s)), ll = Math.max(0, Math.min(1, l));
  if (ss === 0) return rgbToHex(ll, ll, ll);
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  const hue = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return rgbToHex(hue(hh + 1 / 3), hue(hh), hue(hh - 1 / 3));
}
/** Shift a hex colour in HSL space. */
export function shiftHex(hex: string, dh = 0, ds = 0, dl = 0): string {
  const [r, g, b] = hexToRgb(hex);
  const [h, s, l] = rgbToHsl(r, g, b);
  return hslToHex(h + dh, s + ds, l + dl);
}
export function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

const APEX_ORNAMENT: Record<FrameId, { halo: number; crown: number; twin: number }> = {
  biped: { halo: 0.2, crown: 0.5, twin: 0.06 },
  brute: { halo: 0.12, crown: 0.4, twin: 0.12 },
  colossus: { halo: 0.28, crown: 0.65, twin: 0.08 },
  quadruped: { halo: 0.1, crown: 0.32, twin: 0.34 },
  stag: { halo: 0.24, crown: 0.5, twin: 0.1 },
  raptor: { halo: 0.14, crown: 0.38, twin: 0.2 },
  centaur: { halo: 0.2, crown: 0.5, twin: 0.06 },
  serpent: { halo: 0.22, crown: 0.42, twin: 0.22 },
  leviathan: { halo: 0.35, crown: 0.55, twin: 0.22 },
  worm: { halo: 0.16, crown: 0.3, twin: 0.26 },
  insect: { halo: 0.14, crown: 0.32, twin: 0.08 },
  arachnid: { halo: 0.12, crown: 0.3, twin: 0.08 },
  crab: { halo: 0.1, crown: 0.36, twin: 0.08 },
  avian: { halo: 0.42, crown: 0.42, twin: 0.05 },
  piscine: { halo: 0.18, crown: 0.32, twin: 0.14 },
  manta: { halo: 0.36, crown: 0.34, twin: 0.06 },
  floating: { halo: 0.46, crown: 0.34, twin: 0.1 },
  drifter: { halo: 0.56, crown: 0.4, twin: 0.08 },
  flora: { halo: 0.2, crown: 0.42, twin: 0.06 },
  crystal: { halo: 0.3, crown: 0.38, twin: 0.05 },
  amoeba: { halo: 0.2, crown: 0.26, twin: 0.22 },
};

/**
 * Build the three stage anatomies for one species.
 * A persistent species motif (head, surface, palette, signature back feature, tail) links the
 * stages, while the body frame, build, appendages and ornament change at every stage.
 */
export function makeAnatomySet(race: Race, k: number, rarityIndex: number, rng: RNG): [AnatomyDef, AnatomyDef, AnatomyDef] {
  const theme = RACE_ANATOMY_THEME[race];
  const chain = theme.chains[k % theme.chains.length];
  const signatureHead = theme.heads[(k + Math.floor(k / theme.heads.length) + rarityIndex) % theme.heads.length];
  const surface = theme.surfaces[(k * 3 + rarityIndex) % theme.surfaces.length];
  const tailChoices = theme.tails;
  const signatureTail = tailChoices[(k * 2 + 1) % tailChoices.length];
  const sigBack = theme.backs[(k * 3 + 2) % theme.backs.length];
  const extraBack = theme.backs[(k * 5 + 5) % theme.backs.length];
  const apexBack = APEX_BACKS[(k * 2 + rarityIndex) % APEX_BACKS.length];
  const armType = theme.armTypes[(k + Math.floor(k / 3)) % theme.armTypes.length];
  const limbType = theme.limbTypes[(k * 2 + rarityIndex) % theme.limbTypes.length];

  // Species palette: the race base hue is rotated so species look like different creatures,
  // and the three stages move toward richer, deeper colour as they grow.
  const hueShift = (rng.next() * 2 - 1) * 42 + (k % 7 - 3) * 6;
  const satShift = (rng.next() * 2 - 1) * 0.14;
  const hueShift2 = (rng.next() * 2 - 1) * 26;
  const stageTint = [
    { dl: 0.05, ds: -0.02 },
    { dl: 0.0, ds: 0.04 },
    { dl: -0.06, ds: 0.1 },
  ];

  const ghost = theme.ghostChance > 0 && rng.chance(theme.ghostChance + (rarityIndex >= 2 ? 0.05 : 0));

  const build = (stage: 1 | 2 | 3): AnatomyDef => {
    const si = stage - 1;
    const frame = chain[si];
    const shape = FRAME_SHAPE[frame];
    const tint = stageTint[si];
    const primary = shiftHex(theme.primary, hueShift + si * 5, satShift + tint.ds, tint.dl);
    const secondary = shiftHex(theme.secondary, hueShift * 0.4 + hueShift2 * 0.3, 0.02, (si - 1) * 0.02 - 0.02);
    const accent = shiftHex(theme.accent, hueShift2 + si * 8, 0.06, 0.02 - si * 0.01);
    const glow = shiftHex(theme.glow, hueShift2 * 0.6 + si * 6, 0.08, si === 2 ? 0.06 : 0);

    const baseSize = 0.86 + rng.next() * 0.1;
    const baseWidth = 0.9 + rng.next() * 0.16;
    const baseHeight = 0.94 + rng.next() * 0.12;
    const stageGrow = [1, 1.06, 1.1][si];
    const widthGrow = [1, 1.04, 1.08][si];
    const size = +(shape.size[si] * baseSize * stageGrow + (rarityIndex >= 2 ? 0.03 : 0)).toFixed(3);
    const width = +(shape.width[si] * baseWidth * widthGrow).toFixed(3);
    const height = +(shape.height[si] * baseHeight * (1 + si * 0.015)).toFixed(3);
    const lift = +(shape.lift[si] + (ghost && shape.lift[si] > 0 ? 0.06 : 0)).toFixed(3);

    const legsCfg = shape.legs;
    let limbs = legsCfg ? legsCfg[si] : (frame === 'centaur' ? [4, 4, 4][si] : 0);
    if (frame === 'serpent' || frame === 'leviathan' || frame === 'worm' || frame === 'floating' || frame === 'drifter' || frame === 'amoeba' || frame === 'flora' || frame === 'crystal' || frame === 'piscine' || frame === 'manta') limbs = 0;

    // Arms: frames that support arms gain a developed pair or better arm type as they evolve.
    const hasArms = ['biped', 'brute', 'colossus', 'centaur', 'raptor', 'crab'].includes(frame);
    let arms: ArmId = 'none';
    if (hasArms && armType !== 'none') arms = armType;
    if (!hasArms && (frame === 'floating' || frame === 'drifter' || frame === 'flora') && stage > 1) arms = 'tendrils';
    if (frame === 'serpent' || frame === 'leviathan') arms = stage === 3 ? 'fins' : 'none';
    if (frame === 'avian') arms = 'fins';
    if (frame === 'manta') arms = 'fins';

    // Back features grow with each stage; the species signature back feature persists.
    const backs: BackId[] = [];
    if (stage === 1) {
      if (rng.chance(0.34) && sigBack !== 'halo') backs.push(sigBack);
      if (frame === 'floating' || frame === 'drifter' || frame === 'manta' || frame === 'flora' || frame === 'crystal') {
        const coreBack: BackId = frame === 'floating' || frame === 'drifter' ? 'orbs' : frame === 'flora' ? 'blooms' : 'crystals';
        if (!backs.includes(coreBack)) backs.push(coreBack);
      }
    } else if (stage === 2) {
      backs.push(sigBack);
      if (extraBack !== sigBack) backs.push(extraBack);
      if (rng.chance(0.4)) backs.push(frame === 'leviathan' || frame === 'serpent' ? 'fins' : 'spines');
    } else {
      if (!backs.includes(sigBack)) backs.push(sigBack);
      for (const b of [extraBack, apexBack]) if (!backs.includes(b)) backs.push(b);
      if (rng.chance(0.5)) {
        const extra = APEX_BACKS[(k + 7 + si) % APEX_BACKS.length];
        if (!backs.includes(extra)) backs.push(extra);
      }
    }
    const uniqBacks: BackId[] = backs.filter((b) => b !== 'halo').slice(0, 4);

    const orn = APEX_ORNAMENT[frame];
    const halo = stage === 3 ? rng.chance(orn.halo) : false;
    const crown = stage === 3 ? rng.chance(orn.crown) : stage === 2 && rng.chance(0.16);
    const twinHead = stage >= 2 && rng.chance(stage === 3 ? orn.twin : orn.twin * 0.45);
    if (halo) uniqBacks.push('halo');

    // Head keeps its species identity, with a more elaborate apex crest on the final form.
    const head: HeadId = signatureHead;

    let eyes = 2;
    if (head === 'eyeless') eyes = 0;
    else if (head === 'manyEye') eyes = 4 + Math.min(4, si * 2 + (rarityIndex >= 2 ? 2 : 0));
    else if (head === 'skull' || head === 'lantern' || head === 'visor') eyes = 2;
    else if (frame === 'arachnid' || frame === 'insect') eyes = 4 + si * 2;
    else if (frame === 'worm' && stage === 3) eyes = 4;

    let tail: TailId = signatureTail;
    if (frame === 'avian') tail = 'plume';
    else if (frame === 'piscine' || frame === 'manta') tail = 'fin';
    else if (frame === 'worm') tail = stage === 3 ? 'spikes' : 'none';
    else if (frame === 'crab' || frame === 'arachnid') tail = stage === 3 ? 'stinger' : 'none';
    else if (frame === 'floating') tail = signatureTail === 'none' ? 'tentacle' : signatureTail;
    else if (frame === 'drifter') tail = stage >= 2 ? 'tentacle' : 'none';
    else if (frame === 'flora') tail = stage >= 2 ? 'tentacle' : 'none';
    else if (frame === 'crystal') tail = stage >= 2 ? 'crystal' : 'none';
    else if (frame === 'insect') tail = stage === 3 ? 'stinger' : 'none';
    else if (frame === 'amoeba') tail = 'tentacle';
    if (frame === 'biped' || frame === 'brute' || frame === 'colossus' || frame === 'centaur') {
      if (tail === 'fin' || tail === 'none') tail = signatureTail === 'none' ? 'whip' : signatureTail;
    }

    const anim = shape.anim[si] ?? shape.anim[1];

    return {
      frame,
      head,
      eyes,
      limbs,
      limbType: limbs > 0 ? limbType : 'stub',
      arms,
      backs: uniqBacks,
      tail,
      surface,
      halo,
      crown,
      twinHead,
      variant: (k + si * 3 + rarityIndex) % 5,
      stage,
      size,
      width,
      height,
      lift,
      primary,
      secondary,
      accent,
      glow: ghost ? mixHex(glow, '#ffffff', 0.25) : glow,
      ghost,
      anim,
      seed: (k * 7919 + si * 104729 + rarityIndex * 15485863 + race.length * 31) >>> 0,
    };
  };

  return [build(1), build(2), build(3)];
}
