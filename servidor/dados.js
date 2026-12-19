import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, rmSync, readdirSync, existsSync, renameSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { iso, maisDiasUteis } from './datas.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
// A app de Mac guarda os dados em ~/Library/Application Support/Pekity; a partir do código, ficam em dados/.
export const PASTA = process.env.PEKITY_DADOS || process.env.ANGARIA_DADOS || join(RAIZ, 'dados');
export const CAPTURAS = join(PASTA, 'capturas');
mkdirSync(CAPTURAS, { recursive: true });
// A foto e o logótipo de quem usa a Pekity, para a proposta.
export const PERFIL = join(PASTA, 'perfil');
mkdirSync(PERFIL, { recursive: true });

// Antes chamava-se angaria.db. Muda de nome uma vez, com a base fechada.
if (!existsSync(join(PASTA, 'pekity.db')) && existsSync(join(PASTA, 'angaria.db'))) for (const f of ['', '-wal', '-shm']) if (existsSync(join(PASTA, `angaria.db${f}`))) renameSync(join(PASTA, `angaria.db${f}`), join(PASTA, `pekity.db${f}`));
const db = new DatabaseSync(join(PASTA, 'pekity.db'));
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS negocios (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL, url TEXT NOT NULL DEFAULT '', dominio TEXT NOT NULL DEFAULT '',
  local TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', instagram TEXT NOT NULL DEFAULT '', telefone TEXT NOT NULL DEFAULT '',
  etapa INTEGER NOT NULL DEFAULT 1 CHECK (etapa BETWEEN 1 AND 5), arquivado INTEGER NOT NULL DEFAULT 0,
  simbolo INTEGER NOT NULL DEFAULT 0, area TEXT NOT NULL DEFAULT '', proxima_data TEXT, proxima_accao TEXT NOT NULL DEFAULT '',
  canal TEXT NOT NULL DEFAULT 'email', problema TEXT, notas TEXT NOT NULL DEFAULT '', enviadas INTEGER NOT NULL DEFAULT 0,
  rascunhos TEXT NOT NULL DEFAULT '{}', proposta TEXT, exemplo INTEGER NOT NULL DEFAULT 0,
  analise TEXT, analise_estado TEXT NOT NULL DEFAULT 'nenhuma', analise_texto TEXT NOT NULL DEFAULT '',
  criado TEXT NOT NULL, mudou TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS eventos (
  id INTEGER PRIMARY KEY, negocio INTEGER NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL, texto TEXT NOT NULL, corpo TEXT NOT NULL DEFAULT '', quando TEXT NOT NULL
);
-- Cada vez que a página inicial é guardada fica uma versão, com data. Nunca se apaga a anterior.
CREATE TABLE IF NOT EXISTS prints (
  id INTEGER PRIMARY KEY, negocio INTEGER NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
  quando TEXT NOT NULL, computador TEXT, telemovel TEXT
);
-- Erros vistos pela designer: um retângulo sobre um print guardado, ou uma imagem sua.
CREATE TABLE IF NOT EXISTS erros (
  id INTEGER PRIMARY KEY, negocio INTEGER NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
  print INTEGER REFERENCES prints(id), ecra TEXT, x REAL, y REAL, w REAL, h REAL,
  ficheiro TEXT, medida TEXT, nota TEXT NOT NULL DEFAULT '', incluir INTEGER NOT NULL DEFAULT 1,
  apagado INTEGER NOT NULL DEFAULT 0, quando TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS definicoes (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);
`);
// Bases criadas antes de haver áreas e propostas.
const colunas = db.prepare('PRAGMA table_info(negocios)').all().map((c) => c.name);
if (!colunas.includes('area')) db.exec(`ALTER TABLE negocios ADD COLUMN area TEXT NOT NULL DEFAULT ''`);
if (!colunas.includes('proposta')) db.exec('ALTER TABLE negocios ADD COLUMN proposta TEXT');
// Negócios vindos de uma rede social: qual rede e o endereço do perfil.
if (!colunas.includes('rede')) db.exec(`ALTER TABLE negocios ADD COLUMN rede TEXT NOT NULL DEFAULT ''`);
if (!colunas.includes('perfil')) db.exec(`ALTER TABLE negocios ADD COLUMN perfil TEXT NOT NULL DEFAULT ''`);
// De onde é cada print colado: site, instagram, facebook, tiktok, linkedin, google, outro (vazio: não disse).
if (!db.prepare('PRAGMA table_info(erros)').all().some((c) => c.name === 'origem')) db.exec(`ALTER TABLE erros ADD COLUMN origem TEXT NOT NULL DEFAULT ''`);
// Uma análise interrompida pelo fecho da aplicação não fica a correr para sempre.
db.exec(`UPDATE negocios SET analise_estado='falhou', analise_texto='A análise foi interrompida. Pode repeti-la.' WHERE analise_estado='a-correr'`);

// Os erros apagados ficam recuperáveis até a aplicação fechar.
for (const e of db.prepare('SELECT id, ficheiro FROM erros WHERE apagado=1').all()) {
  if (e.ficheiro) rmSync(join(CAPTURAS, e.ficheiro), { force: true });
  db.prepare('DELETE FROM erros WHERE id=?').run(e.id);
}

const agora = () => new Date().toISOString();
const CAMPOS = new Set(['nome', 'url', 'dominio', 'rede', 'perfil', 'local', 'email', 'instagram', 'telefone', 'etapa', 'arquivado', 'area', 'proxima_data', 'proxima_accao', 'canal', 'problema', 'notas', 'enviadas', 'rascunhos', 'proposta', 'exemplo', 'analise', 'analise_estado', 'analise_texto']);
const abrir = (l) => l && { ...l, arquivado: Boolean(l.arquivado), exemplo: Boolean(l.exemplo), rascunhos: JSON.parse(l.rascunhos), proposta: l.proposta ? JSON.parse(l.proposta) : null, analise: l.analise ? JSON.parse(l.analise) : null };

// Para o quadro: os clientes mais recentes ficam no topo de Fechado.
const LER = `SELECT *, (SELECT max(quando) FROM eventos WHERE negocio=negocios.id AND tipo='etapa' AND texto='Passou para Fechado') AS fechado_em FROM negocios`;
export const listar = () => db.prepare(LER + ' ORDER BY proxima_data IS NULL, proxima_data, id').all().map(abrir);
export const obter = (id) => abrir(db.prepare(`${LER} WHERE id=?`).get(id));
export const eventosDe = (id) => db.prepare('SELECT id, tipo, texto, corpo, quando FROM eventos WHERE negocio=? ORDER BY quando DESC, id DESC').all(id);
export const porPerfil = (p) => abrir(db.prepare(`SELECT * FROM negocios WHERE lower(perfil)=lower(?) AND perfil<>''`).get(p));
export const porDominio = (d) => abrir(db.prepare(`SELECT * FROM negocios WHERE dominio=? AND dominio<>''`).get(d));

export function criar(dados) {
  const t = agora();
  const { lastInsertRowid } = db.prepare('INSERT INTO negocios (nome, proxima_data, proxima_accao, criado, mudou) VALUES (?,?,?,?,?)')
    .run(dados.nome, iso(), ACCOES[1], t, t);
  const id = Number(lastInsertRowid);
  gravar(id, dados);
  return obter(id);
}

export function gravar(id, dados) {
  const pares = Object.entries(dados).filter(([k]) => CAMPOS.has(k));
  if (!pares.length) return obter(id);
  const valores = pares.map(([, v]) => (typeof v === 'boolean' ? Number(v) : v && typeof v === 'object' ? JSON.stringify(v) : v));
  db.prepare(`UPDATE negocios SET ${pares.map(([k]) => `${k}=?`).join(', ')}, mudou=? WHERE id=?`).run(...valores, agora(), id);
  return obter(id);
}

export function registar(id, tipo, texto, corpo = '', quando = agora()) {
  return Number(db.prepare('INSERT INTO eventos (negocio, tipo, texto, corpo, quando) VALUES (?,?,?,?,?)').run(id, tipo, texto, corpo, quando).lastInsertRowid);
}
export const apagarEvento = (id, negocio) => db.prepare('DELETE FROM eventos WHERE id=? AND negocio=?').run(id, negocio);

// ---- Prints e erros
export function guardarPrint(negocio, home, quando = agora()) {
  return Number(db.prepare('INSERT INTO prints (negocio, quando, computador, telemovel) VALUES (?,?,?,?)')
    .run(negocio, quando, home.computador ? JSON.stringify(home.computador) : null, home.telemovel ? JSON.stringify(home.telemovel) : null).lastInsertRowid);
}
export const printsDe = (id) => db.prepare('SELECT id, quando, computador, telemovel FROM prints WHERE negocio=? ORDER BY quando DESC, id DESC').all(id)
  .map((p) => ({ ...p, computador: JSON.parse(p.computador), telemovel: JSON.parse(p.telemovel) }));
export const errosDe = (id) => db.prepare('SELECT id, print, ecra, x, y, w, h, ficheiro, medida, nota, incluir, origem, quando FROM erros WHERE negocio=? AND apagado=0 ORDER BY id').all(id)
  .map((e) => ({ ...e, incluir: Boolean(e.incluir) }));
export function criarErro(negocio, e) {
  // Uma mensagem com muitos reparos lê-se como uma lista de defeitos: só os três primeiros entram sozinhos.
  const incluir = errosDe(negocio).filter((x) => x.incluir).length < 3;
  return Number(db.prepare('INSERT INTO erros (negocio, print, ecra, x, y, w, h, ficheiro, medida, nota, incluir, origem, quando) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(negocio, e.print ?? null, e.ecra ?? null, e.x ?? null, e.y ?? null, e.w ?? null, e.h ?? null, e.ficheiro ?? null, e.medida ?? null, e.nota ?? '', Number(incluir), e.origem ?? '', agora()).lastInsertRowid);
}
export const erroExiste = (id, negocio) => Boolean(db.prepare('SELECT 1 FROM erros WHERE id=? AND negocio=?').get(id, negocio));
export function gravarErro(id, m) {
  for (const k of ['nota', 'incluir', 'apagado', 'origem']) if (k in m) db.prepare(`UPDATE erros SET ${k}=? WHERE id=?`).run(typeof m[k] === 'boolean' ? Number(m[k]) : m[k], id);
}

export function apagarCapturas(id) {
  for (const f of readdirSync(CAPTURAS)) if (f.startsWith(`${id}-`)) rmSync(join(CAPTURAS, f), { force: true });
}
export function apagar(id) {
  db.prepare('DELETE FROM erros WHERE negocio=?').run(id); db.prepare('DELETE FROM negocios WHERE id=?').run(id); apagarCapturas(id); }

export function definicoes() {
  const base = { nome: '', dias: 4, meta: 10, profissao: '', foto: '', logo: '', cor: '#3f5fe0', bio: '', termos: '', site: '', email: '', telefone: '', moeda: '€', lingua: 'pt-PT', oficio: '', configurado: false };
  for (const l of db.prepare('SELECT chave, valor FROM definicoes').all()) base[l.chave] = JSON.parse(l.valor);
  return base;
}
export function definir(chave, valor) {
  db.prepare('INSERT INTO definicoes (chave, valor) VALUES (?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor').run(chave, JSON.stringify(valor));
}

export const ETAPAS = ['', 'A contactar', 'Enviado', 'Respondeu', 'Proposta', 'Fechado'];
export const ACCOES = ['', 'Enviar a primeira mensagem', 'Voltar a escrever', 'Responder', 'Saber se leram a proposta', ''];

/** Mudar a etapa de um negócio arquivado volta a pô-lo no quadro. */
export function mudarEtapa(id, etapa) {
  const n = obter(id);
  if (n.etapa === etapa) return n;
  const { dias } = definicoes();
  const data = etapa === 5 ? null : etapa === 2 || etapa === 4 ? maisDiasUteis(dias) : iso();
  registar(id, 'etapa', `Passou para ${ETAPAS[etapa]}`);
  return gravar(id, { etapa, proxima_data: data, proxima_accao: ACCOES[etapa], rascunhos: {}, arquivado: false });
}

export function marcarEnviada(id, canal, corpo) {
  const n = obter(id); const { dias } = definicoes();
  registar(id, 'enviada', canal === 'instagram' ? 'Mensagem enviada no Instagram' : 'E-mail enviado', corpo);
  const etapa = Math.max(2, n.etapa);
  return gravar(id, {
    etapa, enviadas: n.enviadas + 1, canal, rascunhos: {},
    proxima_data: etapa === 5 ? null : maisDiasUteis(dias), proxima_accao: etapa === 3 ? 'Ver se responderam' : ACCOES[etapa],
  });
}
export const fecharDados = () => db.close();
