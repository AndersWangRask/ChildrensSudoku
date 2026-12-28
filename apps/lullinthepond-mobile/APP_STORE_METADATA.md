# App Store Metadata: Lull in the Pond

## What is left before submitting

Version 1.0.0 (4) was uploaded to TestFlight on 2026-12-28.

1. ~~Deploy the website, so that the privacy and support addresses below work.~~ Done 2026-12-28.
2. Go through "Check on a real iPhone" in `README.md` with the TestFlight build.
3. Fill in the text below, add the screenshots, and submit.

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
The whole game is inside the app and works in airplane mode. It collects nothing. The links in the footer and under "How to play / About us" open famerlo.com in Safari, after a parental gate.
