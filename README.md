# 🧪 Web Performance, Load & Security Testing Lab

**A complete, hands-on QA audit of OWASP Juice Shop covering performance, accessibility, load/stress behaviour, and security vulnerabilities — fully executed, documented, and reproducible.**

[![Lighthouse](https://img.shields.io/badge/Lighthouse-13.7.0-F44B21?logo=lighthouse&logoColor=white)](deliverables/part-a-lighthouse-performance)
[![axe-core](https://img.shields.io/badge/axe--core-4.14.1-663399?logo=accessibility&logoColor=white)](deliverables/part-b-accessibility-wcag)
[![k6](https://img.shields.io/badge/k6-v2.3.0-7D64FF?logo=k6&logoColor=white)](deliverables/part-c-load-stress-k6)
[![OWASP ZAP](https://img.shields.io/badge/OWASP%20ZAP-2.17.1-FF6A00?logo=owasp&logoColor=white)](deliverables/part-d-security-zap)
[![Target](https://img.shields.io/badge/Target-OWASP%20Juice%20Shop%20v20.5.0-orange)](https://owasp-juice.shop/)
[![Status](https://img.shields.io/badge/Status-Completed-success)](#-summary-of-findings)

---

## 👩‍🎓 Tester Information

| | |
|---|---|
| **Name** | Jannatul Mishkat Choudhury |
| **Student ID** | 2405207 |
| **University** | University of Dhaka |
| **Program** | Masters in Information Technology |
| **Course** | MITE 434 — Software Quality Assurance and Testing |

---

## 📖 Overview

A web application can pass every functional test and still be **slow, inaccessible, or insecure**. Per the assignment brief (**[`Lab Manual Web Performance- Load and Security Testing.pdf`](<Lab Manual Web Performance- Load and Security Testing.pdf>)**, Section 1 — *Objectives*), this lab examines one sample application — [OWASP Juice Shop](https://owasp-juice.shop/) — from **four independent quality angles**, using the same industry-standard tools a real QA/security engineer would reach for:

| Part | Lab Manual Section | Quality Aspect | Tool |
|:---:|:---:|---|---|
| **A** | §3 | Performance, SEO & Best Practices | **Lighthouse** (Chrome DevTools engine) |
| **B** | §4 | Accessibility (WCAG) | **axe-core** + manual keyboard/zoom testing |
| **C** | §5 | Load & Stress Behaviour | **Grafana k6** |
| **D** | §6 | Security Vulnerabilities | **OWASP ZAP** |

Every test was run against a **local, isolated Docker instance** of Juice Shop (`http://localhost:3000`) — never against a public or third-party target — in line with the Lab Manual's rules (§1, *Rules*).

---

## 🗂️ Project Structure

The repository mirrors the Lab Manual's own Part A → D breakdown, so every deliverable maps directly back to the section that required it.

```text
Load-and-Security-Testing/
│
├── README.md                                        ← Project overview (this file)
├── TEST_NOTES.md                                    ← A-to-Z command-by-command testing guide
├── Lab Manual Web Performance- Load and              ← Original assignment brief (source of truth)
│   Security Testing.pdf
├── Testing-Walkthrough-MITE434.pdf                   ← Walkthrough, exported to PDF for submission
├── Testing-Walkthrough-MITE434-Report.pdf            ← Final report, exported to PDF for submission
├── Jannatul-Mishkat-Choudhury-Lab-Submission.zip      ← Complete, zipped submission bundle
│
└── deliverables/
    │
    ├── REPORT.md                                     ← 📋 Full lab report — scores, tables, 3 ranked
    │                                                     findings, and all 4 final questions answered
    │
    ├── TESTING-WALKTHROUGH-BN.md                     ← 🇧🇩 Bangla-English reproduction guide — GUI
    │                                                     path + automated path, per Lab Manual §
    │
    ├── SYSTEM-INFO.txt                               ← Test machine specs & exact tool versions
    │
    ├── part-a-lighthouse-performance/                ← 🟦 PART A · Lab Manual §3
    │   ├── lighthouse-mobile-run1.html                   Performance / SEO / Best Practices audit
    │   ├── lighthouse-mobile-run2.html
    │   ├── lighthouse-mobile-run3.html
    │   └── lighthouse-desktop.html
    │
    ├── part-b-accessibility-wcag/                    ← 🟩 PART B · Lab Manual §4
    │   ├── axe-home.json                                 Automated (axe-core) + manual WCAG checks
    │   ├── axe-login.json
    │   ├── b2-keyboard-journey-dialog.png
    │   ├── b3-zoom-200pct.png
    │   └── exploration-basket.png
    │
    ├── part-c-load-stress-k6/                        ← 🟨 PART C · Lab Manual §5
    │   ├── shop-test.js                                  k6 script: smoke / load / stress / spike
    │   ├── load-report.html
    │   ├── stress-report.html
    │   └── spike-report.html
    │
    └── part-d-security-zap/                          ← 🟥 PART D · Lab Manual §6
        ├── zap-passive-report.html                       Passive + active OWASP ZAP scan
        ├── zap-active-report.html
        ├── passive-alerts.json
        └── active-scan-alerts.json
```

---

## 🔬 What Was Actually Done

### 🟦 Part A — Lighthouse Performance Audit *(Lab Manual §3)*
- Audited the Juice Shop home page **3× in Mobile mode + 1× in Desktop mode** (Navigation mode; Performance, Accessibility, Best Practices, SEO categories — exactly as required by §3, *Run an audit*).
- Computed **median mobile scores** across runs to smooth out run-to-run variance (task **A1**).
- **Result:** Mobile Performance score **71/100** (Desktop **97/100**) — LCP of 6.5s driven by ~164 KB of unused JavaScript; TBT breaches its 200ms budget (task **A2**).
- Identified 3 concrete findings with evidence → user impact → fix, per task **A3** (unsized images, render-blocking JS, slow LCP).

### 🟩 Part B — Accessibility Testing (WCAG) *(Lab Manual §4)*
- Ran an automated **axe-core** scan on the Home and Login pages (task **B1**).
- Performed **manual keyboard-only navigation** (Tab/Shift+Tab/Enter/Esc) through the full shopping journey — dismiss banner → search → open product → close dialog (task **B2**).
- Tested **200% browser zoom** and product image alt-text coverage (task **B3**).
- Compared axe vs. Lighthouse results (task **B4**) — **key discovery:** a real **keyboard focus trap** in the Welcome banner, found only by manual testing and missed by both automated tools, proving a perfect automated score ≠ an accessible site.

### 🟨 Part C — Load & Stress Testing (k6) *(Lab Manual §5)*
- Ran the smoke test and fixed any failing checks before continuing (task **C1**).
- Built `shop-test.js` with **smoke, load,** and **stress** profiles per the manual's script, completing the results table (task **C2**).
- Added a custom **spike profile** — 5 → 150 virtual users within 10 seconds, then back down (task **C3**).
- **Result:** the site handles 20 concurrent users flawlessly (p95 = 8ms). At 200 users, p95 latency climbs to **863ms** (threshold breach) — but **0% failed requests**, meaning the app degrades gracefully rather than crashing. Confirmed the system **fully recovers within 5 seconds** after the spike subsides.
- Explained why running k6 and Juice Shop on the same machine limits the conclusions (task **C4**).

### 🟥 Part D — Security Vulnerability Scan (OWASP ZAP) *(Lab Manual §6)*
- Drove a real browser through the ZAP proxy to **register, log in, search, and add items to the basket**, capturing passive alerts by risk level (task **D1**).
- Added the site to a context, switched to **Protected mode**, ran the **AJAX Spider**, then a time-capped (5-minute) **Active Scan**, and recorded which alerts were newly raised (task **D2**).
- Selected three alerts of different types and verified each by inspecting the raw request/response (task **D3**) — **critical finding:** confirmed a real **SQL Injection** vulnerability on the login endpoint (`/rest/user/login`), verified manually via a 500-vs-401 response differential, not taken on the scanner's word alone.
- Mapped the three verified alerts to **OWASP Top 10 (2021)** categories and named a class of flaw automated scanning typically misses (task **D4**).

---

## 🏆 Summary of Findings (Ranked by Severity)

| Rank | Finding | Part | Severity | Why |
|:---:|---|:---:|:---:|---|
| 🥇 1 | SQL Injection on login endpoint | D | 🔴 High | Confirmed real exploit — can compromise auth & data |
| 🥈 2 | Keyboard focus trap (Welcome banner) | B | 🟠 High | Blocks all keyboard/screen-reader users entirely |
| 🥉 3 | Slow mobile LCP (6.5s) + stress-test latency (863ms p95) | A / C | 🟡 Medium | Degrades UX and conversion, doesn't breach security or access |

> Full evidence, tables, and the verification steps behind every finding — plus answers to the Lab Manual's four **Final Questions** — are documented in [`deliverables/REPORT.md`](deliverables/REPORT.md).

---

## 🧰 Tools & Versions Used

| Tool | Version | Purpose |
|---|---|---|
| Google Chrome | 158.0.8127.108 | Browser engine for Lighthouse & manual testing |
| Lighthouse | 13.7.0 | Performance / SEO / Best Practices audit |
| axe-core | 4.14.1 | Automated WCAG accessibility scanning |
| Grafana k6 | v2.3.0 | Load, stress, and spike testing |
| OWASP ZAP | 2.17.1 | Passive & active security vulnerability scanning |
| OWASP Juice Shop | v20.5.0 | Target application (Docker: `bkimminich/juice-shop`, Option B per Lab Manual §2.1) |
| Node.js | v24.16.0 | Runtime for Lighthouse CLI & Puppeteer scripts |

Full machine specs: [`deliverables/SYSTEM-INFO.txt`](deliverables/SYSTEM-INFO.txt)

---

## ▶️ How to Reproduce

```bash
# 1. Start the target application (isolated, local only — Lab Manual §2.1, Option B)
docker run --rm -p 127.0.0.1:3000:3000 bkimminich/juice-shop

# 2. Part A — Lighthouse (mobile, 3 runs recommended — §3)
npx lighthouse http://localhost:3000 \
  --only-categories=performance,accessibility,best-practices,seo \
  --chrome-flags="--headless=new --incognito"

# 3. Part C — k6 load testing (§5)
k6 run deliverables/part-c-load-stress-k6/shop-test.js                     # smoke
k6 run -e PROFILE=load   deliverables/part-c-load-stress-k6/shop-test.js   # load
k6 run -e PROFILE=stress deliverables/part-c-load-stress-k6/shop-test.js   # stress
k6 run -e PROFILE=spike  deliverables/part-c-load-stress-k6/shop-test.js   # spike

# 4. Part D — OWASP ZAP (daemon mode example — §6)
docker run -p 8090:8080 zaproxy/zap-stable zap.sh -daemon -host 0.0.0.0 -port 8080
```

> 📘 For the complete, click-by-click reproduction guide — GUI path **and** CLI/automated path, mapped directly to every Lab Manual requirement — see **[`deliverables/TESTING-WALKTHROUGH-BN.md`](deliverables/TESTING-WALKTHROUGH-BN.md)**.

---

## ⚠️ Responsible Testing Notice

All load tests and security scans in this repository were run **exclusively against a local, sandboxed Docker instance** of the deliberately-vulnerable OWASP Juice Shop training application, per the Lab Manual's explicit *Rules* (§1). **No test was ever run against a public, university, or third-party system.** Running active security scans or load tests against systems you do not own or have explicit written permission to test is unethical and, in many jurisdictions, illegal.

---

## 📄 License & Attribution

This repository documents coursework for **MITE 434: Software Quality Assurance and Testing**, University of Dhaka. The target application, [OWASP Juice Shop](https://owasp-juice.shop/), is an open-source project by the OWASP Foundation, licensed under MIT and intentionally built with vulnerabilities for security-training purposes.
