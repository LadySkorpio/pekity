# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
delegated: aplicação local em Node (sem framework), SQLite incluído no Node para guardar os dados, HTML/CSS/JS no navegador. Escolhida porque a primeira versão corre só no computador da autora, sem contas, servidor pago nem publicação.

## Users
Primeira utilizadora: a própria autora, designer com cerca de dez anos de experiência, que trabalha sozinha. Hoje controla tudo no Notion e angaria clientes por prospecção: procura negócios com sites mal feitos e envia uma proposta de site novo.

Público da versão gratuita: profissionais criativos que trabalham por conta própria e prospetam negócios locais (designers, desenvolvedores, social media e fotógrafos), em português (Portugal e Brasil). Os textos gerais não assumem profissão nem género (o que muda por profissão vem do trabalho principal escolhido), e motivam nos momentos que pesam: começar, receber resposta, fechar cliente e arquivar um "não".

## Product Purpose
Reunir num só lugar o percurso que vai do site fraco ao cliente: guardar o negócio, ver o que está mal no site, escrever a mensagem, acompanhar a resposta e, mais tarde, propor e gerir o projeto.

Sucesso da primeira versão: ao fim de um mês de prospecção real, a autora continua a usá-la em vez de voltar ao Notion.

## Positioning
O percurso começa antes de existir um cliente. A ferramenta guarda o site do negócio tal como estava, a designer marca por cima o que está mal, e essas notas tornam-se a primeira mensagem. Cada contacto fica com uma data para voltar a falar.

## Operating Context
- Uso diário e curto, ao computador. A autora dedica 4 a 7 horas por semana a este negócio.
- Até 20 negócios em acompanhamento ao mesmo tempo.
- Ao abrir, a primeira pergunta é: quem contactar hoje. O ecrã Hoje mostra o plano do dia: uma frase com a prioridade, a fila "Por onde começar" (quem respondeu, depois propostas e mensagens a repetir, por fim primeiras mensagens; no máximo quatro). O botão "Nova prospeção" está no topo de todos os ecrãs (desde a 1.1) e abre uma janela só com o formulário e a meta da semana (10 negócios novos por omissão, muda-se em Definições, entre 1 e 50). Ao lado fica a agenda: atrasados, hoje e a seguir, ordenados pela mesma importância dentro de cada grupo. Nenhuma ficha abre sozinha.
- A secção com o quadro chama-se Prospeções. Cada prospeção é um negócio: nos textos, "negócio" continua a ser a palavra para cada um.
- Canais de contacto: e-mail e mensagem directa no Instagram.
- As mensagens são enviadas pela autora fora da ferramenta. A ferramenta prepara o texto e regista o envio; não envia nada.

## Capabilities and Constraints
- Primeira versão: hoje (seguimentos), quadro das prospeções por etapa, ficha do negócio com o site guardado, erros marcados, mensagem editável, datas e notas.
- Etapas: a contactar, enviado, respondeu, proposta, fechado. Um negócio também pode ser arquivado (sem interesse).
- Quem analisa é a designer. Ao juntar um endereço, a página inicial fica guardada inteira (computador e telemóvel), com data; cada nova captura é mais uma versão.
- Os erros são retângulos marcados sobre essa imagem ou prints colados de outras páginas, cada um com uma nota. São eles que fazem a mensagem.
- A medição automática é secundária: só sugere, e nada entra nos erros sem a designer juntar. Só afirma o que mediu.
- Fora desta versão: propostas em PDF, gestão de projetos, faturação, equipas, contas, pagamentos, envio automático, editor livre ao estilo do Notion.
- Nada é publicado. Os dados ficam no computador.

## Brand Commitments
- Nome: Pekity (lê-se "pé-qui-ti"), escolhido pela autora a 15 dez 2026. Nome inventado, a partir do fim de "prospect"; substitui o provisório Angaria. Nesse dia pekity.com estava livre; falta registar o domínio e consultar as marcas (INPI, TMview).
- Os dados ficam em `pekity.db`, dentro de `~/Library/Application Support/Pekity` na app de Mac, de `%LOCALAPPDATA%\Pekity` na de Windows, ou de `dados/` a partir do código (a variável `PEKITY_DADOS` escolhe outra pasta). Uma base antiga `angaria.db` muda de nome sozinha.
- Interface em português europeu, tratamento por "tu" evitado: frases neutras e directas.

## Evidence on Hand
- Não há clientes, testemunhos, preços nem números de conversão. Não inventar.
- Negócios de exemplo são fictícios e ficam identificados como exemplo.

## Product Principles
1. O próximo passo primeiro: cada negócio activo tem uma acção e uma data.
2. Um problema concreto vale mais do que uma lista: a mensagem parte de uma coisa que a pessoa reconhece no próprio site.
3. O olhar é da designer; a ferramenta guarda, recorta e escreve. O que a medição sugere tem de ter sido medido.
4. Poucos negócios, bem trabalhados: a interface é para 20, não para 2000.

## Accessibility & Inclusion
Contraste e navegação por teclado segundo WCAG 2.2 AA. A autora vende qualidade de design; a ferramenta não pode falhar no que ela aponta aos outros.

## Proposta em PDF (15 dez 2026)

- Cada negócio tem uma proposta, guardada em `negocios.proposta`. Muda por cliente: nome, serviço, o que será feito, sobre, prazos e valores. Fixos: termos e apresentação da designer, por decisão da autora.
- Dois pontos de partida: site e identidade visual. Os tempos da identidade vêm da proposta modelo da autora; os do site ficam por preencher.
- Antes de abrir a Pekity a outras pessoas, o desenho, os termos, o logótipo e a foto têm de passar a ser de cada utilizador.

## Quadro (15 dez 2026)

- Em Fechado, o cliente mais recente fica no topo. O cartão que muda de coluna fica sempre à vista e com um contorno breve.
- Mudar a etapa de um negócio arquivado tira-o do arquivo.
- Com a Pekity aberta em duas janelas, cada uma atualiza-se quando volta a ser usada.

## Perfil, primeira abertura e língua

- Nada na proposta é de uma pessoa em particular: nome, o que faz, logótipo, cor, foto, apresentação, termos, contactos e moeda vêm das Definições. A foto e o logótipo ficam em `perfil/`, dentro da pasta de dados.
- Trabalho principal (desde a 1.0): uma só escolha, no primeiro ecrã, entre design de sites, desenvolvimento web, social media, fotografia, identidade visual, product design e outro. Muda o que aparece primeiro (site ou rede social), a oferta e as perguntas das mensagens, a proposta de partida e os exemplos. Nunca bloqueia: todos podem colar um site ou um perfil. Tudo vem de `publico/oficios.js`. Quem já usava antes da 1.0 responde uma vez em Hoje; até lá, fica como design de sites.
- A primeira abertura guia por três passos (Sobre si, A sua marca, Textos da proposta), com a proposta de exemplo a mudar ao lado. Só o nome é obrigatório. No fim, escolhe-se começar com exemplos inventados ou com a lista vazia.
- A interface está escrita em português de Portugal. Para o Brasil, `publico/lingua.js` troca vocabulário e expressões no texto da aplicação e nas mensagens sugeridas, sem tocar no que a pessoa escreveu nem nas páginas da proposta. Os termos de partida têm versão própria para o Brasil.
