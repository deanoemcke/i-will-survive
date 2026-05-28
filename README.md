# I Will Survive

A personal finance dashboard built with Expo and React Native. Track your income and expense streams, see your net monthly cashflow at a glance, and understand where your money comes from and where it goes.

## Features

- **Net cashflow summary** — see your monthly income vs expenses in one card
- **Income & expense streams** — categorised entries with frequency (weekly, fortnightly, monthly) or one-off dates
- **Category metadata** — descriptions and subcategories for each financial category
- **Dark UI** — clean, high-contrast design for everyday use

## Tech Stack

- [Expo](https://expo.dev) (managed workflow)
- React Native + React 19
- TypeScript

## Getting Started

### Prerequisites

- Node.js 18+
- [Expo Go](https://expo.dev/client) on your phone, or an iOS/Android simulator

### Install

```bash
npm install
```

### Run

```bash
npm start          # Expo dev server — scan QR with Expo Go
npm run ios        # iOS simulator
npm run android    # Android emulator
npm run web        # Browser
```

## Project Structure

```
App.tsx       # All types, data, components, and styles
index.ts      # Expo entry point
app.json      # Expo config
assets/       # Icons and images
```

## Roadmap

- [ ] Add / edit / delete streams
- [ ] Persistent storage
- [ ] Budgeting targets per category
- [ ] Cashflow forecasting timeline
- [ ] Push notifications for upcoming one-off payments

## License

MIT
