# Keyf-i Kuruyemiş — catalog site

WhatsApp-first Turkish catalog (no cart/checkout) with an admin panel and an MCP server. Next.js 14 App Router + TypeScript + Tailwind 3 + Prisma/PostgreSQL, adapted from the ShopLamees stack (same locked versions).

## Run locally

```bash
npm install                 # also runs prisma generate
cp .env.example .env        # set AUTH_SECRET (32+ chars): openssl rand -base64 32

# Local Postgres (project-local, port 5433; Homebrew postgresql@16)
#   first time only:
/opt/homebrew/opt/postgresql@16/bin/initdb -D .postgres/data -U keyfi --auth=trust
npm run db:start
/opt/homebrew/opt/postgresql@16/bin/createdb -h /tmp -p 5433 -U keyfi keyfi_kuruyemis
npx prisma migrate deploy
npm run db:seed             # sample catalog + owner account (prints a generated password once)

npm run dev                 # http://localhost:3000   admin: /admin
npm run build && npm start  # production preview
npm run typecheck && npm run lint
npm run db:stop
```

`npm run db:seed` is idempotent: it only adds missing rows and never overwrites admin edits. Set `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env` before seeding to choose the owner login; if the password is empty a random one is printed once.

## Admin panel (`/admin`)

Turkish UI, server-checked auth (signed httpOnly cookie, bcrypt, 5-attempt rate limit, roles re-checked in the database on every request and action — unlike ShopLamees, whose admin was guarded only client-side).

| Section | What the shop can do |
| --- | --- |
| Panel | Orders awaiting approval, orders/delivered in the last 30 days, WhatsApp-click counts (7/30 days, daily chart), most-asked products, to-do list (sample data, missing allergens, draft FAQ), recent activity |
| Siparişler | Website orders with status tabs and search; one-click next step (Onayla → Hazırlanıyor → Yola çıktı → Teslim edildi), cancel with reason, manual status + note (buyer sees it), shop-only note, call / WhatsApp the buyer, map link, print. The menu shows the number of orders awaiting approval |
| Müşteriler | Registered buyers, their order count, close/reopen account; *(owner)* set a temporary password for a locked-out buyer |
| Ürünler | Create/edit/delete; gramaj options with optional TL prices and per-option availability; status (mevcut / fiyat sorulur / tükendi); featured, published, sample flag; images (upload, library, order, alt text); ingredients, allergens, storage; quick status/featured/published toggles in the list |
| Kategoriler | Name, URL, intro, icon, banner image, order, show/hide |
| Kampanyalar | Title, description, terms, start/end (auto-hidden after end), draft/published |
| Sıkça Sorulanlar | Groups, order, draft → approve (only approved answers appear) |
| Mağaza Bilgileri | WhatsApp (used by every button), phone, Instagram, address, Google Maps link + embed, opening hours, hero text/image, About story, real shop photos, announcement bar, privacy/KVKK text, logo; **Sipariş ve teslimat**: online ordering on/off, cash / card on delivery, delivery fee, free-delivery threshold, minimum order, delivery area note, order e-mail; **Satış koşulları**: sales & delivery terms (buyers must accept them at checkout once added) |
| Medya | Upload (auto WebP, max 1600 px), alt text, delete (blocked while in use) |
| Kullanıcılar *(owner)* | Owner / staff accounts, reset password, deactivate (kills sessions immediately) |
| MCP / Yapay Zekâ *(owner)* | Create/revoke API keys (read-only or read+write); key shown once, stored as SHA-256 |
| İşlem Kaydı *(owner)* | Audit log of every change from the panel and from MCP |

Every save refreshes the public site immediately (`revalidatePath`); pages otherwise revalidate every 5 minutes. WhatsApp-click tracking is anonymous (path, product slug, gramaj, time; no cookies, IPs or personal data).

## Delivery, legal texts and courier list

