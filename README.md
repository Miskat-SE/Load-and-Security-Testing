# 🧪 Web Performance, Load & Security Testing Lab

**A complete, hands-on QA audit of OWASP Juice Shop covering performance, accessibility, load/stress behaviour, and security vulnerabilities — fully executed, documented, and reproducible.**

[![Lighthouse](https://img.shields.io/badge/Lighthouse-13.7.0-F44B21?logo=lighthouse&logoColor=white)](deliverables/lighthouse)
[![axe-core](https://img.shields.io/badge/axe--core-4.14.1-663399?logo=accessibility&logoColor=white)](deliverables/accessibility)
[![k6](https://img.shields.io/badge/k6-v2.3.0-7D64FF?logo=k6&logoColor=white)](deliverables/load-test)
[![OWASP ZAP](https://img.shields.io/badge/OWASP%20ZAP-2.17.1-FF6A00?logo=owasp&logoColor=white)](deliverables/zap)
[![Target](https://img.shields.io/badge/Target-OWASP%20Juice%20Shop%20v20.5.0-orange)](https://owasp-juice.shop/)
[![Status](https://img.shields.io/badge/Status-Completed-success)](#-summary-of-findings)

---

## 👩‍🎓 Tester Information

| | |
|---|---|
| **Name** | Jannatul Miskat Chowdhury |
| **Student ID** | 2405207 |
| **University** | University of Dhaka |
| **Program** | Masters in Information Technology |
| **Course** | MITE 434 — Software Quality Assurance and Testing |

---

## 📖 Overview

A web application can pass every functional test and still be **slow, inaccessible, or insecure**. This lab examines one sample application — [OWASP Juice Shop](https://owasp-juice.shop/) — from **four independent quality angles**, using the same industry-standard tools a real QA/security engineer would reach for:

| Part | Quality Aspect | Tool |
|:---:|---|---|
| **A** | Performance, SEO & Best Practices | **Lighthouse** (Chrome DevTools engine) |
| **B** | Accessibility (WCAG) | **axe-core** + manual keyboard/zoom testing |
| **C** | Load & Stress Behaviour | **Grafana k6** |
| **D** | Security Vulnerabilities | **OWASP ZAP** |

Every test was run against a **local, isolated Docker instance** of Juice Shop (`http://localhost:3000`) — never against a public or third-party target — in line with responsible testing practice.

---

## 🗂️ Project Structure

```
Load-and-Security-Testing/
│
├── README.md                                    ← You are here
├── Lab Manual Web Performance- Load and          ← Original assignment brief
│   Security Testing.pdf
├── Testing-Walkthrough-MITE434.pdf                ← Printable walkthrough (PDF export)
├── Testing-Walkthrough-MITE434-Report.pdf         ← Printable final report (PDF export)
├── Jannatul-Miskat-Chowdhury-Lab-Submission.zip   ← Full submission bundle (all evidence, zipped)
│
└── deliverables/
    │
    ├── REPORT.md                       ← 📋 Full lab report: tables, scores, analysis,
    │                                       3 ranked findings, and all 4 final questions answered
    │
    ├── TESTING-WALKTHROUGH-BN.md       ← 🇧🇩 Bangla-English step-by-step reproduction guide
    │                                       (GUI path + automated path, per Lab Manual section)
    │
    ├── SYSTEM-INFO.txt                 ← Test machine specs & tool versions
    │
    ├── lighthouse/                     ← 🟦 PART A — Performance / SEO / Best Practices
    │   ├── lighthouse-mobile-run1.html
    │   ├── lighthouse-mobile-run2.html
    │   ├── lighthouse-mobile-run3.html
    │   └── lighthouse-desktop.html
    │
    ├── accessibility/                  ← 🟩 PART B — Accessibility (WCAG)
    │   ├── axe-home.json
    │   ├── axe-login.json
    │   ├── b2-keyboard-journey-dialog.png
    │   ├── b3-zoom-200pct.png
    │   └── exploration-basket.png
    │
    ├── load-test/                      ← 🟨 PART C — Load / Stress / Spike Testing
    │   ├── shop-test.js                 (k6 script — smoke/load/stress/spike profiles)
    │   ├── load-report.html
    │   ├── stress-report.html
    │   └── spike-report.html
    │
    └── zap/                            ← 🟥 PART D — Security Vulnerability Scan
        ├── zap-passive-report.html
        ├── zap-active-report.html
        ├── passive-alerts.json
        └── active-scan-alerts.json
```

---

## 🔬 What Was Actually Done

### 🟦 Part A — Lighthouse Performance Audit
- Audited the Juice Shop home page **3× in Mobile mode + 1× in Desktop mode** (Navigation mode; Performance, Accessibility, Best Practices, SEO).
- Computed **median mobile scores** across runs to smooth out run-to-run variance.
- **Result:** Mobile Performance score **71/100** (desktop **97/100**) — LCP of 6.5s driven by ~164 KB of unused JavaScript; TBT breaches its 200ms budget.
- Identified 3 concrete findings with evidence → user impact → fix (unsized images, render-blocking JS, slow LCP).

### 🟩 Part B — Accessibility Testing (WCAG)
- Ran an automated **axe-core** scan on the Home and Login pages.
- Performed **manual keyboard-only navigation** (Tab/Shift+Tab/Enter/Esc) through the full shopping journey: dismiss banner → search → open product → close dialog.
- Tested **200% browser zoom** and product image alt-text coverage.
- **Key discovery:** a real **keyboard focus trap** in the Welcome banner — found only by manual testing, missed by both axe and Lighthouse, proving that a perfect automated score ≠ an accessible site.

### 🟨 Part C — Load & Stress Testing (k6)
- Built `shop-test.js` with **smoke, load, stress,** and a custom **spike profile** (5→150 virtual users in 10s).
- **Result:** Site handles 20 concurrent users flawlessly (p95 = 8ms). At 200 users, p95 latency climbs to **863ms** (threshold breach) — but **0% failed requests**, meaning the app degrades gracefully rather than crashing.
- Confirmed the system **fully recovers within 5 seconds** after a sudden traffic spike subsides.

### 🟥 Part D — Security Vulnerability Scan (OWASP ZAP)
- Drove a real browser through the ZAP proxy to **register, log in, search, and add items to the basket**, capturing passive alerts.
- Ran the **AJAX Spider** + a time-capped **Active Scan** (Protected mode, 5-minute limit) against the local instance only.
- **Critical finding:** confirmed a real **SQL Injection** vulnerability on the login endpoint (`/rest/user/login`) — verified manually via a 500 vs. 401 response differential, not just taken on the scanner's word.
- Mapped 3 verified alerts to **OWASP Top 10 2021** categories (A03 Injection, A05 Security Misconfiguration, A07 Auth Failures).

---

## 🏆 Summary of Findings (Ranked by Severity)

| Rank | Finding | Part | Severity | Why |
|:---:|---|:---:|:---:|---|
| 🥇 1 | SQL Injection on login endpoint | D | 🔴 High | Confirmed real exploit — can compromise auth & data |
| 🥈 2 | Keyboard focus trap (Welcome banner) | B | 🟠 High | Blocks all keyboard/screen-reader users entirely |
| 🥉 3 | Slow mobile LCP (6.5s) + stress-test latency (863ms p95) | A / C | 🟡 Medium | Degrades UX and conversion, doesn't breach security or access |

> Full evidence, tables, and the verification steps behind every finding are documented in [`deliverables/REPORT.md`](deliverables/REPORT.md).

---

## 🧰 Tools & Versions Used

| Tool | Version | Purpose |
|---|---|---|
| Google Chrome | 158.0.8127.108 | Browser engine for Lighthouse & manual testing |
| Lighthouse | 13.7.0 | Performance / SEO / Best Practices audit |
| axe-core | 4.14.1 | Automated WCAG accessibility scanning |
| Grafana k6 | v2.3.0 | Load, stress, and spike testing |
| OWASP ZAP | 2.17.1 | Passive & active security vulnerability scanning |
| OWASP Juice Shop | v20.5.0 | Target application (Docker: `bkimminich/juice-shop`) |
| Node.js | v24.16.0 | Runtime for Lighthouse CLI & Puppeteer scripts |

Full machine specs: [`deliverables/SYSTEM-INFO.txt`](deliverables/SYSTEM-INFO.txt)

---

## ▶️ How to Reproduce

```bash
# 1. Start the target application (isolated, local only)
docker run --rm -p 127.0.0.1:3000:3000 bkimminich/juice-shop

# 2. Part A — Lighthouse (mobile, 3 runs recommended)
npx lighthouse http://localhost:3000 \
  --only-categories=performance,accessibility,best-practices,seo \
  --chrome-flags="--headless=new --incognito"

# 3. Part C — k6 load testing
k6 run deliverables/load-test/shop-test.js                     # smoke
k6 run -e PROFILE=load   deliverables/load-test/shop-test.js   # load
k6 run -e PROFILE=stress deliverables/load-test/shop-test.js   # stress
k6 run -e PROFILE=spike  deliverables/load-test/shop-test.js   # spike

# 4. Part D — OWASP ZAP (daemon mode example)
docker run -p 8090:8080 zaproxy/zap-stable zap.sh -daemon -host 0.0.0.0 -port 8080
```

> 📘 For the complete, screenshot-level, click-by-click reproduction guide (GUI path **and** CLI/automated path, mapped directly to every Lab Manual requirement), see **[`deliverables/TESTING-WALKTHROUGH-BN.md`](deliverables/TESTING-WALKTHROUGH-BN.md)**.

---

## ⚠️ Responsible Testing Notice

All load tests and security scans in this repository were run **exclusively against a local, sandboxed Docker instance** of the deliberately-vulnerable OWASP Juice Shop training application. **No test was ever run against a public, university, or third-party system.** Running active security scans or load tests against systems you do not own or have explicit written permission to test is unethical and, in many jurisdictions, illegal.

---

## 📄 License & Attribution

This repository documents coursework for **MITE 434: Software Quality Assurance and Testing**, University of Dhaka. The target application, [OWASP Juice Shop](https://owasp-juice.shop/), is an open-source project by the OWASP Foundation, licensed under MIT and intentionally built with vulnerabilities for security-training purposes.
