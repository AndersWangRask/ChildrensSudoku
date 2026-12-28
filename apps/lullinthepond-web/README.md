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
| `src/goals.js` | The four goals in pictures and words |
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

The pond always fills the window. The Famerlo footer lies over its lower edge on the start, pause and end screens, and is away while you play. Panels stay above it (`--foot` in `style.css`). On a phone the camera moves in closer than the short side alone would give (`zoomFor`), or everything would be tiny. Windows of 580 px or more both ways keep the camera of the prototype.

## Goals

Each goal has one picture and a few words (`src/goals.js`), shown large before the first puff, then small in the corner, and again on the pause and end cards. The picture matches what is in the pond:

| Goal | In the pond | Progress |
|---|---|---|
| Be the largest | The largest one wears a crown | Bar |
| Fill the ring | A dotted ring around you. Nothing else has one | Bar |
| Absorb the sleeper | Closed eyes and "z z" | Bar, then "Now absorb the sleeper" |
| Catch the stars | Stars | Stars that fill up |

An arrow at the edge, with the same sign, points to the crown, the sleeper or a star that is out of sight.

## What the player can choose, and where

| Screen | First choice | Also |
|---|---|---|
| Start | Play a new pond | Difficulty, steering, Endless drift, How to play / About us |
| Paused | Carry on | Restart, new pond at any difficulty, steering, start screen |
| Won | Next pond, at any difficulty | Play again, start screen |
| Swallowed | Rewind | Same pond, new pond at any difficulty, start screen |
| Nothing left to eat | New pond, at any difficulty | Same pond, start screen |

The game never changes the difficulty by itself. "Same pond again" keeps the level it was made for. The card and the footer ignore taps for their first 450 ms after a pond ends, since they appear where you were tapping.

## Tests

- `packages/lullinthepond-core/test`: 1,000 generated ponds are winnable and start fair; absorbing, puffing, frogs and being swallowed; the autoplayer clears ponds; ten minutes of Endless drift.
- `e2e/game.spec.js`: the built site on seven screens (desktop Chrome and Safari engines, iPhone SE size, large iPhone upright and on its side, iPad, Android), including a pond played to the end.
- `e2e/offline.spec.js`: plays offline; privacy and support pages.
- `e2e/app.spec.js`: the exact page the iOS app ships, with a stand-in for React Native.

First time: `npx playwright install webkit chromium`. Use this version, since older WebKit test builds on Linux don't draw canvas circles, which makes the water disappear.

`window.__LULL_SCENE__` (`goal`, `play`, `night`, `frogs`, `giants`, `drift`, `about`), set before the page loads, starts at a fixed moment for screenshots.

## Deploying

Build, and upload `dist/` to `/lull-in-the-pond/` on famerlo.com. The path is `BASE` in `vite.config.js`.
