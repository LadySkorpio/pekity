import test from 'node:test';
import assert from 'node:assert/strict';
import { numero, quantia, somaDe, emFalta, propostaDe, mudarCliente } from '../publico/proposta.js';

test('lê os valores como se escrevem em Portugal', () => {
  for (const [t, v] of [['600', 600], ['1250,5', 1250.5], ['1.250,50', 1250.5], ['1.250', 1250], ['€ 99,90', 99.9], ['12.5', 12.5], ['', null]]) assert.equal(numero(t), v, t);
  assert.ok(Number.isNaN(numero('600 por mês'))); assert.equal(quantia(1234567.5), '1.234.567,50');
});
test('soma os valores sem erros de arredondamento', () => assert.equal(somaDe({ valores: [{ valor: '0,10' }, { valor: '0,20' }, { valor: '' }] }), 0.3));
test('diz o que falta antes de criar o PDF', () => {
  const p = propostaDe({ nome: 'Casa da Eira', url: 'https://x.pt' }); assert.ok(emFalta(p).some(([c]) => c === 'valores-0-valor'));
  p.prazos = p.prazos.map((x) => ({ ...x, tempo: '1 dia' })); p.prazoTotal = '5 dias'; p.valores[0].valor = '600'; assert.deepEqual(emFalta(p), []);
});
test('o nome do cliente muda no texto de partida, mas não num texto já escrito', () => {
  const n = { nome: 'eira.pt', url: 'https://eira.pt', analise: { encontrado: { nome: 'Casa da Eira' } } }; const p = propostaDe(n); assert.equal(p.cliente, 'Casa da Eira');
  mudarCliente(n, p, 'Eira Lda'); assert.match(p.feito, /site de Eira Lda,/); p.feito = 'Outro texto'; mudarCliente(n, p, 'X'); assert.equal(p.feito, 'Outro texto');
});
