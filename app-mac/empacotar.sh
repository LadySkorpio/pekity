#!/bin/zsh
# Faz a pekity.app para descarregar: leva dentro o Node, o código e o navegador das análises,
# por isso quem a descarrega não precisa de instalar mais nada. Os dados ficam em
# ~/Library/Application Support/Pekity e sobrevivem a cada nova versão.
#
# Uso:  app-mac/empacotar.sh [pasta de saída]     (por omissão: lancamentos/)
# Gera: pekity-<versão>-mac-<arquitetura>.zip, para a arquitetura deste Mac.
# Precisa: Xcode Command Line Tools, Node 22+ e `npm install` feito na pasta do projeto.
set -e
AQUI="${0:A:h}"; RAIZ="${AQUI:h}"
cd "$AQUI"
SAIDA="${1:-$RAIZ/lancamentos}"
VERSAO="$(node -p 'require("../package.json").version')"
ARQ="$(uname -m)"; NOME_ARQ=$([[ $ARQ == arm64 ]] && echo apple-silicon || echo intel)

# O Node que vai dentro da app: o deste Mac, ou outro indicado em PEKITY_NODE_BIN.
NODE="${PEKITY_NODE_BIN:-$(zsh -lc 'command -v node')}"; NODE="${NODE:A}"
[[ "$("$NODE" -p 'process.versions.node.split(".")[0] >= 22')" == true ]] || { echo "Precisa do Node 22 ou mais recente."; exit 1; }
[[ "$(file -b "$NODE")" == *"$ARQ"* ]] || { echo "O Node em $NODE não é para $ARQ."; exit 1; }

# O navegador sem janela que a Playwright usa nas análises, na versão que ela pede.
REV="$(node -p 'require("../node_modules/playwright-core/browsers.json").browsers.find((b) => b.name === "chromium-headless-shell").revision')"
CACHE="${PLAYWRIGHT_BROWSERS_PATH:-$HOME/Library/Caches/ms-playwright}"
NAVEGADOR="$CACHE/chromium_headless_shell-$REV"
[[ -d "$NAVEGADOR" ]] || (cd "$RAIZ" && npx playwright install chromium-headless-shell)

OBRA="$(mktemp -d)"; trap 'rm -rf "$OBRA"' EXIT
./construir.sh "$OBRA" >/dev/null
APP="$OBRA/pekity.app"; RES="$APP/Contents/Resources"
/usr/libexec/PlistBuddy -c "Delete :PekityPasta" -c "Delete :PekityNode" \
  -c "Set :NSHumanReadableCopyright 'Software livre, licença MIT. Corre só neste computador.'" "$APP/Contents/Info.plist"

cp "$NODE" "$RES/node"
mkdir -p "$RES/app/node_modules" "$RES/navegador"
for p in servidor publico exemplos; do ditto "$RAIZ/$p" "$RES/app/$p"; done
cp "$RAIZ/package.json" "$RAIZ/LICENSE" "$RES/app/"
for m in playwright playwright-core; do ditto "$RAIZ/node_modules/$m" "$RES/app/node_modules/$m"; done
ditto "$NAVEGADOR" "$RES/navegador/chromium_headless_shell-$REV"
rm -f "$RES/app/servidor/demo.js"

# Assinatura local (sem conta de programador da Apple): o Mac avisa na primeira abertura.
codesign --force --sign - "$APP"
mkdir -p "$SAIDA"
ZIP="$SAIDA/pekity-$VERSAO-mac-$NOME_ARQ.zip"; rm -f "$ZIP"
ditto -c -k --sequesterRsrc --keepParent "$APP" "$ZIP"
echo "Pronta: $ZIP ($(du -h "$ZIP" | cut -f1))"
