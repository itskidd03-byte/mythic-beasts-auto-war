import { useMemo, useState } from 'react';
import {
  ArrowRight, BookOpen, Check, ChevronRight, Crown, FlaskConical, Heart, Info, Lock, Search, Shield, Sparkles, Swords, Users, Zap,
} from 'lucide-react';
import { useGame } from '../state/store';
import {
  ALL_FORMS, BOSS_UNITS, RACE_FORM_COUNTS, RACE_INFO, RACE_ORDER, RARITY_COLOR, RARITY_LABEL, ROLE_LABEL, SPECIES,
  STAGE_INFO, STAGE_LABEL, TOTAL_FORMS, TOTAL_SPECIES, UNIT_MAP, type SpeciesDef,
} from '../game/units';
import { levelInfo, masteryInfo } from '../game/progression';
import { REALMS } from '../game/campaign';
import type { Race, Rarity, Role, UnitDef } from '../game/types';
import { Bar, Modal, PageHead, Panel, RaceCrest, RaceIcon, RarityTag, Stars, UnitEmblem, cx } from '../components/ui';
import { ModelStage } from '../components/ModelStage';
import { sfx } from '../lib/sfx';

const ROLES: Role[] = ['tank', 'melee', 'ranged', 'assassin', 'support', 'healer', 'summoner', 'control'];
const RARITIES: Rarity[] = ['common', 'rare', 'epic', 'legendary'];
const ROMAN: Record<1 | 2 | 3, string> = { 1: 'I', 2: 'II', 3: 'III' };

function roleTag(role: Role) {
  return ROLE_LABEL[role];
}

function triggerLabel(def: UnitDef, trigger: string | undefined, chance?: number): string {
  if (!trigger || trigger === 'active') return 'Active';
  const base =
    trigger === 'battleStart' ? 'Battle start' :
    trigger === 'onDamaged' ? 'When damaged' :
    trigger === 'onKill' ? 'On kill' :
    trigger === 'onAllyDeath' ? 'Ally falls' :
    trigger === 'onDodge' ? 'On dodge' :
    trigger === 'onLowHealth' ? 'Low health' : 'Passive';
  return chance && chance < 1 ? `${base} · ${Math.round(chance * 100)}%` : base;
}

function StatsBlock({ def }: { def: UnitDef }) {
  return (
    <>
      <div className="stat-grid">
        <div><Heart size={14} /><b>{def.base.hp}</b><span>Health</span></div>
        <div><Swords size={14} /><b>{def.base.attack}</b><span>Attack</span></div>
        <div><Zap size={14} /><b>{def.base.attackSpeed.toFixed(2)}</b><span>Atk / sec</span></div>
        <div><Shield size={14} /><b>{def.base.armor}</b><span>Armor</span></div>
        <div><Sparkles size={14} /><b>{Math.round(def.base.crit * 100)}%</b><span>Crit</span></div>
        <div><Users size={14} /><b>{def.base.range.toFixed(1)}</b><span>Range</span></div>
      </div>
      <div className="stat-extras"><span>Move speed {def.base.moveSpeed.toFixed(1)}</span><span>Radius {def.base.radius.toFixed(2)}</span></div>
    </>
  );
}

function AbilitiesBlock({ def }: { def: UnitDef }) {
  return (
    <>
      {def.abilities.map((ab, i) => (
        <div key={i} className="ability-card">
          <div className="ability-head">
            <b>{ab.name}</b>
            <span>{triggerLabel(def, ab.trigger, ab.chance)}{ab.cooldown ? ` · ${ab.cooldown}s` : ''}</span>
          </div>
          <p>{ab.desc}</p>
        </div>
      ))}
    </>
  );
}

function evolutionLine(def: UnitDef): string {
  if (def.stage === 1) {
    return `Recruit in the War Camp shop for ${def.cost} gold · unlocks at commander level ${def.unlockLevel}`;
  }
  const prev = ALL_FORMS.find((f) => f.evolvesTo === def.id);
  if (!prev) return 'Encounter unit';
  return `Evolve ${prev.name} into ${def.name}: needs ${prev.evoXpNeed} evolution XP and ${prev.evoCost} Evolution Motes. Evolve in the Warband screen.`;
}

