<div align="center">

# Hannachi · hannachi.de

**Website and admin console for _Hannachi Elektrohaushaltsgeräte & Ersatzteile_, Osnabrück, since 1990.**

Personal advice · original spare parts by E-Nr. · tested brand appliances

[![React 19](https://img.shields.io/badge/React-19-0284C7?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Three.js](https://img.shields.io/badge/Three.js-3D-0F2A4A?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![CI](https://github.com/azizkouki59/hannachie/actions/workflows/ci.yml/badge.svg)](https://github.com/azizkouki59/hannachie/actions/workflows/ci.yml)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)

[**hannachi.de**](https://hannachi.de) · [Features](#features) · [Quick start](#quick-start) · [Deployment](#deployment) · [Project structure](#project-structure)

<img src="docs/screenshots/home-desktop.webp" alt="hannachi.de homepage on desktop" width="100%">

</div>

---

## Features

### Website

| | |
| :--- | :--- |
| **3D spare-parts finder** | Six appliances (washer, dishwasher, oven, fridge, dryer, coffee machine) built in Three.js. Customers rotate the model, tap a part and send a request in one step. No external models or CDNs. |
| **Fast inquiries** | Choose an appliance and a topic, then contact by WhatsApp, phone or form. The message is pre-filled. |
| **Live status** | “Jetzt erreichbar”, “Unterwegs”, vacation and the announcement bar are set from the admin and update the site immediately. |
| **Google reviews** | 4.8 ★ from 82 reviews with topic filters, plus `LocalBusiness` structured data for local SEO. |
| **Mobile first** | Bottom dock on phones, light and dark mode, and `prefers-reduced-motion` support. |
| **Legal by design** | Impressum, privacy policy (DSGVO) and consent-gated Google Maps. Every business detail comes from one file: `src/data/site.ts`. |

<p align="center">
  <img src="docs/screenshots/explorer-3d.webp" alt="3D spare-parts finder" width="68%">
  &nbsp;
  <img src="docs/screenshots/home-mobile.webp" alt="Homepage on a phone" width="26%">
</p>

### Admin console (`/admin`)

Four tabs, kept deliberately simple:

- **Aufträge.** Neu / In Arbeit / Erledigt (tap to filter), search, call or WhatsApp in one tap, set an appointment and price, receipt. A “Wartet seit …” badge shows on new inquiries. WhatsApp templates include appointment confirmation, part ordered/arrived and a Google review request.
- **Termine.** Today, tomorrow and later, plus inquiries without an appointment (“Auf Heute” / “Auf Morgen”).
- **Ersatzteile.** Parts shown in the website shop.
- **Website.** Live status (Unterwegs with return time, closed today, vacation planned in advance), the announcement bar with an optional end date, and the opening hours. Visitors see changes within about a minute without reloading. Advertising wording that is not allowed is blocked automatically.

Test entries (e.g. the example number 0170 1234567) never show up in the admin.

---

## Tech stack

| Layer | Technology |
| :--- | :--- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4 |
| Motion & 3D | Framer Motion, Three.js (procedural models, custom shaders) |
| Backend (Node) | Express (`server.ts`). Data is stored as JSON in `.data/`. |
| Backend (Edge) | Cloudflare Worker (`worker.ts`) with KV storage (`HANNACHI_KV`) |
| Validation | Zod, on both client and server |

The Node server and the Cloudflare Worker expose the **same `/api/*` endpoints**, so the frontend runs unchanged on either.

---

## Quick start

**Requirements:** Node.js 22+ (or Bun 1.4+).

```bash
git clone https://github.com/azizkouki59/hannachie.git
```

```bash
cd hannachie && npm install
```

```bash
cp .env.example .env
```

```bash
npm run dev
```

The site runs at **http://localhost:3000** and the admin console at **/admin**.

### Scripts

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm start` | Production Node server (serves `dist/` and `/api/*`) |
| `npm run lint` | TypeScript check (`tsc --noEmit`) |
| `npm test` | Unit tests (Node’s built-in test runner) |
| `npm run deploy:cf` | Build and deploy to Cloudflare Workers |

### Environment variables

| Name | Where | Purpose |
| :--- | :--- | :--- |
| `ADMIN_PASSWORD` | Node / Cloudflare secret | Admin password. Overrides the built-in hash. |
| `ADMIN_SESSION_SECRET` | Cloudflare secret | Signs admin sessions. If unset, one is generated and stored in KV. |
| `GOOGLE_MAPS_API_KEY` | Node / Cloudflare secret | Optional. Live Google rating and geocoding. |
| `VITE_GOOGLE_MAPS_API_KEY` | Build time | Optional. Map picker in the browser. |
| `RESEND_API_KEY` | Node / Cloudflare secret | Optional. Sends an e-mail for every new inquiry and a confirmation to the customer. |
| `MAIL_FROM` | Node / Cloudflare var | Sender, default `Hannachi <anfrage@hannachi.de>`. |
| `NOTIFY_EMAIL` | Node / Cloudflare var | Who gets the new-inquiry e-mail, default `contact@hannachi.de`. |
| `PORT` | Node | Server port. Default `3000`. |

> Secrets never go into the repository. Locally they live in `.env`, which git ignores. On Cloudflare, set them with `npx wrangler secret put <NAME>`.

---

## Deployment

### Cloudflare Workers (production)

The static site is served from `dist/`. `/api/*` runs in the Worker, and data is kept in the KV namespace bound as `HANNACHI_KV` (see `wrangler.jsonc`).

```bash
npm run deploy:cf
```

### Node server / VPS

```bash
npm run build && npm start
```

Data is stored in `.data/`. Back up that folder.

---

## Project structure

```text
.
├── index.html               # HTML entry, SEO and Open Graph tags
├── server.ts                # Express server (dev + production) and /api/*
├── worker.ts                # Cloudflare Worker entry
├── wrangler.jsonc           # Cloudflare config (assets + KV)
├── public/                  # Static files: images, icons, fonts, sitemap, headers
├── design/                  # Source files for the brand visuals
├── docs/screenshots/        # Images used in this README
├── .github/workflows/       # CI: typecheck, tests, build on every push
└── src/
    ├── App.tsx              # Router, layout and structured data
    ├── app/                 # Pages (home, leistungen, ueber-uns, kontakt, legal, admin…)
    ├── components/          # UI sections and admin components
    │   └── explorer3d/      # Three.js scene and one builder per appliance
    ├── data/                # Business details (site.ts), catalog, reviews, images
    ├── lib/                 # Admin client, live status, consent, SEO, hooks
    ├── server/              # Edge API, crypto and Google helpers (shared with Worker)
    ├── shims/               # Small next/* compatibility layer for Vite
    └── utils/               # WhatsApp links, sanitising
```

### Pages

| Route | Page |
| :--- | :--- |
| `/` | Home: inquiry, brands, 3D finder, reviews, contact |
| `/leistungen`, `/leistungen/:slug` | Appliances and spare-part categories |
| `/kundenbewertungen` | All Google reviews |
| `/ueber-uns` | About the owner and the shop |
| `/kontakt`, `/anfrage` | Contact and inquiry form |
| `/impressum`, `/datenschutz` | Legal notice and privacy policy |
| `/admin` | Admin console (password protected) |

---

## Content rules

Hannachi trades under **§ 14 GewO** (advice, spare parts, appliance sales). Some words must not be used in advertising, including *Reparatur*, *Kundendienst*, *Meister*, *Handwerk* and *Techniker*.

- The admin console rejects these words in the status note and the announcement bar (`src/lib/siteStatus.ts`).
- Appliance brands appear as plain names only. No logos or slogans.
- Review texts are shown exactly as written on Google (§ 5b UWG).

---

<div align="center">
<sub>© Hannachi Elektrohaushaltsgeräte & Ersatzteile · Iburger Straße 5, 49082 Osnabrück · All rights reserved.</sub>
</div>
