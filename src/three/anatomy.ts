import * as THREE from 'three';
import type { UnitDef } from '../game/types';
import type { AnatomyDef, HeadId, ArmId, LimbId, TailId, BackId } from '../game/roster/anatomySpec';
import type { Rig } from './models';

/**
 * Procedural anatomy model builder for the 900-form roster.
 * Every form carries an AnatomyDef (frame, head, back features, tail, arms, legs, surface, palette, seed).
 * buildAnatomyModel(def) returns a Rig whose groups are animated by BattleScene.
 */

export interface AnatomyBuild {
  rig: Rig;
  mats: THREE.MeshStandardMaterial[];
  glowMats: THREE.MeshStandardMaterial[];
}

type V3 = [number, number, number];

const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 8, 6),
  sphereLo: new THREE.SphereGeometry(1, 6, 4),
  cone: new THREE.ConeGeometry(1, 1, 6),
  cone4: new THREE.ConeGeometry(1, 1, 4),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 7),
  cylLo: new THREE.CylinderGeometry(1, 1, 1, 5),
  taper: new THREE.CylinderGeometry(0.62, 1, 1, 7),
  ico: new THREE.IcosahedronGeometry(1, 0),
  octa: new THREE.OctahedronGeometry(1, 0),
  dodeca: new THREE.DodecahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.16, 5, 12),
  torusThin: new THREE.TorusGeometry(1, 0.07, 4, 12),
  torusArc: new THREE.TorusGeometry(1, 0.2, 5, 9, Math.PI * 1.45),
};
type GeoKey = keyof typeof G;

const WING_GEO = (() => {
  const geo = new THREE.BufferGeometry();
  const v = new Float32Array([0, 0, 0, 0.5, 0.62, -0.05, 1.25, 0.34, -0.1, 0.92, -0.18, -0.06, 0.3, -0.36, -0.02]);
  geo.setAttribute('position', new THREE.BufferAttribute(v, 3));
  geo.setIndex([0, 1, 2, 0, 2, 4, 2, 3, 4]);
  geo.computeVertexNormals();
  return geo;
})();

const FIN_GEO = (() => {
  const geo = new THREE.BufferGeometry();
  const v = new Float32Array([0, 0, 0, 0.95, 0.55, -0.12, 1.0, -0.1, 0, 0.4, -0.28, 0]);
  geo.setAttribute('position', new THREE.BufferAttribute(v, 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.computeVertexNormals();
  return geo;
})();

const KITE_GEO = (() => {
  const geo = new THREE.BufferGeometry();
  const v = new Float32Array([0, 0, 0.42, 1.25, 0, 0.16, 1.05, 0, -0.3, 0.2, 0, -0.42]);
  geo.setAttribute('position', new THREE.BufferAttribute(v, 3));
  geo.setIndex([0, 1, 3, 1, 2, 3]);
  geo.computeVertexNormals();
  return geo;
})();

function P(parent: THREE.Object3D, geo: GeoKey, material: THREE.Material, pos: V3, scale: V3, rot?: V3, cast = true): THREE.Mesh {
  const m = new THREE.Mesh(G[geo], material);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = cast;
  m.receiveShadow = cast;
  parent.add(m);
  return m;
}

function fin(parent: THREE.Object3D, material: THREE.Material, pos: V3, scale: V3, rot: V3, geo: THREE.BufferGeometry = FIN_GEO): THREE.Mesh {
  const m = new THREE.Mesh(geo, material);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function grp(parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function makeRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgb(hex: string, f: number): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(f);
  return `#${c.getHexString()}`;
}

function mixColor(a: string, b: string, t: number): string {
  const c = new THREE.Color(a).lerp(new THREE.Color(b), t);
  return `#${c.getHexString()}`;
}

interface MSet {
  primary: THREE.MeshStandardMaterial;
  secondary: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  light: THREE.MeshStandardMaterial;
  glow: THREE.MeshStandardMaterial;
  glowSoft: THREE.MeshStandardMaterial;
  bone: THREE.MeshStandardMaterial;
  membrane: THREE.MeshStandardMaterial;
  mats: THREE.MeshStandardMaterial[];
  glowMats: THREE.MeshStandardMaterial[];
}

function std(color: string, o: { rough?: number; metal?: number; emissive?: string; ei?: number; opacity?: number; double?: boolean } = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: o.rough ?? 0.76,
    metalness: o.metal ?? 0.08,
    flatShading: true,
    emissive: new THREE.Color(o.emissive ?? '#000000'),
    emissiveIntensity: o.ei ?? 0,
    transparent: (o.opacity ?? 1) < 1,
    opacity: o.opacity ?? 1,
    side: o.double ? THREE.DoubleSide : THREE.FrontSide,
  });
  m.userData.baseEmissive = m.emissive.clone();
  m.userData.baseEI = m.emissiveIntensity;
  return m;
}

function makeMaterials(a: AnatomyDef): MSet {
  const mats: THREE.MeshStandardMaterial[] = [];
  const glowMats: THREE.MeshStandardMaterial[] = [];
  const reg = (m: THREE.MeshStandardMaterial, glow = false): THREE.MeshStandardMaterial => {
    mats.push(m);
    if (glow) glowMats.push(m);
    return m;
  };
  const ghost = a.ghost;
  const misty = a.surface === 'mist';
  const blobby = a.frame === 'amoeba' || a.frame === 'floating' || a.frame === 'drifter';
  const op = ghost ? (misty ? 0.5 : 0.72) : blobby && a.surface === 'ooze' ? 0.88 : 1;
  const primary = reg(std(a.primary, { rough: 0.78, opacity: op, emissive: ghost ? a.primary : undefined, ei: ghost ? 0.38 : 0 }));
  const secondary = reg(std(a.secondary, { rough: 0.86, opacity: ghost ? Math.min(1, op + 0.08) : 1, emissive: ghost ? a.secondary : undefined, ei: ghost ? 0.25 : 0 }));
  const accent = reg(std(a.accent, { rough: 0.48, metal: 0.35 }));
  const dark = reg(std(rgb(a.secondary, 0.55), { rough: 0.9, opacity: ghost ? 0.8 : 1 }));
  const light = reg(std(rgb(a.primary, 1.28), { rough: 0.68 }));
  const glow = reg(std(a.glow, { rough: 0.25, emissive: a.glow, ei: 2.4 }), true);
  const glowSoft = reg(std(a.glow, { rough: 0.35, emissive: a.glow, ei: 1.2, opacity: 0.55 }), true);
  const bone = reg(std('#d8d2bd', { rough: 0.8 }));
  const membrane = reg(std(mixColor(a.accent, a.primary, 0.45), { rough: 0.82, double: true, opacity: ghost ? 0.6 : 0.95, emissive: ghost ? a.primary : undefined, ei: ghost ? 0.3 : 0 }));
  return { primary, secondary, accent, dark, light, glow, glowSoft, bone, membrane, mats, glowMats };
}

interface Ctx {
  def: UnitDef;
  a: AnatomyDef;
  M: MSet;
  rng: () => number;
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  legL?: THREE.Group;
  legR?: THREE.Group;
  legs: THREE.Group[];
  armL?: THREE.Group;
  armR?: THREE.Group;
  wingsL?: THREE.Group;
  wingsR?: THREE.Group;
  tail?: THREE.Group;
}

function eye(parent: THREE.Object3D, M: MSet, x: number, y: number, z: number, r: number, socket = true): void {
  if (socket) P(parent, 'sphere', M.dark, [x, y, z - r * 0.35], [r * 1.45, r * 1.45, r * 0.9], undefined, false);
  P(parent, 'sphere', M.glow, [x, y, z + r * 0.35], [r, r * 0.86, r * 0.7], undefined, false);
}

// ————————————————————————— Heads —————————————————————————

function populateHead(h: THREE.Group, c: Ctx): number {
  const M = c.M, a = c.a, rng = c.rng;
  switch (a.head as HeadId) {
    case 'tusked': {
      P(h, 'sphere', M.primary, [0, 0.08, 0.0], [0.27, 0.24, 0.28]);
      P(h, 'box', M.primary, [0, -0.02, 0.22], [0.32, 0.22, 0.24]);
      P(h, 'box', M.secondary, [0, -0.14, 0.2], [0.28, 0.07, 0.2]);
      P(h, 'box', M.primary, [0, 0.16, 0.26], [0.22, 0.1, 0.18]);
      for (const s of [-1, 1]) {
        P(h, 'cyl', M.bone, [s * 0.17, -0.06, 0.26], [0.05, 0.28, 0.05], [-0.25, 0, -s * 0.38]);
        P(h, 'cone', M.bone, [s * 0.26, 0.12, 0.32], [0.05, 0.3, 0.05], [-0.45, 0, -s * 0.5]);
        P(h, 'cone', M.bone, [s * 0.11, -0.06, 0.34], [0.028, 0.12, 0.028], [-0.1, 0, -s * 0.1]);
      }
      P(h, 'box', M.secondary, [0, 0.27, 0.06], [0.3, 0.06, 0.18], [0.15, 0, 0]);
      eye(h, M, -0.13, 0.13, 0.27, 0.045); eye(h, M, 0.13, 0.13, 0.27, 0.045);
      return 2;
    }
    case 'beak': {
      P(h, 'sphere', M.primary, [0, 0.08, 0.04], [0.25, 0.24, 0.27]);
      P(h, 'cone', M.accent, [0, 0.03, 0.38], [0.115, 0.34, 0.1], [1.85, 0, 0]);
      P(h, 'cone', M.dark, [0, -0.09, 0.31], [0.085, 0.22, 0.075], [1.75, 0, 0]);
      P(h, 'box', M.secondary, [0, 0.21, 0.1], [0.3, 0.06, 0.2], [0.25, 0, 0]);
      for (let i = 0; i < 3; i++) P(h, 'cone', M.accent, [0, 0.3 + i * 0.02, -0.06 - i * 0.08], [0.045, 0.22, 0.04], [-0.7 - i * 0.25, 0, 0]);
      eye(h, M, -0.14, 0.13, 0.2, 0.05); eye(h, M, 0.14, 0.13, 0.2, 0.05);
      return 2;
    }
    case 'antler': {
      P(h, 'sphere', M.primary, [0, 0.06, 0.06], [0.23, 0.22, 0.26]);
      P(h, 'box', M.primary, [0, -0.02, 0.3], [0.16, 0.15, 0.26]);
      P(h, 'box', M.secondary, [0, -0.1, 0.3], [0.13, 0.05, 0.22]);
      for (const s of [-1, 1]) {
        P(h, 'cone', M.secondary, [s * 0.24, 0.14, 0.0], [0.06, 0.2, 0.04], [-0.2, 0, -s * 1.3]);
        P(h, 'cyl', M.bone, [s * 0.13, 0.34, -0.02], [0.04, 0.42, 0.04], [-0.2, 0, -s * 0.42]);
        const tines = 2 + (rng() < 0.6 ? 1 : 0);
        for (let i = 0; i < tines; i++) {
          const t = 0.25 + i * 0.2;
          P(h, 'cone', M.bone, [s * (0.13 + t * 0.52), 0.3 + t * 0.5, -0.04 - t * 0.15], [0.03, 0.26, 0.03], [-0.35, 0, -s * 1.05]);
          P(h, 'cone', M.bone, [s * (0.18 + t * 0.42), 0.34 + t * 0.4, 0.02], [0.024, 0.18, 0.024], [-0.15, 0, s * 0.25]);
        }
      }
      eye(h, M, -0.12, 0.1, 0.24, 0.05); eye(h, M, 0.12, 0.1, 0.24, 0.05);
      P(h, 'sphere', M.dark, [0, 0.02, 0.43], [0.04, 0.03, 0.03]);
      return 2;
    }
    case 'horned': {
      P(h, 'sphere', M.primary, [0, 0.1, 0.0], [0.26, 0.24, 0.26]);
      P(h, 'box', M.primary, [0, -0.01, 0.26], [0.24, 0.19, 0.28]);
      P(h, 'box', M.secondary, [0, -0.13, 0.24], [0.21, 0.07, 0.24], [0.15, 0, 0]);
      for (const s of [-1, 1]) {
        P(h, 'cone', M.bone, [s * 0.17, 0.3, 0.02], [0.075, 0.32, 0.075], [-0.35, 0, -s * 0.6]);
        P(h, 'cone', M.bone, [s * 0.31, 0.5, -0.08], [0.05, 0.3, 0.05], [-0.6, 0, -s * 1.0]);
        P(h, 'cone', M.bone, [s * 0.07, -0.03, 0.4], [0.028, 0.1, 0.028], [2.9, 0, -s * 0.25]);
      }
      P(h, 'cone', M.accent, [0, 0.1, 0.4], [0.055, 0.16, 0.055], [0.9, 0, 0]);
      P(h, 'box', M.secondary, [0, 0.24, 0.16], [0.3, 0.05, 0.14], [0.25, 0, 0]);
      eye(h, M, -0.125, 0.16, 0.24, 0.045); eye(h, M, 0.125, 0.16, 0.24, 0.045);
      return 2;
    }
    case 'frilled': {
      P(h, 'sphere', M.primary, [0, 0.08, 0.12], [0.21, 0.2, 0.25]);
      P(h, 'box', M.primary, [0, 0.0, 0.34], [0.19, 0.15, 0.22]);
      P(h, 'box', M.secondary, [0, -0.11, 0.3], [0.16, 0.06, 0.2], [0.15, 0, 0]);
      const n = 7 + (rng() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const ang = -1.35 + (i / (n - 1)) * 2.7;
        P(h, 'cone', i % 2 ? M.accent : M.secondary, [Math.sin(ang) * 0.3, 0.1 + Math.cos(ang) * 0.3, -0.1 - Math.abs(Math.sin(ang)) * 0.05], [0.075, 0.36 + Math.cos(ang) * 0.08, 0.035], [-0.35, 0, -ang]);
      }
      for (const s of [-1, 1]) for (let j = 0; j < 2; j++) P(h, 'cone', M.secondary, [s * (0.27 + j * 0.07), 0.02 - j * 0.12, -0.02], [0.06, 0.26, 0.03], [-0.2, 0, -s * (1.45 + j * 0.35)]);
      eye(h, M, -0.11, 0.13, 0.28, 0.05); eye(h, M, 0.11, 0.13, 0.28, 0.05);
      return 2;
    }
    case 'hooded': {
      P(h, 'cone', M.secondary, [0, 0.12, -0.03], [0.34, 0.52, 0.36], [-0.2, 0, 0]);
      P(h, 'cone', M.accent, [0, 0.36, -0.16], [0.11, 0.32, 0.11], [-0.85, 0, 0]);
      P(h, 'sphere', M.dark, [0, 0.03, 0.2], [0.2, 0.2, 0.12]);
      P(h, 'torus', M.accent, [0, 0.03, 0.26], [0.21, 0.22, 0.1]);
      P(h, 'sphere', M.secondary, [0, -0.2, 0.0], [0.32, 0.14, 0.3]);
      eye(h, M, -0.075, 0.06, 0.32, 0.045, false); eye(h, M, 0.075, 0.06, 0.32, 0.045, false);
      return 2;
    }
    case 'skull': {
      P(h, 'sphere', M.bone, [0, 0.1, 0.04], [0.26, 0.25, 0.28]);
      P(h, 'box', M.bone, [0, -0.04, 0.26], [0.2, 0.12, 0.26]);
      P(h, 'box', M.bone, [0, -0.16, 0.2], [0.17, 0.06, 0.24], [0.12, 0, 0]);
      P(h, 'box', M.dark, [0, -0.1, 0.36], [0.13, 0.03, 0.04]);
      for (const s of [-1, 1]) {
        P(h, 'sphere', M.dark, [s * 0.105, 0.1, 0.24], [0.08, 0.085, 0.05]);
        eye(h, M, s * 0.105, 0.1, 0.27, 0.035, false);
        P(h, 'box', M.bone, [s * 0.19, -0.02, 0.1], [0.06, 0.06, 0.2]);
        P(h, 'cone', M.bone, [s * 0.2, 0.3, 0.0], [0.05, 0.2, 0.05], [-0.4, 0, -s * 0.7]);
      }
      for (let i = 0; i < 4; i++) P(h, 'cone', M.bone, [(i - 1.5) * 0.045, -0.09, 0.38], [0.02, 0.08, 0.02], [Math.PI, 0, 0]);
      P(h, 'cone', M.dark, [0, 0.02, 0.38], [0.035, 0.05, 0.03], [1.4, 0, 0]);
      return 2;
    }
    case 'eyeless': {
      P(h, 'sphere', M.primary, [0, 0.07, 0.06], [0.26, 0.25, 0.28]);
      P(h, 'box', M.primary, [0, -0.03, 0.3], [0.2, 0.17, 0.2]);
      P(h, 'box', M.glow, [0, 0.12, 0.33], [0.24, 0.035, 0.035], undefined, false);
      P(h, 'box', M.glow, [0, 0.23, 0.2], [0.03, 0.16, 0.04], [0.5, 0, 0], false);
      P(h, 'box', M.dark, [0, -0.07, 0.41], [0.14, 0.025, 0.03]);
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) P(h, 'cone', M.secondary, [s * (0.24 + j * 0.02), 0.02 - j * 0.06, 0.02], [0.035, 0.16, 0.035], [-0.2, 0, -s * (1.3 + j * 0.2)]);
      P(h, 'cone', M.accent, [0, 0.33, -0.04], [0.06, 0.18, 0.06], [-0.4, 0, 0]);
      return 0;
    }
    case 'manyEye': {
      P(h, 'sphere', M.primary, [0, 0.07, 0.03], [0.27, 0.26, 0.28]);
      P(h, 'box', M.primary, [0, -0.06, 0.24], [0.2, 0.14, 0.2]);
      P(h, 'box', M.secondary, [0, -0.14, 0.2], [0.17, 0.05, 0.18], [0.15, 0, 0]);
      const n = Math.max(4, Math.min(10, a.eyes || 4));
      eye(h, M, 0, 0.16, 0.3, 0.075, true);
      for (let i = 1; i < n; i++) {
        const ang = ((i - 1) / Math.max(1, n - 1)) * Math.PI * 1.5 - Math.PI * 0.75;
        const rr = i < 4 ? 0.135 : 0.2;
        const x = Math.sin(ang) * rr, y = Math.max(-0.02, 0.12 + Math.cos(ang) * rr * 0.8);
        eye(h, M, x, y, 0.24 - Math.abs(x) * 0.25, 0.038 + (i % 3) * 0.009, true);
      }
      for (let i = 0; i < 3; i++) P(h, 'cone', M.accent, [(i - 1) * 0.1, 0.32, -0.04], [0.035, 0.15, 0.035], [-0.35, 0, -(i - 1) * 0.3]);
      return n;
    }
    case 'lantern': {
      P(h, 'sphere', M.primary, [0, 0.05, 0.02], [0.25, 0.24, 0.27]);
      P(h, 'box', M.primary, [0, -0.02, 0.26], [0.24, 0.14, 0.24]);
      P(h, 'box', M.secondary, [0, -0.15, 0.22], [0.22, 0.07, 0.24], [0.24, 0, 0]);
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.05;
        P(h, 'cone', M.bone, [x, -0.03, 0.36], [0.024, 0.13, 0.024], [Math.PI - 0.1, 0, 0]);
        if (i % 2 === 0) P(h, 'cone', M.bone, [x, -0.1, 0.34], [0.02, 0.1, 0.02], [0.2, 0, 0]);
      }
      P(h, 'cyl', M.accent, [0, 0.3, 0.1], [0.022, 0.3, 0.022], [0.5, 0, 0]);
      P(h, 'cyl', M.accent, [0, 0.45, 0.3], [0.02, 0.3, 0.02], [1.2, 0, 0]);
      P(h, 'sphere', M.glow, [0, 0.42, 0.46], [0.085, 0.085, 0.085], undefined, false);
      P(h, 'sphere', M.glowSoft, [0, 0.42, 0.46], [0.15, 0.15, 0.15], undefined, false);
      eye(h, M, -0.13, 0.15, 0.2, 0.04); eye(h, M, 0.13, 0.15, 0.2, 0.04);
      return 2;
    }
    case 'flower': {
      P(h, 'sphere', M.dark, [0, 0.05, -0.06], [0.2, 0.2, 0.1]);
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 + 0.5;
        P(h, 'cone', M.secondary, [Math.sin(ang) * 0.2, 0.05 + Math.cos(ang) * 0.2, -0.1], [0.07, 0.24, 0.035], [-0.4, 0, -ang]);
      }
      P(h, 'sphere', M.glowSoft, [0, 0.05, 0.1], [0.18, 0.18, 0.16], undefined, false);
      P(h, 'sphere', M.glow, [0, 0.05, 0.14], [0.12, 0.12, 0.1], undefined, false);
      const n = 6 + (rng() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + 0.2;
        P(h, 'sphere', i % 2 ? M.accent : M.light, [Math.sin(ang) * 0.24, 0.05 + Math.cos(ang) * 0.24, 0.0], [0.16, 0.075, 0.055], [0, 0, Math.PI / 2 - ang]);
      }
      eye(h, M, -0.05, 0.07, 0.22, 0.03, false); eye(h, M, 0.05, 0.07, 0.22, 0.03, false);
      return 2;
    }
    case 'hammer': {
      P(h, 'cyl', M.secondary, [0, 0.02, 0.0], [0.09, 0.26, 0.09]);
      P(h, 'box', M.primary, [0, 0.14, 0.1], [0.8, 0.22, 0.26]);
      P(h, 'box', M.accent, [-0.38, 0.14, 0.1], [0.08, 0.27, 0.31]);
      P(h, 'box', M.accent, [0.38, 0.14, 0.1], [0.08, 0.27, 0.31]);
      P(h, 'box', M.secondary, [0, 0.27, 0.12], [0.6, 0.05, 0.2], [0.1, 0, 0]);
      P(h, 'box', M.dark, [0, 0.015, 0.22], [0.3, 0.035, 0.04]);
      eye(h, M, -0.15, 0.15, 0.24, 0.055); eye(h, M, 0.15, 0.15, 0.24, 0.055);
      for (const s of [-1, 1]) P(h, 'cone', M.glow, [s * 0.33, 0.05, 0.2], [0.05, 0.1, 0.05], [Math.PI, 0, 0], false);
      return 2;
    }
    case 'split': {
      for (const s of [-1, 1]) {
        const g = grp(h, s * 0.13, 0.04, 0.04);
        g.rotation.y = s * 0.22;
        g.rotation.z = -s * 0.1;
        P(g, 'box', M.primary, [0, 0, 0.06], [0.17, 0.21, 0.3]);
        P(g, 'cone', M.primary, [0, 0.13, -0.02], [0.09, 0.16, 0.1], [-0.3, 0, 0]);
        P(g, 'cone', M.accent, [-s * 0.05, -0.08, 0.26], [0.05, 0.24, 0.05], [1.9, 0, -s * 0.25]);
        P(g, 'cone', M.secondary, [s * 0.09, 0.2, -0.04], [0.04, 0.16, 0.04], [-0.4, 0, -s * 0.5]);
        eye(g, M, -0.055, 0.07, 0.22, 0.036); eye(g, M, 0.055, 0.07, 0.22, 0.036);
      }
      P(h, 'sphere', M.dark, [0, 0.0, 0.02], [0.12, 0.14, 0.12]);
      return 4;
    }
    case 'visor': {
      P(h, 'sphere', M.accent, [0, 0.08, 0.02], [0.27, 0.26, 0.28]);
      P(h, 'box', M.secondary, [0, -0.03, 0.22], [0.24, 0.2, 0.16]);
      P(h, 'box', M.glow, [0, 0.09, 0.3], [0.26, 0.045, 0.04], undefined, false);
      P(h, 'box', M.dark, [0, 0.17, 0.26], [0.28, 0.04, 0.08]);
      P(h, 'box', M.accent, [0, 0.33, 0.0], [0.06, 0.18, 0.36], [-0.15, 0, 0]);
      for (const s of [-1, 1]) {
        P(h, 'box', M.accent, [s * 0.21, -0.06, 0.08], [0.06, 0.22, 0.2]);
        P(h, 'box', M.glow, [s * 0.1, -0.07, 0.3], [0.045, 0.03, 0.03], undefined, false);
        P(h, 'cone', M.accent, [s * 0.16, 0.3, 0.0], [0.04, 0.2, 0.04], [-0.3, 0, -s * 0.4]);
      }
      return 2;
    }
    case 'spined': {
      P(h, 'sphere', M.primary, [0, 0.06, 0.02], [0.25, 0.24, 0.27]);
      P(h, 'box', M.primary, [0, -0.03, 0.26], [0.2, 0.16, 0.22]);
      P(h, 'box', M.secondary, [0, -0.13, 0.22], [0.17, 0.06, 0.2], [0.15, 0, 0]);
      const n = 9 + Math.floor(rng() * 3);
      for (let i = 0; i < n; i++) {
        const ang = -1.7 + (i / (n - 1)) * 3.4;
        P(h, 'cone', i % 2 ? M.accent : M.secondary, [Math.sin(ang) * 0.24, 0.08 + Math.cos(ang) * 0.24, -0.03], [0.055, 0.26, 0.055], [-0.3, 0, -ang]);
      }
      for (const s of [-1, 1]) {
        P(h, 'cone', M.secondary, [s * 0.23, -0.02, 0.1], [0.04, 0.2, 0.04], [-0.1, 0, -s * 1.4]);
        P(h, 'cone', M.bone, [s * 0.06, -0.06, 0.36], [0.022, 0.08, 0.022], [0.2, 0, -s * 0.2]);
      }
      eye(h, M, -0.115, 0.1, 0.24, 0.045); eye(h, M, 0.115, 0.1, 0.24, 0.045);
      return 2;
    }
    case 'maw':
    default: {
      P(h, 'sphere', M.primary, [0, 0.08, 0.02], [0.26, 0.24, 0.28]);
      P(h, 'box', M.primary, [0, 0.04, 0.28], [0.24, 0.15, 0.24]);
      P(h, 'box', M.secondary, [0, 0.2, 0.18], [0.32, 0.07, 0.16], [0.2, 0, 0]);
      P(h, 'box', M.secondary, [0, -0.13, 0.24], [0.23, 0.07, 0.24], [0.2, 0, 0]);
      const nt = 4 + (rng() < 0.5 ? 1 : 0);
      for (let i = 0; i < nt; i++) {
        const x = (i / (nt - 1) - 0.5) * 0.18;
        P(h, 'cone', M.bone, [x, -0.035, 0.36 + (i % 2) * 0.02], [0.028, 0.1, 0.028], [Math.PI - 0.15, 0, 0]);
        if (i % 2 === 0) P(h, 'cone', M.bone, [x * 0.9, -0.075, 0.34], [0.024, 0.08, 0.024], [0.15, 0, 0]);
      }
      P(h, 'cone', M.secondary, [-0.13, 0.26, -0.02], [0.06, 0.16, 0.06], [-0.3, 0, 0.35]);
      P(h, 'cone', M.secondary, [0.13, 0.26, -0.02], [0.06, 0.16, 0.06], [-0.3, 0, -0.35]);
      eye(h, M, -0.115, 0.14, 0.24, 0.05); eye(h, M, 0.115, 0.14, 0.24, 0.05);
      return 2;
    }
  }
}

