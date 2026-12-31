import * as THREE from 'three';
import { THEMES, THEME_MAP, type ThemeDef } from '../game/progression';

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl6: new THREE.CylinderGeometry(0.82, 1, 1, 6),
  cyl8: new THREE.CylinderGeometry(0.9, 1, 1, 8),
  cone4: new THREE.ConeGeometry(1, 1, 4),
  cone6: new THREE.ConeGeometry(1, 1, 6),
  octa: new THREE.OctahedronGeometry(1, 0),
  ico: new THREE.IcosahedronGeometry(1, 1),
  ico0: new THREE.IcosahedronGeometry(1, 0),
  dodeca: new THREE.DodecahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.1, 5, 20),
  circle: new THREE.CircleGeometry(1, 48),
  ring: new THREE.RingGeometry(0.72, 1, 48),
  sphere: new THREE.SphereGeometry(1, 12, 8),
};

function standard(color: string, opts: { rough?: number; metal?: number; emissive?: string; ei?: number; opacity?: number; double?: boolean } = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: opts.rough ?? 0.85,
    metalness: opts.metal ?? 0.08,
    flatShading: true,
    emissive: new THREE.Color(opts.emissive ?? '#000000'),
    emissiveIntensity: opts.ei ?? 0,
    transparent: (opts.opacity ?? 1) < 1,
    opacity: opts.opacity ?? 1,
    side: opts.double ? THREE.DoubleSide : THREE.FrontSide,
  });
}

function basic(color: string, opacity = 1, additive = true): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: new THREE.Color(color),
    transparent: opacity < 1 || additive,
    opacity,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function mesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number],
  scale: [number, number, number],
  rot?: [number, number, number],
  shadows = true,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = shadows;
  m.receiveShadow = shadows;
  parent.add(m);
  return m;
}

function shade(hex: string, f: number): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(f);
  return `#${c.getHexString()}`;
}

export interface ArenaEnv {
  group: THREE.Group;
  theme: ThemeDef;
  key: 'sanctum' | 'forest' | 'fire' | 'crypt' | 'forge' | 'umbral';
  accents: THREE.Object3D[];
  flames: THREE.Mesh[];
  motes: THREE.Points;
  moteData: { speed: number; phase: number; baseY: number; swirl: number }[];
  dispose: () => void;
}

function keyFor(themeId: string): ArenaEnv['key'] {
  switch (themeId) {
    case 'silverleaf': return 'forest';
    case 'cinder':
    case 'drakespire': return 'fire';
    case 'hollowmere': return 'crypt';
    case 'titanforge': return 'forge';
    case 'umbral': return 'umbral';
    default: return 'sanctum';
  }
}

function flame(group: THREE.Group, x: number, y: number, z: number, color: string, size: number, out: THREE.Mesh[]): void {
  const matA = basic(color, 0.95, false);
  const matB = basic('#fff0b0', 0.9, false);
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, ox: number, oy: number, oz: number, sx: number, sy: number, sz: number) => {
    const f = mesh(group, geo, m, [x + ox, y + oy, z + oz], [sx * size, sy * size, sz * size], undefined, false);
    f.userData.baseY = y + oy;
    f.userData.phase = Math.random() * 8;
    out.push(f);
  };
  add(GEO.cone6, matA, 0, 0.28, 0, 0.28, 0.7, 0.28);
  add(GEO.cone6, matA, 0.16, 0.16, 0.04, 0.17, 0.46, 0.17);
  add(GEO.cone6, matA, -0.14, 0.18, -0.05, 0.16, 0.5, 0.16);
  add(GEO.cone4, matB, 0, 0.22, 0.03, 0.13, 0.42, 0.13);
}

