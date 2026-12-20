# Admin page: `src/pages/admin.tsx`

Notes for any AI or developer editing the Admin page (route `#/admin`).
Visual snapshot: `docs/admin-page.html` (static HTML of Prices tab, Inkjet, Rates; not interactive).

## What it is
The page where the owner edits every price the calculators use. Prices live in a Google Sheet
("Prices" tab) behind a Google Apps Script web app (`docs/apps-script.gs`). The page also shows
staff logins and lets the owner log out staff devices.

## Layout (top to bottom)
1. Header: mode badge ("Open Mode · Saves Locally on Device" or Sheet-connected), title
   "Price Sheet & Admin", buttons **Save** (shows "All Saved" when nothing changed), **Reload**, **Sync Sheet** / **Lock**.
2. Top tabs: **Price List** | **Staff & Logins**. Right side: search box ("Search any rate") and
   the **Show keys & notes** switch (`advanced`: shows Sheet keys, notes, delete buttons, "Add custom key" form).
3. Price List: 6 category tiles from `CATEGORY_META` (Inkjet, Sticker, Board, Signboard,
   Business Essentials, Quotation), each with a filled/total badge (`categoryProgress`).
4. Panels for the chosen category (`<Panel>` with zebra tables, one `<RateRow>` per rate):
   - **Inkjet** has sub-tabs (`inkjetSub`): `rates` (base print rates + material add-ons),
     `finishing` (eyelet, string, borders, rods, tripod), `design` (design tiers, Agent discount, LO/PO %),
     `v2` (fabric, magnetic sheet, sticker suite multipliers). Plus "Legacy Banner Keys" (reference only).
   - **Sticker**: the sticker markup (shared with Inkjet stickers). Other sticker prices live in `src/lib/pricing/sticker-cost.ts`; the old `sticker.*` roll rates are legacy (`fallbackOnly`).
   - **Board**: UV add-on + Material × Thickness grid (`BOARD_MATRIX_*`).
   - **Signboard**: bases + lightboard/minimum.
   - **Essentials**: Business Card v95 markup/design fees + other items.
   - **Quotation**: validity days + preview.
   - "Custom Rows in Sheet": Sheet rows that are not in the catalog.
   - When the search box has text, a single "Search Results" panel replaces the category view.
5. Staff & Logins: `<LoginHistory>` (`src/components/admin/login-history.tsx`): who logged in,
   failed attempts, lockouts, logged-in devices with Log out / Log out all. Plus "Local Device Overrides".

## Data flow
- **Catalog = source of truth for which rates exist**: `src/lib/admin-catalog.ts` (`ADMIN_CATALOG`).
  Each item: `id` = `calculator.key` (e.g. `inkjet.rate.uv1200.hi`), `sheetLabel`, `title`/`desc` (EN+MS),
  `unit`, optional `defaultRate` (built-in value used when the Sheet cell is blank), `tab`, `fallbackOnly`.
- `buildAdminDraft(rows)` merges Sheet rows with the catalog into editable draft rows (`rateText` string + parsed `rate`).
  `diffAdminDraft` finds changed rows; `findInvalidDraftIds` blocks save on bad numbers. `parseRateInput` (`src/lib/admin.ts`) parses input.
- Network calls (`src/lib/admin.ts`): `adminLogin`, `adminList`, `adminSaveRows`, `adminDeleteRow`,
  `adminSessions`, `adminRevoke`, `adminLogins`. All are POST text/plain to `PRICES_URL` (`src/lib/prices.ts`).
  Auth is `{ token }` (12h admin token from login, kept in sessionStorage `wan-admin-session-v1`).
  A response with `code: 'admin_session'` means the token expired → `lockAdmin()`.
- After save/list the page calls `applyPrices()` from `usePrices()` (`src/lib/price-context.tsx`),
  so calculators update right away. Calculators read rates with `useRate` / `usePrice` / helpers like
  `inkjetRateOf`, `resolveInkjetConfig` (`src/lib/pricing/inkjet.ts`), `resolveBcConfig` (`src/lib/pricing/business-card.ts`).

## Two save modes
- **Sheet mode** (`hasSheetAuth` true, after admin password via "Sync Sheet"): Save writes to Google Sheet for everyone.
- **Open mode** (no auth): Save only changes prices on this device (`applyPrices` locally). Nothing reaches the Sheet.

## ⚠️ Temporary switch
`REQUIRE_ADMIN_AUTH = false` (top of `admin.tsx`) and `REQUIRE_STAFF_AUTH = false` (`src/App.tsx`)
turn the login gates off. Set both back to `true` to re-lock. While staff login is off, devices get no token and use built-in prices, not the Sheet's. The Sheet itself stays protected by the Apps Script.

## How to add a new rate
1. Add an item to `STATIC_CATALOG` in `src/lib/admin-catalog.ts` (id `calculator.key`, EN+MS text, unit, `defaultRate`).
2. Put the default value in the pricing module (e.g. `INKJET_DEFAULT_RATES` in `src/lib/pricing/inkjet.ts`) and read it in the calculator.
3. Show it on the page: add `<RateRow id="calculator.key" ctx={rowCtx} />` inside the right `<Panel>` in `admin.tsx`.
   Rates not placed in a panel still appear in search results.
4. Run `npm test` and `npx tsc -b`. Tests: `tests/admin.test.ts`, `tests/admin-logins.test.ts`, `tests/apps-script.test.ts`.

## Rules
- All visible text is bilingual: use `en ? '...' : '...'` (EN and Bahasa Melayu).
- Use the existing UI parts (`Panel`, `RateRow`, `components/ui/*`, `ZEBRA_TR`, `TH_CLS`); no new UI libraries.
- Don't rename a catalog `id`: it is the row key in the Google Sheet. Old keys stay as `fallbackOnly` (see legacy `banner.*`).
- Never put passwords or tokens in code; they live in Apps Script Properties (STAFF_PASSWORD, ADMIN_PASSWORD).
