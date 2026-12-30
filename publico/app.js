import { simboloPekity, palavraPekity } from './simbolos.js';
import { t, traduzir, definirLingua } from './lingua.js';
import { AREAS, nomeDaArea, desenhoDaArea } from './areas.js';
import { icone } from './icones.js';
import { sugerir } from './mensagens.js';
import { OFICIOS, ORDEM_OFICIOS, oficioDe } from './oficios.js';
import { propostaDe as propostaBase, TIPOS, pontoDePartida, mudarCliente, paginasDaProposta, emFalta, numero, quantia, somaDe, MOEDAS, TERMOS_BASE, TERMOS_BASE_BR } from './proposta.js';

// Redes sociais: a Pekity guarda o perfil, e a pessoa cola um print.
const REDES = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn' };
const ORIGENS = [['site', 'Site'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok'], ['linkedin', 'LinkedIn'], ['google', 'Google'], ['outro', 'Outro']];
const noMac = /Mac/.test(navigator.platform);
// O trabalho principal de quem usa: muda o que aparece primeiro, as mensagens e a proposta de partida.
const of = () => oficioDe(S.definicoes.oficio);
const propostaDe = (n) => propostaBase(n, of().proposta);
const escolhaOficio = (legenda, ajuda = '', erro = '') => `<fieldset class="oficios"><legend>${legenda}</legend>${ajuda ? `<p class="ajuda-oficio">${ajuda}</p>` : ''}<div class="oficios-grelha">${ORDEM_OFICIOS.map((k) => `<button type="button" class="pais oficio" data-a="oficio" data-v="${k}" data-foco="oficio-${k}" aria-pressed="${S.definicoes.oficio === k}"><b>${OFICIOS[k].nome}</b><span>${OFICIOS[k].sub}</span></button>`).join('')}</div>${erro ? `<p class="erro" id="erro-oficio" role="alert">${erro}</p>` : ''}</fieldset>`;
async function escolherOficio(k) {
  if (!OFICIOS[k]) return;
  // A frase "Sou X, ..." acompanha a área enquanto for a que a Pekity pôs; se a pessoa a escreveu, fica.
  const prof = S.definicoes.profissao.trim(); const mud = { oficio: k };
  if (!prof || ORDEM_OFICIOS.some((o) => OFICIOS[o].frase && OFICIOS[o].frase === prof)) mud.profissao = OFICIOS[k].frase;
  const novo = !S.definicoes.oficio; Object.assign(S.definicoes, mud); S.faltaOficio = false; desenhar();
  await guardarDef(mud); desenhar();
  if (S.definicoes.configurado && novo) avisar(`Pronto. A Pekity está adaptada a ${OFICIOS[k].nome.toLowerCase()}.`);
}
const ETAPAS = ['', 'A contactar', 'Enviado', 'Respondeu', 'Proposta', 'Fechado'];
const VAZIAS = ['', 'Em Nova prospeção, cole um site ou uma rede social para juntar o primeiro.', 'Quem já recebeu uma mensagem fica aqui.', 'Arraste para aqui quem respondeu.', 'Arraste para aqui quem recebeu uma proposta.', 'O seu primeiro cliente vai aparecer aqui.'];
const $ = (s, e = document) => e.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const S = { negocios: [], definicoes: { nome: '', dias: 4, meta: 10, profissao: '', foto: '', logo: '', cor: '#3f5fe0', bio: '', termos: '', site: '', email: '', telefone: '', moeda: '€', lingua: 'pt-PT', oficio: '', configurado: false }, eventos: {}, provas: {}, carregado: false, erroCampo: '', semSite: false, novo: '', areaNova: '', areaAlvo: null, ecra: 'computador', versao: {}, aba: {}, marca: null, grande: false, aceso: null, copiada: null, novaPeca: null, previa: {}, aGerar: false, confirmar: false };

// ---------------------------------------------------------------- servidor
async function api(metodo, caminho, corpo) {
  let r;
  try {
    r = await fetch(`/api${caminho}`, { method: metodo, headers: corpo ? { 'content-type': 'application/json' } : metodo === 'GET' ? {} : { 'content-type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined });
  } catch { throw new Error('A Pekity foi fechada neste computador. Abra-a de novo e recarregue a página.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || 'Não foi possível guardar.');
  return j;
}
let recebidos = 0;
function receber({ negocio, eventos, prints, erros }) {
  recebidos += 1;
  const i = S.negocios.findIndex((n) => n.id === negocio.id);
  if (i < 0) S.negocios.push(negocio); else S.negocios[i] = negocio;
  S.eventos[negocio.id] = eventos; S.provas[negocio.id] = { prints, erros };
}
const negocio = (id) => S.negocios.find((n) => n.id === Number(id));

// ---------------------------------------------------------------- datas
const isoDe = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hoje = () => isoDe(new Date());
const distancia = (iso) => Math.round((new Date(`${iso}T12:00`) - new Date(`${hoje()}T12:00`)) / 864e5);
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const diaMes = (d) => `${d.getDate()} ${MESES[d.getMonth()]}`;
const semana = (d) => d.toLocaleDateString('pt-PT', { weekday: 'long' }).replace('-feira', '');
function quando(iso) {
  if (!iso) return 'sem data';
  const n = distancia(iso); const d = new Date(`${iso}T12:00`);
  if (n === 0) return 'hoje'; if (n === -1) return 'ontem'; if (n === 1) return 'amanhã';
  if (n < -1 && n > -14) return `há ${-n} dias`;
  if (n > 1 && n < 7) return `${semana(d)}, ${d.getDate()}`;
  return diaMes(d);
}
const tom = (n) => (!n.proxima_data || n.arquivado ? '' : distancia(n.proxima_data) < 0 ? 'atraso' : distancia(n.proxima_data) === 0 ? 'hoje' : '');

// ---------------------------------------------------------------- percursos
function rota() {
  const [, v = 'hoje', id] = location.hash.split('/');
  return { vista: ['hoje', 'negocios', 'arquivo', 'definicoes'].includes(v) ? v : 'hoje', id: id ? Number(id) : null };
}
const ir = (h) => { if (location.hash === h) desenhar(); else location.hash = h; };

const ativos = () => S.negocios.filter((n) => !n.arquivado);
const porFecho = (a, b) => (b.fechado_em || '').localeCompare(a.fechado_em || '') || a.id - b.id;
const porData = (a, b) => (a.proxima_data || '9') < (b.proxima_data || '9') ? -1 : (a.proxima_data || '9') > (b.proxima_data || '9') ? 1 : a.id - b.id;
// Dentro de cada grupo, primeiro quem respondeu, depois propostas, mensagens a repetir e primeiras mensagens.
const PESO = [0, 3, 2, 0, 1, 4];
const porPeso = (a, b) => PESO[a.etapa] - PESO[b.etapa] || porData(a, b);
function grupos() {
  const l = ativos().filter((n) => n.proxima_data && n.etapa < 5).sort(porData);
  const vence = l.filter((n) => distancia(n.proxima_data) <= 0);
  return {
    atrasados: l.filter((n) => distancia(n.proxima_data) < 0).sort(porPeso), hoje: l.filter((n) => distancia(n.proxima_data) === 0).sort(porPeso), vence,
    seguir: l.filter((n) => distancia(n.proxima_data) > 0), semData: ativos().filter((n) => !n.proxima_data && n.etapa < 5),
  };
}

// ---------------------------------------------------------------- peças comuns
const ladrilho = (n, t, extra = '') => `<span class="ladrilho e${n.etapa} ${extra}" style="--t:${t}px" title="${nomeDaArea(n.area)}">${desenhoDaArea(n.area, Math.round(t * 0.66), true)}</span>`;
const data = (n) => `<time class="data ${tom(n)}" ${n.proxima_data ? `datetime="${n.proxima_data}"` : ''}>${esc(quando(n.proxima_data))}</time>`;

// Fechada ou aberta, a barra fica como foi deixada.
let barraFechada = false; try { barraFechada = localStorage.getItem('barra') === 'fechada'; } catch { /* sem memória no navegador */ }
function barra(r) {
  const g = grupos(); const agora = g.atrasados.length + g.hoje.length;
  const item = (v, nome, ic, conta) => `<li><a href="#/${v}" ${r.vista === v ? 'aria-current="page"' : ''}>${icone(ic)}<span>${nome}</span>${conta ? `<b>${conta}</b>` : ''}</a></li>`;
  return `<a class="nome" href="#/hoje" aria-label="pekity">${simboloPekity}${palavraPekity}</a>
  <nav id="menu-principal" aria-label="Principal"><ul>${item('hoje', 'Hoje', 'hoje', agora)}${item('negocios', 'Prospeções', 'quadro', ativos().length)}${item('arquivo', 'Arquivo', 'arquivo', S.negocios.length - ativos().length)}${item('definicoes', 'Definições', 'definicoes')}</ul></nav>
  <div class="fundo">${S.negocios.some((n) => n.exemplo) ? `<p class="exemplos">${S.negocios.every((n) => n.exemplo) ? 'Os negócios que vê são exemplos inventados.' : 'Ainda há exemplos inventados na lista.'}<button type="button" data-a="apagar-exemplos">Apagar exemplos</button></p>` : ''}<button type="button" class="dobrar" data-a="barra" data-foco="barra" aria-expanded="${!barraFechada}" aria-controls="menu-principal" aria-label="${barraFechada ? 'Abrir' : 'Fechar'} a barra lateral">${icone('barra')}<span aria-hidden="true">${barraFechada ? 'Abrir' : 'Fechar'} barra</span></button></div>`;
}

// O mesmo botão no formulário e na ficha; a lista de áreas é uma só, fora da página que se redesenha.
const botaoArea = (area, foco, classe = '') => `<button type="button" class="escolher-area ${classe}" popovertarget="areas" data-a="area" data-foco="${foco}" aria-label="${area ? `Área: ${nomeDaArea(area)}. Mudar` : 'Escolher a área do negócio'}">${classe ? '' : desenhoDaArea(area, 20)}<span>${nomeDaArea(area) || 'Escolher área'}</span>${icone('abrir', 16)}</button>`;
function listaAreas(atual) {
  return `<h2>Área do negócio</h2><div class="opcoes">${AREAS.map((a, i) => `<button type="button" class="opcao-area" data-area="${a.id}" aria-pressed="${a.id === atual}" ${a.id === atual || (!atual && !i) ? 'autofocus tabindex="0"' : 'tabindex="-1"'}>${desenhoDaArea(a.id, 34)}<span>${a.nome}</span></button>`).join('')}</div>`;
}
async function escolherArea(area) {
  const alvo = S.areaAlvo; $('#areas').hidePopover();
  if (!alvo) { S.areaNova = area; desenharNova(); $('#novo').focus(); return; }
  await despejar(alvo); try { receber(await api('PATCH', `/negocios/${alvo}`, { area })); desenhar(); } catch (e) { falha(e); }
}

function adicionar() {
  const s = S.semSite; const rede = of().comeca === 'rede'; const br = S.definicoes.lingua === 'pt-BR' ? '.com.br' : '.pt';
  return `<form class="adicionar" data-f="adicionar" novalidate>
    <label for="novo">${s ? 'Nome do negócio' : rede ? 'Rede social ou site' : 'Site ou rede social'}</label>
    <div class="campo-botao"><input id="novo" data-foco="novo" name="valor" autocomplete="off" spellcheck="false" ${s ? '' : 'inputmode="url" autocapitalize="off"'} value="${esc(S.novo)}" placeholder="${s ? 'Mercearia da Praça' : rede ? `instagram.com/padaria ou padaria${br}` : `padaria${br} ou instagram.com/padaria`}" ${S.erroCampo ? 'aria-invalid="true" aria-describedby="novo-erro"' : ''}>
    <button class="botao">Adicionar</button></div>
    ${S.erroCampo ? `<p class="erro" id="novo-erro">${esc(S.erroCampo)}</p>` : ''}
    <div class="opcoes-novo">${botaoArea(S.areaNova, 'area-nova')}<button type="button" class="discreto" data-a="sem-site" aria-label="${rede ? (s ? 'Tem perfil ou site? Adicionar pelo endereço' : 'Não tem perfil? Adicionar pelo nome') : (s ? 'Tem site? Adicionar pelo endereço' : 'Não tem site? Adicionar pelo nome')}">${rede ? (s ? 'Tem perfil ou site?' : 'Não tem perfil?') : (s ? 'Tem site?' : 'Não tem site?')}</button></div></form>`;
}

// O botão está no topo de todos os ecrãs; o formulário vive numa janela à parte.
const botaoNova = (classe = '') => `<button type="button" class="botao nova ${classe}" data-a="nova" data-foco="nova" aria-haspopup="dialog">${icone('juntar')}Nova prospeção</button>`;
// O topo é o mesmo em todos os ecrãs: à esquerda onde se está, à direita o botão, sempre no mesmo sítio.
const topoVista = (esquerda, classe = '') => `<div class="topo-v">${esquerda}${botaoNova(classe)}</div>`;
const dataDeHoje = () => `<p class="data-p">${semana(new Date())}, ${diaMes(new Date())}</p>`;
function desenharNova() {
  const j = $('#nova'); const act = document.activeElement; const foco = j.contains(act) && act.dataset.foco;
  const meta = S.definicoes.meta || 10; const feitos = daSemana(); const porEnviar = ativos().filter((n) => n.etapa === 1).length;
  const pontos = meta <= 20 ? `<span class="pontos-p" aria-hidden="true">${Array.from({ length: meta }, (_, i) => `<i class="${i < feitos ? 'cheio' : ''}"></i>`).join('')}</span>` : '';
  $('.novos-p', j).innerHTML = `<div class="topo-p"><h2 id="titulo-nova">Nova prospeção</h2><button type="button" class="so-icone" data-a="fechar-nova" aria-label="Fechar">${icone('fechar')}</button></div>
    <p class="meta-p">${pontos}<span>Esta semana: <b>${feitos} de ${meta}</b>${feitos >= meta ? '. Meta cumprida. Bom trabalho!' : ''}</span></p>
    ${adicionar()}
    <p class="dica">${porEnviar ? `${contar(porEnviar, 'negócio espera', 'negócios esperam')} pela primeira mensagem. Cada cliente começa aqui.` : 'Cada negócio que guarda pode ser o próximo cliente.'}</p>`;
  traduzir(j); if (foco) $(`[data-foco="${foco}"]`, j)?.focus();
}
function abrirNova() {
  const j = $('#nova'); if (j.open) return;
  S.erroCampo = ''; desenharNova();
  // Com a janela aberta, o resto da página fica inativo: a lista de áreas tem de estar dentro dela.
  j.append($('#areas')); j.showModal(); $('#novo').focus();
}
$('#nova').addEventListener('close', () => { document.body.append($('#areas')); S.erroCampo = ''; $('[data-foco="nova"]')?.focus({ preventScroll: true }); });
// Fecha ao carregar fora; com a lista de áreas aberta, o primeiro toque fecha só a lista.
$('#nova').addEventListener('pointerdown', (e) => { if (e.target.id === 'nova' && !$('#areas').matches(':popover-open')) e.target.close(); });

// ---------------------------------------------------------------- hoje
function linha(n, sel, base) {
  const estado = n.analise_estado === 'a-correr' ? `${esc(n.analise_texto)}…` : esc(n.proxima_accao || ETAPAS[n.etapa]);
  return `<li style="view-transition-name:n${n.id}"><a class="linha" href="#/${base}/${n.id}" ${sel ? 'aria-current="true"' : ''}>${ladrilho(n, 48)}<span class="quem"><b>${esc(n.nome)}</b><span>${estado}</span></span>${data(n)}</a></li>`;
}
function vistaHoje(r) {
  const g = grupos(); const conta = g.atrasados.length + g.hoje.length;
  const aberto = negocio(r.id); const comPlano = !aberto && larga();
  const bloco = (t, l) => (l.length ? `<section><h2>${t}</h2><ul>${l.map((n) => linha(n, aberto?.id === n.id, 'hoje')).join('')}</ul></section>` : '');
  const d = new Date(); const titulo = !S.negocios.length ? 'O primeiro cliente começa aqui' : conta === 0 ? 'Dia livre para novos clientes' : conta === 1 ? '1 contacto para hoje' : `${conta} contactos para hoje`;
  const pergunta = S.definicoes.configurado && !S.definicoes.oficio ? `<section class="pergunta-oficio">${escolhaOficio('Qual é o seu trabalho principal?', 'A Pekity passa a adaptar ao seu trabalho as mensagens, a proposta e o que mostra primeiro. Pode mudar em Definições.')}</section>` : '';
  return `<div class="duas ${r.id ? 'com-ficha' : ''}"><div class="lista">${comPlano ? '<h2 class="agenda">Agenda</h2>' : larga() || aberto ? `<h1 class="agenda">${titulo}</h1>` : `${topoVista(dataDeHoje())}<h1>${titulo}</h1>`}${pergunta}
    ${bloco('Atrasados', g.atrasados)}${bloco(`Hoje, ${semana(d)} ${d.getDate()}`, g.hoje)}${bloco('A seguir', g.seguir)}${bloco('Sem data', g.semData)}
    ${!ativos().length ? `<p class="vazio">${of().comeca === 'rede' ? 'Em Nova prospeção, cole a rede social ou o site de um negócio que podia mostrar-se melhor. De uma rede social, traga um print; de um site, a Pekity guarda a página inicial inteira. Depois marque o que pode melhorar e escreva a primeira mensagem.' : 'Em Nova prospeção, cole o site ou a rede social de um negócio que podia mostrar-se melhor. A Pekity guarda a página inicial inteira do site (de uma rede social, traz um print) para marcar o que pode melhorar e escrever a primeira mensagem.'}</p>` : ''}</div>
    ${aberto ? ficha(aberto, 'hoje') : comPlano ? plano(g) : ''}</div>`;
}

// ---------------------------------------------------------------- o plano do dia
// Ao abrir a Pekity: o que fazer primeiro, por ordem, e quantos negócios novos já entraram esta semana.
function daSemana() {
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return S.negocios.filter((n) => !n.exemplo && new Date(n.criado) >= d).length;
}
const contar = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
function plano(g) {
  const responder = g.vence.filter((n) => n.etapa === 3);
  const seguir = g.vence.filter((n) => n.etapa === 2 || n.etapa === 4).sort(porPeso);
  const primeiras = g.vence.filter((n) => n.etapa === 1);
  // Cada frase na sua linha.
  const frase = responder.length ? [`${responder.length === 1 ? 'Uma pessoa respondeu' : `${responder.length} pessoas responderam`}!`, `Comece por ${responder.length === 1 ? 'ela' : 'elas'}.`]
    : seguir.length ? [`${contar(seguir.length, 'contacto', 'contactos')} à espera de seguimento.`]
      : primeiras.length ? [`${contar(primeiras.length, 'primeira mensagem', 'primeiras mensagens')} por enviar.`]
        : ['Vamos conquistar o próximo cliente?', 'Há negócios à espera de si.'];
  // Uma só fila, pela ordem certa; o resto fica na agenda.
  const fila = [...responder, ...seguir, ...primeiras]; const mostrar = 4;
  const acao = (n) => (n.etapa === 3 ? 'Responder' : n.etapa === 1 ? 'Escrever' : 'Abrir');
  const passos = fila.length ? `<section class="etapa-p"><h3>Por onde começar</h3><ol>${fila.slice(0, mostrar).map((n) => `<li><a class="passo-p" href="#/hoje/${n.id}">${ladrilho(n, 44)}<span class="quem"><b>${esc(n.nome)}</b><span>${esc(n.proxima_accao || ETAPAS[n.etapa])}</span></span>${data(n)}<span class="ir">${acao(n)}${icone('voltar', 16)}</span></a></li>`).join('')}</ol>${fila.length > mostrar ? `<p class="mais-p">E mais ${fila.length - mostrar} na agenda, ao lado.</p>` : ''}</section>` : '';
  const proximo = g.seguir[0];
  const sub = passos ? '' : proximo ? `O próximo contacto é ${esc(quando(proximo.proxima_data))}.` : 'Cada negócio que guarda pode ser o próximo cliente.';
  return `<div class="plano">${topoVista(dataDeHoje())}<h1>${frase.map((f) => `<span>${esc(f)}</span>`).join(' ')}</h1>${sub ? `<p class="sub-p">${sub}</p>` : ''}
    ${passos ? `<div class="passos-p">${passos}</div>` : ''}</div>`;
}

// ---------------------------------------------------------------- quadro
function cartao(n) {
  return `<li style="view-transition-name:n${n.id}${S.movido === n.id ? ';view-transition-class:movido' : ''}"><a class="cartao ${S.movido === n.id ? 'chegou' : ''}" draggable="true" data-id="${n.id}" href="#/negocios/${n.id}"><span class="capa e${n.etapa}" title="${nomeDaArea(n.area)}">${desenhoDaArea(n.area, 56, true)}</span><b>${esc(n.nome)}</b><span class="passo">${esc(n.analise_estado === 'a-correr' ? `${n.analise_texto}…` : n.etapa === 5 ? 'Cliente' : n.proxima_accao)}</span>${n.etapa < 5 ? data(n) : ''}</a></li>`;
}
function vistaNegocios(r) {
  const n = negocio(r.id);
  if (n) return `<div class="so-ficha">${ficha(n, 'negocios')}</div>`;
  return `<div class="quadro">${topoVista('<h1>Prospeções</h1>')}<div class="colunas">${[1, 2, 3, 4, 5].map((e) => {
    const l = ativos().filter((x) => x.etapa === e).sort(e === 5 ? porFecho : porData);
    return `<section class="coluna" data-etapa="${e}" aria-labelledby="c${e}"><h2 id="c${e}"><i class="e${e}"></i>${ETAPAS[e]}<span>${l.length}</span></h2><ul>${l.map(cartao).join('')}</ul>${l.length ? '' : `<p class="vazio">${VAZIAS[e]}</p>`}</section>`;
  }).join('')}</div></div>`;
}

// ---------------------------------------------------------------- ficha
const provas = (n) => S.provas[n.id] || { prints: [], erros: [] };
const incluidos = (n) => provas(n).erros.filter((e) => e.incluir);
const ABAS = [['site', 'Site'], ['mensagem', 'Mensagem'], ['proposta', 'Proposta'], ['dados', '<span>Contactos<i> e notas</i></span>']];
// Sem erros anotados o trabalho é ver o site; depois disso é escrever.
const abaDe = (n) => S.aba[n.id] || (n.url && n.etapa === 1 && !provas(n).erros.length ? 'site' : 'mensagem');

function ficha(n, base) {
  const aba = abaDe(n); const { erros } = provas(n);
  if (S.grande && !printDe(n)) S.grande = false;
  if (S.grande) return estudio(n);
  return `<article class="ficha com-${aba}" data-id="${n.id}" aria-label="${esc(n.nome)}">
  ${topoVista(`<a class="volta" href="#/${base}">${icone('voltar')}${base === 'hoje' ? 'Hoje' : n.arquivado ? 'Arquivo' : 'Prospeções'}</a>`, 'claro')}
  <header class="topo e${n.etapa} ${S.novaPeca === n.id ? 'cresce' : ''}"><button type="button" class="icone-area" popovertarget="areas" data-a="area" tabindex="-1" aria-hidden="true">${desenhoDaArea(n.area, 72)}</button><div class="titulo"><textarea class="nome-negocio" data-c="nome" data-foco="nome" aria-label="Nome do negócio" rows="1" maxlength="90" spellcheck="false">${esc(n.nome)}</textarea><p>${botaoArea(n.area, 'area', 'na-ficha')}${n.url && !n.exemplo ? `<a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.dominio)}${icone('fora', 15)}</a>` : n.perfil ? `<a href="${esc(n.perfil)}" target="_blank" rel="noopener noreferrer">${REDES[n.rede] || 'Perfil'}${icone('fora', 15)}</a>` : n.dominio ? `<span>${esc(n.dominio)}</span>` : '<span>Sem site</span>'}${n.local ? `<span>${esc(n.local)}</span>` : ''}${n.exemplo ? '<span>Exemplo</span>' : ''}</p></div>${menu(n)}</header>
  <ol class="etapas" aria-label="Etapa">${[1, 2, 3, 4, 5].map((e) => `<li><button type="button" class="e${e} ${e <= n.etapa ? 'feita' : ''}" data-a="etapa" data-e="${e}" data-foco="etapa${e}" ${e === n.etapa ? 'aria-current="step"' : ''}>${ETAPAS[e]}</button></li>`).join('')}</ol>
  <div class="abas" role="tablist" aria-label="Partes da ficha">${ABAS.map(([v, t]) => [v, v === 'site' && !n.url && n.perfil ? REDES[n.rede] || 'Perfil' : t]).map(([v, t]) => `<button type="button" role="tab" id="aba-${v}" aria-controls="painel" aria-selected="${v === aba}" tabindex="${v === aba ? 0 : -1}" data-a="aba" data-v="${v}" data-foco="aba-${v}">${t}${v === 'site' && erros.length ? `<b aria-label="${erros.length} ${erros.length === 1 ? 'erro anotado' : 'erros anotados'}">${erros.length}</b>` : ''}</button>`).join('')}${aba === 'site' ? versao(n) : ''}</div>
  <div class="painel" id="painel" role="tabpanel" aria-labelledby="aba-${aba}">${!S.eventos[n.id] ? '<div class="visor espera"></div>' : { site: mesa, mensagem: painelMensagem, proposta: painelProposta, dados: painelDados }[aba](n)}</div>
  </article>`;
}

function painelDados(n) {
  return `<div class="resto"><section><h2>Contactos</h2>${[['email', 'E-mail', 'email'], ['instagram', 'Instagram', 'text'], ['telefone', 'Telefone', 'tel'], ['local', 'Local', 'text']].map(([c, t, tipo]) => `<label class="campo"><span>${t}</span><input type="${tipo}" data-c="${c}" data-foco="${c}" value="${esc(n[c])}"></label>`).join('')}</section>
  <section><h2><label for="notas">Notas</label></h2><textarea id="notas" data-c="notas" data-foco="notas" rows="7" placeholder="Com quem falou, o que pediram, o que não esquecer">${esc(n.notas)}</textarea></section>
  <section class="historico"><h2>Histórico</h2>${S.eventos[n.id].length ? `<ul>${S.eventos[n.id].map((e) => `<li><time datetime="${esc(e.quando)}">${diaMes(new Date(e.quando))}</time><span>${esc(e.texto)}${e.corpo ? `<details><summary>Ver mensagem</summary><p>${esc(e.corpo)}</p></details>` : ''}</span></li>`).join('')}</ul>` : '<p class="vazio">As mensagens enviadas e as mudanças de etapa ficam registadas aqui.</p>'}</section></div>`;
}

function menu(n) {
  return `<div class="menu"><button type="button" class="so-icone" popovertarget="menu" aria-label="Mais opções para ${esc(n.nome)}" data-foco="menu">${icone('mais')}</button><div id="menu" popover>
  ${n.url && !n.exemplo ? `<button type="button" data-a="analisar">${icone('repetir')}Guardar o site outra vez</button>` : ''}
  <button type="button" data-a="arquivar">${icone('arquivo')}${n.arquivado ? 'Voltar a ativar' : 'Arquivar, sem interesse'}</button>
  <button type="button" class="perigo" data-a="apagar">${icone('apagar')}${S.confirmar ? 'Confirmar: apagar de vez' : 'Apagar'}</button></div></div>`;
}

// ---------------------------------------------------------------- o site e os erros
const printDe = (n) => { const { prints } = provas(n); return prints.find((p) => p.id === S.versao[n.id]) || prints[0] || null; };
const ecraDe = (p) => (p?.[S.ecra] ? S.ecra : p?.computador ? 'computador' : 'telemovel');
const errosNoPrint = (n, p, ecra) => provas(n).erros.map((e, i) => ({ ...e, numero: i + 1 })).filter((e) => e.print === p?.id && e.ecra === ecra && e.w);
const caixa = (m) => `left:${m.x}%;top:${m.y}%;width:${m.w}%;height:${m.h}%`;

function mesa(n) {
  const p = printDe(n);
  return `${p ? ferramentas(n, p) + visor(n, p) : semPrint(n)}${listaErros(n)}`;
}

function estudio(n) {
  const p = printDe(n);
  return `<article class="ficha estudio" data-id="${n.id}" aria-label="Site de ${esc(n.nome)}"><header class="e${n.etapa}">${desenhoDaArea(n.area, 30, true)}<h1>${esc(n.nome)}</h1><button type="button" class="botao" data-a="grande" data-foco="grande">${icone('recolher')}Voltar à ficha</button></header>
  <div class="estudio-site">${ferramentas(n, p)}${visor(n, p)}</div><aside>${listaErros(n)}</aside></article>`;
}

function versao(n) {
  const p = printDe(n); if (!p) return ''; const { prints } = provas(n); const data = (x) => { const d = new Date(x.quando); return `${diaMes(d)} ${d.getFullYear()}`; };
  const repete = (x) => prints.filter((y) => data(y) === data(x)).length > 1; const hora = (x) => (repete(x) ? `, ${new Date(x.quando).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}` : '');
  return prints.length > 1 ? `<label class="versao"><span class="so-leitor">Versão guardada</span><select data-versao data-foco="versao">${prints.map((x) => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>Guardado a ${data(x)}${hora(x)}</option>`).join('')}</select></label>` : `<span class="versao">Guardado a ${data(p)}</span>`;
}
const botaoPrints = () => `<label class="botao claro"><input type="file" accept="image/png,image/jpeg,image/webp" multiple data-prints data-foco="prints" class="so-leitor">${icone('imagem')}Juntar prints</label>`;
function ferramentas(n, p) {
  const ecra = ecraDe(p);
  return `<div class="ferramentas"><div class="alternar" role="group" aria-label="Ver o site no">${[['computador', 'Computador'], ['telemovel', 'Telemóvel']].filter(([v]) => p[v]).map(([v, t]) => `<button type="button" data-a="ecra" data-v="${v}" data-foco="ecra-${v}" aria-pressed="${v === ecra}">${icone(v, 18)}${t}</button>`).join('')}</div>${S.grande ? versao(n) : ''}
  <span class="direita"><button type="button" class="botao claro" data-a="marcar" data-foco="marcar">${icone('marcar')}Marcar erro</button>${botaoPrints()}${S.grande ? '' : `<button type="button" class="botao claro" data-a="grande" data-foco="grande">${icone('expandir')}Ecrã inteiro</button>`}</span></div>`;
}

function visor(n, p) {
  const ecra = ecraDe(p); const f = p[ecra]; const m = S.marca?.negocio === n.id && S.marca.print === p.id && S.marca.ecra === ecra ? S.marca : null; const aCorrer = n.analise_estado === 'a-correr';
  return `<div class="visor ${ecra}" tabindex="0" role="region" aria-label="Página inicial, ${ecra === 'computador' ? 'no computador' : 'no telemóvel'}" data-rolo="${p.id}${ecra}"><div class="folha" data-print="${p.id}" data-ecra="${ecra}" style="aspect-ratio:${f.l}/${f.a}"><img src="/capturas/${esc(f.ficheiro)}" width="${f.l}" height="${f.a}" alt="Página inicial de ${esc(n.nome)}" draggable="false">
  ${errosNoPrint(n, p, ecra).map((e) => `<button type="button" class="marca ${S.aceso === e.id ? 'acesa' : ''}" style="${caixa(e)}" data-a="ver-erro" data-e="${e.id}" aria-label="Erro ${e.numero}: ${esc(e.nota || 'sem descrição')}"><b>${e.numero}</b></button>`).join('')}
  ${m ? `<div class="marca nova" style="${caixa(m)}" tabindex="0" role="group" aria-label="Marca nova. Use as setas para mover e Shift com as setas para mudar o tamanho" data-foco="marca-nova"><i></i></div>
  <form class="nova-nota ${m.y + m.h > 88 ? 'acima' : ''}" data-f="marca" style="left:clamp(8px,${m.x}%,calc(100% - 316px));${m.y + m.h > 88 ? `bottom:${100 - m.y}%` : `top:${m.y + m.h}%`}"><label for="nova-nota">O que está mal aqui?</label><textarea id="nova-nota" data-marca-nota data-foco="nova-nota" rows="2" maxlength="400" placeholder="O botão de reservas não se vê">${esc(m.nota)}</textarea><div><button class="botao">Guardar erro</button><button type="button" class="discreto" data-a="cancelar-marca">Cancelar</button></div></form>` : ''}</div>
  ${!provas(n).erros.length && !m ? '<p class="convite"><span class="com-rato">Arraste sobre o site para marcar um erro</span><span class="com-dedo">Toque em Marcar erro para assinalar um sítio</span></p>' : ''}${f.cortada ? '<p class="fim">A página continua. Esta é a parte que coube na imagem.</p>' : ''}</div>${aCorrer ? `<p class="dica" role="status">${esc(n.analise_texto)}…</p>` : n.analise_estado === 'falhou' ? `<p class="dica">Não foi possível guardar uma versão nova. ${esc(n.analise_texto)}</p>` : ''}`;
}

function semPrint(n) {
  if (n.analise_estado === 'a-correr') return `<div class="visor espera"><p role="status">${esc(n.analise_texto)}…</p></div>`;
  const falhou = n.analise_estado === 'falhou';
  if (!n.url && n.perfil) return painelRede(n);
  return `<div class="sem-foto"><div><h2>${falhou ? 'O site não abriu' : n.url ? 'Ainda sem imagem do site' : 'Sem site'}</h2><p>${falhou ? esc(n.analise_texto) : n.url ? 'Guarde a página inicial para marcar os erros por cima.' : 'Se encontrar um endereço, junte-o aqui. Também pode colar prints de outras páginas do negócio.'}</p></div>
  ${n.exemplo && n.url ? '' : `<form data-f="site" novalidate><label for="site">Site ou rede social</label><div class="campo-botao"><input id="site" data-foco="site" name="valor" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="negocio.pt" value="${esc(n.dominio)}"><button class="botao claro">${falhou ? 'Tentar de novo' : 'Guardar o site'}</button></div></form>`}</div>`;
}

// Negócio vindo de uma rede social: a Pekity não abre o perfil sozinha, por isso explica como trazer um print.
function painelRede(n) {
  const r = REDES[n.rede] || 'perfil'; const tecla = (t) => t.map((k) => `<kbd>${k}</kbd>`).join('');
  return `<div class="sem-foto rede"><div><h2>Print do ${r}</h2><p>O ${r} não deixa programas abrir os perfis, por isso a Pekity não o guarda sozinha. Traga um print: depois marca e escreve como num site.</p></div>
  <ol class="passos-print">
    <li><a class="botao claro" href="${esc(n.perfil)}" target="_blank" rel="noopener noreferrer">Abrir o perfil${icone('fora', 15)}</a></li>
    <li><span>Faça o print</span>${noMac ? tecla(['Control', 'Shift', '⌘', '4']) : tecla(['Windows', 'Shift', 'S'])}</li>
    <li><span>Cole-o aqui</span>${noMac ? tecla(['⌘', 'V']) : tecla(['Ctrl', 'V'])}</li>
  </ol>
  ${n.exemplo ? '' : `<form data-f="site" novalidate><label for="site">Também tem site?</label><div class="campo-botao"><input id="site" data-foco="site" name="valor" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="negocio${S.definicoes.lingua === 'pt-BR' ? '.com.br' : '.pt'}"><button class="botao claro">Guardar o site</button></div></form>`}</div>`;
}

/** Recorte do print à volta da marca, desenhado só com CSS. */
function recorte(n, e, proporcao = 1.6) {
  if (e.ficheiro) return `<img class="print" src="/capturas/${esc(e.ficheiro)}" alt="">`;
  const p = provas(n).prints.find((x) => x.id === e.print); const f = p?.[e.ecra]; if (!f) return '';
  const z = zona(e, f, proporcao);
  return `<span class="recorte"><img src="/capturas/${esc(f.ficheiro)}" alt="" style="width:${(100 * f.l) / z.l}%;left:${(-100 * z.x) / z.l}%;top:${(-100 * z.y) / z.a}%"><i style="left:${(100 * (z.mx - z.x)) / z.l}%;top:${(100 * (z.my - z.y)) / z.a}%;width:${(100 * z.ml) / z.l}%;height:${(100 * z.ma) / z.a}%"></i></span>`;
}
function zona(e, f, proporcao) {
  const mx = (e.x / 100) * f.l; const my = (e.y / 100) * f.a; const ml = (e.w / 100) * f.l; const ma = (e.h / 100) * f.a;
  let l = Math.max(ml * 1.25, ma * 1.25 * proporcao, f.l * 0.28); l = Math.min(l, f.l); const a = Math.min(l / proporcao, f.a);
  const x = Math.min(Math.max(0, mx + ml / 2 - l / 2), f.l - l); const y = Math.min(Math.max(0, my + Math.min(ma, a) / 2 - a / 2), f.a - a);
  return { x, y, l, a, mx, my, ml, ma };
}

function listaErros(n) {
  const { erros } = provas(n); const usados = new Set(erros.map((e) => e.medida).filter(Boolean));
  const ideias = (n.analise?.problemas || []).filter((p) => !usados.has(p.id));
  return `<section class="erros"><div class="cabeca-seccao"><h2>Erros${erros.length ? ` <span>${erros.length}</span>` : ''}</h2>${printDe(n) ? '' : botaoPrints()}</div>
  ${erros.length ? `<ol>${erros.map((e, i) => `<li class="erro-visto ${S.aceso === e.id ? 'aceso' : ''}" data-erro="${e.id}">${e.ficheiro || e.w ? `<button type="button" class="miniatura" data-a="${e.ficheiro ? 'ampliar' : 'ir-marca'}" data-e="${e.id}" aria-label="${e.ficheiro ? 'Ampliar o print' : 'Mostrar no site o erro'} ${i + 1}">${recorte(n, e)}</button>` : ''}<div class="nota"><b>${i + 1}</b><textarea data-nota="${e.id}" data-foco="nota-${e.id}" rows="1" maxlength="400" aria-label="Descrição do erro ${i + 1}" placeholder="${esc(of().nota)}">${esc(e.nota)}</textarea><button type="button" class="so-icone" data-a="apagar-erro" data-e="${e.id}" aria-label="Apagar o erro ${i + 1}">${icone('apagar', 18)}</button>${e.ficheiro ? `<label class="origem-erro"><span>Print de</span><select data-origem="${e.id}" aria-label="De onde é o print do erro ${i + 1}">${e.origem ? '' : '<option value="" selected>Escolher</option>'}${ORIGENS.map(([v, t]) => `<option value="${v}" ${e.origem === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}</div></li>`).join('')}</ol>`
    : `<p class="vazio">${printDe(n) ? 'Os erros que marcar aparecem aqui. Para mostrar outras páginas' : 'Para mostrar um erro'}, cole um print com ${/Mac/.test(navigator.platform) ? '⌘V' : 'Ctrl+V'} ou arraste o ficheiro para aqui.</p>`}
  ${ideias.length && of().medicao ? `<details class="ideias" ${S.ideias ? 'open' : ''}><summary>${ideias.length === 1 ? '1 sugestão da medição automática' : `${ideias.length} sugestões da medição automática`}</summary><ul>${ideias.map((p) => `<li><span><b>${esc(p.titulo)}</b>${esc(p.prova)}</span><button type="button" class="botao claro" data-a="juntar-ideia" data-v="${esc(p.id)}" aria-label="Juntar aos erros: ${esc(p.titulo)}">Juntar</button></li>`).join('')}</ul></details>` : ''}</section>`;
}

// ---------------------------------------------------------------- mensagem
const textoDe = (n) => n.rascunhos?.[n.canal] || sugerido(n);
const sugerido = (n) => { const m = sugerir({ negocio: n, erros: incluidos(n), canal: n.canal, assinatura: S.definicoes.nome, profissao: S.definicoes.profissao, oficio: S.definicoes.oficio }); return { assunto: t(m.assunto), corpo: t(m.corpo) }; };
function painelMensagem(n) {
  const t = textoDe(n); const ig = n.canal === 'instagram'; const copiada = S.copiada === n.id; const c = ig ? 'instagram' : 'email'; const { erros } = provas(n); const comImagem = incluidos(n).filter((e) => e.ficheiro || e.w);
  const destino = ig ? (n.instagram ? `https://www.instagram.com/${encodeURIComponent(n.instagram)}/` : '') : (n.email ? `mailto:${encodeURIComponent(n.email).replace('%40', '@')}?subject=${encodeURIComponent(t.assunto)}&body=${encodeURIComponent(t.corpo)}` : '');
  return `${n.etapa < 5 && !n.arquivado ? `<div class="proximo ${tom(n)}"><label><span>Próximo passo</span><input data-c="proxima_accao" data-foco="accao" value="${esc(n.proxima_accao)}" maxlength="120" placeholder="O que falta fazer"></label><label><span>Quando</span><span class="dia"><input type="date" data-c="proxima_data" data-foco="data" value="${n.proxima_data || ''}">${icone('hoje', 19)}<span aria-hidden="true">${n.proxima_data ? `${diaMes(new Date(`${n.proxima_data}T12:00`))} ${n.proxima_data.slice(0, 4)}` : 'Sem data'}</span></span></label></div>` : ''}
  <div class="escrita"><section class="mensagem"><div class="cabeca-seccao"><h2>Mensagem</h2><div class="alternar texto" role="group" aria-label="Enviar por">${[['email', 'E-mail'], ['instagram', 'Instagram']].map(([v, x]) => `<button type="button" data-a="canal" data-v="${v}" data-foco="canal-${v}" aria-pressed="${n.canal === v}">${x}</button>`).join('')}</div></div>
  <div class="carta"><label class="dest"><span>Para</span><input data-c="${c}" data-foco="para" type="${ig ? 'text' : 'email'}" value="${esc(ig && n.instagram ? `@${n.instagram}` : n[c])}" placeholder="${ig ? '@perfil' : 'e-mail do negócio'}"></label>
  ${ig ? '' : `<label class="dest"><span>Assunto</span><input data-r="assunto" data-foco="assunto" value="${esc(t.assunto)}"></label>`}
  <textarea data-r="corpo" data-foco="corpo" aria-label="Texto da mensagem" rows="4">${esc(t.corpo)}</textarea></div>
  ${n.enviadas >= 3 && n.etapa === 2 && !n.arquivado ? '<p class="dica">Já seguiram três mensagens sem resposta. Pode arquivar este negócio no menu do topo.</p>' : ''}
  <div class="acoes"><button type="button" class="botao ${copiada ? 'claro' : ''}" data-a="copiar" data-foco="copiar">${icone(copiada ? 'certo' : 'copiar')}${copiada ? 'Copiada' : 'Copiar mensagem'}</button><button type="button" class="botao ${copiada ? '' : 'claro'}" data-a="enviada" data-foco="enviada">Marcar como enviada</button>
  ${n.rascunhos?.[n.canal] ? `<button type="button" class="discreto" data-a="repor">${icone('repor', 17)}Repor sugestão</button>` : ''}${destino && !n.exemplo ? `<a class="discreto" href="${esc(destino)}" ${ig ? 'target="_blank" rel="noopener noreferrer"' : ''}>${icone('fora', 17)}${ig ? 'Abrir perfil' : 'Abrir no e-mail'}</a>` : ''}</div>
  ${S.definicoes.nome ? '' : '<p class="dica">As mensagens saem sem assinatura. <a href="#/definicoes">Juntar o seu nome</a></p>'}</section>
  <section class="referir"><div class="cabeca-seccao"><h2>Erros a referir</h2></div>${erros.length ? `<ul>${erros.map((e, i) => `<li><label><input type="checkbox" data-incluir="${e.id}" data-foco="incluir-${e.id}" ${e.incluir ? 'checked' : ''}>${e.ficheiro || e.w ? recorte(n, e) : ''}<span>${e.nota ? esc(e.nota) : `<em>Erro ${i + 1}, sem descrição</em>`}</span></label>${e.ficheiro || e.w ? `<button type="button" class="discreto" data-a="copiar-imagem" data-e="${e.id}" aria-label="Copiar a imagem do erro ${i + 1}">${icone('copiar', 16)}Copiar imagem</button>` : ''}</li>`).join('')}</ul>${comImagem.length ? `<button type="button" class="discreto" data-a="guardar-imagens">${icone('guardar', 17)}${comImagem.length === 1 ? 'Guardar a imagem' : `Guardar as ${comImagem.length} imagens`}</button>` : ''}` : !n.url && n.perfil ? `<p class="vazio">Os pontos que marcar nos prints do ${REDES[n.rede] || 'perfil'} entram aqui e na mensagem.</p><button type="button" class="botao claro" data-a="aba" data-v="site">Juntar um print</button>` : `<p class="vazio">Os erros que marcar no site entram aqui e na mensagem.</p><button type="button" class="botao claro" data-a="aba" data-v="site">Ver o site</button>`}</section></div>`;
}

// ---------------------------------------------------------------- proposta
const campoP = (c, v, mais = '') => `data-p="${c}" data-foco="p-${c.replaceAll('.', '-')}" value="${esc(v)}" autocomplete="off" ${mais}`;
function linhasP(p, lista, a, b, textos) {
  return `<ul class="linhas-p">${p[lista].map((x, i) => `<li><input ${campoP(`${lista}.${i}.${a}`, x[a], `maxlength="160" placeholder="${textos[0]}" aria-label="${textos[2]} ${i + 1}"`)}>${lista === 'valores' ? `<span class="euro" style="--m:${S.definicoes.moeda.length}"><i aria-hidden="true">${S.definicoes.moeda}</i>` : ''}<input ${campoP(`${lista}.${i}.${b}`, x[b], `maxlength="40" placeholder="${textos[1]}" aria-label="${textos[3]} ${i + 1}" ${lista === 'valores' ? 'inputmode="decimal"' : ''}`)}>${lista === 'valores' ? '</span>' : ''}<button type="button" class="so-icone" data-a="tirar-linha" data-v="${lista}" data-i="${i}" aria-label="Tirar ${textos[2].toLowerCase()} ${i + 1}">${icone('apagar', 18)}</button></li>`).join('')}</ul>
  <button type="button" class="discreto" data-a="juntar-linha" data-v="${lista}">${icone('juntar', 17)}${textos[4]}</button>`;
}
function painelProposta(n) {
  const p = propostaDe(n);
  return `<div class="proposta"><form class="dados-p" data-f="proposta" novalidate>
  <div class="cabeca-seccao"><h2>Serviço</h2><select class="servico-p" data-tipo-proposta data-foco="tipo-proposta" aria-label="Serviço proposto">${[...TIPOS].sort(([a], [b]) => (b === of().proposta) - (a === of().proposta)).map(([v, t]) => `<option value="${v}" ${p.tipo === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
  <label class="campo"><span>Cliente</span><input ${campoP('cliente', p.cliente, 'maxlength="120"')}></label>
  <label class="campo"><span>Título do serviço</span><input ${campoP('servico', p.servico, 'maxlength="120"')}></label>
  <label class="campo"><span>O que será feito</span><textarea data-p="feito" data-foco="p-feito" rows="5">${esc(p.feito)}</textarea></label>
  <label class="campo"><span>Sobre</span><textarea data-p="sobre" data-foco="p-sobre" rows="3" placeholder="Quem é o cliente e o que o distingue. Se ficar vazio, não aparece.">${esc(p.sobre)}</textarea></label>
  <fieldset><legend>Prazos</legend>${linhasP(p, 'prazos', 'etapa', 'tempo', ['Etapa', '2 dias', 'Etapa', 'Tempo da etapa', 'Juntar etapa'])}
  <label class="total-p"><b>Total</b><input ${campoP('prazoTotal', p.prazoTotal, 'maxlength="60" placeholder="6 dias (aproximadamente)"')}></label></fieldset>
  <fieldset><legend>Valores</legend>${linhasP(p, 'valores', 'item', 'valor', ['Descrição', '0,00', 'Valor', 'Preço do valor', 'Juntar valor'])}
  <p class="total-p"><b>Total</b><output>${S.definicoes.moeda} ${quantia(somaDe(p))}</output></p></fieldset>
  <p class="dica">Os termos e a sua apresentação entram sempre iguais.</p>
  <div class="acoes"><button class="botao" data-foco="pdf" ${S.aGerar ? 'disabled' : ''}>${icone('guardar')}${S.aGerar ? 'A preparar o PDF…' : 'Descarregar PDF'}</button></div></form>
  <div class="previa" tabindex="0" role="region" aria-label="Como fica a proposta"><div aria-hidden="true">${S.previa[n.id] || ''}</div></div></div>`;
}
let pedidoPrevia = 0; let tempoPrevia;
const medidor = new ResizeObserver(([e]) => { const z = String(e.contentRect.width / 595); if (e.target.style.getPropertyValue('--z') !== z) e.target.style.setProperty('--z', z); });
async function atualizarPrevia() {
  const alvo = $('.ficha .previa'); if (!alvo) return; const n = negocio(alvo.closest('.ficha').dataset.id); const k = ++pedidoPrevia;
  medidor.disconnect(); medidor.observe(alvo.firstElementChild);
  const html = (await paginasDaProposta(propostaDe(n), S.definicoes)).map((f) => `<div class="folha-p">${f}</div>`).join(''); if (k !== pedidoPrevia || S.previa[n.id] === html) return;
  S.previa[n.id] = html; const d = $('.ficha .previa'); if (d) d.firstElementChild.innerHTML = html;
}
/** Muda a proposta sem redesenhar o formulário, para não perder o cursor. */
function mudarProposta(n, fn) {
  const p = structuredClone(propostaDe(n)); fn(p); n.proposta = p; agendar(n.id, { proposta: p });
  const o = $('.total-p output'); if (o) o.textContent = `${S.definicoes.moeda} ${quantia(somaDe(p))}`; clearTimeout(tempoPrevia); tempoPrevia = setTimeout(atualizarPrevia, 120);
}
const porEm = (p, caminho, v) => { const c = caminho.split('.'); const u = c.pop(); c.reduce((o, k) => o[k], p)[u] = v; };
function juntarLinha(n, lista, depois) {
  const i = depois ?? propostaDe(n)[lista].length; mudarProposta(n, (p) => p[lista].splice(i, 0, lista === 'prazos' ? { etapa: '', tempo: '' } : { item: '', valor: '' }));
  desenhar(); $(`[data-p="${lista}.${i}.${lista === 'prazos' ? 'etapa' : 'item'}"]`)?.focus();
}
async function descarregarProposta(n) {
  const p = propostaDe(n); const falta = emFalta(p);
  if (falta.length) { const e = $(`[data-foco="p-${falta[0][0]}"]`); e?.focus(); avisar(`Falta ${falta[0][1]}.${falta.length > 1 ? ` E mais ${falta.length - 1} ${falta.length === 2 ? 'campo' : 'campos'}.` : ''}`, null, true); return; }
  S.aGerar = true; desenhar();
  try {
    await despejar(n.id); const r = await fetch(`/api/negocios/${n.id}/proposta`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || 'Não foi possível criar o PDF.');
    const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = `Proposta ${p.cliente.trim().replace(/[\\/:*?"<>|]+/g, '-')}.pdf`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    receber(await api('GET', `/negocios/${n.id}`)); const m = negocio(n.id);
    if (m.etapa < 4) avisar('Proposta guardada em PDF. Boa sorte!', () => mudarEtapa(negocio(n.id), 4), false, 'Passar para Proposta'); else avisar('Proposta guardada em PDF. Boa sorte!');
  } catch (e) { falha(e instanceof TypeError ? new Error('A Pekity foi fechada neste computador. Abra-a de novo e recarregue a página.') : e); } finally { S.aGerar = false; desenhar(); }
}

// ---------------------------------------------------------------- arquivo e definições
function vistaArquivo(r) {
  const n = negocio(r.id); if (n) return `<div class="so-ficha">${ficha(n, 'arquivo')}</div>`;
  const l = S.negocios.filter((x) => x.arquivado);
  return `<div class="pagina">${topoVista('<h1>Arquivo</h1>')}${l.length ? `<ul class="arquivados">${l.map((x) => `<li style="view-transition-name:n${x.id}"><a class="linha" href="#/arquivo/${x.id}">${ladrilho(x, 48)}<span class="quem"><b>${esc(x.nome)}</b><span>Ficou em ${ETAPAS[x.etapa]}${x.enviadas ? `, com ${x.enviadas} ${x.enviadas === 1 ? 'mensagem enviada' : 'mensagens enviadas'}` : ''}</span></span></a><button type="button" class="botao claro" data-a="ativar" data-id="${x.id}">Voltar a ativar</button></li>`).join('')}</ul>` : '<p class="vazio">Quando um negócio não tiver interesse, arquive-o na ficha. Fica guardado aqui, fora da lista de hoje.</p>'}</div>`;
}
// ---------------------------------------------------------------- perfil (Definições e primeira abertura)
// Cada campo guarda-se sozinho ao sair dele; a proposta de exemplo ao lado muda enquanto se escreve.
const CORES = [['#cb4097', 'Magenta'], ['#3f5fe0', 'Azul'], ['#17804f', 'Verde'], ['#c2410c', 'Laranja'], ['#7a3cc8', 'Violeta'], ['#2a1425', 'Quase preto']];
const luz = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contraste = (h) => (luz('#fafafa') + 0.05) / (luz(h) + 0.05);
const campoDef = (k, rotulo, mais = '', ajuda = '', erro = '') => `<label class="campo"><span>${rotulo}</span><input data-def="${k}" data-foco="def-${k}" value="${esc(S.definicoes[k] ?? '')}" ${mais} ${erro ? `aria-invalid="true" aria-describedby="erro-${k}"` : ''}>${erro ? `<small class="erro-i" id="erro-${k}" role="alert">${erro}</small>` : ajuda ? `<small>${ajuda}</small>` : ''}</label>`;
const textoDef = (k, rotulo, ajuda, mais = '') => `<label class="campo"><span>${rotulo}</span><textarea data-def="${k}" data-foco="def-${k}" rows="5" ${mais}>${esc(S.definicoes[k] ?? '')}</textarea>${ajuda ? `<small>${ajuda}</small>` : ''}</label>`;
function imagemDef(k) {
  const v = S.definicoes[k]; const foto = k === 'foto';
  return `<div class="imagem-def ${k}" data-largar="${k}"><div class="moldura">${v ? `<img src="/perfil/${esc(v)}" alt="">` : icone('imagem', 26)}</div>
    <div><b>${foto ? 'Foto' : 'Logótipo'}</b><small>${foto ? 'Na última página da proposta. Um retrato ao alto fica melhor.' : 'Na capa e no rodapé. PNG com fundo transparente. Sem logótipo, aparece o seu nome.'}</small>
    <div class="acoes-def"><label class="botao claro pequeno"><input type="file" accept="image/png,image/jpeg,image/webp" class="so-leitor" data-imagem="${k}" data-foco="img-${k}">${v ? 'Trocar' : foto ? 'Escolher foto' : 'Escolher logótipo'}</label>${v ? `<button type="button" class="discreto" data-a="tirar-imagem" data-v="${k}">Tirar</button>` : ''}</div></div></div>`;
}
function corDef() {
  const c = S.definicoes.cor; const livre = !CORES.some(([h]) => h === c);
  return `<fieldset class="campo cor-def"><legend>Cor principal</legend><div class="cores">${CORES.map(([h, nome]) => `<button type="button" class="cor" style="--c:${h}" data-a="cor" data-v="${h}" aria-pressed="${h === c}" aria-label="${nome}"></button>`).join('')}
    <label class="cor outra ${livre ? 'ativa' : ''}" style="--c:${c}"><input type="color" data-def="cor" data-foco="def-cor" value="${c}" aria-label="Outra cor"><span>Outra</span></label></div>
    <small class="${contraste(c) < 3 ? 'aviso-cor' : ''}" data-aviso-cor>${contraste(c) < 3 ? 'Esta cor fica clara no papel: o “Olá!” da capa vai ler-se mal. Escolha uma mais escura.' : 'Nos traços, no “Olá!” da capa e à volta da foto.'}</small></fieldset>`;
}
const alternarDef = (k, opcoes, rotulo) => `<div class="campo"><span id="r-${k}">${rotulo}</span><div class="alternar" role="group" aria-labelledby="r-${k}">${opcoes.map(([v, t]) => `<button type="button" data-a="def-opcao" data-k="${k}" data-v="${v}" data-foco="def-${k}-${v}" aria-pressed="${S.definicoes[k] === v}">${t}</button>`).join('')}</div></div>`;
// Exemplos do perfil: um por abertura, para designers, fotógrafos, social media e programadores se reverem.
const EXEMPLOS = [
  ['Ana Costa', 'designer de sites', 'Desenho sites para pequenos negócios…', 'anacosta'],
  ['Rita Lopes', 'fotógrafa de produto', 'Fotografo produtos e espaços para pequenos negócios…', 'ritalopes'],
  ['Tiago Reis', 'social media', 'Cuido das redes sociais de pequenos negócios…', 'tiagoreis'],
  ['Bruno Alves', 'desenvolvedor web', 'Faço sites rápidos e fáceis de atualizar…', 'brunoalves'],
  ['Inês Prado', 'designer de marcas', 'Crio marcas para pequenos negócios…', 'inesprado'],
  ['Lucas Moura', 'product designer', 'Desenho sites e apps fáceis de usar…', 'lucasmoura'],
];
const EXEMPLO_DA_AREA = { sites: 0, foto: 1, social: 2, dev: 3, marca: 4, produto: 5 };
const EXEMPLO = EXEMPLOS[Math.floor(Math.random() * 4)];
const exemplo = () => { const br = S.definicoes.lingua === 'pt-BR'; const [nome, oficio, bio, dominio] = EXEMPLOS[EXEMPLO_DA_AREA[S.definicoes.oficio]] || EXEMPLO;
  return { nome, oficio, bio, site: `${dominio}${br ? '.com.br' : '.pt'}`, telefone: br ? '(11) 91234-5678' : '912 345 678' }; };
const camposVoce = (erro = '') => `${campoDef('nome', 'O seu nome', `autocomplete="name" maxlength="80" placeholder="${exemplo().nome}"`, 'Assina as mensagens e aparece na proposta.', erro)}
  ${campoDef('profissao', 'O que faz', `maxlength="80" placeholder="${exemplo().oficio}"`, `<span id="frase-oficio">${esc(fraseOficio())}</span>`)}`;
// A frase com que a primeira mensagem apresenta quem a escreve.
const fraseOficio = () => { const nome = S.definicoes.nome.trim() || exemplo().nome; const of = S.definicoes.profissao.trim().replace(/[.\s]+$/, '') || exemplo().oficio; return `Escreva como se apresenta numa frase. Fica assim na primeira mensagem: “Sou ${nome}, ${of}.”`; };
const camposProposta = () => `${imagemDef('logo')}${corDef()}${imagemDef('foto')}
  ${textoDef('bio', 'Quem é e como trabalha', 'A última página da proposta: como trabalha e o que diferencia o seu trabalho. **Assim** fica a negrito.', `maxlength="8000" placeholder="${esc(exemplo().bio)}"`)}
  ${textoDef('termos', 'Termos e condições', 'Pagamento, direitos, revisões. Fica igual em todas as propostas.', 'maxlength="8000"')}
  <fieldset class="campo contactos-def"><legend>Contactos no rodapé</legend>${campoDef('site', 'Site ou portfólio', `maxlength="160" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="${exemplo().site}"`)}${campoDef('email', 'E-mail', `type="email" maxlength="160" autocomplete="email" spellcheck="false" placeholder="ola@${exemplo().site}"`)}${campoDef('telefone', 'Telefone', `type="tel" maxlength="60" autocomplete="tel" placeholder="${exemplo().telefone}"`)}</fieldset>
  ${alternarDef('moeda', MOEDAS.map((m) => [m, m]), 'Moeda dos valores')}`;
const amostra = () => `<aside class="amostra-c" aria-label="Proposta de exemplo"><p>Assim fica a sua proposta</p><div class="previa amostra" tabindex="0"><div aria-hidden="true">${S.amostra || ''}</div></div></aside>`;
function vistaDefinicoes() {
  const d = S.definicoes;
  return `<div class="pagina pagina-def">${topoVista(`<h1>Definições</h1><p class="guardado" aria-live="polite">${S.estadoDef || 'O que mudar fica guardado sozinho.'}</p>`)}
  <div class="def-grelha"><div class="def-campos">
    <section><h2>Sobre si</h2><label class="campo"><span>Trabalho principal</span><select data-oficio data-foco="def-oficio">${S.definicoes.oficio ? '' : '<option value="" selected>Escolher</option>'}${ORDEM_OFICIOS.map((k) => `<option value="${k}" ${S.definicoes.oficio === k ? 'selected' : ''}>${OFICIOS[k].nome}</option>`).join('')}</select><small>Adapta as mensagens, a proposta de partida e o que aparece primeiro.</small></label>${camposVoce()}</section>
    <section><h2>Proposta</h2><p class="dica">O que aparece em todas as propostas. O resto preenche-se em cada negócio.</p>${camposProposta()}</section>
    <section><h2>Seguimento</h2>
      <label class="campo"><span>Dias úteis até voltar a escrever</span><input data-def="dias" data-foco="def-dias" type="number" min="1" max="30" value="${d.dias}"><small>Ao marcar uma mensagem como enviada, a Pekity agenda o próximo contacto.</small></label>
      <label class="campo"><span>Meta semanal de prospeções</span><input data-def="meta" data-foco="def-meta" type="number" min="1" max="50" value="${d.meta}"><small>Quantos negócios novos quer juntar por semana. Aparece ao abrir Nova prospeção.</small></label></section>
    <p class="dica">Os dados e as imagens ficam só neste computador. A Pekity não envia nada a ninguém.</p>
  </div>${amostra()}</div></div>`;
}
// A proposta de exemplo usa o perfil verdadeiro e um cliente inventado.
const medidorAmostra = new ResizeObserver(([e]) => { const z = String(e.contentRect.width / 595); if (e.target.style.getPropertyValue('--z') !== z) e.target.style.setProperty('--z', z); });
let tempoAmostra; let pedidoAmostra = 0;
async function atualizarAmostra() {
  if (!$('.amostra')) return; const k = ++pedidoAmostra;
  const n = { nome: 'Padaria Trigal', url: 'https://padariatrigal.example/' }; const p = { cliente: 'Padaria Trigal', sobre: '', ...pontoDePartida(n, of().proposta, 'Padaria Trigal') };
  p.prazos = p.prazos.map((x, i) => ({ ...x, tempo: ['1 dia', '2 dias', '3 dias', '5 dias', '1 dia'][i] || '1 dia' })); p.prazoTotal = '12 dias úteis'; p.valores = [{ item: p.valores[0].item, valor: '1450' }];
  const html = (await paginasDaProposta(p, S.definicoes)).map((f) => `<div class="folha-p">${f}</div>`).join(''); if (k !== pedidoAmostra || html === S.amostra) return;
  S.amostra = html; const d = $('.amostra'); if (d) d.firstElementChild.innerHTML = html;
}
const agendarAmostra = () => { clearTimeout(tempoAmostra); tempoAmostra = setTimeout(atualizarAmostra, 200); };
// Mostra na amostra a folha do campo em que se está.
function folhaDoCampo(k) {
  const v = $('.amostra'); if (!v) return; const f = [...v.querySelectorAll('.folha-p')]; if (!f.length) return;
  const alvo = ['termos'].includes(k) ? f.find((x) => x.textContent.includes('Termos e condições')) : ['bio', 'foto'].includes(k) ? f.at(-1) : ['moeda'].includes(k) ? f.find((x) => x.textContent.includes('Valores')) : f[0];
  if (alvo) v.scrollTo({ top: alvo.offsetTop - v.firstElementChild.offsetTop, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function pintarCor() {
  const c = S.definicoes.cor; const o = $('.cor.outra'); if (o) { o.style.setProperty('--c', c); o.classList.toggle('ativa', !CORES.some(([h]) => h === c)); }
  for (const b of document.querySelectorAll('.cor[data-v]')) b.setAttribute('aria-pressed', b.dataset.v === c);
  const a = $('[data-aviso-cor]'); if (a) { const fraco = contraste(c) < 3; a.classList.toggle('aviso-cor', fraco); a.textContent = t(fraco ? 'Esta cor fica clara no papel: o “Olá!” da capa vai ler-se mal. Escolha uma mais escura.' : 'Nos traços, no “Olá!” da capa e à volta da foto.'); }
}
async function guardarDef(mudanca) {
  S.estadoDef = 'A guardar…'; const g = $('.guardado'); if (g) g.textContent = t(S.estadoDef);
  try { S.definicoes = (await api('PATCH', '/definicoes', mudanca)).definicoes; S.estadoDef = 'Guardado'; } catch (e) { S.estadoDef = ''; falha(e); }
  const h = $('.guardado'); if (h) h.textContent = t(S.estadoDef || 'O que mudar fica guardado sozinho.');
}
async function enviarImagem(k, f) {
  if (!f) return; if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { avisar('Use uma imagem PNG, JPG ou WebP.', null, true); return; }
  try { const r = await fetch(`/api/perfil/${k}`, { method: 'POST', headers: { 'content-type': f.type }, body: f }); const x = await r.json(); if (!r.ok) throw new Error(x.erro); S.definicoes = x.definicoes; desenhar(); agendarAmostra(); if (S.definicoes.configurado) avisar(k === 'foto' ? 'Foto guardada' : 'Logótipo guardado'); } catch (e) { falha(e); }
}

// ---------------------------------------------------------------- primeira abertura
// Antes de tudo: onde trabalha, quem é, e a proposta com a sua marca. Tudo se muda depois em Definições.
const PASSOS = ['Sobre si', 'A sua marca', 'Textos da proposta'];
function vistaInicio() {
  const p = S.passo || 0; const d = S.definicoes; const comAmostra = p >= 1 && p <= 3;
  const topo = `<header class="topo-i"><span class="nome" aria-label="pekity">${simboloPekity}${palavraPekity}</span>${comAmostra ? `<ol class="passos-i" aria-label="Passos">${PASSOS.map((t, i) => `<li ${i + 1 === p ? 'aria-current="step"' : ''} class="${i + 1 < p ? 'feito' : ''}"><span>${i + 1}</span>${t}</li>`).join('')}</ol>` : ''}</header>`;
  const acoes = (seguir, depois = '') => `<div class="acoes-i">${p > 0 ? `<button type="button" class="botao claro" data-a="passo" data-v="${p - 1}">${icone('voltar')}Voltar</button>` : ''}<button type="button" class="botao" data-a="passo" data-v="${p + 1}" data-foco="seguir-${p}">${seguir}</button>${depois ? `<button type="button" class="discreto" data-a="passo" data-v="${p + 1}" data-saltar>${depois}</button>` : ''}</div>`;
  let miolo;
  if (p === 0) {
    const pais = (v, t, sub) => `<button type="button" class="pais" data-a="lingua" data-v="${v}" aria-pressed="${d.lingua === v}"><b>${t}</b><span>${sub}</span></button>`;
    miolo = `<h1>Boas-vindas à Pekity</h1>
      <p class="intro-i">Junte os negócios que quer conquistar, marque o que pode melhorar nos sites e redes sociais deles, escreva a primeira mensagem e envie uma proposta em PDF com a sua marca.</p>
      <p class="intro-i">Antes de começar, três passos rápidos para a proposta sair com o seu nome e não com o de outra pessoa.</p>
      <fieldset class="paises"><legend>Onde trabalha?</legend>${pais('pt-PT', 'Portugal', 'Textos em português de Portugal, valores em euros')}${pais('pt-BR', 'Brasil', 'Textos em português do Brasil, valores em reais')}</fieldset>
      ${escolhaOficio('Qual é o seu trabalho principal?', 'A Pekity adapta as mensagens, a proposta e o que mostra primeiro. Pode mudar depois.', S.faltaOficio ? 'Escolha o seu trabalho principal para continuar.' : '')}
      ${acoes('Começar')}`;
  } else if (p === 1) {
    miolo = `<h1>Sobre si</h1><p class="intro-i">Assina as mensagens e a proposta. Sem logótipo, o seu nome aparece na capa.</p>
      <div class="campos-i">${camposVoce(S.faltaNome ? 'Escreva o seu nome para continuar.' : '')}</div>${acoes('Continuar')}`;
  } else if (p === 2) {
    miolo = `<h1>A sua marca</h1><p class="intro-i">Logótipo, cor e foto. Veja ao lado como fica a proposta.</p>
      <div class="campos-i">${imagemDef('logo')}${corDef()}${imagemDef('foto')}</div>${acoes('Continuar', 'Fazer depois')}`;
  } else if (p === 3) {
    miolo = `<h1>Textos da proposta</h1><p class="intro-i">Os termos já trazem um ponto de partida: leia e ajuste ao seu trabalho.</p>
      <div class="campos-i">${textoDef('bio', 'Quem é e como trabalha', 'A última página da proposta: como trabalha e o que diferencia o seu trabalho. **Assim** fica a negrito.', `maxlength="8000" placeholder="${esc(exemplo().bio)}"`)}
      ${textoDef('termos', 'Termos e condições', 'Pagamento, direitos, revisões. Fica igual em todas as propostas.', 'maxlength="8000"')}
      <fieldset class="campo contactos-def"><legend>Contactos no rodapé</legend>${campoDef('site', 'Site ou portfólio', `maxlength="160" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="${exemplo().site}"`)}${campoDef('email', 'E-mail', `type="email" maxlength="160" autocomplete="email" spellcheck="false" placeholder="ola@${exemplo().site}"`)}${campoDef('telefone', 'Telefone', `type="tel" maxlength="60" autocomplete="tel" placeholder="${exemplo().telefone}"`)}</fieldset>
      ${alternarDef('moeda', MOEDAS.map((m) => [m, m]), 'Moeda dos valores')}</div>${acoes('Continuar', 'Fazer depois')}`;
  } else {
    const vazia = !S.negocios.length; const nome = d.nome.trim().split(/\s+/)[0];
    miolo = `<h1>Tudo pronto${nome ? `, ${esc(nome)}` : ''}</h1>
      <p class="intro-i">Pode mudar a proposta quando quiser, em Definições. Os dados ficam só neste computador: a Pekity não envia nada a ninguém.</p>
      ${vazia ? `<fieldset class="paises"><legend>Como quer começar?</legend>
        <button type="button" class="pais" data-a="comecar" data-v="exemplos" ${S.aPreparar ? 'disabled aria-busy="true"' : ''}><b>${S.aPreparar ? 'A preparar os exemplos…' : 'Ver com exemplos'}</b><span>${S.aPreparar ? 'Demora cerca de meio minuto: cada site inventado passa pela mesma análise que os verdadeiros.' : 'Onze negócios inventados, em todas as etapas. Apagam-se com um clique.'}</span></button>
        <button type="button" class="pais" data-a="comecar" data-v="vazia" ${S.aPreparar ? 'disabled' : ''}><b>Começar com a lista vazia</b><span>Junta já o primeiro negócio que quer conquistar.</span></button></fieldset>
        <div class="acoes-i"><button type="button" class="botao claro" data-a="passo" data-v="3" ${S.aPreparar ? 'disabled' : ''}>${icone('voltar')}Voltar</button></div>`
      : `<div class="acoes-i"><button type="button" class="botao claro" data-a="passo" data-v="3">${icone('voltar')}Voltar</button><button type="button" class="botao" data-a="comecar" data-v="vazia">Abrir a Pekity</button></div>`}`;
  }
  return `<div class="inicio ${comAmostra ? 'com-amostra' : ''}"><div class="coluna-i">${topo}<section class="passo-i" aria-labelledby="titulo-i">${miolo.replace('<h1>', '<h1 id="titulo-i" tabindex="-1">')}</section></div>${comAmostra ? amostra() : ''}</div>`;
}
function trocarServico(n, tipo) {
  if (propostaDe(n).tipo === tipo) return;
  const antes = propostaDe(n); const trocar = (p) => { for (const k of Object.keys(p)) delete p[k]; return p; };
  mudarProposta(n, (p) => Object.assign(p, pontoDePartida(n, tipo, p.cliente))); desenhar();
  avisar('Textos e prazos trocados pelos deste serviço', () => { const m = negocio(n.id); mudarProposta(m, (p) => Object.assign(trocar(p), antes)); desenhar(); });
}
async function irParaPasso(n) {
  if (!S.passo && n === 1 && !S.definicoes.oficio) { S.faltaOficio = true; desenhar(); $('[data-a="oficio"]')?.focus(); return; }
  if (S.passo === 1 && n === 2 && !S.definicoes.nome.trim()) { S.faltaNome = true; desenhar(); $('[data-def="nome"]')?.focus(); return; }
  S.faltaNome = false; await despejarDef();
  if (n === 3 && !S.definicoes.termos.trim()) await guardarDef({ termos: S.definicoes.lingua === 'pt-BR' ? TERMOS_BASE_BR : TERMOS_BASE });
  S.passo = Math.max(0, Math.min(4, n)); desenhar(); $('#titulo-i')?.focus({ preventScroll: true }); scrollTo(0, 0);
  if (S.passo >= 1 && S.passo <= 3) { await atualizarAmostra(); folhaDoCampo(S.passo === 3 ? 'termos' : 'nome'); }
}
// O campo em que se está a escrever guarda-se antes de mudar de passo.
async function despejarDef() { const e = document.activeElement; if (e?.dataset?.def && !['dias', 'meta'].includes(e.dataset.def) && e.value !== undefined) await guardarDef({ [e.dataset.def]: e.value }); }
async function comecar(como) {
  await despejarDef();
  if (como === 'exemplos') { S.aPreparar = true; desenhar(); try { S.negocios = (await api('POST', '/exemplos')).negocios; } catch (e) { S.aPreparar = false; desenhar(); falha(e); return; } }
  await guardarDef({ configurado: true }); S.aPreparar = false; S.passo = 0; S.amostra = '';
  location.hash = '#/hoje'; desenhar(); $('#vista').focus({ preventScroll: true });
  if (!S.negocios.length) abrirNova(); // Lista vazia: o primeiro passo é juntar um negócio.
}

// ---------------------------------------------------------------- desenho
const larga = () => matchMedia('(min-width: 1120px)').matches;
let ultima = '';
function desenhar() {
  if (!S.carregado || traco?.ativo) return; // A meio de um arrasto a página fica quieta.
  const r = rota(); const chave = `${r.vista}/${r.id}`; const mudou = chave !== ultima;
  const act = document.activeElement; const foco = act?.dataset?.foco; let sel = null;
  try { sel = foco && act.selectionStart != null ? [act.selectionStart, act.selectionEnd, act.value] : null; } catch { /* datas não têm seleção */ }
  const rolos = ['.lista', '.ficha', '.previa', '.colunas', '.quadro'].map((s) => [s, $(s)?.scrollTop, $(s)?.scrollLeft]);
  const fichaAntes = $('.ficha')?.dataset.id; const va = $('.visor[data-rolo]'); const visorAntes = va && { chave: va.dataset.rolo, topo: va.scrollTop / va.scrollHeight };
  if (mudou) { S.confirmar = false; S.marca = null; S.grande = false; S.aceso = null; if (!S.manterPeca) S.novaPeca = null; }
  const inicio = !S.definicoes.configurado; document.body.classList.toggle('a-comecar', inicio);
  $('#barra').innerHTML = inicio ? '' : barra(r);
  definirLingua(S.definicoes.lingua);
  $('#vista').innerHTML = inicio ? vistaInicio() : { hoje: vistaHoje, negocios: vistaNegocios, arquivo: vistaArquivo, definicoes: vistaDefinicoes }[r.vista](r);
  document.body.classList.toggle('em-grande', S.grande); document.body.classList.toggle('barra-fechada', barraFechada);
  for (const [s, t, l] of rolos) { const e = $(s); if (e && t != null && (!['.ficha', '.previa'].includes(s) || $('.ficha')?.dataset.id === fichaAntes)) { e.scrollTop = t; e.scrollLeft = l; } }
  if (foco && !$('#nova').contains(act)) { const e = $(`[data-foco="${CSS.escape(foco)}"]`); if (e) { e.focus({ preventScroll: true }); if (sel && e.value === sel[2]) try { e.setSelectionRange(sel[0], sel[1]); } catch { /* idem */ } } }
  const vd = $('.visor[data-rolo]'); if (vd && visorAntes?.chave === vd.dataset.rolo) vd.scrollTop = visorAntes.topo * vd.scrollHeight;
  const id = $('.ficha')?.dataset.id; const n = id && negocio(id);
  document.title = n && r.id ? `${n.nome} · pekity` : `${{ hoje: 'Hoje', negocios: 'Prospeções', arquivo: 'Arquivo', definicoes: 'Definições' }[r.vista]} · pekity`;
  traduzir($('a.saltar')); traduzir($('#barra')); traduzir($('#vista')); document.title = t(document.title);
  ajustarTextos(); atualizarPrevia(); if ($('.amostra')) { medidorAmostra.disconnect(); medidorAmostra.observe($('.amostra').firstElementChild); if (!S.amostra) atualizarAmostra(); }
  if (n && !S.eventos[n.id]) api('GET', `/negocios/${n.id}`).then((x) => { receber(x); desenhar(); }).catch(() => {});
  if (mudou && ultima && !larga()) scrollTo(0, 0);
  // O cartão que acabou de mudar de coluna fica sempre à vista.
  if ($('.quadro') && S.movido) { $(`.cartao[data-id="${S.movido}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); S.movido = null; }
  ultima = chave; vigiar();
}
function ajustarTextos() { for (const t of document.querySelectorAll('.carta textarea, .nome-negocio, .nota textarea, .dados-p textarea, .def-campos textarea')) { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; } }
function animado(fn) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { fn(); return; }
  document.startViewTransition(fn);
}

let relogio = null;
function vigiar() {
  const aCorrer = S.negocios.some((n) => n.analise_estado === 'a-correr');
  if (!aCorrer) { clearTimeout(relogio); relogio = null; return; }
  relogio ??= setTimeout(async () => {
    relogio = null;
    try {
      const antes = JSON.stringify(S.negocios); const e = await api('GET', '/estado');
      for (const n of e.negocios) { const a = negocio(n.id); if (a?.analise_estado === 'a-correr' && n.analise_estado !== 'a-correr') { delete S.eventos[n.id]; if (S.marca?.negocio === n.id) S.versao[n.id] = S.marca.print; else delete S.versao[n.id]; } if (porGuardar.has(n.id) && a) Object.assign(n, { notas: a.notas, rascunhos: a.rascunhos, proposta: a.proposta, proxima_accao: a.proxima_accao }); }
      S.negocios = e.negocios; if (JSON.stringify(S.negocios) !== antes) desenhar(); else vigiar();
    } catch { relogio = setTimeout(() => { relogio = null; vigiar(); }, 4000); }
  }, 700);
}

// ---------------------------------------------------------------- avisos
let tempoAviso;
function avisar(texto, anular, mau = false, rotulo = 'Anular') {
  const a = $('#aviso'); clearTimeout(tempoAviso);
  a.innerHTML = `<div class="${mau ? 'mau' : ''}"><span>${esc(t(texto))}</span>${anular ? `<button type="button">${t(rotulo)}</button>` : ''}</div>`;
  if (anular) $('button', a).onclick = () => { a.innerHTML = ''; anular(); };
  tempoAviso = setTimeout(() => { a.innerHTML = ''; }, anular ? 9000 : 5000);
}
const falha = (e) => avisar(e.message, null, true);

// ---------------------------------------------------------------- guardar enquanto escreve
const porGuardar = new Map();
function agendar(id, mudanca) {
  const p = porGuardar.get(id) || { mudanca: {} }; clearTimeout(p.t); Object.assign(p.mudanca, mudanca);
  p.t = setTimeout(() => despejar(id), 500); porGuardar.set(id, p);
}
async function despejar(id) {
  const p = porGuardar.get(id); if (!p) return; clearTimeout(p.t); porGuardar.delete(id);
  try { const x = await api('PATCH', `/negocios/${id}`, p.mudanca); if (!porGuardar.has(id)) receber(x); } catch (e) { falha(e); }
}
addEventListener('pagehide', () => { for (const [id, p] of porGuardar) fetch(`/api/negocios/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(p.mudanca), keepalive: true }); });

const estadoAntes = (n) => ({ etapa: n.etapa, enviadas: n.enviadas, proxima_data: n.proxima_data, proxima_accao: n.proxima_accao, canal: n.canal, rascunhos: n.rascunhos, arquivado: n.arquivado });
async function agir(n, caminho, corpo, texto, metodo = 'POST') {
  await despejar(n.id); const antes = estadoAntes(negocio(n.id));
  try {
    const x = await api(metodo, `/negocios/${n.id}${caminho}`, corpo); const subiu = x.negocio.etapa > antes.etapa;
    if (rota().vista === 'hoje' && larga() && rota().id !== n.id) { S.manterPeca = true; history.replaceState(null, '', `#/hoje/${n.id}`); }
    S.copiada = null; S.novaPeca = subiu ? n.id : null; S.aba[n.id] = abaDe(negocio(n.id));
    if (x.negocio.etapa !== antes.etapa) S.movido = n.id;
    animado(() => { receber(x); desenhar(); S.manterPeca = false; });
    if (antes.arquivado && !x.negocio.arquivado && rota().vista === 'arquivo' && rota().id === n.id) ir(`#/negocios/${n.id}`);
    const evento = x.eventos[0]?.id;
    avisar(texto(x.negocio), async () => { try { const y = await api('POST', `/negocios/${n.id}/anular`, { antes, evento }); S.novaPeca = null; animado(() => { receber(y); desenhar(); }); } catch (e) { falha(e); } });
  } catch (e) { falha(e); }
}
const mudarEtapa = (n, e) => { if (n.etapa !== e) agir(n, '/etapa', { etapa: e }, (x) => (n.arquivado ? `${x.nome} saiu do arquivo e está em ${ETAPAS[e]}` : e === 5 ? `${x.nome} agora é cliente. Parabéns!` : `${x.nome} passou para ${ETAPAS[e]}`)); };

function ampliar(n, e) {
  const d = document.createElement('dialog'); d.className = 'ampliada'; d.setAttribute('aria-label', e.nota || `Print de ${n.nome}`);
  d.innerHTML = `<img src="/capturas/${esc(e.ficheiro)}" alt="${esc(e.nota || 'Print')}"><button type="button" class="botao" autofocus>Fechar</button>`;
  d.addEventListener('click', (x) => { if (!x.target.closest('img')) d.close(); });
  d.addEventListener('close', () => { d.remove(); $(`.miniatura[data-e="${e.id}"]`)?.focus({ preventScroll: true }); });
  document.body.append(d); d.showModal();
}
const carregar = (src) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('A imagem já não existe na pasta de dados.')); i.src = src; });
/** PNG do erro, com a marca desenhada, para enviar ao negócio. */
async function pngDoErro(n, e) {
  const c = document.createElement('canvas'); const x = c.getContext('2d');
  if (e.ficheiro) { const i = await carregar(`/capturas/${e.ficheiro}`); c.width = i.naturalWidth; c.height = i.naturalHeight; x.drawImage(i, 0, 0); } else {
    const f = provas(n).prints.find((p) => p.id === e.print)[e.ecra]; const i = await carregar(`/capturas/${f.ficheiro}`); const z = zona(e, f, limite(((e.w * f.l) / (e.h * f.a)) * 0.45, 1.2, 3));
    // A marca nunca pode ficar cortada na imagem que segue para o negócio.
    if (z.ma > z.a * 0.9) { z.a = Math.min(f.a, z.ma * 1.2); z.y = Math.min(Math.max(0, z.my - z.ma * 0.1), f.a - z.a); }
    c.width = Math.round(z.l); c.height = Math.round(z.a); x.drawImage(i, z.x, z.y, z.l, z.a, 0, 0, c.width, c.height);
    const g = Math.max(4, c.width / 220); x.beginPath(); x.roundRect(z.mx - z.x, z.my - z.y, z.ml, z.ma, g * 2); x.lineWidth = g * 2; x.strokeStyle = '#fff'; x.stroke(); x.lineWidth = g; x.strokeStyle = '#d42a17'; x.stroke();
  }
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}
// Na app de Mac, o próprio Mac copia: o motor do Safari às vezes recusa.
const mac = window.webkit?.messageHandlers?.copiar;
const base64 = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(blob); });
async function copiarImagem(n, e) {
  if (mac) { try { await mac.postMessage({ png: await base64(await pngDoErro(n, e)) }); avisar('Imagem copiada. Cole-a no e-mail ou no Instagram.'); } catch { avisar('Não foi possível copiar a imagem. Use Guardar imagem.', null, true); } return; }
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngDoErro(n, e) })]); avisar('Imagem copiada. Cole-a no e-mail ou no Instagram.'); } catch { avisar('O navegador não deixou copiar a imagem. Use Guardar imagem.', null, true); }
}
async function guardarImagens(n) {
  let k = 0;
  for (const e of incluidos(n).filter((x) => x.ficheiro || x.w)) {
    k += 1; const a = document.createElement('a'); a.download = `${(n.dominio || n.nome).replace(/[^\p{L}\p{N}.]+/gu, '-')}-${k}.png`; a.href = URL.createObjectURL(await pngDoErro(n, e)); a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 9000); await new Promise((ok) => setTimeout(ok, 250));
  }
}
async function juntarPrints(n, ficheiros) {
  const l = [...ficheiros].filter((f) => /^image\/(png|jpeg|webp)$/.test(f.type)); if (!l.length) { avisar('Use uma imagem PNG, JPG ou WebP.', null, true); return; }
  S.aba[n.id] = 'site';
  try {
    let x;
    for (const f of l) {
      const r = await fetch(`/api/negocios/${n.id}/imagens`, { method: 'POST', headers: { 'content-type': f.type }, body: f }); x = await r.json(); if (!r.ok) throw new Error(x.erro); receber(x);
    }
    S.aceso = x.novo; desenhar(); $(`[data-nota="${x.novo}"]`)?.focus(); avisar(l.length === 1 ? 'Print guardado' : `${l.length} prints guardados`);
  } catch (e) { desenhar(); falha(e); }
}

