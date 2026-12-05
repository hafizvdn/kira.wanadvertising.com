# WAN Advertising Calculator v2: calculator.wanadvertising.com

## Context
The current calculator (`wan-advertising-v1.4.html`, 48 KB) is a single file. It has a home screen with 4 tiles, and the Banner, Sticker and Board calculators are each a whole HTML page escaped inside an `<iframe srcdoc>`. Problems:
- It's hard to edit. Each calculator has its own CSS and JS and its own style, and Sticker mixes Malay and English.
- Pricing is mixed in with the UI code. Sticker has hardcoded rates (White RM7 for a run ≤12″, otherwise RM6; Transparent RM6). Banner and Board make staff type the rate every time. Many options say "pricing pending" (Mirrorkote, Vinyl, Reverse UV, Plotting, cutting).
- Signboard has a tile but no calculator.

The goal is a clean v2 for **staff only**, hosted free at `calculator.wanadvertising.com`, with **prices managed in a Google Sheet**, a **Signboard** calculator, **one consistent look and language**, and **better quotation output**.

## Stack: Vite + React + TypeScript + Tailwind CSS v4 + shadcn/ui (static site)
- **shadcn/ui** (as requested). It's the original React version. Components are copied into `src/components/ui/` (Card, Button, Input, Select, Label, Tabs, Switch, Badge, Separator, Sheet/Drawer, Sonner toast, Table for the quote). They are accessible (Radix) and touch-friendly, and we own the code, so they can be restyled freely.
- **Theme:** shadcn CSS variables set to the WAN brand. `--primary` is yellow `#ffcc08` with dark text, background `#f7f6f2`, `--radius` 1rem, Poppins font.
- **Vite SPA**, not Next.js. There's no server or SEO need, the build is pure static files for Cloudflare Pages, and hash routing (`/#/board`) needs no server rewrites.
- **Shared building blocks** (dimension inputs plus unit conversion, rate fields, total card, SVG preview, quote actions) become React components, which removes v1.4's duplication.
- **lucide-react** icons (shadcn default) for the tiles.
- **Vitest** for unit tests of the pricing and layout maths.

shadcn mapping: home tiles → `Card` + `Button`, calculator switcher → `Tabs` (scrollable on mobile), dropdowns → `Select`, "Override rate" → `Switch`, "Copied!" → `Sonner` toast, mobile preview enlarge → `Drawer`, quotation line items → `Table`.

## Proposed structure (new repo, currently empty)
```
src/
  lib/pricing/      banner.ts, sticker.ts, board.ts, signboard.ts  ← pure functions, ported 1:1 from v1.4
  lib/prices.ts     loads rates from Google Sheet, caches in localStorage, falls back to defaults
  lib/defaults.json current known rates (offline fallback)
  lib/quote.ts      builds the quotation text/data
  components/ui/    shadcn/ui generated components
  components/       DimensionInput, UnitSelect, TotalCard, Preview, QuoteActions, CalcTile, AppHeader
  pages/            Home, Banner, Sticker, Board, Signboard, Quote  (hash routing: /#/banner …)
tests/              pricing tests built from the v1.4 behaviour
```

