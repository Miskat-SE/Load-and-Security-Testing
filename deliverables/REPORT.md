# Web Performance, Load and Security Testing — Lab Report

**Course:** MITE 434: Software Quality Assurance and Testing
**Tester:** Jannatul Mishkat Choudhury (ID: 2405207)
**Date:** 6 December 2026
**Sample site:** OWASP Juice Shop v20.5.0 at `http://localhost:3000`

## Test environment

| Item | Value |
|---|---|
| Computer model | Apple MacBook Air (Mac17,3) |
| Processor | Apple M5, 10 cores (4 performance + 6 efficiency) |
| RAM | 16 GB |
| Operating system | macOS 27.0.1 (build 26A434) |
| Browser | Google Chrome 158.0.8127.108 |
| Juice Shop option | **Option B — Docker** (`bkimminich/juice-shop`, image digest `sha256:bf5cb0…8148f`) |
| Tools | Lighthouse 13.7.0, axe-core 4.14.1, k6 v2.3.0, ZAP 2.17.1 |

> Note on method: all four parts were run against the local Docker container only, never against any external site, in line with the lab rules. Lighthouse was run with its CLI (the same audit engine as the Chrome DevTools panel) in headless Incognito Chrome; axe was run with the axe-core engine (the same engine the axe DevTools extension uses) inside a real Chrome driven over the DevTools protocol; the keyboard and zoom checks used real synthesized key events; ZAP ran as a real proxy with the exploration browser's traffic routed through it.

---

# Part A — Lighthouse analysis

Home page audited three times in **Mobile** mode and once in **Desktop** mode (Navigation mode; categories Performance, Accessibility, Best Practices, SEO). Reports are in `part-a-lighthouse-performance/`.

## A1 / A2 — Scores and metrics

| Run | Device | Performance | FCP | LCP | TBT | CLS | Speed Index | A11y | Best Prac. | SEO |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Mobile | 68 | 3.2 s | 6.6 s | 90 ms | 0.063 | 4.3 s | 87 | 100 | 91 |
| 2 | Mobile | 80 | 0.6 s | 4.2 s | 240 ms | 0.065 | 3.4 s | 87 | 100 | 91 |
| 3 | Mobile | 71 | 0.6 s | 6.5 s | 250 ms | 0.065 | 3.5 s | 87 | 100 | 91 |
| **Median (mobile)** | — | **71** | **0.6 s** | **6.5 s** | **240 ms** | **0.065** | **3.5 s** | **87** | **100** | **91** |
| 4 | Desktop | 97 | 0.2 s | 1.2 s | 0 ms | 0.060 | 0.8 s | 92 | 100 | 91 |

**Good-value check (median mobile):** FCP 0.6 s ✓ (≤1.8 s) · LCP 6.5 s ✗ (≤2.5 s) · TBT 240 ms ✗ (≤200 ms) · CLS 0.065 ✓ (≤0.1) · Speed Index 3.5 s ✗ by a hair (≤3.4 s).

**A2 — Why desktop scores higher (median mobile 71 vs desktop 97).** Lighthouse mobile mode deliberately throttles the run: it emulates a mid-tier phone CPU (≈4× slowdown) and a slow 4G network, and renders at a narrow viewport. Juice Shop ships one large Angular bundle, so on the throttled mobile profile the main content paints late (LCP 6.5 s) and the CPU is busy longer (TBT 240 ms). Desktop mode applies far lighter CPU throttling and a fast network, so the same bundle parses and paints quickly (LCP 1.2 s, TBT 0 ms). The site's code is identical — the gap is almost entirely the simulated device and network, which is exactly why the lab asks for both: the mobile score is the more honest picture of a real phone user.

**On variance:** the three mobile runs ranged 68–80. FCP in particular jumped (run 1 was 3.2 s, runs 2–3 were 0.6 s) because the first cold run paid first-load costs. This is why the lab asks for the **median** rather than a single run.

## A3 — Three findings (evidence → user effect → fix)

**1. Largest Contentful Paint is far too slow (6.5 s median mobile; audit score 0.09).**
- *Evidence:* the `largest-contentful-paint` audit reports 6.5 s; `unused-javascript` reports ~164 KiB of JavaScript shipped but not used on load (est. 770 ms saving) and `unused-css-rules` ~21 KiB.
- *User effect:* on a real phone the shopper stares at a mostly blank or skeleton screen for over six seconds before the main content appears — many users abandon before that.
- *Possible fix:* code-split the Angular bundle and lazy-load routes so the landing page ships only what it needs; defer or tree-shake unused JS/CSS; preload the LCP image.

