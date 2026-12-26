#!/usr/bin/env bash
# Build a signed release APK and get it onto the connected phone.
# Only for changes to native code; the rest goes out with `eas update`.
set -euo pipefail
cd "$(dirname "$0")/mobile"

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
ADB="$ANDROID_HOME/platform-tools/adb"
APK="$PWD/android/app/build/outputs/apk/release/app-release.apk"
KEYS="$PWD/../android" # key.properties and the keystore, both gitignored

key() { sed -n "s/^$1=//p" "$KEYS/key.properties"; }

npx expo prebuild --platform android --clean
(cd android && ./gradlew :app:assembleRelease \
  -Dorg.gradle.jvmargs="-Xmx4g -XX:MaxMetaspaceSize=1g" \
  -PreactNativeArchitectures=arm64-v8a,armeabi-v7a \
  -Pandroid.injected.signing.store.file="$KEYS/app/$(basename "$(key storeFile)")" \
  -Pandroid.injected.signing.store.password="$(key password)" \
  -Pandroid.injected.signing.key.alias="$(key alias)" \
  -Pandroid.injected.signing.key.password="$(key password)")
echo "✓ $APK"

"$ADB" get-state >/dev/null 2>&1 || { echo "No phone connected."; exit; }
if "$ADB" install -r "$APK"; then
  "$ADB" shell am start -n io.github.zeroupper.openpanda/.MainActivity
else
  # MIUI/HyperOS blocks installs over adb.
  "$ADB" push "$APK" /sdcard/Download/openpanda.apk
  echo "✓ On the phone: Files → Downloads → openpanda.apk"
fi
