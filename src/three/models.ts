import * as THREE from 'three';
import type { UnitDef } from '../game/types';
import { buildAnatomyModel } from './anatomy';

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 8, 6),
  sphereHi: new THREE.SphereGeometry(1, 10, 8),
  cone: new THREE.ConeGeometry(1, 1, 6),
  cone4: new THREE.ConeGeometry(1, 1, 4),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 7),
  cylTaper: new THREE.CylinderGeometry(0.66, 1, 1, 7),
  ico: new THREE.IcosahedronGeometry(1, 0),
  octa: new THREE.OctahedronGeometry(1, 0),
  dodeca: new THREE.DodecahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.16, 5, 14),
  torusArc: new THREE.TorusGeometry(0.5, 0.045, 5, 12, Math.PI * 1.25),
  ring: new THREE.RingGeometry(0.7, 0.98, 28),
};
type GeoKey = keyof typeof GEO;

function part(
  parent: THREE.Object3D,
  geo: GeoKey,
  mat: THREE.Material,
  pos: [number, number, number],
  scale: [number, number, number],
  rot?: [number, number, number],
  cast = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(GEO[geo], mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = cast;
  mesh.receiveShadow = cast;
  parent.add(mesh);
  return mesh;
}

function grp(parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function mat(color: string, opts: { rough?: number; metal?: number; emissive?: string; ei?: number; opacity?: number; double?: boolean } = {}): THREE.MeshStandardMaterial {
  const c = new THREE.Color(color);
  const m = new THREE.MeshStandardMaterial({
    color: c,
    roughness: opts.rough ?? 0.76,
    metalness: opts.metal ?? 0.08,
    flatShading: true,
    emissive: new THREE.Color(opts.emissive ?? '#000000'),
    emissiveIntensity: opts.ei ?? 0,
    transparent: (opts.opacity ?? 1) < 1,
    opacity: opts.opacity ?? 1,
    side: opts.double ? THREE.DoubleSide : THREE.FrontSide,
  });
  m.userData.baseEmissive = m.emissive.clone();
  m.userData.baseEI = m.emissiveIntensity;
  return m;
}

function shade(hex: string, factor: number): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

interface Pal {
  skin: THREE.MeshStandardMaterial;
  cloth: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  light: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  bone: THREE.MeshStandardMaterial;
  hair: THREE.MeshStandardMaterial;
  membrane: THREE.MeshStandardMaterial;
  glow: THREE.MeshStandardMaterial;
  glowSoft: THREE.MeshStandardMaterial;
  all: THREE.MeshStandardMaterial[];
  glowHex: string;
  spectral: boolean;
}

function palette(v: UnitDef['visual'], spectral = false): Pal {
  const glowHex = v.glow ?? v.accent;
  const skin = mat(v.primary, spectral ? { rough: 0.5, emissive: v.primary, ei: 0.45, opacity: 0.88 } : { rough: 0.78 });
  const cloth = mat(v.secondary, spectral ? { rough: 0.6, emissive: v.secondary, ei: 0.3, opacity: 0.8 } : { rough: 0.86 });
  const accent = mat(v.accent, { rough: 0.5, metal: 0.35 });
  const dark = mat(shade(v.secondary, 0.55), { rough: 0.9 });
  const light = mat(shade(v.primary, 1.25), { rough: 0.7 });
  const metal = mat(v.accent, { rough: 0.36, metal: 0.7 });
  const bone = mat('#d8d2bd', { rough: 0.8 });
  const hair = mat(shade(v.secondary, 0.45), { rough: 0.95 });
  const membrane = mat(spectral ? shade(v.primary, 0.75) : shade(v.accent, 0.8), {
    rough: 0.82,
    double: true,
    opacity: spectral ? 0.68 : 0.96,
    emissive: spectral ? v.primary : '#000000',
    ei: spectral ? 0.3 : 0,
  });
  const glow = mat(glowHex, { rough: 0.25, emissive: glowHex, ei: 2.4 });
  const glowSoft = mat(glowHex, { rough: 0.35, emissive: glowHex, ei: 1.2, opacity: 0.55 });
  return {
    skin, cloth, accent, dark, light, metal, bone, hair, membrane, glow, glowSoft,
    all: [skin, cloth, accent, dark, light, metal, bone, hair, membrane],
    glowHex,
    spectral,
  };
}

function wingGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const verts = new Float32Array([
    0, 0, 0,
    0.5, 0.62, -0.05,
    1.25, 0.34, -0.1,
    0.92, -0.18, -0.06,
    0.3, -0.36, -0.02,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.setIndex([0, 1, 2, 0, 2, 4, 2, 3, 4]);
  geo.computeVertexNormals();
  return geo;
}
const WING_GEO = wingGeometry();

function addWings(body: THREE.Group, p: Pal, x: number, y: number, z: number, size = 1): { left: THREE.Group; right: THREE.Group } {
  const right = grp(body, x, y, z);
  const left = grp(body, -x, y, z);
  left.scale.x = -1;
  const rw = new THREE.Mesh(WING_GEO, p.membrane);
  rw.scale.setScalar(size);
  rw.castShadow = true;
  const lw = new THREE.Mesh(WING_GEO, p.membrane);
  lw.scale.setScalar(size);
  lw.castShadow = true;
  right.add(rw);
  left.add(lw);
  // Wing bones
  for (const g of [right, left]) {
    part(g, 'cyl', p.dark, [0.25 * size, 0.3 * size, 0.02], [0.055 * size, 0.75 * size, 0.055 * size], [0, 0, -0.75], false);
    part(g, 'cyl', p.dark, [0.82 * size, 0.3 * size, 0.0], [0.04 * size, 0.85 * size, 0.04 * size], [0, 0, -1.25], false);
  }
  return { left, right };
}

export type WeaponType =
  | 'none' | 'axe' | 'hammer' | 'sword' | 'greatsword' | 'dagger' | 'spear' | 'staff' | 'skullstaff'
  | 'orbstaff' | 'bow' | 'shield' | 'scythe' | 'lantern' | 'banner' | 'orb';

function buildWeapon(type: WeaponType, p: Pal, spectral = false): THREE.Group {
  const g = new THREE.Group();
  const bladeMat = spectral ? p.light : p.metal;
  switch (type) {
    case 'axe': {
      part(g, 'cyl', p.dark, [0, 0.28, 0], [0.04, 1.0, 0.04]);
      part(g, 'box', bladeMat, [0.2, 0.68, 0], [0.4, 0.32, 0.07], [0, 0, -0.15]);
      part(g, 'box', p.glow, [0.39, 0.68, 0], [0.055, 0.38, 0.09], [0, 0, -0.15], false);
      part(g, 'box', bladeMat, [-0.15, 0.68, 0], [0.18, 0.2, 0.06], [0, 0, 0.35]);
      break;
    }
    case 'hammer': {
      part(g, 'cyl', p.dark, [0, 0.26, 0], [0.05, 1.0, 0.05]);
      part(g, 'box', p.dark, [0, 0.76, 0], [0.62, 0.36, 0.42]);
      part(g, 'box', p.accent, [0, 0.76, 0.22], [0.5, 0.28, 0.06]);
      part(g, 'box', p.accent, [-0.32, 0.76, 0], [0.08, 0.42, 0.46]);
      part(g, 'box', p.glow, [0.32, 0.76, 0], [0.06, 0.3, 0.3], undefined, false);
      break;
    }
    case 'sword':
    case 'greatsword': {
      const len = type === 'greatsword' ? 1.22 : 0.86;
      const wid = type === 'greatsword' ? 0.2 : 0.13;
      part(g, 'cyl', p.dark, [0, 0.02, 0], [0.045, 0.28, 0.045]);
      part(g, 'box', p.accent, [0, 0.17, 0], [0.44, 0.08, 0.12]);
      part(g, 'box', bladeMat, [0, 0.22 + len / 2, 0], [wid, len, 0.055]);
      part(g, 'cone', bladeMat, [0, 0.24 + len, 0], [wid * 0.62, 0.24, wid * 0.3]);
      part(g, 'box', p.glow, [0, 0.24 + len * 0.55, 0.035], [wid * 0.24, len * 0.55, 0.025], undefined, false);
      break;
    }
    case 'dagger': {
      part(g, 'cyl', p.dark, [0, 0.02, 0], [0.035, 0.2, 0.035]);
      part(g, 'box', p.accent, [0, 0.13, 0], [0.26, 0.055, 0.09]);
      part(g, 'box', bladeMat, [0, 0.48, 0], [0.1, 0.6, 0.045]);
      part(g, 'cone', bladeMat, [0, 0.86, 0], [0.06, 0.18, 0.03]);
      part(g, 'box', p.glow, [0, 0.48, 0.028], [0.035, 0.4, 0.02], undefined, false);
      break;
    }
    case 'spear': {
      part(g, 'cyl', p.dark, [0, 0.35, 0], [0.04, 1.85, 0.04]);
      part(g, 'cone', bladeMat, [0, 1.42, 0], [0.14, 0.44, 0.09]);
      part(g, 'box', p.accent, [0, 1.18, 0], [0.22, 0.07, 0.12]);
      part(g, 'cone', p.accent, [0, 1.08, 0.08], [0.05, 0.2, 0.05], [0.5, 0, 0]);
      break;
    }
    case 'staff':
    case 'orbstaff':
    case 'skullstaff': {
      part(g, 'cyl', p.dark, [0, 0.3, 0], [0.045, 1.85, 0.045]);
      if (type === 'skullstaff') {
        part(g, 'sphere', p.bone, [0, 1.24, 0], [0.2, 0.22, 0.2]);
        part(g, 'box', p.dark, [0, 1.12, 0.13], [0.16, 0.1, 0.12]);
        part(g, 'cone', p.bone, [-0.2, 1.38, 0], [0.055, 0.3, 0.055], [0, 0, 0.6]);
        part(g, 'cone', p.bone, [0.2, 1.38, 0], [0.055, 0.3, 0.055], [0, 0, -0.6]);
        part(g, 'sphere', p.glow, [-0.075, 1.24, 0.17], [0.04, 0.04, 0.03], undefined, false);
        part(g, 'sphere', p.glow, [0.075, 1.24, 0.17], [0.04, 0.04, 0.03], undefined, false);
      } else {
        part(g, 'sphere', p.glow, [0, 1.3, 0], [0.17, 0.17, 0.17], undefined, false);
        if (type === 'orbstaff') {
          const ring = part(g, 'torus', p.accent, [0, 1.3, 0], [0.26, 0.26, 0.26], [Math.PI / 2, 0, 0], false);
          ring.userData.spin = true;
        }
        part(g, 'cone', p.accent, [-0.23, 1.3, 0], [0.05, 0.28, 0.05], [0, 0, 0.9]);
        part(g, 'cone', p.accent, [0.23, 1.3, 0], [0.05, 0.28, 0.05], [0, 0, -0.9]);
      }
      break;
    }
    case 'bow': {
      const bow = part(g, 'torusArc', p.accent, [0, 0.1, 0.12], [0.95, 0.95, 0.95], [0, 0, -0.2]);
      bow.rotation.z = -0.25;
      part(g, 'box', p.light, [0.13, 0.1, 0.12], [0.022, 1.02, 0.022], [0, 0, 0.06], false);
      break;
    }
    case 'shield': {
      part(g, 'cyl', p.dark, [0, 0, 0], [0.5, 0.07, 0.6], [Math.PI / 2, 0, 0]);
      part(g, 'cyl', p.accent, [0, 0, 0.07], [0.38, 0.06, 0.48], [Math.PI / 2, 0, 0]);
      part(g, 'sphere', p.metal, [0, 0, 0.12], [0.14, 0.14, 0.1]);
      part(g, 'box', p.glow, [0, 0.3, 0.12], [0.08, 0.2, 0.04], undefined, false);
      break;
    }
    case 'scythe': {
      part(g, 'cyl', p.dark, [0.05, 0.28, 0], [0.05, 1.9, 0.05], [0, 0, -0.2]);
      const blade = part(g, 'torusArc', bladeMat, [0.32, 1.22, 0], [1.25, 1.25, 1.25], [0, 0, -1.55]);
      blade.rotation.z = -1.5;
      part(g, 'cone', p.glow, [0.82, 1.3, 0], [0.09, 0.42, 0.06], [0, 0, -1.2], false);
      break;
    }
    case 'lantern': {
      part(g, 'cyl', p.accent, [0, 0.22, 0], [0.035, 0.62, 0.035]);
      part(g, 'box', p.dark, [0, 0.46, 0], [0.26, 0.06, 0.26]);
      part(g, 'sphere', p.glow, [0, 0.22, 0], [0.16, 0.2, 0.16], undefined, false);
      break;
    }
    case 'banner': {
      part(g, 'cyl', p.dark, [0, 0.45, 0], [0.045, 2.2, 0.045]);
      part(g, 'box', p.cloth, [0.34, 1.18, 0], [0.62, 0.72, 0.05]);
      part(g, 'box', p.accent, [0.34, 1.52, 0.03], [0.66, 0.07, 0.06]);
      part(g, 'cone', p.accent, [0, 1.62, 0], [0.11, 0.34, 0.11]);
      break;
    }
    case 'orb': {
      part(g, 'sphere', p.glow, [0, 0.12, 0.14], [0.14, 0.14, 0.14], undefined, false);
      break;
    }
    default:
      break;
  }
  return g;
}

export interface Rig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  /** Movement / attack style from the anatomy descriptor. */
  anim?: 'brawler' | 'slither' | 'hover' | 'skitter' | 'swoop' | 'stomp' | 'lunge' | 'cast' | 'spin';
  /** Extra height offset already applied under root (hovering frames). */
  hover?: number;
  armL?: THREE.Group;
  armR?: THREE.Group;
  legL?: THREE.Group;
  legR?: THREE.Group;
  wingsL?: THREE.Group;
  wingsR?: THREE.Group;
  tail?: THREE.Group;
  legs?: THREE.Group[];
  weaponL?: THREE.Group;
  weaponR?: THREE.Group;
}

interface HumanoidCfg {
  bulk?: number;
  height?: number;
  robes?: boolean;
  spectral?: boolean;
  headKind?: 'normal' | 'helm' | 'skull' | 'hood' | 'crown';
  helm?: 'none' | 'dome' | 'horned' | 'winged' | 'crown' | 'antlers' | 'skull' | 'mohawk' | 'topknot' | 'crest';
  ears?: 'none' | 'pointed' | 'long';
  tusks?: boolean;
  horns?: 'none' | 'small' | 'big' | 'swept';
  wings?: 'none' | 'demon' | 'small' | 'feathered';
  tail?: boolean;
  cape?: boolean;
  tabard?: boolean;
  pauldrons?: 'none' | 'small' | 'large' | 'spiked';
  weaponR?: WeaponType;
  weaponL?: WeaponType;
  quiver?: boolean;
  halo?: boolean;
  hair?: 'none' | 'long' | 'topknot' | 'mohawk';
  openMouth?: boolean;
  robeTrim?: boolean;
  gemCore?: boolean;
}

function buildHumanoid(root: THREE.Group, p: Pal, cfg: HumanoidCfg): Rig {
  const bulk = cfg.bulk ?? 1;
  const h = cfg.height ?? 1;
  const spectral = !!cfg.spectral || p.spectral;
  const robeLike = !!cfg.robes || spectral;
  const bodyY = spectral ? 1.04 : robeLike ? 0.92 : 0.82 * h;
  const body = grp(root, 0, bodyY, 0);
  let legL: THREE.Group | undefined;
  let legR: THREE.Group | undefined;

  if (robeless(robeLike)) {
    // lower body
  } else {
    legL = grp(root, -0.19 * bulk, 0.82 * h, 0);
    legR = grp(root, 0.19 * bulk, 0.82 * h, 0);
    for (const [g, side] of [[legL, -1], [legR, 1]] as const) {
      part(g, 'box', p.cloth, [0, -0.38 * h, 0], [0.23 * bulk, 0.74 * h, 0.27 * bulk]);
      part(g, 'box', p.dark, [0, -0.74 * h, 0.05], [0.27 * bulk * 1.05, 0.18, 0.38 * bulk], undefined, true);
      part(g, 'box', p.accent, [0, -0.42 * h, 0.14 * bulk], [0.18 * bulk, 0.2, 0.05]);
      void side;
    }
  }
  if (robeLike) {
    if (spectral) {
      // Tattered floating lower body
      part(body, 'cone', p.cloth, [0, -0.42, 0], [0.48 * bulk, 0.92, 0.44 * bulk], [Math.PI, 0, 0]);
      part(body, 'cone', p.skin, [-0.3 * bulk, -0.3, 0.1], [0.2, 0.7, 0.2], [Math.PI, 0, 0.25]);
      part(body, 'cone', p.skin, [0.3 * bulk, -0.34, -0.05], [0.22, 0.76, 0.2], [Math.PI, 0, -0.22]);
      part(body, 'sphere', p.glowSoft, [0, -0.3, 0], [0.32, 0.42, 0.3], undefined, false);
    } else {
      part(body, 'cylTaper', p.cloth, [0, -0.45, 0], [0.55 * bulk, 0.9, 0.5 * bulk]);
      part(body, 'cyl', p.accent, [0, -0.87, 0], [0.56 * bulk, 0.08, 0.51 * bulk]);
      part(body, 'box', p.dark, [0, -0.4, 0.3 * bulk], [0.22, 0.8, 0.05]);
    }
  }

  // Torso
  part(body, 'box', p.cloth, [0, 0.38, 0], [0.62 * bulk, 0.68, 0.4 * bulk]);
  part(body, 'box', p.dark, [0, 0.07, 0], [0.5 * bulk, 0.2, 0.36 * bulk]);
  part(body, 'box', p.accent, [0, 0.12, 0], [0.64 * bulk, 0.09, 0.42 * bulk]);
  part(body, 'box', p.metal, [0, 0.5, 0.185 * bulk], [0.42 * bulk, 0.34, 0.09]);
  if (cfg.tabard) {
    part(body, 'box', p.accent, [0, 0.32, 0.215 * bulk], [0.22, 0.68, 0.04]);
    part(body, 'cone', p.accent, [0, -0.1, 0.215 * bulk], [0.16, 0.24, 0.03], [Math.PI, 0, 0]);
    part(body, 'cone', p.accent, [0, 0.66, 0.22 * bulk], [0.17, 0.2, 0.03]);
  }
  if (cfg.gemCore) {
    part(body, 'octa', p.glow, [0, 0.44, 0.25 * bulk], [0.1, 0.15, 0.08], undefined, false);
  }

  // Pauldrons / shoulders
  const pauld = cfg.pauldrons ?? 'small';
  if (pauld !== 'none') {
    const size = pauld === 'large' ? 0.3 : pauld === 'spiked' ? 0.27 : 0.2;
    for (const s of [-1, 1]) {
      const m = pauld === 'spiked' ? p.dark : p.accent;
      part(body, 'ico', m, [s * 0.43 * bulk, 0.7, 0], [size * 1.15, size * 0.9, size]);
      if (pauld === 'spiked') {
        part(body, 'cone', p.metal, [s * 0.52 * bulk, 0.9, 0], [0.09, 0.3, 0.09], [0, 0, -s * 0.55]);
      }
    }
  }

  // Arms
  const armL = grp(body, -0.43 * bulk, 0.62, 0);
  const armR = grp(body, 0.43 * bulk, 0.62, 0);
  armL.rotation.z = 0.12;
  armR.rotation.z = -0.12;
  for (const [arm, s] of [[armL, -1], [armR, 1]] as const) {
    const skinMat = robeLike && !cfg.bulk ? p.cloth : p.skin;
    part(arm, 'box', skinMat, [0, -0.2, 0], [0.17 * bulk, 0.42, 0.17 * bulk]);
    part(arm, 'box', p.dark, [0, -0.46, 0], [0.2 * bulk, 0.24, 0.2 * bulk]);
    part(arm, 'box', p.accent, [0, -0.52, 0], [0.22 * bulk, 0.06, 0.22 * bulk]);
    part(arm, 'sphere', p.skin, [0, -0.64, 0.02], [0.11 * bulk, 0.11 * bulk, 0.11 * bulk]);
    void s;
  }

  // Head
  const head = grp(body, 0, 1.12, 0);
  part(head, 'cyl', p.skin, [0, -0.16, 0], [0.16, 0.2, 0.16]);
  const headKind = cfg.headKind ?? 'normal';
  if (headKind === 'hood') {
    part(head, 'cone', p.cloth, [0, 0.22, -0.06], [0.78, 0.92, 0.78], [0.08, 0, 0]);
    part(head, 'sphere', p.cloth, [0, 0.02, -0.08], [0.4, 0.4, 0.36]);
    part(head, 'sphere', p.skin, [0, 0.02, 0.12], [0.28, 0.3, 0.26]);
  } else if (headKind === 'skull') {
    part(head, 'sphere', p.bone, [0, 0.08, 0], [0.3, 0.32, 0.31]);
    part(head, 'box', p.bone, [0, -0.12, 0.1], [0.24, 0.16, 0.24]);
    part(head, 'box', p.dark, [0, -0.06, 0.245], [0.18, 0.07, 0.05]);
    part(head, 'box', p.dark, [-0.11, 0.1, 0.27], [0.11, 0.11, 0.06]);
    part(head, 'box', p.dark, [0.11, 0.1, 0.27], [0.11, 0.11, 0.06]);
  } else if (headKind === 'helm') {
    part(head, 'sphere', p.accent, [0, 0.13, 0], [0.33, 0.34, 0.33]);
    part(head, 'box', p.skin, [0, -0.02, 0.2], [0.3, 0.26, 0.2]);
    part(head, 'box', p.accent, [0, 0.26, 0.23], [0.34, 0.07, 0.12]);
    part(head, 'box', p.dark, [0, 0.1, 0.315], [0.07, 0.22, 0.06]);
  } else if (headKind === 'crown') {
    part(head, 'sphere', p.skin, [0, 0.08, 0], [0.31, 0.33, 0.3]);
    part(head, 'sphere', p.cloth, [0, 0.24, -0.08], [0.34, 0.3, 0.32]);
  } else {
    part(head, 'sphere', p.skin, [0, 0.08, 0], [0.31, 0.33, 0.3]);
    // jaw / brow
    part(head, 'box', p.skin, [0, -0.08, 0.17], [0.34, 0.18, 0.22]);
    part(head, 'box', p.dark, [-0.13, 0.22, 0.24], [0.16, 0.055, 0.06], [0, 0, 0.15]);
    part(head, 'box', p.dark, [0.13, 0.22, 0.24], [0.16, 0.055, 0.06], [0, 0, -0.15]);
  }

  // Eyes
  const eyeZ = headKind === 'hood' ? 0.35 : headKind === 'helm' ? 0.32 : headKind === 'skull' ? 0.3 : 0.29;
  const eyeY = 0.1;
  for (const s of [-1, 1]) {
    part(head, 'sphere', p.glow, [s * 0.115, eyeY, eyeZ], [0.058, 0.048, 0.035], undefined, false);
  }
  if (cfg.openMouth) {
    part(head, 'sphere', p.dark, [0, -0.13, 0.27], [0.11, 0.13, 0.07]);
  }

  // Ears
  if (cfg.ears === 'pointed' || cfg.ears === 'long') {
    const long = cfg.ears === 'long';
    for (const s of [-1, 1]) {
      part(head, 'cone', p.skin, [s * (long ? 0.48 : 0.37), 0.14, -0.02], [0.085, long ? 0.5 : 0.34, 0.085], [0, 0, s * (long ? -1.05 : -0.9)]);
    }
  }
  if (cfg.tusks) {
    for (const s of [-1, 1]) {
      part(head, 'cone', p.bone, [s * 0.14, -0.03, 0.3], [0.055, 0.24, 0.055], [0.12, 0, s * 0.18]);
    }
  }

  // Horns
  const hornKind = cfg.horns ?? (cfg.helm === 'horned' ? 'big' : cfg.horns ?? 'none');
  if (hornKind !== 'none') {
    for (const s of [-1, 1]) {
      if (hornKind === 'small') {
        part(head, 'cone', p.accent, [s * 0.2, 0.36, 0.02], [0.09, 0.3, 0.09], [0, 0, -s * 0.35]);
      } else {
        const spread = hornKind === 'swept' ? 0.8 : 0.5;
        part(head, 'cone', p.dark, [s * 0.26, 0.3, 0.0], [0.13, 0.5, 0.13], [0, 0, -s * spread]);
        part(head, 'cone', p.accent, [s * (hornKind === 'swept' ? 0.62 : 0.46), 0.56, 0.0], [0.09, 0.38, 0.09], [0, 0, -s * (spread - 0.55)]);
      }
    }
  }

  // Hair
  const hair = cfg.hair ?? (cfg.helm === 'mohawk' ? 'mohawk' : cfg.helm === 'topknot' ? 'topknot' : 'none');
  if (hair === 'mohawk') {
    for (let i = 0; i < 4; i++) {
      part(head, 'cone', p.hair, [0, 0.42 - i * 0.02, 0.18 - i * 0.14], [0.085, 0.3 - i * 0.03, 0.12], [-0.18 - i * 0.12, 0, 0]);
    }
  } else if (hair === 'topknot') {
    part(head, 'sphere', p.hair, [0, 0.44, -0.04], [0.14, 0.14, 0.14]);
    part(head, 'cyl', p.hair, [0, 0.32, -0.04], [0.07, 0.2, 0.07]);
    part(head, 'cone', p.hair, [0, 0.58, -0.06], [0.12, 0.26, 0.12]);
    part(head, 'box', p.accent, [0, 0.34, -0.04], [0.18, 0.05, 0.18]);
  } else if (hair === 'long') {
    for (const s of [-1, 0, 1]) {
      part(head, 'cone', p.hair, [s * 0.22, -0.12, -0.2], [0.16, 0.8, 0.14], [0.18, 0, s * 0.08]);
    }
    part(head, 'sphere', p.hair, [0, 0.25, -0.08], [0.36, 0.32, 0.34]);
  }

  // Helmets / headdresses
  if (cfg.helm === 'dome') {
    part(head, 'sphere', p.accent, [0, 0.2, -0.02], [0.36, 0.28, 0.35]);
    part(head, 'box', p.dark, [0, 0.1, 0.3], [0.06, 0.26, 0.07]);
  } else if (cfg.helm === 'crown') {
    part(head, 'cyl', p.metal, [0, 0.34, 0], [0.28, 0.12, 0.28]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      part(head, 'cone', p.accent, [Math.cos(a) * 0.27, 0.5, Math.sin(a) * 0.27], [0.075, 0.3, 0.075], undefined, false);
    }
  } else if (cfg.helm === 'antlers') {
    for (const s of [-1, 1]) {
      part(head, 'cyl', p.bone, [s * 0.28, 0.42, -0.02], [0.05, 0.5, 0.05], [0, 0, -s * 0.55]);
      part(head, 'cyl', p.bone, [s * 0.46, 0.64, -0.02], [0.04, 0.42, 0.04], [0, 0, s * 0.35]);
      part(head, 'cyl', p.bone, [s * 0.42, 0.68, 0.04], [0.035, 0.32, 0.035], [0.6, 0, -s * 0.25]);
      part(head, 'cone', p.bone, [s * 0.58, 0.86, -0.02], [0.06, 0.25, 0.06], [0, 0, s * 0.4]);
    }
  } else if (cfg.helm === 'winged') {
    for (const s of [-1, 1]) {
      part(head, 'cone', p.accent, [s * 0.33, 0.36, -0.05], [0.1, 0.46, 0.06], [0.25, 0, s * -0.95]);
      part(head, 'cone', p.light, [s * 0.44, 0.22, -0.05], [0.075, 0.32, 0.05], [0.25, 0, s * -1.2]);
    }
    part(head, 'box', p.accent, [0, 0.33, 0.2], [0.36, 0.1, 0.14]);
  } else if (cfg.helm === 'crest') {
    for (let i = 0; i < 3; i++) part(head, 'cone', p.accent, [0, 0.4 + i * 0.04, 0.14 - i * 0.16], [0.08, 0.28, 0.1], [-0.2, 0, 0]);
  } else if (cfg.helm === 'skull') {
    part(head, 'sphere', p.bone, [0, 0.32, 0], [0.35, 0.2, 0.35]);
    for (const s of [-1, 1]) part(head, 'cone', p.bone, [s * 0.38, 0.42, 0], [0.09, 0.48, 0.09], [0, 0, -s * 1.2]);
  }

  if (cfg.halo) {
    const halo = part(head, 'torus', p.glow, [0, 0.62, -0.02], [0.32, 0.32, 0.32], [Math.PI / 2, 0, 0], false);
    halo.userData.spin = true;
  }
  if (cfg.headKind === 'crown' || cfg.hair === 'long') {
    // handled above
  }

  // Cape
  if (cfg.cape) {
    part(body, 'box', p.cloth, [0, 0.22, -0.28 * bulk], [0.92 * bulk, 1.16, 0.06], [0.14, 0, 0]);
    part(body, 'box', p.accent, [0, -0.34, -0.37 * bulk], [0.94 * bulk, 0.08, 0.07], [0.14, 0, 0]);
    part(body, 'sphere', p.accent, [-0.3 * bulk, 0.74, -0.2], [0.12, 0.1, 0.1]);
    part(body, 'sphere', p.accent, [0.3 * bulk, 0.74, -0.2], [0.12, 0.1, 0.1]);
  }

  // Wings
  let wingsL: THREE.Group | undefined;
  let wingsR: THREE.Group | undefined;
  if (cfg.wings && cfg.wings !== 'none') {
    const size = cfg.wings === 'small' ? 0.62 : cfg.wings === 'feathered' ? 1.18 : 1.0;
    const w = addWings(body, p, 0.22 * bulk, 0.56, -0.2 * bulk, size);
    wingsL = w.left;
    wingsR = w.right;
  }

  // Tail
  let tail: THREE.Group | undefined;
  if (cfg.tail) {
    tail = grp(body, 0, 0.1, -0.2 * bulk);
    part(tail, 'cyl', p.skin, [0, -0.04, -0.3], [0.075, 0.56, 0.075], [1.25, 0, 0]);
    part(tail, 'cyl', p.skin, [0, -0.28, -0.62], [0.055, 0.5, 0.055], [1.65, 0, 0]);
    part(tail, 'cone', p.glow, [0, -0.42, -0.92], [0.1, 0.3, 0.1], [-1.9, 0, 0], false);
  }

  // Quiver
  if (cfg.quiver) {
    const q = grp(body, 0.16 * bulk, 0.48, -0.3 * bulk);
    q.rotation.z = 0.35;
    part(q, 'cyl', p.dark, [0, 0, 0], [0.11, 0.62, 0.11]);
    for (let i = -1; i <= 1; i++) {
      part(q, 'cyl', p.light, [i * 0.055, 0.42, 0], [0.018, 0.34, 0.018]);
      part(q, 'cone', p.accent, [i * 0.055, 0.62, 0], [0.04, 0.12, 0.04]);
    }
  }

  // Weapons
  let weaponL: THREE.Group | undefined;
  let weaponR: THREE.Group | undefined;
  const wr = cfg.weaponR ?? 'none';
  if (wr !== 'none') {
    if (wr === 'shield') {
      weaponL = grp(armL, 0, -0.4, 0.16);
      weaponL.add(buildWeapon('shield', p, spectral));
    } else if (wr === 'bow') {
      weaponL = grp(armL, 0, -0.62, 0.16);
      weaponL.add(buildWeapon('bow', p, spectral));
    } else if (wr === 'orb') {
      weaponR = grp(armR, 0, -0.68, 0.12);
      weaponR.add(buildWeapon('orb', p, spectral));
    } else {
      weaponR = grp(armR, 0, -0.58, 0.08);
      weaponR.add(buildWeapon(wr, p, spectral));
    }
  }
  const wl = cfg.weaponL ?? 'none';
  if (wl !== 'none' && !weaponL) {
    if (wl === 'shield') {
      weaponL = grp(armL, 0, -0.42, 0.16);
      weaponL.add(buildWeapon('shield', p, spectral));
    } else if (wl === 'dagger') {
      weaponL = grp(armL, 0, -0.58, 0.08);
      weaponL.add(buildWeapon('dagger', p, spectral));
    } else if (wl === 'axe') {
      weaponL = grp(armL, 0, -0.58, 0.08);
      const a = buildWeapon('axe', p, spectral);
      a.scale.x = -1;
      weaponL.add(a);
    } else if (wl === 'bow') {
      weaponL = grp(armL, 0, -0.62, 0.16);
      weaponL.add(buildWeapon('bow', p, spectral));
    } else if (wl === 'orb') {
      weaponL = grp(armL, 0, -0.68, 0.12);
      weaponL.add(buildWeapon('orb', p, spectral));
    }
  }

  return { root, body, head, armL, armR, legL, legR, wingsL, wingsR, tail, weaponL, weaponR };
}

function robeless(robeLike: boolean): boolean {
  return robeLike;
}

function buildOrc(root: THREE.Group, p: Pal, def: UnitDef): Rig {
  const s = def.visual.style;
  if (s === 'boar') return buildBoar(root, p);
  const base: HumanoidCfg = { ears: 'pointed', tusks: true, headKind: 'normal' };
  switch (s) {
    case 'berserker':
      return buildHumanoid(root, p, { ...base, bulk: 1.06, height: 1.02, hair: 'mohawk', pauldrons: 'spiked', weaponR: 'axe', weaponL: 'axe', tabard: true });
    case 'raider':
      return buildHumanoid(root, p, { ...base, bulk: 0.98, helm: 'dome', weaponR: 'spear', weaponL: 'shield', tabard: true });
    case 'hunter':
      return buildHumanoid(root, p, { ...base, bulk: 0.95, headKind: 'hood', weaponR: 'bow', quiver: true });
    case 'shaman': {
      const rig = buildHumanoid(root, p, { ...base, bulk: 0.98, robes: true, helm: 'skull', weaponR: 'skullstaff', gemCore: false, tabard: false });
      for (const sd of [-1, 1]) {
        part(rig.head, 'cone', p.accent, [sd * 0.36, 0.4, -0.1], [0.07, 0.42, 0.04], [0.3, 0, sd * -0.85]);
        part(rig.head, 'cone', p.cloth, [sd * 0.3, 0.72, -0.1], [0.07, 0.4, 0.04], [0.35, 0, sd * -0.7]);
      }
      return rig;
    }
    case 'chief':
      return buildHumanoid(root, p, { ...base, bulk: 1.12, height: 1.06, helm: 'horned', hair: 'topknot', cape: true, tabard: true, pauldrons: 'large', weaponR: 'axe', weaponL: 'none' });
    case 'brute': {
      const rig = buildHumanoid(root, p, { ...base, bulk: 1.32, height: 1.16, helm: 'dome', pauldrons: 'spiked', weaponR: 'hammer', weaponL: 'shield', tabard: true, gemCore: false });
      part(rig.body, 'cyl', p.dark, [0.3, 0.86, -0.34], [0.2, 0.62, 0.2], [0.55, 0, 0.18]);
      part(rig.body, 'cyl', p.metal, [0.3, 1.12, -0.52], [0.26, 0.2, 0.26], [0.55, 0, 0.18]);
      part(rig.body, 'sphere', p.glow, [0.3, 1.2, -0.58], [0.14, 0.14, 0.14], undefined, false);
      return rig;
    }
    case 'boss': {
      const rig = buildHumanoid(root, p, { ...base, bulk: 1.38, height: 1.24, helm: 'horned', hair: 'topknot', cape: true, tabard: true, pauldrons: 'spiked', weaponR: 'axe', weaponL: 'axe', gemCore: true });
      for (const sd of [-1, 1]) {
        part(rig.body, 'cone', p.metal, [sd * 0.62, 0.98, -0.02], [0.13, 0.46, 0.13], [0, 0, sd * -0.7]);
        part(rig.body, 'box', p.dark, [sd * 0.56, 0.62, -0.3], [0.3, 0.16, 0.1], [0.2, 0, sd * 0.3]);
      }
      part(rig.body, 'cone', p.accent, [0, 1.02, 0.38], [0.16, 0.36, 0.12]);
      return rig;
    }
    default:
      return buildHumanoid(root, p, { ...base, bulk: 1.05, height: 1.0, helm: 'dome', weaponR: 'axe', weaponL: 'shield', pauldrons: 'small', tabard: true });
  }
}

function buildElf(root: THREE.Group, p: Pal, def: UnitDef): Rig {
  const s = def.visual.style;
  if (s === 'treant') return buildTreant(root, p);
  const base: HumanoidCfg = { ears: 'long', headKind: 'normal' };
  switch (s) {
    case 'archer':
      return buildHumanoid(root, p, { ...base, bulk: 0.92, hair: 'long', weaponR: 'bow', quiver: true, pauldrons: 'small', tabard: true });
    case 'stalker':
      return buildHumanoid(root, p, { ...base, bulk: 0.86, height: 0.97, headKind: 'hood', weaponR: 'dagger', weaponL: 'dagger', pauldrons: 'small', tabard: true });
    case 'druid':
      return buildHumanoid(root, p, { ...base, robes: true, helm: 'antlers', hair: 'long', weaponR: 'staff', pauldrons: 'small', cape: true });
    case 'magus': {
      const rig = buildHumanoid(root, p, { ...base, robes: true, helm: 'crown', hair: 'long', weaponR: 'orbstaff', cape: true, tabard: true, pauldrons: 'small', gemCore: true });
      part(rig.body, 'sphere', p.glowSoft, [-0.52, 0.5, 0.12], [0.1, 0.1, 0.1], undefined, false);
      part(rig.body, 'sphere', p.glowSoft, [0.52, 0.42, 0.12], [0.085, 0.085, 0.085], undefined, false);
      return rig;
    }
    case 'healer':
      return buildHumanoid(root, p, { ...base, robes: true, wings: 'feathered', halo: true, hair: 'long', weaponR: 'staff', pauldrons: 'none', tabard: true });
    case 'warden': {
      const rig = buildHumanoid(root, p, { ...base, bulk: 1.14, height: 1.08, helm: 'antlers', pauldrons: 'large', cape: true, tabard: true, weaponR: 'spear', weaponL: 'shield' });
      for (const sd of [-1, 1]) {
        part(rig.body, 'ico', p.light, [sd * 0.46, 0.82, -0.04], [0.24, 0.18, 0.26]);
        part(rig.body, 'cone', p.accent, [sd * 0.5, 1.0, -0.04], [0.07, 0.28, 0.07], [0, 0, sd * -0.5]);
      }
      return rig;
    }
    case 'phoenix':
      return buildHumanoid(root, p, { ...base, bulk: 0.95, wings: 'feathered', halo: true, helm: 'crest', hair: 'topknot', cape: true, tabard: true, weaponR: 'bow', quiver: true, pauldrons: 'small' });
    case 'boss': {
      const rig = buildHumanoid(root, p, { ...base, bulk: 1.06, height: 1.18, robes: true, helm: 'crown', hair: 'long', wings: 'feathered', halo: true, cape: true, tabard: true, pauldrons: 'large', weaponR: 'orbstaff', gemCore: true });
      for (const sd of [-1, 1]) {
        part(rig.body, 'octa', p.glow, [sd * 0.72, 0.5, 0.15], [0.1, 0.17, 0.1], undefined, false);
        part(rig.head, 'cone', p.glow, [sd * 0.28, 0.66, 0.12], [0.055, 0.24, 0.055], [0, 0, sd * -0.25], false);
      }
      return rig;
    }
    default:
      return buildHumanoid(root, p, { ...base, weaponR: 'bow' });
  }
}

function buildDemon(root: THREE.Group, p: Pal, def: UnitDef): Rig {
  const s = def.visual.style;
  if (s === 'hound') return buildHound(root, p);
  const base: HumanoidCfg = { horns: 'small', tail: true, ears: 'none' };
  switch (s) {
    case 'imp':
      return buildHumanoid(root, p, { ...base, bulk: 0.8, height: 0.84, ears: 'long', wings: 'small', weaponR: 'orb', pauldrons: 'none' });
    case 'hellknight':
      return buildHumanoid(root, p, { ...base, bulk: 1.12, headKind: 'helm', helm: 'horned', horns: 'big', pauldrons: 'spiked', cape: true, tabard: true, weaponR: 'greatsword', weaponL: 'shield', tail: false });
    case 'warlock': {
      const rig = buildHumanoid(root, p, { ...base, robes: true, headKind: 'hood', horns: 'big', pauldrons: 'small', cape: true, weaponR: 'skullstaff', gemCore: true, tail: false });
      part(rig.body, 'sphere', p.glowSoft, [0, 1.28, 0.2], [0.11, 0.15, 0.11], undefined, false);
      return rig;
    }
    case 'souleater': {
      const rig = buildHumanoid(root, p, { ...base, bulk: 1.08, horns: 'swept', wings: 'demon', openMouth: true, pauldrons: 'large', tabard: true, weaponR: 'scythe' });
      part(rig.head, 'box', p.glow, [0, -0.1, 0.3], [0.12, 0.045, 0.04], undefined, false);
      return rig;
    }
    case 'siren': {
      const rig = buildHumanoid(root, p, { ...base, bulk: 0.9, robes: true, wings: 'feathered', hair: 'long', openMouth: true, pauldrons: 'none', weaponR: 'orb', weaponL: 'orb', tabard: true, tail: false });
      part(rig.body, 'sphere', p.glowSoft, [0, 0.45, 0.3], [0.16, 0.16, 0.06], undefined, false);
      return rig;
    }
    case 'brute': {
      const rig = buildHumanoid(root, p, { ...base, bulk: 1.34, height: 1.18, horns: 'big', pauldrons: 'spiked', weaponR: 'hammer', tabard: true, gemCore: true });
      for (const sd of [-1, 1]) {
        part(rig.body, 'box', p.glow, [sd * 0.2, 0.5, 0.2], [0.07, 0.3, 0.04], [0, 0, sd * 0.35], false);
        part(rig.armR!, 'box', p.glow, [sd * 0.08, -0.3, 0.11], [0.05, 0.22, 0.04], [0, 0, sd * 0.25], false);
      }
      return rig;
    }
    case 'champion':
      return buildHumanoid(root, p, { ...base, bulk: 1.16, height: 1.06, headKind: 'helm', helm: 'horned', horns: 'swept', pauldrons: 'spiked', cape: true, tabard: true, weaponR: 'greatsword', wings: 'small' });
    case 'boss': {
      const rig = buildHumanoid(root, p, { ...base, bulk: 1.38, height: 1.24, headKind: 'helm', helm: 'horned', horns: 'big', wings: 'demon', pauldrons: 'spiked', cape: true, tabard: true, weaponR: 'greatsword', gemCore: true });
      for (const sd of [-1, 1]) {
        if (rig.wingsL) rig.wingsL.scale.y = rig.wingsL.scale.z = 1.32;
        if (rig.wingsR) rig.wingsR.scale.y = rig.wingsR.scale.z = 1.32;
        part(rig.head, 'cone', p.accent, [sd * 0.38, 0.62, 0.02], [0.08, 0.36, 0.08], [0, 0, sd * -0.55]);
        part(rig.body, 'cone', p.dark, [sd * 0.62, 0.98, -0.04], [0.11, 0.42, 0.11], [0, 0, sd * -0.6]);
        part(rig.armL!, 'box', p.glow, [sd * 0.08, -0.34, 0.11], [0.05, 0.24, 0.04], undefined, false);
      }
      part(rig.body, 'torus', p.glowSoft, [0, 0.46, 0.02], [0.5, 0.5, 0.5], [Math.PI / 2, 0, 0], false);
      return rig;
    }
    default:
      return buildHumanoid(root, p, { ...base, weaponR: 'sword' });
  }
}

function buildPhantom(root: THREE.Group, p: Pal, def: UnitDef): Rig {
  const s = def.visual.style;
  const base: HumanoidCfg = { spectral: p.spectral, headKind: 'normal' };
  switch (s) {
    case 'skeleton':
      return buildHumanoid(root, { ...p, spectral: false, skin: p.bone, cloth: p.cloth }, { spectral: false, headKind: 'skull', bulk: 0.9, height: 0.95, weaponR: 'sword', weaponL: 'shield', pauldrons: 'none', tabard: false });
    case 'soul':
      return buildHumanoid(root, p, { ...base, bulk: 0.9, weaponR: 'orb', weaponL: 'orb', pauldrons: 'none', hair: 'none' });
    case 'wraith':
      return buildHumanoid(root, p, { ...base, headKind: 'hood', weaponR: 'scythe', cape: true, pauldrons: 'small' });
    case 'banshee': {
      const rig = buildHumanoid(root, p, { ...base, bulk: 0.95, hair: 'long', openMouth: true, pauldrons: 'none', weaponR: 'none' });
      part(rig.armL!, 'box', p.glowSoft, [0, -0.64, 0.1], [0.14, 0.16, 0.14], undefined, false);
      part(rig.armR!, 'box', p.glowSoft, [0, -0.64, 0.1], [0.14, 0.16, 0.14], undefined, false);
      return rig;
    }
    case 'shadeblade':
      return buildHumanoid(root, p, { ...base, bulk: 0.88, height: 0.97, headKind: 'hood', weaponR: 'dagger', weaponL: 'dagger', pauldrons: 'small', cape: true, tabard: true });
    case 'specter':
      return buildHumanoid(root, p, { ...base, bulk: 1.06, horns: 'small', wings: 'demon', pauldrons: 'large', cape: true, weaponR: 'greatsword', tabard: true });
    case 'guardian': {
      const rig = buildHumanoid(root, p, { ...base, bulk: 1.2, height: 1.06, headKind: 'helm', helm: 'winged', wings: 'feathered', halo: true, pauldrons: 'large', cape: true, tabard: true, weaponR: 'spear', weaponL: 'shield' });
      part(rig.body, 'torus', p.glow, [0, 0.46, 0.26], [0.13, 0.13, 0.13], [0, 0, 0], false);
      return rig;
    }
    case 'regent': {
      const rig = buildHumanoid(root, p, { ...base, bulk: 1.0, helm: 'crown', pauldrons: 'large', cape: true, tabard: true, weaponR: 'sword', weaponL: 'orb', gemCore: true });
      for (const sd of [-1, 1]) part(rig.body, 'cone', p.dark, [sd * 0.5, 0.94, -0.02], [0.08, 0.32, 0.08], [0, 0, sd * -0.45]);
      return rig;
    }
    case 'reaper':
      return buildHumanoid(root, p, { ...base, bulk: 1.14, height: 1.1, headKind: 'hood', cape: true, weaponR: 'scythe', pauldrons: 'spiked' });
    case 'boss': {
      const rig = buildHumanoid(root, p, { ...base, headKind: 'skull', bulk: 1.34, height: 1.22, helm: 'crown', pauldrons: 'large', cape: true, tabard: true, weaponR: 'greatsword', weaponL: 'orb', gemCore: true });
      for (const sd of [-1, 1]) {
        part(rig.body, 'cone', p.dark, [sd * 0.6, 1.02, -0.02], [0.12, 0.46, 0.12], [0, 0, sd * -0.5]);
        part(rig.head, 'octa', p.glow, [sd * 0.48, 0.56, 0.02], [0.08, 0.14, 0.08], undefined, false);
        part(rig.armL!, 'box', p.glow, [sd * 0.08, -0.34, 0.11], [0.05, 0.22, 0.04], undefined, false);
      }
      part(rig.body, 'torus', p.glowSoft, [0, 0.4, 0.0], [0.56, 0.56, 0.56], [Math.PI / 2, 0, 0], false);
      return rig;
    }
    default:
      return buildHumanoid(root, p, base);
  }
}

function buildDragon(root: THREE.Group, p: Pal, def: UnitDef): Rig {
  const s = def.visual.style;
  const boss = s === 'boss';
  const S = s === 'hatchling' ? 0.9 : s === 'boss' || s === 'elder' ? 1.12 : 1.0;
  const wingMul = s === 'wyvern' ? 1.38 : s === 'hatchling' ? 0.85 : s === 'boss' ? 1.4 : s === 'dawnscale' ? 1.22 : s === 'nightshade' || s === 'tempest' ? 1.14 : 1.04;
  const body = grp(root, 0, 0.82 * S, 0);
  part(body, 'sphere', p.skin, [0, 0.04 * S, 0], [0.56 * S, 0.44 * S, 0.84 * S]);
  part(body, 'sphere', p.cloth, [0, -0.1 * S, 0.2 * S], [0.45 * S, 0.33 * S, 0.64 * S]);
  for (let i = 0; i < 3; i++) part(body, 'box', p.light, [0, -0.12 * S, (0.56 - i * 0.16) * S], [0.42 * S, 0.12 * S, 0.22 * S], [0.25, 0, 0]);
  const legs: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const g = grp(root, sx * 0.36 * S, 0.52 * S, sz * 0.46 * S);
      part(g, 'cyl', p.skin, [0, -0.22 * S, 0], [0.15 * S, 0.48 * S, 0.16 * S]);
      part(g, 'box', p.cloth, [0, -0.46 * S, 0.07 * S], [0.24 * S, 0.12 * S, 0.34 * S]);
      for (let c = -1; c <= 1; c++) part(g, 'cone', p.bone, [c * 0.075 * S, -0.46 * S, 0.25 * S], [0.035 * S, 0.14 * S, 0.035 * S], [1.3, 0, 0]);
      legs.push(g);
    }
  }
  // Neck
  part(body, 'sphere', p.skin, [0, 0.3 * S, 0.6 * S], [0.3 * S, 0.32 * S, 0.34 * S]);
  part(body, 'sphere', p.skin, [0, 0.5 * S, 0.82 * S], [0.25 * S, 0.28 * S, 0.28 * S]);
  part(body, 'sphere', p.light, [0, 0.63 * S, 0.95 * S], [0.16 * S, 0.2 * S, 0.2 * S]);
  // Head
  const head = grp(body, 0, 0.82 * S, 1.06 * S);
  part(head, 'sphere', p.skin, [0, 0.04 * S, 0.06 * S], [0.4 * S, 0.34 * S, 0.44 * S]);
  part(head, 'box', p.skin, [0, -0.02 * S, 0.44 * S], [0.3 * S, 0.2 * S, 0.44 * S]);
  part(head, 'box', p.light, [0, 0.1 * S, 0.42 * S], [0.21 * S, 0.08 * S, 0.34 * S]);
  part(head, 'box', p.cloth, [0, -0.17 * S, 0.38 * S], [0.27 * S, 0.1 * S, 0.4 * S]);
  for (const sd of [-1, 1]) {
    part(head, 'sphere', p.glow, [sd * 0.1 * S, 0.02 * S, 0.665 * S], [0.035 * S, 0.025 * S, 0.03 * S], undefined, false);
    part(head, 'sphere', p.glow, [sd * 0.235 * S, 0.12 * S, 0.3 * S], [0.07 * S, 0.05 * S, 0.04 * S], undefined, false);
    part(head, 'box', p.dark, [sd * 0.2 * S, 0.22 * S, 0.28 * S], [0.2 * S, 0.06 * S, 0.1 * S], [0, 0, sd * -0.25]);
    part(head, 'cone', p.accent, [sd * 0.24 * S, 0.32 * S, -0.04 * S], [0.11 * S, 0.55 * S, 0.11 * S], [-0.55, 0, sd * -0.3]);
    part(head, 'cone', p.dark, [sd * 0.34 * S, 0.16 * S, -0.06 * S], [0.075 * S, 0.36 * S, 0.075 * S], [-0.5, 0, sd * -0.8]);
    part(head, 'cone', p.accent, [sd * 0.38 * S, 0.02 * S, 0.02 * S], [0.08 * S, 0.3 * S, 0.06 * S], [0, 0, sd * -1.15]);
  }
  part(head, 'cone', p.accent, [0, -0.26 * S, 0.34 * S], [0.06 * S, 0.22 * S, 0.06 * S], [Math.PI, 0, 0]);
  if (boss || s === 'elder' || s === 'dawnscale') {
    for (const sd of [-1, 1]) part(head, 'cone', p.accent, [sd * 0.12 * S, 0.42 * S, 0.02 * S], [0.08 * S, 0.42 * S, 0.08 * S], [-0.3, 0, sd * -0.12]);
  }
  if (s === 'tempest') {
    for (let i = 0; i < 3; i++) part(head, 'cone', p.glow, [0, 0.38 * S, (0.16 - i * 0.14) * S], [0.06 * S, 0.3 * S, 0.06 * S], [-0.5, 0, 0], false);
  }
  if (s === 'dawnscale') part(head, 'torus', p.glow, [0, 0.52 * S, 0.02 * S], [0.34 * S, 0.34 * S, 0.34 * S], [Math.PI / 2, 0, 0], false);
  // Wings
  const w = addWings(body, p, 0.24 * S, 0.32 * S, 0.1 * S, 1.25 * wingMul * S);
  // Tail
  const tail = grp(body, 0, 0, -0.72 * S);
  const TL = s === 'wyvern' || boss ? 1.18 : s === 'hatchling' ? 0.8 : 1;
  const segs: [number, number, number, number][] = [
    [0, -0.04, -0.16, 0.22], [0, -0.08, -0.42, 0.18], [0, -0.06, -0.68, 0.15], [0, 0.02, -0.92, 0.12], [0, 0.14, -1.12, 0.09],
  ];
  for (const [x, y, z, r] of segs) part(tail, 'sphere', p.skin, [x, y * TL * S, z * TL * S], [r * S, r * 0.9 * S, r * 1.55 * S]);
  const tailMat = s === 'cinder' || s === 'tempest' || s === 'boss' ? p.accent : s === 'nightshade' || s === 'frost' ? p.dark : p.accent;
  for (let i = 0; i < 4; i++) part(tail, 'cone', tailMat, [0, (0.1 + i * 0.04) * TL * S, (-0.28 - i * 0.25) * TL * S], [0.07 * S, 0.24 * S, 0.07 * S], [-0.5, 0, 0]);
  part(tail, 'cone', s === 'cinder' || s === 'tempest' ? p.glow : p.accent, [0, 0.3 * TL * S, -1.32 * TL * S], [0.17 * S, 0.42 * S, 0.08 * S], [0.95, 0, 0], false);
  // Back spikes
  const spikeKind = boss ? 'boss' : s === 'cinder' ? 'fire' : s === 'tempest' ? 'storm' : s === 'frost' ? 'ice' : s === 'elder' ? 'moss' : s === 'dawnscale' ? 'gold' : s === 'nightshade' ? 'night' : 'plain';
  const spikeMat = spikeKind === 'fire' || spikeKind === 'storm' ? p.glow : spikeKind === 'moss' ? p.skin : spikeKind === 'gold' || spikeKind === 'boss' ? p.accent : p.dark;
  const spikeGeo: GeoKey = spikeKind === 'ice' ? 'octa' : spikeKind === 'moss' ? 'ico' : 'cone';
  for (let i = 0; i < 6; i++) {
    const z = (-0.62 + i * 0.21) * S;
    const y = (0.45 - Math.max(0, i - 2) * 0.025) * S;
    const k = spikeKind === 'boss' ? 1.45 : spikeKind === 'moss' ? 0.95 : 1;
    part(body, spikeGeo, i === 0 && spikeKind === 'plain' ? p.dark : spikeMat, [0, y, z], [0.105 * S * k, 0.32 * S * k, spikeKind === 'ice' || spikeKind === 'moss' ? 0.09 * S : 0.075 * S], [-0.28, 0, 0], spikeKind !== 'fire' && spikeKind !== 'storm' && spikeKind !== 'boss');
  }
  if (s === 'frost') {
    for (const sd of [-1, 1]) {
      part(body, 'octa', p.glowSoft, [sd * 0.42 * S, 0.38 * S, 0.06 * S], [0.11 * S, 0.32 * S, 0.11 * S], [0, 0, sd * 0.42], false);
      part(body, 'octa', p.light, [sd * 0.2 * S, 0.46 * S, -0.36 * S], [0.09 * S, 0.28 * S, 0.09 * S], [0.3, 0, sd * 0.25]);
    }
  }
  if (s === 'elder') {
    for (let i = 0; i < 4; i++) part(body, 'ico', p.skin, [(i - 1.5) * 0.22 * S, 0.38 * S, (-0.4 + (i % 2) * 0.34) * S], [0.17 * S, 0.12 * S, 0.2 * S]);
  }
  if (s === 'cinder') {
    part(body, 'sphere', p.glowSoft, [0, -0.02 * S, 0.3 * S], [0.32 * S, 0.26 * S, 0.42 * S], undefined, false);
    for (const sd of [-1, 1]) part(body, 'box', p.glow, [sd * 0.4 * S, 0.2 * S, 0.2 * S], [0.03 * S, 0.26 * S, 0.06 * S], [0, 0, sd * 0.3], false);
  }
  if (boss) {
    for (const sd of [-1, 1]) {
      part(body, 'cone', p.accent, [sd * 0.4 * S, 0.5 * S, 0.28 * S], [0.14 * S, 0.5 * S, 0.12 * S], [-0.25, 0, sd * -0.45]);
      part(body, 'octa', p.glow, [sd * 0.52 * S, 0.18 * S, -0.3 * S], [0.08 * S, 0.2 * S, 0.08 * S], undefined, false);
    }
  }
  return { root, body, head, legL: legs[0], legR: legs[1], legs, tail, wingsL: w.left, wingsR: w.right };
}