**2. Render-blocking / oversized JavaScript keeps the page busy (TBT 240 ms, Time to Interactive 6.6 s).**
- *Evidence:* `total-blocking-time` 240 ms (over the 200 ms bar), `interactive` 6.6 s, `max-potential-fid` 170 ms, plus the 164 KiB unused-JS diagnostic.
- *User effect:* taps and scrolls during load feel ignored because the main thread is blocked parsing/executing script.
- *Possible fix:* split long tasks, defer non-critical scripts, and remove unused code so the main thread clears sooner.

**3. Images have no explicit dimensions / could be delivered better (`unsized-images`, `image-delivery-insight`).**
- *Evidence:* `unsized-images` audit (score 0.5) — product `<img>` elements have no `width`/`height` (confirmed independently in Part B: 0 of 16 product images carry both attributes); `image-delivery-insight` estimates ~44 KiB savings.
- *User effect:* missing intrinsic dimensions contribute to layout shift as images load (CLS 0.065 is still within budget but not zero), and larger images cost mobile data/time.
- *Possible fix:* set explicit `width`/`height` (or `aspect-ratio`) on every image and serve properly sized, next-gen (AVIF/WebP) images.

**What Lighthouse cannot tell you here:** it reports lab metrics from one throttled machine run, not what real users on varied devices/networks experience (field data), and a high score does not prove the checkout flow is fast or that the site is actually usable — only that these specific signals are good.

---

# Part B — Accessibility testing

Automated scan with the axe-core engine (WCAG 2.0/2.1 A & AA + best-practice rules); manual checks by keyboard and zoom. Raw axe output in `part-b-accessibility-wcag/axe-home.json` and `axe-login.json`.

## B1 — Automated scan, issues by severity (number of rules violated / instances)

| Page | Critical | Serious | Moderate | Minor | Rules failed | Needs review |
|---|---|---|---|---|---|---|
| Home (`/#/`) | 1 | 2 | 1 | 2 | 6 | color-contrast (1) |
| Login (`/#/login`) | 1 | 1 | 1 | 1 | 4 | color-contrast (1) |

Key violations found on the home page:
- **critical — `label`:** a form `<input>` has no associated label (the hidden search field; WCAG 4.1.2).
- **serious — `color-contrast`:** the cookie-consent banner text/links fall below the 4.5:1 ratio (WCAG 1.4.3), 4 nodes.
- **serious — `label-content-name-mismatch`:** visible link/button text does not match the accessible name (e.g. "Me want it!" labelled "dismiss cookie message"), 9 nodes (WCAG 2.5.3).
- **moderate — `region`:** the `.search-area` content sits outside any landmark.
- **minor — `aria-allowed-role`** (16 product tiles use `role="button"` on a `<section>`) and **`image-redundant-alt`** (17 images whose alt repeats nearby visible text).

Login page repeats the `label` (critical), `label-content-name-mismatch` (serious), `region` (moderate) and `image-redundant-alt` (minor) issues.

## B2 — Keyboard-only journey (Tab / Shift+Tab / Enter / Esc only)

Performed start to finish with synthesized keystrokes, no mouse:

| Step | Result |
|---|---|
| Dismiss the "Welcome" banner | ✓ reachable at Tab 3 ("Close Welcome Banner"), activated with Enter |
| Reach the search control | ✓ Tab 3 on the clean page ("Open search" button), opened with Enter |
| Type a query and submit | ✓ focus moved into the search input automatically; typed "apple", Enter → 3 results |
| Open a product | ✓ product tile is a focusable `role="button"`; Enter opened the detail dialog (title "Eggfruit Juice (500ml)") |
| Close the dialog | ✓ Esc closed it and focus returned to the originating product tile |