function addExtraEyes(holder: THREE.Group, c: Ctx, s: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.07 * s;
    eye(holder, c.M, x, 0.25 * s, 0.17 * s, 0.04 * s, true);
  }
}

function addCrown(holder: THREE.Group, c: Ctx, s: number): void {
  const M = c.M;
  const g = grp(holder, 0, 0.33 * s, 0.0);
  P(g, 'cyl', M.accent, [0, 0.02 * s, 0], [0.16 * s, 0.05 * s, 0.16 * s]);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const big = i === 0 ? 1.35 : 1;
    P(g, 'cone', M.accent, [Math.sin(ang) * 0.12 * s, (0.1 + (i === 0 ? 0.03 : 0)) * s * big, Math.cos(ang) * 0.12 * s], [0.032 * s, 0.17 * s * big, 0.032 * s]);
    if (i % 2 === 0) P(g, 'sphere', M.glow, [Math.sin(ang) * 0.12 * s, 0.03 * s, Math.cos(ang) * 0.12 * s], [0.028 * s, 0.028 * s, 0.028 * s], undefined, false);
  }
}

function addHalo(holder: THREE.Group, c: Ctx, y: number, s: number): void {
  const r = 0.3 * s;
  P(holder, 'torus', c.M.glowSoft, [0, y, 0], [r, r, r], [Math.PI / 2, 0, 0], false);
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.4;
    P(holder, 'octa', c.M.glow, [Math.sin(ang) * r * 1.15, y + 0.02 * s, Math.cos(ang) * r * 1.15], [0.035 * s, 0.07 * s, 0.035 * s], [0, ang, 0], false);
  }
}

function addBigHorns(holder: THREE.Group, c: Ctx, s: number): void {
  const M = c.M;
  for (const side of [-1, 1]) {
    P(holder, 'cone', M.bone, [side * 0.17 * s, 0.32 * s, 0.0], [0.08 * s, 0.36 * s, 0.08 * s], [-0.35, 0, -side * 0.55]);
    P(holder, 'cone', M.bone, [side * 0.36 * s, 0.56 * s, -0.1 * s], [0.052 * s, 0.34 * s, 0.052 * s], [-0.7, 0, -side * 0.95]);
  }
}

function addAntlers(holder: THREE.Group, c: Ctx, s: number): void {
  const M = c.M;
  for (const side of [-1, 1]) {
    P(holder, 'cyl', M.bone, [side * 0.13 * s, 0.36 * s, 0.0], [0.035 * s, 0.4 * s, 0.035 * s], [-0.2, 0, -side * 0.42]);
    for (let i = 0; i < 3; i++) {
      const t = 0.22 + i * 0.24;
      P(holder, 'cone', M.bone, [side * (0.13 + t * 0.5) * s, (0.34 + t * 0.48) * s, (-0.03 - t * 0.14) * s], [0.028 * s, (0.24 + (i === 1 ? 0.08 : 0)) * s, 0.028 * s], [-0.35, 0, -side * 1.0]);
    }
    P(holder, 'cone', M.bone, [side * 0.4 * s, 0.66 * s, -0.12 * s], [0.03 * s, 0.26 * s, 0.03 * s], [-0.5, 0, -side * 0.7]);
  }
}

function addAntennae(holder: THREE.Group, c: Ctx, s: number): void {
  const M = c.M;
  for (const side of [-1, 1]) {
    P(holder, 'cyl', M.secondary, [side * 0.09 * s, 0.34 * s, 0.26 * s], [0.018 * s, 0.3 * s, 0.018 * s], [0.75, 0, -side * 0.35]);
    P(holder, 'cyl', M.secondary, [side * 0.17 * s, 0.52 * s, 0.48 * s], [0.015 * s, 0.26 * s, 0.015 * s], [1.15, 0, -side * 0.45]);
    P(holder, 'sphere', M.glow, [side * 0.24 * s, 0.58 * s, 0.64 * s], [0.035 * s, 0.035 * s, 0.035 * s], undefined, false);
  }
}

interface HeadOpts {
  scale?: number;
  crown?: boolean;
  halo?: boolean;
  haloY?: number;
  bigHorns?: boolean;
}

function makeHead(c: Ctx, parent: THREE.Object3D, x: number, y: number, z: number, o: HeadOpts = {}): THREE.Group {
  const a = c.a;
  const holder = grp(parent, x, y, z);
  const s = o.scale ?? 1;
  let placed = 0;
  if (a.twinHead) {
    for (const sx of [-1, 1]) {
      const h = grp(holder, sx * 0.17, 0.02, 0);
      h.rotation.y = sx * 0.24;
      h.rotation.z = -sx * 0.14;
      h.scale.setScalar(s * 0.88);
      placed = populateHead(h, c);
    }
  } else {
    const h = grp(holder, 0, 0, 0);
    h.scale.setScalar(s);
    placed = populateHead(h, c);
  }
  if (a.eyes > placed && a.head !== 'eyeless') addExtraEyes(holder, c, s, Math.min(6, a.eyes - placed));
  if (o.bigHorns && a.head !== 'horned' && a.head !== 'antler' && a.head !== 'spined') addBigHorns(holder, c, s);
  if (a.crown && o.crown !== false) addCrown(holder, c, s);
  if ((a.halo || a.backs.includes('halo')) && o.halo !== false) addHalo(holder, c, (o.haloY ?? 0.38) * s, s);
  c.head = holder;
  return holder;
}

// ————————————————————————— Limbs —————————————————————————

interface LegOpts {
  len: number;
  thick?: number;
  type?: LimbId;
  splayZ?: number;
  splayY?: number;
}

