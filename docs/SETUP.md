# Setup guide: price sheet + Cloudflare

Takes about 30 minutes. You need a Google account and a Cloudflare account (both free).

- [Part A: Price "database" (Google Sheet)](#part-a-price-database-google-sheet)
- [Part B: Host on Cloudflare Pages](#part-b-host-on-cloudflare-pages)
- [Part C: Connect calculator.wanadvertising.com](#part-c-connect-calculatorwanadvertisingcom)
- [Part D (optional): Staff-only login](#part-d-optional-staff-only-login)
- [Part E: Daily use](#part-e-daily-use)
- [Troubleshooting](#troubleshooting)

---

## Part A: Price "database" (Google Sheet)

The calculator reads its prices from a Google Sheet. A small Apps Script turns the sheet into a link the app can read,
and the sheet itself stays private.

### A1. Create the sheet
1. Go to <https://sheets.google.com> → **Blank spreadsheet**.
2. Name it `WAN Calculator Prices`.
3. Rename the tab at the bottom (`Sheet1`) to **`Prices`**. The spelling must match exactly.

### A2. Import the template
1. Download [`docs/prices-template.csv`](prices-template.csv) from GitHub (open it → **Download raw file**).
2. In the sheet: **File → Import → Upload** → choose the CSV.
3. Import location: **Replace current sheet** → **Import data**.

You'll get these columns:

| calculator | key | label | rate | note |
|---|---|---|---|---|
| sticker | white | White sticker (RM/sqft) | 6 | |
| sticker | white_short | White sticker short run (RM/sqft) | 7 | |
| board | acrylic.3 | Acrylic 3mm (RM/sqft) | | |

### A3. Fill in the rates
- **`rate`** must be numbers only: `6`, `7.5`. Don't type `RM`.
- **Leave `rate` empty** when there's no fixed price, and the app will ask staff to type it in.
- **Don't change** `calculator` or `key`, because the app looks prices up by these. `label` and `note` are only for you.
- **Board rates** have one row per material and thickness:
  `board | <material>.<thickness> | …` where material is `acrylic`, `high_impact`, `pvc` or `acp` and thickness is `2`–`10`.
  Examples: `board | acrylic.3`, `board | pvc.5`, `board | acp.4`.

### A4. Turn the sheet into a link (Apps Script)
1. In the sheet: **Extensions → Apps Script**.
2. Delete the sample code, paste the whole of [`docs/apps-script.gs`](apps-script.gs), then click **Save** 💾.
3. Click **Deploy → New deployment**.
4. Click ⚙ next to "Select type" → **Web app**.
   - Description: `prices`
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy** → **Authorize access** → pick your Google account.
   - If you see "Google hasn't verified this app": click **Advanced → Go to (project) (unsafe) → Allow**. It's your own script.
6. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/AKfy…/exec`. You need it in Part B.

### A5. Test it
Open the URL in your browser. You should see something like:

```json
{"banner.tarpaulin":null,"sticker.white":6,"sticker.white_short":7, ...}
```

### Good to know
- **Changing prices** in the sheet takes effect immediately, with no redeploy. Staff tap ⟳ in the app, or reopen it.
- **If you edit the script code**, go to **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**.
  That keeps the same URL. Don't use "New deployment", which creates a new URL.
- Only the price numbers are visible through the link. The sheet itself stays private.

---

## Part B: Host on Cloudflare Pages

1. Sign up or log in at <https://dash.cloudflare.com> (Free plan).
2. Left menu: **Workers & Pages → Create → Pages** tab → **Connect to Git**.
3. Connect GitHub and allow access to `hafizvdn/kira.wanadvertising.com` → select it → **Begin setup**.
4. Build settings:

   | Setting | Value |
   |---|---|
   | Project name | `wan-calculator` (gives `wan-calculator.pages.dev`) |
   | Production branch | `main` |
   | Framework preset | `Vite` (or None) |
   | Build command | `npm run build` |
   | Build output directory | `dist` |

5. Open **Environment variables (advanced)** and add:

   | Name | Value |
   |---|---|
   | `VITE_PRICES_URL` | the Apps Script URL from A4 |
   | `NODE_VERSION` | `22` |

6. **Save and Deploy**. After about 1–2 minutes, open `https://wan-calculator.pages.dev`.
   The header should show a green dot and **Prices HH:MM**.

> ⚠️ `VITE_PRICES_URL` is built into the site. If you change it later, go to
> **Settings → Variables and Secrets**, then **Deployments → ⋯ → Retry deployment**.

---

## Part C: Connect calculator.wanadvertising.com

First check where the DNS for `wanadvertising.com` is managed. Look at the nameservers at your domain registrar, or search
"whois wanadvertising.com". If they end in `ns.cloudflare.com`, it's **Case 1**. Otherwise it's **Case 2**.

### Case 1: the domain is already on Cloudflare
1. Pages project → **Custom domains → Set up a custom domain**.
2. Enter `calculator.wanadvertising.com` → **Continue → Activate domain**.
3. Cloudflare adds the DNS record itself. The site is live with HTTPS within a few minutes.

### Case 2: DNS is somewhere else (cPanel, Exabytes, Shinjiru, GoDaddy…)
1. Pages project → **Custom domains → Set up a custom domain** → `calculator.wanadvertising.com` → Continue.
   Cloudflare will show the CNAME it needs.
2. Log in to your DNS provider (in cPanel: **Zone Editor**) and add:

   | Type | Name / Host | Target / Points to | TTL |
   |---|---|---|---|
   | CNAME | `calculator` | `wan-calculator.pages.dev` | Auto / 3600 |

3. Back in Cloudflare, wait until the domain shows **Active**. SSL is issued automatically, usually within 5–30 minutes and up to 24h.
4. Your main site `wanadvertising.com` is not affected.

---

## Part D (optional): Staff-only login

The site isn't listed on Google (`noindex`), but anyone with the link can open it. To restrict it to staff:

1. Cloudflare dashboard → **Zero Trust**. The first time, pick a team name and the **Free** plan (up to 50 users).
2. **Access → Applications → Add an application → Self-hosted**.
3. Application domain: `calculator.wanadvertising.com`. Session duration: e.g. `1 month`.
4. Add a policy: Action **Allow** → Include → **Emails** → list staff emails (or **Emails ending in** `@yourcompany.com`).
5. Save. Staff open the site, enter their email, and receive a one-time PIN. That's the whole login.

> Case 2 domains (DNS not on Cloudflare) can still use Access on `wan-calculator.pages.dev`; add that hostname as well.

---

## Part E: Daily use

| I want to… | Do this |
|---|---|
| Change a price | Edit the **Prices** sheet. Staff tap ⟳. |
| Add a board material/thickness price | Add a row `board | acrylic.5 | Acrylic 5mm | 14` |
| Give a one-off price | In the app, turn on **Override** next to the rate |
| Change company details on the quotation | Edit `COMPANY` in `src/lib/quote.ts` and push to `main` |
| Update the app | Push to `main`. Cloudflare redeploys in about 1 minute |
| Install on a phone | Open the site → Share → **Add to Home Screen** |

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Header shows **Default prices** | `VITE_PRICES_URL` isn't set, or the site wasn't redeployed after setting it (see Part B note). |
| Header shows **Offline** | The app couldn't reach the URL. Open it in a browser. If it asks you to sign in to Google, the deployment isn't set to **Anyone**: redeploy with that setting. |
| A rate says **Not in price sheet** | The row is missing, the `key` is misspelled, or the `rate` cell is empty or contains text. |
| Price changed in the sheet but not in the app | Tap ⟳. The app saves the last prices on the phone until it refreshes. |
| Custom domain stuck on **Pending** | Check the CNAME target spelling; make sure there's no other `calculator` A/CNAME record; wait up to 24h. |
| Cloudflare build fails | Check `NODE_VERSION` = `22`, build command `npm run build`, output `dist`. |
