# App Store Metadata: Lull in the Pond

## What is left before submitting

1. **Deploy the website**, so that the privacy and support addresses below work.
2. **Merge the branch `lull-in-the-pond` into `main`** and push: the release script builds from GitHub, from `main` unless `--branch` says otherwise.
3. **Create the app in App Store Connect**: register the bundle ID `com.famerlo.lullinthepond`, then Apps → + → New App. This also shows whether the name is free.
4. `fdevman ios-release ChildrensSudoku apps/lullinthepond-mobile`
5. Go through "Check on a real iPhone" in `README.md` with the TestFlight build.
6. Fill in the text below, add the screenshots, and submit.

## Name
Lull in the Pond

## Subtitle (30 characters at most)
Drift, grow, take it easy

## Description
You are a small yellow drop in a quiet pond. Give a little puff, and drift. Absorb what is smaller than you and grow. Stay clear of what is larger, until you are large enough to turn around.

Every pond is new: slow currents, shoals, stepping stones, sleeping giants, night water where you only light up what is close, and frogs leaping between lily pads.

- Five difficulty levels, from Drowsy, where nothing can swallow you, to Fierce
- Endless drift, with nothing to win or lose
- Rewind a few seconds when it goes wrong
- Slow time down whenever you want to think
- No countdowns, no accounts, no in-app purchases, no third-party ads
- Works offline
- iPhone and iPad, upright or on its side

HOW TO PLAY
Tap where you want to go. Each puff costs a little of you, so drift as much as you can. Hold to keep puffing. Two fingers slow time, and pinching zooms.

Lull in the Pond is made by Famerlo, the family assistant for busy parents. A line at the bottom of the screen says so. That is the only advertising in the game.

## Keywords (100 characters at most)
calm,relax,drift,grow,absorb,bubble,water,frog,ambient,kids,family,offline,physics,puzzle,cozy

## Category
Primary: Games (subcategories Casual, Family)

## Age rating
4+. No violence, no web access, no user content, no chat.
**Advertising:** if the questionnaire asks whether the app has advertising, consider answering yes. The Famerlo footer promotes our own product, and our design guide calls it an advertisement.
Made for Kids: as for Fruit Sudoku, with age band 6–8 suggested. The rules it asks for are met: no third-party ads, no analytics, no purchases, and a parental gate on every link.

## Addresses
- Privacy policy: https://famerlo.com/lull-in-the-pond/privacy.html (**not live until deployed**)
- Support: https://famerlo.com/lull-in-the-pond/support.html (**not live until deployed**)

## Privacy details
Data collected: none. Settings and cleared ponds stay on the device.

## Export compliance
No encryption (`ITSAppUsesNonExemptEncryption` is false in `app.json`).

## Screenshots
In `store/screenshots/`, made by `node scripts/capture-lull-screenshots.mjs`:
- `iphone-6.9/`: 1320 x 2868
- `ipad-13/`: 2064 x 2752

They show the page the app ships, drawn by Safari's engine at device size.

## Notes for App Review
The whole game is inside the app and works in airplane mode. It collects nothing. The links in the footer and under "How to play / About us" open famerlo.com in Safari, after a parental gate.
