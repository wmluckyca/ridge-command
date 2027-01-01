#!/bin/zsh
set -eu
cd "${0:A:h}"
work="$(mktemp -d "${TMPDIR:-/tmp}/ridge-command.XXXXXXXX")"
bundle="$work/Ridge Command.app"
app="$bundle/Contents"
mkdir -p "$app/MacOS" "$app/Resources/web/atlas" "$app/Resources/web/audio" "$work/RidgeCommand.iconset"
cp Mac/Info.plist "$app"
cp LICENSE CREDITS.md "$app/Resources/"
cp web/atlas/*.jpg "$app/Resources/web/atlas/"
cp web/audio/*.wav "$app/Resources/web/audio/"
cp web/*.js web/*.css web/index.html "$app/Resources/web/"
export CLANG_MODULE_CACHE_PATH="${TMPDIR:-/tmp}/ridge-command-modules"
xcrun swift Mac/icon.swift "$work/RidgeCommand.iconset"
iconutil -c icns "$work/RidgeCommand.iconset" -o "$app/Resources/RidgeCommand.icns"
xcrun swiftc -O -target "$(uname -m)-apple-macos13.0" Mac/main.swift Mac/GameAudio.swift -o "$app/MacOS/RidgeCommand"
codesign --force --sign - --timestamp=none "$bundle"
codesign --verify --strict "$bundle"
# Swap complete bundles so an open game keeps its original executable.
xcrun swift Mac/install.swift "$bundle" "$PWD/Ridge Command.app"
codesign --verify --strict "Ridge Command.app"
echo 'Built Ridge Command.app for local play (ad hoc signature, no notarization).'
