// A proposta em PDF. As mesmas páginas servem a pré-visualização na ficha e o
// ficheiro final. Fixos: o desenho, os termos e a apresentação da designer.

// ---- O que é de cada pessoa vem do perfil (Definições): nome, foto, logótipo, cor, apresentação, termos, contactos.
export const MOEDAS = ['€', 'R$', 'US$'];
export const TERMOS_BASE = [
  '1. Pagamento: 50% no início e 50% depois da aprovação do design final, por transferência bancária.',
  '2. Recursos como fontes, fotografias de bancos de imagens e ícones pagos não estão incluídos nos valores acima.',
  '3. Trabalho que não esteja descrito nesta proposta é orçamentado à parte.',
  '4. Os prazos contam em dias úteis a partir da entrega de todos os materiais pedidos, e dependem do tempo de resposta às revisões.',
  '5. Direitos de utilização: concluído o trabalho e recebido o pagamento, os direitos sobre o design passam para o cliente.',
  '6. Se o projeto for cancelado depois de começar, o cliente paga a parte do trabalho já feita.',
].join('\n\n');
export const TERMOS_BASE_BR = [
  '1. Pagamento: 50% no início e 50% após a aprovação do design final, por transferência bancária ou Pix.',
  '2. Recursos como fontes, fotos de bancos de imagens e ícones pagos não estão incluídos nos valores acima.',
  '3. Trabalhos que não estejam descritos nesta proposta serão orçados à parte.',
  '4. Os prazos contam em dias úteis a partir da entrega de todos os materiais solicitados e dependem do tempo de resposta às revisões.',
  '5. Direitos de uso: concluído o trabalho e recebido o pagamento, os direitos sobre o design passam para o cliente.',
  '6. Se o projeto for cancelado depois de iniciado, o cliente paga a parte do trabalho já realizada.',
].join('\n\n');
const dinheiro = (perfil, v) => `${perfil.moeda || '€'} ${quantia(v)}`;

