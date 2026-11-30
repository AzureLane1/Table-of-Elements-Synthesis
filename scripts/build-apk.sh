#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDK_ROOT="${ANDROID_SDK_ROOT:-/opt/android-sdk}"
BUILD_TOOLS="${SDK_ROOT}/build-tools/35.0.0"
PLATFORM_JAR="${SDK_ROOT}/platforms/android-35/android.jar"

BUILD_DIR="${REPO_ROOT}/android/build"
OUT_APK="${REPO_ROOT}/dist/Table-of-Elements-Synthesis.apk"
KEYSTORE="${BUILD_DIR}/debug.keystore"

rm -rf "${BUILD_DIR}"
mkdir -p "${BUILD_DIR}/res" "${BUILD_DIR}/assets" "${BUILD_DIR}/gen" "${BUILD_DIR}/obj" "${BUILD_DIR}/dex" "${REPO_ROOT}/dist"

# 1. Bundle latest self-contained offline web app into Android assets/index.html
python3 "${REPO_ROOT}/scripts/bundle-offline.py" "${BUILD_DIR}/assets/index.html"

# 2. Prepare resources + app launcher icon
cp -r "${REPO_ROOT}/android/res/"* "${BUILD_DIR}/res/"
mkdir -p "${BUILD_DIR}/res/mipmap-xxxhdpi"
cp "${REPO_ROOT}/icons/icon-192.png" "${BUILD_DIR}/res/mipmap-xxxhdpi/ic_launcher.png"

# 3. Compile Android resources with aapt2
"${BUILD_TOOLS}/aapt2" compile --dir "${BUILD_DIR}/res" -o "${BUILD_DIR}/res.zip"
"${BUILD_TOOLS}/aapt2" link \
  -I "${PLATFORM_JAR}" \
  --manifest "${REPO_ROOT}/android/AndroidManifest.xml" \
  -A "${BUILD_DIR}/assets" \
  --java "${BUILD_DIR}/gen" \
  -o "${BUILD_DIR}/unaligned.apk" \
  "${BUILD_DIR}/res.zip"

# 4. Compile Java sources targeting Java 11 bytecode for d8
javac --release 11 \
  -classpath "${PLATFORM_JAR}" \
  -d "${BUILD_DIR}/obj" \
  "${BUILD_DIR}/gen/com/elements/synthesis/R.java" \
  "${REPO_ROOT}/android/src/com/elements/synthesis/MainActivity.java"

# 5. Convert class files to DEX using d8
"${BUILD_TOOLS}/d8" \
  --min-api 24 \
  --lib "${PLATFORM_JAR}" \
  --output "${BUILD_DIR}/dex" \
  $(find "${BUILD_DIR}/obj" -name '*.class')

# 6. Package classes.dex into APK
(cd "${BUILD_DIR}/dex" && zip -q -u "${BUILD_DIR}/unaligned.apk" classes.dex)

# 7. Align APK
"${BUILD_TOOLS}/zipalign" -f -p 4 "${BUILD_DIR}/unaligned.apk" "${BUILD_DIR}/aligned.apk"

# 8. Sign APK (APK Signature Scheme v2/v3)
keytool -genkeypair -noprompt \
  -keystore "${KEYSTORE}" \
  -alias elementskey \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass android -keypass android \
  -dname "CN=Table of Elements Synthesis, OU=App, O=AzureLane1, L=Earth, S=Science, C=US" \
  >/dev/null 2>&1

"${BUILD_TOOLS}/apksigner" sign \
  --ks "${KEYSTORE}" \
  --ks-key-alias elementskey \
  --ks-pass pass:android \
  --key-pass pass:android \
  --out "${OUT_APK}" \
  "${BUILD_DIR}/aligned.apk"

"${BUILD_TOOLS}/apksigner" verify --verbose "${OUT_APK}"
ls -lh "${OUT_APK}"
