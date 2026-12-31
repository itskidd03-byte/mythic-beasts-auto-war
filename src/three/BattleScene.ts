import * as THREE from 'three';
import type { BattleEngine, EngineUnit } from '../game/engine';
import type { BattleEvent, Side } from '../game/types';
import { UNIT_MAP } from '../game/units';
import { createUnitModel, type UnitModel, type Rig } from './models';
import { buildArenaEnvironment, updateArenaEnvironment, type ArenaEnv } from './environment';

export type SceneQuality = 'auto' | 'low' | 'medium' | 'high';

export interface SceneOptions {
  themeId?: string;
  quality?: SceneQuality;
  cameraShake?: boolean;
  interactive?: boolean;
}

interface Entity {
  key: string;
  side: Side;
  unit: EngineUnit | null;
  model: UnitModel;
  rig: Rig;
  root: THREE.Group;
  x: number;
  z: number;
  yaw: number;
  phase: number;
  speed: number;
  walkAmt: number;
  dead: boolean;
  deathT: number;
  deathDur: number;
  hidden: boolean;
  flash: number;
  wasFlash: boolean;
  hitT: number;
  knockX: number;
  knockZ: number;
  dodgeT: number;
  dodgeDirX: number;
  dodgeDirZ: number;
  atkT: number;
  atkDur: number;
  atkKind: 'basic' | 'ability' | null;
  atkDirX: number;
  atkDirZ: number;
  atkRanged: boolean;
  spawnT: number;
  ranged: boolean;
  isPreview: boolean;
  pvX: number;
  pvZ: number;
  baseBodyY: number;
  baseArmLX: number;
  baseArmRX: number;
  baseArmLZ: number;
  baseArmRZ: number;
  baseLegX: number[];
  legs: THREE.Group[];
  flashMats: THREE.MeshStandardMaterial[];
  fadeMats: THREE.MeshStandardMaterial[];
  baseOpacity: number[];
  baseTransparent: boolean[];
  baseDepthWrite: boolean[];
  auraMat: THREE.MeshBasicMaterial | null;
  auraOpacity: number;
}

interface Burst {
  points: THREE.Points;
  mat: THREE.PointsMaterial;
  vel: Float32Array;
  age: number;
  life: number;
  gravity: number;
}

interface Projectile {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  targetKey: string;
  tx: number;
  ty: number;
  tz: number;
  speed: number;
  x: number;
  y: number;
  z: number;
  color: string;
}

interface Fx {
  obj: THREE.Object3D;
  mat: THREE.Material | null;
  age: number;
  life: number;
  follow?: Entity;
  ownGeo?: boolean;
  step: (obj: THREE.Object3D, mat: THREE.Material | null, k: number) => void;
}

const ARROW_GEO = new THREE.ConeGeometry(0.1, 0.66, 5);
ARROW_GEO.rotateX(Math.PI / 2);
const ORB_GEO = new THREE.SphereGeometry(0.18, 8, 6);
const RING_FX_GEO = new THREE.RingGeometry(0.72, 1, 32);
const BEAM_FX_GEO = new THREE.CylinderGeometry(1, 1, 1, 6);
const SLASH_FX_GEO = new THREE.TorusGeometry(0.8, 0.075, 4, 14, Math.PI * 0.95);
const BUBBLE_GEO = new THREE.SphereGeometry(1, 12, 9);
const WHITE = new THREE.Color('#fff6e0');
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const angleDelta = (a: number, b: number) => {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};

