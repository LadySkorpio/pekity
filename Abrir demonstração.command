#!/bin/zsh
# Duplo clique abre a Pekity de demonstração (só negócios inventados), para prints. Fechar esta janela desliga-a.
cd "${0:A:h}" || exit 1
command -v node >/dev/null || source ~/.zshrc >/dev/null 2>&1
export PATH="$PATH:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin"
if curl -s -o /dev/null http://localhost:4180/api/estado; then open http://localhost:4180; exit 0; fi
[[ -d node_modules ]] || npm install
(for i in {1..400}; do curl -s -o /dev/null http://localhost:4180/api/estado && { open http://localhost:4180; break; }; sleep .25; done) &
npm run demo --silent
