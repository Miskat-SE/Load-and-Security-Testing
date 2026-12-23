# টেস্টিং ওয়াকথ্রু (Step-by-Step) — Web Performance, Load ও Security Testing

**কোর্স:** MITE 434 — Software Quality Assurance and Testing
**টেস্টার:** Jannatul Mishkat Choudhury (ID: 2405207)
**তারিখ:** ৬ ডিসেম্বর ২০২৬
**টেস্ট সাইট:** OWASP Juice Shop v20.5.0 → `http://localhost:3000`

---

## 📌 এই ডকুমেন্ট কী এবং কীভাবে পড়বেন

এই ফাইলটা হলো একটা **হাতে-কলমে গাইড (reproduction guide)**। এখানে ধাপে ধাপে লেখা আছে —

- কোন টুল **কোথায় খুলতে হবে**,
- ভিতরে গিয়ে **কী কী enable / click করতে হবে**,
- প্রতিটা ধাপে **কী output / result বের হয়**,
- আর Lab Manual-এর **কোন requirement (A1, B2, C3, D3 ...) কোথায় পূরণ হলো**।

> ⚠️ **গুরুত্বপূর্ণ নিয়ম (Lab Manual থেকে):** Load test ও Security scan **শুধুমাত্র নিজের কম্পিউটারের** `http://localhost:3000` sample site-এর বিরুদ্ধে চালাবেন। University, company বা public কোনো website-এ অনুমতি ছাড়া চালাবেন না — এতে service down হতে পারে এবং তা **বেআইনি**। Juice Shop deliberately insecure, তাই এটা কখনো network-এ expose করবেন না।

### এই রিপোর্টে দুই রকম পথ দেখানো আছে

প্রতিটা পার্টে দুইভাবে বলা আছে, যাতে যেকোনো একটা দিয়ে কাজ করা যায়:

- **🖱️ GUI পথ (Lab Manual-এর আসল নির্দেশনা):** Chrome DevTools, axe extension, k6 command, ZAP desktop app — যেভাবে ম্যানুয়ালে বলা আছে ঠিক সেভাবে।
- **⚙️ Automated পথ (যেভাবে এই রিপোর্টের data বের করা হয়েছে):** একই টুলের CLI/engine দিয়ে, যাতে result reproducible হয়। Lab-এ দুইটা পথেই **একই engine** চলে, তাই output একই রকম আসে।

---

## 🧰 ধাপ ০ — Setup (ল্যাবের আগে একবার করতে হবে)

Lab Manual Section 2 অনুযায়ী এই জিনিসগুলো দরকার ছিল:

| দরকার | এই মেশিনে যা ছিল | কীভাবে check করলাম |
|---|---|---|
| Node.js 24 | v24.16.0 | terminal-এ `node -v` |
| Google Chrome | 158.0.8127.108 | `Google Chrome --version` |
| k6 | v2.3.0 | `k6 version` |
| Java (ZAP-এর জন্য) | OpenJDK 21 | `java -version` |
| Docker (Juice Shop Option B) | v29.7.2 | `docker -v` |

### ০.১ — Juice Shop চালু করা (Lab Manual 2.1, Option B — Docker)

আমি **Option B (Docker)** নিয়েছি (Option A হলো packaged release + `npm start`)।

🖱️ **যা করতে হবে:**
1. Docker Desktop খুলুন (Applications → Docker)।
2. Terminal-এ এই command দিন:
   ```bash
   docker run --rm -p 127.0.0.1:3000:3000 bkimminich/juice-shop
   ```
3. Browser-এ `http://localhost:3000` খুলুন।

✅ **যা বের হলো (output):**
- প্রথমবার Docker image download হয় (~কয়েক মিনিট)।
- এরপর site চালু → `http://localhost:3000` খুললে Juice Shop-এর home page আসে।
- Check করলাম: `curl http://localhost:3000/rest/admin/application-version` → `{"version":"20.5.0"}`
- Search API কাজ করে: `http://localhost:3000/rest/products/search?q=apple` → Apple Juice সহ product list।