function buildLeg(c: Ctx, parent: THREE.Object3D, x: number, y: number, z: number, o: LegOpts): THREE.Group {
  const M = c.M, len = o.len, th = o.thick ?? 1;
  const type = o.type ?? 'claw';
  const g = grp(parent, x, y, z);
  if (o.splayZ) g.rotation.z = o.splayZ;
  if (o.splayY) g.rotation.y = o.splayY;
  P(g, 'box', M.secondary, [0, -len * 0.3, 0], [0.17 * th, len * 0.56, 0.19 * th]);
  P(g, 'box', M.dark, [0, -len * 0.58, 0.01], [0.14 * th, len * 0.12, 0.16 * th]);
  if (type === 'root') {
    P(g, 'cone', M.dark, [0, -len * 0.72, 0], [0.13 * th, len * 0.56, 0.13 * th], [Math.PI, 0, 0]);
    P(g, 'cone', M.dark, [-0.1 * th, -len * 0.92, 0.08], [0.06, len * 0.22, 0.06], [Math.PI - 0.5, 0, 0.4]);
    P(g, 'cone', M.dark, [0.1 * th, -len * 0.92, 0.08], [0.06, len * 0.22, 0.06], [Math.PI - 0.5, 0, -0.4]);
    return g;
  }
  P(g, 'box', M.primary, [0, -len * 0.76, 0.01], [0.125 * th, len * 0.4, 0.145 * th]);
  const fy = -len * 0.96;
  switch (type) {
    case 'hoof':
      P(g, 'box', M.dark, [0, fy, 0.03], [0.2 * th, 0.1, 0.26 * th]);
      P(g, 'box', M.accent, [0, fy - 0.04, 0.1], [0.22 * th, 0.05, 0.12]);
      break;
    case 'talon':
      P(g, 'box', M.dark, [0, fy, 0.03], [0.18 * th, 0.07, 0.2 * th]);
      for (let i = -1; i <= 1; i++) P(g, 'cone', M.accent, [i * 0.07 * th, fy - 0.02, 0.17], [0.04 * th, 0.24 * th, 0.04 * th], [1.75, 0, -i * 0.25]);
      P(g, 'cone', M.accent, [0, fy - 0.02, -0.1], [0.035 * th, 0.18 * th, 0.035 * th], [-1.8, 0, 0]);
      break;
    case 'pincer':
      P(g, 'box', M.dark, [0, fy, 0.02], [0.2 * th, 0.08, 0.2 * th]);
      for (const s of [-1, 1]) P(g, 'cone', M.accent, [s * 0.08 * th, fy, 0.18], [0.05 * th, 0.22 * th, 0.05 * th], [1.75, 0, -s * 0.3]);
      break;
    case 'chain':
      P(g, 'torus', M.dark, [0, fy, 0.02], [0.11 * th, 0.11 * th, 0.16 * th], [Math.PI / 2, 0, 0]);
      P(g, 'torus', M.accent, [0, fy - 0.08, 0.02], [0.09 * th, 0.09 * th, 0.14 * th], [Math.PI / 2, 0.4, 0]);
      break;
    case 'fin':
      P(g, 'box', M.dark, [0, fy, 0.02], [0.16 * th, 0.07, 0.18 * th]);
      fin(g, M.membrane, [0, fy + 0.04, -0.02], [0.3 * th, 0.28 * th, 0.3 * th], [0.35, Math.PI / 2, 0.2]);
      break;
    case 'stub':
      P(g, 'cyl', M.dark, [0, fy + 0.02, 0.02], [0.16 * th, 0.1, 0.16 * th]);
      P(g, 'sphere', M.dark, [0, fy - 0.02, 0.04], [0.16 * th, 0.08, 0.2 * th]);
      break;
    case 'claw':
    default:
      P(g, 'box', M.dark, [0, fy, 0.03], [0.2 * th, 0.09, 0.24 * th]);
      for (let i = -1; i <= 1; i++) P(g, 'cone', M.bone, [i * 0.07 * th, fy - 0.01, 0.18], [0.045 * th, 0.2 * th, 0.045 * th], [1.8, 0, -i * 0.3]);
      break;
  }
  return g;
}

function addLeg(c: Ctx, parent: THREE.Object3D, x: number, y: number, z: number, o: LegOpts): THREE.Group {
  const g = buildLeg(c, parent, x, y, z, o);
  c.legs.push(g);
  return g;
}

function buildArm(c: Ctx, parent: THREE.Object3D, side: number, x: number, y: number, z: number, type: ArmId, o: { len?: number; thick?: number } = {}): THREE.Group {
  const M = c.M;
  const len = o.len ?? 0.8;
  const th = o.thick ?? 1;
  const g = grp(parent, side * x, y, z);
  g.rotation.z = side * 0.14;
  P(g, 'sphere', M.accent, [0, 0, 0], [0.15 * th, 0.14 * th, 0.16 * th]);
  if (type === 'tendrils') {
    for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * 0.09 * th;
      const oz = i === 1 ? 0.07 : -0.05;
      P(g, 'cyl', M.secondary, [ox, -len * 0.25, oz], [0.05 * th, len * 0.5, 0.05 * th], [0.1 * (i - 1), 0, 0.15 * (i - 1)]);
      P(g, 'cyl', M.primary, [ox * 1.35, -len * 0.63, oz + 0.06], [0.036 * th, len * 0.36, 0.036 * th], [0.25, 0, 0.28 * (i - 1)]);
      P(g, 'cone', M.glowSoft, [ox * 1.55, -len * 0.87, oz + 0.1], [0.045 * th, len * 0.22, 0.045 * th], [Math.PI, 0, 0], false);
    }
    return g;
  }
  P(g, 'box', M.secondary, [0, -len * 0.22, 0], [0.17 * th, len * 0.44, 0.19 * th]);
  P(g, 'sphere', M.primary, [0, -len * 0.45, 0.01], [0.125 * th, 0.125 * th, 0.125 * th]);
  P(g, 'box', M.secondary, [0, -len * 0.66, 0.02], [0.175 * th, len * 0.38, 0.195 * th]);
  const hy = -len * 0.86;
  const hz = 0.03;
  switch (type) {
    case 'claws':
      P(g, 'sphere', M.primary, [0, hy, hz], [0.15 * th, 0.13 * th, 0.16 * th]);
      for (let i = 0; i < 3; i++) P(g, 'cone', M.bone, [(i - 1) * 0.085 * th, hy - 0.08 * th, hz + 0.09], [0.045 * th, 0.24 * th, 0.045 * th], [2.5, 0, -(i - 1) * 0.25]);
      break;
    case 'hands':
      P(g, 'sphere', M.primary, [0, hy, hz], [0.16 * th, 0.17 * th, 0.16 * th]);
      P(g, 'box', M.accent, [0, hy - 0.08 * th, hz + 0.03], [0.23 * th, 0.06 * th, 0.2 * th]);
      break;
    case 'blades':
      P(g, 'cyl', M.dark, [0, hy + 0.02, hz], [0.05 * th, 0.26 * th, 0.05 * th]);
      P(g, 'box', M.accent, [0, hy - 0.1 * th, hz], [0.3 * th, 0.06 * th, 0.09 * th]);
      P(g, 'box', M.light, [0, hy - 0.1 * th - len * 0.5, hz + 0.04], [0.11 * th, len * 0.95, 0.045 * th]);
      P(g, 'cone', M.light, [0, hy - 0.1 * th - len * 0.98, hz + 0.04], [0.07 * th, 0.22 * th, 0.035 * th], [Math.PI, 0, 0]);
      P(g, 'box', M.glow, [0, hy - 0.1 * th - len * 0.5, hz + 0.07], [0.03 * th, len * 0.7, 0.02 * th], undefined, false);
      break;
    case 'scythes':
      P(g, 'cyl', M.dark, [0, hy - len * 0.32, hz], [0.05 * th, len * 0.8, 0.05 * th]);
      P(g, 'box', M.light, [0, hy - len * 0.68, hz + 0.26], [0.055 * th, 0.1 * th, 0.56]);
      P(g, 'cone', M.glow, [0, hy - len * 0.68, hz + 0.62], [0.055 * th, 0.3, 0.05 * th], [Math.PI / 2, 0, 0], false);
      P(g, 'box', M.accent, [0, hy + 0.02, hz], [0.2 * th, 0.07 * th, 0.1 * th]);
      break;
    case 'spikes':
      P(g, 'sphere', M.primary, [0, hy, hz], [0.17 * th, 0.16 * th, 0.17 * th]);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        P(g, 'cone', M.accent, [Math.cos(a) * 0.13 * th, hy - 0.03 * th, hz + Math.sin(a) * 0.13 * th + 0.04], [0.045 * th, 0.2 * th, 0.045 * th], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]);
      }
      P(g, 'cone', M.glow, [0, hy - 0.17 * th, hz + 0.04], [0.04 * th, 0.14 * th, 0.04 * th], [Math.PI, 0, 0], false);
      break;
    case 'pincers':
      P(g, 'box', M.primary, [0, hy, hz], [0.19 * th, 0.16 * th, 0.22 * th]);
      P(g, 'box', M.accent, [0, hy - 0.12 * th + 0.02, hz + 0.2], [0.1 * th, 0.1 * th, 0.36], [0.35, 0, 0]);
      P(g, 'cone', M.accent, [0, hy - 0.06 * th, hz + 0.42], [0.055 * th, 0.22, 0.055 * th], [1.9, 0, 0]);
      P(g, 'box', M.accent, [0, hy + 0.12 * th - 0.02, hz + 0.2], [0.1 * th, 0.1 * th, 0.36], [-0.35, 0, 0]);
      P(g, 'cone', M.accent, [0, hy + 0.06 * th, hz + 0.42], [0.055 * th, 0.22, 0.055 * th], [1.3, 0, 0]);
      P(g, 'sphere', M.glowSoft, [0, hy, hz + 0.26], [0.07 * th, 0.08 * th, 0.1], undefined, false);
      break;
    case 'fins':
      P(g, 'cyl', M.secondary, [0, hy, hz], [0.06 * th, 0.26 * th, 0.06 * th]);
      fin(g, M.membrane, [0, hy + 0.02, hz - 0.02], [0.55 * th, 0.55 * th, 0.55 * th], [0.25, Math.PI / 2 + 0.5, -0.4]);
      fin(g, M.membrane, [0, hy - 0.08, hz - 0.02], [0.4 * th, 0.4 * th, 0.4 * th], [0.25, Math.PI / 2 - 0.35, 0.35]);
      break;
    case 'none':
    default:
      P(g, 'sphere', M.primary, [0, hy, hz], [0.13 * th, 0.13 * th, 0.13 * th]);
      break;
  }
  return g;
}

// ————————————————————————— Tails —————————————————————————

function buildTail(c: Ctx, parent: THREE.Object3D, x: number, y: number, z: number, scale = 1): THREE.Group | undefined {
  const t = c.a.tail as TailId;
  const M = c.M;
  if (t === 'none') return undefined;
  const g = grp(parent, x, y, z);
  switch (t) {
    case 'whip': {
      P(g, 'cyl', M.secondary, [0, 0.02, -0.24 * scale], [0.065 * scale, 0.56 * scale, 0.065 * scale], [-1.35, 0, 0]);
      P(g, 'cyl', M.primary, [0, 0.18 * scale, -0.56 * scale], [0.05 * scale, 0.48 * scale, 0.05 * scale], [-1.15, 0, 0]);
      P(g, 'cone', M.glow, [0, 0.28 * scale, -0.84 * scale], [0.055 * scale, 0.34 * scale, 0.055 * scale], [-1.3, 0, 0], false);
      break;
    }
    case 'club': {
      P(g, 'cyl', M.secondary, [0, 0.03, -0.24 * scale], [0.075 * scale, 0.5 * scale, 0.075 * scale], [-1.35, 0, 0]);
      P(g, 'ico', M.dark, [0, 0.14 * scale, -0.62 * scale], [0.18 * scale, 0.18 * scale, 0.2 * scale]);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        P(g, 'cone', M.accent, [Math.cos(a) * 0.13 * scale, (0.14 + Math.sin(a) * 0.13) * scale, -0.62 * scale], [0.04 * scale, 0.16 * scale, 0.04 * scale], [0.3, 0, -a + Math.PI / 2]);
      }
      break;
    }
    case 'fin': {
      P(g, 'cyl', M.secondary, [0, 0.02, -0.14 * scale], [0.06 * scale, 0.3 * scale, 0.06 * scale], [-1.5, 0, 0]);
      fin(g, M.membrane, [0, 0.02 * scale, -0.12 * scale], [0.65 * scale, 0.65 * scale, 0.65 * scale], [0, Math.PI / 2, 0.5]);
      fin(g, M.membrane, [0, 0.0, -0.12 * scale], [0.6 * scale, 0.6 * scale, 0.6 * scale], [0, Math.PI / 2, -0.45]);
      fin(g, M.membrane, [0, 0.01 * scale, -0.12 * scale], [0.72 * scale, 0.55 * scale, 0.55 * scale], [0, Math.PI / 2, 0.02]);
      break;
    }
    case 'plume': {
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.24;
        P(g, 'sphere', i % 2 ? M.accent : M.light, [Math.sin(a) * 0.2 * scale, (0.06 + Math.cos(a) * 0.08) * scale, -0.34 * scale], [0.06 * scale, 0.04 * scale, 0.32 * scale], [-0.3, -a, 0]);
      }
      P(g, 'sphere', M.secondary, [0, 0.02 * scale, -0.12 * scale], [0.12 * scale, 0.1 * scale, 0.18 * scale]);
      break;
    }
    case 'stinger': {
      P(g, 'cyl', M.secondary, [0, 0.1 * scale, -0.2 * scale], [0.065 * scale, 0.36 * scale, 0.065 * scale], [-0.9, 0, 0]);
      P(g, 'cyl', M.secondary, [0, 0.32 * scale, -0.4 * scale], [0.05 * scale, 0.3 * scale, 0.05 * scale], [-0.35, 0, 0]);
      P(g, 'cone', M.glow, [0, 0.42 * scale, -0.5 * scale], [0.06 * scale, 0.34 * scale, 0.06 * scale], [2.2, 0, 0], false);
      P(g, 'sphere', M.accent, [0, 0.25 * scale, -0.32 * scale], [0.085 * scale, 0.085 * scale, 0.085 * scale]);
      break;
    }
    case 'twin': {
      for (const s of [-1, 1]) {
        P(g, 'cyl', M.secondary, [s * 0.1 * scale, 0.04 * scale, -0.22 * scale], [0.05 * scale, 0.44 * scale, 0.05 * scale], [-1.3, 0, s * 0.16]);
        P(g, 'cyl', M.primary, [s * 0.14 * scale, 0.16 * scale, -0.48 * scale], [0.04 * scale, 0.34 * scale, 0.04 * scale], [-1.1, 0, s * 0.2]);
        P(g, 'cone', M.glow, [s * 0.17 * scale, 0.22 * scale, -0.68 * scale], [0.045 * scale, 0.22 * scale, 0.045 * scale], [-1.25, 0, s * 0.22], false);
      }
      break;
    }
    case 'coil': {
      P(g, 'torusArc', M.accent, [0, 0.08 * scale, -0.22 * scale], [0.2 * scale, 0.2 * scale, 0.22 * scale], [0.3, 0.6, 0.5]);
      P(g, 'torusArc', M.secondary, [0, 0.08 * scale, -0.46 * scale], [0.15 * scale, 0.15 * scale, 0.18 * scale], [0.3, 0.6, 2.1]);
      P(g, 'cone', M.glow, [0, 0.24 * scale, -0.58 * scale], [0.05 * scale, 0.24 * scale, 0.05 * scale], [-1.0, 0, 0], false);
      break;
    }
    case 'pincer': {
      P(g, 'cyl', M.secondary, [0, 0.02 * scale, -0.22 * scale], [0.06 * scale, 0.44 * scale, 0.06 * scale], [-1.45, 0, 0]);
      for (const s of [-1, 1]) P(g, 'cone', M.accent, [s * 0.08 * scale, 0.04 * scale, -0.56 * scale], [0.055 * scale, 0.34 * scale, 0.055 * scale], [-1.5, 0, -s * 0.28]);
      P(g, 'sphere', M.glowSoft, [0, 0.04 * scale, -0.52 * scale], [0.07 * scale, 0.07 * scale, 0.07 * scale], undefined, false);
      break;
    }
    case 'lantern': {
      P(g, 'cyl', M.accent, [0, 0.1 * scale, -0.18 * scale], [0.025 * scale, 0.36 * scale, 0.025 * scale], [-1.1, 0, 0]);
      P(g, 'cyl', M.accent, [0, 0.3 * scale, -0.38 * scale], [0.022 * scale, 0.28 * scale, 0.022 * scale], [-0.6, 0, 0]);
      P(g, 'sphere', M.glow, [0, 0.4 * scale, -0.52 * scale], [0.09 * scale, 0.09 * scale, 0.09 * scale], undefined, false);
      P(g, 'sphere', M.glowSoft, [0, 0.4 * scale, -0.52 * scale], [0.15 * scale, 0.15 * scale, 0.15 * scale], undefined, false);
      break;
    }
    case 'crystal': {
      P(g, 'cyl', M.secondary, [0, 0.02 * scale, -0.16 * scale], [0.06 * scale, 0.32 * scale, 0.06 * scale], [-1.5, 0, 0]);
      for (let i = 0; i < 4; i++) {
        const s = i % 2 ? 1 : -1;
        P(g, 'octa', i === 0 ? M.glow : M.accent, [s * (0.05 + i * 0.035) * scale, (0.12 + i * 0.05) * scale, (-0.36 - i * 0.06) * scale], [0.06 * scale, (0.3 - i * 0.04) * scale, 0.06 * scale], [0.4 + i * 0.15, i * 0.7, -s * 0.3], i !== 0);
      }
      break;
    }
    case 'spikes': {
      P(g, 'cyl', M.secondary, [0, 0.03 * scale, -0.22 * scale], [0.068 * scale, 0.46 * scale, 0.068 * scale], [-1.38, 0, 0]);
      P(g, 'ico', M.dark, [0, 0.14 * scale, -0.56 * scale], [0.14 * scale, 0.14 * scale, 0.16 * scale]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        P(g, 'cone', M.accent, [Math.cos(a) * 0.11 * scale, (0.14 + Math.sin(a) * 0.11) * scale, -0.56 * scale - (i % 2) * 0.08], [0.032 * scale, 0.2 * scale, 0.032 * scale], [0.4, 0, -a + Math.PI / 2]);
      }
      break;
    }
    case 'tentacle':
    default: {
      for (let i = 0; i < 3; i++) {
        const s = i - 1;
        P(g, 'cyl', M.secondary, [s * 0.08 * scale, 0.02, (-0.18 - Math.abs(s) * 0.04) * scale], [0.042 * scale, 0.38 * scale, 0.042 * scale], [-1.25, 0, s * 0.22]);
        P(g, 'cyl', M.primary, [s * 0.11 * scale, 0.08 * scale, -0.44 * scale], [0.034 * scale, 0.32 * scale, 0.034 * scale], [-1.05, 0, s * 0.3]);
        P(g, 'cone', M.secondary, [s * 0.14 * scale, 0.12 * scale, -0.64 * scale], [0.04 * scale, 0.24 * scale, 0.04 * scale], [-1.2, 0, s * 0.35]);
      }
      break;
    }
  }
  return g;
}

