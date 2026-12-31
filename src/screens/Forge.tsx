import { useState } from 'react';
import {
  Award, BookOpen, Check, CheckCircle2, Coins, Crown, Dice5, Flame, Gem, Heart, Info, Lock, Shield, Sparkles, Swords, Trophy, Users, Zap,
} from 'lucide-react';
import { useGame, achievementProgress } from '../state/store';
import { ACHIEVEMENTS, DAILY_REWARDS, QUESTS, THEMES, UPGRADES, dailyPreview, getTeamSize, levelInfo } from '../game/progression';
import { ARTIFACTS, ARTIFACT_MAP } from '../game/artifacts';
import { RACE_INFO, RARITY_COLOR, RARITY_LABEL } from '../game/units';
import { ArtIcon, Bar, Gold, PageHead, Panel, RarityTag, cx } from '../components/ui';
import { sfx } from '../lib/sfx';

const UP_ICON: Record<string, typeof Users> = { users: Users, heart: Heart, coins: Coins, book: BookOpen, dice: Dice5 };
const ACH_ICON: Record<string, typeof Award> = { swords: Swords, sparkles: Sparkles, flag: Crown, crown: Crown, book: BookOpen, trophy: Trophy, medal: Trophy, vortex: Flame, shield: Shield, gem: Gem };

