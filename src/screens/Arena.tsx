import { useEffect, useState } from 'react';
import {
  Check, ChevronRight, Clock, Coins, Crown, Flame, Globe, History, Info, Lock, Play, RefreshCw, Shield, Sparkles, Star, Swords, Trophy, Users, Zap,
} from 'lucide-react';
import { useGame } from '../state/store';
import { ARENA_TIERS, SEASON, getArenaTier, getNextArenaTier, getTeamSize } from '../game/progression';
import { sanitizeSnapshot, snapshotPower, snapshotsFromTeam } from '../game/team';
import { UNIT_MAP } from '../game/units';
import { isOnlineConfigured, type RecentMatch, type RivalEntry } from '../lib/online';
import { Bar, Gold, Modal, PageHead, Panel, UnitEmblem, cx } from '../components/ui';
import { sfx } from '../lib/sfx';

function deltaFor(m: RecentMatch): number {
  return m.my_side === 'challenger' ? m.rating_delta : -m.rating_delta;
}

function when(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function RivalCard({ rival, onChallenge, busy }: { rival: RivalEntry; onChallenge: (r: RivalEntry) => void; busy: boolean }) {
  const team = sanitizeSnapshot(rival.team);
  const tier = getArenaTier(rival.rating);
  return (
    <div className="rival-card" style={{ ['--tier' as string]: tier.color }}>
      <div className="rival-tier">
        <span className="rival-tier-badge"><Shield size={16} /></span>
        <span>{tier.name}</span>
      </div>
      <div className="rival-main">
        <div className="rival-name-row">
          <b className="display">{rival.name}</b>
          <span className="rival-rating"><Trophy size={13} /> {rival.rating}</span>
          {rival.streak >= 2 && <span className="rival-streak"><Flame size={12} /> {rival.streak} win streak</span>}
        </div>
        <div className="rival-meta">
          <span><Zap size={12} /> Power {rival.power.toLocaleString()}</span>
          <span><Swords size={12} /> {rival.wins}W · {rival.losses}L</span>
          <span><Users size={12} /> {team.length} creatures</span>
        </div>
        <div className="rival-team">
          {team.map((t, i) => {
            const def = UNIT_MAP[t.unitId];
            return def ? <UnitEmblem key={`${t.unitId}-${i}`} def={def} star={t.star} size="sm" locked={false} /> : null;
          })}
        </div>
      </div>
      <button className="btn btn-primary rival-challenge" disabled={busy} onClick={() => onChallenge(rival)}>
        {busy ? <><RefreshCw size={15} className="spin" /> Preparing…</> : <><Swords size={15} /> Challenge</>}
      </button>
    </div>
  );
}

export function ArenaScreen() {
  const s = useGame();
  const profile = s.online.profile;
  const online = s.online;
  const arena = s.arena;
  const [nameInput, setNameInput] = useState(s.name);
  const [entering, setEntering] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (profile?.name) setNameInput(profile.name);
  }, [profile?.name]);

  useEffect(() => {
    if (online.playerId && online.secret && !arena.loaded && !arena.loading) {
      void s.refreshArena();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const teamSize = getTeamSize(s.upgrades);
  const mySnaps = snapshotsFromTeam(s.team, teamSize);
  const myPower = Math.round(snapshotPower(mySnaps));
  const posted = profile?.team ?? [];
  const key = (arr: { unitId: string; star: number; slot: number }[]) => arr.map((u) => `${u.unitId}:${u.star}@${u.slot}`).join('|');
  const defenseStale = !!profile && (key(posted) !== key(mySnaps) || profile.name !== (nameInput.trim() || profile.name));
  const rating = profile?.rating ?? 1000;
  const tier = getArenaTier(rating);
  const nextTier = getNextArenaTier(rating);
  const tierBase = tier.min;
  const tierNextMin = nextTier?.min ?? tier.min + 250;

  const enterArena = async () => {
    if (entering) return;
    sfx('click');
    setEntering(true);
    try {
      if (online.playerId && online.secret && !profile) {
        await s.initArena();
      } else {
        await s.updateDefense(nameInput.trim() || s.name);
      }
    } finally {
      setEntering(false);
    }
  };

  const publish = async () => {
    if (saving) return;
    sfx('click');
    setSaving(true);
    try {
      await s.updateDefense(nameInput.trim() || s.name);
    } finally {
      setSaving(false);
    }
  };

  const challenge = async (rival: RivalEntry) => {
    if (busyId) return;
    sfx('click');
    setBusyId(rival.id);
    try {
      await s.challengeOpponent(rival);
    } finally {
      setBusyId(null);
    }
  };

  if (!isOnlineConfigured) {
    return (
      <div className="page arena-page">
        <PageHead kicker="Ranked Arena" title="The Emberfall Arena" sub="Real asynchronous battles against other commanders." />
        <Panel className="arena-empty">
          <Globe size={34} />
          <h2 className="display">Online arena is not configured</h2>
          <p>The arena server URL and publishable key were not provided at build time, so ranked play is disabled in this build. Campaign, Endless Rift and local progression are fully playable.</p>
        </Panel>
      </div>
    );
  }

  return (
    <div className="page arena-page">
      <PageHead
        kicker="Ranked Arena · Real async PvP"
        title="The Emberfall Arena"
        sub="Your warband is published as a defense. Matchmaking finds another commander's saved formation, your client runs the deterministic battle, and the server seals the rating change."
        right={<button className="btn btn-ghost btn-sm" onClick={() => setHelpOpen(true)}><Info size={14} /> How ranked works</button>}
      />

      {!profile ? (
        <div className="arena-landing">
          <Panel className="arena-enter">
            <div className="arena-enter-crest"><Trophy size={40} /></div>
            <div className="kicker">Season I · Emberfall</div>
            <h2 className="display">Take your warband to the arena</h2>
            <p>
              The arena is <b>real asynchronous PvP</b>, not simulated bots. When you enter, your current warband is posted as your defense team. You then fight other commanders' posted formations; their teams and yours are simulated with the same deterministic engine, and results update both players' ratings and match history.
            </p>
            <ul className="arena-enter-points">
              <li><Check size={15} /> Every rival on the ladder is a real saved player warband.</li>
              <li><Check size={15} /> If no other commander has posted a defense, the rival list stays honestly empty.</li>
              <li><Check size={15} /> Battles are replayable and seed-verified. No battle is faked.</li>
              <li><Check size={15} /> Your identity is a device-held secret. Keep this browser profile to keep your ladder account.</li>
            </ul>
            <div className="arena-name-row">
              <label htmlFor="arena-name">Commander name</label>
              <input id="arena-name" className="input" value={nameInput} maxLength={24} onChange={(e) => setNameInput(e.target.value)} placeholder="Your arena name" />
              <button className="btn btn-primary btn-lg" onClick={enterArena} disabled={entering || online.loading || mySnaps.length === 0}>
                {entering || online.loading ? <><RefreshCw size={17} className="spin" /> Posting defense…</> : <><Swords size={17} /> Enter the Arena</>}
              </button>
            </div>
            {mySnaps.length === 0 && <p className="warn-note">Recruit at least one creature and deploy it before entering the arena.</p>}
            {online.error && (
              <div className="error-box">
                <b>Could not enter the arena</b>
                <p>{online.error}</p>
                <button className="btn btn-ghost btn-sm" onClick={() => { setEntering(true); void s.initArena().finally(() => setEntering(false)); }}><RefreshCw size={14} /> Try again</button>
              </div>
            )}
            <div className="arena-enter-foot"><Shield size={14} /> Posted defense: {mySnaps.length} creatures · {myPower.toLocaleString()} power</div>
          </Panel>
        </div>
      ) : (
        <>
          <div className="arena-top">
            <Panel className="arena-profile">
              <div className="arena-profile-head">
                <div className="commander-crest" style={{ ['--tier' as string]: tier.color }}><Crown size={26} /></div>
                <div className="commander-id">
                  <div className="kicker">Commander · {SEASON.name}</div>
                  <h2 className="display">{profile.name}</h2>
                  <div className="commander-meta">
                    <span className="tier-tag" style={{ color: tier.color }}><Shield size={13} /> {tier.name} Tier</span>
                    <span><Trophy size={13} /> {profile.rating} rating</span>
                    <span><Swords size={13} /> {profile.wins}W · {profile.losses}L</span>
                    {profile.streak > 0 && <span className="hot"><Flame size={13} /> {profile.streak} streak</span>}
                  </div>
                </div>
                <div className="commander-rating-big">
                  <b className="display">{profile.rating}</b>
                  <span>Rating</span>
                </div>
              </div>
              <div className="tier-progress">
                <div className="tier-progress-labels">
                  <span>{tier.name} · {tierBase}</span>
                  <span>{nextTier ? `${nextTier.name} · ${nextTier.min}` : 'Apex tier'}</span>
                </div>
                <Bar value={rating - tierBase} max={tierNextMin - tierBase} color={`linear-gradient(90deg, ${tier.color2}, ${tier.color})`} height={9} />
                <small>{nextTier ? `${nextTier.min - rating} rating to ${nextTier.name}` : 'You stand at the summit of the arena.'} · best streak {profile.best_streak ?? 0}</small>
              </div>

              <div className="defense-block">
                <div className="defense-head">
                  <div>
                    <div className="kicker">Posted defense warband</div>
                    <b>{posted.length} creatures · {profile.power?.toLocaleString?.() ?? 0} power</b>
                  </div>
                  {defenseStale && <span className="stale-tag"><Info size={13} /> Warband changed — republish</span>}
                </div>
                <div className="defense-emblems">
                  {posted.map((t, i) => {
                    const def = UNIT_MAP[t.unitId];
                    return def ? <UnitEmblem key={`${t.unitId}-${i}`} def={def} star={t.star} size="md" /> : null;
                  })}
                  {posted.length === 0 && <span className="empty-note">No defense posted yet.</span>}
                </div>
                <div className="defense-edit">
                  <input className="input" value={nameInput} maxLength={24} onChange={(e) => setNameInput(e.target.value)} aria-label="Commander name" placeholder="Commander name" />
                  <button className={cx('btn', defenseStale ? 'btn-gold' : 'btn-ghost')} onClick={publish} disabled={saving || mySnaps.length === 0}>
                    {saving ? <><RefreshCw size={15} className="spin" /> Publishing…</> : <><RefreshCw size={15} /> {defenseStale ? 'Publish defense' : 'Republish defense'}</>}
                  </button>
                </div>
                {mySnaps.length === 0 && <p className="warn-note">Your active warband is empty. Deploy a creature in the Warband builder before publishing.</p>}
                <p className="fine-print">Defense battles use your posted formation and the same AI as every auto-battle. When rivals challenge you, their reported results move your rating too.</p>
              </div>
            </Panel>

            <div className="arena-side">
              <Panel className="arena-summary">
                <div className="panel-head"><div><div className="kicker">Your record</div><h3 className="display">Season standing</h3></div><History size={17} className="muted" /></div>
                <div className="summary-grid">
                  <div><b className="display">{profile.wins + profile.losses}</b><span>Battles</span></div>
                  <div><b className="display">{profile.wins ? Math.round((profile.wins / Math.max(1, profile.wins + profile.losses)) * 100) : 0}%</b><span>Win rate</span></div>
                  <div><b className="display">{profile.streak}</b><span>Win streak</span></div>
                  <div><b className="display">{s.stats.peakRating || profile.rating}</b><span>Peak rating</span></div>
                </div>
                <div className="season-line"><Clock size={13} /> {SEASON.name} ends {new Date(SEASON.endsAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</div>
                <div className="season-tiers">
                  {ARENA_TIERS.map((t) => {
                    const eligible = rating >= t.min;
                    const claimed = s.seasonRewardsClaimed.includes(t.id);
                    return (
                      <div key={t.id} className={cx('season-tier', eligible && 'eligible', claimed && 'claimed')} style={{ ['--tier' as string]: t.color }}>
                        <span className="tier-dot" />
                        <span className="tier-name">{t.name}<small>{t.min}+</small></span>
                        <span className="tier-reward"><Coins size={12} /> {t.rewardGold}</span>
                        <button className={cx('btn btn-sm', claimed ? 'btn-ghost' : eligible ? 'btn-gold' : 'btn-ghost')} disabled={!eligible || claimed} onClick={() => { sfx('buy'); s.claimSeasonReward(t.id); }}>
                          {claimed ? 'Claimed' : eligible ? 'Claim' : <Lock size={12} />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </Panel>
              <Panel className="arena-matchmaking-note">
                <Shield size={18} />
                <div>
                  <b>How matchmaking works</b>
                  <p>Rivals are sorted by closest rating from real posted defenses. Each challenge simulates your warband against that exact saved formation. If the ladder has no other posted team yet, no rival is invented.</p>
                </div>
              </Panel>
            </div>
          </div>

          <Panel className="arena-rivals">
            <div className="panel-head">
              <div>
                <div className="kicker">Matchmaking</div>
                <h3 className="display">Rivals near your rating</h3>
              </div>
              <div className="arena-rival-actions">
                <button className="btn btn-ghost btn-sm" onClick={() => { sfx('click'); void s.refreshArena(); }} disabled={arena.loading}>
                  <RefreshCw size={14} className={arena.loading ? 'spin' : ''} /> Refresh
                </button>
                <button className="btn btn-primary" disabled={!arena.rivals.length || !!busyId || arena.loading} onClick={() => { const r = arena.rivals[0]; if (r) void challenge(r); }}>
                  <Swords size={16} /> Quick Match
                </button>
              </div>
            </div>
            {arena.loading && !arena.loaded && (
              <div className="arena-loading"><RefreshCw size={20} className="spin" /> Searching the arena chronicle…</div>
            )}
            {arena.error && (
              <div className="error-box">
                <b>Could not load the arena</b>
                <p>{arena.error}</p>
                <button className="btn btn-ghost btn-sm" onClick={() => { void s.refreshArena(); }}><RefreshCw size={14} /> Retry</button>
              </div>
            )}
            {arena.loaded && !arena.error && arena.rivals.length === 0 && (
              <div className="arena-empty-state">
                <div className="empty-crest"><Users size={32} /></div>
                <h4 className="display">No rival defenses are posted yet</h4>
                <p>
                  Your warband is live on the ladder, but no other commander has published a defense team this season yet. The arena will not invent bot opponents. As soon as another real player enters the arena, their warband appears here and can be challenged.
                </p>
                <div className="empty-actions">
                  <button className="btn btn-ghost" onClick={() => { void s.refreshArena(); }} disabled={arena.loading}><RefreshCw size={15} className={arena.loading ? 'spin' : ''} /> Check again</button>
                </div>
              </div>
            )}
            {arena.rivals.length > 0 && (
              <div className="rival-list">
                {arena.rivals.map((r) => <RivalCard key={r.id} rival={r} onChallenge={challenge} busy={busyId === r.id} />)}
              </div>
            )}
          </Panel>

          <div className="arena-bottom">
            <Panel className="ladder-panel">
              <div className="panel-head">
                <div><div className="kicker">Top 50</div><h3 className="display">Arena Ladder</h3></div>
                <Trophy size={18} className="muted" />
              </div>
              {arena.ladder.length === 0 ? (
                <div className="empty-note">No commanders are ranked yet this season. Be the first to post a defense.</div>
              ) : (
                <div className="ladder-table">
                  <div className="ladder-row head"><span>#</span><span>Commander</span><span>Tier</span><span>Rating</span><span>W / L</span></div>
                  {arena.ladder.map((row, i) => {
                    const t = getArenaTier(row.rating);
                    const me = row.id === online.playerId;
                    return (
                      <div key={row.id} className={cx('ladder-row', me && 'me')}>
                        <span className="ladder-rank">{i === 0 ? <Crown size={15} /> : i + 1}</span>
                        <span className="ladder-name">{row.name}{me && <em>you</em>}</span>
                        <span style={{ color: t.color }} className="ladder-tier"><Shield size={12} /> {t.name}</span>
                        <span className="ladder-rating">{row.rating}</span>
                        <span className="ladder-wl">{row.wins}/{row.losses}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>

            <Panel className="recent-panel">
              <div className="panel-head">
                <div><div className="kicker">Chronicle</div><h3 className="display">Recent Matches</h3></div>
                <History size={18} className="muted" />
              </div>
              {arena.recent.length === 0 ? (
                <div className="empty-note">No arena matches yet. Challenge a rival above to write the first line of your chronicle.</div>
              ) : (
                <div className="recent-list">
                  {arena.recent.map((m) => {
                    const win = m.my_result === 'win';
                    const oppName = m.my_side === 'challenger' ? m.opponent_name : m.challenger_name;
                    const d = deltaFor(m);
                    const count = m.replay ? sanitizeSnapshot(m.replay.playerUnits).length : 0;
                    const replayUnits = m.replay ? sanitizeSnapshot(m.replay.playerUnits) : [];
                    return (
                      <div key={m.id} className={cx('recent-row', win ? 'win' : 'loss')}>
                        <span className="recent-result">{win ? 'WIN' : 'LOSS'}</span>
                        <div className="recent-info">
                          <b>vs {oppName}</b>
                          <small>{m.my_side === 'challenger' ? 'You challenged' : 'Defended against a challenger'} · {when(m.created_at)}{m.replay ? ` · ${count} creatures` : ''}</small>
                          {m.replay && (
                            <div className="recent-team">
                              {replayUnits.map((t, i) => {
                                const def = UNIT_MAP[t.unitId];
                                return def ? <UnitEmblem key={`${t.unitId}-${i}`} def={def} size="sm" /> : null;
                              })}
                            </div>
                          )}
                        </div>
                        <div className="recent-right">
                          <span className={cx('recent-delta', d >= 0 ? 'pos' : 'neg')}>{d >= 0 ? '+' : ''}{d}</span>
                          <button className="btn btn-ghost btn-sm" disabled={!m.replay} onClick={() => { sfx('click'); s.replayMatch(m); }} title={m.replay ? 'Watch this exact battle again' : 'Replay data is unavailable for this match'}>
                            <Play size={13} /> Replay
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>
          </div>
        </>
      )}

      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="How ranked arena works" wide>
        <div className="help-copy">
          <h4>Real teams, real results</h4>
          <p>Every commander who enters the arena publishes a defense warband to the arena server. When you press Challenge, the app loads that commander's stored formation and simulates the battle on your device with the same deterministic engine used everywhere else. Winning or losing changes your rating and theirs, and the match is added to the chronicle with a replay.</p>
          <h4>Ratings and tiers</h4>
          <p>Everyone starts at 1000 rating in Bronze. Wins against higher-rated rivals earn more; losses against lower-rated rivals cost more. You climb through Bronze, Silver, Gold, Platinum, Diamond and Mythic. Each tier grants a one-time season reward chest of gold, claimable below. Season I ends January 31, 2027.</p>
          <h4>Honesty rules</h4>
          <p>There are no seeded bot rivals. If nobody else has posted a team, the rival list is empty until a real player does. Your defense formation is the exact warband you last published, and rivals battle it with the standard auto-battle AI. Reloading or opening a different browser without your saved identity creates a new commander — the old one stays on the ladder.</p>
          <h4>Replays</h4>
          <p>Each reported match stores the seed and both formations. Replay re-runs the simulation from that exact seed, so it reproduces the original battle.</p>
        </div>
      </Modal>
    </div>
  );
}
