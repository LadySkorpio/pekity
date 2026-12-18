// Texto sugerido para cada momento. Parte sempre dos erros que a designer anotou.
// Só diz o que é verdade: oferece uma imagem, não afirma que já a fez.

const NUMEROS = ['', 'uma coisa', 'duas coisas', 'três coisas', 'quatro coisas', 'cinco coisas', 'seis coisas'];
const limpa = (t) => t.trim().replace(/[.;,\s]+$/, '');
// Minúscula inicial, a não ser em siglas e nomes como "Google Maps".
const minuscula = (t) => (/^[A-ZÀ-Ý](\s|[a-zà-ÿ]+\s(?![A-ZÀ-Ý]))/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

export function sugerir({ negocio, erros = [], canal, assinatura, profissao = '' }) {
  const { etapa, enviadas, nome } = negocio;
  const curto = canal === 'instagram';
  const eu = (assinatura || '').trim();
  const fim = eu && !curto ? `\n\n${eu}` : '';
  const oficio = profissao.trim().replace(/[.\s]+$/, '');
  const apresenta = eu ? `Sou ${eu}${oficio ? `, ${oficio}` : ''}.` : oficio ? `Sou ${oficio}.` : '';
  const notas = erros.map((e) => limpa(e.nota || '')).filter(Boolean);
  const quantas = NUMEROS[notas.length] || `${notas.length} coisas`;
  const semSite = !negocio.url;

  if (etapa >= 5) {
    return { assunto: 'Próximos passos do novo site', corpo: `${curto ? 'Olá!' : 'Bom dia,'}\n\nAgradeço a confiança. Para começar, preciso do logótipo, das fotografias que tiverem e de meia hora para conversarmos sobre o novo site.\n\nQue dia vos dá mais jeito?${fim}` };
  }
  if (etapa === 4) {
    return { assunto: 'A proposta para o vosso site', corpo: `${curto ? 'Olá!' : 'Bom dia,'}\n\nConseguiram ver a proposta que enviei? Se alguma parte não estiver clara, explico por telefone em dez minutos.${fim}` };
  }
  if (etapa === 3) {
    return { assunto: 'Re: Reparei numa coisa no vosso site', corpo: `${curto ? 'Olá!' : 'Bom dia,'}\n\nAgradeço a resposta.\n\nPara vos enviar uma proposta certa, preciso de saber duas coisas: o que gostavam que as pessoas fizessem no site e para quando precisam dele.${fim}` };
  }
  if (enviadas === 0 && semSite) {
    return { assunto: `Um site para ${nome}`, corpo: curto
      ? `Olá! ${apresenta} Procurei o vosso site e não encontrei nenhum. Posso enviar uma ideia de como podia ser a página inicial? Sem compromisso.`
      : `Bom dia,\n\n${apresenta} Procurei o site de ${nome} e não encontrei nenhum.\n\nPosso enviar uma ideia de como podia ser a página inicial? É uma imagem só, sem compromisso.${fim}` };
  }
  const reparo = !notas.length
    ? 'Estive a ver o vosso site e reparei numa coisa: [escreva aqui o que viu].'
    : notas.length === 1
      ? `Estive a ver o vosso site e reparei numa coisa: ${minuscula(notas[0])}.`
      : `Estive a ver o vosso site e reparei em ${quantas}:\n\n${notas.map((t) => `- ${t}`).join('\n')}`;
  const assunto = notas.length > 1 ? `Reparei em ${quantas} no vosso site` : 'Reparei numa coisa no vosso site';
  if (enviadas === 0) {
    return { assunto, corpo: curto
      ? `Olá! ${apresenta} ${reparo}${notas.length > 1 ? '\n\n' : ' '}Posso enviar uma imagem de como podia ficar?`
      : `Bom dia,\n\n${apresenta} ${reparo}\n\nPosso enviar uma imagem de como podia ficar? É só para verem, sem compromisso.${fim}` };
  }
  if (enviadas === 1) {
    const lembra = notas.length ? ` O que mais me chamou a atenção: ${minuscula(notas[0])}.` : '';
    return { assunto: `Re: ${assunto}`, corpo: curto
      ? `Olá de novo! Escrevi há uns dias sobre o vosso site.${lembra} Querem que envie uma imagem de como podia ficar?`
      : `Bom dia,\n\nEscrevi há uns dias sobre o vosso site.${lembra}\n\nSe for útil, envio a imagem de como podia ficar. Basta responder “sim”.${fim}` };
  }
  return { assunto: `Re: ${assunto}`, corpo: `${curto ? 'Olá!' : 'Bom dia,'}\n\nEsta é a última mensagem sobre o site, para não incomodar. Se um dia quiserem melhorá-lo, guardem este contacto.\n\nBom trabalho!${fim}` };
}
