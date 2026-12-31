import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft, CircleCheck, CircleX, Clock, Coins, Crown, FastForward, Flame, FlaskConical, Info, Pause, Play, RefreshCw, Shield, Skull, Sparkles, Swords, Trophy, Zap,
} from 'lucide-react';
import { useGame } from '../state/store';
import { BattleEngine } from '../game/engine';
import type { BattleEvent } from '../game/types';
import { BattleScene } from '../three/BattleScene';
import { ARTIFACT_MAP } from '../game/artifacts';
import { RARITY_COLOR } from '../game/units';
import { sfx } from '../lib/sfx';
import { cx, Gold, Stars } from '../components/ui';

const STATUS_LABEL: Record<string, string> = {
  burn: 'BURN', poison: 'POISON', slow: 'SLOWED', stun: 'STUNNED', curse: 'CURSED', taunt: 'TAUNTED', phase: 'PHASED',
};

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

interface LabelEls {
  el: HTMLDivElement;
  hp: HTMLElement;
  shield: HTMLElement;
}

export function BattleScreen() {
  const battle = useGame((s) => s.battle);
  const result = useGame((s) => s.battleResult);
  const openChest = useGame((s) => s.openChest);
  const continueAfterBattle = useGame((s) => s.continueAfterBattle);
  const retryArenaReport = useGame((s) => s.retryArenaReport);

  const stageRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const floatsRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<BattleEngine | null>(null);
  const sceneRef = useRef<BattleScene | null>(null);
  const speedRef = useRef(1);
  const pausedRef = useRef(false);
  const endedRef = useRef(false);
  const aliveRef = useRef(true);

  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [confirmRetreat, setConfirmRetreat] = useState(false);
  const [banner, setBanner] = useState<{ name: string; text: string; index: number } | null>(null);
  const [sceneError, setSceneError] = useState<string | null>(null);
  const bannerTimer = useRef<number | null>(null);

  const applySpeed = (v: number) => {
    speedRef.current = v;
    setSpeed(v);
    sfx('click');
  };
  const togglePause = () => {
    if (endedRef.current) return;
    const next = !pausedRef.current;
    pausedRef.current = next;
    setPaused(next);
    sfx('click');
  };

  useEffect(() => {
    const config = battle;
    const container = stageRef.current;
    const labelsLayer = labelsRef.current;
    const floatsLayer = floatsRef.current;
    const logLayer = logRef.current;
    if (!config || !container || !labelsLayer || !floatsLayer || !logLayer) return;

    aliveRef.current = true;
    endedRef.current = false;
    pausedRef.current = false;
    speedRef.current = 1;
    setPaused(false);
    setSpeed(1);
    setConfirmRetreat(false);
    setBanner(null);
    setSceneError(null);
    labelsLayer.innerHTML = '';
    floatsLayer.innerHTML = '';
    logLayer.innerHTML = '';

    let engine: BattleEngine;
    try {
      engine = new BattleEngine(config);
    } catch (err) {
      console.error(err);
      setSceneError('The battle could not be started.');
      return;
    }
    engineRef.current = engine;

    let scene: BattleScene;
    try {
      const st = useGame.getState();
      scene = new BattleScene(container, {
        themeId: config.themeId ?? st.cosmetics.activeTheme,
        quality: st.settings.quality,
        cameraShake: st.settings.cameraShake,
        interactive: true,
      });
      scene.setEngine(engine);
    } catch (err) {
      console.error('3D battle scene failed to start', err);
      setSceneError('3D graphics are unavailable on this device. The battle was cancelled.');
      return;
    }
    sceneRef.current = scene;

    const labelMap = new Map<string, LabelEls>();
    let lastHitSfx = 0;
    let lastDeathSfx = 0;
    let lastAbilitySfx = 0;
    let lastHealSfx = 0;

    const addFloat = (x: number, y: number, z: number, text: string, kind: string) => {
      const p = scene.project(x, y, z);
      if (!p.visible) return;
      const el = document.createElement('div');
      el.className = `float-text ft-${kind}`;
      el.textContent = text;
      el.style.left = `${p.x}px`;
      el.style.top = `${p.y}px`;
      el.style.setProperty('--fx', `${(Math.random() * 44 - 22).toFixed(0)}px`);
      floatsLayer.appendChild(el);
      const clean = () => el.remove();
      el.addEventListener('animationend', clean);
      window.setTimeout(clean, 1500);
    };

    const addLog = (text: string, tone: string) => {
      const row = document.createElement('div');
      row.className = `battle-log-line tone-${tone}`;
      row.textContent = text;
      logLayer.prepend(row);
      while (logLayer.children.length > 3) logLayer.removeChild(logLayer.lastChild as ChildNode);
      Array.from(logLayer.children).forEach((c, i) => {
        (c as HTMLElement).style.opacity = i === 0 ? '1' : i === 1 ? '0.72' : '0.42';
      });
    };

    const processEvent = (ev: BattleEvent): void => {
      const now = performance.now();
      scene.handleEvent(ev);
      switch (ev.type) {
        case 'hit': {
          const f = scene.floatPointFor(ev.targetId, ev.x, ev.z);
          if (ev.dodged) {
            addFloat(f.x, f.y, f.z, 'DODGE', 'dodge');
          } else if (ev.absorbed > 0 && ev.amount <= 0) {
            addFloat(f.x, f.y, f.z, `BLOCK ${Math.round(ev.absorbed)}`, 'shield');
          } else if (ev.amount > 0) {
            if (ev.crit) addFloat(f.x, f.y + 0.25, f.z, `${Math.round(ev.amount)}!`, 'crit');
            else addFloat(f.x, f.y, f.z, `${Math.round(ev.amount)}`, ev.dot === 'burn' ? 'dot' : ev.dot === 'poison' ? 'poison' : 'hit');
            if (now - lastHitSfx > 65) {
              lastHitSfx = now;
              sfx(ev.crit ? 'crit' : 'hit', Math.min(5, Math.round(Math.max(ev.amount, ev.absorbed) / 25)));
            }
          }
          break;
        }
        case 'heal': {
          const f = scene.floatPointFor(ev.targetId, ev.x, ev.z);
          addFloat(f.x, f.y + 0.2, f.z, `+${Math.round(ev.amount)}`, 'heal');
          if (now - lastHealSfx > 160) {
            lastHealSfx = now;
            sfx('heal');
          }
          break;
        }
        case 'shield': {
          const f = scene.floatPointFor(ev.targetId, 0, 0);
          addFloat(f.x, f.y + 0.2, f.z, `+${Math.round(ev.amount)} SHIELD`, 'shield');
          break;
        }
        case 'status': {
          const f = scene.floatPointFor(ev.targetId, 0, 0);
          addFloat(f.x, f.y + 0.35, f.z, STATUS_LABEL[ev.status] ?? ev.status.toUpperCase(), 'status');
          break;
        }
        case 'revive': {
          const f = scene.floatPointFor(ev.unitId, ev.x, ev.z);
          addFloat(f.x, f.y + 0.5, f.z, 'REVIVED', 'revive');
          break;
        }
        case 'summon': {
          const f = scene.floatPointFor(ev.unitId, ev.x, ev.z);
          addFloat(f.x, f.y + 0.4, f.z, 'SUMMONED', 'status');
          break;
        }
        case 'ability': {
          if (now - lastAbilitySfx > 110) {
            lastAbilitySfx = now;
            sfx('ability');
          }
          break;
        }
        case 'death': {
          if (now - lastDeathSfx > 110) {
            lastDeathSfx = now;
            sfx('death');
          }
          break;
        }
        case 'bossPhase': {
          setBanner({ name: ev.name, text: ev.text, index: ev.index });
          sfx('boss');
          if (bannerTimer.current) window.clearTimeout(bannerTimer.current);
          bannerTimer.current = window.setTimeout(() => setBanner(null), 3600);
          break;
        }
        case 'log': {
          addLog(ev.text, ev.tone ?? 'info');
          break;
        }
        default:
          break;
      }
    };

    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      if (!aliveRef.current) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!pausedRef.current && !endedRef.current) {
        engine.advance(dt * speedRef.current);
        const events = engine.drainEvents();
        for (const ev of events) processEvent(ev);
        if (engine.ended && !endedRef.current) {
          endedRef.current = true;
          const outcome = engine.outcome();
          sfx(outcome.winner === 0 ? 'victory' : 'defeat');
          window.setTimeout(() => {
            if (aliveRef.current) useGame.getState().settleBattle(outcome);
          }, config.mode === 'replay' ? 700 : 950);
        }
      }
      scene.update(pausedRef.current ? dt * 0.35 : dt);

      // Nameplates & health bars
      for (const u of engine.units) {
        let l = labelMap.get(u.id);
        if (!l) {
          const el = document.createElement('div');
          el.className = `unit-label ${u.side === 1 ? 'enemy' : 'ally'}${u.isBoss ? ' boss' : ''}`;
          el.innerHTML = `<span class="ul-name">${esc(u.name)}${u.isBoss ? ' <em>BOSS</em>' : ''}</span><span class="ul-stars">${u.star > 1 ? '★'.repeat(u.star) : ''}</span><span class="ul-bar"><i class="ul-shield"></i><i class="ul-hp"></i></span>`;
          labelsLayer.appendChild(el);
          l = { el, hp: el.querySelector('.ul-hp') as HTMLElement, shield: el.querySelector('.ul-shield') as HTMLElement };
          labelMap.set(u.id, l);
        }
        const anchor = scene.anchorFor(u.id);
        if (!anchor || !anchor.visible) {
          l.el.style.display = 'none';
          continue;
        }
        const p = scene.project(anchor.x, anchor.y, anchor.z);
        if (!p.visible || p.x < -60 || p.x > scene.renderer.domElement.clientWidth + 60 || p.y < -30) {
          l.el.style.display = 'none';
          continue;
        }
        l.el.style.display = 'flex';
        l.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        const maxHp = Math.max(1, u.maxHp);
        l.hp.style.width = `${Math.max(0, Math.min(100, (u.hp / maxHp) * 100)).toFixed(1)}%`;
        l.shield.style.width = `${Math.max(0, Math.min(100, (u.shield / maxHp) * 100)).toFixed(1)}%`;
        l.el.classList.toggle('low', u.hp / maxHp < 0.3);
      }

      scene.render();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      aliveRef.current = false;
      cancelAnimationFrame(raf);
      if (bannerTimer.current) window.clearTimeout(bannerTimer.current);
      scene.dispose();
      sceneRef.current = null;
      engineRef.current = null;
      labelsLayer.innerHTML = '';
      floatsLayer.innerHTML = '';
    };
  }, [battle]);

  const retreat = () => {
    const engine = engineRef.current;
    if (!engine) return;
    setConfirmRetreat(false);
    if (!battle) return;
    if (battle.mode === 'replay' || battle.mode === 'preview') {
      continueAfterBattle();
      return;
    }
    pausedRef.current = true;
    endedRef.current = true;
    useGame.getState().settleBattle({ winner: 1, reason: 'wipe', duration: Math.round(engine.time * 10) / 10, playerHpPct: 0, enemyHpPct: 80 });
  };

  if (!battle) {
    return (
      <div className="battle-fallback">
        <Skull size={38} />
        <h2 className="display">No battle in progress</h2>
        <button className="btn btn-primary" onClick={() => useGame.getState().go('campaign')}>Back to Campaign</button>
      </div>
    );
  }

  const isReplay = battle.mode === 'replay';
  const rating = result?.rating;
  const saving = rating?.status === 'saving';
  const delta = rating ? (rating.after - rating.before) : 0;
  const win = result?.outcome.winner === 0;
  const chest = result?.chest;
  const chestArt = chest?.artifactId ? ARTIFACT_MAP[chest.artifactId] : undefined;
  const playerUnits = battle.player.units.length;
  const enemyUnits = battle.enemy.units.length;

  return (
    <div className="battle-root">
      <div className="battle-stage" ref={stageRef} />

      {sceneError && (
        <div className="battle-error">
          <Skull size={30} />
          <p>{sceneError}</p>
          <button className="btn btn-primary" onClick={() => useGame.getState().continueAfterBattle()}>Leave</button>
        </div>
      )}

      <div className="battle-labels" ref={labelsRef} />
      <div className="battle-floats" ref={floatsRef} />

      <header className="battle-hud">
        <div className="hud-left">
          <button className="icon-btn hud-back" onClick={() => setConfirmRetreat(true)} aria-label="Retreat from battle" title={isReplay ? 'Exit replay' : 'Retreat'}>
            <ChevronLeft size={20} />
          </button>
          <div className="hud-title">
            <div className="hud-title-row">
              <span className={`mode-chip mode-${battle.mode}`}>
                {battle.mode === 'campaign' ? 'Campaign' : battle.mode === 'endless' ? 'Endless Rift' : battle.mode === 'arena' ? 'Ranked Arena' : 'Replay'}
              </span>
              {battle.context?.enemyPower ? <span className="hud-power"><Swords size={12} /> Enemy power {battle.context.enemyPower}</span> : null}
            </div>
            <div className="hud-name display">{battle.title}</div>
            {battle.subtitle && <div className="hud-sub">{battle.subtitle}</div>}
          </div>
        </div>
        <div className="hud-center">
          <div className="matchup">
            <span className="matchup-side ally"><span className="matchup-name">{battle.player.name}</span><span className="matchup-count">{playerUnits} units</span></span>
            <span className="vs display">VS</span>
            <span className="matchup-side enemy"><span className="matchup-name">{battle.enemy.name}</span><span className="matchup-count">{enemyUnits} units</span></span>
          </div>
        </div>
        <div className="hud-right">
          <div className="speed-group" role="group" aria-label="Battle speed">
            {[1, 2, 4].map((v) => (
              <button key={v} className={cx('speed-btn', speed === v && 'active')} onClick={() => applySpeed(v)}>
                {v === 4 ? <FastForward size={15} /> : null}{v}x
              </button>
            ))}
          </div>
          <button className="icon-btn hud-pause" onClick={togglePause} aria-label={paused ? 'Resume battle' : 'Pause battle'} disabled={!!result}>
            {paused ? <Play size={18} /> : <Pause size={18} />}
          </button>
          <button className="btn btn-ghost btn-sm hud-retreat" onClick={() => setConfirmRetreat(true)}>
            {isReplay ? 'Exit' : 'Retreat'}
          </button>
        </div>
      </header>

      {paused && !result && (
        <div className="pause-veil">
          <div className="pause-badge display"><Pause size={26} /> Paused</div>
          <p>The battle is frozen. Drag to orbit, scroll or pinch to zoom.</p>
        </div>
      )}

      {banner && (
        <div className="boss-banner" key={banner.index}>
          <div className="boss-banner-kicker"><Crown size={16} /> Phase {banner.index + 1}</div>
          <div className="boss-banner-name display">{banner.name}</div>
          <div className="boss-banner-text">{banner.text}</div>
        </div>
      )}

      <div className="battle-bottom">
        <div className="battle-hint"><Info size={13} /> Drag to orbit · scroll or pinch to zoom</div>
        <div className="battle-log" ref={logRef} />
      </div>

      {confirmRetreat && !result && (
        <div className="modal-backdrop">
          <div className="modal modal-sm">
            <div className="modal-head"><div className="modal-title display">{isReplay ? 'Exit replay?' : 'Retreat from battle?'}</div></div>
            <div className="modal-body">
              <p className="muted">{isReplay ? 'Return to the arena ladder. No rewards change hands in a replay.' : battle.mode === 'arena' ? 'Retreating counts as a ranked defeat and will be reported to the arena.' : 'Retreating counts as a defeat and costs a heart in your current run.'}</p>
            </div>
            <div className="modal-foot">
              <button className="btn btn-ghost" onClick={() => setConfirmRetreat(false)}>Keep fighting</button>
              <button className="btn btn-danger" onClick={retreat}>{isReplay ? 'Exit replay' : 'Retreat'}</button>
            </div>
          </div>
        </div>
      )}

      {result && (
        <div className={cx('result-overlay', win ? 'is-win' : 'is-loss')}>
          <div className="result-card">
            <div className="result-burst">{win ? <Trophy size={40} /> : <Skull size={40} />}</div>
            <div className="result-kicker">{result.mode === 'arena' || result.mode === 'replay' ? 'Ranked Arena' : result.mode === 'endless' ? 'Endless Rift' : 'Campaign'}</div>
            <h2 className="result-title display">{result.title}</h2>
            <div className="result-sub">{battle.title} · {battle.subtitle ?? ''}</div>

            <div className="result-stats">
              <div><Clock size={15} /><b>{result.outcome.duration.toFixed(1)}s</b><span>Duration</span></div>
              <div><Shield size={15} /><b>{Math.round(result.outcome.playerHpPct)}%</b><span>Your HP left</span></div>
              <div><Swords size={15} /><b>{Math.round(result.outcome.enemyHpPct)}%</b><span>Enemy HP left</span></div>
            </div>

            {!isReplay && (
              <div className="result-rewards">
                <div className="reward"><Coins size={18} /><b>+{result.rewards.gold}</b><span>Gold</span></div>
                <div className="reward"><Sparkles size={18} /><b>+{result.rewards.xp}</b><span>Account XP</span></div>
                {typeof result.rewards.motes === 'number' && <div className="reward motes"><FlaskConical size={18} /><b>+{result.rewards.motes}</b><span>Motes</span></div>}
              </div>
            )}

            {chest && (
              <div className={cx('chest-box', chest.opened && 'opened')}>
                {!chest.opened ? (
                  <button className="chest-btn" onClick={() => { openChest(); sfx('chest'); }}>
                    <span className="chest-icon"><Sparkles size={22} /></span>
                    <span><b>Victory Chest</b><small>Tap to open</small></span>
                  </button>
                ) : (
                  <div className="chest-open">
                    <span className="chest-icon open"><Crown size={20} /></span>
                    <div>
                      <b>Chest opened</b>
                      <small>+{chest.gold} gold · +{chest.xp} XP{chestArt ? ` · ${chestArt.name}` : ''}</small>
                      {chestArt && <div className="chest-art" style={{ color: RARITY_COLOR[chestArt.rarity] }}>{chestArt.name}: {chestArt.desc}</div>}
                    </div>
                  </div>
                )}
              </div>
            )}

            {rating && (
              <div className={cx('rating-box', `rating-${rating.status}`)}>
                {rating.status === 'saving' && (
                  <div className="rating-row"><RefreshCw size={16} className="spin" /><span>Sealing your result with the arena chronicle…</span></div>
                )}
                {rating.status === 'saved' && (
                  <div className="rating-row">
                    <CircleCheck size={16} />
                    <span>Rating</span>
                    <b className={delta >= 0 ? 'pos' : 'neg'}>{delta >= 0 ? '+' : ''}{delta}</b>
                    <span className="rating-now">{rating.before} → {rating.after}</span>
                  </div>
                )}
                {rating.status === 'error' && (
                  <div className="rating-error">
                    <div className="rating-row"><CircleX size={16} /><span>{rating.message ?? 'Could not save the arena result.'}</span></div>
                    <button className="btn btn-gold btn-sm" onClick={() => { retryArenaReport(); sfx('click'); }}><RefreshCw size={14} /> Retry saving</button>
                  </div>
                )}
              </div>
            )}

            {result.lines.length > 0 && (
              <ul className="result-lines">
                {result.lines.filter((l) => !l.startsWith('Sealing the result')).map((line, i) => <li key={i}>{line}</li>)}
              </ul>
            )}

            <button
              className="btn btn-primary btn-lg result-continue"
              disabled={saving}
              onClick={() => { sfx('click'); continueAfterBattle(); }}
            >
              {saving ? 'Saving rank…' : result.nextLabel}
            </button>
            {isReplay && <div className="result-note">Deterministic replay · same seed, same result</div>}
          </div>
        </div>
      )}
    </div>
  );
}
