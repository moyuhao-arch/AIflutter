#!/bin/bash
set -e
cd "$(dirname "$0")"

# Flutter official China mirror — required for downloading SDK/tools in China
export FLUTTER_STORAGE_BASE_URL="https://storage.flutter-io.cn"
export PUB_HOSTED_URL="https://pub.flutter-io.cn"

echo "📦 Building Flutter web..."
cd client
flutter build web
cd ..

echo "🔧 Patching CanvasKit..."
sed -i.bak 's/"builds":\[/"useLocalCanvasKit":true,"builds":[/' client/build/web/flutter_bootstrap.js
rm -f client/build/web/flutter_bootstrap.js.bak

echo "✅ Build complete. Start server with: cd server && npm run dev"