/** Wavy tail/appendages hanging below the body (used by floating, amoeba, drifter). */
function buildHangingTail(c: Ctx, parent: THREE.Object3D, x: number, y: number, z: number, scale = 1): THREE.Group {
  const M = c.M;
  const g = grp(parent, x, y, z);
  const rng = c.rng;
  const t = c.a.tail;
  if (t === 'lantern') {
    P(g, 'cyl', M.accent, [0, -0.22 * scale, 0], [0.022 * scale, 0.46 * scale, 0.022 * scale]);
    P(g, 'sphere', M.glow, [0, -0.48 * scale, 0], [0.09 * scale, 0.1 * scale, 0.09 * scale], undefined, false);
    P(g, 'sphere', M.glowSoft, [0, -0.48 * scale, 0], [0.15 * scale, 0.16 * scale, 0.15 * scale], undefined, false);
    return g;
  }
  const chains = t === 'tentacle' ? 3 : 2;
  for (let i = 0; i < chains; i++) {
    const ox = (i - (chains - 1) / 2) * 0.11 * scale;
    const len = (0.36 + rng() * 0.14) * scale;
    const sway = (rng() - 0.5) * 0.5;
    P(g, 'cyl', M.secondary, [ox, -len * 0.4, 0], [0.045 * scale, len, 0.045 * scale], [0, 0, ox * 1.4]);
    P(g, 'cyl', M.primary, [ox * 1.5, -len * 1.15, sway * 0.1], [0.034 * scale, len * 0.9, 0.034 * scale], [sway * 0.3, 0, ox * 2.2]);
    if (t === 'stinger' || t === 'spikes' || t === 'crystal') {
      P(g, t === 'crystal' ? 'octa' : 'cone', M.glow, [ox * 1.9, -len * 1.75, sway * 0.2], [0.055 * scale, len * 0.7, 0.055 * scale], [Math.PI, 0, ox * 2], false);
    } else {
      P(g, 'sphere', M.accent, [ox * 1.9, -len * 1.7, sway * 0.2], [0.065 * scale, 0.08 * scale, 0.065 * scale]);
      P(g, 'cone', M.glowSoft, [ox * 2.0, -len * 1.95, sway * 0.2], [0.035 * scale, 0.16 * scale, 0.035 * scale], [Math.PI, 0, 0], false);
    }
  }
  return g;
}

/** Tapered serpent-style tail attached at the rear of serpent / leviathan / worm bodies. */
function serpentTail(c: Ctx, parent: THREE.Object3D, pos: V3, scale: number): THREE.Group {
  const M = c.M, t = c.a.tail;
  const g = grp(parent, pos[0], pos[1], pos[2]);
  P(g, 'sphere', M.primary, [0, 0, -0.14 * scale], [0.15 * scale, 0.14 * scale, 0.28 * scale]);
  P(g, 'sphere', M.primary, [0, 0.03 * scale, -0.4 * scale], [0.11 * scale, 0.1 * scale, 0.26 * scale]);
  P(g, 'cone', M.primary, [0, 0.08 * scale, -0.7 * scale], [0.09 * scale, 0.38 * scale, 0.09 * scale], [-1.72, 0, 0]);
  const tip: V3 = [0, 0.13 * scale, -0.86 * scale];
  switch (t) {
    case 'club': {
      P(g, 'ico', M.dark, tip, [0.17 * scale, 0.17 * scale, 0.19 * scale]);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.4;
        P(g, 'cone', M.accent, [Math.cos(a) * 0.13 * scale, tip[1] + Math.sin(a) * 0.13 * scale, tip[2] - 0.04], [0.04 * scale, 0.16 * scale, 0.04 * scale], [0.4, 0, -a + Math.PI / 2]);
      }
      break;
    }
    case 'crystal': {
      for (let i = 0; i < 4; i++) {
        P(g, 'octa', i === 0 ? M.glow : M.accent, [0, tip[1] + i * 0.05 * scale, tip[2] - i * 0.07 * scale], [0.07 * scale, (0.28 - i * 0.05) * scale, 0.07 * scale], [0.5 + i * 0.2, i * 0.8, 0.2], i !== 0);
      }
      break;
    }
    case 'stinger':
      P(g, 'sphere', M.accent, [0, tip[1], tip[2]], [0.11 * scale, 0.11 * scale, 0.11 * scale]);
      P(g, 'cone', M.glow, [0, tip[1] + 0.06 * scale, tip[2] + 0.08 * scale], [0.055 * scale, 0.32 * scale, 0.055 * scale], [1.15, 0, 0], false);
      break;
    case 'lantern':
      P(g, 'cyl', M.accent, [0, tip[1] + 0.12 * scale, tip[2] - 0.02], [0.02 * scale, 0.26 * scale, 0.02 * scale], [0.25, 0, 0]);
      P(g, 'sphere', M.glow, [0, tip[1] + 0.26 * scale, tip[2] - 0.05], [0.075 * scale, 0.075 * scale, 0.075 * scale], undefined, false);
      P(g, 'sphere', M.glowSoft, [0, tip[1] + 0.26 * scale, tip[2] - 0.05], [0.13 * scale, 0.13 * scale, 0.13 * scale], undefined, false);
      break;
    case 'spikes': {
      P(g, 'ico', M.dark, tip, [0.13 * scale, 0.13 * scale, 0.15 * scale]);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.25;
        P(g, 'cone', M.accent, [Math.cos(a) * 0.1 * scale, tip[1] + Math.sin(a) * 0.1 * scale, tip[2] - 0.03], [0.03 * scale, 0.2 * scale, 0.03 * scale], [0.5, 0, -a + Math.PI / 2]);
      }
      break;
    }
    case 'whip':
      P(g, 'cone', M.accent, [0, tip[1] + 0.02 * scale, tip[2] - 0.14 * scale], [0.035 * scale, 0.4 * scale, 0.035 * scale], [-1.6, 0, 0]);
      break;
    case 'fin':
      fin(g, M.membrane, [0, tip[1] + 0.02 * scale, tip[2] - 0.1 * scale], [0.55 * scale, 0.55 * scale, 0.55 * scale], [0, Math.PI / 2, 0.25], FIN_GEO);
      fin(g, M.membrane, [0, tip[1] - 0.02 * scale, tip[2] - 0.1 * scale], [0.45 * scale, 0.45 * scale, 0.45 * scale], [0, Math.PI / 2, -0.4], FIN_GEO);
      break;
    case 'plume':
      for (let i = 0; i < 4; i++) P(g, 'sphere', i % 2 ? M.accent : M.light, [0, tip[1] + 0.06 * scale, tip[2] - 0.1 * scale - i * 0.07 * scale], [0.055 * scale, 0.04 * scale, 0.24 * scale], [-0.25 + (i - 1.5) * 0.12, 0, 0]);
      break;
    case 'pincer':
      for (const s of [-1, 1]) P(g, 'cone', M.accent, [s * 0.07 * scale, tip[1] + 0.06 * scale, tip[2] - 0.12 * scale], [0.05 * scale, 0.32 * scale, 0.05 * scale], [-1.45, 0, -s * 0.25]);
      P(g, 'sphere', M.glowSoft, [0, tip[1] + 0.06 * scale, tip[2] - 0.1 * scale], [0.06 * scale, 0.06 * scale, 0.06 * scale], undefined, false);
      break;
    case 'coil':
      P(g, 'torusArc', M.accent, [0, tip[1] + 0.04 * scale, tip[2] - 0.06 * scale], [0.17 * scale, 0.17 * scale, 0.2 * scale], [0.4, Math.PI / 2, 0.6]);
      P(g, 'cone', M.glow, [0, tip[1] + 0.2 * scale, tip[2] - 0.14 * scale], [0.04 * scale, 0.2 * scale, 0.04 * scale], [-0.9, 0, 0], false);
      break;
    case 'tentacle':
      for (let i = 0; i < 3; i++) {
        const s = i - 1;
        P(g, 'cyl', M.secondary, [s * 0.07 * scale, tip[1] - 0.08 * scale, tip[2] - 0.06 * scale], [0.035 * scale, 0.26 * scale, 0.035 * scale], [-2.1 + s * 0.25, 0, s * 0.3]);
        P(g, 'cone', M.primary, [s * 0.1 * scale, tip[1] - 0.26 * scale, tip[2] - 0.22 * scale], [0.04 * scale, 0.22 * scale, 0.04 * scale], [-2.4 + s * 0.3, 0, s * 0.4]);
      }
      break;
    case 'twin':
      for (const s of [-1, 1]) {
        P(g, 'cone', M.primary, [s * 0.09 * scale, tip[1] + 0.02 * scale, tip[2] - 0.14 * scale], [0.06 * scale, 0.44 * scale, 0.06 * scale], [-1.7, 0, -s * 0.3]);
        P(g, 'cone', M.glow, [s * 0.14 * scale, tip[1] + 0.08 * scale, tip[2] - 0.36 * scale], [0.035 * scale, 0.16 * scale, 0.035 * scale], [-1.8, 0, -s * 0.4], false);
      }
      break;
    case 'none':
    default:
      P(g, 'cone', M.accent, [0, tip[1] + 0.02 * scale, tip[2] - 0.1 * scale], [0.06 * scale, 0.28 * scale, 0.06 * scale], [-1.65, 0, 0]);
      break;
  }
  return g;
}

// ————————————————————————— Wings —————————————————————————

type WingKind = 'membrane' | 'feather' | 'insect' | 'kite';

function addWingPair(c: Ctx, parent: THREE.Object3D, x: number, y: number, z: number, size = 1, kind: WingKind = 'membrane'): void {
  if (c.wingsL || c.wingsR) return;
  const M = c.M;
  const right = grp(parent, x, y, z);
  const left = grp(parent, -x, y, z);
  left.scale.x = -1;
  for (const g of [right, left]) {
    if (kind === 'kite') {
      fin(g, M.membrane, [0, 0, 0], [size, size, size], [0, 0, 0], KITE_GEO);
      P(g, 'cyl', M.dark, [0.55 * size, 0.01, 0.06 * size], [0.03 * size, 1.1 * size, 0.03 * size], [0, Math.PI / 2, 0]);
      P(g, 'cyl', M.dark, [0.42 * size, 0.0, -0.18 * size], [0.025 * size, 0.72 * size, 0.025 * size], [0.55, Math.PI / 2 - 0.4, 0]);
      P(g, 'cone', M.accent, [1.25 * size, 0.0, 0.14 * size], [0.04 * size, 0.18 * size, 0.04 * size], [0, 0, -Math.PI / 2]);
      continue;
    }
    if (kind === 'insect') {
      const w = new THREE.Mesh(WING_GEO, M.membrane);
      w.scale.set(size * 1.05, size * 0.62, size);
      w.position.set(0.02, 0.04, 0.02);
      w.rotation.x = -0.18;
      w.castShadow = true;
      g.add(w);
      const w2 = new THREE.Mesh(WING_GEO, M.membrane);
      w2.scale.set(size * 0.72, size * 0.45, size * 0.8);
      w2.position.set(-0.03, 0.0, -0.08);
      w2.rotation.x = -0.32;
      w2.castShadow = true;
      g.add(w2);
      P(g, 'cyl', M.dark, [0.38 * size, 0.16 * size, 0.02], [0.022 * size, 0.8 * size, 0.022 * size], [0, 0, -Math.PI / 2 + 0.28]);
      continue;
    }
    const wm = new THREE.Mesh(WING_GEO, M.membrane);
    wm.scale.setScalar(size);
    wm.castShadow = true;
    g.add(wm);
    P(g, 'cyl', M.dark, [0.25 * size, 0.3 * size, 0.02], [0.055 * size, 0.78 * size, 0.055 * size], [0, 0, -0.75], false);
    P(g, 'cyl', M.dark, [0.82 * size, 0.3 * size, 0.0], [0.04 * size, 0.86 * size, 0.04 * size], [0, 0, -1.25], false);
    if (kind === 'feather') {
      for (let i = 0; i < 4; i++) {
        const t = i / 3;
        P(g, 'sphere', i % 2 ? M.accent : M.light, [(0.32 + t * 0.9) * size, (0.34 - t * 0.2) * size, -0.02], [0.3 * size, 0.085 * size, 0.05 * size], [0, 0, -0.32 - t * 0.3]);
        P(g, 'sphere', i % 2 ? M.light : M.accent, [(0.2 + t * 0.62) * size, (0.12 - t * 0.1) * size, 0.03], [0.2 * size, 0.07 * size, 0.045 * size], [0, 0, -0.12 - t * 0.2]);
      }
      P(g, 'cone', M.accent, [1.28 * size, 0.14 * size, -0.1], [0.045 * size, 0.2 * size, 0.045 * size], [0, 0, -1.55]);
    } else {
      P(g, 'cone', M.accent, [1.27 * size, 0.36 * size, -0.1], [0.045 * size, 0.2 * size, 0.045 * size], [0, 0, -1.4]);
      P(g, 'cone', M.accent, [0.5 * size, 0.64 * size, -0.05], [0.04 * size, 0.18 * size, 0.04 * size], [0, 0, -0.2]);
      P(g, 'cone', M.bone, [1.0 * size, -0.1 * size, -0.06], [0.03 * size, 0.16 * size, 0.03 * size], [0, 0, -2.0]);
    }
  }
  c.wingsL = left;
  c.wingsR = right;
}

// ————————————————————————— Back features —————————————————————————

interface BackOpts {
  spine?: Array<[number, number]>;
  span?: number;
  wing?: { x: number; y: number; z: number; size?: number };
  noWings?: boolean;
}

function spinePts(span: number, n = 5): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    out.push([-span + t * span * 2, 0.03 + 0.08 * Math.sin(t * Math.PI)]);
  }
  return out;
}