// ---- Pontos de partida, um por serviço
const APROVACAO = 'Após aprovação, serão gerados os arquivos que ficarão de posse do cliente.';
const SERVICOS = {
  site: (n, nome) => ({
    servico: n.url ? 'Redesenho do Site' : 'Criação de Site',
    feito: `${n.url ? 'Redesenho' : 'Criação'} do site de ${nome}, onde será feita uma pesquisa de referências após recolher informações do briefing${n.url ? ' e analisar o site atual' : ''}. O processo seguirá com a criação de wireframes, o design das páginas e a criação de apresentação para análise.\n\n${APROVACAO}`,
    prazos: [n.url ? 'Análise do briefing e do site atual' : 'Análise do briefing', 'Pesquisa de referências', 'Criação de wireframes', 'Design das páginas', 'Criação de apresentação'].map((etapa) => ({ etapa, tempo: '' })), prazoTotal: '',
    valores: [{ item: n.url ? 'Redesenho do site' : 'Criação do site', valor: '' }],
  }),
  identidade: (n, nome) => ({
    servico: 'Criação de Identidade Visual',
    feito: `Criação da Identidade Visual de ${nome}, onde será feita uma pesquisa de referências após recolher informações do briefing. O processo seguirá com a criação de sketches, elaboração da marca e criação de apresentação para análise.\n\n${APROVACAO}`,
    prazos: [['Análise do briefing', '1 hora'], ['Pesquisa de referências', '2 horas'], ['Sketches das primeiras versões', '3 dias'], ['Criação de duas versões', '3 dias'], ['Pesquisa de cores', '30 minutos'], ['Aplicação e criação de apresentação', '2 horas']].map(([etapa, tempo]) => ({ etapa, tempo })), prazoTotal: '6 dias (aproximadamente)',
    valores: [{ item: 'Criação de Identidade e materiais para impressão', valor: '' }],
  }),
  // Textos sem palavras só de Portugal ou só do Brasil: a proposta segue para os dois.
  redes: (n, nome) => ({
    servico: 'Gestão de Redes Sociais',
    feito: `Gestão das redes sociais de ${nome}, começando por uma análise dos perfis atuais e de referências do setor. O processo seguirá com a definição da linha editorial e do calendário de publicações, a criação dos conteúdos e o acompanhamento mensal dos resultados.\n\n${APROVACAO.replace('serão gerados os arquivos que ficarão', 'os conteúdos de cada mês ficarão')}`,
    prazos: ['Análise dos perfis atuais', 'Linha editorial e calendário', 'Criação dos primeiros conteúdos', 'Publicação e acompanhamento'].map((etapa) => ({ etapa, tempo: '' })), prazoTotal: '',
    valores: [{ item: 'Gestão mensal das redes sociais', valor: '' }],
  }),
  fotografia: (n, nome) => ({
    servico: 'Sessão Fotográfica',
    feito: `Sessão fotográfica para ${nome}, preparada a partir do briefing: o que fotografar, onde e com que estilo. Depois da sessão, as fotografias são selecionadas, tratadas e entregues em alta resolução, prontas para o site e para as redes sociais.`,
    prazos: ['Briefing e preparação', 'Sessão fotográfica', 'Seleção e tratamento', 'Entrega das fotografias'].map((etapa) => ({ etapa, tempo: '' })), prazoTotal: '',
    valores: [{ item: 'Sessão fotográfica e tratamento das fotografias', valor: '' }],
  }),
  ux: (n, nome) => ({
    servico: 'UX/UI Design',
    feito: `Melhoria da experiência ${n.url ? 'do site' : 'digital'} de ${nome}, começando por perceber quem usa e onde as pessoas têm dificuldades${n.url ? ' no site atual' : ''}. O processo seguirá com a organização das páginas e dos fluxos, a criação de wireframes, o design das interfaces e um protótipo navegável para aprovação.\n\n${APROVACAO}`,
    prazos: [n.url ? 'Análise do briefing e do site atual' : 'Análise do briefing', 'Mapa das páginas e fluxos', 'Criação de wireframes', 'Design das interfaces', 'Protótipo e apresentação'].map((etapa) => ({ etapa, tempo: '' })), prazoTotal: '',
    valores: [{ item: 'UX/UI design', valor: '' }],
  }),
  dev: (n, nome) => ({
    servico: n.url ? 'Melhoria Técnica do Site' : 'Desenvolvimento de Site',
    feito: `${n.url ? 'Melhoria técnica' : 'Desenvolvimento'} do site de ${nome}: ${n.url ? 'análise do site atual e correção do que o deixa lento ou inseguro, ' : ''}desenvolvimento das páginas, adaptação a qualquer dispositivo, preparação para aparecer no Google e publicação com tudo testado.`,
    prazos: [n.url ? 'Análise técnica do site atual' : 'Análise do briefing', 'Desenvolvimento', 'Testes em vários dispositivos', 'Publicação'].map((etapa) => ({ etapa, tempo: '' })), prazoTotal: '',
    valores: [{ item: n.url ? 'Melhoria técnica do site' : 'Desenvolvimento do site', valor: '' }],
  }),
};
export const TIPOS = [['site', 'Site'], ['identidade', 'Identidade visual'], ['redes', 'Redes sociais'], ['fotografia', 'Fotografia'], ['ux', 'UX/UI'], ['dev', 'Desenvolvimento web']];
// Enquanto o negócio só tem o domínio como nome, serve o nome que o site mostra.
const nomeDe = (n) => (/^\S+\.[a-z]{2,}$/i.test(n.nome) && n.analise?.encontrado?.nome) || n.nome;
export const pontoDePartida = (n, tipo = 'site', cliente = nomeDe(n)) => ({ tipo, ...SERVICOS[tipo](n, cliente) });
/** A proposta guardada, ou a de partida no serviço de quem a escreve (tipo vem da profissão escolhida). */
export const propostaDe = (n, tipo = 'site') => n.proposta || { cliente: nomeDe(n), sobre: '', ...pontoDePartida(n, SERVICOS[tipo] ? tipo : 'site') };
/** Muda o cliente e, se o texto ainda for o de partida, também o nome dentro dele. */
export function mudarCliente(n, p, cliente) {
  if (p.feito === pontoDePartida(n, p.tipo, p.cliente).feito) p.feito = pontoDePartida(n, p.tipo, cliente).feito;
  p.cliente = cliente;
}

