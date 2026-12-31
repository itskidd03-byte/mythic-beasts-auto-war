import { RNG } from './rng';
import { abilityPowerMult, buildCombatStats } from './team';
import { RACE_INFO, UNIT_MAP } from './units';
import type {
  AbilityDef,
  BattleConfig,
  BattleEvent,
  BattleMods,
  BattleOutcome,
  CombatStats,
  EffectDef,
  Race,
  Side,
  TargetKey,
  UnitDef,
} from './types';

export const ENGINE_STEP = 1 / 30;
export const MAX_BATTLE_TIME = 100;
const DOT_TICK = 0.5;
const FIELD = { minX: -10.2, maxX: 10.2, minZ: -4.6, maxZ: 4.6 };
const MAX_UNITS_PER_SIDE = 11;

interface ActiveBuff {
  attackPct: number;
  aspdPct: number;
  armor: number;
  crit: number;
  remaining: number;
}

export interface EngineUnit {
  id: string;
  side: Side;
  slot: number;
  row: number;
  def: UnitDef;
  name: string;
  star: number;
  artifactId?: string | null;
  stats: CombatStats;
  hp: number;
  maxHp: number;
  shield: number;
  x: number;
  z: number;
  alive: boolean;
  isSummon: boolean;
  isBoss: boolean;
  targetId: string | null;
  retargetTimer: number;
  attackTimer: number;
  windup: number | null;
  windupTargetId: string | null;
  windupKind: 'basic' | 'ability' | null;
  windupAbility: number;
  castLock: number;
  cooldowns: number[];
  usedOnce: boolean[];
  reviveUsed: boolean;
  statuses: {
    burn?: { dps: number; remaining: number; sourceId: string };
    poison?: { dps: number; remaining: number; sourceId: string };
    stun: number;
    slow?: { pct: number; remaining: number };
    curse?: { pct: number; remaining: number };
    taunt: number;
    phase: number;
    buffs: ActiveBuff[];
  };
  rage: number;
  phantomSaved: boolean;
  bossPhaseIndex: number;
  burnAcc: number;
  poisonAcc: number;
}

interface DamageOptions {
  canCrit?: boolean;
  canDodge?: boolean;
  isAbility?: boolean;
  isDot?: boolean;
  isThorns?: boolean;
  noThorns?: boolean;
  noSplash?: boolean;
  magic?: boolean;
}

interface DamageResult {
  dodged: boolean;
  hpDamage: number;
  total: number;
}

function combineMods(...mods: (BattleMods | undefined)[]): BattleMods {
  const out: BattleMods = {};
  for (const m of mods) {
    if (!m) continue;
    for (const key of Object.keys(m) as (keyof BattleMods)[]) {
      out[key] = (out[key] ?? 0) + (m[key] ?? 0);
    }
  }
  return out;
}

function clampedSlot(slot: number): number {
  return Math.min(6, Math.max(0, Math.round(Number.isFinite(slot) ? slot : 0)));
}

function dist(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(ax - bx, az - bz);
}

export class BattleEngine {
  readonly config: BattleConfig;
  readonly rng: RNG;
  readonly units: EngineUnit[] = [];
  private readonly byId = new Map<string, EngineUnit>();
  private readonly sideMods: [BattleMods, BattleMods];
  private readonly sideRaceCounts: [Record<Race, number>, Record<Race, number>];
  private events: BattleEvent[] = [];
  private accumulator = 0;
  private nextSerial = 1;
  time = 0;
  ended = false;
  winner: Side = 0;
  endReason: 'wipe' | 'timeout' = 'wipe';

  constructor(config: BattleConfig) {
    this.config = config;
    this.rng = new RNG((config.seed || 1) >>> 0);
    this.sideMods = [combineMods(config.player.mods, config.globalMods), combineMods(config.enemy.mods, config.globalMods)];
    this.sideRaceCounts = [this.countSide(config.player.units, 0), this.countSide(config.enemy.units, 1)];

    config.player.units.forEach((setup, i) => this.spawnInitial(0, setup.unitId, setup.star, setup.artifactId, setup.slot, setup.uid ?? `p${i}`, i));
    config.enemy.units.forEach((setup, i) => this.spawnInitial(1, setup.unitId, setup.star, setup.artifactId, setup.slot, setup.uid ?? `e${i}`, i));
    this.positionInitial();

    for (const u of this.units) {
      u.shield = Math.round(u.maxHp * u.stats.startShieldPct);
    }
    // Battle-start abilities resolve in formation order, player side first.
    for (const u of [...this.units]) {
      if (!u.alive) continue;
      this.fireTriggered(u, 'battleStart', null);
    }
  }

  private countSide(units: { unitId: string }[], _side: Side): Record<Race, number> {
    const counts = { orc: 0, elf: 0, demon: 0, phantom: 0, dragon: 0, golem: 0 } as Record<Race, number>;
    for (const s of units) {
      const def = UNIT_MAP[s.unitId];
      if (def && !def.hidden) counts[def.race] += 1;
    }
    return counts;
  }

  private spawnInitial(side: Side, unitId: string, starInput: number, artifactId: string | null | undefined, slotInput: number, uid: string, _index: number): void {
    const def = UNIT_MAP[unitId];
    if (!def || def.hidden) return;
    const slot = clampedSlot(slotInput);
    let uidOut = uid;
    while (this.byId.has(uidOut)) uidOut = `${uid}_${this.nextSerial++}`;
    const star = Math.min(3, Math.max(1, Math.round(starInput || 1)));
    const mastery = side === 0 ? (this.config.playerMastery?.[def.race] ?? 0) : 0;
    const stats = buildCombatStats(def.id, star, artifactId, {
      raceCount: this.sideRaceCounts[side][def.race],
      mods: this.sideMods[side],
      masteryBonus: mastery,
    });
    const unit = this.makeUnit({
      id: uidOut,
      side,
      slot,
      row: slot < 3 ? 0 : 1,
      def,
      star,
      artifactId: artifactId ?? null,
      stats,
      isSummon: false,
    });
    this.units.push(unit);
    this.byId.set(unit.id, unit);
  }

