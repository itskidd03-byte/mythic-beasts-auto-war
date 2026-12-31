import { useEffect, useMemo, useState } from 'react';
import {
  Check, ChevronLeft, ChevronRight, Clock, Coins, Crown, Flame, FlaskConical, Heart, Info, Lock, Map, Play, RefreshCw, RotateCcw, Shield, ShoppingBag, Skull, Sparkles, Swords, Trash2, Zap,
} from 'lucide-react';
import { useGame } from '../state/store';
import { ENEMY_MODIFIERS, REALMS, REALM_MAP, campaignRewards, endlessModifier, endlessRewards, generateCampaignBlueprint, generateEndlessBlueprint, isRealmUnlocked } from '../game/campaign';
import { getRerollCost, getTeamSize, levelInfo } from '../game/progression';
import { ARTIFACT_MAP } from '../game/artifacts';
import { hashString } from '../game/rng';
import { activeInstances, countCopies, rollShop, warbandPower } from '../game/team';
import { RACE_INFO, RARITY_COLOR, RARITY_LABEL, ROLE_LABEL, STAGE_LABEL, UNIT_MAP } from '../game/units';
import { ArtIcon, Bar, Gold, Modal, PageHead, Panel, RaceCrest, RaceIcon, RealmArt, RarityTag, Stars, UnitEmblem, cx } from '../components/ui';
import { sfx } from '../lib/sfx';

function Hearts({ hearts, max }: { hearts: number; max: number }) {
  return (
    <span className="hearts-row" aria-label={`${hearts} of ${max} hearts`}>
      {Array.from({ length: max }).map((_, i) => (
        <Heart key={i} size={17} className={i < hearts ? 'heart-on' : 'heart-off'} fill={i < hearts ? 'currentColor' : 'none'} />
      ))}
    </span>
  );
}

function OwnedWarband({ compact = false }: { compact?: boolean }) {
  const s = useGame();
  const teamSize = getTeamSize(s.upgrades);
  const team = s.team.slice(0, teamSize);
  const reserve = s.reserve.filter(Boolean);
  return (
    <div className={cx('camp-warband', compact && 'compact')}>
      <div className="camp-warband-head">
        <div>
          <div className="kicker">Deployed · {team.filter(Boolean).length}/{teamSize}</div>
          <h3 className="display">{s.name}'s Warband</h3>
        </div>
        <div className="power-pill"><Zap size={14} /> {warbandPower(s.team, teamSize).toLocaleString()}</div>
      </div>
      <div className="camp-slots">
        {team.map((inst, i) => {
          const def = inst ? UNIT_MAP[inst.unitId] : null;
          const row = i < 3 ? 'Front' : 'Back';
          return (
            <div key={i} className={cx('camp-slot', inst && 'filled', i === 0 && 'front-start')}>
              {inst && def ? (
                <>
                  <UnitEmblem def={def} star={inst.star} size="sm" />
                  <div className="camp-slot-info">
                    <b>{def.name}</b>
                    <small>{row}{def.stage ? ` · ${STAGE_LABEL[def.stage]}` : ''} · {ROLE_LABEL[def.role]} · {inst.artifactId ? ARTIFACT_MAP[inst.artifactId]?.name ?? 'Relic' : 'No relic'}</small>
                  </div>
                  <div className="camp-slot-right">
                    {def.evolvesTo && def.evoXpNeed && (inst.evoXp ?? 0) >= def.evoXpNeed && (
                      <button
                        className="btn btn-primary btn-xs evo-camp-btn"
                        disabled={s.motes < (def.evoCost ?? 0)}
                        onClick={() => { sfx('buy'); s.evolveUnit(inst.uid); }}
                        title={s.motes < (def.evoCost ?? 0) ? `Needs ${(def.evoCost ?? 0) - s.motes} more Evolution Motes` : `Evolve ${def.name} into ${UNIT_MAP[def.evolvesTo]?.name}`}
                      >
                        <FlaskConical size={12} /> Evolve
                      </button>
                    )}
                    {def.role === 'tank' && <Shield size={13} />}<Stars star={inst.star} />
                  </div>
                </>
              ) : (
                <span className="camp-slot-empty">{i < 3 ? `Front ${i + 1}` : `Back ${i - 2}`} · empty</span>
              )}
            </div>
          );
        })}
        {teamSize < team.length && s.team.slice(teamSize).some(Boolean) && (
          <div className="camp-slot note"><Info size={14} /><span>Some creatures sit outside the {teamSize} deployment limit. Open the Warband builder to rearrange.</span></div>
        )}
      </div>
      {reserve.length > 0 && (
        <div className="camp-reserve">
          <span className="kicker">Reserve</span>
          <div className="camp-reserve-row">
            {reserve.map((inst) => {
              const def = inst ? UNIT_MAP[inst.unitId] : null;
              return inst && def ? <UnitEmblem key={inst.uid} def={def} star={inst.star} size="sm" /> : null;
            })}
          </div>
        </div>
      )}
      <button className="btn btn-ghost" style={{ width: '100%' }} onClick={() => { sfx('click'); s.go('warband'); }}>
        <Swords size={15} /> Open Warband Builder
      </button>
      {!compact && <p className="fine-print">Formation, selling and relic equipping happen in the Warband builder. Your warband carries over between runs.</p>}
    </div>
  );
}