## Pricing from Google Sheet
- One sheet with columns `calculator | key | label | rate | min | note`, e.g. `sticker | white_short | White ≤12″ | 7 | 0`.
- **Option A (simplest):** publish the sheet as CSV (File → Share → Publish to web) and the site fetches that URL.
- **Option B:** a small Apps Script `doGet()` that returns JSON. It's cleaner, and the sheet itself stays private.
- On load: fetch, then cache in localStorage, then fall back to `defaults.json` if offline. A small "Prices updated: <time>" label is shown, plus a manual refresh button.
- Staff can still **override** the rate field for a one-off quote (same as today's Banner/Board behaviour).

## Improvements
1. **Port the existing logic exactly:**
   - Board: 48×96 nesting, auto-rotate, min 1 sqft, multi-board pagination.
   - Sticker: 48″ printable roll, gap and margin, auto orient, minimum charge.
   - Banner: area × rate, min per piece plus finishing.
   - The SVG previews are kept.
2. **Signboard calculator.** I need the pricing rules from you: types (lightbox, 3D letters, frame…), what drives the price (sqft, per letter, frame material, lighting, installation).
3. **Unified UI.** One design system (WAN yellow `#ffcc08`, Poppins), one language (**English by default**, BM optional later), mobile-first.
4. **Quotation output:** copy text, **Share to WhatsApp** (`wa.me` link), and a **printable quotation** (print CSS → Save as PDF) with logo, quote no., date, line items and validity note. A multi-item "quote basket" can come later.

## Design (wireframes)
Theme: WAN yellow `#ffcc08` header and accents, warm off-white background `#f7f6f2`, white cards, Poppins, 16px rounded corners. Mobile-first.

Home: sticky header (logo, "Prices updated 10:42" with a ⟳ refresh button), then a 2×2 grid of tiles (Banner / Sticker / Board / Signboard). Each tile has an icon, name, a one-line description and the starting rate from the Sheet.

Calculator page (desktop is 2 columns, mobile stacks):
- Top: back arrow, then a tab bar Banner | Sticker | Board | Signboard.
- Left card "01 Specification": material, finishing, unit, W × H, qty and the calculator-specific fields.
- Left card "02 Pricing": rate pre-filled from the Sheet, with an "override" toggle that unlocks editing.
- Right: a yellow sticky **total card** (big RM total, price/pc, formula line, notices such as "Min 1 sqft applied"), then the live SVG preview, then a stats row (area, boards/roll length, usage %).
- Bottom action bar (fixed on mobile): [Copy] [WhatsApp] [Print quote].

Mobile requirements (main use case is staff on phones):
- Single column below 700px. The tab bar scrolls sideways, and the home tiles become 2 columns (1 column below 360px).
- A compact total bar sticks to the top while scrolling, and Copy / WhatsApp / Print sit in a fixed bottom bar (thumb reach, safe-area padding for iPhone).
- Inputs are at least 16px font so iOS doesn't zoom. Number fields use `inputmode="decimal"`. Tap targets are at least 44px.
- The SVG preview scales to screen width with tap-to-enlarge, and the preview and stats sections can be collapsed to keep the form short.
- WhatsApp share opens the WhatsApp app directly via a `wa.me` link.
- Tested at 360×740 (Android), 390×844 (iPhone) and tablet, plus desktop.

Printable quotation (A4): logo and company details, then quote no. and date, then a line-item table (item, spec, qty, unit price, total), then the grand total, then validity and terms.

## Hosting / deploy
- **Cloudflare Pages** connected to this GitHub repo, so each push to `main` deploys automatically. The build is `npm run build`, output `dist/`.
- DNS: add `CNAME calculator → <project>.pages.dev`, then add the custom domain in Pages. HTTPS is automatic.
- Optional for staff-only: **Cloudflare Access** (free ≤50 users) puts an email login in front of the site without any code.

## Steps
1. Scaffold Vite + React + TS, Tailwind v4 and `shadcn init`. Add the components, the WAN theme variables and Vitest. Then build a clickable mockup (Home, Board page, quotation) for design approval on mobile and desktop.
2. Port the pricing functions and write tests that reproduce v1.4 outputs for sample inputs.
3. Build the shared components, then the Banner, Sticker and Board pages.
4. Add the Google Sheet price loader with fallback.
5. Add the quotation (copy, WhatsApp, print).
6. Build Signboard once its rules are given.
7. Add deploy docs (README: Sheet setup, Cloudflare Pages, DNS).

## Verification
- `npm test`: pricing tests match v1.4 results (e.g. Sticker 10×10 in, qty 20, White → same RM as v1.4).
- `npm run build && npm run preview`, then check every calculator with Playwright screenshots at mobile and desktop widths. Side-by-side spot checks against the v1.4 file.
- With the Sheet URL unreachable, confirm the fallback prices are used.

## Open items for you
- Signboard pricing rules.
- Current real rates for Banner (Tarpaulin/Bunting/Mesh), Board (per material/thickness), and Mirrorkote/Vinyl/Reverse UV/Plotting/cutting. These can go straight into the Sheet.
- Logo file and the details for the quotation footer (address, phone, SSM no.).
