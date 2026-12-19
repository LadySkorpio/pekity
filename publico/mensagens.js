// Texto sugerido para cada momento. Parte sempre dos erros que a pessoa anotou.
// Só diz o que é verdade: oferece uma imagem, não afirma que já a fez.

const NUMEROS = ['', 'uma coisa', 'duas coisas', 'três coisas', 'quatro coisas', 'cinco coisas', 'seis coisas'];
const limpa = (t) => t.trim().replace(/[.;,\s]+$/, '');
// Minúscula inicial, a não ser em siglas e nomes como "Google Maps".
const minuscula = (t) => (/^[A-ZÀ-Ý](\s|[a-zà-ÿ]+\s(?![A-ZÀ-Ý]))/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

import { oficioDe } from './oficios.js';

// Onde a pessoa viu o que escreveu: no site, numa rede social, ou em vários sítios.
const ONDE = { site: 'site', instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn', google: 'perfil no Google' };
export function lugarDe(negocio, erros = []) {
  const deste = (e) => (e.print ? 'site' : e.origem || (negocio.url ? 'site' : negocio.rede || ''));
  const origens = new Set(erros.length ? erros.map(deste) : [negocio.url ? 'site' : negocio.rede || '']);
  const [so] = origens;
  if (origens.size === 1 && ONDE[so]) return { o: `o vosso ${ONDE[so]}`, no: `no vosso ${ONDE[so]}`, site: so === 'site' };
  return { o: 'a vossa presença online', no: 'na vossa presença online', site: false };
}

export function sugerir({ negocio, erros = [], canal, assinatura, profissao = '', oficio: area = '' }) {
  const of = oficioDe(area);
  const { etapa, enviadas, nome } = negocio;
  const curto = canal === 'instagram';
  const eu = (assinatura || '').trim();
  const fim = eu && !curto ? `\n\n${eu}` : '';
  const oficio = profissao.trim().replace(/[.\s]+$/, '');
  const apresenta = eu ? `Sou ${eu}${oficio ? `, ${oficio}` : ''}.` : oficio ? `Sou ${oficio}.` : '';
  const notas = erros.map((e) => limpa(e.nota || '')).filter(Boolean);
  const quantas = NUMEROS[notas.length] || `${notas.length} coisas`;
  const semSite = !negocio.url;
  const lugar = lugarDe(negocio, erros);

  const geral = 'Para começar, preciso de meia hora para conversarmos sobre o que querem e de tudo o que já tiverem: logótipo, fotografias, acessos.';
  if (etapa >= 5 && (of.comecar || !lugar.site)) {
    return { assunto: 'Próximos passos', corpo: `${curto ? 'Olá!' : 'Bom dia,'}\n\nAgradeço a confiança. ${of.comecar || geral}\n\nQue dia vos dá mais jeito?${fim}` };
  }
  if (etapa >= 5) {
    return { assunto: 'Próximos passos do novo site', corpo: `${curto ? 'Olá!' : 'Bom dia,'}\n\nAgradeço a confiança. Para começar, preciso do logótipo, das fotografias que tiverem e de meia hora para conversarmos sobre o novo site.\n\nQue dia vos dá mais jeito?${fim}` };
  }
  if (etapa === 4) {
    return { assunto: lugar.site ? 'A proposta para o vosso site' : 'A proposta que enviei', corpo: `${curto ? 'Olá!' : 'Bom dia,'}\n\nConseguiram ver a proposta que enviei? Se alguma parte não estiver clara, explico por telefone em dez minutos.${fim}` };
  }
  if (etapa === 3) {
    const pergunta = of.pergunta || (lugar.site ? 'o que gostavam que as pessoas fizessem no site e para quando precisam dele' : `o que gostavam de conseguir com ${lugar.o} e para quando querem começar`);
    return { assunto: `Re: Reparei numa coisa ${lugar.no}`, corpo: `${curto ? 'Olá!' : 'Bom dia,'}\n\nAgradeço a resposta.\n\nPara vos enviar uma proposta certa, preciso de saber duas coisas: ${pergunta}.${fim}` };
  }
  if (enviadas === 0 && semSite && !erros.length && !negocio.rede && of.semNada) {
    const x = of.semNada(nome);
    return { assunto: x.assunto, corpo: curto ? `Olá! ${apresenta} ${x.achado} ${x.oferta} Sem compromisso.` : `Bom dia,\n\n${apresenta} ${x.achado}\n\n${x.oferta} Sem compromisso.${fim}` };
  }
  if (enviadas === 0 && semSite && !erros.length && !negocio.rede) {
    return { assunto: `Um site para ${nome}`, corpo: curto
      ? `Olá! ${apresenta} Procurei o vosso site e não encontrei nenhum. Posso enviar uma ideia de como podia ser a página inicial? Sem compromisso.`
      : `Bom dia,\n\n${apresenta} Procurei o site de ${nome} e não encontrei nenhum.\n\nPosso enviar uma ideia de como podia ser a página inicial? É uma imagem só, sem compromisso.${fim}` };
  }
  const reparo = !notas.length
    ? `Estive a ver ${lugar.o} e reparei numa coisa: [escreva aqui o que viu].`
    : notas.length === 1
      ? `Estive a ver ${lugar.o} e reparei numa coisa: ${minuscula(notas[0])}.`
      : `Estive a ver ${lugar.o} e reparei em ${quantas}:\n\n${notas.map((t) => `- ${t}`).join('\n')}`;
  const assunto = notas.length > 1 ? `Reparei em ${quantas} ${lugar.no}` : `Reparei numa coisa ${lugar.no}`;
  if (enviadas === 0) {
    return { assunto, corpo: curto
      ? `Olá! ${apresenta} ${reparo}${notas.length > 1 ? '\n\n' : ' '}Posso enviar ${of.oferta}?`
      : `Bom dia,\n\n${apresenta} ${reparo}\n\nPosso enviar ${of.oferta}? É só para verem, sem compromisso.${fim}` };
  }
  if (enviadas === 1) {
    const lembra = notas.length ? ` O que mais me chamou a atenção: ${minuscula(notas[0])}.` : '';
    return { assunto: `Re: ${assunto}`, corpo: curto
      ? `Olá de novo! Escrevi há uns dias sobre ${lugar.o}.${lembra} Querem que envie ${of.oferta}?`
      : `Bom dia,\n\nEscrevi há uns dias sobre ${lugar.o}.${lembra}\n\nSe for útil, envio ${of.aOferta}. Basta responder “sim”.${fim}` };
  }
  return { assunto: `Re: ${assunto}`, corpo: `${curto ? 'Olá!' : 'Bom dia,'}\n\n${lugar.site && of.comeca === 'site' ? 'Esta é a última mensagem sobre o site, para não incomodar. Se um dia quiserem melhorá-lo, guardem este contacto.' : 'Esta é a última mensagem, para não incomodar. Se um dia precisarem, guardem este contacto.'}\n\nBom trabalho!${fim}` };
}
