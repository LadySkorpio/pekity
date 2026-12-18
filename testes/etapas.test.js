import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const pasta = mkdtempSync(join(tmpdir(), 'pekity-')); process.env.PEKITY_DADOS = pasta;
const d = await import('../servidor/dados.js');
test.after(() => { d.fecharDados(); rmSync(pasta, { recursive: true, force: true }); });

test('um negócio arquivado volta ao quadro quando muda de etapa', () => {
  const n = d.criar({ nome: 'Arquivado' }); d.gravar(n.id, { arquivado: true });
  const x = d.mudarEtapa(n.id, 5); assert.equal(x.etapa, 5); assert.equal(x.arquivado, false);
});
test('guarda quando o negócio foi fechado', () => {
  const n = d.criar({ nome: 'Novo cliente' }); assert.equal(n.fechado_em, null);
  assert.ok(d.mudarEtapa(n.id, 5).fechado_em); assert.ok(d.listar().find((x) => x.id === n.id).fechado_em);
});