function ShopPanel({ onBuySfx }: { onBuySfx: (kind: 'ok' | 'fail') => void }) {
  const s = useGame();
  const run = s.campaign.run;
  if (!run) return null;
  const shop = run.shop;
  const lvl = levelInfo(s.xp).level;
  const rerollCost = getRerollCost(s.upgrades);
  const teamSize = getTeamSize(s.upgrades);
  const copies = useMemo(() => {
    const map: Record<string, number> = {};
    for (const inst of [...s.team, ...s.reserve]) {
      if (!inst) continue;
      map[inst.unitId] = (map[inst.unitId] ?? 0) + Math.pow(3, inst.star - 1);
    }
    return map;
  }, [s.team, s.reserve]);
  void countCopies;
  void rollShop;

  return (
    <Panel className="shop-panel">
      <div className="panel-head">
        <div>
          <div className="kicker">Quartermaster</div>
          <h3 className="display">War Camp Shop</h3>
        </div>
        <div className="shop-actions">
          <button className={cx('btn btn-ghost btn-sm', shop.locked && 'locked')} onClick={() => { sfx('click'); s.toggleShopLock(); }} title="Lock offers so they survive the next battle">
            {shop.locked ? <Lock size={14} /> : <RefreshCw size={14} />} {shop.locked ? 'Locked' : 'Lock offers'}
          </button>
          <button className="btn btn-gold btn-sm" disabled={s.gold < rerollCost} onClick={() => { s.rerollShop(); onBuySfx(useGame.getState().gold < useGame.getState().campaign.run!.shop.rerolls ? 'ok' : 'ok'); }}>
            <RotateCcw size={14} /> Reroll · <Gold amount={rerollCost} />
          </button>
        </div>
      </div>
      <div className="shop-section-label"><ShoppingBag size={14} /> Creatures <span>Three identical copies merge into a ★★ upgrade automatically. Team limit {teamSize}.</span></div>
      <div className="shop-grid">
        {shop.unitOffers.map((id, i) => {
          const def = UNIT_MAP[id];
          if (!def) return null;
          const own = copies[id] ?? 0;
          const merges = (own + 1) % 3 === 0 || ((own % 3 === 2) && own > 0);
          const afford = s.gold >= def.cost;
          return (
            <div key={`${id}-${i}-${shop.rerolls}`} className={cx('shop-card', !afford && 'cant-afford')} style={{ ['--rc' as string]: RACE_INFO[def.race].color }}>
              <UnitEmblem def={def} size="md" />
              <div className="shop-card-info">
                <div className="shop-card-title"><b>{def.name}</b><RarityTag rarity={def.rarity} /></div>
                <div className="shop-card-sub"><RaceCrest race={def.race} size="sm" /> {RACE_INFO[def.race].singular} · {ROLE_LABEL[def.role]} · {STAGE_LABEL[def.stage ?? 1]} {own > 0 ? `· owned ${own}` : ''}</div>
                <p className="shop-card-blurb">{def.abilities[0]?.name}: {def.abilities[0]?.desc}</p>
              </div>
              <button
                className={cx('btn btn-buy', afford ? 'btn-gold' : 'btn-ghost')}
                disabled={!afford}
                onClick={() => { s.buyUnit(i); onBuySfx('ok'); }}
                title={afford ? `Buy ${def.name}` : `Need ${def.cost - s.gold} more gold`}
              >
                <Gold amount={def.cost} />
                {merges && <span className="merge-tag">Merge!</span>}
              </button>
            </div>
          );
        })}
      </div>
      <div className="shop-section-label"><Sparkles size={14} /> Relics <span>Permanent for this account. Equip them on creatures in the Warband builder.</span></div>
      <div className="relic-offers">
        {shop.relicOffers.map((id, i) => {
          const art = ARTIFACT_MAP[id];
          if (!art) return null;
          const afford = s.gold >= art.cost;
          const owned = s.artifacts[id] ?? 0;
          return (
            <div key={`${id}-${i}-${shop.rerolls}`} className={cx('relic-card', !afford && 'cant-afford')}>
              <ArtIcon artifact={art} size={22} />
              <div className="relic-info">
                <div className="shop-card-title"><b>{art.name}</b><RarityTag rarity={art.rarity} /></div>
                <p>{art.desc}</p>
                {owned > 0 && <small className="owned-tag">In satchel ×{owned}</small>}
              </div>
              <button className={cx('btn btn-sm', afford ? 'btn-gold' : 'btn-ghost')} disabled={!afford} onClick={() => { s.buyShopRelic(i); onBuySfx('ok'); }}>
                <Gold amount={art.cost} />
              </button>
            </div>
          );
        })}
        {shop.relicOffers.length === 0 && <div className="empty-note">No relics on offer this roll.</div>}
      </div>
      <p className="fine-print">Reroll cost {rerollCost} gold · {shop.rerolls} rerolls this run · Unlocked creature pool from level {lvl}.</p>
    </Panel>
  );
}

