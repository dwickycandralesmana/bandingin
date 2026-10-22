# Bandingin

A mobile-first unit price calculator for everyday grocery shopping in Indonesia. Built with Next.js App Router, strict TypeScript, Tailwind CSS, shadcn/ui primitives, and Lucide. All calculations and storage stay on the device.

Read the [project blueprint in Bahasa Indonesia](BLUEPRINT.md) for product flows, architecture, calculation rules, data storage, design decisions, testing, and deployment.

## Run locally

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. The first visit starts with two empty products in Quick mode, so no example prices can be mistaken for a real recommendation. “Coba contoh” loads the editable 400 g / 850 g example. Existing drafts and saved comparisons are restored without a database migration.

To test the production PWA, including offline navigation:

```sh
npm run build
npm run preview
```

Open http://127.0.0.1:4173. `npm start` serves the same static output. Set `PORT` or `HOST` to change the preview server address. Service workers are intentionally disabled in development.

## Features

- Quick mode shows only price, quantity, and unit. Advanced mode adds names, multipacks, promotions, and cashback. Switching modes preserves all data; hidden pricing adjustments remain visible as an editable summary.
- Two products by default; compare up to eight. Add, duplicate, swap, remove, confirm reset, and undo. Sticky mobile product links make longer comparisons easier to navigate.
- One-tap theme button cycles Light → Dark → System. System follows device changes. A synchronous head script applies the saved theme before hydration, without a wrong-theme flash. The existing brand shapes use the requested navy accent `#0a1d3d`; the light background is unchanged.
- Caret-aware Rupiah formatting, clear buttons, localized paste support, decimal quantities, and remembered units. Quantity paste treats `1.500` as Indonesian thousands and `1,5` as a decimal; typed decimal points remain supported.
- Drafts have a small synchronous local backup so an immediate refresh cannot discard input while the IndexedDB write is pending. Existing IndexedDB stores and record formats remain unchanged.
- Normalize mg / g / kg, ml / L, and pcs. Incompatible dimensions block the recommendation rather than making assumptions about density.
- Switch between price per 100 g and kg, per 100 ml and liter, or per piece.
- Multipacks, percentage or fixed discounts, buy X get Y free, and percentage cashback with an optional cap.
- Separate actual checkout cost from the effective price after explicitly enabled conditional cashback.
- Live results, equal-price handling, inline validation, and decimal comma support.
- IndexedDB draft recovery and up to 50 manually saved comparisons. Reopen or delete local history.
- Installable PWA, complete build-generated offline precache, locally bundled fonts and icons, and online/offline feedback.
- Bahasa Indonesia interface, IDR formatting, keyboard navigation, accessible dialogs, reduced motion, and large input controls.

## Calculation rules

The entered price is the total price of one package. `Isi dalam kemasan` is the number of items in that package; `Berat / isi per item` describes each item. For 3 sachets × 80 g sold for Rp12.000, enter 80 g, 3 items, and Rp12.000. Total quantity is 240 g, so the unit price is Rp5.000 / 100 g.

For **buy X get Y**, enter the normal price of one package. Checkout cost is `price × X`; total quantity is `quantity × items per package × (X + Y)`. The offer is calculated for one complete promotion set. A percentage or fixed discount applies to the package price; fixed deductions cannot reduce it below zero.

Cashback is based on the price after an immediate discount. The cap is optional; an explicit cap of zero means no cashback. Cashback never changes the checkout total. It reduces the effective comparison price only when the user selects **Hitung cashback dalam harga efektif**.

Unit prices and comparisons use full numerical precision. Rupiah is displayed with up to two decimal places. A 400 g product at Rp18.000 costs Rp4.500 / 100 g; an 850 g product at Rp34.000 costs Rp4.000 / 100 g, saving 11.1%. With more than two products, savings compare the winner to the next cheapest product; this is stated in the interface. The lowest checkout cost is highlighted separately.

## Validation

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

Vitest covers unit normalization, promotion arithmetic, zero and invalid inputs, ties, multiple products, precision, localized editing, preferences, and IndexedDB recovery. Biome supplies lint and accessibility checks without runtime dependencies. Playwright checks the existing flows, Quick / Advanced mode preservation, direct theme cycling, theme persistence and pre-hydration rendering, caret position, unfinished draft recovery, navy icons, and full offline reloads. Responsive checks cover 320, 375, 390, 430, 768, 1280, and 1440 px in both modes and themes, at desktop and Pixel 7 emulation sizes. The default test configuration uses installed Google Chrome. If Chrome is unavailable, remove `channel: "chrome"` from `playwright.config.ts` and install Playwright Chromium with `npx playwright install chromium`.

## Deployment

`npm run build` writes a fully static application to `out/` and generates its service worker from the finished assets. There is no backend, authentication, API key, database server, or runtime calculation service.

For Vercel, import this project and use the included `vercel.json`: build command `npm run build`, output directory `out`. The same folder can be hosted on any static host. Publish at the domain root because the manifest, service-worker scope, and asset URLs use `/`.

Use HTTPS in production. Serve `sw.js` as JavaScript with cache revalidation and a `/` scope; the included Vercel configuration and local preview server set the appropriate headers. Visit online once and wait for **Siap dipakai offline** before testing without connectivity. Offline support caches all exported assets. Updated workers activate after older application tabs close, avoiding an update during a comparison.

History belongs to the current browser and device. Clearing browser site data also clears saved comparisons. If local storage is unavailable, calculations still work and the interface explains that data cannot be saved. The app uses no analytics or remote fonts.

## Project layout

```text
src/app/                  App Router, metadata, styles
src/components/           Calculator, product cards, results, shadcn/ui primitives
src/hooks/                PWA, theme preferences, and mobile keyboard state
src/lib/calculator.ts     Pure calculation and validation functions
src/lib/storage.ts        Existing IndexedDB history plus immediate draft recovery
src/lib/input.ts          Localized numeric editing and caret helpers
src/lib/preferences.ts    Theme, mode, remembered units, pre-paint theme script
public/                   PWA manifest and local icons
scripts/build-sw.mjs      Versioned precache from the complete static export
scripts/serve.mjs         Dependency-free static preview server
tests/unit/               Calculation and storage tests
tests/e2e/                Essential desktop and mobile browser tests
```
