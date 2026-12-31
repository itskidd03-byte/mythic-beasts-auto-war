import { useEffect, useRef, useState } from 'react';
import {
  BookOpen, CircleCheck, CircleHelp, Coins, Crown, FlaskConical, Hammer, Home, Info, Map, Settings, Shield, SlidersHorizontal, Sparkles, Swords, Trophy, Users, X, Flame, Zap, Heart,
} from 'lucide-react';
import { useGame } from './state/store';
import { dailyPreview, getTeamSize, levelInfo } from './game/progression';
import { RACE_INFO, RACE_ORDER } from './game/units';
import { warbandPower } from './game/team';
import { isOnlineConfigured } from './lib/online';
import { setSfxEnabled, sfx } from './lib/sfx';
import { Bar, Modal, RaceCrest, cx } from './components/ui';
import { HomeScreen } from './screens/Home';
import { CampaignScreen } from './screens/Campaign';
import { ArenaScreen } from './screens/Arena';
import { WarbandScreen } from './screens/Warband';
import { CollectionScreen } from './screens/Collection';
import { ForgeScreen } from './screens/Forge';
import { SettingsScreen } from './screens/Settings';
import { BattleScreen } from './screens/Battle';
import type { Screen } from './game/types';
import type { LucideIcon } from 'lucide-react';

const NAV: { id: Screen; label: string; icon: LucideIcon; short: string }[] = [
  { id: 'home', label: 'Home', icon: Home, short: 'Home' },
  { id: 'campaign', label: 'Campaign', icon: Map, short: 'Campaign' },
  { id: 'arena', label: 'Arena', icon: Trophy, short: 'Arena' },
  { id: 'warband', label: 'Warband', icon: Users, short: 'Warband' },
  { id: 'collection', label: 'Collection', icon: BookOpen, short: 'Collection' },
  { id: 'forge', label: 'Forge', icon: Hammer, short: 'Forge' },
  { id: 'settings', label: 'Settings', icon: Settings, short: 'Settings' },
];

function Crest({ size = 44 }: { size?: number }) {
  return (
    <svg className="crest-logo" width={size} height={size * 1.08} viewBox="0 0 48 52" aria-hidden="true">
      <defs>
        <linearGradient id="crestGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe6a8" />
          <stop offset="55%" stopColor="#f0b95a" />
          <stop offset="100%" stopColor="#a66a22" />
        </linearGradient>
        <linearGradient id="crestShield" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#263449" />
          <stop offset="100%" stopColor="#0d1420" />
        </linearGradient>
      </defs>
      <path d="M24 2 44 8v18c0 12-8.5 20-20 24C12.5 46 4 38 4 26V8Z" fill="url(#crestShield)" stroke="url(#crestGold)" strokeWidth="2.4" />
      <path d="M24 8 39 12v13.5c0 9-6.4 15.4-15 19-8.6-3.6-15-10-15-19V12Z" fill="none" stroke="#f0b95a" strokeWidth="0.8" opacity="0.5" />
      <path d="M14 21c3.3 0 5-1.6 6-4l4 3 4-3c1 2.4 2.7 4 6 4v3.5H14Z" fill="url(#crestGold)" />
      <path d="M24 25c5.4 2.2 8.8 6 9.6 11.2-2-1.4-3.6-1.9-5.2-1.8.2-2.6-.8-4.6-2.6-6.1V40h-3.6V28.3c-1.8 1.5-2.8 3.5-2.6 6.1-1.6-.1-3.2.4-5.2 1.8C15.2 31 18.6 27.2 24 25Z" fill="#ffb347" />
      <circle cx="24" cy="23.5" r="2.2" fill="#fff1c8" />
    </svg>
  );
}

function Toasts() {
  const toasts = useGame((s) => s.toasts);
  const removeToast = useGame((s) => s.removeToast);
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={cx('toast', `toast-${t.tone}`)} onClick={() => removeToast(t.id)} role="status">
          <span className="toast-ico">
            {t.tone === 'success' ? <CircleCheck size={17} /> : t.tone === 'gold' ? <Coins size={17} /> : t.tone === 'danger' ? <X size={17} /> : <Info size={17} />}
          </span>
          <span className="toast-text">{t.text}</span>
        </div>
      ))}
    </div>
  );
}

