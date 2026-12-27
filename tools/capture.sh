#!/usr/bin/env bash
# Capture the four stills from the real page over file:// (the same path a player opens) and
# convert them to JPEG under the dossier's 256 KiB cap. Fails loudly on a blank frame.
set -euo pipefail
CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WIN="C:/$(echo "$ROOT" | sed 's#^/c/##')"
mkdir -p "$ROOT/tmp" "$ROOT/screenshots"

capture() {
  local shot="$1" out="$2"
  "$CHROME" --headless=new --enable-unsafe-swiftshader --hide-scrollbars \
    --force-device-scale-factor=1 --window-size=1024,640 \
    --screenshot="$WIN/tmp/$shot.png" --virtual-time-budget=5000 \
    "file:///$WIN/game/index.html?shot=$shot" >/dev/null 2>&1
  python "$ROOT/tools/preview.py" "$ROOT/tmp/$shot.png" "$ROOT/screenshots/$out" 1024 90
}

capture cover 1-cover.jpg
capture bend 2-relic-price.jpg
capture boss 3-warden.jpg
capture end 4-zero-light.jpg

python - "$ROOT/screenshots" <<'PY'
import os, sys
from PIL import Image, ImageStat
d = sys.argv[1]
for name in sorted(os.listdir(d)):
    p = os.path.join(d, name)
    im = Image.open(p).convert('RGB')
    luma = ImageStat.Stat(im.convert('L')).mean[0]
    print(f'{name}: {im.width}x{im.height} {os.path.getsize(p)} bytes luma={luma:.1f}')
    assert im.size == (1024, 640), 'wrong size'
    assert os.path.getsize(p) < 262144, 'over the dossier cap'
    assert luma > 3, 'blank or black capture'
PY