function pillar(group: THREE.Group, x: number, z: number, h: number, t: ThemeDef, style: 'obelisk' | 'brazier' | 'broken' | 'tree' | 'gear', flames: THREE.Mesh[], accents: THREE.Object3D[]): void {
  const stone = standard(t.pillar, { rough: 0.92 });
  const darkStone = standard(shade(t.pillar, 0.6), { rough: 0.95 });
  const trim = standard(t.rim, { rough: 0.45, metal: 0.55 });
  const rune = basic(t.glow, 0.9);
  const accent = basic(t.accent, 0.85);
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.lookAt(0, 0, 0);
  group.add(g);

  if (style === 'tree') {
    const trunk = mesh(g, GEO.cyl6, darkStone, [0, h * 0.36, 0], [0.55, h * 0.72, 0.55]);
    trunk.rotation.y = 0.4;
    mesh(g, GEO.ico, standard(t.pillar, { rough: 0.95 }), [-1.2, h * 0.66, 0.1], [2.1, 1.5, 1.9]);
    mesh(g, GEO.ico, standard(shade(t.pillar, 1.25), { rough: 0.95 }), [0.9, h * 0.82, -0.2], [2.3, 1.8, 2.0]);
    mesh(g, GEO.ico, standard(t.rim, { rough: 0.9 }), [-0.3, h * 1.06, 0], [1.7, 1.4, 1.6]);
    mesh(g, GEO.ico, standard(shade(t.rim, 0.75), { rough: 0.9 }), [1.6, h * 0.58, 0.7], [1.2, 1.0, 1.2]);
    for (let i = 0; i < 3; i++) {
      const l = mesh(g, GEO.octa, accent, [-1.3 + i * 1.25, h * (0.56 + (i % 2) * 0.2), 1.2], [0.16, 0.26, 0.16], undefined, false);
      accents.push(l);
    }
    mesh(g, GEO.torus, trim, [0, 0.16, 0], [1.1, 0.35, 1.1], [Math.PI / 2, 0, 0]);
    return;
  }

  // Stone base
  mesh(g, GEO.box, darkStone, [0, 0.3, 0], [1.9, 0.6, 1.9]);
  mesh(g, GEO.box, stone, [0, 0.7, 0], [1.55, 0.26, 1.55]);
  mesh(g, GEO.torus, trim, [0, 0.86, 0], [1.0, 0.35, 1.0], [Math.PI / 2, 0, 0]);

  if (style === 'broken') {
    mesh(g, GEO.cyl6, stone, [0, 0.86 + h * 0.22, 0], [0.62, h * 0.44, 0.62], [0, 0.3, 0.04]);
    mesh(g, GEO.cone6, darkStone, [0.08, h * 0.47, 0], [0.6, 0.35, 0.6], [0.05, 0, -0.14]);
    mesh(g, GEO.octa, rune, [0, h * 0.47 + 0.8, 0], [0.32, 0.6, 0.32], undefined, false);
    accents.push(mesh(g, GEO.torus, trim, [0, h * 0.47 + 0.55, 0], [0.7, 0.7, 0.7], [Math.PI / 2, 0, 0]));
    return;
  }

  const shaftH = style === 'gear' ? h * 0.62 : h * 0.82;
  mesh(g, GEO.cyl6, stone, [0, 0.86 + shaftH / 2, 0], [style === 'gear' ? 0.72 : 0.58, shaftH, style === 'gear' ? 0.72 : 0.58], [0, 0.35, 0]);
  mesh(g, GEO.box, trim, [0, 1.3, 0], [1.42, 0.16, 1.42]);
  // Rune bands
  for (let i = 0; i < 3; i++) {
    mesh(g, GEO.box, i === 1 ? rune : accent, [0, 1.5 + (shaftH - 0.7) * (i / 2.6), 0.6], [i === 1 ? 0.18 : 0.1, i === 1 ? 0.42 : 0.14, 0.05], undefined, false).position.z = 0.59;
  }
  mesh(g, GEO.box, darkStone, [0, 0.86 + shaftH, 0], [1.7, 0.4, 1.7]);
  mesh(g, GEO.box, trim, [0, 0.86 + shaftH + 0.26, 0], [1.9, 0.14, 1.9]);

  const topY = 0.86 + shaftH + 0.36;
  if (style === 'obelisk') {
    mesh(g, GEO.cone4, stone, [0, topY + 0.5, 0], [0.85, 1.0, 0.85], [0, Math.PI / 4, 0]);
    mesh(g, GEO.box, rune, [0, topY + 0.32, 0.46], [0.14, 0.5, 0.05], undefined, false);
    const crystal = mesh(g, GEO.octa, basic(t.glow, 0.95), [0, topY + 1.35, 0], [0.3, 0.55, 0.3], undefined, false);
    crystal.userData.baseY = topY + 1.35;
    crystal.userData.phase = Math.random() * 6;
    accents.push(crystal);
    mesh(g, GEO.torus, trim, [0, topY + 1.2, 0], [0.62, 0.62, 0.62], [Math.PI / 2, 0, 0], false);
  } else if (style === 'brazier') {
    mesh(g, GEO.cyl6, standard(t.rim, { rough: 0.5, metal: 0.6 }), [0, topY + 0.2, 0], [0.86, 0.34, 0.86]);
    mesh(g, GEO.torus, trim, [0, topY + 0.4, 0], [0.8, 0.32, 0.8], [Math.PI / 2, 0, 0]);
    const glow = basic(t.glow, 0.45);
    mesh(g, GEO.sphere, glow, [0, topY + 0.5, 0], [0.6, 0.22, 0.6], undefined, false);
    flame(g, 0, topY + 0.5, 0, t.glow, 0.95, flames);
  } else if (style === 'gear') {
    const ringMat = standard(t.rim, { rough: 0.38, metal: 0.75 });
    const gear = mesh(g, GEO.torus, ringMat, [0, topY + 0.8, 0], [1.15, 1.15, 0.7]);
    gear.rotation.y = 0.2;
    gear.userData.spin = 0.35;
    accents.push(gear);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      mesh(gear, GEO.box, ringMat, [Math.cos(a), Math.sin(a), 0], [0.28, 0.22, 0.34], [0, 0, a]);
    }
    const core = mesh(g, GEO.octa, basic(t.glow, 0.95), [0, topY + 0.8, 0], [0.38, 0.5, 0.38], undefined, false);
    core.userData.baseY = topY + 0.8;
    core.userData.phase = Math.random() * 6;
    accents.push(core);
  }
}