function addBacks(c: Ctx, parent: THREE.Object3D, ax: number, ay: number, az: number, o: BackOpts = {}): void {
  const a = c.a, M = c.M, rng = c.rng;
  const anchor = grp(parent, ax, ay, az);
  const pts = o.spine ?? spinePts(o.span ?? 0.26, 5);
  for (const back of a.backs as BackId[]) {
    switch (back) {
      case 'wings': {
        if (o.noWings || c.wingsL) break;
        const w = o.wing ?? { x: 0, y: 0.06, z: 0, size: 1 };
        const kind: WingKind = a.frame === 'avian' || (c.def.race === 'elf' && a.surface === 'feather') ? 'feather' : 'membrane';
        addWingPair(c, parent, w.x, w.y, w.z, w.size ?? 1, kind);
        break;
      }
      case 'halo':
        break; // drawn by the head builder
      case 'spines': {
        const n = pts.length;
        pts.forEach(([z, y], i) => {
          const t = i / Math.max(1, n - 1);
          const h = 0.2 + 0.14 * Math.sin(t * Math.PI) + (rng() - 0.5) * 0.04;
          P(anchor, 'cone', i % 2 ? M.accent : M.primary, [0, y + h * 0.45, z], [0.055, h, 0.055], [-0.3, 0, 0]);
          if (i % 2 === 0) for (const s of [-1, 1]) P(anchor, 'cone', M.secondary, [s * 0.11, y + 0.02, z], [0.035, h * 0.55, 0.035], [-0.25, 0, -s * 0.5]);
        });
        break;
      }
      case 'frill': {
        for (let i = 0; i < 7; i++) {
          const ang = -1.2 + (i / 6) * 2.4;
          P(anchor, 'cone', i % 2 ? M.accent : M.secondary, [Math.sin(ang) * 0.3, 0.08 + Math.cos(ang) * 0.32, -0.05], [0.075, 0.36 + Math.cos(ang) * 0.08, 0.035], [-0.3, 0, -ang]);
        }
        for (const s of [-1, 1]) P(anchor, 'cone', M.secondary, [s * 0.3, -0.12, -0.02], [0.06, 0.24, 0.035], [-0.2, 0, -s * 1.5]);
        break;
      }
      case 'sail': {
        const n = Math.min(pts.length, 5);
        for (let i = 0; i < n; i++) {
          const [z, y] = pts[i];
          const h = 0.3 + 0.16 * Math.sin((i / Math.max(1, n - 1)) * Math.PI);
          P(anchor, 'cone', M.membrane, [0, y + h * 0.45, z], [0.03, h, 0.3], [-0.2, 0, 0]);
        }
        P(anchor, 'box', M.dark, [0, pts[Math.floor(n / 2)][1] + 0.03, (pts[0][0] + pts[n - 1][0]) / 2], [0.06, 0.05, Math.abs(pts[n - 1][0] - pts[0][0]) + 0.2]);
        break;
      }
      case 'fins': {
        for (let i = 0; i < pts.length; i++) {
          const [z, y] = pts[i];
          if (i % 2 === 0) P(anchor, 'cone', M.membrane, [0, y + 0.2, z], [0.03, 0.34, 0.2], [-0.25, 0, 0]);
          for (const s of [-1, 1]) P(anchor, 'cone', M.membrane, [s * 0.16, y + 0.06, z + 0.04], [0.03, 0.24, 0.2], [-0.2, 0, -s * 0.95]);
        }
        break;
      }
      case 'plates': {
        const n = Math.min(pts.length + 1, 6);
        for (let i = 0; i < n; i++) {
          const t = i / Math.max(1, n - 1);
          const z = pts[0][0] + t * (pts[pts.length - 1][0] - pts[0][0]);
          const y = pts[Math.min(pts.length - 1, Math.round(t * (pts.length - 1)))][1];
          P(anchor, 'box', i % 2 ? M.dark : M.accent, [0, y + 0.06, z], [0.4, 0.08, 0.24], [0.28, 0, 0]);
        }
        break;
      }
      case 'crystals': {
        const n = 5 + Math.floor(rng() * 3);
        for (let i = 0; i < n; i++) {
          const x = (rng() * 2 - 1) * 0.22, z = (rng() * 2 - 1) * 0.18;
          const h = 0.2 + rng() * 0.28;
          const m = i < 2 ? M.glow : i % 2 ? M.accent : M.light;
          P(anchor, 'octa', m, [x, h * 0.55, z], [0.07 + rng() * 0.04, h, 0.07 + rng() * 0.04], [(rng() - 0.5) * 0.7, rng() * 3, (rng() - 0.5) * 0.7], m !== M.glow);
        }
        break;
      }
      case 'vents': {
        const n = 3 + Math.floor(rng() * 2);
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * 0.14, z = (rng() - 0.5) * 0.22;
          P(anchor, 'cyl', M.dark, [x, 0.09, z], [0.07, 0.18, 0.07]);
          P(anchor, 'sphere', M.glow, [x, 0.21, z], [0.055, 0.055, 0.055], undefined, false);
          P(anchor, 'sphere', M.glowSoft, [x, 0.25, z], [0.09, 0.07, 0.09], undefined, false);
        }
        break;
      }
      case 'chimneys': {
        const n = 3 + Math.floor(rng() * 2);
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * 0.15, z = (rng() - 0.5) * 0.2, h = 0.4 + rng() * 0.24;
          P(anchor, 'cyl', M.dark, [x, h / 2, z], [0.065, h, 0.065]);
          P(anchor, 'cyl', M.accent, [x, h + 0.02, z], [0.085, 0.05, 0.085]);
          P(anchor, 'sphere', M.glowSoft, [x, h + 0.14, z], [0.085, 0.075, 0.085], undefined, false);
          P(anchor, 'sphere', M.dark, [x + 0.03, h + 0.25, z - 0.02], [0.055, 0.05, 0.055], undefined, false);
        }
        break;
      }
      case 'barnacles': {
        const n = 7 + Math.floor(rng() * 3);
        for (let i = 0; i < n; i++) {
          const x = (rng() * 2 - 1) * 0.3, z = (rng() * 2 - 1) * 0.22, r = 0.05 + rng() * 0.05;
          P(anchor, 'cone', i % 3 ? M.accent : M.light, [x, r * 0.5, z], [r, r * 1.2, r]);
          P(anchor, 'sphere', M.dark, [x, 0.01, z], [r * 1.2, r * 0.4, r * 1.2]);
        }
        break;
      }
      case 'icicles': {
        const n = 6 + Math.floor(rng() * 2);
        for (let i = 0; i < n; i++) {
          const s = i % 2 ? 1 : -1;
          const x = s * (0.16 + rng() * 0.16), y = -0.02 - rng() * 0.12, z = (rng() * 2 - 1) * 0.26;
          const h = 0.18 + rng() * 0.16;
          P(anchor, 'cone', i % 3 === 0 ? M.glowSoft : M.light, [x, y - h * 0.4, z], [0.04, h, 0.04], [Math.PI, 0, 0], false);
        }
        break;
      }
      case 'boneCage': {
        const n = 3 + Math.floor(rng() * 2);
        for (let i = 0; i < n; i++) P(anchor, 'torusThin', M.bone, [0, -0.1, (i - (n - 1) / 2) * 0.16], [0.34, 0.3, 0.34]);
        for (const s of [-1, 1]) P(anchor, 'cone', M.bone, [s * 0.2, 0.16, 0], [0.04, 0.22, 0.04], [-0.3, 0, -s * 0.5]);
        break;
      }
      case 'roots': {
        const n = 3 + Math.floor(rng() * 2);
        for (let i = 0; i < n; i++) {
          const s = i % 2 ? 1 : -1;
          const x = s * (0.08 + rng() * 0.12), z = (rng() * 2 - 1) * 0.18;
          const len = 0.26 + rng() * 0.14;
          const ang = s * (0.55 + rng() * 0.4);
          P(anchor, 'cyl', M.dark, [x + Math.sin(ang) * len * 0.45, 0.06 + Math.cos(ang) * len * 0.45, z], [0.045, len, 0.045], [-0.3, 0, -ang]);
          P(anchor, 'cone', M.secondary, [x + Math.sin(ang) * len * 1.1, 0.06 + Math.cos(ang) * len * 1.1, z - 0.08], [0.05, 0.24, 0.05], [-0.5, 0, -ang * 1.25]);
        }
        break;
      }
      case 'banners': {
        const n = 2 + (rng() < 0.5 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * 0.26, z = (rng() - 0.5) * 0.16;
          P(anchor, 'cyl', M.dark, [x, 0.42, z], [0.022, 0.86, 0.022]);
          P(anchor, 'box', M.secondary, [x + 0.16, 0.64, z], [0.3, 0.36, 0.03]);
          P(anchor, 'box', M.accent, [x + 0.16, 0.8, z + 0.01], [0.32, 0.05, 0.04]);
          P(anchor, 'cone', M.glow, [x, 0.91, z], [0.045, 0.14, 0.045], undefined, false);
        }
        break;
      }
      case 'orbs': {
        const n = 4 + Math.floor(rng() * 2);
        P(anchor, 'torus', M.dark, [0, 0.12, 0], [0.44, 0.44, 0.44], [Math.PI / 2 + 0.25, 0, 0.15]);
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * Math.PI * 2 + 0.5;
          const ox = Math.cos(ang) * 0.44, oy = 0.12 + Math.sin(ang) * 0.12, oz = Math.sin(ang) * 0.34;
          P(anchor, 'sphere', M.glow, [ox, oy, oz], [0.07, 0.07, 0.07], undefined, false);
          P(anchor, 'sphere', M.glowSoft, [ox, oy, oz], [0.12, 0.12, 0.12], undefined, false);
        }
        break;
      }
      case 'eyeStalks': {
        const n = 4 + Math.floor(rng() * 2);
        for (let i = 0; i < n; i++) {
          const x = (rng() * 2 - 1) * 0.24, z = (rng() * 2 - 1) * 0.18 - 0.04, h = 0.28 + rng() * 0.22;
          const lean = (rng() - 0.5) * 0.6;
          P(anchor, 'cyl', M.secondary, [x + Math.sin(lean) * h * 0.5, Math.cos(lean) * h * 0.5, z - 0.06], [0.022, h, 0.022], [-0.35, 0, -lean]);
          const ex = x + Math.sin(lean) * h, ey = Math.cos(lean) * h * 0.94, ez = z - 0.18;
          P(anchor, 'sphere', M.dark, [ex, ey, ez], [0.07, 0.07, 0.06]);
          P(anchor, 'sphere', M.glow, [ex, ey, ez + 0.035], [0.045, 0.045, 0.035], undefined, false);
        }
        break;
      }
      case 'coils': {
        for (const s of [-1, 1]) {
          for (let i = 0; i < 3; i++) {
            P(anchor, 'torusArc', M.accent, [s * (0.24 + i * 0.02), 0.1 + i * 0.14, -0.02 - i * 0.03], [0.13 + i * 0.02, 0.14 + i * 0.02, 0.16], [0.2, (s * Math.PI) / 2, s * (0.7 + i * 0.5)]);
          }
          P(anchor, 'cone', M.bone, [s * 0.34, 0.5, -0.08], [0.05, 0.22, 0.05], [-0.5, 0, -s * 0.5]);
        }
        break;
      }
      case 'tendrils': {
        const n = 5 + Math.floor(rng() * 2);
        for (let i = 0; i < n; i++) {
          const x = (rng() * 2 - 1) * 0.22, z = (rng() * 2 - 1) * 0.14;
          const lean = (rng() * 2 - 1) * 0.6, len = 0.26 + rng() * 0.14;
          P(anchor, 'cyl', M.dark, [x + Math.sin(lean) * len * 0.5, Math.cos(lean) * len * 0.5, z], [0.04, len, 0.04], [-0.25, 0, -lean]);
          P(anchor, 'cone', M.accent, [x + Math.sin(lean) * len * 1.15, Math.cos(lean) * len * 1.15, z - 0.1], [0.045, 0.22, 0.045], [-0.55, 0, -lean * 1.4]);
          P(anchor, 'sphere', M.glowSoft, [x + Math.sin(lean) * len * 1.3, Math.cos(lean) * len * 1.3, z - 0.14], [0.045, 0.045, 0.045], undefined, false);
        }
        break;
      }
      case 'tusks': {
        const n = 2 + (rng() < 0.5 ? 2 : 0);
        for (let i = 0; i < n; i++) {
          const s = i % 2 ? 1 : -1, row = Math.floor(i / 2);
          const h = 0.42 - row * 0.12;
          P(anchor, 'sphere', M.dark, [s * (0.2 + row * 0.1), 0.02, -0.06 - row * 0.14], [0.09, 0.07, 0.09]);
          P(anchor, 'cone', M.bone, [s * (0.24 + row * 0.1), 0.06 + h * 0.45, -0.08 - row * 0.14], [0.07, h, 0.07], [-0.2, 0, -s * 0.38]);
        }
        break;
      }
      case 'fungi': {
        const n = 3 + Math.floor(rng() * 3);
        for (let i = 0; i < n; i++) {
          const x = (rng() * 2 - 1) * 0.24, z = (rng() * 2 - 1) * 0.18, h = 0.12 + rng() * 0.18, r = 0.08 + rng() * 0.07;
          P(anchor, 'cyl', M.bone, [x, h / 2, z], [0.03, h, 0.03]);
          P(anchor, 'sphere', i % 2 ? M.accent : M.primary, [x, h + r * 0.2, z], [r, r * 0.5, r]);
          P(anchor, 'sphere', M.glowSoft, [x, h + r * 0.45, z], [r * 0.45, r * 0.18, r * 0.45], undefined, false);
        }
        break;
      }
      case 'blooms': {
        const n = 3 + Math.floor(rng() * 2);
        for (let i = 0; i < n; i++) {
          const x = (rng() * 2 - 1) * 0.24, z = (rng() * 2 - 1) * 0.16, h = 0.18 + rng() * 0.16;
          P(anchor, 'cyl', M.secondary, [x, h / 2, z], [0.022, h, 0.022]);
          const g = grp(anchor, x, h + 0.03, z);
          P(g, 'sphere', M.glowSoft, [0, 0, 0.03], [0.06, 0.06, 0.05], undefined, false);
          for (let k = 0; k < 5; k++) {
            const ang = (k / 5) * Math.PI * 2;
            P(g, 'sphere', k % 2 ? M.accent : M.light, [Math.sin(ang) * 0.085, Math.cos(ang) * 0.085, 0], [0.055, 0.035, 0.025], [0, 0, Math.PI / 2 - ang]);
          }
          for (const s of [-1, 1]) P(g, 'sphere', M.primary, [s * 0.08, -0.05, -0.02], [0.09, 0.025, 0.045], [0, 0, -s * 0.5]);
        }
        break;
      }
      default:
        break;
    }
  }
}

// ————————————————————————— Surface details —————————————————————————

interface SurfOpts {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  count?: number;
}

function addSurface(c: Ctx, parent: THREE.Object3D, o: SurfOpts): void {
  const M = c.M, rng = c.rng;
  const n = o.count ?? 6;
  const rnd = (r: number): number => (rng() * 2 - 1) * r;
  const pt = (lo = 0.25, hi = 0.9): V3 => [o.x + rnd(o.sx), o.y + o.sy * (lo + rng() * (hi - lo)), o.z + rnd(o.sz)];
  switch (c.a.surface) {
    case 'skin':
      break;
    case 'scales': {
      for (let i = 0; i < n + 2; i++) P(parent, 'cone4', i % 3 === 0 ? M.accent : M.light, pt(0.15, 0.8), [0.075, 0.035, 0.11], [-0.5 + rnd(0.25), rnd(0.6), 0]);
      break;
    }
    case 'fur': {
      for (let i = 0; i < n; i++) P(parent, 'cone', i % 2 ? M.secondary : M.dark, pt(0.15, 0.85), [0.075, 0.2 + rng() * 0.08, 0.075], [rnd(0.6), 0, rnd(0.7)]);
      for (const s of [-1, 1]) P(parent, 'cone', M.dark, [o.x + s * o.sx * 0.55, o.y - o.sy * 0.35, o.z + o.sz * 0.85], [0.09, 0.22, 0.09], [Math.PI - 0.4, 0, s * 0.25]);
      break;
    }
    case 'chitin': {
      for (let i = 0; i < Math.min(4, n); i++) P(parent, 'box', i % 2 ? M.accent : M.dark, pt(0.45, 0.95), [o.sx * 1.5, 0.06, o.sz * 0.9], [0.3 + rnd(0.15), rnd(0.3), 0]);
      break;
    }
    case 'bark': {
      for (let i = 0; i < n - 1; i++) P(parent, 'sphere', M.dark, pt(0.2, 0.8), [0.1 + rng() * 0.04, 0.06, 0.1 + rng() * 0.04]);
      for (const s of [-1, 1]) P(parent, 'cone', M.secondary, [o.x + s * o.sx * 0.7, o.y + o.sy * 0.45, o.z + rnd(o.sz * 0.5)], [0.05, 0.26, 0.05], [-0.4, 0, -s * 0.95]);
      break;
    }
    case 'stone': {
      for (let i = 0; i < n; i++) {
        const p = pt(0.25, 0.85), r = 0.1 + rng() * 0.07;
        P(parent, i % 2 ? 'dodeca' : 'box', i % 2 ? M.dark : M.light, p, [r, r * 0.85, r], [rnd(0.6), rng() * 3, rnd(0.6)]);
      }
      break;
    }
    case 'metal': {
      for (let i = 0; i < n; i++) P(parent, 'sphere', M.accent, pt(0.1, 0.8), [0.035, 0.035, 0.035]);
      P(parent, 'box', M.dark, [o.x, o.y + o.sy * 0.3, o.z - o.sz * 0.55], [o.sx * 1.35, 0.07, 0.07]);
      P(parent, 'box', M.dark, [o.x, o.y - o.sy * 0.15, o.z + o.sz * 0.72], [o.sx * 1.1, 0.07, 0.08]);
      P(parent, 'box', M.accent, [o.x, o.y + o.sy * 0.35, o.z + o.sz * 0.5], [o.sx * 0.7, o.sy * 0.5, 0.07], [0.15, 0, 0]);
      break;
    }
    case 'crystal': {
      for (let i = 0; i < n; i++) {
        const p = pt(0.25, 0.85), h = 0.14 + rng() * 0.14;
        P(parent, 'octa', i < 2 ? M.glowSoft : M.accent, [p[0], p[1] + h * 0.3, p[2]], [0.055, h, 0.055], [rnd(0.7), rng() * 3, rnd(0.7)], false);
      }
      break;
    }
    case 'ooze': {
      for (let i = 0; i < n; i++) P(parent, 'sphere', i % 2 ? M.light : M.primary, pt(0.2, 0.9), [0.085, 0.07, 0.085]);
      for (let i = 0; i < 3; i++) P(parent, 'sphere', i === 0 ? M.glowSoft : M.primary, [o.x + rnd(o.sx * 0.7), o.y - o.sy * (0.85 + rng() * 0.2), o.z + rnd(o.sz * 0.7)], [0.055, 0.1 + rng() * 0.06, 0.055], undefined, false);
      break;
    }
    case 'feather': {
      for (let i = 0; i < n - 1; i++) {
        const p = pt(0.15, 0.75);
        P(parent, 'sphere', i % 2 ? M.accent : M.light, [p[0], p[1], p[2] - 0.04], [0.07, 0.045, 0.22], [-0.65 + rnd(0.3), rnd(0.9), 0]);
      }
      P(parent, 'sphere', M.light, [o.x, o.y - o.sy * 0.25, o.z + o.sz * 0.82], [0.2, 0.26, 0.1]);
      break;
    }
    case 'plate': {
      for (let i = 0; i < 3; i++) {
        const p = pt(0.25, 0.7);
        P(parent, 'box', i % 2 ? M.accent : M.dark, p, [o.sx * (1.2 - i * 0.2), 0.075, o.sz * (0.9 - i * 0.15)], [0.22 + rnd(0.12), rnd(0.2), 0]);
      }
      break;
    }
    case 'ember': {
      for (let i = 0; i < 4; i++) P(parent, 'box', M.glow, pt(0.15, 0.8), [0.14 + rng() * 0.08, 0.03, 0.045], [rnd(0.4), rnd(1.2), rnd(0.6)], false);
      for (let i = 0; i < 3; i++) P(parent, 'sphere', M.dark, pt(0.35, 0.9), [0.1, 0.065, 0.1], [rnd(0.4), rng() * 3, 0]);
      break;
    }
    case 'mist': {
      for (let i = 0; i < 5; i++) {
        const big = i === 0;
        P(parent, 'sphere', M.glowSoft, [o.x + rnd(o.sx * 1.6), o.y + o.sy * (0.05 + rng() * 1.0), o.z + rnd(o.sz * 1.3)], [big ? 0.16 : 0.07 + rng() * 0.05, big ? 0.14 : 0.06, big ? 0.16 : 0.07], undefined, false);
      }
      break;
    }
    case 'bone': {
      for (let i = 0; i < 3; i++) P(parent, 'torusThin', M.bone, [o.x, o.y - o.sy * 0.12, o.z + (i - 1) * o.sz * 0.55], [o.sx * 0.95, o.sy * 0.85, o.sx * 0.95]);
      for (const s of [-1, 1]) P(parent, 'cone', M.bone, [o.x + s * o.sx * 0.4, o.y + o.sy * 0.9, o.z - o.sz * 0.2], [0.045, 0.2, 0.045], [-0.4, 0, -s * 0.4]);
      break;
    }
    case 'lichen': {
      for (let i = 0; i < n; i++) {
        const p = pt(0.25, 0.9);
        P(parent, 'sphere', i % 2 ? M.light : M.accent, p, [0.1 + rng() * 0.04, 0.03, 0.1 + rng() * 0.04]);
      }
      break;
    }
    default:
      break;
  }
}

