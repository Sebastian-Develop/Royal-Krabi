import { expect, test } from "bun:test";
import { addItem, cartTotal, cartLines, removeItem, setQuantity, normalizeCart, MAX_QUANTITY } from "./cart";
import { shopProducts } from "./shop";

const card5 = shopProducts.find(p => p.name === "5er Royalpass · Royal Thai Massage – ohne Öl");
const voucher = shopProducts.find(p => p.name === "60 Minuten Royal Thai Massage – ohne Öl");
if (!card5 || !voucher) throw new Error('Missing catalog fixtures');
const variable = shopProducts.find(p => p.price === null);

test("Total sums all lines with no shipping cost", () => {
  let c = addItem([], card5.id); c = addItem(c, voucher.id); c = addItem(c, voucher.id);
  expect(cartTotal(c)).toBe(280 + 2 * 59);
});
test("Quantity change and removal", () => {
  let c = setQuantity(addItem([], voucher.id), voucher.id, 3);
  expect(cartLines(c)[0].subtotal).toBe(177);
  c = removeItem(c, voucher.id);
  expect(c).toEqual([]);
});
test("A 65 euro voucher can be increased with its total recalculated", () => {
  const item = shopProducts.find(p => p.kind === "voucher" && p.price === 65);
  if (!item) throw new Error("Missing 65 euro voucher");
  const cart = setQuantity(addItem([], item.id), item.id, 3);
  expect(cartLines(cart)[0]?.quantity).toBe(3);
  expect(cartTotal(cart)).toBe(195);
});
test("A 65 euro voucher can be decreased with its total recalculated", () => {
  const item = shopProducts.find(p => p.kind === "voucher" && p.price === 65);
  if (!item) throw new Error("Missing 65 euro voucher");
  const cart = setQuantity(setQuantity(addItem([], item.id), item.id, 3), item.id, 2);
  expect(cartLines(cart)[0]?.quantity).toBe(2);
  expect(cartTotal(cart)).toBe(130);
});
test("Variable-amount vouchers and unknown items are not cartable", () => {
  if (variable) expect(addItem([], variable.id)).toEqual([]);
  expect(normalizeCart([{ productId: "x", quantity: 1 }])).toEqual([]);
  expect(normalizeCart([{ productId: voucher.id, quantity: 999 }])[0].quantity).toBe(MAX_QUANTITY);
  expect(setQuantity(addItem([], voucher.id), voucher.id, 0)).toEqual([]);
});