export function buildArenaEnvironment(scene: THREE.Scene, themeId: string): ArenaEnv {
  const theme = THEME_MAP[themeId] ?? THEMES[0];
  const key = keyFor(theme.id);
  const group = new THREE.Group();
  scene.add(group);
  scene.background = new THREE.Color(theme.skyB);
  scene.fog = new THREE.FogExp2(new THREE.Color(theme.fog), 0.018);

  const accents: THREE.Object3D[] = [];
  const flames: THREE.Mesh[] = [];
  const disposables: { dispose: () => void }[] = [];

  // ——— Sky dome ———
  const skyGeo = new THREE.SphereGeometry(72, 24, 14);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(theme.skyA) },
      bottomColor: { value: new THREE.Color(theme.skyB) },
      horizonColor: { value: new THREE.Color(theme.bgTop) },
      offset: { value: 12 },
      exponent: { value: 0.72 },
    },
    vertexShader: 'varying vec3 vWorld; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 topColor; uniform vec3 bottomColor; uniform vec3 horizonColor; uniform float offset; uniform float exponent; varying vec3 vWorld; void main(){ float h = normalize(vWorld + vec3(0.0, offset, 0.0)).y; vec3 low = mix(bottomColor, horizonColor, smoothstep(-0.05, 0.28, h)); gl_FragColor = vec4(mix(low, topColor, pow(max(h, 0.0), exponent)), 1.0); }',
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.renderOrder = -10;
  group.add(sky);
  disposables.push(skyGeo, skyMat);

  // Stars
  const starCount = 180;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const h = 0.18 + Math.random() * 0.8;
    const r = 62;
    const c = Math.sqrt(1 - h * h);
    starPos[i * 3] = Math.cos(a) * c * r;
    starPos[i * 3 + 1] = h * r;
    starPos[i * 3 + 2] = Math.sin(a) * c * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: new THREE.Color(theme.accent), size: 0.32, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, sizeAttenuation: true });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);
  disposables.push(starGeo, starMat);

  // Moon / sun disc with halo
  const orbColor = new THREE.Color(theme.accent).lerp(new THREE.Color(theme.glow), 0.45);
  const moonMat = new THREE.MeshBasicMaterial({ color: orbColor, fog: false });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12), moonMat);
  moon.position.set(-24, 24, -50);
  group.add(moon);
  const haloMat = new THREE.MeshBasicMaterial({ color: orbColor, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(5.6, 16, 12), haloMat);
  halo.position.copy(moon.position);
  group.add(halo);
  disposables.push(moonMat, haloMat, moon.geometry, halo.geometry);

  // ——— Lighting ———
  const hemi = new THREE.HemisphereLight(new THREE.Color(theme.skyA), new THREE.Color(theme.ground), 1.25);
  group.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d8', 2.5);
  sun.position.set(8, 17, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -15;
  sun.shadow.camera.right = 15;
  sun.shadow.camera.top = 13;
  sun.shadow.camera.bottom = -13;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 48;
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.03;
  group.add(sun);
  group.add(sun.target);
  const rim = new THREE.DirectionalLight(new THREE.Color(theme.glow), 1.25);
  rim.position.set(-10, 8, -12);
  group.add(rim);
  const keyLight = new THREE.PointLight(new THREE.Color(theme.glow), 38, 26, 1.8);
  keyLight.position.set(0, 5.5, -8.5);
  group.add(keyLight);
  const sideLightL = new THREE.PointLight(new THREE.Color(theme.accent), 20, 20, 1.8);
  sideLightL.position.set(-9.5, 4.2, 2.5);
  group.add(sideLightL);
  const sideLightR = new THREE.PointLight(new THREE.Color(theme.glow), 20, 20, 1.8);
  sideLightR.position.set(9.5, 4.2, 2.5);
  group.add(sideLightR);

  // ——— Ground & platform ———
  const outerMat = standard(shade(theme.ground, 0.62), { rough: 1 });
  const groundGeo = new THREE.CircleGeometry(64, 48);
  mesh(group, groundGeo, outerMat, [0, -0.46, 0], [1, 1, 1], [-Math.PI / 2, 0, 0], false).receiveShadow = true;

  const plinthMat = standard(shade(theme.pillar, 0.55), { rough: 0.9 });
  const plinth = mesh(group, new THREE.CylinderGeometry(9.7, 10.5, 0.9, 40), plinthMat, [0, -0.42, 0], [1, 1, 1]);
  plinth.receiveShadow = true;
  const platformMat = standard(theme.tileB, { rough: 0.86 });
  const platform = mesh(group, new THREE.CylinderGeometry(9.25, 9.45, 0.22, 40), platformMat, [0, -0.09, 0], [1, 1, 1]);
  platform.receiveShadow = true;

  // Layered tiled floor rings
  const tileA = standard(theme.tileA, { rough: 0.8 });
  const tileB = standard(theme.tileB, { rough: 0.85 });
  const tileC = standard(shade(theme.tileA, 0.72), { rough: 0.82 });
  const disc = (rIn: number, rOut: number, mat: THREE.Material, y: number) => {
    const geo = new THREE.RingGeometry(rIn, rOut, 40, 1);
    const m = mesh(group, geo, mat, [0, y, 0], [1, 1, 1], [-Math.PI / 2, 0, 0], false);
    m.receiveShadow = true;
    disposables.push(geo);
    return m;
  };
  disc(0, 3.0, tileA, 0.021);
  disc(3.0, 4.35, tileB, 0.022);
  disc(4.35, 6.2, tileC, 0.021);
  disc(6.2, 7.7, tileA, 0.022);
  disc(7.7, 9.2, tileB, 0.021);
  // Center emblem
  const centerRing = mesh(group, GEO.torus, basic(theme.accent, 0.55), [0, 0.035, 0], [2.9, 2.9, 1.2], [Math.PI / 2, 0, 0], false);
  void centerRing;
  mesh(group, GEO.torus, basic(theme.glow, 0.38), [0, 0.034, 0], [1.25, 1.25, 0.6], [Math.PI / 2, 0, 0], false);
  // Spokes
  const spokeMat = standard(shade(theme.tileB, 0.55), { rough: 0.9 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    mesh(group, GEO.box, spokeMat, [Math.sin(a) * 6.15, 0.024, Math.cos(a) * 6.15], [0.07, 0.02, 6.05], [0, a, 0], false);
  }
  // Glowing rune rings
  for (const [r, op] of [[7.75, 0.6], [8.92, 0.42]] as const) {
    const t = mesh(group, GEO.torus, basic(theme.accent, op), [0, 0.035, 0], [r, r, 1], [Math.PI / 2, 0, 0], false);
    t.renderOrder = 2;
  }
  // Rune glyphs around the edge
  const glyphMat = basic(theme.glow, 0.8);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const g = mesh(group, i % 2 ? GEO.box : GEO.octa, glyphMat, [Math.sin(a) * 8.35, 0.04, Math.cos(a) * 8.35], i % 2 ? [0.07, 0.02, 0.34] : [0.09, 0.03, 0.13], [0, a + (i % 2 ? 0 : 0.78), 0], false);
    g.renderOrder = 3;
  }
  // Outer rim torus
  mesh(group, GEO.torus, standard(theme.rim, { rough: 0.4, metal: 0.6 }), [0, 0.02, 0], [9.42, 9.42, 0.55], [Math.PI / 2, 0, 0]);
  // Raised dais edge stones
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    mesh(group, GEO.box, plinthMat, [Math.sin(a) * 9.75, -0.06, Math.cos(a) * 9.75], [0.78, 0.5, 1.05], [0, a, 0]);
  }

  // Style-specific floor cracks / trim
  if (key === 'fire') {
    const lava = basic(theme.glow, 0.85);
    for (let i = 0; i < 7; i++) {
      const a = i * 1.37;
      const r = 10.5 + (i % 3) * 1.3;
      mesh(group, GEO.box, lava, [Math.cos(a) * r, -0.43, Math.sin(a) * r], [0.28, 0.02, 3.2 + (i % 2) * 1.8], [0, a, 0], false);
    }
  }

  // ——— Theme pillars / props ———
  const styles: Record<ArenaEnv['key'], ('obelisk' | 'brazier' | 'broken' | 'tree' | 'gear')[]> = {
    sanctum: ['obelisk', 'brazier', 'obelisk', 'brazier', 'obelisk', 'brazier'],
    forest: ['tree', 'tree', 'obelisk', 'tree', 'tree', 'brazier'],
    fire: ['brazier', 'obelisk', 'brazier', 'obelisk', 'brazier', 'brazier'],
    crypt: ['obelisk', 'broken', 'brazier', 'broken', 'obelisk', 'broken'],
    forge: ['gear', 'obelisk', 'gear', 'brazier', 'gear', 'obelisk'],
    umbral: ['obelisk', 'brazier', 'obelisk', 'obelisk', 'brazier', 'obelisk'],
  };
  const spots: [number, number, number][] = [
    [-9.9, -5.6, 6.2],
    [9.9, -5.6, 6.2],
    [-11.4, 1.6, 4.6],
    [11.4, 1.6, 4.6],
    [-5.6, -10.4, 6.8],
    [5.6, -10.4, 6.8],
  ];
  spots.forEach(([x, z, h], i) => pillar(group, x, z, h, theme, styles[key][i], flames, accents));

  // Low front braziers / bollards framing the arena
  for (const sx of [-1, 1]) {
    mesh(group, GEO.cyl8, standard(theme.pillar, { rough: 0.9 }), [sx * 10.1, 0.55, 3.2], [0.55, 1.5, 0.55]);
    mesh(group, GEO.torus, standard(theme.rim, { rough: 0.45, metal: 0.55 }), [sx * 10.1, 1.32, 3.2], [0.5, 0.32, 0.5], [Math.PI / 2, 0, 0]);
    flame(group, sx * 10.1, 1.3, 3.2, theme.glow, 0.8, flames);
  }

  // ——— Backdrop set piece ———
  const stone = standard(theme.pillar, { rough: 0.92 });
  const dark = standard(shade(theme.pillar, 0.58), { rough: 0.95 });
  const trim = standard(theme.rim, { rough: 0.42, metal: 0.6 });
  const bg = new THREE.Group();
  bg.position.set(0, 0, -14.5);
  group.add(bg);
  if (key === 'forest') {
    // Giant silver tree with glowing canopy
    mesh(bg, GEO.cyl6, dark, [0, 3.4, 0], [1.3, 6.8, 1.3]);
    for (const [x, y, z, s] of [[-3.2, 6.2, 0, 3.1], [3.2, 6.4, 0, 3.0], [0, 8.6, 0.2, 3.6], [-1.8, 9.8, -0.4, 2.5], [2.2, 9.4, 0.3, 2.4], [0, 5.8, 1.5, 2.2]] as const) {
      mesh(bg, GEO.ico, standard(x < 0 ? theme.pillar : x > 0 ? shade(theme.pillar, 1.2) : theme.rim, { rough: 0.94 }), [x, y, z], [s, s * 0.82, s]);
    }
    for (let i = 0; i < 5; i++) {
      const l = mesh(bg, GEO.octa, basic(theme.accent, 0.9), [-4 + i * 2, 4.6 + (i % 2) * 1.2, 2.6], [0.2, 0.38, 0.2], undefined, false);
      l.userData.baseY = 4.6 + (i % 2) * 1.2;
      l.userData.phase = i * 1.7;
      accents.push(l);
    }
  } else if (key === 'fire') {
    // Jagged volcanic arch / dragon perch
    mesh(bg, GEO.cyl6, dark, [-4.2, 3.2, 0], [1.1, 6.4, 1.1], [0, 0, 0.16]);
    mesh(bg, GEO.cyl6, dark, [4.2, 3.2, 0], [1.1, 6.4, 1.1], [0, 0, -0.16]);
    mesh(bg, GEO.box, stone, [0, 6.6, 0], [10.6, 0.9, 1.6]);
    mesh(bg, GEO.box, trim, [0, 7.15, 0], [9.4, 0.22, 1.3]);
    mesh(bg, GEO.cone4, dark, [0, 7.2, 0], [2.2, 2.4, 1.2]);
    for (const [x, h] of [[-5.6, 2.4], [5.6, 2.8], [-2.2, 1.8], [2.2, 1.6]] as const) {
      mesh(bg, GEO.cone6, dark, [x, 7.4 + h * 0.3, -0.4], [0.65, h, 0.65], [0, 0, x > 0 ? -0.2 : 0.2]);
    }
    const core = mesh(bg, GEO.octa, basic(theme.glow, 0.92), [0, 5.2, 0.8], [0.7, 1.15, 0.5], undefined, false);
    core.userData.baseY = 5.2;
    core.userData.phase = 0.6;
    accents.push(core);
    mesh(bg, GEO.torus, basic(theme.glow, 0.55), [0, 5.2, 0.8], [1.4, 1.4, 0.7], [0, 0, 0], false);
    for (const sx of [-1, 1]) {
      mesh(bg, GEO.box, basic(theme.glow, 0.85), [sx * 4.2, 2.5, 0.95], [0.32, 2.4, 0.12], [0, 0, sx * 0.16], false);
      flame(bg, sx * 4.2, 6.9, 0.4, theme.glow, 1.2, flames);
    }
  } else if (key === 'crypt') {
    // Great mausoleum gate with glowing spectres
    mesh(bg, GEO.box, dark, [-4.3, 3.4, 0], [2.0, 6.8, 2.0]);
    mesh(bg, GEO.box, dark, [4.3, 3.4, 0], [2.0, 6.8, 2.0]);
    mesh(bg, GEO.box, stone, [-4.3, 6.9, 0], [2.6, 0.5, 2.3]);
    mesh(bg, GEO.box, stone, [4.3, 6.9, 0], [2.6, 0.5, 2.3]);
    mesh(bg, GEO.cone4, dark, [-4.3, 8.2, 0], [1.8, 2.1, 1.8], [0, Math.PI / 4, 0]);
    mesh(bg, GEO.cone4, dark, [4.3, 8.2, 0], [1.8, 2.1, 1.8], [0, Math.PI / 4, 0]);
    mesh(bg, GEO.box, stone, [0, 7.3, 0], [6.6, 0.7, 1.6]);
    // Portal void
    const portal = mesh(bg, GEO.ring, basic(theme.glow, 0.55), [0, 3.6, 0.2], [3.0, 3.8, 1], [0, 0, 0], false);
    portal.renderOrder = 1;
    const portalCore = mesh(bg, GEO.circle, basic(theme.glow, 0.3), [0, 3.6, 0.08], [2.2, 2.8, 1], [0, 0, 0], false);
    void portalCore;
    for (let i = 0; i < 4; i++) {
      const w = mesh(bg, GEO.cone6, basic(theme.glow, 0.55), [-2.4 + i * 1.6, 2.4 + (i % 2) * 0.7, 1.2], [0.28, 1.3 + (i % 2) * 0.4, 0.28], [Math.PI, 0, 0], false);
      w.userData.baseY = 2.4 + (i % 2) * 0.7;
      w.userData.phase = i * 1.3;
      accents.push(w);
    }
    flame(bg, -6.6, 0.6, 1.5, theme.glow, 1.9, flames);
    flame(bg, 6.6, 0.6, 1.5, theme.glow, 1.9, flames);
  } else if (key === 'forge') {
    // Rune vault arch with giant floating core and gears
    mesh(bg, GEO.cyl8, dark, [-5, 3.4, 0], [1.3, 6.8, 1.3]);
    mesh(bg, GEO.cyl8, dark, [5, 3.4, 0], [1.3, 6.8, 1.3]);
    mesh(bg, GEO.box, stone, [0, 7.0, 0], [12.2, 1.0, 2.0]);
    mesh(bg, GEO.box, trim, [0, 7.6, 0], [10.6, 0.26, 1.7]);
    for (const sx of [-1, 1]) {
      mesh(bg, GEO.box, trim, [sx * 5.2, 3.4, 1.05], [0.22, 5.8, 0.12]);
      mesh(bg, GEO.box, basic(theme.glow, 0.8), [sx * 5.2, 3.4, 1.15], [0.1, 4.6, 0.06], undefined, false);
    }
    const core = mesh(bg, GEO.dodeca, basic(theme.glow, 0.85), [0, 4.2, 0.6], [1.1, 1.1, 1.1], undefined, false);
    core.userData.baseY = 4.2;
    core.userData.phase = 0.2;
    accents.push(core);
    for (const [r, rot] of [[2.2, 0.3], [2.9, -0.4]] as const) {
      const ring = mesh(bg, GEO.torus, trim, [0, 4.2, 0.6], [r, r, 0.5], [0, rot, 0.5]);
      ring.userData.spin = 0.25;
      accents.push(ring);
    }
    for (const sx of [-1, 1]) {
      const gear = mesh(bg, GEO.torus, standard(theme.rim, { rough: 0.4, metal: 0.8 }), [sx * 8.4, 3.2, -1.2], [1.8, 1.8, 0.8]);
      gear.userData.spin = sx * 0.2;
      accents.push(gear);
    }
    flame(bg, -2.8, 0.7, 1.8, theme.glow, 1.8, flames);
    flame(bg, 2.8, 0.7, 1.8, theme.glow, 1.8, flames);
  } else {
    // Sanctum / umbral: grand imperial gate with banners and a floating sigil
    mesh(bg, GEO.box, dark, [-4.8, 3.2, 0], [2.2, 6.4, 2.2]);
    mesh(bg, GEO.box, dark, [4.8, 3.2, 0], [2.2, 6.4, 2.2]);
    mesh(bg, GEO.box, stone, [0, 6.6, 0], [12.2, 1.2, 2.2]);
    mesh(bg, GEO.box, trim, [0, 7.3, 0], [13.0, 0.34, 2.5]);
    mesh(bg, GEO.box, trim, [-4.8, 6.0, 1.15], [2.5, 0.32, 2.4]);
    mesh(bg, GEO.box, trim, [4.8, 6.0, 1.15], [2.5, 0.32, 2.4]);
    mesh(bg, GEO.cone4, stone, [0, 8.4, 0], [2.2, 2.3, 1.8], [0, Math.PI / 4, 0]);
    mesh(bg, GEO.octa, basic(theme.glow, 0.9), [0, 9.9, 0], [0.45, 0.8, 0.45], undefined, false);
    const crown = mesh(bg, GEO.torus, basic(theme.accent, 0.7), [0, 4.4, 0.4], [2.8, 2.8, 0.8], [0, 0, 0], false);
    crown.renderOrder = 1;
    const core = mesh(bg, GEO.octa, basic(theme.glow, 0.8), [0, 4.4, 0.45], [0.95, 1.5, 0.5], undefined, false);
    core.userData.baseY = 4.4;
    core.userData.phase = 0.9;
    accents.push(core);
    for (const sx of [-1, 1]) {
      // Banners
      mesh(bg, GEO.box, standard(theme.banner, { rough: 0.9 }), [sx * 7.8, 5.8, 0.3], [1.7, 3.6, 0.1], [0, 0, sx * 0.04]);
      mesh(bg, GEO.cone4, standard(theme.banner, { rough: 0.9 }), [sx * 7.8, 3.5, 0.3], [1.2, 1.0, 0.08], [Math.PI, 0, Math.PI / 4]);
      mesh(bg, GEO.box, trim, [sx * 7.8, 7.6, 0.3], [1.95, 0.16, 0.16]);
      mesh(bg, GEO.octa, basic(theme.accent, 0.85), [sx * 7.8, 5.7, 0.45], [0.3, 0.5, 0.12], undefined, false);
      flame(bg, sx * 3.0, 7.1, 0.6, theme.glow, 1.25, flames);
    }
  }

  // Scenery boulders / terrain chunks outside the arena
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.3;
    const r = 14 + (i % 3) * 2.2;
    if (Math.abs(Math.sin(a)) > 0.86 && Math.cos(a) > 0) continue;
    const sx = Math.cos(a) * r;
    const sz = Math.sin(a) * r;
    const s = 1.1 + (i % 4) * 0.55;
    mesh(group, i % 3 === 0 ? GEO.dodeca : GEO.ico0, standard(shade(theme.pillar, 0.62 + (i % 3) * 0.1), { rough: 0.96 }), [sx, s * 0.3 - 0.45, sz], [s, s * 0.75, s], [i * 0.7, i * 1.1, i * 0.4]);
  }
  // Small stones / rune shards near the arena edge
  for (let i = 0; i < 10; i++) {
    const a = i * 0.63 + 0.2;
    const r = 12.2 + (i % 2) * 1.4;
    const s = 0.22 + (i % 3) * 0.1;
    mesh(group, i % 2 ? GEO.octa : GEO.ico0, i % 2 ? standard(shade(theme.pillar, 0.9), { rough: 0.85 }) : basic(theme.glow, 0.55), [Math.cos(a) * r, s * 0.7, Math.sin(a) * r], [s, s * (i % 2 ? 1.5 : 0.9), s], [i, i * 0.5, 0], false);
  }

  // ——— Floating motes (embers / fireflies / wisps) ———
  const moteCount = 96;
  const motePos = new Float32Array(moteCount * 3);
  const moteData: ArenaEnv['moteData'] = [];
  const moteColor = key === 'forest' ? theme.accent : theme.glow;
  for (let i = 0; i < moteCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 2 + Math.random() * 12;
    const y = 0.4 + Math.random() * 6;
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = y;
    motePos[i * 3 + 2] = Math.sin(a) * r;
    moteData.push({ speed: 0.2 + Math.random() * 0.5, phase: Math.random() * 10, baseY: y, swirl: 0.15 + Math.random() * 0.35 });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: new THREE.Color(moteColor),
    size: key === 'forest' ? 0.2 : 0.16,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);
  disposables.push(moteGeo, moteMat);

  disposables.push(groundGeo, outerMat, plinthMat, platformMat, tileA, tileB, tileC, spokeMat, glyphMat, stone, dark, trim, sun.shadow.map ?? { dispose: () => {} });

  return {
    group,
    theme,
    key,
    accents,
    flames,
    motes,
    moteData,
    dispose: () => {
      for (const d of disposables) d.dispose();
      scene.remove(group);
    },
  };
}

