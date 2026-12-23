sw_vers; uname -m; mkdir -p /tmp/tp; cd /tmp/tp
shot(){ screencapture -x $1.png; sips -Z 1300 -s format jpeg -s formatOptions 50 $1.png --out $1.jpg >/dev/null; echo "SHOTBEGIN $1"; base64 -i $1.jpg | fold -w 400; echo SHOTEND; }
brew install --quiet blackhole-2ch switchaudio-osx >/dev/null 2>&1; sudo killall coreaudiod; sleep 3; SwitchAudioSource -t input -s "BlackHole 2ch"; SwitchAudioSource -t output -s "BlackHole 2ch"
defaults write com.apple.HIToolbox AppleDictationAutoEnable -int 1
defaults write com.apple.assistant.support "Dictation Enabled" -bool true
defaults write com.apple.speech.recognition.AppleSpeechRecognition.prefs DictationIMIntroMessagePresented -bool true
defaults write com.apple.speech.recognition.AppleSpeechRecognition.prefs DictationIMAllowAudioDonation -bool false
killall cfprefsd; launchctl kickstart -k gui/$(id -u)/com.apple.assistantd 2>&1; launchctl kickstart -k gui/$(id -u)/com.apple.DictationIM 2>&1
say -o s.aiff "Summer heat is a growing concern in many cities. Paved streets store heat during the day."
echo "" > a.txt; open -a TextEdit a.txt; sleep 4
osascript -e 'tell application "System Events" to tell process "TextEdit"
 set frontmost to true
 get name of every menu item of menu 1 of menu bar item "Edit" of menu bar 1
end tell' 2>&1
osascript -e 'tell application "System Events" to tell process "TextEdit" to click (first menu item of menu 1 of menu bar item "Edit" of menu bar 1 whose name contains "Dictation")' 2>&1
sleep 3; shot one; ps ax -o pid,comm | grep -i "dictat\|speech\|assistant" 
osascript -e 'tell application "System Events" to get {name, name of every window} of (every process whose (count of windows) > 0)' 2>&1
osascript -e 'tell application "System Events" to tell process "DictationIM" to get entire contents of window 1' 2>&1 | head -5
osascript -e 'tell application "System Events" to key code 36' ; sleep 2; shot two
afplay s.aiff; sleep 4; shot three
osascript -e 'tell application "TextEdit" to get text of document 1' 2>&1
log show --last 40s --predicate 'process contains[c] "dictation" or process=="localspeechrecognition" or process=="corespeechd"' --style compact 2>/dev/null | grep -i "error\|fail\|denied\|unavail\|asset\|start" | cut -c1-260 | tail -25
