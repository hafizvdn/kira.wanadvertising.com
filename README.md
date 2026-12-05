# WAN ADVERTISING — Price Calculator

Staff price calculator for **calculator.wanadvertising.com**: Banner, Sticker, Board and Signboard (draft).

**→ Full step-by-step setup: [docs/SETUP.md](docs/SETUP.md)** (Google Sheet prices + Cloudflare + domain)

Stack: Vite + React + TypeScript + Tailwind CSS v4 + shadcn/ui. Static site, no server.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # pricing tests
npm run build    # outputs dist/
```

## Where things live

| Path | What |
|---|---|
| `src/lib/pricing/*.ts` | Pricing and layout maths (pure functions, tested in `tests/`) |
| `src/lib/defaults.json` | Fallback prices used when the price sheet can't be reached |
| `src/lib/prices.ts` | Loads prices from the Google Sheet and caches them on the device |
| `src/lib/quote.ts` | Quotation text, WhatsApp link, **company details (`COMPANY`)** |
| `src/pages/*.tsx` | One page per calculator, plus the printable quotation |
| `src/components/ui/` | shadcn/ui components |

## Prices from Google Sheet

1. Create a Google Sheet with a tab named **Prices**, and import `docs/prices-template.csv` into it.
   Columns: `calculator | key | label | rate | note`. Leave `rate` empty when there's no fixed price yet; staff will type it in.
2. Pick **one** way to connect it:
   - **Apps Script (recommended — private sheet + enables Admin page):**
     1. In your sheet, open **Extensions → Apps Script** and paste `docs/apps-script.gs`.
     2. Set the Admin password: open **Project Settings** (gear icon) → **Script Properties** → **Add script property** with Property `ADMIN_PASSWORD` and your chosen password as Value. Add a second property `STAFF_PASSWORD`: the shared password staff type to open the calculator.
     3. Click **Deploy → New deployment → Web app** (*Execute as: Me*, *Who has access: Anyone*) and copy the `/exec` URL.
   - **Publish CSV (read-only, no Admin write support):** File → Share → Publish to web → the *Prices* tab → CSV. Copy the URL.
3. Set `VITE_PRICES_URL` to that URL (`.env.local` for dev; Cloudflare Pages → Settings → Environment variables for production), then redeploy.

The app loads prices on start and when you tap ⟳. If it can't reach the sheet, it uses the last prices it saved, then `defaults.json`.
Staff can **override** any rate with the switch next to it. Overrides are remembered on that device.

### Admin page (`/#/admin`)

### Staff login

- The whole app is behind a staff password. Google Apps Script checks it (`STAFF_PASSWORD`), so the price sheet link returns nothing without it.
- Each device stays logged in for 30 days with its own random login token (the password is not stored on the device). **Log out** is in the footer.
- **Brute-force protection:** after 10 wrong passwords within 15 minutes, password logins pause for 15 minutes (staff and admin are counted separately). Devices that are already logged in keep working. During a lockout, attempts are not logged, so the history can't be flooded.
- **Email alert:** when a lockout happens you get an email (to the Google account that owns the script, or to the `ALERT_EMAIL` Script Property; set it to `off` to disable). It lists the wrong attempts, and you get at most one per hour each for staff and admin. After pasting the script, run `testAlertEmail` once in the Apps Script editor (▶ Run) to allow sending email.
- Use a **strong** `STAFF_PASSWORD` and `ADMIN_PASSWORD`: 4 random words or 14+ characters (e.g. `kopi-banner-harimau-77`), never a single word or `wan2024`.
- To log out one person or everyone: **Admin → Staff Logins → Logged-in devices**. To lock everyone out for good (e.g. a staff member leaves), change `STAFF_PASSWORD` in Script Properties. That also logs out every device.
- The Admin page unlocks with `ADMIN_PASSWORD` and then uses a 12-hour admin token.
- The `ADMIN_PASSWORD` also works as a staff password.
- Staff type their **name** when logging in. Every attempt (success or wrong password) is added to a **Logins** tab in the sheet (Time | Name | Result | Device). The tab is created on the first login and keeps the newest 5000 rows. You can view it on the **Admin page → Staff Logins** (who's using it, recent activity, and a warning about wrong-password attempts).
- Limits: the name is typed by the user (not verified), no IP address is recorded, and a device that stays logged in for 30 days is only logged again when it logs in next time.

### Admin page

- Open `/#/admin` (or click the lock icon in the top header) and sign in with the `ADMIN_PASSWORD` configured in Apps Script Properties.
- The password is verified server-side by Apps Script (never stored in the frontend bundle) and kept only for the current browser tab session.
- From the Admin page you can search/filter rates by calculator, edit rates/labels/notes, add or remove price keys, sync changes directly to the Google Sheet, and clear local device overrides.

## Deploy (Cloudflare Pages)

1. Cloudflare dashboard → Workers & Pages → Create → Pages → connect this GitHub repo.
2. Build command `npm run build`, output directory `dist`, env var `VITE_PRICES_URL`.
3. Custom domains → add `calculator.wanadvertising.com`. If the domain's DNS is elsewhere, add a
   `CNAME calculator → <project>.pages.dev` record.
4. Optional, staff only: Zero Trust → Access → add an application for the subdomain and allow staff emails (free up to 50 users).

Every push to `main` deploys automatically.

## Still to do

- Real rates for Banner, Board (per material/thickness), Mirrorkote, Vinyl, Reverse UV, Plotting, cutting, and Signboard base rates (`signboard.base.<acp|metal|acrylic|pvc|tarpaulin|polycarbonate|poly_lightbox>`, plus `signboard.lightbox_uv_package` = 30 and `signboard.minimum` = 0).
- Logo and company details in `src/lib/quote.ts`.
