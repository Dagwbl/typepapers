sw_vers; mkdir -p /tmp/tp/run /tmp/tp/prof/extensions /tmp/tp/data; cd /tmp/tp; S="$GITHUB_WORKSPACE/scripts/mac-probe"; cp "$S/paper.pdf" .
(brew install --quiet blackhole-2ch switchaudio-osx >/dev/null 2>&1; sudo killall coreaudiod; sleep 4; SwitchAudioSource -t input -s "BlackHole 2ch"; SwitchAudioSource -t output -s "BlackHole 2ch") &
curl -sL -o z.dmg https://download.zotero.org/client/release/11.0/Zotero-11.0.dmg; ls -la z.dmg; hdiutil attach -nobrowse -quiet -mountpoint /tmp/tp/dmg z.dmg; cp -R dmg/Zotero.app /Applications/
(cd "$GITHUB_WORKSPACE/addon" && zip -qrX "/tmp/tp/prof/extensions/typepapers@typepapers.local.xpi" .); (cd "$S/tester" && zip -qrX /tmp/tp/prof/extensions/t@t.local.xpi .)
cat > prof/user.js <<'P'
user_pref("extensions.autoDisableScopes",0);user_pref("extensions.enabledScopes",15);user_pref("extensions.zotero.firstRun2",false);user_pref("extensions.zotero.firstRunGuidance",false);user_pref("extensions.zotero.integration.libreoffice.skipInstallation",true);user_pref("app.update.enabled",false);user_pref("extensions.update.enabled",false);user_pref("extensions.zotero.useDataDir",true);user_pref("extensions.zotero.dataDir","/tmp/tp/data");
P
say -o say.aiff -f "$S/say.txt"; wait
shot(){ screencapture -x $1.png; sips -Z 1300 -s format jpeg -s formatOptions 50 $1.png --out $1.jpg >/dev/null; echo "SHOTBEGIN $1"; base64 -i $1.jpg | fold -w 400; echo SHOTEND; }
open -n -a /Applications/Zotero.app --args -profile /tmp/tp/prof -no-remote
for i in $(seq 1 700); do
  [ -f run/click ] && { rm run/click; sleep 1; shot ask; osascript -e 'tell application "System Events" to tell process "UserNotificationCenter" to click button "Allow" of window 1' 2>&1; }
  [ -f run/play ] && { rm run/play; afplay say.aiff & }
  [ -f run/want ] && { shot "$(cat run/want)"; ps ax -o command | grep "[T]ype Papers.app"; ls -laR $TMPDIR/typepapers-microphone* 2>/dev/null; rm run/want; }
  [ -f run/after ] && { rm run/after; echo "after leaving: processes $(pgrep -f 'MacOS/Type Papers' | wc -l) folders $(ls -d $TMPDIR/typepapers-microphone* 2>/dev/null | wc -l)"; }
  [ -f run/done ] && break; sleep .2; done
[ -f run/done ] || shot stuck
cat run/log.txt; find prof/typepapers-microphone | head -20; pkill -f Zotero.app/Contents/MacOS/zotero; sleep 12; echo "after quitting: processes $(pgrep -f 'MacOS/Type Papers' | wc -l) folders $(ls -d $TMPDIR/typepapers-microphone* 2>/dev/null | wc -l)"
grep -i "type papers\|typepapers\|microphone" run/errors.txt | head

echo "== why"; A="/tmp/tp/prof/typepapers-microphone/Type Papers.app"; codesign -dvv "$A" 2>&1 | head -8; plutil -p "$A/Contents/Info.plist" | grep -i "mic\|Exec\|Identifier\|UIEl"
log show --last 3m --predicate 'process=="tccd" and eventMessage contains "typepapers"' --style compact 2>/dev/null | cut -c1-600 | head -30
try(){ echo "== shell $1"; tccutil reset Microphone org.typepapers.microphone; F=/tmp/tp/f$1; mkdir -p $F; touch $F/alive; shift; open "$@" --args $F; for i in 1 2 3 4 5 6; do sleep 1; touch $F/alive; cat $F/state; echo; done; osascript -e 'tell application "System Events" to tell process "UserNotificationCenter" to get name of every button of window 1' 2>&1;  osascript -e 'tell application "System Events" to tell process "UserNotificationCenter" to click button "Allow" of window 1' 2>&1; sleep 1; cat $F/state; ls $F; }
try 1 -g -n "$A"; sleep 11; try 2 -g "$A"
