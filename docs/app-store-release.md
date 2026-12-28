# Publishing an iOS app on the App Store

The whole way from a finished game to "Submitted for Review", in the order that avoids waiting. Written after Lull in the Pond (submitted 2026-12-28), including what surprised us. App Store Connect changes often: trust what the page says over this document, and correct it here.

- Building and signing on the Mac Mini: famerlo-devman `docs/020 - Mac Mini Build Host.md`
- Store text and answers for each app: `apps/<game>-mobile/APP_STORE_METADATA.md`. Copy Lull's as a template

## What surprised us

| Surprise | What to do |
|---|---|
| A signed build fails until the app exists in App Store Connect, even with `--no-upload` | Do step 1 first. Only the account owner can do it, so ask early |
| The bundle ID is registered on another site than the app | developer.apple.com, not App Store Connect (step 1) |
| Apple needs privacy and support pages that are live | Deploy the website before submitting (step 2) |
| iPhone screenshots refused: "File dimensions are invalid" | The files were fine, but in the wrong slot. The page opened on **iPhone 6.1" or 6.3"**, not on 6.9". Read the sizes under the slot and match them (step 5) |
| New asset slots: Header and Search Results | Optional. Make a header, leave Search Results empty (step 5) |
| Nowhere to upload the app icon | There is no such place. It comes from the build, and shows once a build is attached (step 6) |
| Promotional Text and Copyright fields | Have both ready (step 4) |
| Pricing must be set, also for a free app | Price schedule with 0.00 (step 7) |
| First submission sent back within hours: "Guideline 2.1 - Information Needed - New App Submission". No fault in the app was named | Have the recording and the seven answers ready before submitting (step 8) |
| Expo patch releases made `expo-doctor` fail, which stops every release | `npx expo install --fix` in each mobile app. They share one React Native, so test the other apps too |
| A bug that only showed on the second end screen | Tests must go through each screen after every other, not once from a fresh start. A person playing on a real phone found it |

## 1. Create the app (account owner, 10 minutes)

1. **Bundle ID**: https://developer.apple.com/account/resources/identifiers/list → + → App IDs → App. Explicit, `com.famerlo.<game>`, the same as `ios.bundleIdentifier` in `app.json`. No capabilities unless the app uses them.
2. **App**: https://appstoreconnect.apple.com/apps → + → New App. iOS, name, language, the bundle ID (it can take a minute to appear), any SKU, Full Access. This also shows whether the name is free, so do it before drawing anything with the name on it.

No price words such as "free" in name, subtitle or keywords.

## 2. Website

Build and deploy it, with `privacy.html` and `support.html` (with a way to contact us). Check that both open without signing in. They must stay up: Apple opens them during review, and the app links to them.

## 3. Build and TestFlight

1. Run all tests, then the UI tests in a simulator on an iPhone **and** an iPad, upright and on the side. In Lull they showed that the keypad covered the parental gate's buttons on an iPhone on its side.
2. Commit and push. The release script builds `main` from GitHub, not the local folder.
3. `fdevman ios-release ChildrensSudoku apps/<game>-mobile`, from WSL at home with the Mac Mini on. It takes a few minutes and picks the build number. A new app starts at build 2.
4. After 5 to 30 minutes: App Store Connect → TestFlight → Internal Testing → a group with yourself in it.
5. Play it on a real iPhone, several rounds without closing the app: win, lose, pause, leave and return, silent mode, haptics, links.

On the Mac, build one app at a time in the same clone ("database is locked" otherwise). If names don't resolve ("Couldn't resolve host name"), check that Ethernet has a DNS server: `networksetup -getdnsservers Ethernet`.

## 4. Text

| Field | Limit | Notes |
|---|---|---|
| Name, Subtitle | 30 each | |
| Promotional Text | 170 | Optional. The only text that can change without a review |
| Description | 4,000 | Don't name other companies' games |
| Keywords | 100 | Comma-separated, no spaces. Don't repeat words from the name |
| Copyright | | Year and legal owner, without ©: `2026 <owner>`. The same owner for every app |
| Support and Privacy URL | | From step 2 |
| Notes for review | | How to reach everything, that it works offline, where links go |

