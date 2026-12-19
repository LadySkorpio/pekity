// Faz o zip da Pekity para Windows (64 bits), a partir de um Mac ou de qualquer outro sistema.
// Correr: node app-windows/empacotar.mjs [caminho do node.exe oficial para Windows x64]
//
// O Pekity.exe é o node.exe oficial com três mudanças:
//  1. leva o lancador.cjs embutido (Single Executable Application do Node);
//  2. tem o ícone e o nome da Pekity;
//  3. abre sem janela de consola.
// Ao lado vai a pasta app/ (servidor, interface, Playwright). As análises e a janela usam o Edge ou o Chrome do computador.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import * as ResEdit from 'resedit';

const AQUI = path.dirname(fileURLToPath(import.meta.url)); const RAIZ = path.join(AQUI, '..');
const versao = JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8')).version;
// Por omissão, o node.exe da mesma versão do Node local, guardado em ~/Library/Caches/pekity-windows/.
const GUARDADO = path.join(os.homedir(), 'Library', 'Caches', 'pekity-windows', `node-${process.version}-win-x64`, 'node.exe');
const NODE_EXE = process.argv[2] || process.env.PEKITY_NODE_WIN || GUARDADO;
if (!NODE_EXE || !fs.existsSync(NODE_EXE)) { console.error('Indique o node.exe para Windows: node app-windows/empacotar.mjs <node.exe>'); process.exit(1); }

const exe = ResEdit.NtExecutable.from(fs.readFileSync(NODE_EXE), { ignoreCert: true }); // tira a assinatura da OpenJS, que deixaria de valer
const res = ResEdit.NtExecutableResource.from(exe);
const [info] = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
const vNode = info.getStringValues(info.getAllLanguagesForStringValues()[0]).ProductVersion;
// O pacote embutido só funciona no Node com a mesma versão de quem o preparou.
if (vNode?.replace(/^v/, '') !== process.versions.node) { console.error(`O node.exe é ${vNode}; corra este script com o Node ${vNode}.`); process.exit(1); }

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pekity-win-')); const PASTA = path.join(TMP, 'Pekity'); const APP = path.join(PASTA, 'app');
fs.mkdirSync(path.join(APP, 'node_modules'), { recursive: true });
for (const f of ['servidor', 'publico', 'exemplos', 'package.json', 'LICENSE']) fs.cpSync(path.join(RAIZ, f), path.join(APP, f), { recursive: true });
fs.rmSync(path.join(APP, 'servidor', 'demo.js'));
for (const m of ['playwright', 'playwright-core']) fs.cpSync(path.join(RAIZ, 'node_modules', m), path.join(APP, 'node_modules', m), { recursive: true });
for (const f of fs.readdirSync(PASTA, { recursive: true })) if (path.basename(f) === '.DS_Store') fs.rmSync(path.join(PASTA, f));

// 1. o lançador embutido
const config = path.join(TMP, 'sea.json'); const blob = path.join(TMP, 'sea.blob');
fs.writeFileSync(config, JSON.stringify({ main: path.join(AQUI, 'lancador.cjs'), output: blob, disableExperimentalSEAWarning: true, useCodeCache: false, useSnapshot: false }));
execFileSync(process.execPath, ['--experimental-sea-config', config], { stdio: 'ignore' });
res.entries.push({ type: 10 /* RT_RCDATA */, id: 'NODE_SEA_BLOB', lang: 1033, codepage: 0, bin: new Uint8Array(fs.readFileSync(blob)).buffer });

// 2. ícone e nome
const ico = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(AQUI, 'pekity.ico')));
const [grupo] = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, grupo.id, grupo.lang, ico.icons.map((i) => i.data));
const [maj, min, pat] = versao.split('.').map(Number);
for (const l of info.getAllLanguagesForStringValues()) {
  for (const k of Object.keys(info.getStringValues(l))) info.removeStringValue(l, k);
  info.setStringValues(l, { CompanyName: 'Pekity', FileDescription: 'Pekity', ProductName: 'Pekity', InternalName: 'Pekity', OriginalFilename: 'Pekity.exe',
    LegalCopyright: 'Licença MIT', Comments: 'Prospeção de clientes para profissionais criativos. Feita com Node.js.' });
  info.setFileVersion(maj, min, pat, 0, l.lang); info.setProductVersion(maj, min, pat, 0, l.lang);
}
info.outputToResourceEntries(res.entries);
res.outputResource(exe);
const saida = Buffer.from(exe.generate());

// O Node só corre o lançador embutido com este interruptor ligado.
const FUSIVEL = Buffer.from('NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2:0');
const f = saida.indexOf(FUSIVEL); if (f < 0 || saida.indexOf(FUSIVEL, f + 1) >= 0) throw new Error('Não encontrei o interruptor do Node.');
saida[f + FUSIVEL.length - 1] = '1'.charCodeAt(0);

// 3. sem consola: subsistema "Windows" (2) em vez de "consola" (3)
const pe = saida.readUInt32LE(0x3c); if (saida.toString('latin1', pe, pe + 4) !== 'PE\0\0') throw new Error('O node.exe não parece um executável do Windows.');
saida.writeUInt16LE(2, pe + 0x5c);
fs.writeFileSync(path.join(PASTA, 'Pekity.exe'), saida);

fs.writeFileSync(path.join(PASTA, 'LEIA-ME.txt'), `Pekity ${versao} para Windows

Para abrir: dois cliques em Pekity.exe.

Na primeira vez, o Windows pode mostrar "O Windows protegeu o PC".
Clique em "Mais informações" e depois em "Executar mesmo assim".
A Pekity é gratuita e não está registada na Microsoft; por isso aparece este aviso.

Depois da primeira abertura, a Pekity aparece no menu Iniciar.
Pode guardar esta pasta onde quiser (por exemplo, em Documentos), mas não separe o Pekity.exe da pasta app.

Os seus dados ficam em %LOCALAPPDATA%\\Pekity e nunca saem do computador.
Mais informação: https://github.com/LadySkorpio/pekity
`.replace(/\n/g, '\r\n'));

const ZIP = path.join(RAIZ, 'lancamentos', `pekity-${versao}-windows-x64.zip`);
fs.mkdirSync(path.dirname(ZIP), { recursive: true }); fs.rmSync(ZIP, { force: true });
execFileSync('zip', ['-qrX', ZIP, 'Pekity'], { cwd: TMP });
fs.rmSync(TMP, { recursive: true });
console.log(`Pronta: ${ZIP} (${(fs.statSync(ZIP).size / 1048576).toFixed(0)} MB)`);
