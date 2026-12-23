sw_vers; mkdir -p /tmp/tp/T.app/Contents/MacOS; cd /tmp/tp; S="$GITHUB_WORKSPACE/scripts/mac-probe"
(brew install --quiet blackhole-2ch switchaudio-osx >/dev/null 2>&1; sudo killall coreaudiod; sleep 3; SwitchAudioSource -t input -s "BlackHole 2ch") &
defaults write com.apple.HIToolbox AppleDictationAutoEnable -int 1; defaults write com.apple.assistant.support "Dictation Enabled" -bool true; defaults write com.apple.speech.recognition.AppleSpeechRecognition.prefs DictationIMIntroMessagePresented -bool true; killall cfprefsd
clang -fobjc-arc -w -framework AppKit -o T.app/Contents/MacOS/T "$S/app.m"
plutil -create xml1 T.app/Contents/Info.plist; for k in "CFBundleExecutable T" "CFBundleIdentifier org.t.t" "CFBundleName T" "CFBundlePackageType APPL" "NSPrincipalClass NSApplication"; do plutil -insert ${k% *} -string ${k#* } T.app/Contents/Info.plist; done; codesign -f -s - T.app 2>/dev/null
wait; open T.app; sleep 64; cat app.txt
for m in "-[NSApplication startDictation:]" "-[NSApplication stopDictation:]" "-[NSDictationManager dictationItemSelected:]" "-[NSTextInputContext _stopDictation:]"; do echo "== $m"; lldb -b -o "b main" -o run -o "disassemble -n '$m'" T.app/Contents/MacOS/T 2>&1 | grep -E "bl |b  |adrp.*;|; " | cut -c1-200 | tail -30; done
