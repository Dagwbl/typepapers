sw_vers; mkdir -p /tmp/tp/run /tmp/tp/prof/extensions /tmp/tp/data; cd /tmp/tp; S="$GITHUB_WORKSPACE/scripts/mac-probe"; cp "$S/paper.pdf" .
(brew install --quiet blackhole-2ch switchaudio-osx >/dev/null 2>&1; sudo killall coreaudiod; sleep 4; SwitchAudioSource -t input -s "BlackHole 2ch"; SwitchAudioSource -t output -s "BlackHole 2ch") &
curl -sL -o z.dmg https://download.zotero.org/client/release/11.0/Zotero-11.0.dmg; ls -la z.dmg; hdiutil attach -nobrowse -quiet -mountpoint /tmp/tp/dmg z.dmg; cp -R dmg/Zotero.app /Applications/
(cd "$GITHUB_WORKSPACE/addon" && zip -qrX "/tmp/tp/prof/extensions/typepapers@typepapers.local.xpi" .); (cd "$S/tester" && zip -qrX /tmp/tp/prof/extensions/t@t.local.xpi .)
cat > prof/user.js <<'P'
user_pref("extensions.autoDisableScopes",0);user_pref("extensions.enabledScopes",15);user_pref("extensions.zotero.firstRun2",false);user_pref("extensions.zotero.firstRunGuidance",false);user_pref("extensions.zotero.integration.libreoffice.skipInstallation",true);user_pref("app.update.enabled",false);user_pref("extensions.update.enabled",false);user_pref("extensions.zotero.useDataDir",true);user_pref("extensions.zotero.dataDir","/tmp/tp/data");
P
say -o say.aiff -f "$S/say.txt"; wait
shot(){ screencapture -x $1.png; sips -Z 1300 -s format jpeg -s formatOptions 50 $1.png --out $1.jpg >/dev/null; echo "SHOTBEGIN $1"; base64 -i $1.jpg | fold -w 400; echo SHOTEND; }
PROF="$HOME/Library/Application Support/Zotero/Profiles/abcd.default"; mkdir -p "$(dirname "$PROF")"; mv prof "$PROF"
open -n -a /Applications/Zotero.app --args -profile "$PROF" -no-remote
for i in $(seq 1 700); do
  [ -f run/click ] && { rm run/click; sleep 1; shot ask; osascript -e 'tell application "System Events" to tell process "UserNotificationCenter" to click button "Allow" of window 1' 2>&1; }
  [ -f run/play ] && { rm run/play; afplay say.aiff & }
  [ -f run/want ] && { shot "$(cat run/want)"; ps ax -o command | grep "[T]ype Papers.app"; ls -laR $TMPDIR/typepapers-microphone* 2>/dev/null; rm run/want; }
  [ -f run/after ] && { rm run/after; echo "after leaving: processes $(pgrep -f 'MacOS/Type Papers' | wc -l) folders $(ls -d $TMPDIR/typepapers-microphone* 2>/dev/null | wc -l)"; }
  [ -f run/done ] && break; sleep .2; done
[ -f run/done ] || shot stuck
cat run/log.txt; ls "$PROF/typepapers-microphone"; pkill -f Zotero.app/Contents/MacOS/zotero; sleep 12; echo "after quitting: processes $(pgrep -f 'MacOS/Type Papers' | wc -l) folders $(ls -d $TMPDIR/typepapers-microphone* 2>/dev/null | wc -l)"
grep -i "type papers\|typepapers\|microphone" run/errors.txt | head

echo "== same helper, two places"; A="$PROF/typepapers-microphone/Type Papers.app"
try(){ echo "-- $1"; mkdir -p "$1" /tmp/tp/f; touch /tmp/tp/f/alive; cp -R "$A" "$1/"; plutil -replace CFBundleIdentifier -string "$2" "$1/Type Papers.app/Contents/Info.plist"; codesign -f -s - "$1/Type Papers.app" 2>&1; open -g -n "$1/Type Papers.app" --args /tmp/tp/f; sleep 3; cat /tmp/tp/f/state; echo; sleep 9; }
try /tmp/tp/place org.typepapers.placeone; try "$HOME/Library/Application Support/place" org.typepapers.placetwo
