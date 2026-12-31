import {
  ArrowRight, BookOpen, Check, ChevronRight, Clock, Coins, Crown, Flame, Hammer, Heart, Map, Play, Shield, Skull, Sparkles, Swords, Trophy, Users, Zap,
} from 'lucide-react';
import { useGame } from '../state/store';
import { activeInstances, warbandPower } from '../game/team';
import { getTeamSize, QUESTS, DAILY_REWARDS, levelInfo, dailyPreview, getArenaTier } from '../game/progression';
import { REALMS, REALM_MAP, isRealmUnlocked } from '../game/campaign';
import { ALL_FORMS, RACE_INFO, TOTAL_FORMS } from '../game/units';
import { ScenePreview } from '../components/ScenePreview';
import { Bar, Gold, Panel, RealmArt, cx } from '../components/ui';
import { sfx } from '../lib/sfx';

export function HomeScreen({ onHelp }: { onHelp: () => void }) {
  const s = useGame();
  const teamSize = getTeamSize(s.upgrades);
  const units = activeInstances(s.team, teamSize);
  const power = warbandPower(s.team, teamSize);
  const lvl = levelInfo(s.xp);
  const run = s.campaign.run;
  const daily = dailyPreview(s.daily);
  const tier = getArenaTier(s.online.profile?.rating ?? 1000);
  const nextRealm = REALMS.find((r) => isRealmUnlocked(r.id, s.campaign.cleared) && (s.campaign.cleared[r.id] ?? 0) < 4) ?? REALMS[REALMS.length - 1];
  const theme = s.cosmetics.activeTheme;
  const lineup = units.map((u) => ({ unitId: u.unitId, star: u.star }));
  const go = (screen: Parameters<typeof s.go>[0]) => {
    sfx('click');
    s.go(screen);
  };
  const startEndless = () => {
    sfx('click');
    if (run) {
      s.go('campaign');
      return;
    }
    s.startRun('endless');
  };
  const formsFound = ALL_FORMS.reduce((n, f) => n + (s.discovered.includes(f.id) ? 1 : 0), 0);
  const campaignRun = run && run.mode === 'campaign' ? run : null;
  const activeRealm = campaignRun?.kingdomId ? REALM_MAP[campaignRun.kingdomId] : null;

  return (
    <div className="page home-page">
      <section className="home-hero">
        <div className="hero-copy">
          <div className="kicker"><Flame size={13} /> Season I · Emberfall · Six crowns await</div>
          <h1 className="display hero-title">Command the<br /><span>Six Crowns.</span></h1>
          <p className="hero-lead">
            Recruit mythic beasts, forge a warband from orcs, elves, demons, phantoms, dragons and golems, and watch your formation carve its legend in the arena.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary btn-lg" onClick={() => go('campaign')}>
              <Swords size={18} /> {run ? 'Continue Run' : 'Enter Campaign'}
            </button>
            <button className="btn btn-gold btn-lg" onClick={() => go('arena')}>
              <Trophy size={18} /> Enter Arena
            </button>
            <button className="btn btn-ghost btn-lg" onClick={() => go('warband')}>
              <Users size={18} /> Warband
            </button>
          </div>
          <div className="hero-chips">
            <span><Map size={14} /> 6 realms</span>
            <span><Sparkles size={14} /> 300 species · {TOTAL_FORMS} evolution forms</span>
            <span><Shield size={14} /> Real async PvP</span>
          </div>
        </div>
        <div className="hero-stage">
          <div className="hero-stage-frame">
            <ScenePreview lineup={lineup} themeId={theme} quality={s.settings.quality} cameraShake={false} className="hero-preview" />
            <div className="hero-stage-tag">
              <div>
                <span className="tag-kicker">Your warband</span>
                <b className="display">{units.length ? `${s.name}'s Chosen` : 'Empty warband'}</b>
              </div>
              <div className="hero-power">
                <Zap size={15} />
                <b>{power.toLocaleString()}</b>
                <span>power</span>
              </div>
            </div>
            <div className="hero-stage-foot">
              <span>{units.length}/{teamSize} deployed</span>
              <span>·</span>
              <span>Drag to orbit · scroll to zoom</span>
            </div>
          </div>
        </div>
      </section>

      {run && (
        <button className="run-banner" onClick={() => go('campaign')}>
          <span className="run-banner-ico"><Flame size={18} /></span>
          <span className="run-banner-text">
            <b>{run.mode === 'campaign' ? `${activeRealm?.name ?? 'Campaign'} · Stage ${run.stage} of 4` : `Endless Rift · Wave ${run.stage}`}</b>
            <small>{run.mode === 'campaign' ? activeRealm?.stages.find((st) => st.stage === run.stage)?.name : 'The Rift is still open. Keep climbing.'}</small>
          </span>
          <span className="run-banner-hearts">
            {Array.from({ length: run.maxHearts }).map((_, i) => <Heart key={i} size={15} fill={i < run.hearts ? 'currentColor' : 'none'} className={i < run.hearts ? 'on' : 'off'} />)}
          </span>
          <span className="run-banner-cta">Continue <ChevronRight size={16} /></span>
        </button>
      )}

      <div className="home-grid">
        <div className="home-main">
          <div className="section-title-row">
            <div>
              <div className="kicker">The war table</div>
              <h2 className="display">Choose your path</h2>
            </div>
            <button className="link-btn" onClick={onHelp}>How to play <ArrowRight size={14} /></button>
          </div>

          <div className="mode-grid">
            <button className="mode-card mode-campaign" onClick={() => go('campaign')}>
              <div className="mode-art"><RealmArt realm={nextRealm} /></div>
              <div className="mode-card-body">
                <span className="mode-kicker"><Map size={14} /> PvE Campaign</span>
                <b className="display">The Six Crowns</b>
                <p>March through six kingdoms. Three skirmishes and a boss stand between you and each crown.</p>
                <div className="mode-meta">
                  <span><Crown size={14} /> {s.campaign.bossesDefeated}/6 bosses</span>
                  <span><Swords size={14} /> Next: {nextRealm.name}</span>
                </div>
                <span className="mode-go">Open war map <ArrowRight size={15} /></span>
              </div>
            </button>

            <button className="mode-card mode-arena" style={{ ['--tier' as string]: tier.color }}>
              <div className="mode-card-body">
                <span className="mode-kicker"><Trophy size={14} /> Ranked Arena</span>
                <b className="display">Challenge Real Commanders</b>
                <p>Post your warband as a defense, then fight the saved formations of other players in deterministic, replayable battles.</p>
                <div className="mode-meta">
                  <span><Shield size={14} /> {tier.name} · {s.online.profile?.rating ?? 1000} rating</span>
                  <span><Swords size={14} /> {s.stats.arenaWins}W · {s.stats.arenaMatches - s.stats.arenaWins}L</span>
                </div>
                <span className="mode-go">Enter the arena <ArrowRight size={15} /></span>
              </div>
              <div className="arena-emblem"><Trophy size={46} /></div>
            </button>

            <button className="mode-card mode-rift" onClick={startEndless}>
              <div className="mode-card-body">
                <span className="mode-kicker"><Flame size={14} /> Endless Rift</span>
                <b className="display">How Deep Can You Go?</b>
                <p>Every wave brings a new global rule and a stronger warband. Bosses surface every fifth wave.</p>
                <div className="mode-meta">
                  <span><Zap size={14} /> Best: wave {s.campaign.bestEndless}</span>
                  <span><Skull size={14} /> {run?.mode === 'endless' ? `Wave ${run.stage} in progress` : 'No run active'}</span>
                </div>
                <span className="mode-go">{run ? 'View current run' : 'Open the Rift'} <ArrowRight size={15} /></span>
              </div>
            </button>

            <div className="quick-links">
              <button className="quick-link" onClick={() => go('warband')}><Users size={19} /><span><b>Warband</b><small>Formation, relics & presets</small></span><ChevronRight size={16} /></button>
              <button className="quick-link" onClick={() => go('collection')}><BookOpen size={19} /><span><b>Codex</b><small>{formsFound}/{TOTAL_FORMS} forms collected</small></span><ChevronRight size={16} /></button>
              <button className="quick-link" onClick={() => go('forge')}><Hammer size={19} /><span><b>Forge</b><small>Upgrades, quests & relics</small></span><ChevronRight size={16} /></button>
            </div>
          </div>

          <Panel className="home-roster">
            <div className="panel-head">
              <div><div className="kicker">At a glance</div><h3 className="display">Warband readiness</h3></div>
              <button className="btn btn-ghost btn-sm" onClick={() => go('warband')}>Edit warband <ChevronRight size={14} /></button>
            </div>
            <div className="readiness-grid">
              <div><span className="readiness-val display">{lvl.level}</span><span className="readiness-label">Commander level</span><Bar value={lvl.into} max={lvl.need} color="linear-gradient(90deg,#f6c76a,#ff9d3d)" /></div>
              <div><span className="readiness-val display">{units.length}<small>/{teamSize}</small></span><span className="readiness-label">Creatures deployed</span><Bar value={units.length} max={teamSize} color="linear-gradient(90deg,#7fe3ff,#5b8cff)" /></div>
              <div><span className="readiness-val display">{formsFound}<small>/{TOTAL_FORMS}</small></span><span className="readiness-label">Codex forms collected</span><Bar value={formsFound} max={TOTAL_FORMS} color="linear-gradient(90deg,#b78cff,#ff7ac8)" /></div>
              <div><span className="readiness-val display">{s.stats.battlesWon}<small> wins</small></span><span className="readiness-label">Battles won ({s.stats.battlesLost} lost)</span><Bar value={s.stats.battlesWon} max={Math.max(1, s.stats.battlesWon + s.stats.battlesLost)} color="linear-gradient(90deg,#9fe86b,#5fd7b0)" /></div>
            </div>
          </Panel>
        </div>

        <aside className="home-side">
          <Panel className="daily-card">
            <div className="panel-head">
              <div><div className="kicker">Daily tribute</div><h3 className="display">Login reward</h3></div>
              <span className="streak-badge"><Flame size={13} /> {s.daily.streak} day streak</span>
            </div>
            <div className="daily-track">
              {DAILY_REWARDS.map((r, i) => {
                const done = daily.canClaim ? i < daily.index : i <= daily.index;
                const current = i === daily.index;
                return (
                  <div key={i} className={cx('daily-day', current && 'current', done && !current && 'done', current && !daily.canClaim && 'claimed')}>
                    <span className="daily-day-num">Day {i + 1}</span>
                    <span className="daily-coin"><Coins size={14} />{r}</span>
                    {done && !current && <Check size={11} className="daily-check" />}
                  </div>
                );
              })}
            </div>
            <button
              className={cx('btn', daily.canClaim ? 'btn-gold' : 'btn-ghost')}
              disabled={!daily.canClaim}
              onClick={() => { sfx('buy'); s.claimDaily(); }}
              style={{ width: '100%' }}
            >
              {daily.canClaim ? <>Claim {DAILY_REWARDS[daily.index]} gold</> : <><Check size={15} /> Claimed today</>}
            </button>
            <p className="fine-print">Come back tomorrow to continue your streak. Day 7 pays 160 gold.</p>
          </Panel>

          <Panel className="quests-card">
            <div className="panel-head">
              <div><div className="kicker">Today's orders</div><h3 className="display">Quests</h3></div>
              <Clock size={16} className="muted" />
            </div>
            <div className="quest-list">
              {QUESTS.map((q) => {
                const progress = Math.min(q.target, s.quests.progress[q.id] ?? 0);
                const claimed = s.quests.claimed.includes(q.id);
                const done = progress >= q.target;
                return (
                  <div key={q.id} className={cx('quest-row', done && 'done', claimed && 'claimed')}>
                    <div className="quest-info">
                      <b>{q.name}</b>
                      <small>{q.desc}</small>
                      <div className="quest-progress"><Bar value={progress} max={q.target} color={done ? 'linear-gradient(90deg,#9fe86b,#5fd7b0)' : 'linear-gradient(90deg,#f6c76a,#ff9d3d)'} /><span>{progress}/{q.target}</span></div>
                    </div>
                    <button
                      className={cx('btn btn-sm', claimed ? 'btn-ghost' : done ? 'btn-gold' : 'btn-ghost')}
                      disabled={claimed || !done}
                      onClick={() => { sfx('buy'); s.claimQuest(q.id); }}
                    >
                      {claimed ? <><Check size={13} /> Done</> : <><Gold amount={q.rewardGold} /></>}
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="fine-print">Quests refresh daily at midnight UTC. Rewards: gold + account XP.</p>
          </Panel>

          <Panel className="race-strip">
            <div className="kicker">Race mastery</div>
            {(Object.keys(RACE_INFO) as (keyof typeof RACE_INFO)[]).map((race) => {
              const info = RACE_INFO[race];
              const xp = s.mastery[race] ?? 0;
              return (
                <button key={race} className="race-strip-row" onClick={() => go('collection')}>
                  <span className="race-dot" style={{ background: info.color }} />
                  <span className="race-strip-name">{info.name}</span>
                  <span className="race-strip-xp">{xp} XP</span>
                  <span className="race-strip-arrow"><ChevronRight size={14} /></span>
                </button>
              );
            })}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
