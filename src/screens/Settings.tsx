import { useState } from 'react';
import {
  Check, CircleHelp, Coins, Globe, Info, RefreshCw, Shield, SlidersHorizontal, Sparkles, Trash2, Trophy, Volume2, VolumeX, Zap,
} from 'lucide-react';
import { useGame } from '../state/store';
import { PageHead, Panel, cx } from '../components/ui';
import { getArenaTier } from '../game/progression';
import { isOnlineConfigured } from '../lib/online';
import { sfx } from '../lib/sfx';

const QUALITIES: { id: 'auto' | 'low' | 'medium' | 'high'; label: string; desc: string }[] = [
  { id: 'auto', label: 'Adaptive', desc: 'Starts sharp and lowers resolution or shadows if the frame rate drops.' },
  { id: 'low', label: 'Low', desc: 'Fastest option for older Android phones. No shadows, lower resolution.' },
  { id: 'medium', label: 'Medium', desc: 'Balanced. Capped resolution and soft shadows.' },
  { id: 'high', label: 'High', desc: 'Full resolution and soft shadows for desktop and strong devices.' },
];

export function SettingsScreen({ onHelp }: { onHelp: () => void }) {
  const s = useGame();
  const [resetOpen, setResetOpen] = useState(false);
  const rating = s.online.profile?.rating ?? 1000;
  const tier = getArenaTier(rating);

  return (
    <div className="page settings-page">
      <PageHead kicker="Settings" title="Preferences" sub="Tune the experience, manage your arena identity, or start your local progress over." />

      <div className="settings-grid">
        <div className="settings-main">
          <Panel>
            <div className="panel-head"><div><div className="kicker">Audio</div><h3 className="display">Sound</h3></div><Volume2 size={18} className="muted" /></div>
            <div className="setting-row">
              <div><b>Sound effects</b><p>Battle hits, abilities, purchases and UI cues are synthesised in your browser. No audio files are downloaded.</p></div>
              <button className={cx('toggle', s.settings.sound && 'on')} role="switch" aria-checked={s.settings.sound} aria-label="Toggle sound effects" onClick={() => { s.setSetting('sound', !s.settings.sound); sfx('click'); }}>
                <span>{s.settings.sound ? <Volume2 size={15} /> : <VolumeX size={15} />}</span>
              </button>
            </div>
          </Panel>

          <Panel>
            <div className="panel-head"><div><div className="kicker">Graphics</div><h3 className="display">3D Quality</h3></div><SlidersHorizontal size={18} className="muted" /></div>
            <div className="quality-grid">
              {QUALITIES.map((q) => (
                <button key={q.id} className={cx('quality-card', s.settings.quality === q.id && 'active')} onClick={() => { s.setSetting('quality', q.id); sfx('click'); }}>
                  <div className="quality-head"><b>{q.label}</b>{s.settings.quality === q.id && <Check size={15} />}</div>
                  <p>{q.desc}</p>
                </button>
              ))}
            </div>
            <div className="setting-row">
              <div><b>Camera shake</b><p>Adds impact shake on critical hits, powerful abilities, boss phases and boss defeats.</p></div>
              <button className={cx('toggle', s.settings.cameraShake && 'on')} role="switch" aria-checked={s.settings.cameraShake} aria-label="Toggle camera shake" onClick={() => { s.setSetting('cameraShake', !s.settings.cameraShake); sfx('click'); }}>
                <span>{s.settings.cameraShake ? <Zap size={15} /> : <Shield size={15} />}</span>
              </button>
            </div>
            <p className="fine-print">Battles render with Three.js. Quality changes apply the next time a 3D scene starts (battle, warband preview or home).</p>
          </Panel>

          <Panel>
            <div className="panel-head"><div><div className="kicker">Controls</div><h3 className="display">How to Play</h3></div><CircleHelp size={18} className="muted" /></div>
            <div className="guide-mini">
              <div><span className="guide-num">1</span><div><b>Build a warband</b><p>Buy creatures from the War Camp shop during a run. Three identical creatures merge automatically into a ★★ upgrade, and three ★★ become ★★★.</p></div></div>
              <div><span className="guide-num">2</span><div><b>Position your formation</b><p>Front row takes the first hits; back row is safer for archers, casters and healers. Assassins leap past the front line to hunt the back row.</p></div></div>
              <div><span className="guide-num">3</span><div><b>Fight automatically, adapt between battles</b><p>Battles run on their own at 30 Hz. Speed them up, pause, or orbit and zoom the camera. Between battles, spend gold and adjust your formation in the Warband builder.</p></div></div>
              <div><span className="guide-num">4</span><div><b>Climb the arena</b><p>Enter the arena to publish your defense warband. Challenge real posted rivals, climb tiers, and replay any recorded match from the chronicle.</p></div></div>
            </div>
            <button className="btn btn-primary" onClick={onHelp}><CircleHelp size={15} /> Open full guide</button>
          </Panel>
        </div>

        <aside className="settings-side">
          <Panel className="identity-panel">
            <div className="panel-head"><div><div className="kicker">Arena identity</div><h3 className="display">Commander Profile</h3></div><Globe size={18} className="muted" /></div>
            <div className="identity-row"><span>Local commander</span><b>{s.name}</b></div>
            <div className="identity-row"><span>Online arena</span><b className={isOnlineConfigured ? 'ok' : 'bad'}>{isOnlineConfigured ? 'Connected' : 'Not configured'}</b></div>
            {s.online.profile ? (
              <>
                <div className="identity-row"><span>Arena name</span><b>{s.online.profile.name}</b></div>
                <div className="identity-row"><span>Rating</span><b><Trophy size={13} /> {rating} · {tier.name}</b></div>
                <div className="identity-row"><span>Record</span><b>{s.online.profile.wins}W · {s.online.profile.losses}L</b></div>
                <div className="identity-row"><span>Defense power</span><b><Zap size={13} /> {s.online.profile.power.toLocaleString()}</b></div>
              </>
            ) : (
              <p className="muted small">You have not entered the online arena from this browser yet. Enter from the Arena screen to post your first defense warband.</p>
            )}
            <div className="identity-note"><Shield size={15} /><p>Your arena account is protected by a secret generated on this device and stored in local browser data. The server only keeps a hash of it. Clearing browser data or switching devices without a transfer loses access to this commander identity.</p></div>
            <button className="btn btn-ghost" style={{ width: '100%' }} onClick={() => { sfx('click'); s.go('arena'); }}><Trophy size={15} /> Open Arena</button>
          </Panel>

          <Panel>
            <div className="panel-head"><div><div className="kicker">Commander stats</div><h3 className="display">Service Record</h3></div><Sparkles size={18} className="muted" /></div>
            <div className="service-grid">
              <div><b>{s.stats.battlesWon}</b><span>Battles won</span></div>
              <div><b>{s.stats.battlesLost}</b><span>Battles lost</span></div>
              <div><b>{s.stats.unitsBought}</b><span>Creatures recruited</span></div>
              <div><b>{s.stats.unitsMerged}</b><span>Merges forged</span></div>
              <div><b>{s.stats.relicsBought}</b><span>Relics acquired</span></div>
              <div><b>{s.stats.goldEarned}</b><span>Gold earned</span></div>
              <div><b>{s.stats.maxStreak}</b><span>Best arena streak</span></div>
              <div><b>{s.discovered.length}/900</b><span>Forms discovered</span></div>
              <div><b>{s.stats.evolutions ?? 0}</b><span>Evolutions performed</span></div>
            </div>
          </Panel>

          <Panel className="danger-panel">
            <div className="panel-head"><div><div className="kicker">Danger zone</div><h3 className="display">Reset Progress</h3></div><Trash2 size={18} className="muted" /></div>
            <p className="muted small">Erases local campaign progress, warband, gold, upgrades, relics, cosmetics, collection, quests, achievements and settings. Your online arena identity and rating are kept. This cannot be undone.</p>
            <button className="btn btn-danger-ghost" style={{ width: '100%' }} onClick={() => { sfx('click'); setResetOpen(true); }}><Trash2 size={15} /> Reset local progress</button>
          </Panel>

          <div className="settings-version">
            <b className="display">Mythic Beasts <span>Auto War</span></b>
            <small>Season I · Emberfall · v1.0</small>
            <small>Built with React, Three.js and a deterministic 30 Hz battle engine.</small>
          </div>
        </aside>
      </div>

      {resetOpen && (
        <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) setResetOpen(false); }}>
          <div className="modal modal-sm">
            <div className="modal-head"><div className="modal-title display">Reset local progress?</div></div>
            <div className="modal-body">
              <p className="muted">This wipes your local account back to a fresh starter warband with 45 gold. Your arena identity and rating stay on the ladder, but your posted defense will still be the old warband until you publish again. This cannot be undone.</p>
            </div>
            <div className="modal-foot">
              <button className="btn btn-ghost" onClick={() => setResetOpen(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => { setResetOpen(false); sfx('error'); s.resetProgress(); }}>Yes, reset everything</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