function HelpContent() {
  return (
    <div className="help-copy">
      <div className="help-lead">
        <Sparkles size={17} />
        <p><b>Mythic Beasts: Auto War</b> is a fantasy auto-battler. You recruit creatures, arrange five to seven of them into a front and back row, and then watch the battle resolve on its own. The decisions are all made before and between fights.</p>
      </div>
      <h4>1 · The core loop</h4>
      <ol>
        <li><b>Start a run</b> from the Campaign screen (a kingdom) or the Endless Rift. A run costs no gold and ends when you clear the kingdom, fall in the Rift, or lose all hearts.</li>
        <li><b>Shop at the War Camp.</b> Each offer is one creature or one relic. Buy with gold; reroll for a small cost; lock offers so they survive the next battle.</li>
        <li><b>Merge three identical copies.</b> Three copies of the same creature at the same star merge into a ★★ version with +55% base stats and stronger abilities. Three ★★ merge into ★★★.</li>
        <li><b>Evolve your creatures.</b> The War Camp sells Stage I forms of 300 species. Battles give deployed creatures evolution XP and give you Evolution Motes (also found in victory chests). In the Warband screen, spend both to evolve a creature into Stage II and later Stage III. Each stage is a new 3D creature with its own body plan, role, abilities and animations; star rank, relic and identity carry over.</li>
        <li><b>Arrange your battle line</b> in the Warband builder. Slots 1–3 are the front row; the back row holds up to four. Click a creature, then another slot to swap; select a reserve creature and click a warband slot to deploy it.</li>
        <li><b>Fight.</b> Press the battle button. Your formation fights automatically at 30 Hz. Use 1×/2×/4× speed, pause, drag to orbit the camera and scroll or pinch to zoom.</li>
      </ol>
      <h4>2 · Reading a battle</h4>
      <ul>
        <li><b>Tanks</b> stand in front and draw attacks. <b>Assassins</b> jump to the enemy back row. <b>Rangers and casters</b> keep distance. <b>Healers</b> mend the most injured ally.</li>
        <li><b>Races:</b> {RACE_ORDER.map((r, i) => <span key={r}><b style={{ color: RACE_INFO[r].color }}>{RACE_INFO[r].name}</b>{i === RACE_ORDER.length - 1 ? '' : ', '}</span>)}. Each race has its own passive and a two-tier team synergy at 2 and 4 creatures of that race.</li>
        <li><b>Counters:</b> each race deals +12% damage to the race it beats and takes +12% more from the race that beats it. {RACE_ORDER.map((r) => `${RACE_INFO[r].name} → ${RACE_INFO[RACE_INFO[r].beats].name}`).join(' · ')}.</li>
        <li><b>Relics</b> add lifesteal, crit, thorns, shields, revives, burn, dodge and more. Buy them in the War Camp shop, the Forge, or find them in victory chests, then equip them in the Warband builder.</li>
        <li><b>Bosses</b> are multi-phase. When a boss crosses a health threshold it announces a new phase, gains new effects and shakes the arena.</li>
      </ul>
      <h4>3 · Modes</h4>
      <ul>
        <li><b>Campaign:</b> six kingdoms in order. Each has a skirmish, two elite stages with modifiers, and a boss. Clearing a boss unlocks the next kingdom. Losing costs one heart; at zero hearts the run ends, but your creatures, gold, relics and upgrades remain.</li>
        <li><b>Endless Rift:</b> one endless sequence of waves with a new global rule every wave and a boss every fifth wave. Your best wave is recorded.</li>
        <li><b>Ranked Arena (real async PvP):</b> your warband is posted as a defense. Matchmaking picks real posted commanders near your rating. The battle uses their exact saved formation, runs deterministically on your device, and reports the seed, both formations and the result to the arena server, which updates both ratings. If no other commander has posted a team yet, the rival list is empty — there are no fake bot rivals. Recent arena matches can be replayed from the chronicle.</li>
      </ul>
      <h4>4 · Progression</h4>
      <ul>
        <li><b>Account level:</b> battle XP raises your level and unlocks rarer Stage I forms in the shop (rare at 2, epic at 3, legendary at 5). Every Stage I form of the 300 species is available by level 5. Stage II and III forms are only reached by evolving.</li>
        <li><b>Race mastery:</b> battles give mastery XP to the races you deploy. Each mastery rank gives +2% to that race's creatures, up to Mythic.</li>
        <li><b>Forge:</b> permanent upgrades (team size, hearts, gold, XP, reroll cost), relics, arena themes, daily rewards, daily quests and account achievements.</li>
        <li><b>Arena tiers:</b> Bronze 1000, Silver 1100, Gold 1250, Platinum 1400, Diamond 1550, Mythic 1750. Each tier has a one-time season gold reward.</li>
      </ul>
      <h4>5 · Saving progress</h4>
      <p>Progress is saved automatically in this browser's local storage. Your arena identity is a device-generated secret kept in that save; the arena server stores only its hash. Clearing browser data or using a different browser creates a new commander identity.</p>
      <h4>6 · Controls</h4>
      <ul>
        <li><b>Touch:</b> drag to orbit the arena, pinch with two fingers to zoom, tap UI buttons normally. In battle, use the speed buttons and pause in the top bar.</li>
        <li><b>Mouse / keyboard:</b> drag to orbit, mouse wheel to zoom, Enter/Space on focused cards and slots, Escape closes dialogs.</li>
      </ul>
    </div>
  );
}

