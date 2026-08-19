# 🏛️ Bab-ul-Fatah — Expert Technical & Product Audit

**Project:** Pakistan-based online Islamic bookstore (Next.js 16 / React 19 / Tailwind v4 / Prisma + Neon Postgres)
**Audit date:** 2026-08-19
**Auditor:** Arena.ai — Senior Full-Stack / E-Commerce Review
**Scope:** Architecture, Security, Performance, UX/UI, Accessibility, SEO, Code Quality, Feature Parity vs. "world-class" benchmarks.

> **Verdict at a glance:** This is a **genuinely ambitious, well-structured store** with a refined brand identity (deep-teal + Islamic-gold palette, Playfair/Noto Naskh typography, geometric motifs), a strong component library (shadcn/ui), AI assistant, and a clean Prisma schema. However, it is **kept out of "world-class" by a set of critical security, hygiene and architecture problems** — most notably a **live production database password committed to Git**, `ignoreBuildErrors`, two competing product-page routes, ~5 MB of dead/zombie files, and a checkout that trusts client input. Fix the P0 list first; the rest is polish.

---

## 📊 Scorecard

| Category | Score | Notes |
|---|:-:|---|
| Visual design & brand | **8.5 / 10** | Cohesive, premium, bookish. Held back by a few gimmicky components. |
| Interactivity / UX | **7 / 10** | Lots of components, but many duplicate/unused; AI assistant is a genuine differentiator. |
| Front-end architecture | **6 / 10** | Clean layout, but two product routes, dead `(1).tsx` files, everything `force-dynamic`. |
| Backend / data model | **6.5 / 10** | Good schema bones; missing reviews, payments, shipping, discounts, inventory. |
| **Security** | **2.5 / 10** | **Committed DB credential, build errors suppressed, no CSRF/rate-limit on checkout.** |
| Performance | **6 / 10** | No caching strategy, 282 tracked scripts, heavy images, inline Edge catalog. |
| Accessibility | **5 / 10** | Zoom disabled, 100 untyped buttons, partial aria coverage. |
| SEO | **7 / 10** | Sitemap, JSON-LD, metadata present; duplicated `/shop` vs `/buy` content hurts. |
| Code quality / DX | **4 / 10** | `ignoreBuildErrors`, TS off, 282 one-off scripts committed, no tests, no CI. |
| Islamic-product fit | **6 / 10** | No RTL, no Quran/Arabic typography optimization, no Hijri dates, no prayer-adjacent features. |

> **Overall: 60 / 100 — "Promising premium store, not yet production-hardened or world-class."**

---

## 🔴 P0 — CRITICAL (fix before any further feature work)

### 1. Live Neon production database password committed to Git
**File:** `postgresqlneondb_ownernpg_bBuF46vJZ.env` (tracked in Git at commit `c7a34c3`)
```
postgresql://neondb_owner:npg_bBuF46vJZtin@ep-purple-sound-an0pg3dn-pooler.../neondb
```
- The full read/write connection string, including the password, is in the working tree **and in Git history on `main`**.
- Anyone with repo read access can dump, alter, or delete every order, customer phone/address, and coupon.
- `.gitignore` correctly ignores `.env*`, but this file uses a non-`.env` name so it slipped through.

**Fix (today):**
1. **Rotate the Neon DB password immediately** in the Neon console — consider the old one burned.
2. `git rm --cached postgresqlneondb_ownernpg_bBuF46vJZ.env` and add the exact name to `.gitignore`.
3. Purge it from history (`git filter-repo` or BFG Repo-Cleaner) and force-push.
4. Store the URL in Vercel/host env vars as `DATABASE_URL`.
5. Audit Neon's query logs for unauthorized access since the push date.

### 2. `typescript.ignoreBuildErrors: true` in production
`next.config.ts`:
```ts
typescript: { ignoreBuildErrors: true },
reactStrictMode: false,
```
- The production build **silently ships type errors**. There are 7 `as any` / `: any` usages and likely dozens of hidden type errors.
- Combined with no tests and no CI, regressions reach users undetected.
- **Fix:** Remove the flag, fix the type errors (start with `npx tsc --noEmit`), and re-enable `reactStrictMode: true`. Treat this as a blocker.