export function updateArenaEnvironment(env: ArenaEnv, dt: number, time: number): void {
  // Flames flicker
  env.flames.forEach((f, i) => {
    const baseY = (f.userData.baseY as number) ?? 0;
    const ph = (f.userData.phase as number) ?? i;
    f.scale.y = Math.max(0.2, f.scale.y);
    f.position.y = baseY + Math.sin(time * 9 + ph) * 0.05;
    f.rotation.y = Math.sin(time * 5 + ph) * 0.25;
    void dt;
  });
  // Accents bob / spin
  for (const a of env.accents) {
    const spin = a.userData.spin as number | undefined;
    if (spin) a.rotation.z += spin * dt;
    if (typeof a.userData.baseY === 'number') {
      a.position.y = (a.userData.baseY as number) + Math.sin(time * 1.6 + ((a.userData.phase as number) ?? 0)) * 0.22;
      a.rotation.y += dt * 0.7;
    }
  }
  // Motes drift
  const pos = env.motes.geometry.getAttribute('position') as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;
  for (let i = 0; i < env.moteData.length; i++) {
    const d = env.moteData[i];
    let y = arr[i * 3 + 1] + d.speed * dt * (env.key === 'forest' ? 0.25 : 0.9);
    if (y > d.baseY + 3.2) y = Math.max(0.2, d.baseY - 2.2);
    arr[i * 3 + 1] = y;
    const a = time * 0.25 * d.swirl + d.phase;
    const rad = Math.hypot(arr[i * 3], arr[i * 3 + 2]);
    const ang = Math.atan2(arr[i * 3 + 2], arr[i * 3]) + Math.sin(a) * dt * 0.25;
    arr[i * 3] = Math.cos(ang) * rad;
    arr[i * 3 + 2] = Math.sin(ang) * rad;
  }
  pos.needsUpdate = true;
}
