# UI & Design Guide

This doc tells the AI (and future-me) exactly how to build the UI so it doesn't default to generic purple-gradient AI slop.

---

## The Vibe

**Warm, dark, calm.** Think Warp terminal meets a well-designed habit tracker. Not a SaaS landing page. Not a neon gaming dashboard. A tool you open at 11pm on your phone while lying in bed, and it doesn't burn your eyes or feel chaotic.

**One word:** Intentional.

---

## Design System

### Color Palette

Dark mode only. No light mode in v1 — one theme done well beats two done half-assed.

| Role | Token | Value | Usage |
|---|---|---|---|
| Canvas | `--bg-canvas` | `#0A0A0A` | Page background. True near-black, OLED-friendly. |
| Surface 1 | `--bg-surface` | `#141414` | Cards, panels, main content blocks. |
| Surface 2 | `--bg-surface-2` | `#1E1E1E` | Elevated elements: modals, dropdowns, active states. |
| Surface 3 | `--bg-surface-3` | `#282828` | Hover states, selected items. |
| Border | `--border` | `#2A2A2A` | Card borders, dividers. Hairline (1px), never thick. |
| Border strong | `--border-strong` | `#3A3A3A` | Active/focused element borders. |
| Text primary | `--text` | `#E8E4DF` | Warm off-white. Never pure `#FFFFFF`. |
| Text secondary | `--text-secondary` | `#9A9590` | Subtitles, metadata, timestamps. |
| Text muted | `--text-muted` | `#5C5955` | Placeholder text, disabled states. |
| Accent | `--accent` | `#F59E0B` | Amber. The ONE color. Buttons, focus rings, active indicators, streaks. |
| Accent hover | `--accent-hover` | `#D97706` | Darker amber for hover/pressed. |
| Accent subtle | `--accent-subtle` | `rgba(245, 158, 11, 0.1)` | Amber at 10% opacity. Badge backgrounds, subtle highlights. |
| Success | `--success` | `#34D399` | Mint green. "Reviewed", "Imported", positive states. |
| Danger | `--danger` | `#F87171` | Soft red. Delete confirms, errors, failed recalls. |
| Easy | `--easy` | `#34D399` | Same as success. |
| Medium | `--medium` | `#FBBF24` | Warm yellow. |
| Hard | `--hard` | `#F87171` | Same as danger. |

**Rules:**
- All neutrals have a warm undertone (brown/amber bias). No cool blue-grays.
- Amber is for signal, not decoration. If everything is amber, nothing is.
- Difficulty colors (green/yellow/red) are the only other hues in the app.

### Typography

| Role | Font | Weight | Size |
|---|---|---|---|
| Headings | **Inter** | 600 (semibold) | 24/20/16px |
| Body | **Inter** | 400 (regular) | 14px |
| Mono (code/stats) | **JetBrains Mono** | 400 | 13px |
| Small/captions | **Inter** | 400 | 12px |

- Line height: 1.5 for body, 1.2 for headings.
- Letter spacing: -0.01em on headings (slightly tight, editorial feel). Default on body.
- Load Inter and JetBrains Mono from Google Fonts. Nothing else.

### Spacing & Layout

- Base unit: **4px**. All spacing is multiples of 4 (8, 12, 16, 20, 24, 32...).
- Card padding: `16px` on mobile, `20px` on desktop.
- Card gap: `12px` between cards.
- Card border-radius: `12px`. Not 4 (too sharp), not 24 (too bubbly).
- Max content width: `480px` on mobile views, `1024px` on desktop. Centered.
- Bottom nav height: `64px` with `env(safe-area-inset-bottom)` for notched phones.

### Borders & Elevation

- **No shadows.** Depth comes from background color stepping (canvas → surface → surface-2), not drop shadows.
- Cards: 1px solid `--border`. On hover: border shifts to `--border-strong`.
- No gradients on surfaces. Flat and clean.
- Focus rings: 2px `--accent` with 2px offset. Visible, accessible, on-brand.

---

## Component Library

