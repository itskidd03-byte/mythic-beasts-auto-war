import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createUnitModel } from '../three/models';
import { UNIT_MAP, RACE_INFO } from '../game/units';

/**
 * Lightweight 3D turntable for the codex. Renders one or more UnitDefs side by side
 * in a single WebGL context using the same procedural models as battle.
 */
export function ModelStage({ ids, className, activeIndex }: { ids: string[]; className?: string; activeIndex?: number }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const key = ids.join('|');

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const defs = ids.map((id) => UNIT_MAP[id]).filter(Boolean);
    if (!defs.length) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      host.classList.add('model-stage-failed');
      host.dataset.fallback = defs.map((d) => d.name).join(' · ');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = 'model-stage-canvas';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
    const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x201a30, 1.15);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff2dc, 2.2);
    keyLight.position.set(3.5, 7, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x86a8ff, 1.5);
    rimLight.position.set(-4.5, 3.5, -4);
    scene.add(rimLight);
    const fillLight = new THREE.DirectionalLight(0xffb070, 0.7);
    fillLight.position.set(1.5, 1.5, 6);
    scene.add(fillLight);

    const n = defs.length;
    const spacing = n >= 3 ? 2.05 : 2.3;
    const turntable = new THREE.Group();
    scene.add(turntable);

    const models: { group: THREE.Group; rig: ReturnType<typeof createUnitModel>['rig']; bob: number; bodyY: number }[] = [];
    let maxTop = 2.2;
    defs.forEach((def, i) => {
      const model = createUnitModel(def, 1);
      const holder = new THREE.Group();
      holder.position.x = (i - (n - 1) / 2) * spacing;
      holder.add(model.group);
      turntable.add(holder);
      models.push({ group: model.group, rig: model.rig, bob: i * 1.3, bodyY: model.rig.body.position.y });
      maxTop = Math.max(maxTop, model.topY);

      // Pedestal ring tinted with the creature's race colour.
      const ringColor = RACE_INFO[def.race].color;
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(i === activeIndex ? 0.98 : 0.84, 40),
        new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: i === activeIndex ? 0.22 : 0.12, depthWrite: false }),
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(holder.position.x, 0.02, 0);
      turntable.add(disc);
      const rim = new THREE.Mesh(
        new THREE.RingGeometry(i === activeIndex ? 0.95 : 0.81, i === activeIndex ? 1.03 : 0.87, 40),
        new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: i === activeIndex ? 0.8 : 0.4, side: THREE.DoubleSide, depthWrite: false }),
      );
      rim.rotation.x = -Math.PI / 2;
      rim.position.set(holder.position.x, 0.03, 0);
      turntable.add(rim);
    });

    const targetY = Math.min(1.9, maxTop * 0.46);
    const fit = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const halfW = ((n - 1) / 2) * spacing + 1.12;
      const tan = Math.tan((camera.fov * Math.PI) / 360);
      const distH = halfW / (tan * camera.aspect) + 0.4;
      const distV = (maxTop * 0.62 + 0.32) / tan + 0.3;
      const dist = Math.max(distH, distV, 5.1);
      camera.position.set(0, targetY + dist * 0.15, dist);
      camera.lookAt(0, targetY, 0);
      camera.updateProjectionMatrix();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(host);

    // Drag to rotate.
    const clock = new THREE.Clock();
    let dragging = false;
    let lastX = 0;
    let dragRot = 0;
    let autoRot = 0;
    let lastInteract = -999;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      host.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      dragRot += (e.clientX - lastX) * 0.01;
      lastX = e.clientX;
      lastInteract = clock.getElapsedTime();
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      try { host.releasePointerCapture?.(e.pointerId); } catch { /* noop */ }
    };
    host.addEventListener('pointerdown', onDown);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerup', onUp);
    host.addEventListener('pointercancel', onUp);

    let raf = 0;
    let alive = true;
    const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const tick = () => {
      if (!alive) return;
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      if (!dragging && !reduceMotion && t - lastInteract > 2.2) autoRot += 0.0022;
      turntable.rotation.y = dragRot + autoRot;
      models.forEach((m, i) => {
        // Gentle idle: body bob + a small sway so each form reads as alive.
        if (m.rig.body) m.rig.body.position.y = m.bodyY + Math.sin(t * 1.9 + m.bob) * 0.035;
        if (m.rig.head) m.rig.head.rotation.z = Math.sin(t * 1.1 + m.bob) * 0.035;
        if (m.rig.wingsL && m.rig.wingsR) {
          const flap = Math.sin(t * 2.2 + m.bob) * 0.12;
          m.rig.wingsL.rotation.z = flap;
          m.rig.wingsR.rotation.z = flap;
        }
        if (m.rig.tail) m.rig.tail.rotation.y = Math.sin(t * 2.1 + i) * 0.22;
      });
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointercancel', onUp);
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, activeIndex]);

  return (
    <div ref={hostRef} className={`model-stage ${className ?? ''}`} role="img" aria-label="3D creature preview — drag to rotate">
      <span className="model-stage-hint">Drag to rotate</span>
    </div>
  );
}
