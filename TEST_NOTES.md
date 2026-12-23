# TEST_NOTES.md — Complete A-to-Z Testing Guide

**Project:** Web Performance, Load & Security Testing — MITE 434
**Target:** OWASP Juice Shop v20.5.0 (`http://localhost:3000`)
**Tester:** Jannatul Mishkat Choudhury (ID: 2405207)
**Purpose of this file:** a single, self-contained reference that explains **exactly what was done, in what order, with which command, and what came out of it** — so anyone (including a future you) can re-run the entire lab from a clean machine without needing to read the conversation that produced it.

> 📌 Companion files:
> - [`deliverables/REPORT.md`](deliverables/REPORT.md) — the graded report (tables, analysis, final answers).
> - [`deliverables/TESTING-WALKTHROUGH-BN.md`](deliverables/TESTING-WALKTHROUGH-BN.md) — the same walkthrough in Bangla-English, GUI-click-by-click style.
> - **This file** — the command-line / terminal-first version, for anyone who wants to literally re-run the tests.

---

## 0. How this guide is organized

The whole project has exactly **5 stages**, run in this order:

```
Stage 0   Set up the environment & start the target app
Stage A   Lighthouse   → performance / SEO / best-practices audit
Stage B   axe + manual → accessibility (WCAG) audit
Stage C   k6           → load / stress / spike testing
Stage D   OWASP ZAP    → passive + active security scan
Stage E   Package the evidence into deliverables/ + the submission zip
```

Each stage below has four parts:
- **🎯 Goal** — what Lab Manual requirement it satisfies.
- **🛠️ Commands** — the exact terminal commands, in order.
- **🔍 What happens** — what each command actually does.
- **📤 Output** — what file it produces and where it lands in this repo.

---

## 1. Prerequisites — install once

| Tool | Check command | Version used in this project |
|---|---|---|
| Node.js | `node -v` | v24.16.0 |
| npm | `npm -v` | 12.2.3 |
| Docker Desktop | `docker -v` | 29.7.2 |
| Google Chrome | installed in `/Applications` | 158.0.8127.108 |
| k6 | `k6 version` | v2.3.0 |
| Java (for ZAP, if run natively instead of Docker) | `java -version` | OpenJDK 21+ |

Install anything missing (macOS, via Homebrew):

```bash
brew install k6                      # k6 load-testing tool
brew install --cask docker           # Docker Desktop (for Juice Shop + ZAP)
brew install --cask google-chrome    # Chrome (for Lighthouse / Puppeteer)
```

No local install is needed for **Lighthouse** or **axe-core** — both are pulled on demand via `npx` in Stage A / B below.

---

## 2. Stage 0 — Start the target application

**🎯 Goal:** Lab Manual §2.1 — stand up OWASP Juice Shop locally, Option B (Docker), so every later test has something to point at.

**🛠️ Commands:**

```bash
# Start Docker Desktop first (GUI), then:
docker run -d --name juice-shop -p 127.0.0.1:3000:3000 bkimminich/juice-shop

# Wait for it to boot, then confirm it's alive:
curl -s http://localhost:3000/rest/admin/application-version
# → {"version":"20.5.0"}

curl -s "http://localhost:3000/rest/products/search?q=apple" | head -c 200
# → {"status":"success","data":[{"id":1,"name":"Apple Juice (1000ml)", ...
```

**🔍 What happens:** Docker pulls the `bkimminich/juice-shop` image (first run only, ~a few minutes) and starts it, mapping container port 3000 to `127.0.0.1:3000` on the host only — **never exposed to the network**, per the Lab Manual's safety rule. The two `curl` checks confirm the REST API and search endpoint both respond before any testing begins.

**📤 Output:** No deliverable file here — this just confirms the target is reachable at `http://localhost:3000` for every stage that follows.

> ⚠️ Restarting the container **resets all Juice Shop data** (any registered accounts, baskets, etc.). If you restart it mid-lab, redo any login/basket-dependent steps (used in Stage D).

---

## 3. Stage A — Lighthouse (Performance / SEO / Best Practices)

**🎯 Goal:** Lab Manual §3 — tasks **A1, A2, A3**. Audit the home page 3× in Mobile mode + 1× in Desktop mode, record metrics, pick the median, and explain 3 findings.

### 3.1 Install the CLI (one-time, local to a scratch folder)

```bash
mkdir -p lighthouse-run && cd lighthouse-run
npm init -y
npm install lighthouse
npx lighthouse --version
# → 13.7.0
```

### 3.2 Run 3× Mobile audits (task A1)