export default function App() {
  const screen = useGame((s) => s.screen);
  const s = useGame();
  const [helpOpen, setHelpOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const inited = useRef(false);

  useEffect(() => {
    setSfxEnabled(s.settings.sound);
  }, [s.settings.sound]);

  useEffect(() => {
    if (screen !== 'battle') window.scrollTo(0, 0);
  }, [screen]);

  useEffect(() => {
    if (inited.current) return;
    inited.current = true;
    const st = useGame.getState();
    st.ensureFreshDay();
    if (isOnlineConfigured && st.online.playerId && st.online.secret) void st.restoreArena();
  }, []);

  if (screen === 'battle') {
    return (
      <>
        <BattleScreen />
        <Toasts />
      </>
    );
  }

  const lvl = levelInfo(s.xp);
  const dailyReady = dailyPreview(s.daily).canClaim;
  const teamSize = getTeamSize(s.upgrades);
  const power = warbandPower(s.team, teamSize);
  const run = s.campaign.run;
  const nav = (id: Screen) => {
    sfx('click');
    setMoreOpen(false);
    s.go(id);
  };
  const openHelp = () => {
    sfx('click');
    setMoreOpen(false);
    setHelpOpen(true);
  };
  const mainTabs: Screen[] = ['home', 'campaign', 'arena', 'warband'];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => nav('home')}>
          <Crest />
          <span className="brand-text">
            <b className="display">Mythic Beasts</b>
            <span>Auto War</span>
          </span>
        </button>

        <nav className="side-nav" aria-label="Main navigation">
          <div className="side-nav-label">War Room</div>
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            return (
              <button key={item.id} className={cx('nav-item', active && 'active')} onClick={() => nav(item.id)} aria-current={active ? 'page' : undefined}>
                <Icon size={19} />
                <span>{item.label}</span>
                {item.id === 'campaign' && run && <i className="nav-dot" title="Active run" />}
                {item.id === 'forge' && dailyReady && <i className="nav-dot gold" title="Daily reward ready" />}
              </button>
            );
          })}
        </nav>

        <div className="side-profile">
          <div className="side-profile-top">
            <span className="mini-crest" style={{ ['--tier' as string]: '#f0b95a' }}><Crown size={16} /></span>
            <div>
              <b>{s.name}</b>
              <small>Level {lvl.level} Commander</small>
            </div>
            <span className="side-power"><Zap size={12} /> {power.toLocaleString()}</span>
          </div>
          <Bar value={lvl.into} max={lvl.need} color="linear-gradient(90deg,#f6c76a,#ff9d3d)" />
          <div className="side-profile-foot">
            <span>{Math.round(lvl.into)} / {lvl.need} XP</span>
            <span>{run ? <><Flame size={11} /> Run active</> : 'Ready for battle'}</span>
          </div>
        </div>

        <div className="side-foot">
          <button className="side-help" onClick={openHelp}><CircleHelp size={17} /> Field guide</button>
          <div className="side-version">Season I · Emberfall · v1.0</div>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <button className="topbar-brand" onClick={() => nav('home')}>
            <Crest size={30} />
            <b className="display">Mythic Beasts <span>Auto War</span></b>
          </button>
          <div className="topbar-left">
            {run && (
              <button className="top-chip run" onClick={() => nav('campaign')}>
                <Flame size={14} />
                <span>{run.mode === 'endless' ? `Endless · Wave ${run.stage}` : `Campaign · Stage ${run.stage}`}</span>
                <span className="chip-hearts">{Array.from({ length: run.maxHearts }).map((_, i) => <Heart key={i} size={11} fill={i < run.hearts ? 'currentColor' : 'none'} className={i < run.hearts ? 'on' : 'off'} />)}</span>
              </button>
            )}
            {dailyReady && (
              <button className="top-chip gold" onClick={() => nav('forge')}>
                <Sparkles size={14} /> Daily reward ready
              </button>
            )}
            {!run && !dailyReady && (
              <span className="top-greeting">Welcome back, <b>{s.name}</b>. The crowns are watching.</span>
            )}
          </div>
          <div className="topbar-right">
            <button className="res-chip motes" onClick={() => nav('warband')} title="Evolution Motes — spend them with evolution XP in the Warband screen to evolve creatures">
              <span className="res-ico"><FlaskConical size={16} /></span>
              <b>{s.motes.toLocaleString()}</b>
              <span className="res-label">Motes</span>
            </button>
            <button className="res-chip gold" onClick={() => nav('forge')} title="Gold — earn more in battles and spend it in the War Camp or Forge">
              <span className="res-ico"><Coins size={16} /></span>
              <b>{s.gold.toLocaleString()}</b>
              <span className="res-label">Gold</span>
            </button>
            <button className="res-chip level" onClick={() => nav('forge')} title="Commander level — unlocks rarer creatures">
              <span className="res-ico"><Crown size={16} /></span>
              <b>{lvl.level}</b>
              <span className="res-label">Level</span>
              <span className="res-mini-bar"><i style={{ width: `${Math.round(lvl.progress * 100)}%` }} /></span>
            </button>
            <button className="icon-btn top-help" onClick={openHelp} aria-label="Open field guide"><CircleHelp size={19} /></button>
          </div>
        </header>

        <main className="content" id="main-content">
          {screen === 'home' && <HomeScreen onHelp={openHelp} />}
          {screen === 'campaign' && <CampaignScreen />}
          {screen === 'arena' && <ArenaScreen />}
          {screen === 'warband' && <WarbandScreen />}
          {screen === 'collection' && <CollectionScreen />}
          {screen === 'forge' && <ForgeScreen />}
          {screen === 'settings' && <SettingsScreen onHelp={openHelp} />}
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {mainTabs.map((id) => {
          const item = NAV.find((n) => n.id === id)!;
          const Icon = item.icon;
          const active = screen === id;
          return (
            <button key={id} className={cx('bnav-item', active && 'active')} onClick={() => nav(id)} aria-current={active ? 'page' : undefined}>
              <span className="bnav-ico"><Icon size={20} />{id === 'campaign' && run && <i className="nav-dot" />}{id === 'arena' && dailyReady && <i className="nav-dot gold" />}</span>
              <span>{item.short}</span>
            </button>
          );
        })}
        <button className={cx('bnav-item', ['collection', 'forge', 'settings'].includes(screen) && 'active')} onClick={() => { sfx('click'); setMoreOpen(true); }} aria-label="More destinations">
          <span className="bnav-ico"><SlidersHorizontal size={20} /></span>
          <span>More</span>
        </button>
      </nav>

      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="More">
        <div className="more-grid">
          {NAV.filter((n) => ['collection', 'forge', 'settings'].includes(n.id)).map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.id} className={cx('more-item', screen === item.id && 'active')} onClick={() => nav(item.id)}>
                <span className="more-ico"><Icon size={20} /></span>
                <span><b>{item.label}</b><small>{item.id === 'collection' ? `${s.discovered.length}/900 forms discovered` : item.id === 'forge' ? `Upgrades, relics, themes & quests${dailyReady ? ' · daily ready!' : ''}` : 'Sound, graphics, arena identity & reset'}</small></span>
                {item.id === 'forge' && dailyReady && <i className="nav-dot gold" />}
              </button>
            );
          })}
          <button className="more-item" onClick={openHelp}>
            <span className="more-ico"><CircleHelp size={20} /></span>
            <span><b>Field Guide</b><small>How battles, merging, synergies and ranked arena work</small></span>
          </button>
        </div>
        <div className="more-profile">
          <span className="mini-crest"><Crown size={16} /></span>
          <div><b>{s.name}</b><small>Level {lvl.level} · {s.gold} gold · {power.toLocaleString()} power</small></div>
        </div>
      </Modal>

      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title={<span className="help-title"><Swords size={20} /> Field Guide</span>} wide>
        <HelpContent />
      </Modal>

      <Toasts />
    </div>
  );
}
