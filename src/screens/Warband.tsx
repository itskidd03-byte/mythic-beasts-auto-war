import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown, ArrowUp, Bookmark, Check, ChevronRight, Coins, Crown, FlaskConical, Heart, Info, Lock, Plus, Save, Shield, Sparkles, Star, Swords, Trash2, Users, X, Zap,
} from 'lucide-react';
import { useGame } from '../state/store';
import { abilityPowerMult, activeInstances, countCopies, instanceStats, raceCounts, sellValue, summarizeSynergies, unitPower, warbandPower } from '../game/team';
import { getTeamSize, masteryBonus } from '../game/progression';
import { ARTIFACT_MAP, ARTIFACTS } from '../game/artifacts';
import { RACE_INFO, RACE_ORDER, RARITY_COLOR, ROLE_LABEL, STAGE_INFO, STAGE_LABEL, UNIT_MAP } from '../game/units';
import type { UnitDef } from '../game/types';
import { ArtIcon, Bar, Gold, Modal, PageHead, Panel, RaceCrest, RaceIcon, RarityTag, Stars, UnitEmblem, cx } from '../components/ui';
import { ScenePreview } from '../components/ScenePreview';
import { ModelStage } from '../components/ModelStage';
import { sfx } from '../lib/sfx';

type Zone = 'team' | 'reserve';
interface Sel { zone: Zone; index: number }