### 3. Checkout trusts the client — quantity/coupon/price manipulation possible
`src/app/api/storefront/checkout/route.ts`:
- `item.quantity` is read from the request body and **never bounded** — a client can send `quantity: 1000000` or `quantity: 0`/negative. `product.stock < item.quantity` is the only check.
- There is **no rate limiting / bot protection** on checkout — an attacker can spam PENDING orders, exhausting stock (each order decrements stock) and filling the DB with junk.
- The stock decrement is inside `$transaction`, but the **read-then-decrement is not row-locked** (`SELECT … FOR UPDATE`), so two concurrent orders can both pass the stock check on the last item (oversell race).
- `totalAmount` is server-calculated from the DB price (good), but `couponDiscount` is taken from the coupon row — yet the same coupon row can be used concurrently before `used=true` is committed (coupon double-spend race).
- No CSRF protection; a third-party site can POST a checkout on a logged-out user's behalf (NextAuth credentials + SameSite=Lax mitigates most, but API routes are still cross-site callable).
- No order-confirmation mechanism (no email/SMS, no order reference the customer can track).

**Fix:** Use `zod` on the request body (`quantity` int, 1–10 per item, max 20 items/cart); `prisma.$transaction` with `SELECT … FOR UPDATE` via `$queryRaw` for stock; add an in-memory/Upstash rate limit (10 checkouts/IP/hour); add hCaptcha/Turnstile; emit an order number + confirmation email.

### 4. Two competing product-page routes → duplicate content + split link equity
- `src/app/(storefront)/shop/[slug]/page.tsx` (322 lines)
- `src/app/(storefront)/buy/[slug]/page.tsx` (1,020 lines)

