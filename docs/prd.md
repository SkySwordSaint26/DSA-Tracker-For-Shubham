# Product Requirements Document: DSA Tracker

**Personalized LeetCode Companion with Spaced Repetition**

| | |
|---|---|
| **Author** | Shubham Mistry |
| **Status** | Draft |
| **Version** | 1.0 |
| **Target Timeline** | 2 weeks |
| **Last Updated** | August 19, 2026 |

---

## 1. Overview

### 1.1 Problem Statement
DSA (Data Structures & Algorithms) practice on platforms like LeetCode has no built-in memory reinforcement system. Problems solved once are quickly forgotten without structured review. Existing tools either lack spaced repetition, aren't mobile-optimized for on-the-go review, or don't integrate with a user's actual solving history.

### 1.2 Solution
A single-user, mobile-first web application that applies the SM-2 spaced repetition algorithm to DSA problems, letting the user log solved problems, review them on an optimal schedule, and track progress with meaningful analytics — built to be used daily on a phone between classes or commutes.

### 1.3 Goals
- Build a genuinely useful daily-use tool (not a demo-only project)
- Demonstrate algorithmic understanding (SM-2 implementation) over CRUD complexity
- Achieve sub-5ms cached search/query response times
- Ship a fully deployed, bug-free, mobile-first product within 2 weeks

### 1.4 Non-Goals
- Multi-user support / social features
- Real-time collaboration or chat
- Automated problem scraping or unauthorized data pulls from LeetCode
- Enterprise-scale architecture (this is a single-user tool by design)

---

## 2. Target User

**Primary user:** The developer themselves — a student actively solving LeetCode problems who needs a structured, low-friction way to retain what they've learned, primarily reviewed on mobile.

---

## 3. User Stories

| ID | As a user, I want to... | So that... |
|---|---|---|
| US-1 | Log a problem I just solved with tags, difficulty, and notes | I can track what I've covered |
| US-2 | Bulk import my LeetCode solve history via CSV | I don't have to manually re-enter past work |
| US-3 | See which problems are due for review today | I know exactly what to review without guessing |
| US-4 | Review problems in a flashcard-style mode | I actively recall the approach before checking notes |
| US-5 | Rate my recall after each review | The system adjusts future review timing (SM-2) |
| US-6 | Search my problem log instantly by tag/title/difficulty | I can quickly find related problems |
| US-7 | See my streak, solve counts by difficulty, and topic coverage | I stay motivated and spot gaps |
| US-8 | See which topics I consistently struggle with | I know where to focus new practice |
| US-9 | Use the app comfortably on my phone | I can review during downtime, not just at a desk |
| US-10 | Install the app to my home screen | It feels like a native app for daily use |

---

## 4. Functional Requirements

### 4.1 Authentication
- FR-1: JWT-based login (single user, but implemented as a real auth flow — not hardcoded/bypassed)
- FR-2: Session persistence across app restarts

### 4.2 Problem Management
- FR-3: Create/edit/delete a problem entry with: title, LeetCode URL, difficulty (Easy/Medium/Hard), topic tags (multi-select), notes (markdown-supported text), date solved, time taken
- FR-4: Bulk import from LeetCode CSV export
  - FR-4.1: Map CSV columns to internal schema
  - FR-4.2: Detect and skip duplicate entries (by problem title/slug)
  - FR-4.3: Return an import summary report (e.g., "Imported 340, skipped 12 duplicates, 3 errors")

### 4.3 Spaced Repetition Engine (SM-2)
- FR-5: On each review, store: easiness factor (EF), repetition count, current interval, next review date
- FR-6: After a review, capture a 1–5 recall self-rating and recalculate EF/interval/next-review-date per the SM-2 algorithm
- FR-7: A rating below the "correct recall" threshold resets repetition count without zeroing the easiness factor entirely (per standard SM-2 behavior)
- FR-8: Maintain a full review history log per problem (not just an overwritten "next review" field) — used for analytics and weak-topic detection

### 4.4 Review Mode
- FR-9: Flashcard-style UI: front shows problem title + tags; back reveals notes/approach after self-recall attempt
- FR-10: Queue of "due today" problems, ordered by overdue-ness
- FR-11: Rate recall (1–5) directly from the card; UI updates optimistically before backend confirms

### 4.5 Search
- FR-12: Search by title, tag, and difficulty, combinable as filters
- FR-13: Search results served from Redis cache; cache invalidated on any write to the underlying data
- FR-14: Target p95 response time < 5ms on cache hit

### 4.6 Dashboard & Analytics
- FR-15: Current streak (consecutive days with at least one review or solve)
- FR-16: Solve count broken down by difficulty
- FR-17: Topic-coverage heatmap (calendar-style, GitHub-contribution-graph pattern)
- FR-18: Due-for-review count, visible on the main dashboard
- FR-19: Weak-topic detection — surface tags where average recall rating is below a defined threshold across ≥ N reviews

### 4.7 Platform
- FR-20: Mobile-first responsive layout; verified on real device viewports, not just browser devtools
- FR-21: PWA support — installable, with offline app-shell caching via service worker

---

## 5. Non-Functional Requirements

| Category | Requirement |
|---|---|
| Performance | Cached search/query responses < 5ms (p95) |
| Availability | Deployed and publicly accessible at all times (excluding host cold-starts) |
| Reliability | Import process must not corrupt or duplicate existing data on partial failure |
| Portability | Fully containerized; `docker-compose up` reproduces the full stack locally in one command |
| Testability | SM-2 algorithm covered by unit tests with known input/output cases |
| Usability | Core review flow (open app → see due list → complete a review) achievable in ≤ 3 taps on mobile |

---


## 6. Success Metrics

- ✅ App is fully deployed and functional at a public URL
- ✅ SM-2 algorithm has passing unit tests for edge cases (first review, consecutive failures, high-EF streaks)
- ✅ Documented cache performance improvement (before/after Redis, real measured numbers)
- ✅ Populated with the developer's actual LeetCode history (not demo/dummy data)
- ✅ App installable as a PWA and usable one-handed on mobile
- ✅ Core review flow completes in ≤ 3 taps

---

## 7. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Railway free-tier cold starts during a live demo | "Warm up" the app a few minutes before any demo/interview |
| CSV import edge cases (malformed rows, encoding issues) | Build import as a dry-run + report step before committing to DB |
| Scope creep (adding non-core features) | Treat Section 4 as the MVP contract; anything else goes in "Future Work" |
| SM-2 implementation bugs going unnoticed | Unit test against known reference SM-2 outputs before building UI on top of it |

---

## 8. Future Work (Out of Scope for v1)

- Browser extension to auto-sync solved problems from LeetCode
- ML-based difficulty/recall prediction
- Export/share progress reports
- Multi-user support with isolated data per account
