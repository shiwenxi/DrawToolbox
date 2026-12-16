#!/bin/zsh
set -eu
cd "${0:A:h}"
bin='../绘图工具箱.app/Contents'
mkdir -p "$bin/MacOS" "$bin/Resources"
if [[ -n "${1:-}" ]]; then
  cp "$1" "$bin/MacOS/DrawBar"
else
  xcrun clang -target arm64-apple-macos13 -O2 -fobjc-arc -fblocks -framework AppKit -framework Foundation -framework ApplicationServices -framework QuartzCore -framework CoreGraphics Main.m -o "$bin/MacOS/DrawBar"
fi
cp Info.plist "$bin/"
cp Setup.pl Engine.js Engine29.js Engine28.js Engine27.js Engine26.js Engine24.js Engine202.js Legacy.js Toolbox.icns "$bin/Resources/"
plutil -lint "$bin/Info.plist"
codesign --force --sign - --identifier com.shiwenxi.drawbar.keys --timestamp=none '../绘图工具箱.app'
codesign --verify --deep --strict '../绘图工具箱.app'