function buildGolem(root: THREE.Group, p: Pal, def: UnitDef): Rig {
  const s = def.visual.style;
  const boss = s === 'boss';
  const bulk = s === 'pebble' ? 0.86 : s === 'colossus' ? 1.2 : boss ? 1.26 : s === 'guardian' || s === 'brute' ? 1.12 : s === 'iron' ? 1.08 : 1.0;
  const height = s === 'pebble' ? 0.92 : s === 'colossus' ? 1.08 : boss ? 1.1 : s === 'guardian' || s === 'brute' ? 1.05 : s === 'iron' ? 1.03 : 1.0;
  const body = grp(root, 0, 0.86 * height, 0);
  const legL = grp(root, -0.28 * bulk, 0.72 * height, 0);
  const legR = grp(root, 0.28 * bulk, 0.72 * height, 0);
  for (const [g, sd] of [[legL, -1], [legR, 1]] as const) {
    part(g, 'box', p.dark, [0, -0.3 * height, 0], [0.34 * bulk, 0.75 * height, 0.38 * bulk]);
    part(g, 'box', p.skin, [sd * 0.05 * bulk, -0.36 * height, 0.05], [0.36 * bulk, 0.44 * height, 0.46 * bulk]);
    part(g, 'box', p.accent, [0, -0.65 * height, 0.04], [0.42 * bulk, 0.14, 0.56 * bulk]);
  }
  // Torso
  part(body, 'ico', p.skin, [0, 0.42 * height, 0], [0.74 * bulk, 0.66 * height, 0.6 * bulk]);
  part(body, 'box', p.accent, [0, 0.66 * height, 0.34 * bulk], [0.6 * bulk, 0.36 * height, 0.14]);
  part(body, 'box', p.dark, [0, 0.06, 0], [0.58 * bulk, 0.28, 0.48 * bulk]);
  part(body, 'box', p.accent, [0, 0.1, 0.1], [0.62 * bulk, 0.09, 0.42 * bulk]);
  // Core
  part(body, 'octa', p.glow, [0, 0.5 * height, 0.47 * bulk], [0.16, 0.24, 0.13], undefined, false);
  part(body, 'torus', p.accent, [0, 0.5 * height, 0.42 * bulk], [0.26, 0.26, 0.2], [0, 0, 0]);
  // Head
  const head = grp(body, 0, 1.0 * height, 0.06);
  part(head, 'box', p.skin, [0, 0.06 * height, 0], [0.42, 0.34, 0.38]);
  part(head, 'box', p.accent, [0, 0.21 * height, 0.03], [0.48, 0.1, 0.42]);
  part(head, 'box', p.dark, [0, -0.08 * height, 0.2], [0.34, 0.1, 0.06]);
  for (const sd of [-1, 1]) {
    part(head, 'box', p.glow, [sd * 0.11, 0.03 * height, 0.2], [0.11, 0.055, 0.045], undefined, false);
    part(head, 'sphere', p.accent, [sd * 0.23, 0.1 * height, 0.08], [0.065, 0.065, 0.065]);
  }
  // Shoulders & arms
  const armL = grp(body, -0.72 * bulk, 0.78 * height, 0);
  const armR = grp(body, 0.72 * bulk, 0.78 * height, 0);
  armL.rotation.z = 0.08;
  armR.rotation.z = -0.08;
  for (const [arm, sd] of [[armL, -1], [armR, 1]] as const) {
    part(body, 'ico', p.dark, [sd * 0.78 * bulk, 0.88 * height, 0], [0.4 * bulk, 0.36 * height, 0.4 * bulk]);
    part(body, 'box', p.accent, [sd * 0.82 * bulk, 1.02 * height, 0], [0.34 * bulk, 0.1, 0.38 * bulk]);
    part(arm, 'ico', p.skin, [0, -0.18 * height, 0], [0.26 * bulk, 0.34 * height, 0.28 * bulk]);
    part(arm, 'box', p.accent, [0, -0.5 * height, 0], [0.38 * bulk, 0.34 * height, 0.4 * bulk]);
    part(arm, 'dodeca', p.dark, [0, -0.82 * height, 0.02], [0.3 * bulk, 0.28 * height, 0.32 * bulk]);
    part(arm, 'box', p.glow, [sd * 0.1 * bulk, -0.5 * height, 0.215 * bulk], [0.05, 0.18 * height, 0.035], undefined, false);
  }
  const rig: Rig = { root, body, head, armL, armR, legL, legR };

  const addGlow = (parent: THREE.Object3D, pos: [number, number, number], scale: [number, number, number], rot?: [number, number, number]) =>
    part(parent, 'box', p.glow, pos, scale, rot, false);

  if (s === 'pebble') {
    part(body, 'ico', p.skin, [0.3 * bulk, 0.96 * height, -0.16], [0.16, 0.14, 0.16]);
    part(body, 'ico', p.light, [-0.26 * bulk, 0.9 * height, -0.22], [0.12, 0.1, 0.12]);
    part(body, 'ico', p.skin, [0.42 * bulk, 0.28 * height, 0.22], [0.1, 0.11, 0.1]);
  }
  if (s === 'rune') {
    addGlow(body, [-0.2, 0.52 * height, 0.44 * bulk], [0.045, 0.24, 0.04], [0, 0, 0.35]);
    addGlow(body, [0.22, 0.58 * height, 0.44 * bulk], [0.045, 0.2, 0.04], [0, 0, -0.35]);
    addGlow(body, [0, 0.3 * height, 0.45 * bulk], [0.26, 0.045, 0.04], [0, 0, 0.6]);
    part(body, 'torus', p.glowSoft, [0, 0.86 * height, -0.34 * bulk], [0.36, 0.36, 0.36], [0.2, 0, 0], false);
  }
  if (s === 'iron') {
    for (const sd of [-1, 1]) {
      part(body, 'box', p.metal, [sd * 0.5 * bulk, 0.88 * height, 0.12], [0.3 * bulk, 0.12, 0.36]);
      for (const yy of [0.34, 0.52, 0.7]) part(body, 'sphere', p.metal, [sd * 0.26 * bulk, yy * height, 0.38 * bulk], [0.045, 0.045, 0.045]);
    }
    part(body, 'box', p.glow, [0, 0.62 * height, -0.46 * bulk], [0.3, 0.16, 0.08], undefined, false);
    for (const sd of [-1, 1]) part(body, 'box', p.glow, [sd * 0.12, 0.62 * height, -0.5 * bulk], [0.05, 0.24, 0.04], undefined, false);
    part(body, 'ico', p.accent, [0, 1.12 * height, -0.06], [0.2, 0.15, 0.2]);
  }
  if (s === 'crystal') {
    const cmat = mat(def.visual.accent, { rough: 0.22, emissive: def.visual.accent, ei: 0.7, opacity: 0.94 });
    const cmat2 = mat(def.visual.secondary, { rough: 0.28, emissive: def.visual.accent, ei: 0.3, opacity: 0.92 });
    p.all.push(cmat, cmat2);
    for (const sd of [-1, 1]) {
      part(body, 'octa', cmat, [sd * 0.74 * bulk, 1.12 * height, -0.02], [0.15, 0.44, 0.15], [0, 0, sd * -0.35], false);
      part(body, 'octa', cmat2, [sd * 0.92 * bulk, 0.96 * height, 0.08], [0.1, 0.3, 0.1], [0, 0, sd * -0.8], false);
      part(armR, 'octa', cmat, [sd * 0.16 * bulk, -0.52 * height, 0.2], [0.085, 0.26, 0.085], [0.25, 0, sd * 0.4], false);
    }
    part(body, 'octa', cmat, [0, 1.02 * height, -0.34 * bulk], [0.2, 0.56, 0.2], [-0.35, 0, 0], false);
    part(body, 'octa', cmat2, [0.3 * bulk, 0.94 * height, -0.3 * bulk], [0.12, 0.36, 0.12], [-0.5, 0, 0.35], false);
    part(body, 'octa', cmat2, [-0.3 * bulk, 0.94 * height, -0.3 * bulk], [0.12, 0.34, 0.12], [-0.5, 0, -0.35], false);
    part(head, 'octa', cmat, [0, 0.42 * height, 0], [0.11, 0.3, 0.11], undefined, false);
  }
  if (s === 'magma') {
    addGlow(body, [-0.24, 0.48 * height, 0.46 * bulk], [0.07, 0.34, 0.05], [0, 0, 0.5]);
    addGlow(body, [0.26, 0.62 * height, 0.43 * bulk], [0.06, 0.28, 0.05], [0, 0, -0.4]);
    addGlow(body, [0.04, 0.24 * height, 0.47 * bulk], [0.34, 0.06, 0.05], [0, 0, -0.25]);
    addGlow(armL, [-0.16 * bulk, -0.5 * height, 0.2 * bulk], [0.06, 0.24, 0.04], [0, 0, 0.3]);
    addGlow(armR, [0.16 * bulk, -0.5 * height, 0.2 * bulk], [0.06, 0.24, 0.04], [0, 0, -0.3]);
    addGlow(legL, [0.02, -0.34 * height, 0.25 * bulk], [0.05, 0.3, 0.04], [0, 0, 0.18]);
    addGlow(legR, [-0.02, -0.34 * height, 0.25 * bulk], [0.05, 0.3, 0.04], [0, 0, -0.18]);
    part(body, 'ico', p.dark, [0.44 * bulk, 0.98 * height, -0.26], [0.14, 0.16, 0.14]);
    part(body, 'ico', p.dark, [-0.4 * bulk, 0.9 * height, -0.3], [0.12, 0.13, 0.12]);
    part(body, 'sphere', p.glowSoft, [0, 0.5 * height, -0.44 * bulk], [0.26, 0.2, 0.14], undefined, false);
  }
  if (s === 'arcane') {
    part(body, 'torus', p.accent, [0, 0.48 * height, 0], [0.72 * bulk, 0.72 * bulk, 0.5 * bulk], [Math.PI / 2, 0, 0]);
    part(body, 'torus', p.metal, [-0.4 * bulk, 0.6 * height, -0.1], [0.42, 0.42, 0.42], [0.3, 0.4, 0.5]);
    for (const [x, y, z] of [[-0.78, 0.52, 0.3], [0.82, 0.42, 0.26], [0.68, 0.84, -0.34], [-0.6, 0.9, -0.36]] as const) {
      part(body, 'octa', p.glow, [x * bulk, y * height, z * bulk], [0.07, 0.13, 0.07], undefined, false);
    }
    part(body, 'box', p.metal, [0, 0.9 * height, 0.06], [0.34, 0.12, 0.32]);
    part(head, 'torus', p.accent, [0, 0.3 * height, 0.06], [0.26, 0.26, 0.16], [Math.PI / 2, 0, 0]);
  }
  if (s === 'guardian') {
    part(armL, 'box', p.accent, [-0.1 * bulk, -0.64 * height, 0.36 * bulk], [0.74 * bulk, 1.0 * height, 0.13], [0, 0, -0.04]);
    part(armL, 'box', p.dark, [-0.1 * bulk, -0.64 * height, 0.43 * bulk], [0.5 * bulk, 0.76 * height, 0.05], [0, 0, -0.04]);
    part(armL, 'octa', p.glow, [-0.1 * bulk, -0.64 * height, 0.48 * bulk], [0.12, 0.22, 0.05], undefined, false);
    for (const sd of [-1, 1]) part(body, 'box', p.metal, [sd * 0.84 * bulk, 1.04 * height, 0], [0.2, 0.16, 0.46]);
    part(body, 'torus', p.accent, [0, 0.86 * height, -0.3 * bulk], [0.3, 0.3, 0.3], [0.2, 0, 0]);
  }
  if (s === 'colossus' || boss) {
    const k = boss ? 1.18 : 1;
    for (const sd of [-1, 1]) {
      part(body, 'box', p.skin, [sd * 0.34 * bulk, 1.08 * height * k, -0.42 * bulk], [0.22 * bulk, 0.78 * height * k, 0.26 * bulk], [-0.18, 0, sd * 0.08]);
      part(body, 'octa', p.glow, [sd * 0.34 * bulk, 1.46 * height * k, -0.5 * bulk], [0.1, 0.22, 0.1], undefined, false);
      part(body, 'octa', p.glowSoft, [sd * 0.98 * bulk, 1.0 * height, 0.22], [0.09, 0.18, 0.09], undefined, false);
      part(head, 'cone', p.accent, [sd * 0.2, 0.44, 0.02], [0.08, 0.36, 0.08], [0, 0, sd * -0.28]);
    }
    part(head, 'cone', p.accent, [0, 0.52, 0], [0.1, 0.46, 0.1]);
    part(head, 'octa', p.glow, [0, 0.72, 0.02], [0.07, 0.14, 0.07], undefined, false);
    addGlow(body, [-0.24, 0.62 * height, 0.45 * bulk], [0.05, 0.3, 0.04], [0, 0, 0.3]);
    addGlow(body, [0.24, 0.62 * height, 0.45 * bulk], [0.05, 0.3, 0.04], [0, 0, -0.3]);
    if (boss) {
      part(body, 'torus', p.glow, [0, 0.5 * height, 0.5 * bulk], [0.36, 0.36, 0.36], [0, 0, 0], false);
      for (const sd of [-1, 1]) {
        part(body, 'ico', p.dark, [sd * 0.84 * bulk, 1.04 * height, -0.02], [0.3, 0.32, 0.32]);
        part(body, 'octa', p.glow, [sd * 0.84 * bulk, 1.08 * height, 0.26], [0.09, 0.18, 0.06], undefined, false);
        part(armR, 'box', p.glow, [sd * 0.14 * bulk, -0.5 * height, 0.215 * bulk], [0.04, 0.2 * height, 0.035], undefined, false);
      }
    }
  }
  return rig;
}

