# I Will Survive

A net worth projector built with Expo and React Native. See where you stand today, and where your assets, debts and net position are heading over the next 1 to 30 years.

Native first (iOS and Android), with web kept working. All amounts are NZD.

## Status

In early development. See the roadmap below for what exists so far. The interface design is in [docs/ui-design.md](docs/ui-design.md).

## Getting Started

Requires Node.js 22+ and [Expo Go](https://expo.dev/client) or an iOS/Android simulator.

```bash
npm install
npm start          # Expo dev server — scan QR with Expo Go
npm run ios        # iOS simulator
npm run android    # Android emulator
npm run web        # Browser
npm test           # Projection tests
npm run typecheck
```

## Roadmap

- [x] Projection calculations
- [x] Main chart and lists, with sample data
- [ ] Saving and editing
- [ ] Scenarios and sliders
- [ ] Guided setup
- [ ] Export and import

## License

MIT