> 💡 **মনে রাখবেন:** Juice Shop restart করলে এর সব data reset হয়ে যায়। Terminal/Docker চালু রেখেই কাজ করবেন।

### ০.২ — Setup check (Lab Manual 2.3 checklist)

- ☑ Juice Shop `http://localhost:3000`-এ খোলে
- ☑ `k6 version` version number দেখায় (v2.3.0)
- ☑ ZAP চালু হয় (এখানে Docker দিয়ে ZAP 2.17.1)
- ☑ axe DevTools (এখানে axe-core engine ব্যবহার করা হয়েছে)

---

# 🟦 Part A — Lighthouse Analysis (Performance, SEO, Best Practices)

**Lab Manual Section 3 অনুযায়ী উদ্দেশ্য:** page কত দ্রুত load হয়, SEO ঠিক আছে কিনা, good practices মানা হচ্ছে কিনা — তা মাপা।

## 🖱️ GUI পথ (Lab Manual-এর আসল নির্দেশনা)

**যা কোথায় খুলতে / enable করতে হবে:**

1. Chrome-এ একটা **Incognito window** খুলুন (`Cmd+Shift+N`) — যাতে extension-গুলো result নষ্ট না করে। এটা ম্যানুয়ালের Step 1।
2. `http://localhost:3000` টাইপ করে enter দিন।
3. **Developer Tools** খুলুন: `F12` অথবা macOS-এ `Cmd+Option+I`।
4. উপরের tab থেকে **Lighthouse** tab select করুন।
5. নিচের option-গুলো enable করুন (এটা ম্যানুয়ালের Step 3):
   - Mode: **Navigation**
   - Device: **Mobile**
   - Categories: **Performance ✓ Accessibility ✓ Best Practices ✓ SEO ✓** (চারটাই টিক দিন)
6. **"Analyze page load"** বাটনে click করুন। চলার সময় কম্পিউটারে ভারী কাজ করবেন না।
7. report শেষ হলে report menu থেকে **Save** করুন।

## ⚙️ Automated পথ (যেভাবে এই রিপোর্টের data বের হয়েছে)

একই Lighthouse engine, কিন্তু CLI দিয়ে — যাতে ঠিক তিনবার mobile + একবার desktop চালানো যায়:

```bash
# Mobile — তিনবার (A1-এর জন্য)
npx lighthouse http://localhost:3000 \
  --only-categories=performance,accessibility,best-practices,seo \
  --output=html --output=json --output-path=./lh-mobile-1.html \
  --chrome-flags="--headless=new --incognito"

# Desktop — একবার (A2-এর জন্য)
npx lighthouse http://localhost:3000 --preset=desktop \
  --only-categories=performance,accessibility,best-practices,seo \
  --output=html --output-path=./lh-desktop-1.html \
  --chrome-flags="--headless=new --incognito"
```

## 📊 যা output বের হলো — Metric বোঝা (Lab Manual-এর metric table)

| Metric | কী মাপে | Good value | এখানে (median mobile) |
|---|---|---|---|
| FCP (First Contentful Paint) | প্রথম content দেখা যায় কখন | ≤ 1.8 s | 0.6 s ✅ |
| LCP (Largest Contentful Paint) | main content আসে কখন | ≤ 2.5 s | 6.5 s ❌ |
| TBT (Total Blocking Time) | page কতক্ষণ busy থাকে | ≤ 200 ms | 240 ms ❌ |
| CLS (Cumulative Layout Shift) | content কতটা নড়ে | ≤ 0.1 | 0.065 ✅ |
| Speed Index | page কত দ্রুত visually ভরে | ≤ 3.4 s | 3.5 s ❌ (সামান্য বেশি) |

## ✅ Lab Manual Requirement → কোথায় পূরণ হলো

**A1 — Mobile mode-এ home page তিনবার audit করে median বের করা:**