function buildTreant(root: THREE.Group, p: Pal): Rig {
  const body = grp(root, 0, 1.15, 0);
  const legL = grp(root, -0.3, 0.68, 0);
  const legR = grp(root, 0.3, 0.68, 0);
  for (const [g, sd] of [[legL, -1], [legR, 1]] as const) {
    part(g, 'cylTaper', p.cloth, [0, -0.3, 0], [0.25, 0.72, 0.25]);
    part(g, 'cone', p.cloth, [sd * 0.05, -0.62, 0.24], [0.12, 0.42, 0.12], [1.25, 0, 0]);
    part(g, 'cone', p.cloth, [-sd * 0.12, -0.62, 0.02], [0.09, 0.36, 0.09], [1.1, 0, sd * 0.45]);
    part(g, 'cone', p.cloth, [sd * 0.16, -0.62, -0.12], [0.08, 0.32, 0.08], [-1.15, 0, sd * 0.3]);
  }
  // Trunk body
  part(body, 'cylTaper', p.cloth, [0, 0.2, 0], [0.64, 1.55, 0.58]);
  part(body, 'box', p.dark, [0, 0.34, 0.26], [0.07, 1.05, 0.14], [0, 0, 0.06]);
  part(body, 'box', p.dark, [-0.3, 0.26, 0.2], [0.06, 0.86, 0.2], [0, 0, -0.08]);
  part(body, 'box', p.dark, [0.31, 0.3, 0.18], [0.06, 0.82, 0.2], [0, 0, 0.1]);
  // Face
  for (const sd of [-1, 1]) {
    part(body, 'sphere', p.glow, [sd * 0.19, 0.56, 0.43], [0.09, 0.07, 0.05], undefined, false);
    part(body, 'box', p.dark, [sd * 0.2, 0.68, 0.42], [0.3, 0.08, 0.13], [0, 0, sd * -0.28]);
    part(body, 'cone', p.bone, [sd * 0.12, 0.14, 0.46], [0.055, 0.2, 0.055], [Math.PI, 0, 0]);
    part(body, 'ico', p.light, [sd * 0.42, -0.08, 0.18], [0.22, 0.17, 0.22]);
  }
  part(body, 'box', p.dark, [0, 0.2, 0.43], [0.34, 0.16, 0.11]);
  part(body, 'ico', p.skin, [0, 0.82, -0.08], [0.52, 0.3, 0.5]);
  // Arms
  const armL = grp(body, -0.58, 0.78, 0);
  const armR = grp(body, 0.58, 0.78, 0);
  armL.rotation.z = -0.26;
  armR.rotation.z = 0.26;
  for (const [arm, sd] of [[armL, -1], [armR, 1]] as const) {
    part(arm, 'cyl', p.cloth, [sd * 0.06, -0.3, 0], [0.15, 0.72, 0.15], [0, 0, sd * 0.22]);
    part(arm, 'cyl', p.cloth, [sd * 0.26, -0.62, 0.04], [0.11, 0.62, 0.11], [0, 0, sd * 0.8]);
    part(arm, 'ico', p.skin, [sd * 0.38, -0.48, 0.04], [0.27, 0.23, 0.25]);
    part(arm, 'ico', p.light, [sd * 0.5, -0.78, 0.06], [0.23, 0.2, 0.23]);
    part(arm, 'cone', p.cloth, [sd * 0.62, -1.0, 0.06], [0.07, 0.3, 0.07], [0, 0, sd * 2.15]);
  }
  // Crown of branches
  part(body, 'cyl', p.cloth, [0, 1.24, 0], [0.16, 0.76, 0.16], [0.05, 0, 0.08]);
  part(body, 'ico', p.skin, [0.04, 1.64, 0.02], [0.44, 0.34, 0.42]);
  part(body, 'ico', p.light, [-0.3, 1.5, 0.1], [0.28, 0.24, 0.28]);
  part(body, 'ico', p.light, [0.35, 1.46, -0.08], [0.25, 0.22, 0.25]);
  part(body, 'ico', p.accent, [0, 1.9, 0], [0.15, 0.15, 0.15]);
  for (const sd of [-1, 1]) {
    part(body, 'cyl', p.cloth, [sd * 0.36, 1.12, 0], [0.11, 0.64, 0.11], [0, 0, sd * 0.55]);
    part(body, 'ico', p.skin, [sd * 0.6, 1.36, 0], [0.28, 0.24, 0.26]);
    part(body, 'cone', p.cloth, [sd * 0.7, 1.58, 0], [0.05, 0.32, 0.05], [0, 0, sd * 0.5]);
    part(body, 'cone', p.light, [sd * 0.46, 0.4, 0.32], [0.06, 0.2, 0.06], [0.5, 0, sd * 0.6]);
  }
  return { root, body, head: body, armL, armR, legL, legR };
}

