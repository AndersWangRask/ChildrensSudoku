# Lull in the Pond: review

Reviewed 2026-12-27, from the single-file prototype (`Lull in the Pond.html`).

## Verdict

A well-made, complete game. The simulation is cleanly separate from the drawing, ponds come from a seed, and the generator guarantees food. No fault was found in the rules, and the core package is that code, with one later change: unlimited rewinds on every level. What it lacked was everything around the game: touch, small screens, branding, privacy and packaging.

## Measured

A headless run of the simulation, with the game's own autoplayer on 60 ponds per level (at most 400 seconds each):

| Level | Winnable at start (300 ponds) | Won | Starved | Swallowed | Unfinished | Median time |
|---|---|---|---|---|---|---|
| Drowsy | 300 | 60 | 0 | 0 | 0 | 41 s |
| Gentle | 300 | 60 | 0 | 0 | 0 | 46 s |
| Steady | 300 | 53 | 0 | 1 | 6 | 65 s |
| Lively | 300 | 21 | 35 | 1 | 3 | 118 s |
| Fierce | 300 | 13 | 37 | 8 | 2 | 130 s |

The autoplayer is modest and never uses Slow or Rewind, so a person does better. The pattern still matters: on Lively and Fierce, ponds are mostly lost by starving, because the others eat the food first.

"Winnable" means there is enough food in the right sizes at the start. On Steady and up a pond can become unwinnable while you play; the game says so.

## Against the design philosophy

See `docs/game-design-philosophy.md`.

| Requirement | Status |
|---|---|
| Free, no in-app purchases, no third-party ads | Yes |
| User-chosen difficulty | Yes, also after every pond |
| Solvable puzzles | Yes, tested on 1,000 ponds |
| Static footer and About Famerlo | Yes, added |
| No timer | **Partly.** No clock, but from Steady up the others eat too, so waiting costs you |
| No sudden end | **Partly.** You can be swallowed. Drowsy and Endless drift are safe, and rewinds are unlimited on every level (the prototype had three on Lively and none on Fierce). A pond with nothing left to eat ends without a rewind, since a few seconds would not help |
| Error emoji system | **No.** There are no "wrong moves" to mark. Being nudged or bitten is the nearest thing |

Decided by the owner on 2026-12-27: the difficulty stays as it is, and rewinds are unlimited everywhere. If the hard levels should be softened later, the place is `eco` (how fast the others eat) in `LEVELS` in the core.

## Found and changed

| Found | Change |
|---|---|
| Fonts came from Google: each visit told Google about a child's device, and it failed offline | Fonts bundled; tests fail on any outside request |
| No slow-motion or zoom without a mouse | Two fingers slow time, pinch zooms |
| The first finger of a pinch would have cost a puff | Short wait before a held puff |
| On a phone everything was tiny, and controls covered the goal text | Camera moves closer; icons for sound and pause; all buttons at least 44 px |
| Play was off-screen on a phone on its side | Two-column start screen; the smallest iPhone fits without scrolling too |
| Text said "Click", "Z rewinds" on a phone | Wording follows mouse or finger |
| When a pond ended, the card came up right under a tapping finger, which could press a button | Taps in the first 0.45 s are ignored |
| Arrows to the goal could hide behind the controls | They keep clear of them, and of the Dynamic Island |
| Turning the phone would flash an empty pond | Redraws at once |
| Sound could stay silent after a call or app switch on iOS | Audio resumes on the next touch |
| Damaged saved data could stop the game from starting | Checked on load |
| The hurt flash flickered even with "reduce motion" on | Steady colour instead |
| `again()` used a field that never existed (`kind0`; harmless) | Removed |
| Rules were only hinted at | How to play / About us |

## Worth knowing

- **Colour.** Smaller ones are pale green, larger ones red. They also differ in brightness and outline (larger ones are jagged), so colour is not the only cue, but it has not been tried with a colour-blind player.
- **Similar games.** The prototype's own description places it "in the spirit of Osmos". The idea is common and the artwork is its own, but don't name Osmos in the store text.

## After the owner's test on an iPhone, 2026-12-28

| Found | Change |
|---|---|
| After losing you couldn't choose another difficulty. "Ease to ..." only showed after losing the same pond twice | The same difficulty chooser on the pause card and on every end card |
| Steering could only be changed by leaving the pond | Also on the pause card |
| The goal was small print under the pond's name | A picture and a few words, first large, then in the corner |
| A dotted ring meant "fill this" in one goal and "this is the largest" in another | The largest one wears a crown |
| The arrow to the sleeper showed a star | It shows the sleeper. The crown has an arrow too |
| The footer took room during play, and could be tapped by mistake | Away during play |
| How to play / About us was a faint link | A button on the start screen, and only there |