| Run | Device | Performance | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|
| 1 | Mobile | 68 | 3.2 s | 6.6 s | 90 ms | 0.063 |
| 2 | Mobile | 80 | 0.6 s | 4.2 s | 240 ms | 0.065 |
| 3 | Mobile | 71 | 0.6 s | 6.5 s | 250 ms | 0.065 |
| **Median** | — | **71** | **0.6 s** | **6.5 s** | **240 ms** | **0.065** |

👉 তিনবার কেন? কারণ score run-to-run পাল্টায় (প্রথম run cold ছিল বলে FCP 3.2 s, পরের গুলো 0.6 s)। তাই **median** নেওয়া হয়।

**A2 — Desktop mode-এ repeat করে পার্থক্য ব্যাখ্যা:**
- Desktop Performance **97** (mobile ছিল 71)। LCP 1.2 s, TBT 0 ms।
- **কারণ:** Lingthouse mobile mode-এ ইচ্ছে করে CPU ~4× slow আর 4G network emulate করে। Juice Shop-এর বড় Angular bundle slow phone-এ দেরিতে load হয়। Desktop-এ throttling হালকা, তাই same code দ্রুত চলে। Code একই — পার্থক্যটা শুধু simulated device/network।

**A3 — report থেকে তিনটা finding (evidence → user effect → fix):**

1. **LCP অনেক slow (6.5 s, audit score 0.09):** evidence — `unused-javascript` ~164 KiB অপ্রয়োজনীয় JS (770 ms savings), `unused-css` ~21 KiB। User effect — ফোনে ৬ সেকেন্ডের বেশি ফাঁকা screen, user চলে যায়। Fix — bundle code-split + lazy-load, unused JS/CSS বাদ, LCP image preload।
2. **Main thread blocked (TBT 240 ms, TTI 6.6 s):** evidence — `total-blocking-time` 240 ms, `max-potential-fid` 170 ms। User effect — load-এর সময় tap/scroll কাজ করে না মনে হয়। Fix — long task ভাঙা, script defer করা।
3. **Image-এ width/height নেই (`unsized-images`):** evidence — ১৬টা product image-এর কোনোটাতেই explicit width/height নেই। User effect — layout shift + বেশি data খরচ। Fix — প্রতিটা image-এ width/height দেওয়া, AVIF/WebP serve করা।

📁 **Output file:** `part-a-lighthouse-performance/lighthouse-mobile-run1.html` (+ run2, run3, desktop)।

---

# 🟩 Part B — Accessibility Testing

**Lab Manual Section 4 অনুযায়ী উদ্দেশ্য:** keyboard, screen reader, বড় text বা কম color vision দিয়ে site ব্যবহার করা যায় কিনা। Standard হলো **WCAG**। Automated tool শুধু কিছু সমস্যা ধরে, বাকিটা হাতে test করতে হয়।

## B-অংশ ১: Automated scan (axe)

### 🖱️ GUI পথ (Lab Manual নির্দেশনা)
1. Home page খুলুন → **Developer Tools** (`F12`) → **axe DevTools** tab-এ যান।
2. **"Scan ALL of my page"** / full page scan চালান (free account চাইতে পারে)।
3. যেকোনো issue-তে click করলে দেখা যায়: severity, কোন element, suggested fix।

### ⚙️ Automated পথ (এখানে যা হয়েছে)
axe DevTools extension-এর ভিতরে যে engine চলে (**axe-core 4.14.1**), সেই একই engine দিয়ে home + login page scan করা হয়েছে real Chrome-এ। তাই output extension-এর মতোই।

### ✅ B1 — Home ও Login page scan, severity অনুযায়ী issue গোনা:

| Page | Critical | Serious | Moderate | Minor | মোট rule |
|---|---|---|---|---|---|
| Home (`/#/`) | 1 | 2 | 1 | 2 | 6 |
| Login (`/#/login`) | 1 | 1 | 1 | 1 | 4 |

