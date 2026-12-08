<div align="center">

# Hannachi · hannachi.de

**Website and admin console for _Hannachi Elektrohaushaltsgeräte & Ersatzteile_ in Osnabrück, since 1990.**

Original spare parts by type plate · selected brand appliances · personal advice from Kamal Hannachi

[![CI](https://github.com/azizkouki59/hannachie/actions/workflows/ci.yml/badge.svg)](https://github.com/azizkouki59/hannachie/actions/workflows/ci.yml)
[![React 19](https://img.shields.io/badge/React-19-0284C7?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)

[Website](#website) · [Admin](#admin-console-admin) · [Run locally](#run-locally) · [Deploy](#deploy) · [Structure](#project-structure)

<img src="docs/screenshots/home-desktop.webp" alt="hannachi.de homepage on desktop" width="100%">

</div>

---

## Website

Built for one goal: any customer, of any age, finds the right part or appliance and reaches Kamal Hannachi in one step.

| | |
| :--- | :--- |
| **Clear start page** | Short hero with phone and WhatsApp buttons, a moving strip with the Google rating, years of experience and brands, then four main offers. |
| **One-tap requests** | Every appliance, brand and offer opens the same short request sheet. The message to WhatsApp is pre-filled. |
| **Type plate help** | Shows where the E-Nr. is on each appliance, so customers send the right part number the first time. |
| **Google reviews** | Real rating and review texts, shown as written on Google, with the required verification note (§ 5b UWG). |
| **Live status** | “Jetzt erreichbar”, “Unterwegs”, vacation and the announcement bar come from the admin and update without a reload. |
| **Phone first** | Bottom bar with WhatsApp, Anrufen and Anfragen; compact sections on small screens; light and dark mode; respects reduced motion. |
| **Clean legal setup** | Legal details live on `/impressum` and `/datenschutz`, linked from the header band and the footer. Google Maps loads only after consent. |

<p align="center">
  <img src="docs/screenshots/home-mobile.webp" alt="Homepage on a phone" width="32%">
</p>

### Pages

| Route | Page |
| :--- | :--- |
| `/` | Home: offers, strengths, brands, type plate help, reviews, request |
| `/leistungen`, `/leistungen/:slug` | Appliances and spare-part categories |
| `/anfrage` | Request form |
| `/kundenbewertungen` | All Google reviews |
| `/ueber-uns` | About Kamal Hannachi and the shop |
| `/kontakt` | Contact, hours and directions |
| `/impressum`, `/datenschutz` | Legal notice and privacy policy |
| `/admin` | Admin console (password protected) |

## Admin console (`/admin`)

Four tabs, made to be used on a phone:

- **Aufträge.** New, in progress and done requests. Search, call or WhatsApp in one tap, set an appointment and price, print a receipt. WhatsApp templates for appointment, part ordered, part arrived and review request.
- **Termine.** Today, tomorrow and later, plus requests that still need a date.
- **Ersatzteile.** The parts shown in the website shop.
- **Website.** Live status, announcement bar with end date, and opening hours. Wording that is not allowed in advertising is blocked automatically.

Test entries (for example the sample number 0170 1234567) never appear in the admin.

---

## Tech stack

| Layer | Technology |
| :--- | :--- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Framer Motion |
| API (local / VPS) | Express in `server.ts`, data stored as JSON in `.data/` |
| API (production) | Cloudflare Worker in `worker.ts`, data in KV (`HANNACHI_KV`) |
| Validation | Zod on client and server |
| E-mail (optional) | Resend, for new-request notifications and customer confirmations |

Both backends expose the same `/api/*` endpoints, so the frontend runs unchanged on either.

---

## Run locally

Requires Node.js 22 or newer.

```bash
git clone https://github.com/azizkouki59/hannachie.git
```

```bash
cd hannachie && npm install
```

```bash
cp .env.example .env
```

Set `ADMIN_PASSWORD` in `.env`, then start:

```bash
npm run dev
```

The site runs at http://localhost:3000 and the admin at http://localhost:3000/admin.

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Development server with hot reload |
| `npm run lint` | Type check (`tsc --noEmit`) |
| `npm test` | Unit tests |
| `npm run build` | Production build into `dist/` |
| `npm start` | Production Node server (serves `dist/` and `/api/*`) |
| `npm run deploy:cf` | Build and deploy to Cloudflare by hand |

### Environment variables

| Name | Purpose |
| :--- | :--- |
| `ADMIN_PASSWORD` | Admin password |
| `ADMIN_SESSION_SECRET` | Cloudflare only: signs admin sessions (generated once if empty) |
| `GOOGLE_MAPS_API_KEY`, `VITE_GOOGLE_MAPS_API_KEY` | Optional: live Google rating and map |
| `RESEND_API_KEY`, `MAIL_FROM`, `NOTIFY_EMAIL` | Optional: e-mail on every new request |
| `PORT` | Node server port, default `3000` |

Secrets never go into the repository. Locally they live in `.env` (ignored by git). On Cloudflare set them with `npx wrangler secret put <NAME>`.

---

## Deploy

**Every push to `main` deploys automatically.** GitHub Actions runs the type check, tests and build. Cloudflare Workers Builds then builds and publishes the worker `hannachie` (config in `wrangler.jsonc`).

The full step-by-step guide, including connecting the domain `hannachi.de` to the worker and setting up e-mail, is in [`docs/DEPLOY.md`](docs/DEPLOY.md) (in German).

For a VPS instead of Cloudflare:

```bash
npm run build && npm start
```

Data is then stored in `.data/`. Back up that folder.

---

## Project structure

```text
.
├── server.ts            # Express server and /api/* (local + VPS)
├── worker.ts            # Cloudflare Worker entry
├── wrangler.jsonc       # Cloudflare config (assets + KV)
├── public/              # Images, icons, fonts, sitemap, headers
├── docs/                # Deploy guide and README screenshots
├── .github/workflows/   # CI: type check, tests, build
└── src/
    ├── App.tsx          # Router, layout, structured data
    ├── app/             # Pages
    ├── components/      # Sections, UI and admin components
    ├── data/site.ts     # All business details in one place
    ├── lib/             # Admin client, live status, consent, SEO
    ├── server/          # API logic shared by server and worker
    └── shims/           # Small next/* layer for Vite
```

## Content rules

Hannachi trades under **§ 14 GewO** (advice, spare parts, appliance sales), as stated in the Impressum.

- Words such as *Reparatur*, *Kundendienst*, *Meister*, *Handwerk* and *Techniker* are not used in advertising. The admin blocks them in the status note and announcement bar (`src/lib/siteStatus.ts`).
- Brands appear as plain names only, with no logos.
- Prices include VAT and say so next to the price.
- Review texts are shown exactly as written on Google.

---

<div align="center">
<sub>© Hannachi Elektrohaushaltsgeräte & Ersatzteile · Iburger Straße 5, 49082 Osnabrück</sub>
</div>