// ---- Dinheiro: aceita 600, 1250,5 e 1.250,50
export function numero(t) {
  const s = String(t ?? '').replace(/[€\s]/g, ''); if (!s) return null;
  const limpo = /,\d{1,2}$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s;
  return /^\d+(\.\d{1,2})?$/.test(limpo) ? Number(limpo) : NaN;
}
export const quantia = (v) => { const [i, c] = v.toFixed(2).split('.'); return `${i.replace(/\B(?=(\d{3})+$)/g, '.')},${c}`; };
export const somaDe = (p) => Math.round(p.valores.reduce((t, v) => t + (numero(v.valor) || 0), 0) * 100) / 100;

/** O que falta para a proposta poder seguir, com o campo a que diz respeito. */
export function emFalta(p) {
  const f = []; const cheio = (t) => Boolean(String(t).trim());
  if (!cheio(p.cliente)) f.push(['cliente', 'o nome do cliente']);
  if (!cheio(p.feito)) f.push(['feito', 'o que será feito']);
  p.prazos.forEach((x, i) => { if (cheio(x.etapa) && !cheio(x.tempo)) f.push([`prazos-${i}-tempo`, `o tempo de “${x.etapa.trim()}”`]); else if (!cheio(x.etapa) && cheio(x.tempo)) f.push([`prazos-${i}-etapa`, 'o nome de uma etapa']); });
  if (p.prazos.some((x) => cheio(x.etapa)) && !cheio(p.prazoTotal)) f.push(['prazoTotal', 'o prazo total']);
  if (!p.valores.some((x) => cheio(x.item) || cheio(x.valor))) f.push(['valores-0-valor', 'o valor']);
  p.valores.forEach((x, i) => { const v = numero(x.valor); if (Number.isNaN(v)) f.push([`valores-${i}-valor`, `um valor válido em “${x.item.trim() || 'Valores'}”`]); else if (cheio(x.item) && !v) f.push([`valores-${i}-valor`, `o valor de “${x.item.trim()}”`]); else if (!cheio(x.item) && v) f.push([`valores-${i}-item`, 'a descrição de um valor']); });
  return f;
}

// ---- Páginas
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bloco = (tag, cls, x, y, html, mais = '') => `<${tag} class="${cls}" style="${x == null ? '' : `left:${x}px;`}top:${y}px;${mais}">${html}</${tag}>`;
const fio = (x, y, l) => bloco('i', 'fio', x, y, '', `width:${l}px`);
const FUNDO = 745; const ESQ = 56; const COL = 183; const DIR = 539;

// Logótipo, ou o nome quando não há logótipo.
const marca = (perfil, y) => (perfil.logo ? `<img class="logo" src="/perfil/${esc(perfil.logo)}" alt="${esc(perfil.nome)}" style="left:${ESQ}px;top:${y}px">` : bloco('p', 'assina', ESQ, y + 2, esc(perfil.nome)));
const contactos = (perfil) => [['Site', perfil.site], ['E-mail', perfil.email], ['Telefone', perfil.telefone]].filter(([, v]) => v?.trim());
const capa = (p, t, perfil) => `<b class="ola">Olá!</b><b class="num" style="top:52.2px">00</b><h1 class="cliente" style="font-size:${t}px;line-height:${t}px">${esc(p.cliente.trim())}</h1><p class="servico">${esc(p.servico.trim())}</p>${fio(ESQ, 765, 483)}${marca(perfil, 784)}${bloco('p', 'pe cinza dir', null, 791.2, esc(contactos(perfil)[0]?.[1].trim() || ''), 'font-size:14px;line-height:19px')}`;
const interior = (titulo, largura, miolo, n, perfil) => `${fio(ESQ, 43, largura)}${bloco('h2', '', ESQ, 52.2, titulo)}${bloco('b', 'num', null, 52.2, String(n).padStart(2, '0'))}${miolo}${fio(ESQ, 765, 483)}${marca(perfil, 786)}<div class="contactos" style="top:784px">${contactos(perfil).map(([a, b]) => `<p class="pe"><span class="cinza">${a}</span>${esc(b.trim())}</p>`).join('')}</div>`;
// **assim** fica a negrito.
const rico = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