**Barriers recorded:**
1. **Focus trap in the Welcome banner (significant).** Before the banner is dismissed, Tab cycles through only its 4 controls and never reaches the page behind it — a keyboard user *must* find and activate "Dismiss" to proceed. This is a genuine keyboard trap (WCAG 2.1.2), caught manually, not by axe.
2. **Visible focus is weak on some controls.** Product tiles show only the browser default `outline: auto 1px`, which is easy to lose against the card; the toolbar buttons have a clearer 3 px ring. Inconsistent focus indication (WCAG 2.4.7 borderline).
3. The product dialog opens with `aria-modal="false"` and no `aria-label`/`aria-labelledby` on the `role="dialog"` container (matches the axe `aria-dialog-name` finding) — a screen-reader user is not told they are in a dialog, though focus is correctly contained and Esc works.

## B3 — Two further manual checks

**Zoom to 200%.** Reflowed the home page to a 200% equivalent viewport. Result: **passes** — no horizontal scrollbar appeared, the search, the 7 navigation buttons and all 16 product cards stayed visible and usable, and no element overflowed the viewport (checked programmatically: `scrollWidth == clientWidth`, zero overflowing elements). Screenshot: `part-b-accessibility-wcag/b3-zoom-200pct.png`. (WCAG 1.4.10 Reflow — pass.)

**Product image alternative text.** All 16 product images carry meaningful `alt` text (e.g. `alt="Apple Juice (1000ml)"`); none are empty. So the *presence* of alt text passes. Two caveats: axe flags these same images as `image-redundant-alt` (the alt duplicates the visible product name beside it), and **0 of 16 images declare `width`/`height`** (ties back to the Lighthouse `unsized-images` finding).

## B4 — axe vs Lighthouse accessibility, and a manual-only finding

Lighthouse reported an accessibility score of **87 (mobile) / 92 (desktop)** and listed a short set of failing audits: `aria-dialog-name`, `button-name`, `color-contrast`, `label-content-name-mismatch`. axe found **more**, with severities and more instances — e.g. the critical **`label`** (unlabelled input), `region`, `aria-allowed-role` and `image-redundant-alt` — because axe runs a larger rule set than the Lighthouse accessibility category.

**A problem neither tool reported, found by hand:** the **keyboard focus trap in the Welcome banner** (B2, barrier 1). Both tools scan a static snapshot of the DOM; neither simulates tabbing through the page, so neither can tell that focus cannot escape the banner by keyboard. This is the classic gap — automated tools catch missing labels and contrast, but *interaction* faults (focus order, traps, whether a custom control actually operates by keyboard) need a human. That is exactly why a 100 (or 92) in automated accessibility does **not** mean the site is accessible.

---

# Part C — Load and stress testing (k6)