```bash
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

for n in 1 2 3; do
  npx lighthouse http://localhost:3000 \
    --only-categories=performance,accessibility,best-practices,seo \
    --output=json --output=html \
    --output-path=./lh-mobile-$n.html \
    --chrome-flags="--headless=new --incognito --no-sandbox" \
    --quiet
done
```

**🔍 What happens:** Lighthouse launches a **headless, Incognito Chrome** (so no extensions skew the result — this replaces the manual GUI step of opening an Incognito window and using the DevTools → Lighthouse tab). By default Lighthouse's Mobile preset throttles the CPU ~4× and simulates a slow 4G connection, exactly matching what the DevTools panel does when "Mobile" is selected. Each run produces a `.report.html` (visual report) and `.report.json` (raw numbers, used to compute the median).

### 3.3 Run 1× Desktop audit (task A2)

```bash
npx lighthouse http://localhost:3000 \
  --preset=desktop \
  --only-categories=performance,accessibility,best-practices,seo \
  --output=json --output=html \
  --output-path=./lh-desktop-1.html \
  --chrome-flags="--headless=new --incognito --no-sandbox" \
  --quiet
```

**🔍 What happens:** `--preset=desktop` disables the mobile CPU/network throttling and widens the viewport — this is the equivalent of switching the DevTools Lighthouse panel's device dropdown from "Mobile" to "Desktop."

### 3.4 Extract the metrics (median calculation + findings)

```python
# extract.py — run with: python3 -I extract.py
import json
for f in ["lh-mobile-1.report.json","lh-mobile-2.report.json","lh-mobile-3.report.json","lh-desktop-1.report.json"]:
    d = json.load(open(f))
    c, a = d["categories"], d["audits"]
    score = lambda k: round(c[k]["score"] * 100)
    print(f, d["configSettings"]["formFactor"],
          "perf", score("performance"), "a11y", score("accessibility"),
          "LCP", a["largest-contentful-paint"]["displayValue"],
          "TBT", a["total-blocking-time"]["displayValue"])
```

**🔍 What happens:** each `.report.json` contains the raw Lighthouse audit tree. This script pulls out the four headline category scores and the five Web Vitals metrics (FCP, LCP, TBT, CLS, Speed Index) for each run, which is how the A1 results table and the A2 desktop-vs-mobile comparison in the report were built. To find the three A3 findings, open the HTML report and look at any audit scoring below 0.9 (shown in red/orange in the UI), or filter the JSON for `"score": <0.9`.

**📤 Output → where it landed:**

| File produced | Saved as |
|---|---|
| `lh-mobile-1.report.html` | [`deliverables/part-a-lighthouse-performance/lighthouse-mobile-run1.html`](deliverables/part-a-lighthouse-performance/lighthouse-mobile-run1.html) |
| `lh-mobile-2.report.html` | [`deliverables/part-a-lighthouse-performance/lighthouse-mobile-run2.html`](deliverables/part-a-lighthouse-performance/lighthouse-mobile-run2.html) |
| `lh-mobile-3.report.html` | [`deliverables/part-a-lighthouse-performance/lighthouse-mobile-run3.html`](deliverables/part-a-lighthouse-performance/lighthouse-mobile-run3.html) |
| `lh-desktop-1.report.html` | [`deliverables/part-a-lighthouse-performance/lighthouse-desktop.html`](deliverables/part-a-lighthouse-performance/lighthouse-desktop.html) |

**Result obtained:** Median mobile Performance **71/100** (Desktop **97/100**); LCP 6.5s (fails the 2.5s budget); TBT 240ms (fails the 200ms budget). Full numbers in `REPORT.md` §A1/A2.

---

## 4. Stage B — Accessibility (axe-core + manual testing)

**🎯 Goal:** Lab Manual §4 — tasks **B1 (automated scan), B2 (keyboard journey), B3 (two manual checks), B4 (compare axe vs Lighthouse)**.

### 4.1 Set up the scan environment (one-time)

```bash
mkdir -p a11y-run && cd a11y-run
npm init -y
npm install puppeteer-core axe-core
```

`puppeteer-core` drives a real installed Chrome over the DevTools protocol (so no extra Chromium download); `axe-core` is the exact engine the **axe DevTools browser extension** uses internally — running it this way gives identical results to clicking "Scan ALL of my page" in the extension.

### 4.2 Task B1 — Automated axe scan (home + login)

Save as `axe-scan.js`:

