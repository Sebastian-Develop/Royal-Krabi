import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Snowflake, Sparkles } from "lucide-react";
import { christmasPromotion, isChristmasPromotionActiveAt } from "@/lib/christmas-promotion";
import christmasImage from "@/assets/royal-krabi-christmas.webp.asset.json";

export function useChristmasPromotionActive(): boolean {
  const [active, setActive] = useState(() => isChristmasPromotionActiveAt(new Date()));
  useEffect(() => {
    const update = () => setActive(isChristmasPromotionActiveAt(new Date()));
    update();
    const timer = window.setInterval(update, 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return active;
}

export function ChristmasSanta({ className = "christmas-santa" }: { className?: string }) {
  return <svg className={className} viewBox="0 0 100 112" aria-hidden="true">
    <path d="M19 42C23 16 42 3 72 8 61 15 57 25 59 38Z" fill="var(--christmas-bordeaux)"/>
    <circle cx="75" cy="10" r="9" fill="var(--christmas-cream)"/>
    <path d="M18 37Q49 28 75 40L72 51Q45 43 17 50Z" fill="var(--christmas-cream)"/>
    <circle cx="47" cy="55" r="24" fill="var(--christmas-skin)"/>
    <path d="M22 57Q22 91 48 105 76 91 75 57 65 70 61 66 55 75 48 68 40 76 35 66 29 70 22 57Z" fill="var(--christmas-cream)"/>
    <circle cx="38" cy="52" r="2.3" fill="var(--christmas-night)"/><circle cx="58" cy="52" r="2.3" fill="var(--christmas-night)"/>
    <circle cx="48" cy="61" r="5" fill="var(--christmas-skin-shadow)"/>
    <path d="M34 64Q41 59 48 66 55 59 63 64 57 75 48 70 40 75 34 64Z" fill="var(--christmas-cream)"/>
    <path d="M17 50Q13 47 15 43" fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinecap="round"/>
  </svg>;
}

const snowflakes = [
  [4, 19, -8, 18, 24], [12, 23, -17, 13, -18], [21, 18, -3, 16, 20], [30, 25, -20, 12, -22],
  [39, 21, -12, 20, 18], [48, 26, -5, 13, -16], [57, 20, -15, 17, 22], [65, 24, -9, 12, -20],
  [73, 18, -13, 19, 16], [81, 27, -23, 14, -24], [89, 22, -6, 17, 20], [96, 20, -16, 13, -18],
] as const;

export function ChristmasAtmosphere() {
  const active = useChristmasPromotionActive();
  if (!active) return null;
  return <div className="christmas-atmosphere" aria-hidden="true">{snowflakes.map(([left, duration, delay, size, drift], index) => <span key={index} style={{
    "--flake-left": `${left}%`, "--flake-duration": `${duration}s`, "--flake-delay": `${delay}s`, "--flake-drift": `${drift}px`,
  } as CSSProperties}><Snowflake size={size} strokeWidth={1.25}/></span>)}</div>;
}

export function ChristmasTopBanner() {
  const active = useChristmasPromotionActive();
  if (!active) return null;
  return <aside className="christmas-top-banner" aria-label={christmasPromotion.title}>
    <div className="christmas-top-banner-inner container">
      <p><span>{christmasPromotion.banner}</span></p>
      <Link to="/gutscheine" hash="christmas-special" className="christmas-banner-link">{christmasPromotion.bannerCta}<ArrowRight size={16} aria-hidden="true"/></Link>
    </div>
  </aside>;
}

export function ChristmasPromotionSection() {
  const active = useChristmasPromotionActive();
  if (!active) return null;
  return <section className="christmas-promotion" id="christmas-special" aria-labelledby="christmas-title">
    <div className="christmas-promotion-main container">
      <div className="christmas-promotion-copy">
        <span className="christmas-badge"><Sparkles size={15} aria-hidden="true"/>{christmasPromotion.badge}</span>
        <h2 id="christmas-title">{christmasPromotion.title}</h2>
        <p className="christmas-intro">Gutscheine verschenken und zusätzlich einen Bonusgutschein erhalten.</p>
        <p className="christmas-period">Aktionszeitraum: {christmasPromotion.period}<br/>Gültig für Wertgutscheine und Massagegutscheine.</p>
        <Link to="/gutscheine" className="btn christmas-button">{christmasPromotion.bannerCta}<ArrowRight size={17} aria-hidden="true"/></Link>
      </div>
      <div className="christmas-promotion-visual">
        <img src={christmasImage.url} width={1672} height={941} loading="lazy" alt="Cremefarbene Gutscheinkarten mit bordeauxroten Schleifen, Tannenzweigen, Kerzen und goldenen Thai-Ornamenten"/>
        <ChristmasSanta className="christmas-promotion-santa"/>
      </div>
    </div>
    <div className="christmas-tiers container">
      {christmasPromotion.tiers.map(tier => <article className="christmas-tier" key={tier.count}>
        <span className="christmas-tier-count">{tier.count} Gutscheine</span>
        <p>ab 60 € pro Gutschein</p>
        <strong>+{tier.bonus} € Bonusgutschein</strong>
        <p className="christmas-example">Beispiel: {tier.count} Gutscheine à {tier.exampleVoucherValue} € = {tier.exampleTotal.toLocaleString("de-DE")} € → {tier.bonus} € Bonus</p>
      </article>)}
    </div>
    <div className="christmas-rules container">
      <h3>Das Wichtigste</h3>
      <ul>{christmasPromotion.rules.map(rule => <li key={rule}><Check size={17} aria-hidden="true"/><span>{rule}</span></li>)}</ul>
    </div>
  </section>;
}
