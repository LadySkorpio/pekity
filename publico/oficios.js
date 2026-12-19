// O que a pessoa faz muda o que a Pekity mostra primeiro e as palavras que usa.
// Nunca bloqueia nada: quem faz social media pode colar um site, e o contrário.
// Textos em português de Portugal; lingua.js passa-os para o Brasil.

export const OFICIOS = {
  sites: {
    nome: 'Design de sites', sub: 'Sites que mostram bem o negócio', frase: 'designer de sites', comeca: 'site', proposta: 'site', medicao: true,
    nota: 'Ex.: o botão de contacto quase não se vê',
    oferta: 'uma imagem de como podia ficar', aOferta: 'a imagem de como podia ficar',
  },
  dev: {
    nome: 'Desenvolvimento web', sub: 'Sites rápidos, seguros e fáceis de atualizar', frase: '', comeca: 'site', proposta: 'dev', medicao: true,
    nota: 'Ex.: a página demora a abrir no telemóvel',
    oferta: 'uma lista curta do que deixava o site mais rápido e seguro', aOferta: 'a lista do que deixava o site mais rápido e seguro',
    pergunta: 'o que mais incomoda no site hoje e para quando precisam dele',
    comecar: 'Para começar, preciso dos acessos ao alojamento e ao site, e de meia hora para combinarmos as prioridades.',
  },
  social: {
    nome: 'Social media', sub: 'Redes sociais com presença e constância', frase: 'social media', comeca: 'rede', proposta: 'redes', medicao: false,
    nota: 'Ex.: as publicações não seguem um padrão',
    oferta: 'uma ideia de como podia ficar o feed', aOferta: 'a ideia de como podia ficar o feed',
    pergunta: 'o que gostavam de conseguir com as redes sociais e quantas vezes por semana querem publicar',
    comecar: 'Para começar, preciso dos acessos às redes, do logótipo e das fotografias que tiverem, e de meia hora para conversarmos sobre o tom e o calendário de publicações.',
    semNada: (nome) => ({ assunto: `As redes sociais de ${nome}`, achado: `Procurei ${nome} nas redes sociais e não encontrei nenhum perfil.`, oferta: 'Posso enviar uma ideia de como podiam começar?' }),
  },
  foto: {
    nome: 'Fotografia', sub: 'Produtos, espaços e pessoas', frase: '', comeca: 'rede', proposta: 'fotografia', medicao: false,
    nota: 'Ex.: as fotos dos produtos estão escuras',
    oferta: 'um exemplo de como ficariam os produtos com fotos profissionais', aOferta: 'o exemplo de como ficariam os produtos com fotos profissionais',
    pergunta: 'o que querem fotografar e para quando precisam das fotos',
    comecar: 'Para começar, preciso de meia hora para combinarmos a sessão: o que fotografar, onde e em que dia.',
    semNada: (nome) => ({ assunto: `Fotografias para ${nome}`, achado: `Procurei ${nome} online e não encontrei fotografias dos produtos nem do espaço.`, oferta: 'Posso enviar um exemplo de como ficariam com fotos profissionais?' }),
  },
  marca: {
    nome: 'Identidade visual', sub: 'Logótipos e marcas', frase: 'designer de marcas', comeca: 'rede', proposta: 'identidade', medicao: false,
    nota: 'Ex.: o logótipo muda de um sítio para outro',
    oferta: 'uma ideia de como podia ficar a marca', aOferta: 'a ideia de como podia ficar a marca',
    pergunta: 'como querem que a marca seja vista e para quando precisam dela',
    comecar: 'Para começar, preciso de meia hora para conversarmos sobre o negócio, o público e as marcas de que gostam.',
    semNada: (nome) => ({ assunto: `Uma marca para ${nome}`, achado: `Procurei ${nome} online e não encontrei um logótipo nem uma imagem da marca.`, oferta: 'Posso enviar uma ideia de como podia ser a marca?' }),
  },
  produto: {
    nome: 'Product design', sub: 'Experiências fáceis de usar, em sites e apps', frase: 'product designer', comeca: 'site', proposta: 'ux', medicao: true,
    nota: 'Ex.: não se percebe onde marcar uma consulta',
    oferta: 'uma imagem de como podia ficar mais fácil de usar', aOferta: 'a imagem de como podia ficar mais fácil de usar',
    comecar: 'Para começar, preciso de meia hora para conversarmos sobre quem usa o site e onde as pessoas se perdem.',
  },
  outro: {
    nome: 'Outro', sub: 'Textos gerais, que pode ajustar', frase: '', comeca: 'site', proposta: 'site', medicao: true,
    nota: 'O que pode melhorar aqui?',
    oferta: 'uma ideia de como podia melhorar', aOferta: 'a ideia de como podia melhorar',
    comecar: 'Para começar, preciso de meia hora para conversarmos sobre o que querem e de tudo o que já tiverem: logótipo, fotografias, acessos.',
    semNada: (nome) => ({ assunto: `Uma ideia para ${nome}`, achado: `Procurei ${nome} online e não encontrei um site nem redes sociais.`, oferta: 'Posso enviar uma ideia de como se podiam mostrar melhor?' }),
  },
};
export const ORDEM_OFICIOS = ['sites', 'dev', 'social', 'foto', 'marca', 'produto', 'outro'];
/** A profissão escolhida; quem ainda não escolheu fica com design de sites, como antes. */
export const oficioDe = (id) => OFICIOS[id] || OFICIOS.sites;