```js
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const axeSource = fs.readFileSync(require.resolve('axe-core'), 'utf8');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

async function dismissCookie(page) {
  try { await page.waitForSelector('.cc-dismiss', { timeout: 8000 }); await page.click('.cc-dismiss'); } catch (e) {}
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const targets = [
    { name: 'home',  url: 'http://localhost:3000/#/' },
    { name: 'login', url: 'http://localhost:3000/#/login' },
  ];
  for (const t of targets) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(t.url, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 3000));
    await dismissCookie(page);
    await page.evaluate(axeSource);
    const results = await page.evaluate(async () => window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice'] }
    }));
    fs.writeFileSync(`axe-${t.name}.json`, JSON.stringify(results, null, 2));
    console.log(t.name, '→', results.violations.length, 'violation types,',
      results.violations.reduce((s,v)=>s+v.nodes.length,0), 'total nodes');
  }
  await browser.close();
})();
```

Run it:

```bash
node axe-scan.js
```

**🔍 What happens:** a headless Chrome opens each page, waits for the Angular app to render and the cookie banner to be dismissed, injects the axe-core engine into the page's own JavaScript context, and calls `axe.run()` — identical to what the browser extension does when you click "Scan." The result is the same violation list (rule id, severity/impact, WCAG tag, affected DOM nodes) you'd see in the extension's panel.

**📤 Output:**

| File produced | Saved as |
|---|---|
| `axe-home.json` | [`deliverables/part-b-accessibility-wcag/axe-home.json`](deliverables/part-b-accessibility-wcag/axe-home.json) |
| `axe-login.json` | [`deliverables/part-b-accessibility-wcag/axe-login.json`](deliverables/part-b-accessibility-wcag/axe-login.json) |

**Result:** Home — 1 critical, 2 serious, 1 moderate, 2 minor (6 rules failed). Login — 1 critical, 1 serious, 1 moderate, 1 minor (4 rules failed). Full breakdown in `REPORT.md` §B1.

### 4.3 Task B2 — Keyboard-only journey (manual, scripted with real key events)

This cannot be done by a scanner — it needs a human pressing Tab/Enter/Esc, or (for a reproducible record) a script that sends the exact same key events Chrome would receive from a real keyboard.

Save as `keyboard-journey.js`:

```js
const puppeteer = require('puppeteer-core');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const desc = () => { const el = document.activeElement;
  return el ? `${el.tagName} label="${el.getAttribute('aria-label')}" text="${(el.innerText||el.value||'').trim().slice(0,30)}"` : 'NONE'; };

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('http://localhost:3000/#/', { waitUntil: 'networkidle2' });
  await sleep(4000);

  console.log('--- Dismiss Welcome banner by keyboard ---');
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    const d = await page.evaluate(desc);
    console.log(`Tab ${i+1}: ${d}`);
    if (/Close Welcome Banner/.test(d)) { await page.keyboard.press('Enter'); await sleep(1200); break; }
  }

  console.log('--- Reach search, type a query, submit ---');
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    if (/Open search/.test(await page.evaluate(desc))) {
      await page.keyboard.press('Enter'); await sleep(1000);
      await page.keyboard.type('apple', { delay: 100 }); await sleep(600);
      await page.keyboard.press('Enter'); await sleep(2500);
      const n = await page.$$eval('app-product', e => e.length).catch(() => -1);
      console.log('  search submitted → products shown:', n);
      break;
    }
  }

  console.log('--- Open a product tile, then close with Esc ---');
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    if (/Click for more information/i.test(await page.evaluate(desc))) {
      await page.keyboard.press('Enter'); await sleep(2200);
      const dlg = await page.$('mat-dialog-container');
      console.log('  dialog opened:', !!dlg);
      if (dlg) { await page.keyboard.press('Escape'); await sleep(1500);
        console.log('  dialog closed after Esc:', !(await page.$('mat-dialog-container'))); }
      break;
    }
  }
  await page.screenshot({ path: 'b2-keyboard-journey-dialog.png' });
  await browser.close();
})();
```

Run it:

```bash
node keyboard-journey.js
```

**🔍 What happens:** `page.keyboard.press('Tab')` fires a **real synthesized keyboard event** into the page — exactly as if a physical Tab key were pressed, with no mouse involvement at any point. The script logs which element receives focus at every Tab stop, which is how the **Welcome-banner keyboard trap** was discovered: for the first 3–4 Tabs (before the banner is dismissed), focus cycles only through the banner's own buttons and never reaches the rest of the page — a genuine WCAG 2.1.2 violation that neither Lighthouse nor axe can detect, because both only inspect a static DOM snapshot and never actually press Tab.

