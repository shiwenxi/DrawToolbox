#!/bin/zsh
set -eu
cd "${0:A:h}"
bin='../绘图工具箱 4.app/Contents'
mkdir -p "$bin/MacOS" "$bin/Resources"
if [[ -n "${1:-}" ]]; then
  cp "$1" "$bin/MacOS/DrawBar"
else
  xcrun clang -target arm64-apple-macos13 -O2 -fobjc-arc -fblocks -framework UniformTypeIdentifiers -framework CoreText -framework WebKit -framework CoreImage -framework Vision -framework AppKit -framework Foundation -framework ApplicationServices -framework QuartzCore -framework CoreGraphics -larchive -framework Accelerate -framework ImageIO Main.m -o "$bin/MacOS/DrawBar"
fi
cp Info.plist "$bin/"
node adobe-build.cjs
node type-build.cjs
node trace-build.cjs
node board-build.cjs
node ground-build.cjs
node press-build.cjs
cp Studio.html LongTai.png EnginePress460.js EnginePress462.js EnginePress463.js EnginePress464.js EnginePress465.js EnginePress466.js EnginePress467.js EnginePress469.js EnginePress4610.js EnginePress4611.js EnginePress4612.js PressAdobe.js EnginePress.js "$bin/Resources/"
cp Board.html.out "$bin/Resources/Board.html"
cp EngineGround.js EngineBoard.js BoardAdobe.js MaokenSample.js "$bin/Resources/"
cp EngineTrace429.js EngineTrace428.js EngineTrace426.js EngineTrace421.js EngineTrace420.js EngineTrace.js EngineType459.js EngineType416.js EngineType414.js EngineType.js Engine411.js FreeFonts.json FontRead.jsx Adobe.js Setup.pl Engine.js Engine215Triples.js Engine215External.js Engine215Outer.js Engine215.js Engine214.js Engine213.js Engine212.js Engine211.js Engine29.js Engine28.js Engine27.js Engine26.js Engine24.js Engine202.js Legacy.js Toolbox.icns "$bin/Resources/"
plutil -lint "$bin/Info.plist"
# Retain a local designated requirement across updates. Only the public
# certificate is read here. The signing key stays in the login keychain.
cert="$HOME/Library/Application Support/绘图工具箱/Signing/identity.cer"
app='../绘图工具箱 4.app'
if [[ -f "$cert" ]]; then
  fp=$(shasum "$cert" | cut -d' ' -f1)
  req="identifier \"com.shiwenxi.drawbar.v4\" and certificate leaf = H\"$fp\""
  codesign --force --sign "$fp" --identifier com.shiwenxi.drawbar.v4 --timestamp=none -r="designated => $req" "$app"
  codesign --verify --strict -R="$req" "$app"
else
  codesign --force --sign - --identifier com.shiwenxi.drawbar.v4 --timestamp=none "$app"
fi
codesign --verify --deep --strict '../绘图工具箱 4.app'