// ————————————————————————— Frames —————————————————————————

function frameBiped(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 1.0, 0);
  P(body, 'box', M.secondary, [0, 0.02, 0], [0.46, 0.24, 0.34]);
  P(body, 'box', M.primary, [0, 0.4, 0], [0.56, 0.6, 0.4]);
  P(body, 'sphere', M.light, [0, 0.52, 0.08], [0.31, 0.3, 0.26]);
  P(body, 'box', M.accent, [0, 0.36, 0.2], [0.32, 0.1, 0.06]);
  for (const s of [-1, 1]) P(body, 'sphere', M.accent, [s * 0.32, 0.66, 0], [0.17, 0.14, 0.2]);
  P(body, 'cyl', M.secondary, [0, 0.78, 0.02], [0.11, 0.16, 0.11]);
  for (const s of [-1, 1]) addLeg(c, c.root, s * 0.17, 0.96, 0, { len: 0.96, thick: 1.05, type: a.limbType });
  if (a.arms !== 'none') {
    c.armL = buildArm(c, body, -1, 0.36, 0.65, 0.02, a.arms, { len: 0.82, thick: 1 });
    c.armR = buildArm(c, body, 1, 0.36, 0.65, 0.02, a.arms, { len: 0.82, thick: 1 });
  }
  addSurface(c, body, { x: 0, y: 0.42, z: -0.02, sx: 0.28, sy: 0.32, sz: 0.22 });
  makeHead(c, body, 0, 0.86, 0.03, { scale: 1 });
  addBacks(c, body, 0, 0.5, -0.22, { wing: { x: 0.17, y: 0.6, z: -0.16, size: 1 }, span: 0.24 });
  if (a.tail !== 'none') c.tail = buildTail(c, body, 0, 0.02, -0.2, 0.9);
}

function frameBrute(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 0.98, 0);
  P(body, 'sphere', M.primary, [0, 0.42, 0.06], [0.6, 0.58, 0.5]);
  P(body, 'sphere', M.secondary, [0, 0.86, -0.08], [0.52, 0.4, 0.42]);
  P(body, 'box', M.light, [0, 0.42, 0.4], [0.44, 0.42, 0.18], [0.12, 0, 0]);
  P(body, 'box', M.accent, [0, 0.16, 0.36], [0.5, 0.09, 0.16]);
  for (const s of [-1, 1]) P(body, 'sphere', a.arms === 'none' ? M.light : M.accent, [s * 0.54, 0.62, 0.02], [0.27, 0.24, 0.29]);
  P(body, 'cyl', M.secondary, [0, 0.66, 0.34], [0.13, 0.24, 0.13], [0.5, 0, 0]);
  for (const s of [-1, 1]) addLeg(c, c.root, s * 0.27, 0.74, -0.02, { len: 0.74, thick: 1.4, type: a.limbType });
  if (a.arms !== 'none') {
    c.armL = buildArm(c, body, -1, 0.58, 0.6, 0.08, a.arms, { len: 0.98, thick: 1.35 });
    c.armR = buildArm(c, body, 1, 0.58, 0.6, 0.08, a.arms, { len: 0.98, thick: 1.35 });
  }
  addSurface(c, body, { x: 0, y: 0.5, z: 0, sx: 0.5, sy: 0.45, sz: 0.35 });
  makeHead(c, body, 0, 0.66, 0.4, { scale: 0.82 });
  addBacks(c, body, 0, 0.94, -0.12, { wing: { x: 0.25, y: 0.88, z: -0.18, size: 1.1 }, span: 0.3 });
  if (a.tail !== 'none') c.tail = buildTail(c, body, 0, 0.06, -0.42, 1);
}

function frameColossus(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 1.42, 0);
  P(body, 'box', M.secondary, [0, 0.0, 0], [0.48, 0.3, 0.36]);
  P(body, 'box', M.primary, [0, 0.5, 0], [0.74, 0.72, 0.5]);
  P(body, 'dodeca', M.primary, [0, 0.52, 0.04], [0.56, 0.56, 0.46]);
  P(body, 'box', M.accent, [0, 0.56, 0.28], [0.56, 0.42, 0.12]);
  P(body, 'sphere', M.glow, [0, 0.6, 0.36], [0.11, 0.11, 0.06], undefined, false);
  for (const s of [-1, 1]) {
    P(body, 'ico', M.accent, [s * 0.64, 0.88, 0], [0.3, 0.27, 0.3]);
    P(body, 'cone', M.secondary, [s * 0.7, 1.12, -0.02], [0.08, 0.3, 0.08], [-0.25, 0, -s * 0.4]);
  }
  P(body, 'cyl', M.secondary, [0, 1.0, 0.04], [0.16, 0.2, 0.16]);
  for (const s of [-1, 1]) addLeg(c, c.root, s * 0.3, 1.3, 0, { len: 1.3, thick: 1.7, type: a.limbType });
  if (a.arms !== 'none') {
    c.armL = buildArm(c, body, -1, 0.68, 0.86, 0.06, a.arms, { len: 1.15, thick: 1.55 });
    c.armR = buildArm(c, body, 1, 0.68, 0.86, 0.06, a.arms, { len: 1.15, thick: 1.55 });
  }
  addSurface(c, body, { x: 0, y: 0.55, z: 0, sx: 0.38, sy: 0.4, sz: 0.3 });
  makeHead(c, body, 0, 1.12, 0.08, { scale: 0.74 });
  addBacks(c, body, 0, 0.95, -0.3, { wing: { x: 0.28, y: 0.98, z: -0.26, size: 1.25 }, span: 0.3 });
  if (a.tail !== 'none') c.tail = buildTail(c, body, 0, 0.02, -0.4, 1.3);
}

function frameQuadruped(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body, girth = a.width;
  body.position.set(0, 0.9, 0);
  P(body, 'sphere', M.primary, [0, 0.1, -0.02], [0.4 * girth, 0.42, 0.78]);
  P(body, 'sphere', M.light, [0, 0.1, 0.48], [0.38 * girth, 0.4, 0.38]);
  P(body, 'sphere', M.secondary, [0, 0.2, -0.42], [0.34 * girth, 0.34, 0.34]);
  for (const s of [-1, 1]) P(body, 'sphere', M.secondary, [s * 0.28 * girth, 0.0, -0.42], [0.24, 0.32, 0.34]);
  P(body, 'cyl', M.primary, [0, 0.4, 0.74], [0.19, 0.44, 0.2], [0.75, 0, 0]);
  for (const s of [-1, 1]) {
    addLeg(c, c.root, s * 0.25 * girth, 0.84, 0.46, { len: 0.84, thick: 1.05, type: a.limbType, splayZ: s * 0.04 });
    addLeg(c, c.root, s * 0.27 * girth, 0.86, -0.44, { len: 0.86, thick: 1.15, type: a.limbType, splayZ: s * 0.04 });
  }
  addSurface(c, body, { x: 0, y: 0.26, z: 0, sx: 0.34 * girth, sy: 0.26, sz: 0.6 });
  makeHead(c, body, 0, 0.56, 0.94, { scale: 0.92 });
  addBacks(c, body, 0, 0.46, -0.02, { wing: { x: 0.18, y: 0.36, z: 0.14, size: 1 }, span: 0.36 });
  if (a.tail !== 'none') c.tail = buildTail(c, body, 0, 0.14, -0.8, 1);
}

function frameStag(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 1.12, 0);
  P(body, 'sphere', M.primary, [0, 0.06, -0.02], [0.3, 0.34, 0.68]);
  P(body, 'sphere', M.light, [0, 0.08, 0.42], [0.29, 0.33, 0.34]);
  for (const s of [-1, 1]) P(body, 'sphere', M.secondary, [s * 0.2, 0.02, -0.36], [0.18, 0.28, 0.3]);
  P(body, 'cyl', M.primary, [0, 0.3, 0.64], [0.13, 0.6, 0.14], [0.6, 0, 0]);
  P(body, 'cyl', M.primary, [0, 0.6, 0.86], [0.11, 0.36, 0.12], [0.25, 0, 0]);
  for (const s of [-1, 1]) {
    addLeg(c, c.root, s * 0.19, 1.04, 0.44, { len: 1.04, thick: 0.85, type: a.limbType, splayZ: s * 0.03 });
    addLeg(c, c.root, s * 0.2, 1.08, -0.42, { len: 1.08, thick: 0.95, type: a.limbType, splayZ: s * 0.03 });
  }
  addSurface(c, body, { x: 0, y: 0.2, z: -0.02, sx: 0.26, sy: 0.24, sz: 0.55, count: 5 });
  const head = makeHead(c, body, 0, 0.96, 0.94, { scale: 0.8 });
  if (a.head !== 'antler') addAntlers(head, c, 0.8);
  addBacks(c, body, 0, 0.3, -0.02, { wing: { x: 0.14, y: 0.28, z: 0.16, size: 1 }, span: 0.32 });
  if (a.tail !== 'none') c.tail = buildTail(c, body, 0, 0.1, -0.7, 0.8);
}

function frameRaptor(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 1.1, 0);
  P(body, 'sphere', M.primary, [0, 0.08, 0.02], [0.32, 0.36, 0.6], [-0.12, 0, 0]);
  P(body, 'sphere', M.light, [0, 0.18, 0.4], [0.3, 0.34, 0.32]);
  P(body, 'sphere', M.secondary, [0, 0.04, -0.36], [0.27, 0.3, 0.32]);
  P(body, 'box', M.accent, [0, 0.35, 0.12], [0.18, 0.06, 0.6], [-0.12, 0, 0]);
  P(body, 'cyl', M.primary, [0, 0.5, 0.64], [0.14, 0.46, 0.15], [0.55, 0, 0]);
  P(body, 'cyl', M.primary, [0, 0.68, 0.82], [0.12, 0.3, 0.13], [0.25, 0, 0]);
  const legType: LimbId = a.limbType === 'hoof' || a.limbType === 'stub' || a.limbType === 'root' ? 'talon' : a.limbType;
  for (const s of [-1, 1]) addLeg(c, c.root, s * 0.22, 1.08, -0.28, { len: 1.08, thick: 1.2, type: legType });
  if (a.arms !== 'none') {
    c.armL = buildArm(c, body, -1, 0.24, 0.34, 0.5, a.arms, { len: 0.46, thick: 0.65 });
    c.armR = buildArm(c, body, 1, 0.24, 0.34, 0.5, a.arms, { len: 0.46, thick: 0.65 });
  }
  addSurface(c, body, { x: 0, y: 0.2, z: 0.02, sx: 0.28, sy: 0.26, sz: 0.48, count: 5 });
  makeHead(c, body, 0, 0.76, 0.92, { scale: 0.88 });
  addBacks(c, body, 0, 0.38, 0.02, { wing: { x: 0.15, y: 0.34, z: 0.18, size: 0.95 }, span: 0.3 });
  if (a.tail !== 'none') c.tail = buildTail(c, body, 0, 0.04, -0.64, 1.1);
}

function frameCentaur(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 0.94, 0);
  P(body, 'sphere', M.primary, [0, 0.08, -0.02], [0.38, 0.4, 0.7]);
  P(body, 'sphere', M.light, [0, 0.1, 0.44], [0.36, 0.4, 0.36]);
  for (const s of [-1, 1]) P(body, 'sphere', M.secondary, [s * 0.26, 0.02, -0.4], [0.24, 0.32, 0.34]);
  for (const s of [-1, 1]) {
    addLeg(c, c.root, s * 0.24, 0.9, 0.46, { len: 0.9, thick: 1.08, type: a.limbType });
    addLeg(c, c.root, s * 0.26, 0.92, -0.42, { len: 0.92, thick: 1.16, type: a.limbType });
  }
  const upper = grp(body, 0, 0.34, 0.44);
  P(upper, 'box', M.secondary, [0, 0.14, -0.02], [0.3, 0.34, 0.26]);
  P(upper, 'box', M.primary, [0, 0.48, -0.02], [0.42, 0.5, 0.3]);
  P(upper, 'sphere', M.light, [0, 0.56, 0.08], [0.24, 0.24, 0.2]);
  P(upper, 'box', M.accent, [0, 0.3, 0.12], [0.34, 0.08, 0.1]);
  for (const s of [-1, 1]) P(upper, 'sphere', M.accent, [s * 0.27, 0.68, -0.02], [0.13, 0.12, 0.16]);
  P(upper, 'cyl', M.secondary, [0, 0.8, 0], [0.095, 0.14, 0.1]);
  if (a.arms !== 'none') {
    c.armL = buildArm(c, upper, -1, 0.3, 0.68, 0.0, a.arms, { len: 0.78, thick: 0.9 });
    c.armR = buildArm(c, upper, 1, 0.3, 0.68, 0.0, a.arms, { len: 0.78, thick: 0.9 });
  }
  addSurface(c, body, { x: 0, y: 0.14, z: 0, sx: 0.34, sy: 0.28, sz: 0.6 });
  addSurface(c, upper, { x: 0, y: 0.48, z: -0.02, sx: 0.2, sy: 0.26, sz: 0.16, count: 4 });
  makeHead(c, upper, 0, 0.9, 0.02, { scale: 0.92 });
  addBacks(c, body, 0, 0.36, 0.36, { wing: { x: 0.17, y: 0.92, z: 0.28, size: 1.0 }, span: 0.3 });
  if (a.tail !== 'none') c.tail = buildTail(c, body, 0, 0.1, -0.72, 1);
}

function frameSerpent(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 0, 0);
  const segs = 8;
  const spine: Array<[number, number]> = [];
  let first: V3 = [0, 0.24, -0.95];
  let last: V3 = [0, 1.24, 0.85];
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const z = -0.95 + t * 1.8;
    const x = Math.sin(t * Math.PI * 1.7) * (0.2 + 0.18 * t) * (1 - 0.7 * Math.pow(t, 4));
    const rise = Math.pow(Math.max(0, t - 0.55) / 0.45, 1.7);
    const y = 0.24 + rise;
    const r = 0.15 + 0.13 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.06));
    P(body, 'sphere', i % 2 ? M.primary : M.light, [x, y, z], [r * 1.05, r * 0.95, r * 1.55]);
    P(body, 'sphere', M.secondary, [x, y - r * 0.55, z], [r * 0.8, r * 0.35, r * 0.9]);
    if (i >= 2) spine.push([z, y + r * 0.72 - 0.5]);
    if (i === 0) first = [x, y, z];
    last = [x, y, z];
  }
  addBacks(c, body, 0, 0.5, 0, { spine, span: 0.3 });
  P(body, 'cyl', M.primary, [last[0], last[1] + 0.12, last[2] + 0.05], [0.15, 0.34, 0.16], [0.4, 0, 0]);
  makeHead(c, body, last[0], last[1] + 0.3, last[2] + 0.12, { scale: 0.95 });
  if (a.arms === 'fins') {
    for (const s of [-1, 1]) fin(body, c.M.membrane, [s * 0.32, 0.98, 0.5], [0.55, 0.5, 0.55], [0.2, s * 1.15, -s * 0.5]);
    for (const s of [-1, 1]) P(body, 'cone', M.accent, [s * 0.2, 1.0, 0.42], [0.06, 0.3, 0.06], [-0.4, 0, -s * 1.1]);
  }
  addSurface(c, body, { x: 0, y: 0.4, z: 0.1, sx: 0.3, sy: 0.34, sz: 0.6, count: 6 });
  c.tail = serpentTail(c, body, [first[0], first[1] + 0.02, first[2] - 0.12], 1);
}

