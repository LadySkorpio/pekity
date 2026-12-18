// Desenha o ícone do Pekity.exe (pekity.ico). Correr: node app-windows/icone.mjs
// O mesmo desenho do ícone do Mac, mas a ocupar mais espaço, como os ícones do Windows, e sem sombra.
import { chromium } from 'playwright'; import fs from 'node:fs';
const C = ['#ff7d45', '#ffce32', '#f79ac8', '#7d97ff', '#3fb377'];
const pontos = (h, cores, r, dx, dy, cx, cy) => { const m = Math.max(...h); const W = (h.length - 1) * dx; const H = (m - 1) * dy;
  return h.map((n, i) => Array.from({ length: n }, (_, j) => `<circle cx="${cx - W / 2 + i * dx}" cy="${cy - H / 2 + j * dy}" r="${r}" fill="${cores[i]}"/>`).join('')).join(''); };
const base = (margem, raio, dentro) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a1d3d"/><stop offset="1" stop-color="#331429"/></linearGradient></defs>
<rect x="${margem}" y="${margem}" width="${1024 - 2 * margem}" height="${1024 - 2 * margem}" rx="${raio}" fill="url(#g)"/>${dentro}</svg>`;
const grande = base(40, 210, pontos([2, 3, 1, 2, 1], C, 66, 150, 140, 512, 522));
const pequeno = base(0, 200, pontos([2, 3, 1], [C[0], C[1], C[4]], 112, 250, 236, 512, 512));

const b = await chromium.launch(); const p = await b.newPage(); const imagens = [];
for (const px of [16, 24, 32, 48, 64, 128, 256]) {
  await p.setViewportSize({ width: px, height: px });
  await p.setContent(`<body style="margin:0;background:transparent">${(px <= 32 ? pequeno : grande).replace('<svg ', `<svg width="${px}" height="${px}" `)}`);
  imagens.push([px, await p.screenshot({ omitBackground: true })]);
}
await b.close();

// Formato ICO com as imagens em PNG (aceite desde o Windows Vista).
const cab = Buffer.alloc(6); cab.writeUInt16LE(0, 0); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(imagens.length, 4);
let pos = 6 + 16 * imagens.length; const dir = []; const dados = [];
for (const [px, png] of imagens) {
  const e = Buffer.alloc(16); e[0] = px % 256; e[1] = px % 256; e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
  e.writeUInt32LE(png.length, 8); e.writeUInt32LE(pos, 12); pos += png.length; dir.push(e); dados.push(png);
}
fs.writeFileSync(new URL('./pekity.ico', import.meta.url), Buffer.concat([cab, ...dir, ...dados]));
console.log('pekity.ico pronto');
