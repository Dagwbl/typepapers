sw_vers; mkdir -p /tmp/tp/run /tmp/tp/prof/extensions /tmp/tp/data; cd /tmp/tp; S="$GITHUB_WORKSPACE/scripts/mac-probe"; cp "$S/paper.pdf" .
(brew install --quiet blackhole-2ch switchaudio-osx >/dev/null 2>&1; sudo killall coreaudiod; sleep 4; SwitchAudioSource -t input -s "BlackHole 2ch"; SwitchAudioSource -t output -s "BlackHole 2ch") &
curl -sL -o z.dmg https://download.zotero.org/client/release/11.0/Zotero-11.0.dmg; ls -la z.dmg; hdiutil attach -nobrowse -quiet -mountpoint /tmp/tp/dmg z.dmg; cp -R dmg/Zotero.app /Applications/
(cd "$GITHUB_WORKSPACE/addon" && zip -qrX "/tmp/tp/prof/extensions/typepapers@typepapers.local.xpi" .); (cd "$S/tester" && zip -qrX /tmp/tp/prof/extensions/t@t.local.xpi .)
cat > prof/user.js <<'P'
user_pref("extensions.autoDisableScopes",0);user_pref("extensions.enabledScopes",15);user_pref("extensions.zotero.firstRun2",false);user_pref("extensions.zotero.firstRunGuidance",false);user_pref("extensions.zotero.integration.libreoffice.skipInstallation",true);user_pref("app.update.enabled",false);user_pref("extensions.update.enabled",false);user_pref("extensions.zotero.useDataDir",true);user_pref("extensions.zotero.dataDir","/tmp/tp/data");
P
cat "$S/settings.js" >> prof/user.js
for k in 'com.apple.HIToolbox AppleDictationAutoEnable -int 1' 'com.apple.assistant.support Dictation\ Enabled -bool true' 'com.apple.speech.recognition.AppleSpeechRecognition.prefs DictationIMIntroMessagePresented -bool true'; do eval defaults write $k; done; killall cfprefsd
say -o say.aiff -f "$S/say.txt"; wait
shot(){ screencapture -x $1.png; sips -Z 1000 -s format jpeg -s formatOptions 50 $1.png --out $1.jpg >/dev/null; echo "SHOTBEGIN $1"; base64 -i $1.jpg | fold -w 400; echo SHOTEND; }
PROF="$HOME/Library/Application Support/Zotero/Profiles/abcd.default"; mkdir -p "$(dirname "$PROF")"; mv prof "$PROF"
open -n -a /Applications/Zotero.app --args -profile "$PROF" -no-remote
for i in $(seq 1 700); do
  [ -f run/click ] && { rm run/click; sleep 1; shot ask; osascript -e 'tell application "System Events" to tell process "UserNotificationCenter" to click button "Allow" of window 1' 2>&1; }
  [ -f run/play ] && { rm run/play; afplay say.aiff & }
  [ -f run/want ] && { shot "$(cat run/want)"; ps ax -o command | grep "[T]ype Papers.app"; ls -laR $TMPDIR/typepapers-microphone* 2>/dev/null; rm run/want; }
  [ -f run/ok ] && { rm run/ok; osascript -e 'set o to ""
tell application "System Events"
repeat with p in (every process)
try
repeat with w in windows of p
set o to o & name of p & ":" & (name of every button of w as text) & "; "
if exists button "OK" of w then
click button "OK" of w
set o to o & "CLICKED; "
end if
end repeat
end try
end repeat
end tell
o' > clicks.txt 2>&1; }
  [ -f run/away ] && { rm run/away; open -a Finder; sleep 1.5; open -a Zotero; }
  [ -f run/after ] && { rm run/after; echo "after leaving: processes $(pgrep -f 'MacOS/Type Papers' | wc -l) folders $(ls -d $TMPDIR/typepapers-microphone* 2>/dev/null | wc -l)"; }
  [ -f run/done ] && break; sleep .2; done
[ -f run/done ] || shot stuck
cat run/log.txt; cat clicks.txt 2>/dev/null; tail -1 "$PROF/user.js"; grep -i typepapers run/errors.txt | head -5
sudo log show --last 100s --info --debug --predicate 'process=="DictationIM" or process=="assistantd" or process=="localspeechrecognition"' --style compact > d.txt 2>&1; wc -l d.txt; grep "DSRGeneral" d.txt | cut -c12-260 | grep -i "start listening by\|skip\|cancel\|stop\|did not" | head -30