  private makeUnit(input: {
    id: string;
    side: Side;
    slot: number;
    row: number;
    def: UnitDef;
    star: number;
    artifactId?: string | null;
    stats: CombatStats;
    isSummon: boolean;
    hpOverride?: number;
    x?: number;
    z?: number;
  }): EngineUnit {
    const cooldowns = input.def.abilities.map((a) => {
      const trigger = a.trigger ?? 'active';
      return trigger === 'active' ? (a.cooldown ?? 4) * 0.35 : 0;
    });
    return {
      id: input.id,
      side: input.side,
      slot: input.slot,
      row: input.row,
      def: input.def,
      name: input.def.name,
      star: input.star,
      artifactId: input.artifactId ?? null,
      stats: input.stats,
      hp: input.hpOverride ?? input.stats.maxHp,
      maxHp: input.stats.maxHp,
      shield: 0,
      x: input.x ?? 0,
      z: input.z ?? 0,
      alive: true,
      isSummon: input.isSummon,
      isBoss: !!input.def.boss,
      targetId: null,
      retargetTimer: 0,
      attackTimer: 0.15 + this.rng.next() * 0.3,
      windup: null,
      windupTargetId: null,
      windupKind: null,
      windupAbility: -1,
      castLock: 0,
      cooldowns,
      usedOnce: input.def.abilities.map(() => false),
      reviveUsed: false,
      statuses: { stun: 0, taunt: 0, phase: 0, buffs: [] },
      rage: 0,
      phantomSaved: false,
      bossPhaseIndex: 0,
      burnAcc: 0,
      poisonAcc: 0,
    };
  }

  private positionInitial(): void {
    for (let side = 0 as Side; side <= 1; side = (side + 1) as Side) {
      for (const row of [0, 1]) {
        const group = this.units.filter((u) => u.side === side && u.row === row && !u.isSummon).sort((a, b) => a.slot - b.slot);
        const xBase = side === 0 ? (row === 0 ? -3.0 : -6.6) : row === 0 ? 3.0 : 6.6;
        const n = group.length;
        const spacing = n <= 1 ? 0 : Math.min(2.15, 5.0 / (n - 1));
        group.forEach((u, i) => {
          u.x = xBase;
          u.z = (i - (n - 1) / 2) * spacing;
        });
      }
    }
  }

  getUnit(id: string | null | undefined): EngineUnit | undefined {
    return id ? this.byId.get(id) : undefined;
  }

  drainEvents(): BattleEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  private emit(event: BattleEvent): void {
    this.events.push(event);
  }

  private log(text: string, tone: 'info' | 'boss' | 'ability' = 'info'): void {
    this.emit({ t: this.time, type: 'log', text, tone });
  }

  /** Advance real time, stepping the deterministic 30 Hz simulation. */
  advance(realDt: number): void {
    if (this.ended) return;
    this.accumulator += Math.min(0.25, Math.max(0, realDt));
    let guard = 0;
    while (this.accumulator >= ENGINE_STEP && !this.ended && guard < 240) {
      this.step(ENGINE_STEP);
      this.accumulator -= ENGINE_STEP;
      guard += 1;
    }
    if (guard >= 240) this.accumulator = 0;
  }

  /** Run until the battle ends (used by tests, previews, and fast simulations). */
  runToEnd(maxSteps = 4000): BattleOutcome {
    let steps = 0;
    while (!this.ended && steps < maxSteps) {
      this.step(ENGINE_STEP);
      steps += 1;
    }
    if (!this.ended) this.finish(this.hpPct(0) >= this.hpPct(1) ? 0 : 1, 'timeout');
    return this.outcome();
  }

  outcome(): BattleOutcome {
    return {
      winner: this.winner,
      reason: this.endReason,
      duration: Math.round(this.time * 10) / 10,
      playerHpPct: Math.round(this.hpPct(0) * 1000) / 10,
      enemyHpPct: Math.round(this.hpPct(1) * 1000) / 10,
    };
  }

  private hpPct(side: Side): number {
    let hp = 0;
    let max = 0;
    for (const u of this.units) {
      if (u.side !== side) continue;
      hp += u.alive ? Math.max(0, u.hp) : 0;
      max += u.maxHp;
    }
    return max > 0 ? hp / max : 0;
  }