export function WarbandScreen() {
  const s = useGame();
  const teamSize = getTeamSize(s.upgrades);
  const [sel, setSel] = useState<Sel | null>(null);
  const [sellOpen, setSellOpen] = useState(false);
  const [evoPreview, setEvoPreview] = useState(false);

  const units = useMemo(() => activeInstances(s.team, teamSize), [s.team, teamSize]);
  const counts = useMemo(() => raceCounts(units), [units]);
  const syn = useMemo(() => summarizeSynergies(units), [units]);
  const power = warbandPower(s.team, teamSize);
  const lineup = units.map((u) => ({ unitId: u.unitId, star: u.star }));

  useEffect(() => {
    if (sel) {
      const inst = sel.zone === 'team' ? s.team[sel.index] : s.reserve[sel.index];
      if (!inst) setSel(null);
    }
  }, [s.team, s.reserve, sel]);

  useEffect(() => {
    if (!sel) {
      const i = s.team.findIndex((u) => u);
      const r = s.reserve.findIndex((u) => u);
      if (i >= 0) setSel({ zone: 'team', index: i });
      else if (r >= 0) setSel({ zone: 'reserve', index: r });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selInst = sel ? (sel.zone === 'team' ? s.team[sel.index] : s.reserve[sel.index]) : null;
  const selDef = selInst ? UNIT_MAP[selInst.unitId] : null;
  const nextDef = selDef?.evolvesTo ? UNIT_MAP[selDef.evolvesTo] : null;
  const selEvoXp = selInst?.evoXp ?? 0;
  const selEvoNeed = selDef?.evoXpNeed ?? 0;
  const selEvoCost = selDef?.evoCost ?? 0;
  const canEvolveNow = !!nextDef && selEvoXp >= selEvoNeed && s.motes >= selEvoCost;
  const evoReady = (inst: { evoXp?: number; unitId: string } | null) => {
    if (!inst) return false;
    const d = UNIT_MAP[inst.unitId];
    return !!d?.evoXpNeed && (inst.evoXp ?? 0) >= d.evoXpNeed;
  };

  const clickTeam = (i: number) => {
    sfx('click');
    if (sel && sel.zone === 'reserve') {
      s.deployFromReserve(sel.index, i);
      setSel({ zone: 'team', index: i });
      return;
    }
    if (sel && sel.zone === 'team') {
      if (sel.index === i) {
        setSel(null);
        return;
      }
      s.swapTeamSlots(sel.index, i);
      setSel({ zone: 'team', index: i });
      return;
    }
    if (s.team[i]) setSel({ zone: 'team', index: i });
  };

  const clickReserve = (i: number) => {
    if (!s.reserve[i]) return;
    sfx('click');
    setSel({ zone: 'reserve', index: i });
  };

  const loadPreset = (index: number) => {
    sfx('click');
    s.loadPreset(index);
    setSel(null);
  };

  const countsAtStar = selInst ? countCopies(selInst.unitId, selInst.star, s.team, s.reserve) : 0;
  const stats = selInst && selDef ? instanceStats(selInst, counts[selDef.race], masteryBonus(s.mastery[selDef.race])) : null;
  const equipped = selInst?.artifactId ? ARTIFACT_MAP[selInst.artifactId] : undefined;
  const ownedRelics = ARTIFACTS.filter((a) => (s.artifacts[a.id] ?? 0) > 0);
  const presentSyn = syn.filter((x) => x.count > 0);
  const emptySyn = syn.filter((x) => x.count === 0);

  return (
    <div className="page warband-page">
      <PageHead
        kicker="Team Builder"
        title="Your Warband"
        sub="Place tanks in the front row to shield the back line. Click a creature, then click another slot to swap, or click a reserve creature followed by a warband slot to deploy it."
        right={<div className="power-pill big"><Zap size={17} /> {power.toLocaleString()} <span>power</span></div>}
      />

      <Panel className="warband-showcase">
        <div className="showcase-scene">
          <ScenePreview lineup={lineup} themeId={s.cosmetics.activeTheme} quality={s.settings.quality} cameraShake={false} className="showcase-preview" />
          <div className="showcase-tag"><span className="kicker">Live 3D formation</span><b className="display">{units.length ? `${units.length} creatures ready` : 'Your warband is empty'}</b></div>
        </div>
        <div className="showcase-side">
          <div className="kicker">Saved presets</div>
          <div className="preset-row">
            {s.presets.map((p, i) => {
              const count = p.team.filter(Boolean).length;
              return (
                <div key={i} className="preset-card">
                  <div className="preset-card-head"><Bookmark size={14} /><b>{p.name}</b><span>{count}/7</span></div>
                  <div className="preset-emblems">
                    {p.team.slice(0, 7).map((u, j) => u && UNIT_MAP[u.unitId] ? <UnitEmblem key={j} def={UNIT_MAP[u.unitId]} star={u.star} size="sm" /> : null)}
                  </div>
                  <div className="preset-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => { sfx('click'); s.savePreset(i); }}><Save size={13} /> Save current</button>
                    <button className="btn btn-gold btn-sm" disabled={count === 0} onClick={() => loadPreset(i)}><ArrowDown size={13} /> Load</button>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="fine-print">Saving a preset stores a snapshot of the current warband, including stars and equipped relics. Loading it needs the relics to be in your satchel.</p>
          <div className="showcase-syn">
            <div className="kicker">Active race bonuses</div>
            {presentSyn.length === 0 ? <span className="muted">Deploy creatures to see race synergies.</span> : (
              <div className="syn-chips">
                {presentSyn.map((x) => {
                  const info = RACE_INFO[x.race];
                  return (
                    <span key={x.race} className={cx('syn-chip', x.activeCount > 0 && 'on')} style={{ ['--rc' as string]: info.color }}>
                      <RaceIcon race={x.race} size={15} /> {info.name} ×{x.count}{x.activeCount > 0 ? ` · Tier ${x.activeCount}` : x.nextCount ? ` · ${x.nextCount} for bonus` : ''}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Panel>

      <div className="warband-grid">
        <div className="warband-left">
          <Panel className="formation-panel">
            <div className="panel-head">
              <div><div className="kicker">Formation</div><h3 className="display">Battle Line</h3></div>
              <span className="fine-print inline"><Info size={13} /> Select a slot, then another to swap</span>
            </div>
            <div className="formation-row-label"><Swords size={14} /> Front row <span>takes the first hits · 3 slots</span></div>
            <div className="formation-row front">
              {[0, 1, 2].map((i) => {
                const inst = s.team[i];
                const def = inst ? UNIT_MAP[inst.unitId] : null;
                const isSel = sel?.zone === 'team' && sel.index === i;
                return (
                  <div
                    key={i}
                    role="button"
                    tabIndex={0}
                    className={cx('slot-card', inst && def ? 'filled' : 'empty', isSel && 'selected', i === 0 && false && 'left')}
                    onClick={() => clickTeam(i)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clickTeam(i); } }}
                  >
                    <span className="slot-label">Front {i + 1}</span>
                    {inst && def ? (
                      <>
                        <UnitEmblem def={def} star={inst.star} size="md" />
                        <b className="slot-name">{def.name}</b>
                        {evoReady(inst) && <span className="evo-ready-tag">Evo ready</span>}
                        <span className="slot-sub"><RaceIcon race={def.race} size={12} /> {ROLE_LABEL[def.role]}</span>
                        <span className="slot-relic">{inst.artifactId ? <><ArtIcon artifact={ARTIFACT_MAP[inst.artifactId]} size={12} /> {ARTIFACT_MAP[inst.artifactId]?.name}</> : <span className="no-relic">No relic</span>}</span>
                      </>
                    ) : (
                      <span className="slot-empty-inner"><Plus size={18} /><span>Empty front slot</span><small>Select a reserve creature, then click here</small></span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="formation-row-label"><Shield size={14} /> Back row <span>ranged, casters and support · {Math.max(0, teamSize - 3)} slots</span></div>
            <div className="formation-row back">
              {Array.from({ length: Math.max(0, teamSize - 3) }).map((_, j) => {
                const i = j + 3;
                const inst = s.team[i];
                const def = inst ? UNIT_MAP[inst.unitId] : null;
                const isSel = sel?.zone === 'team' && sel.index === i;
                return (
                  <div
                    key={i}
                    role="button"
                    tabIndex={0}
                    className={cx('slot-card', inst && def ? 'filled' : 'empty', isSel && 'selected')}
                    onClick={() => clickTeam(i)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clickTeam(i); } }}
                  >
                    <span className="slot-label">Back {j + 1}</span>
                    {inst && def ? (
                      <>
                        <UnitEmblem def={def} star={inst.star} size="md" />
                        <b className="slot-name">{def.name}</b>
                        {evoReady(inst) && <span className="evo-ready-tag">Evo ready</span>}
                        <span className="slot-sub"><RaceIcon race={def.race} size={12} /> {ROLE_LABEL[def.role]}</span>
                        <span className="slot-relic">{inst.artifactId ? <><ArtIcon artifact={ARTIFACT_MAP[inst.artifactId]} size={12} /> {ARTIFACT_MAP[inst.artifactId]?.name}</> : <span className="no-relic">No relic</span>}</span>
                      </>
                    ) : (
                      <span className="slot-empty-inner"><Plus size={18} /><span>Empty back slot</span><small>Ranged and healers stay safer here</small></span>
                    )}
                  </div>
                );
              })}
            </div>
            {teamSize < 7 && (
              <div className="locked-slots">
                <Lock size={14} />
                <span>{7 - teamSize} warband slot{7 - teamSize > 1 ? 's are' : ' is'} locked. Buy <b>Warband Banner</b> upgrades in the Forge to command up to 7 creatures.</span>
                <button className="link-btn" onClick={() => { sfx('click'); s.go('forge'); }}>Open Forge <ChevronRight size={13} /></button>
              </div>
            )}
          </Panel>

          <Panel className="reserve-panel">
            <div className="panel-head">
              <div><div className="kicker">Bench · {s.reserve.filter(Boolean).length}/8</div><h3 className="display">Reserve</h3></div>
              <span className="fine-print inline"><ArrowUp size={13} /> Select a reserve creature to deploy or sell it</span>
            </div>
            <div className="reserve-grid">
              {s.reserve.map((inst, i) => {
                const def = inst ? UNIT_MAP[inst.unitId] : null;
                const isSel = sel?.zone === 'reserve' && sel.index === i;
                return (
                  <div
                    key={i}
                    role="button"
                    tabIndex={0}
                    className={cx('reserve-card', inst && def ? 'filled' : 'empty', isSel && 'selected')}
                    onClick={() => clickReserve(i)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clickReserve(i); } }}
                  >
                    {inst && def ? (
                      <>
                        <UnitEmblem def={def} star={inst.star} size="md" />
                        <div className="reserve-info">
                          <b>{def.name}</b>
                          {evoReady(inst) && <span className="evo-ready-tag">Evo ready</span>}
                          <small><RaceIcon race={def.race} size={11} /> {ROLE_LABEL[def.role]}</small>
                          <span className="reserve-relic">{inst.artifactId ? ARTIFACT_MAP[inst.artifactId]?.name : 'No relic'}</span>
                        </div>
                      </>
                    ) : (
                      <span className="reserve-empty"><Plus size={15} /> Empty</span>
                    )}
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel className="synergy-panel">
            <div className="panel-head">
              <div><div className="kicker">Race synergies</div><h3 className="display">Warband Bonuses</h3></div>
              <span className="fine-print inline">2 and 4 of a race empower those creatures</span>
            </div>
            <div className="synergy-list">
              {[...presentSyn, ...emptySyn].map((x) => {
                const info = RACE_INFO[x.race];
                const bonus = info.synergies.map((t) => `${t.count}: ${t.desc}`).join(' ');
                return (
                  <div key={x.race} className={cx('synergy-row', x.activeCount > 0 && 'active', x.count === 0 && 'dim')}>
                    <RaceCrest race={x.race} size="md" />
                    <div className="synergy-info">
                      <div className="synergy-title"><b>{info.name}</b><span className="syn-count">{x.count} deployed</span>{x.activeCount > 0 && <span className="syn-tier"><Sparkles size={12} /> Tier {x.activeCount} active</span>}</div>
                      <p>{x.activeCount > 0 ? x.activeDesc.join(' ') : info.passiveName + ': ' + info.passiveDesc}</p>
                      <small>{x.nextCount ? `Next bonus at ${x.nextCount}: ${x.nextDesc}` : bonus}</small>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="counter-line">
              <span className="kicker">Race counters</span>
              <div className="counter-chain">
                {RACE_ORDER.map((race, i) => (
                  <span key={race} className="counter-step">
                    <RaceIcon race={race} size={15} /> {RACE_INFO[race].name}
                    <ChevronRight size={12} className="muted" />
                  </span>
                ))}
                <span className="counter-note">each race deals +12% damage to the next and takes +12% from the previous</span>
              </div>
            </div>
          </Panel>
        </div>

        <aside className="warband-right">
          {selInst && selDef && stats ? (
            <Panel className="detail-panel">
              <div className="detail-top">
                <UnitEmblem def={selDef} star={selInst.star} size="lg" />
                <div className="detail-name">
                  <div className="detail-tags"><RarityTag rarity={selDef.rarity} /><span className="race-tag" style={{ color: RACE_INFO[selDef.race].color }}><RaceIcon race={selDef.race} size={13} /> {RACE_INFO[selDef.race].name}</span>{selDef.stage && <span className="stage-badge">{STAGE_LABEL[selDef.stage]}</span>}</div>
                  <h2 className="display">{selDef.name}</h2>
                  <div className="detail-sub">{ROLE_LABEL[selDef.role]} · {sel?.zone === 'team' ? ((sel.index ?? 0) < 3 ? `Front ${(sel.index ?? 0) + 1}` : `Back ${(sel.index ?? 0) - 2}`) : `Reserve ${(sel?.index ?? 0) + 1}`}</div>
                </div>
                <div className="detail-power"><Zap size={14} /><b>{Math.round(unitPower(stats))}</b><span>power</span></div>
              </div>
              <p className="detail-lore">{selDef.lore}</p>

              {selDef.stage && nextDef && (
                <div className="detail-section evo-section">
                  <div className="section-label"><FlaskConical size={14} /> Evolution · {STAGE_INFO[selDef.stage].name}</div>
                  <div className="evo-next-row">
                    <span className="evo-arrow">Evolves into</span>
                    <b>{nextDef.name}</b>
                    <span className="evo-next-role">{ROLE_LABEL[nextDef.role]} · {STAGE_INFO[nextDef.stage!].name}</span>
                  </div>
                  <div className="evo-meter">
                    <div className="evo-meter-labels"><span><Sparkles size={12} /> Evo XP {selEvoXp}/{selEvoNeed}</span><span><FlaskConical size={12} /> Motes {selEvoCost} <em>(you have {s.motes})</em></span></div>
                    <Bar value={Math.min(selEvoXp, selEvoNeed)} max={Math.max(1, selEvoNeed)} color={selEvoXp >= selEvoNeed ? 'linear-gradient(90deg,#9fe86b,#5fd7b0)' : 'linear-gradient(90deg,#b78cff,#7f9dff)'} />
                  </div>
                  <div className="evo-actions">
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={!canEvolveNow}
                      onClick={() => { sfx('buy'); s.evolveUnit(selInst.uid); }}
                    >
                      <FlaskConical size={14} /> {selEvoXp < selEvoNeed ? `Needs ${selEvoNeed - selEvoXp} more evo XP` : s.motes < selEvoCost ? `Needs ${selEvoCost - s.motes} more Motes` : `Evolve into ${nextDef.name}`}
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => { sfx('click'); setEvoPreview(true); }}><Info size={14} /> Preview evolution</button>
                  </div>
                  <p className="fine-print">Battle with this creature to earn evolution XP. Motes come from every battle and victory chests. Evolving changes its model, stats, role, abilities and movement, and keeps its star rank, relic and identity.</p>
                </div>
              )}
              {selDef.stage === 3 && (
                <div className="detail-section evo-section evo-final">
                  <div className="section-label"><Crown size={14} /> Evolution · Apex Form</div>
                  <p><b>Final form reached.</b> {selDef.name} is the Stage III apex of its lineage and has no further evolution.</p>
                </div>
              )}

              <div className="detail-actions">
                {sel?.zone === 'team' ? (
                  <button className="btn btn-ghost" onClick={() => { sfx('click'); s.moveToReserve(sel.index); setSel(null); }}><ArrowDown size={15} /> Move to reserve</button>
                ) : (
                  <button className="btn btn-primary" onClick={() => { if (!sel) return; sfx('click'); s.deployFromReserve(sel.index); setSel({ zone: 'team', index: Math.max(0, s.team.findIndex((u) => !u)) }); }}><ArrowUp size={15} /> Deploy to open slot</button>
                )}
                <button className="btn btn-danger-ghost" onClick={() => { sfx('click'); setSellOpen(true); }}><Trash2 size={15} /> Sell · <Gold amount={sellValue(selInst)} /></button>
              </div>

              <div className="detail-section">
                <div className="section-label"><Star size={14} /> Star ascension</div>
                <div className="merge-row">
                  <Stars star={selInst.star} size="md" />
                  <span>{selInst.star >= 3 ? 'Maximum star rank — stats and abilities fully ascended.' : `Copies at ★${selInst.star}: ${Math.min(3, countsAtStar)}/3 — three identical copies merge automatically when recruited.`}</span>
                </div>
                {selInst.star < 3 && <Bar value={Math.min(3, countsAtStar)} max={3} color="linear-gradient(90deg,#f6c76a,#ff9d3d)" />}
                <div className="merge-note">★{selInst.star}: +{Math.round((selInst.star - 1) * 55)}% base stats · ability power ×{abilityPowerMult(selInst.star).toFixed(2)}</div>
              </div>

              <div className="detail-section">
                <div className="section-label"><Zap size={14} /> Combat stats</div>
                <div className="stat-grid">
                  <div><Heart size={14} /><b>{Math.round(stats.maxHp)}</b><span>Health</span></div>
                  <div><Swords size={14} /><b>{Math.round(stats.attack)}</b><span>Attack</span></div>
                  <div><Zap size={14} /><b>{stats.attackSpeed.toFixed(2)}</b><span>Atk / sec</span></div>
                  <div><Shield size={14} /><b>{Math.round(stats.armor)}</b><span>Armor</span></div>
                  <div><Crown size={14} /><b>{Math.round(stats.crit * 100)}%</b><span>Crit chance</span></div>
                  <div><Users size={14} /><b>{stats.range.toFixed(1)}</b><span>Range</span></div>
                </div>
                <div className="stat-extras">
                  <span>Move {stats.moveSpeed.toFixed(1)}</span>
                  {stats.dodge > 0 && <span>Dodge {Math.round(stats.dodge * 100)}%</span>}
                  {stats.lifesteal > 0 && <span>Lifesteal {Math.round(stats.lifesteal * 100)}%</span>}
                  {stats.thorns > 0 && <span>Thorns {Math.round(stats.thorns * 100)}%</span>}
                  {stats.splashPct > 0 && <span>Splash {Math.round(stats.splashPct * 100)}%</span>}
                  {stats.damageReduction > 0 && <span>DR {Math.round(stats.damageReduction * 100)}%</span>}
                  <span>Radius {stats.radius.toFixed(2)}</span>
                </div>
              </div>

              <div className="detail-section">
                <div className="section-label"><Sparkles size={14} /> Abilities</div>
                {selDef.abilities.map((ab, i) => (
                  <div key={i} className="ability-card">
                    <div className="ability-head"><b>{ab.name}</b><span>{ab.trigger && ab.trigger !== 'active' ? `${ab.trigger === 'battleStart' ? 'Battle start' : ab.trigger === 'onDamaged' ? 'When damaged' : ab.trigger === 'onKill' ? 'On kill' : ab.trigger === 'onAllyDeath' ? 'Ally falls' : ab.trigger === 'onDodge' ? 'On dodge' : ab.trigger === 'onLowHealth' ? 'Low health' : 'Passive'}${ab.chance ? ` · ${Math.round(ab.chance * 100)}%` : ''}` : ab.cooldown ? `${ab.cooldown}s cooldown` : 'Passive'}</span></div>
                    <p>{ab.desc}</p>
                  </div>
                ))}
                {selDef.phases && selDef.phases.length > 0 && (
                  <div className="ability-card boss-phases">
                    <div className="ability-head"><b>Boss phases</b><span>Multi-phase</span></div>
                    {selDef.phases.map((p, i) => <p key={i}><b>{p.name}</b> (below {Math.round(p.threshold * 100)}% HP): {p.text}</p>)}
                  </div>
                )}
              </div>

              <div className="detail-section">
                <div className="section-label"><Sparkles size={14} /> Relic</div>
                {equipped ? (
                  <div className="equipped-relic">
                    <ArtIcon artifact={equipped} size={20} />
                    <div><b>{equipped.name}</b><p>{equipped.desc}</p></div>
                    <button className="btn btn-ghost btn-sm" onClick={() => { sfx('click'); s.equipArtifact(selInst.uid, null); }}><X size={13} /> Unequip</button>
                  </div>
                ) : (
                  <p className="muted small">No relic equipped. Pick one from your satchel below.</p>
                )}
                <div className="relic-satchel">
                  {ownedRelics.length === 0 && <div className="empty-note">Your relic satchel is empty. Buy relics from the War Camp shop, Forge, or victory chests.</div>}
                  {ownedRelics.map((art) => {
                    const isEquipped = selInst.artifactId === art.id;
                    const count = s.artifacts[art.id] ?? 0;
                    return (
                      <button
                        key={art.id}
                        className={cx('satchel-item', isEquipped && 'equipped')}
                        disabled={isEquipped || count <= 0}
                        onClick={() => { sfx('buy'); s.equipArtifact(selInst.uid, art.id); }}
                        title={art.desc}
                      >
                        <ArtIcon artifact={art} size={18} />
                        <span className="satchel-info"><b>{art.name}</b><small style={{ color: RARITY_COLOR[art.rarity] }}>{art.rarity} · ×{count}</small></span>
                        {isEquipped ? <span className="satchel-state"><Check size={13} /></span> : <Plus size={14} className="satchel-plus" />}
                      </button>
                    );
                  })}
                </div>
                <p className="fine-print">Equipping moves the relic from your satchel to this creature. Selling a creature returns its relic to the satchel.</p>
              </div>
            </Panel>
          ) : (
            <Panel className="detail-panel detail-empty">
              <Users size={34} />
              <h3 className="display">Select a creature</h3>
              <p>Choose a creature from your battle line or reserve to inspect its stats, abilities, ascension progress and equipped relic.</p>
              <div className="detail-tips">
                <p><b>Select then swap:</b> click a creature, then another warband slot.</p>
                <p><b>Deploy:</b> click a reserve creature, then any warband slot.</p>
                <p><b>Bench:</b> select a deployed creature and choose “Move to reserve”.</p>
              </div>
            </Panel>
          )}
        </aside>
      </div>

      <Modal
        open={sellOpen}
        onClose={() => setSellOpen(false)}
        title={`Sell ${selDef?.name ?? 'creature'}?`}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setSellOpen(false)}>Cancel</button>
            <button
              className="btn btn-danger"
              onClick={() => {
                if (sel) {
                  sfx('buy');
                  s.sellUnit(sel.zone, sel.index);
                  setSel(null);
                }
                setSellOpen(false);
              }}
            >
              Sell for {selInst ? sellValue(selInst) : 0} gold
            </button>
          </>
        }
      >
        <p className="muted">This removes {selDef?.name} from your warband and refunds {selInst ? sellValue(selInst) : 0} gold. Any equipped relic returns to your satchel. This cannot be undone.</p>
      </Modal>

      <Modal
        open={evoPreview && !!selDef && !!nextDef}
        onClose={() => setEvoPreview(false)}
        title="Evolution Preview"
        wide
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setEvoPreview(false)}>Close</button>
            <button
              className="btn btn-primary"
              disabled={!canEvolveNow}
              onClick={() => { if (!selInst) return; sfx('buy'); s.evolveUnit(selInst.uid); setEvoPreview(false); }}
            >
              <FlaskConical size={15} /> {canEvolveNow ? `Evolve into ${nextDef?.name}` : selEvoXp < selEvoNeed ? `Needs ${selEvoNeed - selEvoXp} more evo XP` : `Needs ${selEvoCost - s.motes} more Motes`}
            </button>
          </>
        }
      >
        {selDef && nextDef && selInst && (
          <EvolutionPreview current={selDef} next={nextDef} inst={selInst} motes={s.motes} />
        )}
      </Modal>
    </div>
  );
}

function EvolutionPreview({ current, next, inst, motes }: { current: UnitDef; next: UnitDef; inst: { evoXp?: number }; motes: number }) {
  const statRows: { label: string; a: number; b: number; pct?: boolean; dec?: number }[] = [
    { label: 'Health', a: current.base.hp, b: next.base.hp },
    { label: 'Attack', a: current.base.attack, b: next.base.attack },
    { label: 'Atk / sec', a: current.base.attackSpeed, b: next.base.attackSpeed, dec: 2 },
    { label: 'Armor', a: current.base.armor, b: next.base.armor },
    { label: 'Move speed', a: current.base.moveSpeed, b: next.base.moveSpeed, dec: 1 },
    { label: 'Range', a: current.base.range, b: next.base.range, dec: 1 },
    { label: 'Crit', a: current.base.crit, b: next.base.crit, pct: true },
  ];
  return (
    <div className="evo-preview">
      <ModelStage ids={[current.id, next.id]} activeIndex={1} className="evo-preview-stage" />
      <div className="evo-preview-names">
        <div className="evo-preview-name">
          <span className="kicker">Current · {STAGE_LABEL[current.stage ?? 1]}</span>
          <b className="display">{current.name}</b>
          <small>{ROLE_LABEL[current.role]}</small>
        </div>
        <ChevronRight size={22} className="evo-preview-arrow" />
        <div className="evo-preview-name next">
          <span className="kicker">Evolved · {STAGE_LABEL[next.stage ?? 2]}</span>
          <b className="display">{next.name}</b>
          <small>{ROLE_LABEL[next.role]} · {next.anatomy?.frame.replace(/^./, (ch) => ch.toUpperCase())} body plan</small>
        </div>
      </div>
      <p className="codex-lore">{next.lore}</p>
      <div className="evo-preview-grid">
        <div>
          <div className="section-label"><Zap size={14} /> Stat change (★1)</div>
          <div className="evo-stat-table">
            {statRows.map((r) => {
              const up = r.b > r.a;
              const fmt = (v: number) => (r.pct ? `${Math.round(v * 100)}%` : r.dec ? v.toFixed(r.dec) : String(Math.round(v)));
              return (
                <div key={r.label} className="evo-stat-row">
                  <span>{r.label}</span>
                  <b>{fmt(r.a)}</b>
                  <ChevronRight size={12} />
                  <b className={up ? 'up' : 'down'}>{fmt(r.b)}</b>
                  <em className={up ? 'up' : 'down'}>{up ? '+' : ''}{r.pct ? `${Math.round((r.b - r.a) * 100)}%` : r.dec ? (r.b - r.a).toFixed(r.dec) : `${Math.round(r.b - r.a)}`}</em>
                </div>
              );
            })}
          </div>
          <div className="evo-req-box">
            <div><Sparkles size={13} /> Evolution XP: <b>{Math.min(inst.evoXp ?? 0, current.evoXpNeed ?? 0)}/{current.evoXpNeed}</b></div>
            <div><FlaskConical size={13} /> Evolution Motes: <b>{current.evoCost}</b> <span className="muted">(you have {motes})</span></div>
          </div>
        </div>
        <div>
          <div className="section-label"><Sparkles size={14} /> New abilities & combat style</div>
          {next.abilities.map((ab, i) => (
            <div key={i} className="ability-card">
              <div className="ability-head"><b>{ab.name}</b><span>{!ab.trigger || ab.trigger === 'active' ? `Active · ${ab.cooldown}s cooldown` : 'Passive'}</span></div>
              <p>{ab.desc}</p>
            </div>
          ))}
          <p className="fine-print">Movement style: <b>{next.anatomy?.anim}</b> · Body plan: <b>{next.anatomy?.frame}</b> · Face: <b>{next.anatomy?.head}</b></p>
        </div>
      </div>
    </div>
  );
}