Both render a product detail page. Internal links use `/shop/${slug}` (see `product-card.tsx`), but `/buy/${slug}` exists, is fully indexed (it's in the sitemap logic and has advanced SEO metadata), and the comment calls it a "long-tail keyword" play. This is a **classic doorway/duplicate-content risk** — Google can demote or canonicalize unpredictably, and social shares split between two URLs.

**Fix:** Keep one route (recommend `/shop/[slug]`). Move the richer "buy" experience (FAQ JSON-LD, sticky ATC, trust badges) into it, and **301-redirect** `/buy/[slug]` → `/shop/[slug]` in `next.config.ts` (`redirects()`). Set a single `canonical` URL in `generateMetadata`.

### 5. Five zombie `page(1).tsx` files shipped to production
```
src/app/(storefront)/authors/[slug]/page(1).tsx
src/app/(storefront)/buy/[slug]/page(1).tsx
src/app/(storefront)/c/[combo]/page(1).tsx
src/app/(storefront)/delivery/[slug]/page(1).tsx
src/app/(storefront)/shop/[slug]/page(1).tsx
```
These are byte-identical duplicates (Windows "Copy (1)" artifacts from the INSTRUCTIONS.txt extraction). Next.js ignores them (they don't match the `page.tsx` convention), so they're dead weight, but they confuse developers and linters and signal a sloppy release process. Delete all five.

### 6. ~5.4 MB of binary/archive junk tracked in Git
- `download/babulfatah-project.zip` (5.6 MB) — a snapshot of the project inside the project.
- `download/Bab_ul_Fatah_Deployment_Guide.docx`
- `download/create-deployment-guide.js` (30 KB generator script)
- `.zscripts/dev.out.log` (293 KB log) and assorted shell scripts that appear to be a separate hosting/control panel.
- `scripts/` contains **282 tracked files, ~12 MB**, the vast majority being AI-generated one-off SEO batch scripts (`seo-r1a.js`, `seo-r1b.js`, … `seo-redo-801-b15.js`, etc.). These are not part of the app and bloat clones, CI, and code review.

**Fix:** Move all one-off scripts to an internal `ops`/`scripts-archive` repo (or delete after use); keep only the actively-used `import-catalog.mjs`, `scrape-*.mjs`, `sync-stock.mjs`. Add `download/`, `.zscripts/`, and `*.log` to `.gitignore` and `git rm --cached` them. This alone will make the repo dramatically smaller.

---

## 🟠 P1 — HIGH (fix within 1–2 sprints)

### 7. No CSRF protection on state-changing API routes
All `/api/storefront/*` (checkout, newsletter, contact, coupon) accept cross-origin POSTs. Add `sameSite: 'lax'` cookies (NextAuth default is Lax — confirm), and for sensitive mutations require an origin check (`request.headers.get('origin')` against an allowlist) or a CSRF token.

### 8. AI assistant routes are split and inconsistent
- `/api/salamee/route.ts` — uses the obscure `z-ai-web-dev-sdk`, has an in-memory rate limiter that **resets on every serverless cold start** (effectively no limit on Vercel) and trusts `x-forwarded-for` (easily spoofable behind some proxies).
- `/api/assistant/route.ts` — a second, more advanced Groq + Google implementation with a bundled `salamee-catalog.json` and `runtime = 'edge'`. This one is the "real" sales agent but is wired to a different component (`ai-assistant.tsx`) than `salamee-chat.tsx`.
- Two AI chat UIs are mounted in the layout (`AIAssistant`), and there are also unused `salamee-chat.tsx` / `salamee-icon.tsx` components.

**Fix:** Consolidate to one route + one component. Use Upstash Redis for rate limiting (works across serverless invocations). Move the system prompt out of the route. Add content-safety guardrails (the assistant gives Islamic answers — add a scholar-reviewed knowledge policy and source citations).

### 9. Prisma schema is missing core e-commerce entities
There is no:
- `Review` / `Rating` (the UI shows star icons but there's nowhere to store them — testimonials are hardcoded).
- `Address` (address fields are duplicated onto every `Order`; no address book).
- `Payment` / `PaymentTransaction` (orders are COD-only by design, but the model should still track payment method/status).
- `ShippingMethod` / `ShippingRate` (free-shipping threshold of Rs. 5,000 is hardcoded in components).
- `Discount` / proper promotional pricing (only a single newsletter `Coupon`).
- `ProductVariant` (no size/edition/format for books that come in hardcover/paperback).
- `InventoryLog` (stock is just an `Int` with no audit trail).
- `Cart` is **client-only** via Zustand `persist` — there is no server cart, so logged-in customers lose carts across devices and abandoned-cart recovery is impossible.
- `Order` has no `email`, no `orderNumber`, no `trackingCode`, no `notes`, no `discountTotal`/`shippingTotal` columns (only a single `totalAmount`).

**Fix:** Version the schema (it's labeled "v1.0 Phase 1", so this is expected — but prioritize Reviews, server Cart, Order numbers, and Address before scaling marketing).

### 10. Money is stored as `Float`
`price Float`, `value Float`, `totalAmount Float`. Floating-point will eventually cause rounding errors in totals/refunds. **Fix:** Use `Decimal` (Prisma/Postgres `Decimal(10,2)`) for all monetary fields.

### 11. Search is a naive `contains` — no full-text, no typo tolerance, no faceting
`src/app/api/storefront/search/route.ts` builds `OR` clauses with `{ contains: term }` over title/description/tags/author/category. On 1,200 products this is tolerable; on 10k+ it will be slow and returns zero results for misspellings (e.g. "bukhari" vs "bukharee", "quran" vs "qur'an"). There's also no search analytics, no fuzzy matching, and no highlighting.

**Fix:** Migrate to Postgres `tsvector` GIN indexes (Prisma `$queryRaw`) for Urdu/English, or add MeilisCommerce/Typesense. For Arabic/Urdu, consider Meilisearch with language-specific tokenizers.

### 12. Everything is `force-dynamic` — no caching strategy
Every storefront page sets `export const dynamic = 'force-dynamic'`, and the homepage runs 1 + N category queries on every request. With Neon's free-tier connection limit (the code already caps to 3), a traffic spike will exhaust connections.
- There is no ISR/revalidation for product/category pages.
- No `unstable_cache` / `revalidateTag` for categories, bestsellers, or author pages.
- The homepage does 6 sequential `findMany` inside a `Promise.all` — fine, but each is uncached.

**Fix:** Use `fetch(..., { next: { revalidate: 60 } })` or `unstable_cache`/`revalidateTag` for catalog data; set product pages to `revalidate = 300` and on-demand revalidate on admin update; reserve `force-dynamic` for cart/checkout/account only. Add P95 database query monitoring.

### 13. Contact form silently swallows messages
`/api/storefront/contact` only `console.log`s the submission and returns success. The message is **never stored or emailed**. The TODO has been there since Phase 1. Customers who think they've contacted support have not.
**Fix:** Add a `ContactSubmission` model (or at minimum forward to Resend/Postmark), and add an admin inbox view.

### 14. Accessibility blockers
- `src/app/layout.tsx` sets `maximumScale: 1, userScalable: false` — this **disables pinch-zoom**, an explicit WCAG 1.4.4 failure. Remove both.
- **~100 `<button>` elements without `type`** — inside forms they may accidentally submit.
- No "Skip to content" link.
- Color contrast: golden `#C9A84C` on white for small text (e.g. category labels) likely fails AA.
- The newsletter popup and quick-view modals don't appear to trap focus or return focus on close (verify with `react-focus-lock` or Radix `Dialog` — Radix is already a dependency, use it consistently).
- Arabic/Urdu text has no `dir="rtl"` or `lang` attribute switch.
- Two raw `<img>` tags (not `next/image`) without guaranteed `alt`.

### 15. No RTL or Arabic/Urdu typography strategy
The brand sells Urdu/Arabic books but:
- `next-intl` is installed but **not actually wired up** — there's no `[locale]` segment, no messages catalog, no translations. The `Language` enum exists on products but the UI is English-only.
- `Noto Naskh Arabic` is declared in Tailwind's `font-serif` but is **not loaded via `next/font`** (only Inter, Playfair, Geist Mono are). Arabic text renders with a fallback system font and suffers FOUT.
- No `<html dir="rtl">` switching.
- Numbers/dates aren't localized (Urdu digits, Hijri calendar for publication dates would be a signature Islamic-store feature).

**Fix:** Either commit to English-only and drop `next-intl`, or properly implement it. For a "world's best Islamic store," RTL + at least Urdu is table stakes.

### 16. Dark mode is half-implemented
`next-themes` is a dependency and `darkMode: 'class'` is configured in Tailwind, but there's no theme toggle in the UI and many components hardcode `bg-white text-neutral-900`. The `ProductCard` `variant="dark"` is a one-off. Pick one: finish dark mode properly or remove the dependency.

### 17. Unused components bloat the bundle
The storefront has ~80 components, but several appear to be from older redesigns and are never imported in `app/`:
- `hero-cinematic.tsx`, `hero-slider.tsx` (replaced by `home-hero.tsx`)
- `bestseller-showcase.tsx`, `best-sellers-grid.tsx`, `home-bestsellers.tsx` (overlapping)
- `category-bento-grid.tsx`, `category-row.tsx`, `category-showcase.tsx`, `category-slider.tsx`, `category-strip.tsx`, `home-categories.tsx`, `home-category-row.tsx` (seven category components)
- `featured-collection.tsx`, `featured-products-tabs.tsx`, `flash-sale-banner.tsx`, `deals-strip.tsx`
- `salamee-chat.tsx`, `salamee-icon.tsx` (replaced by `ai-assistant.tsx`)
- `announcement-bar.tsx`, `benefits-bar.tsx`, `home-benefits.tsx`, `trust-banner.tsx`, `trust-marquee.tsx`, `trust-section.tsx`, `home-trust.tsx`, `testimonials-section.tsx`, `home-testimonials.tsx`, `cta-banner.tsx`, `home-whatsapp-cta.tsx`, `whatsapp-float.tsx`, `marquee-ticker.tsx`, `social-proof-toast.tsx`

Dead code increases build time, confuses contributors, and occasionally pulls heavy deps into the client graph. **Fix:** Run `knip` / `unimported`, delete unused components, and keep the design system lean.

---

## 🟡 P2 — MEDIUM (polish & hardening)

### 18. Logo is 360 KB
`public/logo.png` is 359 KB and `logo-round.png` is 230 KB. For a logo displayed at ~40 px, this is ~10× too large. Re-export as SVG (preferred) or compressed WebP/AVIF (< 20 KB). `og-image.png` should also be compressed to < 100 KB.

### 19. Product images are hotlinked from competitor domains
`next.config.ts` allows `darussalam.pk`, `babussalam.pk`, `zamzampublishers.com.pk`, `cdn.shopify.com`, `web.archive.org` as image sources. If any of these go down or block hotlinking, product images break. **Fix:** Mirror all product images into Cloudinary/S3 (already configured) during import and serve from your own domain with proper `alt` text and responsive `sizes`.

### 20. Client cart doesn't revalidate server-side prices
The cart stores `price` and `title` in `localStorage` at add-time. If an admin changes a price, the cart still shows the old price until the page is hard-refreshed. The checkout does re-fetch server price (good), but the **cart drawer total can disagree with the checkout total** — a trust issue. Re-fetch prices for cart items on load via `/api/storefront/product/[id]`.

### 21. Coupon UX bugs
- Cart's `applyCoupon` accepts any `discountPercent` from the client — the actual coupon validation happens only at checkout. A user can "apply" a fake 99% coupon that then gets rejected at the final step. Validate via `/api/storefront/coupon` before applying.
- The coupon is marked `used` at order placement, but if the order is later cancelled, the coupon stays used. Add admin tooling to release coupons.

### 22. No observability
No Sentry, no Logtail/Axiom, no Posthog/Plausible, no Vercel Analytics, no Web Vitals reporting. For a store taking orders, you need at least error tracking + basic analytics. Add `@sentry/nextjs` and Plausible/Umami (privacy-friendly — important for the Muslim audience).

### 23. No tests, no CI
Zero tests across 31k lines of code. There's no GitHub Actions workflow. At minimum add: `tsc --noEmit`, `eslint`, `prisma validate`, and a handful of Vitest/Playwright tests for checkout, search, and cart.

### 24. Dependency & lockfile hygiene
Both `bun.lock` (366 KB) and `package-lock.json` (329 KB) are committed, and `package.json` scripts mix `npm`/`npx` and `bun`. Pick one package manager. The `start` script uses `bun .next/standalone/server.js` while `vercel.json` uses `npm install`. This inconsistency will bite in production.

### 25. `bcryptjs` instead of `bcrypt` / Argon2
`bcryptjs` is pure-JS and ~3× slower than native `bcrypt`; for new projects prefer `@node-rs/argon2` or `@node-rs/bcrypt`. Low impact because admin count is small.

### 26. Security headers missing
No `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `Referrer-Policy`, or `Permissions-Policy` in `next.config.ts`. Add a CSP that allows Cloudinary + the WhatsApp/AI endpoints. This also prevents the injected inline `<script>` in root layout from becoming a pattern (use a nonce).

### 27. Newsletter route can be abused to mint coupons
No rate limiting or CAPTCHA on `/newsletter` — an attacker can generate unlimited `WELCOME-XXXXXX` coupons (they're single-use, but it pollutes the DB and could be combined with checkout spam). Add a rate limit and double opt-in email.

### 28. Order model lacks customer email
Orders capture `customerName`, `contactPhone`, city, address — but **no email**. Even for COD, an email is needed for order confirmations, tracking, and returns. Add it (optional but recommended).

### 29. P2/P3 schema inconsistencies
- `Coupon.email` is `String` with a relation to `Newsletter.email` — but `Newsletter.email` is `@unique` (good); however the relation uses the email as FK instead of an id, which blocks email changes.
- `Category.slug` uniqueness is `@@unique([slug, parentId])` — meaning two root categories can share a slug with different parents, but roots have `parentId = null`, and Postgres treats NULLs as distinct in unique constraints, so two roots *could* share a slug. Add a partial unique index or a generated `path` column.
- `Product.tags String?` is a free-text string instead of a many-to-many `Tag` model — impossible to filter/aggregate by tag.
- `Author` has no `bio`, `slug`, or `image`.
- No `soft-delete` / `paranoid` on products (deleting a product breaks order history — use `isActive` flag).

---

## 🟢 P3 — NICHE / "WORLD-CLASS ISLAMIC STORE" DIFFERENTIATORS

These are the features that would move this from "a nice Islamic bookstore" to "the best in the world."

### 30. Signature Islamic product features
- **Ayah/Hadith of the day** on the homepage with a beautiful animated Arabic typography treatment (use `Amiri` or `Scheherazade New` for Quranic text, with proper `font-feature-settings` for diacritics).
- **Prayer times widget** based on the customer's city (and automatic Hijri date in the header).
- **Quranic bookmark / du'a collection** for logged-in customers.
- **Sadaqah option at checkout** — round up the order for a chosen charity (e.g. "Donate Rs. 50 to feed a fasting family"). This is the single highest-impact trust/differentiation feature for an Islamic store.
- **Zakat calculator** (books are generally zakat-exempt but a store-branded calculator drives enormous organic traffic).
- **Hajj/Umrah package bundling** with a dedicated landing page and day-by-day guide.

### 31. Author & scholar pages
The `authors/[slug]` page exists but `Author` has no `bio`, `photo`, or `scholarCredentials`. For a bookstore, rich author/scholar pages with authentications (which school of thought, ijazat) are a major SEO and trust play. Add a `verified` badge and link to the scholar's official website.

### 32. Book-specific product detail
- Page count, publisher, publication year, ISBN, dimensions, binding (hardcover/paperback), edition.
- "Look inside" preview of the first 10 pages (PDF-to-image).
- Sample audio recitation for Quran products.
- Related fatwas or scholar reviews endorsing the book.

### 33. Personalization
- "Recommended for you" based on browsing/purchase history (collaborative filtering or a simple tag-based recommender).
- Reading lists/curated collections (e.g. "Ramadan Reading Plan," "New Muslim Starter Shelf").
- Gift sets and "build your own bundle" (the `/c/[combo]` route appears to be a start — finish it).

### 34. Community & UGC
- Verified purchase reviews with star ratings + photos.
- Q&A on product pages ("Is this book suitable for children?").
- Customer photo wall / "shelfies."

### 35. Performance & visual polish
- Add **page transitions** with `framer-motion` (already a dependency) for route changes.
- Skeleton screens for product grids (only checkout has one).
- Image zoom on product pages (e.g. `next-viewer` or medium-style zoom).
- Stacks-on-scroll for category rows.
- A real mega-menu for categories (Radix `navigation-menu` is installed).
- Use `View Transitions API` with a fallback for the cinematic feel.

---

## 🧱 Recommended Remediation Roadmap

### Sprint 1 — "Stop the bleeding" (security & hygiene)
1. Rotate & purge the leaked DB credential; remove the env file from Git + history.
2. Delete all `page(1).tsx` files and the `download/` + `.zscripts/` junk; trim `scripts/` to active files.
3. Remove `ignoreBuildErrors`; fix `tsc --noEmit` errors; re-enable `reactStrictMode`.
4. Harden checkout: zod-validate body, bound quantities, rate-limit, add Turnstile, row-lock stock, issue order numbers.
5. Consolidate to one product route; 301 the other; add canonicals.
6. Add security headers + CSP.
7. Pick one package manager; remove the other lockfile.

### Sprint 2 — "Production-grade"
8. Add Sentry + privacy-friendly analytics.
9. Add GitHub Actions CI (typecheck, lint, test, build).
10. Add Vitest unit tests for cart, coupon, pricing; Playwright for checkout + search.
11. Implement `Decimal` money; add `Order.email`, `orderNumber`, `discountTotal`/`shippingTotal`.
12. Wire up contact form email + DB persistence.
13. Add caching (ISR + `revalidateTag`) for catalog pages.
14. Compress/normalize all images; mirror into Cloudinary.
15. Accessibility pass: re-enable zoom, button types, focus traps, skip link, contrast.

### Sprint 3 — "World-class experience"
16. Ship RTL + Urdu (proper `next-intl` wiring, Noto Naskh Arabic via `next/font`).
17. Reviews + Q&A + verified purchases.
18. Server-side cart + wishlist (for logged-in users) + abandoned-cart emails.
19. Mega-menu, page transitions, skeleton loading, image zoom.
20. Sadaqah round-up at checkout, prayer times, ayah of the day.
21. Full-text search with typo tolerance (Meilisearch/Typesense).
22. Rich author/scholar pages with verifications.
23. Migrate money to `Decimal`, add product variants, inventory logs, shipping methods.

---

## ✅ What's already done well (don't break it)

- **Brand & color system** — the deep-teal `#1D333B` + Islamic gold `#C9A84C` + warm surface `#F8F6F3` is genuinely premium and coherent; the design tokens in `globals.css` are well-structured (OKLCH, shadcn-compatible).
- **Typography choices** — Inter for UI + Playfair Display for headings is a strong editorial pairing appropriate for a bookstore.
- **Component primitives** — the full shadcn/ui kit is present and consistently used.
- **Prisma schema** — clean, enums for `Language`/`Role`/`OrderStatus`, self-referencing category tree, cascading deletes, indexes on slug/categoryId. A solid v1.
- **Admin auth** — NextAuth with bcrypt, role-based middleware, JWT with 24h expiry, proper type augmentation.
- **Checkout transaction** — order creation + stock decrement + coupon usage are wrapped in `$transaction` (the race-condition issues are fixable, not architectural).
- **Newsletter coupon logic** — handles existing/active/re-subscribed users, code collision retry, validation.
- **SEO foundation** — dynamic sitemap, robots, JSON-LD (`LocalBusiness`, `Product`, `BreadcrumbList`, `FAQPage`, `Person`), metadata templates, Open Graph/Twitter cards.
- **AI assistant** — a real differentiator with a fallback system so it always responds.
- **Zustand stores** — cart/wishlist/compare/recently-viewed with `persist` middleware, clean API.
- **Mobile consideration** — `mobile-bottom-nav`, `sticky-atc`, `mobile-sticky-bar`, responsive grids throughout.
- **WhatsApp integration** — float button + product/cart ordering via WhatsApp is perfect for the Pakistani market.

---

## 📎 Appendix — files referenced

| Concern | File |
|---|---|
| Leaked credential | `postgresqlneondb_ownernpg_bBuF46vJZ.env` |
| Build config | `next.config.ts`, `vercel.json`, `tsconfig.json` |
| Auth | `middleware.ts`, `src/lib/auth.ts`, `src/lib/admin.ts` |
| Checkout | `src/app/api/storefront/checkout/route.ts`, `src/lib/validations/checkout.ts` |
| Product routes (duplicate) | `src/app/(storefront)/shop/[slug]/page.tsx`, `src/app/(storefront)/buy/[slug]/page.tsx` |
| Zombie pages | `**/page(1).tsx` (5 files) |
| AI routes | `src/app/api/salamee/route.ts`, `src/app/api/assistant/route.ts` |
| Search | `src/app/api/storefront/search/route.ts` |
| Schema | `prisma/schema.prisma` |
| Design system | `tailwind.config.ts`, `src/app/globals.css` |
| Root layout / a11y | `src/app/layout.tsx` |
| Contact | `src/app/api/storefront/contact/route.ts` |
| Repo junk | `download/`, `.zscripts/`, `scripts/seo-*.js` (282 files) |

---

*End of audit. The P0 list is non-negotiable for a live store handling customer data — particularly #1 (rotate the DB password now). Once those are resolved, the path to "world-class" is clear: caching, RTL/Urdu, reviews, sadaqah, and performance polish.*
