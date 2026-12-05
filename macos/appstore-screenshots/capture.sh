#!/usr/bin/env bash
# Retake the App Store screenshots and build the promo images.
# Needs: app installed in /Applications and signed in, Music playing, screen unlocked.
set -euo pipefail
cd "$(dirname "$0")"
WW=${WW:-1100}; WH=${WH:-700}; PW=${PW:-2150}   # window size and its width inside the promo
X0=100; Y0=40
mkdir -p bin shots promo
[[ bin/click -nt tools/click.swift ]] || swiftc -O tools/click.swift -o bin/click
[[ bin/promo -nt tools/promo.swift ]] || swiftc -O tools/promo.swift -o bin/promo
[[ bin/wid   -nt tools/wid.swift   ]] || swiftc -O tools/wid.swift   -o bin/wid

open "/Applications/Last.fm Scrobbler.app"; sleep 3
osascript -e 'tell application "System Events" to tell process "LastFmScrobbler"' \
  -e "set position of window 1 to {$X0, $Y0}" -e "set size of window 1 to {$WW, $WH}" -e 'end tell'
sleep 2
WID=$(./bin/wid | awk 'NR==1{print $1}')
osascript -e 'tell application "Last.fm Scrobbler" to activate'; sleep 1
cap() { ./bin/click 200 $(( Y0 + $2 )); sleep 1; ./bin/click 200 $(( Y0 + $2 )); sleep 4; screencapture -x -o -l"$WID" "shots/$1.png"; }
cap monitor 126; cap history 156; cap stats 186; cap scrobbling 247; cap normalization 277

# rule editor with a live sample
./bin/click $((X0+WW-56)) $((Y0+74)); sleep 3
CX=$((X0+WW/2)); CY=$((Y0+WH/2))
./bin/click $((CX-39)) $((CY-138)); sleep 1
./bin/click $CX $((CY-83)); osascript -e 'tell application "System Events" to keystroke "Remove Deluxe Edition tag"'; sleep 1
./bin/click $CX $((CY-28)); osascript -e 'tell application "System Events" to keystroke "\\s*[\\(\\[](Deluxe Edition)[\\)\\]]"'; sleep 1
./bin/click $CX $((CY+124)); osascript -e 'tell application "System Events" to keystroke "Random Access Memories (Deluxe Edition)"'; sleep 2
screencapture -x -o -l"$WID" shots/rule-dialog.png
./bin/click $((CX-163)) $((CY+190)); sleep 1

export PROMO_W=$PW
./bin/promo shots/monitor.png       "Scrobbles Apple Music automatically" "Just press play. Every track you listen to lands on your Last.fm profile" promo/1-monitor.png
./bin/promo shots/stats.png         "See your listening at a glance"      "Top artists, top tracks and daily stats from your Last.fm account"            promo/2-stats.png
./bin/promo shots/history.png       "Every scrobble, saved"               "Full local history, plus an offline queue when you are away"                  promo/3-history.png
./bin/promo shots/normalization.png "Clean tracks, automatically"         "Strip Deluxe, Remastered and Explicit tags before they scrobble"              promo/4-normalization.png
./bin/promo shots/rule-dialog.png   "Clean up titles in one click"        "Add a rule and test it live before it touches a single scrobble"              promo/5-rule-editor.png
./bin/promo shots/scrobbling.png    "Scrobble your way"                   "Choose the threshold, duplicate protection and a daily goal"                  promo/6-settings.png
echo done