export function ForgeScreen() {
  const s = useGame();
  const lvl = levelInfo(s.xp);
  const daily = dailyPreview(s.daily);
  const teamSize = getTeamSize(s.upgrades);
  const [tab, setTab] = useState<'upgrades' | 'achievements'>('upgrades');

  return (
    <div className="page forge-page">
      <PageHead
        kicker="The Forge & Vault"
        title="Grow Stronger"
        sub="Permanent upgrades, relics, daily orders, achievements and arena themes. Everything here stays with your account forever."
        right={
          <div className="forge-head-right">
            <div className="forge-level">
              <span className="kicker">Commander level</span>
              <b className="display">{lvl.level}</b>
              <Bar value={lvl.into} max={lvl.need} color="linear-gradient(90deg,#f6c76a,#ff9d3d)" />
              <small>{Math.round(lvl.into)} / {lvl.need} XP</small>
            </div>
            <div className="power-pill big"><Coins size={17} /> {s.gold} <span>gold</span></div>
          </div>
        }
      />

      <div className="forge-grid">
        <div className="forge-main">
          <Panel className="upgrades-panel">
            <div className="panel-head">
              <div><div className="kicker">Permanent upgrades</div><h3 className="display">Forge Upgrades</h3></div>
              <span className="fine-print inline">Warband size {teamSize}/7 · these bonuses apply to every run</span>
            </div>
            <div className="upgrade-list">
              {UPGRADES.map((u) => {
                const Icon = UP_ICON[u.icon] ?? Sparkles;
                const level = s.upgrades[u.id] ?? 0;
                const maxed = level >= u.levels.length;
                const next = u.levels[level];
                const afford = !!next && s.gold >= next.cost;
                return (
                  <div key={u.id} className={cx('upgrade-card', maxed && 'maxed')}>
                    <span className="upgrade-icon"><Icon size={22} /></span>
                    <div className="upgrade-info">
                      <div className="upgrade-title"><b>{u.name}</b>
                        <span className="upgrade-pips">{[0, 1, 2].slice(0, u.levels.length).map((i) => <i key={i} className={i < level ? 'on' : ''} />)}</span>
                        <span className="upgrade-level">Level {level}/{u.levels.length}</span>
                      </div>
                      <p>{u.desc}</p>
                      <small>{maxed ? 'Fully upgraded.' : `Next: ${next.desc}`}</small>
                    </div>
                    <button className={cx('btn', maxed ? 'btn-ghost' : afford ? 'btn-gold' : 'btn-ghost')} disabled={maxed || !afford} onClick={() => { sfx('buy'); s.buyUpgrade(u.id); }}>
                      {maxed ? <><Check size={15} /> Maxed</> : <><Gold amount={next.cost} /></>}
                    </button>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel className="relic-vault-panel">
            <div className="panel-head">
              <div><div className="kicker">Relic vault</div><h3 className="display">Artifacts for Gold</h3></div>
              <span className="fine-print inline"><Info size={13} /> Equip relics on creatures in the Warband builder</span>
            </div>
            <div className="relic-vault-grid">
              {ARTIFACTS.map((art) => {
                const owned = s.artifacts[art.id] ?? 0;
                const afford = s.gold >= art.cost;
                return (
                  <div key={art.id} className={cx('relic-vault-card', !afford && 'cant-afford')} style={{ ['--rar' as string]: RARITY_COLOR[art.rarity] }}>
                    <div className="relic-vault-head">
                      <ArtIcon artifact={art} size={22} />
                      <div><b>{art.name}</b><RarityTag rarity={art.rarity} /></div>
                      {owned > 0 && <span className="owned-count">×{owned}</span>}
                    </div>
                    <p>{art.desc}</p>
                    <button className={cx('btn btn-sm', afford ? 'btn-gold' : 'btn-ghost')} style={{ width: '100%' }} disabled={!afford} onClick={() => { sfx('buy'); s.buyRelicWithGold(art.id); }}>
                      <Gold amount={art.cost} /> {owned > 0 ? 'Buy another' : 'Add to satchel'}
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="fine-print">Relics are permanent and shared by every warband preset. Duplicate relics let you equip the same bonus on multiple creatures.</p>
          </Panel>

          <Panel className="themes-panel">
            <div className="panel-head">
              <div><div className="kicker">Cosmetics</div><h3 className="display">Arena Themes</h3></div>
              <span className="fine-print inline"><Info size={13} /> Changes the 3D arena you fight and preview in</span>
            </div>
            <div className="theme-grid">
              {THEMES.map((t) => {
                const owned = s.cosmetics.owned.includes(t.id);
                const active = s.cosmetics.activeTheme === t.id;
                const afford = s.gold >= t.price;
                return (
                  <div key={t.id} className={cx('theme-card', active && 'active', !owned && 'locked')} style={{ ['--t-bg' as string]: t.bgTop, ['--t-bg2' as string]: t.bgBottom, ['--t-glow' as string]: t.glow, ['--t-rim' as string]: t.rim, ['--t-ground' as string]: t.ground }}>
                    <div className="theme-swatch">
                      <div className="theme-swatch-ground" />
                      <div className="theme-swatch-ring" />
                      <div className={cx('theme-swatch-orb', active && 'pulse')} />
                      {active && <span className="theme-active-tag"><Check size={12} /> Equipped</span>}
                    </div>
                    <div className="theme-info">
                      <b>{t.name}</b>
                      <p>{t.desc}</p>
                      <div className="theme-foot">
                        <span className="fine-print inline">{owned ? 'Owned' : 'Premium arena skin'}</span>
                        <button
                          className={cx('btn btn-sm', active ? 'btn-ghost' : owned ? 'btn-primary' : afford ? 'btn-gold' : 'btn-ghost')}
                          disabled={active || (!owned && !afford)}
                          onClick={() => { sfx('buy'); if (owned) s.equipTheme(t.id); else s.buyTheme(t.id); }}
                        >
                          {active ? <><Check size={13} /> In use</> : owned ? 'Equip' : <><Gold amount={t.price} /></>}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>

        <aside className="forge-side">
          <Panel className="daily-card">
            <div className="panel-head">
              <div><div className="kicker">Daily tribute</div><h3 className="display">Login Reward</h3></div>
              <span className="streak-badge"><Flame size={13} /> {s.daily.streak} day streak</span>
            </div>
            <div className="daily-strip">
              {DAILY_REWARDS.map((r, i) => (
                <div key={i} className={cx('daily-cell', i === daily.index && 'current', i < daily.index && 'done')}>
                  <span>D{i + 1}</span><b>{r}</b>
                </div>
              ))}
            </div>
            <button className={cx('btn', daily.canClaim ? 'btn-gold' : 'btn-ghost')} style={{ width: '100%' }} disabled={!daily.canClaim} onClick={() => { sfx('buy'); s.claimDaily(); }}>
              {daily.canClaim ? <>Claim {DAILY_REWARDS[daily.index]} gold (day {daily.nextDay})</> : <><Check size={15} /> Claimed today</>}
            </button>
          </Panel>

          <Panel className="forge-tabs-panel">
            <div className="forge-tab-row">
              <button className={cx('tab-btn', tab === 'upgrades' && 'active')} onClick={() => setTab('upgrades')}><Zap size={14} /> Today's Quests</button>
              <button className={cx('tab-btn', tab === 'achievements' && 'active')} onClick={() => setTab('achievements')}><Trophy size={14} /> Achievements</button>
            </div>
            {tab === 'upgrades' ? (
              <div className="quest-list">
                {QUESTS.map((q) => {
                  const progress = Math.min(q.target, s.quests.progress[q.id] ?? 0);
                  const claimed = s.quests.claimed.includes(q.id);
                  const done = progress >= q.target;
                  return (
                    <div key={q.id} className={cx('quest-row', done && 'done', claimed && 'claimed')}>
                      <div className="quest-info">
                        <b>{q.name}</b>
                        <small>{q.desc} · reward {q.rewardGold} gold + {q.rewardXp} XP</small>
                        <div className="quest-progress"><Bar value={progress} max={q.target} color={done ? 'linear-gradient(90deg,#9fe86b,#5fd7b0)' : 'linear-gradient(90deg,#f6c76a,#ff9d3d)'} /><span>{progress}/{q.target}</span></div>
                      </div>
                      <button className={cx('btn btn-sm', claimed ? 'btn-ghost' : done ? 'btn-gold' : 'btn-ghost')} disabled={claimed || !done} onClick={() => { sfx('buy'); s.claimQuest(q.id); }}>
                        {claimed ? <Check size={14} /> : 'Claim'}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="achievement-list">
                {ACHIEVEMENTS.map((a) => {
                  const icon = ACH_ICON[a.icon] ?? Award;
                  const Icon = icon;
                  const { value, target } = achievementProgress(s, a.id);
                  const claimed = s.achievementsClaimed.includes(a.id);
                  const done = value >= target;
                  return (
                    <div key={a.id} className={cx('achievement-row', done && 'done', claimed && 'claimed')}>
                      <span className="achievement-icon"><Icon size={18} /></span>
                      <div className="achievement-info">
                        <b>{a.name}</b>
                        <small>{a.desc}</small>
                        <div className="quest-progress"><Bar value={Math.min(value, target)} max={target} color={done ? 'linear-gradient(90deg,#9fe86b,#5fd7b0)' : 'linear-gradient(90deg,#b78cff,#7fe3ff)'} /><span>{Math.min(value, target)}/{target}</span></div>
                      </div>
                      {claimed ? (
                        <span className="achievement-claimed"><CheckCircle2 size={16} /> Claimed</span>
                      ) : (
                        <button className={cx('btn btn-sm', done ? 'btn-gold' : 'btn-ghost')} disabled={!done} onClick={() => { sfx('buy'); s.claimAchievement(a.id); }} title={`Reward: ${a.rewardGold} gold`}>
                          {done ? <><Gold amount={a.rewardGold} /></> : <Lock size={13} />}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <p className="fine-print">Achievements are permanent account milestones. Quests reset each day at midnight UTC.</p>
          </Panel>

          <Panel className="forge-note">
            <Sparkles size={20} />
            <div>
              <b>Account level {lvl.level}</b>
              <p>Higher levels unlock rarer creatures in the War Camp shop: rare at level 2, epic at level 4 and legendary at level 6. XP comes from every battle, win or lose.</p>
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