প্রধান issue যা বের হলো:
- **critical — `label`:** একটা input-এ কোনো label নেই (search field)।
- **serious — `color-contrast`:** cookie banner-এর লেখা/link-এর contrast 4.5:1-এর নিচে।
- **serious — `label-content-name-mismatch`:** দেখা-যাওয়া লেখা আর accessible name মেলে না (যেমন "Me want it!" লেখা, কিন্তু label "dismiss cookie message")।
- **moderate — `region`:** search-area কোনো landmark-এর ভিতরে নেই।
- **minor — `image-redundant-alt`:** image-এর alt পাশের লেখার সাথে একই।

📁 **Output:** `part-b-accessibility-wcag/axe-home.json`, `part-b-accessibility-wcag/axe-login.json`

## B-অংশ ২: Manual checks (হাতে করা)

এখানে কোনো tool নয় — শুধু keyboard আর browser zoom দিয়ে।

### ✅ B2 — শুধু keyboard দিয়ে: product search → open → dialog close

🖱️ **যা করতে হবে (mouse ছাড়া, শুধু `Tab`, `Shift+Tab`, `Enter`, `Space`, `Esc`):**

| ধাপ | কী চাপবেন | কী হয় (output) |
|---|---|---|
| ১. Welcome banner সরান | `Tab` ৩ বার → "Close Welcome Banner"-এ পৌঁছায় → `Enter` | banner চলে যায় ✅ |
| ২. Search খুঁজুন | `Tab` → "Open search" button → `Enter` | search box খোলে, focus সেখানে চলে যায় ✅ |
| ৩. Search করুন | "apple" টাইপ → `Enter` | ৩টা product দেখায় ✅ |
| ৪. Product খুলুন | product tile-এ `Tab` → `Enter` | product detail dialog খোলে (যেমন "Eggfruit Juice") ✅ |
| ৫. Dialog বন্ধ করুন | `Esc` | dialog বন্ধ, focus আবার product tile-এ ফেরে ✅ |

🔴 **যে barrier (সমস্যা) পাওয়া গেল:**
1. **Welcome banner-এ keyboard trap (বড় সমস্যা):** banner না সরানো পর্যন্ত `Tab` শুধু banner-এর ৪টা button-এর মধ্যে ঘোরে, পেছনের page-এ যায় না। অর্থাৎ keyboard user **বাধ্য** হয়ে Dismiss চাপতে হবে — এটা WCAG 2.1.2 keyboard trap। **এই সমস্যা axe বা Lighthouse ধরে না।**
2. Product tile-এ focus ring খুব হালকা (outline auto 1px), toolbar button-এ 3px — inconsistent।
3. Product dialog-এর `role="dialog"`-এ `aria-label` নেই (axe-ও এটা ধরেছে — `aria-dialog-name`), তাই screen reader বলে না যে dialog খুলেছে।

📁 **Output:** `part-b-accessibility-wcag/b2-keyboard-journey-dialog.png`

### ✅ B3 — টেবিল থেকে আরও দুইটা manual check:

**(ক) Zoom to 200%:**
🖱️ Browser zoom `Cmd` + `+` চেপে 200% করুন।
- **Result: PASS** — কোনো horizontal scrollbar আসেনি, search + ৭টা nav button + ১৬টা product card সব দেখা যায়, কিছুই viewport ছাড়িয়ে যায়নি।
- 📁 `part-b-accessibility-wcag/b3-zoom-200pct.png`

**(খ) Product image alt text:**
- ১৬টা product image-এর সবগুলোতে meaningful `alt` আছে (যেমন `alt="Apple Juice (1000ml)"`) — কোনোটা খালি নয়। ✅
- তবে দুইটা খটকা: axe এগুলোকে `image-redundant-alt` বলে (alt পাশের নামের সাথে একই), আর ১৬টার একটাতেও width/height নেই (Part A-এর `unsized-images`-এর সাথে মিলে যায়)।

