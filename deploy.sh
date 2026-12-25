#!/usr/bin/env bash
# Build a fresh APK and get it onto the connected device.
# Usage:  ./deploy.sh            # release (default)
#         ./deploy.sh debug      # debug build
set -euo pipefail
cd "$(dirname "$0")"

MODE="${1:-release}"   # release | debug
ADB="$(command -v adb || echo "$HOME/Library/Android/sdk/platform-tools/adb")"
APK="build/app/outputs/flutter-apk/app-$MODE.apk"
APP="com.havlik.learn_app"
[ "$MODE" = debug ] && APP="$APP.debug"  # installs next to the release app

echo "▶ Building $MODE APK..."
flutter build apk --"$MODE"

echo "▶ Installing on device..."
if "$ADB" install -r "$APK" 2>/dev/null; then
  echo "✓ Installed. Launching..."
  "$ADB" shell monkey -p "$APP" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1 || true
else
  # MIUI/HyperOS blocks adb installs (INSTALL_FAILED_USER_RESTRICTED).
  echo "⚠ adb install blocked — pushing to Downloads instead..."
  "$ADB" push "$APK" /sdcard/Download/learn_app.apk
  echo "✓ Pushed. On the phone: Files → Downloads → tap learn_app.apk to install."
fi
