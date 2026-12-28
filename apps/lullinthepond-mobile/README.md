# Lull in the Pond (iPhone and iPad)

An Expo app that ships the web game inside it. Nothing is loaded from the network.

**Why a WebView.** The game is a single canvas with about 200 lines of drawing. Rewriting it for React Native would give two versions to keep equal. Apple's rule against repackaged websites (4.2) is about sites that need the network and offer nothing else; this is a complete offline game with native haptics, saving and parental gate.

## How it fits together

```
apps/lullinthepond-web  --npm run sync:lull-->  game.generated.js (committed)  -->  App.js (WebView)
        src/platform.js  <------------ messages ------------>  bridge.js
```

| File | |
|---|---|
| `App.js` | The WebView; saves progress to `lull.json` in the app's documents; haptics; reloads the page if iOS ended it in the background |
| `bridge.js` | Checks every message from the page. Links may only go to famerlo.com |
| `ParentalGate.js` | A question for a grown-up before any link opens (Kids rule 1.3) |
| `scripts/sync-game.mjs` | Builds the web game into one page |
| `uitest/` | Tests that operate the real app in a simulator (Mac only) |
| `store/screenshots/` | App Store screenshots |

**After any change to the web game or the core: `npm run sync:lull`.** The release script builds straight from git and doesn't do this. A test fails if you forget.

## Release

From WSL on the home network, once the work is pushed (details: famerlo-devman `docs/020`):

```bash
npm run test:lull
fdevman ios-release ChildrensSudoku apps/lullinthepond-mobile --no-upload   # build and sign only
fdevman ios-release ChildrensSudoku apps/lullinthepond-mobile               # and upload to TestFlight
```

The first release needs the app to exist in App Store Connect: see `docs/app-store-release.md`.

## In the simulator

Follow famerlo-devman `docs/020` §5. To start in a fixed scene, build with `EXPO_PUBLIC_SCREENSHOT_SCENE=play` (or `goal`, `night`, `frogs`, `giants`, `drift`, `about`). The release script never does.

Build one app at a time: two builds in the same clone fail with "database is locked".

With the simulator build in place, run the UI tests on the Mac. They play, rewind, turn the device, leave and reopen the app, and go through the parental gate both ways up. Screenshots land in `uitest/build/<simulator>/shots/`.

```bash
./uitest/run.sh "iPhone 17e" "iPad Pro 13-inch (M5)"
```

The Mac Mini has a speaker, so the ponds can be heard while the tests run.

## Check on a real iPhone

Tests can't judge these:

- [ ] Smooth at 60 frames per second, also on Fierce, and on the oldest phone you have
- [ ] Sound plays, and obeys silent mode
- [ ] Haptics feel right
- [ ] Two-finger slow and pinch; turning the phone in the middle of a pond
- [ ] Footer link: gate appears upright and on its side, a wrong answer is refused, the right one opens Safari
- [ ] Quit and reopen: cleared ponds and settings are kept
- [ ] Leave the app for a while and come back: paused, not blank