### ✅ B4 — axe বনাম Lighthouse, এবং manual-only finding:
- Lighthouse accessibility score: **87 (mobile) / 92 (desktop)** — কম finding দেখায়।
- axe **বেশি** finding দেয় (critical `label`, `region`, `aria-allowed-role` ইত্যাদি) — কারণ এর rule set বড়।
- **যে সমস্যা কোনো tool ধরেনি, হাতে পাওয়া গেছে:** Welcome banner-এর keyboard focus trap (B2)। দুই tool-ই static DOM snapshot scan করে, tab করে দেখে না — তাই interaction সমস্যা শুধু মানুষই ধরতে পারে। এজন্যই 100 score মানে "accessible" নয়।

---

# 🟨 Part C — Load ও Stress Testing (k6)

**Lab Manual Section 5 অনুযায়ী উদ্দেশ্য:** k6 virtual user বানিয়ে বারবার request পাঠায়, দেখা হয় site কত load নিতে পারে।

| Test type | কী প্রশ্নের উত্তর দেয় |
|---|---|
| Smoke | script ঠিকমতো কাজ করে কি? (সবচেয়ে কম load) |
| Load | expected traffic-এ target মেলে কি? |
| Stress | কোথায় গিয়ে performance খারাপ হয়/fail করে? |
| Spike | হঠাৎ surge সামলে recover করতে পারে কি? |

## 🖱️ যা করতে হবে

1. `shop-test.js` file-টা একটা folder-এ রাখুন (Lab Manual-এর script + আমি Spike profile যোগ করেছি C3-এর জন্য)।
2. Terminal খুলে সেই folder-এ যান।
3. নিচের command দিন:

```bash
# C1 — Smoke (default profile)
k6 run shop-test.js

# C2 — Load (live graph + HTML report সহ, macOS/Ubuntu)
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=load-report.html \
  k6 run -e PROFILE=load shop-test.js

# C2 — Stress
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=stress-report.html \
  k6 run -e PROFILE=stress shop-test.js

# C3 — Spike
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=spike-report.html \
  k6 run -e PROFILE=spike shop-test.js
```

4. live graph দেখতে browser-এ `http://localhost:5665` খুলুন (চলার সময়)।

> 💡 কম্পিউটার unresponsive হলে `Ctrl+C` দিয়ে থামিয়ে target কমিয়ে দিন (Lab Manual C2 instruction)।

Script-এ **threshold** সেট করা আছে (এগুলো pass/fail ঠিক করে):
- `http_req_failed < 1%` (request fail ১%-এর কম হতে হবে)
- `http_req_duration p(95) < 500ms` (৯৫% request ৫০০ms-এর কম)
- `checks > 99%`

## 📊 যা output বের হলো

### ✅ C1 — Smoke test:
সব check pass (90/90 = 100%), p(95) = 9.4 ms, fail 0%। **Script ঠিক আছে**, তাই এগিয়ে যাওয়া গেল। (ম্যানুয়াল বলেছিল fail হলে আগে fix করতে — এখানে fail হয়নি।)

### ✅ C2 — টেবিল পূরণ:

| Profile | Peak users | Requests/sec | Average time | p(95) time | Failed | Threshold pass? |
|---|---|---|---|---|---|---|
| Smoke | 1 | 1.97 | 5.9 ms | 9.4 ms | 0.00% | ✅ pass |
| Load | 20 | 31.2 | 3.2 ms | 8.1 ms | 0.00% | ✅ pass |
| Stress | 200 | 137.6 | 139.8 ms | **863.5 ms** | 0.00% | ❌ p(95) fail (862 > 500) |
| Spike | 150 | 82.1 | 176.8 ms | 510.1 ms | 0.00% | ❌ p(95) সামান্য fail |

👉 **বোঝা:** 20 user-এ site দারুণ (p95 8ms)। 200 user-এ কোনো request fail হয়নি (0%), কিন্তু **slow** হয়ে গেছে — p(95) 863 ms, budget 500 ms ছাড়িয়ে গেছে। অর্থাৎ এখানে failure মানে crash নয়, latency বেড়ে যাওয়া।

