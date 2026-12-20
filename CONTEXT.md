# Domain glossary

Words used across the WAN ADVERTISING price calculator. Use them as written here.

**Sticker cost module**: `src/lib/pricing/sticker-cost.ts`. The only place for sticker prices: supplier costs,
our own UV base rates, the Sticker Only list, plot cut fees and size rules. The Sticker page (`sticker-client.ts`)
and Inkjet Wall / Window / Vehicle Cut stickers (`inkjet-sticker.ts`) both read from it.
Don't copy its tables into another file; when the client sends a new price list, change it here only.

**Supplier cost**: what the supplier charges us per sqft, by material, print type, finishing and lamination or print option.

**Markup**: the multiplier from supplier cost to Retail rate. Admin rate `inkjet.sticker.sheet_retail_mult` (default 2.30).

**Retail rate**: price per sqft for walk-in customers, rounded to 5 sen (Coarse Aluminum Foil and the Clear Eco / Epson floor and cap rates keep the seed's exact sen).

**Agent rate**: price per sqft for agents, from the client's price seed: supplier cost × 1.91 (rounded to 5 sen), or the seed's own Agent tier for our UV prints, Clear / Frosted and One Way Vision. Only prices with no Agent column in the seed (Sticker Only list, plot cut Small / Big) use Retail less 20%.

**Price seed**: the client's price database export (`price-database-seed.json`, 20 Dec 2026). When it and the Sticker Calculator disagree, the seed wins.

**Charged area**: sqft we bill after rounding each side up to the size steps and applying the minimum sqft per size.

**Order total**: `src/lib/pricing/order-total.ts`. Turns a subtotal into the total: LO/PO surcharge (Retail only, Admin rate `inkjet.lopo_pct`, shared by Inkjet and the Sticker page), Rounding discount and the deposit note (full payment below RM30, else 50%). Calculators add up their own parts and call it; don't copy these rules into a calculator.

**Rounding discount**: all customers round down to the nearest 10 sen; Retail paying cash also drops totals ending under RM0.50 to the ringgit.

**Package price**: price of the sticker job before design fee, installation and LO/PO surcharge.

**Inkjet price list**: `src/lib/pricing/inkjet-price-list.ts`. Every Inkjet Admin price row, declared once: Sheet key(s),
label (EN/MS), unit, formula fallback, cost mode and prefilled costs. The Admin tiles pick rows by id; the Admin catalog and the
cost columns are generated from it. Sheet keys never change name. Add or change an Inkjet price row here only.

**Area tier**: the UV price step by billed area: up to 4 sqft, over 4 to 11 sqft, over 11 sqft (`tierOf` in the Sticker cost module).