- **Teslimat** (`/admin/teslimat`): delivery zones in Konya (district, optionally specific neighbourhoods) each with fee, minimum order and free-delivery threshold; time slots (weekdays, order limit); cut-off minutes before a slot, days bookable ahead, closed dates. Addresses outside every zone cannot order.
- **Yasal Metinler** (`/admin/yasal`, owner): 8 pages at `/yasal/<slug>` (ön bilgilendirme, mesafeli satış, iade ve cayma, teslimat ve ödeme, KVKK, çerez, üyelik, gizlilik). Contracts support `{{SATICI_UNVAN}}`, `{{TOPLAM}}` … placeholders; the filled-in text accepted at checkout is stored per order (`order_documents`, delete-restricted) and e-mailed.
- **Mağaza Bilgileri → Yasal bilgiler**: seller name, tax office/no, address, e-mail, chamber and food registration no, ETBİS — shown in the footer. Optional Google Analytics id: loads only after cookie consent.
- **Kurye Listesi** (`/admin/kurye`): orders of a delivery day by slot with address, phone, amount and cash/card; expected, collected (delivered) and outstanding totals. Printable.
- Online ordering switches on only when: ordering enabled, a payment method, a zone, a slot, both checkout contracts and seller name/address exist (checklist in Mağaza Bilgileri → Sipariş).

## Buyer accounts, cart and orders

No online payment — **kapıda ödeme** only (cash or card at the door).

