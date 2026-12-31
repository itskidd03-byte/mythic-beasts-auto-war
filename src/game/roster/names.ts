import type { Race } from '../types';
import type { RNG } from '../rng';

/** Phoneme tables used to coin original creature names, one sound family per race. */
interface Phonology {
  onsets: string[];
  vowels: string[];
  codas: string[];
  /** Probability that a non-final syllable takes a coda. */
  midCoda: number;
  /** Probability that the final syllable ends with a coda (else it ends on a vowel). */
  endCoda: number;
  /** Probability of a single heavy syllable. */
  mono: number;
}

const PHON: Record<Race, Phonology> = {
  orc: {
    onsets: ['b', 'br', 'g', 'gr', 'd', 'dr', 'k', 'kr', 'm', 'n', 'r', 'th', 'v', 'z', 'sk', 'sn', 'krag', 'mog', 'rok', 'zul', 'thok', 'grom', 'ur', 'gor', 'bru', 'dru', 'har', 'tor', 'lur', 'muk', 'nok', 'gul', 'rag', 'dak', 'yar', 'khar', 'zar', 'sh', 'thr', 'gash', 'zog', 'bur', 'kru', 'drun'],
    vowels: ['a', 'o', 'u', 'aa', 'au', 'oo', 'e', 'i'],
    codas: ['k', 'g', 'r', 'm', 'sh', 'th', 'rn', 'kk', 'gh', 'ng', 'sk', 'rz', 'z', 'd', 'l'],
    midCoda: 0.4, endCoda: 0.72, mono: 0.08,
  },
  elf: {
    onsets: ['ael', 'syl', 'thal', 'lir', 'fae', 'nim', 'ori', 'ely', 'iel', 'ser', 'lyth', 'ith', 'el', 'va', 'an', 'ar', 'cy', 'my', 'tha', 'sol', 'lun', 'bri', 'eo', 'thir', 'wen', 'asi', 'il', 'cal', 'mira', 'nis', 'tae', 'yll', 'rho', 'phae', 'gal', 'aer', 'thel', 'vae', 'lor', 'sel', 'ny', 'fi', 'sae', 'tha', 'rav'],
    vowels: ['a', 'e', 'i', 'ia', 'ae', 'ea', 'o', 'io', 'ei', 'ua', 'y'],
    codas: ['l', 'n', 'r', 's', 'th', 'm', 'sh', 'll', 'nd', 'ri', 'sa'],
    midCoda: 0.3, endCoda: 0.42, mono: 0.04,
  },
  demon: {
    onsets: ['mal', 'vex', 'kaz', 'xul', 'brim', 'drav', 'mor', 'graz', 'zhar', 'thax', 'bal', 'nok', 'vur', 'skar', 'or', 'az', 'gor', 'xar', 'bel', 'phe', 'lur', 'zag', 'khar', 'ur', 'vra', 'dro', 'iz', 'maw', 'sarg', 'torv', 'ash', 'nyx', 'cor', 'skab', 'ghor', 'thur', 'zek', 'vrok', 'err', 'yn', 'zul', 'krav', 'bex', 'drez'],
    vowels: ['a', 'e', 'o', 'u', 'i', 'ae', 'au', 'oo', 'ya'],
    codas: ['th', 'x', 'gg', 'rn', 'z', 'kh', 'l', 'ck', 'sh', 'ss', 'rr', 'nn', 'd', 'k', 'st', 'g', 'm', 'ph', 'zz', 'v'],
    midCoda: 0.55, endCoda: 0.78, mono: 0.09,
  },
  phantom: {
    onsets: ['ny', 'mor', 'eph', 'um', 'thal', 'va', 'sha', 'wra', 'o', 'sae', 'lune', 'phan', 'cae', 'eth', 'syl', 'hys', 'myr', 'ith', 'aer', 'noi', 'vel', 'sere', 'lum', 'nyx', 'qua', 'vael', 'hale', 'ori', 'mur', 'ys', 'cle', 'the', 'umbr', 'pha', 'gla', 'sci', 'ves', 'lu', 'ana', 'pyr'],
    vowels: ['a', 'e', 'i', 'o', 'u', 'ae', 'ia', 'ea', 'y', 'eo', 'eu'],
    codas: ['th', 'n', 's', 'm', 'l', 'r', 'ph', 'sh', 'ss', 'w', 'ae', 'e', 'y', 'is', 'um', 'ne', 'ra'],
    midCoda: 0.3, endCoda: 0.5, mono: 0.05,
  },
  dragon: {
    onsets: ['dra', 'vor', 'py', 'zeph', 'scy', 'thal', 'ign', 'kry', 'mor', 'dax', 'rha', 'ga', 'lor', 'tyr', 'sca', 'fael', 'wy', 'bran', 'dros', 'vel', 'kar', 'ash', 'or', 'saur', 'nix', 'ar', 'ith', 'ur', 'o', 'rhos', 'kael', 'gor', 'rax', 'vael', 'thro', 'pyr', 'zor', 'skal', 'drak', 'aer', 'syl', 'vyr', 'kha', 'sar'],
    vowels: ['a', 'e', 'i', 'o', 'u', 'ae', 'io', 'au', 'y', 'ei'],
    codas: ['x', 'th', 'r', 'n', 's', 'g', 'k', 'sh', 'rr', 'zz', 'ax', 'ry', 'gon', 'sar', 'thor', 'dran', 'g', 'led', 'mir'],
    midCoda: 0.42, endCoda: 0.7, mono: 0.1,
  },
  golem: {
    onsets: ['terr', 'kor', 'fer', 'gran', 'run', 'or', 'bau', 'krys', 'ob', 'sid', 'mag', 'tal', 'var', 'thur', 'ig', 'nix', 'lum', 'bri', 'crag', 'mor', 'dur', 'gav', 'rhe', 'urn', 'ax', 'kai', 'on', 'pel', 'tas', 'vor', 'zel', 'quar', 'fer', 'ru', 'ster', 'gild', 'kaol', 'thek', 'bal', 'uhr', 'dol', 'grom', 'serr', 'tor'],
    vowels: ['a', 'e', 'i', 'o', 'u', 'aa', 'io', 'au', 'y'],
    codas: ['x', 'n', 'd', 'r', 'k', 'm', 't', 'th', 'g', 'll', 'nn', 'st', 'ck', 'z', 's', 'lm', 'rn', 'kt'],
    midCoda: 0.62, endCoda: 0.85, mono: 0.14,
  },
};

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Coin one raw name. */
export function coinName(rng: RNG, race: Race): string {
  const p = PHON[race];
  const r = rng.next();
  const count = r < p.mono ? 1 : r < p.mono + 0.62 ? 2 : 3;
  const onsets: string[] = [];
  for (let i = 0; i < count; i++) onsets.push(rng.pick(p.onsets));
  let raw = '';
  for (let i = 0; i < count; i++) {
    const final = i === count - 1;
    const next = final ? '' : onsets[i + 1];
    let coda = rng.chance(final ? p.endCoda : p.midCoda) ? rng.pick(p.codas) : '';
    // A consonant bridge keeps two syllables from melting into a vowel pile.
    if (!final && !coda && /^[aeiouy]/i.test(next)) coda = rng.pick(['r', 'l', 'n', 's', 'th', 'k', 'g', 'm', 'd']);
    raw += onsets[i] + rng.pick(p.vowels) + coda;
  }
  raw = raw.replace(/(.)\1\1+/g, '$1$1');
  raw = raw.replace(/[aeiouy]{3,}/g, (m) => m.slice(0, 2));
  raw = raw.replace(/yy+/g, 'y').replace(/ii+/g, 'i').replace(/uu+/g, 'u');
  raw = raw.replace(/[bcdfghjklmnpqrstvwxz]{3,}/g, (m) => m.slice(0, 2));
  if (raw.length > 10) raw = raw.slice(0, 10).replace(/[^aeiouy]+$/, (m) => m.slice(0, 1));
  raw = raw.replace(/[bcdfghjklmnpqrstvwxz]{3,}/g, (m) => m.slice(0, 2)).replace(/[aeiouy]{3,}/g, (m) => m.slice(0, 2));
  if (raw.length < 4) raw += rng.pick(p.codas) + rng.pick(p.vowels) + (rng.chance(0.5) ? rng.pick(p.codas) : '');
  return cap(raw);
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (Math.abs(s.length - t.length) > 3) return 99;
  const m = s.length, n = t.length;
  let prev = new Array<number>(n + 1);
  let cur = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[n];
}

