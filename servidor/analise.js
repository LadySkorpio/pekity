// Abre o site num navegador real, guarda a página inicial inteira e mede.

import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hostPublico, robotsPermite } from './endereco.js';
import { medirPagina } from './medir-pagina.js';
import { problemasDe } from './problemas.js';

const ECRA = { width: 390, height: 844 };
const MAX_FOTO = 15500; // Acima disto o navegador deixa de conseguir fotografar de uma vez.
const NITIDEZ_PC = 1.5;
const TELEMOVEL = {
  viewport: ECRA, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-PT',
  userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 Pekity/0.1',
};

export class AnaliseImpossivel extends Error {}

let navegador = null;
export async function abrir() {
  // No Windows, a app usa o Edge (ou o Chrome) que já está no computador, em vez de trazer um navegador próprio.
  const proprio = process.env.PEKITY_NAVEGADOR;
  if (!navegador?.isConnected()) navegador = await chromium.launch(proprio ? { executablePath: proprio } : {});
  return navegador;
}
export async function fechar() { await navegador?.close(); navegador = null; }

// Os avisos de cookies tapam o site. São escondidos, nunca aceites.
const SEM_AVISOS = `[id*="cookie" i],[class*="cookie" i],[id*="consent" i],[class*="consent" i],[class*="gdpr" i],[id*="gdpr" i],
[id*="onetrust" i],[class*="cmplz" i],[id*="CybotCookiebot" i],[id*="iubenda" i]{display:none!important}html,body{overflow-y:visible!important;scroll-behavior:auto!important}`;

async function preparar(contexto, permitirLocal) {
  await contexto.route('**/*', async (rota) => {
    const u = new URL(rota.request().url());
    if (!/^https?:$/.test(u.protocol) || permitirLocal || await hostPublico(u.hostname)) return rota.continue();
    return rota.abort('blockedbyclient');
  });
}

async function visitar(pagina, url) {
  let resposta;
  try {
    resposta = await pagina.goto(url, { waitUntil: 'load', timeout: 30000 });
  } catch (e) {
    if (/Timeout/.test(e.message) && pagina.url() !== 'about:blank') return null;
    if (/ERR_NAME_NOT_RESOLVED/.test(e.message)) throw new AnaliseImpossivel('Este endereço não existe. Confirme se está bem escrito.');
    if (/ERR_CERT|ERR_SSL/.test(e.message)) throw new AnaliseImpossivel('O certificado de segurança do site tem um erro e o navegador recusa abri-lo. É um bom motivo para contactar o negócio.');
    if (/ERR_INTERNET_DISCONNECTED/.test(e.message)) throw new AnaliseImpossivel('O computador está sem internet. Tente de novo quando a ligação voltar.');
    throw new AnaliseImpossivel('O site não respondeu. Pode estar em baixo: tente mais tarde.');
  }
  return resposta;
}

async function assentar(pagina) {
  await pagina.addStyleTag({ content: SEM_AVISOS }).catch(() => {});
  await pagina.evaluate(async () => {
    const fim = Math.min(document.documentElement.scrollHeight, 16000);
    for (let y = 0; y < fim; y += 700) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 90)); }
    scrollTo({ top: 0, behavior: 'instant' });
    // Avisos com nomes de classe desconhecidos: janelas fixas que falam de cookies, e o véu por trás.
    let escondeu = false;
    const fixos = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed');
    for (const e of fixos) {
      if (/cookie|consentimento|privacidade|privacy|rgpd/i.test(e.innerText || '') && (e.innerText || '').length < 4000 && !e.querySelector('nav')) { e.style.setProperty('display', 'none', 'important'); escondeu = true; }
    }
    if (escondeu) for (const e of fixos) {
      const r = e.getBoundingClientRect();
      if (!(e.innerText || '').trim() && r.width >= innerWidth * 0.95 && r.height >= innerHeight * 0.9) e.style.setProperty('display', 'none', 'important');
    }
  }).catch(() => {});
  await pagina.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  await pagina.waitForTimeout(350);
}

