---
name: Pekity
description: Prospeção para designers, com uma cor por etapa e um ícone por área de negócio.
colors:
  etapa-contactar: "#ff7d45"
  etapa-enviado: "#ffce32"
  etapa-respondeu: "#f79ac8"
  etapa-proposta: "#3f5fe0"
  etapa-fechado: "#17804f"
  ameixa: "#3b1730"
  fundo: "#f5edf5"
  folha: "#ffffff"
  tom: "#f0e6ef"
  linha: "#e5d8e4"
  contorno: "#8d7a8b"
  tinta: "#2a1425"
  tinta-2: "#655062"
  erro: "#b3230f"
  marca: "#d42a17"
typography:
  display:
    fontFamily: "Ysabeau, Optima, Candara, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Ysabeau, Optima, Candara, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
  small:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
rounded:
  r1: "6px"
  r2: "10px"
  cartao: "14px"
  r3: "16px"
components:
  button-primary:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.folha}"
    rounded: "{rounded.r1}"
    padding: "0 16px"
    height: "42px"
  button-secondary:
    textColor: "{colors.tinta}"
    rounded: "{rounded.r1}"
    padding: "0 16px"
    height: "42px"
  input:
    backgroundColor: "{colors.folha}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.r1}"
    padding: "9px 12px"
---

# Design System: Pekity

## Overview
**Creative North Star: "O programa de identidade"**

Símbolos geométricos dos programas de identidade dos anos 60 e 70, em blocos de cor chapada. Cada negócio leva o ícone da sua área, em formas cheias, sobre a cor da etapa. A cor vive nas capas, nos ladrilhos e nas etapas; tudo à volta é calmo e tingido de ameixa.

**Key Characteristics:**
- Uma cor por etapa, sempre a mesma.
- Barra ameixa, lista em tom claro, trabalho sobre branco.
- Controlos familiares e densos.

