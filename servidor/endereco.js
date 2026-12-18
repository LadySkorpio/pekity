// Validação de endereços e robots.txt.
// Adaptado do motor do AuditeXO (core/src/normalize.js e robots.js).

import { lookup } from 'node:dns/promises';

export class EnderecoRecusado extends Error {}

const LOCAL = /^(localhost|.*\.(local|test|internal|localhost|home|lan))$/i;

export function ipPrivado(ip) {
  const v4 = ip.replace(/^::ffff:/i, '');
  if (/^\d+\.\d+\.\d+\.\d+$/.test(v4)) {
    const [a, b] = v4.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254)
      || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  return /^(::1?$|f[cd]|fe[89ab])/i.test(ip);
}

/** Transforma o que foi colado num endereço http(s) público, ou explica porque não dá. */
export function normalizar(entrada) {
  let bruto = String(entrada || '').trim().replace(/\s+/g, '');
  if (!bruto) throw new EnderecoRecusado('Escreva o endereço do site, por exemplo padaria.pt.');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(bruto)) bruto = `https://${bruto}`;
  let u;
  try { u = new URL(bruto); } catch { throw new EnderecoRecusado(`"${entrada}" não parece um endereço. Experimente no formato padaria.pt.`); }
  if (!/^https?:$/.test(u.protocol)) throw new EnderecoRecusado('Só é possível analisar endereços http ou https.');
  const host = u.hostname.toLowerCase();
  if (LOCAL.test(host) || /^[\d.]+$/.test(host) || host.startsWith('[')) throw new EnderecoRecusado('Esse endereço só existe dentro de uma rede privada. Use o endereço público do site.');
  if (!host.includes('.')) throw new EnderecoRecusado(`Falta o fim do endereço, por exemplo ${host}.pt.`);
  if (/(^|\.)(instagram|facebook|linkedin|tiktok)\.com$/.test(host)) throw new EnderecoRecusado('Isto é uma rede social, não um site. Adicione o negócio pelo nome e guarde o perfil na ficha.');
  u.hash = ''; u.username = ''; u.password = '';
  return { url: u.toString(), dominio: host.replace(/^www\./, '') };
}

const cacheHosts = new Map();
/** Impede que uma página analisada leve o navegador para a rede de casa. */
export async function hostPublico(host) {
  if (LOCAL.test(host)) return false;
  if (!cacheHosts.has(host)) {
    cacheHosts.set(host, lookup(host.replace(/^\[|\]$/g, ''), { all: true })
      .then((r) => r.every((x) => !ipPrivado(x.address)))
      .catch(() => true)); // sem DNS o próprio navegador dará o erro certo
  }
  return cacheHosts.get(host);
}

/** O robots.txt fecha a página a todos os programas, ou a nós em particular? */
export function robotsPermite(texto, caminho, agente = 'pekity') {
  const grupos = []; let atual = null; let aJuntar = false;
  for (const bruta of String(texto || '').split(/\r?\n/)) {
    const linha = bruta.replace(/#.*$/, '').trim();
    const sep = linha.indexOf(':');
    if (sep < 0) continue;
    const campo = linha.slice(0, sep).trim().toLowerCase(); const valor = linha.slice(sep + 1).trim();
    if (campo === 'user-agent') {
      if (!atual || !aJuntar) { atual = { agentes: [], regras: [] }; grupos.push(atual); aJuntar = true; }
      atual.agentes.push(valor.toLowerCase());
    } else if ((campo === 'allow' || campo === 'disallow') && atual) {
      aJuntar = false; atual.regras.push({ permite: campo === 'allow', padrao: valor });
    }
  }
  const grupo = grupos.find((g) => g.agentes.some((a) => a !== '*' && a && agente.includes(a)))
    || grupos.find((g) => g.agentes.includes('*'));
  if (!grupo) return true;
  let melhor = null;
  for (const r of grupo.regras) {
    if (!r.padrao) continue;
    const fim = r.padrao.endsWith('$');
    const corpo = (fim ? r.padrao.slice(0, -1) : r.padrao).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    if (!new RegExp(`^${corpo}${fim ? '$' : ''}`).test(caminho)) continue;
    const peso = r.padrao.length;
    if (!melhor || peso > melhor.peso || (peso === melhor.peso && r.permite)) melhor = { peso, permite: r.permite };
  }
  return !melhor || melhor.permite;
}