function frameLeviathan(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 0, 0);
  const segs = 11;
  const spine: Array<[number, number]> = [];
  let first: V3 = [0, 0.34, -1.35];
  let last: V3 = [0, 1.4, 1.05];
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const z = -1.35 + t * 2.4;
    const x = Math.sin(t * Math.PI * 1.8) * (0.24 + 0.16 * t) * (1 - 0.65 * Math.pow(t, 5));
    const rise = Math.pow(Math.max(0, t - 0.62) / 0.38, 1.8) * 1.05;
    const y = 0.34 + rise;
    const r = 0.2 + 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.08));
    P(body, 'sphere', i % 2 ? M.primary : M.light, [x, y, z], [r * 1.08, r * 0.98, r * 1.5]);
    P(body, 'sphere', M.secondary, [x, y - r * 0.55, z], [r * 0.85, r * 0.38, r * 0.95]);
    P(body, 'cone', M.accent, [x, y + r * 0.95, z], [0.06, 0.22 + r * 0.3, 0.06], [-0.35, 0, 0]);
    spine.push([z, y + r + 0.1 - 0.6]);
    if (i === 0) first = [x, y, z];
    last = [x, y, z];
  }
  addBacks(c, body, 0, 0.6, 0, { spine, span: 0.35 });
  for (const s of [-1, 1]) {
    fin(body, M.membrane, [s * 0.36, 0.74, 0.55], [0.9, 0.8, 0.9], [0.1, s * 1.25, -s * 0.45]);
    P(body, 'cone', M.accent, [s * 0.26, 0.8, 0.48], [0.07, 0.4, 0.07], [-0.3, 0, -s * 1.2]);
  }
  addSurface(c, body, { x: 0, y: 0.5, z: 0.1, sx: 0.36, sy: 0.42, sz: 0.8, count: 7 });
  P(body, 'cyl', M.primary, [last[0], last[1] + 0.16, last[2] + 0.08], [0.2, 0.42, 0.22], [0.4, 0, 0]);
  makeHead(c, body, last[0], last[1] + 0.4, last[2] + 0.16, { scale: 1.12, bigHorns: true });
  c.tail = serpentTail(c, body, [first[0], first[1], first[2] - 0.12], 1.35);
}

function frameWorm(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 0, 0);
  const segs = 6;
  const spine: Array<[number, number]> = [];
  let first: V3 = [0, 0.34, -0.9];
  const xs: number[] = [];
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const z = -0.9 + t * 1.5;
    const x = Math.sin(t * Math.PI * 1.3) * 0.16;
    const y = 0.34 + 0.1 * t + (i === segs - 1 ? 0.14 : 0);
    const r = 0.3 + 0.05 * Math.sin(t * Math.PI);
    P(body, 'sphere', i % 2 ? M.primary : M.light, [x, y, z], [r * 1.12, r * 0.92, r * 0.86]);
    P(body, 'torus', M.secondary, [x, y, z - 0.13], [r * 0.95, r * 0.86, r * 0.3], [Math.PI / 2, 0, 0]);
    spine.push([z, y + r * 0.9 - 0.3]);
    xs.push(x);
    if (i === 0) first = [x, y, z];
  }
  for (let i = 0; i < segs - 1; i++) {
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
      P(body, 'cone', M.dark, [xs[i] + s * (0.3 + k * 0.03), 0.14, -0.76 + i * 0.27 + k * 0.1], [0.035, 0.2, 0.035], [Math.PI - 0.5, 0, -s * 0.8]);
    }
  }
  addBacks(c, body, 0, 0.3, 0.0, { spine, span: 0.3 });
  addSurface(c, body, { x: 0, y: 0.4, z: 0.0, sx: 0.28, sy: 0.26, sz: 0.5, count: 5 });
  const lx = xs[segs - 1];
  P(body, 'cyl', M.primary, [lx, 0.62, 0.66], [0.24, 0.26, 0.24], [0.5, 0, 0]);
  makeHead(c, body, lx, 0.72, 0.76, { scale: 0.88 });
  const tail = buildTail(c, body, first[0], first[1], first[2] - 0.24, 0.8);
  if (tail) c.tail = tail;
}

function frameInsect(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 0.6, 0);
  P(body, 'sphere', M.primary, [0, 0.14, -0.5], [0.36, 0.32, 0.46]);
  P(body, 'sphere', M.secondary, [0, 0.16, -0.34], [0.34, 0.28, 0.12]);
  P(body, 'sphere', M.light, [0, 0.12, 0.04], [0.3, 0.28, 0.3]);
  P(body, 'sphere', M.secondary, [0, 0.2, 0.22], [0.2, 0.18, 0.16]);
  P(body, 'cone', M.accent, [0, 0.2, -0.96], [0.09, 0.26, 0.09], [-1.9, 0, 0]);
  const legType: LimbId = a.limbType === 'hoof' || a.limbType === 'stub' || a.limbType === 'root' ? 'claw' : a.limbType;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) addLeg(c, c.root, s * 0.2, 0.52, 0.2 - i * 0.17, { len: 0.7, thick: 0.62, type: legType, splayZ: s * 0.8, splayY: s * (i - 1) * 0.3 });
  }
  if (a.backs.includes('wings')) addWingPair(c, body, 0.12, 0.36, -0.08, 0.85, 'insect');
  addBacks(c, body, 0, 0.42, -0.3, { noWings: true, span: 0.3 });
  addSurface(c, body, { x: 0, y: 0.34, z: -0.25, sx: 0.3, sy: 0.22, sz: 0.42, count: 5 });
  makeHead(c, body, 0, 0.24, 0.42, { scale: 0.74 });
  addAntennae(c.head, c, 0.74);
  const tail = buildTail(c, body, 0, 0.16, -0.94, 0.85);
  if (tail) c.tail = tail;
}

function frameArachnid(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 0.58, 0);
  P(body, 'sphere', M.primary, [0, 0.16, 0.28], [0.34, 0.28, 0.34]);
  P(body, 'sphere', M.primary, [0, 0.32, -0.48], [0.48, 0.44, 0.56]);
  P(body, 'sphere', M.light, [0, 0.44, -0.46], [0.34, 0.32, 0.42]);
  for (let i = 0; i < 3; i++) P(body, 'cone4', M.accent, [0, 0.66 - i * 0.06, -0.24 - i * 0.22], [0.09, 0.05, 0.16], [-0.35, 0, 0]);
  const legType: LimbId = a.limbType === 'hoof' || a.limbType === 'stub' || a.limbType === 'root' ? 'claw' : a.limbType;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) addLeg(c, c.root, s * 0.26, 0.56, 0.44 - i * 0.22, { len: 0.94, thick: 0.72, type: legType, splayZ: s * 0.98, splayY: s * (i - 1.5) * 0.3 });
  }
  for (const s of [-1, 1]) {
    P(body, 'cone', M.accent, [s * 0.12, 0.02, 0.56], [0.07, 0.26, 0.07], [Math.PI - 0.5, 0, -s * 0.2]);
    P(body, 'sphere', M.glowSoft, [s * 0.12, -0.12, 0.66], [0.045, 0.05, 0.045], undefined, false);
  }
  addBacks(c, body, 0, 0.6, -0.42, { wing: { x: 0.2, y: 0.62, z: -0.4, size: 0.95 }, span: 0.36 });
  addSurface(c, body, { x: 0, y: 0.4, z: -0.42, sx: 0.42, sy: 0.32, sz: 0.46, count: 5 });
  makeHead(c, body, 0, 0.18, 0.58, { scale: 0.62 });
  const tail = a.tail === 'stinger' ? buildTail(c, body, 0, 0.34, -1.0, 1.1) : undefined;
  if (tail) c.tail = tail;
}

function frameCrab(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 0.56, 0);
  P(body, 'sphere', M.primary, [0, 0.14, 0], [0.64, 0.24, 0.48]);
  P(body, 'sphere', M.light, [0, 0.28, -0.04], [0.5, 0.16, 0.36]);
  P(body, 'sphere', M.secondary, [0, 0.0, 0.04], [0.54, 0.14, 0.42]);
  for (let i = 0; i < 3; i++) P(body, 'cone', M.accent, [0, 0.42, 0.2 - i * 0.2], [0.07, 0.16 - i * 0.02, 0.07], [-0.25, 0, 0]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) addLeg(c, c.root, s * 0.44, 0.44, 0.26 - i * 0.22, { len: 0.8, thick: 0.7, type: 'claw', splayZ: s * 1.02, splayY: s * (i - 1) * 0.3 });
  }
  const armType: ArmId = a.arms === 'none' ? 'pincers' : a.arms;
  c.armL = buildArm(c, body, -1, 0.4, 0.2, 0.3, armType, { len: 0.72, thick: 1.35 });
  c.armR = buildArm(c, body, 1, 0.4, 0.2, 0.3, armType, { len: 0.72, thick: 1.35 });
  c.armL.rotation.set(-0.35, 0, -0.82);
  c.armR.rotation.set(-0.35, 0, 0.82);
  addBacks(c, body, 0, 0.4, -0.04, { wing: { x: 0.22, y: 0.42, z: -0.1, size: 0.95 }, span: 0.36 });
  addSurface(c, body, { x: 0, y: 0.22, z: 0, sx: 0.5, sy: 0.16, sz: 0.36, count: 5 });
  makeHead(c, body, 0, 0.24, 0.42, { scale: 0.58 });
  for (const s of [-1, 1]) {
    P(body, 'cyl', M.secondary, [s * 0.16, 0.46, 0.16], [0.03, 0.16, 0.03]);
    P(body, 'sphere', M.glow, [s * 0.16, 0.55, 0.17], [0.05, 0.05, 0.045], undefined, false);
  }
  const tail = buildTail(c, body, 0, 0.14, -0.6, 0.8);
  if (tail) c.tail = tail;
}

function frameAvian(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 1.0, 0);
  P(body, 'sphere', M.primary, [0, 0.24, 0.0], [0.34, 0.46, 0.36], [0.22, 0, 0]);
  P(body, 'sphere', M.light, [0, 0.28, 0.14], [0.26, 0.32, 0.22]);
  P(body, 'sphere', M.secondary, [0, 0.06, -0.3], [0.2, 0.16, 0.26], [0.5, 0, 0]);
  addSurface(c, body, { x: 0, y: 0.3, z: 0.0, sx: 0.28, sy: 0.32, sz: 0.26, count: 5 });
  for (const s of [-1, 1]) addLeg(c, c.root, s * 0.14, 0.96, 0.02, { len: 0.96, thick: 0.62, type: 'talon' });
  const kind: WingKind = c.def.race === 'elf' || a.surface === 'feather' ? 'feather' : 'membrane';
  addWingPair(c, body, 0.24, 0.34, -0.02, 1.15, kind);
  makeHead(c, body, 0, 0.74, 0.14, { scale: 0.72 });
  for (let i = 0; i < 3; i++) P(c.head, 'cone', M.accent, [0, (0.3 + i * 0.03) * 0.72, (-0.08 - i * 0.08) * 0.72], [0.04, 0.24, 0.03], [-0.7 - i * 0.2, 0, 0]);
  addBacks(c, body, 0, 0.5, -0.2, { noWings: true, span: 0.24 });
  const tail = buildTail(c, body, 0, 0.08, -0.36, 1.05);
  if (tail) c.tail = tail;
  else {
    const g = grp(body, 0, 0.06, -0.36);
    for (let i = 0; i < 4; i++) P(g, 'sphere', i % 2 ? M.accent : M.light, [(i - 1.5) * 0.05, 0.06, -0.2], [0.05, 0.035, 0.26], [-0.35, 0, (i - 1.5) * 0.16]);
    c.tail = g;
  }
}

function framePiscine(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 1.15, 0);
  P(body, 'sphere', M.primary, [0, 0.0, 0], [0.36, 0.64, 0.44], [0.12, 0, 0]);
  P(body, 'sphere', M.light, [0, -0.06, 0.14], [0.27, 0.46, 0.28], [0.12, 0, 0]);
  P(body, 'sphere', M.secondary, [0, 0.34, -0.02], [0.16, 0.2, 0.34]);
  for (const s of [-1, 1]) {
    fin(body, M.membrane, [s * 0.32, -0.04, 0.14], [0.52, 0.44, 0.52], [0.2, s * Math.PI * 0.62, -s * 0.55]);
    P(body, 'cone', M.accent, [s * 0.26, -0.02, 0.12], [0.05, 0.22, 0.05], [0.3, 0, -s * 1.25]);
    P(body, 'sphere', M.accent, [s * 0.3, 0.12, -0.04], [0.07, 0.16, 0.2], [0.2, 0, 0]);
    fin(body, M.membrane, [s * 0.14, -0.54, -0.06], [0.3, 0.3, 0.3], [0.3, s * 0.9, -s * 1.0]);
  }
  fin(body, M.membrane, [0, 0.44, 0.08], [0.62, 0.7, 0.62], [0, -Math.PI / 2, 0.15]);
  addBacks(c, body, 0, 0.52, -0.02, { wing: { x: 0.2, y: 0.3, z: 0.0, size: 1.0 }, span: 0.26 });
  addSurface(c, body, { x: 0, y: 0.2, z: -0.06, sx: 0.24, sy: 0.3, sz: 0.3, count: 5 });
  makeHead(c, body, 0, 0.24, 0.32, { scale: 0.68 });
  const g = grp(body, 0, 0.0, -0.42);
  fin(g, M.membrane, [0, 0.02, 0], [0.62, 0.62, 0.62], [0, Math.PI / 2, 0.45]);
  fin(g, M.membrane, [0, 0.0, 0], [0.62, 0.62, 0.62], [0, Math.PI / 2, -0.45]);
  c.tail = g;
}

function frameManta(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 1.15, 0);
  P(body, 'sphere', M.primary, [0, 0.0, 0], [0.48, 0.15, 0.5]);
  P(body, 'sphere', M.light, [0, 0.06, -0.02], [0.34, 0.11, 0.36]);
  P(body, 'sphere', M.secondary, [0, -0.04, 0.04], [0.36, 0.1, 0.4]);
  for (const s of [-1, 1]) {
    P(body, 'box', M.primary, [s * 0.19, 0.0, 0.44], [0.1, 0.09, 0.3], [0, -s * 0.15, 0]);
    P(body, 'sphere', M.dark, [s * 0.2, 0.04, 0.58], [0.06, 0.05, 0.06]);
  }
  addWingPair(c, body, 0.38, 0.02, 0.0, 0.9, 'kite');
  addBacks(c, body, 0, 0.14, -0.06, { noWings: true, span: 0.28 });
  addSurface(c, body, { x: 0, y: 0.06, z: -0.04, sx: 0.34, sy: 0.1, sz: 0.34, count: 4 });
  makeHead(c, body, 0, 0.06, 0.5, { scale: 0.58 });
  const g = grp(body, 0, 0.0, -0.5);
  P(g, 'cyl', M.secondary, [0, 0.02, -0.26], [0.05, 0.56, 0.05], [-1.5, 0, 0]);
  P(g, 'cyl', M.secondary, [0, 0.08, -0.76], [0.035, 0.5, 0.035], [-1.45, 0, 0]);
  P(g, 'cone', M.accent, [0, 0.14, -1.14], [0.045, 0.3, 0.045], [-1.45, 0, 0]);
  if (a.tail === 'lantern') {
    P(g, 'cyl', M.accent, [0, 0.44, -1.0], [0.02, 0.24, 0.02], [0.2, 0, 0]);
    P(g, 'sphere', M.glow, [0, 0.58, -1.04], [0.08, 0.08, 0.08], undefined, false);
  } else if (a.tail === 'crystal') {
    for (let i = 0; i < 3; i++) P(g, 'octa', i === 0 ? M.glow : M.accent, [0, 0.2 + i * 0.06, -1.12 - i * 0.07], [0.06, 0.22 - i * 0.04, 0.06], [0.4, i, 0.2]);
  } else if (a.tail === 'stinger' || a.tail === 'spikes') {
    P(g, 'cone', M.glow, [0, 0.2, -1.2], [0.06, 0.3, 0.06], [-1.3, 0, 0], false);
  } else if (a.tail === 'twin') {
    for (const s of [-1, 1]) P(g, 'cone', M.primary, [s * 0.12, 0.14, -1.2], [0.05, 0.45, 0.05], [-1.5, 0, -s * 0.35]);
  }
  c.tail = g;
}

