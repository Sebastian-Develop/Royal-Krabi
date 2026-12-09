import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { Snowflake } from "lucide-react";
import { isSeasonalActiveAt } from "@/config/seasonal";
import { christmasPromotion, isChristmasPromotionActiveAt } from "@/lib/christmas-promotion";
import santaMedallion from "@/assets/christmas-santa-medallion.webp.asset.json";

/** True while the seasonal Christmas look is switched on (src/config/seasonal.ts). */
export function useSeasonalActive(): boolean {
  const [active, setActive] = useState(() => isSeasonalActiveAt(new Date()));
  useEffect(() => {
    const update = () => setActive(isSeasonalActiveAt(new Date()));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return active;
}

/* Deterministic pseudo-random flakes (no Math.random at module scope). */
function makeFlakes(count: number) {
  let seed = 17;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  return Array.from({ length: count }, (_, i) => ({
    left: Math.round(rnd() * 1000) / 10,
    duration: 14 + Math.round(rnd() * 16),
    delay: -Math.round(rnd() * 30),
    size: i % 4 === 0 ? 12 + Math.round(rnd() * 10) : 3 + Math.round(rnd() * 5),
    drift: Math.round((rnd() - 0.5) * 70),
    opacity: Math.round((0.35 + rnd() * 0.55) * 100) / 100,
    crystal: i % 4 === 0,
    gold: i % 3 === 0,
  }));
}
const flakes = makeFlakes(52);

/** Gold and cream snowfall; every second flake is hidden on phones, all hidden for reduced motion. */
export function SeasonalSnow() {
  return <div className="seasonal-snow" aria-hidden="true">{flakes.map((f, i) => <span key={i}
    className={`${f.crystal ? "is-crystal" : "is-dot"}${f.gold ? " is-gold" : ""}`}
    style={{ "--f-left": `${f.left}%`, "--f-dur": `${f.duration}s`, "--f-delay": `${f.delay}s`, "--f-drift": `${f.drift}px`, "--f-size": `${f.size}px`, "--f-op": f.opacity } as CSSProperties}>
    {f.crystal && <Snowflake size={f.size} strokeWidth={1.1}/>}
  </span>)}</div>;
}

const bulbs = Array.from({ length: 26 }, (_, i) => i);
const bokeh = [[8, 18, 90], [22, 34, 60], [14, 62, 120], [32, 12, 70], [41, 48, 50], [27, 80, 100], [52, 22, 46], [6, 86, 64], [46, 72, 84], [36, 58, 38]] as const;

/** Fir branch with berries, gold bauble and ribbon; mirrored per corner via CSS. */
function CornerBranch() {
  return <svg viewBox="0 0 220 220" role="presentation">
    <g stroke="var(--xmas-fir)" strokeWidth="2.2" strokeLinecap="round">
      {Array.from({ length: 22 }, (_, i) => { const t = i / 21; const x = 6 + t * 190; const y = 8 + t * 46; return <g key={i}><line x1={x} y1={y} x2={x - 16} y2={y + 26}/><line x1={x} y1={y} x2={x + 8} y2={y + 28}/><line x1={x} y1={y} x2={x - 22} y2={y + 6}/></g>; })}
      {Array.from({ length: 16 }, (_, i) => { const t = i / 15; const x = 10 + t * 40; const y = 10 + t * 170; return <g key={`v${i}`}><line x1={x} y1={y} x2={x + 26} y2={y + 12}/><line x1={x} y1={y} x2={x + 28} y2={y - 6}/><line x1={x} y1={y} x2={x + 6} y2={y + 22}/></g>; })}
    </g>
    <path d="M18 30 C70 70, 40 120, 96 140 S150 120, 120 190" fill="none" stroke="var(--gold)" strokeWidth="5" strokeLinecap="round" opacity=".85"/>
    {[[70, 62], [80, 70], [64, 74], [40, 110], [50, 118]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="6" fill="var(--xmas-berry)" stroke="var(--xmas-wine-deep)" strokeWidth="1"/>)}
    <line x1="150" y1="50" x2="150" y2="74" stroke="var(--gold)" strokeWidth="1.5"/>
    <circle cx="150" cy="92" r="20" fill="url(#seasonal-bauble)"/>
    <defs><radialGradient id="seasonal-bauble" cx=".35" cy=".35" r=".7"><stop offset="0" stopColor="var(--gold-soft)"/><stop offset="1" stopColor="var(--gold)"/></radialGradient></defs>
  </svg>;
}

/** Fairy lights, bokeh, corner branches and the gold closing line for the home hero. */
export function SeasonalHeroDecor() {
  return <div className="seasonal-hero-decor" aria-hidden="true">
    <span className="seasonal-overlay"/>
    <div className="seasonal-bokeh">{bokeh.map(([left, top, size], i) => <i key={i} style={{ left: `${left}%`, top: `${top}%`, width: size, height: size } as CSSProperties}/>)}</div>
    <div className="seasonal-lights"><svg viewBox="0 0 1000 40" preserveAspectRatio="none"><path d="M0 6 Q125 34 250 8 T500 8 T750 8 T1000 8" fill="none" stroke="var(--gold)" strokeWidth="1" opacity=".55"/></svg>{bulbs.map(i => <i key={i} style={{ left: `${(i + 0.5) * (100 / bulbs.length)}%`, "--b-delay": `${(i * 0.37) % 3}s`, "--b-y": `${Math.round(Math.abs(Math.sin((i / bulbs.length) * Math.PI * 4)) * 22)}px` } as CSSProperties}/>)}</div>
    {(["tl", "tr", "bl", "br"] as const).map(pos => <span key={pos} className={`seasonal-corner seasonal-corner-${pos}`}><CornerBranch/></span>)}
    <span className="seasonal-hero-line"/>
  </div>;
}

/** Live countdown to the end of the Christmas promotion; rendered only in the browser. */
export function SeasonalCountdown() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const t = window.setInterval(() => setNow(new Date()), 60_000); return () => window.clearInterval(t); }, []);
  if (!now || !isChristmasPromotionActiveAt(now)) return null;
  const ms = Date.parse(christmasPromotion.endsAt) - now.getTime();
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  return <p className="seasonal-countdown" role="status">Weihnachts-Gutschein-Special: noch <strong>{days} {days === 1 ? "Tag" : "Tage"}</strong> und <strong>{hours} Std.</strong> – bis zu 70 € Bonus</p>;
}

/** Small Santa icon at the right of the header on the home page. */
export function SeasonalHeaderSanta() {
  return <Link to="/gutscheine" hash="shop-section-voucher" className="seasonal-header-santa" aria-label="Zu den Gutscheinen">
    <img src={santaMedallion.url} width={400} height={400} data-santa="" alt="" aria-hidden="true" decoding="async" draggable={false}/>
  </Link>;
}
