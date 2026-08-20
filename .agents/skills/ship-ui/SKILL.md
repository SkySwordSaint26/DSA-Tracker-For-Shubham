---
name: ship-ui
description: >-
  Builds DSA Tracker UI and UX from the design and flow specs. Use when creating
  screens, components, review flashcards, dashboard, motion, gestures, or
  styling — especially to avoid generic AI purple UI.
---

# Ship UI

## Spec sources

1. `docs/ui.md` — design system, screens, motion, gestures, skeletons, empty/error states
2. `docs/user_flow.md` — journeys and navigation
3. `docs/api.md` — shapes the client must call (via `client/src/api/`)

## Visual direction (mandatory)

- Warm dark theme + amber accent from `docs/ui.md` CSS variables — **not** purple-on-white / indigo gradients / generic AI aesthetic
- Typography and spacing per `ui.md` (not default Inter/Roboto-only stacks if `ui.md` specifies otherwise)
- Components: **shadcn/ui** + Tailwind; motion: **framer-motion** (purposeful only)
- Mobile-first: bottom nav, ≥48px touch targets, safe areas

## Behavioral rules

- Optimistic updates where `ui.md` says so — always define rollback
- Review mode is the flagship: flip card, ratings 1–5, progress, empty “all caught up”
- Server state via TanStack Query; auth via React Context
- No raw axios in components — use `client/src/api/`
- Skeletons / empty / error treatments as specified in `ui.md`

## Do not

- Invent a second design system
- Put stats/clutter in the hero of marketing-like surfaces if `ui.md` forbids it
- Cache API review state in the PWA service worker (app shell only — see docs)