### Use: **shadcn/ui**

Why: Copy-paste into the project, fully customizable, Tailwind-native, Radix primitives for accessibility. No runtime dependency, no opinionated design to fight against. You own the code, restyle it to match the warm dark palette above.

### Additional packages:

| Package | Purpose |
|---|---|
| `framer-motion` | Card flip animation (review mode), page transitions, micro-interactions. Not for decorative bouncing — every animation must have a purpose. |
| `recharts` | Heatmap calendar, difficulty breakdown chart. Lightweight, React-native. |
| `lucide-react` | Icons. Clean, consistent, 1px stroke weight. Already works with shadcn. |
| `@radix-ui/react-*` | Comes with shadcn. Accessible primitives for dialogs, dropdowns, tooltips. |
| `tailwind-merge` + `clsx` | Conditional class merging. Already standard with shadcn. |
| `embla-carousel-react` | Flashcard swipe gestures on mobile (swipe left/right to rate). |

### Do NOT use:
- MUI, Ant Design, Chakra — all impose their own design language, hard to make look unique.
- Aceternity UI / Magic UI — those are for landing pages, not daily-use tools.
- Any "glassmorphism" or "backdrop-blur" effects — looks cool in Figma, terrible on low-end phones.

---

## Screen-by-Screen Design Direction

### Login / Register

- Centered card on a blank `--bg-canvas` background.
- App logo/name at top: "DSA Tracker" in Inter 600, small amber underline.
- Two inputs (email, password), one amber button. That's it.
- No illustration, no hero image, no "welcome back" paragraph. Clean and fast.

### Dashboard

Layout (mobile, top to bottom):

1. **Header:** "Good evening, Shubham" in `--text-secondary`. Today's date below it. No app bar — the greeting IS the header.
2. **Due Today card:** The biggest element on screen. Large number (e.g., "7") in `--accent` with JetBrains Mono, "problems due" below. Tapping it goes to `/review`. This card has a subtle amber left-border (4px) to draw the eye.
3. **Streak counter:** Flame icon (lucide) + number + "day streak" — inline, not a card. Amber icon if streak is active, muted if broken.
4. **Stats row:** Three mini-cards side by side — Easy (green count), Medium (yellow count), Hard (red count). Compact, using the difficulty colors.
5. **Weak topics:** Only appears if data exists. List of tags with low recall, each as a pill/chip with the tag name and avg rating. Subtle `--danger` tint on bad ones.
6. **Activity heatmap:** GitHub-contribution-graph style at the bottom. Amber intensity scale (transparent → `--accent-subtle` → `--accent`). Scrollable horizontally for 6 months.

### Problem List (`/problems`)

- Search/filter bar pinned at top (sticky).
- List of problem cards, each showing: title (bold), difficulty pill (colored), tag pills (neutral surface-2 bg), date solved (muted text, right-aligned).
- FAB (floating action button) bottom-right: "+" icon, amber, for adding new problems.
- Swipe-left on a card to delete (with confirm). Long-press or tap to edit.

### Problem Create/Edit Form

- Full-screen slide-up panel (not a modal — modals feel cramped on mobile).
- Stacked form fields with clear labels.
- Difficulty: three-button toggle (Easy/Medium/Hard), not a dropdown. Buttons use difficulty colors with subtle background.
- Tags: multi-select with autocomplete. Tags appear as removable pills below the input.
- Notes: textarea with monospace font hint ("Markdown supported" in muted text).
- Save button: full-width amber, sticky at bottom.

### Review Mode (`/review`) — The Star Screen

This is the screen the app exists for. It must feel satisfying, not clinical.

**Card design:**
- Single card centered on screen, taking up ~70% of viewport height.
- Front: problem title (large, centered), difficulty pill, tag pills below. Background is `--bg-surface`.
- Tap to flip → animated 3D flip (framer-motion, `rotateY`, 400ms spring). Not a fade, not a slide — a physical card flip.
- Back: notes/approach text, scrollable if long. Same card styling.