async function httpsResponde(dominioCompleto) {
  try { await fetch(`https://${dominioCompleto}/`, { redirect: 'manual', signal: AbortSignal.timeout(8000) }); return true; } catch { return false; }
}

async function lerRobots(url) {
  try {
    const r = await fetch(new URL('/robots.txt', url), { signal: AbortSignal.timeout(7000) });
    return r.ok && /text\/plain/.test(r.headers.get('content-type') || '') ? await r.text() : '';
  } catch { return ''; }
}

/**
 * @param {string} url
 * @param {{pasta:string, prefixo:string, aoProgredir?:(t:string)=>void, permitirLocal?:boolean, tratarComo?:object}} op
 */
export async function analisar(url, { pasta, prefixo, aoProgredir = () => {}, permitirLocal = false, tratarComo = null }) {
  mkdirSync(pasta, { recursive: true });
  const inicio = Date.now();
  if (!permitirLocal && !robotsPermite(await lerRobots(url), new URL(url).pathname)) {
    throw new AnaliseImpossivel('O site pede para não ser lido por programas. Abra-o no navegador e cole aqui os seus prints.');
  }

  aoProgredir('A abrir o site no telemóvel');
  const b = await abrir();
  const contexto = await b.newContext(TELEMOVEL);
  try {
    await preparar(contexto, permitirLocal);
    const pagina = await contexto.newPage();
    const cdp = await contexto.newCDPSession(pagina);
    let bytes = 0;
    await cdp.send('Network.enable');
    cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
    pagina.on('dialog', (d) => d.dismiss().catch(() => {}));

    const resposta = await visitar(pagina, url);
    const estado = resposta?.status() ?? 200;
    if (estado === 401 || estado === 403 || estado === 429) throw new AnaliseImpossivel('O site bloqueia leituras automáticas. Abra-o no navegador e cole aqui os seus prints.');
    if (estado >= 400) throw new AnaliseImpossivel(`O site respondeu com um erro (${estado}). Confirme o endereço.`);

    aoProgredir('A medir o que o visitante vê');
    await assentar(pagina);
    const medidas = await pagina.evaluate(medirPagina, { anoAtual: new Date().getFullYear() });
    if (medidas.desafio) throw new AnaliseImpossivel('O site mostra uma verificação contra robôs em vez da página. Abra-o no navegador e cole aqui os seus prints.');

    const final = new URL(pagina.url());
    const https = tratarComo?.https ?? final.protocol === 'https:';
    const semHttpsConfirmado = !https && (tratarComo ? true : !(await httpsResponde(final.hostname)));
    // Numa página quase vazia (só imagem, por exemplo) guarda-se a fotografia e não se mede nada.
    const problemas = medidas.caracteres < 40 ? [] : problemasDe(medidas, { https, bytes, semHttpsConfirmado });

    aoProgredir('A guardar a página inteira no telemóvel');
    const largura = medidas.adaptavel ? ECRA.width : medidas.janela;
    const telemovel = await fotografar(pagina, pasta, `${prefixo}-telemovel.jpg`, largura, TELEMOVEL.deviceScaleFactor);
    for (const p of problemas) {
      if (p.caixa) p.sitio = emPercentagem(p.caixa, largura, telemovel.alturaPagina);
      delete p.caixa;
    }
    await contexto.close();

    aoProgredir('A guardar a página inteira no computador');
    const mesa = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: NITIDEZ_PC, locale: 'pt-PT' });
    let computador = null;
    try {
      await preparar(mesa, permitirLocal);
      const pc = await mesa.newPage();
      pc.on('dialog', (d) => d.dismiss().catch(() => {}));
      await visitar(pc, url); await assentar(pc);
      computador = await fotografar(pc, pasta, `${prefixo}-computador.jpg`, 1280, NITIDEZ_PC);
    } catch { computador = null; } finally { await mesa.close(); }

    return {
      quando: new Date().toISOString(), duracaoMs: Date.now() - inicio, urlFinal: final.toString(),
      problemas, home: { telemovel, computador },
      encontrado: {
        nome: nomeDoNegocio(medidas, final.hostname), email: /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(decodificar(medidas.correio)) ? decodificar(medidas.correio) : '',
        instagram: medidas.insta, telefone: decodificar(medidas.numero).replace(/^[^\d+(]+/, ''),
      },
      medidas: { larguraPagina: medidas.larguraPagina, bytes, textosMedidos: medidas.contraste.medidos },
    };
  } finally { await contexto.close().catch(() => {}); }
}