## Colors
Cinco cores vivas sobre neutros tingidos de ameixa.
### Primary
- **Laranja A contactar** (#ff7d45), **Amarelo Enviado** (#ffce32), **Rosa Respondeu** (#f79ac8): peças e texto em tinta.
- **Azul Proposta** (#3f5fe0), **Verde Fechado** (#17804f): peças e texto a branco.
### Neutral
- **Ameixa** (#3b1730): barra lateral e avisos. **Fundo** (#f5edf5): página e lista. **Folha** (#ffffff): ficha, cartões, campos. **Tom** (#f0e6ef): controlos em repouso. **Tinta** (#2a1425) e **Tinta 2** (#655062): texto. **Erro** (#b3230f): atrasos e falhas. **Marca** (#d42a17): contorno e número dos erros.
### Named Rules
**The Cor É Etapa Rule.** As cinco cores só significam etapa. A exceção é o azul, usado também no foco do teclado.

## Typography
**Display:** Ysabeau, para títulos de página e nomes de negócios. **Body / Label:** Hanken Grotesk, para toda a interface.
### Hierarchy
- **Display** (500, 2.125rem, 1.15): nome do negócio na ficha.
- **Headline** (500, 2.125rem, 1.08): título da página.
- **Title** (600, 1.0625rem): secções da ficha. Os grupos das listas ficam em 0.9375rem.
- **Body** (400, 0.9375rem, 1.45): texto, até 62ch.
- **Small** (500, 0.875rem): texto secundário, datas e ligações discretas.
- **Label** (500, 0.8125rem): rótulos de campos.

## Layout
**The Um Só Topo Rule.** Todos os ecrãs começam com a mesma faixa: a 32px do topo, com 42px de altura (a do botão). À esquerda, onde se está (título, data ou "voltar"); à direita, "Nova prospeção", a 32px da margem, sempre no mesmo ponto. O logótipo e o título da lista ficam ao centro da mesma faixa. O conteúdo começa 40px abaixo, e o primeiro item do menu alinha com o primeiro título do conteúdo; na ficha são 32px, porque a capa é um bloco de cor. Em janelas baixas o intervalo desce para 32 e 24px; no telemóvel, 28 e 24px. Na app de Mac a faixa desce para 44px, por baixo dos botões da janela. Valores em `--topo`, `--faixa`, `--folga` e `--lado`; nunca acertar um ecrã à parte.

Barra de 212px, lista entre 392 e 460px. O conteúdo vai até à margem do botão; dentro da ficha, os painéis param nos 1164px. Com menos de 600px no painel, os erros passam para baixo da mensagem. No separador Site a ficha usa toda a largura, a capa encolhe para 76px e o site ocupa a altura que sobra. O quadro tem cinco colunas com 18px entre elas. Abaixo de 1120px vê-se a lista ou a ficha; abaixo de 800px a navegação passa para o fundo do ecrã.

## Elevation & Depth
Plano por defeito. **Shadow Vocabulary:** linha escolhida e cartões com sombra curta de ameixa; cartão sob o cursor `0 12px 24px -10px`; avisos e menus com a sombra mais funda.

## Shapes
Controlos com 6px, grupos com 10px, cartões e linhas da lista com 14px, imagens com 16px. Os ladrilhos arredondam 16% do lado.

## Components
- **Botões:** primário em tinta, secundário com contorno de 1.5px. Altura 42px. Nas filas de Hoje, os botões têm todos a mesma largura, para as datas ficarem em coluna.
- **Campos:** contorno fino, também quando a data está em atraso (só o texto fica vermelho); foco azul de 2.5px; erro em vermelho com texto por baixo. As listas de escolha usam a seta da app (`seta.svg`), não a do sistema.
- **Navegação:** item atual em ameixa mais clara (#57304a), texto branco. A barra fecha para 68px com o botão do fundo: ficam os ícones, os números em pastilha clara e o nome ao passar o rato ou com o foco. A escolha é lembrada. No telemóvel não há botão.
- **Capa da ficha (assinatura):** bloco na cor da etapa com o ícone da área a 72px, o nome e os dados; as etapas encaixam por baixo, a 4px, e fecham os cantos.
- **Ações da mensagem:** ficam presas ao fundo da ficha enquanto a mensagem não cabe no ecrã. No telemóvel seguem o texto.
- **Etapas:** cinco botões seguidos; as passadas em tinta clara da sua cor, a atual em cor cheia.
- **Marca:** "pekity", sempre em minúsculas, em Righteous (Google Fonts, licença OFL), já em traçado em `publico/simbolos.js`. O símbolo são cinco colunas de pontos (2, 3, 1, 2, 1), uma por etapa, nas cores das etapas e da altura do k. O espaço entre colunas é maior do que entre pontos, para se ler como quadro. Na barra fechada fica só o símbolo. O ícone do separador (`icone.svg`) tem três colunas, para se ler a 16px. A Righteous só serve a marca: títulos continuam em Ysabeau.
- **Ladrilho e ícone de área (assinatura):** 29 áreas e "Outra área", em `publico/areas.js`. Desenho em 60 x 60, formas cheias, com furos na cor do fundo; tem de se reconhecer a 24px sem o nome. Sem área escolhida fica a pasta. Ao avançar de etapa, o ícone entra em 0,5s. Os cinco arcos ficam só na marca.
- **Proposta:** formulário à esquerda, folhas A4 ao vivo à direita, dentro de uma moldura lilás. As folhas seguem a marca da designer (Montserrat, Open Sans, #cb4097), não a da Pekity, e vivem só em `proposta.css` com o prefixo `.pp`. O PDF e a pré-visualização usam o mesmo código.
- **Escolher área:** botão com ícone, nome e seta, no formulário de adicionar e na capa. Abre uma grelha de 6 colunas (4 no telemóvel, presa ao fundo); setas para andar, Esc para fechar.
- **Separadores da ficha:** Site, Mensagem, Contactos e notas. Texto com traço de 3px em tinta por baixo do atual; o número de erros numa pastilha vermelha.
- **Visor do site (assinatura):** a página inteira, rolável, com o cursor em mira. Arrastar cria uma marca; a nota abre junto dela.
- **Marca de erro:** contorno de 2.5px em Marca com anel branco, para se ver sobre qualquer site, e o número no canto. O mesmo número aparece na lista.
- **Ecrã inteiro:** faixa na cor da etapa, site à esquerda e erros numa coluna de 348px.
- **Recorte:** o erro vê-se sempre com o que está à volta, em 16:10 nas listas.

## Do's and Don'ts
### Do:
- **Do** acompanhar a cor da etapa com o nome dela, nunca só com a cor.
- **Do** dar "Anular" a cada ação que muda a etapa, o envio ou o arquivo.
### Don't:
- **Don't** usar as cores das etapas como decoração.
- **Don't** mostrar uma pontuação do site, nem juntar erros que a designer não escolheu.
- **Don't** usar o vermelho Marca fora dos erros.