const LETRAS = ['500 18px "P Montserrat"', '600 14px "P Montserrat"', '800 60px "P Montserrat"', '400 10px "P Open Sans"', '600 14px "P Open Sans"', '700 14px "P Open Sans"', '800 14px "P Open Sans"'];
export async function paginasDaProposta(p, perfil = {}) {
  await Promise.all(LETRAS.map((l) => document.fonts.load(l, 'Olá € ç')));
  const regua = document.createElement('div'); regua.className = 'medir-pp'; regua.setAttribute('aria-hidden', 'true'); document.body.append(regua);
  const altura = (texto, largura) => { regua.style.width = `${largura}px`; regua.textContent = texto; return regua.offsetHeight; };
  try { return [...desenhar(p, perfil, altura, regua)].map((h) => `<section class="pp" style="--acento:${/^#[0-9a-f]{6}$/i.test(perfil.cor) ? perfil.cor : '#3f5fe0'}">${h}</section>`); } finally { regua.remove(); }
}

function* desenhar(p, perfil, altura, regua) {
  // O nome cresce para cima a partir do serviço; três linhas no máximo.
  let t = 60; regua.classList.add('titulo'); regua.textContent = p.cliente.trim();
  const palavra = document.createElement('span'); palavra.textContent = p.cliente.trim().split(/\s+/).sort((a, b) => b.length - a.length)[0] || '';
  const cabe = () => { regua.style.fontSize = regua.style.lineHeight = `${t}px`; regua.replaceChildren(palavra); palavra.style.whiteSpace = 'nowrap'; const l = palavra.offsetWidth; regua.textContent = p.cliente.trim(); return l <= 483 && regua.offsetHeight <= t * 3 + 1; };
  while (!cabe() && t > 24) t -= 2;
  regua.classList.remove('titulo'); regua.removeAttribute('style');
  yield capa(p, t, perfil);

  let pagina = 0; let miolo = ''; let y = 0;
  const fechar = (titulo, largura) => { pagina += 1; const h = interior(titulo, largura, miolo, pagina, perfil); miolo = ''; return h; };

  // Apresentação
  const TOPO = 129; y = TOPO; let primeira = true;
  for (const [rotulo, texto] of [['O que será feito?', p.feito], ['Sobre', p.sobre]]) {
    const partes = texto.trim().split(/\n\s*\n/).filter((x) => x.trim()); if (!partes.length) continue;
    const alturas = partes.map((x) => altura(x.trim(), 343)); const total = alturas.reduce((a, b) => a + b + 19, -19);
    if (!primeira) { const ideal = Math.max(TOPO + 257, y + 38); y = ideal + total <= FUNDO || ideal + alturas[0] > FUNDO ? ideal : y + 19; if (y + alturas[0] > FUNDO && alturas[0] <= FUNDO - TOPO) { yield fechar('Apresentação', 202); y = TOPO; } }
    miolo += bloco('h3', '', ESQ, y + 1.4, esc(rotulo)); primeira = false;
    for (let i = 0; i < partes.length; i += 1) {
      let resto = partes[i].trim();
      while (resto) {
        let cabido = resto; let h = altura(cabido, 343);
        if (y + h > FUNDO) {
          if (y > TOPO && h <= FUNDO - TOPO) { yield fechar('Apresentação', 202); y = TOPO; continue; }
          // Um parágrafo maior do que a folha: parte-se entre palavras.
          const q = resto.split(/(?<=\s)/); let a = 0; let b = q.length;
          while (b - a > 1) { const m = (a + b) >> 1; if (y + altura(q.slice(0, m).join('').trimEnd(), 343) <= FUNDO) a = m; else b = m; }
          if (!a) { if (y > TOPO) { yield fechar('Apresentação', 202); y = TOPO; continue; } a = 1; }
          cabido = q.slice(0, a).join(''); h = altura(cabido.trimEnd(), 343);
        }
        miolo += bloco('p', 'texto', 196, y, esc(cabido.trimEnd()), 'width:343px'); resto = resto.slice(cabido.length).trimStart(); y += h + 19;
        if (resto) { yield fechar('Apresentação', 202); y = TOPO; }
      }
    }
  }
  if (miolo) yield fechar('Apresentação', 202);

  // Prazos e valores: a mesma tabela duas vezes
  const TITULO = 'Prazos &amp; Valores'; const L = DIR - COL;
  const prazos = p.prazos.filter((x) => x.etapa.trim() || x.tempo.trim()).map((x) => ({ a: x.etapa.trim(), b: x.tempo.trim() }));
  const valores = p.valores.filter((x) => x.item.trim() || numero(x.valor)).map((x) => ({ a: x.item.trim(), b: dinheiro(perfil, numero(x.valor) || 0) }));
  y = 142;
  for (const [rotulo, linhas, cls, folga, fim, soma] of [
    ['Prazos', prazos, 'cinza', 17, 13, (c) => bloco('p', 'soma prazo', COL, c - 9.5, 'TOTAL:') + bloco('p', 'soma prazo dir', null, c - 9.5, esc(p.prazoTotal.trim()))],
    ['Valores', valores, 'cinza preco', 20, 21, (c) => bloco('p', 'soma', COL, c - 12, 'TOTAL:') + bloco('p', 'soma valor dir', null, c - 11.5, dinheiro(perfil, somaDe(p)))],
  ]) {
    if (!linhas.length) continue;
    const prazo = rotulo === 'Prazos'; const larguras = prazo ? [244, 108] : [250, 100];
    const altos = linhas.map((l) => Math.max(altura(l.a, larguras[0]), altura(l.b, larguras[1])));
    const tudo = folga + altos.reduce((a, b) => a + b + 8, -8) + fim + 60;
    if (y > 142) { y = Math.max(521, y); if (y + tudo > FUNDO) { yield fechar(TITULO, 227); y = 142; } }
    const abrir = () => { miolo += bloco('h3', '', ESQ, y + 1, rotulo) + fio(COL, y, L); y += folga; }; abrir();
    for (let i = 0; i < linhas.length; i += 1) {
      const ultimo = i === linhas.length - 1;
      if (y + altos[i] + (ultimo ? fim + 60 : 0) > FUNDO && y > 170) { miolo += fio(COL, y + 2, L); yield fechar(TITULO, 227); y = 142; abrir(); }
      miolo += bloco('p', 'cinza', COL, y, esc(linhas[i].a), `width:${larguras[0]}px;overflow-wrap:anywhere`) + bloco('p', `${cls} dir`, null, y, esc(linhas[i].b), `max-width:${larguras[1]}px`); y += altos[i] + 8;
    }
    y += fim - 8; miolo += fio(COL, y, L); y += prazo ? 38.5 : 32.5; miolo += soma(y); y += 70;
  }
  if (miolo) yield fechar(TITULO, 227);

  // Termos e apresentação pessoal: texto corrido, que passa à folha seguinte se não couber.
  function* corrido(texto, titulo, largura, x, w, rotulo, antes = '') {
    const partes = String(texto || '').trim().split(/\n\s*\n/).filter((q) => q.trim()); if (!partes.length) return;
    y = TOPO; miolo = antes + (rotulo ? bloco('h3', '', ESQ, y + 1.4, esc(rotulo)) : '');
    for (const parte of partes) {
      let resto = parte.trim();
      while (resto) {
        let cabido = resto; let h = altura(cabido, w);
        if (y + h > FUNDO) {
          if (y > TOPO && h <= FUNDO - TOPO) { yield fechar(titulo, largura); y = TOPO; continue; }
          const q = resto.split(/(?<=\s)/); let a = 0; let b = q.length;
          while (b - a > 1) { const m = (a + b) >> 1; if (y + altura(q.slice(0, m).join('').trimEnd(), w) <= FUNDO) a = m; else b = m; }
          if (!a) { if (y > TOPO) { yield fechar(titulo, largura); y = TOPO; continue; } a = 1; }
          cabido = q.slice(0, a).join(''); h = altura(cabido.trimEnd(), w);
        }
        miolo += bloco('p', 'texto', x, y, rico(cabido.trimEnd()), `width:${w}px`); resto = resto.slice(cabido.length).trimStart(); y += h + 19;
        if (resto) { yield fechar(titulo, largura); y = TOPO; }
      }
    }
    yield fechar(titulo, largura);
  }
  yield* corrido(perfil.termos, 'T&amp;C', 152, 196, 343, 'Termos e condições');
  if (perfil.foto) yield* corrido(perfil.bio, 'Sobre mim', 152, 217, 326, '', `<img class="retrato" src="/perfil/${esc(perfil.foto)}" alt="" style="left:56px;top:132px;width:138px;height:184px">`);
  else yield* corrido(perfil.bio, 'Sobre mim', 152, 196, 343, perfil.nome);
}