/** A página de alto a baixo. Devolve as medidas da imagem guardada. */
async function fotografar(pagina, pasta, ficheiro, largura, nitidez) {
  // Há sites que deslizam ao rolar: só se fotografa quando a página parou mesmo no topo.
  await pagina.evaluate(async () => {
    for (let parada = 0, i = 0; parada < 5 && i < 40; i += 1) {
      if (scrollY > 0) { parada = 0; scrollTo({ top: 0, behavior: 'instant' }); } else parada += 1;
      await new Promise((r) => setTimeout(r, 100));
    }
  });
  const altura = await pagina.evaluate(() => Math.max(document.documentElement.scrollHeight, innerHeight));
  // As páginas muito compridas são guardadas com menos nitidez, para caberem inteiras.
  const comprida = altura * nitidez > MAX_FOTO;
  const alturaPagina = Math.min(altura, comprida ? MAX_FOTO : altura);
  await pagina.screenshot({ path: join(pasta, ficheiro), type: 'jpeg', quality: 82, fullPage: true, scale: comprida ? 'css' : 'device', clip: { x: 0, y: 0, width: largura, height: alturaPagina }, animations: 'disabled', timeout: 30000 });
  return { ficheiro, ...medidasJpeg(readFileSync(join(pasta, ficheiro))), alturaPagina, cortada: altura > alturaPagina };
}

function medidasJpeg(b) {
  for (let i = 2; i < b.length - 9;) {
    if (b[i] !== 0xff) { i += 1; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { l: b.readUInt16BE(i + 7), a: b.readUInt16BE(i + 5) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error('JPEG sem medidas');
}

/** Sítio na página em percentagem, para desenhar a qualquer tamanho. */
function emPercentagem(c, largura, altura) {
  const x0 = Math.max(0, c.x - 5); const y0 = Math.max(0, c.y - 5);
  const x1 = Math.min(largura, c.x + c.w + 5); const y1 = Math.min(altura, c.y + c.h + 5);
  if (x1 - x0 < 8 || y1 - y0 < 8) return null;
  const f = (v, t) => Number(((v / t) * 100).toFixed(3));
  return { x: f(x0, largura), y: f(y0, altura), w: f(x1 - x0, largura), h: f(y1 - y0, altura) };
}

function decodificar(t) { try { return decodeURIComponent(t || '').trim(); } catch { return t; } }

export function nomeDoNegocio(m, host) {
  const generico = /^(home|início|inicio|index|bem-vindo.*|página inicial|untitled.*)$/i;
  const raiz = host.replace(/^www\./, '').split('.')[0].replace(/[^a-z0-9]/gi, '').toLowerCase();
  const simples = (t) => t.normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  const partes = `${m.nomeSite || ''} | ${m.titulo}`.split(/\s[|–—·•:-]\s|\s*[|–—]\s*/).map((t) => t.trim()).filter((t) => t && !generico.test(t));
  const igual = partes.find((t) => { const s = simples(t); return s && (raiz.includes(s) || s.includes(raiz)); });
  const nome = igual || partes[0];
  if (nome) return nome.slice(0, 70);
  return raiz ? raiz[0].toUpperCase() + raiz.slice(1) : host;
}
