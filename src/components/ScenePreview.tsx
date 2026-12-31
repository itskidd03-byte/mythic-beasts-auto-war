import { useEffect, useRef } from 'react';
import { BattleScene, type SceneQuality } from '../three/BattleScene';

interface Props {
  lineup: { unitId: string; star: number }[];
  themeId?: string;
  quality?: SceneQuality;
  cameraShake?: boolean;
  interactive?: boolean;
  className?: string;
}

/** Live 3D warband showcase built on the same scene renderer as battles. */
export function ScenePreview({ lineup, themeId, quality = 'auto', cameraShake = false, interactive = true, className = '' }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const key = lineup.map((u) => `${u.unitId}:${u.star}`).join('|');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let scene: BattleScene | null = null;
    let raf = 0;
    try {
      scene = new BattleScene(el, { themeId, quality, cameraShake, interactive });
      scene.showPreview(lineup);
      let last = performance.now();
      const tick = (now: number) => {
        const dt = (now - last) / 1000;
        last = now;
        if (scene) {
          scene.update(dt);
          scene.render();
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    } catch (err) {
      console.error('3D preview failed to start', err);
      el.innerHTML = '<div class="scene-fallback">3D preview is unavailable on this device.</div>';
    }
    return () => {
      cancelAnimationFrame(raf);
      scene?.dispose();
      scene = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, themeId, quality, interactive]);

  return <div ref={ref} className={`scene-preview ${className}`} aria-label="3D warband preview" />;
}