Script: `part-c-load-stress-k6/shop-test.js` (the manual's script, with a **spike** profile added for C3). Each iteration GETs the home page and the product search and checks both. HTML dashboard reports: `load-report.html`, `stress-report.html`, `spike-report.html`. Thresholds: `http_req_failed < 1%`, `http_req_duration p(95) < 500 ms`, `checks > 99%`.

## C1 — Smoke test

All checks passed (90/90, 100%), p(95) 9.4 ms, 0% failed — the script works, so no fix was needed before continuing.

## C2 — Results table

| Profile | Peak users | Requests/s | Average time | p(95) time | Failed requests | Thresholds passed? |
|---|---|---|---|---|---|---|
| Smoke | 1 | 1.97 | 5.9 ms | 9.4 ms | 0.00% | ✓ all pass |
| Load | 20 | 31.2 | 3.2 ms | 8.1 ms | 0.00% | ✓ all pass |
| Stress | 200 | 137.6 | 139.8 ms | **863.5 ms** | 0.00% | ✗ p(95) fails (862 > 500 ms) |
| Spike | 150 | 82.1 | 176.8 ms | 510.1 ms | 0.00% | ✗ p(95) fails (barely) |

**Reading it:** the site meets its targets comfortably at the expected load of 20 users (p95 8 ms). Under stress it never *errored* (0% failed, checks still 100%) but it got **slow** — p(95) climbed to 863 ms at 200 users, past the 500 ms budget, with max latency hitting ~1.03 s. So the failure mode here is latency degradation, not outright failure, within this short window.

## C3 — Spike profile and recovery

Added profile: 20 s at 5 users → ramp to **150 users in 10 s** → hold 30 s → drop to 5 in 10 s → 40 s recovery window. Measured per-5-second response time from the raw time series:

| Phase | Avg | p(95) | Max |
|---|---|---|---|
| Baseline (5 VU) | 4.8 ms | 7.5 ms | 12 ms |
| Peak (150 VU) | 238 ms | 520 ms | 594 ms |
| **Recovery (back to 5 VU)** | **4.8 ms** | **10.4 ms** | **14 ms** |

**Does it recover? Yes — immediately and fully.** The moment the surge ends and load returns to 5 users, response times snap back to the baseline (~5 ms average, ~10 ms p95) within the first 5-second bucket. There is no lingering backlog, no error spike, and no slow "tail" — Juice Shop sheds the spike cleanly and does not fall over. The p(95) threshold breach was confined to the high-load phase itself.

## C4 — Why sharing one computer limits the conclusions

k6 (the load generator) and Juice Shop (the system under test) ran on the **same MacBook**, competing for the same CPU, memory and loopback network. This limits the results in three ways: (1) every CPU cycle k6 spends creating virtual users and parsing responses is a cycle Juice Shop can't use to serve them, so at 200 VUs some of the measured "slowness" is really the two processes contending, not the server's true ceiling; (2) there is no real network — loopback has ~0 ms latency and no bandwidth limit, so these times are far better than any user on the internet would see; (3) a single laptop can't generate the connection volume a distributed load rig can. The numbers are therefore useful for *relative* comparison between profiles on this machine, but they are **not** a valid absolute capacity figure for a production deployment — for that you'd run k6 from separate machine(s) against the app on its own host.

---

# Part D — Vulnerability testing (ZAP 2.17.1)

ZAP ran as a proxy; a browser was driven through it to register a test account, log in, search, open a product and add items to the basket (exploration screenshot in `part-b-accessibility-wcag/exploration-basket.png`). Then the site was added to a context, mode set to **Protected**, the **AJAX Spider** run, and a 5-minute-capped **Active Scan** run against the context only. Reports: `part-d-security-zap/zap-passive-report.html` (passive) and `part-d-security-zap/zap-active-report.html` (after active scan). Raw alerts: `part-d-security-zap/passive-alerts.json`, `part-d-security-zap/active-scan-alerts.json`.

> One operational note for reproducibility: the active scan's DOM-XSS rule (40026) tries to launch a browser that the headless ZAP container does not provide, which hung the scan on the first attempt. I disabled that one rule and re-ran; the scan then completed in ~65 s. All other active rules ran normally.

## D1 — Passive alerts by risk level (after manual exploration)

| Risk | Alert instances | Distinct alert types |
|---|---|---|
| High | 0 | 0 |
| Medium | 46 | 5 |
| Low | 9 | 4 |
| Informational | 6 | 3 |

Medium passive alerts: Cross-Domain Misconfiguration, Session ID in URL Rewrite, CSP Header Not Set, Missing Anti-clickjacking Header, Application Error Disclosure. Low: Timestamp Disclosure, X-Content-Type-Options Missing, Private IP Disclosure, Information Disclosure – Debug Error Messages.

## D2 — Active scan: which alerts are new

After the active scan the site showed **14 distinct alert types** (vs 12 before). The two **new** ones, raised only by sending attack requests, are:

| New alert | Risk |
|---|---|
| **SQL Injection** (`/rest/user/login`, `email` param) | **High** |
| **User Agent Fuzzer** | Informational |

Everything else (the CORS, session-ID-in-URL, CSP, clickjacking, error-disclosure, header and disclosure findings) was already visible passively; the active scan mainly multiplied their instance counts as it exercised more endpoints.

## D3 — Three alerts of different types, verified

Each was checked by inspecting the request/response before judging it.

| Alert | Risk | Confidence | Evidence in request / response | Real or false positive | Suggested fix |
|---|---|---|---|---|---|
| **SQL Injection** | High | Low (ZAP) | POST `/rest/user/login`, `email` param = `'` → response `HTTP 500 Internal Server Error`. I reproduced it: a single quote in `email` returns **500**, a normal bad login returns **401** — the quote reaches the SQL query unsanitized. | **Real.** The 500-vs-401 differential confirms injectable input (this is Juice Shop's known login-bypass point). ZAP's "Low" confidence just reflects that it inferred from the error, not a returned data set. | Use parameterised queries / an ORM with bound parameters; never build SQL by string concatenation; validate and type-check server-side input. |
| **Session ID in URL Rewrite** | Medium | High | GET `/socket.io/?EIO=4&transport=websocket&sid=F_z_um07NszP70VrAAB_` — a session id (`sid`) is carried in the URL query string (evidence: the sid value). | **Real, but low impact / partly by design.** It is a Socket.IO transport handshake id, not the auth token (Juice Shop uses a JWT in `localStorage`). Session ids in URLs can still leak via Referer headers, logs and browser history, so the finding is valid. | Keep true session identifiers in cookies (`HttpOnly`, `Secure`, `SameSite`); avoid putting any session id in the URL where it can be logged or referred. |
| **CSP Header Not Set** | Medium | High | GET `/` response has no `Content-Security-Policy` header (evidence: header absent). | **Real.** Confirmed the response genuinely ships no CSP header. | Send a restrictive `Content-Security-Policy` (e.g. `default-src 'self'`) from the app/server so the browser can block injected scripts — defence in depth against XSS. |

## D4 — OWASP Top Ten mapping, and what a scan misses

| Alert | OWASP Top Ten 2021 category |
|---|---|
| SQL Injection | **A03:2021 – Injection** |
| Session ID in URL Rewrite | **A07:2021 – Identification and Authentication Failures** (session handling) |
| CSP Header Not Set | **A05:2021 – Security Misconfiguration** |

**A flaw an automated scan is likely to miss: broken access control / business-logic authorization (A01).** A scanner checks whether a *request* produces a suspicious response; it does not understand *who should be allowed to do what*. So it won't notice that user A can read user B's basket by changing an id, that a normal user can reach an admin-only function, or that a coupon/price can be tampered with — these need a human who understands the application's rules. (Juice Shop is full of exactly these logic challenges, and the active scan surfaced none of them.)

---

# Final questions

**1. The three most serious problems, ranked.**
1. **SQL Injection on the login endpoint (Part D, High).** It is the only finding that directly compromises the server's data: injectable input on authentication can mean auth bypass and database disclosure. Highest impact, confirmed real — top of the list.
2. **Keyboard focus trap in the Welcome banner (Part B).** It blocks *all* keyboard and screen-reader users from using the site at all until the banner is dismissed — a total barrier for an entire group of users, and a WCAG 2.1.2 failure that no tool caught. Second because it denies access to real people, not just data.
3. **Slow mobile load / LCP 6.5 s (Part A), degrading further under stress to p95 ~0.86 s at 200 users (Part C).** Serious for reach and conversion, but it's a quality/performance problem rather than a breach or an access barrier, so it ranks third.
*Rationale for the order:* confidentiality/integrity breach (a real exploit) > a complete accessibility lockout for a user group > a performance degradation that annoys but doesn't exclude or compromise.

**2. A site scores 100 in Lighthouse accessibility — is it accessible? No.** Lighthouse (like axe) only runs automated checks on a static DOM snapshot, which cover a minority of WCAG success criteria. It cannot judge whether focus order is logical, whether a custom widget actually works by keyboard, whether alt text is *meaningful* rather than merely present, or whether a video has captions. This lab proves the point: the Welcome-banner keyboard trap would still be there at a perfect automated score. A perfect score means "no automatically-detectable failures," not "usable by people with disabilities" — real accessibility needs manual and assistive-technology testing.

**3. Why p(95) is often more useful than the average.** The average is pulled toward the common-case fast responses and hides the tail: in the stress run the average was 140 ms while p(95) was 863 ms — i.e. 1 in 20 requests was over six times slower than the "typical" number suggested. Users feel the slow tail, not the mean, and SLAs are written against it. p(95) answers "how bad is it for the unlucky 5%?", which is the question that matters for user experience; a low average with a high p(95) is a site that feels fast most of the time and janky just often enough to lose people.

**4. Which checks to run on every code change vs less often.**
- **Every change (fast, deterministic, in CI):** Lighthouse (as a budgeted CI run), the axe automated scan, and the k6 **smoke** test. They are quick, repeatable, and catch regressions immediately — a dropped label, a bundle that ballooned, a broken endpoint.
- **Less often (slow, noisy, or need a human):** the k6 **load/stress/spike** tests (run before releases or on a schedule — they're resource-heavy and their absolute numbers are environment-sensitive, see C4); the ZAP **active scan** (periodically / pre-release and in a dedicated environment, since it sends attack traffic and takes minutes); and all **manual** accessibility and security-logic testing (per feature / release, because they need human judgement and can't be automated reliably).

---

*All reports, the k6 script, axe JSON, screenshots and ZAP reports referenced above are in this `deliverables/` folder.*