/** Registry that guarantees each coined creature name is distinct and not merely a near-copy. */
export class NameRegistry {
  readonly used: string[] = [];
  private readonly set = new Set<string>();

  /** Minimum Levenshtein distance required against all existing names. */
  minDistance = 3;

  private tooClose(name: string): boolean {
    const low = name.toLowerCase();
    if (this.set.has(low)) return true;
    // Cheap pre-filter: compare only with names sharing the first letter or length ±2.
    for (const other of this.used) {
      const o = other.toLowerCase();
      if (Math.abs(o.length - low.length) > 2) continue;
      if (o[0] !== low[0] && levenshtein(low.slice(0, 4), o.slice(0, 4)) > 2) continue;
      if (levenshtein(low, o) < this.minDistance) return true;
    }
    return false;
  }

  private add(name: string): void {
    this.used.push(name);
    this.set.add(name.toLowerCase());
  }

  /** Coin a unique name for the race. Throws if the generator cannot find one (should never happen). */
  unique(rng: RNG, race: Race): string {
    for (let attempt = 0; attempt < 700; attempt++) {
      const minDistance = attempt > 420 ? 2 : 3;
      this.minDistance = minDistance;
      let name = coinName(rng, race);
      if (attempt > 250) name = coinName(rng, race) + rng.pick(PHON[race].onsets).replace(/^./, (ch) => ch.toUpperCase());
      if (attempt > 480) name = name + rng.pick(['a', 'or', 'ax', 'is', 'un', 'eth']);
      if (!this.tooClose(name)) {
        this.add(name);
        this.minDistance = 3;
        return name;
      }
    }
    throw new Error(`NameRegistry: exhausted names for race ${race}`);
  }

