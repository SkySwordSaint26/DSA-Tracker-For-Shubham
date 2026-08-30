# Product Requirements Document: DSA Tracker

**Personalized LeetCode Companion with Spaced Repetition & Guided Progression**

| | |
|---|---|
| **Author** | Shubham Mistry |
| **Status** | Draft |
| **Version** | 1.2 |
| **Target Timeline** | 2 weeks (v1) |
| **Last Updated** | August 30, 2026 |
| **Build Strategy** | Simple-logic-first: real schema and real (basic) formulas for gamified elements from day one; richer mechanics layered in later without UI rework — see Section 10 |

---

## 1. Overview

### 1.1 Problem Statement
DSA (Data Structures & Algorithms) practice on platforms like LeetCode has no built-in memory reinforcement system. Problems solved once are quickly forgotten without structured review. Beyond memory, there is also no clear **guided path** — learners (especially at the late-beginner / early-intermediate stage) don't know what to solve next, in what order, or how to stay accountable when they fall behind. Existing tools either lack spaced repetition, aren't mobile-optimized for on-the-go review, don't integrate with a user's actual solving history, or don't provide any structured sense of progression.

### 1.2 Solution
A single-user, mobile-first web application that:
1. Applies the SM-2 spaced repetition algorithm to DSA problems, letting the user log solved problems, review them on an optimal schedule, and track progress with meaningful analytics.
2. Provides a **guided problem path** so the user always knows what to solve next, with lightweight accountability mechanics (streaks and review-lapse consequences) instead of an unstructured backlog.

Built to be used daily on a phone between classes or commutes, with problem logging and note-taking done on desktop/web.

**Build approach:** the gamified elements (streak, level, path progress, lapse penalty) are built on their real data model and driven by simple, real formulas from v1 — not placeholder/hardcoded values. This means the frontend looks and feels complete immediately, while the underlying logic can be upgraded to richer mechanics later (Section 8) without restructuring the schema or UI. See Section 10 for the phased build sequence.

### 1.3 Goals
- Build a genuinely useful daily-use tool (not a demo-only project)
- Demonstrate algorithmic understanding (SM-2 implementation) over CRUD complexity
- Give the user a clear "what do I do next" answer at all times (path progression)
- Achieve sub-5ms cached search/query response times
- Ship a fully deployed, bug-free, mobile-first product within 2 weeks

