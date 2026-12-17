#!/bin/zsh
set -eu
cd "${0:A:h}"
bin='../绘图工具箱.app/Contents'
mkdir -p "$bin/MacOS" "$bin/Resources"
if [[ -n "${1:-}" ]]; then
  cp "$1" "$bin/MacOS/DrawBar"
else
  xcrun clang -target arm64-apple-macos13 -O2 -fobjc-arc -fblocks -framework Vision -framework AppKit -framework Foundation -framework ApplicationServices -framework QuartzCore -framework CoreGraphics Main.m -o "$bin/MacOS/DrawBar"
fi
cp Info.plist "$bin/"
cp Setup.pl Engine.js Engine215Triples.js Engine215External.js Engine215Outer.js Engine215.js Engine214.js Engine213.js Engine212.js Engine211.js Engine29.js Engine28.js Engine27.js Engine26.js Engine24.js Engine202.js Legacy.js Toolbox.icns "$bin/Resources/"
plutil -lint "$bin/Info.plist"
# Retain a local designated requirement across updates. Only the public
# certificate is read here. The signing key stays in the login keychain.
cert="$HOME/Library/Application Support/绘图工具箱/Signing/identity.cer"
app='../绘图工具箱.app'
if [[ -f "$cert" ]]; then
  fp=$(shasum "$cert" | cut -d' ' -f1)
  req="identifier \"com.shiwenxi.drawbar.keys\" and certificate leaf = H\"$fp\""
  codesign --force --sign "$fp" --identifier com.shiwenxi.drawbar.keys --timestamp=none -r="designated => $req" "$app"
  codesign --verify --strict -R="$req" "$app"
else
  codesign --force --sign - --identifier com.shiwenxi.drawbar.keys --timestamp=none "$app"
fi
codesign --verify --deep --strict '../绘图工具箱.app'
