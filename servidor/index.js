// Servidor local. Só aceita pedidos deste computador.

import { createServer } from 'node:http';
import { writeFileSync, rmSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join, dirname, extname, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as d from './dados.js';
import { normalizar, perfilSocial, EnderecoRecusado } from './endereco.js';
import { analisar, AnaliseImpossivel, fechar, abrir } from './analise.js';
import { dataValida } from './datas.js';
import { areaExiste } from '../publico/areas.js';
import { criarExemplos } from './exemplos.js';
import { propostaDe, emFalta, somaDe, quantia, MOEDAS, TIPOS as SERVICOS } from '../publico/proposta.js';
import { OFICIOS, oficioDe } from '../publico/oficios.js';

const PUBLICO = join(dirname(fileURLToPath(import.meta.url)), '..', 'publico');
const PORTA = Number(process.env.PORT || 4173);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const SEGURANCA = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
};
class Erro extends Error { constructor(estado, texto) { super(texto); this.estado = estado; } }

// ---- Análises, uma de cada vez
const fila = []; let ocupada = false;
function pedirAnalise(id) {
  d.gravar(id, { analise_estado: 'a-correr', analise_texto: 'À espera de vez' });
  fila.push(id); avancar();
}
async function avancar() {
  if (ocupada) return; const id = fila.shift(); if (!id) return;
  ocupada = true;
  try {
    const n = d.obter(id);
    if (n?.url) {
      const r = await analisar(n.url, { pasta: d.CAPTURAS, prefixo: `${id}-${Date.now()}`, aoProgredir: (t) => d.obter(id) && d.gravar(id, { analise_texto: t }) });
      const agora = d.obter(id);
      if (agora) {
        const { home, ...medicao } = r;
        d.guardarPrint(id, home, r.quando);
        const novo = { analise: medicao, analise_estado: 'pronta', analise_texto: '' };
        if (agora.nome === agora.dominio) novo.nome = r.encontrado.nome;
        for (const c of ['email', 'instagram', 'telefone']) if (!agora[c] && r.encontrado[c]) novo[c] = r.encontrado[c].slice(0, 120);
        if (!agora.email && !novo.email && novo.instagram) novo.canal = 'instagram';
        d.gravar(id, novo);
        d.registar(id, 'analise', 'Página inicial guardada');
      }
    }
  } catch (e) {
    if (d.obter(id)) d.gravar(id, { analise_estado: 'falhou', analise_texto: e instanceof AnaliseImpossivel ? e.message : 'Não foi possível guardar o site. Pode tentar de novo.' });
    if (!(e instanceof AnaliseImpossivel)) console.error(e);
  } finally { ocupada = false; avancar(); }
}