  private step(dt: number): void {
    if (this.ended) return;
    this.time += dt;
    const snapshot = [...this.units];

    for (const u of snapshot) {
      if (!u.alive) continue;
      for (let i = 0; i < u.cooldowns.length; i++) u.cooldowns[i] = Math.max(0, u.cooldowns[i] - dt);
      u.attackTimer = Math.max(0, u.attackTimer - dt);
      u.castLock = Math.max(0, u.castLock - dt);
      u.retargetTimer -= dt;
      if (u.statuses.taunt > 0) u.statuses.taunt = Math.max(0, u.statuses.taunt - dt);
      if (u.statuses.phase > 0) u.statuses.phase = Math.max(0, u.statuses.phase - dt);
      if (u.statuses.slow) {
        u.statuses.slow.remaining -= dt;
        if (u.statuses.slow.remaining <= 0) u.statuses.slow = undefined;
      }
      if (u.statuses.curse) {
        u.statuses.curse.remaining -= dt;
        if (u.statuses.curse.remaining <= 0) u.statuses.curse = undefined;
      }
      if (u.statuses.buffs.length) {
        for (const b of u.statuses.buffs) b.remaining -= dt;
        u.statuses.buffs = u.statuses.buffs.filter((b) => b.remaining > 0);
      }
      if (u.statuses.stun > 0) u.statuses.stun = Math.max(0, u.statuses.stun - dt);

      if (u.statuses.burn && u.alive) {
        const burn = u.statuses.burn;
        burn.remaining -= dt;
        u.burnAcc += dt;
        if (u.burnAcc >= DOT_TICK - 1e-9) {
          u.burnAcc -= DOT_TICK;
          this.tickDot(u, 'burn', burn.dps, burn.sourceId);
          if (this.ended) return;
        }
        if (burn.remaining <= 0) u.statuses.burn = undefined;
      }
      if (u.alive && u.statuses.poison) {
        const poison = u.statuses.poison;
        poison.remaining -= dt;
        u.poisonAcc += dt;
        if (u.poisonAcc >= DOT_TICK - 1e-9) {
          u.poisonAcc -= DOT_TICK;
          this.tickDot(u, 'poison', poison.dps, poison.sourceId);
          if (this.ended) return;
        }
        if (poison.remaining <= 0) u.statuses.poison = undefined;
      }
    }

    if (this.checkEnd()) return;

    for (const u of snapshot) {
      if (this.ended) return;
      if (!u.alive) continue;
      if (u.windup !== null) {
        if (u.statuses.stun <= 0 && u.castLock <= 0) {
          u.windup -= dt;
          if (u.windup <= 0) {
            this.resolveWindup(u);
            if (this.ended) return;
          }
        }
        continue;
      }
    }

    const actors = [...this.units];
    for (const u of actors) {
      if (this.ended) return;
      if (!u.alive || u.windup !== null || u.castLock > 0 || u.statuses.stun > 0) continue;

      let target = this.validTarget(u);
      if (!target) {
        target = this.selectTarget(u);
        u.targetId = target?.id ?? null;
        u.retargetTimer = 0.45 + this.rng.next() * 0.25;
      }
      if (!target) continue;

      const d = dist(u.x, u.z, target.x, target.z);
      const desired = this.desiredRange(u, target);
      const inRange = d <= desired + 0.3;

      if (u.attackTimer <= 0 && inRange) {
        const abilityIdx = this.readyActiveAbility(u);
        if (abilityIdx >= 0) this.startWindup(u, target, 'ability', abilityIdx);
        else this.startWindup(u, target, 'basic', -1);
      } else if (!inRange) {
        this.moveToward(u, target, dt, desired);
      } else if (d < desired * 0.5 && u.stats.range > 2.4) {
        this.moveAway(u, target, dt);
      }
    }
    if (this.ended) return;

    this.separate();
    if (this.checkEnd()) return;

    if (this.time >= MAX_BATTLE_TIME) {
      const p = this.hpPct(0);
      const e = this.hpPct(1);
      this.finish(p > e ? 0 : 1, 'timeout');
    }
  }

  private desiredRange(unit: EngineUnit, target: EngineUnit): number {
    if (unit.stats.range > 2.4) return unit.stats.range * 0.88;
    return unit.stats.radius + target.stats.radius + 0.38;
  }

  private speedMult(unit: EngineUnit): number {
    return unit.statuses.slow ? 1 - unit.statuses.slow.pct : 1;
  }