### ✅ C3 — Spike profile যোগ করা এবং recovery:
আমি script-এ spike profile যোগ করেছি: 5 user → **10 সেকেন্ডে 150 user** → hold → আবার 5-এ নামা → recovery window।

| Phase | Average | p(95) | Max |
|---|---|---|---|
| Baseline (5 user) | 4.8 ms | 7.5 ms | 12 ms |
| Peak (150 user) | 238 ms | 520 ms | 594 ms |
| **Recovery (আবার 5 user)** | **4.8 ms** | **10.4 ms** | **14 ms** |

👉 **Response time recover করে? হ্যাঁ — সাথে সাথে পুরোপুরি।** Surge শেষ হওয়ার ৫ সেকেন্ডের মধ্যেই time আবার baseline-এ (~5 ms) নেমে আসে। কোনো backlog বা error থাকে না — Juice Shop spike ভালোভাবে সামলায়।

### ✅ C4 — এক কম্পিউটারে দুটোই চলার সীমাবদ্ধতা:
k6 (load generator) আর Juice Shop (test target) **একই MacBook-এ** চলেছে, একই CPU/RAM/loopback share করে। তাই: (১) 200 user-এ কিছু "slowness" আসলে দুই process-এর মধ্যে CPU-র কাড়াকাড়ি, server-এর আসল limit নয়; (২) loopback network-এ latency ~0, তাই এই time বাস্তব internet user-এর চেয়ে অনেক ভালো; (৩) এক laptop distributed rig-এর মতো connection বানাতে পারে না। তাই এই সংখ্যা profile-গুলোর মধ্যে **তুলনার** জন্য ভালো, কিন্তু production capacity-র absolute মান নয়।

📁 **Output:** `part-c-load-stress-k6/shop-test.js`, `part-c-load-stress-k6/load-report.html`, `stress-report.html`, `spike-report.html`

---

# 🟥 Part D — Security / Vulnerability Testing (ZAP)

**Lab Manual Section 6 অনুযায়ী উদ্দেশ্য:** ZAP browser আর site-এর মাঝখানে বসে traffic পরীক্ষা করে।
- **Spider:** page/request খুঁজে বের করে। AJAX Spider browser চালায়, Juice Shop-এর মতো JavaScript app-এর জন্য ভালো।
- **Passive scan:** traffic না বদলে দেখে।
- **Active scan:** attack request পাঠায় — শুধু local sample site-এ চালাতে হবে।

## D-অংশ ১: Passive testing (manual exploration)

### 🖱️ GUI পথ (Lab Manual নির্দেশনা)
1. **ZAP চালু করুন।** session persist করতে চাইলে **"No, do not persist"** বেছে নিন।
2. **Quick Start** tab → **Manual Explore** → `http://localhost:3000` লিখে **Launch Browser** দিন।
3. সেই browser-এ: test account **register**, **login**, **search**, একটা product **basket-এ add** করুন।
4. ZAP-এ ফিরে **Alerts** tab খুলুন।

### ⚙️ Automated পথ (এখানে যা হয়েছে)
ZAP-কে proxy হিসেবে চালিয়ে একটা browser সেই proxy দিয়ে drive করা হয়েছে — যা register → login → search → product open → basket add করেছে (Lab-এর manual explore ঠিক যা বলে)। সব traffic ZAP-এর মধ্য দিয়ে গেছে, তাই passive scanner সব দেখেছে।

### ✅ D1 — Passive alert, risk level অনুযায়ী:

| Risk | Alert instance | ধরন |
|---|---|---|
| High | 0 | — |
| Medium | 46 | 5 ধরনের |
| Low | 9 | 4 ধরনের |
| Informational | 6 | 3 ধরনের |

Medium alert: Cross-Domain Misconfiguration (CORS), Session ID in URL Rewrite, CSP Header Not Set, Missing Anti-clickjacking Header, Application Error Disclosure।

