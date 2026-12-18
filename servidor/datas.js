// Datas em AAAA-MM-DD, sempre no calendário local do computador.
export function iso(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
/** Soma dias úteis: ninguém recebe um seguimento ao domingo. */
export function maisDiasUteis(n, de = new Date()) {
  const d = new Date(de.getFullYear(), de.getMonth(), de.getDate(), 12);
  let faltam = Math.abs(n);
  while (faltam > 0) { d.setDate(d.getDate() + Math.sign(n)); if (d.getDay() % 6 !== 0) faltam -= 1; }
  return iso(d);
}
export const dataValida = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(`${t}T12:00:00`)) && iso(new Date(`${t}T12:00:00`)) === t;
