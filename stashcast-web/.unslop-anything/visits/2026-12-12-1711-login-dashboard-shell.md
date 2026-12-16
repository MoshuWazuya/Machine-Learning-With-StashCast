Dr. Unslopovich's diagnosis
Verdict: The forecasts are real, but the whole app hides behind one hamburger, shows zeros when Supabase fails, and cannot be tabbed through.
Stack: React 19 + Vite, plain CSS (id selectors), Supabase, Recharts, FastAPI at localhost:8000. Web app.
Reviewed: Login, app shell (header, sidebar, FloatingAI), Dashboard. Code only, not run. Profile: Web app with source.
Score: 10/24 Intensive care  Task path 2 · Truth 2 · Native fit ~1 · States ~2 · Access ~1 · Specificity 2
Performance: Not profiled. Static leads: Dashboard refetches the whole Product table with no limit; two blocking fetches on mount.

Critical
- src/*.css (all 11 files): no `:focus-visible`, `outline` or `:focus` rule anywhere (grep: 0 hits). Keyboard users get only the browser default on controls restyled with borders/backgrounds -> add one palette-colored focus ring in index.css.
- src/Dashboard.jsx:52-60: Supabase `error` is never read. A failed Product load renders "Total Products 0", "Low Stock Items 0" in the green `is-ok` style and an empty snapshot table -> show an error state with Retry; never show 0 on failure.
- src/App.jsx:211-262, Inventory.jsx:373-378 & 497-502: modals/sidebar are plain divs with no `role="dialog"`, `aria-modal`, Escape handling, focus move or focus return (grep: 0 hits). Backdrop click is the only mouse dismissal -> use `<dialog>` + `showModal()` or add the roles and Escape.
- src/App.jsx:33,139: navigation is `useState`; react-router-dom is installed but unused. Back leaves the app, refresh drops you to Dashboard, no page can be linked or opened in a new tab -> real routes.
- src/FloatingAI.jsx:98, Inventory.jsx:255, POS.jsx:245: inputs with placeholder only, no label -> add `aria-label`.

Noticeable
- src/App.jsx:173-206: all 7 destinations sit behind a hamburger (☰) on every screen width, including 1280 desktop. Every page change costs two clicks. Ask first (see below).
- src/Dashboard.jsx:78-84, 227-229, 361-362: "Top-Seller Forecast Spotlight" is 3 random picks out of the top 6, reshuffled each load; "Inventory Snapshot" is 6 random products. The labels promise "top", the data is a dice roll.
- src/Dashboard.jsx:311-314: empty forecast and unreachable backend share one message, "Could not reach the ML backend on port 8000. Start FastAPI". That tells a store manager to start a server. Split empty from failed; write it for the user.
- src/Dashboard.jsx:66,106; FloatingAI.jsx:25; Forecast.jsx:87,117: `http://localhost:8000` hard-coded in 5 places. Works for no one but the developer -> `import.meta.env.VITE_API_URL`.
- src/Dashboard.jsx:10-28: "High Confidence / Moderate Confidence" are fixed strings per horizon, not computed. Present them as guidance, not a measured score.
- src/Dashboard.css:86: `minmax(400px, 1fr)` on a 375 px phone (24 px padding each side) overflows horizontally. Not verified at runtime. No `@media` rule in any CSS file.
- src/Forecast.jsx:149: `alert()` for a normal result.
- src/index.css:39-44: `!important` dark overrides on every input and select; src/Dashboard.jsx:319,342: chart grid hard-coded `#e2e8f0` (ignores dark mode).
- src/Dashboard.jsx:177,237,378; SalesImport.jsx:918: arrows glued to button labels (`Review Stock →`) [template-punctuation].
- src/FloatingAI.jsx:121, App.jsx:195, Settings.jsx:176-177: emoji as icons (🤖 🌙 ☀️). The theme toggle has only `title`, no `aria-label`. lucide-react is already a dependency but unused.
- src/FloatingAI.jsx: AI button fixed bottom-right on every manager page; no way to dismiss it for the session. Glow shadow at FloatingAI.css:121 [glow-shadow].
- src/Dashboard.jsx:183-218: stat-card row (4 KPIs) at the top of the main screen, above the task. Alert banner above it is good; the cards are the default.

Minor
- index.html:7 title is `stashcast-web`; public/favicon.svg not checked against the brand.
- App.css:3,11 and Login.css:2: `system-ui, sans-serif` is fine; the identity comes only from #4f46e5 indigo (30 uses, 11 files) plus a second blue #0066cc on the same dashboard (Dashboard.css:123,181; chart line :323). Pick one.
- Elements everywhere carry id selectors (`#app-header`, `#dashboard-kpi-grid`); no reusable classes, which makes the fixes above 11 separate edits.
- Dashboard.jsx:408 `LOW STOCK` in caps badge; the text backs up the color, so that is fine.

Ask first
- Replace hamburger-only nav with a persistent sidebar at ≥1024 px (keep the drawer on phones). Changes the navigation structure and the frequently used menu control.
- Replace indigo #4f46e5 with a product-specific accent (a stockroom/retail palette). Changes visual identity.
- Move FloatingAI into a dismissible header action. Changes where an existing feature lives.
- Move from state navigation to react-router routes. Changes URLs and the back-button behavior.

Worth keeping
- Real data everywhere: no invented stats, logos, or testimonials. RM formatting via `toLocaleString('en-MY')`.
- Dashboard opens on the low-stock banner with a "Review Stock" action: the right first thing for a manager.
- Forecast horizon notices say plainly what the numbers do not account for (promotions, drift).
- Role-based nav: cashiers land on POS, not a dashboard they cannot use.
- Login form has real labels, `type=email`, a disabled submit while loading, and shows the server's error text.
- Theme tokens exist as CSS variables (index.css) and a saved light/dark preference.

Not checked
- Everything visual: screenshots at 375/768/1280/1920, dark mode, 200% zoom, contrast, and a rendered tab-through. The app was not run (it needs Supabase credentials and the FastAPI backend), so Native fit, States and Access are estimated from code.
- Performance: not profiled.
- Screens not read in full: Forecast, Inventory, MarkupConfig, SalesImport (925 lines), POS, Settings. Only detector hits and greps covered them.
- Detector: ran on src/ and index.html, exit 2 (findings). Its 5 `clickable-div` hits are modal/sidebar backdrops, reported above as dialog issues rather than as separate findings. Files under `.agents/` and `node_modules` were not scanned.