// Um espaço por preencher nunca deve chegar ao negócio.
function porPreencher() {
  const t = $('[data-r="corpo"]'); const m = t.value.match(/\[escreva[^\]]*\]/i); if (!m) return false;
  t.focus(); t.setSelectionRange(m.index, m.index + m[0].length); avisar('Falta escrever o problema que viu. Está selecionado na mensagem.', null, true); return true;
}
async function copiar(texto) {
  if (mac) { try { await mac.postMessage({ texto }); return true; } catch { /* segue para o modo do navegador */ } }
  try { await navigator.clipboard.writeText(texto); return true; } catch { const t = $('[data-r="corpo"]'); t.focus(); t.select(); return document.execCommand('copy'); }
}

// ---------------------------------------------------------------- acontecimentos
document.addEventListener('click', async (ev) => {
  const o = ev.target.closest('.opcao-area'); if (o) { escolherArea(o.dataset.area); return; }
  const b = ev.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  const n = negocio(b.dataset.id || b.closest('.ficha')?.dataset.id);
  if (a === 'passo') { irParaPasso(Number(b.dataset.v)); return; }
  if (a === 'oficio') { await escolherOficio(b.dataset.v); $(`[data-foco="oficio-${b.dataset.v}"]`)?.focus(); return; }
  if (a === 'lingua') { const brasil = b.dataset.v === 'pt-BR'; S.definicoes.lingua = b.dataset.v; desenhar(); await guardarDef({ lingua: b.dataset.v, moeda: brasil ? 'R$' : '€' }); return; }
  if (a === 'comecar') { comecar(b.dataset.v); return; }
  if (a === 'cor') { S.definicoes.cor = b.dataset.v; pintarCor(); agendarAmostra(); folhaDoCampo('cor'); await guardarDef({ cor: b.dataset.v }); return; }
  if (a === 'def-opcao') { await guardarDef({ [b.dataset.k]: b.dataset.v }); desenhar(); agendarAmostra(); folhaDoCampo(b.dataset.k); return; }
  if (a === 'tirar-imagem') { try { S.definicoes = (await api('DELETE', `/perfil/${b.dataset.v}`)).definicoes; desenhar(); agendarAmostra(); if (S.definicoes.configurado) avisar(b.dataset.v === 'foto' ? 'Foto tirada' : 'Logótipo tirado'); } catch (e) { falha(e); } return; }
  if (a === 'barra') { barraFechada = !barraFechada; try { localStorage.setItem('barra', barraFechada ? 'fechada' : 'aberta'); } catch { /* idem */ } animado(desenhar); }
  // O navegador abre a lista a seguir a este clique (popovertarget).
  if (a === 'area') { S.areaAlvo = n?.id ?? null; const l = $('#areas'); l.className = n ? 'da-ficha' : ''; l.style.setProperty('--ate', n ? '100dvh' : `${Math.max(240, innerHeight - b.getBoundingClientRect().bottom - 18)}px`); if (!l.matches(':popover-open')) l.innerHTML = listaAreas(n ? n.area : S.areaNova); traduzir(l); }

  if (a === 'juntar-linha') juntarLinha(n, b.dataset.v);
  if (a === 'tirar-linha') { const { v, i } = b.dataset; mudarProposta(n, (p) => p[v].splice(Number(i), 1)); desenhar(); ($(`[data-a="tirar-linha"][data-v="${v}"][data-i="${i}"]`) || $(`[data-a="juntar-linha"][data-v="${v}"]`)).focus(); }
  if (a === 'nova') { abrirNova(); return; }
  if (a === 'fechar-nova') { $('#nova').close(); return; }
  if (a === 'sem-site') { S.semSite = !S.semSite; S.erroCampo = ''; desenharNova(); $('#novo').focus(); }
  if (a === 'etapa') mudarEtapa(n, Number(b.dataset.e));
  if (a === 'aba') { $('#aviso').innerHTML = ''; S.aba[n.id] = b.dataset.v; S.marca = null; desenhar(); $(`#aba-${b.dataset.v}`)?.focus({ preventScroll: true }); }
  if (a === 'ecra') { S.ecra = b.dataset.v; S.marca = null; desenhar(); }
  if (a === 'grande') { S.grande = !S.grande; desenhar(); $('[data-a="grande"]')?.focus(); }
  if (a === 'marcar') marcarAoCentro(n);
  if (a === 'cancelar-marca') { S.marca = null; desenhar(); $('[data-a="marcar"]')?.focus(); }
  if (a === 'ver-erro') { S.aceso = Number(b.dataset.e); desenhar(); const t = $(`[data-nota="${S.aceso}"]`); t.focus({ preventScroll: true }); t.closest('li').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  if (a === 'ir-marca') mostrarMarca(n, provas(n).erros.find((e) => e.id === Number(b.dataset.e)));
  if (a === 'ampliar') ampliar(n, provas(n).erros.find((e) => e.id === Number(b.dataset.e)));
  if (a === 'copiar-imagem') copiarImagem(n, provas(n).erros.find((e) => e.id === Number(b.dataset.e)));
  if (a === 'guardar-imagens') guardarImagens(n);
  if (a === 'juntar-ideia') { S.ideias = true; const p = n.analise.problemas.find((x) => x.id === b.dataset.v); await novoErro(n, { medida: p.id, print: provas(n).prints[0]?.id, nota: p.frase[0].toUpperCase() + p.frase.slice(1) }); }
  if (a === 'apagar-erro') { const eid = Number(b.dataset.e); await despejarNotas(); const muda = (v) => api('PATCH', `/negocios/${n.id}/erros/${eid}`, { apagado: v }).then((x) => { receber(x); desenhar(); }).catch(falha); await muda(true); avisar('Erro apagado', () => muda(false)); }
  if (a === 'canal') { await despejar(n.id); try { receber(await api('PATCH', `/negocios/${n.id}`, { canal: b.dataset.v })); S.copiada = null; desenhar(); } catch (e) { falha(e); } }
  if ((a === 'copiar' || a === 'enviada') && porPreencher()) return;
  if (a === 'copiar') { const ok = await copiar($('[data-r="corpo"]').value); if (ok) { S.copiada = n.id; desenhar(); avisar('Mensagem copiada. Depois de a enviar, marque-a como enviada.'); } else avisar('O navegador não deixou copiar. Selecione o texto e copie à mão.', null, true); }
  if (a === 'enviada') agir(n, '/enviada', { canal: n.canal, corpo: $('[data-r="corpo"]').value }, (x) => (x.proxima_data ? `Registada. Próximo contacto: ${quando(x.proxima_data)}` : 'Mensagem registada'));
  if (a === 'repor') { await despejar(n.id); const r = { ...n.rascunhos }; delete r[n.canal]; try { receber(await api('PATCH', `/negocios/${n.id}`, { rascunhos: r })); desenhar(); } catch (e) { falha(e); } }
  if (a === 'arquivar' || a === 'ativar') { const v = a === 'arquivar' ? !n.arquivado : false; const eraFicha = rota().id; await agir(n, '', { arquivado: v }, (x) => (v ? `${x.nome} foi para o arquivo. Há muitos outros negócios à espera do seu trabalho.` : `${x.nome} voltou aos negócios ativos`), 'PATCH'); if (eraFicha || v) ir(v ? `#/${rota().vista}` : `#/${rota().vista === 'arquivo' ? 'arquivo' : 'negocios'}`); }
  if (a === 'analisar') { try { receber(await api('POST', `/negocios/${n.id}/analise`)); desenhar(); } catch (e) { falha(e); } }
  if (a === 'apagar') {
    if (!S.confirmar) { S.confirmar = true; b.lastChild.textContent = 'Confirmar: apagar de vez'; return; }
    try { await api('DELETE', `/negocios/${n.id}`); porGuardar.delete(n.id); S.negocios = S.negocios.filter((x) => x.id !== n.id); S.confirmar = false; ir(`#/${rota().vista}`); desenhar(); avisar(`${n.nome} foi apagado`); } catch (e) { falha(e); }
  }
  if (a === 'apagar-exemplos') {
    if (b.dataset.certo !== '1') { b.dataset.certo = '1'; b.textContent = 'Confirmar: apagar exemplos'; return; }
    try { await api('DELETE', '/exemplos'); S.negocios = S.negocios.filter((x) => !x.exemplo); ir(`#/${rota().vista}`); desenhar(); } catch (e) { falha(e); }
  }
});
document.addEventListener('toggle', (e) => { if (e.target.id === 'menu' && e.newState === 'closed' && S.confirmar) { S.confirmar = false; const p = $('#menu .perigo'); if (p) p.lastChild.textContent = 'Apagar'; } }, true);

document.addEventListener('submit', async (ev) => {
  ev.preventDefault(); const f = ev.target; const tipo = f.dataset.f; if (tipo === 'proposta') { descarregarProposta(negocio(f.closest('.ficha').dataset.id)); return; } const valor = new FormData(f).get('valor');
  const b = $('button:not([type="button"])', f); b.disabled = true;
  try {
    if (tipo === 'adicionar') {
      S.erroCampo = ''; const x = await api('POST', '/negocios', { area: S.areaNova, ...(S.semSite ? { semSite: true, nome: valor || '' } : { url: valor || '' }) });
      S.novo = ''; S.areaNova = ''; receber(x); if (!S.semSite) S.aba[x.negocio.id] = 'site'; $('#nova').close(); document.activeElement?.blur(); const v = rota().vista === 'hoje' ? 'hoje' : 'negocios';
      if (x.repetido) avisar(`${x.negocio.nome} já estava na lista`); ir(`#/${x.negocio.arquivado ? 'arquivo' : v}/${x.negocio.id}`);
    }
    if (tipo === 'site') { const id = f.closest('.ficha').dataset.id; S.aba[id] = 'site'; receber(await api('POST', `/negocios/${id}/site`, { url: valor || '' })); desenhar(); }
    if (tipo === 'marca') { const { negocio: id, ...m } = S.marca; m.nota = $('[data-marca-nota]').value.trim(); if (!m.nota) { b.disabled = false; $('[data-marca-nota]').focus(); return; } S.marca = null; await novoErro(negocio(id), m); }
    if (tipo === 'definicoes') { const d = new FormData(f); S.definicoes = (await api('PATCH', '/definicoes', { nome: d.get('nome'), dias: Number(d.get('dias')), meta: Number(d.get('meta')) })).definicoes; desenhar(); avisar('Definições guardadas'); }
  } catch (e) {
    b.disabled = false;
    if (tipo === 'adicionar' && $('#nova').open) { S.erroCampo = e.message; S.novo = valor; desenharNova(); $('#novo').focus(); } else falha(e);
  }
});

document.addEventListener('input', (ev) => {
  if (ev.target.id === 'novo') { S.novo = ev.target.value; return; }
  if (ev.target.dataset.def) { const e = ev.target; const k = e.dataset.def; if (['dias', 'meta'].includes(k)) return; S.definicoes[k] = e.value; if (['nome', 'profissao'].includes(k) && $('#frase-oficio')) $('#frase-oficio').textContent = t(fraseOficio());
    if (k === 'nome' && S.faltaNome && e.value.trim()) { S.faltaNome = false; e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); $('#erro-nome')?.remove(); } if (e.tagName === 'TEXTAREA') ajustarTextos(); if (k === 'cor') pintarCor(); agendarAmostra(); return; }
  const e = ev.target; const n = negocio(e.closest('.ficha')?.dataset.id); if (!n) return;
  if ('marcaNota' in e.dataset) { S.marca.nota = e.value; return; }
  if (e.dataset.p) { mudarProposta(n, (p) => { if (e.dataset.p === 'cliente') mudarCliente(n, p, e.value); else porEm(p, e.dataset.p, e.value); }); if (e.dataset.p === 'cliente') $('[data-p="feito"]').value = n.proposta.feito; ajustarTextos(); return; }
  if (e.dataset.nota) { const x = provas(n).erros.find((k) => k.id === Number(e.dataset.nota)); x.nota = e.value; ajustarTextos(); agendarNota(n.id, x); return; }
  if (e.dataset.r) {
    const t = { ...textoDe(n), [e.dataset.r]: e.value };
    const primeira = !n.rascunhos[n.canal]; n.rascunhos = { ...n.rascunhos, [n.canal]: t }; agendar(n.id, { rascunhos: n.rascunhos }); ajustarTextos(); if (primeira || S.copiada) { S.copiada = null; desenhar(); }
  } else if (e.dataset.c && e.type !== 'date') {
    if (e.dataset.c === 'nome') ajustarTextos();
    const v = e.dataset.c === 'instagram' ? e.value.replace(/^@/, '') : e.value;
    if (e.dataset.c === 'nome' && !v.trim()) return;
    n[e.dataset.c] = v; agendar(n.id, { [e.dataset.c]: v });
    if (e.dataset.c === 'nome') for (const x of document.querySelectorAll(`.linha[href$="/${n.id}"] b`)) x.textContent = v;
    for (const x of document.querySelectorAll(`[data-c="${e.dataset.c}"]`)) if (x !== e) x.value = v;
  }
});
document.addEventListener('change', async (ev) => {
  if ('oficio' in ev.target.dataset) { escolherOficio(ev.target.value); return; }
  if (ev.target.dataset.imagem) { enviarImagem(ev.target.dataset.imagem, ev.target.files[0]); ev.target.value = ''; return; }
  if (ev.target.dataset.def) {
    const e = ev.target; const k = e.dataset.def;
    if (['dias', 'meta'].includes(k)) { const v = Number(e.value); const [a, b] = k === 'dias' ? [1, 30] : [1, 50]; if (!(Number.isInteger(v) && v >= a && v <= b)) { avisar(k === 'dias' ? 'Escolha entre 1 e 30 dias úteis.' : 'Escolha uma meta entre 1 e 50.', null, true); e.value = S.definicoes[k]; return; } }
    await guardarDef({ [k]: ['dias', 'meta'].includes(k) ? Number(e.value) : e.value }); if (k === 'cor') desenhar(); return;
  }
  const e = ev.target; const n = negocio(e.closest('.ficha')?.dataset.id); if (!n) return;
  if (e.dataset.p) { const v = e.dataset.p.endsWith('.valor') ? numero(e.value) : null; if (v) { e.value = quantia(v); mudarProposta(n, (p) => porEm(p, e.dataset.p, e.value)); } return; }
  if ('tipoProposta' in e.dataset) { trocarServico(n, e.value); return; }
  if ('versao' in e.dataset) { S.versao[n.id] = Number(e.value); S.marca = null; desenhar(); return; }
  if ('prints' in e.dataset) { juntarPrints(n, e.files); return; }
  if (e.dataset.origem) { try { receber(await api('PATCH', `/negocios/${n.id}/erros/${e.dataset.origem}`, { origem: e.value })); S.copiada = null; desenhar(); if (n.rascunhos?.[n.canal]) avisar('O texto foi editado à mão e não mudou. Use Repor sugestão para o refazer.'); } catch (x) { falha(x); } return; }
  if (e.dataset.incluir) { try { receber(await api('PATCH', `/negocios/${n.id}/erros/${e.dataset.incluir}`, { incluir: e.checked })); S.copiada = null; desenhar(); if (n.rascunhos?.[n.canal]) avisar('O texto foi editado à mão e não mudou. Use Repor sugestão para o refazer.'); } catch (x) { falha(x); } return; }
  if (e.dataset.c === 'proxima_data') { if (e.validity.badInput) return; await despejar(n.id); try { const x = await api('PATCH', `/negocios/${n.id}`, { proxima_data: e.value || null }); if (rota().vista === 'hoje' && larga() && rota().id !== n.id) history.replaceState(null, '', `#/hoje/${n.id}`); animado(() => { receber(x); desenhar(); }); } catch (x) { falha(x); } }
  if (e.dataset.c === 'nome' && !e.value.trim()) e.value = n.nome;
  else if (e.dataset.c && e.dataset.c !== 'proxima_data') { await despejar(n.id); if (!document.activeElement?.closest('.ficha')) desenhar(); }
});

