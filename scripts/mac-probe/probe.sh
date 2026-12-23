sw_vers; csrutil status; mkdir -p /tmp/tp; cd /tmp/tp; touch log.txt
osacompile -l JavaScript -o "/tmp/tp/Type Papers.app" "$GITHUB_WORKSPACE/scripts/mac-probe/recorder.js"; echo "osacompile $?"
A="/tmp/tp/Type Papers.app"; find "$A" -type f; plutil -p "$A/Contents/Info.plist"; codesign -dv --entitlements - "$A" 2>&1; codesign -v "$A"; echo "valid $?"; xattr -lr "$A" | head
DB="$HOME/Library/Application Support/com.apple.TCC/TCC.db"
sqlite3 "$DB" "select service,client,client_type,auth_value from access where service='kTCCServiceMicrophone'"; sqlite3 "$DB" ".schema access"
brew install --quiet blackhole-2ch switchaudio-osx 2>&1 | tail -3; sudo killall coreaudiod; sleep 4
SwitchAudioSource -a; SwitchAudioSource -t input -s "BlackHole 2ch"; SwitchAudioSource -t output -s "BlackHole 2ch"
say -o /tmp/tp/say.aiff "Deep underground mines expose workers and equipment to high rock temperatures. Ventilation and refrigeration account for a large share of the energy."
echo "== without permission"; open -g -j "$A"; echo "open $?"; sleep 11; cat log.txt; screencapture -x shot.png && ls -la shot.png
sqlite3 "$DB" "select service,client,client_type,auth_value,hex(csreq) from access where service='kTCCServiceMicrophone' order by last_modified desc limit 4"
pkill -f "Type Papers.app"; ps aux | grep -i "[t]ype papers"
echo "== with permission"; : > log.txt; rm -f sound.wav
for c in "$A" "/tmp/tp/Type Papers.app/Contents/MacOS/applet" "/private/tmp/tp/Type Papers.app/Contents/MacOS/applet"; do sqlite3 "$DB" "insert or replace into access(service,client,client_type,auth_value,auth_reason,auth_version,indirect_object_identifier,flags) values('kTCCServiceMicrophone','$c',1,2,2,1,'UNUSED',0)"; done; killall tccd; sleep 1
open -g -j "$A"; sleep 2; afplay say.aiff & sleep 9; cat log.txt; afinfo sound.wav; ls -la
python3 - <<'P'
import struct
d=open('/tmp/tp/sound.wav','rb').read();i=d.find(b'data');a=struct.unpack('<%dh'%((len(d)-i-8)//2),d[i+8:i+8+(len(d)-i-8)//2*2]);n=8000
print(i,[max(map(abs,a[k:k+n]),default=0) for k in range(0,len(a),n)])
P
log show --last 1m --predicate 'process=="tccd" and eventMessage contains[c] "microphone"' --style compact 2>/dev/null | tail -15 | cut -c1-400
