@AGENTS.md

# I Will Survive — Financial Dashboard

A personal finance app built with Expo / React Native. Tracks income and expense streams, shows net monthly cashflow, and will eventually support budgeting, forecasting, and alerts.

## Tech Stack

- **Expo** ~54.0.0 (managed workflow) — check versioned docs before any Expo API usage
- **React Native** 0.81.5 + **React** 19.1.0
- **TypeScript** ~5.9.2 (strict mode)
- No state management library yet — local `useState` only
- No navigation library yet — single-screen app

## Project Structure

| Path | Purpose |
|------|---------|
| `App.tsx` | Entire app — types, data, helpers, components, styles |
| `index.ts` | Expo entry point |
| `app.json` | Expo config (slug, icons, orientations) |
| `assets/` | Icons and images |

## Architecture Conventions

- **Single-file for now**: all types, data, components, and styles live in `App.tsx`. Split into separate files only when a concern genuinely needs to be reused elsewhere.
- **Types first**: structural types and interfaces are declared at the top of the file before any data or components.
- **Color palette**: all colors are defined in the `C` constant at the top of the component section — never use raw hex strings in styles.
- **Currency formatting**: always use `formatCurrency()` for display; amounts are stored as raw numbers (NZD).
- **Monthly normalization**: `toMonthlyAmount()` is the single source of truth for converting any frequency to a monthly figure.

## Domain Model

A `FinancialStream` is either an **income** or **expense** entry. It can be:
- **Recurring** — has a `frequency` (`weekly` | `fortnightly` | `monthly`) and a `startDate`
- **One-off** — has a `oneOffDate`, contributes `$0` to monthly totals

`CATEGORY_METADATA` maps every `FinancialCategory` to a label, description, and subcategory list.

## Running the App

```bash
npm start          # Expo dev server (scan QR with Expo Go)
npm run ios        # iOS simulator
npm run android    # Android emulator
npm run web        # Browser
```

## GitHub

Remote: https://github.com/deanoemcke/i-will-survive.git (public)

### Branch Strategy

- `main` — always working/shippable; push only stable, tested code
- Short-lived feature branches per screen or feature: `feat/stream-detail-view`, `feat/budgeting`, etc.

### Workflow with Claude

- Create a feature branch before starting any new feature
- Ask Claude to commit at logical checkpoints (working UI, passing types) — not one giant commit at the end
- Review `git diff` before pushing — Claude won't push unless explicitly asked
- Open a PR on GitHub even for solo work — gives a clean diff to review before merging
- Use `/ultrareview` on a branch or PR number for a deeper pre-merge review

## Development Guidelines

- Read [https://docs.expo.dev/versions/v56.0.0/](https://docs.expo.dev/versions/v56.0.0/) before using any Expo API — the API surface has changed significantly.
- Prefer React Native core components over third-party UI libraries unless the need is clearly justified.
- Keep styles in the `StyleSheet.create()` block at the bottom of each file — no inline style objects except for dynamic values.
- All monetary values are NZD; do not introduce currency conversion logic without discussion.
