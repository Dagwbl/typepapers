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
for m in methods watch; do clang -fobjc-arc -w -framework AppKit -o $m "$S/$m.m"; done; ./methods | grep -v "UI\[" | head -90; ./watch > watch.txt & 
PROF="$HOME/Library/Application Support/Zotero/Profiles/abcd.default"; mkdir -p "$(dirname "$PROF")"; mv prof "$PROF"
open -n -a /Applications/Zotero.app --args -profile "$PROF" -no-remote
for i in $(seq 1 700); do
  [ -f run/click ] && { rm run/click; sleep 1; shot ask; osascript -e 'tell application "System Events" to tell process "UserNotificationCenter" to click button "Allow" of window 1' 2>&1; }
  [ -f run/play ] && { rm run/play; afplay say.aiff & }
  [ -f run/want ] && { shot "$(cat run/want)"; ps ax -o command | grep "[T]ype Papers.app"; ls -laR $TMPDIR/typepapers-microphone* 2>/dev/null; rm run/want; }
  [ -f run/away ] && { rm run/away; open -a Finder; sleep 1.5; open -a Zotero; }
  [ -f run/after ] && { rm run/after; echo "after leaving: processes $(pgrep -f 'MacOS/Type Papers' | wc -l) folders $(ls -d $TMPDIR/typepapers-microphone* 2>/dev/null | wc -l)"; }
  [ -f run/done ] && break; sleep .2; done
[ -f run/done ] || shot stuck
cat run/log.txt; tail -1 "$PROF/user.js"; grep -i typepapers run/errors.txt | head -5
cat watch.txt
sudo log show --last 100s --info --debug --predicate 'process=="DictationIM" or process=="zotero" or process=="assistantd" or process=="localspeechrecognition"' --style compact > d.txt 2>&1; wc -l d.txt; grep -i dictation d.txt | grep -i "zotero\[\|start\|stop\|cancel\|end\|error\|fail" | grep -v "xpc:conn\|cfprefs" | cut -c12-300 | head -70
echo; grep -i "error\|fail" d.txt | grep -v "xpc\|cfprefs" | cut -c12-300 | sort -u -k4 | head -25