function EnemyPreview({ units, name, subtitle, power }: { units: { unitId: string; star: number; slot: number }[]; name: string; subtitle?: string; power?: number }) {
  return (
    <div className="enemy-preview">
      <div className="enemy-preview-head">
        <div>
          <div className="kicker">Enemy warband</div>
          <b className="display">{name}</b>
          {subtitle && <span className="enemy-sub">{subtitle}</span>}
        </div>
        {power ? <div className="power-pill enemy"><Swords size={13} /> {power}</div> : null}
      </div>
      <div className="enemy-units">
        {[...units].sort((a, b) => a.slot - b.slot).map((u, i) => {
          const def = UNIT_MAP[u.unitId];
          if (!def) return null;
          return (
            <div key={`${u.unitId}-${i}`} className={cx('enemy-unit', def.boss && 'is-boss')}>
              <UnitEmblem def={def} star={u.star} size="md" />
              <b>{def.name}</b>
              <small>{def.boss ? 'Boss' : RACE_INFO[def.race].singular} · {def.role}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ModifierRow({ label, name, desc }: { label: string; name: string; desc: string }) {
  return (
    <div className="modifier-row">
      <span className="modifier-tag">{label}</span>
      <div><b>{name}</b><p>{desc}</p></div>
    </div>
  );
}

function WarCamp() {
  const s = useGame();
  const run = s.campaign.run!;
  const isEndless = run.mode === 'endless';
  const realm = !isEndless && run.kingdomId ? REALM_MAP[run.kingdomId] : undefined;
  const stageIdx = run.stage;
  const teamSize = getTeamSize(s.upgrades);
  const level = levelInfo(s.xp).level;

  const info = useMemo(() => {
    if (isEndless) {
      const wave = run.stage;
      const bp = generateEndlessBlueprint(wave, hashString(`${run.seed}:wave:${wave}`));
      const mod = endlessModifier(wave);
      return { bp, mod, rewards: endlessRewards(wave, bp.team.some((t) => UNIT_MAP[t.unitId]?.boss)), title: `Wave ${wave}`, name: bp.name, desc: bp.subtitle, kind: bp.kind };
    }
    if (!realm) return null;
    const stage = realm.stages.find((st) => st.stage === stageIdx) ?? realm.stages[0];
    const bp = generateCampaignBlueprint(realm, stage, run.seed + stage.stage * 97);
    const mod = stage.modifierId ? ENEMY_MODIFIERS[stage.modifierId] : undefined;
    return { bp, mod, rewards: campaignRewards(realm, stage), title: `${stage.name}`, name: bp.name, desc: stage.desc, kind: stage.kind, stage };
  }, [isEndless, realm, run.seed, run.stage, stageIdx]);

  if (!info) return null;
  const boss = info.bp.team.some((t) => UNIT_MAP[t.unitId]?.boss);
  const battleLabel = isEndless ? `Fight Wave ${run.stage}` : stageIdx === 4 || info.kind === 'boss' ? 'Challenge the Boss' : `Fight Stage ${run.stage}`;

  return (
    <div className="camp-view">
      <div className={cx('camp-banner', isEndless && 'rift-banner')} style={realm ? { ['--ra' as string]: realm.accent, ['--ra2' as string]: realm.accent2 } : undefined}>
        {realm ? <div className="camp-banner-art"><RealmArt realm={realm} /></div> : <div className="camp-banner-rift" />}
        <div className="camp-banner-overlay">
          <div className="camp-banner-top">
            <span className="camp-banner-kicker">
              {realm ? <><Map size={13} /> {realm.subtitle}</> : <><Flame size={13} /> Endless Rift · {info.mod?.name ?? 'Rift modifier'}</>}
            </span>
            <span className={cx('stage-kind-pill', info.kind)}>{info.kind === 'boss' ? <><Crown size={13} /> Boss</> : info.kind === 'elite' ? <><Swords size={13} /> Elite</> : info.kind === 'endless' ? <><Flame size={13} /> Endless</> : <><Shield size={13} /> Skirmish</>}</span>
          </div>
          <h2 className="display camp-banner-title">{realm ? realm.name : 'Endless Rift'}</h2>
          <div className="camp-banner-progress">
            {isEndless ? (
              <span>Wave <b>{run.stage}</b> · best {s.campaign.bestEndless}</span>
            ) : (
              <span>Stage <b>{stageIdx}</b> of 4 · {info.title}</span>
            )}
            <Hearts hearts={run.hearts} max={run.maxHearts} />
          </div>
        </div>
      </div>

      <div className="camp-grid">
        <div className="camp-main">
          <Panel className="next-battle">
            <div className="next-battle-head">
              <div>
                <div className="kicker">{isEndless ? 'Next wave' : `Stage ${stageIdx} · ${info.kind}`}</div>
                <h2 className="display">{info.title}</h2>
                <p className="next-desc">{info.desc}</p>
              </div>
              <div className="next-rewards">
                <span className="reward-chip"><Coins size={14} /> ~{Math.round(info.rewards.gold * (1 + 0.1 * (s.upgrades.warchest ?? 0)))} gold</span>
                <span className="reward-chip"><Sparkles size={14} /> ~{Math.round(info.rewards.xp * (1 + 0.15 * (s.upgrades.insight ?? 0)))} XP</span>
                <span className="reward-chip"><Crown size={14} /> {Math.round(info.rewards.chestChance * 100)}% chest</span>
              </div>
            </div>
            {info.mod && <ModifierRow label={boss ? 'Boss modifier' : 'Elite modifier'} name={info.mod.name} desc={info.mod.desc} />}
            <EnemyPreview units={info.bp.team} name={isEndless ? `${info.name}` : boss ? `${info.name}` : info.mod ? `${info.name} · ${info.mod.name}` : info.name} power={info.bp.power} />
            {boss && <p className="boss-warning"><Crown size={14} /> This is a boss encounter. Bosses fight in multiple phases and grow deadlier as their health falls.</p>}
            <div className="next-actions">
              <button className="btn btn-primary btn-lg" onClick={() => { sfx('click'); if (isEndless) s.startEndlessBattle(); else s.startCampaignBattle(); }}>
                <Play size={18} fill="currentColor" /> {battleLabel}
              </button>
              <span className="next-hint"><Info size={13} /> The shop updates after the battle unless you lock it.</span>
            </div>
          </Panel>

          <ShopPanel onBuySfx={(k) => sfx(k === 'ok' ? 'buy' : 'error')} />
        </div>
        <aside className="camp-side">
          <Panel><OwnedWarband /></Panel>
          <Panel className="camp-tips">
            <div className="kicker">Field notes</div>
            <ul>
              <li><b>Formation matters.</b> Front row takes the first hits. Put tanks in front, ranged and healers in back.</li>
              <li><b>Three of a kind merge.</b> Buy the same creature three times to forge a ★★ version, then three ★★ for ★★★.</li>
              <li><b>Synergies stack.</b> Two and four creatures of one race unlock race bonuses for that race.</li>
              <li><b>Losing costs a heart.</b> At zero hearts the run ends, but your warband, gold and relics stay with you.</li>
            </ul>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

export function CampaignScreen() {
  const s = useGame();
  const [showMap, setShowMap] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const run = s.campaign.run;
  const teamSize = getTeamSize(s.upgrades);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [run?.mode, run?.startedAt, run?.kingdomId, showMap]);

  const startRealm = (realmId: string) => {
    if (run) {
      s.pushToast('You already have an active run. Continue it or abandon it first.', 'info');
      return;
    }
    sfx('click');
    s.startRun('campaign', realmId);
  };
  const startRift = () => {
    if (run) {
      setShowMap(false);
      return;
    }
    sfx('click');
    s.startRun('endless');
  };

  return (
    <div className="page campaign-page">
      {run && !showMap ? (
        <>
          <div className="camp-topbar">
            <div className="camp-topbar-left">
              <div className="kicker">{run.mode === 'endless' ? 'Endless Rift' : 'War Camp'}</div>
              <span className="camp-gold"><Coins size={15} /> {s.gold} gold</span>
              <span className="camp-power"><Zap size={14} /> {warbandPower(s.team, teamSize).toLocaleString()} power</span>
            </div>
            <div className="camp-topbar-right">
              <button className="btn btn-ghost btn-sm" onClick={() => { sfx('click'); setShowMap(true); }}><Map size={14} /> War map</button>
              <button className="btn btn-danger-ghost btn-sm" onClick={() => { sfx('click'); setLeaveOpen(true); }}><Trash2 size={14} /> Abandon run</button>
            </div>
          </div>
          <WarCamp />
          <Modal
            open={leaveOpen}
            onClose={() => setLeaveOpen(false)}
            title="Abandon this run?"
            footer={<><button className="btn btn-ghost" onClick={() => setLeaveOpen(false)}>Keep going</button><button className="btn btn-danger" onClick={() => { sfx('click'); setLeaveOpen(false); s.abandonRun(); }}>Abandon run</button></>}
          >
            <p className="muted">Abandoning ends this run immediately. Hearts, current wave progress and shop offers are lost. Your gold, creatures, relics and unlocks are kept.</p>
          </Modal>
        </>
      ) : (
        <>
          <PageHead
            kicker="PvE Campaign"
            title="The Six Crowns"
            sub="Each kingdom holds four trials. Win a stage to advance; lose and you spend one heart. Clear the boss to unlock the next kingdom — and claim its crown."
            right={<div className="camp-topbar-left"><span className="camp-gold"><Coins size={15} /> {s.gold} gold</span>{run && <button className="btn btn-primary" onClick={() => { sfx('click'); setShowMap(false); }}><Play size={15} /> Return to active run</button>}</div>}
          />

          {run && (
            <div className="active-run-note">
              <Info size={15} /> You have an active {run.mode === 'endless' ? 'Endless Rift' : 'campaign'} run at {run.mode === 'endless' ? `wave ${run.stage}` : `stage ${run.stage}`}.
              <button className="link-btn" onClick={() => setShowMap(false)}>Return to camp <ChevronRight size={14} /></button>
            </div>
          )}

          <section className="rift-banner-card" style={s.campaign.run?.mode === 'endless' && !showMap ? undefined : undefined}>
            <div className="rift-card-glow" />
            <div className="rift-card-body">
              <span className="mode-kicker"><Flame size={14} /> Endless Rift</span>
              <h2 className="display">No map. No mercy. Just the next wave.</h2>
              <p>Every wave rolls a new global modifier, a stronger enemy warband and a different race mix. Bosses rise every fifth wave. How deep can your formation go?</p>
              <div className="rift-stats">
                <span><Zap size={14} /> Best run: wave <b>{s.campaign.bestEndless}</b></span>
                <span><Heart size={14} /> {run?.mode === 'endless' ? `${run.hearts}/${run.maxHearts} hearts remaining` : 'Hearts carry within a run'}</span>
                <span><Crown size={14} /> Boss every 5th wave</span>
              </div>
            </div>
            <button className="btn btn-primary btn-lg" onClick={startRift}>
              {run?.mode === 'endless' ? <><Play size={17} /> Resume Rift</> : run ? <><Info size={16} /> Active run in progress</> : <><Flame size={17} /> Enter the Rift</>}
            </button>
          </section>

          <div className="realm-list">
            {REALMS.map((realm, idx) => {
              const cleared = s.campaign.cleared[realm.id] ?? 0;
              const unlocked = isRealmUnlocked(realm.id, s.campaign.cleared);
              const done = cleared >= 4;
              const prev = idx > 0 ? REALMS[idx - 1] : null;
              const bossDef = UNIT_MAP[realm.bossId];
              return (
                <article key={realm.id} className={cx('realm-card', !unlocked && 'locked', done && 'conquered')} style={{ ['--ra' as string]: realm.accent, ['--ra2' as string]: realm.accent2 }}>
                  <div className="realm-card-art">
                    <RealmArt realm={realm} />
                    <div className="realm-card-art-top">
                      <span className="realm-num display">{String(idx + 1).padStart(2, '0')}</span>
                      <span className="realm-state">{!unlocked ? <><Lock size={13} /> Locked</> : done ? <><Check size={13} /> Conquered</> : <><Swords size={13} /> Open</>}</span>
                    </div>
                    <div className="realm-card-title">
                      <span className="realm-race"><RaceCrest race={realm.race} size="sm" /> {RACE_INFO[realm.race].name}</span>
                      <h3 className="display">{realm.name}</h3>
                      <span className="realm-sub">{realm.subtitle}</span>
                    </div>
                  </div>
                  <div className="realm-card-body">
                    <p className="realm-lore">{unlocked ? realm.lore : `Sealed for now. Defeat the boss of ${prev?.name ?? 'the previous realm'} to open the road to ${realm.name}.`}</p>
                    <div className="stage-track">
                      {realm.stages.map((st) => {
                        const isDone = cleared >= st.stage;
                        const isNext = unlocked && cleared === st.stage - 1;
                        const isBoss = st.kind === 'boss';
                        return (
                          <div key={st.stage} className={cx('stage-pip', isDone && 'done', isNext && 'next', isBoss && 'boss', !unlocked && 'off')} title={`${st.name} — ${st.desc}`}>
                            <span className="stage-pip-ico">{isDone ? <Check size={13} /> : !unlocked ? <Lock size={12} /> : isBoss ? <Crown size={14} /> : st.kind === 'elite' ? <Swords size={13} /> : <Shield size={13} />}</span>
                            <span className="stage-pip-name">{st.name}</span>
                            <span className="stage-pip-kind">{st.kind}</span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="realm-boss-row">
                      <div className="realm-boss">
                        {bossDef && <UnitEmblem def={bossDef} size="sm" locked={!unlocked} />}
                        <div>
                          <small>Realm boss</small>
                          <b>{bossDef?.name ?? 'Unknown'}</b>
                        </div>
                      </div>
                      <div className="realm-rewards">
                        <small>Clear reward</small>
                        <span><Coins size={13} /> gold + <Sparkles size={13} /> XP + chest</span>
                      </div>
                    </div>
                    <div className="realm-card-foot">
                      {unlocked ? (
                        <button className={cx('btn', done ? 'btn-ghost' : 'btn-primary')} style={{ width: '100%' }} disabled={!!run} onClick={() => startRealm(realm.id)} title={run ? 'Finish or abandon your active run first' : undefined}>
                          {done ? <><RotateCcw size={15} /> Play {realm.name} again</> : run ? <><Info size={15} /> Active run in progress</> : <><Play size={15} fill="currentColor" /> Begin {realm.name}</>}
                        </button>
                      ) : (
                        <div className="realm-locked-note"><Lock size={14} /> Defeat {prev ? `${prev.name}'s boss` : 'the previous boss'} to unlock</div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
