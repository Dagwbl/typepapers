sw_vers; mkdir -p /tmp/tp; cd /tmp/tp; touch log.txt
A="$HOME/Library/Application Support/Type Papers/Type Papers.app"; mkdir -p "$(dirname "$A")"
osacompile -l JavaScript -o "$A" "$GITHUB_WORKSPACE/scripts/mac-probe/recorder.js"
P="$A/Contents/Info.plist"; mv "$A/Contents/MacOS/applet" "$A/Contents/MacOS/Type Papers"
plutil -replace CFBundleExecutable -string "Type Papers" "$P"; plutil -replace CFBundleIdentifier -string org.typepapers.microphone "$P"; plutil -replace LSUIElement -bool true "$P"
plutil -replace NSMicrophoneUsageDescription -string "Type Papers listens while you practice speaking. Your voice stays on this Mac." "$P"
codesign -f -s - "$A"; echo "sign $?"
for b in "Don’t Allow" "Allow"; do echo "== $b"; : > log.txt; tccutil reset Microphone org.typepapers.microphone; open -g "$A" --args "/tmp/a b/dir"; sleep 5
osascript -e 'tell application "System Events" to tell process "UserNotificationCenter" to get name of every button of window 1' 2>&1
osascript -e "tell application \"System Events\" to tell process \"UserNotificationCenter\" to click button \"$b\" of window 1" 2>&1
sleep 10; cat log.txt; done
