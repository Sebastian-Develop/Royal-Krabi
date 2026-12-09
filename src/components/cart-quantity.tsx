import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MAX_QUANTITY } from "@/lib/cart";

export function CartQuantity({ name, quantity, onChange, disabled = false }: {
  name: string;
  quantity: number;
  onChange: (quantity: number) => void;
  disabled?: boolean;
}) {
  return <div className="cart-qty" role="group" aria-label={`Menge ${name}`}>
    <Button type="button" variant="outline" size="icon" className="size-11 shrink-0" aria-label="Menge verringern" title={quantity === 1 ? "Artikel entfernen" : "Menge verringern"} disabled={disabled} onClick={() => onChange(quantity - 1)}><Minus size={16}/></Button>
    <input type="number" min={1} max={MAX_QUANTITY} step={1} inputMode="numeric" value={quantity} aria-label="Menge" disabled={disabled} onChange={event => onChange(Number(event.target.value) || 1)}/>
    <Button type="button" variant="outline" size="icon" className="size-11 shrink-0" aria-label="Menge erhöhen" title="Menge erhöhen" disabled={disabled || quantity >= MAX_QUANTITY} onClick={() => onChange(quantity + 1)}><Plus size={16}/></Button>
  </div>;
}