# User Flows

Every screen and interaction in the app, step by step.

---

## 1. First-Time Setup

1. User opens the app → lands on `/register`
2. Enters email + password → `POST /auth/register`
3. Server creates user, returns JWT
4. App stores token, redirects to `/dashboard`
5. Dashboard is empty (zero state) — shows "No problems yet. Add your first one or import from CSV."

After first registration, `/register` is disabled (single user). Future visits go to `/login`.

---

## 2. Login

1. User opens the app → lands on `/login`
2. Enters email + password → `POST /auth/login`
3. Success → store token, redirect to `/dashboard`
4. Failure → show error inline, stay on `/login`
5. If token exists and is valid on app load → skip login, go straight to `/dashboard`

---

## 3. Dashboard (Home Screen)

This is the landing page after login. Shows at a glance:

- **Due today** count (tappable → goes to `/review`)
- **Current streak** (consecutive days with activity)
- **Solves by difficulty** (easy/medium/hard counts)
- **Weak topics** (tags with low avg recall, if enough data exists)
- **Activity heatmap** (last 6 months)

Nav options: Review, Problems, Search (bottom tab bar on mobile).

---

## 4. Adding a Problem

1. User taps "+" or "Add Problem" → opens `/problems/new`
2. Fills in: title, LeetCode URL, difficulty (dropdown), tags (multi-select), notes, date solved, time taken
3. Taps "Save" → `POST /problems`
4. Success → redirect to `/problems` list, new problem at top
5. Validation error → show inline errors, stay on form

---

## 5. Editing a Problem

1. From `/problems` list, user taps a problem → `/problems/:id`
2. Taps "Edit" → form pre-filled with current values
3. Changes fields, taps "Save" → `PUT /problems/:id`
4. Success → back to problem detail view
5. "Delete" button → confirm dialog → `DELETE /problems/:id` → back to list

---

## 6. CSV Import

1. From `/problems`, user taps "Import CSV"
2. File picker opens → selects a LeetCode CSV export
3. App sends file → `POST /import/csv`
4. Server returns dry-run report: "340 to import, 12 duplicates skipped, 3 errors"
5. User sees the report with error details
6. Taps "Confirm Import" → server commits
7. Success → redirect to `/problems` list with new entries

---

## 7. Review Mode (Core Flow)

This is the main thing the user does daily. Must be ≤ 3 taps from app open.

1. From dashboard, user taps the "Due Today" card → `/review`
2. App fetches `GET /reviews/due` → gets queue of due problems, most overdue first
3. **Flashcard front:** shows problem title + tags + difficulty
4. User tries to recall the approach mentally
5. Taps the card → **flips to back:** shows notes/approach
6. User rates their recall: 1 (forgot) to 5 (perfect) → buttons at bottom
7. Tap a rating → `POST /reviews/:problemId` with `{ recallRating }` → UI updates optimistically, advances to next card
8. Progress bar shows "3 of 12 reviewed"
9. After last card → "You're all caught up!" screen with summary (reviewed count, next due date)

**If nothing is due:** Step 2 returns empty → show "Nothing due today. Next review on [date]."

---

## 8. Search

1. User taps "Search" in nav → `/search`
2. Filter bar at top: text input, tag dropdown, difficulty dropdown
3. User types or selects filters → debounced request (300ms) to `GET /search?q=&tag=&difficulty=`
4. Results appear below instantly
5. Tapping a result → goes to `/problems/:id`

---

## 9. Offline / PWA

1. User installs app to home screen (browser install prompt or "Add to Home Screen")
2. App shell (HTML/CSS/JS) cached by service worker → app opens instantly even offline
3. If offline and user tries an API action → show "You're offline" message
4. API data is NOT cached offline — stale review state is worse than showing an offline notice

---

## 10. Screen Map

```
/login ─────────────► /dashboard
/register ──────────►      │
                           ├──► /review (flashcard queue)
                           ├──► /problems (list)
                           │       ├──► /problems/new
                           │       ├──► /problems/:id (detail/edit)
                           │       └──► /problems/import
                           ├──► /search
                           └──► (analytics data shown inline on dashboard)
```

---

## 11. Navigation

- **Mobile:** Bottom tab bar with 3-4 tabs (Dashboard, Review, Problems, Search)
- **Review entry point:** Due-today card on dashboard AND a dedicated tab — the most important action should be reachable two ways
- **Back navigation:** Standard browser/PWA back button behavior, no custom back logic needed
