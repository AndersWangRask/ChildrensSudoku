# Famerlo Games

## Project Overview
A monorepo of children's games published under the Famerlo brand. Currently contains Fruit Sudoku for Kids (web + mobile), Lull in the Pond (web + iOS) and Arrow Puzzle (web).

## Current Status
- Branch: `main` (the `react-native-expo` branch was merged and retired 2026-11-21)
- Sudoku mobile app (React Native/Expo, SDK 58) is the primary product. iOS builds
  run on a Mac Mini build host. Version 1.0.0 (1) is on TestFlight (2026-11-21).
  The build and signing recipe is in famerlo-devman `docs/020 - Mac Mini Build Host.md`.
- Sudoku web app is production-ready (PWA, SEO, accessibility)
- Lull in the Pond (added 2026-12-27) runs on web and iOS from one code base. Version 1.0.0 (4)
  was submitted for App Store review on 2026-12-28. Live on the web at famerlo.com/lull-in-the-pond/ since the same day
- Arrow Puzzle web app is in early development

## Architecture

### Monorepo Structure
```
ChildrensSudoku/
├── apps/
│   ├── sudoku-web/          # Sudoku React web app (Vite + Tailwind CSS + PWA)
│   ├── sudoku-mobile/       # Sudoku React Native app (Expo) — primary product
│   ├── lullinthepond-web/   # Lull in the Pond web app (vanilla JS + canvas, Vite + PWA)
│   ├── lullinthepond-mobile/# Lull in the Pond iOS app (Expo + WebView around the web game)
│   └── arrowpuzzle-web/     # Arrow Puzzle React web app (Vite)
├── packages/
│   ├── sudoku-core/         # Sudoku game logic (vanilla JS)
│   ├── lullinthepond-core/  # Lull in the Pond simulation (vanilla JS)
│   └── arrowpuzzle-core/    # Arrow Puzzle game logic (vanilla JS)
├── docs/                    # Shared documentation
├── scripts/                 # Asset generation scripts (Python)
└── package.json             # npm workspaces root
```

### Technology Stack
- **Web**: React + Vite (+ Tailwind CSS + PWA for Sudoku)
- **Mobile**: React Native + Expo (expo-av for sound, expo-haptics for haptics)
- **Shared**: Core game logic in vanilla JavaScript per game
- **Build**: npm workspaces
- **Package naming**: `@famerlo/<game>-core`, `@famerlo/<game>-web`, `@famerlo/<game>-mobile`

## Development Commands

### Sudoku
```bash
npm run dev:sudoku           # Start Sudoku web dev server (port 5191)
npm run build:sudoku         # Build Sudoku web app (static output in apps/sudoku-web/dist/)
npm run dev:sudoku-mobile    # Start Sudoku Expo dev server
```

### Lull in the Pond
```bash
npm run dev:lull             # Web dev server (port 5193, path /lull-in-the-pond/)
npm run build:lull           # Static site in apps/lullinthepond-web/dist/
npm run sync:lull            # Rebuild the page the iOS app ships. Run after EVERY change to the web game or core
npm run dev:lull-mobile      # Expo dev server
npm run test:lull            # All tests: core, app, browsers (needs `npx playwright install webkit chromium` once)
```

### Arrow Puzzle
```bash
npm run dev:arrowpuzzle      # Start Arrow Puzzle dev server (port 5192)
npm run build:arrowpuzzle    # Build Arrow Puzzle web app
```

### General
```bash
npm install                  # Install all workspace dependencies
```

### Generate Assets (Sudoku)
```bash
python3 scripts/generate-icons.py        # Mobile app icons + splash
python3 scripts/generate-web-assets.py   # PWA icons + og-image
```

### Generate Assets (Lull in the Pond)
```bash
python3 scripts/generate-lull-assets.py      # All icons, splash, og-image
node scripts/capture-lull-screenshots.mjs    # App Store screenshots
```

## Shared Documentation

See `docs/README.md` for a full index. Key documents:

- [Game Design Philosophy](docs/game-design-philosophy.md) — Core design principles all games must follow: stress-free gameplay, the error emoji system, no IAP, no timers, user-chosen difficulty, and advertising guidelines. **Read this before designing or modifying any game.**
- [Publishing an iOS app](docs/app-store-release.md) — From finished game to submitted for review: order of steps, screenshot sizes, fields, and what surprised us. **Read this before releasing an app, and add to it afterwards.**
- [Monorepo Layout](docs/monorepo-layout.md) — Directory structure, conventions, and rationale for how the repo is organized. Covers apps, packages, tools, puzzles, and docs directories.

## Important Notes
- Share business logic via `packages/<game>-core`, not UI components
- Each game's core package is pure vanilla JS — no platform dependencies
- Web builds are fully static — can be hosted anywhere
- Do not commit `screenshot-*.png` files (in .gitignore)

### Lull-specific
- One game, two shells: `apps/lullinthepond-web/src` is the game. The iOS app ships it as
  `game.generated.js`, which is committed. Never edit that file; run `npm run sync:lull`
- What differs between web and app belongs in `src/platform.js` (page side) and `bridge.js` (app side)
- No network requests, no external fonts. The app's page has a CSP that blocks them
- `Lull in the Pond.html` is the original single-file prototype, kept for reference; it is not built

### Sudoku-specific
- Sudoku mobile is the primary product; web is secondary
- Game is fruit-themed only — no other emoji sets
- PWA service worker enables offline play
- Sudoku web is live at famerlo.com/free-fruit-sudoku-for-kids/
