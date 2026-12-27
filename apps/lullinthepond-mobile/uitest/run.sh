#!/bin/bash
# Runs the UI tests on a simulator. Mac only; build the app for the simulator first (README.md).
# usage: uitest/run.sh "iPhone 18 Pro" [more simulators...]
# Screenshots and results: uitest/build/<simulator>/
set -e -o pipefail
cd "$(dirname "$0")"
APP=$(ls -d ../ios/build/dd/Build/Products/Release-iphonesimulator/*.app)
mkdir -p build
GEM_HOME="$(ls -d /opt/homebrew/Cellar/cocoapods/*/libexec | tail -1)" /opt/homebrew/opt/ruby/bin/ruby make-project.rb
for d in "$@"; do
  rm -rf "build/$d"; mkdir -p "build/$d"
  xcrun simctl bootstatus "$d" -b > /dev/null
  xcrun simctl install "$d" "$APP"
done
xcodebuild build-for-testing -project build/LullUITests.xcodeproj -scheme LullUITests -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath build/dd ARCHS=arm64 > build/build.log 2>&1 || { grep error: build/build.log; exit 1; }
RUN=$(ls build/dd/Build/Products/*.xctestrun)
FAIL=0; PIDS=()
for d in "$@"; do
  xcodebuild test-without-building -xctestrun "$RUN" -destination "platform=iOS Simulator,name=$d" \
    -resultBundlePath "build/$d/result.xcresult" > "build/$d/test.log" 2>&1 & PIDS+=($!)
done
for p in "${PIDS[@]}"; do wait "$p" || FAIL=1; done
for d in "$@"; do
  echo "== $d"; grep -E "^Test Case.*(passed|failed)|error:" "build/$d/test.log" || tail -5 "build/$d/test.log"
  xcrun xcresulttool export attachments --path "build/$d/result.xcresult" --output-path "build/$d/shots" > /dev/null || true
done
exit $FAIL
