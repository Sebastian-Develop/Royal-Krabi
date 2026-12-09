import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import heroImage from "@/assets/royal-krabi-reception-clean.jpg.asset.json";
import firCorner from "./assets/christmas-fir-corner.webp.asset.json";
import headerSanta from "./assets/christmas-header-santa.webp.asset.json";
import goldSnowflake from "./assets/christmas-snowflake-gold.webp.asset.json";
import "./christmas-hero.css";

/** Zentrale Steuerung für den saisonalen Weihnachts-Hero (Header + Hero der Startseite). */
export const SEASONAL_ENABLED = true;

/** 07.12.2026 00:00:00 Europe/Berlin (CET = UTC+1) */
export const SEASONAL_START_MS = Date.parse("2026-12-06T23:00:00Z");

/** 31.01.2027 23:59:59.999 Europe/Berlin (CET = UTC+1) */
export const SEASONAL_END_MS = Date.parse("2027-01-31T22:59:59.999Z");

export function isSeasonalHeroActiveAt(now: Date = new Date()): boolean {
  if (!SEASONAL_ENABLED) return false;
  const ts = now.getTime();
  return ts >= SEASONAL_START_MS && ts <= SEASONAL_END_MS;
}

function useSeasonalHeroActive(): boolean {
  const [active, setActive] = useState(() => isSeasonalHeroActiveAt(new Date()));
  useEffect(() => {
    const update = () => setActive(isSeasonalHeroActiveAt(new Date()));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return active;
}

/** 18 soft golden bokeh orbs concentrated mainly on the left wine-red side */
const BOKEH_ORBS = [
  { left: "6%", top: "24%", size: 64, opacity: 0.24, dur: 11, delay: -2, dx: 12, dy: -14 },
  { left: "14%", top: "16%", size: 78, opacity: 0.34, dur: 14, delay: -6, dx: -10, dy: -18 },
  { left: "21%", top: "28%", size: 46, opacity: 0.28, dur: 10, delay: -4, dx: 14, dy: -12 },
  { left: "27%", top: "19%", size: 54, opacity: 0.36, dur: 13, delay: -1, dx: -12, dy: -16 },
  { left: "31%", top: "30%", size: 74, opacity: 0.3, dur: 15, delay: -8, dx: 8, dy: -20 },
  { left: "38%", top: "22%", size: 60, opacity: 0.26, dur: 12, delay: -3, dx: -14, dy: -14 },
  { left: "44%", top: "26%", size: 70, opacity: 0.22, dur: 16, delay: -9, dx: 10, dy: -12 },
  { left: "49%", top: "18%", size: 44, opacity: 0.2, dur: 11, delay: -5, dx: -8, dy: -16 },
  { left: "9%", top: "54%", size: 68, opacity: 0.22, dur: 14, delay: -7, dx: 14, dy: -14 },
  { left: "18%", top: "68%", size: 42, opacity: 0.2, dur: 12, delay: -2, dx: -10, dy: -18 },
  { left: "24%", top: "82%", size: 58, opacity: 0.26, dur: 15, delay: -10, dx: 12, dy: -12 },
  { left: "33%", top: "76%", size: 34, opacity: 0.24, dur: 9, delay: -4, dx: -12, dy: -14 },
  { left: "40%", top: "88%", size: 48, opacity: 0.28, dur: 13, delay: -6, dx: 10, dy: -16 },
  { left: "46%", top: "64%", size: 28, opacity: 0.22, dur: 10, delay: -1, dx: -8, dy: -12 },
  { left: "54%", top: "28%", size: 52, opacity: 0.16, dur: 14, delay: -8, dx: 8, dy: -14 },
  { left: "11%", top: "86%", size: 38, opacity: 0.24, dur: 11, delay: -3, dx: 12, dy: -10 },
  { left: "29%", top: "52%", size: 24, opacity: 0.18, dur: 9, delay: -5, dx: -8, dy: -14 },
  { left: "4%", top: "40%", size: 30, opacity: 0.25, dur: 12, delay: -7, dx: 10, dy: -12 },
] as const;

/** 21 warm-white glowing fairy light bulbs hanging along 3 gentle swags */
const FAIRY_LIGHTS = [
  { x: 148, y: 31 }, { x: 215, y: 46 }, { x: 284, y: 55 }, { x: 356, y: 57 }, { x: 426, y: 52 }, { x: 494, y: 40 }, { x: 558, y: 24 },
  { x: 636, y: 39 }, { x: 706, y: 51 }, { x: 778, y: 57 }, { x: 850, y: 55 }, { x: 920, y: 45 }, { x: 988, y: 28 },
  { x: 1062, y: 40 }, { x: 1134, y: 52 }, { x: 1208, y: 56 }, { x: 1280, y: 51 }, { x: 1348, y: 38 }, { x: 1412, y: 21 },
] as const;

/** 60 deterministic gold & cream snowflakes (16 ornate gold crystals + 44 glowing gold/cream flakes) */
const SNOWFLAKES = Array.from({ length: 60 }, (_, i) => {
  const crystal = i % 4 === 0 && i < 64;
  const left = ((i * 37 + 11) % 98) + 1;
  const size = crystal ? 18 + ((i * 7) % 23) : 8 + ((i * 5) % 10);
  const dur = crystal ? 14 + (i % 9) : 11 + (i % 12);
  const delay = -((i * 1.9) % dur);
  const sway = (i % 2 === 0 ? 1 : -1) * (12 + (i % 16));
  const opacity = crystal ? 0.55 + ((i % 4) * 0.1) : 0.4 + ((i % 5) * 0.11);
  const color = i % 3 === 0 ? "#fff6dc" : "#f2cf7e";
  return { id: i, crystal, left, size, dur, delay, sway, opacity, color };
});

/** Mounts the frameless Santa icon (~64px) into the right side of the existing SiteHeader while active. */
function HeaderSantaPortal() {
  const [target, setTarget] = useState<Element | null>(null);
  useEffect(() => {
    setTarget(document.querySelector(".site-header .header-actions"));
  }, []);
  if (!target) return null;
  return createPortal(
    <Link to="/gutscheine" hash="shop-section-voucher" className="rk-header-santa" aria-label="Zu den Weihnachts-Gutscheinen">
      <img src={headerSanta.url} width={90} height={104} alt="" aria-hidden="true" draggable={false}/>
    </Link>,
    target,
  );
}

export function ChristmasHero({ fallback }: { fallback: ReactNode }) {
  const active = useSeasonalHeroActive();
  if (!active) return <>{fallback}</>;

  return (
    <>
      <HeaderSantaPortal/>
      <div className="rk-seasonal-hero-wrap">
        <section className="rk-seasonal-hero" aria-labelledby="rk-seasonal-hero-title">
          {/* Right half: original reception photo without orange filter, soft dark burgundy blend from left */}
          <div className="rk-hero-photo-layer">
            <img
              src={heroImage.url}
              width={2304}
              height={1856}
              alt="Empfang von Royal Krabi mit goldenem Logo an der Holzwand und hinterleuchtetem, geschnitztem Tresen"
            />
          </div>

          {/* Soft golden bokeh orbs */}
          <div className="rk-hero-bokeh" aria-hidden="true">
            {BOKEH_ORBS.map((orb, idx) => (
              <span
                key={idx}
                className="rk-bokeh-orb"
                style={{
                  left: orb.left,
                  top: orb.top,
                  width: `${orb.size}px`,
                  height: `${orb.size}px`,
                  opacity: orb.opacity,
                  "--bokeh-dur": `${orb.dur}s`,
                  "--bokeh-delay": `${orb.delay}s`,
                  "--bokeh-dx": `${orb.dx}px`,
                  "--bokeh-dy": `${orb.dy}px`,
                } as CSSProperties}
              />
            ))}
          </div>

          {/* Sagging warm-white fairy light garland across the top edge */}
          <svg className="rk-hero-lights" viewBox="0 0 1600 112" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
            <defs>
              <radialGradient id="rk-bulb-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fffef6" stopOpacity="1"/>
                <stop offset="32%" stopColor="#ffe7a3" stopOpacity="0.9"/>
                <stop offset="68%" stopColor="#f0b856" stopOpacity="0.32"/>
                <stop offset="100%" stopColor="#f0b856" stopOpacity="0"/>
              </radialGradient>
            </defs>
            <path
              d="M 110,14 Q 350,82 582,12 Q 800,82 1012,14 Q 1225,80 1445,10"
              fill="none"
              stroke="#c99c4c"
              strokeWidth="1.6"
              strokeOpacity="0.72"
            />
            {FAIRY_LIGHTS.map((b, i) => (
              <g
                key={i}
                className="rk-light-bulb"
                style={{
                  "--twinkle-dur": `${2.8 + (i % 5) * 0.55}s`,
                  "--twinkle-delay": `${-(i * 0.4)}s`,
                } as CSSProperties}
              >
                <circle cx={b.x} cy={b.y} r="18" fill="url(#rk-bulb-glow)"/>
                <circle cx={b.x} cy={b.y} r="5.5" fill="#fffdf2"/>
              </g>
            ))}
          </svg>

          {/* Four dense photorealistic fir-branch + holly + berry + gold bauble + ribbon corners */}
          <img className="rk-hero-corner rk-hero-corner-tl" src={firCorner.url} width={480} height={468} alt="" aria-hidden="true" draggable={false}/>
          <img className="rk-hero-corner rk-hero-corner-tr" src={firCorner.url} width={480} height={468} alt="" aria-hidden="true" draggable={false}/>
          <img className="rk-hero-corner rk-hero-corner-bl" src={firCorner.url} width={480} height={468} alt="" aria-hidden="true" draggable={false}/>
          <img className="rk-hero-corner rk-hero-corner-br" src={firCorner.url} width={480} height={468} alt="" aria-hidden="true" draggable={false}/>

          {/* 60 falling gold & cream snowflakes (desktop) / 30 (mobile), pointer-events: none */}
          <div className="rk-hero-snow" aria-hidden="true">
            {SNOWFLAKES.map((sf) => (
              <span
                key={sf.id}
                className="rk-snow-flake"
                style={{
                  "--sf-left": `${sf.left}%`,
                  "--sf-size": `${sf.size}px`,
                  "--sf-dur": `${sf.dur}s`,
                  "--sf-delay": `${sf.delay}s`,
                  "--sf-sway": `${sf.sway}px`,
                  "--sf-opacity": sf.opacity,
                  "--sf-color": sf.color,
                  "--sf-rot-mid": sf.crystal ? "70deg" : "0deg",
                  "--sf-rot-end": sf.crystal ? "160deg" : "0deg",
                } as CSSProperties}
              >
                {sf.crystal ? (
                  <img className="rk-snow-crystal" src={goldSnowflake.url} width={91} height={92} alt="" aria-hidden="true" draggable={false}/>
                ) : (
                  <span className="rk-snow-dot"/>
                )}
              </span>
            ))}
          </div>

          {/* Left editorial headline, description and glowing gold CTA */}
          <div className="rk-hero-content">
            <div className="rk-hero-copy">
              <h1 id="rk-seasonal-hero-title" className="rk-hero-title">
                <span>Zeit für Wärme</span>
                <span>und Ruhe</span>
              </h1>
              <p className="rk-hero-desc">
                Entdecken Sie die Kunst der traditionellen Thai-Massage – in einem exklusiven Ambiente, inspiriert von der Schönheit und Kultur Thailands.
              </p>
              <Link to="/gutscheine" hash="shop-section-voucher" className="rk-hero-cta">
                Gutscheine entdecken
              </Link>
            </div>
          </div>
        </section>
        <div className="rk-hero-bottom-line" aria-hidden="true"/>
        <div className="rk-hero-bottom-strip" aria-hidden="true"/>
      </div>
    </>
  );
}