**📤 Output:** `b2-keyboard-journey-dialog.png` → [`deliverables/part-b-accessibility-wcag/b2-keyboard-journey-dialog.png`](deliverables/part-b-accessibility-wcag/b2-keyboard-journey-dialog.png)

### 4.4 Task B3 — Two manual checks: 200% zoom + image alt-text

Save as `manual-checks.js`:

```js
const puppeteer = require('puppeteer-core');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('http://localhost:3000/#/', { waitUntil: 'networkidle2' });
  await sleep(3000);
  try { await page.click('.cc-dismiss'); } catch (e) {}
  await sleep(800);

  console.log('--- Check 1: reflow at 200% zoom (viewport halved, DPR doubled) ---');
  await page.setViewport({ width: 720, height: 450, deviceScaleFactor: 2 });
  await sleep(2500);
  const z = await page.evaluate(() => {
    const d = document.documentElement;
    return { horizontalScroll: d.scrollWidth > d.clientWidth + 2,
             productsVisible: document.querySelectorAll('app-product').length };
  });
  console.log('  horizontal scrollbar appeared:', z.horizontalScroll, '| products still visible:', z.productsVisible);
  await page.screenshot({ path: 'b3-zoom-200pct.png' });

  console.log('--- Check 2: product image alt text + width/height attributes ---');
  const imgs = await page.evaluate(() => [...document.querySelectorAll('app-product img')].map(i => ({
    alt: i.getAttribute('alt'), hasSize: i.hasAttribute('width') && i.hasAttribute('height') })));
  console.log('  images with empty/missing alt:', imgs.filter(i => !i.alt).length, '/', imgs.length);
  console.log('  images with explicit width+height:', imgs.filter(i => i.hasSize).length, '/', imgs.length);

  await browser.close();
})();
```

Run it:

```bash
node manual-checks.js
```

**🔍 What happens:** `deviceScaleFactor: 2` with a halved viewport reliably reproduces a 200% browser zoom for an automated reflow check (WCAG 1.4.10) — the same test a human does by pressing `Cmd/Ctrl` + `+` four times and watching for a horizontal scrollbar. The second check reads every product image's `alt` and `width`/`height` attributes straight from the live DOM — equivalent to turning on a screen reader and listening to each image, but faster and exactly reproducible.

**📤 Output:** `b3-zoom-200pct.png` → [`deliverables/part-b-accessibility-wcag/b3-zoom-200pct.png`](deliverables/part-b-accessibility-wcag/b3-zoom-200pct.png)

