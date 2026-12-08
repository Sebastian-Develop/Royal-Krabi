import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Snowflake, Sparkles } from "lucide-react";
import { christmasPromotion, isChristmasPromotionActiveAt } from "@/lib/christmas-promotion";
import christmasImage from "@/assets/royal-krabi-christmas.webp.asset.json";
import { christmasBonusName, christmasBonusProgressText, christmasBonusState } from "@/lib/christmas-bonus";
import santaMedallion from "@/assets/christmas-santa-medallion.webp.asset.json";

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
  return <Link to="/gutscheine" hash="shop-section-voucher" className={className} aria-label="Zu den Gutscheinen">
    <img data-santa="" src={santaMedallion.url} width={400} height={400} loading="lazy" decoding="async" alt="" aria-hidden="true" draggable={false}/>
  </Link>;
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
      <p><span className="christmas-banner-long">{christmasPromotion.banner}</span><span className="christmas-banner-short">{christmasPromotion.bannerShort}</span></p>
      <Link to="/gutscheine" hash="shop-section-voucher" className="christmas-banner-link" aria-label={christmasPromotion.bannerCta}><span className="christmas-banner-cta">{christmasPromotion.bannerCta}</span><ArrowRight size={16} aria-hidden="true"/></Link>
    </div>
  </aside>;
}

export function ChristmasPromotionSection() {
  const active = useChristmasPromotionActive();
  if (!active) return null;
  return <section className="christmas-promotion" id="weihnachtsaktion" aria-labelledby="christmas-title">
    <div className="christmas-promotion-main container">
      <div className="christmas-promotion-copy">
        <span className="christmas-badge"><Sparkles size={15} aria-hidden="true"/>{christmasPromotion.badge}</span>
        <h2 id="christmas-title">{christmasPromotion.title}</h2>
        <p className="christmas-intro">Gutscheine verschenken und zusätzlich einen Bonusgutschein erhalten.</p>
        <p className="christmas-intro">Der Bonus wird automatisch im Warenkorb berücksichtigt. Ein Code ist nicht nötig.</p>
        <p className="christmas-period">Aktionszeitraum: {christmasPromotion.period}<br/>Gültig für Wertgutscheine und Massagegutscheine.</p>
        <Link to="/gutscheine" hash="shop-section-voucher" className="btn christmas-button">{christmasPromotion.bannerCta}<ArrowRight size={17} aria-hidden="true"/></Link>
      </div>
      <div className="christmas-promotion-visual">
        <img src={christmasImage.url} width={1672} height={941} loading="lazy" alt="Cremefarbene Gutscheinkarten mit bordeauxroten Schleifen, Tannenzweigen, Kerzen und goldenen Thai-Ornamenten"/>
        <ChristmasSanta className="christmas-promotion-santa"/>
      </div>
    </div>
    <div className="christmas-tiers container">
      {christmasPromotion.tiers.map(tier => <Link to="/gutscheine" hash="shop-section-voucher" className="christmas-tier" key={tier.count} aria-label={`${tier.count} Gutscheine: ${tier.bonus} € Bonusgutschein – zu den Gutscheinen`}>
        <span className="christmas-tier-count">{tier.count} Gutscheine</span>
        <p>ab 60 € pro Gutschein</p>
        <strong>+{tier.bonus} € Bonusgutschein</strong>
        <p className="christmas-example">Beispiel: {tier.count} Gutscheine à {tier.exampleVoucherValue} € = {tier.exampleTotal.toLocaleString("de-DE")} € → {tier.bonus} € Bonus</p>
      </Link>)}
    </div>
    <div className="christmas-rules container">
      <h3>Das Wichtigste</h3>
      <ul>{christmasPromotion.rules.map(rule => <li key={rule}><Check size={17} aria-hidden="true"/><span>{rule}</span></li>)}</ul>
    </div>
  </section>;
}

type BonusCartLine = { product: { id: string; kind: string }; quantity: number; unitPriceCents: number };
const toCountable = (lines: BonusCartLine[]) => lines.map(l => ({ productId: l.product.id, kind: l.product.kind, quantity: l.quantity, unitPriceCents: l.unitPriceCents }));

/** Live bonus preview; binding is the server-side recomputation at order time. */
export function useChristmasBonus(lines: BonusCartLine[], discountCode = "") {
  const active = useChristmasPromotionActive();
  const state = christmasBonusState(toCountable(lines), active ? new Date() : new Date(0), discountCode);
  return { state, progress: christmasBonusProgressText(state) };
}

export function ChristmasCartBonus({ lines }: { lines: BonusCartLine[] }) {
  const { state, progress } = useChristmasBonus(lines);
  if (!state.active) return null;
  return <div className="christmas-cart-bonus" aria-live="polite">
    {state.tier && <p className="christmas-cart-bonus-line"><span>🎁 {christmasBonusName(state.tier.bonus)} – automatisch enthalten</span><strong>0,00 €</strong></p>}
    {progress && <p className="christmas-cart-bonus-progress">{progress}</p>}
    {state.next && <progress max={state.next.tier.count} value={state.qualifyingCount} aria-label={`${state.qualifyingCount} von ${state.next.tier.count} Gutscheinen für den nächsten Bonus`}/>}
  </div>;
}

export function ChristmasCheckoutBonus({ lines, discountCode = "" }: { lines: BonusCartLine[]; discountCode?: string }) {
  const { state } = useChristmasBonus(lines, discountCode);
  if (!state.active) return null;
  return <p className="christmas-checkout-bonus" role="status">{state.tier
    ? <>Ihr Weihnachts-Bonus: <strong>{state.tier.bonus} € Bonusgutschein</strong> wird automatisch Ihrer Bestellung hinzugefügt.</>
    : <>Weihnachts-Gutschein-Special: Ab 3 Massagegutscheinen à mind. 60 € erhalten Sie automatisch einen Bonusgutschein. <Link to="/gutscheine" hash="weihnachtsaktion">Bedingungen ansehen</Link></>}</p>;
}
