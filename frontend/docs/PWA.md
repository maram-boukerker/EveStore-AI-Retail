# EveStore Customer PWA

Progressive Web App support applies to the **customer storefront** only (`REACT_APP_ENTRY=store`). The ops/manager console does not register the service worker.

## What was added

- `public/manifest.json` — install metadata, burgundy theme (`#8b0000`), icons
- `public/service-worker.js` — static caching + offline navigation fallback
- `public/offline.html` — offline shell page
- `public/icons/` — 192/512/maskable/apple-touch icons (from Eve logo)
- `src/serviceWorkerRegistration.js` — registers SW in **production** store builds only
- `src/components/PwaInstallPrompt.js` — install banner (Chrome) + iOS Share hint
- `src/styles/pwa.css` — install UI + safe-area padding on storefront shell

## Service worker strategy

| Request type | Strategy |
|--------------|----------|
| `/api/*` | **Bypass** — always network (no SW cache) |
| SSE `/notifications/stream` | **Bypass** |
| Chargily payment paths/hosts | **Bypass** |
| External AI/AR hosts (FASHN, Groq, MyWebAR, etc.) | **Bypass** |
| Navigation (HTML) | **Network-first** → SPA `index.html` → `offline.html` |
| Static assets (JS, CSS, fonts, images) | **Stale-while-revalidate** with cache fallback |

Auth tokens in query strings are never intercepted.

## Local testing

Service workers require **HTTPS** or **localhost**.

```bash
cd frontend
npm run build:store
npx serve -s build-store -l 3000
```

Open `http://localhost:3000`, then:

1. Chrome DevTools → Application → Manifest / Service Workers
2. Lighthouse → Progressive Web App audit
3. Toggle offline in DevTools → reload → offline page

### Phone over LAN (`http://192.168.x.x`)

Browsers will **not** register a service worker on plain HTTP except localhost. Use:

- An HTTPS tunnel (ngrok, Cloudflare Tunnel, etc.), or
- A deployed HTTPS staging/production URL

`npm start` / `npm run start:store` does **not** register the SW (production build only).

## Install prompt

- Listens for `beforeinstallprompt` (Chromium)
- Dismiss stored in `localStorage` (`eve_pwa_install_dismissed`) for 7 days
- Hidden on checkout/payment-related routes and when already installed (standalone)
- iOS Safari: shows “Share → Add to Home Screen” (no `beforeinstallprompt`)

## Ops builds

`npm run build:ops` / Electron ops app does not call `registerStoreServiceWorker()`.
