#!/bin/zsh
# Duplo clique abre a Pekity. Fechar esta janela fecha a Pekity.
cd "${0:A:h}" || exit 1
command -v node >/dev/null || source ~/.zshrc >/dev/null 2>&1
export PATH="$PATH:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin"
if ! command -v node >/dev/null; then
  echo "Falta o Node.js (versão 22 ou mais recente). Instale em https://nodejs.org e abra de novo."; read -k1; exit 1
fi
if curl -s -o /dev/null http://localhost:4173/api/estado; then open http://localhost:4173; exit 0; fi
[[ -d node_modules ]] || npm install
npx playwright install chromium >/dev/null 2>&1
(for i in {1..40}; do curl -s -o /dev/null http://localhost:4173/api/estado && { open http://localhost:4173; break; }; sleep .25; done) &
npm start --silent
