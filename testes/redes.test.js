// Endereços de redes sociais: viram um perfil guardado, e as mensagens falam do sítio certo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { perfilSocial, normalizar } from '../servidor/endereco.js';
import { sugerir, lugarDe } from '../publico/mensagens.js';

test('reconhece perfis de redes sociais', () => {
  assert.deepEqual(perfilSocial('https://www.instagram.com/bikessummit'), { rede: 'instagram', conta: 'bikessummit', perfil: 'https://www.instagram.com/bikessummit/' });
  assert.deepEqual(perfilSocial('instagram.com/padaria.trigal/?hl=pt'), { rede: 'instagram', conta: 'padaria.trigal', perfil: 'https://www.instagram.com/padaria.trigal/' });
  assert.equal(perfilSocial('m.facebook.com/oficinabento').perfil, 'https://www.facebook.com/oficinabento');
  assert.equal(perfilSocial('https://www.facebook.com/profile.php?id=1000123').conta, '1000123');
  assert.equal(perfilSocial('tiktok.com/@ginasionorte').perfil, 'https://www.tiktok.com/@ginasionorte');
  assert.equal(perfilSocial('https://www.linkedin.com/company/atelier-sena/about').perfil, 'https://www.linkedin.com/company/atelier-sena/');
});

test('um site continua a ser um site', () => {
  for (const s of ['padaria.pt', 'https://www.oficina-bento.pt/contactos', 'instagram-fotos.pt']) assert.equal(perfilSocial(s), null);
  assert.equal(normalizar('padaria.pt').dominio, 'padaria.pt');
});

test('publicações e páginas da rede que não são perfis são recusadas com uma explicação', () => {
  for (const mau of ['instagram.com', 'https://www.instagram.com/p/C1abc/', 'facebook.com/share/abc', 'tiktok.com/foryou', 'linkedin.com/feed']) {
    assert.throws(() => perfilSocial(mau), /endereço do perfil/);
  }
});

test('a mensagem diz onde se viu o que está escrito', () => {
  const base = { nome: '@bikessummit', url: '', rede: 'instagram', etapa: 1, enviadas: 0 };
  const ig = sugerir({ negocio: base, erros: [{ nota: 'As fotos estão escuras', origem: 'instagram', ficheiro: 'a.png' }], canal: 'email', assinatura: 'Rita' });
  assert.match(ig.assunto, /no vosso Instagram/); assert.match(ig.corpo, /Estive a ver o vosso Instagram/);
  const site = sugerir({ negocio: { ...base, nome: 'Padaria', url: 'https://padaria.pt', rede: '' }, erros: [{ nota: 'Botão cortado', print: 1 }], canal: 'email' });
  assert.match(site.corpo, /o vosso site/);
  assert.equal(lugarDe({ url: 'https://x.pt' }, [{ print: 1 }, { origem: 'facebook', ficheiro: 'b.png' }]).o, 'a vossa presença online');
  // Sem site e sem rede, continua a oferecer um site.
  assert.match(sugerir({ negocio: { nome: 'Mercearia', url: '', etapa: 1, enviadas: 0 }, erros: [], canal: 'email' }).assunto, /Um site para Mercearia/);
});
