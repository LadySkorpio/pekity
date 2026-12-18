#!/bin/zsh
# Constrói a app pekity.app e instala-a em Aplicações. Correr de novo depois de mudar a pasta do projeto de sítio.
set -e
cd "${0:A:h}"
PASTA="${0:A:h:h}"
NODE="$(zsh -lc 'command -v node' 2>/dev/null || true)"
APP="${1:-/Applications}/pekity.app"
OBRA="$(mktemp -d)"; trap 'rm -rf "$OBRA"' EXIT
mkdir -p "$OBRA/pekity.app/Contents/MacOS" "$OBRA/pekity.app/Contents/Resources"
cp Pekity.swift "$OBRA/main.swift"
xcrun swiftc -O -swift-version 5 -target arm64-apple-macos13 "$OBRA/main.swift" ${=PEKITY_EXTRA:-} -o "$OBRA/arm64"
xcrun swiftc -O -swift-version 5 -target x86_64-apple-macos13 "$OBRA/main.swift" ${=PEKITY_EXTRA:-} -o "$OBRA/x86_64"
lipo -create "$OBRA/arm64" "$OBRA/x86_64" -output "$OBRA/pekity.app/Contents/MacOS/pekity"
cp pekity.icns "$OBRA/pekity.app/Contents/Resources/"
VERSAO="$(node -p 'require("../package.json").version' 2>/dev/null || echo 0.1.0)"
cat > "$OBRA/pekity.app/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>pekity</string>
  <key>CFBundleDisplayName</key><string>pekity</string>
  <key>CFBundleIdentifier</key><string>app.pekity.mac</string>
  <key>CFBundleExecutable</key><string>pekity</string>
  <key>CFBundleIconFile</key><string>pekity</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>$VERSAO</string>
  <key>CFBundleVersion</key><string>$(date +%Y%m%d%H%M)</string>
  <key>CFBundleDevelopmentRegion</key><string>pt-PT</string>
  <key>LSApplicationCategoryType</key><string>public.app-category.business</string>
  <key>LSMinimumSystemVersion</key><string>13.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSHumanReadableCopyright</key><string>Para uso próprio. Corre só neste computador.</string>
  <key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
  <key>PekityPasta</key><string>$PASTA</string>
  <key>PekityNode</key><string>$NODE</string>
</dict></plist>
PLIST
codesign --force --sign - "$OBRA/pekity.app" >/dev/null
rm -rf "$APP"; ditto "$OBRA/pekity.app" "$APP"
echo "Pronta: $APP"
