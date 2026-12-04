# Revisão visual do PastaVISA: direção B, faixa navy no topo

Data: 04/12/2026. Escolha da Ester: direção B.

## Por quê

A Ester chamou as telas de "tenebrosas": brancas, com cor só em borda e texto, e cheias de frases
explicativas. Exemplo: o card "Páginas e custo da pasta". Ela quer a marca em blocos sólidos e quer
que cada tela se explique sozinha.

## Objetivos

- A marca entra em blocos sólidos: a faixa do topo de cada tela fica navy (`brand-navy`), o botão
  principal fica azul (`brand-action`) e o cabeçalho de card e de tabela fica azul-claro sólido
  (`brand-pale` / `surface-subtle`).
- Saem a dica, a nota, a descrição de cabeçalho e a frase de ajuda. Ficam o rótulo, o número e
  a mensagem de erro ou de bloqueio, que é estado da tela e não explicação.
- O número que importa fica grande: `font-display`, de `text-3xl` para cima, nos cards de contagem
  e de custo.
- O que se repete entre telas é feito uma vez, em `components/ui`: `PageHeader` (a faixa),
  `CardHeader`, `FormSection`, `EmptyState`, `StatCard` (novo) e `Button` (com a variante para
  fundo escuro).
- Movimento curto: o botão escurece ao passar o mouse e afunda ao clicar, e a linha clicável muda
  de fundo. Nada aparece com animação ao rolar. Com movimento reduzido no sistema, tudo fica parado.

## O que não entra

- Responsivo. O app é só para desktop.
- Mudança no cálculo de custo (`lib/contagem-paginas.ts`, `lib/erp-vendas.ts`) ou em qualquer
  regra de negócio.
- Largura máxima em ch nos textos.
- Âmbar como botão principal (docs/DESIGN.md). O âmbar marca só prazo e atenção.

## Abordagens consideradas

- **A · Moldura navy:** menu navy, faixa azul com os números dentro. É a que tem mais cor, mas
  muda também o menu e o logo.
- **B · Faixa navy só no topo (escolhida):** o menu continua branco, o título da tela fica numa faixa
  navy com as ações, e os números ficam em cards brancos grandes logo abaixo.
- **C · Números em bloco:** a cor vai para os blocos de número e para o cabeçalho das tabelas.

## Desenho

- **Faixa (`PageHeader`):** vai de ponta a ponta da área de conteúdo, encostada no topo, em navy,
  com o título em branco (`font-display`, `text-3xl`), o selo de etapa e as ações à direita. Nas
  ações, o botão principal fica branco com texto azul e o secundário tem contorno branco. O caminho
  de navegação ("Pastas › cliente") entra na faixa, em azul-claro.
- **Tema escuro:** a faixa usa `brand-deep` com uma borda inferior, para não sumir no fundo escuro.
- **Card:** fundo branco. O cabeçalho é uma faixa azul-clara sólida com o título navy, sem a
  descrição.
- **Tabela e lista:** o cabeçalho tem fundo azul-claro sólido e a linha muda de fundo ao passar o mouse.
- **`StatCard`:** um rótulo pequeno e um número grande. Em atenção, o card ganha fundo âmbar-claro
  sólido.
- **Corte de texto:** tela por tela. Os testes que procuram um texto cortado são ajustados, e
  nenhuma checagem de comportamento sai.

## Fica para quem constrói

- O texto exato de cada rótulo que sobra.
- A ordem das telas. Proposta: componentes base, Pastas, detalhe da pasta (com Páginas e custo),
  Gerar documentos, Editar, Nova pasta, Corrigir em lote, Varredura, Planejamento, Impressões,
  Templates, Legislações e, por último, Login.