function frameFloating(c: Ctx): void {
  const M = c.M, a = c.a, rng = c.rng;
  const body = c.body;
  body.position.set(0, 1.3, 0);
  P(body, 'sphere', M.primary, [0, 0, 0], [0.38, 0.42, 0.38]);
  P(body, 'sphere', M.glowSoft, [0, 0.0, 0.1], [0.26, 0.28, 0.24], undefined, false);
  P(body, 'sphere', M.glow, [0, 0.0, 0.22], [0.11, 0.12, 0.09], undefined, false);
  P(body, 'torus', M.accent, [0, 0.02, 0], [0.46, 0.46, 0.46], [Math.PI / 2 + 0.35, 0.2, 0.15]);
  P(body, 'sphere', M.secondary, [0, 0.36, -0.02], [0.22, 0.12, 0.22]);
  const nt = 4 + Math.floor(rng() * 2);
  for (let i = 0; i < nt; i++) {
    const ang = (i / nt) * Math.PI * 2;
    const x = Math.cos(ang) * 0.22, z = Math.sin(ang) * 0.22;
    P(body, 'cyl', M.secondary, [x * 1.1, -0.36, z * 1.1], [0.045, 0.32, 0.045], [(rng() - 0.5) * 0.5, 0, Math.cos(ang) * 0.3]);
    P(body, 'cyl', M.primary, [x * 1.35, -0.62, z * 1.35], [0.035, 0.34, 0.035], [0.15, 0, -Math.cos(ang) * 0.25]);
    P(body, 'cone', M.glowSoft, [x * 1.5, -0.86, z * 1.5], [0.045, 0.22, 0.045], [Math.PI, 0, 0], false);
  }
  for (let i = 0; i < 4; i++) {
    const ang = i * 1.57 + 0.6;
    P(body, 'octa', i % 2 ? M.accent : M.glowSoft, [Math.cos(ang) * 0.56, -0.05 + Math.sin(ang * 2) * 0.16, Math.sin(ang) * 0.5], [0.06, 0.16, 0.06], [0.5, ang, 0.4], false);
  }
  if (a.arms !== 'none') {
    c.armL = buildArm(c, body, -1, 0.42, 0.06, 0, a.arms, { len: 0.78, thick: 0.9 });
    c.armR = buildArm(c, body, 1, 0.42, 0.06, 0, a.arms, { len: 0.78, thick: 0.9 });
    c.armL.rotation.z = -0.5;
    c.armR.rotation.z = 0.5;
  }
  addBacks(c, body, 0, 0.34, -0.16, { wing: { x: 0.18, y: 0.26, z: -0.14, size: 1.0 }, span: 0.22 });
  addSurface(c, body, { x: 0, y: 0.05, z: 0, sx: 0.32, sy: 0.3, sz: 0.32, count: 4 });
  makeHead(c, body, 0, 0.52, 0.1, { scale: 0.62 });
  if (a.tail !== 'none') c.tail = buildHangingTail(c, body, 0, -0.38, -0.12, 0.9);
}

function frameDrifter(c: Ctx): void {
  const M = c.M, a = c.a, rng = c.rng;
  const body = c.body;
  body.position.set(0, 1.7, 0);
  P(body, 'sphere', M.primary, [0, 0.2, 0], [0.6, 0.44, 0.6]);
  P(body, 'sphere', M.secondary, [0, 0.06, 0], [0.56, 0.2, 0.56]);
  P(body, 'sphere', M.glowSoft, [0, 0.1, 0], [0.4, 0.24, 0.4], undefined, false);
  P(body, 'torus', M.accent, [0, 0.0, 0], [0.6, 0.6, 0.6], [Math.PI / 2, 0, 0]);
  P(body, 'sphere', M.accent, [0, 0.62, -0.02], [0.16, 0.12, 0.16]);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    P(body, 'cone', i % 2 ? M.accent : M.secondary, [Math.cos(ang) * 0.2, 0.74, Math.sin(ang) * 0.2], [0.05, 0.24, 0.05], [Math.sin(ang) * 0.5, 0, -Math.cos(ang) * 0.5]);
  }
  const nt = 6 + Math.floor(rng() * 3);
  for (let i = 0; i < nt; i++) {
    const ang = (i / nt) * Math.PI * 2 + 0.3;
    const rad = 0.14 + (i % 3) * 0.12;
    const x = Math.cos(ang) * rad, z = Math.sin(ang) * rad;
    const len = 0.8 + rng() * 0.5;
    P(body, 'cyl', M.secondary, [x, -0.16, z], [0.04, 0.3, 0.04], [0.1 * Math.sin(ang), 0, 0.12 * Math.cos(ang)]);
    P(body, 'cyl', M.primary, [x * 1.25, -0.48, z * 1.25], [0.032, len * 0.45, 0.032], [-0.12 * Math.cos(ang), 0, 0.15 * Math.sin(ang)]);
    P(body, 'cone', M.glowSoft, [x * 1.4, -0.68 - len * 0.35, z * 1.4], [0.04, 0.24, 0.04], [Math.PI, 0, 0], false);
  }
  if (a.arms !== 'none') {
    c.armL = buildArm(c, body, -1, 0.42, -0.02, 0.08, a.arms, { len: 0.74, thick: 0.85 });
    c.armR = buildArm(c, body, 1, 0.42, -0.02, 0.08, a.arms, { len: 0.74, thick: 0.85 });
    c.armL.rotation.z = -0.45;
    c.armR.rotation.z = 0.45;
  }
  addBacks(c, body, 0, 0.52, -0.06, { wing: { x: 0.2, y: 0.44, z: -0.08, size: 1.05 }, span: 0.22 });
  addSurface(c, body, { x: 0, y: 0.24, z: 0, sx: 0.5, sy: 0.3, sz: 0.5, count: 4 });
  makeHead(c, body, 0, -0.16, 0.34, { scale: 0.5 });
  if (a.tail !== 'none') c.tail = buildHangingTail(c, body, 0, -0.3, -0.1, 1.1);
}

function frameFlora(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 0, 0);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.2;
    P(body, 'cone', i % 2 ? M.secondary : M.dark, [Math.cos(ang) * 0.3, 0.1, Math.sin(ang) * 0.3], [0.1, 0.34, 0.1], [Math.sin(ang) * 0.9, 0, -Math.cos(ang) * 0.9]);
  }
  P(body, 'cyl', M.secondary, [0, 0.82, 0], [0.24, 1.36, 0.24]);
  P(body, 'taper', M.primary, [0, 1.42, 0], [0.34, 0.62, 0.34]);
  for (let i = 0; i < 3; i++) P(body, 'torus', M.dark, [0, 0.5 + i * 0.32, 0], [0.25 - i * 0.02, 0.25 - i * 0.02, 0.16], [Math.PI / 2, 0, i * 2.1 + 0.5]);
  for (let i = 0; i < 4; i++) {
    const ang = i * 1.6 + 0.3;
    P(body, 'sphere', i % 2 ? M.accent : M.light, [Math.cos(ang) * 0.42, 0.95 + i * 0.13, Math.sin(ang) * 0.42], [0.28, 0.06, 0.13], [0.35, -ang, 0.25]);
  }
  P(body, 'sphere', M.primary, [0, 1.7, 0], [0.42, 0.44, 0.42]);
  P(body, 'sphere', M.light, [0, 1.78, 0.1], [0.3, 0.3, 0.26]);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 + 0.3;
    P(body, 'cone', i % 2 ? M.accent : M.secondary, [Math.cos(ang) * 0.38, 1.92, Math.sin(ang) * 0.38], [0.1, 0.36, 0.06], [Math.sin(ang) * 0.6, 0, -Math.cos(ang) * 0.6]);
  }
  if (a.arms !== 'none') {
    c.armL = buildArm(c, body, -1, 0.38, 1.62, 0.06, a.arms, { len: 0.78, thick: 0.9 });
    c.armR = buildArm(c, body, 1, 0.38, 1.62, 0.06, a.arms, { len: 0.78, thick: 0.9 });
    c.armL.rotation.z = -0.5;
    c.armR.rotation.z = 0.5;
  }
  addBacks(c, body, 0, 1.55, -0.2, { wing: { x: 0.2, y: 1.62, z: -0.16, size: 1.0 }, span: 0.3 });
  addSurface(c, body, { x: 0, y: 0.9, z: 0, sx: 0.22, sy: 0.6, sz: 0.22, count: 5 });
  P(body, 'cyl', M.primary, [0, 2.12, 0.04], [0.1, 0.26, 0.1]);
  makeHead(c, body, 0, 2.26, 0.06, { scale: 0.8 });
  const tail = buildTail(c, body, 0, 1.5, -0.26, 0.95);
  if (tail) c.tail = tail;
}

function frameCrystal(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 0, 0);
  P(body, 'sphere', M.dark, [0, 0.14, 0], [0.5, 0.16, 0.42]);
  const shards: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; rz: number; rx: number; m: string }> = [
    { x: 0, y: 0.95, z: 0, sx: 0.3, sy: 0.95, sz: 0.3, rz: 0.06, rx: -0.05, m: 'p' },
    { x: -0.3, y: 0.66, z: 0.06, sx: 0.22, sy: 0.68, sz: 0.22, rz: 0.3, rx: 0.08, m: 'l' },
    { x: 0.3, y: 0.6, z: -0.04, sx: 0.2, sy: 0.62, sz: 0.2, rz: -0.28, rx: -0.06, m: 'a' },
    { x: -0.16, y: 0.46, z: -0.24, sx: 0.17, sy: 0.5, sz: 0.17, rz: 0.14, rx: 0.34, m: 'p' },
    { x: 0.2, y: 0.42, z: 0.22, sx: 0.15, sy: 0.44, sz: 0.15, rz: -0.18, rx: -0.3, m: 'l' },
    { x: 0.02, y: 0.66, z: 0.16, sx: 0.15, sy: 0.52, sz: 0.15, rz: -0.05, rx: -0.22, m: 'g' },
  ];
  const pick = (m: string): THREE.MeshStandardMaterial => (m === 'l' ? M.light : m === 'a' ? M.accent : m === 'g' ? M.glowSoft : M.primary);
  for (const s of shards) P(body, 'octa', pick(s.m), [s.x, s.y, s.z], [s.sx, s.sy, s.sz], [s.rx, 0.3, s.rz], s.m !== 'g');
  for (let i = 0; i < 5; i++) {
    const ang = i * 1.3 + 0.4;
    P(body, 'octa', i % 2 ? M.accent : M.glowSoft, [Math.cos(ang) * 0.46, 0.12, Math.sin(ang) * 0.38], [0.07, 0.2, 0.07], [Math.cos(ang) * 0.5, ang, -Math.sin(ang) * 0.5], false);
  }
  for (const s of [-1, 1]) P(body, 'octa', M.glowSoft, [s * 0.56, 1.02, 0.1], [0.09, 0.26, 0.09], [0.2, 0, -s * 0.35], false);
  P(body, 'sphere', M.glow, [0, 1.38, 0.14], [0.11, 0.11, 0.11], undefined, false);
  P(body, 'sphere', M.glowSoft, [0, 1.38, 0.14], [0.2, 0.2, 0.2], undefined, false);
  for (let i = 0; i < 3; i++) P(body, 'sphere', M.glowSoft, [0, 1.36, 0.3 + i * 0.1], [0.05 - i * 0.01, 0.05 - i * 0.01, 0.05], undefined, false);
  addBacks(c, body, 0, 1.06, -0.2, { wing: { x: 0.24, y: 1.1, z: -0.18, size: 1.05 }, span: 0.24 });
  addSurface(c, body, { x: 0, y: 0.8, z: 0, sx: 0.34, sy: 0.5, sz: 0.26, count: 4 });
  makeHead(c, body, 0, 1.36, 0.64, { scale: 0.68 });
  const tail = buildTail(c, body, 0, 0.86, -0.3, 1.0);
  if (tail) c.tail = tail;
}

function frameAmoeba(c: Ctx): void {
  const M = c.M, a = c.a;
  const body = c.body;
  body.position.set(0, 1.1, 0);
  P(body, 'sphere', M.primary, [0, 0, 0], [0.52, 0.42, 0.48]);
  P(body, 'sphere', M.light, [0.3, -0.1, 0.14], [0.3, 0.25, 0.3]);
  P(body, 'sphere', M.primary, [-0.28, 0.12, -0.08], [0.32, 0.28, 0.3]);
  P(body, 'sphere', M.light, [0.04, 0.34, -0.04], [0.26, 0.22, 0.26]);
  P(body, 'sphere', M.glowSoft, [0, 0.06, 0.1], [0.28, 0.24, 0.26], undefined, false);
  for (let i = 0; i < 5; i++) {
    const ang = i * 1.25 + 0.3;
    P(body, 'sphere', i % 2 ? M.primary : M.light, [Math.cos(ang) * 0.5, 0.08 + Math.sin(ang * 2) * 0.2, Math.sin(ang) * 0.44], [0.12 + (i % 2) * 0.04, 0.09, 0.12], undefined, false);
  }
  for (let i = 0; i < 3; i++) P(body, 'sphere', i === 0 ? M.glowSoft : M.light, [0.2 - i * 0.2, 0.44 + (i % 2) * 0.08, -0.1 + i * 0.06], [0.07, 0.07, 0.07], undefined, false);
  if (a.arms !== 'none') {
    c.armL = buildArm(c, body, -1, 0.44, 0.04, 0.06, a.arms, { len: 0.7, thick: 0.9 });
    c.armR = buildArm(c, body, 1, 0.44, 0.04, 0.06, a.arms, { len: 0.7, thick: 0.9 });
    c.armL.rotation.z = -0.6;
    c.armR.rotation.z = 0.6;
  }
  addBacks(c, body, 0, 0.42, -0.06, { wing: { x: 0.2, y: 0.38, z: -0.06, size: 0.95 }, span: 0.24 });
  addSurface(c, body, { x: 0, y: 0.2, z: 0, sx: 0.42, sy: 0.26, sz: 0.4, count: 5 });
  makeHead(c, body, 0, 0.16, 0.4, { scale: 0.62 });
  if (a.tail !== 'none') c.tail = buildHangingTail(c, body, 0, -0.14, -0.4, 0.9);
}

// ————————————————————————— Entry —————————————————————————

function fallbackAnatomy(def: UnitDef): AnatomyDef {
  return {
    frame: 'biped', head: 'horned', eyes: 2, limbs: 2, limbType: 'claw', arms: 'claws', backs: ['spines'], tail: 'whip',
    surface: 'skin', halo: false, crown: false, twinHead: false, variant: 0, stage: 1,
    size: def.visual?.scale || 1, width: 1, height: 1, lift: 0,
    primary: def.visual?.primary || '#7fb541', secondary: def.visual?.secondary || '#4a3628',
    accent: def.visual?.accent || '#e0ad48', glow: def.visual?.glow || def.visual?.accent || '#ffd36b',
    ghost: false, anim: 'brawler', seed: 1,
  };
}

export function buildAnatomyModel(def: UnitDef): AnatomyBuild {
  const a: AnatomyDef = (def as UnitDef & { anatomy?: AnatomyDef }).anatomy ?? fallbackAnatomy(def);
  const M = makeMaterials(a);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const c: Ctx = { def, a, M, rng: makeRng((a.seed ^ 0x9e3779b9) >>> 0), root, body, head: body, legs: [] };

  switch (a.frame) {
    case 'biped': frameBiped(c); break;
    case 'brute': frameBrute(c); break;
    case 'colossus': frameColossus(c); break;
    case 'quadruped': frameQuadruped(c); break;
    case 'stag': frameStag(c); break;
    case 'raptor': frameRaptor(c); break;
    case 'centaur': frameCentaur(c); break;
    case 'serpent': frameSerpent(c); break;
    case 'leviathan': frameLeviathan(c); break;
    case 'worm': frameWorm(c); break;
    case 'insect': frameInsect(c); break;
    case 'arachnid': frameArachnid(c); break;
    case 'crab': frameCrab(c); break;
    case 'avian': frameAvian(c); break;
    case 'piscine': framePiscine(c); break;
    case 'manta': frameManta(c); break;
    case 'floating': frameFloating(c); break;
    case 'drifter': frameDrifter(c); break;
    case 'flora': frameFlora(c); break;
    case 'crystal': frameCrystal(c); break;
    case 'amoeba': frameAmoeba(c); break;
    default: frameBiped(c); break;
  }

  root.position.y = a.lift;
  root.scale.set(a.width, a.height, a.width);

  const rig: Rig = { root, body: c.body, head: c.head, anim: a.anim, hover: a.lift };
  if (c.armL) rig.armL = c.armL;
  if (c.armR) rig.armR = c.armR;
  if (c.legs.length) {
    rig.legs = c.legs;
    rig.legL = c.legs[0];
    rig.legR = c.legs[1] ?? c.legs[0];
  }
  if (c.wingsL) rig.wingsL = c.wingsL;
  if (c.wingsR) rig.wingsR = c.wingsR;
  if (c.tail) rig.tail = c.tail;

  return { rig, mats: M.mats, glowMats: M.glowMats };
}
