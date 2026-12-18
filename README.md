<p align="center"><img src="docs/hoje.png" alt="A Pekity aberta em Hoje: o plano do dia à direita e a agenda à esquerda" width="900"></p>

# Pekity

**Encontrar clientes para o seu trabalho de design, um negócio de cada vez.**

A Pekity é uma app de Mac gratuita para designers que procuram clientes entre pequenos negócios com sites fracos. Junta tudo num só sítio: o site guardado, os erros que marcou, a mensagem para enviar, o dia de voltar a escrever e a proposta em PDF com a sua marca.

Funciona só no seu computador. Não tem conta, não envia mensagens por si e não manda os seus dados para lado nenhum.

> Feita em português, com textos para **Portugal** e para o **Brasil**: escolhe na primeira abertura e muda quando quiser em Definições.

---

## O que faz

**1. Guarda o site do negócio.** Cola o endereço e, em cerca de 15 segundos, a Pekity guarda a página inicial inteira, em computador e telemóvel, com a data. Mede também o básico (se tem HTTPS, se se lê bem no telemóvel, se o texto é pequeno demais) e sugere, sem decidir por si.

<img src="docs/site-marcado.png" alt="A ficha de um restaurante, com o site no telemóvel e um botão cortado marcado a vermelho" width="900">

**2. Marca o que está mal, com o seu olhar.** Arrasta sobre o site e escreve o que viu. Cada erro fica com a imagem recortada, pronta a anexar.

**3. Escreve a primeira mensagem.** O texto parte dos erros que escolheu e muda com eles. Copia, envia pelo seu e-mail ou Instagram e marca como enviada: a Pekity agenda o dia de voltar a escrever.

<img src="docs/mensagem.png" alt="A mensagem sugerida a partir do erro marcado, com a imagem do erro ao lado" width="900">

**4. Diz-lhe por onde começar.** Hoje abre com o plano do dia: quem respondeu, quem espera pelo seguimento, os negócios novos e a meta da semana. O quadro mostra tudo por etapa: A contactar, Enviado, Respondeu, Proposta, Fechado.

<img src="docs/prospecoes.png" alt="O quadro de prospeções com as cinco etapas" width="900">

**5. Faz a proposta em PDF, com a sua marca.** Capa, apresentação, prazos e valores, termos e uma página sobre si, com o seu logótipo, a sua cor e a sua foto. Vê como fica enquanto escreve.

<img src="docs/proposta.png" alt="A proposta a ser preenchida, com a pré-visualização da capa ao lado" width="900">

---

## Descarregar e instalar

1. Em [**Releases**](../../releases), descarregue `pekity-…-mac-apple-silicon.zip` (Macs com chip M1, M2, M3, M4 ou mais recente) e abra o ficheiro: aparece a **pekity**.
2. Arraste a **pekity** para a pasta **Aplicações**.
3. **Na primeira vez**, o Mac avisa que não consegue verificar a app. É normal: a Pekity é gratuita e não está registada na Apple (custa 99 dólares por ano). Para a abrir:
   - **macOS 15 Sequoia ou mais recente:** tente abrir a pekity e feche o aviso. Vá a **Definições do Sistema → Privacidade e Segurança**, desça até "pekity foi bloqueada" e carregue em **Abrir na mesma**. Confirme com a sua palavra-passe.
   - **macOS 13 ou 14:** clique na pekity com o botão direito (ou Control + clique), escolha **Abrir** e depois **Abrir** outra vez.

   Depois disso, abre normalmente, como qualquer outra app.

Precisa de macOS 13 Ventura ou mais recente. Não precisa de instalar mais nada: a app já traz tudo o que usa.

### Primeira abertura

<img src="docs/primeira-abertura.png" alt="A primeira abertura, no passo A sua marca, com a proposta de exemplo ao lado" width="900">

Três passos rápidos, para a proposta sair com o seu nome:

1. **Sobre si:** o seu nome e o que faz ("designer de sites", "designer de marcas"…). Entram na primeira mensagem.
2. **A sua marca:** logótipo, cor e foto. Ao lado vê a proposta a mudar.
3. **Textos da proposta:** quem é e como trabalha, os termos e condições (já trazem um ponto de partida) e os contactos do rodapé.

No fim, escolhe começar com **exemplos inventados**, para ver cada etapa a funcionar, ou com a lista vazia. Os exemplos apagam-se com um clique. Pode saltar a marca e os textos e preenchê-los mais tarde em **Definições**.

---

## Os seus dados

- Ficam só neste Mac, em `~/Library/Application Support/Pekity`: a base de dados, os sites guardados, a sua foto e o seu logótipo.
- Uma nova versão da app não lhes toca.
- **Cópia de segurança:** feche a Pekity e copie essa pasta. No Finder, use **Ir → Ir para a pasta…** e cole o caminho.
- A Pekity só vai à internet para abrir os sites que juntar. Não envia mensagens: copia o texto, e é a pessoa que o envia pelo seu e-mail ou Instagram.

---

## Para quem programa

A Pekity é Node 22 sem framework, com `node:sqlite` para os dados, Playwright (Chromium) para guardar os sites e HTML, CSS e JavaScript simples no navegador. A app de Mac é uma janela em Swift (WKWebView) que abre o servidor local.

```bash
npm install
npx playwright install chromium-headless-shell
npm start          # http://localhost:4173, com os dados em dados/
npm run demo       # uma Pekity só com negócios inventados, em http://localhost:4180
npm test
```

- `servidor/`: servidor local, base de dados, análise dos sites.
- `publico/`: a interface. `lingua.js` faz a passagem para português do Brasil.
- `app-mac/construir.sh`: app de Mac que usa a pasta do projeto (para desenvolver).
- `app-mac/empacotar.sh`: a app para descarregar, com o Node, o código e o navegador lá dentro. Gera um `.zip` em `lancamentos/` para a arquitetura do Mac onde corre.
- `PRODUCT.md` e `DESIGN.md`: para quem é, como pensa, como se desenha.

A variável `PEKITY_DADOS` escolhe outra pasta de dados.

---

## Licença

[MIT](LICENSE). As letras da proposta (Montserrat e Open Sans) têm a licença SIL Open Font License 1.1.
