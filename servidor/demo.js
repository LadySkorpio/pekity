// Pekity de demonstração, para prints e apresentações: só negócios inventados, noutra pasta (dados-demo)
// e noutra porta (4180). Cada arranque recria tudo com datas de hoje. Os dados verdadeiros não são tocados.
import { rmSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { TERMOS_BASE } from '../publico/proposta.js';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const PASTA = join(RAIZ, 'dados-demo'); const PORTA = process.env.PORT || '4180';
const env = { ...process.env, PEKITY_DADOS: PASTA, PORT: PORTA };
const node = (f, opcoes = {}) => [process.execPath, ['--no-warnings', join(RAIZ, 'servidor', f)], { cwd: RAIZ, env, ...opcoes }];

console.log('A preparar a demonstração (cerca de um minuto)…');
rmSync(PASTA, { recursive: true, force: true });
const r = spawnSync(...node('exemplos.js', { stdio: 'inherit' })); if (r.status) process.exit(r.status);

// Nos prints não aparecem avisos de "exemplo": a demonstração inteira é inventada.
const db = new DatabaseSync(join(PASTA, 'pekity.db'));
// Só quatro entraram esta semana, para a meta semanal ficar a meio.
db.exec("UPDATE negocios SET exemplo=0; UPDATE negocios SET criado=strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-20 days') WHERE nome NOT IN ('Oficina Bento', 'Ginásio Norte', 'Mercearia Lobo', 'Padaria Trigal')");
// Uma designer inventada, com o perfil da proposta já preenchido.
const PERFIL = { nome: 'Marta Ribeiro', profissao: 'designer de sites', oficio: 'sites', configurado: true, cor: '#3f5fe0', termos: TERMOS_BASE, site: 'martaribeiro.example', email: 'ola@martaribeiro.example',
  bio: 'Desenho sites para pequenos negócios: cafés, clínicas, oficinas, lojas de bairro.\n\nTrabalho de perto com quem decide, do primeiro rascunho ao site publicado, e **explico cada escolha** em linguagem simples.' };
const q = db.prepare('INSERT INTO definicoes (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor');
for (const [k, v] of Object.entries(PERFIL)) q.run(k, JSON.stringify(v));
db.close();

console.log(`Demonstração em http://localhost:${PORTA} (feche esta janela para a desligar)`);
spawn(...node('index.js', { stdio: 'inherit' })).on('exit', (c) => process.exit(c ?? 0));