// ---------------------------------------------------------------- marcar erros
const limite = (v, a, b) => Math.min(Math.max(v, a), b);
const notas = new Map();
function agendarNota(id, e) { const k = notas.get(e.id); clearTimeout(k?.t); notas.set(e.id, { id, nota: e.nota, t: setTimeout(() => despejarNotas(), 600) }); }
async function despejarNotas() {
  for (const [eid, k] of [...notas]) { clearTimeout(k.t); notas.delete(eid); try { await api('PATCH', `/negocios/${k.id}/erros/${eid}`, { nota: k.nota }); } catch (e) { falha(e); } }
}
addEventListener('pagehide', () => { for (const [eid, k] of notas) fetch(`/api/negocios/${k.id}/erros/${eid}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nota: k.nota }), keepalive: true }); });

async function novoErro(n, dados) {
  await despejarNotas();
  try { const x = await api('POST', `/negocios/${n.id}/erros`, dados); receber(x); S.aceso = x.novo; S.copiada = null; S.aba[n.id] = 'site'; desenhar(); avisar('Erro guardado', async () => { try { receber(await api('PATCH', `/negocios/${n.id}/erros/${x.novo}`, { apagado: true })); desenhar(); } catch (e) { falha(e); } }); } catch (e) { falha(e); }
}
function abrirMarca(n, folha, m) {
  S.marca = { negocio: n.id, print: Number(folha.dataset.print), ecra: folha.dataset.ecra, nota: S.marca?.nota || '', ...m }; desenhar();
  $('[data-marca-nota]').focus({ preventScroll: true }); const v = $('.visor').getBoundingClientRect(); const f = $('.nova-nota').getBoundingClientRect();
  if (f.bottom > v.bottom) $('.visor').scrollTop += f.bottom - v.bottom + 12; else if (f.top < v.top) $('.visor').scrollTop -= v.top - f.top + 12;
  $('.nova-nota').scrollIntoView({ block: 'nearest' });
}
function marcarAoCentro(n) {
  const v = $('.visor').getBoundingClientRect(); const f = $('.folha').getBoundingClientRect(); const meio = limite(v.top + Math.min(v.height, innerHeight - v.top) * 0.35, f.top, f.bottom);
  const h = limite((90 / f.height) * 100, 0.3, 60); abrirMarca(n, $('.folha'), { x: 32, w: 36, h, y: limite(((meio - f.top) / f.height) * 100 - h / 2, 0, 100 - h) });
}
function mostrarMarca(n, e) {
  S.aceso = e.id; S.ecra = e.ecra; S.versao[n.id] = e.print; desenhar(); const m = $(`.marca[data-e="${e.id}"]`); const v = $('.visor');
  v.scrollIntoView({ block: 'nearest' }); v.scrollTo({ top: m.offsetTop - Math.max(20, (v.clientHeight - m.offsetHeight) / 2), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

let traco = null;
document.addEventListener('pointerdown', (e) => {
  const folha = e.target.closest?.('.folha'); if (!folha || e.button !== 0 || e.target.closest('.nova-nota')) return;
  const nova = e.target.closest('.marca.nova'); if (e.target.closest('.marca') && !nova) return; if (e.pointerType === 'touch' && !nova) return;
  e.preventDefault(); const r = folha.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * 100; const py = ((e.clientY - r.top) / r.height) * 100;
  traco = { folha, px, py, modo: nova ? (e.target.matches('i') ? 'tamanho' : 'mover') : 'desenhar', de: nova && { ...S.marca }, x: e.clientX, y: e.clientY };
});
function seguir(e) {
  const { folha, px, py, modo, de } = traco; const r = folha.getBoundingClientRect(); const x = limite(((e.clientX - r.left) / r.width) * 100, 0, 100); const y = limite(((e.clientY - r.top) / r.height) * 100, 0, 100);
  if (modo === 'mover') return { x: limite(de.x + x - px, 0, 100 - de.w), y: limite(de.y + y - py, 0, 100 - de.h), w: de.w, h: de.h };
  if (modo === 'tamanho') return { x: de.x, y: de.y, w: limite(x - de.x, 2, 100 - de.x), h: limite(y - de.y, 0.2, 100 - de.y) };
  return { x: Math.min(x, px), y: Math.min(y, py), w: Math.abs(x - px), h: Math.abs(y - py) };
}
document.addEventListener('pointermove', (e) => {
  if (!traco) return; if (!traco.ativo && Math.hypot(e.clientX - traco.x, e.clientY - traco.y) < 5) return;
  if (!traco.ativo) {
    traco.ativo = true; $('.nova-nota', traco.folha)?.setAttribute('hidden', '');
    if (traco.modo === 'desenhar') { $('.marca.nova', traco.folha)?.remove(); traco.folha.insertAdjacentHTML('beforeend', '<div class="marca nova"></div>'); }
  }
  traco.m = seguir(e); $('.marca.nova', traco.folha).style.cssText = caixa(traco.m);
  const v = traco.folha.closest('.visor').getBoundingClientRect(); const passo = e.clientY > v.bottom - 28 ? 14 : e.clientY < v.top + 28 ? -14 : 0; if (passo) traco.folha.closest('.visor').scrollTop += passo;
});
function largar(e) {
  if (!traco) return; const t = traco; traco = null; if (!t.ativo) return;
  const r = t.folha.getBoundingClientRect(); const n = negocio(t.folha.closest('.ficha').dataset.id);
  if (e.type === 'pointercancel' || (t.m.w / 100) * r.width < 10 || (t.m.h / 100) * r.height < 10) { desenhar(); return; }
  abrirMarca(n, t.folha, t.m);
}
document.addEventListener('pointerup', largar); document.addEventListener('pointercancel', largar);

// Prints colados ou largados em qualquer sítio da ficha.
document.addEventListener('paste', (e) => { if ($('#nova').open) return; const n = negocio($('.ficha')?.dataset.id); const f = [...(e.clipboardData?.files || [])].filter((x) => x.type.startsWith('image/')); if (!n || !f.length) return; e.preventDefault(); juntarPrints(n, f); });
const comFicheiros = (e) => e.dataTransfer?.types.includes('Files') && !$('#nova').open && $('.ficha[data-id]');
document.addEventListener('dragover', (e) => { if (!comFicheiros(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; document.body.classList.add('a-largar'); });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('a-largar'); });
document.addEventListener('focusin', (e) => { const k = e.target.dataset?.def || e.target.dataset?.imagem; if (k) folhaDoCampo(k); });
// Largar uma imagem sobre a foto ou o logótipo, em Definições.
document.addEventListener('drop', (e) => { const z = e.target.closest?.('[data-largar]'); if (!z || !comFicheiros(e)) return; e.preventDefault(); e.stopImmediatePropagation(); document.body.classList.remove('a-largar'); enviarImagem(z.dataset.largar, e.dataTransfer.files[0]); }, true);
document.addEventListener('drop', (e) => { if (!comFicheiros(e) || !$('.ficha')) return; e.preventDefault(); document.body.classList.remove('a-largar'); juntarPrints(negocio($('.ficha').dataset.id), e.dataTransfer.files); });

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#nova').open) return; // A janela fecha-se sozinha.
  if (e.key === 'Escape' && S.marca) { S.marca = null; desenhar(); $('[data-a="marcar"]')?.focus(); return; }
  if (e.key === 'Escape' && S.grande && !$('dialog[open]')) { S.grande = false; desenhar(); $('[data-a="grande"]')?.focus(); return; }
  if ('marcaNota' in (e.target.dataset || {}) && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.target.form.requestSubmit(); return; }
  if (e.target.dataset?.nota && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.target.blur(); return; }
  const seta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!seta) return;
  if (e.target.matches('.opcao-area')) {
    e.preventDefault(); const l = [...document.querySelectorAll('.opcao-area')]; const colunas = l.filter((x) => x.offsetTop === l[0].offsetTop).length; const p = l[l.indexOf(e.target) + seta[0] + seta[1] * colunas];
    if (p) { e.target.tabIndex = -1; p.tabIndex = 0; p.focus(); } return;
  }
  if (e.target.matches('.marca.nova')) {
    e.preventDefault(); const f = $('.folha').getBoundingClientRect(); const dx = (seta[0] * 1000) / f.width; const dy = (seta[1] * 1000) / f.height; const m = S.marca;
    if (e.shiftKey) { m.w = limite(m.w + dx, 2, 100 - m.x); m.h = limite(m.h + dy, 0.2, 100 - m.y); } else { m.x = limite(m.x + dx, 0, 100 - m.w); m.y = limite(m.y + dy, 0, 100 - m.h); }
    desenhar();
  } else if (e.target.matches('[role="tab"]') && seta[0]) { const l = [...document.querySelectorAll('[role="tab"]')]; l[(l.indexOf(e.target) + seta[0] + l.length) % l.length].click(); }
});
document.addEventListener('toggle', (e) => { if (e.target.matches?.('.ideias')) S.ideias = e.target.open; }, true);

document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches?.('.ficha input[data-c], .nome-negocio')) { e.preventDefault(); e.target.blur(); }; });

// Enter numa linha da proposta abre a seguinte, em vez de criar o PDF a meio.
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.matches?.('input[data-p]')) return; e.preventDefault(); const [lista, i] = e.target.dataset.p.split('.');
  if (i === undefined) return; e.target.dispatchEvent(new Event('change', { bubbles: true })); const [x, y] = e.target.closest('li').querySelectorAll('input'); if (e.target === x) { y.focus(); return; }
  const seguinte = e.target.closest('li').nextElementSibling; if (seguinte) $('input', seguinte).focus(); else juntarLinha(negocio(e.target.closest('.ficha').dataset.id), lista);
});
// A pré-visualização acompanha o campo que se está a preencher.
document.addEventListener('focusin', (e) => {
  const c = e.target.dataset?.p; const v = $('.ficha .previa'); if (!c || !v || v.scrollHeight <= v.clientHeight) return; const folhas = [...v.querySelectorAll('.pp')];
  const alvo = /^(cliente|servico)/.test(c) ? folhas[0] : folhas.find((f) => $('h2', f)?.textContent === (/^(feito|sobre)/.test(c) ? 'Apresentação' : 'Prazos & Valores'));
  if (alvo) v.scrollTo({ top: alvo.getBoundingClientRect().top - v.getBoundingClientRect().top + v.scrollTop - 10, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});

// Arrastar cartões entre colunas. Na ficha, as mesmas etapas são botões.
let arrastado = null;
document.addEventListener('dragstart', (e) => { const c = e.target.closest?.('.cartao'); if (!c) return; arrastado = Number(c.dataset.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', c.dataset.id); requestAnimationFrame(() => c.classList.add('a-arrastar')); });
/** A coluna por baixo do cartão; entre duas ou logo ao lado, a mais próxima. */
function colunaPerto(e) {
  const q = $('.colunas')?.getBoundingClientRect(); if (!arrastado || !q || e.clientY < q.top - 16 || e.clientX < q.left - 32) return null;
  const longe = (c) => { const r = c.getBoundingClientRect(); return Math.max(r.left - e.clientX, e.clientX - r.right, 0); };
  return [...document.querySelectorAll('.coluna')].reduce((a, c) => (longe(c) < longe(a) ? c : a));
}
document.addEventListener('dragover', (e) => { if (!arrastado) return; const c = colunaPerto(e); for (const x of document.querySelectorAll('.coluna')) x.classList.toggle('alvo', x === c); if (c) e.preventDefault(); });
document.addEventListener('drop', (e) => { const c = colunaPerto(e); if (!c) return; e.preventDefault(); mudarEtapa(negocio(arrastado), Number(c.dataset.etapa)); arrastado = null; });
document.addEventListener('dragend', () => { arrastado = null; for (const x of document.querySelectorAll('.alvo,.a-arrastar')) x.classList.remove('alvo', 'a-arrastar'); });

// Com a Pekity aberta em dois sítios, ao voltar a um deles aparece o que mudou no outro.
let premido = false;
addEventListener('pointerdown', () => { premido = true; }, true);
for (const t of ['pointerup', 'pointercancel', 'dragend']) addEventListener(t, () => { premido = false; }, true);
const ocupada = () => !S.carregado || document.hidden || porGuardar.size || arrastado || premido || S.marca || S.aGerar || $(':popover-open, dialog[open]');
async function sincronizar(tentativa = 0) {
  if (ocupada()) { if (premido && tentativa < 20) setTimeout(() => sincronizar(tentativa + 1), 150); return; }
  const antes = recebidos; let e; try { e = await api('GET', '/estado'); } catch { return; }
  if (antes !== recebidos || ocupada()) { if (tentativa < 20) setTimeout(() => sincronizar(tentativa + 1), 150); return; }
  const mudaram = e.negocios.filter((n) => JSON.stringify(n) !== JSON.stringify(negocio(n.id)));
  if (!mudaram.length && e.negocios.length === S.negocios.length) return;
  for (const n of mudaram) delete S.eventos[n.id];
  S.negocios = e.negocios; desenhar();
}
addEventListener('focus', () => sincronizar());
document.addEventListener('visibilitychange', () => { if (!document.hidden) sincronizar(); });

addEventListener('hashchange', () => { S.erroCampo = ''; S.copiada = null; desenhar(); });
matchMedia('(min-width: 1120px)').addEventListener('change', desenhar);
let dia = hoje(); document.addEventListener('visibilitychange', () => { if (!document.hidden && dia !== hoje()) { dia = hoje(); desenhar(); } });

try { Object.assign(S, await api('GET', '/estado'), { carregado: true }); desenhar(); } catch (e) { $('#vista').innerHTML = `<div class="pagina"><h1>Não foi possível abrir</h1><p class="vazio">${esc(e.message)}</p></div>`; }
