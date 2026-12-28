# App Store Metadata: Lull in the Pond

## Status

Version 1.0.0 (4) was submitted for review on 2026-12-28. Apple asked for a screen recording and more information the same day (see Notes for App Review). No fault in the app was named. How to publish, step by step: `docs/app-store-release.md`.

For a new build: push to `main`, then `fdevman ios-release ChildrensSudoku apps/lullinthepond-mobile`.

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

Lull in the Pond is made by Famerlo, the family assistant for busy parents. A line at the bottom of the start, pause and end screens says so. That is the only advertising in the game, and it is away while you play.

## Promotional text (170 characters at most, can be changed without a review)
A calm little pond for kids and grown-ups. Puff, drift and grow at your own pace. Five difficulty levels, unlimited rewinds, no accounts and no in-app purchases.

## Keywords (100 characters at most)
calm,relax,drift,grow,absorb,bubble,water,frog,ambient,kids,family,offline,physics,puzzle,cozy

## Category
Primary: Games (subcategories Casual, Family)

## Age rating
4+. No violence, no web access, no user content, no chat.
**Advertising:** if the questionnaire asks whether the app has advertising, consider answering yes. The Famerlo footer promotes our own product, and our design guide calls it an advertisement.
Made for Kids: as for Fruit Sudoku, with age band 6–8 suggested. The rules it asks for are met: no third-party ads, no analytics, no purchases, and a parental gate on every link.

## Addresses
- Privacy policy: https://famerlo.com/lull-in-the-pond/privacy.html
- Support: https://famerlo.com/lull-in-the-pond/support.html

## Privacy details
Data collected: none. Settings and cleared ponds stay on the device.

## Export compliance
No encryption (`ITSAppUsesNonExemptEncryption` is false in `app.json`).

## Screenshots
In `store/screenshots/`, made by `node scripts/capture-lull-screenshots.mjs`:
- `iphone-6.9/`: 1320 x 2868
- `iphone-6.5/`: 1284 x 2778
- `iphone-6.3/`: 1206 x 2622. For the slot "iPhone 6.1" or 6.3"", which App Store Connect showed first (2026-12-28). It refuses the other sizes ("File dimensions are invalid")
- `ipad-13/`: 2064 x 2752

They show the page the app ships, drawn by Safari's engine at device size.

## Header (optional, shown on iOS 27 and later)
In `store/header/`, 3840 x 1646, PNG without transparency. Choose one:
- `a-crown.png`: you and the crowned one
- `b-title.png`: the same with the name
- `c-sleeper.png`: evening, with the sleeper and a star

Made by `node scripts/capture-lull-header.mjs`, followed by
`python3 -c "import sys;from PIL import Image;[Image.open(f).convert('RGB').save(f) for f in sys.argv[1:]]" apps/lullinthepond-mobile/store/header/*.png`.
It can be added or changed after release without a new version. Search Results is left empty on purpose: Apple then shows the screenshots.

## Notes for App Review
Asked for by Apple on 2026-12-28 (guideline 2.1, information needed). Fill in the brackets.

1. Recording: attached, from a physical device: [iPhone model], iOS [version]. It starts with launching the app and shows the typical flow. The app has no accounts, user-generated content or paid content.
2. Purpose and audience: Lull in the Pond is a calm, free game for children and families. The player is a small yellow drop that drifts in a pond, absorbs smaller drops and avoids larger ones. Each pond has one of four simple goals, shown as a picture and a few words. It offers relaxed play and practice in planning ahead, without countdowns, purchases or third-party ads. Players choose among five difficulty levels, and can rewind as often as they like after being swallowed.
3. Setup and access: No login, setup or sample files are needed. Choose a difficulty and tap "Play a new pond". Tap where you want to go, or hold to keep moving. Two fingers slow time, and pinching zooms. "Endless drift" is a mode without a goal. "How to play / About us" is on the start screen.
4. External services: None. The whole game is inside the app and works offline. It uses no data providers, authentication, payments, analytics, advertising networks or AI services, and collects no data. Links in the footer and on the "How to play / About us" page open our website, famerlo.com, in Safari, after a parental gate. The footer promotes our own product, Famerlo.
5. Regional differences: None. The app works the same in all regions. Its language is English.
6. Regulated industry or protected material: Not applicable. The game and its artwork are our own. It uses open-source software and two fonts, Fredoka and Nunito, under the SIL Open Font License.
7. In-App Purchase: None. The app is free and has nothing to buy.
