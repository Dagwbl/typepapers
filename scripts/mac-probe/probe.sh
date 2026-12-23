sw_vers; mkdir -p /tmp/tp; cd /tmp/tp; touch log.txt
A="$HOME/Library/Application Support/Type Papers/Type Papers.app"; mkdir -p "$(dirname "$A")"
osacompile -l JavaScript -o "$A" "$GITHUB_WORKSPACE/scripts/mac-probe/recorder.js"
P="$A/Contents/Info.plist"; mv "$A/Contents/MacOS/applet" "$A/Contents/MacOS/Type Papers"
plutil -replace CFBundleExecutable -string "Type Papers" "$P"; plutil -replace CFBundleIdentifier -string org.typepapers.microphone "$P"; plutil -replace LSUIElement -bool true "$P"
plutil -replace NSMicrophoneUsageDescription -string "Type Papers listens while you practice speaking. Your voice stays on this Mac." "$P"
echo "codesign with no developer tools:"; DEVELOPER_DIR=/nonexistent codesign -f -s - "$A"; echo "sign $?"; codesign -v "$A"; echo "valid $?"; codesign -d -r- "$A" 2>&1 | tail -2
DB="$HOME/Library/Application Support/com.apple.TCC/TCC.db"
brew install --quiet blackhole-2ch switchaudio-osx >/dev/null 2>&1; sudo killall coreaudiod; sleep 4
SwitchAudioSource -t input -s "BlackHole 2ch"; SwitchAudioSource -t output -s "BlackHole 2ch"
say -o say.aiff "Deep underground mines expose workers and equipment to high rock temperatures. Ventilation and refrigeration account for a large share of the energy."
echo "== prompt, then allow by click"; open -g "$A"; sleep 4
screencapture -x shot.png; sips -Z 1100 -s format jpeg -s formatOptions 45 shot.png --out shot.jpg >/dev/null; echo SHOTBEGIN; base64 -i shot.jpg | fold -w 400; echo SHOTEND
osascript -e 'tell application "System Events" to tell process "UserNotificationCenter" to click button "Allow" of window 1' 2>&1 || osascript -e 'tell application "System Events" to get name of every process whose visible is true' 2>&1
sleep 2; afplay say.aiff & sleep 4; pid=$(pgrep -f "MacOS/Type Papers"); sample $pid 1 2>/dev/null | sed -n '/Call graph/,/Total number/p' | head -45 | cut -c1-170; sleep 6; cat log.txt
sqlite3 "$DB" "select service,client,client_type,auth_value,length(csreq) from access where service='kTCCServiceMicrophone' and client like '%ype%'"
afinfo sound.wav | grep -E "duration|bytes"
python3 - <<'P'
import struct
d=open('/tmp/tp/sound.wav','rb').read();n=(len(d)-4096)//2;a=struct.unpack('<%dh'%n,d[4096:4096+n*2]);k=8000
print([max(map(abs,a[i:i+k]),default=0) for i in range(0,len(a),k)])
P
pkill -f "MacOS/Type Papers"; echo "== second start"; : > log.txt; rm -f sound.wav; open -g "$A"; sleep 1.5; afplay say.aiff & sleep 5; head -30 log.txt