/** Detail modal for one species family: all three forms, 3D gallery, family tree, stats and evolution paths. */
function FamilyDetail({ sp, onClose }: { sp: SpeciesDef; onClose: () => void }) {
  const s = useGame();
  const ownedByForm = useMemo(() => {
    const map: Record<string, number> = {};
    for (const u of [...s.team, ...s.reserve]) if (u) map[u.unitId] = Math.max(map[u.unitId] ?? 0, u.star);
    return map;
  }, [s.team, s.reserve]);
  const firstOwned = sp.forms.findIndex((f) => s.discovered.includes(f.id) || ownedByForm[f.id]);
  const [stageIdx, setStageIdx] = useState<1 | 2 | 3>(((firstOwned >= 0 ? firstOwned : 0) + 1) as 1 | 2 | 3);
  const def = sp.forms[stageIdx - 1];
  const discovered = s.discovered.includes(def.id);
  const ownedStar = ownedByForm[def.id];
  const lvl = levelInfo(s.xp).level;
  const raceInfo = RACE_INFO[sp.race];
  const nextDef = def.stage! < 3 ? sp.forms[(def.stage ?? 1) as 0 | 1 | 2] : null;

  return (
    <Modal
      open
      onClose={onClose}
      title={<span className="detail-modal-title"><RaceCrest race={sp.race} size="md" /> Species #{String(sp.no).padStart(3, '0')} · {sp.forms[0].name} Lineage</span>}
      wide
    >
      <div className="family-detail">
        <div className="family-gallery-wrap">
          <ModelStage ids={sp.forms.map((f) => f.id)} activeIndex={stageIdx - 1} className="family-gallery" />
          <div className="family-gallery-labels">
            {sp.forms.map((f, i) => {
              const st = (i + 1) as 1 | 2 | 3;
              const disc = s.discovered.includes(f.id);
              return (
                <button key={f.id} className={cx('family-gallery-label', stageIdx === st && 'active', !disc && 'locked')} onClick={() => { sfx('click'); setStageIdx(st); }}>
                  <span className="fgl-stage">{STAGE_LABEL[st]}</span>
                  <b>{f.name}</b>
                  <small>{ROLE_LABEL[f.role]} · {disc ? 'Collected' : 'Undiscovered'}</small>
                </button>
              );
            })}
          </div>
        </div>

        <div className="family-meta">
          <div className="family-meta-chips">
            <RarityTag rarity={sp.rarity} />
            <span className="race-tag" style={{ color: raceInfo.color }}><RaceIcon race={sp.race} size={13} /> {raceInfo.name}</span>
            <span className="role-tag">{sp.concept}</span>
            <span className="role-tag">{sp.biome}</span>
          </div>
          <div className="family-tree" aria-label="Evolution family tree">
            {sp.forms.map((f, i) => {
              const st = (i + 1) as 1 | 2 | 3;
              const disc = s.discovered.includes(f.id);
              return (
                <div key={f.id} className="family-tree-cell">
                  <button className={cx('tree-node', stageIdx === st && 'active', !disc && 'undiscovered')} onClick={() => { sfx('click'); setStageIdx(st); }}>
                    <span className="tree-stage">{STAGE_LABEL[st]}</span>
                    <UnitEmblem def={f} star={ownedByForm[f.id]} size="sm" locked={!disc} />
                    <span className="tree-info">
                      <b>{f.name}</b>
                      <small>{ROLE_LABEL[f.role]}</small>
                      <em>{disc ? <><Check size={11} /> Collected</> : <><Lock size={11} /> Missing</>}</em>
                    </span>
                  </button>
                  {i < 2 && (
                    <div className="tree-arrow" aria-hidden="true">
                      <ChevronRight size={18} />
                      <small>{`${f.evoXpNeed} XP · ${f.evoCost} Motes`}</small>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="family-form-grid">
          <div className="codex-detail-left family-form-left">
            <UnitEmblem def={def} star={ownedStar} size="xl" locked={!discovered && !ownedStar} />
            <div className="codex-tags">
              <span className="stage-badge">Stage {ROMAN[stageIdx]} · {STAGE_INFO[stageIdx].name}</span>
              <span className="role-tag">{roleTag(def.role)}</span>
            </div>
            <h3 className="display family-form-name">{def.name}</h3>
            <div className="codex-status">
              {ownedStar ? <span className="status-ok"><Check size={14} /> In your warband at <Stars star={ownedStar} /></span>
                : discovered ? <span className="status-ok"><Check size={14} /> Collected</span>
                : stageIdx === 1 && def.unlockLevel > lvl ? <span className="status-lock"><Lock size={13} /> Unlocks at commander level {def.unlockLevel}</span>
                : <span className="status-lock"><Lock size={13} /> Not yet collected</span>}
            </div>
            <p className="codex-lore">{def.lore}</p>
            <div className="evo-req">
              <div className="section-label"><FlaskConical size={14} /> {stageIdx === 1 ? 'Recruitment' : 'Evolution requirement'}</div>
              <p>{evolutionLine(def)}</p>
              {nextDef && (
                <p className="evo-next">Next form: <b>{nextDef.name}</b> ({roleTag(nextDef.role)}, {STAGE_INFO[nextDef.stage!].name}) — requires {def.evoXpNeed} evolution XP and {def.evoCost} Motes.</p>
              )}
              {stageIdx === 3 && <p className="evo-next">Final form of this lineage. It has no further evolution.</p>}
            </div>
            {ownedStar && <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => { sfx('click'); onClose(); s.go('warband'); }}><Users size={15} /> Open in Warband builder</button>}
          </div>
          <div className="codex-detail-right">
            <div className="detail-section">
              <div className="section-label"><Zap size={14} /> {STAGE_LABEL[stageIdx]} stats (★1)</div>
              <StatsBlock def={def} />
            </div>
            <div className="detail-section">
              <div className="section-label"><Sparkles size={14} /> {stageIdx === 3 ? 'Signature active & ultimate passive' : 'Abilities'}</div>
              <AbilitiesBlock def={def} />
            </div>
            <div className="detail-section">
              <div className="section-label"><Crown size={14} /> {raceInfo.name} identity</div>
              <div className="codex-race-box">
                <p><b>{raceInfo.passiveName}:</b> {raceInfo.passiveDesc}</p>
                <p><b>Strong against</b> {RACE_INFO[raceInfo.beats].name} <span className="muted">(+12% damage)</span> · <b>Weak to</b> {RACE_INFO[raceInfo.weakTo].name}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function BossDetail({ def, onClose }: { def: UnitDef; onClose: () => void }) {
  const realm = REALMS.find((r) => r.bossId === def.id);
  return (
    <Modal open onClose={onClose} title={<span className="detail-modal-title"><RaceCrest race={def.race} size="md" /> {def.name}</span>} wide>
      <div className="boss-detail">
        <ModelStage ids={[def.id]} className="boss-stage" />
        <div className="codex-detail family-form-grid">
          <div className="codex-detail-left">
            <div className="codex-tags">
              <span className="race-tag" style={{ color: RACE_INFO[def.race].color }}><RaceIcon race={def.race} size={13} /> {RACE_INFO[def.race].name}</span>
              <span className="role-tag">{ROLE_LABEL[def.role]}</span>
            </div>
            <div className="codex-boss-tag"><Crown size={14} /> {def.bossTitle ?? 'Realm Boss'}{realm ? ` · ${realm.name}` : ''}</div>
            <p className="codex-lore">{def.lore}</p>
            <div className="evo-req"><div className="section-label"><Lock size={14} /> Encounter unit</div><p>Bosses are not part of the 900 collectible forms. Defeat this boss at the end of its realm campaign.</p></div>
          </div>
          <div className="codex-detail-right">
            <div className="detail-section">
              <div className="section-label"><Zap size={14} /> Stats (★1)</div>
              <StatsBlock def={def} />
            </div>
            <div className="detail-section">
              <div className="section-label"><Sparkles size={14} /> Abilities & phases</div>
              <AbilitiesBlock def={def} />
              {def.phases?.map((p, i) => (
                <div key={`p${i}`} className="ability-card boss-phases">
                  <div className="ability-head"><b>{p.name}</b><span>Below {Math.round(p.threshold * 100)}% HP</span></div>
                  <p>{p.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function CollectionScreen() {
  const s = useGame();
  const [tab, setTab] = useState<'species' | 'bosses' | 'races'>('species');
  const [query, setQuery] = useState('');
  const [race, setRace] = useState<Race | 'all'>('all');
  const [role, setRole] = useState<Role | 'all'>('all');
  const [rarity, setRarity] = useState<Rarity | 'all'>('all');
  const [status, setStatus] = useState<'all' | 'found' | 'missing'>('all');
  const [openSpecies, setOpenSpecies] = useState<string | null>(null);
  const [openBoss, setOpenBoss] = useState<string | null>(null);
  const lvl = levelInfo(s.xp).level;

  const discoveredSet = useMemo(() => new Set(s.discovered), [s.discovered]);
  const ownedIds = useMemo(() => {
    const map: Record<string, number> = {};
    for (const u of [...s.team, ...s.reserve]) if (u) map[u.unitId] = Math.max(map[u.unitId] ?? 0, u.star);
    return map;
  }, [s.team, s.reserve]);

  const formsFound = useMemo(() => ALL_FORMS.reduce((sum, f) => sum + (discoveredSet.has(f.id) ? 1 : 0), 0), [discoveredSet]);
  const speciesFound = useMemo(() => SPECIES.reduce((sum, sp) => sum + (sp.forms.some((f) => discoveredSet.has(f.id)) ? 1 : 0), 0), [discoveredSet]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SPECIES.filter((sp) => {
      if (race !== 'all' && sp.race !== race) return false;
      if (rarity !== 'all' && sp.rarity !== rarity) return false;
      if (role !== 'all' && !sp.forms.some((f) => f.role === role)) return false;
      const foundCount = sp.forms.reduce((sum, f) => sum + (discoveredSet.has(f.id) ? 1 : 0), 0);
      if (status === 'found' && foundCount === 0) return false;
      if (status === 'missing' && foundCount === 3) return false;
      if (q) {
        const hay = [
          `#${sp.no}`, sp.concept, sp.biome, RACE_INFO[sp.race].name, ROLE_LABEL[sp.forms[0].role],
          ...sp.forms.map((f) => `${f.name} ${f.lore} ${ROLE_LABEL[f.role]} ${f.abilities.map((a) => `${a.name} ${a.desc}`).join(' ')}`),
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [query, race, role, rarity, status, discoveredSet]);

  const species = openSpecies ? SPECIES.find((sp) => sp.id === openSpecies) : null;
  const boss = openBoss ? UNIT_MAP[openBoss] : null;

  const raceFoundForms = (r: Race) => ALL_FORMS.reduce((sum, f) => sum + (f.race === r && discoveredSet.has(f.id) ? 1 : 0), 0);
  const raceFoundSpecies = (r: Race) => SPECIES.reduce((sum, sp) => sum + (sp.race === r && sp.forms.some((f) => discoveredSet.has(f.id)) ? 1 : 0), 0);

  return (
    <div className="page collection-page codex-page">
      <PageHead
        kicker="Monster Codex · 300 species · 900 forms"
        title="The Grand Codex"
        sub="Every species has three separate forms with their own model, anatomy, role, abilities and movement. Inspect all three forms in 3D, then recruit Stage I in camp and evolve it through battle."
        right={
          <div className="collection-progress codex-progress">
            <div><b className="display">{formsFound}<small>/{TOTAL_FORMS}</small></b><span>forms collected</span></div>
            <Bar value={formsFound} max={TOTAL_FORMS} color="linear-gradient(90deg,#f6c76a,#ff9d3d)" />
            <small className="codex-progress-sub">{speciesFound}/{TOTAL_SPECIES} species discovered</small>
          </div>
        }
      />

      <div className="collection-tabs">
        <button className={cx('tab-btn', tab === 'species' && 'active')} onClick={() => { sfx('click'); setTab('species'); }}><BookOpen size={15} /> Species Codex <span>{TOTAL_SPECIES}</span></button>
        <button className={cx('tab-btn', tab === 'bosses' && 'active')} onClick={() => { sfx('click'); setTab('bosses'); }}><Crown size={15} /> Realm Bosses <span>{BOSS_UNITS.length}</span></button>
        <button className={cx('tab-btn', tab === 'races' && 'active')} onClick={() => { sfx('click'); setTab('races'); }}><Shield size={15} /> Race Codex & Mastery <span>6</span></button>
      </div>

      {tab === 'species' && (
        <>
          <Panel className="collection-filters">
            <div className="search-field"><Search size={16} /><input className="input" placeholder="Search any form name, ability, role, concept or lore…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
            <div className="race-tabs">
              <button className={cx('race-tab', race === 'all' && 'active')} onClick={() => setRace('all')}>All races</button>
              {RACE_ORDER.map((r) => (
                <button key={r} className={cx('race-tab', race === r && 'active')} style={{ ['--rc' as string]: RACE_INFO[r].color }} onClick={() => setRace(r)}>
                  <RaceIcon race={r} size={16} /> {RACE_INFO[r].name} <small>{raceFoundSpecies(r)}/50</small>
                </button>
              ))}
            </div>
            <div className="filter-selects">
              <select className="input" value={role} onChange={(e) => setRole(e.target.value as Role | 'all')} aria-label="Filter by role">
                <option value="all">All roles (any stage)</option>
                {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>
              <select className="input" value={rarity} onChange={(e) => setRarity(e.target.value as Rarity | 'all')} aria-label="Filter by rarity">
                <option value="all">All rarities</option>
                {RARITIES.map((r) => <option key={r} value={r}>{RARITY_LABEL[r]}</option>)}
              </select>
              <select className="input" value={status} onChange={(e) => setStatus(e.target.value as 'all' | 'found' | 'missing')} aria-label="Filter by collection status">
                <option value="all">All species</option>
                <option value="found">Has a collected form</option>
                <option value="missing">Incomplete species</option>
              </select>
              <span className="result-count">{filtered.length} species shown</span>
            </div>
          </Panel>

          <div className="family-grid">
            {filtered.map((sp) => {
              const foundCount = sp.forms.reduce((sum, f) => sum + (discoveredSet.has(f.id) ? 1 : 0), 0);
              const first = sp.forms[0];
              const levelLocked = first.unlockLevel > lvl && foundCount === 0;
              return (
                <button
                  key={sp.id}
                  className={cx('family-card', foundCount === 0 && 'empty', foundCount === 3 && 'complete', levelLocked && 'level-locked')}
                  onClick={() => { sfx('click'); setOpenSpecies(sp.id); }}
                  style={{ ['--rc' as string]: RACE_INFO[sp.race].color, ['--rar' as string]: RARITY_COLOR[sp.rarity] }}
                >
                  <div className="family-card-top">
                    <span className="family-no">#{String(sp.no).padStart(3, '0')}</span>
                    <span className="family-race"><RaceIcon race={sp.race} size={13} /> {RACE_INFO[sp.race].name}</span>
                    <RarityTag rarity={sp.rarity} />
                    <span className="family-count">{foundCount}/3</span>
                  </div>
                  <div className="family-emblems">
                    {sp.forms.map((f, i) => {
                      const disc = discoveredSet.has(f.id);
                      return (
                        <div key={f.id} className={cx('family-emblem', !disc && 'locked', !!ownedIds[f.id] && 'owned')}>
                          <span className="fe-stage">{ROMAN[(i + 1) as 1 | 2 | 3]}</span>
                          <UnitEmblem def={f} star={ownedIds[f.id]} size="md" locked={!disc} />
                          <b className="fe-name">{f.name}</b>
                          <small className="fe-role">{ROLE_LABEL[f.role]}</small>
                        </div>
                      );
                    })}
                  </div>
                  <div className="family-card-foot">
                    <span className="family-role-line">{sp.concept}</span>
                    <span className="family-open">Inspect lineage <ArrowRight size={13} /></span>
                  </div>
                  {levelLocked && <span className="family-lock-note"><Lock size={11} /> Stage I unlocks at level {first.unlockLevel}</span>}
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="empty-note wide"><Info size={16} /> No species match those filters. Try clearing the search or choosing “All”.</div>
            )}
          </div>
          <p className="fine-print center">Each card shows a full evolution family. Open a species to view all three forms together in 3D, compare their stats and abilities, and see the evolution requirements.</p>
        </>
      )}

      {tab === 'bosses' && (
        <>
          <div className="collection-grid boss-grid">
            {BOSS_UNITS.map((def) => {
              const realm = REALMS.find((r) => r.bossId === def.id);
              return (
                <button
                  key={def.id}
                  className="codex-card boss"
                  onClick={() => { sfx('click'); setOpenBoss(def.id); }}
                  style={{ ['--rc' as string]: RACE_INFO[def.race].color, ['--rar' as string]: RARITY_COLOR[def.rarity] }}
                >
                  <div className="codex-card-top">
                    <UnitEmblem def={def} size="lg" />
                    <div className="codex-card-info">
                      <div className="codex-card-name"><b>{def.name}</b></div>
                      <div className="codex-card-sub"><RaceIcon race={def.race} size={12} /> {RACE_INFO[def.race].singular} · {ROLE_LABEL[def.role]}</div>
                      <div className="codex-card-tags"><span className="realm-tag">{realm?.name}</span></div>
                    </div>
                  </div>
                  <div className="codex-card-ability">
                    <b>{def.abilities[0]?.name}</b>
                    <span>{def.bossTitle}</span>
                  </div>
                  <div className="codex-card-foot">
                    <span className="status-lock"><Crown size={12} /> Realm boss encounter</span>
                    <span className="codex-cost-tag">Not in 900</span>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="fine-print center">Each realm boss guards the fourth stage of its kingdom, fights in multiple phases and commands a warband of that realm's creatures. Bosses are separate encounter units, not part of the 900 collectible forms.</p>
        </>
      )}

      {tab === 'races' && (
        <div className="race-codex">
          {RACE_ORDER.map((r) => {
            const info = RACE_INFO[r];
            const m = masteryInfo(s.mastery[r] ?? 0);
            const totalSpecies = SPECIES.filter((sp) => sp.race === r).length;
            const totalForms = RACE_FORM_COUNTS[r];
            const discForms = raceFoundForms(r);
            return (
              <article key={r} className="race-codex-card" style={{ ['--rc' as string]: info.color, ['--rc2' as string]: info.color2 }}>
                <div className="race-codex-head">
                  <RaceCrest race={r} size="lg" />
                  <div><h3 className="display">{info.name}</h3><span className="race-codex-sub">{raceFoundSpecies(r)}/{totalSpecies} species · {discForms}/{totalForms} forms · {info.synergyTitle}</span></div>
                  <span className="mastery-rank"><Sparkles size={12} /> {m.name} {m.level}</span>
                </div>
                <p className="race-codex-lore">{info.lore}</p>
                <div className="race-codex-block">
                  <b>{info.passiveName}</b>
                  <p>{info.passiveDesc}</p>
                </div>
                <div className="race-codex-block">
                  <b>Team synergy</b>
                  {info.synergies.map((syn, i) => <p key={i}><span className="syn-count">{syn.count}</span> {syn.desc}</p>)}
                </div>
                <div className="race-codex-matchup">
                  <span className="matchup-good"><Swords size={12} /> Beats <b>{RACE_INFO[info.beats].name}</b></span>
                  <span className="matchup-bad"><Shield size={12} /> Weak to <b>{RACE_INFO[info.weakTo].name}</b></span>
                </div>
                <div className="mastery-bar">
                  <div className="mastery-labels"><span>Mastery {m.name}</span><span>{m.level >= 6 ? 'Max' : `+${Math.round(m.bonus * 100)}% → +${Math.round((m.bonus + 0.02) * 100)}%`}</span></div>
                  <Bar value={m.progress * 100} max={100} color={`linear-gradient(90deg, ${info.color2}, ${info.color})`} />
                  <small>{m.level >= 6 ? 'Mastery complete' : `${Math.round(m.into)} / ${Math.round(m.need)} XP to next rank`}</small>
                </div>
                <button className="btn btn-ghost btn-sm" style={{ width: '100%' }} onClick={() => { sfx('click'); setRace(r); setTab('species'); }}>Browse {info.name} species <ArrowRight size={13} /></button>
              </article>
            );
          })}
        </div>
      )}

      {species && <FamilyDetail sp={species} onClose={() => setOpenSpecies(null)} />}
      {boss && <BossDetail def={boss} onClose={() => setOpenBoss(null)} />}
    </div>
  );
}
