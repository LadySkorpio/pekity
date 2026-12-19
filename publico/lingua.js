// A Pekity está escrita em português de Portugal. Para quem trabalha no Brasil, troca as palavras
// e expressões que mudam de um lado para o outro. Só toca no texto da própria aplicação:
// nunca no que a pessoa escreveu (campos, nomes dos negócios, notas) nem nas páginas da proposta.

let brasil = false;
export const definirLingua = (l) => { brasil = l === 'pt-BR'; document.documentElement.lang = brasil ? 'pt-BR' : 'pt-PT'; };
export const noBrasil = () => brasil;

// Da mais comprida para a mais curta, para "à espera de si" ganhar a "à espera".
// "O vosso Instagram" e afins, nas mensagens sobre redes sociais.
const REDES_BR = ['Instagram', 'Facebook', 'TikTok', 'LinkedIn'].flatMap((r) => [[`o vosso ${r}`, `o ${r} de vocês`], [`no vosso ${r}`, `no ${r} de vocês`]]);
const TROCAS = [
  ...REDES_BR, ['o vosso perfil no Google', 'o perfil de vocês no Google'], ['no vosso perfil no Google', 'no perfil de vocês no Google'],
  ['a vossa presença online', 'a presença online de vocês'], ['na vossa presença online', 'na presença online de vocês'],
  ['o que gostavam de conseguir', 'o que gostariam de conseguir'],
  ['Logótipos e marcas', 'Logos e marcas'], ['Textos gerais, que pode ajustar', 'Textos gerais, que você pode ajustar'],
  ['quase não se vê', 'quase não aparece'], ['demora a abrir', 'demora para abrir'], ['de um sítio para outro', 'de um lugar para outro'],
  ['não se percebe onde', 'não dá para entender onde'], ['que deixava o site', 'que deixaria o site'], ['como podia melhorar', 'como poderia melhorar'],
  ['como podiam começar', 'como poderiam começar'], ['como se podiam mostrar melhor', 'como poderiam se mostrar melhor'],
  ['acessos ao alojamento', 'acessos à hospedagem'], ['a Pekity guarda a página inicial inteira', 'a Pekity salva a página inicial inteira'], ['Fotografias para', 'Fotos para'], ['fotografias dos produtos', 'fotos dos produtos'],
  ['por isso a Pekity não o guarda sozinha', 'por isso a Pekity não salva o perfil sozinha'], ['depois marca e escreve como num site', 'depois você marca e escreve como em um site'],
  ['Cole-o aqui', 'Cole aqui'], ['logótipo, fotografias, acessos', 'logo, fotos, acessos'],
  // Mensagens sugeridas: "vós" e "vosso" não se usam no Brasil.
  ['o vosso site', 'o site de vocês'], ['no vosso site', 'no site de vocês'], ['ao vosso site', 'ao site de vocês'],
  ['sobre o vosso site', 'sobre o site de vocês'], ['Procurei o vosso site', 'Procurei o site de vocês'],
  ['A proposta para o vosso site', 'A proposta para o site de vocês'], ['Que dia vos dá mais jeito?', 'Que dia fica melhor para vocês?'],
  ['reparei numa coisa', 'notei uma coisa'], ['Reparei numa coisa', 'Notei uma coisa'], ['reparei em', 'notei'], ['Reparei em', 'Notei'],
  ['como podia ficar', 'como poderia ficar'], ['como podia ser', 'como poderia ser'], ['Querem que envie', 'Querem que eu envie'],
  ['Para vos enviar', 'Para enviar'], ['o que gostavam que', 'o que gostariam que'], ['Estive a ver', 'Estive vendo'],
  ['das fotografias que tiverem', 'das fotos que tiverem'], ['guardem este contacto', 'guardem este contato'],
  ['Bom dia,', 'Olá,'], 
  ['explico por telefone em dez minutos', 'explico por telefone em dez minutos'],
  // Interface
    ['esperam pela primeira mensagem', 'esperam a primeira mensagem'], ['à espera', 'esperando'],
  ['Sobre si', 'Sobre você'], ['Quem é e como trabalha', 'Quem é você e como trabalha'], 
  ['Boas-vindas à Pekity', 'Boas-vindas à Pekity'], ['Onde trabalha?', 'Onde você trabalha?'], ['O que faz', 'O que você faz'],
  ['Escreva o seu nome', 'Escreva seu nome'], ['o seu nome', 'seu nome'], ['O seu nome', 'Seu nome'], ['a sua marca', 'sua marca'], ['A sua marca', 'Sua marca'],
  ['a sua proposta', 'sua proposta'], ['Assim fica a sua proposta', 'Assim fica sua proposta'], ['ao seu trabalho', 'ao seu trabalho'],
  ['A preparar os exemplos…', 'Preparando os exemplos…'], ['A preparar o PDF…', 'Preparando o PDF…'], ['A guardar…', 'Salvando…'],
  ['A guardar a página inteira no computador', 'Salvando a página inteira no computador'], ['A guardar a página inteira no telemóvel', 'Salvando a página inteira no celular'],
  ['A abrir o site no telemóvel', 'Abrindo o site no celular'], ['A analisar', 'Analisando'],
  ['Guardar o site outra vez', 'Salvar o site de novo'], ['Guardar o site', 'Salvar o site'], ['Guardar a imagem', 'Salvar a imagem'], ['Guardar imagem', 'Salvar imagem'],
  ['Guardar erro', 'Salvar erro'], ['Guardar as', 'Salvar as'], ['Guardar', 'Salvar'],
  ['Não foi possível guardar', 'Não foi possível salvar'], ['fica guardado sozinho', 'é salvo automaticamente'], ['Fica guardado aqui', 'Fica salvo aqui'],
  ['Versão guardada', 'Versão salva'], ['Guardado a', 'Salvo em'], ['Definições guardadas', 'Configurações salvas'], ['Erro guardado', 'Erro salvo'],
  ['Foto guardada', 'Foto salva'], ['Logótipo guardado', 'Logo salvo'], ['Print guardado', 'Print salvo'], ['prints guardados', 'prints salvos'],
  ['Proposta guardada em PDF', 'Proposta salva em PDF'], ['Página inicial guardada', 'Página inicial salva'], ['Guardado', 'Salvo'],
  ['A Pekity guarda', 'A Pekity salva'], ['guarda-se', 'é salva'],
  ['Definições', 'Configurações'], ['Logótipo', 'Logo'], ['logótipo', 'logo'], ['Telemóvel', 'Celular'], ['telemóvel', 'celular'],
  ['ficheiro', 'arquivo'], ['Ficheiro', 'Arquivo'], ['A contactar', 'A contatar'], ['contactar', 'contatar'], ['contactos', 'contatos'], ['Contactos', 'Contatos'], ['contacto', 'contato'], ['Contacto', 'Contato'],
  ['Registada', 'Registrada'], ['registo', 'registro'], ['Registo', 'Registro'], ['Transferências', 'Downloads'], ['do ecrã', 'da tela'], ['no ecrã', 'na tela'], ['ao ecrã', 'à tela'], ['um ecrã', 'uma tela'], ['o ecrã', 'a tela'], ['pelo ecrã', 'pela tela'], ['ecrã', 'tela'],
  ['equipa', 'equipe'], ['utilizador', 'usuário'], ['facto', 'fato'], ['acção', 'ação'], ['Acção', 'Ação'], ['actual', 'atual'],
  ['rato', 'mouse'], ['Junte-o aqui', 'Adicione aqui'], ['junte-o aqui', 'adicione aqui'], ['Juntar prints', 'Adicionar prints'], ['Juntar o seu nome', 'Adicionar seu nome'],
  ['Juntar etapa', 'Adicionar etapa'], ['Juntar valor', 'Adicionar valor'], ['Juntar aos erros', 'Adicionar aos erros'], ['Junte os negócios', 'Reúna os negócios'],
  ['para juntar o primeiro', 'para adicionar o primeiro'], ['Junta já o primeiro', 'Adicione já o primeiro'],
  ['Saltar para o conteúdo', 'Pular para o conteúdo'], ['Um retrato ao alto fica melhor', 'Um retrato na vertical fica melhor'],
  ['à volta da foto', 'em volta da foto'], ['fica a negrito', 'fica em negrito'], ['O resto preenche-se em cada negócio', 'O resto você preenche em cada negócio'],
  ['Ecrã inteiro', 'Tela cheia'], ['Descarregar PDF', 'Baixar PDF'], ['descarregar', 'baixar'], ['Descarregar', 'Baixar'],
  ['a ligação não é segura', 'a conexão não é segura'], ['sem ligação para chamada', 'sem link para ligar'], ['Ligações', 'Links'], ['ligações', 'links'], ['ligação', 'link'],
  ['Erros a referir', 'Erros a mencionar'], ['preciso de saber', 'preciso saber'], ['assinalar um sítio', 'marcar um ponto'], ['para aqui', 'para cá'],
  ['Os negócios que vê são', 'Os negócios que você vê são'], ['custa a ler', 'é difícil de ler'], ['Desporto', 'Esportes'], ['Automóvel', 'Automotivo'],
  ['Juntar', 'Adicionar'], ['juntar', 'adicionar'], ['Escreva como se apresenta numa frase', 'Escreva como você se apresenta em uma frase'],
  ['o que diferencia o seu trabalho', 'o que diferencia seu trabalho'], ['O seu primeiro cliente', 'Seu primeiro cliente'], ['que podia mostrar-se melhor', 'que poderia se mostrar melhor'], ['à espera de si', 'esperando por você'],
  ['Cada negócio que guarda', 'Cada negócio que você salva'], ['à espera do seu trabalho', 'esperando pelo seu trabalho'],
  ['Prospeções', 'Prospecções'], ['prospeções', 'prospecções'], ['Prospeção', 'Prospecção'], ['prospeção', 'prospecção'],
  ['Pode mudar', 'Você pode mudar'], ['Antes de começar, três passos rápidos para a proposta sair com o seu nome', 'Antes de começar, três passos rápidos para a proposta sair com seu nome'],
  ['Fazer depois', 'Fazer depois'], ['Apagam-se com um clique', 'Dá para apagar com um clique'], ['Tudo pronto', 'Tudo pronto'],
].sort((a, b) => b[0].length - a[0].length);
const ESCAPA = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PADRAO = new RegExp(`(?<![\\p{L}])(?:${TROCAS.map(([a]) => ESCAPA(a)).join('|')})(?![\\p{L}])`, 'gu');
const MAPA = new Map(TROCAS);

/** O texto como se escreve no Brasil, ou igual quando se trabalha em Portugal. */
export const t = (texto) => (brasil && texto ? String(texto).replace(PADRAO, (m) => MAPA.get(m) ?? m) : texto);

// Onde nunca se mexe: o que a pessoa escreve e as páginas da proposta (que têm a sua própria língua).
const INTOCAVEL = 'input, textarea, select, [contenteditable], .pp, .dado, script, style';
const ATRIBUTOS = ['placeholder', 'aria-label', 'title', 'alt'];
/** Passa a interface já desenhada para português do Brasil. */
export function traduzir(raiz) {
  if (!brasil || !raiz) return;
  const andar = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement?.closest(INTOCAVEL) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  for (let n = andar.nextNode(); n; n = andar.nextNode()) { const v = t(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
  for (const e of raiz.querySelectorAll(ATRIBUTOS.map((a) => `[${a}]`).join(','))) {
    if (e.closest('.pp, .dado')) continue;
    for (const a of ATRIBUTOS) { const v = e.getAttribute(a); if (v) { const w = t(v); if (w !== v) e.setAttribute(a, w); } }
  }
}
