export type Race = 'orc' | 'elf' | 'demon' | 'phantom' | 'dragon' | 'golem';
export type Role = 'tank' | 'melee' | 'ranged' | 'support' | 'healer' | 'summoner' | 'assassin' | 'control';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type Screen = 'home' | 'campaign' | 'arena' | 'warband' | 'collection' | 'forge' | 'settings' | 'battle';
export type Trigger = 'active' | 'battleStart' | 'onDamaged' | 'onKill' | 'onAllyDeath' | 'onDodge' | 'onLowHealth';
export type TargetKey =
  | 'target'
  | 'allEnemies'
  | 'randomEnemy'
  | 'lowestEnemy'
  | 'farthestEnemy'
  | 'backlineEnemy'
  | 'self'
  | 'lowestAlly'
  | 'lowestOtherAlly'
  | 'allAllies'
  | 'otherAllies';

export interface EffectDef {
  kind: 'damage' | 'heal' | 'buff' | 'status' | 'summon' | 'dash' | 'shield';
  target?: TargetKey;
  /** Damage multiplier of the caster's Attack. For heals, a multiplier of Attack when healPct is absent. */
  mult?: number;
  hits?: number;
  /** AoE radius in arena units. */
  radius?: number;
  /** AoE center. Defaults to the primary target. */
  center?: 'self' | 'target';
  stun?: number;
  /** Burn damage per second as a fraction of the caster's Attack. Lasts 4s. */
  burn?: number;
  /** Poison damage per second as a fraction of the caster's Attack. Lasts 6s. */
  poison?: number;
  /** Slow percentage (0.3 = 30%). Lasts 4s. */
  slow?: number;
  /** Damage amplification on the victim (0.25 = +25% damage taken). Lasts 5s. */
  curse?: number;
  /** Fraction of damage dealt returned as healing. */
  lifesteal?: number;
  /** Target takes 50% more damage when below this Health fraction. */
  execute?: number;
  /** Fraction of the target's maximum Health healed. */
  healPct?: number;
  /** Fraction of the target's maximum Health granted as a shield. */
  shieldPct?: number;
  /** Fraction of maximum Health granted as a shield (buff variant). */
  attackPct?: number;
  aspdPct?: number;
  armor?: number;
  crit?: number;
  duration?: number;
  taunt?: number;
  phase?: number;
  cleanse?: boolean;
  untargetable?: number;
  unitId?: string;
  count?: number;
  hpPct?: number;
  /** Magic damage only uses half of the target's Armor. */
  magic?: boolean;
}

export interface AbilityDef {
  name: string;
  desc: string;
  trigger?: Trigger;
  /** Cooldown in seconds. */
  cooldown?: number;
  /** Proc chance for triggered abilities. */
  chance?: number;
  /** Triggered abilities fire at most once per battle. */
  once?: boolean;
  /** For onLowHealth triggers: Health fraction at which it fires. */
  hpThreshold?: number;
  effects: EffectDef[];
}

export interface BossPhaseDef {
  /** Health fraction at which the phase begins. */
  threshold: number;
  name: string;
  text: string;
  effects: EffectDef[];
}

export interface BaseStats {
  hp: number;
  attack: number;
  /** Attacks per second. */
  attackSpeed: number;
  armor: number;
  moveSpeed: number;
  crit: number;
  range: number;
  radius: number;
}

export interface UnitVisual {
  style: string;
  scale: number;
  primary: string;
  secondary: string;
  accent: string;
  glow?: string;
}

export interface UnitDef {
  id: string;
  name: string;
  race: Race;
  role: Role;
  rarity: Rarity;
  cost: number;
  unlockLevel: number;
  lore: string;
  base: BaseStats;
  abilities: AbilityDef[];
  phases?: BossPhaseDef[];
  visual: UnitVisual;
  boss?: boolean;
  bossTitle?: string;
  hidden?: boolean;
  /** ——— 900-form roster metadata ——— */
  speciesId?: string;
  speciesNo?: number;
  stage?: 1 | 2 | 3;
  /** Form id this creature evolves into (absent on final forms). */
  evolvesTo?: string;
  /** Evolution XP needed for the next evolution. */
  evoXpNeed?: number;
  /** Evolution Motes needed for the next evolution. */
  evoCost?: number;
  anatomy?: import('./roster/anatomySpec').AnatomyDef;
}

export interface ArtifactMods {
  hpPct?: number;
  attackPct?: number;
  armorPct?: number;
  aspdPct?: number;
  crit?: number;
  lifesteal?: number;
  dodge?: number;
  thornsPct?: number;
  revivePct?: number;
  abilityPct?: number;
  damageReductionPct?: number;
  shieldPct?: number;
  burnOnHitPct?: number;
  slowOnHitPct?: number;
}

export interface ArtifactDef {
  id: string;
  name: string;
  rarity: Rarity;
  cost: number;
  desc: string;
  icon: string;
  mods: ArtifactMods;
}

export type Star = 1 | 2 | 3;

export interface UnitInstance {
  uid: string;
  unitId: string;
  star: Star;
  artifactId?: string | null;
  /** Evolution XP earned in battle; resets (minus the cost) after evolving. */
  evoXp?: number;
}

