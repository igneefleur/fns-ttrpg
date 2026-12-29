#!/bin/sh
# voir.sh <sonde.js> <largeur> <hauteur> [suffixe-url]
ICI="$(cd "$(dirname "$0")" && pwd)"
python "$ICI/monter.py" "$1" >/dev/null
NOM="$(basename "$1" .js)"
timeout 150 "/c/Program Files/Mozilla Firefox/firefox.exe" --headless --no-remote \
  -profile "$(cygpath -w "$ICI/profil2")" \
  --screenshot "$(cygpath -w "$ICI/vues/$NOM.png")" \
  --window-size="$2,$3" "file:///$(cygpath -m "$ICI/$NOM.html")$4" >/dev/null 2>&1
echo "  $ICI/vues/$NOM.png"