function buildBoar(root: THREE.Group, p: Pal): Rig {
  const body = grp(root, 0, 1.02, 0);
  part(body, 'sphere', p.skin, [0, 0, 0], [0.52, 0.5, 0.84]);
  part(body, 'sphere', p.cloth, [0, -0.1, 0.08], [0.42, 0.36, 0.68]);
  part(body, 'box', p.accent, [0, 0.38, -0.06], [0.52, 0.14, 0.74]);
  part(body, 'box', p.dark, [0, 0.44, -0.06], [0.34, 0.07, 0.6]);
  for (let i = 0; i < 5; i++) {
    part(body, 'cone', i % 2 ? p.accent : p.dark, [0, i % 2 ? 0.56 : 0.62, -0.4 + i * 0.16], [0.1, i % 2 ? 0.24 : 0.34, 0.13], [-0.35, 0, 0]);
  }
  part(body, 'ico', p.accent, [-0.3, 0.18, 0.36], [0.2, 0.2, 0.22]);
  const head = grp(body, 0, 0.08, 0.78);
  part(head, 'sphere', p.skin, [0, 0, 0.08], [0.46, 0.44, 0.48]);
  part(head, 'box', p.skin, [0, -0.1, 0.48], [0.32, 0.26, 0.34]);
  part(head, 'box', p.dark, [0, -0.08, 0.66], [0.28, 0.16, 0.08]);
  part(head, 'box', p.accent, [0, 0.2, 0.2], [0.22, 0.1, 0.46]);
  for (const sd of [-1, 1]) {
    part(head, 'cone', p.bone, [sd * 0.25, -0.04, 0.46], [0.075, 0.42, 0.075], [-1.15, 0, sd * -0.3]);
    part(head, 'sphere', p.glow, [sd * 0.24, 0.16, 0.4], [0.065, 0.05, 0.04], undefined, false);
    part(head, 'cone', p.skin, [sd * 0.3, 0.36, -0.02], [0.13, 0.3, 0.09], [0, 0, sd * -0.55]);
    part(head, 'cone', p.dark, [sd * 0.22, 0.4, 0.06], [0.08, 0.24, 0.1], [0, 0, sd * -0.3]);
    part(head, 'ico', p.cloth, [sd * 0.18, 0.2, -0.16], [0.16, 0.18, 0.16]);
  }
  const legs: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const g = grp(root, sx * 0.35, 0.68, sz * 0.48);
      part(g, 'cyl', p.cloth, [0, -0.27, 0], [0.13, 0.56, 0.14]);
      part(g, 'box', p.dark, [0, -0.6, 0.03], [0.22, 0.16, 0.28]);
      part(g, 'box', p.accent, [0, -0.42, 0.09], [0.2, 0.08, 0.22]);
      legs.push(g);
    }
  }
  const tail = grp(body, 0, 0.22, -0.78);
  part(tail, 'cyl', p.skin, [0, 0.05, -0.14], [0.055, 0.34, 0.055], [-0.9, 0, 0]);
  part(tail, 'ico', p.dark, [0, 0.2, -0.26], [0.1, 0.13, 0.12]);
  return { root, body, head, legL: legs[0], legR: legs[1], legs, tail };
}

