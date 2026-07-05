# SnugNest Upgrade — Change Log & Notes

## What this actually was (read this first)
The build brief assumed an existing e-commerce site with owner-managed inventory.
SnugNest is actually a 3-post **Amazon-affiliate content blog** — no cart, no
checkout, no products.json existed before this. Per your direction, this build:

- **Kept the blog exactly as it was** (all 3 posts, both legal pages, all copy —
  nothing deleted or rewritten).
- **Added a genuinely separate Store section** (`store.html` + `product.html`),
  built from scratch, alongside the blog.
- **Rebuilt the dashboard scope** so the owner can manage blog posts *and* store
  items *and* site settings *and* reviews *and* basic sales logging, all from
  one place — this goes beyond the original brief's dashboard, which only
  covered products.

One more early flag: the brief's mandated design system (specific font names,
`--color-jama` / `--color-udhar` tokens) is Hindi/Urdu ledger terminology from
what looks like a different, unrelated project. I didn't apply it. Instead the
whole site — new pages included — uses SnugNest's own existing design system
(Fraunces / Inter / JetBrains Mono, terracotta/sage/paper palette) so the store
doesn't look like a different website bolted onto the blog.

## New files
| File | Purpose |
|---|---|
| `data/site-config.json` | Site name, tagline, logo text — single source of truth |
| `data/products.json` | Store catalog (5 seeded items tied to existing posts) |
| `data/blog-posts.json` | Blog post metadata; holds the 3 legacy posts + anything added via the dashboard |
| `assets/config.js` | Loads site-config.json, applies it wherever `data-site="..."` appears |
| `assets/nav.js` | Hamburger menu toggle, shared by every page |
| `assets/store.js` | Product fetch/render helpers, price/stock formatting, star rendering, localStorage reviews |
| `assets/blog.js` | Blog post fetch/render helpers for the dynamic listing + template page |
| `assets/dashboard.js` | All dashboard logic: gate, tabs, CRUD for items/posts/reviews/sales |
| `store.html` | New storefront — product grid, separate from the blog |
| `product.html` | Product detail page: price, stock badge, Buy Now, reviews + review form |
| `blog-post.html` | Template that renders any dashboard-created post via `?slug=` |
| `dashboard.html` | Owner dashboard — gated, not linked from any public nav |

## Modified files
`index.html`, `posts/*.html` (3 files), `affiliate-disclosure.html`,
`privacy-policy.html` — each got: a hamburger toggle button + mobile nav
styling, a "Shop" link, the logo/title/footer wired to `site-config.json`, and
the shared scripts included. Body copy inside the legal pages (the actual
disclosure/policy paragraphs) was left as static text on purpose — dynamically
rewriting legal-sounding prose felt riskier than valuable; only the
brand-identity spots (logo, `<title>`, footer) are config-driven there.
`assets/style.css` — extended, not replaced: added stock-status colors (reused
from the existing palette), hamburger nav, store/product/review/dashboard
component styles, all inside the existing token system.

**Confirmed:** nothing existing was deleted. The 3 original posts are byte-for-byte
the same articles, just with an updated header/footer.

## How the "no backend" limits show up
- **Site settings / store items / blog posts**: dashboard edits an in-memory
  copy, then you click "Download updated ___.json" and replace the file in
  your project before your next deploy. Nothing saves itself.
- **Reviews**: stored in `localStorage`, visible only on the device that
  submitted them — labeled as demo/local-only in the UI. A shared backend
  (Supabase is a natural fit) is the real fix if you want reviews everyone
  can see.
- **Buy Now buttons**: link out to whatever URL you set per product (Amazon
  affiliate link, a payment link, a WhatsApp order chat — your choice). There's
  no checkout on the site itself.
- **Sales log**: manual entry in the dashboard for your own bookkeeping, since
  there's no payment processor to track real transactions automatically.

## Manual steps for you
1. Open `dashboard.html` in your editor and change `OWNER_EMAIL` from
   `owner@example.com` to your real email (it's an obscurity gate, not real
   security — anyone reading the page source can see it and get past it).
2. Replace the placeholder `buyUrl` values in `data/products.json` with your
   real Amazon affiliate links (or payment/WhatsApp links).
3. Add a GA4 measurement ID site-wide when you're ready to track visitors —
   the dashboard's Traffic tile just links to your GA4 report, it doesn't pull
   numbers in.
4. Add your AdSense publisher ID to the commented-out tag in `index.html`
   once approved.
5. After any dashboard edit, download the updated JSON file and commit/upload
   it to actually publish the change.

## Flagged as future work, not built
- Real authentication for the dashboard (Supabase/Firebase) instead of the
  email-match gate.
- Shared, server-side reviews instead of localStorage.
- A real payment processor (e.g. Razorpay) for actual checkout and automatic
  sales tracking.
- Live GA4/AdSense numbers pulled into the dashboard (needs OAuth + their
  APIs) instead of linking out to each dashboard.
- Static-generated product/post pages (one physical HTML file each) for
  better SEO than the current `?id=` / `?slug=` router — noted as Option B in
  the original brief.

## Testing done
Ran the site through a local server and exercised the actual JS (not just a
read-through): product grid renders from JSON, product detail + review
submission works, bad IDs/slugs show a calm empty state instead of breaking,
the homepage's guide list renders from `blog-posts.json`, the hamburger menu
opens, and the dashboard gate correctly blocks a wrong email and unlocks on
the right one — then adding an item, adding a post, and logging a sale all
produced correct downloadable JSON.