  private moveToward(unit: EngineUnit, target: EngineUnit, dt: number, desired: number): void {
    const dx = target.x - unit.x;
    const dz = target.z - unit.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-4) return;
    const maxStep = unit.stats.moveSpeed * 0.92 * this.speedMult(unit) * dt;
    const stepLen = Math.min(Math.max(0, d - desired * 0.86), maxStep);
    unit.x = Math.min(FIELD.maxX, Math.max(FIELD.minX, unit.x + (dx / d) * stepLen));
    unit.z = Math.min(FIELD.maxZ, Math.max(FIELD.minZ, unit.z + (dz / d) * stepLen));
  }

  private moveAway(unit: EngineUnit, target: EngineUnit, dt: number): void {
    const dx = unit.x - target.x;
    const dz = unit.z - target.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-4) return;
    const maxStep = unit.stats.moveSpeed * 0.82 * this.speedMult(unit) * dt;
    unit.x = Math.min(FIELD.maxX, Math.max(FIELD.minX, unit.x + (dx / d) * maxStep));
    unit.z = Math.min(FIELD.maxZ, Math.max(FIELD.minZ, unit.z + (dz / d) * maxStep));
  }

  private separate(): void {
    const alive = this.units.filter((u) => u.alive);
    for (let i = 0; i < alive.length; i++) {
      for (let j = i + 1; j < alive.length; j++) {
        const a = alive[i];
        const b = alive[j];
        let dx = b.x - a.x;
        let dz = b.z - a.z;
        let d = Math.hypot(dx, dz);
        const minDist = (a.stats.radius + b.stats.radius) * 0.86;
        if (d >= minDist) continue;
        if (d < 1e-4) {
          dx = (i + j) % 2 === 0 ? 0.02 : -0.02;
          dz = 0.02;
          d = Math.hypot(dx, dz);
        }
        const push = (minDist - d) * 0.5;
        const nx = dx / d;
        const nz = dz / d;
        a.x = Math.min(FIELD.maxX, Math.max(FIELD.minX, a.x - nx * push));
        a.z = Math.min(FIELD.maxZ, Math.max(FIELD.minZ, a.z - nz * push));
        b.x = Math.min(FIELD.maxX, Math.max(FIELD.minX, b.x + nx * push));
        b.z = Math.min(FIELD.maxZ, Math.max(FIELD.minZ, b.z + nz * push));
      }
    }
  }

  private validTarget(unit: EngineUnit): EngineUnit | undefined {
    const t = unit.targetId ? this.byId.get(unit.targetId) : undefined;
    if (t && t.alive && t.statuses.phase <= 0) return t;
    return undefined;
  }

  private canBeTargeted(u: EngineUnit): boolean {
    return u.alive && u.statuses.phase <= 0;
  }

  private selectTarget(unit: EngineUnit): EngineUnit | undefined {
    const enemies = this.units.filter((u) => u.side !== unit.side && this.canBeTargeted(u));
    if (!enemies.length) return undefined;
    const isAssassin = unit.def.role === 'assassin';
    if (!isAssassin) {
      const taunters = enemies.filter((e) => e.statuses.taunt > 0);
      if (taunters.length) return this.closestTo(unit, taunters);
    } else {
      const back = enemies.filter((e) => e.row === 1);
      if (back.length) {
        return [...back].sort((a, b) => a.hp - b.hp || a.maxHp - b.maxHp || a.id.localeCompare(b.id))[0];
      }
    }
    return this.closestTo(unit, enemies);
  }

  private closestTo(unit: EngineUnit, pool: EngineUnit[]): EngineUnit {
    let best = pool[0];
    let bestDist = Infinity;
    for (const e of pool) {
      const d = dist(unit.x, unit.z, e.x, e.z) + (e.hp / e.maxHp) * 0.15;
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  private readyActiveAbility(unit: EngineUnit): number {
    for (let i = 0; i < unit.def.abilities.length; i++) {
      const a = unit.def.abilities[i];
      const trigger = a.trigger ?? 'active';
      if (trigger === 'active' && unit.cooldowns[i] <= 0) return i;
    }
    return -1;
  }

  private startWindup(unit: EngineUnit, target: EngineUnit, kind: 'basic' | 'ability', abilityIdx: number): void {
    unit.windupKind = kind;
    unit.windupTargetId = target.id;
    unit.windupAbility = abilityIdx;
    unit.windup = kind === 'ability' ? 0.32 : 0.16;
    const ability = kind === 'ability' ? unit.def.abilities[abilityIdx] : undefined;
    this.emit({
      t: this.time,
      type: 'attackStart',
      unitId: unit.id,
      targetId: target.id,
      kind,
      abilityName: ability?.name,
    });
    if (kind === 'ability' && abilityIdx >= 0) {
      unit.cooldowns[abilityIdx] = unit.def.abilities[abilityIdx].cooldown ?? 4;
    }
  }

  private resolveWindup(unit: EngineUnit): void {
    const kind = unit.windupKind;
    const targetId = unit.windupTargetId;
    const abilityIdx = unit.windupAbility;
    unit.windup = null;
    unit.windupKind = null;
    unit.windupTargetId = null;
    unit.windupAbility = -1;
    if (!unit.alive || this.ended || !kind) return;

    if (kind === 'ability') {
      let target = this.byId.get(targetId ?? '');
      if (!target || !this.canBeTargeted(target)) target = this.selectTarget(unit);
      unit.targetId = target?.id ?? unit.targetId;
      unit.attackTimer = 1 / this.effectiveAspd(unit) + 0.3;
      this.executeAbility(unit, abilityIdx, target?.id ?? null);
      if (this.ended) return;
      return;
    }

    let target = this.validTarget(unit);
    if (!target) target = this.selectTarget(unit);
    if (!target) {
      unit.attackTimer = 0.2;
      return;
    }
    unit.targetId = target.id;
    this.resolveBasicAttack(unit, target);
    if (!unit.alive) return;
    unit.attackTimer = 1 / this.effectiveAspd(unit);
    void targetId;
  }

  private resolveBasicAttack(source: EngineUnit, target: EngineUnit): void {
    const hitX = target.x;
    const hitZ = target.z;
    const raw = this.effectiveAttack(source);
    const res = this.dealDamage(source, target, raw, { canCrit: true, canDodge: true, isAbility: false });
    if (res.dodged) return;

    if (res.hpDamage > 0 && source.alive && source.stats.lifesteal > 0) {
      this.healUnit(source, res.hpDamage * source.stats.lifesteal, source, false);
    }

    const burnFactor = (source.def.race === 'demon' ? 0.06 : 0) + source.stats.burnOnHitPct;
    if (burnFactor > 0 && target.alive) {
      const dps = raw * burnFactor * (1 + source.stats.burnPct);
      this.applyBurn(source, target, dps, 3, false);
    }
    if (source.stats.slowOnHitPct > 0 && target.alive) {
      this.applySlow(target, source.stats.slowOnHitPct, 3, false);
    }

    if (source.stats.splashPct > 0 && !this.ended) {
      const splashRaw = raw * source.stats.splashPct;
      const nearby = this.units.filter(
        (u) =>
          u.side !== source.side &&
          u.id !== target.id &&
          this.canBeTargeted(u) &&
          dist(hitX, hitZ, u.x, u.z) <= 2.35 + u.stats.radius,
      );
      for (const e of nearby) {
        if (this.ended) break;
        this.dealDamage(source, e, splashRaw, { canCrit: false, canDodge: true, isAbility: false, noThorns: true, noSplash: true });
      }
    }
  }

  private effectiveAttack(unit: EngineUnit): number {
    let buff = 0;
    for (const b of unit.statuses.buffs) buff += b.attackPct;
    return unit.stats.attack * (1 + buff) * (1 + 0.06 * unit.rage);
  }

  private effectiveAspd(unit: EngineUnit): number {
    let buff = 0;
    for (const b of unit.statuses.buffs) buff += b.aspdPct;
    return Math.max(0.15, unit.stats.attackSpeed * (1 + buff) * this.speedMult(unit));
  }

  private effectiveArmor(unit: EngineUnit): number {
    let armor = unit.stats.armor;
    for (const b of unit.statuses.buffs) armor += b.armor;
    return Math.max(0, armor);
  }

  private effectiveCrit(unit: EngineUnit): number {
    let crit = unit.stats.crit;
    for (const b of unit.statuses.buffs) crit += b.crit;
    return Math.min(0.85, crit);
  }

  private abilityScale(unit: EngineUnit): number {
    return abilityPowerMult(unit.star) * (1 + unit.stats.abilityPct);
  }

  private dealDamage(source: EngineUnit | undefined, target: EngineUnit, raw: number, opts: DamageOptions & { dotType?: 'burn' | 'poison' } = {}): DamageResult {
    if (!target.alive || this.ended) return { dodged: false, hpDamage: 0, total: 0 };
    if (!opts.isDot && target.statuses.phase > 0) return { dodged: false, hpDamage: 0, total: 0 };

    if (opts.canDodge && !opts.isDot && target.stats.dodge > 0 && this.rng.chance(Math.min(0.6, target.stats.dodge))) {
      this.emit({ t: this.time, type: 'hit', sourceId: source?.id ?? null, targetId: target.id, amount: 0, absorbed: 0, crit: false, dodged: true, hp: target.hp, x: target.x, z: target.z });
      this.fireTriggered(target, 'onDodge', source?.id ?? null);
      return { dodged: true, hpDamage: 0, total: 0 };
    }

    let dmg = raw;
    let crit = false;
    if (source) {
      if (opts.canCrit && !opts.isDot) {
        const chance = this.effectiveCrit(source);
        if (chance > 0 && this.rng.chance(chance)) {
          dmg *= source.stats.critDmg;
          crit = true;
        }
      }
      dmg *= 1 + source.stats.damagePct;
      if (RACE_INFO[source.def.race].beats === target.def.race) dmg *= 1.12;
    }
    if (target.statuses.curse) dmg *= 1 + target.statuses.curse.pct;
    if (!opts.isDot) {
      let armor = this.effectiveArmor(target);
      if (opts.magic) armor *= 0.5;
      if (armor > 0) dmg *= 100 / (100 + armor);
    }
    dmg *= 1 - target.stats.damageReduction;
    if (!(dmg > 0)) dmg = 0.5;

    const total = dmg;
    let absorbed = 0;
    if (target.shield > 0) {
      absorbed = Math.min(target.shield, total);
      target.shield -= absorbed;
    }
    const hpPart = Math.max(0, total - absorbed);
    const hpDamage = Math.min(target.hp, hpPart);
    target.hp = Math.max(0, target.hp - hpPart);
    this.emit({
      t: this.time,
      type: 'hit',
      sourceId: source?.id ?? null,
      targetId: target.id,
      amount: Math.round(total),
      absorbed: Math.round(absorbed),
      crit,
      dodged: false,
      dot: opts.dotType,
      magic: opts.magic,
      hp: target.hp,
      x: target.x,
      z: target.z,
    });

    if (hpDamage > 0 && target.alive && target.hp > 0) {
      if (!opts.isDot) {
        if (target.def.race === 'orc' && target.rage < 8) target.rage = Math.min(8, target.rage + 1);
        this.fireTriggered(target, 'onDamaged', source?.id ?? null);
        if (this.ended) return { dodged: false, hpDamage, total };
      }
      this.checkLowHealth(target);
      if (this.ended) return { dodged: false, hpDamage, total };
      this.checkBossPhases(target);
      if (this.ended) return { dodged: false, hpDamage, total };
    }

    if (target.alive && target.hp <= 0) {
      this.killUnit(target, source);
    } else if (
      target.alive &&
      hpDamage > 0 &&
      !opts.isDot &&
      !opts.noThorns &&
      !opts.isThorns &&
      target.stats.thorns > 0 &&
      source &&
      source.alive &&
      source.side !== target.side
    ) {
      this.dealDamage(target, source, hpDamage * target.stats.thorns, {
        canCrit: false,
        canDodge: false,
        noThorns: true,
        noSplash: true,
        isThorns: true,
        isAbility: false,
      });
    }
    return { dodged: false, hpDamage, total };
  }

  private tickDot(unit: EngineUnit, type: 'burn' | 'poison', dps: number, sourceId: string): void {
    if (!unit.alive || this.ended) return;
    const source = this.byId.get(sourceId);
    this.dealDamage(source, unit, dps * DOT_TICK, { isDot: true, dotType: type });
  }

  private fireTriggered(unit: EngineUnit, trigger: 'onDamaged' | 'onKill' | 'onAllyDeath' | 'onDodge' | 'onLowHealth' | 'battleStart', primaryId: string | null): void {
    if (!unit.alive || this.ended) return;
    for (let i = 0; i < unit.def.abilities.length; i++) {
      const ability = unit.def.abilities[i];
      const t = ability.trigger ?? 'active';
      if (t !== trigger) continue;
      if (unit.usedOnce[i] || unit.cooldowns[i] > 0) continue;
      if (trigger === 'onLowHealth' && unit.hp / unit.maxHp > (ability.hpThreshold ?? 0.4)) continue;
      if (ability.chance !== undefined && ability.chance < 1 && !this.rng.chance(ability.chance)) continue;
      if (ability.once) unit.usedOnce[i] = true;
      if (ability.cooldown) unit.cooldowns[i] = ability.cooldown;
      this.executeAbility(unit, i, primaryId);
      if (this.ended) return;
    }
  }

  private checkLowHealth(unit: EngineUnit): void {
    if (unit.alive && unit.hp > 0) this.fireTriggered(unit, 'onLowHealth', unit.targetId);
  }

  private checkBossPhases(unit: EngineUnit): void {
    if (!unit.isBoss || !unit.def.phases || !unit.alive || this.ended) return;
    const phases = unit.def.phases;
    while (!this.ended && unit.alive && unit.bossPhaseIndex < phases.length && unit.hp / unit.maxHp <= phases[unit.bossPhaseIndex].threshold) {
      const phase = phases[unit.bossPhaseIndex];
      const idx = unit.bossPhaseIndex;
      unit.bossPhaseIndex += 1;
      this.emit({ t: this.time, type: 'bossPhase', unitId: unit.id, name: phase.name, text: phase.text, index: idx });
      this.log(`${unit.name}: ${phase.name}!`, 'boss');
      this.emit({ t: this.time, type: 'ability', sourceId: unit.id, targetId: unit.targetId, name: phase.name, effects: phase.effects, x: unit.x, z: unit.z });
      const primary = this.validTarget(unit) ?? this.selectTarget(unit);
      this.executeEffects(unit, phase.effects, primary?.id ?? null);
    }
  }

  private killUnit(unit: EngineUnit, killer: EngineUnit | undefined): void {
    if (!unit.alive || this.ended) return;
    if (!unit.reviveUsed && unit.stats.revivePct > 0) {
      unit.reviveUsed = true;
      unit.hp = Math.max(1, Math.round(unit.maxHp * unit.stats.revivePct));
      unit.shield = 0;
      unit.statuses.burn = undefined;
      unit.statuses.poison = undefined;
      unit.statuses.slow = undefined;
      unit.statuses.curse = undefined;
      unit.statuses.stun = 0;
      unit.windup = null;
      unit.windupKind = null;
      unit.windupTargetId = null;
      this.emit({ t: this.time, type: 'revive', unitId: unit.id, x: unit.x, z: unit.z });
      this.log(`${unit.name} rises again!`, 'ability');
      return;
    }
    unit.alive = false;
    unit.hp = 0;
    unit.shield = 0;
    unit.targetId = null;
    unit.windup = null;
    unit.windupKind = null;
    unit.windupTargetId = null;
    unit.statuses = { stun: 0, taunt: 0, phase: 0, buffs: [] };
    this.emit({ t: this.time, type: 'death', unitId: unit.id, x: unit.x, z: unit.z });
    this.log(`${unit.name} falls.`);
    if (this.checkEnd()) return;

    if (killer && killer.alive) {
      this.fireTriggered(killer, 'onKill', killer.targetId);
      if (this.ended) return;
    }
    for (const ally of [...this.units]) {
      if (this.ended) return;
      if (!ally.alive || ally.side !== unit.side || ally.id === unit.id) continue;
      if (ally.def.race === 'orc') ally.rage = Math.min(10, ally.rage + 2);
      this.fireTriggered(ally, 'onAllyDeath', ally.targetId);
    }
  }

  private spawnSummon(caster: EngineUnit, defId: string, hpPct: number, attackPct: number): void {
    const def = UNIT_MAP[defId];
    if (!def || this.ended) return;
    const living = this.units.filter((u) => u.side === caster.side && u.alive).length;
    if (living >= MAX_UNITS_PER_SIDE) return;
    const star = Math.min(3, Math.max(1, caster.star));
    const stats = buildCombatStats(def.id, star, null, {
      raceCount: this.sideRaceCounts[caster.side][def.race],
      mods: this.sideMods[caster.side],
      summon: { hpPct, attackPct },
    });
    const angle = this.rng.next() * Math.PI * 2;
    const off = 0.85 + this.rng.next() * 0.75;
    const dir = caster.side === 0 ? -1 : 1;
    const x = Math.min(FIELD.maxX, Math.max(FIELD.minX, caster.x + Math.cos(angle) * off + dir * 0.35));
    const z = Math.min(FIELD.maxZ, Math.max(FIELD.minZ, caster.z + Math.sin(angle) * off));
    const id = `summon_${this.nextSerial++}`;
    const unit = this.makeUnit({ id, side: caster.side, slot: caster.slot, row: caster.row, def, star, stats, isSummon: true, hpOverride: stats.maxHp, x, z });
    unit.shield = Math.round(unit.maxHp * unit.stats.startShieldPct);
    unit.attackTimer = 0.5 + this.rng.next() * 0.25;
    this.units.push(unit);
    this.byId.set(id, unit);
    this.emit({ t: this.time, type: 'summon', unitId: id, summonDefId: def.id, side: caster.side, star, name: def.name, hp: unit.hp, maxHp: unit.maxHp, x, z });
  }

  private healUnit(target: EngineUnit, amount: number, source: EngineUnit | undefined, emitEvent = true): void {
    if (!target.alive || amount <= 0 || this.ended) return;
    const actual = Math.min(target.maxHp - target.hp, Math.round(amount));
    if (actual <= 0) return;
    target.hp += actual;
    if (emitEvent) this.emit({ t: this.time, type: 'heal', sourceId: source?.id ?? null, targetId: target.id, amount: actual, x: target.x, z: target.z });
  }

  private addShield(target: EngineUnit, amount: number, source: EngineUnit | undefined): void {
    if (!target.alive || amount <= 0 || this.ended) return;
    const rounded = Math.round(amount);
    if (rounded <= 0) return;
    target.shield += rounded;
    this.emit({ t: this.time, type: 'shield', sourceId: source?.id ?? null, targetId: target.id, amount: rounded });
  }

  private applyBurn(source: EngineUnit, target: EngineUnit, dps: number, duration: number, emitStatus: boolean): void {
    if (!target.alive || dps <= 0) return;
    const cur = target.statuses.burn;
    if (!cur || dps > cur.dps) {
      target.statuses.burn = { dps, remaining: duration, sourceId: source.id };
    } else {
      cur.remaining = Math.max(cur.remaining, duration);
    }
    if (emitStatus) this.emit({ t: this.time, type: 'status', sourceId: source.id, targetId: target.id, status: 'burn' });
  }

  private applyPoison(source: EngineUnit, target: EngineUnit, dps: number, duration: number, emitStatus: boolean): void {
    if (!target.alive || dps <= 0) return;
    const cur = target.statuses.poison;
    if (!cur || dps > cur.dps) {
      target.statuses.poison = { dps, remaining: duration, sourceId: source.id };
    } else {
      cur.remaining = Math.max(cur.remaining, duration);
    }
    if (emitStatus) this.emit({ t: this.time, type: 'status', sourceId: source.id, targetId: target.id, status: 'poison' });
  }

  private applyStun(target: EngineUnit, duration: number): void {
    if (!target.alive || duration <= 0) return;
    const adjusted = duration * (target.isBoss ? 0.5 : 1);
    target.statuses.stun = Math.max(target.statuses.stun, adjusted);
  }

  private applySlow(target: EngineUnit, pct: number, duration: number, emitStatus = true): void {
    if (!target.alive || pct <= 0) return;
    const cur = target.statuses.slow;
    target.statuses.slow = { pct: Math.max(pct, cur?.pct ?? 0), remaining: Math.max(duration, cur?.remaining ?? 0) };
    if (emitStatus) this.emit({ t: this.time, type: 'status', sourceId: '', targetId: target.id, status: 'slow' });
  }

  private applyCurse(target: EngineUnit, pct: number, duration: number, emitStatus = true): void {
    if (!target.alive || pct <= 0) return;
    const cur = target.statuses.curse;
    target.statuses.curse = { pct: Math.max(pct, cur?.pct ?? 0), remaining: Math.max(duration, cur?.remaining ?? 0) };
    if (emitStatus) this.emit({ t: this.time, type: 'status', sourceId: '', targetId: target.id, status: 'curse' });
  }

  private applyTaunt(target: EngineUnit, duration: number): void {
    if (!target.alive || duration <= 0) return;
    target.statuses.taunt = Math.max(target.statuses.taunt, duration);
  }

  private applyPhase(target: EngineUnit, duration: number): void {
    if (!target.alive || duration <= 0) return;
    target.statuses.phase = Math.max(target.statuses.phase, duration);
  }

  private cleanse(target: EngineUnit): void {
    target.statuses.burn = undefined;
    target.statuses.poison = undefined;
    target.statuses.slow = undefined;
    target.statuses.curse = undefined;
    target.statuses.stun = 0;
  }

  private checkEnd(): boolean {
    if (this.ended) return true;
    let p = false;
    let e = false;
    for (const u of this.units) {
      if (!u.alive) continue;
      if (u.side === 0) p = true;
      else e = true;
    }
    if (p && e) return false;
    this.finish(p && !e ? 0 : 1, 'wipe');
    return true;
  }

  private finish(winner: Side, reason: 'wipe' | 'timeout'): void {
    if (this.ended) return;
    this.ended = true;
    this.winner = winner;
    this.endReason = reason;
    if (reason === 'timeout') this.log('Time runs out. The warband with more remaining Health claims the field.');
    this.log(winner === 0 ? 'Victory! The enemy warband is broken.' : 'Defeat. Your warband can fight again.');
    this.emit({ t: this.time, type: 'end', winner, reason });
  }

  private executeAbility(caster: EngineUnit, index: number, primaryId: string | null): void {
    if (!caster.alive || this.ended) return;
    const ability: AbilityDef | undefined = caster.def.abilities[index];
    if (!ability) return;
    this.emit({
      t: this.time,
      type: 'ability',
      sourceId: caster.id,
      targetId: primaryId,
      name: ability.name,
      effects: ability.effects,
      x: caster.x,
      z: caster.z,
    });
    const result = this.executeEffects(caster, ability.effects, primaryId);
    if (result && caster.alive && !this.ended) {
      const t = this.byId.get(result);
      if (t && t.alive && t.side !== caster.side) {
        caster.targetId = result;
        caster.retargetTimer = 0.4;
      }
    }
  }

  private executeEffects(caster: EngineUnit, effects: EffectDef[], primaryId: string | null): string | null {
    let current = primaryId;
    for (const effect of effects) {
      if (!caster.alive || this.ended) break;
      if (effect.kind === 'dash') {
        const chosen = this.pickByKey(caster, effect.target ?? 'backlineEnemy', current, true, effect);
        const target = chosen[0];
        if (!target) continue;
        const dir = caster.side === 0 ? -1 : 1;
        const nx = Math.min(FIELD.maxX, Math.max(FIELD.minX, target.x + dir * (caster.stats.radius + target.stats.radius + 0.22)));
        const nz = Math.min(FIELD.maxZ, Math.max(FIELD.minZ, target.z + (this.rng.next() - 0.5) * 0.5));
        caster.x = nx;
        caster.z = nz;
        caster.targetId = target.id;
        current = target.id;
        caster.retargetTimer = 0.45;
        if (effect.untargetable && effect.untargetable > 0) {
          this.applyPhase(caster, effect.untargetable);
        }
        continue;
      }
      this.applyEffect(caster, effect, current);
    }
    return current;
  }

  private applyEffect(caster: EngineUnit, e: EffectDef, primaryId: string | null): void {
    if (this.ended) return;
    switch (e.kind) {
      case 'damage': {
        if (!caster.alive) return;
        const targets = this.pickByKey(caster, e.target ?? 'target', primaryId, true, e);
        if (!targets.length) return;
        const scale = this.abilityScale(caster);
        const hits = Math.max(1, e.hits ?? 1);
        let totalDealt = 0;
        for (let hit = 0; hit < hits; hit++) {
          for (const target of targets) {
            if (this.ended || !target.alive || target.statuses.phase > 0) continue;
            const baseRaw = this.effectiveAttack(caster) * (e.mult ?? 1) * scale;
            const raw = e.execute && target.hp / target.maxHp <= e.execute ? baseRaw * 1.5 : baseRaw;
            const res = this.dealDamage(caster, target, raw, { canCrit: true, canDodge: true, isAbility: true, magic: e.magic });
            if (res.dodged) continue;
            totalDealt += res.hpDamage;
            if (target.alive) {
              if (e.stun) this.applyStun(target, e.stun);
              if (e.burn) {
                const dps = this.effectiveAttack(caster) * e.burn * scale * (1 + caster.stats.burnPct);
                this.applyBurn(caster, target, dps, 4, false);
              }
              if (e.poison) {
                const dps = this.effectiveAttack(caster) * e.poison * scale;
                this.applyPoison(caster, target, dps, 6, false);
              }
              if (e.slow) this.applySlow(target, e.slow, 4, false);
              if (e.curse) this.applyCurse(target, e.curse, 5, false);
            }
            if (this.ended) break;
          }
          if (this.ended) break;
        }
        if (e.lifesteal && totalDealt > 0 && caster.alive && !this.ended) {
          this.healUnit(caster, totalDealt * e.lifesteal, caster, false);
        }
        return;
      }
      case 'heal': {
        const targets = this.pickByKey(caster, e.target ?? 'lowestAlly', primaryId, false);
        const scale = this.abilityScale(caster);
        for (const target of targets) {
          if (!target.alive) continue;
          let amount = 0;
          if (e.healPct) amount += target.maxHp * e.healPct * scale;
          if (e.mult) amount += this.effectiveAttack(caster) * e.mult * scale;
          if (!e.healPct && !e.mult) amount += this.effectiveAttack(caster) * scale;
          this.healUnit(target, amount, caster, true);
          if (e.cleanse) this.cleanse(target);
        }
        return;
      }
      case 'buff': {
        const targets = this.pickByKey(caster, e.target ?? 'allAllies', primaryId, false);
        const scale = this.abilityScale(caster);
        const duration = e.duration ?? 5;
        for (const target of targets) {
          if (!target.alive) continue;
          if (e.shieldPct) this.addShield(target, target.maxHp * e.shieldPct * scale, caster);
          const attackPct = (e.attackPct ?? 0) * scale;
          const aspdPct = (e.aspdPct ?? 0) * scale;
          const armor = (e.armor ?? 0) * scale;
          const crit = (e.crit ?? 0) * scale;
          if (attackPct !== 0 || aspdPct !== 0 || armor !== 0 || crit !== 0) {
            target.statuses.buffs.push({ attackPct, aspdPct, armor, crit, remaining: duration });
          }
        }
        this.emit({ t: this.time, type: 'status', sourceId: caster.id, targetId: targets[0]?.id ?? caster.id, status: 'buff' });
        return;
      }
      case 'shield': {
        const targets = this.pickByKey(caster, e.target ?? 'self', primaryId, false);
        const scale = this.abilityScale(caster);
        for (const target of targets) {
          if (target.alive && e.shieldPct) this.addShield(target, target.maxHp * e.shieldPct * scale, caster);
        }
        return;
      }
      case 'status': {
        const key: TargetKey = e.target ?? 'target';
        const offensive = ['target', 'allEnemies', 'randomEnemy', 'lowestEnemy', 'farthestEnemy', 'backlineEnemy'].includes(key);
        const targets = this.pickByKey(caster, key, primaryId, offensive, e);
        const scale = this.abilityScale(caster);
        for (const target of targets) {
          if (this.ended) break;
          if (!target.alive) continue;
          let firstStatus = '';
          if (e.cleanse) {
            this.cleanse(target);
            firstStatus = 'cleanse';
          }
          if (e.stun) {
            this.applyStun(target, e.stun);
            if (!firstStatus) firstStatus = 'stun';
          }
          if (e.burn) {
            const dps = this.effectiveAttack(caster) * e.burn * scale * (1 + caster.stats.burnPct);
            this.applyBurn(caster, target, dps, 4, false);
            if (!firstStatus) firstStatus = 'burn';
          }
          if (e.poison) {
            const dps = this.effectiveAttack(caster) * e.poison * scale;
            this.applyPoison(caster, target, dps, 6, false);
            if (!firstStatus) firstStatus = 'poison';
          }
          if (e.slow) {
            this.applySlow(target, e.slow, 4, false);
            if (!firstStatus) firstStatus = 'slow';
          }
          if (e.curse) {
            this.applyCurse(target, e.curse, 5, false);
            if (!firstStatus) firstStatus = 'curse';
          }
          if (e.taunt) {
            this.applyTaunt(target, e.taunt);
            if (!firstStatus) firstStatus = 'taunt';
          }
          if (e.phase) {
            this.applyPhase(target, e.phase);
            if (!firstStatus) firstStatus = 'phase';
          }
          if (firstStatus) this.emit({ t: this.time, type: 'status', sourceId: caster.id, targetId: target.id, status: firstStatus });
        }
        return;
      }
      case 'summon': {
        const count = Math.max(1, e.count ?? 1);
        for (let i = 0; i < count; i++) {
          if (this.ended) break;
          this.spawnSummon(caster, e.unitId ?? 'summon_skeleton', e.hpPct ?? 0.55, e.attackPct ?? 0.6);
        }
        return;
      }
      case 'dash':
      default:
        return;
    }
  }

  private pickByKey(caster: EngineUnit, key: TargetKey, primaryId: string | null, offensive: boolean, effect?: EffectDef): EngineUnit[] {
    const primary = primaryId ? this.byId.get(primaryId) : undefined;
    const allies = this.units.filter((u) => u.side === caster.side && u.alive);
    const enemiesAll = this.units.filter((u) => u.side !== caster.side && u.alive);
    const enemies = enemiesAll.filter((u) => u.statuses.phase <= 0);

    const byLowestRatio = (pool: EngineUnit[]): EngineUnit[] => {
      if (!pool.length) return [];
      return [[...pool].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.hp - b.hp)[0]];
    };

    switch (key) {
      case 'self':
        return caster.alive ? [caster] : [];
      case 'allAllies':
        return allies;
      case 'otherAllies':
        return allies.filter((u) => u.id !== caster.id);
      case 'lowestAlly':
        return byLowestRatio(allies);
      case 'lowestOtherAlly': {
        const others = allies.filter((u) => u.id !== caster.id);
        return byLowestRatio(others.length ? others : allies);
      }
      case 'allEnemies': {
        if (offensive && effect?.radius && effect.radius > 0) {
          const center = effect.center === 'self' ? caster : primary && primary.alive && primary.side !== caster.side ? primary : this.selectTarget(caster);
          if (!center) return [];
          return enemies.filter((e) => dist(center.x, center.z, e.x, e.z) <= effect.radius! + e.stats.radius * 0.35);
        }
        return enemies;
      }
      case 'randomEnemy':
        return enemies.length ? [this.rng.pick(enemies)] : [];
      case 'lowestEnemy':
        return byLowestRatio(enemies);
      case 'farthestEnemy': {
        if (!enemies.length) return [];
        let best = enemies[0];
        let bestD = -1;
        for (const e of enemies) {
          const d = dist(caster.x, caster.z, e.x, e.z);
          if (d > bestD) {
            bestD = d;
            best = e;
          }
        }
        return [best];
      }
      case 'backlineEnemy': {
        const back = enemies.filter((e) => e.row === 1);
        const pool = back.length ? back : enemies;
        if (!pool.length) return [];
        const sorted = [...pool].sort((a, b) => a.hp - b.hp || a.hp / a.maxHp - b.hp / b.maxHp);
        return [sorted[0]];
      }
      case 'target':
      default: {
        if (primary && primary.alive) {
          if (!offensive) return [primary];
          if (primary.side !== caster.side && primary.statuses.phase <= 0) return [primary];
        }
        if (offensive) {
          const t = this.selectTarget(caster);
          return t ? [t] : [];
        }
        return [];
      }
    }
  }

  // MORE_ENGINE
}

export function simulateBattle(config: BattleConfig): BattleOutcome {
  const engine = new BattleEngine(config);
  return engine.runToEnd();
}
