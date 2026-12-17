# Domain glossary

Words used across the WAN ADVERTISING price calculator. Use them as written here.

**Sticker cost module**: `src/lib/pricing/sticker-cost.ts`. The only place for sticker prices: supplier costs,
our own UV base rates, the Sticker Only list, plot cut fees and size rules. The Sticker page (`sticker-client.ts`)
and Inkjet Wall / Window / Vehicle Cut stickers (`inkjet-sticker.ts`) both read from it.
Don't copy its tables into another file; when the client sends a new price list, change it here only.

**Supplier cost**: what the supplier charges us per sqft, by material, print type, finishing and lamination or print option.

**Markup**: the multiplier from supplier cost to Retail rate. Admin rate `inkjet.sticker.sheet_retail_mult` (default 2.30).

**Retail rate**: price per sqft for walk-in customers, rounded to 5 sen.

**Agent rate**: Retail rate less 20%, rounded to 5 sen. Same rule for every sticker.

**Charged area**: sqft we bill after rounding each side up to the size steps and applying the minimum sqft per size.

**Rounding discount**: all customers round down to the nearest 10 sen; Retail paying cash also drops totals ending under RM0.50 to the ringgit.

**Package price**: price of the sticker job before design fee, installation and LO/PO surcharge.