**Rating buttons (after flip):**
- Five buttons in a row at the bottom of the screen.
- Labels: "1 Again" / "2 Hard" / "3 OK" / "4 Good" / "5 Easy"
- Color gradient: 1–2 use `--danger` tint, 3 uses neutral, 4–5 use `--success` tint.
- Tapping a rating: card slides out to the right (300ms), next card slides in from the left.
- Haptic feedback if device supports it (`navigator.vibrate(10)`).

**Progress:**
- Thin amber progress bar at the very top of the screen. Fills left-to-right as cards are reviewed.
- "3 / 12" counter below it in muted text.

**Completion state:**
- When all cards done: large checkmark (animated draw-in), "All caught up" in `--text`, next due date below in `--text-secondary`.
- Confetti? No. A single, calm, satisfying moment. Maybe the amber progress bar pulses once.

### Search (`/search`)

- Full-screen with the search input auto-focused on entry.
- Filter chips below input: difficulty (Easy/Med/Hard as toggleable pills), tags (scrollable horizontal chip row).
- Results appear instantly below (debounced 300ms).
- Each result is a compact row: title + difficulty pill + tag pills. Tap to navigate.

### CSV Import

- Simple flow: upload button → preview table (showing what will be imported, what's skipped, what errored) → confirm button.
- Preview table: rows color-coded — green for importable, yellow for skipped (duplicate), red for errored.
- Summary bar: "340 ready, 12 duplicates, 3 errors" — always visible.

---

## Animations & Micro-Interactions

Use `framer-motion`. Every animation must be justified — if removing it doesn't hurt the UX, remove it.

| Interaction | Animation | Duration |
|---|---|---|
| Card flip (review mode) | `rotateY` 3D flip, spring physics | 400ms |
| Card transition (next/prev) | Slide out right, slide in left | 300ms |
| Page transition | Fade + slight Y translate (8px) | 200ms |
| Button press | Scale down to 0.97 | 100ms |
| Toast notification | Slide in from top, auto-dismiss | 3s |
| Progress bar fill | Width transition, ease-out | 500ms |
| Heatmap load | Staggered fade-in per cell | 20ms stagger |

**No:**
- Bouncing elements
- Parallax scrolling
- Loading spinners that last more than 300ms (use skeleton screens instead)
- Any animation longer than 500ms

---

## Mobile-First Rules

1. Touch targets: minimum `44px × 44px`. No tiny buttons.
2. Bottom navigation, not top hamburger menu. Tabs: Dashboard, Review, Problems, Search.
3. Active tab: amber icon + label. Inactive: muted icon, no label.
4. All primary actions reachable with one thumb (bottom half of screen).
5. Pull-to-refresh on list screens.
6. No horizontal scrolling on any screen except the heatmap and tag chip rows.
7. Inputs: `font-size: 16px` minimum (prevents iOS auto-zoom on focus).
8. Safe area insets: respect `env(safe-area-inset-*)` on all fixed elements.

---

## Gestures & Touch Behavior

| Screen | Gesture | Action |
|---|---|---|
| Review Mode | Tap card | Flip to reveal answer |
| Review Mode | Swipe right | Rate positive (4 — "Good"), advance to next |
| Review Mode | Swipe left | Rate negative (2 — "Hard"), advance to next |
| Review Mode | Tap rating button | Explicit 1–5 rating (overrides swipe shortcut) |
| Problem List | Swipe left on row | Reveal delete action (red slide-out, requires confirm tap) |
| Problem List | Tap row | Open problem detail |
| Problem List | Long press row | Open edit form |
| All list screens | Pull down | Refresh data |
| Dashboard | Tap due-today card | Navigate to `/review` |
| Search | Tap filter chip | Toggle filter on/off |

**Swipe implementation:**
- Use `embla-carousel-react` for the review card swipe — it gives physics-based momentum, snap-back on incomplete swipes, and velocity detection out of the box.
- Swipe threshold: 30% of card width OR velocity > 0.5. Below that, card snaps back (spring, 200ms).
- While swiping, card tilts slightly (±3° rotation) and fades in a color hint — green tint for right, red tint for left. This gives instant visual feedback before the finger lifts.

**Haptics:**
- `navigator.vibrate(10)` on: card flip, rating submit, swipe commit, delete confirm.
- No haptics on navigation, scrolling, or hover. Haptics are for "something happened," not "something moved."

---

## State Transitions & Feedback

Every user action has exactly one of three feedback patterns. No action should feel silent.

### 1. Optimistic (instant, rollback on failure)

Used when speed matters more than confirmation:

| Action | Instant feedback | On failure |
|---|---|---|
| Submit review rating | Card slides out, next card appears, progress bar advances | Toast: "Failed to save review. Retrying..." → auto-retry once → if still fails, card slides back in with shake animation |
| Toggle search filter | Results update immediately from local cache | Re-fetch from server silently |
| Delete problem (after confirm) | Row collapses out of list (height → 0, 200ms) | Row re-expands with toast: "Couldn't delete. Try again." |

### 2. Blocking (show loading, wait for server)

Used when the result determines what to show next:

| Action | Loading state | Duration budget |
|---|---|---|
| Login | Button shows spinner, inputs disabled | < 1s expected. If > 2s, show "Connecting..." below button |
| CSV import commit | Full-screen overlay with progress: "Importing 340 problems..." with a count-up | Up to 10s acceptable. Show per-row count ticking up. |
| Initial dashboard load | Skeleton screens for each card/section | < 500ms expected. Skeletons use `--bg-surface-2` pulsing to `--bg-surface-3` |

### 3. Background (fire and forget, notify only on failure)

| Action | Behavior |
|---|---|
| Cache invalidation after write | Silent. User never knows. |
| Analytics data refresh | Fetched on dashboard mount. Stale data shown for up to 5s while fresh data loads. No loading indicator — just swap in quietly. |

---

## Skeleton Screens

No spinners. Every screen that loads data shows a skeleton layout first.

- Skeleton shapes match the exact dimensions of the real content (a card skeleton is the same height as a real card).
- Skeleton color: `--bg-surface-2` with a shimmer animation sweeping left-to-right (linear gradient, 1.5s loop, ease-in-out).
- Skeletons for: dashboard cards, problem list rows, review card, analytics charts.
- If data loads in < 100ms (cache hit), skip the skeleton entirely — don't flash it.

---

## Empty States

Every screen that can be empty has a designed empty state. No blank white pages.

| Screen | Condition | What to show |
|---|---|---|
| Dashboard (first use) | No problems added | Centered: line icon of a notebook + "No problems yet" in `--text-secondary` + amber "Add your first problem" button + "or import from CSV" link below |
| Review Mode | Nothing due today | Centered: checkmark circle icon + "You're all caught up" in `--text` + "Next review on [date]" in `--text-secondary`. The feeling should be satisfaction, not emptiness. |
| Review Mode | No problems exist at all | Different from "all caught up." Show: "Add some problems first to start reviewing" + button to `/problems/new` |
| Problem List | No problems | Same as dashboard first-use, but without the CSV mention being primary |
| Search results | No matches | "No problems match your filters" + suggestion to clear filters (as a tappable link) |
| Weak topics | Not enough data | Don't show the section at all. No "not enough data" placeholder — absence is cleaner than an excuse. |
| Heatmap | No activity | Show the empty grid (all cells at lowest opacity). The empty grid itself communicates "nothing yet" without text. |

---

## Error States

| Error type | Treatment |
|---|---|
| Network error (offline) | Top banner: amber background, "You're offline" + wifi-off icon. Persists until reconnected. Non-blocking — user can still view cached/local data. |
| API error (4xx) | Inline near the action that caused it. Red text below the field/button. Auto-dismiss after 5s or on next interaction. |
| API error (5xx) | Toast from top: "Something went wrong. Try again." with a retry button in the toast. |
| Form validation | Inline per-field. Red border on the field + error message below. Show on blur, not on every keystroke (don't yell at the user while they're still typing). |
| Expired token (401) | Silent redirect to `/login`. No error toast — just take them there. On login page, show: "Session expired. Please log in again." in `--text-secondary`. |

---

## Transition Choreography

Page transitions follow a consistent spatial model so the app feels like a physical space, not random screens appearing.

| Navigation | Animation | Reasoning |
|---|---|---|
| Tab switch (bottom nav) | Crossfade (150ms) | Tabs are lateral siblings — no directional movement. |
| Drill-in (list → detail, dashboard → review) | Slide in from right (250ms, ease-out) | Going "deeper" = going right. |
| Drill-out (back button) | Slide out to right (200ms, ease-in) | Returning = going left. Slightly faster than drill-in (feels snappy). |
| Modal/panel open (create/edit form) | Slide up from bottom (300ms, spring) | Overlays come from below, like a drawer. |
| Modal/panel close | Slide down + fade out (200ms) | Faster than open. Dismissal should feel instant. |
| Toast appear | Slide down from top (200ms) + subtle shadow | Toasts enter from outside the viewport. |
| Toast dismiss | Fade out (150ms) | Quiet exit. |

**Rules:**
- Opening is always slightly slower than closing. Arriving deserves attention; leaving should be instant.
- All transitions use `framer-motion`'s `AnimatePresence` for mount/unmount animations.
- `prefers-reduced-motion: reduce` → all animations become instant (0ms duration). Non-negotiable for accessibility.

---

## Scroll Behavior

| Behavior | Where | Detail |
|---|---|---|
| Sticky header | Problem list, search | Filter/search bar sticks to top on scroll. Uses `position: sticky`, no JS scroll listeners. |
| Bottom nav hide on scroll down | All screens | Nav slides down out of view when scrolling down content, reappears on scroll up or stop. Gives more screen real estate for content. Implemented with a scroll direction detector + `translateY` transition (200ms). |
| Scroll restoration | Problem list | When returning from detail view, list scrolls to the same position. Use React Router's `ScrollRestoration` or manual `sessionStorage` of scroll offset. |
| Infinite scroll | Problem list | No "Load more" button. Fetch next page when user scrolls within 200px of the bottom. Show a small skeleton row as the loading indicator at the bottom. |
| Momentum scroll | Review card notes (back side) | `-webkit-overflow-scrolling: touch` on the notes container. Long notes should scroll smoothly within the card without scrolling the page behind it. |

---

## Timing & Perceived Performance

| Scenario | Budget | If exceeded |
|---|---|---|
| Cache-hit search result | < 50ms | Should feel instant. No loading state. |
| Cache-miss search result | < 300ms | Show results directly. If > 300ms, show skeleton. |
| Dashboard load | < 500ms | Skeleton for each section. Sections can load independently (don't wait for the slowest). |
| Review card submit → next card | < 100ms (optimistic) | Card transitions immediately. Server confirmation happens in background. |
| Page navigation | < 100ms | Transition animation starts immediately. Content can skeleton-load after transition. |
| CSV import (large file) | Up to 10s | Progress indicator is mandatory. Show row count ticking up. |

**Rule:** If the user has to wait more than 300ms with nothing visually changing, that's a bug. Something must move, shimmer, or appear within 300ms of any action.

---

## What "Unique" Means Here

This UI is unique because:

1. **Warm, not cold.** 99% of dev tools are cold blue-gray. This is amber-on-charcoal — feels like a late-night coding session, not a corporate SaaS.
2. **One accent color.** Most apps use 5+ colors and look like a rainbow. This uses amber and ONLY amber. Restraint is the design.
3. **The card flip is physical.** Not a fade-in, not a modal. A 3D flip that feels like holding a real flashcard. That one interaction is what people remember.
4. **No visual noise.** No gradients, no shadows, no blur, no decorative elements. Every pixel earns its place.
5. **The dashboard is a single glance.** Due count → streak → stats → weak spots. Top to bottom, 2 seconds to absorb. No tabs, no dropdowns, no "see more."