function buildHound(root: THREE.Group, p: Pal): Rig {
  const body = grp(root, 0, 0.86, 0);
  part(body, 'sphere', p.skin, [0, 0, -0.04], [0.34, 0.34, 0.7]);
  part(body, 'sphere', p.dark, [0, 0.1, 0.34], [0.38, 0.38, 0.36]);
  part(body, 'box', p.accent, [0, 0.28, -0.06], [0.2, 0.08, 0.82]);
  for (let i = 0; i < 4; i++) {
    part(body, 'cone', p.glow, [0, 0.36 + (i % 2 ? 0.06 : 0), -0.38 + i * 0.2], [0.14 - i * 0.015, 0.34 - (i % 2) * 0.08, 0.16], [-0.45, 0, 0], false);
  }
  const head = grp(body, 0, 0.24, 0.66);
  part(head, 'sphere', p.skin, [0, 0.02, 0.06], [0.34, 0.32, 0.38]);
  part(head, 'box', p.skin, [0, -0.05, 0.38], [0.26, 0.2, 0.34]);
  part(head, 'box', p.dark, [0, -0.14, 0.5], [0.2, 0.08, 0.14]);
  part(head, 'box', p.glow, [0, -0.15, 0.2], [0.2, 0.05, 0.12], undefined, false);
  for (const sd of [-1, 1]) {
    part(head, 'cone', p.skin, [sd * 0.3, 0.28, -0.08], [0.11, 0.3, 0.08], [-0.2, 0, sd * -0.5]);
    part(head, 'cone', p.accent, [sd * 0.2, 0.32, 0.04], [0.08, 0.34, 0.08], [-0.35, 0, sd * -0.28]);
    part(head, 'sphere', p.glow, [sd * 0.18, 0.1, 0.33], [0.065, 0.045, 0.04], undefined, false);
    part(head, 'cone', p.bone, [sd * 0.1, -0.18, 0.42], [0.04, 0.14, 0.04], [Math.PI, 0, 0]);
    part(head, 'box', p.dark, [sd * 0.16, 0.2, 0.28], [0.16, 0.05, 0.09], [0, 0, sd * -0.25]);
  }
  const legs: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const g = grp(root, sx * 0.24, 0.64, sz * 0.45);
      part(g, 'box', p.skin, [0, -0.16, 0], [0.16, 0.34, 0.2]);
      part(g, 'box', p.dark, [0, -0.44, 0.02], [0.13, 0.36, 0.15]);
      part(g, 'box', p.dark, [0, -0.59, 0.06], [0.2, 0.1, 0.28]);
      legs.push(g);
    }
  }
  const tail = grp(body, 0, 0.1, -0.7);
  part(tail, 'cyl', p.skin, [0, 0.05, -0.2], [0.07, 0.46, 0.07], [-1.0, 0, 0]);
  part(tail, 'cone', p.glow, [0, 0.24, -0.42], [0.11, 0.32, 0.09], [-1.0, 0, 0], false);
  return { root, body, head, legL: legs[0], legR: legs[1], legs, tail };
}

