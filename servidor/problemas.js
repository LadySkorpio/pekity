// Traduz medições em problemas. Cada problema tem:
//   titulo   o que se vê, em poucas palavras
//   prova    o que foi medido
//   frase    como dizer isto ao dono do negócio; torna-se a nota do erro se a sugestão for aceite

const numero = (n, casas = 1) => n.toLocaleString('pt-PT', { maximumFractionDigits: casas });
const aspas = (t) => `“${t}”`;

export function problemasDe(m, { https, bytes, semHttpsConfirmado }) {
  const p = [];
  const junta = (id, peso, dados) => p.push({ id, peso, ...dados });

  if (!m.adaptavel) {
    junta('nao-adapta', 100, {
      titulo: 'Não se adapta ao telemóvel',
      prova: 'A página não indica a largura do telemóvel, por isso aparece como no computador, em miniatura.',
      frase: 'a página aparece em miniatura, como se fosse no computador, e é preciso ampliar para conseguir ler',
    });
  } else if (m.corte) {
    const c = m.corte;
    junta(c.botao ? 'botao-cortado' : 'conteudo-cortado', c.botao ? 98 : 88, {
      titulo: c.botao ? `Botão ${aspas(c.texto)} cortado` : 'Conteúdo cortado à direita',
      prova: `Num ecrã de 390 px, este elemento vai até aos ${c.dir} px e sai do ecrã.`,
      frase: c.botao ? `o botão ${aspas(c.texto)} fica cortado no lado direito do ecrã` : 'parte do conteúdo fica cortada no lado direito do ecrã',
      caixa: c.caixa,
    });
  }

  if (!https && semHttpsConfirmado) {
    junta('sem-https', 92, {
      titulo: 'Sem ligação segura',
      prova: 'O endereço abre em http e a versão https não responde. Os navegadores mostram um aviso.',
      frase: 'o navegador avisa que a ligação não é segura, o que pode afastar quem ia entrar em contacto',
    });
  }

  if (m.partidas.n > 0) {
    junta('imagens-partidas', 84, {
      titulo: m.partidas.n === 1 ? 'Uma imagem não aparece' : `${m.partidas.n} imagens não aparecem`,
      prova: 'O ficheiro foi pedido e não chegou nenhuma imagem.',
      frase: m.partidas.n === 1 ? 'há uma imagem que não aparece' : `há ${m.partidas.n} imagens que não aparecem`,
      caixa: m.partidas.caixa,
    });
  }

  if (m.adaptavel && m.telefone && !m.telefoneLigavel) {
    junta('telefone-sem-ligacao', 80, {
      titulo: 'Tocar no telefone não liga',
      prova: `O número ${m.telefone.texto} está escrito como texto, sem ligação para chamada.`,
      frase: 'o número de telefone não é um botão, por isso é preciso copiá-lo à mão para ligar',
      caixa: m.telefone.caixa,
    });
  }

  const parte = m.texto.total ? m.texto.pequenos / m.texto.total : 0;
  if (m.adaptavel && parte >= 0.2 && m.texto.pequenos > 120) {
    junta('letra-pequena', 72, {
      titulo: 'Letra demasiado pequena',
      prova: `${Math.round(parte * 100)}% do texto tem menos de 12 px. Este tem ${numero(m.texto.exemplo.px)} px.`,
      frase: 'boa parte do texto é tão pequena que custa a ler',
      caixa: m.texto.exemplo.caixa,
    });
  }

  if (m.contraste.fracos >= 2 && m.contraste.pior) {
    junta('pouco-contraste', 66, {
      titulo: 'Texto que mal se distingue do fundo',
      prova: `${m.contraste.fracos} de ${m.contraste.medidos} textos medidos ficam abaixo do contraste mínimo. Este tem ${numero(m.contraste.pior.razao)} para 1; o mínimo é 4,5.`,
      frase: 'há textos quase da cor do fundo, difíceis de ler ao ar livre',
      caixa: m.contraste.pior.caixa,
    });
  }

  if (bytes > 4 * 1024 * 1024) {
    const mb = bytes / 1024 / 1024;
    junta('pesado', 60, {
      titulo: 'Página muito pesada',
      prova: `A página inicial descarregou ${numero(mb)} MB no telemóvel.`,
      frase: `a página inicial pesa ${numero(mb)} MB, o que a torna lenta com dados móveis`,
    });
  }

  if (m.adaptavel && m.alvos.pequenos >= 5 && m.alvos.pequenos / m.alvos.total >= 0.3) {
    junta('alvos-pequenos', 48, {
      titulo: 'Ligações difíceis de acertar com o dedo',
      prova: `${m.alvos.pequenos} de ${m.alvos.total} botões e ligações têm menos de 24 px de altura.`,
      frase: 'as ligações são tão pequenas e juntas que é fácil tocar na errada',
      caixa: m.alvos.caixa,
    });
  }

  if (!m.contacto) {
    junta('sem-contacto', 78, {
      titulo: 'Sem contacto na página inicial',
      prova: 'Não encontrei telefone, e-mail, formulário nem ligação para contactos na página inicial.',
      frase: 'não encontrei na página inicial forma de vos contactar',
    });
  }

  if (m.ano) {
    junta('ano-antigo', 40, {
      titulo: `Rodapé parado em ${m.ano.ano}`,
      prova: `O ano mais recente no aviso de direitos é ${m.ano.ano}.`,
      frase: `o rodapé ainda diz ${m.ano.ano}, o que dá a ideia de que o site está parado`,
      caixa: m.ano.caixa,
    });
  }

  if (!m.titulo || /^(home|início|inicio|index|untitled.*|página inicial)$/i.test(m.titulo)) {
    junta('titulo-vazio', 44, {
      titulo: 'Aparece no Google sem nome',
      prova: m.titulo ? `O título da página é só ${aspas(m.titulo)}.` : 'A página não tem título.',
      frase: 'a página não diz ao Google o nome do negócio, o que dificulta que vos encontrem',
    });
  } else if (!m.descricao) {
    junta('sem-descricao', 22, {
      titulo: 'Sem descrição para o Google',
      prova: 'A página não tem descrição, por isso o Google escolhe um excerto por sua conta.',
      frase: 'a página não tem descrição para o Google, que acaba por mostrar um excerto ao acaso',
    });
  }

  return p.sort((a, b) => b.peso - a.peso);
}
