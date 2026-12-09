import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useRouterState } from "@tanstack/react-router";
import firCorner from "./assets/christmas-fir-corner.webp.asset.json";
import headerSanta from "./assets/christmas-header-santa.webp.asset.json";
import goldSnowflake from "./assets/christmas-snowflake-gold.webp.asset.json";
import { isSeasonalHeroActiveAt } from "./ChristmasHero";
import "../../styles/seasonal.css";

/** 32 dezente Flocken für die feste Ebene über der ganzen Seite (mobil per CSS halbiert). */
const FLAKES = Array.from({ length: 32 }, (_, i) => {
  const crystal = i % 5 === 0;
  return {
    crystal,
    left: ((i * 41 + 7) % 97) + 1,
    size: crystal ? 14 + ((i * 3) % 8) : 5 + ((i * 5) % 6),
    dur: 16 + (i % 11),
    delay: -((i * 2.3) % 18),
    sway: (i % 2 ? -1 : 1) * (10 + (i % 12)),
    opacity: crystal ? 0.4 : 0.28 + (i % 4) * 0.07,
  };
});
const BOKEH = [
  [8, 22, 70], [86, 30, 60], [18, 70, 54], [72, 78, 80], [48, 12, 40], [92, 62, 46],
] as const;

function Lights({ className }: { className: string }) {
  const bulbs = Array.from({ length: 15 }, (_, i) => {
    const x = 40 + i * 108;
    const y = 14 + Math.sin(((x % 540) / 540) * Math.PI) * 34;
    return { x, y };
  });
  return (
    <svg className={className} viewBox="0 0 1600 70" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <radialGradient id={`${className}-g`}><stop offset="0%" stopColor="#fffef6"/><stop offset="40%" stopColor="#ffe7a3" stopOpacity=".85"/><stop offset="100%" stopColor="#f0b856" stopOpacity="0"/></radialGradient>
      </defs>
      <path d="M 0,12 Q 270,64 540,12 Q 810,64 1080,12 Q 1350,64 1620,12" fill="none" stroke="#c99c4c" strokeOpacity=".7" strokeWidth="1.4"/>
      {bulbs.map((b, i) => (
        <g key={i} className="rk-theme-bulb" style={{ "--tw-delay": `${-i * 0.45}s` } as CSSProperties}>
          <circle cx={b.x} cy={b.y} r="14" fill={`url(#${className}-g)`}/>
          <circle cx={b.x} cy={b.y} r="4.5" fill="#fffdf2"/>
        </g>
      ))}
    </svg>
  );
}

/** Hängt einen eigenen Container an ein Element an (nach der Hydration), damit Portale das Server-HTML nicht verändern. */
function useAppendedHost(selector: string | null, className: string): Element | null {
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => {
    if (!selector) { setHost(null); return; }
    const parent = document.querySelector(selector);
    if (!parent) { setHost(null); return; }
    const el = document.createElement("div");
    el.className = className;
    parent.appendChild(el);
    setHost(el);
    return () => { el.remove(); };
  }, [selector, className]);
  return host;
}

function FooterDecor() {
  const footer = useAppendedHost(".site-footer", "rk-footer-host");
  if (!footer) return null;
  return createPortal(
    <div className="rk-footer-decor">
      <Lights className="rk-footer-lights"/>
      <img className="rk-footer-fir" src={firCorner.url} width={480} height={468} alt="" aria-hidden="true" draggable={false}/>
      <p className="rk-footer-greeting">
        <img src={headerSanta.url} width={45} height={52} alt="" aria-hidden="true" draggable={false}/>
        <span>Frohe Weihnachten und ein entspanntes neues Jahr</span>
      </p>
    </div>,
    footer,
  );
}

/** Globales Weihnachts-Theme: Klasse "theme-christmas" auf body, feste Schnee-/Bokeh-Ebene, Footer-Gruß. */
export function SeasonalTheme() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [active, setActive] = useState(false);
  useEffect(() => {
    const update = () => setActive(isSeasonalHeroActiveAt(new Date()));
    update();
    const t = window.setInterval(update, 60_000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    if (!active) return;
    const body = document.body;
    body.classList.add("theme-christmas");
    body.style.setProperty("--rk-fir-url", `url("${firCorner.url}")`);
    const chrome = document.querySelector(".site-chrome");
    const measure = () => { if (chrome) body.style.setProperty("--rk-chrome-h", `${Math.round(chrome.getBoundingClientRect().height)}px`); };
    measure();
    const ro = chrome ? new ResizeObserver(measure) : null;
    if (chrome) ro?.observe(chrome);
    return () => { ro?.disconnect(); body.classList.remove("theme-christmas"); body.style.removeProperty("--rk-fir-url"); body.style.removeProperty("--rk-chrome-h"); };
  }, [active]);
  if (!active) return null;
  return (
    <>
      <div className="rk-theme-atmosphere" aria-hidden="true">
        {BOKEH.map(([l, t, s], i) => <span key={i} className="rk-theme-bokeh" style={{ left: `${l}%`, top: `${t}%`, width: s, height: s, animationDelay: `${-i * 2}s` }}/>)}
        {FLAKES.map((f, i) => (
          <span key={i} className="rk-theme-flake" style={{ "--l": `${f.left}%`, "--s": `${f.size}px`, "--d": `${f.dur}s`, "--dl": `${f.delay}s`, "--sw": `${f.sway}px`, "--o": f.opacity } as CSSProperties}>
            {f.crystal ? <img src={goldSnowflake.url} width={91} height={92} alt="" draggable={false}/> : <i/>}
          </span>
        ))}
      </div>
      <FooterDecor/>
      {pathname === "/gutscheine" && <Lights className="rk-page-lights"/>}
    </>
  );
}
