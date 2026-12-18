import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { analisar, fechar, nomeDoNegocio } from '../servidor/analise.js';
import { normalizar, robotsPermite, ipPrivado } from '../servidor/endereco.js';
import { SITES } from '../exemplos/sites.js';

const SAO = `<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Loja Sã</title><meta name="description" content="x">
<style>body{font:17px/1.5 Arial;color:#222;margin:20px}.car{display:flex;overflow-x:auto;width:100%}.car div{flex:none;width:300px;padding:20px}a{display:inline-block;padding:10px}</style></head><body>
<h1>Loja Sã</h1><p>Um site sem defeitos, para garantir que a análise não inventa nenhum.</p><div class="car"><div>Um</div><div>Dois carrossel</div><div>Reservar três</div></div>
<a href="tel:+351210000100">210 000 100</a> <a href="/contactos">Contactos</a><p>NIF 510 000 000</p><footer>© ${new Date().getFullYear()} Loja Sã</footer></body></html>`;

const DESLIZA = `<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Desliza</title><style>html{scroll-behavior:smooth}body{margin:0;background:#00f;height:9000px}header{position:fixed;top:0;left:0;right:0;height:60px;background:#f00}</style></head><body><header></header><p style="padding-top:900px">Uma página comprida, com uma barra fixa no topo.</p></body></html>`;

const servidor = createServer((q, r) => {
  const nome = q.url.slice(1);
  const html = { sao: SAO, desliza: DESLIZA }[nome] || SITES[nome];
  r.writeHead(html ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' }); r.end(html || 'nada');
});
let base; const pasta = mkdtempSync(join(tmpdir(), 'pekity-'));
test.before(() => new Promise((f) => servidor.listen(0, '127.0.0.1', () => { base = `http://127.0.0.1:${servidor.address().port}/`; f(); })));
test.after(async () => { await fechar(); servidor.close(); });
const ver = (n, https = true) => analisar(base + n, { pasta, prefixo: n, permitirLocal: true, tratarComo: { https } });

const ESPERADO = {
  'dois-moinhos': ['botao-cortado', 'telefone-sem-ligacao'], aurora: ['letra-pequena', 'pouco-contraste'],
  bento: ['nao-adapta', 'ano-antigo', 'sem-descricao'], madressilva: ['imagens-partidas'], eira: ['conteudo-cortado'],
  trigal: ['telefone-sem-ligacao', 'ano-antigo'], ginasio: ['pouco-contraste', 'alvos-pequenos', 'titulo-vazio'],
};
for (const [site, ids] of Object.entries(ESPERADO)) {
  test(`${site}: encontra ${ids.join(', ')}`, async () => {
    const r = await ver(site);
    assert.deepEqual(r.problemas.map((p) => p.id).sort(), [...ids].sort());
  });
}
test('otica: sem https', async () => { assert.deepEqual((await ver('otica', false)).problemas.map((p) => p.id), ['sem-https']); });
test('um site são não tem problemas inventados', async () => { assert.deepEqual((await ver('sao')).problemas, []); });

test('guarda a página inicial inteira, em telemóvel e computador', async () => {
  const { home, problemas } = await ver('dois-moinhos');
  for (const e of ['telemovel', 'computador']) { assert.ok(existsSync(join(pasta, home[e].ficheiro))); assert.ok(home[e].a > 0 && !home[e].cortada); }
  assert.equal(home.telemovel.l, 780); assert.equal(home.computador.l, 1920);
  const s = problemas.find((p) => p.id === 'botao-cortado').sitio; assert.ok(s.x > 40 && s.x + s.w <= 100.1 && s.y + s.h <= 100);
});

test('fotografa no topo mesmo quando o site desliza ao rolar', async () => {
  const { home } = await ver('desliza'); const p = await (await chromium.launch()).newPage();
  const cor = await p.evaluate(async (b) => { const i = new Image(); i.src = `data:image/jpeg;base64,${b}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return [...x.getImageData(20, 20, 1, 1).data, ...x.getImageData(20, 700, 1, 1).data]; }, readFileSync(join(pasta, home.computador.ficheiro)).toString('base64'));
  await p.context().browser().close();
  assert.ok(cor[0] > 200 && cor[1] < 60, 'a faixa fixa está no topo'); assert.ok(cor[4] < 60 && cor[6] > 200, 'a faixa fixa não ficou a meio da página');
});

test('endereços', () => {
  assert.equal(normalizar('Padaria.PT').url, 'https://padaria.pt/');
  assert.equal(normalizar('www.padaria.pt/loja').dominio, 'padaria.pt');
  for (const mau of ['', 'localhost', '192.168.1.1', 'http://127.0.0.1', 'javascript:alert(1)', 'file:///etc/passwd', 'padaria', 'instagram.com/x']) assert.throws(() => normalizar(mau), undefined, mau);
  assert.ok(ipPrivado('10.0.0.1') && ipPrivado('::1') && ipPrivado('172.20.1.1') && !ipPrivado('8.8.8.8') && !ipPrivado('172.32.0.1'));
});
test('robots', () => {
  assert.equal(robotsPermite('User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /admin', '/'), true);
  assert.equal(robotsPermite('User-agent: *\nDisallow: /', '/'), false);
});
test('nome do negócio', () => {
  assert.equal(nomeDoNegocio({ titulo: 'Home | Padaria Trigal', nomeSite: '' }, 'www.padariatrigal.pt'), 'Padaria Trigal');
  assert.equal(nomeDoNegocio({ titulo: 'O melhor pão - Trigal', nomeSite: '' }, 'trigal.pt'), 'Trigal');
  assert.equal(nomeDoNegocio({ titulo: 'Home', nomeSite: '' }, 'ginasionorte.pt'), 'Ginasionorte');
});
