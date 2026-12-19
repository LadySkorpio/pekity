// A área principal muda as palavras e a proposta de partida, sem mudar o caminho.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sugerir } from '../publico/mensagens.js';
import { propostaDe, TIPOS } from '../publico/proposta.js';
import { OFICIOS, ORDEM_OFICIOS, oficioDe } from '../publico/oficios.js';

const negocio = { nome: 'Padaria', url: 'https://padaria.pt', rede: '', etapa: 1, enviadas: 0 };
const erros = [{ nota: 'O botão está cortado', print: 1 }];

test('cada área tem uma proposta que existe e textos completos', () => {
  for (const k of ORDEM_OFICIOS) {
    const o = OFICIOS[k];
    assert.ok(TIPOS.some(([t]) => t === o.proposta), k);
    for (const c of ['nome', 'sub', 'nota', 'oferta', 'aOferta']) assert.ok(o[c], `${k}.${c}`);
    assert.equal(propostaDe({ nome: 'Padaria', url: 'https://padaria.pt' }, o.proposta).tipo, o.proposta);
  }
});

test('sem área escolhida, tudo fica como antes (design de sites)', () => {
  assert.equal(oficioDe(''), OFICIOS.sites);
  const m = sugerir({ negocio, erros, canal: 'email', assinatura: 'Rita' });
  assert.match(m.corpo, /Posso enviar uma imagem de como podia ficar\?/);
  assert.equal(propostaDe({ nome: 'Padaria', url: 'https://padaria.pt' }).tipo, 'site');
});

test('a mensagem oferece o trabalho de cada área', () => {
  const com = (oficio, extra = {}) => sugerir({ negocio: { ...negocio, ...extra }, erros, canal: 'email', assinatura: 'Rita', oficio });
  assert.match(com('social').corpo, /como podia ficar o feed/);
  assert.match(com('foto').corpo, /fotos profissionais/);
  assert.match(com('dev', { etapa: 5 }).corpo, /acessos ao alojamento/);
  assert.match(com('marca', { etapa: 3 }).corpo, /como querem que a marca seja vista/);
  // Sem site nem perfil: quem faz social media não oferece um site.
  const vazio = sugerir({ negocio: { nome: 'Mercearia', url: '', etapa: 1, enviadas: 0 }, erros: [], canal: 'email', oficio: 'social' });
  assert.equal(vazio.assunto, 'As redes sociais de Mercearia');
  assert.doesNotMatch(vazio.corpo, /site/);
});