// ---- Validação do que chega
const texto = (max) => (v) => { if (typeof v !== 'string') throw new Erro(400, 'Texto inválido.'); return v.slice(0, max); };
const EDITAVEIS = {
  nome: (v) => { const t = texto(90)(v).trim(); if (!t) throw new Erro(400, 'O negócio precisa de um nome.'); return t; },
  local: texto(90), telefone: texto(60), notas: texto(8000), proxima_accao: texto(120),
  email: (v) => texto(160)(v).trim(), instagram: (v) => texto(60)(v).trim().replace(/^.*instagram\.com\//i, '').replace(/^@|[/?].*$/g, ''),
  proxima_data: (v) => { if (v === null || v === '') return null; if (!dataValida(v)) throw new Erro(400, 'Essa data não existe.'); return v; },
  area: (v) => { if (v !== '' && !areaExiste(v)) throw new Erro(400, 'Essa área não existe.'); return v; },
  canal: (v) => (v === 'instagram' ? 'instagram' : 'email'),
  rascunhos: (v) => { if (!v || typeof v !== 'object') throw new Erro(400, 'Rascunho inválido.'); const r = {}; for (const c of ['email', 'instagram']) if (v[c]) r[c] = { assunto: texto(200)(v[c].assunto || ''), corpo: texto(8000)(v[c].corpo || '') }; return r; },
  arquivado: (v) => Boolean(v),
  proposta: (v) => {
    if (!v || typeof v !== 'object') throw new Erro(400, 'Proposta inválida.');
    const t = (k, max) => texto(max)(v[k] ?? ''); const linhas = (k, a, b) => { if (!Array.isArray(v[k]) || v[k].length > 40) throw new Erro(400, 'Proposta inválida.'); return v[k].map((x) => ({ [a]: texto(160)(x?.[a] ?? ''), [b]: texto(60)(x?.[b] ?? '') })); };
    return { tipo: SERVICOS.some(([k]) => k === v.tipo) ? v.tipo : 'site', cliente: t('cliente', 120), servico: t('servico', 120), feito: t('feito', 8000), sobre: t('sobre', 8000), prazos: linhas('prazos', 'etapa', 'tempo'), prazoTotal: t('prazoTotal', 60), valores: linhas('valores', 'item', 'valor') };
  },
};
// O perfil fica guardado; no Instagram, também como contacto para enviar a mensagem por lá.
const dadosDaRede = ({ rede, conta, perfil }, n = {}) => ({ rede, perfil, ...(rede === 'instagram' && !n.instagram ? { instagram: conta, canal: 'instagram' } : {}) });
const ORIGENS = ['', 'site', 'instagram', 'facebook', 'tiktok', 'linkedin', 'google', 'outro'];
const existente = (id) => { const n = d.obter(Number(id)); if (!n) throw new Erro(404, 'Este negócio já não existe.'); return n; };
const completo = (id) => ({ negocio: d.obter(id), eventos: d.eventosDe(id), prints: d.printsDe(id), erros: d.errosDe(id) });
const percentagem = (v) => { const n = Number(v); if (!(n >= 0 && n <= 100)) throw new Erro(400, 'Marca inválida.'); return n; };
const erroDe = (id, eid) => { const n = existente(id); if (!d.erroExiste(Number(eid), n.id)) throw new Erro(404, 'Este erro já não existe.'); return n; };
// O tipo vem dos primeiros bytes, não do que o navegador diz.
function tipoDeImagem(b) {
  if (b.length > 8 && b.readUInt32BE(0) === 0x89504e47) return 'png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  throw new Erro(415, 'Use uma imagem PNG, JPG ou WebP.');
}

async function pdfDaProposta(p, perfil) {
  const contexto = await (await abrir()).newContext();
  try {
    const pagina = await contexto.newPage(); await pagina.goto(`http://127.0.0.1:${PORTA}/proposta.html`);
    await pagina.waitForFunction(() => window.montarProposta); await pagina.evaluate(([x, y]) => window.montarProposta(x, y), [p, perfil]);
    return await pagina.pdf({ format: 'A4', printBackground: true, tagged: true });
  } finally { await contexto.close(); }
}

const ROTAS = [
  ['GET', /^\/api\/estado$/, () => ({ negocios: d.listar(), definicoes: d.definicoes() })],
  ['GET', /^\/api\/negocios\/(\d+)$/, (_, id) => completo(existente(id).id)],
  ['POST', /^\/api\/negocios$/, (c) => {
    const area = EDITAVEIS.area(c.area ?? '');
    if (c.semSite) return completo(d.criar({ nome: EDITAVEIS.nome(c.nome), area }).id);
    const social = perfilSocial(c.url);
    if (social) {
      const repetido = d.porPerfil(social.perfil);
      if (repetido) return { ...completo(repetido.id), repetido: true };
      return completo(d.criar({ nome: `${['instagram', 'tiktok'].includes(social.rede) ? '@' : ''}${social.conta}`.slice(0, 90), area, ...dadosDaRede(social) }).id);
    }
    const { url, dominio } = normalizar(c.url);
    const repetido = d.porDominio(dominio);
    if (repetido) return { ...completo(repetido.id), repetido: true };
    const n = d.criar({ nome: dominio, url, dominio, area });
    pedirAnalise(n.id); return completo(n.id);
  }],
  ['PATCH', /^\/api\/negocios\/(\d+)$/, (c, id) => {
    const n = existente(id); const mudanca = {};
    for (const [k, v] of Object.entries(c)) { if (!EDITAVEIS[k]) throw new Erro(400, `Não é possível mudar ${k}.`); mudanca[k] = EDITAVEIS[k](v); }
    if ('arquivado' in mudanca && mudanca.arquivado !== n.arquivado) d.registar(n.id, 'arquivo', mudanca.arquivado ? 'Arquivado' : 'Voltou aos negócios ativos');
    d.gravar(n.id, mudanca); return completo(n.id);
  }],
  ['POST', /^\/api\/negocios\/(\d+)\/site$/, (c, id) => {
    const n = existente(id); const social = perfilSocial(c.url);
    if (social) {
      const outro = d.porPerfil(social.perfil); if (outro && outro.id !== n.id) throw new Erro(409, `Esse perfil já está em ${outro.nome}.`);
      d.gravar(n.id, dadosDaRede(social, n)); return completo(n.id);
    }
    const { url, dominio } = normalizar(c.url);
    const outro = d.porDominio(dominio); if (outro && outro.id !== n.id) throw new Erro(409, `Esse site já está em ${outro.nome}.`);
    d.gravar(n.id, { url, dominio, analise: null }); pedirAnalise(n.id); return completo(n.id);
  }],
  ['POST', /^\/api\/negocios\/(\d+)\/etapa$/, (c, id) => {
    const n = existente(id); const e = Number(c.etapa); if (!(Number.isInteger(e) && e >= 1 && e <= 5)) throw new Erro(400, 'Etapa inválida.');
    d.mudarEtapa(n.id, e); return completo(n.id);
  }],
  ['POST', /^\/api\/negocios\/(\d+)\/enviada$/, (c, id) => { const n = existente(id); d.marcarEnviada(n.id, EDITAVEIS.canal(c.canal), texto(8000)(c.corpo || '')); return completo(n.id); }],
  // Anular: repõe o que a última acção mudou e retira o registo dela.
  ['POST', /^\/api\/negocios\/(\d+)\/anular$/, (c, id) => {
    const n = existente(id); const a = c.antes || {};
    const e = Number(a.etapa); if (!(e >= 1 && e <= 5)) throw new Erro(400, 'Nada para anular.');
    d.gravar(n.id, { etapa: e, enviadas: Math.max(0, Number(a.enviadas) || 0), proxima_data: EDITAVEIS.proxima_data(a.proxima_data), proxima_accao: EDITAVEIS.proxima_accao(a.proxima_accao || ''), canal: EDITAVEIS.canal(a.canal), rascunhos: EDITAVEIS.rascunhos(a.rascunhos || {}), arquivado: Boolean(a.arquivado) });
    if (Number.isInteger(c.evento)) d.apagarEvento(c.evento, n.id);
    return completo(n.id);
  }],
  // A foto e o logótipo: um ficheiro de cada, com nome novo a cada troca para o navegador não mostrar o antigo.
  ['POST', /^\/api\/perfil\/(foto|logo)$/, (b, qual) => {
    const tipo = tipoDeImagem(b); const antes = d.definicoes()[qual]; const nome = `${qual}-${Date.now()}.${tipo}`;
    writeFileSync(join(d.PERFIL, nome), b); d.definir(qual, nome); if (antes) rmSync(join(d.PERFIL, antes), { force: true });
    return { definicoes: d.definicoes() };
  }, 'imagem'],
  ['DELETE', /^\/api\/perfil\/(foto|logo)$/, (_, qual) => {
    const antes = d.definicoes()[qual]; if (antes) rmSync(join(d.PERFIL, antes), { force: true }); d.definir(qual, ''); return { definicoes: d.definicoes() };
  }],
  ['POST', /^\/api\/negocios\/(\d+)\/proposta$/, async (_, id) => {
    const n = existente(id); const p = propostaDe(n, oficioDe(d.definicoes().oficio).proposta); const falta = emFalta(p); if (falta.length) throw new Erro(400, `Falta ${falta[0][1]}.`);
    const perfil = d.definicoes(); const pdf = await pdfDaProposta(p, perfil);
    // Descarregar várias vezes no mesmo dia, sem mudar o valor, é a mesma proposta.
    const registo = `Proposta em PDF, ${perfil.moeda} ${quantia(somaDe(p))}`; const ultimo = d.eventosDe(n.id)[0];
    if (!(ultimo?.tipo === 'proposta' && ultimo.texto === registo && Date.now() - new Date(ultimo.quando) < 864e5)) d.registar(n.id, 'proposta', registo);
    return pdf;
  }],
  ['POST', /^\/api\/negocios\/(\d+)\/analise$/, (_, id) => {
    const n = existente(id); if (!n.url) throw new Erro(400, 'Este negócio não tem site.');
    if (n.exemplo) throw new Erro(400, 'Este negócio é um exemplo: o site não existe na internet.');
    if (n.analise_estado !== 'a-correr') pedirAnalise(n.id); return completo(n.id);
  }],
  ['POST', /^\/api\/negocios\/(\d+)\/erros$/, (c, id) => {
    const n = existente(id); const nota = texto(400)(c.nota || '').trim();
    const medido = c.medida ? n.analise?.problemas.find((p) => p.id === c.medida) : null;
    if (c.medida && !medido) throw new Erro(400, 'Essa sugestão já não existe.');
    const marca = medido ? medido.sitio : c; let e = { nota, medida: medido?.id };
    if (marca) {
      const p = d.printsDe(n.id).find((x) => x.id === Number(c.print)); const ecra = medido ? 'telemovel' : c.ecra;
      if (!p || !['computador', 'telemovel'].includes(ecra) || !p[ecra]) throw new Erro(400, 'Esse print já não existe.');
      e = { ...e, print: p.id, ecra, x: percentagem(marca.x), y: percentagem(marca.y), w: percentagem(marca.w), h: percentagem(marca.h) };
    }
    const novo = d.criarErro(n.id, e); return { ...completo(n.id), novo };
  }],
  // Um print da designer, enviado como ficheiro.
  ['POST', /^\/api\/negocios\/(\d+)\/imagens$/, async (b, id) => {
    const n = existente(id); const ficheiro = `${n.id}-print-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${tipoDeImagem(b)}`;
    await writeFile(join(d.CAPTURAS, ficheiro), b);
    // Um print num negócio que só tem rede social é dessa rede; num negócio com site, de outra página do site.
    const novo = d.criarErro(n.id, { ficheiro, origem: n.url ? 'site' : n.rede }); return { ...completo(n.id), novo };
  }, 'imagem'],
  ['PATCH', /^\/api\/negocios\/(\d+)\/erros\/(\d+)$/, (c, id, eid) => {
    const n = erroDe(id, eid); const m = {};
    if ('nota' in c) m.nota = texto(400)(c.nota);
    for (const k of ['incluir', 'apagado']) if (k in c) m[k] = Boolean(c[k]);
    if ('origem' in c) { if (!ORIGENS.includes(c.origem)) throw new Erro(400, 'Origem inválida.'); m.origem = c.origem; }
    d.gravarErro(Number(eid), m); return completo(n.id);
  }],
  ['DELETE', /^\/api\/negocios\/(\d+)$/, (_, id) => { d.apagar(existente(id).id); return { ok: true }; }],
  // Na primeira abertura, quem quiser vê a Pekity com negócios inventados.
  ['POST', /^\/api\/exemplos$/, async () => { if (!(await criarExemplos())) throw new Erro(409, 'Já há negócios na lista: os exemplos só entram numa lista vazia.'); return { negocios: d.listar() }; }],
  ['DELETE', /^\/api\/exemplos$/, () => { for (const n of d.listar()) if (n.exemplo) d.apagar(n.id); return { ok: true }; }],
  ['PATCH', /^\/api\/definicoes$/, (c) => {
    if ('nome' in c) d.definir('nome', texto(80)(c.nome).trim());
    if ('dias' in c) { const n = Number(c.dias); if (!(Number.isInteger(n) && n >= 1 && n <= 30)) throw new Erro(400, 'Escolha entre 1 e 30 dias úteis.'); d.definir('dias', n); }
    for (const k of ['profissao', 'site', 'email', 'telefone']) if (k in c) d.definir(k, texto(k === 'profissao' ? 80 : 160)(c[k]).trim());
    for (const k of ['bio', 'termos']) if (k in c) d.definir(k, texto(8000)(c[k]).replace(/\s+$/, ''));
    if ('cor' in c) { if (!/^#[0-9a-f]{6}$/i.test(c.cor)) throw new Erro(400, 'Cor inválida.'); d.definir('cor', c.cor.toLowerCase()); }
    if ('moeda' in c) { if (!MOEDAS.includes(c.moeda)) throw new Erro(400, 'Moeda inválida.'); d.definir('moeda', c.moeda); }
    if ('lingua' in c) { if (!['pt-PT', 'pt-BR'].includes(c.lingua)) throw new Erro(400, 'Língua inválida.'); d.definir('lingua', c.lingua); }
    if ('configurado' in c) d.definir('configurado', Boolean(c.configurado));
    if ('oficio' in c) { if (!OFICIOS[c.oficio]) throw new Erro(400, 'Escolha um dos trabalhos da lista.'); d.definir('oficio', c.oficio); }
    if ('meta' in c) { const n = Number(c.meta); if (!(Number.isInteger(n) && n >= 1 && n <= 50)) throw new Erro(400, 'Escolha uma meta entre 1 e 50 negócios por semana.'); d.definir('meta', n); }
    return { definicoes: d.definicoes() };
  }],
];

async function imagem(q) {
  const partes = []; let total = 0;
  for await (const p of q) { total += p.length; if (total > 25e6) throw new Erro(413, 'A imagem tem mais de 25 MB.'); partes.push(p); }
  return Buffer.concat(partes);
}
async function corpo(q) {
  let t = ''; for await (const p of q) { t += p; if (t.length > 60000) throw new Erro(413, 'Texto demasiado longo.'); }
  if (!t) return {};
  try { const c = JSON.parse(t); if (!c || typeof c !== 'object') throw 0; return c; } catch { throw new Erro(400, 'Pedido inválido.'); }
}
async function ficheiro(r, raiz, nome) {
  const f = normalize(join(raiz, nome));
  if (!f.startsWith(raiz + sep)) throw new Erro(404, 'Não existe.');
  let dados; try { dados = await readFile(f); } catch { throw new Erro(404, 'Não existe.'); }
  r.writeHead(200, { ...SEGURANCA, 'content-type': TIPOS[extname(f)] || 'application/octet-stream', 'cache-control': raiz === d.CAPTURAS ? 'private, max-age=31536000, immutable' : 'no-cache' }); r.end(dados);
}

const servidor = createServer(async (q, r) => {
  const enviar = (estado, o) => { r.writeHead(estado, { ...SEGURANCA, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); r.end(JSON.stringify(o)); };
  try {
    // Outro site aberto no navegador não pode falar com esta aplicação.
    if (!/^(localhost|127\.0\.0\.1):\d+$/.test(q.headers.host || '')) throw new Erro(403, 'Acesso recusado.');
    if (q.headers.origin && q.headers.origin !== `http://${q.headers.host}`) throw new Erro(403, 'Acesso recusado.');
    const caminho = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (caminho.startsWith('/api/')) {
      const rota = ROTAS.find(([m, re]) => m === q.method && re.test(caminho));
      if (!rota) throw new Erro(404, 'Não existe.');
      if (rota[3] === 'imagem') {
        if (!/^image\//.test(q.headers['content-type'] || '')) throw new Erro(415, 'Use uma imagem PNG, JPG ou WebP.');
        return enviar(200, await rota[2](await imagem(q), ...rota[1].exec(caminho).slice(1)));
      }
      if (q.method !== 'GET' && !/application\/json/.test(q.headers['content-type'] || '')) throw new Erro(415, 'Pedido inválido.');
      const resposta = await rota[2](q.method === 'GET' ? {} : await corpo(q), ...rota[1].exec(caminho).slice(1));
      if (!Buffer.isBuffer(resposta)) return enviar(200, resposta);
      r.writeHead(200, { ...SEGURANCA, 'content-type': 'application/pdf', 'cache-control': 'no-store' }); return r.end(resposta);
    }
    if (q.method !== 'GET') throw new Erro(405, 'Não permitido.');
    if (caminho.startsWith('/capturas/')) return await ficheiro(r, d.CAPTURAS, caminho.slice(10));
    if (caminho.startsWith('/perfil/')) return await ficheiro(r, d.PERFIL, caminho.slice(8));
    return await ficheiro(r, PUBLICO, caminho === '/' ? 'index.html' : caminho);
  } catch (e) {
    const estado = e.estado || (e instanceof EnderecoRecusado || e instanceof URIError ? 400 : 500);
    if (estado === 500) console.error(e);
    enviar(estado, { erro: estado === 500 ? 'Algo falhou no servidor local. Tente de novo.' : e.message });
  }
});
servidor.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `A Pekity já está aberta em http://localhost:${PORTA}` : e); process.exit(e.code === 'EADDRINUSE' ? 0 : 1); });
// Negócios analisados por uma versão anterior ainda não têm a página inicial inteira.
for (const n of d.listar()) if (n.url && !n.exemplo && n.analise_estado === 'pronta' && !d.printsDe(n.id).length) pedirAnalise(n.id);
servidor.listen(PORTA, '127.0.0.1', () => console.log(`Pekity aberta em http://localhost:${PORTA}`));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, async () => { await fechar().catch(() => {}); d.fecharDados(); process.exit(0); });