export interface TeamSnapshot {
  unitId: string;
  star: number;
  artifactId?: string | null;
  slot: number;
}

export interface CombatStats {
  maxHp: number;
  attack: number;
  attackSpeed: number;
  armor: number;
  moveSpeed: number;
  crit: number;
  range: number;
  radius: number;
  dodge: number;
  lifesteal: number;
  thorns: number;
  abilityPct: number;
  damageReduction: number;
  splashPct: number;
  critDmg: number;
  burnOnHitPct: number;
  slowOnHitPct: number;
  revivePct: number;
  startShieldPct: number;
  damagePct: number;
  burnPct: number;
}

export interface BattleMods {
  attackPct?: number;
  hpPct?: number;
  armor?: number;
  armorPct?: number;
  aspdPct?: number;
  lifesteal?: number;
  abilityPct?: number;
  dodge?: number;
  shieldPct?: number;
  damagePct?: number;
}

export interface RaceBonus extends BattleMods {
  crit?: number;
  burnPct?: number;
  splashPct?: number;
}

export interface CombatantSetup {
  uid?: string;
  unitId: string;
  star: number;
  artifactId?: string | null;
  slot: number;
}

export interface BattleSideSetup {
  name: string;
  units: CombatantSetup[];
  mods?: BattleMods;
}

export type BattleMode = 'campaign' | 'endless' | 'arena' | 'replay' | 'preview';

export interface BattleContext {
  kingdomId?: string;
  stage?: number;
  wave?: number;
  tier?: number;
  enemyModifierId?: string;
  globalModifierId?: string;
  opponentId?: string;
  enemyPower?: number;
  enemyRace?: Race;
}

export interface BattleConfig {
  mode: BattleMode;
  seed: number;
  title: string;
  subtitle?: string;
  player: BattleSideSetup;
  enemy: BattleSideSetup;
  globalMods?: BattleMods;
  playerMastery?: Partial<Record<Race, number>>;
  themeId?: string;
  context?: BattleContext;
}

export type Side = 0 | 1;

export interface BattleUnitView {
  id: string;
  side: Side;
  unitId: string;
  name: string;
  star: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  shield: number;
  alive: boolean;
  statuses: string[];
  isBoss: boolean;
}

export type BattleEvent =
  | { t: number; type: 'attackStart'; unitId: string; targetId: string; kind: 'basic' | 'ability'; abilityName?: string }
  | {
      t: number;
      type: 'hit';
      sourceId: string | null;
      targetId: string;
      amount: number;
      absorbed: number;
      crit: boolean;
      dodged: boolean;
      dot?: 'burn' | 'poison';
      magic?: boolean;
      hp: number;
      x: number;
      z: number;
    }
  | { t: number; type: 'ability'; sourceId: string; targetId: string | null; name: string; effects: EffectDef[]; x: number; z: number }
  | { t: number; type: 'heal'; sourceId: string | null; targetId: string; amount: number; x: number; z: number }
  | { t: number; type: 'shield'; sourceId: string | null; targetId: string; amount: number }
  | { t: number; type: 'status'; sourceId: string; targetId: string; status: string }
  | { t: number; type: 'death'; unitId: string; x: number; z: number }
  | { t: number; type: 'revive'; unitId: string; x: number; z: number }
  | {
      t: number;
      type: 'summon';
      unitId: string;
      summonDefId: string;
      side: Side;
      star: number;
      name: string;
      hp: number;
      maxHp: number;
      x: number;
      z: number;
    }
  | { t: number; type: 'bossPhase'; unitId: string; name: string; text: string; index: number }
  | { t: number; type: 'log'; text: string; tone?: 'info' | 'boss' | 'ability' }
  | { t: number; type: 'end'; winner: Side; reason: 'wipe' | 'timeout' };

export interface BattleOutcome {
  winner: Side;
  reason: 'wipe' | 'timeout';
  duration: number;
  playerHpPct: number;
  enemyHpPct: number;
}

export interface ShopState {
  unitOffers: string[];
  relicOffers: string[];
  locked: boolean;
  rerolls: number;
}

export interface RunState {
  mode: 'campaign' | 'endless';
  kingdomId?: string;
  stage: number;
  hearts: number;
  maxHearts: number;
  shop: ShopState;
  seed: number;
  modifierId?: string;
  startedAt: number;
}

export interface RealmDef {
  id: string;
  name: string;
  subtitle: string;
  race: Race;
  tier: number;
  bossId: string;
  lore: string;
  image: string;
  accent: string;
  accent2: string;
  stages: StageDef[];
}

export interface StageDef {
  stage: number;
  name: string;
  kind: 'skirmish' | 'elite' | 'boss';
  desc: string;
  modifierId?: string;
}

export interface BattleResultData {
  outcome: BattleOutcome;
  mode: BattleMode;
  title: string;
  rewards: { gold: number; xp: number; motes?: number };
  chest?: { gold: number; xp: number; artifactId?: string | null; opened: boolean };
  rating?: { before: number; after: number; delta: number; status: 'saving' | 'saved' | 'error'; message?: string } | null;
  lines: string[];
  nextLabel: string;
}