### 1.4 Non-Goals (v1)
- Multi-user support / public launch / social features *(stated future goal — see Section 8)*
- Real-time collaboration or chat
- Automated problem scraping or unauthorized data pulls from LeetCode (CSV export/import only)
- Enterprise-scale architecture (this is a single-user tool by design)
- **Full XP/leveling economy or adaptive AI-driven path recommendation** — this is explicitly deferred to v2 to protect the 2-week timeline (see Section 9, Open Decision #1)

---

## 2. Target User

**Primary user:** The developer themselves — late-beginner to early-intermediate DSA learner, actively solving LeetCode problems, who needs (a) a structured, low-friction way to retain what they've learned, primarily reviewed on mobile, and (b) a clear sense of what to solve next instead of an unstructured problem list.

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
| US-11 | See a clear "next problem" from a structured path, not a blank list | I always know what to solve next without deciding myself |
| US-12 | See a visible consequence when I skip reviews or fall behind | I stay accountable instead of quietly abandoning the habit |
| US-13 | Fill in a consistent, structured note template when logging a problem | My future revision is fast and my notes are actually useful |

---

## 4. Functional Requirements

### 4.1 Authentication
- FR-1: JWT-based login (single user, but implemented as a real auth flow — not hardcoded/bypassed)
- FR-2: Session persistence across app restarts

### 4.2 Problem Management
- FR-3: Create/edit/delete a problem entry with: title, LeetCode URL, difficulty (Easy/Medium/Hard), topic tags (multi-select), structured notes (see FR-3.1), date solved, time taken
- **FR-3.1: Structured Note Template** — notes field is broken into fixed sub-fields rather than a single free-text box:
  - Pattern / Category (e.g., "Two Pointers", "Sliding Window")
  - Approach Summary (short, 2–3 sentence recall-friendly description)
  - Time / Space Complexity
  - Code snippet (syntax-highlighted, language-tagged)
  - Mistakes / Pitfalls (what tripped you up the first time)
  - Similar Problems (free-text or tag links)
  - *(Open for your sign-off — see Section 9, Open Decision #3)*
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
- FR-9: Flashcard-style UI: front shows problem title + tags, with an optional lightweight "jot your approach" prompt before reveal (active recall step); back reveals structured notes/approach after self-recall attempt
- FR-10: Queue of "due today" problems, ordered by overdue-ness
- FR-11: Rate recall (1–5) directly from the card; UI updates optimistically before backend confirms
- FR-12 (new): After rating, briefly show the resulting next-review interval (e.g., "Next review in 3 days") before advancing to the next card, so the user understands the scheduling outcome

### 4.5 Search
- FR-13: Search by title, tag, and difficulty, combinable as filters
- FR-14: Search results served from Redis cache; cache invalidated on any write to the underlying data
- FR-15: Target p95 response time < 5ms on cache hit

### 4.6 Dashboard & Analytics
- FR-16: Current streak (consecutive days with at least one review or solve)
- FR-17: Solve count broken down by difficulty
- FR-18: Topic-coverage heatmap (calendar-style, GitHub-contribution-graph pattern)
- FR-19: Due-for-review count, visible on the main dashboard
- FR-20: Weak-topic detection — surface tags where average recall rating is below a defined threshold across ≥ N reviews

### 4.7 Guided Path & Progression (v1 — Simplified Logic, Real Schema)
> Scoped down from the original "clear path + penalties" vision to fit the 2-week timeline. Fields and UI are built for the full vision now; only the *formulas* are simplified. See Section 9 for open decisions and Section 10 for build sequence.
- FR-21: A predefined, ordered problem path (e.g., a curated Blind 75 / NeetCode 150–style list) that the user progresses through linearly
- FR-22: Dashboard always surfaces a single clear "next problem" from the path
- FR-23: Path progress shown as a simple completion percentage / count (e.g., "23 / 75 complete")
- FR-24: **Lapse consequence (lightweight penalty):** if a scheduled review is missed past its due date, the problem is visually flagged as "overdue" and moved to the top of the review queue, and the current streak resets.
- FR-24.1: **"Level" display** — computed with a simple, real formula in v1 (e.g., `level = floor(problems_solved / 10)`), stored as a derived value, no XP economy or weighting logic yet
- FR-24.2: **Schema fields added in v1** (populated by simple formulas now, richer logic later without migration): `xp`, `level`, `current_streak`, `path_position`, `overdue_flag`
- FR-24.3 (v2, not built now): XP weighted by difficulty/performance, streak-freeze mechanics, visual decay states, locked progression gates — see Section 8

### 4.8 Platform
- FR-25: Mobile-first responsive layout; verified on real device viewports, not just browser devtools
- FR-26: PWA support — installable, with offline app-shell caching via service worker
- FR-27: Note-taking / problem logging optimized for desktop/web; review mode optimized for mobile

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
- ✅ User always has a visible "next problem" from the guided path (no blank/undirected state)

---

## 7. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Railway free-tier cold starts during a live demo | "Warm up" the app a few minutes before any demo/interview |
| CSV import edge cases (malformed rows, encoding issues) | Build import as a dry-run + report step before committing to DB |
| Scope creep (adding non-core features) | Treat Section 4 as the MVP contract; anything else goes in "Future Work" |
| SM-2 implementation bugs going unnoticed | Unit test against known reference SM-2 outputs before building UI on top of it |
| Gamification vision (path + penalties + progression) is significantly larger in scope than a 2-week single-user tool typically allows | v1 ships a simplified, static path + basic streak-reset penalty only (FR-21–24). Full XP/leveling/adaptive path explicitly deferred to v2 — see Section 9 |
| Gamified UI ships before the "real" logic behind it exists, tempting scope creep mid-build (e.g., "shouldn't level-up trigger a reward modal?") | Hold the line at v1 formulas only (FR-24.1–24.3) for the full 2 weeks; any richer behavior goes in the v2 backlog, not into an active sprint |
| Schema guessed wrong now could require a migration later if gamification fields don't match v2 needs | Confirm Section 9 open decisions before Day 1 of Phase 1, so schema fields (FR-24.2) are set once |

---

## 8. Future Work (Out of Scope for v1)

- Browser extension to auto-sync solved problems from LeetCode
- ML-based difficulty/recall prediction
- Export/share progress reports
- Multi-user support with isolated data per account, public launch
- **Full progression system:** XP/leveling economy, richer penalty mechanics (decay visuals, locked progression until backlog cleared), adaptive path recommendation driven by weak-topic detection (ties to FR-20)

---

## 9. Open Decisions Needing Client Sign-Off

These were raised during requirements gathering and are **not yet locked** — flagging before development starts so we don't build against an assumption.

1. **Path type:** v1 assumes a *fixed, ordered curriculum* (e.g., NeetCode 150 order). An *adaptive* path (reacting to weak topics in real time) was part of the original vision but is deferred to v2 due to timeline — confirm this trade-off is acceptable.
2. **Penalty depth:** v1 assumes a simple streak-reset + "overdue" flag as the only lapse consequence. If a more game-like penalty (visible decay stat, locked progression, etc.) is a hard requirement for v1 rather than v2, timeline needs to be revisited.
3. **Notes template fields (FR-3.1):** proposed fields are Pattern/Category, Approach Summary, Time/Space Complexity, Code, Mistakes/Pitfalls, Similar Problems. Confirm, remove, or add fields before this becomes the DB schema.
4. **Leetcode CSV import scope:** confirming CSV export/import (not scraping) remains the agreed method, consistent with the Non-Goals in Section 1.4.
5. **Simple-formula approach (FR-24.1–24.3):** confirming you're comfortable with real-but-basic gamification math in v1 (e.g., `level = floor(problems_solved / 10)`) rather than the fuller XP/weighting logic, with upgrade deferred to v2.

---

## 10. Build Sequence (v1 — 2 Week Sprint Plan)

Ordered to protect the highest-risk, hardest-to-retrofit pieces (auth, schema, SM-2 correctness) before UI polish, while still shipping a fully gamified-looking frontend by the end of week 2.

### Phase 1 — Foundation (Days 1–3)
- DB schema, including gamification fields now (`xp`, `level`, `current_streak`, `path_position`, `overdue_flag`) even though v1 logic populating them is simple
- Auth (JWT) + session persistence
- Containerized local dev (`docker-compose up`)
- Core problem CRUD + structured notes template (FR-3.1)
- **Definition of done:** can log in, create/edit a problem entry with the full notes template, data persists correctly

### Phase 2 — Core Engine (Days 4–6)
- SM-2 algorithm + unit tests against known reference cases (highest-risk piece — built and verified before any UI sits on top of it)
- CSV import (dry-run + report pattern, FR-4.1–4.3)
- Redis-backed search + cache invalidation (FR-13–15)
- Simple level / streak / path-position calculators (FR-24.1)
- **Definition of done:** SM-2 unit tests pass on edge cases (first review, consecutive failures, high-EF streaks); CSV import handles a real export cleanly

### Phase 3 — Gamified Frontend (Days 7–9)
- Dashboard: streak indicator, level badge, path progress bar, due-today count — all wired to real (simple-formula) backend values, not placeholders
- Full review flow: front → optional recall attempt → reveal → rate → "next review in X days" confirmation (FR-9–12)
- Mobile-first responsive pass; PWA install (FR-25–26)
- **Definition of done:** full review loop works one-handed on a real phone; every dashboard number reflects real data

### Phase 4 — Polish & Deploy (Day 10)
- Deploy; warm-start check for demo readiness
- Performance validation against <5ms cache-hit target
- Full smoke test: import → path → review → rate → dashboard update, end to end

**Guardrail for the sprint:** if a task doesn't map to a Phase 1–4 item above, it goes into Section 8 (Future Work) — not into the active two weeks.