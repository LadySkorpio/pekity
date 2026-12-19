// Pekity para Windows. Este guião vai embutido no Pekity.exe (um Node oficial com este ficheiro lá dentro).
// Arranca o servidor no mesmo processo e abre a Pekity numa janela própria do Edge (ou do Chrome),
// sem barra de endereço. Quando a janela fecha, fecha também o servidor e a base de dados.
'use strict';
const fs = require('node:fs'); const path = require('node:path'); const os = require('node:os'); const util = require('node:util');
const http = require('node:http'); const { spawn, spawnSync } = require('node:child_process'); const { createRequire } = require('node:module');

const WIN = process.platform === 'win32';
const RAIZ = process.env.PEKITY_RAIZ || path.dirname(process.execPath);
const LOCAL = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
const DADOS = process.env.PEKITY_DADOS || path.join(LOCAL, 'Pekity');
const PORTA = Number(process.env.PEKITY_PORTA || 4173);
const ENDERECO = `http://127.0.0.1:${PORTA}/`;
const PERFIL = path.join(DADOS, 'janela'); // perfil só da Pekity: não mistura com o Edge do dia a dia
const espera = (ms) => new Promise((f) => setTimeout(f, ms));

// ---------------------------------------------------------------- registo e avisos
// O Pekity.exe não tem consola: tudo o que o servidor escreve vai para pekity.log, na pasta dos dados.
fs.mkdirSync(DADOS, { recursive: true });
const REGISTO = path.join(DADOS, 'pekity.log');
const fd = fs.openSync(REGISTO, 'w');
const escrever = (...a) => { try { fs.writeSync(fd, `${util.format(...a)}\n`); } catch {} };
for (const k of ['log', 'info', 'warn', 'error', 'debug']) console[k] = escrever;

function aviso(texto) {
  escrever('AVISO:', texto);
  if (!WIN) return;
  spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command',
    'Add-Type -AssemblyName PresentationFramework; [void][System.Windows.MessageBox]::Show($env:PEKITY_AVISO, "Pekity", "OK", "Warning")'],
  { env: { ...process.env, PEKITY_AVISO: texto }, windowsHide: true });
}

// ---------------------------------------------------------------- navegador
// A janela e as análises usam o Edge, que vem com o Windows; se não houver, o Chrome.
function navegador() {
  if (process.env.PEKITY_JANELA) return process.env.PEKITY_JANELA;
  const bases = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, LOCAL].filter(Boolean);
  return [...bases.map((b) => path.join(b, 'Microsoft', 'Edge', 'Application', 'msedge.exe')),
    ...bases.map((b) => path.join(b, 'Google', 'Chrome', 'Application', 'chrome.exe'))].find((c) => fs.existsSync(c));
}

function abrirJanela(exe) {
  const extra = process.env.PEKITY_JANELA_EXTRA ? process.env.PEKITY_JANELA_EXTRA.split(' ') : [];
  return spawn(exe, [`--app=${ENDERECO}`, `--user-data-dir=${PERFIL}`, '--no-first-run', '--no-default-browser-check',
    '--disable-background-mode', '--window-size=1440,920', '--disable-features=Translate', ...extra], { stdio: 'ignore' });
}

// Se o Edge passar a janela a um processo que já existia, o nosso termina logo: espera-se pelo outro.
function janelaAindaAberta(exe) {
  if (!WIN) return false;
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command',
    '@(Get-CimInstance Win32_Process -Filter "Name=\'$env:PEKITY_EXE\'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($env:PEKITY_PERFIL) }).Count'],
  { env: { ...process.env, PEKITY_EXE: path.basename(exe), PEKITY_PERFIL: PERFIL }, windowsHide: true, encoding: 'utf8' });
  return Number(r.stdout?.trim()) > 0;
}

// ---------------------------------------------------------------- atalho no menu Iniciar
// Criado na primeira abertura e refeito se a pasta da Pekity mudar de sítio.
function atalho() {
  if (!WIN || !process.env.APPDATA) return;
  const lnk = path.join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Pekity.lnk');
  const marca = path.join(DADOS, 'atalho.txt');
  try { if (fs.existsSync(lnk) && fs.readFileSync(marca, 'utf8') === process.execPath) return; } catch {}
  const ps = '$s = (New-Object -ComObject WScript.Shell).CreateShortcut($env:PEKITY_LNK); $s.TargetPath = $env:PEKITY_EXE;'
    + ' $s.WorkingDirectory = $env:PEKITY_PASTA; $s.IconLocation = "$env:PEKITY_EXE,0"; $s.Description = "Prospeção de clientes para profissionais criativos"; $s.Save()';
  spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', ps],
    { env: { ...process.env, PEKITY_LNK: lnk, PEKITY_EXE: process.execPath, PEKITY_PASTA: RAIZ }, windowsHide: true, stdio: 'ignore' })
    .on('exit', (c) => { if (c === 0) fs.writeFileSync(marca, process.execPath); }).on('error', (e) => escrever('atalho:', e.message));
}

// ---------------------------------------------------------------- servidor
const responde = () => new Promise((ok) => {
  const r = http.get(`${ENDERECO}api/estado`, { timeout: 1500 }, (res) => { res.resume(); ok(res.statusCode === 200); });
  r.on('error', () => ok(false)); r.on('timeout', () => { r.destroy(); ok(false); });
});

let aberta = false; let fechando = false;
function fechar() {
  if (fechando) return; fechando = true;
  setTimeout(() => process.exit(0), 6000).unref();
  // O servidor ouve SIGTERM: fecha o navegador das análises e a base de dados antes de sair.
  if (process.listenerCount('SIGTERM')) process.emit('SIGTERM'); else process.exit(0);
}

process.on('exit', () => {
  if (aberta || fechando) return;
  const fim = fs.readFileSync(REGISTO, 'utf8');
  aviso(/já está aberta/.test(fim)
    ? `Outro programa está a usar a porta ${PORTA}, de que a Pekity precisa. Feche esse programa ou reinicie o computador e abra a Pekity de novo.`
    : `A Pekity não conseguiu abrir.\n\nOs detalhes ficaram em:\n${REGISTO}`);
});
for (const ev of ['uncaughtException', 'unhandledRejection']) process.on(ev, (e) => { escrever(ev, e?.stack || e); if (!aberta) process.exit(1); });

(async () => {
  escrever(`Pekity a abrir · ${new Date().toISOString()} · Node ${process.version} · ${RAIZ}`);
  const exe = navegador();
  if (!exe) {
    fechando = true;
    aviso('A Pekity abre dentro do Microsoft Edge ou do Google Chrome, e não encontrou nenhum dos dois.\n\nInstale um deles e abra a Pekity de novo.');
    process.exit(1);
  }
  atalho();

  // Já aberta (por exemplo, dois cliques seguidos): basta mostrar a janela.
  if (await responde()) { aberta = true; abrirJanela(exe).on('exit', () => process.exit(0)); return; }

  Object.assign(process.env, { PEKITY_DADOS: DADOS, PORT: String(PORTA), PEKITY_NAVEGADOR: exe });
  createRequire(path.join(RAIZ, 'app', 'servidor', 'index.js'))('./index.js');

  for (let i = 0; i < 240 && !(await responde()); i++) await espera(250);
  if (!(await responde())) process.exit(1);

  aberta = true;
  const janela = abrirJanela(exe);
  janela.on('error', (e) => { escrever('janela:', e.message); fechar(); });
  janela.on('exit', async () => { while (janelaAindaAberta(exe)) await espera(3000); fechar(); });
})();
