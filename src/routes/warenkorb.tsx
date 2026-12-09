import { createFileRoute, Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { PageHero, PriceVatNotice } from "@/components/site";
import { Button } from "@/components/ui/button";
import { cartLines, cartTotal, useCart } from "@/lib/cart";
import { ShopProductImage } from "@/components/shop-product-image";
import { formatEuro } from "@/lib/money";
import { isValueVoucher, valueVoucherLabel } from "@/lib/value-voucher";
import { shippingNoticeShort } from "@/lib/shop";
import { pageHead } from "@/lib/meta";
import { ChristmasCartBonus } from "@/components/christmas-promotion";
import { CartQuantity } from "@/components/cart-quantity";

export const Route = createFileRoute("/warenkorb")({ head: () => { const h = pageHead("Warenkorb | Royal Krabi Gutscheine & Massage-Abos", "Ihr Warenkorb mit Gutscheinen und vorausbezahlten 5er- und 10er-Massagekarten von Royal Krabi.", "https://royalkrabi-thaimassage.de/warenkorb"); return { ...h, meta: [...h.meta, { name: "robots", content: "noindex" }] }; }, component: Page });

function Page() {
  const { cart, setQty, remove } = useCart();
  const lines = cartLines(cart);
  return <><PageHero title="Warenkorb"/><main className="section container shop-page shop-cart">
    {lines.length === 0 ? <div className="shop-cart-empty"><p>Ihr Warenkorb ist leer.</p><Link className="btn btn-outline" to="/gutscheine">Zu den Gutscheinen</Link><Link className="btn btn-outline" to="/abos">Zu den Abos</Link></div> : <>
      <ul className="cart-lines">{lines.map(l => <li key={l.key} className="cart-line">
        <div className="cart-product-info"><ShopProductImage product={l.product} thumbnail/><div className="cart-line-name"><span className="signature-badge">{l.product.badge}</span><strong>{isValueVoucher(l.product) ? valueVoucherLabel : l.product.name}</strong>{isValueVoucher(l.product) && <span>Gutscheinwert: {formatEuro(l.unitPrice)}</span>}<span>{l.product.massageName}</span>{l.product.duration && <span>{l.product.massageCount ? `${l.product.massageCount} Massagen · je ` : ""}{l.product.duration} Minuten</span>}<span>Einzelpreis: {formatEuro(l.unitPrice)}</span></div></div>
        <CartQuantity name={l.product.name} quantity={l.quantity} onChange={quantity => setQty(l.key, quantity)}/>
        <span className="cart-subtotal">Zwischensumme: <strong>{formatEuro(l.subtotal)}</strong></span>
        <Button variant="ghost" className="cart-remove" onClick={() => remove(l.key)}><Trash2 size={16}/> Entfernen</Button>
      </li>)}</ul>
      <ChristmasCartBonus lines={lines}/>
      <div className="cart-total"><p>{lines.length > 0 && lines.every(l => l.product.kind === "test") ? "Keine Lieferung · keine Versandkosten" : shippingNoticeShort}</p><p className="cart-total-sum">Gesamtsumme: <strong>{formatEuro(cartTotal(cart))}</strong></p></div><PriceVatNotice cautious={lines.some(l => isValueVoucher(l.product))}/>
      <div className="cart-actions"><Link className="btn btn-outline" to="/gutscheine">Weitere Gutscheine</Link><Link className="btn btn-outline" to="/abos">Weitere Abos</Link><Link className="btn btn-gold" to="/checkout">Zur Kasse</Link></div>
    </>}
  </main></>;
}
