#!/usr/bin/env bash
# Builds dist/scoop-wars-offline.apk: the game with its server and bots inside, playable without internet.
# Needs Java 17+, and an Android SDK with build-tools and a platform (set ANDROID_HOME). Usage: npm run apk
set -euo pipefail
cd "$(dirname "$0")/.."
TOOLS=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1) JAR=$(ls "$ANDROID_HOME"/platforms/*/android.jar | sort -V | tail -1)
OUT=dist/android KEY=android/release.keystore CODE=${VERSION_CODE:-$(git rev-list --count HEAD)}

npx vite build --mode offline
rm -rf "$OUT"; mkdir -p "$OUT"/{res/mipmap-xxxhdpi,classes,assets/game}
cp -r android/res "$OUT/"
cp -r dist/offline/. "$OUT/assets/game/"
rm -f "$OUT"/assets/game/assets/rig-* # the older painted fighters, only reachable with ?painted
node -e "
const sharp = require('sharp'), src = 'client/public/assets/icon.webp', dir = '$OUT/res/mipmap-xxxhdpi/', clear = { r: 0, g: 0, b: 0, alpha: 0 };
(async () => {
  await sharp(src).resize(192, 192, { fit: 'contain', background: clear }).png().toFile(dir + 'icon.png');
  await sharp(src).resize(270, 270, { fit: 'contain', background: clear }).extend({ top: 81, bottom: 81, left: 81, right: 81, background: clear }).png().toFile(dir + 'icon_front.png');
})();"
"$TOOLS/aapt2" compile --dir "$OUT/res" -o "$OUT/res.zip"
"$TOOLS/aapt2" link -I "$JAR" --manifest android/AndroidManifest.xml -A "$OUT/assets" --min-sdk-version 24 --target-sdk-version 35 \
  --version-code "$CODE" --version-name "1.$CODE" -o "$OUT/base.apk" "$OUT/res.zip"
javac -nowarn -source 11 -target 11 -classpath "$JAR" -d "$OUT/classes" $(find android/java -name '*.java') 2>&1 | grep -vE 'JAVA_TOOL_OPTIONS|warning|^Note' || true
"$TOOLS/d8" --release --min-api 24 --lib "$JAR" --output "$OUT" $(find "$OUT/classes" -name '*.class')
(cd "$OUT" && zip -q base.apk classes.dex)
"$TOOLS/zipalign" -f 4 "$OUT/base.apk" "$OUT/aligned.apk"
# Phones only accept an update signed with the same key, so keep this file (it is not in git).
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass scoopwars -alias scoop -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Scoop Wars" 2>/dev/null
"$TOOLS/apksigner" sign --ks "$KEY" --ks-pass pass:scoopwars --out dist/scoop-wars-offline.apk "$OUT/aligned.apk"
"$TOOLS/apksigner" verify dist/scoop-wars-offline.apk
ls -lh dist/scoop-wars-offline.apk
