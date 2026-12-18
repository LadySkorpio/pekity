// Corre DENTRO da página analisada. Não pode importar nada.
// Regra da casa: devolver só o que foi medido, com o elemento que o prova.

export function medirPagina({ anoAtual }) {
  const vw = document.documentElement.clientWidth;
  const largura = window.innerWidth;
  const limpo = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const caixa = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
  };
  const visivel = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return false;
    const s = getComputedStyle(el);
    if (s.clip !== 'auto' && /rect\(0px,? 0px/.test(s.clip)) return false;
    return r.bottom + scrollY > 0 && r.right + scrollX > 0;
  };
  const fixo = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) return true; return false; };
  // Um carrossel corta conteúdo de propósito: não é um defeito.
  const dentroDeRolagem = (el) => {
    for (let e = el.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(e).overflowX)) return true;
    }
    return false;
  };

  const todos = [...document.body.querySelectorAll('*')].slice(0, 12000);
  const vistos = todos.filter(visivel);

  // ---- Elementos com texto próprio
  const textos = vistos.map((el) => {
    const t = limpo([...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' '));
    return t.length > 1 && !/^(SCRIPT|STYLE|NOSCRIPT|OPTION)$/.test(el.tagName) ? { el, t, s: getComputedStyle(el) } : null;
  }).filter(Boolean);

  const viewport = document.querySelector('meta[name="viewport"]')?.content || '';
  const adaptavel = /width\s*=\s*(device-width|\d{3})/i.test(viewport);

  // ---- Conteúdo fora do ecrã
  const larguraPagina = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  let corte = null;
  if (adaptavel) {
    const fora = vistos.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.right > 390 + 8 && r.left < 390 && r.left >= -4 && !dentroDeRolagem(el) && !fixo(el);
    });
    const ACAO = /reserv|contact|contat|compr|marc|agend|pedir|peça|orçament|encomend|ligar|menu|enviar|saber mais/i;
    const botao = fora.find((el) => /^(A|BUTTON|INPUT)$/.test(el.tagName) && ACAO.test(limpo(el.textContent) || el.value || ''));
    const comTexto = fora.filter((el) => textos.some((x) => x.el === el)).sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right)[0];
    const el = botao || comTexto || (larguraPagina > 398 ? fora.sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right)[0] : null);
    if (el) corte = { botao: Boolean(botao), texto: limpo(el.textContent || el.value).slice(0, 60), largura: Math.round(larguraPagina), caixa: caixa(el), dir: Math.round(el.getBoundingClientRect().right) };
  }

  // ---- Letra pequena: conta caracteres, não elementos
  let total = 0; let pequenos = 0; let exemploPequeno = null;
  for (const x of textos) {
    const px = parseFloat(x.s.fontSize); total += x.t.length;
    if (px < 12) {
      pequenos += x.t.length;
      if (!exemploPequeno || x.t.length > exemploPequeno.n) exemploPequeno = { n: x.t.length, px: Math.round(px * 10) / 10, caixa: caixa(x.el), texto: x.t.slice(0, 80) };
    }
  }

  // ---- Contraste: só quando o fundo é uma cor lisa e conhecida
  const cor = (c) => {
    const m = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/.exec(c);
    return m ? [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])] : null;
  };
  const lum = ([r, g, b]) => { const f = (v) => { const k = v / 255; return k <= 0.04045 ? k / 12.92 : ((k + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const fundo = (el) => {
    const r = el.getBoundingClientRect();
    // Uma imagem por baixo do texto torna a conta impossível: desiste.
    const px = Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 2); const py = r.top + r.height / 2;
    if (py > 0 && py < innerHeight) {
      for (const p of document.elementsFromPoint(px, py)) if (/^(IMG|VIDEO|CANVAS|PICTURE|SVG)$/i.test(p.tagName)) return null;
    }
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.backgroundImage !== 'none' || Number(s.opacity) < 1 || s.mixBlendMode !== 'normal') return null;
      if (e !== el && /absolute|fixed/.test(getComputedStyle(el).position) ) return null;
      const c = cor(s.backgroundColor);
      if (!c) return null;
      if (c[3] === 1) return c;
      if (c[3] > 0) return null;
    }
    return [255, 255, 255, 1];
  };
  let medidos = 0; const fracos = [];
  for (const x of textos) {
    const c = cor(x.s.color); if (!c || c[3] < 1 || x.s.textShadow !== 'none' || !/[\p{L}\d]/u.test(x.t)) continue;
    if (x.el.closest('[disabled],[aria-disabled="true"]')) continue;
    const f = fundo(x.el); if (!f) continue;
    medidos += 1;
    const a = lum(c); const b = lum(f); const razao = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const px = parseFloat(x.s.fontSize); const grande = px >= 24 || (px >= 18.66 && Number(x.s.fontWeight) >= 700);
    // Razão muito perto de 1 costuma ser texto escondido de propósito.
    if (razao < (grande ? 3 : 4.5) && razao > 1.15) fracos.push({ razao: Math.floor(razao * 10) / 10, texto: x.t.slice(0, 80), n: x.t.length, caixa: caixa(x.el) });
  }
  fracos.sort((a, b) => (b.n > 20) - (a.n > 20) || a.razao - b.razao);

  // ---- Telefone, e-mail e redes
  const corpo = limpo(document.body.innerText);
  const links = [...document.querySelectorAll('a[href]')].map((a) => ({ a, href: a.href, t: limpo(a.textContent) }));
  const RE_TEL = /(?:\+351[\s.-]?)?\b[29][1-9]\d[\s.-]?\d{3}[\s.-]?\d{3}\b|(?:\+55[\s.-]?)?\(\d{2}\)\s?9?\d{4}[\s.-]?\d{4}\b/;
  const telEl = textos.filter((x) => RE_TEL.test(x.t) && !/nif|nipc|contribuinte|cnpj/i.test(x.t)).sort((a, b) => a.t.length - b.t.length)[0];
  const telLink = links.find((l) => l.href.startsWith('tel:'));
  const chat = links.some((l) => /wa\.me|whatsapp/.test(l.href));
  const correio = links.find((l) => l.href.startsWith('mailto:'))?.href.slice(7).split('?')[0]
    || corpo.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/)?.[0] || '';
  const insta = links.map((l) => /instagram\.com\/([\w.]{2,30})\/?(?:\?|$)/.exec(l.href)?.[1]).find((h) => h && !/^(p|reel|explore|accounts)$/.test(h)) || '';
  const contacto = links.some((l) => /contact|contat/i.test(l.href + l.t)) || /contact[eo]|contat/i.test(corpo) || document.querySelector('form textarea') !== null;

  // ---- Imagens partidas
  const partidas = [...document.images].filter((i) => i.currentSrc && !i.currentSrc.startsWith('data:') && i.complete && i.naturalWidth === 0 && i.checkVisibility?.());

  // ---- Ano do rodapé
  const copy = textos.map((x) => ({ x, m: /(?:©|\(c\)|copyright|direitos reservados)[^\d]{0,40}((?:19|20)\d{2})(?:\s*[-–]\s*((?:19|20)\d{2}))?/i.exec(x.t) || /((?:19|20)\d{2})[^\d]{0,30}(?:©|todos os direitos)/i.exec(x.t) })).find((o) => o.m);
  const ano = copy ? Number(copy.m[2] || copy.m[1]) : null;

  // ---- Alvos pequenos para o dedo, fora de texto corrido
  const alvos = vistos.filter((el) => /^(A|BUTTON)$/.test(el.tagName) && limpo(el.textContent) && !el.closest('p, figcaption, [class*="cookie" i]'));
  const alvosPequenos = alvos.filter((el) => { const r = el.getBoundingClientRect(); return r.height < 24; });

  const titulo = limpo(document.title);
  const og = document.querySelector('meta[property="og:site_name"]')?.content || '';
  return {
    larguraEcra: vw, janela: largura, adaptavel, viewport, larguraPagina, corte,
    texto: { total, pequenos, exemplo: exemploPequeno },
    contraste: { medidos, fracos: fracos.length, pior: fracos[0] || null },
    telefone: telEl ? { texto: telEl.t.match(RE_TEL)[0], caixa: caixa(telEl.el) } : null,
    telefoneLigavel: Boolean(telLink) || chat, numero: telLink ? telLink.href.slice(4) : (telEl?.t.match(RE_TEL)[0] || ''),
    correio, insta, contacto: Boolean(contacto || telEl || telLink || correio || chat || insta),
    partidas: { n: partidas.length, caixa: partidas[0] ? caixa(partidas[0]) : null, alt: partidas[0]?.alt || '' },
    ano: ano && ano > 1995 && ano < anoAtual - 1 ? { ano, caixa: caixa(copy.x.el) } : null,
    alvos: { total: alvos.length, pequenos: alvosPequenos.length, caixa: alvosPequenos[0] ? caixa(alvosPequenos[0]) : null },
    titulo, descricao: limpo(document.querySelector('meta[name="description"]')?.content), nomeSite: limpo(og),
    caracteres: corpo.length, altura: document.documentElement.scrollHeight,
    desafio: /just a moment|attention required|verify you are human|checking your browser|access denied/i.test(titulo + ' ' + corpo.slice(0, 300)),
  };
}
