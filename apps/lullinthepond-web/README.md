# Lull in the Pond (web)

You are a small yellow drop in a pond. Puff to drift, absorb what is smaller, stay clear of what is larger.

```bash
npm run dev:lull       # http://localhost:5193/lull-in-the-pond/
npm run build:lull     # static site in dist/, to be hosted at famerlo.com/lull-in-the-pond/
npm run test:lull      # every test, from the repo root
npm run sync:lull      # after any change here or in the core: update the iOS app's copy
```

## Where things are

| File | What it holds |
|---|---|
| `packages/lullinthepond-core/src/index.js` | The rules: levels, pond generator, physics, goals, autoplayer. No drawing, no browser |
| `src/game.js` | Drawing, sound, input, menus |
| `src/platform.js` | Everything that differs between website and iOS app: saving, haptics, links |
| `src/style.css`, `index.html` | Panels, controls, How to play / About Famerlo, footer |
| `public/` | Icons, `privacy.html`, `support.html` (both also linked from the App Store) |
| `Lull in the Pond.html` | The original prototype, for reference. Not built or deployed |
| `docs/game-review.md` | Review of the game, and what was changed |

## Controls

| | Mouse and keyboard | Touch |
|---|---|---|
| One puff / keep puffing | Click / hold | Tap / hold |
| Slow time while held | Right button or Space | Two fingers |
| Zoom | Wheel | Pinch |
| Speed | 1, 2, 3, or the buttons | Buttons |
| Rewind, restart, pause | Z, R, Esc | Rewind and Pause buttons |

The wording on screen follows whichever was used last.

A finger waits 70 ms before its first puff. A puff costs some of you, so the first finger of a pinch must not cause one. A quick tap still puffs the moment the finger lifts.

## Layout

The pond fills `#stage`, the window minus the Famerlo footer, so the footer never covers it. On a phone the camera moves in closer than the short side alone would give (`zoomFor`), or everything would be tiny. Windows of 580 px or more both ways look exactly as in the prototype.

## Tests

- `packages/lullinthepond-core/test`: 1,000 generated ponds are winnable and start fair; absorbing, puffing, frogs and being swallowed; the autoplayer clears ponds; ten minutes of Endless drift.
- `e2e/game.spec.js`: the built site on seven screens (desktop Chrome and Safari engines, iPhone SE size, large iPhone upright and on its side, iPad, Android), including a pond played to the end.
- `e2e/offline.spec.js`: plays offline; privacy and support pages.
- `e2e/app.spec.js`: the exact page the iOS app ships, with a stand-in for React Native.

First time: `npx playwright install webkit chromium`. Use this version, since older WebKit test builds on Linux don't draw canvas circles, which makes the water disappear.

`window.__LULL_SCENE__` (`play`, `night`, `frogs`, `giants`, `drift`, `about`), set before the page loads, starts at a fixed moment for screenshots.

## Deploying

Build, and upload `dist/` to `/lull-in-the-pond/` on famerlo.com. The path is `BASE` in `vite.config.js`.