export class BattleScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private env: ArenaEnv;
  private engine: BattleEngine | null = null;
  private entities = new Map<string, Entity>();
  private bursts: Burst[] = [];
  private projectiles: Projectile[] = [];
  private fx: Fx[] = [];
  private opts: SceneOptions;
  private time = 0;
  private width = 1;
  private height = 1;
  private previewMode = false;
  private previewCount = 0;
  private baseRadius = 16.8;
  private radius = 16.8;
  private phi = 1.02;
  private baseTheta = 0;
  private userTheta = 0;
  private targetY = 1.25;
  private shake = 0;
  private autoOrbit = false;
  private userMoved = false;
  private pointers = new Map<number, { x: number; y: number }>();
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private pinchDist = 0;
  private pinchRadius = 0;
  private quality: SceneQuality;
  private frames = 0;
  private fpsTime = 0;
  private degrade = 0;
  private ro: ResizeObserver | null = null;
  private disposed = false;

  constructor(container: HTMLElement, opts: SceneOptions = {}) {
    this.container = container;
    this.opts = opts;
    this.quality = opts.quality ?? 'auto';
    const rect = container.getBoundingClientRect();
    this.width = Math.max(1, rect.width || container.clientWidth || 640);
    this.height = Math.max(1, rect.height || container.clientHeight || 360);
    const low = this.quality === 'low';
    this.renderer = new THREE.WebGLRenderer({ antialias: !low, powerPreference: 'high-performance', alpha: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !low;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const cap = this.quality === 'low' ? 1 : this.quality === 'medium' ? 1.35 : 2;
    this.renderer.setPixelRatio(Math.min(dpr, cap));
    this.renderer.setSize(this.width, this.height, false);
    this.canvas = this.renderer.domElement;
    this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:none;';
    this.canvas.style.cursor = 'grab';
    container.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, this.width / this.height, 0.1, 220);
    this.env = buildArenaEnvironment(this.scene, opts.themeId ?? 'sanctum');
    if (low) {
      this.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.castShadow = false;
          m.receiveShadow = false;
        }
      });
    }

    if (opts.interactive !== false) {
      this.canvas.addEventListener('pointerdown', this.onPointerDown);
      this.canvas.addEventListener('pointermove', this.onPointerMove);
      this.canvas.addEventListener('pointerup', this.onPointerUp);
      this.canvas.addEventListener('pointercancel', this.onPointerUp);
      this.canvas.addEventListener('pointerleave', this.onPointerUp);
      this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(container);
    }
    this.updateCamera(0);
  }

  // ————————————————————————— Engine binding —————————————————————————

  setEngine(engine: BattleEngine): void {
    this.clearEntities();
    this.clearFx();
    this.engine = engine;
    this.previewMode = false;
    this.autoOrbit = false;
    this.baseRadius = 16.8;
    this.radius = 16.8;
    this.targetY = 1.25;
    this.phi = 1.02;
    this.userTheta = 0;
    this.userMoved = false;
    this.baseTheta = this.width / this.height < 0.85 ? 1.22 : 0;
    for (const u of engine.units) this.addEngineEntity(u);
  }

  showPreview(lineup: { unitId: string; star: number }[]): void {
    this.clearEntities();
    this.clearFx();
    this.engine = null;
    this.previewMode = true;
    this.autoOrbit = true;
    this.userMoved = false;
    this.userTheta = 0;
    this.baseTheta = 0;
    this.phi = 1.0;
    this.targetY = 1.2;
    this.previewCount = lineup.length;
    this.baseRadius = lineup.length > 6 ? 14.8 : lineup.length > 4 ? 13.6 : lineup.length > 2 ? 12.4 : 10.6;
    this.radius = this.baseRadius;
    const front = lineup.slice(0, 3);
    const back = lineup.slice(3, 7);
    lineup.forEach((item, i) => {
      const def = UNIT_MAP[item.unitId];
      if (!def) return;
      let x = 0;
      let z = 0;
      if (i < 3) {
        x = (i - (front.length - 1) / 2) * 2.55;
        z = 1.7;
      } else {
        x = (i - 3 - (back.length - 1) / 2) * 2.35;
        z = -0.5;
      }
      const ent = this.createEntity(`pv${i}`, def.id, def, item.star, 0, x, z, 0, i);
      if (ent) {
        ent.isPreview = true;
        ent.pvX = x;
        ent.pvZ = z;
        this.entities.set(`pv${i}`, ent);
      }
    });
    this.updateCamera(0);
  }

  private addEngineEntity(u: EngineUnit): Entity | null {
    if (this.entities.has(u.id)) return this.entities.get(u.id)!;
    const ent = this.createEntity(u.id, u.def.id, u.def, u.star, u.side, u.x, u.z, u.side === 0 ? Math.PI / 2 : -Math.PI / 2, this.entities.size);
    if (ent) this.entities.set(u.id, ent);
    return ent;
  }

  private createEntity(
    key: string,
    _unitId: string,
    def: UnitModel['def'],
    star: number,
    side: Side,
    x: number,
    z: number,
    yaw: number,
    seedIndex: number,
  ): Entity | null {
    const model = createUnitModel(def, star);
    const root = new THREE.Group();
    root.add(model.group);
    root.position.set(x, 0, z);
    root.rotation.y = yaw;
    this.scene.add(root);
    const rig = model.rig;
    const baseLegX: number[] = [];
    const legsVec: THREE.Group[] = [];
    if (rig.legs && rig.legs.length) {
      rig.legs.forEach((l) => { legsVec.push(l); baseLegX.push(l.rotation.x); });
    } else {
      if (rig.legL) { legsVec.push(rig.legL); baseLegX.push(rig.legL.rotation.x); }
      if (rig.legR) { legsVec.push(rig.legR); baseLegX.push(rig.legR.rotation.x); }
    }
    const fadeMats = [...model.mats, ...model.glowMats];
    const auraMat = (model.aura?.material as THREE.MeshBasicMaterial | undefined) ?? null;
    return {
      key, side, unit: null, model, rig, root,
      x, z, yaw, phase: seedIndex * 1.618 + 0.4, speed: 0, walkAmt: 0,
      dead: false, deathT: 0, deathDur: 1.05, hidden: false,
      flash: 0, wasFlash: false, hitT: 0, knockX: 0, knockZ: 0, dodgeT: 0, dodgeDirX: 0, dodgeDirZ: 0,
      atkT: 0, atkDur: 0.34, atkKind: null, atkDirX: 1, atkDirZ: 0, atkRanged: false, spawnT: 0,
      ranged: def.base.range >= 2.5,
      isPreview: false, pvX: x, pvZ: z,
      baseBodyY: rig.body.position.y,
      baseArmLX: rig.armL?.rotation.x ?? 0,
      baseArmRX: rig.armR?.rotation.x ?? 0,
      baseArmLZ: rig.armL?.rotation.z ?? 0,
      baseArmRZ: rig.armR?.rotation.z ?? 0,
      baseLegX, legs: legsVec,
      flashMats: model.mats,
      fadeMats,
      baseOpacity: fadeMats.map((m) => m.opacity),
      baseTransparent: fadeMats.map((m) => m.transparent),
      baseDepthWrite: fadeMats.map((m) => m.depthWrite),
      auraMat,
      auraOpacity: auraMat ? auraMat.opacity : 0,
    };
  }

  // ————————————————————————— Events —————————————————————————

  handleEvent(ev: BattleEvent): void {
    switch (ev.type) {
      case 'attackStart': {
        const src = this.entities.get(ev.unitId);
        if (!src || src.dead) break;
        const dur = ev.kind === 'ability' ? 0.56 : 0.34;
        src.atkT = dur;
        src.atkDur = dur;
        src.atkKind = ev.kind;
        src.atkRanged = src.ranged;
        const tx = ev.targetId ? this.entities.get(ev.targetId) : undefined;
        if (tx) {
          const dx = tx.x - src.x;
          const dz = tx.z - src.z;
          const d = Math.hypot(dx, dz) || 1;
          src.atkDirX = dx / d;
          src.atkDirZ = dz / d;
          if (ev.kind === 'basic' && src.ranged) this.spawnProjectile(src, tx);
        } else {
          src.atkDirX = Math.cos(src.yaw);
          src.atkDirZ = Math.sin(src.yaw);
        }
        break;
      }
      case 'hit': {
        const tgt = this.entities.get(ev.targetId);
        if (!tgt) break;
        const src = ev.sourceId ? this.entities.get(ev.sourceId) : undefined;
        if (ev.dodged) {
          tgt.dodgeT = 0.24;
          const dx = src ? tgt.x - src.x : 1;
          const dz = src ? tgt.z - src.z : 0;
          const d = Math.hypot(dx, dz) || 1;
          const sign = Math.random() > 0.5 ? 1 : -1;
          tgt.dodgeDirX = (-dz / d) * sign;
          tgt.dodgeDirZ = (dx / d) * sign;
          this.spawnBurst(ev.x, 1.15, ev.z, '#e8f4ff', 4, 1.5, 0.07, 0.3);
          break;
        }
        if (ev.amount <= 0 && ev.absorbed <= 0) break;
        const magic = !!ev.magic;
        const color = ev.dot === 'burn' ? '#ff8a3d' : ev.dot === 'poison' ? '#9fe86b' : magic ? (src?.model.glowHex ?? '#c9a8ff') : ev.crit ? '#ffe08a' : '#fff2d8';
        tgt.flash = Math.max(tgt.flash, ev.crit ? 1 : 0.72);
        tgt.hitT = 0.16;
        if (src && !src.dead) {
          const dx = tgt.x - src.x;
          const dz = tgt.z - src.z;
          const d = Math.hypot(dx, dz) || 1;
          const k = ev.crit ? 0.42 : 0.22;
          tgt.knockX += (dx / d) * k;
          tgt.knockZ += (dz / d) * k;
        }
        const y = clamp(tgt.model.topY * 0.55, 0.8, 2.2);
        if (ev.dot) {
          this.spawnBurst(ev.x, y, ev.z, color, 5, 1.3, 0.09, 0.42, -1.2);
        } else if (ev.crit) {
          this.spawnBurst(ev.x, y, ev.z, color, 14, 4.0, 0.13, 0.5);
          this.spawnRing(ev.x, ev.z, '#ffd36b', 1.7, 0.36);
          this.spawnSlash(ev.x, ev.z, '#ffe6a8', Math.atan2(src ? tgt.z - src.z : 0, src ? tgt.x - src.x : 1), 1.2);
          this.addShake(0.18);
        } else {
          this.spawnBurst(ev.x, y, ev.z, color, 5, 2.1, 0.085, 0.34);
          this.spawnSlash(ev.x, ev.z, color, Math.atan2(src ? tgt.z - src.z : 0, src ? tgt.x - src.x : 1), 1);
        }
        if (ev.absorbed > 0) this.spawnRing(ev.x, ev.z, '#8fd8ff', 1.15, 0.3);
        break;
      }
      case 'ability': {
        const src = this.entities.get(ev.sourceId);
        const color = src?.model.glowHex ?? this.env.theme.accent;
        const aoe = ev.effects.some((e) => (e.radius ?? 0) > 0 || e.target === 'allEnemies' || e.target === 'allAllies');
        const maxR = Math.max(1.5, ...ev.effects.map((e) => e.radius ?? 0));
        this.spawnRing(ev.x, ev.z, color, aoe ? maxR * 2.15 : 1.65, aoe ? 0.62 : 0.42);
        this.spawnRing(ev.x, ev.z, '#ffffff', aoe ? maxR * 1.1 : 0.8, 0.3);
        this.spawnBurst(ev.x, 1.2, ev.z, color, aoe ? 16 : 10, aoe ? 3.8 : 2.5, 0.13, 0.58, 1.5);
        const tgt = ev.targetId ? this.entities.get(ev.targetId) : undefined;
        if (src && tgt) {
          const sy = clamp(src.model.topY * 0.5, 0.9, 2.2);
          const ty = clamp(tgt.model.topY * 0.5, 0.9, 2.2);
          const sx = src.root.position.x;
          const sz = src.root.position.z;
          this.spawnBeam(sx, sy, sz, tgt.root.position.x, ty, tgt.root.position.z, color, 0.28, src.model.isBoss ? 0.26 : 0.15);
          this.spawnBeam(sx, sy, sz, tgt.root.position.x, ty, tgt.root.position.z, '#ffffff', 0.16, src.model.isBoss ? 0.1 : 0.06);
        }
        if (ev.effects.some((e) => e.kind === 'summon')) {
          const first = this.engine?.units.find((u) => u.id === ev.sourceId);
          if (first) {
            const sx = first.side === 0 ? -2 : 2;
            this.spawnRing(ev.x + sx, ev.z, '#b78cff', 1.8, 0.7);
            this.spawnBurst(ev.x + sx, 0.8, ev.z, '#b78cff', 12, 2.4, 0.12, 0.7, -1.4);
          }
        }
        this.addShake(aoe ? 0.24 : 0.08);
        break;
      }
      case 'heal': {
        this.spawnBurst(ev.x, 1.05, ev.z, '#8fffb0', 9, 1.5, 0.11, 0.7, -1.7);
        this.spawnRing(ev.x, ev.z, '#8fffb0', 1.35, 0.55);
        break;
      }
      case 'shield': {
        const tgt = this.entities.get(ev.targetId);
        if (tgt) this.spawnBubble(tgt, '#8fd8ff', 0.85);
        break;
      }
      case 'status': {
        const tgt = this.entities.get(ev.targetId);
        if (!tgt) break;
        const colors: Record<string, string> = { burn: '#ff8a3d', poison: '#9fe86b', slow: '#8fd8ff', curse: '#c27dff', stun: '#ffe08a', taunt: '#ff6b5a', phase: '#b7c7ff' };
        const color = colors[ev.status] ?? '#e8d9ff';
        this.spawnBurst(tgt.root.position.x, clamp(tgt.model.topY * 0.6, 1, 2.2), tgt.root.position.z, color, 6, 1.8, 0.1, 0.5, -0.6);
        break;
      }
      case 'death': {
        const ent = this.entities.get(ev.unitId);
        if (!ent) break;
        ent.dead = true;
        ent.deathT = 0;
        ent.deathDur = ent.model.isBoss ? 1.5 : 1.05;
        ent.atkT = 0;
        ent.atkKind = null;
        const y = clamp(ent.model.topY * 0.5, 0.8, 2.4);
        if (ent.model.isBoss) {
          this.spawnBurst(ev.x, y, ev.z, ent.model.glowHex, 28, 5.2, 0.18, 0.95, 2);
          this.spawnBurst(ev.x, y, ev.z, '#ffe08a', 16, 3.4, 0.14, 0.8, 3);
          this.spawnRing(ev.x, ev.z, ent.model.glowHex, 4.4, 0.8);
          this.addShake(0.6);
        } else {
          this.spawnBurst(ev.x, y, ev.z, ent.model.glowHex, 9, 2.4, 0.11, 0.6, 2);
          this.spawnRing(ev.x, ev.z, ent.model.glowHex, 1.7, 0.5);
        }
        break;
      }
      case 'revive': {
        const ent = this.entities.get(ev.unitId);
        if (!ent) break;
        ent.dead = false;
        ent.deathT = 0;
        ent.hidden = false;
        ent.root.visible = true;
        ent.root.rotation.x = 0;
        ent.root.position.y = 0;
        ent.spawnT = 0;
        this.setEntityOpacity(ent, 1);
        this.setEntityScale(ent, 1);
        this.spawnRing(ev.x, ev.z, '#ffe6a0', 2.4, 0.7);
        this.spawnBurst(ev.x, 1.1, ev.z, '#ffe6a0', 16, 3.0, 0.13, 0.8, -2);
        break;
      }
      case 'summon': {
        this.syncUnits();
        const ent = this.entities.get(ev.unitId);
        if (ent) ent.spawnT = 0;
        this.spawnRing(ev.x, ev.z, '#b78cff', 1.9, 0.7);
        this.spawnBurst(ev.x, 0.9, ev.z, '#b78cff', 14, 2.6, 0.12, 0.75, -1.2);
        break;
      }
      case 'bossPhase': {
        const ent = this.entities.get(ev.unitId);
        if (ent) {
          const y = clamp(ent.model.topY * 0.5, 1, 2.6);
          this.spawnRing(ent.x, ent.z, '#ff7a3c', 5.0, 0.9);
          this.spawnBurst(ent.x, y, ent.z, '#ffb347', 30, 5.6, 0.18, 1.0, 2);
          this.spawnBeam(ent.x, y, ent.z, 0, y + 4, ent.z, '#ffb347', 0.5, 0.35);
        }
        this.addShake(0.9);
        break;
      }
      default:
        break;
    }
  }

  private syncUnits(): void {
    if (!this.engine || this.previewMode) return;
    for (const u of this.engine.units) {
      if (!this.entities.has(u.id)) {
        const ent = this.addEngineEntity(u);
        if (ent) ent.spawnT = 0;
      }
    }
  }

  // ————————————————————————— VFX primitives —————————————————————————

  private addShake(amount: number): void {
    if (this.opts.cameraShake === false) return;
    this.shake = Math.min(1.2, Math.max(this.shake, amount));
  }

  spawnBurst(x: number, y: number, z: number, color: string, count: number, speed: number, size: number, life: number, gravity = 5): void {
    const positions = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = x + (Math.random() - 0.5) * 0.25;
      positions[i * 3 + 1] = y + (Math.random() - 0.5) * 0.25;
      positions[i * 3 + 2] = z + (Math.random() - 0.5) * 0.25;
      const a = Math.random() * Math.PI * 2;
      const up = 0.35 + Math.random() * 0.85;
      const sp = speed * (0.45 + Math.random() * 0.65);
      vel[i * 3] = Math.cos(a) * sp * 0.75;
      vel[i * 3 + 1] = up * sp;
      vel[i * 3 + 2] = Math.sin(a) * sp * 0.75;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: new THREE.Color(color), size, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    this.scene.add(points);
    this.bursts.push({ points, mat, vel, age: 0, life, gravity });
  }

  spawnRing(x: number, z: number, color: string, radius: number, life: number): void {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(RING_FX_GEO, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.07, z);
    m.scale.setScalar(radius * 0.35);
    m.renderOrder = 4;
    this.scene.add(m);
    this.fx.push({
      obj: m, mat, age: 0, life,
      step: (obj, material, k) => {
        const s = radius * (0.35 + 0.65 * Math.sqrt(k));
        obj.scale.set(s, s, s);
        if (material) (material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - k);
      },
    });
  }

  spawnSlash(x: number, z: number, color: string, angle: number, scale = 1): void {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const holder = new THREE.Group();
    holder.position.set(x, 1.05, z);
    holder.rotation.y = -angle;
    const m = new THREE.Mesh(SLASH_FX_GEO, mat);
    m.rotation.x = -Math.PI * 0.35;
    m.rotation.z = 0.9;
    m.scale.setScalar(scale);
    holder.add(m);
    this.scene.add(holder);
    this.fx.push({
      obj: holder, mat, age: 0, life: 0.24,
      step: (obj, material, k) => {
        const s = scale * (0.7 + 0.55 * k);
        m.scale.set(s, s, s);
        m.rotation.z = 0.9 + k * 1.1;
        if (material) (material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - k);
        void obj;
      },
    });
  }

  spawnBeam(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: string, life: number, width: number): void {
    const from = new THREE.Vector3(x1, y1, z1);
    const to = new THREE.Vector3(x2, y2, z2);
    const dir = to.clone().sub(from);
    const len = dir.length();
    if (len < 0.05) return;
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.Mesh(BEAM_FX_GEO, mat);
    m.position.copy(from).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(Y_AXIS, dir.clone().normalize());
    m.scale.set(width, len, width);
    this.scene.add(m);
    this.fx.push({
      obj: m, mat, age: 0, life,
      step: (obj, material, k) => {
        const w = width * (1 - k * 0.85);
        obj.scale.set(w, len, w);
        if (material) (material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - k);
      },
    });
  }

  spawnBubble(ent: Entity, color: string, life: number): void {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, wireframe: false });
    const radius = clamp(ent.model.topY * 0.55, 1.0, 2.7);
    const m = new THREE.Mesh(BUBBLE_GEO, mat);
    m.position.set(ent.root.position.x, radius * 0.82, ent.root.position.z);
    m.scale.setScalar(radius * 0.5);
    this.scene.add(m);
    this.fx.push({
      obj: m, mat, age: 0, life, follow: ent,
      step: (obj, material, k) => {
        const s = radius * (0.5 + 0.5 * Math.min(1, k * 4)) * (1 + Math.sin(k * Math.PI * 3) * 0.025);
        obj.scale.set(s, s * 1.04, s);
        if (material) (material as THREE.MeshBasicMaterial).opacity = (k > 0.7 ? 0.32 * ((1 - k) / 0.3) : 0.32);
      },
    });
  }

  private spawnProjectile(src: Entity, tgt: Entity): void {
    const magic = !['archer', 'hunter', 'phoenix'].includes(src.model.def.visual.style);
    const color = src.model.glowHex;
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(magic ? color : '#fff0d0'), transparent: true, opacity: 0.95, blending: magic ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false });
    const m = new THREE.Mesh(magic ? ORB_GEO : ARROW_GEO, mat);
    const y = clamp(src.model.topY * 0.52, 0.85, 2.3);
    m.position.set(src.root.position.x + src.atkDirX * 0.55, y, src.root.position.z + src.atkDirZ * 0.55);
    if (magic) m.scale.setScalar(src.model.isBoss ? 1.5 : 1);
    this.scene.add(m);
    const tPos = tgt.root.position;
    this.projectiles.push({
      mesh: m, mat, targetKey: tgt.key, tx: tPos.x, ty: clamp(tgt.model.topY * 0.52, 0.8, 2.3), tz: tPos.z,
      speed: magic ? 14 : 20, x: m.position.x, y: m.position.y, z: m.position.z, color,
    });
  }

  // ————————————————————————— Frame update —————————————————————————

  update(dtInput: number): void {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, dtInput));
    this.time += dt;
    updateArenaEnvironment(this.env, dt, this.time);
    if (this.engine && !this.previewMode) this.syncUnits();

    for (const ent of this.entities.values()) this.updateEntity(ent, dt);
    this.updateBursts(dt);
    this.updateProjectiles(dt);
    this.updateFx(dt);
    this.updateCamera(dt);
    this.adaptQuality(dt);
  }

  private updateEntity(ent: Entity, dt: number): void {
    const u = ent.unit;
    if (ent.spawnT < 1) ent.spawnT = Math.min(1, ent.spawnT + dt * 2.6);
    const spawnScale = ent.spawnT < 1 ? 1 - Math.pow(1 - ent.spawnT, 3) : 1;

    if (!ent.isPreview) {
      // Pull live engine state
      const live = this.engine?.getUnit(ent.key) ?? null;
      ent.unit = live;
      const engaged = live && live.alive && !ent.dead;
      const tx = live ? live.x : ent.x;
      const tz = live ? live.z : ent.z;
      if (engaged) {
        const prevX = ent.x;
        const prevZ = ent.z;
        const k = 1 - Math.exp(-dt * 11);
        ent.x += (tx - ent.x) * k;
        ent.z += (tz - ent.z) * k;
        ent.speed = Math.hypot(ent.x - prevX, ent.z - prevZ) / dt;
        // Face target
        const targetUnit = live?.targetId ? this.engine?.getUnit(live.targetId) : null;
        let targetYaw: number;
        if (targetUnit && targetUnit.alive) {
          targetYaw = Math.atan2(targetUnit.x - ent.x, targetUnit.z - ent.z);
        } else {
          targetYaw = live ? (live.side === 0 ? Math.PI / 2 : -Math.PI / 2) : ent.yaw;
        }
        ent.yaw += angleDelta(targetYaw, ent.yaw) * Math.min(1, dt * 9);
      } else {
        ent.speed = 0;
      }
    } else {
      ent.x = ent.pvX;
      ent.z = ent.pvZ;
      const targetYaw = 0;
      ent.yaw += angleDelta(targetYaw, ent.yaw) * Math.min(1, dt * 4);
    }
    ent.walkAmt += (clamp(ent.speed / 2.2, 0, 1) - ent.walkAmt) * Math.min(1, dt * 8);

    // Attack timer
    if (ent.atkT > 0) {
      ent.atkT = Math.max(0, ent.atkT - dt);
      if (ent.atkT === 0) ent.atkKind = null;
    }
    const atkP = ent.atkT > 0 ? 1 - ent.atkT / ent.atkDur : 0;
    const swing = ent.atkT > 0 ? Math.sin(atkP * Math.PI) : 0;

    // Hit / dodge / knock motion
    const decay = Math.exp(-dt * 11);
    ent.knockX *= decay;
    ent.knockZ *= decay;
    ent.hitT = Math.max(0, ent.hitT - dt);
    if (ent.dodgeT > 0) ent.dodgeT = Math.max(0, ent.dodgeT - dt);
    const dodgeK = ent.dodgeT > 0 ? Math.sin((1 - ent.dodgeT / 0.24) * Math.PI) * 0.9 : 0;

    // Attack style from the creature's anatomy descriptor.
    const style = ent.rig.anim ?? 'brawler';

    // Lunge
    let lunge = 0;
    if (ent.atkT > 0) {
      const baseMax = ent.atkKind === 'ability' ? (ent.ranged ? 0.2 : 0.72) : ent.ranged ? 0.12 : 0.5;
      const styleMax = style === 'lunge' || style === 'swoop' ? 1.28 : style === 'stomp' ? 1.12 : style === 'hover' || style === 'cast' || style === 'spin' ? 0.82 : 1;
      lunge = swing * baseMax * styleMax;
    }

    const t = this.time;
    const ph = ent.phase;
    const moving = ent.walkAmt > 0.05 && ent.atkT <= 0;
    const stepPhase = t * (style === 'skitter' ? 16 : style === 'stomp' ? 8.5 : style === 'hover' ? 6 : 11) + ph;

    if (ent.dead) {
      ent.deathT += dt;
      const k = clamp(ent.deathT / ent.deathDur, 0, 1);
      const fall = k < 0.45 ? k / 0.45 : 1;
      const ease = 1 - Math.pow(1 - fall, 2);
      ent.root.position.set(ent.x + ent.knockX, 0.16 * ease, ent.z + ent.knockZ);
      ent.root.rotation.y = ent.yaw;
      ent.root.rotation.x = -ease * 1.38;
      ent.root.rotation.z = ease * 0.12;
      const fade = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
      this.setEntityOpacity(ent, Math.max(0, fade));
      this.setEntityScale(ent, spawnScale * (1 - 0.1 * ease));
      if (k >= 1 && !ent.hidden) {
        ent.hidden = true;
        ent.root.visible = false;
      }
      this.applyFlash(ent, dt);
      return;
    }

    // Root transform
    const bobAmp = style === 'hover' ? 2.2 : style === 'swoop' ? 1.4 : 1;
    const bob = moving ? Math.abs(Math.sin(stepPhase)) * 0.07 * bobAmp : Math.sin(t * (style === 'hover' ? 1.7 : 2.1) + ph) * 0.035 * bobAmp;
    ent.root.position.set(
      ent.x + ent.atkDirX * lunge + ent.knockX + ent.dodgeDirX * dodgeK,
      bob + (ent.spawnT < 1 ? (1 - ent.spawnT) * 0.3 : 0),
      ent.z + ent.atkDirZ * lunge + ent.knockZ + ent.dodgeDirZ * dodgeK,
    );
    ent.root.rotation.y = ent.yaw + (ent.isPreview ? Math.sin(t * 0.5 + ph) * 0.05 : 0);
    ent.root.rotation.x = 0;
    ent.root.rotation.z = moving ? Math.sin(stepPhase) * 0.025 : 0;
    this.setEntityScale(ent, spawnScale);
    if (ent.spawnT >= 1) this.setEntityOpacity(ent, 1);

    const rig = ent.rig;
    // Body
    rig.body.position.y = ent.baseBodyY + bob * 0.6 + (rig.armR ? 0 : swing * 0.08);
    if (!rig.armR) {
      rig.body.rotation.x = swing * -0.14 * (ent.atkKind === 'ability' ? 1.3 : 1);
    } else {
      rig.body.rotation.x = 0;
    }
    // Head
    rig.head.rotation.x = Math.sin(t * 1.6 + ph) * 0.035 - swing * 0.14 + (rig.armR ? 0 : 0);
    rig.head.rotation.z = Math.sin(t * 0.95 + ph) * 0.025;

    // Per-anatomy idle and attack motion (style comes from rig.anim).
    if (style === 'slither') {
      rig.body.rotation.y = Math.sin(t * 2.6 + ph) * 0.16 + swing * 0.45;
      rig.body.rotation.x = swing * -0.1;
    } else if (style === 'hover') {
      rig.body.rotation.z = Math.sin(t * 1.4 + ph) * 0.05;
      rig.body.position.y += Math.sin(t * 1.8 + ph) * 0.05 + swing * 0.12;
      rig.head.rotation.x -= swing * 0.18;
    } else if (style === 'skitter') {
      rig.body.rotation.z = Math.sin(t * 9 + ph) * 0.03;
      rig.body.rotation.x = swing * -0.08;
    } else if (style === 'swoop') {
      rig.body.rotation.x = swing * -0.28;
      rig.body.position.y += Math.sin(t * 2.2 + ph) * 0.05 + Math.abs(swing) * 0.16;
    } else if (style === 'stomp') {
      rig.body.rotation.z = swing * 0.08;
      rig.body.position.y -= Math.abs(swing) * 0.09;
    } else if (style === 'cast') {
      rig.body.rotation.x = -swing * 0.1;
      rig.head.rotation.x -= swing * 0.24;
    } else if (style === 'spin') {
      rig.body.rotation.y = swing * Math.PI * 2 * (ent.atkKind === 'ability' ? 1 : 0.7) + Math.sin(t * 1.3 + ph) * 0.06;
    } else if (style === 'lunge') {
      rig.body.rotation.x = swing * -0.2;
    }

    // Arms
    if (rig.armL && rig.armR) {
      const dual = !!rig.weaponL && !!rig.weaponR;
      const isBow = !!rig.weaponL && !rig.weaponR && ent.ranged;
      const rightSwing = rig.weaponR ? -swing * (ent.atkKind === 'ability' ? 2.3 : 2.0) : -swing * 1.75;
      const leftSwing = isBow ? -swing * 1.3 : dual ? -swing * (ent.atkKind === 'ability' ? 2.1 : 1.85) : rig.weaponL ? -swing * 0.45 : -swing * 0.55;
      rig.armR.rotation.x = ent.baseArmRX + rightSwing + Math.sin(t * 2 + ph) * 0.045;
      rig.armL.rotation.x = ent.baseArmLX + leftSwing - Math.sin(t * 2 + ph) * 0.045;
      rig.armR.rotation.z = ent.baseArmRZ + (ent.atkKind === 'ability' ? swing * 0.35 : swing * 0.12) - Math.sin(t * 1.7 + ph) * 0.02;
      rig.armL.rotation.z = ent.baseArmLZ - (ent.atkKind === 'ability' ? swing * 0.35 : swing * 0.12) + Math.sin(t * 1.7 + ph) * 0.02;
    }
    // Legs
    ent.legs.forEach((leg, i) => {
      const base = ent.baseLegX[i] ?? 0;
      const dir = i % 2 === 0 ? 1 : -1;
      leg.rotation.x = base + (moving ? Math.sin(stepPhase + (i % 2 ? Math.PI : 0) + (ent.rig.legs && i >= 2 ? Math.PI : 0)) * 0.52 * ent.walkAmt : 0);
      void dir;
    });
    // Wings
    if (rig.wingsL && rig.wingsR) {
      const flap = Math.sin(t * (ent.model.isBoss ? 2.4 : 3.3) + ph) * 0.16 + 0.06 + swing * 0.22;
      rig.wingsR.rotation.z = flap;
      rig.wingsL.rotation.z = flap;
      rig.wingsR.rotation.x = Math.sin(t * 1.2 + ph) * 0.04;
      rig.wingsL.rotation.x = Math.sin(t * 1.2 + ph) * 0.04;
    }
    // Tail
    if (rig.tail) {
      rig.tail.rotation.y = Math.sin(t * 2.3 + ph) * 0.3;
      rig.tail.rotation.x = Math.sin(t * 1.5 + ph * 0.7) * 0.07;
    }
    // Aura / star pulse
    if (ent.model.aura) {
      const auraMat = ent.model.aura.material as THREE.MeshBasicMaterial;
      const base = ent.auraOpacity;
      auraMat.opacity = base * (0.72 + 0.28 * Math.sin(t * 2.6 + ph));
    }
    if (ent.model.starGroup) {
      ent.model.starGroup.rotation.y += dt * 1.2;
      ent.model.starGroup.position.y += Math.sin(t * 2.2 + ph) * 0.0006;
    }
    this.applyFlash(ent, dt);
  }

  private setEntityOpacity(ent: Entity, factor: number): void {
    for (let i = 0; i < ent.fadeMats.length; i++) {
      const m = ent.fadeMats[i];
      m.opacity = ent.baseOpacity[i] * factor;
      const tr = ent.baseTransparent[i] || factor < 0.995;
      if (m.transparent !== tr) {
        m.transparent = tr;
        m.needsUpdate = true;
      }
      m.depthWrite = ent.baseDepthWrite[i] && factor > 0.4;
    }
    if (ent.auraMat) ent.auraMat.opacity = ent.auraOpacity * factor;
    if (ent.model.starGroup) ent.model.starGroup.visible = factor > 0.4;
  }

  private setEntityScale(ent: Entity, factor: number): void {
    // The model group keeps its authored scale; the wrapper root only handles spawn/death scaling.
    ent.root.scale.setScalar(factor);
  }

  private applyFlash(ent: Entity, dt: number): void {
    if (ent.flash > 0) ent.flash = Math.max(0, ent.flash - dt * 5.5);
    if (ent.flash <= 0.001 && !ent.wasFlash) return;
    const f = clamp(ent.flash, 0, 1);
    for (const m of ent.flashMats) {
      const base = m.userData.baseEmissive as THREE.Color | undefined;
      const baseEI = (m.userData.baseEI as number | undefined) ?? 0;
      if (base) m.emissive.copy(base).lerp(WHITE, f * 0.82);
      m.emissiveIntensity = baseEI + f * 1.7;
    }
    ent.wasFlash = f > 0.001;
  }

  private updateBursts(dt: number): void {
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      const k = b.age / b.life;
      if (k >= 1) {
        this.scene.remove(b.points);
        b.points.geometry.dispose();
        b.mat.dispose();
        this.bursts.splice(i, 1);
        continue;
      }
      const pos = b.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const drag = Math.exp(-dt * 1.8);
      for (let j = 0; j < arr.length / 3; j++) {
        b.vel[j * 3] *= drag;
        b.vel[j * 3 + 2] *= drag;
        b.vel[j * 3 + 1] -= b.gravity * dt;
        arr[j * 3] += b.vel[j * 3] * dt;
        arr[j * 3 + 1] = Math.max(0.05, arr[j * 3 + 1] + b.vel[j * 3 + 1] * dt);
        arr[j * 3 + 2] += b.vel[j * 3 + 2] * dt;
      }
      pos.needsUpdate = true;
      b.mat.opacity = Math.pow(1 - k, 1.3);
      b.mat.size = (b.mat.size || 0.1) * (1 + dt * 0.15);
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const tgt = this.entities.get(p.targetKey);
      if (tgt && !tgt.dead && tgt.root.visible) {
        p.tx = tgt.root.position.x;
        p.tz = tgt.root.position.z;
        p.ty = clamp(tgt.model.topY * 0.52, 0.8, 2.3);
      }
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      const dz = p.tz - p.z;
      const d = Math.hypot(dx, dy, dz);
      const step = p.speed * dt;
      if (d <= step + 0.2) {
        this.spawnBurst(p.tx, p.ty, p.tz, p.color, 4, 1.7, 0.085, 0.28);
        this.scene.remove(p.mesh);
        p.mat.dispose();
        this.projectiles.splice(i, 1);
        continue;
      }
      p.x += (dx / d) * step;
      p.y += (dy / d) * step;
      p.z += (dz / d) * step;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.lookAt(p.tx, p.ty, p.tz);
    }
  }

  private updateFx(dt: number): void {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      f.age += dt;
      const k = f.age / f.life;
      if (k >= 1) {
        this.scene.remove(f.obj);
        if (f.mat) f.mat.dispose();
        if (f.ownGeo) {
          const m = f.obj as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
        }
        this.fx.splice(i, 1);
        continue;
      }
      if (f.follow && !f.follow.dead) {
        const y = f.obj.position.y;
        f.obj.position.x = f.follow.root.position.x;
        f.obj.position.z = f.follow.root.position.z;
        f.obj.position.y = y;
      }
      f.step(f.obj, f.mat, k);
    }
  }

  private clearFx(): void {
    for (const b of this.bursts) {
      this.scene.remove(b.points);
      b.points.geometry.dispose();
      b.mat.dispose();
    }
    this.bursts = [];
    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      p.mat.dispose();
    }
    this.projectiles = [];
    for (const f of this.fx) {
      this.scene.remove(f.obj);
      if (f.mat) f.mat.dispose();
    }
    this.fx = [];
  }

  private clearEntities(): void {
    for (const ent of this.entities.values()) {
      this.scene.remove(ent.root);
      for (const m of ent.fadeMats) m.dispose();
      ent.auraMat?.dispose();
      ent.root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && mesh.material && !ent.fadeMats.includes(mesh.material as THREE.MeshStandardMaterial)) {
          const mm = mesh.material as THREE.Material;
          // Shared geometry is kept; dispose only stray per-model materials (star gems, aura)
          if ((mm as THREE.MeshStandardMaterial).isMeshStandardMaterial) mm.dispose();
        }
      });
    }
    this.entities.clear();
  }

  // ————————————————————————— Camera & input —————————————————————————

  private updateCamera(dt: number): void {
    if (this.previewMode && this.autoOrbit && !this.userMoved) {
      this.userTheta = Math.sin(this.time * 0.22) * 0.42 + 0.12;
    }
    const aspect = this.width / Math.max(1, this.height);
    const narrow = aspect < 0.85;
    if (!this.previewMode) {
      const wantBase = narrow ? 1.22 : 0;
      if (!this.userMoved) this.baseTheta = wantBase;
    }
    const fit = this.previewMode ? clamp(1.32 / aspect, 1, 2.2) : clamp(1.3 / aspect, 1, 1.55);
    const r = this.radius * fit;
    const theta = this.baseTheta + this.userTheta;
    const sinPhi = Math.sin(this.phi);
    const px = Math.sin(theta) * sinPhi * r;
    const pz = Math.cos(theta) * sinPhi * r;
    const py = Math.cos(this.phi) * r + this.targetY;
    if (this.shake > 0.001) {
      this.shake = Math.max(0, this.shake - dt * 3.4);
    }
    const sh = this.shake * this.shake;
    const ox = (Math.random() - 0.5) * sh * 0.6;
    const oy = (Math.random() - 0.5) * sh * 0.45;
    const oz = (Math.random() - 0.5) * sh * 0.6;
    this.camera.position.set(px + ox, py + oy, pz + oz);
    this.camera.lookAt(ox * 0.4, this.targetY + 0.25 + oy * 0.3, oz * 0.4);
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (this.pointers.size === 1) {
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.canvas.style.cursor = 'grabbing';
    } else if (this.pointers.size === 2) {
      const pts = [...this.pointers.values()];
      this.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      this.pinchRadius = this.radius;
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 2) {
      const pts = [...this.pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (this.pinchDist > 0) {
        const minR = this.previewMode ? 7 : 9;
        const maxR = this.previewMode ? 24 : 28;
        this.radius = clamp(this.pinchRadius * (this.pinchDist / Math.max(1, d)), minR, maxR);
      }
      this.userMoved = true;
      return;
    }
    if (!this.dragging) return;
    const dx = e.clientX - this.lastX;
    const dy = e.clientY - this.lastY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 0.5) this.userMoved = true;
    this.userTheta -= dx * 0.0062;
    this.phi = clamp(this.phi - dy * 0.005, 0.42, 1.4);
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinchDist = 0;
    if (this.pointers.size === 0) {
      this.dragging = false;
      this.canvas.style.cursor = 'grab';
    } else if (this.pointers.size === 1) {
      const only = [...this.pointers.values()][0];
      this.lastX = only.x;
      this.lastY = only.y;
      this.dragging = true;
    }
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const minR = this.previewMode ? 7 : 9;
    const maxR = this.previewMode ? 24 : 28;
    this.radius = clamp(this.radius * Math.exp(e.deltaY * 0.0011), minR, maxR);
    this.userMoved = true;
  };

  private adaptQuality(dt: number): void {
    if (this.quality !== 'auto' || this.previewMode) return;
    this.frames += 1;
    this.fpsTime += dt;
    if (this.fpsTime < 2.5) return;
    const fps = this.frames / this.fpsTime;
    this.frames = 0;
    this.fpsTime = 0;
    if (fps < 43 && this.degrade < 2) {
      this.degrade += 1;
      if (this.degrade === 1) {
        this.renderer.shadowMap.enabled = false;
        this.scene.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (mesh.isMesh) {
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => { if (m) m.needsUpdate = true; });
          }
        });
        this.renderer.setPixelRatio(Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 1.2));
      } else {
        this.renderer.setPixelRatio(0.85);
      }
      this.renderer.setSize(this.width, this.height, false);
    }
  }

  resize(): void {
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || this.container.clientWidth || this.width));
    const h = Math.max(1, Math.round(rect.height || this.container.clientHeight || this.height));
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (!this.previewMode && !this.userMoved) this.baseTheta = w / h < 0.85 ? 1.22 : 0;
  }

  /** World anchor above a unit's head for DOM nameplates. */
  anchorFor(id: string): { x: number; y: number; z: number; visible: boolean } | null {
    const e = this.entities.get(id);
    if (!e) return null;
    return { x: e.root.position.x, y: e.model.topY + 0.32, z: e.root.position.z, visible: e.root.visible && !e.dead };
  }

  /** World point near a unit's chest for floating combat text. */
  floatPointFor(id: string, fallbackX: number, fallbackZ: number): { x: number; y: number; z: number } {
    const e = this.entities.get(id);
    if (e) return { x: e.root.position.x, y: clamp(e.model.topY * 0.62, 1.0, 2.9), z: e.root.position.z };
    return { x: fallbackX, y: 1.8, z: fallbackZ };
  }

  project(x: number, y: number, z: number): { x: number; y: number; visible: boolean } {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * this.width, y: (-v.y * 0.5 + 0.5) * this.height, visible: v.z > -1 && v.z < 1 };
  }

  render(): void {
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('pointerleave', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.ro?.disconnect();
    this.clearFx();
    this.clearEntities();
    this.env.dispose();
    this.renderer.dispose();
    if (this.canvas.parentElement === this.container) this.container.removeChild(this.canvas);
  }
}
