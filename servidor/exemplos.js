// Cria os negócios de exemplo, passando os sites fictícios pela análise verdadeira.
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import * as d from './dados.js';
import { analisar, fechar } from './analise.js';
import { maisDiasUteis, iso } from './datas.js';
import { SITES } from '../exemplos/sites.js';

const LISTA = [
  { site: 'dois-moinhos', area: 'restauracao', dominio: 'doismoinhos.example', local: 'Guimarães', etapa: 2, enviadas: 1, quando: -2 },
  { site: 'aurora', area: 'dentista', dominio: 'clinicaaurora.example', local: 'Porto', etapa: 2, enviadas: 1, quando: -1, canal: 'instagram' },
  { site: 'bento', area: 'automovel', dominio: 'oficinabento.example', local: 'Coimbra', etapa: 1, quando: 0 },
  { site: 'madressilva', area: 'jardim', dominio: 'madressilva.example', local: 'Lisboa', etapa: 3, enviadas: 1, quando: 0, accao: 'Responder à pergunta sobre prazos', notas: 'A dona chama-se Teresa. Quer vender ramos no site, mas não quer gerir stock todos os dias.' },
  { site: 'eira', area: 'alojamento', dominio: 'casadaeira.example', local: 'Ponte de Lima', etapa: 4, enviadas: 3, quando: 0 },
  { site: 'trigal', area: 'cafe', dominio: 'padariatrigal.example', local: 'Leiria', etapa: 2, enviadas: 2, quando: 2 },
  { site: 'ginasio', area: 'desporto', dominio: 'ginasionorte.example', nome: 'Ginásio Norte', local: 'Braga', etapa: 1, quando: 3 },
  { site: 'otica', area: 'saude', dominio: 'oticaboavista.example', local: 'Porto', etapa: 3, enviadas: 2, quando: 4, accao: 'Marcar uma conversa', https: false },
  { nome: 'Atelier Sena, arquitetura', area: 'arquitetura', local: 'Évora', etapa: 5, enviadas: 4, quando: null },
  { nome: 'Mercearia Lobo', area: 'loja', local: 'Viseu', etapa: 1, quando: 5, notas: 'Não tem site, só uma página no Facebook.' },
  { nome: 'Barbearia Central', area: 'beleza', local: 'Aveiro', etapa: 2, enviadas: 3, quando: null, arquivado: true },
];

// Só numa base vazia. Quem chama decide o que fazer com cada nome criado.
export async function criarExemplos(aviso) {
  if (d.listar().length) return false;
  const s = createServer((q, r) => { const h = SITES[q.url.slice(1)]; r.writeHead(h ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' }); r.end(h || ''); });
  await new Promise((f) => s.listen(0, '127.0.0.1', f));
  const dia = (n, h) => { const t = new Date(`${maisDiasUteis(n)}T00:00:00`); t.setHours(h, (h * 17) % 60); return t.toISOString(); };

  for (const e of LISTA) {
    const n = d.criar({ nome: e.nome || e.dominio, exemplo: true, area: e.area, local: e.local, etapa: e.etapa, enviadas: e.enviadas || 0 });
    const m = { proxima_accao: e.accao || d.ACCOES[e.etapa], notas: e.notas || '', canal: e.canal || 'email', arquivado: Boolean(e.arquivado),
      proxima_data: e.quando === null ? null : e.quando === 0 ? iso() : maisDiasUteis(e.quando) };
    const base = (e.quando ?? 0) - 4 * (e.enviadas || 1) - 1;
    if (e.site) {
      const a = await analisar(`http://127.0.0.1:${s.address().port}/${e.site}`, { pasta: d.CAPTURAS, prefixo: `${n.id}-exemplo`, permitirLocal: true, tratarComo: { https: e.https ?? true } });
      const { home, ...medicao } = a; const print = d.guardarPrint(n.id, home, dia(base, 9));
      // Quem já recebeu uma mensagem tem um erro anotado; os outros esperam pelo olhar da designer.
      const p1 = a.problemas[0];
      if (e.etapa > 1 && p1) d.criarErro(n.id, { nota: p1.frase[0].toUpperCase() + p1.frase.slice(1), medida: p1.id, ...(p1.sitio ? { print, ecra: 'telemovel', ...p1.sitio } : {}) });
      Object.assign(m, { url: `${e.https === false ? 'http' : 'https'}://${e.dominio}/`, dominio: e.dominio, nome: e.nome || a.encontrado.nome.replace(/, florista$/, ''), analise: { ...medicao, urlFinal: '' }, analise_estado: 'pronta', email: a.encontrado.email, instagram: a.encontrado.instagram, telefone: a.encontrado.telefone });
      d.registar(n.id, 'analise', 'Página inicial guardada', '', dia(base, 9));
    }
    for (let i = 0; i < (e.enviadas || 0); i += 1) d.registar(n.id, 'enviada', e.canal === 'instagram' ? 'Mensagem enviada no Instagram' : 'E-mail enviado', '', dia(base + 1 + i * 4, 10 + i));
    if (e.etapa >= 3) d.registar(n.id, 'etapa', 'Passou para Respondeu', '', dia(-2, 15));
    if (e.etapa >= 4) d.registar(n.id, 'etapa', 'Passou para Proposta', '', dia(-2, 17));
    if (e.etapa === 5) d.registar(n.id, 'etapa', 'Passou para Fechado', '', dia(-1, 12));
    if (e.arquivado) d.registar(n.id, 'arquivo', 'Arquivado', '', dia(-1, 12));
    d.gravar(n.id, m); aviso?.(d.obter(n.id).nome);
  }
  s.close();
  return true;
}

// Pela linha de comandos: npm run exemplos
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Sem await no topo do módulo: a app de Windows carrega o servidor com require().
  criarExemplos((nome) => console.log('+', nome)).then(async (feito) => {
    if (!feito) console.log('Já existem negócios: os exemplos só entram numa base vazia.');
    await fechar(); d.fecharDados();
  });
}
