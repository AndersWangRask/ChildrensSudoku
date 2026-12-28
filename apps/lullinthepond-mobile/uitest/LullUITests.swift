// Drives the installed app in a simulator, as a player would. Run with uitest/run.sh.
import XCTest

final class LullUITests: XCTestCase {
  let app = XCUIApplication(bundleIdentifier: "com.famerlo.lullinthepond")
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  var web: XCUIElement { app.webViews.firstMatch }

  override func setUp() {
    continueAfterFailure = false
    XCUIDevice.shared.orientation = .portrait
    app.launch()
    XCTAssertTrue(button("Play a new pond").waitForExistence(timeout: 20), "the start screen never came up")
  }
  override func tearDown() { XCUIDevice.shared.orientation = .portrait }

  func button(_ name: String) -> XCUIElement { web.buttons[name].firstMatch }
  // Buttons that stay pressed, such as the levels, are switches to iOS.
  func level(_ name: String) -> XCUIElement { web.switches[name].firstMatch }
  func text(_ part: String, in e: XCUIElement? = nil) -> XCUIElement {
    (e ?? app).staticTexts.matching(NSPredicate(format: "label CONTAINS %@", part)).firstMatch
  }
  func shot(_ name: String) {
    let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    a.name = name; a.lifetime = .keepAlways; add(a)
  }
  func turn(_ o: UIDeviceOrientation) { XCUIDevice.shared.orientation = o; sleep(2) }
  func tapPond(_ x: Double, _ y: Double) { web.coordinate(withNormalizedOffset: .init(dx: x, dy: y)).tap() }

  func testFierceCanBeRewoundAgainAndAgain() {
    level("Fierce").tap()
    XCTAssertTrue(text("Rewind as often as you like").waitForExistence(timeout: 5))
    shot("menu-fierce")
    button("Play a new pond").tap()
    for i in 0..<5 {
      tapPond(0.5, 0.35)
      XCTAssertTrue(button("Rewind").waitForExistence(timeout: 5), "round \(i)")
      button("Rewind").tap()
      XCTAssertTrue(text("Rewound a few seconds").waitForExistence(timeout: 5), "round \(i)")
    }
    shot("play-fierce")
  }

  func testChoicesAreKeptAfterTheAppIsClosed() {
    for name in ["Lively", "Gentle"] {
      level(name).tap(); sleep(1)
      app.terminate(); app.launch()
      XCTAssertTrue(button("Play a new pond").waitForExistence(timeout: 20))
      let part = name == "Lively" ? "Faster water" : "slowly enough to slip away"
      XCTAssertTrue(text(part).waitForExistence(timeout: 5), "\(name) was not remembered")
    }
  }

  func testTheGoalAndTheFooter() {
    let footer = web.links.matching(NSPredicate(format: "label CONTAINS 'Famerlo'")).firstMatch
    XCTAssertTrue(footer.isHittable)
    button("Play a new pond").tap()
    let goal = web.staticTexts.matching(NSPredicate(format: "label MATCHES %@", "Be the largest|Fill the ring|Absorb the sleeper|Catch [0-9] stars")).firstMatch
    XCTAssertTrue(goal.waitForExistence(timeout: 5)); shot("goal")
    XCTAssertFalse(footer.exists, "no footer while playing")
    tapPond(0.5, 0.7); sleep(1); XCTAssertTrue(goal.exists); shot("goal-small")
    button("Pause").tap(); XCTAssertTrue(footer.waitForExistence(timeout: 5)); XCTAssertTrue(footer.isHittable)
  }

  func testAnotherDifficultyFromThePauseCard() {
    level("Gentle").tap(); button("Play a new pond").tap(); tapPond(0.5, 0.35); button("Pause").tap()
    XCTAssertTrue(level("Drowsy").waitForExistence(timeout: 5)); level("Drowsy").tap()
    XCTAssertTrue(button("New pond").isHittable); XCTAssertTrue(button("Start screen").isHittable); shot("pause")
    button("New pond").tap(); tapPond(0.5, 0.35); button("Pause").tap()
    XCTAssertTrue(text("Drowsy pond").waitForExistence(timeout: 5))
  }

  func testLeavingTheAppPausesThePond() {
    button("Play a new pond").tap(); tapPond(0.5, 0.35)
    XCUIDevice.shared.press(.home); sleep(2); app.activate()
    XCTAssertTrue(button("Carry on").waitForExistence(timeout: 10))
    shot("paused"); button("Carry on").tap()
    XCTAssertTrue(button("Pause").waitForExistence(timeout: 5))
  }

  func testTurningTheDevice() {
    button("Play a new pond").tap(); tapPond(0.5, 0.35)
    for (o, n) in [(UIDeviceOrientation.landscapeLeft, "landscape"), (.portrait, "portrait")] {
      turn(o); shot("play-\(n)")
      XCTAssertTrue(button("Pause").isHittable, n); XCTAssertTrue(button("Rewind").isHittable, n)
    }
  }

  func testParentalGatePortrait() { gate(.portrait, "portrait") }
  func testParentalGateLandscape() { gate(.landscapeLeft, "landscape") }

  // Wrong answer: stays shut. Cancel: goes nowhere. Right answer: opens the site.
  func gate(_ o: UIDeviceOrientation, _ name: String) {
    safari.terminate(); turn(o)
    openGate(); shot("gate-\(name)")
    let field = app.textFields["Answer"]
    for b in ["Cancel", "Continue"] { XCTAssertTrue(app.buttons[b].firstMatch.isHittable, "\(b) can't be reached, \(name)") }
    field.typeText("1"); press("Continue")
    XCTAssertTrue(text("Not quite").waitForExistence(timeout: 5)); shot("gate-wrong-\(name)")
    XCTAssertEqual(app.state, .runningForeground)
    press("Cancel"); XCTAssertTrue(field.waitForNonExistence(timeout: 5))
    XCTAssertEqual(app.state, .runningForeground, "Cancel must not open anything")

    openGate(); app.textFields["Answer"].typeText(String(answer())); press("Continue")
    XCTAssertTrue(safari.wait(for: .runningForeground, timeout: 15), "the right answer must open the site")
    app.activate()
    XCTAssertTrue(button("Play a new pond").waitForExistence(timeout: 20))
  }
  func press(_ label: String) { app.buttons[label].firstMatch.tap() }
  func openGate() {
    web.links.matching(NSPredicate(format: "label CONTAINS 'Famerlo'")).firstMatch.tap()
    XCTAssertTrue(app.textFields["Answer"].waitForExistence(timeout: 10), "the link must ask a grown-up first")
    sleep(1)
  }
  func answer() -> Int {
    let n = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]
    let q = text("What is").label.components(separatedBy: "What is ")[1].replacingOccurrences(of: "?", with: "").split(separator: " ").map(String.init)
    return n.firstIndex(of: q[0])! * n.firstIndex(of: q[2])!
  }
}
