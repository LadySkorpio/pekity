// Só o servidor abre esta página, para a guardar em PDF.
import { paginasDaProposta } from './proposta.js';
window.montarProposta = async (p, perfil) => {
  document.title = `Proposta ${p.cliente}`.trim(); const l = await paginasDaProposta(p, perfil);
  document.body.innerHTML = l.join(''); await Promise.all([...document.images].map((i) => i.decode())); await document.fonts.ready; return l.length;
};