  /** Register an explicitly chosen name (e.g., starter or test names). */
  reserve(name: string): void {
    this.used.push(name);
    this.set.add(name.toLowerCase());
  }

  has(name: string): boolean {
    return this.set.has(name.toLowerCase());
  }
}

// ——— Ability names ———
const ABILITY_ADJ = [
  'Ravenous', 'Blistering', 'Hollow', 'Verdant', 'Gilded', 'Jagged', 'Whispering', 'Molten', 'Frostbound', 'Umbral',
  'Radiant', 'Savage', 'Serrated', 'Gnarled', 'Spectral', 'Volcanic', 'Thorned', 'Abyssal', 'Starlit', 'Brittle',
  'Grinding', 'Luminous', 'Feral', 'Withering', 'Crushing', 'Searing', 'Crystalline', 'Mossgrown', 'Dread', 'Wild',
  'Silent', 'Stinging', 'Rending', 'Scorched', 'Pale', 'Iron', 'Storm', 'Blood', 'Stone', 'Moonlit',
  'Ember', 'Runic', 'Tidal', 'Bramble', 'Glass', 'Echoing', 'Sable', 'Amber', 'Voracious', 'Fractured',
  'Grave', 'Howling', 'Twin', 'Ancient-Born', 'Coiled', 'Hollowed', 'Glacial', 'Thunder', 'Cinder', 'Bitter',
];
const ABILITY_NOUN = [
  'Onslaught', 'Bloom', 'Fang', 'Tempest', 'Verdict', 'Howl', 'Coil', 'Bulwark', 'Requiem', 'Surge',
  'Lash', 'Pulse', 'Warcry', 'Slumber', 'Ruin', 'Stride', 'Gaze', 'Lament', 'Pounce', 'Ward',
  'Barrage', 'Cleave', 'Echo', 'Pox', 'Maelstrom', 'Spite', 'Covenant', 'Thirst', 'Gambit', 'Reprisal',
  'Dominance', 'Spiral', 'Talon', 'Snare', 'Brand', 'Chorus', 'Ascension', 'Dirge', 'Wallop', 'Siphon',
  'Beacon', 'Halo', 'Reckoning', 'Sting', 'Vigil', 'Anointing', 'Fracture', 'Cascade', 'Toll', 'Rite',
  'Harvest', 'Crest', 'Tremor', 'Sermon', 'Blossom', 'Frenzy', 'Grasp', 'Edict', 'Waltz', 'Pyre',
];

/** Deals unique two-word ability names from a large shuffled combination pool. */
export class AbilityNames {
  private pool: string[] = [];
  private cursor = 0;
  private readonly used = new Set<string>();

  constructor(rng: RNG) {
    const all: string[] = [];
    for (const a of ABILITY_ADJ) for (const n of ABILITY_NOUN) all.push(`${a} ${n}`);
    this.pool = rng.shuffle(all);
  }

  next(): string {
    while (this.cursor < this.pool.length) {
      const name = this.pool[this.cursor++];
      if (!this.used.has(name)) {
        this.used.add(name);
        return name;
      }
    }
    // Fallback: numbered epithets (should not be reached with 3600 combinations).
    let i = 1;
    while (this.used.has(`Secret Art ${i}`)) i++;
    const name = `Secret Art ${i}`;
    this.used.add(name);
    return name;
  }

  get count(): number {
    return this.used.size;
  }
}
