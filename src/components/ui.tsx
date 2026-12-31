import { useEffect, type CSSProperties, type ReactNode } from 'react';
import {
  Award, Check, Clock, Coins, Crown, Feather, Flame, Gem, Heart, Lock, Shield, Skull, Snowflake, Sparkles, Star, Sun, Swords, Trophy, X, Zap,
  type LucideIcon,
} from 'lucide-react';
import type { ArtifactDef, Race, RealmDef, UnitDef } from '../game/types';
import { RACE_INFO, RARITY_COLOR, RARITY_LABEL } from '../game/units';

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

export function Panel({ children, className = '', style, onClick }: { children: ReactNode; className?: string; style?: CSSProperties; onClick?: () => void }) {
  return (
    <section className={`panel ${className}`} style={style} onClick={onClick}>
      {children}
    </section>
  );
}

export function PageHead({ kicker, title, sub, right }: { kicker?: string; title: string; sub?: string; right?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        {kicker && <div className="kicker">{kicker}</div>}
        <h1 className="display">{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {right && <div className="page-head-right">{right}</div>}
    </header>
  );
}

const RACE_GLYPH: Record<Race, ReactNode> = {
  orc: (
    <>
      <path d="M7 4c-2.4 4-2 9.4 1 13M17 4c2.4 4 2 9.4-1 13" />
      <path d="M8.5 9h7M10 14h4" />
    </>
  ),
  elf: (
    <>
      <path d="M15.5 3.5a8.5 8.5 0 1 0 4 14 7 7 0 0 1-4-14Z" />
      <path d="M12.5 8.4 14 10l-.4 1.9-1.9.4L10 10.7l.6-1.8Z" />
    </>
  ),
  demon: (
    <>
      <path d="M4 5c2 4.5 4.4 4.4 5.6 2.2M20 5c-2 4.5-4.4 4.4-5.6 2.2" />
      <path d="M5 11.5c0 5 3 8 7 8s7-3 7-8" />
      <path d="m8.6 12.5 2.4 1.2M15.4 12.5 13 13.7" />
    </>
  ),
  phantom: (
    <>
      <path d="M6.2 19V10.5a5.8 5.8 0 0 1 11.6 0V19l-2-1.8-1.9 1.8-1.9-1.8-1.9 1.8-1.9-1.8Z" />
      <path d="M9.6 10.8h.02M14.4 10.8h.02" />
    </>
  ),
  dragon: (
    <>
      <path d="m3 18 2.6-10 4 4.8L12 4l2.6 8.8 4-4.8L20 18l-8.2 3Z" />
      <path d="m9.2 15.4 2.8 2 2.8-2" />
    </>
  ),
  golem: (
    <>
      <path d="M12 2.8 19 7v10l-7 4.2L5 17V7Z" />
      <path d="M12 8v8.2M9 11.2l3-3.2 3 3.2" />
    </>
  ),
};

export function RaceIcon({ race, size = 22, className = '' }: { race: Race; size?: number; className?: string }) {
  const info = RACE_INFO[race];
  return (
    <svg className={`race-icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ color: info.color }} aria-hidden="true">
      {RACE_GLYPH[race]}
    </svg>
  );
}

export function RaceCrest({ race, size = 'md' }: { race: Race; size?: 'sm' | 'md' | 'lg' }) {
  const info = RACE_INFO[race];
  return (
    <span className={`race-crest race-crest-${size}`} style={{ ['--rc' as string]: info.color, ['--rc2' as string]: info.color2 }}>
      <RaceIcon race={race} size={size === 'lg' ? 34 : size === 'sm' ? 14 : 22} />
    </span>
  );
}

const ART_ICON: Record<string, LucideIcon> = {
  cup: Trophy, drum: Sparkles, shield: Shield, fang: Zap, feather: Feather, totem: Sparkles, thorn: Flame, heart: Heart,
  snow: Snowflake, charm: Gem, lantern: Sun, crown: Crown, flame: Flame,
};

export function ArtIcon({ artifact, size = 20 }: { artifact: ArtifactDef; size?: number }) {
  const Icon = ART_ICON[artifact.icon] ?? Gem;
  return (
    <span className={`art-icon rarity-${artifact.rarity}`} style={{ color: RARITY_COLOR[artifact.rarity] }}>
      <Icon size={size} />
    </span>
  );
}

export function Stars({ star, size = 'sm' }: { star: number; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`stars stars-${size}`} aria-label={`${star} star`}>
      {[0, 1, 2].map((i) => (
        <Star key={i} size={size === 'lg' ? 18 : size === 'md' ? 14 : 11} className={i < star ? 'star-on' : 'star-off'} fill={i < star ? 'currentColor' : 'none'} />
      ))}
    </span>
  );
}

export function Bar({ value, max, color, className = '', height }: { value: number; max: number; color?: string; className?: string; height?: number }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className={`bar ${className}`} style={{ height }}>
      <span style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

/** Procedural portrait tile: race crest + faction colours, used everywhere a unit is listed. */
export function UnitEmblem({ def, star, size = 'md', locked = false, className = '' }: { def: UnitDef; star?: number; size?: 'sm' | 'md' | 'lg' | 'xl'; locked?: boolean; className?: string }) {
  const v = def.visual;
  return (
    <div
      className={cx('emblem', `emblem-${size}`, `${def.role}`, locked && 'emblem-locked', className)}
      style={{ ['--p' as string]: v.primary, ['--s' as string]: v.secondary, ['--a' as string]: v.accent, ['--g' as string]: v.glow ?? v.accent }}
    >
      <div className="emblem-glow" />
      <div className="emblem-glyph">
        <RaceIcon race={def.race} size={size === 'xl' ? 84 : size === 'lg' ? 56 : size === 'sm' ? 22 : 36} />
      </div>
      <span className="emblem-corner emblem-corner-tl" />
      <span className="emblem-corner emblem-corner-br" />
      {locked && (
        <span className="emblem-lock">
          <Lock size={size === 'sm' ? 12 : 18} />
        </span>
      )}
      {star !== undefined && star > 0 && <span className="emblem-stars"><Stars star={star} size={size === 'sm' ? 'sm' : 'md'} /></span>}
      <span className="emblem-rarity" style={{ background: RARITY_COLOR[def.rarity] }} />
    </div>
  );
}

export function RarityTag({ rarity }: { rarity: UnitDef['rarity'] }) {
  return <span className="rarity-tag" style={{ color: RARITY_COLOR[rarity], borderColor: RARITY_COLOR[rarity] }}>{RARITY_LABEL[rarity]}</span>;
}

export function Modal({ open, onClose, title, children, wide = false, footer }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={cx('modal', wide && 'modal-wide')} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div className="modal-title display">{title}</div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function EmblemRow({ units, size = 'sm', empty = 5 }: { units: { unitId: string; star: number }[]; size?: 'sm' | 'md'; empty?: number }) {
  return (
    <div className="emblem-row">
      {units.map((u, i) => (
        <UnitEmblem key={`${u.unitId}-${i}`} def={UNIT_LOOKUP[u.unitId]} star={u.star} size={size} />
      ))}
      {Array.from({ length: Math.max(0, empty - units.length) }).map((_, i) => (
        <span key={`e${i}`} className={`emblem emblem-${size} emblem-empty`} />
      ))}
    </div>
  );
}

import { UNIT_MAP as UNIT_LOOKUP } from '../game/units';

/** Procedural realm key art built from layered SVG silhouettes, unique to each kingdom. */
export function RealmArt({ realm, className = '' }: { realm: RealmDef; className?: string }) {
  const a = realm.accent;
  const b = realm.accent2;
  const id = realm.id;
  const sky = (
    <>
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={a} stopOpacity="0.55" />
          <stop offset="45%" stopColor={b} stopOpacity="0.22" />
          <stop offset="100%" stopColor="#070a12" stopOpacity="0.1" />
        </linearGradient>
        <radialGradient id={`orb-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff6d8" stopOpacity="0.95" />
          <stop offset="45%" stopColor={a} stopOpacity="0.75" />
          <stop offset="100%" stopColor={a} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="240" fill={`url(#sky-${id})`} />
      <circle cx="305" cy="66" r="62" fill={`url(#orb-${id})`} opacity="0.85" />
      <circle cx="305" cy="66" r={realm.race === 'phantom' ? 26 : 30} fill="#fff3d2" opacity="0.9" />
      {Array.from({ length: 20 }).map((_, i) => (
        <circle key={i} cx={(i * 97 + 31) % 390 + 4} cy={(i * 53 + 11) % 90 + 6} r={i % 4 === 0 ? 1.5 : 1} fill="#fff" opacity={0.35 + (i % 3) * 0.15} />
      ))}
    </>
  );
  const ink = '#0a0d16';
  let scene: ReactNode;
  switch (realm.race) {
    case 'orc':
      scene = (
        <>
          <path d="M0 170 60 128 130 160 200 116 270 150 340 124 400 156 400 240 0 240Z" fill="#1a1012" opacity="0.85" />
          <path d="M0 195 90 168 170 186 250 160 330 184 400 168 400 240 0 240Z" fill={ink} />
          {[40, 80, 120, 280, 320, 360].map((x, i) => (
            <path key={x} d={`M${x} 200 ${x + 8} ${150 - (i % 2) * 14} ${x + 16} 200Z`} fill={ink} />
          ))}
          <path d="M140 196V120h20v76M240 196V120h-20v76" stroke={ink} strokeWidth="8" fill="none" />
          <path d="M136 132h88M180 132v64" stroke={ink} strokeWidth="7" />
          <path d="M150 200 200 168 250 200Z" fill="#3a1410" />
          <path d="M174 200c6-24 18-36 26-36s20 12 26 36Z" fill={ink} />
          <circle cx="194" cy="180" r="4" fill={a} /><circle cx="206" cy="180" r="4" fill={a} />
          <path d="M184 186c0 10 4 12 6 4M216 186c0 10-4 12-6 4" stroke={a} strokeWidth="3" fill="none" />
          <path d="M60 214c20-8 40-8 60 0M280 214c20-8 40-8 60 0" stroke={a} strokeWidth="2" fill="none" opacity="0.6" />
        </>
      );
      break;
    case 'elf':
      scene = (
        <>
          <path d="M0 180 80 150 170 172 250 142 330 168 400 150 400 240 0 240Z" fill="#0a1a1d" opacity="0.8" />
          {[{ x: 56, s: 1 }, { x: 130, s: 0.65 }, { x: 300, s: 0.9 }, { x: 360, s: 0.6 }].map(({ x, s }) => (
            <g key={x} transform={`translate(${x} 0) scale(${s})`}>
              <path d="M0 218V90h14v128Z" fill={ink} />
              <path d="M-44 92c0-34 20-58 30-70 10 12 30 36 30 70 0 28-16 46-30 46s-30-18-30-46Z" fill={ink} />
              <path d="M-30 40c-4-20 6-32 16-40 10 8 20 20 16 40Z" fill="#13313a" />
              <circle cx="-12" cy="106" r="4" fill={a} /><circle cx="18" cy="120" r="3" fill={b} /><circle cx="6" cy="84" r="2.5" fill={a} />
            </g>
          ))}
          <path d="M150 200c34-28 66-28 100 0" stroke={a} strokeWidth="6" fill="none" opacity="0.7" />
          <path d="M196 228V150h8v78Z" fill={ink} />
          <path d="M200 150c-22 0-34-12-38-30 18 6 30 14 38 30ZM200 150c22 0 34-12 38-30-18 6-30 14-38 30Z" fill={a} opacity="0.85" />
          <ellipse cx="200" cy="228" rx="52" ry="7" fill={a} opacity="0.22" />
        </>
      );
      break;
    case 'demon':
      scene = (
        <>
          <path d="M0 188 40 150 70 176 110 118 150 172 190 140 230 178 280 104 330 168 370 130 400 170 400 240 0 240Z" fill="#170c10" />
          <path d="M0 210 60 188 130 204 210 186 290 206 350 190 400 202 400 240 0 240Z" fill={ink} />
          <path d="M276 194 290 84 304 194Z" fill={ink} />
          <path d="M84 196 104 132 126 196Z" fill={ink} />
          <path d="M190 200 200 154 212 200Z" fill="#2a1212" />
          {[60, 120, 260, 340].map((x, i) => <path key={x} d={`M${x} 226c14-8 26-4 38-10 12-6 20-14 34-12`} stroke={a} strokeWidth={i % 2 ? 3 : 5} fill="none" opacity="0.7" />)}
          <circle cx="290" cy="78" r="5" fill={a} /><circle cx="106" cy="128" r="4" fill={a} />
          <path d="M170 214c14-22 44-22 58 0" stroke="#ff5a2e" strokeWidth="8" fill="none" opacity="0.65" />
        </>
      );
      break;
    case 'phantom':
      scene = (
        <>
          <path d="M0 186 70 160 140 176 210 150 280 172 350 154 400 174 400 240 0 240Z" fill="#0c0b1e" opacity="0.9" />
          <g fill={ink}>
            <path d="M90 198V112l40-24 40 24v86Z" />
            <path d="M110 198v-52a20 20 0 0 1 40 0v52Z" fill="#1a1838" />
            <path d="M230 202V128l30-18 30 18v74Z" />
            <path d="M252 202V128h16v74Z" fill="#232052" />
            <path d="M330 206V92l14-34 14 34v114Z" />
          </g>
          <path d="M130 160v-28a10 10 0 0 1 20 0v28Z" fill={a} opacity="0.8" />
          <circle cx="260" cy="152" r="9" fill={a} opacity="0.85" />
          <path d="M352 86c-22 0-36 12-42 28 12 4 24 2 32-4-4 10-2 22 6 32 16-12 26-30 26-50 0-4-2-6-6-6Z" fill={a} opacity="0.55" />
          <path d="M20 214c36-16 70-16 104 0M280 220c36-16 70-16 104 0" stroke={b} strokeWidth="2" fill="none" opacity="0.5" />
        </>
      );
      break;
    case 'dragon':
      scene = (
        <>
          <path d="M0 192 56 146 104 162 170 94 216 150 260 112 320 168 368 128 400 168 400 240 0 240Z" fill="#141018" />
          <path d="M0 214 80 186 160 200 250 176 330 198 400 182 400 240 0 240Z" fill={ink} />
          <path d="M242 108c10-22 26-32 40-24 12 6 14 22 6 34-6 10-18 18-34 20-14 2-26-4-34-14 8 0 16-4 22-16Z" fill={ink} />
          <path d="M250 100c-34-26-66-28-92-6 26 0 48 10 64 30 10 12 24 18 38 14-6-14-8-26-10-38ZM254 112c22-24 48-28 72-14-20 2-36 12-46 28-8 12-18 16-30 12 2-10 4-18 4-26Z" fill={ink} />
          <path d="M276 84c-4-14 2-22 10-24-2 8 2 14 8 16" stroke={ink} strokeWidth="6" fill="none" />
          <circle cx="282" cy="98" r="3.5" fill={a} />
          <path d="M290 114c16 10 24 24 24 42-12-4-22-12-28-24" fill="#ff7a2e" opacity="0.75" />
          {[180, 200, 220].map((x, i) => <path key={x} d={`M${x} 60 l16 20 -20 6Z`} fill={ink} opacity="0.85" />)}
        </>
      );
      break;
    default:
      scene = (
        <>
          <path d="M0 190h400v50H0Z" fill="#0c1216" />
          <g fill={ink}>
            <rect x="58" y="96" width="26" height="110" rx="3" />
            <rect x="316" y="84" width="28" height="122" rx="3" />
            <rect x="90" y="128" width="18" height="66" />
            <rect x="292" y="138" width="18" height="66" />
            <path d="M122 200V72h14l8 16 8-16h14v128Z" />
            <path d="M236 200V72h14l8 16 8-16h14v128Z" />
            <rect x="148" y="88" width="104" height="18" />
            <path d="M200 72 224 94h-48Z" />
          </g>
          <rect x="164" y="112" width="72" height="76" rx="4" fill="#16242a" />
          <circle cx="200" cy="136" r="22" fill="none" stroke={a} strokeWidth="4" />
          <circle cx="200" cy="136" r="10" fill={a} />
          <path d="M200 180v-20M188 170l12-12 12 12" stroke={a} strokeWidth="4" fill="none" />
          <path d="M70 112h9v46h-9zM326 102h9v54h-9zM133 84h9v42h-9zM247 84h9v42h-9z" fill={a} opacity="0.8" />
          <path d="M0 206h400" stroke={a} strokeWidth="2" opacity="0.4" />
          {[30, 130, 270, 370].map((x) => <circle key={x} cx={x} cy="190" r="3" fill={a} opacity="0.8" />)}
        </>
      );
  }
  return (
    <svg className={`realm-art ${className}`} viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {sky}
      {scene}
      <rect width="400" height="240" fill="url(#fade)" opacity="0" />
    </svg>
  );
}

export function StatChip({ label, value, icon }: { label: string; value: string | number; icon?: ReactNode }) {
  return (
    <div className="stat-chip">
      {icon && <span className="stat-chip-ico">{icon}</span>}
      <span className="stat-chip-val">{value}</span>
      <span className="stat-chip-label">{label}</span>
    </div>
  );
}

export function Gold({ amount, className = '' }: { amount: number; className?: string }) {
  return <span className={`gold-tag ${className}`}><Coins size={14} /> {amount}</span>;
}

export function CheckRow({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <div className={cx('check-row', ok && 'ok')}>{ok ? <Check size={15} /> : <Clock size={15} />}<span>{children}</span></div>;
}

export const ROLE_ICON: Record<string, LucideIcon> = { tank: Shield, melee: Swords, ranged: Zap, support: Sparkles, healer: Heart, summoner: Skull, assassin: Zap, control: Clock };
export const ExtraIcons = { Award, Coins, Lock, Star };
