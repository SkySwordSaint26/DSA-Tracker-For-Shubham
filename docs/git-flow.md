# Git Flow

Solo project. Keep it simple: two long-lived branches + short feature branches.

---

## Branches

| Branch | Purpose |
|---|---|
| `main` | Always deployable. What Railway runs. |
| `dev` | Integration. Merge finished work here first. |
| `feat/*` | One feature (e.g. `feat/auth`, `feat/sm2`) |
| `fix/*` | One bugfix |
| `chore/*` | Tooling, docs, deps (e.g. `chore/docker`) |

Do **not** add `staging`, `release/*`, or full GitFlow.

---

## Flow

```
feat/auth ──┐
feat/sm2  ──┼──► dev ──► main
fix/due   ──┘
```

1. Branch off **`dev`** (never off a stale local `main` for day-to-day work).
2. Work on the feature branch. Small commits.
3. Merge (or PR) into **`dev`** when the chunk is done.
4. Delete the feature branch after merge.
5. Promote **`dev` → `main`** when stable / ready to deploy.

---

## Commands (cheat sheet)

```bash
# start work
git checkout dev
git pull
git checkout -b feat/auth

# ship feature into dev
git checkout dev
git pull
git merge feat/auth
git push
git branch -d feat/auth

# release / deploy
git checkout main
git pull
git merge dev
git push
```

Prefer a PR into `dev` even as a solo reviewer — clearer history than dumping everything on `dev` with direct commits.

---

## Rules

1. Never commit half-done work to `main`.
2. Feature branches are short-lived (hours/days, not weeks).
3. `main` and `dev` should only diverge while features are in flight on `dev`.
4. After promoting to `main`, keep `dev` in sync (`merge main` into `dev` if needed — usually fast-forward).
5. Commit messages: short, imperative (“Add auth routes”, not “Added auth routes”).

---

## What lives where right now

- Docs landed on both `main` and `dev` (same commit).
- Ongoing implementation → feature branches → `dev`.
- First deployable app → merge `dev` → `main`.