## 5. Pictures

No transparency anywhere: JPEG, or PNG in RGB. Up to 10 screenshots per slot.

| Slot | Size (upright) | Lull's folder in `store/` |
|---|---|---|
| iPhone 6.1" or 6.3" (the one shown first) | 1206 x 2622 or 1179 x 2556 | `screenshots/iphone-6.3` |
| iPhone 6.5" | 1284 x 2778 or 1242 x 2688 | `screenshots/iphone-6.5` |
| iPhone 6.9" | 1320 x 2868, 1290 x 2796 or 1260 x 2736 | `screenshots/iphone-6.9` |
| iPad 13" | 2064 x 2752 | `screenshots/ipad-13` |
| Header (optional) | 3840 x 1646 PNG. Keep what matters in the middle 1646 x 661 | `header` |

- Make all sizes at once: `scripts/capture-lull-screenshots.mjs` and `scripts/capture-lull-header.mjs` are the pattern.
- Other slots are under **View All Sizes in Media Manager**. Apple's list: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/
- That list also has a size for iPhone Duo, which may become required in April 2027. Check it for the next app.
- Header and Search Results show on iOS 27 and later, and can be added after release without a new version. Without a Search Results picture, Apple shows the screenshots there, which says more about an unknown game.
- Retake the screenshots when the look of the game changes.

## 6. Build and icon

On the version page: **Build → Add Build**, choose the tested one, Save. The icon then appears next to it. The placeholder at the top of the page may stay until later. The icon is `assets/icon.png`, 1024 x 1024, set as `icon` in `app.json`.

## 7. The other pages

- **Pricing and Availability**: Add Pricing → base country → **0.00** → Confirm. Then choose countries; some, such as mainland China, may ask for extra papers for games.
- **App Privacy**: Data Not Collected, as long as that is true.
- **Age rating**: a questionnaire. Our Famerlo footer is advertising for our own product, so consider yes if asked about advertising.
- **Made for Kids**: part of the age rating, with an age band. It may not be possible to undo after approval. It requires a parental gate on every link out, and no third-party ads or analytics.
- **Export compliance**: answered by `ITSAppUsesNonExemptEncryption: false` in `app.json`.
- **Trader status (EU)**: a legal declaration by the account owner, who must decide it. Traders' contact details are shown in the EU.

## 8. Have the review material ready

Apple asked for this after Lull's first submission (2026-12-28), and not for Fruit Sudoku. Put it in from the start, under **App Review Information**: the answers in Notes, the video as an attachment.

**A screen recording from a real device**, not a simulator, on the latest iOS, 1 to 2 minutes. It must begin with launching the app.
1. Update iOS, install the build that is submitted, turn on Do Not Disturb.
2. Start recording from Control Center, go to the Home Screen, open the app from its icon.
3. Show How to play, a whole round, the main controls, pause, and changing the difficulty.
4. Show the parental gate: a wrong answer, then the right one, and the website opening.
5. If the app has accounts, content made by users, or purchases, those must be shown too.

**Test on every kind of device the app supports.** Apple asks for real ones. An app with `supportsTablet` needs an iPad. TestFlight is not allowed for children under 13 (Apple's TestFlight terms), so an adult tests, with their own account. One tester can use up to 30 devices, so an iPad needs no extra user in App Store Connect.

**Seven answers.** Lull's are in `apps/lullinthepond-mobile/APP_STORE_METADATA.md`, under Notes for App Review:
1. The recording: device and iOS version
2. Purpose, audience, and what it gives the player
3. How to get started. Login, if any
4. External services. Ours: none, and where the links go
5. Differences between regions
6. Regulated industry or other people's material. Mention font and software licences
7. What can be bought

## 9. Submit

**Add for Review**, then submit. Most reviews take a day or two. While waiting, leave the version as it is and the website up. If it is rejected, Apple says which guideline: note it in the table above, with what solved it.

If Apple asks for information: answer with **Reply to App Review** on their message, put the same text in Notes, and resubmit the same build. A new build is only needed when the app itself must change.
