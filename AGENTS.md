<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep shared brand chrome and editable spa content centralized in reusable components/data modules so all twenty routes remain visually consistent and easy to update.
- Keep massage, partial massage, duration-specific pair upgrades and literal subscription offer prices in the shared content module; derive voucher amounts and subscription regular totals from individual prices to prevent drift.
- Treat the uploaded home-page composition as the structural visual reference; use the original reception and logo assets rather than embedding the reference screenshot.
- Contact data, hours and the mailto template live only in src/lib/contact.ts; pages import them so every page shows identical details.
- Keep withdrawal contact links in the shared contact module separate from appointment templates; isolate withdrawal print styles so other legal pages remain unchanged.
- Use the shared BrandHeading for the home introduction and explicitly opted-in page headers so the brand name and gold diamond divider always share the same styling.
- Keep price-page photo mappings separate from price data and render permanent images through shared massage-card components, so presentation changes cannot alter massage prices or other pages.
- Keep native semantic gold cursor assets and the single decorative canvas in the root-mounted cursor system; native cursor fallbacks preserve precise input and reduced-motion accessibility.
- Derive the shop catalog from shared voucher and subscription data; keep per-product payment-link fields and a fail-closed sales gate separate from pricing to prevent unintended payment activation.
- Resolve product-card and cart images from the catalog product ID through one shared image component; store catalog photo and massage metadata once to keep reloaded cart previews consistent without separate image lists.
- Keep value-voucher cents validation in money.ts and cart keys as product ID plus amount; only the explicit value product accepts custom amounts, while unverified gift-code redemption remains disabled.
- Exclude Bun test files from the browser application TypeScript program because Bun's global fetch augmentation conflicts with generated Cloud fetch adapters; run the tests separately with Bun.
- Centralize interim launch copy and the public/full-site switch in the launch module; enforce the public exact-path allowlist at the server entry and root navigation boundary so draft pages cannot be opened directly while previews retain all existing routes.
- Keep the launch switch default-off and let only an explicit "true" build flag (VITE_PUBLIC_COMING_SOON) turn it on, so the live site shows the full site and a build can restore the interim page without exposing draft pages.
- Select launch presentation from the request hostname using an isomorphic helper, never forwarded headers or a public query bypass; preview-only view selection preserves internal full-site editing without creating customer accounts.
- Protect applicant-email text with Gmail-only screen/difference wrappers and Outlook text-fill fallbacks, excluding images; use Outlook-only VML background, explicit image dimensions and fixed social cells while preserving fluid layout in other clients.

- Order emails go out only after independently verified payment: one combined customer email (subject "Ihre Bestellung und Zahlung sind bestätigt – Royal Krabi") with five server-built PDFs for newly released legal versions (historical four-document versions remain preserved) (src/lib/order-pdf.server.ts, pdf-lib) plus one operator notice; send attempts are logged in shop_email_events and retryPaidOrderEmails re-sends from stored order data without touching payment state.
- Website and PDFs render the shared legal version registry; freeze historical identity literals, reject missing versions, and block new checkout/email documents until a complete version is released; add versions instead of editing historical entries.
- Show unreleased AGB supplements only in internal previews; keep public and order versions released.
- Keep unreleased consolidated business rules and review notes in the legal draft module; register each new legal version without mutating historical texts, and show its preview status on legal/product/checkout views without changing sales or payment gates.
- Keep confirmed purchase-rule data and notices in purchase-rules.ts, consumed by drafts and customer views; snapshot superseded draft registry entries before revision so historical documents remain unchanged. This prevents contradictory wording without activating payment or acceptance workflows.
- All customer-facing emails share the brandEmailHtml shell and emailBlocks from src/lib/application-email.ts (logo, divider, contact block, social footer) so styling and Gmail/Outlook protections stay identical.
- Keep withdrawal launch exceptions limited to the public withdrawal page, the operator login shell and exact runtime-resolved withdrawal RPC URLs; require authenticated server-side admin-role checks and RLS for all administration reads/updates, allowing only handling status/notes so orders remain untouched.

## GitHub sync
- Use CartQuantity for mini-cart, cart and checkout quantity edits through useCart.setQty; one session cart keeps totals and bonus calculations synchronized without separate checkout state.
- Push site changes to github.com/Sebastian-Develop/Royal-Krabi (branch main) after each meaningful change via https://connector-gateway.lovable.dev/github with headers `Authorization: Bearer $LOVABLE_API_KEY` and `X-Connection-Api-Key: $GITHUB_API_KEY`; use Git Data API with `base_tree` and only changed files, since full-tree posts (155 entries) fail with 422.

- Reuse ChristmasCartBonus in the mini-cart scroll area so quantity changes share cart bonus rules and checkout actions stay reachable.
- Keep the seasonal Christmas look in src/config/seasonal.ts (switch + Berlin dates), src/components/seasonal/ and the .theme-christmas class; promotion banner/countdown keep following christmas-promotion.ts so the look can be removed without touching sales logic.