📁 **Output:** `part-d-security-zap/zap-passive-report.html`, `part-d-security-zap/passive-alerts.json`

## D-অংশ ২: Limited active scan

### 🖱️ GUI পথ (Lab Manual নির্দেশনা)
1. Sites tree-তে `http://localhost:3000`-এ **right-click → Include in Context** (default context-এ যোগ)।
2. উপরের toolbar-এ mode **Protected** করুন — যাতে ZAP শুধু ঐ context-এই attack করে।
3. site-এ right-click → **AJAX Spider** চালান।
4. **Options → Active Scan**-এ maximum scan duration **5 minutes** সেট করুন।
5. site-এ right-click → **Attack → Active Scan**।
6. **Report → Generate Report** → HTML report save করুন।

### ⚙️ Automated পথ (এখানে যা হয়েছে)
একই ধাপ ZAP API দিয়ে: context বানানো → Protected mode → AJAX Spider → 5-min cap সহ Active Scan → HTML report।

> ⚠️ **একটা বাস্তব সমস্যা (reproducibility note):** active scan-এর DOM-XSS rule (ID 40026) একটা browser চালাতে চায় যা headless ZAP container-এ নেই — এতে প্রথমবার scan আটকে যায়। ঐ একটা rule disable করে আবার চালালে scan ~65 সেকেন্ডে শেষ হয়। বাকি সব rule স্বাভাবিকভাবে চলেছে।

### ✅ D2 — Active scan-এর পর কোন alert নতুন:
Active scan-এর পর **১৪ ধরনের** alert (আগে ছিল ১২)। শুধু attack request পাঠানোর ফলে যে **২টা নতুন** এলো:

| নতুন alert | Risk |
|---|---|
| **SQL Injection** (`/rest/user/login`, email param) | **High** |
| **User Agent Fuzzer** | Informational |

বাকিগুলো (CORS, session-ID, CSP ইত্যাদি) passive-এই দেখা গিয়েছিল; active scan শুধু সেগুলোর instance সংখ্যা বাড়িয়েছে।

### ✅ D3 — তিন ধরনের alert, request/response দেখে যাচাই:

| Alert | Risk | Confidence | request/response-এ evidence | Real নাকি False positive | Suggested fix |
|---|---|---|---|---|---|
| **SQL Injection** | High | Low | POST `/rest/user/login`, email = `'` → `HTTP 500`। নিজে যাচাই: email-এ `'` দিলে **500**, স্বাভাবিক ভুল login দিলে **401** — মানে quote সরাসরি SQL query-তে যাচ্ছে। | **Real** (500-vs-401 পার্থক্যই প্রমাণ; Juice Shop-এর পরিচিত login-bypass point) | parameterised query / ORM ব্যবহার, string দিয়ে SQL বানানো বন্ধ, server-side input validation |
| **Session ID in URL Rewrite** | Medium | High | GET `/socket.io/?...&sid=F_z_um07...` — URL-এ session id (sid) আছে | **Real, কিন্তু কম impact** — এটা Socket.IO handshake id, auth token নয় (JWT localStorage-এ); তবু URL-এ id log/referer-এ leak হতে পারে | session id cookie-তে রাখা (HttpOnly, Secure, SameSite), URL-এ নয় |
| **CSP Header Not Set** | Medium | High | GET `/` response-এ `Content-Security-Policy` header নেই | **Real** (header সত্যিই অনুপস্থিত) | restrictive CSP header পাঠানো (যেমন `default-src 'self'`) — XSS-এর বিরুদ্ধে |

### ✅ D4 — OWASP Top Ten mapping এবং scan যা miss করে:

| Alert | OWASP Top Ten 2021 |
|---|---|
| SQL Injection | **A03: Injection** |
| Session ID in URL Rewrite | **A07: Identification & Authentication Failures** |
| CSP Header Not Set | **A05: Security Misconfiguration** |