- **Cart** (`/sepet`): stored in the browser (localStorage), works before login, synced across tabs. Prices are always re-read from the database; unavailable or removed items are flagged. Products without a price can still be ordered — the shop confirms the amount.
- **Accounts** (`/kayit`, `/giris`): e-mail + password + mobile number, KVKK notice checkbox. Separate signed httpOnly cookie (`kk_customer`, 30 days) that can never be used as an admin session. Rate-limited login and sign-up.
- **Checkout** (`/siparis`, members or guests — guests track via a private `/siparis-takip/<token>` link): saved or new address, cash/card on delivery, note, sales-terms checkbox (when terms exist). Server re-validates everything: availability, payment method, minimum order, max 5 orders per buyer per hour.
- **My account** (`/hesabim`): orders with live status steps and history, cancel while “Onay bekliyor”, address book, profile, password change, account deletion (orders are kept for the shop's records but unlinked).
- **E-mail (optional):** set `RESEND_API_KEY` and `MAIL_FROM` to send order confirmations, status updates, password-reset links and new-order alerts to the shop. Without them nothing is e-mailed; the owner resets buyer passwords in **Müşteriler → Geçici şifre**.

## MCP server (`/api/mcp`)

Streamable HTTP, stateless, `Authorization: Bearer kk_…`. Create a key in **Admin → MCP / Yapay Zekâ**, then e.g.:

```bash
claude mcp add --transport http keyfi-kuruyemis https://<site>/api/mcp --header "Authorization: Bearer kk_..."
```

- **Read tools (any key):** `list_categories`, `list_products`, `get_product`, `search_site`, `list_campaigns`, `list_faq`, `get_store_settings`, `get_enquiry_stats`, `list_media`
- **Write tools (WRITE keys only):** `create_product`, `update_product`, `set_product_availability`, `set_product_prices`, `delete_product`, `add_image_from_url` (https only, internal addresses blocked), `upsert_category`, `upsert_campaign`, `delete_campaign`, `upsert_faq`, `delete_faq`, `update_store_settings`, and order tools `list_orders`, `get_order`, `update_order_status` (WRITE only, because orders contain buyers' personal data)

Writes use the same validation as the admin, are logged as `MCP: <key name>` and update the site immediately. The server instructions tell the AI never to invent prices, ingredients, allergens, hours or addresses.

## Deploying

Vercel + Neon (or any Postgres) + Vercel Blob:

| Env var | Notes |
| --- | --- |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Neon pooled and direct connection strings (set automatically by the Vercel Neon integration) |
| `AUTH_SECRET` | 32+ random characters |
| `BLOB_READ_WRITE_TOKEN` | Required for uploads on Vercel (local dev writes to `public/uploads/`) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Only used by the first `db:seed` |
| `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ALLOW_INDEXING` | Indexing stays off until both are set. The site URL is also used in e-mail links |
| `RESEND_API_KEY`, `MAIL_FROM` | Optional order / password e-mails (e.g. `Keyf-i Kuruyemiş <siparis@yourdomain>`, domain verified in Resend) |

On Vercel, `npm run vercel-build` applies pending migrations before building. Run `npm run db:seed` once against the production database (with `DATABASE_URL` pointing at it) to load the starter catalog and create the owner account.

## Where content lives

All content (products, categories, campaigns, FAQ, store info) is in the database and edited in `/admin`. `prisma/seed-data/*` is only the initial sample import. Images shipped with the site are in `public/images/...`; uploads go to Vercel Blob (or `public/uploads/` locally). Unknown facts stay empty and the UI hides them (no invented hours, prices, map pin, legal text).

## Design decisions

- Visual direction follows the "dark luxury storefront-4" reference (forest header/hero, cream body, gold rules) with the design-system tokens; header is forest rather than the cream header described in the design-system MD, per the reference image.
- Hero matches the storefront-4 reference: headline `Her lokmada keyif`, gold leaf-sprig divider, gold arcs over the photo, gold gradient CTA and outlined `WhatsApp’tan Sipariş`. Design-system alternative headline `Paylaşılan anların lezzeti` is one constant (`HERO_HEADLINE`).
- WhatsApp actions always use the official WhatsApp mark in its original colours (white glyph on #25D366, `src/components/ui/WhatsAppIcon.tsx`). Buttons keep the theme colours, because white text on WhatsApp green fails WCAG contrast (~2:1).
- Images: the 24 PNGs in `../images/` were converted to WebP (`cwebp -q 80`, 66 MB → 5.2 MB) into `public/images/{site,categories,products}/`. They are styled still lifes, used as illustrative imagery (product galleries say “Görsel temsilidir.”). Real shop photos go in `shopPhotos` (content.ts) and replace the editorial images automatically.
- To add more images: upload them in Admin → Ürünler / Medya (converted to WebP automatically).
- No logo file supplied → text wordmark until a logo is uploaded in Admin → Mağaza Bilgileri → Logo.
- Indexing is off until `NEXT_PUBLIC_ALLOW_INDEXING=true` and `NEXT_PUBLIC_SITE_URL` are set (see `.env.example`).

## Owner-content checklist (before launch)

All of these are now done by the shop in `/admin` — no code changes needed.

1. Original logo file → Mağaza Bilgileri → Logo (also replace `src/app/icon.svg` for the browser tab icon).
2. Confirm WhatsApp `+90 543 409 95 96` is the business line; add a phone number only if voice calls are accepted.
3. Full address (street/no.), Google Maps link + embed, opening hours → Mağaza Bilgileri.
4. Real products: names, gramaj, availability, prices (optional), ingredients, allergens, storage → Ürünler; switch off “Örnek veri” or delete the samples.
5. Real shop photos → Mağaza Bilgileri → Hakkımızda; confirm usage rights for supplied images.
6. Owner-approved shop story → Mağaza Bilgileri → Hakkımızda.
7. Delivery and opening-hours FAQ answers → Sıkça Sorulanlar (currently drafts, hidden).
8. Privacy policy / KVKK text from owner or legal adviser → Mağaza Bilgileri → Gizlilik.
9. Campaigns with dates and terms → Kampanyalar.
10. Production domain → `NEXT_PUBLIC_SITE_URL`; then enable indexing.
11. Online orders → Mağaza Bilgileri → Sipariş ve teslimat: delivery fee, free-delivery threshold, minimum order, delivery area note; switch card-on-delivery off if there is no POS device. Prices must be set on products for totals to appear.
12. Sales & delivery terms (mesafeli satış / ön bilgilendirme, iade/cayma) from the owner or legal adviser → Mağaza Bilgileri → Satış koşulları. The KVKK text (item 8) must also cover buyer accounts and orders.
