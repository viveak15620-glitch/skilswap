# SkillSwap — Peer-to-Peer Skill Exchange & Time-Credit Platform

**Tagline:** Teach One Hour. Learn One Hour.  
**Competition Roll Number:** `2601070086`

---

## 1. Project Overview
SkillSwap is a peer-to-peer skill exchange web application where students teach skills they already know and learn skills they want to acquire using **time credits** instead of money. Every member starts with **10 credits**, spends credits when booking peer-led sessions, and earns credits only after completing sessions they mentor.

## 2. Technologies Used
- **HTML5** — Semantic single-page dashboard structure
- **CSS3** — Custom design tokens, Grid/Flexbox layouts, animations, and responsive breakpoints (`prefers-reduced-motion` compliant)
- **Vanilla JavaScript (ES6+)** — Modular architecture with zero external framework or API dependencies
- **Browser LocalStorage** — Persistent centralized state management with graceful fallback
- **Inline SVG Icons** — Crisp, resolution-independent iconography

## 3. Features Implemented
- **Animated Intro / Loading Screen**: Choreography with logo reveal, progress indicator, LocalStorage initialization, and competition roll number `2601070086`.
- **Demo Member Switcher**: Instant switching between 4 demo members (`Harsh`, `Aarav`, `Priya`, `Rohan`) with shared, persistent state.
- **Module 1 — Skill Marketplace**: 14 sample skill offers across 8 categories, live search by skill/mentor, category & difficulty filters, sorting by rating/credits/slots, `Fully Booked` and `Your Offer` states, and an interactive 7-day slot booking modal.
- **Module 2 — Credit Wallet & Ledger**: Live balance derived strictly from `10 + sum(ledger entries)`, total earned/spent metrics, and filterable immutable transaction history (`Booking deduction`, `Cancellation refund`, `Teaching earnings`).
- **Module 3 — Session Booking & Validation**: Enforces all 5 rules in JavaScript—insufficient credits, past/already-booked slots, 3-active-booking limit, overlapping session detection, and own-offer blocking.
- **Module 4 — My Sessions**: `Upcoming`, `Completed`, and `Cancelled` tabs; cancellation with exact refund calculation (`≥ 2h`: 100% refund; `< 2h`: 50% rounded down) and slot release; one-time 1–5 star session rating that updates offer averages immediately.
- **Module 5 — Mentor Desk**: Create validated skill offers with multiple future time slots, view bookings sorted by start time, and mark sessions `Completed` only after their scheduled start time to credit the mentor's wallet.

## 4. How to Run Locally
1. Clone or download the `SKILLSWAP` folder.
2. Open `SKILLSWAP/index.html` directly in any modern browser, **or** serve it with a local static server:
   ```bash
   cd SKILLSWAP
   python3 -m http.server 8080
   ```
   Then visit `http://localhost:8080`.

## 5. Deployment
SkillSwap is a zero-build static web application ready for **Vercel**, **Netlify**, or **GitHub Pages**—simply deploy the `SKILLSWAP/` directory as the publish/root directory.

## 6. AI Tools Used
- Designed and implemented with assistance from an AI coding assistant for modular architecture, UI/UX styling, and edge-case validation.

## 7. Known Limitations
- Data is stored locally in the browser's `localStorage` (no remote backend or cross-device sync).
- Time-zone formatting uses the user's local browser clock.