👉 **যে ধরনের flaw automated scan সাধারণত miss করে: Broken Access Control / business-logic (A01)।** Scanner দেখে একটা request-এ সন্দেহজনক response আসে কিনা, কিন্তু "কে কী করার অনুমতি পাওয়া উচিত" বোঝে না। তাই user A, user B-এর basket দেখতে পারছে কিনা, সাধারণ user admin function-এ ঢুকতে পারছে কিনা — এসব logic flaw মানুষকেই ধরতে হয়।

📁 **Output:** `part-d-security-zap/zap-active-report.html`, `part-d-security-zap/active-scan-alerts.json`

---

# 📦 Submission (Lab Manual Section 7)

একটা zip-এ যা জমা দেওয়া হলো:
- ☑ completed table + answer সহ রিপোর্ট → `REPORT.md`
- ☑ একটা Lighthouse report → `part-a-lighthouse-performance/` (+ আরও কয়েকটা)
- ☑ axe result-এর screenshot/JSON → `part-b-accessibility-wcag/`
- ☑ `shop-test.js` + load test HTML report → `part-c-load-stress-k6/`
- ☑ ZAP HTML report → `part-d-security-zap/`
- ☑ computer model, OS, RAM, Juice Shop option → `SYSTEM-INFO.txt`

**Zip:** `Jannatul-Mishkat-Choudhury-Lab-Submission.zip`

---

# ❓ Final Questions (Lab Manual-এর শেষ প্রশ্ন)

**১. সবচেয়ে গুরুতর ৩টা সমস্যা (ক্রম সহ):**
1. **SQL Injection (Part D, High)** — একমাত্র finding যা সরাসরি server data compromise করে (auth bypass + database leak)। তাই সবার উপরে।
2. **Welcome banner-এ keyboard focus trap (Part B)** — সব keyboard/screen-reader user-কে site থেকে পুরো আটকে দেয়, কোনো tool ধরেনি। মানুষকে access থেকে বঞ্চিত করে বলে দ্বিতীয়।
3. **Mobile slow load / LCP 6.5 s (Part A), stress-এ p95 ~0.86 s (Part C)** — গুরুত্বপূর্ণ, কিন্তু breach বা access-barrier নয়, শুধু performance — তাই তৃতীয়।

**২. Lighthouse accessibility-তে 100 পেলে কি accessible বলা যায়? না।** Lighthouse/axe শুধু static DOM-এর automated check করে, যা WCAG-এর অল্প কিছু criteria ধরে। focus order, keyboard দিয়ে widget আসলে চলে কিনা, alt meaningful কিনা, video-তে caption আছে কিনা — এসব বোঝে না। এই lab-ই প্রমাণ: perfect score হলেও Welcome banner-এর keyboard trap থেকেই যেত।

**৩. Average-এর চেয়ে p(95) কেন বেশি কাজের?** Average fast request-এর দিকে টেনে ধরে, tail লুকায়। Stress run-এ average ছিল 140 ms কিন্তু p(95) 863 ms — অর্থাৎ ২০টার মধ্যে ১টা request ছিল ৬ গুণ slow। User average নয়, slow tail টের পায়; SLA-ও tail-এর বিরুদ্ধে লেখা হয়। p(95) বলে "দুর্ভাগা ৫%-এর জন্য কতটা খারাপ?" — যেটাই আসল প্রশ্ন।

**৪. কোন check প্রতিবার code change-এ, কোনটা কম ঘন ঘন?**
- **প্রতিবার (দ্রুত, CI-তে):** Lighthouse (budget সহ), axe automated scan, k6 **smoke** test — দ্রুত ও repeatable, regression সাথে সাথে ধরে।
- **কম ঘন ঘন (slow/মানুষ লাগে):** k6 **load/stress/spike** (release-এর আগে বা schedule-এ, resource-heavy ও environment-sensitive), ZAP **active scan** (আলাদা environment-এ, কারণ attack traffic পাঠায়), এবং সব **manual** accessibility ও security-logic test (প্রতি feature/release-এ, কারণ মানুষের judgement লাগে)।