// MORE_MODELS

export interface UnitModel {
  group: THREE.Group;
  rig: Rig;
  mats: THREE.MeshStandardMaterial[];
  glowMats: THREE.MeshStandardMaterial[];
  glowHex: string;
  topY: number;
  starGroup?: THREE.Group;
  aura?: THREE.Mesh;
  isBoss: boolean;
  def: UnitDef;
}

export function createUnitModel(def: UnitDef, star = 1): UnitModel {
  const root = new THREE.Group();
  const spectral = def.race === 'phantom' && def.visual.style !== 'skeleton';
  const p = palette(def.visual, spectral);
  let rig: Rig;
  let mats: THREE.MeshStandardMaterial[] = p.all;
  let glowMats: THREE.MeshStandardMaterial[] = [p.glow, p.glowSoft];

  if (def.anatomy) {
    // Roster forms use the anatomy-driven builder (one descriptor per form).
    const built = buildAnatomyModel(def);
    root.add(built.rig.root);
    rig = built.rig;
    mats = built.mats;
    glowMats = built.glowMats;
  } else {
    switch (def.race) {
      case 'orc':
        rig = buildOrc(root, p, def);
        break;
      case 'elf':
        rig = buildElf(root, p, def);
        break;
      case 'demon':
        rig = buildDemon(root, p, def);
        break;
      case 'phantom':
        rig = buildPhantom(root, p, def);
        break;
      case 'dragon':
        rig = buildDragon(root, p, def);
        break;
      case 'golem':
        rig = buildGolem(root, p, def);
        break;
      default:
        rig = buildHumanoid(root, p, {});
    }
  }

  // Star and boss aura polish
  const auraColor = def.boss ? '#ff5a3c' : '#ffd36b';
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(auraColor),
    transparent: true,
    opacity: def.boss ? 0.65 : star > 1 ? 0.5 : 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const aura = new THREE.Mesh(GEO.ring, ringMat);
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.06;
  aura.scale.setScalar(def.boss ? 1.5 : 0.95 + (star - 1) * 0.12);
  root.add(aura);

  let starGroup: THREE.Group | undefined;
  const gems = def.boss ? 3 : Math.max(0, star - 1);
  if (gems > 0 || def.boss) {
    starGroup = new THREE.Group();
    for (let i = 0; i < (def.boss ? 5 : gems + 1); i++) {
      const a = (i / (def.boss ? 5 : gems + 1)) * Math.PI * 2;
      const gem = new THREE.Mesh(GEO.octa, mat(auraColor, { rough: 0.2, emissive: auraColor, ei: 1.8 }));
      gem.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
      gem.scale.set(0.09, 0.15, 0.09);
      starGroup.add(gem);
    }
    starGroup.position.y = 2.72;
    root.add(starGroup);
  }

  const scale = def.visual.scale * 0.9;
  root.scale.setScalar(scale);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const topY = Math.max(1.4, box.max.y + 0.12);
  if (starGroup) starGroup.position.y = (topY + 0.28) / scale - 0.1;

  return {
    group: root,
    rig,
    mats,
    glowMats,
    glowHex: p.glowHex,
    topY,
    starGroup,
    aura,
    isBoss: !!def.boss,
    def,
  };
}
