@AGENTS.md

# I Will Survive — Financial Dashboard

A net worth projector built with Expo / React Native. It projects assets, debts and net position over 1 to 30 years, with income and expenses kept deliberately simple. It is not a budgeting app. Native first, with web kept working. See `docs/ui-design.md` for the agreed interface.

## Tech Stack

- **Expo** ~56.0 (managed workflow) — check versioned docs before any Expo API usage
- **React Native** 0.85 + **React** 19.2
- **TypeScript** ~6.0 (strict mode)
- **Vitest** for the calculation tests
- No state management library yet — local `useState` only
- No navigation library yet — single-screen app

## Project Structure

| Path | Purpose |
|------|---------|
| `App.tsx` | Screen composition and screen state |
| `src/model.ts` | Domain types |
| `src/projection.ts` | Month-by-month projection (pure, tested) |
| `src/chartData.ts` | Chart layers, markers and date snapping (pure, tested) |
| `src/format.ts` | Currency and date formatting |
| `src/sampleData.ts` | Made-up household used until saving exists |
| `src/theme.ts` | Colour palette |
| `src/components/` | UI components |
| `docs/ui-design.md` | Agreed interface design |

## Architecture Conventions

- **Calculations stay pure**: `src/model.ts` and `src/projection.ts` import nothing from React or Expo, and changes to them come with tests.
- **Color palette**: all colors are defined in the `C` constant in `src/theme.ts` — never use raw hex strings in styles.
- **Currency formatting**: always use `formatCurrency()` for display; amounts are stored as raw numbers (NZD).
- **Monthly normalization**: `toMonthlyAmount()` is the single source of truth for converting any frequency to a monthly figure.
- **Libraries** must work on iOS, Android and web.

## Domain Model

A `Plan` holds `Asset`s (value, yearly growth rate), `Debt`s (balance, interest rate, monthly repayment), `CashflowEntry`s (income or expense with a frequency) and dated `PlanEvent`s (one-off amounts, asset sales).

Projection assumptions:
- Income, expenses and one-off amounts are entered in today's dollars and rise with inflation. Repayments stay fixed.
- Income is after tax.
- The surplus goes to one destination; anything it can't take goes to the cash asset.
- When cash can't cover a shortfall, the gap accumulates (without interest) and is flagged.

## Running the App

```bash
npm start          # Expo dev server (scan QR with Expo Go)
npm run ios        # iOS simulator
npm run android    # Android emulator
npm run web        # Browser
npm test           # Projection tests
npm run typecheck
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