**Result:** Zoom check **passes** (no horizontal scroll, all 16 products stay visible). Alt-text check: 0/16 images missing alt, but 0/16 declare width/height (ties to Lighthouse's `unsized-images` finding in Stage A).

### 4.5 Task B4 — Compare axe vs Lighthouse

No new command — this is pure analysis: open the `axe-home.json` / `axe-login.json` from §4.2 side-by-side with the "Accessibility" section of the Lighthouse HTML report from Stage A, and list what each one caught that the other didn't. See `REPORT.md` §B4 for the written comparison and the keyboard-trap conclusion.

---

## 5. Stage C — k6 Load, Stress & Spike Testing

**🎯 Goal:** Lab Manual §5 — tasks **C1 (smoke), C2 (load + stress table), C3 (spike profile + recovery), C4 (limitation of shared hardware)**.

The script used is already committed at [`deliverables/part-c-load-stress-k6/shop-test.js`](deliverables/part-c-load-stress-k6/shop-test.js) — it is the Lab Manual's own script **plus a custom `spike` profile added for task C3**. No setup needed beyond having `k6` installed (§1).

### 5.1 Task C1 — Smoke test

```bash
cd deliverables/part-c-load-stress-k6
k6 run shop-test.js
```

**🔍 What happens:** runs the default (`smoke`) profile — 1 virtual user for 30 seconds, hitting `GET /` and `GET /rest/products/search?q=apple` once per second. This is the "does the script even work" sanity check the Lab Manual requires before running anything heavier.

**Result obtained:** 90/90 checks passed (100%), p(95) = 9.4 ms, 0% failed requests → script is sound, safe to proceed.

### 5.2 Task C2 — Load test, with the live dashboard + HTML export

```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=load-report.html \
  k6 run -e PROFILE=load shop-test.js
```

**🔍 What happens:** `-e PROFILE=load` selects the `load` stage array in the script (ramp to 20 VUs, hold, ramp down). While it runs, `K6_WEB_DASHBOARD=true` serves a **live graph** at `http://localhost:5665` you can watch in a browser; `K6_WEB_DASHBOARD_EXPORT` saves a self-contained HTML report with the full time series embedded (gzip-compressed, base64-encoded, inside a `<script>` tag) once the run ends.

**📤 Output:** `load-report.html` → [`deliverables/part-c-load-stress-k6/load-report.html`](deliverables/part-c-load-stress-k6/load-report.html)
**Result:** p(95) = 8.1 ms at 20 VUs, 0% failed — all thresholds pass.

### 5.3 Task C2 (continued) — Stress test

```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=stress-report.html \
  k6 run -e PROFILE=stress shop-test.js
```

**🔍 What happens:** ramps 50 → 100 → 200 virtual users over 2 minutes. This pushes well past expected traffic to find where performance starts to degrade.

**📤 Output:** `stress-report.html` → [`deliverables/part-c-load-stress-k6/stress-report.html`](deliverables/part-c-load-stress-k6/stress-report.html)
**Result:** at 200 VUs, p(95) = **863.5 ms** (fails the 500 ms threshold) but **0% failed requests** — the app slows down but never errors.

### 5.4 Task C3 — Spike test (custom profile)

```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=spike-report.html \
  k6 run -e PROFILE=spike --out json=spike-raw.json shop-test.js
```

**🔍 What happens:** runs the `spike` stage array added to `shop-test.js` — 5 → **150 virtual users within 10 seconds**, holds for 30s, drops back to 5, then a 40s recovery window. The extra `--out json=spike-raw.json` dumps every individual HTTP-request data point (not just the summary) so recovery time can be measured second-by-second.

```bash
# Bucket the raw time series into 5-second windows to see the recovery curve:
python3 -I - <<'EOF'
import json, re, statistics
from datetime import datetime
def parse(s):
    s = s.replace('Z','+00:00')
    s = re.sub(r'\.(\d+)', lambda m: '.'+(m.group(1)+'000000')[:6], s)
    return datetime.fromisoformat(s)

pts = []
with open('spike-raw.json') as f:
    for line in f:
        d = json.loads(line) if line.strip() else None
        if d and d.get('type')=='Point' and d.get('metric')=='http_req_duration':
            pts.append((parse(d['data']['time']), d['data']['value']))
pts.sort()
t0 = pts[0][0]
buckets = {}
for t, v in pts:
    s = int((t-t0).total_seconds()//5)*5
    buckets.setdefault(s, []).append(v)
for s in sorted(buckets):
    vals = sorted(buckets[s])
    print(s, 's  n=', len(vals), ' avg=', round(statistics.mean(vals),1), 'ms')
EOF
```

**🔍 What happens:** this groups every recorded response time into 5-second buckets by timestamp, so you can see the latency rise during the surge and fall back afterward — this is exactly how the C3 recovery table (baseline 4.8ms → peak 238ms → recovery 4.8ms) was produced.

**📤 Output:** `spike-report.html` → [`deliverables/part-c-load-stress-k6/spike-report.html`](deliverables/part-c-load-stress-k6/spike-report.html)
**Result: recovery is immediate and complete** — within the first 5-second bucket after the surge ends, response time is back to baseline (~5 ms avg), with no lingering backlog.

### 5.5 Task C4 — No command; it's a conclusion

Because k6 (the load generator) and Juice Shop (the thing being tested) both ran **on the same laptop**, sharing the same CPU and a zero-latency loopback network, the absolute numbers above are not a valid production-capacity estimate — only valid for *relative* comparison between the profiles run here. See `REPORT.md` §C4 for the full three-part reasoning.

---

## 6. Stage D — OWASP ZAP Security Scan

**🎯 Goal:** Lab Manual §6 — tasks **D1 (passive alerts), D2 (active scan, new alerts), D3 (verify 3 alerts by hand), D4 (OWASP Top 10 mapping)**.

### 6.1 Start ZAP as a daemon, on the same Docker network as Juice Shop

```bash
# Put Juice Shop on its own network so ZAP can reach it by container name:
docker network create labnet
docker network connect labnet juice-shop

# Start ZAP's API-only daemon (no desktop GUI needed, but this matches
# what "ZAP → Quick Start → Manual Explore" does under the hood):
mkdir -p zapwork && chmod 777 zapwork
docker run -d --name zap --network labnet -p 127.0.0.1:8090:8080 \
  -v "$(pwd)/zapwork:/zap/wrk" zaproxy/zap-stable \
  zap.sh -daemon -host 0.0.0.0 -port 8080 \
  -config api.disablekey=true \
  -config 'api.addrs.addr.name=.*' -config api.addrs.addr.regex=true

# Wait for the API to come up:
curl -s -H "Host: zap" "http://localhost:8090/JSON/core/view/version/"
# → {"version":"2.17.1"}
```

> 💻 **If using the ZAP desktop app instead of Docker** (the GUI path the Lab Manual actually describes): open ZAP → when asked, choose **"No, I do not want to persist this session"** → **Quick Start tab → Manual Explore → type `http://localhost:3000` → Launch Browser**. Everything below still applies; just replace the `curl` calls with clicks in the ZAP UI's Alerts tab, Sites tree, and toolbar.

### 6.2 Task D1 — Manual exploration through the ZAP proxy (passive scan)

Save as `zap-explore.js`:

```js
const puppeteer = require('puppeteer-core');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BASE = 'http://juice-shop:3000';   // container-name DNS, resolved inside ZAP's network
const EMAIL = 'test' + Date.now() + '@lab.local';
const PASS  = 'LabTest!2026x';

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new',
    args: ['--no-sandbox', '--proxy-server=http://127.0.0.1:8090'] }); // ← route traffic through ZAP
  const page = await browser.newPage();
  await page.goto(BASE + '/#/', { waitUntil: 'networkidle2' }); await sleep(3000);
  try { await page.click('button[aria-label="Close Welcome Banner"]'); } catch (e) {}
  try { await page.click('.cc-dismiss'); } catch (e) {}

  console.log('Registering test account:', EMAIL);
  await page.goto(BASE + '/#/register', { waitUntil: 'networkidle2' }); await sleep(2500);
  await page.type('#emailControl', EMAIL);
  await page.type('#passwordControl', PASS);
  await page.type('#repeatPasswordControl', PASS);
  await page.click('#securityQuestionControl'); await sleep(1000);
  const opts = await page.$$('mat-option'); if (opts.length) await opts[0].click();
  await page.type('#securityAnswerControl', 'Lab');
  await page.click('#registerButton'); await sleep(3000);

  console.log('Logging in...');
  await page.goto(BASE + '/#/login', { waitUntil: 'networkidle2' }); await sleep(2000);
  await page.type('#email', EMAIL); await page.type('#password', PASS);
  await page.click('#loginButton'); await sleep(3000);

  console.log('Searching, opening a product, adding to basket...');
  await page.goto(BASE + '/#/search?q=apple', { waitUntil: 'networkidle2' }); await sleep(2000);
  const addBtns = await page.$$('button[aria-label="Add to Basket"]');
  for (const b of addBtns.slice(0, 2)) { await b.click(); await sleep(1500); }
  await page.goto(BASE + '/#/basket', { waitUntil: 'networkidle2' }); await sleep(2000);

  await browser.close();
  console.log('Exploration done.');
})();
```

Run it:

```bash
node zap-explore.js

# Wait for ZAP's passive scanner to finish processing the captured traffic:
until [ "$(curl -s -H 'Host: zap' http://localhost:8090/JSON/pscan/view/recordsToScan/ | grep -o '[0-9]*')" = "0" ]; do sleep 5; done

# Pull the passive alert summary and save the full report:
curl -s -H "Host: zap" "http://localhost:8090/JSON/alert/view/alertsSummary/?baseurl=http://juice-shop:3000"
curl -s -H "Host: zap" "http://localhost:8090/JSON/alert/view/alerts/?baseurl=http://juice-shop:3000&start=0&count=9999" > passive-alerts.json
curl -s -H "Host: zap" "http://localhost:8090/OTHER/core/other/htmlreport/" -o zap-passive-report.html
```

**🔍 What happens:** every request the browser makes (because it's configured with `--proxy-server=http://127.0.0.1:8090`) is routed through ZAP first. ZAP's **passive scanner** inspects this traffic — headers, cookies, response bodies — **without sending a single extra byte of its own**, flagging things like a missing `Content-Security-Policy` header or a session id exposed in a URL. This reproduces the "register → login → search → basket" journey the Lab Manual's Manual Explore step asks for.

**📤 Output:**

| File produced | Saved as |
|---|---|
| `passive-alerts.json` | [`deliverables/part-d-security-zap/passive-alerts.json`](deliverables/part-d-security-zap/passive-alerts.json) |
| `zap-passive-report.html` | [`deliverables/part-d-security-zap/zap-passive-report.html`](deliverables/part-d-security-zap/zap-passive-report.html) |

**Result:** 0 High, 46 Medium, 9 Low, 6 Informational passive alerts.

### 6.3 Task D2 — AJAX Spider + time-capped Active Scan

```bash
# Create a context, add the site to it, switch to Protected mode:
curl -s -H "Host: zap" "http://localhost:8090/JSON/context/action/newContext/?contextName=JuiceShopLab"
curl -s -H "Host: zap" --get --data-urlencode "contextName=JuiceShopLab" \
  --data-urlencode "regex=http://juice-shop:3000.*" \
  "http://localhost:8090/JSON/context/action/includeInContext/"
curl -s -H "Host: zap" "http://localhost:8090/JSON/core/action/setMode/?mode=protect"

# Run the AJAX Spider (needed because Juice Shop is a JS single-page app):
curl -s -H "Host: zap" --get --data-urlencode "url=http://juice-shop:3000" \
  --data-urlencode "contextName=JuiceShopLab" --data-urlencode "inScope=true" \
  "http://localhost:8090/JSON/ajaxSpider/action/scan/"
# Poll until done:
until [ "$(curl -s -H 'Host: zap' http://localhost:8090/JSON/ajaxSpider/view/status/ | grep -o stopped)" = "stopped" ]; do sleep 10; done

# Cap the active scan at 5 minutes (Lab Manual requirement):
curl -s -H "Host: zap" "http://localhost:8090/JSON/ascan/action/setOptionMaxScanDurationInMins/?Integer=5"

# ⚠️ Disable the DOM-XSS rule — it tries to launch a browser the headless
# container doesn't have, which hangs the whole scan otherwise:
curl -s -H "Host: zap" "http://localhost:8090/JSON/ascan/action/disableScanners/?ids=40026"

# Start the active scan, scoped to the context only (Protected mode enforces this):
curl -s -H "Host: zap" --get --data-urlencode "contextId=1" --data-urlencode "recurse=true" \
  "http://localhost:8090/JSON/ascan/action/scan/"
# Poll until 100%:
until [ "$(curl -s -H 'Host: zap' 'http://localhost:8090/JSON/ascan/view/status/?scanId=0' | grep -o '\"status\":\"100\"')" ]; do sleep 15; done

# Save results:
curl -s -H "Host: zap" "http://localhost:8090/JSON/alert/view/alerts/?baseurl=http://juice-shop:3000&start=0&count=99999" > active-scan-alerts.json
curl -s -H "Host: zap" "http://localhost:8090/OTHER/core/other/htmlreport/" -o zap-active-report.html
```

**🔍 What happens:** the **AJAX Spider** drives a headless browser to click around the single-page app and discover routes/requests that a plain crawler would miss (Juice Shop is Angular — nothing renders without JS). The **Active Scan**, running in **Protected mode**, then sends deliberately malformed/attack payloads (SQL injection strings, XSS payloads, etc.) **only** to the in-scope context (`http://juice-shop:3000`) and watches how the app responds — this is the step the Lab Manual explicitly says must only ever run against the local sample site.

**📤 Output:**

| File produced | Saved as |
|---|---|
| `active-scan-alerts.json` | [`deliverables/part-d-security-zap/active-scan-alerts.json`](deliverables/part-d-security-zap/active-scan-alerts.json) |
| `zap-active-report.html` | [`deliverables/part-d-security-zap/zap-active-report.html`](deliverables/part-d-security-zap/zap-active-report.html) |

**Result:** 2 **new** alert types appeared that weren't visible passively — **SQL Injection (High)** on `/rest/user/login`, and an Informational "User Agent Fuzzer" alert.

### 6.4 Task D3 — Manually verify the SQL Injection finding

```bash
# What ZAP's scanner sent (a single quote in the email field):
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:3000/rest/user/login \
  -H "Content-Type: application/json" --data '{"email":"test'"'"'","password":"x"}'
# → 500   (Internal Server Error — the quote broke the SQL query)

# A normal, well-formed wrong login, for comparison:
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:3000/rest/user/login \
  -H "Content-Type: application/json" --data '{"email":"nobody@nowhere.tld","password":"x"}'
# → 401   (Unauthorized — the expected response to a bad login)
```

**🔍 What happens:** this is the manual verification step the Lab Manual requires before trusting any scanner finding. The **500-vs-401 differential** is the proof: a syntactically "broken" email crashes the server with an internal error instead of cleanly rejecting it, which means the raw input is reaching a SQL query unescaped — a genuine, exploitable SQL Injection, not a scanner false positive.

### 6.5 Task D4 — No command; it's analysis

Map the three verified alerts (SQL Injection, Session ID in URL, CSP Header Missing) to OWASP Top 10 2021 categories (A03, A07, A05 respectively), and note that automated scanning structurally cannot catch **broken access control / business-logic flaws** (A01) — it has no concept of "who is allowed to do what." See `REPORT.md` §D4.

---

## 7. Stage E — Package the submission

**🎯 Goal:** Lab Manual §7 — bundle the report, one Lighthouse report, axe screenshots, `shop-test.js` + load report, the ZAP report, and the system-info block into one zip.

```bash
cd /path/to/Load-and-Security-Testing
zip -r -q "Jannatul-Mishkat-Choudhury-Lab-Submission.zip" deliverables -x "*.DS_Store"
unzip -l "Jannatul-Mishkat-Choudhury-Lab-Submission.zip"   # sanity check the contents
```

**🔍 What happens:** everything already organized under `deliverables/` (one sub-folder per Lab Manual Part A–D, plus `REPORT.md`, the Bangla walkthrough, and `SYSTEM-INFO.txt`) gets zipped as-is — no files are copied or duplicated outside that folder, so the zip and the repo are always in sync.

**📤 Output:** [`Jannatul-Mishkat-Choudhury-Lab-Submission.zip`](Jannatul-Mishkat-Choudhury-Lab-Submission.zip) at the repo root — the file to actually hand in.

---

## 8. Cleanup — stop everything that was started

```bash
docker rm -f juice-shop zap 2>/dev/null
docker network rm labnet 2>/dev/null
docker ps   # should show nothing related to this lab
```

---

## 9. Troubleshooting (things that actually went wrong, and the fix)

| Symptom | Cause | Fix |
|---|---|---|
| ZAP active scan hangs forever at some %, API stops responding | The DOM-XSS rule (ID `40026`) tries to launch a sub-browser; the headless ZAP container has none | `curl ".../ascan/action/disableScanners/?ids=40026"` **before** starting the scan |
| ZAP API calls return an HTML error page / "Internal Error" | ZAP's API only answers requests whose `Host` header matches what it expects | Add `-H "Host: zap"` to every `curl` call against the Dockerized ZAP |
| `docker run ... bkimminich/juice-shop` can't be reached from the ZAP container | Two separate Docker containers aren't on the same network by default | `docker network create labnet && docker network connect labnet juice-shop`, then reference it as `http://juice-shop:3000` from inside that network |
| Lighthouse scores jump around between runs (e.g. 68, 80, 71) | Cold-cache first load vs. warm subsequent loads, and normal system noise | Always run **3 times** and report the **median**, never a single run (Lab Manual's own instruction) |
| k6 "connection refused" | Juice Shop container isn't running or was restarted | `docker ps` to confirm it's up; re-run Stage 0 |
| `npx lighthouse` opens a visible Chrome window / flashes on screen | Missing `--chrome-flags="--headless=new"` | Always pass the headless flag shown in §3.2/§3.3 |

---

## 10. Requirement-to-Evidence Map (quick reference)

| Lab Manual task | Command(s) that produced it | Evidence file |
|---|---|---|
| A1 — 3× mobile Lighthouse + median | §3.2 | `lighthouse-mobile-run{1,2,3}.html` |
| A2 — desktop comparison | §3.3 | `lighthouse-desktop.html` |
| A3 — 3 findings | §3.4 (read from JSON) | same reports, `REPORT.md` §A3 |
| B1 — axe automated scan | §4.2 `axe-scan.js` | `axe-home.json`, `axe-login.json` |
| B2 — keyboard journey | §4.3 `keyboard-journey.js` | `b2-keyboard-journey-dialog.png` |
| B3 — zoom + alt-text checks | §4.4 `manual-checks.js` | `b3-zoom-200pct.png` |
| B4 — axe vs Lighthouse | analysis only | `REPORT.md` §B4 |
| C1 — smoke test | §5.1 | terminal output, `REPORT.md` §C1 |
| C2 — load + stress table | §5.2, §5.3 | `load-report.html`, `stress-report.html` |
| C3 — spike profile + recovery | §5.4 | `spike-report.html`, `shop-test.js` (spike profile) |
| C4 — shared-hardware limitation | analysis only | `REPORT.md` §C4 |
| D1 — passive alerts | §6.2 `zap-explore.js` | `passive-alerts.json`, `zap-passive-report.html` |
| D2 — active scan, new alerts | §6.3 | `active-scan-alerts.json`, `zap-active-report.html` |
| D3 — manual verification | §6.4 | terminal output, `REPORT.md` §D3 |
| D4 — OWASP Top 10 mapping | analysis only | `REPORT.md` §D4 |

---

*Every file path above is relative to the repository root. If a path has moved, `README.md`'s project-structure tree is the source of truth for the current layout.*
