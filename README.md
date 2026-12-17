# SpendSmart – Expense Tracker (Progressive Web App)

An offline-first personal expense tracker. Add expenses, set a monthly budget, see a category breakdown, export to CSV, and install it to the home screen like a native app.

**Live demo:** `https://<your-username>.github.io/spendsmart-pwa/` (after enabling GitHub Pages, see below)

## Features
- Add / delete expenses (amount, category, date, note)
- Month filter, monthly total, budget progress bar (turns amber at 80%, red when over)
- Category breakdown bars
- Export to CSV (with formula-injection protection)
- Works fully offline; data stored on-device in IndexedDB
- Installable (Web App Manifest), online/offline indicator, dark mode, responsive layout

## 1. Adaptive vs Dedicated (Native) vs Progressive Web App

| Aspect | Adaptive web app | Dedicated (native) app | Progressive Web App |
|---|---|---|---|
| Definition | Website that detects the device and serves a layout tailored to fixed breakpoints (often separate server-side templates) | App built for one platform (Android/Kotlin, iOS/Swift) and distributed via a store | Web app enhanced with a manifest, service worker and HTTPS so it behaves like an app |
| Codebase | One site, multiple layouts | One per platform | One for all platforms |
| Installation | None (open in browser) | App Store / Play Store | "Add to Home Screen" / Install button, no store needed |
| Offline support | Usually none | Full | Yes, via service worker and IndexedDB |
| Push notifications | No | Yes | Yes (Android/desktop; iOS 16.4+ when installed) |
| Device access | Limited browser APIs | Full (sensors, Bluetooth, contacts, background tasks) | Good but limited (camera, geolocation, storage; less on iOS) |
| Performance | Depends on network | Best (compiled, native UI) | Near-native for most apps; cached shell loads instantly |
| Development cost and time | Low–medium | High (separate teams and skills) | Low |
| Updates | Instant on server | Store review and user must update | Instant; service worker updates silently |
| Discoverability / SEO | Good (URL, searchable) | Store search only | Good (URL, searchable) and installable |
| Best for | Content sites that need tailored layouts | Games, heavy graphics, deep hardware use | Business apps, forms, dashboards, e-commerce, trackers |

**Summary:** Adaptive gives device-specific layouts but not app features. Native gives maximum power at maximum cost. A PWA sits between them: one codebase, installable, offline-capable and instantly updatable.

## 2. Technology choices and justification

| Technology | Role | Why it was chosen |
|---|---|---|
| HTML5 (semantic) | Structure | Accessible, SEO-friendly, no build step |
| CSS3 (Grid/Flexbox, custom properties, `prefers-color-scheme`) | Responsive UI, theming | Mobile-first layout with no framework; dark mode for free; small payload |
| Vanilla JavaScript (ES2020) | Logic | The app is small, so a framework (React/Angular) would add bundle size and build tooling without benefit; loads fast on low-end phones |
| Web App Manifest | Installability | Provides name, icons, theme colour and standalone display mode so the browser offers "Install" |
| Service Worker (cache-first shell, network-first navigation) | Offline + speed | Precaches the app shell; the app opens instantly with no network; versioned cache cleanup gives safe updates |
| IndexedDB | Data storage | Asynchronous, structured, indexable, large quota; better than localStorage for records. localStorage is used only for the single budget value |
| HTTPS (GitHub Pages) | Security | Service workers require a secure origin; Pages provides it free |
| Git + GitHub | Version control and hosting | Free hosting, history, easy sharing |

**Why Expense Tracker as the domain:** it is used in short, frequent sessions, often with poor connectivity (travel, campus), so offline capability and home-screen access deliver real value. No server is needed, so user data stays private on the device.

**Security notes:** user text is rendered with `textContent` (no `innerHTML`, so no XSS); CSV export neutralises cells that begin with `=`, `+`, `-`, `@`; the service worker only handles same-origin GET requests.

## 3. Run locally
Service workers need `http://localhost` or HTTPS, so don't open the file directly.

```bash
cd spendsmart-pwa
python3 -m http.server 8080      # or: npx serve .
# open http://localhost:8080
```
Test offline: Chrome DevTools → Application → Service Workers → tick **Offline**, then reload. Check installability under Application → Manifest or Lighthouse → PWA.

## 4. Publish on GitHub
```bash
git init
git add .
git commit -m "SpendSmart PWA"
git branch -M main
git remote add origin https://github.com/<your-username>/spendsmart-pwa.git
git push -u origin main
```
Then on GitHub: **Settings → Pages → Source: Deploy from a branch → main / (root) → Save.** After about a minute the app is live at `https://<your-username>.github.io/spendsmart-pwa/`.

## Project structure
```
index.html            app shell
styles.css            responsive + dark-mode styles
app.js                UI logic, IndexedDB, install prompt, offline indicator
sw.js                 service worker (precache + runtime caching)
manifest.webmanifest  install metadata
icons/                192, 512 and maskable icons
```
