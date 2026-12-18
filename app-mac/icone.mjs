// Desenha o ícone da app (pekity.icns). Correr: node app-mac/icone.mjs
import { chromium } from 'playwright'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const C = ['#ff7d45', '#ffce32', '#f79ac8', '#7d97ff', '#3fb377'];
const pontos = (h, cores, r, dx, dy, cx, cy) => { const m = Math.max(...h); const W = (h.length - 1) * dx; const H = (m - 1) * dy;
  return h.map((n, i) => Array.from({ length: n }, (_, j) => `<circle cx="${cx - W / 2 + i * dx}" cy="${cy - H / 2 + j * dy}" r="${r}" fill="${cores[i]}"/>`).join('')).join(''); };
// Grelha dos ícones do Mac: quadrado de 824 com cantos de 185, a 100 da margem, com sombra leve.
const base = (dentro) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs><filter id="s" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".28"/></filter>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a1d3d"/><stop offset="1" stop-color="#331429"/></linearGradient></defs>
<rect x="100" y="100" width="824" height="824" rx="185" fill="url(#g)" filter="url(#s)"/>${dentro}</svg>`;
const grande = base(pontos([2, 3, 1, 2, 1], C, 58, 132, 122, 512, 534));
const pequeno = base(pontos([2, 3, 1], [C[0], C[1], C[4]], 92, 208, 196, 512, 524));
const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'pekity-icone-')); const conj = path.join(pasta, 'pekity.iconset'); fs.mkdirSync(conj);
const b = await chromium.launch(); const p = await b.newPage();
for (const [px, nomes] of [[16, ['16x16']], [32, ['16x16@2x', '32x32']], [64, ['32x32@2x']], [128, ['128x128']], [256, ['128x128@2x', '256x256']], [512, ['256x256@2x', '512x512']], [1024, ['512x512@2x']]]) {
  await p.setViewportSize({ width: px, height: px }); await p.setContent(`<body style="margin:0;background:transparent">${(px <= 32 ? pequeno : grande).replace('<svg ', `<svg width="${px}" height="${px}" `)}`);
  const png = await p.screenshot({ omitBackground: true }); for (const n of nomes) fs.writeFileSync(path.join(conj, `icon_${n}.png`), png);
}
await b.close();
execFileSync('iconutil', ['-c', 'icns', conj, '-o', fileURLToPath(new URL('./pekity.icns', import.meta.url))]); fs.rmSync(pasta, { recursive: true });
console.log('pekity.icns pronto');
