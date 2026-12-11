# Handoff único — PASTAVISA

**Última atualização:** 19/08/2026 (BRT), após a faxina do Storage no PV-026
**Repositório:** `EsterSouza/pastavisa`
**Checkout oficial:** `C:\Saas\PASTAVISA`
**Branch:** `main`

Este é o único handoff operacional do PASTAVISA. Substitui o antigo `PASTAVISA_CONTEXT.md`; o
histórico anterior permanece recuperável pelo git.

---

## 1. Como usar este documento

Cada card é autossuficiente quando lido com as seções 2 e 3. Use uma task nova por card e não
refaça pesquisas que já estejam registradas, salvo quando um fato temporal precisar ser confirmado.

### Regras globais

1. Execute **um card por task**. Trabalho descoberto de outro card é registrado, não executado.
2. Antes de editar: `git fetch origin`, confirmar `main` e `git pull --ff-only origin main`.
3. Preserve tudo fora do card. Nunca use `git add -A`; faça staging somente da lista exata do card.
4. Todo card termina na `main`, sem PR:
   - implementar e testar;
   - commit de implementação e `git push origin main`;
   - executar e verificar as ações remotas previstas no card;
   - acrescentar `### Resultado — <data>` no card, com testes, evidência, ação remota, SHA e fora de escopo;
   - commit `docs: record <CARD> result` e novo push;
   - confirmar `origin/main`, worktree e deployment quando aplicável.

   **Não use `[skip ci]`.** Nunca funcionou neste projeto e era enganoso por parecer funcionar. Desde
   o PV-020 (`2826545`), quem decide é o **caminho do arquivo**: commit que toca só `docs/**` ou `*.md`
   não gera build; qualquer outro caminho gera. Ver `scripts/vercel-ignore-build.js`.

   Ao conferir na Vercel: um commit de docs **ainda cria** um registro de deployment, em estado
   `CANCELED` e sem build. `CANCELED` significa que o filtro atuou corretamente — não é falha. Se um
   commit de docs aparecer como `READY`, aí sim algo regrediu.
5. Push, deploy, migrations, usuários QA e firewall descritos no card estão autorizados como parte
   dele. Não ampliar a ação remota além do texto do card.
6. Nunca registrar `.env`, tokens, senhas, service role, URLs assinadas, credenciais, dados de
   clientes ou configuração sensível em commit, handoff, log ou screenshot.
7. O planner comercial é público e sem login. Contas Supabase são somente internas/QA.
8. A interface pública não usa `IA`, `inteligência artificial`, `template`, `prompt` ou `modelo de
   linguagem`, nem afirma que cálculo automatizado foi feito manualmente. Texto oficial:
   **“Pré-planejamento comercial provisório, sujeito à validação da equipe técnica.”**
9. O planner não persiste texto, planejamento, PDF, lead ou dados pessoais.
10. Ao encerrar cada card, remova somente artefatos temporários sem valor de continuidade:
    screenshots e imagens de QA, PDFs/DOCXs de teste, `test-results`, `playwright-report`, coverage,
    logs, `.next` e caches do card. Registre o que foi removido. Não apagar arquivos rastreados,
    ativos oficiais, manual de marca, dados reais, backups ou `node_modules` enquanto ainda for útil.
    Resolva e confira o caminho absoluto antes de limpeza recursiva.
11. **Nada relevante vive só na conversa.** Se durante um card você descobrir escopo que falta, uma
    premissa errada, um risco novo ou uma recomendação, isso vai para o handoff **no mesmo commit** —
    no painel da seção 4.2, no card correspondente, ou como card novo. Dizer no chat e não salvar é a
    falha que produziu o problema de leitura corrigido em 17/08: o PV-005 tinha 4 itens pendentes que
    existiam apenas em conversa, e por isso parecia concluído.
12. **Card entregue pela metade é registrado como `Parcial`, com o que falta nomeado.** Nunca marque
    um card como concluído porque ele tem commit. O vocabulário obrigatório está em **4.1**, e todo
    card parcial leva um bloco `> **Estado: PARCIAL**` logo abaixo do próprio cabeçalho.
13. Quando um card **não puder** ser executado como escrito, não o adapte por conta própria: registre
    a premissa que falhou, pare, e abra o card sucessor com o escopo real. Precedente: PV-013 → PV-019.

### Modelos

| Modelo | Uso recomendado |
|---|---|
| `gpt-5.6-sol` alto/xhigh | RLS, Auth/RBAC, migrations, OOXML/DOCX, segurança, regras sanitárias e homologação. |
| `gpt-5.6-terra` médio/alto | Handoff, testes, UI especificada, refatoração visual e componentes. |

A Ester troca o modelo no seletor; o agente nunca afirma ter feito essa troca.

---

## 2. Estado verificado em 17/08/2026

Esta seção substitui a auditoria de 08/08/2026, que ficou desatualizada. Todos os números abaixo
foram medidos nesta data, contra o checkout, o Supabase de produção e a Vercel.

### 2.1 Checkout, Git e produção

Medido em 19/08/2026, **após** a entrega parcial do PV-012.

- Checkout fora do OneDrive em `C:\Saas\PASTAVISA`; worktree **limpo**.
- `HEAD = main = origin/main = bfed01f731027f3ea9f0d8001c7f021f0deb2b95`. O commit do PV-012 é
  `01b3de2`; a `main` andou duas vezes por cima dele **durante** a execução deste card, porque outra
  sessão trabalha no mesmo checkout. Fato a levar em conta em todo card daqui em diante: `git fetch`
  no começo não basta, é preciso conferir de novo antes de cada commit.
- Remoto: `https://github.com/EsterSouza/pastavisa.git` (repositório **público**).
- Vercel: projeto `pasta-visa` (`prj_3hksb7xOH6gQbc2lnOsKpFOsHYUa`, team `estersouzas-projects`).
  Deployment de produção do PV-012: `dpl_FjKvKGFX9a122dEbpSVMvyadUxqR`, commit `01b3de2`,
  `READY`, alias `pastavisa.vercel.app`. **Repositório, `origin` e produção estão no mesmo SHA.**
  Um commit empurrado junto com outro não ganha deployment próprio — só o `HEAD` do push deploya.
- **Rollback:** o `READY` de produção imediatamente anterior é `dpl_jfUYckDGE7J3oy8mA2vD2cLRuUjg`,
  commit `35041fa`. Painel da Vercel → `pasta-visa` → **Deployments** → **Instant Rollback**, que
  reaponta o alias sem novo build. Não desfaz migration nem dado.
- `TreinaVISA - Manual de Marca 2.0.pdf` continua na raiz, local e ignorado por `/*.pdf`.
- O projeto declara Node `22.x` em `engines`; a máquina usa Node `v25.8.0`, o que faz o `npm` emitir
  `EBADENGINE` em qualquer instalação. É divergência **só do ambiente local**. Continue usando o build
  como evidência; não há card por isso.
- **Configuração de Node da Vercel divergente, sem efeito hoje.** O projeto na Vercel está com
  `nodeVersion: "24.x"`, enquanto o `package.json` declara `22.x`. Pela documentação da Vercel,
  `engines.node` no `package.json` **sobrepõe** a configuração do projeto, então produção roda `22.x`
  e não há divergência real. O `24.x` é configuração morta que passaria a valer se alguém removesse o
  `engines` — vale saber, não vale card.

**Correção de um registro anterior desta seção.** A versão anterior afirmava que os três apontavam
para `c702ec3` (10/08). Estava desatualizada: `origin/main` já estava em `536e055` e o PV-004 **já
estava em produção** antes de qualquer ação de hoje. Nenhum trabalho ficou fora do git em momento
algum; o que faltava era o handoff acompanhar os pushes.

**Achado novo — `[skip ci]` não impede deploy.** Os commits `99e97bc` e `536e055`, ambos marcados
`[skip ci]` e sem uma linha de código, **geraram deployment de produção** (`dpl_Fm5dc9tp…` e
`dpl_8tjBFone…`). A convenção que o handoff assume — "commit de docs não mexe em produção" — é falsa
neste projeto. Consequência prática: todo registro no handoff redeploya a produção, e a coluna
"Produção" da seção 6 registrou "nenhuma ação remota" em casos onde houve deploy. Ver PV-020.

### 2.2 Código e qualidade

| Item | Estado em 19/08/2026 |
|---|---:|
| Páginas `page.tsx` | 9 (`(internal)` 8, `(public)` 1) |
| Rotas API `route.ts` | **38** (ver nota abaixo) |
| Modelos em `prisma/schema.prisma` | 8 |
| Migrations Prisma | 13 |
| Migrations Supabase versionadas | 7 |
| Stack | Next.js 14.2.35, React 18, Tailwind 3.4.1, Prisma 7.8 |
| Testes Vitest | **35 arquivos, 250 testes** |
| Specs E2E (Playwright) | 3 arquivos, 26 testes (17 rodam sem conta QA) |
| Testes | Vitest, **27 arquivos / 169 testes, todos aprovados** |
| `npx tsc --noEmit` | aprovado, sem erros |
| `npm run lint` | aprovado, 0 erros e 0 avisos |
| `npm run check:deploy` | concluído sem falhas |
| `npm run build` | aprovado |

Todas as 38 rotas declaram `runtime = "nodejs"` e `dynamic = "force-dynamic"`. Não há `TODO`,
`FIXME` ou `HACK` no código de aplicação.

**Nota sobre a contagem de rotas, porque este número já esteve errado.** A auditoria de 17/08 mediu 37
e o handoff nunca atualizou depois disso. O PV-004 acrescentou
`app/api/pastas/[id]/uploads-corrigidos/preflight/route.ts`, levando o total a 38 sem que a tabela
mudasse. O PV-019 removeu `app/api/pastas/teste/route.ts`, voltando a 37 — número que coincidia com o
antigo **por acidente**. O PV-005 acrescentou
`app/api/pastas/[id]/uploads-corrigidos/[uploadId]/restaurar/route.ts`. Movimento real: 37 → 38 → 37 →
**38**. Ao mexer nesta linha, **conte**, não copie:
`Get-ChildItem -Path app -Recurse -Filter route.ts`.

**Dependências — estado após o PV-013 parcial:** `npm audit` informa **17 vulnerabilidades —
4 moderadas, 13 altas e 0 críticas**.

| Severidade | 08/08 (baseline) | 17/08 antes do PV-013 | 17/08 agora |
|---|---:|---:|---:|
| crítica | — | 1 | **0** |
| alta | — | 13 | 13 |
| moderada | — | 5 | 4 |
| **total** | — | **19** | **17** |

- **Crítica: resolvida.** Era `xmldom@0.1.31` (`CVE-2021-21366`, sem correção disponível), que entrava
  exclusivamente por `docxtemplater-image-module-free@1.1.1` — declarado em `package.json` e importado
  em lugar nenhum. Removido em `5e446e8`. Levou junto uma moderada do mesmo pacote. **Nada mais no
  grafo depende de `xmldom`**; o `docxtemplater` em uso usa o `@xmldom/xmldom`, pacote distinto.
- **Altas com correção por major (13, nenhuma tratada):** `next` (→16, mais de 20 CVEs incluindo SSRF,
  cache poisoning e XSS no App Router), `eslint-config-next` (→16), `sharp` (→0.35.3, CVEs do libvips).
- **Altas com correção compatível:** `brace-expansion`, `fast-uri`, `js-yaml`, `deepmerge-ts`,
  `@prisma/config`, `prisma`, `hono`, `postcss`. Ver PV-014.

Scripts: `dev`, `build`, `start`, `check:deploy`, `backup:local`, `migrate:local-to-supabase`,
`migrate:storage-to-supabase`, `repair:docx`, `lint`, `sync:templates`, `test`, `test:run`,
`test:watch`.

### 2.3 Supabase de produção

Projeto: `pastavisa`, ref `imywcumdngkzkeszvyxv`, região `sa-east-1`, Postgres 17, `ACTIVE_HEALTHY`.

| Objeto | 08/08/2026 | 17/08/2026 |
|---|---:|---:|
| `Template` | 295 | **297** |
| `Pasta` | 6 | 6 |
| `Legislacao` | — | 82 |
| `DocumentoGerado` | — | 405 |
| `DocumentoUpload` | — | 148 |
| `storage.objects` | 1.236 | **1.410** |
| `auth.users` | 0 | **2** (1 `admin`, 1 `operador`, zero sem papel) |

**PV-002 e PV-003 estão comprovados em produção**, o que a seção 4 antiga ainda registrava como
pendente:

- `information_schema.role_table_grants` para `anon` e `authenticated` no schema `public` retorna
  **zero linhas** — nenhuma tabela é alcançável pelo navegador.
- Todas as tabelas de negócio estão com **RLS ativa e zero policies** (negação total; apenas a
  service role passa). O Advisor classifica isso como `INFO`, não como risco — é o desenho pretendido.
- `hotmart_vendas` e `manychat_leads` foram apagadas em 14/09/2026: o ERP recebe Hotmart e ManyChat,
  as Edge Functions que gravavam nelas foram removidas e os dados ficaram em planilha de backup.
- Existem exatamente 2 contas, ambas com papel válido em `app_metadata.role`.

**Único achado de segurança aberto no Supabase:** o Advisor reporta `WARN
auth_leaked_password_protection` — a verificação contra HaveIBeenPwned está desligada. Ver PV-014.

### 2.4 Auth e fronteira pública

- `lib/session-auth.ts` foi removido; Basic Auth não existe mais.
- `middleware.ts` usa `updateSession` (Supabase SSR) + RBAC. O matcher exclui apenas
  `_next/static`, `_next/image`, `brand/` e `favicon.ico`.
- `isPublicPath` libera: `/login`, `/api/auth/*`, `/api/health`, `/planner*`,
  `/api/planejamento-comercial/analisar` e `/api/planejamento-comercial/pdf`.
- `isAdminOnlyPath` cobre `/templates`, `/legislacoes`, `/api/templates`, `/api/legislacoes`.
- `requireAdmin()` protege o `DELETE` no handler em 5 rotas; `check:deploy` audita que **toda** rota
  com `DELETE` tenha essa proteção.
- **Rotas públicas declaradas mas inexistentes:** `/planner` e `/api/planejamento-comercial/pdf`
  estão liberadas no middleware e na regra WAF, mas os arquivos não existem — hoje retornam 404.
  Pertencem ao PV-009 e não são vazamento.

### 2.5 O que existe e o que não existe

Verificado por inspeção de arquivos, para não refazer pesquisa:

| Entrega | Arquivos | Estado |
|---|---|---|
| Motor sanitário do planner | `lib/commercial-planner/*` (12 módulos) | Existe |
| API pública de análise | `app/api/planejamento-comercial/analisar/route.ts` | Existe |
| Supabase Auth | `lib/supabase/{browser,server,middleware}.ts`, `lib/auth/authorization.ts` | Existe |
| Design system | `docs/DESIGN.md`, `components/{brand,shell,theme,ui}` | Existe |
| Preflight DOCX | `lib/docx-replacement-plan.ts`, rota `preflight` | Existe (PV-004, 17/08) |
| Fluxo visual de correção | rota `restaurar`, 5 etapas em `corrigir-lote/page.tsx` | Existe (PV-005, 17/08) |
| Planner público e PDF | `app/(public)/planner/page.tsx`, rota `pdf`, `render-pdf.ts`, `withdrawal.ts`, `pdf-lib` | **Existe** (PV-009, `8a0aa23`) |
| Kit de UI interno | `components/ui/{Button,Surface,Status,Field,ConfirmDialog,useDialogKeyboard,text}` | **Existe** (PV-010, `b7789c1`) |
| E2E | `tests/e2e/`, `playwright.config.ts`, `scripts/check-public-boundary.mjs` | **Ausente** (PV-012) |

### 2.6 Correção de documentos prontos — risco técnico atual

- UI: `app/(internal)/pasta/[id]/corrigir-lote/page.tsx` (5 etapas).
- Aplicação: `app/api/pastas/[id]/uploads-corrigidos/aplicar/route.ts` e
  `lib/header-footer-replace.ts`.
- Restauração: `app/api/pastas/[id]/uploads-corrigidos/[uploadId]/restaurar/route.ts`.
- A rota processa **um documento por chamada** (o cliente faz o laço), com `maxDuration = 60`.
- **Resolvido pelo PV-004 em 17/08:** existe preflight, existe trava de hash 409, e o motor
  preserva a estrutura do Word em vez de concentrar o parágrafo no primeiro run.
- **Resolvido pelo PV-005 em 17/08 — restauração.** A base de cada correção continua sendo
  `doc.outputPath || doc.uploadPath`, ou seja, correções seguem **cumulativas sobre a saída anterior**.
  A diferença é que agora existe caminho de volta: `restaurar` devolve o documento ao upload original
  ou a qualquer versão intermediária, criando uma versão nova em vez de apagar — restaurar também é
  reversível.
- **Resolvido pelo PV-005 em 17/08 — trava de hash.** A UI passou a analisar antes de aplicar e a
  enviar `hashOrigem`. Rodada com pares **não pode** ser aplicada sem análise válida; rodada só de logo
  dispensa, porque não há o que contar. `hashOrigem` segue opcional na rota, para não quebrar chamada
  programática, mas o caminho da UI sempre o envia.
- **Resolvido pelo PV-005 em 17/08 — alvo da logo.** `replaceLogoInHeadersAndFooters` passou a
  percorrer só as partes que o corpo referencia por `sectPr`, a considerar só imagens efetivamente
  desenhadas, e a preferir a que está em célula de tabela. O redimensionamento foi restringido ao
  desenho da logo — antes esticava qualquer outra imagem da mesma parte.
- **Resolvido em 17/08 — tamanho da logo, na terceira tentativa.** A regra hoje: a logo nova **não pode
  passar da altura que o desenho substituído já ocupava**. A faixa do cabeçalho está dimensionada para a
  imagem que está ali, então reaproveitar essa altura mantém o cabeçalho do tamanho que é. Vale o menor
  entre essa altura, um teto de linha com `w:hRule="exact"` e — só na falta de `<wp:extent>` utilizável —
  1,9 cm. A largura da célula segue limite duro. Entregue em `bd6de08`. Ver 4.7 para as duas tentativas
  anteriores, que erraram.
- **Erro meu, corrigido no mesmo dia: `<w:trHeight>` não é teto por padrão.** O commit `d90d7dc` leu
  `<w:trHeight>` como altura máxima. Ele significa duas coisas opostas conforme o `w:hRule`: com
  `exact` a linha tem aquela altura e o Word corta o excedente, então é teto legítimo; com `atLeast`
  — **o padrão quando o atributo está ausente** — é altura *mínima* e a linha cresce com o conteúdo.
  Nos três documentos reais medidos a linha declara `<w:trHeight w:val="419"/>` sem `hRule`, isto é
  0,74 cm de mínimo, enquanto a logo tem 1,90 cm de altura: `d90d7dc` teria **encolhido a logo a um
  terço**, o oposto da reclamação que originou a mudança. Corrigido em `1b89a59`, com teste por valor
  de `hRule` incluindo o caso do atributo ausente.
- **Geometria real medida, e ela é bem diferente da estimada.** Em três documentos de uma pasta de
  cliente, a célula da logo tem **2,74 a 3,24 cm** — não os 8 cm que eu havia suposto. A logo sai com
  2,00 cm, ou seja **67% a 79%** da largura útil, e não os 26% da estimativa sintética. Preencher a
  largura custaria **0,50 a 0,94 cm** de altura de cabeçalho. Ver 4.7.
- **A largura da célula segue limite duro**, porque passar dela alarga a tabela do cabeçalho.
- **Smoke em documento real de cliente — 17/08.** A Ester forneceu três `.docx` de uma pasta em
  apreciação (POP, planilha de rastreabilidade e plano de contingência) direto do disco dela. O motor
  rodou sobre os três: **3/3 saíram `.docx` válidos**, e em todos a contagem do preflight bateu
  **exatamente** com a aplicada. Substituições atravessaram corpo, cabeçalho e rodapé; o par ausente na
  planilha foi corretamente relatado como "não encontrado" sem alterar o arquivo. **Nada foi gravado no
  OneDrive** — as saídas ficaram só no scratchpad, e foram entregues à Ester para abrir no Word.
- **O que este acervo não conseguiu exercitar.** Os três documentos têm **uma única imagem** e **zero
  partes de cabeçalho órfãs**. A correção de alvo da logo (`c4a785f`) é real, mas não teria mudado nada
  nestes arquivos — mesma conclusão que o smoke do PV-004 já havia registrado sobre o raio de alcance
  ser mais estreito do que a expectativa inicial. Para exercitá-la é preciso documento com foto no
  cabeçalho além da logo, ou com parte órfã de revisão anterior.
- **Fechado em 17/08 — inspeção no Word aprovada pela Ester.** Ela abriu os três documentos corrigidos
  reais e confirmou o cabeçalho ("agora tá certo o cabeçalho"). É a evidência que faltava desde o
  PV-004: documento corrigido pelo motor novo, aberto no Word, com a logo na caixa certa. **Isto encerra
  a ressalva de PV-004 e PV-005.**
- **O que ainda não tem confirmação visual** é o caso de documento com **mais de uma imagem** no
  cabeçalho, ou com parte órfã: o alvo da logo está provado por teste unitário, e o acervo inspecionado
  não tinha esse formato. Não é ressalva de card — é a próxima oportunidade de verificação, quando
  aparecer um documento assim.
- **Storage de produção segue inacessível daqui.** O bucket `pasta-visa` é privado e a
  `SUPABASE_SERVICE_ROLE_KEY` não está no `.env.local` deste checkout — 148 `DocumentoUpload` e 297
  `Template` em produção, inalcançáveis. Ler credencial de outro projeto no disco foi bloqueado, e com
  razão. Documento vindo do disco da Ester é o caminho que funcionou.
- Em erro, a rota responde **HTTP 200** com `status: "erro"` no corpo. É intencional para o laço do
  cliente; qualquer monitoramento externo precisa saber disso.

### 2.7 Modelos de IA em uso

`lib/ai.ts` chama a API Anthropic em 5 pontos, sem `temperature`, `top_p` ou `thinking`:

| Linha | Modelo | Uso |
|---|---|---|
| 46 | `claude-sonnet-4-5-20250929` | Motor sanitário do planner (`runCommercialPlannerAnalysis`) |
| 173 | `claude-haiku-4-5-20251001` | `extractClienteData` |
| 339 | `claude-haiku-4-5-20251001` | `extractClienteDataFromElaboracaoText` |
| 400, 955 | `claude-haiku-4-5-20251001` (padrão) | `adaptTrecho`, `processAdaptBlock` |

`claude-haiku-4-5` continua sendo modelo **atual** — não há nada a fazer nesses quatro pontos.
`claude-sonnet-4-5` é legado, ainda ativo e sem data de aposentadoria anunciada. Ver PV-016.

### 2.8 Artefatos locais fora do git

Não rastreados e sem valor de continuidade: `.pv008-dev.log`, `.pv008-dev.err.log`,
`tsconfig.tsbuildinfo`, `.next/` e o diretório vazio `entregas/templates-subcisao` (criado em
16/08/2026, sem conteúdo e sem card correspondente). Ver PV-017.

### 2.9 Login e arquivos por env (dois mundos) — 08/12/2026

> **Estado: em PR, não publicado.** Branch `claude/auth-e-storage-por-env`. Entrou por PR, e não
> direto na `main`, a pedido do Michel (a saída do Supabase é conduzida pela infra). Substitui o
> PR #1 (`migra-para-infra`), que trocava o Supabase de vez e tirava o app da Vercel.

O app continua na Vercel e passa a escolher o login e os arquivos por env:
`AUTH_PROVIDER=supabase|keycloak` e `FILE_STORAGE_DRIVER=supabase|s3`. **Sem as envs novas, nada
muda:** produção segue no Supabase. O contrato das envs está em
[`login-e-arquivos-por-env.md`](login-e-arquivos-por-env.md).

O que ainda não foi feito nem verificado:

- nenhum teste contra o Keycloak e o Garage de verdade: só testes unitários, lint, typecheck e
  build. A primeira prova é a homologação na Vercel, com as envs novas;
- o CORS do bucket `pastavisa` para o upload direto (`PUT` com `Content-Type`) é da infra;
- os scripts `sync:templates`, `migrate:*` e `audit-storage-orphans` continuam só para o Supabase;
- `tests/e2e` não cobre o login pelo Keycloak;
- a seção 2.3 e o `DEPLOYMENT.md` ainda descrevem só o Supabase.

Achados de passagem, que já estavam assim na `main` e ficaram como estavam:

- `npm run check:deploy` reprova `app/api/formulario/[token]/arquivo/route.ts` ("deve proteger
  DELETE no handler"): a rota é pública por token e o auditor espera `requireAdmin`;
- `tests/ui/commercial-planner.test.ts` falha em 4 testes (não acha o rótulo "nome do cliente").

---

## 3. Contexto técnico e decisões consolidadas

### 3.1 Fluxo existente

1. `/pasta/nova` recebe PDF do forms.app e DOCX “Documentos em Elaboração”.
2. `/api/extrair` salva, extrai o DOCX, envia o PDF em base64 e aplica fallbacks determinísticos.
3. `/api/extrair/confirmar` cria `Pasta` e `DocumentoGerado[]` e associa templates ativos.
4. `/pasta/[id]/editar` revisa cadastro, responsáveis, operação, resíduos e logo.
5. `/pasta/[id]/processar` seleciona templates, legislações e equipamentos e chama `/api/gerar`.
6. `lib/generator.ts` substitui variáveis, processa blocos especiais, logo, referências e versões.

Preservar: PDF como documento base64; fallback determinístico da lista; referências Storage
`supabase://bucket/path`; mensagens de erro que nomeiam arquivo, logo, transformação, upload ou banco.

### 3.2 Dados

- `Pasta`: cliente, responsáveis, estrutura, serviços, equipe, equipamentos, insumos, resíduos,
  arquivos e logo.
- `DocumentoGerado`/`DocumentoVersao`: geração final e histórico.
- `DocumentoUpload`/`DocumentoUploadVersao`: documentos prontos corrigidos.
- `Template`/`TemplateVersao`: catálogo interno e histórico.
- `Legislacao`: referências federal, estadual e municipal.

Schemas SQLite/Postgres: `prisma/schema.prisma` e `prisma/schema.supabase.prisma`. Mudança de modelo
deve manter os dois e migrations quando o card exigir.

### 3.3 Regras sanitárias do planner

- Um cliente por análise; nunca transportar dados entre pedidos.
- Usar somente procedimentos explícitos.
- Produto, marca, ativo, indicação, equipamento ou etapa não é procedimento automaticamente.
- Selecionar o conjunto mínimo operacional de POPs, TCLEs, fichas e registros.
- Mapa interno por técnica: cobertura exata, base personalizável, família equivalente ou novo documento.
- TCLE amplo só absorve específico sem diferença material de risco/consentimento.
- Esterilização só entra com reutilização, processamento e autoclave confirmados.
- Catálogo, IDs, scores, prompts e classificação de cobertura nunca chegam ao navegador.

### 3.4 Planner e preço

`POST /api/planejamento-comercial/analisar` receberá cliente, município/UF, procedimentos,
reutilização, autoclave, equipamentos opcionais e formato. Retornará token assinado de duas horas,
procedimentos, documentos públicos, alertas e resumo. `POST /api/planejamento-comercial/pdf` validará
o token e recalculará no servidor.

- Digital: R$ 597.
- Preto e branco + digital: R$ 797.
- Colorida + digital: R$ 957.
- Adicional por volume de **documentos**: `ceil(max(totalDocumentos - 100, 0) / 50) * R$ 100`.
- 101–150 documentos = +R$100; 151–200 = +R$200; 201–250 = +R$300.
- Prazo base: 15 dias úteis; acima de 100 documentos, sujeito à confirmação técnica.

A contagem é de documentos porque é o documento que dá trabalho de elaborar. Contar procedimento faria o
adicional nunca disparar: clínica com mais de 100 técnicas declaradas não existe, enquanto passar de 100
documentos é comum — a base obrigatória sozinha já traz cerca de 35. O comercial pode retirar procedimentos
para derrubar os documentos que dependem só deles e voltar a 100. O planner não cria pasta, lead, histórico,
pagamento ou envio automático.

---

## 4. Mapa dos cards

Estado revisado contra o código e a produção em 17/08/2026, após a entrega parcial do PV-013.

### 4.1 Como ler o estado de um card

O vocabulário abaixo é **obrigatório** e existe porque a versão anterior desta seção não distinguia
"entregue" de "entregue pela metade" — o PV-005 aparecia com commit na seção 6 e parecia pronto,
sendo que só um pedaço dele foi feito.

| Estado | Significa |
|---|---|
| **Concluído** | Todo o escopo do card foi entregue e comprovado. Nada em aberto. |
| **Concluído com ressalva** | O escopo do card foi entregue, mas o efeito prático depende de outro card. O card não volta à fila. |
| **Parcial** | Só parte do escopo foi entregue. O que falta está **nomeado** na coluna, e o card **continua na fila**. |
| **Pendente** | Não começado, e as dependências estão satisfeitas — pode entrar agora. |
| **Bloqueado** | Não começado e com dependência não satisfeita. Não entra na fila até a dependência cair. |

Regra: **um card com commit não é automaticamente um card concluído.** A seção 6 registra commits; é
esta seção que diz se o card fechou.

### 4.2 Painel de estado — todos os cards

| Card | Entrega | Estado | O que falta / ressalva |
|---|---|---|---|
| PV-000 | Checkout e handoff único | Concluído | — |
| PV-001 | Fundação de testes | Concluído | — |
| PV-002 | Fechamento de tabelas expostas | Concluído | — |
| PV-003 | Supabase Auth, papéis e QA | Concluído | — |
| PV-004 | Motor seguro de substituição DOCX | **Concluído** | Ressalva encerrada em 17/08: a trava de hash passou a ter efeito com o PV-005, e a Ester abriu documento corrigido no Word e aprovou. |
| PV-005 | Fluxo visual de correção | **Concluído** | Entregue em `2a31f1e`, `c4a785f`, `6cb4eee`, `1b89a59`, `bd6de08`. Ressalva encerrada: inspeção no Word aprovada pela Ester em 17/08 — ver 4.3. |
| PV-006 | Motor sanitário do planner | Concluído | — |
| PV-007 | API pública, preço e proteção | Concluído | — |
| PV-008 | Manual de marca e design system | **Concluído** | Ressalva encerrada em 18/08 pelo PV-018: zoom de 200% e ordem de teclado medidos em produção. |
| PV-009 | Planner público e PDF | **Concluído** | Entregue em `8a0aa23`, publicado em `5f9b3ac`, deployment READY e smoke ponta a ponta em produção. Registrada uma ressalva de processo, não de escopo: o MCP DesignMD recusou as duas tentativas com 429 (cap diário do plano grátis), então o design saiu de `docs/DESIGN.md` e do manual. |
| PV-010 | Redesign interno principal | **Concluído** | Entregue em `b7789c1`. As seis páginas usam o kit `components/ui`. Sem ressalva de escopo; a inspeção visual autenticada continua sendo da Ester, porque o checkout local não tem Supabase configurado. |
| PV-011 | Redesign de templates e legislações | **Concluído** | Entregue em `6b2c0dc`, deployment `dpl_GtXkWCseKsP6dTVdo9Mg6oYwo3Ew` READY em `pastavisa.vercel.app`. Reaproveitou o kit `components/ui` do PV-010. |
| PV-012 | E2E, segurança e homologação | **Parcial** | Entregue em `01b3de2`: Playwright, auditoria de fronteira, smoke anônimo e caminho completo do planner comprovados em produção. Falta a rodada autenticada — operador, admin e ciclo da pasta QA —, que exige conta QA. Virou **PV-025**. |
| PV-013 | Rota de teste e dependência crítica | **Parcial, encerrado** | Módulo de imagem removido (`5e446e8`, crítica 1→0). O achado da rota de teste foi entregue pelo **PV-019**. Não volta à fila. |
| PV-014 | Senha vazada e vulnerabilidades | Pendente | **Desbloqueado hoje**: a dependência era o PV-013, e a parte de dependências dele foi entregue. |
| PV-015 | Superfície de `/api/health` | Pendente | Independente; cabe em qualquer janela. |
| PV-016 | Modelo do motor sanitário | Pendente | P3 especulativo. `claude-sonnet-4-5` segue ativo. |
| PV-017 | Limpeza de artefatos locais | **Parcial** | `.next` e `tsconfig.tsbuildinfo` já removidos. Faltam `.pv008-dev.log`, `.pv008-dev.err.log` e a pergunta à Ester sobre `entregas/templates-subcisao`. |
| PV-018 | Aceite de acessibilidade do PV-008 | **Concluído** | Entregue em `80b3bf4`. Fechou três defeitos anteriores ao PV-010: contraste do anel de foco no tema escuro, token sem espaço estourando a página e alvo de checkbox. |
| PV-021 | Aceitar pendência de dado faltante | Pendente | Pedido da Ester em 18/08. Leva junto a correção do rótulo "Bloqueia", que anuncia impedimento inexistente. |
| PV-022 | Identificação e concordância no template | Pendente | Pedido da Ester em 18/08. CPF no lugar de CNPJ, gênero e categoria profissional. Dependência (PV-011) satisfeita em 18/08. |
| PV-019 | Remover fluxo de pasta de teste | **Concluído** | Rota e UI removidas em `a12064d`. Zero pastas de teste no banco. Smoke autenticado fechado em 19/08 pelo PV-025, e ele corrigiu a previsão do card: a resposta é **405**, não 404, porque `/api/pastas/teste` casa com o segmento dinâmico `[id]`. Nenhuma pasta é criada, que era o que importava. |
| PV-020 | `[skip ci]` não impede deploy | **Concluído** | `ignoreCommand` por diff de caminho em `2826545`. `[skip ci]` sai das convenções. |
| PV-023 | Base unificada de legislação | **Concluído** | Entregue em `20c2529`, `e048f48`, `1e124ab`. O seed virou projeção de `@visa/legislacao` (47 → 119 atos). Falta só sincronizar a produção do InspecVISA, que é card de lá. |
| PV-024 | Link do planner para o comercial | **Concluído** | Campo de cópia no menu interno (`d378356`). Não virou item de navegação: `/planner` é público e sem login. |
| PV-025 | Rodada autenticada de homologação | **Concluído** | Duas rodadas em 19/08: local (25/25) e contra produção (26/27, o resto é a análise paga). Papéis e ciclo da pasta verdes; limpeza conferida no banco e no Storage de produção. Achado: a conta QA do PV-003 nunca teve senha utilizável e foi substituída. O smoke do PV-019 entrou medindo **405** — o card previa 404 e estava errado. Rotação de credenciais: decisão da Ester, registrada no card. |
| PV-026 | Limpeza e retenção do Supabase Storage | **Parcial** | **P1 custo.** Em 19/08: faxina (bucket de 713,1 MB para 534,7 MB) **e** as duas torneiras fechadas — o arquivo passa a sair junto com a linha. Falta decidir a retenção de `output/` (426,9 MB), a terceira torneira (`DELETE /api/templates/[id]`) e a varredura do que nasce órfão em `/api/extrair`. |
| PV-027 | Teto do planner é por IP, não por atendimento | Pendente | Achado no PV-012. Equipe atrás de um mesmo IP divide 10 requisições a cada 5 minutos. |
| PV-036 | Formulário próprio: dados, gravação e link da cliente | **Parcial** | Código e testes prontos em 03/12 (`f0fd094`) e publicado em 03/12 (`74389f8`, Vercel `success`). Tabela `FormularioCliente` criada no Supabase de produção no mesmo dia, com RLS ligada e zero privilégio para `anon`, `authenticated` e `service_role` (em 03/12 a produção ainda gravava no Supabase; a saída para o servidor do Michel não tinha acontecido). Falta: a Ester confirmar as decisões 2 e 3 e o limite global no firewall. A tela da cliente (PV-037) foi publicada em 03/12 (`4a8f3b6`, Vercel `success`). |
| PV-037 | Formulário próprio: tela da cliente | Publicado | Publicado em 03/12/2026 (`4a8f3b6`, Vercel `success`); busca Anvisa conferida em produção no mesmo dia (link de teste `teste8f34b0cfa1f4fed2`, vence em 10/12). CPF da compra e trava depois do envio em 03/12 (seção do PV-037). |
| PV-038 | Formulário próprio: ligar à produção e aposentar o forms.app | **Parcial** | Publicado em 04/12 (`05e7814` PastaVISA, `3544e6c` Formulários): "Trazer do Formulários" no planejamento e pasta ligada à resposta. Faltam checagens da seção 5, retenção e aposentar o forms.app após uma pasta real. |
| PV-039 | Aparelhos pela consulta Anvisa do InspecVISA | Bloqueado | Falta decidir onde mora a consulta e como o PastaVISA a chama. |
| PV-040 | Termo próprio da cliente preservado na produção | Pendente | Seção 10 do handoff do formulário. |
| PV-041 | Indicação de uso do equipamento no planejamento | **Concluído** | Conferido com os manuais reais do Adorned V1.3 e do Ultramed MPT (`e3b3b10`, `6ccf3e3`). Região íntima e mucosa só valem se escritas no manual. Publicado em 03/12/2026. |
| PV-042 | Checagens de liberação: arquivo duplicado e Guia × entrega | **Concluído** | `8d89770`, publicado em 03/12/2026 (`c5e63f4`, Vercel `success`). |
| PV-043 | Registro de alteração depois da entrega | Pendente | Seção 10 do handoff do formulário. |
| PV-044 | Vendas da Pasta Personalizada vindas do ERP | Bloqueado | Aberto no PV-036. Depende do card 10308 do ERP (fila de vendas e marcação "enviada"). |
| PV-045 | Formulário próprio da pasta de Serviços de Alimentação | Parcial | Desbloqueado em 05/12: a Ana não muda nada. Publicado no Formulários em 05/12 (`823c33c`): formulário separado da Ana, com link `/pasta-alimentacao`, lista própria no painel e assinatura dela; as 17 seções da Ana e um bloco por tipo de serviço. A pasta da Ester não oferece alimentação e segue com a ILPI. 131 testes. Falta a leitura da Ana e a primeira cliente real. |
| PV-046 | Formulário da pasta personalizada de ILPI | **Parcial** | Publicado no Formulários em 04/12 (`5756ce6` e `4fc4b49`, segunda revisão). Falta a validação com a primeira cliente de ILPI. |
| PV-047 | Painel do Formulários: copiar link, editar e apagar resposta | **Parcial** | Publicado em 04/12 (`ab8f5fb`, coluna migrada antes). Apagar validado pela Ester em produção em 04/12. Falta copiar o link de uma cliente que parou no meio. |
| PV-048 | Formulários da cliente no celular | **Concluído** | Publicado em 04/12 (`be6f3e3`): campos e botões voltaram a 16 px (o CSS descartava a regra); links "Ir para…" maiores. Validado pela Ester no celular em 04/12: sem zoom ao tocar no campo. |
| PV-049 | Diagnóstico inicial da vistoria e da Consultoria 360º | **Publicado sem validação** | No ar desde 04/12 (`fbd064c` a `da4c8d4`, Formulários). Card aberto em 05/12. Doc da Ana comparado: alimentação fica de fora. Faltam as três decisões da Ester e a revisão dela. Decisão 1 tomada em 05/12: triagem própria de alimentação (PV-050). |
| PV-050 | Diagnóstico sanitário da vistoria de alimentação | **Publicado sem validação** | No ar desde 05/12 (`7bc7413`, Formulários) em `/triagem/vistoria-alimentacao`: o doc da Ana em 14 etapas (12 sempre visíveis), com assinatura da Ana. 116 testes. Falta a leitura da Ester e da Ana. |
| PV-051 | E-mail de entrega: abertura editável, entrega sem apreciação e aviso de backup | **Publicado sem validação** | Publicado em 07/12/2026 (`536d763`, `dpl_J9gPyx1JY7Qs6zadY4JdWtz6rb7T` `READY`). Depois, no mesmo dia, a entrega passou a travar até contar as páginas (`8cda2bb`, `dpl_5JiuWkTJRKpsdDZXGUqS1Mbbt3EE` `READY`). Falta a primeira entrega real de cliente que não respondeu a apreciação. |
| PV-052 | Pasta personalizada de clínica ou consultório odontológico | **Publicado sem validação** | Publicado em 07/12/2026: planner aceita odontologia e cirurgia (`6e633b3`, `dpl_DW3FywCDz4h9xsqW8Bnqu9Gm9DcD` `READY`); etapa Odontologia no Formulários (`cc91378`, `dpl_GmGspTTQpHtnhkzFnoEnzKv3dSm7` `READY`). Falta a leitura da Ester e a primeira cliente real. |
| PV-053 | Representante legal obrigatório nos diagnósticos | **Publicado sem validação** | Publicado em 07/12/2026 (`be97cfd`, `dpl_7nzZRkyjsjsACex6ZVPE2SoGtt6o` `READY`, Formulários): nome completo e CPF ou RG do representante travam o envio da vistoria, da Consultoria 360º e da vistoria de alimentação; rascunho aberto passa para a regra nova. 160 testes. Falta a primeira resposta real com a trava. |
| PV-054 | Aviso "Seus dados" (LGPD) nos formulários | **Publicado sem validação** | Publicado em 07/12/2026 (`b59ad05`, `dpl_AwB561RVFoeB2BzNBDm8wxAzLC2u` `READY`, Formulários): quadro com uso dos dados, não repasse, contato e link da política na tela de começo e na primeira etapa dos diagnósticos e da pasta. 160 testes. Falta a leitura da Ester em produção. |
| PV-055 | Link fixo reabre o formulário de quem fechou a página | **Publicado sem validação** | Publicado em 07/12/2026 (`db5197a`, `dpl_ENSMaZ3NaRxWjyTL4wfCvJKBc9Fw` `READY`; `e2f145b`, `dpl_CiLTze7q8Pxk55caTBEjPYxvtm2i` `READY`; `7b3f331`, `dpl_33LGz2R2vn6rRRcpdnDsunsAq1NU` `READY`, Formulários): diagnóstico reabre pelo mesmo e-mail, e o enviado abre só para leitura, com "Liberar para corrigir" no painel; pasta, pelo mesmo e-mail e CPF ou CNPJ. 161 testes. Falta uma cliente real voltando. |
| PV-056 | Resposta do Formulários chega ao PastaVISA na hora | **Publicado sem validação** | Publicado em 08/12/2026 (`4a5ab9b`, `dpl_BFUh4ZLxNh2hfp4pRAbkKsiPN6Nf` `READY`, Formulários): a fila de envio passa pelo `waitUntil` da Vercel e o painel entrega o pendente. Antes, respostas chegavam com até 21 h de atraso. 163 testes. Falta uma cliente real. |
| PV-057 | Etiquetas do PastaVISA, apagar na lista e limpar assinatura | **Publicado sem validação** | Publicado em 08/12/2026 (`7628d55` FichaVISA, `609fde6` PastaVISA, `dpl_FrMfuxkxuR8o9k4T7Cw4xGRxyMyM` e `dpl_WNQp6WpE9d3G3K2YTDwW3nz7cvnc` `READY`): "No PastaVISA" e "Em produção" na lista, Apagar na linha, "Limpar assinatura" sem envio em branco. 164 + 10 testes. |
| PV-058 | FichaVISA liga a cliente do link fixo à venda do ERP | **Concluído** | Publicado em 08/12/2026 (`c571c9c`, `dpl_Ho7LhEGANByjvaqMnh6hyyFWcEHd` `READY`, FichaVISA): ERP por `node:https` (o `fetch` levava 401) e nova tentativa ao abrir a lista. 164 testes. Validado pela Ester no mesmo dia. |
| PV-059 | Diagnóstico inicial separa invasivo cirúrgico e não cirúrgico | **Publicado sem validação** | Publicado em 09/12/2026 (`0f9f62b`, `dpl_CNLq4V1EwdBFY5L8Btmdc5m6aqv4` `READY`, FichaVISA): pergunta de marcar no Negócio, etapa Procedimentos, anestesia e sedação numa pergunta, planta ou medidas da sala, obra de quem amplia. 196 testes. |
| PV-060 | Pasta aceita foto, PDF e Word em todo campo, até 50 MB | **Publicado sem validação** | Publicado em 09/12/2026 (`c7be61e`, `7222387`, FichaVISA): cronograma da ILPI recusava Word; agora só logo, assinatura e etiqueta ficam fora. 198 testes. |
| PV-061 | Diagnóstico com pontos de atenção, Receita completa e baixar arquivos | **Publicado sem validação** | Publicado em 09/12/2026 (`b6ff94e`, `5fb8a8b`, FichaVISA). 203 testes. Falta o primeiro diagnóstico real lido e baixado. |

**Cards PV-036 a PV-043, abertos em 03/12/2026.** Vêm de `docs/formulario-proprio/HANDOFF-FORMULARIO-E-SGQ.md`
(commit `ddedb6f`), que é leitura obrigatória para todos eles. Os números PV-028 a PV-035 já foram
usados no repositório do Personalizador; por isso a numeração daqui salta para o PV-036. O painel
acima e a contagem abaixo não foram reconferidos desde 19/08 e não contam estes cards.

Contagem, sobre 28 cards: **18 concluídos**, **4 parciais** (PV-012, PV-013 encerrado, PV-017,
PV-026), **6 pendentes** (PV-014, PV-015, PV-016, PV-021, PV-022, PV-027), **0 bloqueados**.

**O PV-012 pode ser reavaliado.** Ele ficou Parcial só porque faltava a rodada autenticada, que é o
PV-025 e está concluído. Quem pegar o próximo card confere e fecha, se concordar.

**Correção de uma contagem anterior.** A versão de 17/08 registrava "13 concluídos, 3 parciais, 4
pendentes e 1 bloqueado". Contando as linhas daquela mesma tabela: 12 concluídos, 3 parciais, 5
pendentes e 1 bloqueado — 21 cards, que era o total correto na época. Os números acima foram contados
da tabela, não estimados.

O PV-013 está listado como parcial **encerrado**: não volta à fila, porque o resto dele foi entregue
pelo PV-019.

### 4.3 PV-005 — os quatro itens, e o que sobrou

Esta seção existia porque os quatro itens estavam sendo ditos em conversa e nunca salvos. Ficam
registrados aqui com o desfecho de cada um, em 17/08.

| Item | Estado | Onde |
|---|---|---|
| 1. Ligar analisar → aplicar e enviar `hashOrigem` | **Feito** | `6cb4eee` |
| 2. Passo de restaurar | **Feito** | `6cb4eee` |
| 3. Bug da logo — correção de código | **Feito** | `c4a785f` |
| 3b. Bug da logo — verificação visual | **Aprovada pela Ester** | 3 documentos reais, abertos no Word |
| 3c. Tamanho da logo — teto de altura | **Feito** | `d90d7dc` → `1b89a59` → `b5bd95d`; ver **4.7** |
| 4. Abrir um documento corrigido no Word | **Feito e aprovado** | 3 documentos reais, 17/08 — encerra a ressalva do PV-004 |
| (antecipado) Exclusão múltipla | Feito em 08/08 | `2a31f1e` |

**O que sobrou, e por que não posso fechar.** Os dois itens abertos são de inspeção visual em documento
real. Não existe `.docx` no repositório nem no disco local — o smoke de 900 documentos do PV-004 rodou
sobre acervo que não está aqui. Os testes unitários fixam *qual* arquivo de mídia e *qual* desenho são
tocados; eles não dizem como o cabeçalho fica na tela do Word. Fechar exige:

1. subir um `.docx` real pequeno no fluxo de correção, com logo em cabeçalho e, de preferência, uma
   segunda imagem que não seja logo;
2. rodar uma rodada com um par real e uma logo nova;
3. baixar a saída e **abrir no Word** — confirmar que abre sem aviso de conteúdo ilegível, que a logo
   trocou na caixa certa e que a outra imagem não mudou nem de arquivo nem de tamanho;
4. usar **Restaurar original** e confirmar que a versão anterior continua baixável.

Se preferir, mande um documento e um par e eu gero a saída para você só abrir.

### 4.4 Fila de execução recomendada

Critério: risco vivo primeiro, depois valor de negócio, depois dívida. Dentro disso, o que é barato e
destrava leitura futura vem antes do que é caro.

PV-019, PV-020, PV-005, PV-009, PV-010 e PV-011 saíram desta fila. **Não há mais nenhum P0 aberto nem
card bloqueado.**

| # | Card | Entrega | Prioridade | Esforço | Modelo | Depende de |
|---|---|---|---|---|---|---|
| 1 | PV-026 | Retenção de `output/` e as duas torneiras restantes | P1 custo | médio | gpt-5.6-sol | decisão da Ester sobre retenção |
| 2 | PV-014 | Senha vazada e vulnerabilidades | P1 segurança | médio | gpt-5.6-sol | — (livre) |
| 3 | PV-021 | Aceitar pendência de dado faltante | P2 produto | médio | gpt-5.6-terra | — |
| 4 | PV-015 | Superfície de `/api/health` | P2 segurança | baixo | gpt-5.6-terra | — |
| 5 | PV-022 | Identificação e concordância no template | P2 produto | alto | gpt-5.6-sol | — (PV-011 satisfeito) |
| 6 | PV-027 | Teto do planner é por IP, não por atendimento | P3 | baixo | gpt-5.6-terra | — |
| 7 | PV-017 | Terminar limpeza de artefatos locais | P3 | baixo | gpt-5.6-terra | — |
| 8 | PV-016 | Modelo do motor sanitário | P3 | médio | gpt-5.6-sol | PV-006 |

**A numeração desta fila estava quebrada** — havia dois `2` e dois `7`, e o PV-026 aparecia depois de
cards P2 apesar de ser P1. Corrigido em 19/08, contando as linhas.

**O PV-025 saiu desta fila em 19/08: a homologação autenticada foi rodada e passou, local e em
produção.** Não há mais nada entre o produto e o aceite de lançamento.

**Por que o PV-026 assume o topo.** É conta, não higiene: a faxina de 19/08 devolveu 178,4 MB e as
duas torneiras principais já estão fechadas, mas o `output/` — 426,9 MB gerados por 6 pastas —
continua sem política de retenção e é o único item do bucket que só cresce.

**Os dois cards novos vieram da Ester, não de auditoria.** PV-021 e PV-022 nasceram durante a inspeção
do PV-018 e descrevem trabalho que ela faz hoje na mão. O PV-021 leva junto uma correção de redação
do PV-010 — o rótulo "Bloqueia", que anuncia um impedimento que não existe.

**A janela de higiene barata encolheu para dois cards.** PV-015 e o resto do PV-017 continuam de
esforço baixo. O PV-018 saiu desta fila em 18/08.

**A verificação de 4.3 foi feita em 17/08 e aprovada**, então não há mais nada a fazer antes de pegar o
próximo card. PV-004 e PV-005 estão concluídos, sem ressalva pendente.

### 4.5 Decisões resolvidas

- **PastaVISA interno é 100% desktop (18/08/2026).** Palavras da Ester: *"não precisa fazer nada pra
  celular, esse app nunca será usado no mobile"*, *"100% pensado em desktop"*. Achado de layout em
  largura de celular **não é defeito e não vale card**. Continua valendo medir no equivalente a 200%
  de zoom (~640 px), que é critério de acessibilidade de desktop, não de celular. O planner público
  em `/planner` não está coberto por esta decisão.
- **O PV-014 não encolheu, e não precisa mais encolher.** A versão anterior propunha mover a chave de
  senha vazada para o PV-013. O PV-013 fechou a parte de dependências sem tocar nisso, então a chave
  **fica no PV-014**, que segue P1 com os dois assuntos. Decisão encerrada.
- **O PV-014 deixou de depender do PV-013.** A dependência era a remoção do módulo de imagem, para que
  a queda de vulnerabilidades fosse atribuível. Isso foi feito e medido (19→17, crítica 1→0). O PV-014
  pode rodar a qualquer momento.
- **O achado da rota de teste virou card próprio (PV-019).** O PV-013 assumia que a rota não tinha
  caminho de UI. Tem: um botão visível no dashboard interno. Remover só a rota deixaria um botão
  quebrado em produção, então o escopo real inclui UI e não caberia no card de higiene trivial.
- **PV-016 continua P3.** `claude-sonnet-4-5` segue ativo, sem aposentadoria anunciada, e o planner já
  passou por smoke em produção. Trocar o modelo obriga a revalidar os 12 testes sanitários e comparar
  saídas caso a caso — custo real por ganho especulativo. Só sobe se a Ester quiser mais precisão.

### 4.6 Decisão de priorização — encerrada

**Resolvida em 17/08.** A decisão era entre PV-005 e PV-009, e a Ester escolheu o PV-005 pedindo o card.
Ele foi executado; a recomendação registrada (perda de trabalho é irreversível, lançamento comercial
não) valeu.

Não há decisão de priorização em aberto.

### 4.7 Altura do cabeçalho na troca de logo — resolvido, depois de dois erros meus

> **Regra final, entregue em `bd6de08`: a logo nova nunca passa da altura que o desenho substituído já
> ocupava.** A linha do cabeçalho tem exatamente a altura necessária para a imagem que está lá, então
> essa altura *é* a faixa disponível — reaproveitá-la mantém o cabeçalho intacto. Vale o menor entre ela,
> um teto de linha com `w:hRule="exact"`, e 1,9 cm só na falta de `<wp:extent>` utilizável. Sem recuo na
> altura, para ficar justo. A largura da célula segue limite duro, então a tabela também não alarga.
>
> Verificado nos três documentos reais em 4 formatos de logo (quadrada, 3:1, 6:1, 1:2), 12 combinações:
> **a altura do cabeçalho não cresceu em nenhuma**. Logo quadrada reproduz a caixa original exatamente;
> logo larga preenche a largura da célula e fica mais baixa, que é a direção certa.
>
> **Não existe constante de altura a ser escolhida.** Este item não é mais uma decisão de produto.

**Por que isto tomou três tentativas — vale ler antes de mexer em geometria de cabeçalho.**

O pedido original da Ester foi *"a logo tem que caber em toda a largura do espaço do cabeçalho pra não
ficar pequena e nem grande demais, aumentando a largura da tabela do cabeçalho onde ela fica"*. Eu li
"largura" como o objetivo e tratei a altura como orçamento a gastar. É o inverso: **a altura é o limite
duro, e a largura é consequência dela.** A frase que desfez o mal-entendido, depois de ela abrir o
resultado: *"o ideal é ficar justinha na altura, o max possível sem aumentar a tabela"*.

As duas tentativas erradas foram o mesmo erro com roupas diferentes — **escolher uma constante de altura
de fora do documento**:

| tentativa | commit | o que fiz | por que estava errado |
|---|---|---|---|
| 1 | `d90d7dc` | ler `<w:trHeight>` como teto | `atLeast` é mínimo, não máximo; encolheria a logo a um terço |
| 2 | `b5bd95d` | subir o teto fixo de 1,9 para 2,6 cm | cresceu o cabeçalho, exatamente o que ela havia vetado |
| 3 | `bd6de08` | usar a altura vigente do próprio desenho | o documento já carrega a medida certa |

Qualquer constante acerta um template e erra o próximo. A medição que sustentava a tentativa 2 também
estava contaminada: eu havia suposto célula de logo de 8 cm, quando as reais têm 2,74 a 3,24 cm.

**Geometria real, que fica como referência.** Medida em três documentos de uma pasta de cliente. A logo
é praticamente quadrada (1170×1112 px, 1,05:1) e a linha declara `<w:trHeight w:val="419"/>` — 0,74 cm
de **mínimo**, sem `hRule`:

| documento | célula da logo | largura útil | altura vigente da logo | logo resultante |
|---|---:|---:|---:|---:|
| POP | 2,74 cm | 2,52 cm | 1,83 cm | 1,92 × 1,83 cm |
| Plano de contingência | 2,99 cm | 2,75 cm | 1,90 cm | 2,00 × 1,90 cm |
| Planilha de rastreabilidade | 3,24 cm | 2,98 cm | 1,90 cm | 2,00 × 1,90 cm |

Com logo mais larga a largura amarra antes e a altura sobra para baixo — 3:1 sai em 2,52–2,98 cm de
largura por 0,84–0,99 cm de altura; 6:1 em 0,42–0,50 cm de altura. Em nenhum caso o cabeçalho cresce.

**Se algum template precisar de outra faixa**, o caminho é ajustar a altura da logo *naquele documento*
— o motor passa a respeitar a nova altura na rodada seguinte. Alternativamente, declarar
`<w:trHeight w:hRule="exact">` na linha impõe um teto explícito, e desde `1b89a59` o código respeita
esse caso — e só esse, porque `atLeast` é mínimo e não máximo.

Para decidir olhando em vez de no abstrato, foram entregues à Ester em 17/08 dois pares de `.docx` reais
corrigidos: versão A com o teto atual e versão B preenchendo a largura, do mesmo documento.

Segue em aberto também a pergunta antiga do PV-017: o que fazer com `entregas/templates-subcisao`.

---

## 5. Cards executáveis

## PV-000 — Checkout e handoff único

**Modelo:** gpt-5.6-terra · **Esforço:** médio · **Prioridade:** P0
**Resultado:** checkout íntegro e um único documento de continuidade.

### Arquivos

- Criar `docs/HANDOFF.md`.
- Modificar `README.md` e `LEIAME.md`.
- Remover `PASTAVISA_CONTEXT.md` após atualizar referências.

### Implementação

- Preparar `C:\Saas\PASTAVISA` sem mover/versionar arquivos locais ignorados.
- Confirmar Git, runtime, scripts, Supabase e limite de acesso Vercel.
- Consolidar arquitetura, estado, decisões, contratos, mapa e cards.
- Fazer README/LEIAME apontarem para este handoff; provar que não resta referência obsoleta.

### Testes

- `npm.cmd ci`
- `npm.cmd run build`
- `npm.cmd run check:deploy`
- `git fsck --full`
- `rg "PASTAVISA_CONTEXT" .`

### Critérios de aceite

- [x] Checkout fora do OneDrive e sincronizado.
- [x] Único handoff operacional, sem segredo.
- [x] Build preservado.
- [x] Manual local preservado e não rastreado.
- [x] Temporários do card removidos.

### Fora de escopo

- Código funcional, banco, Auth, frontend, migrations ou uso do manual.

### Commit

`docs: add canonical PastaVISA handoff`

### Resultado — 08/08/2026

**Concluído.** O checkout oficial foi preparado em `C:\Saas\PASTAVISA`, fora do OneDrive, com
`main` sincronizada. O manual de marca que já estava na raiz permaneceu local, ignorado e intocado.

#### Alterações entregues

- Criado o handoff único com estado verificado, contexto mínimo, decisões, mapa e cards executáveis.
- `README.md` e `LEIAME.md` passaram a apontar para este documento.
- `PASTAVISA_CONTEXT.md` foi removido depois da consolidação; as menções remanescentes ao nome são
  somente históricas ou pertencem ao próprio critério de auditoria do PV-000.
- Commit de implementação: `146b73ceda54b720ef7e326235e96a10e5fd7329`.

#### Evidência de validação

- `npm.cmd ci`: passou; Prisma Client 7.8 gerado; 607 pacotes instalados.
- `npm.cmd run build`: passou. A primeira tentativa foi bloqueada pelo sandbox ao baixar Inter; a
  repetição autorizada com rede compilou, tipou e gerou 9 páginas sem erro.
- `npm.cmd run check:deploy`: passou integralmente.
- `git fsck --full`: passou sem saída de erro.
- `git diff --cached --check`: passou depois da remoção de espaços finais.
- Busca de padrões de segredo nos arquivos do card: nenhum valor encontrado.
- `origin/main`: confirmado no commit de implementação antes deste registro.
- Check Vercel do commit de implementação: `success`. Não houve smoke funcional autenticado, pois
  contas Supabase Auth pertencem ao PV-003.

#### Produção e dados

- Nenhuma migration, seed, usuário, dado, objeto Storage, env ou regra Vercel foi alterado.
- O único efeito remoto foi o push documental na `main` e seu deployment automático.

#### Limpeza

- Removidos `C:\Saas\PASTAVISA\.next` e `C:\Saas\PASTAVISA\prisma\dev.db`, ambos gerados pelo build.
- Mantidos `node_modules` e o Prisma Client gerado porque serão reutilizados pelo PV-001.
- Nenhuma imagem, PDF ou ativo oficial foi removido.

#### Deliberadamente fora de escopo

- Vulnerabilidades de dependências apenas registradas, sem correção automática.
- RLS, Auth, contas QA, correção DOCX, planner, manual de marca e frontend permanecem nos cards próprios.

**Próximo card liberado:** PV-001 — Fundação de testes, com `gpt-5.6-terra` em esforço médio.

---

## PV-001 — Fundação de testes

**Modelo:** gpt-5.6-terra · **Esforço:** médio · **Prioridade:** P0 · **Depende de:** PV-000
**Resultado:** testes automatizados antes de mudanças críticas.

### Arquivos

- Modificar `package.json`, `package-lock.json`, `docs/HANDOFF.md`.
- Criar `vitest.config.ts`, `tests/setup.ts`, `tests/lib/env-readiness.test.ts`.

### Implementação

- Adicionar Vitest, jsdom, Testing Library React e jest-dom, com lockfile.
- Scripts `test`, `test:run`, `test:watch`; alias `@`; Node padrão e jsdom por teste.
- Testar readiness sem imprimir env; registrar baseline de build/lint/testes.

### Testes e aceite

- `npm.cmd run test:run`, build e lint.
- Testes com exit zero, comportamento igual e falhas preexistentes quantificadas.

### Fora de escopo

- Playwright, screenshot e produção.

### Commit

`test: establish PastaVISA test baseline`

### Resultado — 08/08/2026

**Concluído.** Vitest foi configurado como base de testes sem alterar código de produção ou
comportamento da aplicação.

Commit de implementação: `c0d072a`.

#### Alterações entregues

- Adicionados Vitest, jsdom, Testing Library React e `@testing-library/jest-dom` como dependências de desenvolvimento, com lockfile atualizado.
- Disponibilizados `npm run test`, `npm run test:run` e `npm run test:watch`.
- `vitest.config.ts` mantém ambiente Node por padrão, resolve o alias `@` e deixa jsdom como opt-in
  explícito para testes de componente com `@vitest-environment jsdom`.
- Criado `tests/setup.ts` com os matchers jest-dom e a primeira matriz de `env-readiness`: desenvolvimento local e produção completamente configurada. Os testes usam apenas marcadores locais e não imprimem nem registram valores de ambiente.

#### Baseline e validação

- Antes do runner: não havia script nem suíte automatizada de testes.
- `npm.cmd run test:run`: passou, 1 arquivo e 2 testes, exit code 0.
- `npm.cmd run build`: passou, com 9 páginas geradas.
- `npm.cmd run lint`: passou, **0 erros e 0 avisos preexistentes**.
- `npm audit`, após a instalação das dependências do card, informou 17 vulnerabilidades no grafo
  atual (6 moderadas, 10 altas e 1 crítica). Nenhum `npm audit fix` foi executado.

#### Deliberadamente fora de escopo

- Playwright, screenshots, testes de produção e qualquer alteração funcional.

---

## PV-002 — Fechamento das tabelas expostas

**Modelo:** gpt-5.6-sol · **Esforço:** alto · **Prioridade:** P0 segurança · **Depende de:** PV-000
**Resultado:** `hotmart_vendas` e `manychat_leads` fechadas para navegador.

### Arquivos

- Criar `supabase/migrations/20260808000100_lock_down_integration_tables.sql`.
- Criar `supabase/tests/20260808000100_lock_down_integration_tables.test.sql`.
- Modificar `docs/HANDOFF.md`.

### Implementação

- Revogar `anon`/`authenticated`, ativar RLS, não criar policy pública e preservar service role.
- Aplicar em `imywcumdngkzkeszvyxv`; verificar grants, RLS, policies e Advisor.

### Testes e aceite

- Assert SQL, REST pública negada e integração autorizada funcional.
- Nenhum registro público; migration, ledger e schema correspondem.

### Fora de escopo

- Modificar dados, webhooks ou apagar registros.

### Commit

`security: lock down integration tables`

---

## PV-003 — Supabase Auth, papéis e contas QA

**Modelo:** gpt-5.6-sol · **Esforço:** alto · **Prioridade:** P0 segurança · **Depende de:** PV-001, PV-002
**Resultado:** Basic Auth substituído por Supabase Auth e RBAC.

### Arquivos

- Modificar `.env.example`, package/lock, middleware, readiness, script de deploy, login e APIs Auth.
- Criar `lib/supabase/{browser,server,middleware}.ts`, `lib/auth/authorization.ts`, testes `tests/auth/`.
- Remover `lib/session-auth.ts`; atualizar `docs/HANDOFF.md`.

### Implementação

- `@supabase/ssr`; chave publicável preferida com fallback anon legada.
- Login e-mail/senha sem signup. Papel em `app_metadata.role`.
- `admin` completo; `operador` usa pastas/geração/correção, sem templates, legislações e delete.
- Autorização destrutiva também no handler.
- Criar dois usuários QA confirmados; senhas só em memória e rotacionadas.
- Configurar Vercel sem expor valores; planner permanece público.

### Testes e aceite

- 401, 403, login/logout, expiração, open redirect, smoke desktop/mobile, build/readiness.
- Zero signup, Basic Auth removido e QA ausente de código/log/screenshot.

### Fora de escopo

- Recuperação de senha e convites.

### Commit

`feat: migrate internal access to Supabase Auth`

---

## PV-004 — Motor seguro de substituição DOCX

> **Estado: CONCLUÍDO.** Era "concluído com ressalva" por dois motivos, ambos encerrados em 17/08: a
> trava de hash passou a ser exercida quando o PV-005 ligou analisar → aplicar (`6cb4eee`), e a Ester
> abriu documento corrigido pelo motor novo no Word e aprovou o cabeçalho. Não volta à fila.

**Modelo:** gpt-5.6-sol · **Esforço:** xhigh · **Prioridade:** P1 · **Depende de:** PV-001, PV-003
**Resultado:** preflight e preservação estrutural do Word.

### Arquivos

- Modificar `lib/header-footer-replace.ts`, `lib/docx-validator.ts` e rota aplicar.
- Criar `lib/docx-replacement-plan.ts`, rota preflight e testes lib/API.
- Atualizar `docs/HANDOFF.md`.

### Implementação

- SHA-256 do original e trava 409 por hash divergente.
- Contagem por substituição/corpo/cabeçalho/rodapé/contexto/documento.
- Exato + variação de espaços, sem regex livre.
- Mapear caracteres a `w:t`, aplicar do fim e distribuir pelos runs preservando propriedades,
  `xml:space`, imagens e relações. Remover fallback do primeiro run.
- Validar antes de salvar/criar versão; atomicidade por documento e erro por dependência.

### Testes e aceite

- Runs simples/múltiplos, formatação mista, header/footer/tabela, acentos, sobreposição, zero/múltiplas,
  corrompido, hash antigo, Storage/banco e abertura final.
- Operador vê o impacto; zero não é sucesso; parte não alterada permanece equivalente.

### Fora de escopo

- Conteúdo sanitário e editor Word livre.

### Commit

`feat: add safe DOCX replacement preflight`

### Resultado — 17/08/2026

**Concluído.** Commit de implementação: `9ed5856`.

#### Alterações entregues

- Criado `lib/docx-replacement-plan.ts`, agora **fonte única** da contagem prévia e da
  aplicação: `planejarSubstituicoes` e `aplicarSubstituicoes` percorrem o mesmo código com uma flag.
  Contagem e escrita não podem divergir por construção, e há teste fixando essa igualdade.
- O motor mapeia cada caractere visível ao `<w:t>` que o contém e aplica **do fim para o início**,
  distribuindo pelos runs. O fallback que concentrava o parágrafo inteiro no primeiro run foi
  **removido** — era ele que destruía formatação mista.
- Apenas o conteúdo textual de `<w:t>` é reescrito. Nenhum elemento é criado, movido ou removido,
  então imagens, `<w:tab/>`, quebras, bookmarks, `<w:proofErr>`, campos `<w:instrText>`, rsids,
  `<w:rPr>` e relações sobrevivem **por construção**, não por cuidado pontual.
- As ocorrências são localizadas sobre o texto original antes de qualquer escrita: um par nunca
  reprocessa o resultado de outro (`alpha→beta` seguido de `beta→gama` não encadeia). Sobreposição é
  resolvida pela ordem dos pares, e o par perdedor é reportado com zero em vez de aplicado pela metade.
- `xml:space="preserve"` é acrescentado quando o texto restante tem espaço nas bordas.
- `lib/docx-validator.ts` passou a exportar `validateXmlWellFormed`, e cada parte reescrita é
  validada **antes** de voltar ao pacote; a falha nomeia a parte responsável.
- Criada `POST /api/pastas/[id]/uploads-corrigidos/preflight`: conta o impacto sem alterar nada e
  devolve total, quebra por corpo/cabeçalho/rodapé, contexto com o trecho delimitado por «», o
  SHA-256 da base e `baseCorrigida`, que avisa quando o operador está corrigindo sobre uma correção
  anterior.
- `aplicar` agora lê a base e confere o hash **antes** de marcar o documento como `processando`, de
  modo que uma recusa não deixa o registro em estado intermediário. Hash divergente devolve **409**.
  A resposta ganhou `contagens` e `hashOrigem`, sem remover nenhum campo existente.

#### Decisões que valem para os próximos cards

- **`hashOrigem` é opcional na rota aplicar.** Torná-lo obrigatório quebraria a página de correção em
  produção hoje, já que a UI é escopo do PV-005. A trava só passa a valer de fato quando o PV-005
  ligar analisar → aplicar. **PV-005 deve passar a enviar `hashOrigem`.**
  → **Feito em 17/08 (`6cb4eee`).** A UI analisa antes de aplicar e sempre envia o hash; rodada com
  pares não pode nem ser aplicada sem análise válida. O campo **segue opcional na rota**, de propósito,
  para não quebrar chamada programática — a obrigatoriedade vive no cliente, não no contrato.
- **Sem alteração de schema.** O hash é calculado sobre o buffer no momento do uso e trafega no
  round-trip preflight → aplicar. Não há coluna nova, migration Prisma ou migration Supabase.
- **A logo não foi tocada.** A auditoria registrou que `replaceLogoInHeadersAndFooters` ainda varre
  todas as partes do zip, e não as ativas, podendo trocar a imagem errada em documento que tenha
  outra imagem. O card é sobre substituição de texto, e uma mudança na logo exige verificação visual
  que não existe aqui. Segue registrado como pendência, agora isolada no único ponto do arquivo que
  não passa pelo motor novo.
  → **Corrigido em 17/08 (`c4a785f`, PV-005).** Partes ativas, só imagens desenhadas, preferência pela
  imagem em célula. A verificação visual continua sendo a pendência — ver 4.3.

#### Limite conhecido

Quando um par atravessa uma tabulação, o texto novo entra inteiro antes dela e a tabulação sobra ao
final do trecho, o que pode desalinhar um layout `rótulo <tab> valor`. O documento continua íntegro e
o texto correto, e nada é perdido — o comportamento anterior também quebrava esse caso, removendo a
tabulação. Está documentado no código e contornável casando rótulo e valor em pares separados.

#### Evidência de validação

- `npm.cmd run test:run`: **19 arquivos e 95 testes aprovados** (eram 16 e 61). Os 34 novos cobrem
  run simples, runs múltiplos, formatação mista, cabeçalho/rodapé/tabela, acentos e entidades sem
  escape duplo, tolerância a espaço sem aceitar regex livre, sobreposição, ausência de encadeamento,
  zero e múltiplas ocorrências, contexto, preservação de desenho e relação, cabeçalho órfão, fallback
  quando o `sectPr` não resolve, igualdade plano/aplicado, pureza do plano, arquivo corrompido,
  estabilidade do hash e par vazio.
- `tests/correction/word-real-noise.test.ts` exercita XML com o ruído que o Word realmente emite —
  rsids, `<w:proofErr>` cortando a razão social ao meio, bookmark, `<w:lastRenderedPageBreak/>`,
  campo `<w:instrText>`, tabulação entre runs e tabela aninhada logo após parágrafo vazio
  auto-fechado — e passou na primeira execução.
- `npx.cmd tsc --noEmit`, `npm.cmd run lint`, `npm.cmd run check:deploy`, `git diff --check` e
  `npm.cmd run build`: aprovados. As 9 páginas foram preservadas e a rota `preflight` aparece no
  mapa de rotas do build.
#### Smoke em acervo real — 17/08/2026

Executado contra o acervo local de documentos finalizados
(`…/Consultoria/Clientes ONLINE/Pasta Personalizada`, 2007 arquivos), com harness temporário que foi
removido ao fim. Nenhum conteúdo de cliente foi impresso, gravado ou versionado, e nenhum arquivo de
saída ficou nas pastas.

Critério por documento: pacote válido pelo `validateDocxBuffer`, contagens idênticas de `<w:r>`,
`<w:drawing>`, `<w:tab/>`, `<w:br/>`, `<w:tc>`, `<w:tbl>`, `<a:blip>` e mídia, contagem do plano igual
à aplicada, e texto novo efetivamente presente.

| Amostra | Documentos | Resultado |
|---|---:|---|
| Pasta `EXEMPLO` | 32 (32 com imagem, 32 com tabela) | **32/32**, 102 substituições, zero falhas |
| Acervo de clientes, par dentro de um run | 900 (842 com imagem, 811 com tabela) | **900/900**, 2.189 substituições, zero falhas |
| Acervo de clientes, par atravessando runs | 899 | **899/899**, zero falhas |

**A/B contra o motor antigo**, mesmo documento e mesmo par, com pares que atravessam runs — o caso
que o PV-004 endereça:

| Motor | ok | dano estrutural | não aplicou | regressões |
|---|---:|---:|---:|---:|
| Antigo (`443f27e`) | 892 | 1 | 6 | — |
| Novo (`9ed5856`) | **899** | **0** | **0** | **0** |

O dano do motor antigo, caracterizado: em `IMPLEMENTAÇÃO DO PROCESSO DE ENFERMAGEM.docx` ele
**apagou uma tabulação** (`<w:tab/>` 211 → 210), efeito direto do fallback que fundia o parágrafo; e
em 6 cópias de `GUIA DE UTILIZAÇÃO DA PASTA SANITÁRIA.DOCX` ele **não aplicou nada** onde o motor novo
aplicou, que é o "zero não é sucesso" na prática — o operador leria "não encontrado" e concluiria que
o texto não existe.

**Onde a evidência não chega — e uma correção à expectativa inicial:**

- **Os documentos não foram abertos no Word.** A validação estrutural é o substituto automatizado. O
  PV-005 também não fechou esta lacuna, por não haver `.docx` real disponível aqui; virou tarefa da
  Ester, com roteiro em **4.3**.
- **O dano do motor antigo neste acervo foi mais estreito do que eu supunha.** O caminho destrutivo
  só dispara quando o par atravessa runs; com pares que cabem em um único run, o motor antigo passou
  em 899 de 900. A correção é real e mensurável, mas o raio de alcance neste corpus é modesto — o
  ganho maior é a garantia estrutural por construção, não um incêndio apagado.
- **Os pares foram gerados automaticamente**, não são os pares reais que você digitaria. Eles
  exercitam o motor, não o julgamento de quem corrige.

#### Produção e dados

Nenhuma migration, escrita em banco, objeto de Storage, variável de ambiente ou regra Vercel foi
alterada.

---

## PV-005 — Fluxo visual de correção

**Modelo:** gpt-5.6-terra · **Esforço:** alto · **Prioridade:** P0 produto · **Depende de:** PV-004
**Resultado:** Upload → Analisar → Revisar → Aplicar → Baixar/Restaurar.

> **Estado: CONCLUÍDO** em 17/08. Entregue em `c4a785f`, `6cb4eee`, `1b89a59` e `bd6de08`, além da
> exclusão múltipla antecipada em `2a31f1e`. A ressalva que existia — nada aberto no Word — **foi
> encerrada no mesmo dia**: a Ester rodou o motor sobre três documentos reais dela, abriu no Word e
> aprovou o cabeçalho. Não volta à fila.

### Arquivos

- Modificar página de corrigir lote e `DocumentPreviewModal`.
- Criar componentes em `components/correction/`, rota restaurar e testes.
- Atualizar `docs/HANDOFF.md`.

### Implementação

- Cinco etapas com validação; tabela de contagem/contexto; exclusão de documento/par.
- Confirmação de zero/múltiplos inesperados; progresso e retry seletivo.
- Restauração cria nova versão/saída sem apagar anterior; preview/download mantidos.

### Testes e aceite

- Upload inválido/misto, lote parcial, filtros, bloqueio, retry, restauração repetida, teclado/foco/live
  region e DOCX real pequeno.
- Operador sabe o que muda; erro nomeia dependência/ação; histórico recuperável.

### Fora de escopo

- Redesign das demais telas.

### Commit

`feat: improve corrected document workflow`

### Resultado — 17/08/2026

Dois commits, porque o bug da logo é defeito de biblioteca e não parte do fluxo — separar mantém a
correção atribuível:

| Commit | Conteúdo |
|---|---|
| `c4a785f` | `fix: target the actual logo when replacing header images` |
| `6cb4eee` | `feat: improve corrected document workflow` |

#### Item 1 — analisar → aplicar, com `hashOrigem`

A UI agora chama o preflight por documento na etapa 4 e envia o `hashOrigem` daquela análise na etapa 5.
**É isto que faz a trava 409 do PV-004 disparar**: ela existia na rota desde 17/08 e nunca era exercida,
porque nada mandava o hash.

- Rodada **com pares não pode ser aplicada sem análise válida** — o botão fica bloqueado com o motivo
  escrito. Rodada só de logo dispensa, porque o preflight conta ocorrências de texto e não haveria o
  que revisar.
- A análise é identificada por uma **assinatura dos pares**. Editar um par vence a análise; desfazer a
  edição a revalida. Adicionar um par vazio não vence nada, porque não altera os pares válidos. Foi
  deliberado não invalidar manualmente em `addPar`/`removePar`: a comparação de assinatura acerta os três
  casos, a invalidação manual erraria dois.
- Aplicar e restaurar vencem a análise, porque ambos mudam a base.
- Recusa por base desatualizada é contada **separada** de falha na resposta final, para o operador não
  confundir "não fiz porque mudou" com "tentei e quebrou".

#### Item 2 — restaurar

`POST /api/pastas/[id]/uploads-corrigidos/[uploadId]/restaurar`, com `alvo: "original" | "versao"`.

- **Acréscimo, nunca remoção.** Grava um arquivo novo, cria uma versão a mais e move `outputPath` para
  ela. A saída que estava vigente continua registrada e baixável — restaurar é reversível pelo mesmo
  mecanismo.
- **Alvo sempre explícito.** `alvo` ausente é 400, não um padrão. Um padrão silencioso significaria que
  um bug de UI que deixasse de enviar o campo descartaria todas as correções do documento.
- Base validada como `.docx` íntegro **antes** de virar a saída vigente: uma base ilegível faria o
  operador baixar arquivo que o Word recusa, tendo perdido o ponteiro para a saída boa.
- Restaurar o que já está vigente é 409, em vez de duplicar arquivo e sujar o histórico.
- Status do documento passa a `"restaurado"`, não `"processado"` — na lista o operador distingue
  corrigido de revertido.
- **Sem `requireAdmin`**, igual à rota de aplicar. Se o operador pode corrigir, tem de poder desfazer;
  o contrário deixaria quem erra sem caminho de volta.

#### Item 3 — alvo da logo

O comportamento antigo era "a imagem de menor `rId` de cada parte de cabeçalho/rodapé presente no zip".
Errava o alvo de três formas em documento real, editado à mão ao longo do tempo:

1. imagens declaradas no rels mas desenhadas por nenhum `<a:blip>` entravam na disputa e, tendo `rId`
   baixo, geralmente ganhavam. Trocar os bytes delas não muda nada do que o Word renderiza — e o
   arquivo de mídia pode ser compartilhado com a parte vigente, então o efeito visível é **imagem
   errada substituída**;
2. partes órfãs — dentro do zip, referenciadas por nenhum `<w:sectPr>` — eram percorridas, com a mesma
   consequência;
3. **descoberto ao escrever o teste:** o passo de redimensionar reescrevia `<wp:extent>`/`<a:ext>` na
   parte inteira. Uma foto ao lado da logo era esticada para a caixa da logo. A mídia certa era
   preservada, mas o cabeçalho saía distorcido.

Agora: só partes que o corpo referencia (reusando `listActiveHeaderFooterParts`, primitiva que o
caminho de texto já usava), só imagens efetivamente desenhadas, com prioridade para a que está em
célula de tabela com largura declarada — o formato do slot de logo em todo o projeto. Menor `rId` segue
como desempate dentro do grupo. O redimensionamento foi restringido ao bloco `<w:drawing>` que embute o
`rId` escolhido. Grafo irresolvível cai para as partes meramente presentes, que é o comportamento
anterior.

#### `DocumentPreviewModal`

`role="dialog"`, `aria-modal`, Esc fecha, foco entra no botão Fechar, Tab circula dentro do diálogo,
foco volta a quem abriu, região viva para carregamento e erro. Sem isso o operador de teclado tabulava
para fora do diálogo, na lista por baixo, e não conseguia fechar sem mouse.

#### Uma mudança de infraestrutura de teste que vale registrar

`vitest.config.ts` passou a definir `oxc.jsx.runtime`. O `tsconfig` mantém `jsx: "preserve"` porque é o
Next que compila a aplicação; o Vitest não tem esse passo, então **qualquer** teste que renderizasse um
componente falhava no parse do próprio componente. Nenhum teste do repositório renderizava React até
hoje — o de tema contorna lendo o arquivo como texto. Quem for escrever teste de componente daqui em
diante já tem o caminho aberto.

#### Aceite verificado

| Verificação | Resultado |
|---|---|
| `npm.cmd run test:run` | **22 arquivos, 119 testes**, todos passaram (eram 19 e 95) |
| `npx tsc --noEmit` | exit 0 |
| `npm.cmd run lint` | 0 erros, 0 avisos |
| `npm.cmd run check:deploy` | concluído sem falhas |
| `npm.cmd run build` | exit 0, **38 rotas** |
| Deployment | `dpl_7fc5PoUq2QLYSrHPeHuBeXHoebSf` **READY**, alias `pastavisa.vercel.app` |
| Manifesto do build de produção | `.../uploads-corrigidos/[uploadId]/restaurar` presente |
| `GET /login` e `GET /api/health` | 200 |
| `POST .../restaurar` anônimo | **401** do middleware — a rota nasce protegida |

Os 24 testes novos: 12 da rota de restaurar (alvo explícito, isolamento por pasta, 409 de já-vigente,
422 de base ilegível ou não-docx, criação de versão sem remoção, e a composição restaurar → aplicar
com hash vencido devolvendo 409), 5 do alvo da logo, 7 do teclado e foco do modal.

#### Um desvio deliberado do card

O card pedia "criar componentes em `components/correction/`". **Não criei o diretório.** A lógica nova é
estado compartilhado entre as etapas — análise, assinatura da rodada, ressalvas, seleção — e quebrar
isso em componentes exigiria erguer um contexto ou descer props por três níveis, sem mudar uma linha de
comportamento. A página cresceu e continua legível por etapa. Extrair componentes é refatoração
oportuna quando o PV-010 mexer nesta tela; fazer agora seria custo sem entrega.

#### Verificação visual — fechada no mesmo dia

Ao ser escrito, este resultado registrava duas lacunas: nenhum documento aberto no Word e nenhuma
inspeção visual do alvo da logo, ambas porque não havia `.docx` real acessível daqui. **As duas foram
fechadas em 17/08**, depois que a Ester forneceu três documentos de uma pasta de cliente: o motor rodou
sobre eles, ela abriu no Word e aprovou o cabeçalho. Isso encerra também a ressalva do PV-004.

O caminho não foi direto — a altura da logo levou três tentativas, e as duas primeiras erraram. Está
registrado em **4.7**, que é a leitura obrigatória de quem for mexer em geometria de cabeçalho.

Segue sem confirmação visual apenas o caso de documento com **mais de uma imagem** no cabeçalho ou com
parte órfã, porque o acervo inspecionado não tinha esse formato. Não é ressalva de card: é o próximo
documento a olhar quando aparecer um assim.

### Entrega antecipada autorizada — exclusão múltipla — 08/08/2026

- A seleção já existente na correção em lote passou a oferecer `Excluir selecionados (N)`, com
  confirmação, estado desabilitado durante processamento e mensagem explícita de sucesso ou falha.
- O `DELETE` aceita um ou vários IDs, remove no máximo 100 por chamada e valida que todos pertencem
  à pasta antes de apagar saídas e registros; mistura de IDs não produz exclusão parcial.
- Teste focado: 2 cenários de lote aprovados. Suíte completa, lint, TypeScript e build também passaram.
- Commit publicado na `main`: `2a31f1e` (`feat: add bulk deletion to correction workflow`).
- O restante do PV-005 continua pendente e não foi antecipado.

---

## PV-006 — Motor sanitário do planner

**Modelo:** gpt-5.6-sol · **Esforço:** xhigh · **Prioridade:** P1 sanitário · **Depende de:** PV-001
**Resultado:** texto explícito vira lista mínima e prudente.

### Arquivos

- Criar módulos `lib/commercial-planner/` para tipos, validação, extração, cobertura, plano, saída e prompts.
- Criar testes sanitários em `tests/commercial-planner/`; atualizar handoff.

### Implementação

- Reaproveitar `lib/ai.ts` e catálogo somente no servidor.
- Apenas procedimentos explícitos; produto/marca/ativo/indicação/equipamento não vira procedimento.
- Mapa de cobertura e conjunto mínimo; TCLE amplo só se equivalente; esterilização só confirmada.
- Isolamento total entre pedidos; saída pública sem mecanismo interno.

### Testes e aceite

- Produto/marca, sinônimos, duplicatas, técnicas parecidas, reutilização/autoclave, TCLE amplo,
  equipamento ausente, clientes A/B e lacunas.
- Lista mínima, cada técnica coberta, dúvida vira alerta e catálogo não sai.

### Fora de escopo

- Pasta definitiva e revisão técnica final.

### Commit

`feat: add commercial planning engine`

### Resultado — 08/08/2026

- Criados módulos separados para tipos, validação, extração explícita, mapa de cobertura, conjunto
  mínimo, saída pública e prompts, além do carregador de catálogo e orquestrador `server-only`.
- O motor reaproveita o cliente Anthropic de `lib/ai.ts`, usa somente o catálogo ativo carregado no
  servidor e não persiste pedido, análise ou resultado.
- A validação exige evidência literal, elimina produto, marca, ativo, indicação, equipamento e etapa,
  consolida somente pelo nome técnico canônico e mantém técnicas materialmente distintas.
- O mapa troca sugestões pelos nomes reais do catálogo, exige equivalência para documento que cobre
  várias técnicas e cria item provisório com alerta quando não encontra cobertura segura.
- TCLE amplo não absorve específicos sem equivalência; esterilização exige reutilização e autoclave;
  documento de gestão de equipamento exige equipamento informado.
- A saída pública contém somente procedimentos, documentos, alertas, resumo e o aviso oficial; IDs,
  catálogo, modo de cobertura, pontuação e prompts permanecem internos.
- Testes sanitários: 12 aprovados. Suíte completa: 5 arquivos e 16 testes aprovados. `next lint` sem
  avisos, `tsc --noEmit` sem erros e `next build` concluído com código 0.
- Limitação observada no build local: após concluir as páginas, um processo paralelo de inicialização
  do SQLite registrou `duplicate column name: clienteProdutosInsumos`; não houve alteração de schema
  nem migration neste card, e o build permaneceu aprovado.
- Commit publicado na `main`: `a60cc73` (`feat: add commercial planning engine`).
- Fora de escopo preservado: API pública, preço, PDF, pasta definitiva e revisão técnica final.

---

## PV-007 — API pública, preço e proteção

**Modelo:** gpt-5.6-sol · **Esforço:** alto · **Prioridade:** P1 segurança · **Depende de:** PV-003, PV-006
**Resultado:** planner anônimo sem retenção nem exposição interna.

### Arquivos

- Criar rota analisar e módulos `pricing.ts`, `signed-plan.ts`, `safe-logging.ts` com testes.
- Modificar middleware, `.env.example`, readiness, check-deploy e handoff.

### Implementação

- Liberar apenas planner e APIs; corpo 12 KB, procedimentos 8 KB.
- HMAC com `PLANNER_SIGNING_SECRET`, duas horas, `Cache-Control: no-store`.
- Sem Prisma/Storage/service role na fronteira pública; logs só request ID/duração/status/quantidades.
- Vercel Hobby: uma regra compartilhada para análise e PDF, 10 POST/5 min/IP e método estrito.
- Status 400/422/429/503 e preço em função pura.

### Testes e aceite

- 99/100/101/150/151/200/201, três formatos, token alterado/expirado, preço forjado, payload,
  imports proibidos e firewall.
- Público funciona, restante protegido, nada no banco e valor não forjável.

### Fora de escopo

- CRM, lead, e-mail e histórico.

### Commit

`feat: expose secure public planning analysis`

### Resultado de implementação — 09/08/2026

- Criada `POST /api/planejamento-comercial/analisar`, única API de análise liberada pelo middleware,
  com JSON de até 12 KB, procedimentos de até 8 KB, método estrito, `Cache-Control: no-store`,
  request ID próprio e respostas 400/422/503 sem detalhes internos.
- Preço implementado como função pura para digital, preto e branco + digital e colorida + digital.
  Os limites 99/100/101/150/151/200/201 foram cobertos e qualquer preço enviado pelo navegador é
  ignorado; o servidor recalcula base, adicional e total.
- O plano público e seu preço são assinados com HMAC SHA-256 por `PLANNER_SIGNING_SECRET`, com validade
  fixa de duas horas. Token alterado, expirado ou com preço modificado é recusado.
- A fronteira pública não importa Prisma, Storage, Supabase ou service role. O motor sanitário continua
  podendo consultar o catálogo ativo somente por sua camada interna e não executa escrita ou retenção.
- Logs da rota contêm exclusivamente request ID, duração, status e quantidades de bytes, procedimentos e
  documentos; cliente, local, texto, alerta, preço e token não são registrados.
- Readiness, `.env.example` e `check:deploy` passaram a exigir a assinatura do planner e auditar rota,
  imports proibidos, método, limites e a especificação versionada das regras WAF.
- Evidência local: `npm.cmd run test:run` passou com 14 arquivos e 54 testes; `next lint` sem avisos;
  `npx.cmd tsc --noEmit`, `npm.cmd run check:deploy` e `npm.cmd run build` passaram.
- Vercel: a regra de análise 10 POST/5 min/IP foi preparada como rascunho, sem publicação. A regra de PDF
  20 POST/5 min/IP foi recusada com `Rate limiting is not available for this plan (401)`. O diff remoto
  contém somente a regra de análise e não altera produção até publicação. Para concluir o aceite 429,
  habilitar um plano com WAF rate limiting, preparar a segunda regra, revisar ambas e publicar.
- DesignMD MCP foi configurado no projeto por `.codex/config.toml`, com credencial gratuita somente na
  variável de usuário `DESIGNMD_TOKEN`; nenhum valor foi gravado no repositório ou log. O endpoint direto
  com `www` evita perder o cabeçalho no redirecionamento. Reiniciar o Codex e validar a conexão antes do PV-009.
- O PV-003 foi isolado e versionado antes deste card no commit `b7d1272`, preservando a dependência e sem
  misturar seus arquivos com o commit de implementação do PV-007.
- Nenhuma migration, escrita em banco/Storage, lead, CRM, e-mail, histórico, deploy ou regra WAF publicada
  foi executada.

### Fechamento remoto — 10/08/2026

- `PLANNER_SIGNING_SECRET` foi criado diretamente como variável `Sensitive` no ambiente Production, com
  valor criptográfico aleatório não exibido nem gravado no repositório. O deployment do commit `e9de691`
  ficou `Ready` e recebeu a variável.
- A especificação local e a configuração remota foram consolidadas em uma única regra compatível com o
  Hobby: os caminhos exatos `/api/planejamento-comercial/analisar` e
  `/api/planejamento-comercial/pdf`, somente `POST`, 10 requisições por 300 segundos, chave `ip`, janela
  fixa e ação de excedente `rate_limit` (HTTP 429).
- A regra foi publicada primeiro com ação de excedente `log`. Na observação, 11 `POST`s ao caminho de PDF
  chegaram à aplicação e retornaram 404, sem bloqueio. Após revisão das condições, a ação 429 foi publicada;
  `GET` continuou retornando 404 e o primeiro `POST` seguinte retornou 429 porque o mesmo IP já estava acima
  do limite na janela de observação.
- Estado remoto final: regra `live`, válida, habilitada, sem rascunhos ou mudanças pendentes.
- Smoke sanitário do PV-006 no alias de produção: HTTP 200, `Cache-Control: no-store`, request ID, preço e
  token assinado presentes. A resposta manteve toxina botulínica e preenchimento labial como duas técnicas
  distintas, não promoveu marca ou ativo a procedimento, incluiu esterilização somente com reutilização e
  autoclave confirmadas, retornou 10 documentos e não expôs IDs, cobertura, modo, pontuação ou prompts.
- Evidência local do ajuste WAF: 16 arquivos e 61 testes aprovados; lint, TypeScript, readiness,
  `git diff --check` e build aprovados. Commit publicado em `origin/main`: `e9de691`.

---

## PV-008 — Manual de marca e design system

**Modelo:** gpt-5.6-terra · **Esforço:** alto · **Prioridade:** P1 visual · **Depende de:** manual
**Resultado:** identidade única para público, login e interno.

> **Estado: PARCIAL.** Publicado e com smoke aprovado, mas zoom de 200% e ordem completa de teclado
> nunca foram comprovados. Esse resto é o **PV-018**; siga por lá em vez de reabrir este card.

### Fonte e arquivos

- Usar o manual local somente neste card; não versionar o PDF sem autorização.
- Criar `docs/DESIGN.md`, shells, componentes UI e ativos aprovados em `public/brand/`.
- Modificar globals, layout, Tailwind e handoff; usar route groups sem mudar URLs.

### Implementação

- Extrair logo/margens/paleta/tipografia/hierarquia/usos proibidos; não inventar.
- Tema claro profissional, tokens semânticos, WCAG AA, foco e alvo mínimo 44 px.
- Shell interno responsivo; público sem menu administrativo; login de marca.

### Testes e aceite

- Build/testes, contraste, zoom 200%, teclado, 375/768/1440 e screenshots temporários.
- Nenhum valor visual arbitrário; rotas preservadas; manual não commitado.

### Fora de escopo

- Alterar fluxos.

### Commit

`style: establish PastaVISA brand system`

### Resultado — 09/08/2026

**Implementação local entregue.** O sistema visual agora centraliza os tokens do Manual de Marca TreinaVISA 2.0 sem versionar o PDF-fonte.

- `docs/DESIGN.md` registra fonte, paleta, tipografia, regras de logo, shells, acessibilidade e usos proibidos.
- O único ativo oficial disponível foi extraído sem alteração da página 1 do manual para `public/brand/treinavisa-logo-light.png`; a documentação proíbe recriar ou recolorir uma versão escura ausente.
- Route groups preservam as URLs: `(internal)` cobre `/`, `/pasta/*`, `/templates` e `/legislacoes`; `(public)` cobre `/login`, sem navegação administrativa.
- O shell interno ganhou navegação responsiva e o login usa a hierarquia de marca. Tokens semânticos, foco visível, alvos mínimos de 44 px e estados funcionais foram aplicados sem alterar APIs ou fluxos.
- O readiness e o teste de fronteira Auth foram atualizados apenas para o novo caminho físico da página de login; a rota pública continua `/login`.

#### Evidência local

- `npx.cmd tsc --noEmit`, `npm.cmd run test:run` (15 arquivos, 57 testes), `npm.cmd run lint`, `npm.cmd run check:deploy`, `git diff --check` e `npm.cmd run build`: aprovados.
- Pares de texto, CTA, estados e foco testados por fórmula WCAG AA: de 5,25:1 a 17,81:1; todos os pares de texto avaliados ficaram acima de 4,5:1.
- `GET /login` local retornou 200, com marca e sem `Templates` ou `Legislações`; o build gerou as nove rotas preservadas.

#### Limitação de validação visual

O navegador integrado desta task não alcançou `127.0.0.1` e o Chrome controlável não estava disponível. Portanto, screenshots e inspeção interativa em 375/768/1440 px, zoom 200% e teclado ainda exigem execução em um navegador local ou QA que alcance a aplicação. Nenhum screenshot temporário foi mantido.

#### Limpeza e escopo

- Renders temporários do manual e logs do servidor local foram removidos; o manual PDF permaneceu local, ignorado e sem modificação.
- Nenhuma API, regra de Auth, dado, migration, Storage, variável de ambiente, fluxo de negócio, deploy ou ação remota foi alterado.
- Commit de implementação: `3c77a71`.

### Correção de aceite — 10/08/2026

- Incorporadas as versões oficiais da logo para superfícies claras e escuras e os favicons correspondentes, fornecidos pela TreinaVISA. Os favicons foram reduzidos deterministicamente para 64 × 64 px, sem recoloração ou alteração de proporção.
- Adicionado tema claro/escuro com preferência inicial do sistema, seletor acessível e persistência local. Header público e shell interno usam a variante correta da logo para cada superfície.
- Corrigida a causa da logo quebrada em produção: o middleware de Auth interceptava `/brand/*` e podia devolver 503 aos próprios ativos públicos. O matcher agora exclui apenas esse diretório estático, sem liberar páginas ou APIs.
- O login voltou a usar validação nativa de `type="email"` e informa que é necessário digitar o e-mail completo. Nenhuma conta, senha, papel ou regra de autorização foi alterada neste card.

#### Evidência da correção

- `npm.cmd run test:run`: 16 arquivos e 61 testes aprovados; `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run check:deploy`, `git diff --check` e `npm.cmd run build`: aprovados.
- Navegador local: logos clara/escura com HTTP 200, alternância persistida após reload, sem overlay e sem erros de console.
- Larguras 375, 768 e 1440 px: logo, seletor e formulário visíveis, sem overflow horizontal. O teste de formato confirmou que `ester` isolado é inválido para o campo de e-mail.
- Correção versionada em `0c15e69` (`fix: correct PV-008 logos and theme`) e publicada em `origin/main`.
- O deployment do commit concluiu com sucesso no ambiente Production da Vercel. Smoke público no deployment: `/login` e os quatro ativos em `/brand/*` retornaram 200; `/` permaneceu protegido com redirecionamento 307 para `/login`; `/api/templates` permaneceu protegido com 401.
- No navegador de produção, os dois temas selecionaram a variante correta da logo, a escolha persistiu após reload, `ester` isolado permaneceu inválido no campo nativo de e-mail e não houve warning/erro de console ou overflow horizontal em 1280 px.
- Zoom exato de 200% e ordem completa de teclado continuam sem evidência automatizada e não foram declarados aprovados.

---

## PV-009 — Planner público e PDF

**Modelo:** gpt-5.6-sol · **Esforço:** alto · **Prioridade:** P1 comercial · **Depende de:** PV-007, PV-008
**Resultado:** comercial cria, ajusta e baixa sem login.

### Arquivos

- Criar página pública, componentes commercial-planner, rota PDF, `render-pdf.ts` e testes.
- Adicionar `pdf-lib` em package/lock; atualizar handoff.

### Implementação

- Cliente/local → operação → revisão → formato/preço → PDF.
- Usar o MCP DesignMD desde o início para definir o design system, os blocos do link público e a composição
  visual do PDF com estética profissional e premium; não substituir essa etapa silenciosamente por referência
  visual improvisada.
- Retirada recalcula documentos/adicional; comparar três formatos.
- PDF A4 em memória com logo/marca d’água, cliente, data, incluídos/retirados, documentos, contagem,
  preços, adicional, total, prazo e ressalva oficial.
- Sem catálogo, IDs, cobertura ou mecanismo técnico.

### Testes e aceite

- Teclado/celular, retirada, 100/101, PDF válido/marcado, termos proibidos ausentes e refresh limpo.
- Link público, preço recalculado no servidor e zero persistência.

### Fora de escopo

- Envio, assinatura e pagamento.

### Commit

`feat: add public commercial planner and PDF`

### Resultado de implementação — 17/08/2026

**Entregue, publicado e verificado em produção.** Commits: `8a0aa23` (implementação) e `5f9b3ac` (resultado).

#### O que existe agora

- `/planner` é uma página pública dentro do shell `(public)`, em quatro etapas — cliente e local, operação
  declarada, revisão, formato e preço. O estado vive só em memória: recarregar a página zera o planejamento, e
  nenhum componente toca `localStorage`, `sessionStorage`, cookie ou IndexedDB.
- `POST /api/planejamento-comercial/pdf` valida o token assinado do PV-007, aplica a retirada, **recalcula base,
  adicional e total no servidor** e devolve o PDF em memória com `Cache-Control: no-store`, `X-Request-Id` e
  `Content-Disposition: attachment`. Preço enviado pelo navegador é ignorado. Não importa Prisma, Storage,
  Supabase nem service role, e só exporta `POST`.
- `lib/commercial-planner/withdrawal.ts` é a função pura da retirada, usada pelo navegador e pelo servidor: o
  documento cai quando todos os procedimentos que ele atende saem; documento geral, de registro, de equipamento
  ou de esterilização permanece. Nome fora do plano é ignorado.
- A saída pública ganhou `vinculos` — documento ↔ nomes de procedimento — porque sem esse vínculo a retirada não
  teria como derrubar os documentos certos. São **nomes públicos apenas**: nenhum id de catálogo, modo de
  cobertura, pontuação ou prompt entra na resposta, no PDF ou no navegador.
- `lib/commercial-planner/render-pdf.ts` compõe o PDF A4 com `pdf-lib` + `@pdf-lib/fontkit`: faixa navy com a
  marca, filete âmbar, bloco do cliente, procedimentos incluídos e retirados, documentos com selo de tipo,
  contagem, investimento com base/adicional/total, comparativo dos três formatos, prazo, ressalva oficial e
  marca-d'água diagonal `PRÉ-PLANEJAMENTO PROVISÓRIO` em todas as páginas.

#### Tipografia da marca no PDF — correção pedida pela Ester

A primeira versão saiu em Helvetica e a Ester reprovou: *"documento com cara e letra de IA"*. O PDF passou a
incorporar as famílias do próprio manual — **Sora** (Medium e SemiBold) no título, nas seções e no total, e
**Source Sans 3** (Regular e SemiBold) no texto. Os TTF latinos ficam em `public/brand/fonts/` com as licenças
OFL correspondentes, e `next.config.mjs` os inclui no pacote da função de PDF por `outputFileTracingIncludes` —
sem isso o arquivo não chegaria à Vercel e o PDF voltaria à fallback de escritório. O teste confirma que os
`BaseFont` do PDF são Sora e SourceSans3, e que Helvetica não aparece.

A logo do PDF é `public/brand/treinavisa-logo-print.png`, recorte da margem transparente de
`treinavisa-logo-on-dark.png` (397 × 108 px). Só corte: sem recoloração, distorção ou redesenho.

#### MCP DesignMD — não foi possível usar, e não foi substituído em silêncio

O card manda usar o MCP DesignMD desde o início. **O servidor recusou as duas tentativas com HTTP 429:** *"You've
hit today's free MCP limit (150 requests/day)"*. Não havia como cumprir essa etapa nesta janela.

O que foi feito no lugar, explicitamente: o design saiu do sistema já registrado do projeto — `docs/DESIGN.md` e
os tokens do Manual de Marca TreinaVISA 2.0 entregues no PV-008 — e não de referência visual improvisada.
`docs/DESIGN.md` ganhou as seções do planner público e da composição do PDF. Se a Ester quiser a passagem pelo
DesignMD, ela cabe depois: o cap diário zera, ou o plano Pro remove o limite.

#### Correções de contraste que o card encostou

Medição no navegador acusou falhas reais no tema escuro, em tokens que o planner usa:

- `--color-success`, `--color-danger` e `--color-warning` não tinham versão escura; o texto de status ficava em
  torno de 2,3:1. Agora clareiam no tema escuro.
- Azul de ação como texto sobre a página dava 2,3:1 no escuro. Entrou `brand.accent`, que troca com o tema.
- `html`/`body` herdavam o navy fixo, então texto sem classe de cor sumia no tema escuro. Passaram a herdar `ink`.

Depois disso, a varredura de contraste do planner não acusou nenhuma falha AA em nenhum dos dois temas.

#### Evidência local

- `npx.cmd vitest run`: 26 arquivos, 147 testes aprovados. `npx.cmd tsc --noEmit`, `npm.cmd run lint`,
  `node scripts/check-deploy-readiness.js` (143 OK, zero falhas), `git diff --check` e `npx.cmd next build`
  passaram; o build lista `/planner` e `/api/planejamento-comercial/pdf`.
- Testes novos: `withdrawal.test.ts` (retirada, documento exclusivo × compartilhado × geral, acento e caixa,
  101 → 100 derrubando o adicional), `render-pdf.test.ts` (PDF válido, marca-d'água, cliente, data, incluídos,
  retirados, documentos, contagem, três preços, prazo, ressalva, termos proibidos ausentes, fontes da marca),
  `pdf-route.test.ts` (PDF anexado sem cache, preço forjado ignorado, retirada 101 → 100, token alterado,
  expirado e ausente, formato inválido, retirada total, corpo de 12 KB, sem persistência) e
  `tests/ui/commercial-planner.test.ts` (teclado, retirada ao vivo, três formatos, erro do servidor,
  zero persistência).
- Navegador local, tema claro e escuro: fluxo completo até a etapa de formato; retirada de um procedimento
  derrubou o POP dele e manteve o TCLE compartilhado e o MBP geral; contagens e total acompanharam. Em 375 px não
  houve rolagem horizontal em nenhuma etapa e nenhum alvo interativo ficou abaixo de 44 px. Ordem de tabulação
  natural, sem `tabindex` positivo.
- Inspeção visual do PDF gerado, página a página, em duas rodadas: a primeira mostrou o título "Investimento"
  órfão no fim da página, corrigido com reserva de altura por seção.

#### Fora de escopo e não executado

- Nenhum envio, assinatura, pagamento, lead, CRM, e-mail, histórico, migration, escrita em banco ou Storage.
- Nenhum `git push`, deploy, alteração de variável de ambiente ou regra WAF. A regra de firewall do PV-007 já
  cobre o caminho `/api/planejamento-comercial/pdf` desde 10/08 e não precisou de mudança.
- Zoom de 200% continua sem evidência e segue como PV-018.
- O PDF ponta a ponta foi gerado em produção nesta task (ver fechamento remoto). Falta apenas a Ester
  abrir o arquivo e aprovar o visual.

#### Fechamento remoto — 17/08/2026

- `git push origin main` publicado com os dois commits: `8a0aa23` (implementação) e `5f9b3ac` (resultado). O
  deployment `dpl_FneZAbn8vPeeqEHFZQD9ZPQcs17B` ficou **READY** em produção, com os aliases `pastavisa.vercel.app`
  e `pasta-visa-estersouzas-projects.vercel.app`.
- Smoke público no alias de produção: `/planner` respondeu 200 com `no-store`; `/` continuou 307 para o login e
  `/api/templates` continuou 401; `GET` na rota de PDF respondeu 405; token forjado respondeu 422 com `no-store`
  e request ID.
- Ponta a ponta real, sem login: uma análise de duas técnicas devolveu 200 com 20 documentos, `vinculos` e token
  assinado. O PDF foi pedido em **formato colorida, com `microagulhamento` retirado e um preço forjado de R$ 1**
  no corpo. A resposta veio `application/pdf`, `attachment`, `no-store`, 58 KB, duas páginas — com **18
  documentos para 1 procedimento** (o POP e o TCLE da técnica retirada caíram, os gerais ficaram) e **total de
  R$ 957,00**, o valor recalculado no servidor. O preço forjado foi ignorado.
- O PDF de produção foi aberto e conferido página a página: logo na faixa navy, marca-d'água em todas as páginas,
  e `BaseFont` = Sora-Medium, Sora-SemiBold, SourceSans3-Regular e SourceSans3-SemiBold. Nenhuma Helvetica, o que
  confirma que `outputFileTracingIncludes` levou fontes e logo para dentro da função.
- Nada foi gravado: o planner não cria pasta, lead, histórico nem arquivo em Storage. Nenhuma variável de
  ambiente ou regra WAF foi alterada — a regra do PV-007 já cobria o caminho de PDF.

#### Revisão de conteúdo pedida pela Ester — 18/08/2026

A Ester comparou a saída do planner com os “Documentos em elaboração” de três clientes reais (Camila Costa,
Taís Pilon e Vanessa Andrade) e apontou que faltava muita coisa, que os nomes saíam como no arquivo de origem
e que o texto público não pode citar o mecanismo interno. O que mudou:

- **Base obrigatória da pasta** (`lib/commercial-planner/baseline.ts`): institucionais (Relação de Serviços, MBP,
  PGRSS, Plano de Segurança do Paciente, Plano de Contingência), POPs gerais de biossegurança, limpeza, estrutura
  e controle, POP de consulta e prontuário, ficha de anamnese, termos gerais e as planilhas de controle entram
  sempre. Injetáveis, perfuração auricular, material descartável, equipamento e esterilização entram conforme o
  que o cliente declarou. Uma operação com 7 procedimentos passou de 18 para 45 documentos.
- **Nome oficial** (`lib/commercial-planner/naming.ts`): POP e TCLE de procedimento são nomeados pela técnica
  declarada (“POP — Limpeza de Pele”, não “POP Limpeza Pele”); os demais têm verbete próprio, com tipo público
  melhor que `OUTROS` (PLANO, RELAÇÃO, FORMULÁRIO, REGISTRO, GUIA, TERMO). Nome sem verbete tem só a caixa
  arrumada — acento não é inventado.
- **Sem correspondência é rotina, não pendência:** quando não existe documento equivalente, entram o POP e o
  TCLE da técnica, sem alerta. Consulta, avaliação e anamnese não geram TCLE próprio.
- **Categorias que a pasta não traz** são barradas na saída pública: contrato, orientação pós-procedimento, anexo,
  treinamento, certificado, licença e receituário. O “Controle de Entrega de Orientações Pós-Procedimentos” fica,
  porque é registro da pasta e não a orientação em si.
- **Vocabulário:** nenhum texto público diz que documento será “gerado”, nem cita template, IA, catálogo, banco de
  dados ou equivalência material. Alerta que descrevia funcionamento interno deixou de sair. O PDF e a revisão
  afirmam que a documentação é elaborada pela equipe técnica.
- **Referências** (`lib/commercial-planner/references.ts`): o PDF fecha com as principais normas federais — vindas
  da base `@visa/legislacao`, com vigência apurada — mais a nota de que as normativas estaduais e municipais do
  endereço entram após pesquisa e validação bibliográfica, o mapeamento semestral das referências acadêmicas e a
  indicação de referências extras no formulário de triagem pós-contratação.
- **Critério da especialista:** a análise passou a apontar técnica sem evidência técnico-científica, com legislação
  desfavorável ou fora da habilitação, e isso vira ressalva no PDF e na revisão. O PDF também traz a regra fixa
  de que essas técnicas não são consideradas, a critério da especialista.
- **Travessão preservado no PDF:** Sora e Source Sans trazem o glifo, então “POP — …” não vira mais hífen.

#### Rascunho no navegador — muda o aceite de “refresh limpo”

A Ester pediu que recarregar a página não custe o atendimento: se a internet cai ou a aba fecha, refazer tudo
é caro demais. O card PV-009 pedia “refresh limpo”; **este item foi revisto por decisão dela.**

- `lib/commercial-planner/draft.ts` guarda o preenchimento no `localStorage` da máquina de quem atende, com
  validade de duas horas — a mesma do token assinado da análise, que depois disso já não vale.
- Ao retomar, um aviso `role="status"` explica o que aconteceu. O botão **Recomeçar do zero** apaga o rascunho e
  limpa a tela; formulário vazio não deixa rascunho para trás.
- Armazenamento bloqueado, incompleto ou com cota estourada não derruba o planner: o rascunho é dispensado.
- **A persistência zero no servidor continua valendo** — nada de pasta, lead, histórico, banco ou Storage. O
  rascunho nasce e morre no navegador de quem atende.

#### Evidência desta rodada

- `npx.cmd vitest run`: 32 arquivos, 221 testes aprovados. `npx.cmd tsc --noEmit`, `npm.cmd run lint` e
  `node scripts/check-deploy-readiness.js` passaram sem falhas.
- Testes novos: `document-names.test.ts` (nome pela técnica, verbete oficial, idempotência, caixa arrumada,
  categoria barrada, base obrigatória e suas condições) e `draft.test.ts` (guarda e devolve, vencimento,
  conteúdo corrompido, limpeza, armazenamento bloqueado e incompleto).
- Readiness ganhou duas conferências: o plano traz a base obrigatória e a saída usa nome oficial; o texto
  público do planner não cita mecanismo interno.
- PDF conferido página a página com uma operação real (8 procedimentos da CCB Estética, um retirado): 4
  páginas, 45 documentos, referências e ressalvas no fim.
- Navegador local: preenchimento, recarga de verdade e retomada com o aviso; **Recomeçar do zero** limpou tela
  e `localStorage`. Sem erro de console vindo do planner.

#### Defeito achado no smoke de produção — corpo do PDF acima de 12 KB

O primeiro smoke após o deploy pegou uma regressão que os testes locais não pegariam: a análise voltou 200 com 41
documentos, mas o download do PDF respondeu **400 — “O corpo da solicitação excede 12 KB”**. O token assinado
carrega o plano inteiro, e com a base obrigatória ele passou de 13,3 KB, estourando o limite de corpo da rota.

- O limite de 12 KB nasceu para proteger a rota de **análise**, onde o corpo é texto livre de quem visita. Na rota
  de PDF o corpo é o token que o próprio servidor emitiu, e ele cresce com o tamanho da pasta: o número estava
  errado para essa rota. Entrou `MAX_PLANNER_PDF_BODY_BYTES`, de 64 KB, só para ela.
- O token também emagreceu: `documentos` saiu, porque `vinculos` já traz nome e tipo de cada documento, e
  `preco`, `prazo`, `resumo` e `aviso` saíram porque o servidor os recalcula no download. Token de 3
  procedimentos: 13,3 KB → 8,1 KB. Token antigo continua válido — `readPlan` usa a lista quando ela existe e a
  reconstrói de `vinculos` quando não existe.
- Teste novo cobre o caso que faltava: um token de 60 procedimentos, acima de 12 KB, tem que devolver 200 e
  `application/pdf`.

#### Documento que não existe chegou ao PDF — lista fechada no lugar do conserto de caixa

A Ester abriu o PDF de produção e achou **“Administração de Anestésico Local”**, com selo `OUTROS`. Esse
documento não existe em planejamento nenhum e não faz sentido como documento da pasta.

A raiz era a minha regra de nomes, não o dado: documento que não nasce de técnica declarada e não tinha verbete
oficial saia mesmo assim, só com a caixa arrumada. Isso transforma qualquer linha solta da base em documento na
frente do cliente.

- `canonicalDocument` virou `officialDocument` e devolve **null** sem verbete. A lista passou a ser fechada: o
  documento que não nasce de técnica só chega ao cliente se for documento que a pasta entrega de verdade.
- O conserto de caixa saiu inteiro — `arrumar`, `palavra`, `SIGLAS` e `ATONAS`. Era ele que deixava passar.
- POP e TCLE de procedimento seguem nomeados pela técnica, e essa via continua segura porque a extração só
  aceita técnica cuja evidência aparece literalmente no texto do cliente.
- O dicionário ganhou as fichas de avaliação e anamnese que faltavam, os POPs assistenciais e o Protocolo de
  Intercorrências em Serviço Não Invasivo, que antes estava sendo confundido com o Formulário de Eventos
  Adversos.
- Trava nova: um teste exige que **todo nome da base obrigatória tenha verbete oficial**. Sem ele, a lista
  fechada engoliria caladamente um documento obrigatório.
- O contrário da regra antiga também fica registrado: perder um documento legítimo por falta de verbete é
  invisível para quem atende. Se aparecer documento faltando na lista, o conserto é acrescentar o verbete —
  nunca reabrir a passagem livre.

#### Calibragem contra escrita real de cliente — 18/08/2026

A Ester pediu três coisas: ordem de entrega por categoria, teste com as várias formas de escrever que as
clientes usam, e a expertise do vocabulário do setor mapeada — “você não pegou botox, é clássico”.

**Ordem de entrega.** A pasta sai na ordem em que a equipe a monta: MBP, PGRSS, Plano de Segurança do Paciente,
demais planos, Relação, depois POP, ficha, TCLE, termo, planilha e formulário, e por fim o resto. A ordenação
acontece na saída pública, sobre o tipo público do documento.

**O corpus.** Doze casos escritos como cliente escreve, rodados contra produção: apelido e abreviação, nome de
protocolo da casa, marca de produto, nome de equipamento, texto corrido sem separador, caixa alta sem acento,
indicação clínica, ativo e região do corpo, procedimento misturado com cortesia comercial, técnica com
evidência fraca, atividade fora do escopo e estética pós-cirúrgica. O harness fica no scratchpad da sessão.

**O que a primeira rodada achou.** O pior caso possível: **“botox” não era extraído.** O modelo lia a marca
registrada e descartava, então o procedimento mais comum da estética sumia do planejamento. “micro”, “skin” e
“peim” também caíam. Nome de equipamento, indicação e região já eram recusados corretamente.

**Vocabulário.** `lib/commercial-planner/vocabulary.ts` reúne apelido, sigla e marca que virou nome popular,
com o nome técnico da equipe — do acervo, dos “Documentos em elaboração” de clientes reais e da conferência do
vocabulário corrente do setor. A regra é estreita: o vocabulário resolve **como nomear** o que está escrito, e
nunca acrescenta técnica que o cliente não declarou. Termo com mais de um significado real — micro, plasma,
peeling, laser, luz, lipo, capilar, íntimo, ultrassom, massagem, detox — volta como dúvida, não como escolha.
Nome de protocolo da casa não vira nome técnico inventado: volta pedindo quais técnicas o compõem.

**Fronteira do escopo.** `lib/commercial-planner/scope.ts` barra no código, não no prompt: saúde bucal,
cirurgia, internação, diagnóstico por imagem, análises clínicas, hemoterapia, alta complexidade, farmácia de
manipulação e veterinária não geram POP nem TCLE, ainda que a análise as devolva como procedimento.

O risco real dessa fronteira é o oposto do óbvio: derrubar estética legítima cujo nome carrega a palavra-
gatilho. Cada acerto é conferido contra o contexto ao redor, e o teste usa os nomes do próprio acervo —
blefaroplastia sem corte, otomodelação não cirúrgica, lipo sem corte, laserterapia pós-cirúrgica, taping
pós-operatório, retirada de pontos cirúrgicos, curativo, PRP, PRF e plasma gel continuam dentro.

**Resultado da segunda rodada.**

| caso | antes | depois |
| --- | --- | --- |
| apelido e abreviação | 2 de 6, sem botox | 5 de 6, com botox; “micro” volta como dúvida |
| protocolo da casa | nome técnico inventado | dúvida pedindo as técnicas de cada protocolo |
| marca de produto | família certa | igual, com a ressalva do Hyaluron Pen sem registro |
| nome de equipamento | nada extraído | igual, correto |
| indicação, ativo e região | nada extraído | igual, correto |
| fora do escopo | não existia | 3 barrados e explicados, sem POP nem TCLE |
| estética pós-cirúrgica | não existia | 4 mantidos dentro |

**Ruído, o efeito colateral.** A calibragem gerou repetição: três atividades fora do escopo renderam nove
alertas, e quatro protocolos da casa renderam doze. A análise explicava cada item pelo nome, a camada
determinística repetia em termos genéricos e ainda vinha um “confirme se X é uma técnica realizada” para cada.
Agora as duas camadas automáticas ficam caladas sobre termo que a análise já comentou, e item fora do escopo
não pede confirmação — a resposta não é “sim, faço”, e sim “isso não entra nesta pasta”. Nove viraram três e
doze viraram quatro; o corte da técnica fora do escopo continua incondicional.

**Erro meu no caminho.** Criei `tests/commercial-planner/extraction.test.ts` como arquivo novo, mas ele já
existia com cinco testes, e o sobrescrevi. Recuperei do histórico e juntei aos quatro novos. A lição é conferir
`git status` antes de escrever arquivo de teste “novo”: `??` é novo, ` M` é sobrescrita.

**Evidência.** 33 arquivos, 238 testes. `scope.test.ts` cobre a fronteira nos dois sentidos e a rede de
segurança; `extraction.test.ts` cobre o corte fora do escopo e a não repetição de alerta;
`document-names.test.ts` cobre a ordem de entrega. Segunda rodada do corpus conferida em produção.

---

#### Vocabulário ampliado com pesquisa de mercado — 19/08/2026

A Ester pediu mais nomes comerciais, apelidos, abreviações, nomes de equipamento e técnicas colhidos na
internet, para entrar na calibragem. O vocabulário anterior saía do acervo e das três clientes reais; faltava
o que o mercado inventa e publica.

**O que entrou.** `POPULAR_TERMS` vai de 55 para 88 verbetes:

- **marca que o cliente escreve no lugar da técnica** — toxinas (Dysport, Xeomin, Prosigne, Botulift, Nabota,
  Letybo, Botulim), preenchedores (Juvederm, Restylane, Belotero, Teosyal, Rennova), bioestimuladores e seus
  ativos (PLLA, hidroxiapatita de cálcio, policaprolactona), regenerativos (Rejuran, Nucleofill, Sunekos);
- **técnicas que faltavam** — hidrodermoabrasão, peeling de carbono, microcorrentes, eletrolifting,
  micropigmentação capilar, avaliação tricológica, bioplastia com PMMA, terapia injetável para controle de
  peso, reflexologia podal, massagem com pedras, bandagem elástica, argiloterapia;
- **micropigmentação por técnica** — microblading, nanoblading, shadow, soft shadow, tebori, dermopigmentação,
  nanopigmentação, BB lips;
- **salão e cuidados pessoais** — depilação com cera, banho de lua, bronzeamento por pigmentação tópica,
  laminação de sobrancelhas, lash lifting, manicure e pedicure, alongamento de unhas, alisamento capilar,
  coloração capilar.

**O falso amigo.** "Botox capilar" e "lash botox" não são toxina botulínica — são tratamento de cabelo e de
cílios. Sem isso, um salão declarando "botox capilar" ganharia POP e TCLE de injetável, com refrigerador
clínico e conduta em oclusão vascular na pasta.

**Aparelho, em dois níveis.** O de função única entra como técnica declarada, porque quem escreve
"Ultraformer" está declarando ultrassom microfocado — o mesmo vale para CoolSculpting, Lavieen, Spectra,
Soprano, Lightsheer, LPG, HydraFacial, Dermapen. O multifunção e o nome de fabricante ficam em
`EQUIPMENT_TERMS` e viram pergunta: Heccus, Acrus, Hooke, Artis, Etherea, Fotona, Harmony, e as marcas
Ibramed, HTM, Tonederm, Medical San, Bioset, KLD.

**Ambiguidade.** `AMBIGUOUS_TERMS` vai de 12 para 18. Entram fio a fio, glow, hidra, clareamento, bronzeamento,
spa e harmonização. Saiu "preenchimento", que estava nas duas listas ao mesmo tempo — instrução contraditória
que ninguém tinha percebido.

**O teste que faltava.** `tests/commercial-planner/vocabulary.test.ts` barra a contradição, que é o risco de
uma lista que só cresce: apelido repetido em duas linhas, termo que uma lista manda nomear e a outra manda
perguntar, aparelho tratado como técnica e como pergunta ao mesmo tempo, e nome técnico que cai fora do escopo
da pasta. Foi ele que pegou os conflitos de "preenchimento" e de "harmonização".

**Resultado em produção.**

| caso | escrita da cliente | resultado |
| --- | --- | --- |
| marca no lugar da técnica | aplico dysport, sculptra, juvederm e rejuran | 4 de 4, sem nenhum alerta |
| aparelho de função única | trabalho com ultraformer e coolsculpting | 2 de 2 |
| aparelho multifunção | tenho heccus, acrus e aparelhos da ibramed | nenhuma técnica; 3 perguntas nomeando cada aparelho |
| salão de beleza | manicure, pedicure, escova progressiva, botox capilar, design com henna, lash lifting | 5 de 5, nenhuma virou toxina; pergunta se a progressiva usa formol |
| micropigmentação | microblading, nanoblading, shadow e micro labial | consolidado em Micropigmentação |
| ambiguidade nova | fio a fio, glow, spa dos pés e clareamento | 3 perguntas, nenhum palpite |

**Vazamento achado pela calibragem.** O caso de micropigmentação devolveu um alerta perguntando se "o TCLE
MICROPIGMENTACAO FACIAL cobre ambas as regiões" — o nome do arquivo de origem, em caixa alta e sem acento, na
frente do cliente. O filtro de alerta interno só olhava vocabulário de mecanismo (catálogo, template, score) e
não pegava um nome copiado da base. Agora `nomeDeOrigem` barra sequência longa de palavras em caixa alta;
sigla solta continua passando, porque PGRSS, MBP e PRP são o vocabulário normal do comercial. Depois do
conserto o mesmo caso voltou sem nenhum alerta.

**Ressalvas levantadas e a resposta da Ester.** Três verbetes tinham entrado por serem comuns no mercado, não
por estarem no acervo: bioplastia com PMMA, terapia injetável para controle de peso e os serviços de salão de
cabeleireiro. A Ester tirou os dois primeiros — *"nada com PMMA pode ser feito"* — e manteve o salão. Os
serviços de cabeleireiro seguem no vocabulário; o PMMA virou proibição, na seção seguinte.

---

#### Proibido por lei — a camada que faltava — 19/08/2026

Ao tirar o PMMA do vocabulário, a Ester pediu a calibragem contra procedimento e produto proibidos por lei.
Só tirar o verbete não bastava: sem verbete, a análise ainda podia devolver "bioplastia" como técnica e gerar
POP e TCLE para ela.

**Proibido é diferente de fora do escopo.** Fora do escopo é atividade de outro regime sanitário, que alguém
atende com o licenciamento certo — cirurgia, odontologia, imagem. Proibido é o que a legislação não permite
para fins estéticos, por ninguém. As duas barreiras vivem em `lib/commercial-planner/scope.ts`, barram no
código e escrevem frases diferentes: uma manda tratar separadamente, a outra avisa que não gera documento.

**As seis proibições**, conferidas nas páginas oficiais da ANVISA em 19/08/2026:

| prática | o que a norma diz | fonte |
| --- | --- | --- |
| PMMA / bioplastia | registro só para correção reparadora — sequela de doença e lipodistrofia do HIV —, aplicado por médico ou dentista; sem indicação estética aprovada | página de campanha da ANVISA sobre PMMA e a reavaliação de 2025 |
| silicone líquido industrial injetável | uso estético proibido; o desvio é crime | notícia ANVISA de 2018 |
| câmara ou cabine de bronzeamento artificial | RDC 56/2009 proíbe uso, importação, doação, locação e comercialização para fins estéticos | notícia e alerta ANVISA |
| formol como alisante capilar | em cosmético só é permitido como conservante (0,2%) e endurecedor de unha (5%); como alisante é adulteração. A RDC 36/2009 restringe a venda | página ANVISA sobre alisantes |
| preenchedor manipulado em farmácia de manipulação | RE 4.424/2023 proíbe manipulação, venda e uso | notícia ANVISA de 2025 |

A caneta pressurizada sem agulha chegou a entrar como sétima linha e **a Ester mandou tirar**. Fica o
registro para ninguém reincluir por conta: a decisão é dela, não da norma.

**O número da norma não vai ao cliente.** Ele fica no comentário do código e nesta tabela. Norma muda, e número
errado na frente do cliente é pior que número nenhum — quem cita a base legal é a equipe técnica.

**O risco é o falso positivo, e o teste cobre os dois lados.** "Progressiva sem formol", "bronzeamento a
jato", "hidratação capilar com silicone" e "preenchimento com ácido hialurônico" continuam passando; cada
proibição tem contexto próprio de negação, porque "sem formol" e "a jato" são exatamente o oposto do que se
barra.

**Resultado em produção.**

| caso | escrita da cliente | resultado |
| --- | --- | --- |
| proibido declarado | aplico botox, pmma e tenho câmara de bronzeamento artificial | só Toxina Botulínica entrou; PMMA e câmara barrados, cada um com o motivo |
| falso positivo | escova progressiva sem formol, bronzeamento a jato e preenchimento com ácido hialurônico | os três passaram; nenhum bloqueio indevido |
| produto e método proibidos | preenchimento labial com hyaluron pen e preenchedor manipulado na farmácia | avisos dizendo que o método e o insumo não são permitidos, e qual é o caminho conforme |

**Decisão de produto no terceiro caso.** A técnica declarada continuou no plano: o preenchimento em si é
permitido, o que a lei barra é o método (caneta pressurizada) e o insumo (manipulado). O plano entrega o POP
de preenchimento e avisa que método e produto precisam mudar, em vez de apagar o procedimento — que é o que a
consultoria de fato faz. **Se a Ester preferir que a técnica caia junto**, basta o `forbiddenReason` passar a
olhar também o texto declarado, e não só o nome da técnica.

**Ruído consertado no caminho.** Esse mesmo caso rendeu duas ressalvas para a mesma técnica, as duas
começando com a frase idêntica, porque a análise devolveu duas restrições sobre o preenchimento. Agora é uma
ressalva por técnica.

**A ressalva de legislação não vai ao PDF.** Decisão da Ester: dizer por escrito, num documento que fica com
o cliente, que ele usa produto proibido é conversa que o comercial faz na hora — não papel que o cliente leva
embora. `alertaSomenteComercial` em `output.ts` classifica pelo texto (proibido, vedado, não é permitido, sem
registro, sem indicação estética aprovada, legislação sanitária ou desfavorável, adulteração); `render-pdf.ts`
filtra por ela e a tela continua mostrando o alerta inteiro.

Na tela o alerta filtrado ganha a marca **"não sai no PDF"**. Sem ela o comercial não tem como saber que o
cliente não leu aquilo, e trata o assunto como já dito — que é justamente o erro que essa decisão poderia
criar.

**Provado de ponta a ponta em produção.** "limpeza de pele, botox, pmma e câmara de bronzeamento artificial"
devolveu duas técnicas e dois avisos de legislação, escritos pela análise com as próprias palavras — o que é
justamente o caso que um filtro só sobre o texto da camada determinística deixaria passar. O PDF baixado do
token (63 KB, 3 páginas) traz o plano e os procedimentos e não contém "PMMA", "proibido", "bronzeamento
artificial" nem "legislação sanitária". A ressalva oficial de rodapé continua impressa, como deve.

---

#### Tutorial do planner para o comercial — 19/08/2026

`docs/tutorial-planner-comercial.pdf`, 10 páginas, com as telas reais do `/planner` em produção e as
marcações desenhadas por cima. Gerado por `scripts/tutorial-comercial/` — dois scripts de captura em
Playwright e um montador em pdf-lib, com as fontes e a logo do manual de marca.

**Por que gerado e não desenhado à mão.** As coordenadas de cada campo vêm do próprio navegador
(`boundingBox`), então a seta cai no campo certo mesmo quando a tela muda de altura. Quando a interface do
planner mudar, refazer as capturas basta para o tutorial acompanhar — não há posição de seta escrita à mão
para conferir. O montador aborta quando uma tela não cabe na página, em vez de deixar a imagem passar por
cima do rodapé.

**Custo de rodar.** Cada script de captura faz uma análise real em produção, que é chamada paga e conta no
limite de 10 requisições por IP a cada 5 minutos.

**O que o tutorial cobre.** As quatro etapas campo a campo; como escrever os procedimentos, com a tabela do
que pode ser escrito como apelido e do que ele vai perguntar; o que fazer com cada tipo de aviso amarelo e a
marca "não sai no PDF"; formato, preço e download; e as quatro mensagens de erro com o que significam.

**Defeito que a captura achou.** Ao montar a página dos avisos, a análise devolveu "PMMA não pode ser usado
para fins estéticos" — redação que o filtro de texto não reconhecia. A ressalva teria ido para o PDF do
cliente. Consertado em `a6a28b0`: a classificação passou a ser pelo termo proibido que o próprio cliente
escreveu, e o token assinado já sai sem esses alertas.

**Revisão visual — 19/08/2026.** A primeira versão marcava a tela em azul, a mesma cor da numeração de tópico
do documento e do próprio painel: nada saltava. As marcações passaram para vermelho vivo, que é a única cor do
guia sem outro uso, e a legenda numerada abaixo de cada tela passou a sair na mesma cor, para que o número
desenhado na imagem e o número do texto sejam a mesma coisa aos olhos (`legenda()`). A numeração de tópico
continua azul. Duas correções sustentam a marcação: contorno branco por baixo do vermelho, porque a mesma caixa
cai ora sobre campo claro ora sobre o azul do cartão; e desenho em duas passadas, todas as caixas antes dos
números, com checagem de colisão — o número de "Município" pousava dentro do campo "Nome do cliente". O vermelho
da marcação obrigou o bloco de proibidos por lei a mudar para vinho escuro, para não disputar. O endereço do
planner agora é anotação clicável na capa e no rodapé de todas as páginas. Regras registradas em
`scripts/tutorial-comercial/README.md`.

---

## PV-010 — Redesign interno principal

**Modelo:** gpt-5.6-terra · **Esforço:** alto · **Prioridade:** P2 · **Depende de:** PV-005, PV-008
**Resultado:** dashboard, criação, processamento e correção alinhados à marca.

### Arquivos e implementação

- Modificar dashboard, nova pasta, detalhe, edição, processamento e correção; reaproveitar UI.
- Dashboard com recentes/status/busca; formulários em seções; pasta com resumo/pendências/ações.
- Estados de processamento claros e erros que nomeiam template/logo/upload/banco/geração.
- Criar teste `internal-core-pages`; atualizar handoff.

### Testes e aceite

- Criar/editar/duplicar/processar/abrir, vazio/loading/erro, desktop/tablet/celular, teclado/foco/contraste.
- Nenhuma função desaparece; ação principal clara; sem overflow.

### Fora de escopo

- Templates, legislações e motor de geração.

### Commit

`style: redesign core PastaVISA workflows`

### Resultado — 17/08/2026

**Entregue.** As seis páginas do fluxo interno passaram a falar a mesma língua visual, com um kit
compartilhado em vez de estilo solto repetido por página.

#### O que mudou

- **Kit `components/ui`**, criado porque as seis páginas repetiam o mesmo cartão, o mesmo bloco de
  aviso e o mesmo par rótulo/campo com pequenas divergências: `Button` (ação, secundária, destrutiva e
  discreta, com `buttonClass` para links), `Surface` (`Card`, `CardHeader`, `FormSection`,
  `PageHeader`, `EmptyState`), `Status` (`StatusBadge`, `Feedback`, `ProgressBar` e os mapas de status
  de pasta, documento e upload), `Field` (rótulo ligado ao campo), `ConfirmDialog` e `text`.
- **`useDialogKeyboard`** foi extraído do `DocumentPreviewModal` — Esc, foco inicial, Tab circulando
  dentro do diálogo e devolução do foco a quem abriu — e agora serve também às confirmações
  destrutivas. As sete asserções do teste do preview continuam passando sem alteração.
- **Dashboard:** recentes primeiro, filtro por status com contagem em cada botão (`aria-pressed`),
  busca que ignora acento e caixa, estado vazio com caminho de saída, estado de erro nomeado e
  exclusão por diálogo acessível no lugar do modal sem foco.
- **Detalhe:** resumo em quatro cartões, **pendências acionáveis** — cada linha diz o que falta e leva
  ao lugar onde se resolve — e ações agrupadas com uma principal clara.
- **Formulários** (nova pasta e edição) em seções tituladas. As cinco listas do cadastro (RTs por
  setor, funcionários, equipamentos, produtos e terceirizados) passaram a um único editor de lista.
- **Processamento:** painel de estado no topo, que antes ficava depois de uma lista longa — badge,
  barra com `role="progressbar"`, documento atual, decorrido e restante.
- **Correção em lote:** as cinco etapas preservadas, com `window.confirm` trocado por diálogo de
  confirmação em remover, excluir selecionados e restaurar.

#### Erros que nomeiam a origem

`describeErrorOrigin` classifica toda mensagem exibida em **template, logo, upload, banco ou geração**
e mostra esse rótulo acima da mensagem crua, que continua visível. O operador precisa saber se troca o
template, reenvia a logo, sobe o arquivo de novo, avisa sobre o banco ou só tenta gerar outra vez —
"erro desconhecido" não decide nada disso.

#### Dois defeitos encontrados no caminho

1. **Classes de paleta que não pintavam nada.** As páginas usavam `slate`, `emerald` e `purple`, que
   nunca existiram em `tailwind.config.ts` — a configuração **substitui** a paleta, não a estende.
   O botão "Corrigir documentos em lote" e os grupos de materiais do POP saíam sem cor. Um teste do
   `internal-core-pages` agora falha se qualquer uma reaparecer.
2. **Listas que quebravam caladas.** Em 401 ou 500 o servidor responde `{ error }`, e
   `/pasta/[id]/processar` fazia `.filter`/`.map` direto na resposta: `TypeError` no console, página
   pela metade e nenhuma mensagem. As três cargas agora verificam `Array.isArray` e viram aviso.

Também foram corrigidos rótulos de formulário sem `htmlFor` no cadastro — clicar no rótulo não focava
o campo e o leitor de tela não anunciava o nome — e nomes acessíveis foram dados a cada botão repetido
de linha ("Excluir pasta X" em vez de dez "Excluir").

#### Evidência

- `npx.cmd tsc --noEmit`, `npm.cmd run lint` (0 erros, 0 avisos), `npm.cmd run check:deploy`,
  `git diff --check` e `npm.cmd run build`: aprovados. As nove rotas continuam existindo.
- `npm.cmd run test:run`: **27 arquivos / 166 testes aprovados**. `tests/ui/internal-core-pages.test.ts`
  tem 19 deles e **monta as seis páginas**, cobrindo vazio, carregando e erro; busca e filtro do
  dashboard; pendências e resumo do detalhe; seções e rótulo ligado ao campo na edição; status,
  template e bloqueio na geração; as cinco etapas e o motivo do bloqueio na correção.
- **Medição no navegador.** O checkout local não tem Supabase configurado, então toda rota interna
  responde 503 e não há como abri-la aqui — nem com login, porque credencial não é minha de digitar.
  Para medir o desenho de verdade, o dashboard foi montado temporariamente sobre a única rota que
  renderiza sem auth, medido, e o arquivo restaurado com `git checkout` antes do commit:
  - **Sem overflow horizontal em 375, 768 e 1280 px**; nenhum elemento ultrapassa a viewport.
  - **21 controles visíveis, todos com 44 px ou mais** de altura.
  - **Contraste:** 33 elementos de texto medidos por fórmula WCAG em cada tema, **nenhuma reprovação**.
    Menor razão 6,38:1 no claro e 7,78:1 no escuro, contra o mínimo de 4,5:1.
  - **Teclado:** ordem de foco natural, sem `tabindex` positivo, todo controle com nome acessível, e
    o Tab real produz contorno sólido de 3 px em `#244A9B` com 3 px de offset.
  - Rede sem falhas; o único 503 do console é a rota interna protegida, o que confirma que o
    middleware não foi tocado.

#### O que não foi verificado, e por quê

**Inspeção visual autenticada das seis páginas com dados reais.** Ela depende de sessão Supabase, que
só a Ester tem. O que ficou provado aqui é estrutura, comportamento, contraste, foco e ausência de
overflow — não "como ficou na tela dela". **Zoom de 200% continua sem medição** e segue no PV-018.

#### Fora de escopo, preservado

Templates, legislações e o motor de geração não foram tocados. Nenhuma API, regra de Auth, migration,
Storage, variável de ambiente ou dado foi alterado; nenhuma função da interface desapareceu.

#### Ação remota

- `b7789c1` empurrado para `origin/main`; deployment de produção
  `dpl_DcpGgMcFo2u9ZE2RVtmvGisyRTZE`, target `production`, estado **`READY`**, alias
  `pastavisa.vercel.app`.
- Smoke em produção: `/login` 200, `/planner` 200, `/api/health` 200, `/` 307 para o login e
  `/api/templates` 401. A fronteira de auth continua exatamente onde estava.
- Commit de implementação: `b7789c1`.

---

## PV-011 — Redesign de templates e legislações

**Modelo:** gpt-5.6-terra · **Esforço:** alto · **Prioridade:** P2 · **Depende de:** PV-003, PV-008
**Resultado:** administração menor, legível e testável.

### Arquivos e implementação

- Refatorar páginas e criar componentes `components/templates/` e `components/legislacoes/`.
- Preservar APIs, filtros, importação, preview, duplicação, variáveis, versões e restauração.
- Confirmar destrutivas pelo nome; legislação com filtros; somente `admin`.
- Criar testes administrativos; atualizar handoff.

### Testes e aceite

- CRUD/importação/duplicação/restauração, 403 operador e falhas de arquivo/API/validação.
- API preservada, lógica dividida, destrutivas seguras e catálogo não público.

### Fora de escopo

- Revisar conteúdo dos 295 registros.

### Commit

`refactor: modernize template and legislation management`

### Resultado — 18/08/2026

**Estado: Concluído.** Entregue em `6b2c0dc`, deployment `dpl_GtXkWCseKsP6dTVdo9Mg6oYwo3Ew` **READY**
no alias `pastavisa.vercel.app`.

**O que mudou.** `app/(internal)/templates/page.tsx` caiu de 1128 para 509 linhas;
`app/(internal)/legislacoes/page.tsx`, de 614 para 269. A lógica que saiu de cada página foi para
`components/templates/` (9 arquivos: `constants.ts`, `api.ts`, `BulkImportPanel`, `UploadForm`,
`VariableLibrary`, `TemplateList` + `TemplateListItem`, `EditTemplateModal`, `VariablesReportModal`,
`VersionsModal`) e `components/legislacoes/` (7 arquivos: `constants.ts`, `api.ts`, `AddForm`,
`ImportPanel`, `LegislacaoList` + `LegislacaoListItem`, `EditModal`). Nenhuma API mudou de contrato —
os mesmos endpoints, os mesmos payloads. Confirmações destrutivas (excluir template, excluir em lote,
excluir legislação, restaurar versão) trocaram `window.confirm()` por `ConfirmDialog` do kit do
PV-010, nomeando o item no próprio diálogo em vez de um alerta genérico do navegador.

**Um defeito visual encontrado no caminho, não introduzido aqui.** Os badges de tipo de processamento
(`templates`) e de esfera de legislação (`legislacoes`) usavam classes Tailwind — `purple`, `indigo`,
`teal`, `orange` — que não existem em `tailwind.config.ts`: o arquivo redefine `theme.colors` por
completo com só `gray/blue/green/red/amber/yellow` mais os tokens semânticos, então essas classes
renderizavam **sem cor nenhuma**. Mesma causa que o PV-010 já tinha corrigido nas seis páginas
principais; `templates` e `legislacoes` só não tinham sido tocadas ainda. Corrigido usando as cores
que existem de fato: processamento por `Tone` de `components/ui/Status.tsx`, e badge de legislação por
esfera (federal/estadual/municipal) em vez de uma cor por um dos seis subtipos.

**Testes.** 17 testes novos em `tests/ui/templates-legislacoes-pages.test.ts`, cobrindo listagem,
busca sem acento, upload manual com validação client-side, importação em lote (sucesso e erro por
arquivo), duplicação, exclusão simples e em lote com o nome/contagem no diálogo, diagnóstico de
variáveis com tag desconhecida, histórico de versões com restauração confirmada, formulário de
legislação com validação de API, importação de DOCX de legislações com revisão antes de adicionar, e
os erros de análise de arquivo. Suíte completa: 169 → **186 testes, todos aprovados**. `403` para
`operador` nessas rotas já estava coberto em `tests/auth/middleware.test.ts` e
`tests/auth/authorization.test.ts` — não duplicado.

`npx tsc --noEmit`, `npm run lint`, `npm run check:deploy` e `npm run build` aprovados antes do commit.

**Verificação em produção.** Após o deploy, `/templates` e `/legislacoes` responderam `200` com dados
reais (templates cadastrados e as 82 legislações) e sem erro de console, conferido numa aba do
navegador que já estava autenticada de uma sessão anterior — nenhuma credencial foi digitada ou vista
nesta verificação, e nenhuma ação destrutiva foi testada por mim. A Ester confirmou que vai clicar nos
fluxos ela mesma antes de considerar o card fechado na prática; este resultado registra o que foi
entregue e verificado automaticamente, não substitui essa conferência.

**Efeito em cards dependentes.** PV-012 (bloqueado só por este card) e PV-022 (idem) ficam livres —
ver 4.4.

**Fora de escopo, como já previsto no card.** Revisão do conteúdo dos 295 registros de template.
Segue fora de escopo também a conferência visual autenticada ponta a ponta pela Ester (login, cliques
em cada ação) — pendente dela, não é um defeito encontrado.

---

## PV-012 — E2E, segurança e homologação

**Modelo:** gpt-5.6-sol · **Esforço:** alto · **Prioridade:** P1 lançamento · **Depende de:** PV-009, PV-010, PV-011
**Resultado:** versão publicada e comprovada ponta a ponta.

> **Estado: PARCIAL.** Entregue tudo que não depende de conta: Playwright instalado, a auditoria
> de fronteira pública, o smoke anônimo rodando contra produção e o caminho completo do planner
> até o PDF baixado. **Falta a rodada autenticada** — operador, admin e o ciclo da pasta QA. As
> specs estão escritas e se anunciam como puladas sem credencial; a execução é do **PV-025**.

### Arquivos e implementação

- Adicionar Playwright, config/specs em `tests/e2e/` e `scripts/check-public-boundary.mjs`.
- Rotacionar QA em memória; criar e limpar pasta/DOCX QA.
- Testar anônimo/operador/admin, planner/PDF e correção/preview/download/restauração.
- Auditar respostas/logs/bundles; confirmar firewall, Advisor e Vercel `Ready`; registrar rollback.

### Testes e aceite

- Testes Vitest/E2E, build, lint, readiness, public-boundary e smokes público/autenticado.
- Provar limpeza de QA no banco/Storage.
- Fluxos críticos passam; SHA Vercel correto; planner sem persistência/exposição; handoff final completo.

### Fora de escopo

- CRM, cobrança, envio, histórico e pasta definitiva automática.

### Commit

`chore: harden PastaVISA production release`

### Resultado — 19/08/2026

**Estado: PARCIAL.** Ver o bloco no topo do card e o PV-025.

#### O que entrou

| Arquivo | Papel |
|---|---|
| `tests/e2e/playwright.config.ts` | Sobe o `next dev` em `127.0.0.1:3100` quando não há alvo remoto; `PV_E2E_BASE_URL` aponta para um ambiente publicado. |
| `tests/e2e/environment.ts` | Contrato de ambiente: conta QA, alvo e liberação da análise paga. Nenhum valor no repositório. |
| `tests/e2e/public-boundary.spec.ts` | 15 testes: anônimo, forma da `/api/health`, recusas do planner, scripts servidos ao navegador. |
| `tests/e2e/planner-flow.spec.ts` | Caminho completo até o PDF e o rascunho que só existe no navegador. |
| `tests/e2e/authenticated-flow.spec.ts` | Papéis e ciclo pasta → correção → prévia → download → restauração → limpeza. |
| `tests/e2e/README.md` | Como rodar, o que cada variável libera e o custo de rodar contra produção. |
| `scripts/check-public-boundary.mjs` | Auditoria estática da fronteira, sem servidor e sem segredo. |
| `tests/correction/lifecycle-route.test.ts` | O mesmo contrato da correção, em Vitest, contra o banco e o storage locais. |

O `vitest.config.ts` passou a excluir `tests/e2e/**`: as specs terminam em `.spec.ts` e cairiam no
include padrão do Vitest, que tentaria rodá-las sem navegador.

#### Por que a homologação virou dois arquivos, e não um

`authenticated-flow.spec.ts` só roda com conta QA — que não existe em máquina de desenvolvimento.
Deixar o contrato da correção só ali significaria que ele **nunca** é exercido no dia a dia, e a
primeira notícia de uma quebra viria na véspera da homologação. `lifecycle-route.test.ts` chama os
mesmos handlers direto, contra o SQLite e o `storage/` locais, e roda em todo `npm run test:run`.

Não é redundância teórica: **ele já pagou por si.** As duas specs liam a resposta do `preflight`
como `contagens`, e o campo é `totalOcorrencias`. A E2E, que eu não consigo executar, teria ido
para a mão da Ester com essa asserção errada.

#### Auditoria de fronteira

`npm run check:public-boundary` roda 7 verificações. A primeira é a que justifica o script: a lista
de caminhos públicos fica escrita **no próprio auditor**, então acrescentar uma rota ao
`isPublicPath` quebra o check até que a decisão seja registrada junto. Provado com um caso negativo
— `/api/pastas` acrescentado à mão fez o script falhar nomeando o caminho, e o arquivo foi
revertido em seguida.

As outras seis: prefixos de admin inalterados; nenhuma escrita no banco em 23 arquivos do planner
(regra 9); nenhum `console.*` nas rotas públicas fora do `logPlannerRequest`; vocabulário da regra 8
limpo em 8 arquivos da interface pública; nenhuma variável `NEXT_PUBLIC_` com nome de segredo; e o
bundle do cliente — 30 arquivos do build — sem chave da Anthropic, connection string, chave secreta
do Supabase nem chave privada.

**A auditoria de bundle teve de ficar mais exata no meio do caminho.** A primeira versão procurava a
palavra `service_role` e acusou `app/(public)/login/page.js`. Não era vazamento: era comentário de
documentação do próprio SDK do Supabase, presente porque `next dev` sobrescreve `.next` com bundles
não minificados. Duas correções: a chave service role passou a ser procurada pelo que ela é — um JWT
cujo payload diz `"role":"service_role"`, decodificado e conferido —, e o script agora reconhece
bundle de desenvolvimento e diz que é preciso `npm run build` antes, em vez de auditar o artefato
errado.

#### Testes e verificações desta rodada

| O quê | Resultado |
|---|---|
| Vitest | **35 arquivos, 250 testes**, todos passando (244 → 250) |
| `npx tsc --noEmit` | sem erro |
| `npm run lint` | sem aviso |
| `npm run check:deploy` | sem falhas |
| `npm run check:public-boundary` | 7 OK, contra build recém-gerado |
| `npm run build` | aprovado |
| E2E local | **17 passaram, 9 puladas** (as 9 são as que exigem conta QA ou análise paga) |
| E2E em produção, anônimo | **17/17** contra `pastavisa.vercel.app` (fronteira + rascunho do planner) |
| E2E em produção, caminho completo | **2/2** — formulário, análise real, revisão, formato e PDF baixado com cabeçalho `%PDF-` |
| E2E em produção, **depois do deploy deste card** | **16/16** de `public-boundary` contra `dpl_FjKvKGFX9a…` |

#### Firewall, Advisor e produção

- **Firewall vivo, medido.** POSTs repetidos em `/api/planejamento-comercial/analisar` passaram a
  responder **429 com `x-vercel-mitigated: deny`** dentro da janela de 5 minutos. A regra de
  `scripts/planner-firewall-rules.json` não é só especificação: está aplicada.
- **Advisor de segurança do Supabase (`imywcumdngkzkeszvyxv`): 0 erro.** Dez avisos `INFO` de
  "RLS enabled, no policy", que são a **postura desejada** desde o PV-002 — tabela trancada, acesso
  só pelo servidor com service role. Um `WARN`: proteção contra senha vazada desligada, que é
  exatamente o **PV-014** e fica lá, não aqui.
- **Rollback registrado.** O último deployment de produção `READY` antes deste card é
  `dpl_jfUYckDGE7J3oy8mA2vD2cLRuUjg`, commit `35041fa`. Para voltar: painel da Vercel → projeto
  `pasta-visa` → aba **Deployments** → esse deployment → **Instant Rollback**. Ele reaponta o alias
  `pastavisa.vercel.app` sem novo build. Rollback **não desfaz migration nem dado**; nesta rodada
  não houve nenhuma das duas, então voltar o deployment devolve o estado anterior por inteiro.

#### Limpeza de QA

`lifecycle-route.test.ts` cria uma pasta `QA-VITEST`, um documento e as versões de correção, e
apaga tudo no `afterAll` — banco e `storage/`. Conferido depois da execução: **0 pastas, 0 uploads,
0 arquivos** em `storage/`. A primeira versão do teste deixava dois `.DOCX` para trás, porque
restaurar cria uma versão cujo caminho o teste não conhecia; a limpeza passou a remover a pasta de
saída inteira, sempre com o caminho absoluto resolvido dentro de `storage/`.

Na E2E autenticada a limpeza está no `afterAll` e roda mesmo se um passo do meio falhar.

#### Escopo descoberto, registrado como card

- **PV-025** — a rodada autenticada, que é o resto deste card.
- **PV-026** — o documento original enviado nunca sai do Storage. `DELETE /api/pastas/[id]` remove
  as saídas, mas o `uploadPath` fica: `deleteGeneratedDocx` só apaga sob `storage/output`. É
  deliberado no código, e mesmo assim significa que documento de cliente sobrevive à exclusão da
  pasta. **Medido em seguida, no próprio 19/08: são 178,4 MB, 25% do bucket.** O card virou P1 de
  custo — ver PV-026.
- **PV-027** — o limite do firewall é por IP e conta `analisar` e `pdf` juntos. Uma equipe comercial
  atrás de um mesmo IP divide 10 requisições a cada 5 minutos.

#### Fora de escopo, como o card previa

CRM, cobrança, envio, histórico e pasta definitiva automática. Também não foi feito: rotação de
senha das contas QA — é manuseio de credencial, e quem faz é a Ester, no painel do Supabase.

---

## PV-013 — Rota de teste e dependência crítica

**Modelo:** gpt-5.6-terra · **Esforço:** baixo · **Prioridade:** P0 higiene · **Depende de:** —
**Resultado:** produção sem rota que cria dados falsos e sem a única vulnerabilidade crítica.

> **Estado: PARCIAL, encerrado.** O achado 2 foi entregue (`5e446e8`): crítica 1→0. O achado 1 **não**
> foi feito aqui — a premissa do card estava errada e ele acionou a própria cláusula de parada. Esse
> resto virou o **PV-019**, que foi executado em 17/08 (`a12064d`). Nada deste card ficou pendente;
> ele permanece marcado como parcial apenas para registrar que não foi cumprido como escrito.

### Contexto

Dois achados independentes, ambos de correção trivial e risco funcional nulo:

1. `app/api/pastas/teste/route.ts` cria uma `Pasta` completa de mentira (“Clínica Teste”, CNPJ
   `00.000.000/0001-00`, RT fictícia) mais 3 `DocumentoGerado`, direto no banco. Está atrás do
   middleware, então exige login — mas **qualquer conta interna, incluindo `operador`, pode poluir a
   produção com um único POST**, e não há caminho de UI que a use.
2. `docxtemplater-image-module-free@1.1.1` está em `dependencies` mas **não é importado em lugar
   nenhum** (`grep` por `docxtemplater-image-module-free` e `ImageModule` em `lib/`, `app/` e
   `scripts/` não retorna nada). Ele é a única origem de `xmldom@0.1.31`, a **vulnerabilidade
   crítica sem correção disponível** do grafo.

### Arquivos

- Remover `app/api/pastas/teste/route.ts`.
- Modificar `package.json` e `package-lock.json` (remover `docxtemplater-image-module-free`).
- Modificar `docs/HANDOFF.md`.

### Implementação

- Antes de remover a rota, confirmar por busca que nenhum componente, teste ou script chama
  `/api/pastas/teste`. Se houver chamador, o card muda de escopo — registre e pare.
- `npm.cmd uninstall docxtemplater-image-module-free`. Não executar `npm audit fix` neste card:
  a remoção deve ser a única mudança de grafo, para que a queda de vulnerabilidades seja atribuível.
- Registrar o `npm audit` antes e depois no resultado.

### Testes e aceite

- `npm.cmd run test:run`, `npx.cmd tsc --noEmit`, `npm.cmd run lint`, `npm.cmd run check:deploy` e
  `npm.cmd run build` aprovados.
- `npm audit` deixa de listar `xmldom` e a contagem de críticas cai para **0**.
- Smoke em produção: `POST /api/pastas/teste` autenticado retorna 404.
- Nenhuma `Pasta` real removida. Se já existirem pastas de teste no banco, **apenas registrar a
  contagem** — a exclusão é decisão da Ester, não deste card.

### Fora de escopo

- Atualizar qualquer outra dependência, mexer em `next`, `sharp` ou executar `npm audit fix`.
- Apagar dados existentes.

### Commit

`chore: remove test route and unused image module`

### Resultado — 17/08/2026

**Parcialmente concluído, por decisão de escopo da Ester.** O card acionou a própria cláusula de
parada: *"Se houver chamador, o card muda de escopo — registre e pare."* O achado 1 foi registrado e
**não** executado; o achado 2 foi executado isolado. A rota `/api/pastas/teste` **continua em
produção**.

#### Achado 1 — premissa incorreta: a rota **tem** caminho de UI

O card afirma que "não há caminho de UI que a use". Há. `app/(internal)/page.tsx` expõe um botão
visível **"🧪 Pasta de teste"** no cabeçalho do dashboard interno, ao lado de "+ Nova Pasta":

- `app/(internal)/page.tsx:58-67` — `handleCriarTeste()` faz `POST /api/pastas/teste` e redireciona
  para `/pasta/${json.pastaId}/editar`.
- `app/(internal)/page.tsx:89-95` — o botão que dispara `handleCriarTeste`.
- `app/(internal)/page.tsx:29` — estado `criandoTeste` que controla o rótulo "Criando…".

Remover apenas `app/api/pastas/teste/route.ts` deixaria um botão de produção que falha em 404 e cai
no `catch` silencioso da linha 64 — sem mensagem para o operador. O escopo real é maior que o
descrito: envolve remover botão, handler e estado, e é uma **mudança de UI do dashboard**, não a
higiene trivial que o card previa. Fica para um card próprio.

Observação de risco: a existência do botão **agrava** o achado em vez de atenuá-lo. Qualquer conta
interna, incluindo `operador`, cria dados falsos em produção com um clique, sem confirmação.

Não foi registrada a contagem de pastas de teste já existentes no banco: essa consulta pertence ao
card que efetivamente remover o fluxo, e não se justifica tocar o banco de produção com o card
parado.

#### Achado 2 — **executado**

Premissa confirmada antes da remoção:

- `docxtemplater-image-module-free` e `ImageModule` não apareciam em nenhum arquivo de código. As
  únicas ocorrências no repositório eram `package.json`, `package-lock.json` e este `docs/HANDOFF.md`.
- O módulo era a **única** origem de `xmldom`, atribuição confirmada pelo campo `effects` do
  `npm audit`: `xmldom severity=critical fixAvailable=false effects=docxtemplater-image-module-free`.
  A versão presa era `xmldom@0.1.31`, deprecada, `CVE-2021-21366` resolvido só na 0.5.0.
- O `docxtemplater` em uso **não** dependia disso: ele usa `@xmldom/xmldom@^0.9.8`, pacote distinto e
  sem a vulnerabilidade. Por isso a remoção não tinha como afetar a geração de DOCX — e não afetou.

`npm.cmd uninstall docxtemplater-image-module-free` removeu **2 pacotes** (o módulo e o `xmldom`).
`npm audit fix` **não** foi executado, conforme o card, para que a queda fosse atribuível somente a
esta remoção. Nenhuma outra dependência foi tocada.

`npm audit` antes e depois:

| Severidade | Antes | Depois |
| --- | --- | --- |
| crítica | 1 | **0** |
| alta | 13 | 13 |
| moderada | 5 | 4 |
| **total** | **19** | **17** |

A moderada extra que caiu era o segundo aviso do próprio `xmldom`. `xmldom` e
`docxtemplater-image-module-free` não constam mais no `package.json` nem no `package-lock.json`, e o
`npm audit` não os lista mais.

#### Aceite verificado

| Verificação | Resultado |
| --- | --- |
| `npm.cmd run test:run` | 19 arquivos, 95 testes, todos passaram |
| `npx.cmd tsc --noEmit` | exit 0 |
| `npm.cmd run lint` | sem avisos nem erros |
| `npm.cmd run check:deploy` | concluído sem falhas |
| `npm.cmd run build` | exit 0, 9 páginas e 37 rotas compiladas |

Nenhuma `Pasta` real foi removida — este recorte não tocou o banco.

Observação não relacionada ao card: o `npm` emite `EBADENGINE` porque o ambiente local roda Node
v25.8.0 e o `package.json` exige `22.x`. Pré-existente, não introduzido aqui, e sem efeito sobre
build ou suíte. Vale um card próprio se a divergência incomodar.

#### Pendente — achado 1

A rota `/api/pastas/teste` e o botão "🧪 Pasta de teste" continuam em produção, com o risco descrito
acima intacto. Precisa de um card próprio, com escopo de UI: remover rota, botão, handler
`handleCriarTeste` e estado `criandoTeste`, mais a contagem de pastas de teste já existentes no banco
para a Ester decidir sobre exclusão. O smoke de 404 previsto no PV-013 não se aplica a este recorte.

---

## PV-014 — Senha vazada e redução de vulnerabilidades

**Modelo:** gpt-5.6-sol · **Esforço:** médio · **Prioridade:** P1 segurança · **Depende de:** PV-013
**Resultado:** proteção contra senha vazada ativa e grafo sem altas corrigíveis por patch.

### Contexto

- O Advisor de segurança do Supabase reporta `WARN auth_leaked_password_protection`: a verificação
  contra HaveIBeenPwned está desligada no projeto `imywcumdngkzkeszvyxv`. Com apenas duas contas
  internas o risco é baixo, mas a correção é uma chave no painel.
- Depois do PV-013 restam 13 altas. Elas se dividem em dois grupos com risco muito diferente:
  **corrigíveis sem major** (`brace-expansion`, `fast-uri`, `js-yaml`, `deepmerge-ts`,
  `@prisma/config`, `prisma`, `hono`, `postcss` transitivo) e **exigindo major**
  (`next` 14→16, `eslint-config-next` 14→16, `sharp` 0.34→0.35).

### Implementação

- Ativar a proteção de senha vazada no Supabase Auth. Registrar que foi ativada; **não** registrar
  nenhum valor de configuração.
- Aplicar **somente** as atualizações sem major, uma leva por vez, com build e suíte entre elas.
- **Não** subir `next` para 16 neste card. A major traz mudanças de App Router e o projeto tem 9
  páginas, 37 rotas e um middleware de Auth em produção — isso é um card próprio, com smoke completo.
  Registrar aqui a lista de CVEs do `next` 14.2.35 e a recomendação, sem executar.
- `sharp` 0.35 mexe em geração de logo e DOCX. Se entrar, exige teste visual de logo clara/escura em
  documento real antes do push; se não houver como testar, adiar e registrar.

### Testes e aceite

- Suíte, TypeScript, lint, `check:deploy` e build aprovados após cada leva.
- `npm audit` registrado antes e depois; queda de altas comprovada por número.
- Login e logout continuam funcionando em produção com as duas contas.
- Geração de um DOCX real com logo continua abrindo no Word, se `sharp` tiver sido tocado.

### Fora de escopo

- Migração para Next 16 e qualquer alteração de comportamento de aplicação.

### Commit

`security: enable leaked password protection and patch dependencies`

---

## PV-015 — Superfície de `/api/health`

**Modelo:** gpt-5.6-terra · **Esforço:** baixo · **Prioridade:** P2 segurança · **Depende de:** —
**Resultado:** health check público sem contagem de dados nem detalhe interno.

### Contexto

`/api/health` é público (`isPublicPath`) e responde com `pastaCount` — o número real de pastas de
clientes em produção — mais a lista completa de checks de readiness por nome. Não expõe segredo, mas
entrega telemetria de negócio e mapa de configuração a qualquer visitante do domínio.

### Implementação

- Manter público apenas `{ ok, storageDriver }` e o status HTTP (200/503), que é o que um health
  check externo precisa.
- Mover `pastaCount` e `readiness.checks` para trás de autenticação: ou uma rota interna separada, ou
  a mesma rota respondendo o corpo detalhado somente quando houver sessão válida.
- Preservar o contrato de status: 503 quando readiness ou banco falham.

### Testes e aceite

- Teste cobrindo: anônimo não recebe `pastaCount` nem `readiness`; autenticado recebe; o código de
  status continua igual nos dois casos.
- Smoke em produção anônimo confirmando o corpo reduzido.

### Fora de escopo

- Alterar o que `getReadinessSummary` verifica.

### Commit

`security: reduce public health endpoint surface`

---

## PV-016 — Modelo do motor sanitário

**Modelo:** gpt-5.6-sol · **Esforço:** médio · **Prioridade:** P3 · **Depende de:** PV-006
**Resultado:** planner comercial em modelo atual, com qualidade sanitária comprovada por teste.

### Contexto

`lib/ai.ts:46` usa `claude-sonnet-4-5-20250929` no `runCommercialPlannerAnalysis`. O modelo continua
ativo e sem aposentadoria anunciada, então **isto não é urgente**. Os outros quatro pontos de
`lib/ai.ts` usam `claude-haiku-4-5-20251001`, que é modelo atual — **não mexer neles**.

Se a Ester quiser mais precisão sanitária, o alvo é `claude-sonnet-5` ou `claude-opus-5`. Nenhuma
chamada usa `temperature`, `top_p` ou `budget_tokens`, então não há mudança quebrando a migração —
mas há mudanças de comportamento relevantes:

- Em `claude-sonnet-5` e `claude-opus-5` o *thinking* adaptativo passa a rodar quando o campo é
  omitido. Como `max_tokens` limita pensamento **mais** resposta, os `max_tokens: 8192` atuais podem
  truncar. Revisar antes de trocar.
- `claude-sonnet-5` usa tokenizador novo: o mesmo texto rende cerca de 30% mais tokens. Recalcular
  custo e limites com `count_tokens` contra o modelo novo, sem aplicar multiplicador de memória.

### Implementação

- Trocar apenas a linha 46. Manter os quatro pontos em `claude-haiku-4-5`.
- Revisar `max_tokens` e o `effort` do pedido.
- Rodar a suíte sanitária de `tests/commercial-planner/` inteira contra o modelo novo e comparar a
  saída caso a caso: produto/marca não vira procedimento, toxina e preenchimento continuam distintos,
  esterilização só com reutilização e autoclave, TCLE amplo não absorve específico sem equivalência.

### Testes e aceite

- 12 testes sanitários aprovados **e** comparação manual das saídas antes/depois registrada.
- Nenhum campo interno (ID, cobertura, pontuação, prompt) aparece na saída pública.
- Smoke no alias de produção com o mesmo pedido usado no fechamento do PV-007.

### Fora de escopo

- Trocar os modelos de extração; alterar prompts sanitários.

### Commit

`feat: update commercial planner model`

---

## PV-017 — Limpeza de artefatos locais

**Modelo:** gpt-5.6-terra · **Esforço:** baixo · **Prioridade:** P3 · **Depende de:** —
**Resultado:** checkout sem restos de sessões anteriores.

> **Estado: PARCIAL.** `.next` e `tsconfig.tsbuildinfo` já foram removidos em 17/08. Faltam
> `.pv008-dev.log`, `.pv008-dev.err.log` e a pergunta à Ester sobre `entregas/templates-subcisao`.

### Implementação

Remover, conferindo o caminho absoluto antes de qualquer remoção recursiva:

- `C:\Saas\PASTAVISA\.pv008-dev.log` e `.pv008-dev.err.log` — logs de servidor local do PV-008.
- `C:\Saas\PASTAVISA\tsconfig.tsbuildinfo` e `C:\Saas\PASTAVISA\.next` — caches de build.
- `C:\Saas\PASTAVISA\entregas\templates-subcisao` — diretório **vazio**, criado em 16/08/2026, sem
  card correspondente. Antes de remover, perguntar à Ester se havia trabalho previsto de templates de
  subcisão; se houver, abrir card em vez de apagar.

Preservar: `node_modules`, o manual de marca PDF, `public/brand/`, tudo rastreado pelo git e qualquer
backup.

### Testes e aceite

- `git status` continua limpo; `npm.cmd run build` reconstrói normalmente.
- Registrar exatamente o que foi removido.

### Commit

Sem commit de código; apenas o registro no handoff.

---

## PV-018 — Fechar o aceite de acessibilidade do PV-008

**Modelo:** gpt-5.6-terra · **Esforço:** baixo · **Prioridade:** P1 visual · **Depende de:** PV-008
**Resultado:** os dois critérios que o PV-008 deixou sem evidência, comprovados.

### Contexto

O PV-008 foi publicado e o smoke de produção passou, mas o próprio resultado declara: “Zoom exato de
200% e ordem completa de teclado continuam sem evidência automatizada e não foram declarados
aprovados.” O card ficou marcado como concluído com esses dois itens em aberto.

### Implementação

Em navegador real, em `/login` e no shell interno:

- Zoom de 200% em 1280 px de largura: sem overflow horizontal, sem texto cortado, sem sobreposição.
- Percurso completo por `Tab`: ordem lógica, foco sempre visível, seletor de tema alcançável e
  operável por teclado, nenhum elemento focável fora da tela.
- Alvos de toque mínimos de 44 px conferidos nos controles principais.

Onde for possível, transformar o que foi verificado em teste em `tests/ui/`, para não depender de
inspeção manual na próxima vez.

### Testes e aceite

- Evidência descrita item a item no resultado, incluindo o que falhou e foi corrigido.
- Suíte, lint, TypeScript e build aprovados se houver mudança de código.
- Screenshots temporários removidos ao fim do card.

### Fora de escopo

- Redesenhar telas; isso é PV-010 e PV-011.

### Commit

`fix: complete PastaVISA accessibility acceptance`

### Resultado — 18/08/2026

**Estado: Concluído.** Entregue em `80b3bf4`, deployment `dpl_JD5JPcXneJ3Rayw5ZfshGR5EzmCb` **READY**
no alias `pastavisa.vercel.app`. Os dois critérios que o PV-008 deixou sem evidência estão medidos, e
o card encontrou três defeitos reais no caminho — todos corrigidos e provados em produção.

**Por que este card só fechou agora, e o que o destravou.** A Ester ofereceu digitar as credenciais e
fez o login ela mesma no painel do navegador, o que deu acesso às páginas internas com dados reais
pela primeira vez. Nenhuma senha passou por mim, e nenhuma foi registrada. Todas as medições abaixo
são de produção autenticada, não de mock.

#### Os três defeitos

| # | Defeito | Antes | Depois | Origem |
|---|---|---|---|---|
| 1 | Anel de foco reprova no tema escuro | 1,89:1 sobre o botão, 2,30:1 sobre a página | 5,45:1 e 6,64:1 | anterior ao PV-010 |
| 2 | Token sem espaço estoura a página | 630 px de excesso em 939 px de largura | 0 px, com os 8 tokens longos ainda presentes | anterior ao PV-010 |
| 3 | Checkbox de documento com alvo de 16 px | 16×16, sem rótulo clicável | 44×44 | anterior ao PV-010 |

**1. Anel de foco.** `:focus-visible` lia `--color-blue` cru. Os dois blocos de tema escuro já
clareiam `--color-accent-text` e os tons de status — com comentário explicando que nasceram para
fundo claro —, mas o anel ficou de fora, e a única regra que o clareava (`.brand-dark :focus-visible`)
é de seção, não de tema. Abaixo dos 3:1 que a WCAG 2.2 SC 1.4.11 exige, quem navega por teclado no
escuro mal via onde estava. Agora existe `--color-focus-ring`, que acompanha o tema como os demais.

**2. Quebra de palavra.** Um título de legislação trazia uma URL de **265 caracteres** sem espaço;
com `overflow-wrap: normal` o token virava uma linha de 1496 px e arrastava a página inteira. Não era
questão de responsivo: nenhuma largura de desktop comporta esse token. O mesmo padrão aparecia em
`legislacoes` e `templates`, que renderizam os mesmos campos do banco, então a correção foi uma regra
herdada no `body` em vez de `break-words` em doze pontos de renderização.

**3. Alvo de clique.** Os 58 checkboxes de seleção de documento tinham `aria-label` mas nenhum rótulo
clicável, então o alvo real era a caixa nativa de 16×16 — abaixo até dos 24×24 da WCAG 2.2 SC 2.5.8.
Agora ficam dentro de um `<label>` com padding de 44 px e margem negativa: o alvo cresce, nada se move
na tela.

**Os três são anteriores ao PV-010, e isso foi verificado, não presumido.** O `git show --stat b7789c1`
não lista `app/globals.css`; o `break-words` que existia antes do card continua no mesmo lugar; e os
checkboxes eram `h-3.5` (14 px) antes do redesign, contra 16 px depois. O PV-010 não causou nenhum
deles. **O que falhou foi a verificação daquele card**: ela rodou contra dados falsos — três documentos
de teste, títulos curtos, nenhuma URL — e declarou "sem overflow" e "contraste sem reprovação" com
base neles. É a lição reutilizável deste card: dado de mock não exercita layout que depende do
tamanho do conteúdo real.

#### O que foi medido

Seis páginas internas mais `/login`, nos dois temas, em 1280 px e no equivalente a 200% de zoom
(640 px), com dados reais de produção:

| Página | Controles | Overflow | Contraste reprovado | Controle sem nome |
|---|---:|---:|---:|---:|
| Dashboard | 29 | 0 | 0 | 0 |
| Detalhe da pasta | 228 | 0 | 0 | 0 |
| Editar | 189 (143 campos) | 0 | 0 | 0 |
| Gerar documentos | 666 | 0 (após correção) | 0 | 0 |
| Corrigir em lote | 18 | 0 | 0 | 0 |
| Nova pasta | 8 | 0 | 0 | 0 |
| `/login` | 5 | 0 | 0 | 0 |

- **Zoom de 200%** (640 px de largura útil): `/login` e o detalhe da pasta sem overflow, sem alvo
  pequeno e sem reprovação de contraste. Este era um dos dois itens que o PV-008 deixou em aberto.
- **Ordem de teclado**, o outro item: percurso completo por `Tab` na página de detalhe — pular
  navegação, ação principal, ações secundárias, pendências, documentos. Nenhum focável fora da tela
  em nenhuma das páginas. Seletor de tema alcançável por `Tab` em `/login`, na segunda parada.
- **Foco visível** com `:focus-visible` real (teclado, não `.focus()` por script, que não ativa o
  seletor): 3 px sólidos com 3 px de offset, 8,31:1 no tema claro e 5,45–6,64:1 no escuro.
- **143 campos** da tela de edição, todos com rótulo associado — sem exceção, com dados reais.
- Comportamento conferido no ar: ordenação por recentes bate com as datas reais, busca sem acento
  casa nomes acentuados, filtro por status devolve a contagem certa com `aria-pressed`, e as
  pendências do detalhe batem com o total de documentos gerados mostrado no dashboard.

**Armadilha de medição, registrada porque me enganou duas vezes.** Trocar o tema com o seletor e medir
sem recarregar produz reprovações falsas de contraste — subárvores fechadas não recalculam estilo, e
um item de menu chegou a acusar 1,35:1 onde, após recarga limpa, mede 8:1. **Toda medição de contraste
tem de ser feita após carregar a página já no tema desejado.**

#### Testes

Suíte de **166 para 169**. Os dois testes novos foram vistos falhar com o defeito reintroduzido, e
depois passar — um teste que nunca falhou não prova nada:

- `tests/ui/brand-system.test.ts` calcula o contraste do anel de foco a partir dos tokens reais do
  `globals.css`, resolvendo `var()`, contra as quatro superfícies de cada tema. Com o defeito de
  volta, ele acusa **2,297:1** — o mesmo valor medido no navegador. É a evidência de que o teste
  reproduz a realidade, e não uma aproximação dela.
- O mesmo arquivo verifica a regra de quebra de palavra no `body`.
- `tests/ui/internal-core-pages.test.ts` monta a página de geração com um título de legislação
  carregando URL de 200+ caracteres e confirma que o checkbox do documento está dentro de um `<label>`.

`tsc`, `lint`, `check:deploy` e `build` aprovados. Nenhum screenshot foi salvo: as telas tinham dados
reais de cliente, e a regra da seção 1 proíbe registrá-los.

#### Escopo descoberto — não entra neste card

A Ester levantou duas necessidades reais durante a inspeção. Nenhuma cabe aqui, e ambas viraram card:

- **Gerar sem todo dado do cliente.** Verificado no código: o rótulo "Bloqueia" **mente**. A geração é
  liberada por `prontoParaGerar === 0`, que só olha se há documento com template escolhido; nenhum
  campo de cliente entra nessa condição. Faltar CNPJ nunca impediu gerar. Mas a palavra é do PV-010 e
  induz ao erro, e não existe forma de aceitar uma pendência. Virou **PV-021**.
- **Cliente sem CNPJ, só CPF.** Além de gênero e categoria profissional. Não é achar-e-substituir:
  muda concordância no documento inteiro. Virou **PV-022**, vizinho do PV-011.

#### Ação remota

- Commit `80b3bf4` empurrado para `origin/main`; deployment `dpl_JD5JPcXneJ3Rayw5ZfshGR5EzmCb`
  **READY**, alias `pastavisa.vercel.app`.
- As três correções foram remedidas **em produção depois do deploy**, não só localmente: anel em
  `rgb(111,149,246)` com 5,45:1 e 6,64:1, excesso horizontal 0 com os 8 tokens longos ainda na
  página, e alvo do checkbox em 44×44.

#### O que continua sem verificação

- Leitor de tela real (NVDA ou similar). Tudo aqui é estrutura e medida, não escuta.
- As duas páginas administrativas, `templates` e `legislacoes`, não foram auditadas — são escopo do
  PV-011. Elas renderizam os mesmos títulos de legislação, então **herdam a correção 2**, mas ninguém
  mediu overflow, contraste ou alvo nelas.

---

## PV-019 — Remover o fluxo de pasta de teste

**Modelo:** gpt-5.6-terra · **Esforço:** baixo · **Prioridade:** P0 higiene · **Depende de:** —
**Resultado:** produção sem nenhum caminho que crie `Pasta` de mentira.

### Contexto

Herda o achado 1 do PV-013, que **não** pôde ser executado como escrito. O card original afirmava que
a rota não tinha caminho de UI; tem. O escopo real é maior e envolve mudança de UI do dashboard.

`app/api/pastas/teste/route.ts` cria uma `Pasta` completa de mentira ("Clínica Teste", CNPJ
`00.000.000/0001-00`, RT fictícia, funcionários, equipamentos e terceirizados falsos) mais 3
`DocumentoGerado`, direto no banco de produção. Está atrás do middleware, então exige login — mas
**qualquer conta interna, incluindo `operador`, polui a produção com um clique**, sem confirmação.

O caminho de UI é um botão visível no cabeçalho do dashboard interno, ao lado de "+ Nova Pasta":

- `app/(internal)/page.tsx:58-67` — `handleCriarTeste()` faz `POST /api/pastas/teste` e redireciona
  para `/pasta/${json.pastaId}/editar`.
- `app/(internal)/page.tsx:89-95` — o botão `🧪 Pasta de teste`.
- `app/(internal)/page.tsx:29` — estado `criandoTeste`, que controla o rótulo "Criando…".

Remover só a rota deixaria o botão dando 404 e caindo no `catch` silencioso da linha 64, sem mensagem
nenhuma para o operador. Por isso este card, e não um remendo dentro do PV-013.

### Arquivos

- Remover `app/api/pastas/teste/route.ts`.
- Modificar `app/(internal)/page.tsx`: remover botão, `handleCriarTeste` e estado `criandoTeste`.
- Modificar `docs/HANDOFF.md`.

### Implementação

- Remover os quatro pontos juntos, em um único commit — rota e UI não podem divergir nem por um deploy.
- Conferir que nada mais no dashboard usa `criandoTeste` antes de apagar o estado, e que o `import` de
  `useRouter` continua necessário para os outros usos da página (`handleCriarTeste` é um dos
  consumidores do `router`).
- **Antes de remover**, contar as pastas de teste já existentes em produção e **apenas registrar a
  contagem**. Sugestão de critério: `clienteCnpj = '00.000.000/0001-00'` ou
  `clienteNomeFantasia = 'Clínica Teste'`. A exclusão desses dados é decisão da Ester, **não** deste
  card.

### Testes e aceite

- `npm.cmd run test:run`, `npx.cmd tsc --noEmit`, `npm.cmd run lint`, `npm.cmd run check:deploy` e
  `npm.cmd run build` aprovados.
- A contagem de rotas API cai de 37 para **36**; atualizar a seção 2.2 e o `check:deploy` se ele
  fixar o número.
- Smoke em produção autenticado: `POST /api/pastas/teste` retorna **404**.
- O dashboard interno carrega sem o botão, e "+ Nova Pasta" continua funcionando.
- Contagem de pastas de teste registrada. **Nenhuma `Pasta` removida.**

### Fora de escopo

- Apagar as pastas de teste que já existem.
- Qualquer outra mudança no dashboard.

### Commit

`chore: remove test folder flow`

### Resultado — 17/08/2026

**Concluído**, com um item de aceite delegado à Ester por exigir login. Commit: `a12064d`.
Deployment `dpl_5KM2gRV9Qybp4To71cDwCm1gJVKs`, `READY`.

#### Contagem de dados em produção, antes de tocar em qualquer coisa

Consulta **somente leitura**, dois passos. Primeiro pelos critérios sugeridos pelo card, depois por
critérios mais frouxos, para não deixar lixo escapar por renomeação:

| Marcador | Contagem |
|---|---:|
| `Pasta` no total | 6 |
| `clienteCnpj = '00.000.000/0001-00'` | **0** |
| `clienteNomeFantasia = 'Clínica Teste'` | **0** |
| `clienteNomeFantasia ILIKE '%teste%'` | **0** |
| `clienteRazaoSocial ILIKE '%teste%'` | **0** |
| `clienteCnpj LIKE '00.000.000%'` | **0** |
| `clienteRtNome = 'Dra. Maria da Silva'` | **0** |
| `clienteEmail = 'contato@clinicateste.com.br'` | **0** |
| `clienteColetaCnpj = '11.111.111/0001-11'` | **0** |

**Não existe pasta de teste em produção.** As 6 pastas são reais. Não há decisão de dados pendente
para a Ester, e **nenhuma `Pasta` foi removida** — o card não tocou o banco além de contar.

#### Alterações entregues

Os quatro pontos saíram em um único commit, para que rota e UI não divirjam nem por um deploy:

- Removido `app/api/pastas/teste/route.ts` (88 linhas). O diretório `app/api/pastas/teste` deixou de
  existir.
- Em `app/(internal)/page.tsx`: removidos o botão `🧪 Pasta de teste`, a função `handleCriarTeste` e o
  estado `criandoTeste`.

**Uma premissa do card estava errada e mudou o escopo do arquivo.** O card mandava confirmar que
`useRouter` continuava necessário "para os outros usos da página". Não continuava: `router.push` na
linha 63, dentro de `handleCriarTeste`, era o **único** consumidor. Removidos também o
`const router = useRouter()` e o `import { useRouter } from "next/navigation"`, que viraram código
morto — sem isso o lint não passaria. Não é ampliação de escopo: é a consequência direta da remoção.

O `<div className="flex gap-2">` que envolvia os dois botões foi **mantido** com o `+ Nova Pasta`
dentro. Removê-lo não muda nada visualmente e estaria fora do escopo declarado.

#### A contagem de rotas não caiu para 36 — e o motivo importa

O card previa 37 → 36. O real foi **38 → 37**, porque o "37" do handoff estava velho: a auditoria de
17/08 mediu 37, o PV-004 acrescentou `uploads-corrigidos/preflight/route.ts` levando a 38, e a tabela
nunca foi atualizada. O número atual coincide com o antigo **por acidente**. A seção 2.2 foi corrigida
e ganhou instrução para contar em vez de copiar.

O `check:deploy` **não** fixa o número — ele enumera os `route.ts` dinamicamente
(`scripts/check-deploy-readiness.js:53`), então não precisou de ajuste.

#### Aceite verificado

| Verificação | Resultado |
| --- | --- |
| `npm.cmd run test:run` | 19 arquivos, 95 testes, todos passaram |
| `npx.cmd tsc --noEmit` | exit 0 |
| `npm.cmd run lint` | sem avisos nem erros |
| `npm.cmd run check:deploy` | concluído sem falhas |
| `npm.cmd run build` | exit 0, 37 rotas `/api/` |
| Rota ausente do build de produção | confirmado nos logs de `dpl_5KM2gRV9…`: a lista salta de `uploads-corrigidos/sign` para `planejamento-comercial/analisar` |
| Produção servindo depois do deploy | `/login` **200**, `/api/health` **200** |

**Armadilha do `tsc`:** na primeira execução ele falhou com dois `TS2307` apontando para
`.next/types/app/api/pastas/teste/route.ts` — tipos gerados pelo build anterior, que ainda
referenciavam o arquivo apagado. Não era erro real; o `npm run build` regenera e o `tsc` passa. Quem
remover rota no futuro deve rodar o build **antes** de acreditar no `tsc`.

#### O item que ficou para a Ester, e por quê

O card pede smoke autenticado: `POST /api/pastas/teste` retornando **404**. **Não executei**, porque
exige entrar com senha em produção, e eu não manipulo credenciais.

O que foi possível provar sem login está acima: a rota não existe no manifesto de produção. O que o
POST anônimo devolve é **401** do middleware, não 404 — o middleware intercepta **antes** do
roteamento, então o 404 é invisível para quem não está autenticado. Isso também confirma que a
proteção do middleware segue de pé.

Para fechar, a Ester roda isto no console do navegador **já logada** no painel interno:

```js
await fetch('/api/pastas/teste', { method: 'POST' }).then(r => r.status)
```

Esperado: **404**. E, ao abrir o dashboard, o botão "🧪 Pasta de teste" não deve mais aparecer, com o
"+ Nova Pasta" funcionando normalmente.

---

## PV-020 — `[skip ci]` não impede deploy de produção

**Modelo:** gpt-5.6-terra · **Esforço:** baixo · **Prioridade:** P1 higiene · **Depende de:** —
**Resultado:** commit que só mexe em documentação deixa de redeployar a produção, ou o handoff passa
a registrar a verdade.

### Contexto

Descoberto em 17/08 ao conferir a Vercel. Os commits `99e97bc` e `536e055`, ambos marcados `[skip ci]`
e sem uma linha de código, **geraram deployment de produção** — `dpl_Fm5dc9tpL8dtDtKMge1JVa6j7ar2` e
`dpl_8tjBFoneZfLehDNachkYEQVCgBM3`, os dois `READY`, target `production`.

Duas consequências, e a segunda é a que importa:

1. Builds desperdiçados a cada registro no handoff.
2. **O handoff mentiu sem querer.** A coluna "Produção" da seção 6 registra "Nenhuma ação remota" em
   linhas onde houve deploy de produção. Enquanto isso não fecha, todo registro novo é suspeito.

`[skip ci]` é convenção de alguns provedores; a Vercel usa `[skip ci]`/`[ci skip]` no assunto do
commit apenas quando a integração Git está configurada para respeitá-los, e o comportamento observado
mostra que **neste projeto não está**.

### Implementação

- Confirmar na Vercel qual mecanismo o projeto respeita hoje. Não presumir: ler a configuração do
  projeto e comparar com os dois deployments citados como evidência.
- Escolher **uma** saída e registrar o motivo:
  - `vercel.json` com `git.deploymentEnabled` ajustado, ou `ignoreCommand` que sai com código 0
    quando o diff toca só `docs/**` e `*.md`; **ou**
  - aceitar que docs redeploya, remover `[skip ci]` das mensagens por ser enganoso, e corrigir a
    convenção da seção 6 para registrar o deploy que realmente acontece.
- Recomendação: `ignoreCommand` por diff de caminho. É explícito, versionado no repositório e não
  depende de convenção em mensagem de commit — que é justamente o que falhou.
- **Não** desligar deploy automático de produção por inteiro; o objetivo é filtrar docs, não parar de
  publicar código.

### Testes e aceite

- Um commit de docs após a mudança **não** gera deployment novo, comprovado por `list_deployments`
  antes e depois.
- Um commit que toca código **continua** gerando deployment de produção `READY`. Este é o teste que
  não pode ser esquecido: filtro que bloqueia código é pior que o problema.
- Corrigir retroativamente as linhas erradas da seção 6, ou marcá-las como não confiáveis com o motivo.
- Registrar os IDs dos deployments usados como evidência.

### Fora de escopo

- Mudar target, domínios, proteção de deployment ou qualquer configuração de runtime da Vercel.

### Commit

`chore: stop docs commits from redeploying production`

### Resultado — 17/08/2026

**Concluído.** Commit de implementação: `2826545`.

#### Diagnóstico, medido e não presumido

- `vercel.json` continha **apenas** `$schema` e `framework: nextjs`. Não havia `ignoreCommand` nem
  qualquer filtro — nada no repositório jamais pediu para a Vercel pular build de documentação.
- A documentação da Vercel confirma o contrato do `ignoreCommand`, que é contraintuitivo e vale
  registrar: **exit 0 ignora o build; exit 1 segue com o build.**
- Confirmada a evidência do achado: `99e97bc` (`dpl_Fm5dc9tp…`) e `536e055` (`dpl_8tjBFone…`), ambos
  `[skip ci]` e sem uma linha de código, geraram deployment de produção `READY`.
- Causa: `[skip ci]` é convenção de mensagem de commit que **este projeto nunca respeitou**. A régua
  estava só no texto do commit, onde nada a fazia valer.

#### Decisão

Escolhida a primeira opção do card — `ignoreCommand` por diff de caminho — e **não** a segunda
(aceitar o redeploy e corrigir só a convenção). Motivo: a segunda opção conserta o registro mas mantém
o desperdício, e depende de todo agente futuro lembrar de uma regra escrita em prosa. O filtro por
caminho é versionado, roda sozinho e não depende de disciplina.

- `vercel.json` ganhou `"ignoreCommand": "node scripts/vercel-ignore-build.js"`.
- Criado `scripts/vercel-ignore-build.js`: compara `VERCEL_GIT_PREVIOUS_SHA..HEAD` e devolve 0
  (ignorar) **somente** quando todo caminho alterado casa com `docs/**` ou `*.md`.

**Princípio de projeto do script, que não deve ser removido em manutenção futura:** toda dúvida
resolve para **build**, nunca para skip. `VERCEL_GIT_PREVIOUS_SHA` ausente, `git diff` falhando em
clone raso e diff vazio todos saem com 1. Build extra custa minutos e aparece no painel; deploy que
silenciosamente não acontece deixa produção atrás do repositório sem ninguém perceber — foi exatamente
o modo de falha que abriu este card.

#### Testes locais dos quatro ramos, contra histórico real

| Cenário | `VERCEL_GIT_PREVIOUS_SHA` | Exit | Efeito |
|---|---|---:|---|
| Diff só de documentação | `5e446e8` | **0** | ignora o build |
| Diff toca `package.json` | `cbfe5bd` | **1** | segue com o build |
| Variável ausente | — | **1** | segue com o build |
| SHA inexistente no clone | `000…0` | **1** | segue com o build |

#### Aceite verificado

| Verificação | Resultado |
| --- | --- |
| `npm.cmd run test:run` | 19 arquivos, 95 testes, todos passaram |
| `npx.cmd tsc --noEmit` | exit 0 |
| `npm.cmd run lint` | sem avisos nem erros |
| `npm.cmd run check:deploy` | concluído sem falhas |
| `npm.cmd run build` | exit 0 |

Evidência remota, com o estado anterior registrado antes de cada passo:

- **Antes:** último deployment `dpl_AQScP8noUGmpg4YaxiGKuynRvczm` (commit `1ae52d4`, docs, `READY`).
- **Commit de código `2826545` (toca `vercel.json` e `scripts/`):** gerou
  `dpl_D1FGTxCsrivVUGDjHbpR5XJaHQ6Z`, target `production`. **Este é o teste que não pode falhar** —
  filtro que bloqueia deploy de código é pior que o problema original.
- **Commit de documentação seguinte:** `05139b3` (`docs: record PV-020 result`, diff = apenas
  `docs/HANDOFF.md`) produziu `dpl_E4c6fcR4ov1nGC3kF24N1xhYAPnV` em estado **`CANCELED`**, sem build.

#### Confirmação do filtro — e a armadilha de leitura

O filtro funciona, mas **não** da forma que o critério de aceite deste card presumia. Registrado em
detalhe porque a leitura errada aqui faria alguém achar que o filtro falhou:

- Um commit de documentação **ainda cria um registro de deployment** na Vercel. O que o
  `ignoreCommand` faz é **cancelá-lo antes do build**, resultando em estado `CANCELED`.
- Portanto, ver um deployment associado a um commit de docs **não** significa que o filtro falhou. O
  que distingue é o estado: `CANCELED` = filtro atuou; `READY` = filtro não atuou.
- Não há build nem consumo de minutos, que era o objetivo.
- O alias de produção **não** mudou: continua servido por `dpl_D1FGTxCs…` (`2826545`, `READY`).
  Comprovado por HTTP em `pastavisa.vercel.app` **depois** do commit de docs — `/login` **200** e
  `/api/health` **200**. Um deployment `CANCELED` não assume o alias.
- Cuidado ao interpretar `get_project`: o campo `domains` lista os domínios apontando para o
  **último** deployment, então ele deixa de mostrar `pastavisa.vercel.app` enquanto o último é o
  `CANCELED`. Não é perda de domínio — foi verificado por HTTP.

Resumo dos dois testes que fecham o card:

| Commit | Diff | Deployment | Estado | Filtro |
|---|---|---|---|---|
| `2826545` | `vercel.json`, `scripts/` | `dpl_D1FGTxCs…` | **`READY`** | não atuou, correto |
| `05139b3` | só `docs/HANDOFF.md` | `dpl_E4c6fcR4…` | **`CANCELED`** | atuou, correto |

#### Convenção que passa a valer

- `[skip ci]` na mensagem **não faz nada** neste projeto e deve sair das mensagens novas: era enganoso
  justamente porque parecia funcionar. A regra 4 da seção 1 foi corrigida.
- O que decide agora é **o caminho do arquivo**, não o texto do commit. Commit que mistura documentação
  e código deploya, como deve.
- A coluna "Produção" da seção 6 continua marcada como não confiável para as linhas anteriores a
  17/08. Não foram reescritas uma a uma: os deployments antigos existem e estão listados na Vercel, e
  reescrever da memória introduziria erro novo. O aviso nomeia o motivo.

---

## PV-021 — Aceitar pendência de dado faltante

**Modelo:** gpt-5.6-terra · **Esforço:** médio · **Prioridade:** P2 produto · **Depende de:** —
**Resultado:** a Ester consegue declarar que aceita entregar sem um dado, e a pasta para de acusar
bloqueio falso.

### Contexto

Levantado pela Ester em 18/08/2026, durante a inspeção do PV-018: *"nem sempre eu tenho essas infos do
cliente, e eu tenho que poder marcar que aceito fazer os documentos sem algum dado do cliente
faltando, como o CNPJ"*.

Dois problemas distintos, e **o primeiro é só de redação**:

1. O rótulo "Bloqueia" no detalhe da pasta mente. Gerar documento nunca dependeu dos campos do
   cliente: o botão é liberado por `prontoParaGerar === 0`, que olha apenas se há documento com
   template escolhido. O `grave: true` alimenta o texto e o cálculo de `prontaParaEntrega`, e quer
   dizer "não está pronta para entrega", não "não dá para gerar". A palavra foi introduzida pelo
   PV-010.
2. Não existe forma de aceitar uma pendência. Uma pasta de cliente que legitimamente não tem o dado
   fica acusando pendência para sempre, e nunca chega a "pronta para entrega".

### Implementação

- Renomear o rótulo: "Bloqueia" → "Falta para entrega". Mesma cor e mesmo símbolo; muda a palavra.
- Coluna nova em `Pasta` para as pendências aceitas, com migration. Guardar **qual** pendência foi
  aceita, não um booleano geral — aceitar a falta de CNPJ não pode silenciar a falta de RT.
- No detalhe, cada pendência de dado ganha ação para aceitar, e a aceita mostra que foi aceita, por
  quem e quando, com forma de reverter.
- Pendência aceita conta como resolvida em `prontaParaEntrega`.

### Testes e aceite

- Aceitar, reverter, e conferir que aceitar uma pendência não afeta as outras.
- Pasta com todo dado aceito chega a "pronta para entrega".
- Nenhuma tela passa a impedir geração que hoje é permitida — este card não restringe nada.

### Fora de escopo

- CPF no lugar de CNPJ e demais variações de identificação; isso é PV-022.

### Commit

`feat: let PastaVISA accept missing client data`

---

## PV-022 — Identificação e concordância no template

**Modelo:** gpt-5.6-sol · **Esforço:** alto · **Prioridade:** P2 produto · **Depende de:** PV-011
**Resultado:** um documento sai correto para cliente pessoa física, e para responsável de qualquer
gênero e categoria profissional.

### Contexto

Levantado pela Ester em 18/08/2026: *"tem cliente que não tem CNPJ mesmo, só CPF, e deveria ter uma
opção para modificar isso nos templates, tirando as menções de CNPJ e trocando por CPF, além de
outras modificações importantes de gênero, categoria profissional, etc"*.

Hoje `cliente_cnpj` é variável fixa em `lib/template-variables.ts` e o rótulo "CNPJ:" está chumbado no
texto dos templates.

**O que torna este card caro, e por que ele não é achar-e-substituir.** Trocar CNPJ por CPF muda a
concordância do documento inteiro: "inscrita no CNPJ" vira "inscrito no CPF", "a empresa" vira "o
profissional". Gênero do responsável técnico e categoria profissional têm exatamente o mesmo
problema. Uma substituição cega produz documento sanitário com erro de português — que é entregue a
órgão fiscalizador.

### Implementação

- Modelar identificação como variante (pessoa jurídica com CNPJ, pessoa física com CPF), não como
  campo solto, e fazer o gerador escolher a redação correspondente.
- Fazer o mesmo para gênero do RT e categoria profissional.
- Definir onde a variante mora: no template, na pasta, ou em ambos com precedência declarada. **Essa
  é a decisão de projeto do card** e deve ser registrada aqui antes de escrever código.
- Cobrir o acervo existente: templates atuais precisam continuar funcionando sem alteração.

### Testes e aceite

- Documento gerado para pessoa física não contém a string "CNPJ" em lugar nenhum.
- Concordância verificada em pelo menos um documento real de cada variante, aberto no Word.
- Templates existentes geram exatamente o que geravam antes.

### Fora de escopo

- Redesenhar as telas de template e legislação; isso é PV-011.

### Commit

`feat: support CPF and agreement variants in templates`

---

## PV-025 — Rodada autenticada de homologação

**Modelo:** gpt-5.6-sol · **Esforço:** médio · **Prioridade:** P1 lançamento · **Depende de:** conta QA
**Resultado:** os papéis e o ciclo completo de uma pasta comprovados contra a aplicação de verdade.

> **Estado: CONCLUÍDO** em 19/08, nas duas rodadas — local (25/25) e contra produção (26/27, o
> restante é a análise paga do planner, que fica atrás de trava). A limpeza foi conferida no banco e
> no Storage de produção. A premissa do card sobre "as contas QA" estava errada, e o achado está em
> `### Resultado`. A rotação de credenciais foi decisão da Ester — registrada em `### Credenciais`.

### Contexto

É o resto do PV-012. Tudo que não dependia de conta foi entregue e está verde, inclusive em
produção. O que ficou exige credencial de conta QA, e credencial é manuseio de segredo: quem digita
é a Ester. A premissa que falhou não foi do card, foi de quem podia executá-lo.

As specs já existem, em `tests/e2e/authenticated-flow.spec.ts`, e hoje se anunciam como puladas.
Este card é rodá-las, ler o que elas acharem e consertar.

### Arquivos e implementação

- Rotacionar a senha das duas contas QA no painel do Supabase, antes e depois da rodada.
- Exportar `PV_E2E_OPERADOR_EMAIL`, `PV_E2E_OPERADOR_PASSWORD`, `PV_E2E_ADMIN_EMAIL` e
  `PV_E2E_ADMIN_PASSWORD` **na sessão do terminal** — nunca em arquivo (regra 6).
- Rodar `npm run test:e2e` local e depois com `PV_E2E_BASE_URL` apontando para produção.
- Corrigir o que a rodada achar. Se um seletor ou contrato estiver errado na spec, o conserto é
  aqui.
- Fechar o smoke autenticado de 404 da rota removida no PV-019, que ficou pendente por depender de
  login.

### Testes e aceite

- As 8 asserções autenticadas passam: operador 200 em `/api/pastas` e 403 em `/api/templates` e
  `/api/legislacoes`; admin 200 nas três; exclusão de pasta recusada ao operador; e o ciclo pasta →
  documento → análise → aplicação → prévia → download → restauração → limpeza.
- Depois da rodada, **zero** linhas com prefixo `QA-E2E` no banco e nenhum arquivo de QA no Storage.
- Senha das contas QA rotacionada ao final.

### Resultado — 19/08/2026 (rodada local)

**25 de 25 passaram, 27,7 s.** O único não executado é a análise real do planner, atrás de
`PV_E2E_LIVE_ANALYSIS=1` porque é chamada paga.

**A premissa do card estava errada, e isso custou três tentativas.** O card falava em "as duas contas
QA" como se existissem e alguém soubesse a senha. Conferido em `auth.users`, o projeto tinha **duas
contas no total**:

- `esterposte@hotmail.com`, papel `admin` — **não é conta QA, é a conta real da Ester**;
- `pv003-operador-…@qa.pastavisa.invalid`, papel `operador`, criada pelo PV-003 em 08/08 e que
  **nunca fez login uma vez sequer**. A senha foi gerada na criação e, pela regra 6, nunca escrita em
  lugar nenhum. Ninguém tinha como usá-la — nem a Ester, nem o handoff.

Ou seja: a conta existia no banco, contava como "pronta" no PV-003, e era inutilizável. Foi excluída
e substituída por uma conta QA nova, com papel `operador` aplicado por `raw_app_meta_data`.

**Como os papéis passaram.** Operador: 200 em `/api/pastas`, 403 em `/api/templates` e
`/api/legislacoes`, 403 ao tentar excluir pasta — a recusa vem do papel, antes da busca. Admin: 200
nos três. Ciclo completo: cria a pasta, recebe o documento, analisa sem alterar o arquivo, aplica,
prevê, baixa, restaura o original e limpa. **Limpeza conferida depois da rodada: zero pastas no
banco e zero arquivos em `storage/`.**

De quebra, essa rodada provou a torneira do PV-026 pela rede: a limpeza no fim do teste levou junto o
arquivo enviado, contra o servidor de verdade e não contra mock.

### O smoke do PV-019 é 405, não 404 — o card previa errado

A pendência que o PV-019 deixou era "`POST /api/pastas/teste` autenticado retorna 404". Medido:
**retorna 405.** `app/api/pastas/teste/route.ts` foi removido em `a12064d`, mas o caminho continua
casando com o segmento dinâmico `[id]`, que tem `GET`, `PATCH` e `DELETE` e nenhum `POST`. Por isso a
resposta é *método não permitido*, não *não encontrado*.

O que importa foi medido junto e está de pé: **nenhuma pasta é criada.** `GET` e `DELETE` em
`/api/pastas/teste` devolvem 404 normalmente, porque não existe pasta com esse id.

A asserção entrou em `authenticated-flow.spec.ts` medindo as duas coisas — o 405 e a contagem de
pastas antes e depois. Escrever 404 ali reprovaria um comportamento correto e mandaria alguém
"consertar" a rota dinâmica, que é o pior desfecho possível para um teste de homologação.

### Rodada contra produção — 19/08/2026

`PV_E2E_BASE_URL=https://pastavisa.vercel.app`: **26 de 27**, e o não executado é a análise real do
planner, atrás de `PV_E2E_LIVE_ANALYSIS=1` porque é chamada paga. Aqui o ciclo da pasta correu contra
o banco e o Storage de verdade, não contra o SQLite local.

**Limpeza conferida em produção, depois da rodada,** por consulta privilegiada:

| | Antes | Depois |
|---|---:|---:|
| Pastas | 6 | 6, **zero** com prefixo `QA-E2E` |
| Documentos enviados | 54 | 54, **zero** com prefixo `QA-E2E` |
| Órfãos no bucket | 2 · 0,68 MB | 2 · 0,68 MB, os mesmos de `templates/` |

Os 8 objetos que entraram no bucket durante a janela são templates enviados pela Ester entre 11:00 e
11:35, todos referenciados no banco — trabalho normal, não resíduo de teste.

Vale registrar o que essa rodada prova de graça: **a torneira do PV-026 fechada, em produção.** A
limpeza do teste apagou a pasta QA e o documento enviado junto. Antes de hoje esse arquivo teria
ficado no Storage para sempre.

### Credenciais — decisão da Ester

O card previa rotacionar a senha das contas QA ao final. **A Ester decidiu não rotacionar**, optando
por apagar a conversa onde as credenciais apareceram. Fica registrado como decisão dela, com o que
foi dito na hora, para ninguém reabrir o assunto achando que foi esquecimento:

- Apareceram em conversa em 19/08 a senha do admin `esterposte@hotmail.com`, a senha da conta QA
  `operadorqa@teste.com` e, duas vezes, a chave `service_role`.
- Apagar a conversa no aplicativo **não apaga a transcrição local**, que fica em
  `~/.claude/projects/`, um arquivo por sessão. Quem quiser fechar o assunto de verdade apaga também
  esses arquivos.
- Enquanto `operadorqa@teste.com` existir com a senha que foi dita, ela é uma conta de produção com
  papel `operador` — e operador enxerga `/api/pastas` inteiro, com todas as pastas e documentos de
  cliente.
- A chave `service_role` é a de maior alcance: passa por cima de todo o RLS. Trocá-la exige atualizar
  `SUPABASE_SERVICE_ROLE_KEY` na Vercel e redeployar, senão a produção para. Segue como item 4 do
  PV-026.

### Fora de escopo

- Inspeção visual das telas internas, que é outra coisa e continua sendo da Ester.
- Qualquer conserto de produto que a rodada revele: vira card, não entra aqui.

### Commit

`test: run the authenticated PastaVISA homologation`

---

## PV-026 — Limpeza e retenção do Supabase Storage

**Modelo:** gpt-5.6-sol · **Esforço:** médio · **Prioridade:** P1 custo · **Depende de:** —
**Resultado:** o Storage guarda o que está em uso, e nada além disso.

> **Estado: PARCIAL.** Em 19/08 foram feitas as duas metades: a faxina (**333 objetos e 178,4 MB
> removidos**, medição antes e depois em `### Resultado`) e o fechamento das duas torneiras que
> produziam o órfão (`### Torneiras fechadas`). Falta **decidir a retenção de `output/`** — 426,9 MB
> e crescendo —, fechar a terceira torneira achada no caminho (`DELETE /api/templates/[id]`) e a
> varredura por idade do que nasce órfão na extração.

> **Prioridade subiu para P1 em 19/08**, a pedido da Ester: o projeto estourou o limite do plano
> grátis do Supabase e hoje paga o Pro por causa desse acervo. Deixou de ser higiene e virou conta.

### Contexto — medido em 19/08/2026

O banco de dados **não é o problema**: 20 MB, com 6 pastas. O que consome cota é o **Storage: 713 MB
em 1.314 objetos**, no bucket `pasta-visa`.

| O que é | Objetos | Tamanho | Pode sair? |
|---|---:|---:|---|
| `output/` em uso — documento vivo de pasta existente | 579 | 426,9 MB | só por política de retenção |
| `uploads/` órfão — **documento excluído, pasta ainda existe** | 184 | 95,4 MB | **sim, lixo** |
| `uploads/` órfão — **pasta já excluída** | 147 | 82,8 MB | **sim, lixo + retenção de dado** |
| `templates/` em uso — acervo oficial | 330 | 81,9 MB | nunca |
| `uploads/` em uso | 66 | 24,9 MB | não |
| `templates/` órfão | 2 | 0,7 MB | provavelmente envio interrompido |
| `logos/` em uso | 4 | 0,4 MB | não |
| `logos/` órfão | 2 | 0,2 MB | sim |

**333 objetos e 178,4 MB — 25% do bucket — não são referenciados por linha nenhuma do banco.** Não
aparecem em tela, ninguém consegue baixá-los, e mesmo assim ocupam cota e mantêm documento de
cliente guardado por tempo indeterminado.

As duas fontes de órfão estão nomeadas no código:

1. `DELETE /api/pastas/[id]` junta os `outputPath` e chama `deleteGeneratedDocx` em cada um. O
   `uploadPath` — o arquivo que o cliente enviou — fica, porque `deleteGeneratedDocx` só remove sob
   `storage/output`. São os 82,8 MB de pasta já excluída.
2. A exclusão em lote de `uploads-corrigidos` faz o mesmo, e **documenta a escolha em comentário**.
   São os 95,4 MB de documento excluído em pasta viva.

Não é bug de descuido: é uma decisão defensável — não apagar por engano o original de onde tudo
sai — que nunca foi revisitada e cujo custo agora está na fatura.

**Histórico de versões, à parte.** Dentro dos 426,9 MB de `output/`, **176 objetos e 121 MB são
versões antigas** de documentos que já têm versão atual. São o histórico que alimenta "Restaurar
original" e a restauração de versão intermediária. Apagá-los é decisão de produto, não faxina, e por
isso o script **não os toca**.

### Arquivos e implementação

- `scripts/audit-storage-orphans.mjs` — **já escrito** nesta rodada. Recebe um manifesto, confere-o
  contra o bucket e, só com `--apply`, remove. O manifesto carrega nome de documento de cliente:
  fica em arquivo ignorado pelo git e nunca entra em commit, handoff ou chat (regra 6).
- **Achado que mudou o desenho do script.** As tabelas de `public` têm grant **só para `postgres`** —
  nem `anon`, nem `authenticated`, nem `service_role`. É a postura do PV-002: o acervo de documentos
  de cliente não é alcançável pela API REST, com chave nenhuma. Quem lê é o Prisma da aplicação, que
  conecta como `postgres`. Dar `SELECT` a `service_role` só para rodar uma faxina abriria por HTTPS
  todo o acervo a quem tiver a chave — não vale o preço, e a chave é justamente o que mais circula.
- Por isso **quem determina o que é órfão é consulta privilegiada, fora do script**, e o resultado
  chega como manifesto. `storage.objects` dá grant a `service_role`, então listar e apagar continua
  funcionando com a chave de serviço.
- **`DATABASE_URL` não é obtível.** Na Vercel ela está marcada como *Sensitive*, e variável sensível
  é write-only: `vercel env pull` devolve `[SENSITIVE]` — verificado em 19/08, 15 das 43 variáveis
  nessa condição. Do lado do Supabase, a senha do Postgres não é exibida depois da criação do
  projeto; só existe reset, que derrubaria a produção até a Vercel ser atualizada.
- Manifesto de 19/08 gerado e conferido: **333 caminhos, 178,4 MB**, selo
  `md5-caminhos = af30a1d2fcb16de55a8d31bb4d38e59a`. O mesmo md5 foi calculado no banco, com
  `order by name collate "C"`, e bateu — a lista é byte a byte a que o banco aponta.
- Rodado em 19/08 pela Ester, que é quem tem a chave — ensaio primeiro, remoção depois:

  ```powershell
  $env:SUPABASE_SERVICE_ROLE_KEY = "..."
  node scripts/audit-storage-orphans.mjs --manifesto orfaos-2026-08-19.txt
  node scripts/audit-storage-orphans.mjs --manifesto orfaos-2026-08-19.txt --apply
  ```

  A chave não precisa tocar o disco. **Não use `>` no PowerShell 5.1** para escrever `.env`: grava em
  UTF-16 e o `dotenv` lê como lixo — foi o que travou a primeira tentativa em 19/08.
- Cinco travas no script, além do `--apply`:
  - **selo do manifesto:** md5 dos caminhos em ordem de byte. Linha editada, acrescentada ou perdida
    muda o selo e o script para. Provado nos dois sentidos: manifesto intacto passa, manifesto com
    uma linha a mais é recusado.
  - **validade do manifesto:** recusa lista gerada há mais de 2 h (`--validade-horas` ajusta), porque
    entre a consulta e a remoção o banco pode ter mudado.
  - **áreas permitidas:** só `uploads/` e `logos/`. `output/` e `templates/` não saem por aqui nem que
    o manifesto peça — a lista é dado de entrada, não ordem.
  - **existência no bucket:** cada caminho é reconferido contra a listagem real antes de entrar na
    remoção.
  - **piso de idade de 24 h,** lido do bucket e não do manifesto: um envio em andamento existe no
    Storage antes de a linha do banco ser gravada. Medido em 19/08: zero órfão nessa faixa.
- Fechar a torneira, para não voltar a acumular: decidir com a Ester o que `DELETE /api/pastas/[id]`
  e a exclusão em lote fazem com o `uploadPath`, e implementar com a mesma trava de caminho absoluto
  que `deleteGeneratedDocx` já usa.
- Decidir a retenção do histórico e do `output/` entregue: quantas versões guardar, e por quanto
  tempo depois da entrega. Sem isso, os 426,9 MB só crescem — 6 pastas já produziram tudo isso.

### Segurança da chave

A `service_role` passa por cima de todo o RLS: ela lê e apaga qualquer documento de cliente. Vale
para ela o que a regra 6 já diz — nunca em commit, handoff, log, screenshot **nem em chat**. Se ela
aparecer em algum desses lugares, é considerada vazada e tem de ser trocada, o que envolve atualizar
`SUPABASE_SERVICE_ROLE_KEY` na Vercel e redeployar, senão a produção para.

Precedente: em 19/08 a chave legada foi colada no chat e precisou ser rotacionada.

### Testes e aceite

- Teste que exclui uma pasta com upload e afirma o comportamento decidido, seja ele qual for.
- Se a decisão for apagar: nenhum caminho fora de `storage/` é aceito, provado por teste.
- Depois do `--apply`, rodar o auditor de novo: zero órfão fora de `templates/`.
- A medição do bucket entra no handoff antes e depois, para a economia ficar registrada.

### Resultado — 19/08/2026

**Parcial.** A remoção foi feita; a causa continua aberta.

**Medição do bucket `pasta-visa`, antes e depois** — regra de aceite deste card.

| Área | Antes | Depois | Variação |
|---|---:|---:|---:|
| `output/` | 579 obj · 426,9 MB | 579 obj · 426,9 MB | intacto |
| `templates/` | 332 obj · 82,6 MB | 332 obj · 82,6 MB | intacto |
| `uploads/` | 397 obj · 203,1 MB | 66 obj · 24,9 MB | **−331 obj · −178,2 MB** |
| `logos/` | 6 obj · 0,6 MB | 4 obj · 0,4 MB | **−2 obj · −0,2 MB** |
| **Total** | **1.314 obj · 713,1 MB** | **981 obj · 534,7 MB** | **−333 obj · −178,4 MB** |

O que saiu é exatamente o manifesto selado, sem sobra e sem excesso: as áreas que a allowlist recusa
— `output/` e `templates/` — não perderam um objeto sequer.

**Aceite conferido depois do `--apply`,** com a mesma consulta privilegiada que gerou o manifesto:
sobraram **2 órfãos, 0,7 MB, todos em `templates/`**. É o resultado esperado, não uma falha — a
allowlist do script recusa `templates/` por princípio, e esses dois parecem envio interrompido do
acervo oficial. **Zero órfão fora de `templates/`.**

O ensaio da Ester devolveu `333 objetos, 178.4 MB` e a remoção devolveu `333 objetos removidos,
178.4 MB liberados` — os mesmos números que a consulta prevê. Antes de autorizar, o conjunto foi
reconferido contra produção: 333 órfãos e selo `af30a1d2…` idênticos ao manifesto, gerado 0,8 h
antes, dentro da validade de 2 h.

`orfaos-2026-08-19.txt` foi apagado depois do uso, como a regra 6 exige: ele carregava nome de
documento de cliente, linha a linha. Nunca foi versionado — `/orfaos-*.txt` está no `.gitignore`.

### Torneiras fechadas — 19/08/2026

Decisão da Ester, tomada depois de ver a medição: **o arquivo sai junto com a linha que aponta para
ele.** A faxina resolvia o passivo; isto é o que impede o acervo de acumular de novo.

`lib/file-storage.ts` passou a ter remoção **por área**, com a mesma trava que o
`deleteGeneratedDocx` tinha desde o PV-004: a área é literal no código de quem chama, nunca vem do
pedido, e referência que aponte para fora dela faz a função **lançar em vez de apagar**. Saíram daí
`deleteUploadedFile` (`storage/uploads`) e `deleteLogoFile` (`storage/logos`).

- `DELETE /api/pastas/[id]` leva junto o `uploadPath` de cada documento de correção **e os dois
  arquivos da extração** (`formsPdfPath` e `documentosElaboracaoPath`), que ninguém tinha notado —
  eram órfãos garantidos a cada pasta excluída.
- `DELETE /api/pastas/[id]/uploads-corrigidos` leva junto o `uploadPath`. O comentário que
  documentava a escolha antiga saiu junto com ela.
- **A logo quase virou perda de dado.** `duplicar` copia o `clienteLogoPath` para a pasta nova em vez
  de gerar cópia no Storage, então o mesmo arquivo pode ter mais de um dono. Só sai quando um `count`
  não acha nenhuma outra pasta apontando para ele. Tem teste nos dois sentidos.
- **Falha ao apagar arquivo derruba a exclusão inteira, de propósito.** Melhor a pasta continuar de
  pé do que a linha sumir e o arquivo virar órfão — que é exatamente o defeito que este card fecha.

Testes: `tests/lib/storage-delete-guard.test.ts` prova a trava de área contra o disco de verdade,
inclusive `..` no meio do caminho e referência do Supabase de outra área;
`tests/correction/pasta-delete.test.ts` e a extensão de `tests/correction/bulk-delete.test.ts` provam
o comportamento decidido, e `tests/correction/pasta-delete-storage.test.ts` prova que a decisão
chega ao disco, contra o SQLite local e a pasta `storage/` de verdade. Suíte em **282**, 19 testes
deste card. `lint`, `tsc --noEmit` e
`check:public-boundary` limpos.

> **Ressalva de histórico.** O código de produção destas três mudanças está no commit `b451225`
> (*"feat: tutorial do planner para o time comercial"*), não em `ad9ace1`. Uma sessão paralela rodou
> `git add -A` enquanto eu editava e levou junto `lib/file-storage.ts` e as duas rotas. Nada se
> perdeu e o conteúdo é exatamente o escrito, mas a mensagem daquele commit não descreve metade do
> que ele carrega. É a regra global 3 na prática: `git add -A` em repositório com duas sessões
> abertas mistura trabalho de cards diferentes, e o `git log` fica mentindo.

> **`npm run build` não foi refeito neste card.** O servidor de desenvolvimento estava de pé para a
> rodada autenticada do PV-025 e `next build` disputaria o `.next` com ele. A mudança é toda de
> servidor — `lib/` e handlers de rota —, sem superfície no bundle do cliente, e por isso a
> auditoria de bundle do `check:public-boundary` não muda de resultado. Fica para a próxima janela
> em que o servidor puder cair.

### O que falta — o card segue aberto

1. **Decidir a retenção de `output/`** — 426,9 MB, dos quais 121 MB em 176 versões antigas. Hoje é o
   maior item do bucket e o único que só cresce. É decisão de produto: quantas versões guardar e por
   quanto tempo depois da entrega.
2. **Terceira torneira, achada ao fechar as duas primeiras e não executada:**
   `DELETE /api/templates/[id]` apaga a linha e deixa o `arquivoPath` em `storage/templates`. São os
   2 órfãos e 0,7 MB que sobraram depois da faxina. **Não foi junto de propósito**, por dois motivos
   que mudam o desenho: `snapshotTemplateVersion` grava em `TemplateVersao` o **mesmo** `arquivoPath`
   do template, então o arquivo é compartilhado entre a versão e o original e a checagem tem de
   varrer as duas tabelas; e `TemplateVersao` é lida por `$queryRaw` justamente porque a tabela pode
   não existir no banco, o que faz a checagem precisar de um caminho de falha próprio. Template é o
   acervo oficial, o de maior valor — não entra de carona num commit de faxina.
3. **Órfão que nasce órfão.** `/api/extrair` grava o PDF e o DOCX em `storage/uploads` **antes** de
   existir linha de `Pasta`: só o `confirmar` cria a pasta. Assistente abandonado no meio deixa dois
   arquivos que nunca tiveram dono, e nenhuma exclusão vai alcançá-los — isso pede varredura por
   idade, não remoção em cascata.
4. **Trocar a chave de serviço.** Ela foi colada no chat em 19/08 e é considerada vazada. A troca
   exige atualizar `SUPABASE_SERVICE_ROLE_KEY` na Vercel e redeployar, senão a produção para.

### Fora de escopo

- Backup do acervo oficial de templates.
- Mudar de provedor ou de plano.

### Commit

`fix: stop the Supabase bucket from keeping files nothing points to`

---

## PV-027 — Teto do planner é por IP, não por atendimento

**Modelo:** gpt-5.6-terra · **Esforço:** baixo · **Prioridade:** P3 · **Depende de:** —
**Resultado:** o comercial sabe qual é o teto, e ele não é atingido em uso normal.

### Contexto

Medido no PV-012: a regra do firewall responde 429 com `x-vercel-mitigated: deny` e conta
`analisar` e `pdf` **juntos**, por IP, 10 a cada 5 minutos.

Numa equipe comercial atendendo do mesmo escritório — ou seja, atrás do mesmo IP —, esse teto é
compartilhado. Duas pessoas fazendo pré-planejamento ao mesmo tempo, cada uma refazendo a análise
uma ou duas vezes, chegam perto. A pessoa do outro lado vê "Não foi possível analisar agora", que
não diz o que aconteceu nem o que fazer.

Não sabemos ainda se isso já mordeu alguém. O card começa por descobrir isso.

### Arquivos e implementação

- Olhar o que a Vercel registra de 429 nessas duas rotas nos últimos 30 dias.
- Se houver bloqueio real: rever a janela e a contagem, lembrando que o plano Hobby permite uma
  regra só (ver PV-007).
- Independente disso, tratar o 429 na interface: hoje ele cai no texto genérico de falha. A pessoa
  precisa saber que é limite temporário e que basta esperar.

### Testes e aceite

- Teste de que a resposta 429 rende mensagem própria, e não a genérica.
- Se a regra mudar, `scripts/planner-firewall-rules.json` e o teste de especificação mudam junto.

### Fora de escopo

- Autenticar o planner. Ele é público por decisão de produto (regra global 7).

### Commit

`fix: tell the salesperson when the planner hits its limit`

---

## PV-036 — Formulário próprio: dados, gravação e link da cliente

> **Estado: PARCIAL** — código, migration e testes prontos no branch, sem push. Falta a Ester
> confirmar as decisões 2 e 3, aplicar a migration em produção com o deploy e o limite global no
> firewall. Ver `### Resultado — 03/12/2026`.

**Prioridade:** P1 produto · **Esforço:** alto · **Depende de:** três decisões da Ester (abaixo)
**Resultado:** a resposta da cliente passa a existir no banco do PastaVISA, com rascunho salvo e
arquivos no Storage, pronta para a tela do PV-037.

### Contexto

Fonte: seções 3, 4 e 5 de `docs/formulario-proprio/HANDOFF-FORMULARIO-E-SGQ.md`. O protótipo
`prototipo-formulario-v2.html` é a especificação de comportamento (campos, condicionais, bloqueios,
texto dos termos). Hoje a resposta vem do forms.app (`lib/formsapp.ts`, `app/api/formsapp/**`), que
não baixa fotos pela API e não faz condicional por tipo de estabelecimento.

### Decisões a pedir à Ester antes de codar

1. **Como nasce o link da cliente:** gerado à mão no app, por pasta, ou automático a partir da venda na
   Cakto.
2. **Exceção às regras globais 7 a 9:** o formulário é público e precisa guardar dados pessoais e
   fotos. Registrar no card o que a interface pública pode dizer e por quanto tempo a resposta fica
   guardada (a retenção de 30 dias do PV-026 conta da entrega).
3. **Proteção do link:** token longo por pasta basta, ou pede também CNPJ ou e-mail para abrir.

### Respostas da Ester (03/12/2026)

1. **Link semiautomático, puxado do ERP, com o clique dela.** Não puxar direto da Cakto: o ERP já
   recebe a Cakto e pega também as vendas por link de pagamento. O app lista as vendas da Pasta
   Personalizada e a Ester aperta "enviar link"; nada sai para a cliente sem esse clique. A fila do
   ERP virou o **PV-044**. Até ele existir, o link nasce pela rota interna `POST /api/formularios`
   com os dados da compra digitados.
2. **Retenção: não respondida.** Adotado o padrão recomendado, **a confirmar com a Ester**: fotos,
   logo e resposta saem 30 dias depois da entrega, junto com a pasta (PV-026); o aceite (data, nome
   de quem assinou e rubrica) fica 5 anos como prova da contratação; rascunho nunca enviado sai em
   90 dias. As regras 7 a 9 continuam valendo para o planner. O formulário é exceção a elas só no
   que guarda (resposta, arquivos e aceite); o vocabulário da regra 8 vale também para ele, e o
   `check-public-boundary` confere isso.
3. **Proteção: não respondida.** Adotado o padrão recomendado, **a confirmar com a Ester**: só o
   token, de 256 bits, que vence em 90 dias; a Ester gera outro quando precisar. Pedir e-mail
   trava quem comprou com outro; pedir CNPJ não serve para quem ainda não tem.

### Implementação

- Tabela nova com a resposta estruturada (JSON), estado (`rascunho`, `enviada`), token do link e
  datas. Manter `schema.prisma` e `schema.supabase.prisma`, com migration.
- Rotas públicas só para: abrir pelo token, salvar rascunho, subir arquivo, enviar. Rate limit e
  tamanho máximo de arquivo. Nada de listagem.
- Fotos, logo, rubrica e termos próprios anexados no bucket `pasta-visa`, numa área própria, com a
  mesma trava de área do PV-026.
- O servidor confere os bloqueios de envio da seção 4 (fotos ou projeto, logo, aceite e rubrica); o
  resto vira lista de pendências gravada com a resposta.
- `check-public-boundary.mjs` passa a cobrir as rotas novas.

### Testes e aceite

- Token errado ou vencido não abre nada; resposta de uma pasta nunca aparece em outra.
- Envio sem foto, logo, aceite ou rubrica é recusado pelo servidor, não só pela tela.
- Rascunho salvo num aparelho abre em outro pelo mesmo link.

### Fora de escopo

A tela (PV-037), a ligação com o planejamento (PV-038) e a busca Anvisa (PV-039).

### Resultado — 03/12/2026

Commit `f0fd094` no branch `claude/stoic-jang-086fb9`, **sem push**: a visibilidade do
repositório e o deploy na Vercel do Michel estão em discussão, e a Ester não pediu push.

**O que entrou**

- Tabela `FormularioCliente` em `schema.prisma` e `schema.supabase.prisma`, com
  `prisma/migrations/20261203120000_add_formulario_cliente` (SQLite) e
  `supabase/migrations/20261203120000_add_formulario_cliente.sql` (RLS ligada, sem privilégio para
  `anon`, `authenticated` e `service_role`, como a `ContagemPaginas`). Colunas: `resposta` (JSON da
  tela), `arquivos` (referências no Storage, escritas só pelo servidor), `estado`
  (`rascunho`/`enviada`), `tokenHash`, dados da compra, `vendaId` único e `vendaOrigem`
  (`manual`/`erp`), `pastaId` sem chave estrangeira (o PV-038 preenche), `pendencias` gravadas no
  envio, `aceiteEm`, `aceiteNome`, `autorizaUso`, `expiraEm`.
- Rotas públicas, só estas quatro, em `app/api/formulario/[token]/`: `GET` abre, `PUT` salva o
  rascunho, `arquivo` (`POST`) sobe arquivo, `enviar` (`POST`) envia. Nenhuma lista nada. Token
  mal formado, desconhecido ou vencido dá o mesmo 404. Limite de pedidos por IP em cada rota
  (`lib/formulario/acesso.ts`: abrir 30, salvar 60, arquivo 40, enviar 10 por minuto, por instância).
- Rotas internas, com login: `POST /api/formularios` cria o link de uma compra (devolve o link uma
  vez só; o banco guarda o SHA-256 do token) e `POST /api/formularios/[id]/link` gera outro, que
  derruba o anterior e mantém o rascunho. A mesma `vendaId` não ganha dois formulários (409).
- Arquivos em `storage/formularios/<id do formulário>/<campo>/`, caminho decidido pelo servidor a
  partir de uma lista fechada de campos e tipos (`lib/formulario/arquivos.ts`). Até 4 MB pela rota;
  acima disso, upload assinado direto ao Supabase, como o `/api/uploads/sign`. Teto de 25 MB por
  arquivo, 20 por campo e 120 por formulário. `deleteFormularioFile` usa a trava de área do PV-026.
  Envio simultâneo de várias fotos não perde referência (gravação condicionada a `atualizadoEm`).
- Envio conferido no servidor (`lib/formulario/pendencias.ts`, porta do `pend()` do protótipo com
  os ajustes de 3.9): trava sem foto das salas e do banheiro (e do DML e do abrigo quando existem),
  ou sem o projeto se está em obra, sem logo, sem aceite, sem rubrica ou sem o nome de quem assina.
  Só conta arquivo que existe no Storage e está na área do próprio formulário. O resto vira
  pendência gravada; o aviso de competência é marcado `interno` e não vai para a tela da cliente.
- Corrigir depois de enviar é permitido até o PV-038 gravar `pastaId` (como no protótipo, "se
  corrigir algo, envie de novo"); salvar volta o estado para `rascunho`. O aceite gravado no envio
  não muda com a correção. Com `pastaId`, a cliente só lê (409).
- `scripts/check-public-boundary.mjs`: `/api/formulario` entra na superfície pública e uma checagem
  nova reprova rota pública do formulário sem `formularioPorToken(params.token)` e `limitar(...)`,
  método ou arquivo não previsto, acesso a outra tabela, `findMany`/`count`/`create`/`delete`, e
  `console.*` fora de `logFormulario`. O vocabulário da regra 8 passa a ser conferido também em
  `app/api/formulario` e `lib/formulario`. Conferido à mão: uma rota `lista` com `findMany` e
  `console.log` faz o script falhar com as três razões.
- **Achado e corrigido:** o script já falhava no `main` antes deste card, porque o `/api/cron` foi
  liberado no `isPublicPath` sem entrar na lista `PUBLIC_SURFACE`. Entrou declarado.

**Testes**

- `tests/api/formulario-cliente.test.ts`, 25 casos com banco falso em memória e as rotas reais:
  token errado, mal formado, de caminho (`../../etc/passwd`) e vencido não abrem nem escrevem nada;
  resposta e arquivos de um formulário não aparecem em outro, e a resposta pública não traz
  `supabase://`; envio recusado pelo servidor sem foto das salas, sem banheiro, sem logo, sem
  rubrica, sem aceite e sem nome de quem assina; foto anotada que não chegou ao Storage e referência
  apontando para fora da área também são recusadas; rascunho salvo de um aparelho (IP e navegador
  diferentes) abre em outro pelo mesmo link; novo link derruba o anterior; 31º pedido seguido do
  mesmo IP recebe 429; em obra o projeto substitui as fotos; a trava de área recusa apagar fora de
  `storage/formularios`.
- `tests/auth/authorization.test.ts`: `/api/formulario/...` público, `/api/formularios` e
  `/api/formularios/[id]/link` não.
- `npx tsc --noEmit` limpo; Vitest com 406 testes verdes antes do rebase e **415 verdes** depois
  dele, sobre `c5e63f4` (o PV-042 trouxe os 9 a mais); `check-public-boundary` e `check:deploy` sem
  falha.
  O `npx next lint` dentro do worktree acusa conflito do plugin `@next/next` porque herda o
  `.eslintrc.json` da pasta-mãe; o ESLint com a configuração do projeto
  (`--no-eslintrc -c .eslintrc.json` em `app`, `components`, `lib` e `middleware.ts`) saiu limpo.

**Ação remota: nenhuma.** Sem push, sem migration aplicada no Supabase de produção, sem regra de
firewall. Quando a Ester liberar o deploy, aplicar
`supabase/migrations/20261203120000_add_formulario_cliente.sql` **antes** do código chegar à
produção.

**O que falta (por isso Parcial)**

1. A Ester confirmar as decisões 2 (retenção) e 3 (proteção do link), adotadas pelo padrão
   recomendado.
2. Migration em produção e deploy, quando ela liberar.
3. Limite global por IP no firewall da Vercel para `/api/formulario/*`. O limite do código é por
   instância da função. O plano Hobby tinha uma regra só (PV-007); com o deploy na conta do Michel,
   conferir o plano antes.
4. Apagar os arquivos na retenção: vai para o PV-038, que liga a resposta à pasta (ver lá).

**Fora de escopo, registrado:** a fila de vendas do ERP (PV-044), a tela (PV-037) e a produção
(PV-038).

---

## PV-037 — Formulário próprio: tela da cliente

**Prioridade:** P1 produto · **Esforço:** alto · **Depende de:** PV-036
**Resultado:** a cliente preenche no PastaVISA o que hoje preenche no forms.app.

**Estado em 03/12/2026:** publicado no `main` com o ok da Ester ("Pode publicar"). Tela em
`app/(formulario)/formulario/[token]` e `components/formulario`. Ajustes dela no mesmo dia: textos curtos e diretos; aparelho por
busca na consulta Anvisa do InspecVISA (nome, registro ou foto; caixinha "alugado"); via só no
ozônio; resíduos com "Outro"; fotos do espaço num campo só (`espaco`); assinatura aceita os termos,
sem campo de nome; cláusula de suporte não incluso no item 1; sem a pergunta da Consultoria 360º.
- A busca de aparelho chama `public.anvisa_buscar_aparelho` no Supabase do InspecVISA
  (`pfjacmawaigndqclgvpn`), criada em 03/12 com autorização da Ester; a migração está em
  `C:\Saas\App\supabase\migrations\20261203110000_anvisa_busca_de_aparelho_pastavisa.sql`, ainda sem
  commit no repositório do InspecVISA. Só responde com a chave do PastaVISA (o banco guarda o sha256).
- Busca aproximada (03/12, pedido da Ester, aplicada no banco com o ok dela): se a busca exata não
  acha nada, procura por semelhança no índice trigram de `anvisa_produtos.busca` e devolve
  `aproximado: true`; a tela mostra "Veja os parecidos". Conferido em produção: "ultrafomer" acha
  Ultraformer, "criolipolize" acha criolipólise (0,6 a 2,8 s). Migração em
  `C:\Saas\App\supabase\migrations\20261203170000_anvisa_busca_de_aparelho_aproximada.sql`, também
  sem commit: o checkout do InspecVISA estava em `fix/plano-de-acao-mil-pendencias` com trabalho de
  outra frente; as duas migrações entram num commit próprio a partir do `main` de lá.
- Variáveis: `INSPECVISA_SUPABASE_URL`, `INSPECVISA_SUPABASE_ANON_KEY` e `INSPECVISA_CHAVE_CONSULTA`,
  já no `.env.local`. Em 03/12 a Ester disse que colocou as três na Vercel do Michel. O conector da Vercel
  desta máquina só vê a conta da Ester, então não deu para conferir: o teste é a busca de aparelho
  responder no link de produção depois do primeiro deploy com o PV-037. Sem elas o formulário funciona,
  mas a lista avisa que a busca está fora do ar.
  Conferido em 03/12 depois do deploy: a busca respondeu em produção (`?q=ultrassom` trouxe registros
  válidos), então as três variáveis estão na Vercel. O link de teste é a linha
  `teste8f34b0cfa1f4fed2` da `FormularioCliente`, criada direto no banco, vence em 10/12/2026.
- Rodada final de 03/12, pedidos da Ester: o que falta trava o envio e a pendência é da cliente
  (aviso interno não aparece para ela); "Não tenho essa informação" onde ela pode não saber;
  terceirizados (dedetização e caixa d'água fixos) pedem nome e CNPJ; serviço vago ("injetáveis
  faciais") pede um procedimento por serviço; "Salvar e continuar depois" com o link para voltar;
  barra de baixo menor, com "Enviar para a Ester" ao lado do salvar, desligado enquanto falta algo;
  só os dois azuis do TreinaVISA. Duas abas abertas não se apagam: a resposta guarda a versão
  (`_v`) e o servidor devolve 409. Foto apagada some do Storage (`DELETE .../arquivo`).

### Implementação

- Portar o protótipo v2 para o app, com as decisões de 3.9 que ainda não estão nele: vínculo CLT ou
  PJ de cada pessoa da equipe, fachada facultativa, região só com as quatro caixas e detalhe
  facultativo, via facultativa com múltipla escolha, produto em campo livre.
- Campo para a cliente **anexar os termos que já usa** (achado da seção 10).
- Consulta do CNPJ pela BrasilAPI, com a opção "Ainda não tenho CNPJ".
- Aparelhos em texto livre e foto da etiqueta até o PV-039 existir.
- Termos com o texto integral do protótipo (`TERMS` e `AUTH`), já com Cakto no item 9.
- Identidade da seção 6 e regras de escrita da seção 9 (sem travessão, embelezamento sem
  "paciente").
- Esta tela é pública e é usada no celular. A decisão "PastaVISA só desktop" de 4.5 vale para o app
  interno, não para ela.
- **Contrato com o PV-036.** Página em `/formulario/[token]` (acrescentar em `isPublicPath` e em
  `PUBLIC_SURFACE` do `check-public-boundary`, com a checagem de vocabulário cobrindo a página).
  `GET /api/formulario/[token]` devolve `estado`, `travado`, `compra`, `resposta`, `arquivos` (sem
  referência do Storage), `pendencias` da cliente e `salvoEm`. `PUT` com `{ resposta }` substitui a
  resposta inteira: salvar só quando algo mudar, porque salvar volta o estado para rascunho. Arquivo:
  multipart (`chave`, `arquivo`) até 4 MB; acima, `POST` JSON (`chave`, `nome`, `tipo`, `tamanho`)
  devolve o upload assinado. Rubrica é arquivo PNG na chave `rubrica`, não vai no JSON. Envio:
  `POST .../enviar` usa a resposta salva; 422 traz `bloqueios`.
- **Nomes que o servidor lê na resposta** (`lib/formulario/pendencias.ts`): os do protótipo, mais
  `servicos[i].vias` (lista, troca o `via` único), `equipe[i].vinc` = `CLT` ou `PJ` com
  `equipe[i].cnpj` na PJ, e a foto da etiqueta na chave `et<id do aparelho>`. As listas de opções
  estão em `lib/formulario/opcoes.ts`.
- **Ozônio:** a lista de vias de 3.9 não tem mais "Bolsa ou insuflação". O servidor marca como
  pendência "conferir na NT Anvisa 41/2026" qualquer via além de "Não se aplica" e "Tópica"; a tela
  não deve afirmar o que a nota reconhece sem a nota conferida.

### Testes e aceite

- `teste-prototipo.py` adaptado ao app: fluxo completo com dados de teste, sem erro de JS e sem
  rolagem horizontal a 390 px.
- Condicionais: sozinha não mostra "quem faz"; embelezamento esconde os itens de saúde; em obra troca
  fotos por projeto.

### CPF da compra e trava depois do envio (03/12/2026)

Pedido da Ester: o CPF vem da compra e aparece para a cliente conferir, com cuidado de LGPD; depois
de enviado, o formulário fica trancado e só quem comprou libera para corrigir.

- **O CPF nunca é gravado em claro, logado nem devolvido.** `POST /api/formularios` aceita `cpf`
  (texto; número ou inválido dá 400) e grava só `compraCpfMascara` (`***.***.*47-**`, dois dígitos) e
  `compraCpfHash` (HMAC-SHA256, chave tirada do `PLANNER_SIGNING_SECRET` por HKDF com o rótulo
  `pastavisa:formulario:cpf:v1`). `lib/formulario/cpf.ts`.
- **Tela:** no Cadastro, "CPF de quem comprou" com a máscara e "Está certo" / "Não é o meu CPF"
  (obrigatório quando a compra tem CPF; "não é" vira aviso interno). A máscara só sai na visão
  enquanto o formulário é rascunho.
- **Trava:** com o estado `enviada`, salvar, subir ou apagar arquivo e reenviar dão 409
  `{enviado:true}`; as gravações exigem `estado:"rascunho"` no `where`, e o envio só grava se resposta
  e arquivos ainda são os conferidos. Nas 24 h depois do envio, o botão "Editar envio" reabre só
  com o link (pedido da Ester, 03/12; a janela conta do último envio, `edicaoLivreAte` em
  `lib/formulario/visao.ts`). Depois disso, a cliente digita o CPF em
  `POST /api/formulario/[token]/liberar`: a tentativa é gasta antes de comparar, numa gravação
  condicionada (pedidos em paralelo não furam o limite); 5 erros travam por 24 h.
- **Rotas internas só para administradora** (`ADMIN_PREFIXES` e `requireAdmin` em cada rota):
  criar link, link novo (zera a trava) e `POST /api/formularios/[id]/liberar` (libera sem CPF e, com
  `cpf`, troca máscara e hash). Compra sem CPF: só a Ester libera.
- **Banco:** colunas `compraCpfHash`, `compraCpfMascara`, `liberarErros`, `liberarBloqueadoAte`
  (`prisma/migrations/20261203180000_formulario_cpf`, `supabase/migrations/20261203180000_formulario_cpf.sql`).
  A do Supabase precisa entrar ANTES do deploy, senão o Prisma quebra em produção.
- **Auditoria (subagente, 03/12):** nenhum vazamento de CPF. Corrigidos: corrida no limite de
  tentativas, máscara com 6 dígitos (deixava ~1000 CPFs possíveis), reenvio refazendo o aceite,
  corrida no envio, rotas internas abertas a operador, CPF numérico aceito em silêncio.
- **Pendente (LGPD e segurança):**
  - upload assinado pedido antes do envio ainda pode terminar depois; o arquivo fica órfão no
    Storage, sem entrar na resposta (a gravação do caminho exige rascunho);
  - trocar o `PLANNER_SIGNING_SECRET` invalida a conferência dos links já gerados (a Ester libera
    pela rota interna ou gera link com o CPF de novo).

---

## PV-038 — Formulário próprio: ligar à produção e aposentar o forms.app

> **Estado: PARCIAL.** Em 04/12/2026 o planejamento ganhou "Trazer do Formulários", e a pasta criada
> fica ligada à resposta. Publicado no mesmo dia (`05e7814` e `3544e6c`). Faltam: as checagens da seção 5 na tela, a retenção e
> aposentar o forms.app depois de uma pasta real passar inteira pelo caminho novo.

**Prioridade:** P1 produto · **Esforço:** médio · **Depende de:** PV-037 (publicado em 03/12)
**Resultado:** o planejamento e a criação da pasta leem a resposta nova, e o forms.app sai.

### Implementação

- O planejamento (`lib/planejamento/*`) ganha "Trazer do formulário" ao lado de "Trazer do forms.app",
  com fotos e logo vindos do Storage, sem passar pelo Drive.
- `lib/pasta-criar.ts` preenche os campos `cliente*` de `Pasta` a partir da resposta estruturada, sem
  mudar o gerador.
- Checagens da seção 5 mostradas na tela, nunca no documento: serviço sem aparelho e o inverso,
  aparelho alugado sem CNPJ, termo genérico sem técnica ("injetáveis", "peeling", "laser"),
  terceirizado sem CNPJ, foto faltando.
- O forms.app só sai depois de uma pasta real rodar inteira pelo caminho novo (memória "testar com
  cliente real").
- **Vindo do PV-036:** ao começar a produção, gravar `FormularioCliente.pastaId` (a cliente passa a
  só ler). As pendências gravadas no envio, com os avisos `interno`, aparecem para a Ester.
- **Formulário como app próprio (decisão da Ester, 03/12/2026):** o formulário da cliente passa a
  morar no app Formulários (repositório `formularios`); o serviço da pasta personalizada continua
  aqui. A resposta enviada chega por `POST /api/integracao/formularios` (chave
  `FORMULARIOS_INTEGRACAO_CHAVE` em `Authorization: Bearer`, conferida em tempo constante; sem a
  variável a rota responde 503) e fica em `RespostaFormulario` (`origemId` único: o reenvio depois
  de corrigir atualiza; com `pastaId` dá 409). Arquivos só com ref `supabase://<bucket>/…/formularios/…`.
  O "Trazer do formulário" do planejamento lê dessa tabela. A tela interna `/formularios` e o CPF
  cifrado foram feitos aqui em 03/12 e revertidos antes de publicar (`01160c2`, `534c60f`): moram no
  app Formulários. O CPF fica até a entrega, para a etiqueta (decisão da Ester); não apagar antes.
- **Retenção (decisão 2 do PV-036, a confirmar):** quando a pasta sai pelo cron de 30 dias, apagar
  com `deleteFormularioFile` as fotos, a logo e os termos da cliente e limpar a `resposta`,
  mantendo `aceiteEm`, `aceiteNome`, a rubrica e `autorizaUso` por 5 anos; rascunho nunca enviado
  sai em 90 dias.

### Entradas (04/12/2026)

- A Ester pediu "vai no PV-038" depois de ver a lista do que falta no app.
- Estado conferido em produção no mesmo dia: o Formulários já tem `PASTAVISA_URL` e
  `PASTAVISA_INTEGRACAO_CHAVE`. `RespostaFormulario` estava vazia: só havia 3 rascunhos, nenhum
  enviado. O planejamento só sabia trazer do forms.app.

### Decisões de projeto (04/12/2026)

- **Quem monta o texto legível é o Formulários.** O envio passa a levar `leitura`: as seções que o
  painel mostra e o título de cada campo de arquivo (`lib/pasta/evento.ts`, `leituraDaPasta`). O
  PastaVISA não conhece as perguntas, então a ILPI e o futuro formulário de alimentação (PV-045)
  entram sem mudança aqui. Ela fica na coluna nova `RespostaFormulario.leitura` (migration
  `20261204160000_resposta_formulario_leitura`). Quando a leitura falta ou vem fora do formato, a
  resposta continua valendo e o PDF lista os dados crus como "caminho: valor".
- **Mesmo caminho do forms.app.** "Trazer do Formulários" fica ao lado de "Trazer do forms.app". O
  servidor monta um PDF com as seções, as pendências do envio (os avisos `interno` aparecem como
  "Aviso para a equipe") e o aceite. As fotos, a logo e os termos da cliente descem um a um, pelo
  Storage do PastaVISA. O arquivo da logo leva "logo" no nome, e o planejamento a marca sozinho. A
  assinatura não desce, porque só prova o aceite. O gerador de PDF foi separado em
  `lib/pdf-respostas.ts` e serve aos dois caminhos.
- **A pasta nasce ligada à resposta.** `criar-pasta` recebe `respostaFormularioId` e grava
  `RespostaFormulario.pastaId`, só se ainda estiver vazio. Com isso o custo da pasta já acha a venda
  pelo ERP, e um reenvio da cliente é recusado com 409. A lista marca "já virou pasta".
- **Ficou para depois**, para não mexer em mais coisa sem cliente real:
  - preencher os campos `cliente*` direto da resposta, porque hoje o planejamento já lê o PDF;
  - as checagens da seção 5 na tela;
  - a retenção.

### Verificação (ISO 9001 8.3.4)

- **Testes novos:**
  - PastaVISA, `tests/lib/formulario-recebido.test.ts`: os arquivos com título, a logo, a
    assinatura de fora, os blocos do PDF, os dados crus e a leitura inválida;
  - PastaVISA, `tests/api/integracao-formularios.test.ts`: a leitura é guardada e a inválida é
    ignorada;
  - Formulários, `tests/evento.test.ts`.
- **Suítes completas:** PastaVISA 466 testes, Formulários 114. `tsc` sem erro nos dois.
  `check:public-boundary` íntegra.
- **Na tela, com uma resposta de teste no banco local (`localhost:3101`):**
  - a lista mostrou a cliente, a empresa e "2 arquivo(s)", sem contar a assinatura;
  - "Trazer" desceu o PDF, a logo (marcada como logo) e a foto de "Salas";
  - o PDF saiu em seções, com as pendências e o aceite;
  - as rotas recusaram a assinatura (`rubrica.0`) e um id de arquivo forjado, com 404;
  - a ligação com a pasta gravou a primeira vez e não mudou na segunda;
  - o servidor não registrou erro.
- A resposta de teste foi apagada do banco local depois.

### Validação — falta

- Uma cliente real envia o formulário, a Ester traz a resposta no planejamento e cria a pasta.
  Antes disso o forms.app continua.

### Achados (ISO 9001 10.2)

- Na leitura do Formulários, "Quem atende" mostra o valor cru (`admin`) quando a pessoa cadastra a
  equipe. O painel mostra igual. Ajustar o texto no Formulários.
- O Formulários não sabe que a pasta começou: a cliente ainda pode corrigir, e o reenvio é recusado
  (409, evento "recusado"). Avaliar se o painel do Formulários deve mostrar isso.
- **Ordem de publicação:**
  1. aplicar a migration da coluna `leitura` no Supabase;
  2. publicar o PastaVISA;
  3. publicar o Formulários.

  O PastaVISA lê e grava a coluna nova: sem a migration, a lista e a integração quebram.

### Resultado — 04/12/2026

- **Supabase de produção:** a migration `resposta_formulario_leitura` foi aplicada antes dos
  deploys. A coluna `leitura` existe (`text`, aceita nulo).
- **PastaVISA:** `05e7814` (`main`), Vercel `dpl_4AfCL2eiwJoNCNeEK13YWY5gWE1U` `READY`, alias
  `pastavisa.treinavisa.com.br`. Smoke:
  - `/api/health` e `/login` responderam 200;
  - `/api/respostas-formulario` sem login respondeu 401;
  - a integração sem chave respondeu 401.
- **Formulários:** `3544e6c` (`main`), Vercel `dpl_8zhQ5HHtnpFNcvzbWA9HjXFQJEHW` `READY`. `/pasta`,
  `/triagem/vistoria` e `/login` responderam 200; `/formularios` mandou para o login.
- **Falta:** a validação com uma cliente real (seção Validação).

---

## PV-039 — Aparelhos pela consulta Anvisa do InspecVISA

**Prioridade:** P2 · **Esforço:** médio · **Bloqueado:** falta decidir onde mora a consulta Anvisa do
InspecVISA e como o PastaVISA a chama (API, tabela compartilhada ou cópia periódica). Pendência da
seção 8 do handoff do formulário.
**Resultado:** a cliente acha o aparelho por registro, nome ou marca e só corrige.

Sem base de terceiros. Quando não achar, segue o texto livre do PV-037. A leitura da etiqueta por foto
é fase 4 e não entra aqui.

---

## PV-040 — Termo próprio da cliente preservado na produção

**Prioridade:** P1 qualidade · **Esforço:** médio · **Depende de:** — (o anexo pelo formulário vem
com o PV-037; até lá o termo chega pelos arquivos do planejamento)
**Resultado:** o termo que a cliente já usa não é reescrito no padrão da pasta sem ela ver.

### Contexto

Achado de 02/12/2026 (Cliente G): o TCLE próprio dela foi reescrito no padrão da pasta, ganhou cuidados
sem fonte e perdeu o laser e o LED do acompanhamento. Quem percebeu foi a cliente.

### Implementação

- No planejamento, marcar um arquivo como "termo próprio da cliente" e ligá-lo ao TCLE
  correspondente.
- Na geração, esse TCLE parte do texto da cliente, e o app lista as mudanças técnicas (o que entrou,
  o que saiu) para Ester aprovar antes de seguir.

### Aceite

- Nenhuma etapa, equipamento ou cuidado do termo original some sem aparecer na lista de mudanças.

---

## PV-041 — Indicação de uso do equipamento no planejamento

**Prioridade:** P1 sanitário · **Esforço:** médio · **Depende de:** —
**Resultado:** procedimento feito com equipamento fora da indicação registrada vira alerta antes da
pasta ser produzida.

### Contexto

Achado de Ester em 02/12/2026: o manual V1.3 do Adorned (Probio, notificação 81405469002) não traz
região íntima, e o aplicador íntimo do Ultramed MPT (Medical San, registro 81243819008) é só para
pele. A pasta descrevia os dois em uso íntimo.

### Implementação

- Para cada par procedimento e equipamento do planejamento, registrar a indicação de uso tirada do
  manual registrado (arquivo do manual nos anexos do planejamento ou texto colado).
- Sinalizar na tela quando a região ou a via do procedimento não estiver na indicação. O alerta fica
  na tela, nunca no documento.
- Começar por indicação digitada ou extraída do manual anexado. Ligar à consulta Anvisa é do PV-039.

### Aceite

- Os dois casos acima, com os manuais reais, geram alerta; um par dentro da indicação não gera.

### Resultado — 03/12/2026

**Concluído.** Os dois casos do achado, com o texto dos manuais reais, geram alerta; pares dentro da
indicação não geram. Commits `e3b3b10` (checagem e tela) e `6ccf3e3` (ajuste aos manuais reais), branch
`claude/wizardly-perlman-e5c122`, sem push.

**O que mudou:**

- `lib/planejamento/indicacao.ts`: para cada par da matriz (P## × E##), lê a região ou a via no nome do
  procedimento (região íntima, região dos olhos, face, pescoço e colo, corpo, couro cabeludo, uso
  intracavitário ou em mucosa) e compara com o trecho do manual. Situações possíveis: fora da
  indicação, dentro, sem indicação registrada, procedimento sem região ou via.
- **Os manuais reais indicam por condição, não por região.** O Adorned V1.3 (item 7, p. 4) indica
  estrias, cicatrizes e flacidez tissular e atinge "somente o estrato córneo". O Ultramed MPT
  (item 1.2, p. 5) indica gordura localizada e flacidez. Nenhum dos dois cita região. Por isso a
  **região íntima e o uso em mucosa só contam quando estão escritos no manual**. Face, corpo e as
  demais regiões só são cobrados quando o manual delimita regiões ou as exclui. Com a regra da
  primeira versão, todo procedimento facial com esses aparelhos daria alerta falso.
- **Nome de acessório não é indicação.** O Ultramed tem um "Aplicador Íntimo MPT", e a tabela de
  partes aplicadas (item 4.9, p. 20) dá "Pele" como tipo de contato. Por isso "aplicador íntimo",
  "ponteira facial" e nomes parecidos não contam como região indicada.
- O que o manual exclui ("não", "exceto", bloco de contraindicações) pesa mais que o que ele indica.
  A "Região ocular", que o Ultramed lista entre as partes onde não usar (item 1.3), gera alerta.
- Texto extraído de PDF: os espaços duplos ("Aplicador  Íntimo") viram um só. Antes disso, o alerta
  do Ultramed sumia quando a checagem recebia o manual inteiro. A negação vale até o ponto final,
  para pegar listas com `;`.
- `Planejamento.indicacoes` é opcional, então os rascunhos antigos continuam abrindo. A IA preenche
  quando o manual vem entre os arquivos ou no texto colado, copiando o trecho do aplicador usado no
  procedimento. Sem manual, fica vazio.
- Tela `/planejamento`: bloco "Indicação de uso dos equipamentos" depois da matriz, um por par, com
  o trecho, a fonte e a situação. Os pares fora da indicação aparecem também em vermelho no alto da
  coluna da esquerda. O DOCX e a criação da pasta recebem o plano sem `indicacoes`.

**Testes:** `tests/lib/planejamento-indicacao.test.ts` (12 casos, com os trechos reais dos dois
manuais) e `tests/ui/planejamento-indicacao.test.tsx` (tela: alerta, trecho colado muda a situação
para "Dentro da indicação", corpo do "Baixar DOCX" sem `indicacoes`). `npx tsc --noEmit` e
`npx next lint` limpos; Vitest com 55 arquivos e 394 testes passando.

**Conferido fora dos testes,** com o texto inteiro dos dois PDFs como entrada: o alerta de uso íntimo
se mantém nos dois manuais, e o Ultramed exclui a região ocular. O manual inteiro, porém, gera ruído:
no Adorned, "corpo" e "capilares" aparecem fora da indicação, e um procedimento facial dá alerta
falso. A entrada certa é o trecho de indicação, contraindicações e partes aplicadas, que é o que a
IA foi instruída a copiar.

**Não conferido:** a tela num navegador logado (pede a conta da Ester) e a leitura de um manual em
PDF pela IA numa rodada real do planejamento.

**Limite conhecido:** a comparação vai até a região, não até a parte do corpo. Um manual que só cita
abdômen cobre um procedimento em glúteo.

**Fora de escopo:** consulta Anvisa do InspecVISA (PV-039).

---

## PV-042 — Checagens de liberação: arquivo duplicado e Guia × entrega

**Prioridade:** P1 qualidade · **Esforço:** baixo a médio · **Depende de:** —
**Resultado:** a pasta não sai com arquivo sobrescrito, sobrando ou faltando.

### Contexto

Dois achados da revisão de 03/12/2026: o DOCX "MODELO DE PROTOCOLO INSTITUCIONAL" ficou idêntico ao
protocolo curto, e o PDF dele ia para a impressão com o nome do modelo; e PDFs com nome antigo
(microagulhamento) ficaram ao lado dos renomeados, na pasta de impressão e no Drive da cliente.

### Implementação

- Ao lado da varredura atual (`lib/revisao/varredura.ts`, rota `pastas/[id]/varredura`):
  1. alerta quando dois arquivos têm o mesmo conteúdo (hash) e nomes diferentes;
  2. comparação da lista do Guia de Utilização com os arquivos da pasta de entrega, apontando o que
     sobra e o que falta. A pasta de entrega é escolhida no disco, como o seletor de pasta do
     planejamento.

### Aceite

- Os dois casos acima reproduzidos com arquivos de teste geram alerta; pasta coerente não gera.

### Resultado — 03/12/2026

Commit `8d89770`, feito na `main` local. **Sem push e sem deploy:** a Ester está decidindo se o
repositório fica privado, e a Vercel do Michel pode bloquear deploy de repositório privado no plano
gratuito.

#### O que entrou

- `lib/revisao/liberacao.ts`: lê a tabela do Guia (colunas "N" e "Documento"; a segunda tabela do
  Guia, de frequência, é ignorada), calcula a assinatura de cada arquivo e compara.
- `components/pasta/ConferenciaEntrega.tsx`, na tela de varredura: "Escolher a pasta" abre a
  "Pasta Sanitária Digital" da cliente. O navegador lê os arquivos, nada vai para o app, no mesmo
  desenho da contagem de páginas.
- **Duplicado:** DOCX é comparado pelo texto do corpo, porque o Word regrava datas e ids a cada
  salvamento e dois DOCX iguais nunca têm os mesmos bytes. PDF é comparado pelos bytes. O mesmo nome
  em DOCX e em PDF não conta como duplicado.
- **Guia × entrega:** por subpasta (Editáveis, PDF), lista o que não está no Guia e o que do Guia
  falta. Subpasta sem nenhum documento do Guia ("Bônus", "Fotos + docs") fica de fora. Arquivo de
  trava do Word (`~$`) e o que não é DOCX nem PDF são ignorados.
- `components/ui/Surface.tsx`: o texto dos cabeçalhos de card perdeu o `max-w-2xl` (regra global da
  Ester: texto não leva largura máxima). Quando falta espaço, os botões descem para a linha de baixo.

#### Evidência

- 9 testes novos em `tests/lib/revisao-liberacao.test.ts`, incluindo DOCX sobrescrito com bytes
  diferentes, PDF de nome antigo sobrando e pasta coerente sem alerta. Suíte 381 → **390**, `tsc` e
  `next lint` limpos.
- Na tela, com arquivos sintéticos injetados no seletor: apareceram o par sobrescrito, a sobra em
  Editáveis e PDF e a falta em PDF, e a subpasta Bônus ficou de fora. Sem erro no console.
- **Prova em pasta real (Cliente G), só leitura, no Drive:** o Guia tem 119 documentos. Em Editáveis
  sobra "MODELO DE PROTOCOLO INSTITUCIONAL DE PRESCRIÇÃO DE MEDICAMENTOS", que não está no Guia. Em
  PDF sobram esse mesmo modelo e os **dois PDFs antigos de microagulhamento** (POP e TCLE), ou seja, o
  achado de 03/12 continua na pasta "PDF" do Drive. Nenhum duplicado hoje: o DOCX do modelo já foi
  refeito com conteúdo próprio. Ficou para a Ester decidir se o modelo entra no Guia ou sai da pasta.

#### Limite conhecido

PDF gerado de dois DOCX iguais só é pego pelos DOCX, porque PDFs exportados em momentos diferentes
têm bytes diferentes. Ler o texto do PDF no navegador pediria o pdf.js; não entrou.

---

## PV-043 — Registro de alteração depois da entrega

**Prioridade:** P2 qualidade · **Esforço:** médio · **Depende de:** —
**Resultado:** correção feita depois da entrega não fica só na pasta de trabalho.

### Contexto

Em 03/12/2026 uma correção pós-entrega precisou ser levada à mão para o Drive da cliente, em DOCX e PDF.

### Implementação

- Quando um documento muda numa pasta com etapa "entregue", o app cria um registro de alteração com
  duas marcações: pasta de trabalho atualizada e Drive da cliente atualizado (DOCX e PDF).
- A tela da pasta lista os registros com marcação em aberto.
- Registro de não conformidade do SGQ (fase 3) pode reaproveitar esta tabela; não entra aqui.


## PV-044 — Vendas da Pasta Personalizada vindas do ERP

**Prioridade:** P1 produto · **Esforço:** médio · **Depende de:** PV-036 e um PR no ERP
**Resultado:** a Ester vê no PastaVISA as vendas das duas pastas personalizadas e aperta "enviar
link" em cada uma que aprovar, sem cadastrar a cliente à mão.

**Estado em 03/12/2026 (lado do ERP pronto, card 10310 do ERP):**
- Rotas em https://adm.treinavisa.com.br, capacidade `pasta_operar`, `Authorization: Bearer` só do
  servidor: `GET /api/integracao/pastas` → `{itens:[{id, status (paga|reembolsada), pago_em,
  reembolsada_em, nome, email, produto, versao, produto_id, plataforma (cakto|hotmart|direta)}]}`,
  da mais antiga para a mais nova; `POST /api/integracao/pastas/{id}/enviado` → 204, 409
  `ja_enviado`, 409 `fora_da_fila` (reembolsada) ou 404. Valem os nomes do ERP (`enviado`), não
  `enviada` como está mais abaixo.
- Entram as duas pastas personalizadas, qualquer plataforma, só o pedido principal da Cakto, vendas
  pagas a partir de 03/12/2026. Reembolsada sem link aparece até o dia seguinte e sai (PR #1007 do ERP).
- Variáveis: `ERP_URL` e `ERP_API_KEY`. Dev: já gravadas no `.env.local` com a conta de teste
  (`so_pessoas_teste`; a lista só mostra venda de pessoa de teste). Produção: a chave da conta
  "PastaVISA" ainda não existe; quem criar (ERP, Equipe → Acessos) grava direto na Vercel do
  Michel, ambiente Production, com `ERP_URL`.

### Contexto

Decisão 1 do PV-036 (03/12/2026): o link é semiautomático. O PastaVISA não puxa da Cakto: puxa do
ERP, que já recebe a Cakto e também as vendas por link de pagamento. Quem decide o envio é a Ester.

Levantamento feito pela sessão do ERP "Integração personalizador com validação Cakto" no código do
ERP (`origin/main` `3bdbe8fb`), sem mudar nada:

- A venda fica no núcleo `venda` (Hotmart e Cakto); o bruto da Cakto em `cakto_transacoes`
  (`payload_bruto`). O produto se liga à variação por `produto_canal` e `vw_vinculo_produto`. A
  Pasta Sanitária 100% Personalizada tem três variações em `produto_variacao`: Digital, Impressa
  P&B e Impressa Colorida.
- Campos por venda: `id`, `plataforma`, `id_externo`, `data_transacao`, `status`, `pessoa_id`
  (nome e e-mail em `pessoa` e `identidade`), `nome_produto`. Pago é `APPROVED`/`COMPLETE`;
  reembolso é `REFUNDED`/`CHARGEBACK`. Só o pedido principal (`offer_type` `main` ou ausente).
- Já existe o molde: contas de serviço com chave `tv_secret_…` em `Authorization: Bearer` e
  capacidades (é assim que o InspecVISA entra), e a fila de convites
  (`GET /api/integracao/convites` mais `POST .../{id}/convidada`).
- **Venda por link de pagamento** (corrigido pela sessão ERP "Acesso às pastas de produtos", que
  leu o código depois): entra na mesma tabela `venda` com `plataforma = 'direta'` e
  `tipo_pagamento = 'link_pagamento'` (migration 000276), lançada na tela de Vendas, botão "Nova
  venda" (`internal/vendadireta`, card 10118). Na venda `direta`, `id_produto_externo` já é o id da
  folha. A primeira sessão, que procurou só `payment_link` na ingestão da Cakto, não tinha achado.
  A fila precisa incluir a plataforma `direta`, além de `cakto` e `hotmart`. Um pagamento com dois
  produtos vira duas vendas.
- A versão é a folha do produto (`produto_variacao`), lida por `vw_vinculo_produto` com
  `(plataforma, id_produto_externo)`; não ler as colunas `id_variacao`, marcadas para sair. Pelo
  card 309 do ERP, as folhas são Digital, Física Colorida e Impressa P&B (ids não conferidos em
  produção). Existe também a "Pasta Sanitária Personalizada para Serviços de Alimentação": decidir
  com a Ester se entra na fila.
- `GET /api/hub/compras?email=` não serve de fila: só busca por e-mail e não traz nome nem versão.

### Decisões da Ester (03/12/2026, registradas no card 10308 do ERP)

Card do lado do ERP: `tasks/10308-fila-pasta-personalizada-pastavisa.md` no repositório do ERP
(sem commit em 03/12). Repassadas pela sessão ERP "Acesso às pastas de produtos":

1. Entram as **duas** pastas personalizadas: a 100% Personalizada e a de Serviços de Alimentação.
2. A fila começa **no dia do deploy**, com data de corte gravada pela migration do ERP. Venda
   anterior não aparece.
3. Venda reembolsada aparece **marcada como reembolsada**, depois sai da fila, e o POST de
   "enviado" dela responde 409.
4. O ERP **nunca** manda o link sozinho. O envio é um botão no PastaVISA, porque cada compra precisa
   ser olhada antes (exemplo dela: dentista comprando a pasta). O GET traz o status de cada venda e
   a marca de enviado só se grava pelo botão.

**Formulário da pasta de alimentação (Ester, 03/12/2026): formulário próprio dela.** O do
PV-036/PV-037 é o da pasta de saúde, estética e beleza (atividades, serviços, aparelhos, DML) e não
serve para Serviços de Alimentação. O botão escolhe o formulário pelo produto da venda; venda da
pasta de alimentação só ganha link quando o **PV-045** existir.

### Implementação

- **No ERP (PR próprio, mergeado antes):** capacidade nova (por exemplo `pasta_operar`), conta de
  serviço do PastaVISA, `GET /api/integracao/pastas` com as vendas pagas, só o pedido principal,
  das três variações, ainda não marcadas (id da venda, data, nome, e-mail, versão, status), e
  `POST /api/integracao/pastas/{id}/enviada`, com tabela de marcação `UNIQUE (venda_id)` e 409
  `ja_enviada` ou `fora_da_fila`, no molde de `convite.Registrar`.
- **No PastaVISA:** tela interna que puxa a fila quando a Ester abre (sem webhook, sem URL pública
  nova); o botão "enviar link" chama o `POST /api/integracao/pastas/{id}/enviada` e, com 2xx, cria
  o formulário por `POST /api/formularios` com `vendaId` e `origem: "erp"` (a coluna `vendaId` já é
  única) e manda o link à cliente. Chave do ERP só no servidor, em variável de ambiente.

### Testes e aceite

- Venda reembolsada aparece marcada e não gera link; venda já enviada também não; dois cliques não
  geram dois formulários.
- A tela mostra a compra (produto, versão, nome, e-mail) antes do botão, para a Ester decidir.
- Conta de dev do ERP só enxerga pessoa de teste (`so_pessoas_teste`).
- Uma venda `direta` por link de pagamento e uma da Cakto aparecem na fila com a versão certa.


## PV-045 — Formulário próprio da pasta de Serviços de Alimentação

> **Estado: PARCIAL.** Publicado em 05/12/2026 no Formulários (`823c33c`): formulário da Ana,
> separado do da Ester, no link `/pasta-alimentacao`. Falta a leitura da Ana (a Ester mandou o link)
> e a primeira cliente real. A seção "Implementação" abaixo é o plano de 03/12,
> feito para o PastaVISA; o que valeu está em "Execução de 05/12".

**Prioridade:** P2 produto · **Esforço:** médio a alto · **Depende de:** PV-036, PV-037 e a lista de
perguntas da Ester
**Resultado:** a cliente da Pasta Sanitária Personalizada para Serviços de Alimentação preenche um
formulário feito para ela, pelo mesmo link e pela mesma gravação do PV-036.

### Contexto

Decisão da Ester em 03/12/2026, ao fechar o PV-044: a pasta de alimentação entra na fila do ERP,
mas recebe **formulário próprio**. O formulário do PV-036 pergunta atividade de saúde ou beleza,
serviços com região e via, aparelhos e DML, que não servem a um serviço de alimentação.

### Implementação

- **Antes de codar:** a Ester define as perguntas, os campos obrigatórios e o que trava o envio.
  Não inventar a lista a partir de norma: a fonte aqui é ela.
- **Ponto de partida achado em 03/12/2026:** a Ana Roberta fez o formulário em duas formas.
  (1) Documento "FORMULÁRIO – PERSONALIZAÇÃO DE PASTA SANITÁRIA" (DOCX e PDF, versão de
  25/03/2026, "Baseado na RDC 216/2004"), no Drive da Ester, pasta "Ana Roberta" > "Pasta
  personalizada". (2) Google Forms "FORMULÁRIO – PASTA SANITÁRIA SERVIÇO DE ALIMENTAÇÃO", que a
  Ester achou no WhatsApp (o link não vai para o repositório). A Ester perguntou à Ana se ela muda
  algo antes de fazer a primeira pasta: **esperar essa resposta antes de fechar a lista.** O
  documento tem 17 seções: dados da empresa (com tipo: restaurante, lanchonete, padaria,
  delivery, buffet, outro), funcionamento, estrutura física, abastecimento de água, controle de
  pragas, manipuladores, higienização, hortifrúti, armazenamento, controle de temperatura,
  descongelamento, amostras, resíduos, manutenção, transporte, documentação e observações. Não tem
  fotos, logo, termos nem rubrica: a Ester decide o que do formulário de saúde (cadastro pelo CNPJ,
  fotos, logo, termos, rubrica) entra também aqui, e o que a Ana confirma ou atualiza.
- **O Google Forms comparado com o documento (lido em 03/12/2026, sem preencher):** mesmas
  perguntas, numa página só e sem os títulos das seções. Diferenças:
  - faltam "Nome do responsável técnico (se houver)" e "Recebem treinamento? Sim/Não" (ficou só
    a frequência dos treinamentos);
  - duas perguntas repetidas: "Alimentos são identificados?" duas vezes, e "Possui lixeiras com
    tampa e pedal?" uma vez como texto e outra como Sim/Não;
  - **todas as perguntas são obrigatórias, sem desvio:** quem responde "Não" a dedetizadora,
    caixa d'água, transporte, setores ou amostras ainda tem de escrever nome da empresa,
    frequência, tipo de transporte etc.;
  - falta a frase final do documento sobre montar a pasta a partir das respostas.
  Proposta, a confirmar com a Ester: no formulário próprio, a pergunta que depende de um "Sim" só
  aparece depois dele e só então é obrigatória.
- Coluna `modelo` em `FormularioCliente` (`saude-estetica` por padrão, `alimentacao`), nos dois
  schemas, com migration. `calcularPendencias` e a lista de campos de arquivo passam a depender
  do modelo; as rotas públicas e o `check-public-boundary` do PV-036 continuam valendo sem mudança.
- `POST /api/formularios` recebe o modelo; o botão do PV-044 decide pelo produto da venda.
- Tela própria (ou etapas próprias na tela do PV-037), com as regras de escrita da seção 9 do
  handoff do formulário.

### Testes e aceite

- Venda da pasta de alimentação gera formulário `alimentacao`; a da pasta de saúde gera o outro.
- Os bloqueios de envio do modelo de alimentação são conferidos no servidor, como no PV-036.

### Execução de 05/12/2026

**Entradas:**
- A Ester confirmou que a Ana não muda nada no formulário. Pediu para otimizar o formulário até
  ele bastar para personalizar um serviço de alimentação, com os tipos de serviço que a Ana atende
  e as particularidades de cada um.
- Fontes:
  - o documento da Ana, lido no Drive local da Ester, em `CENTRAL DE ARQUIVOS/Operacional/Ana
    Roberta/Pasta personalizada`;
  - a lista de documentos do kit da Ana: Manual de Boas Práticas, 11 POPs, checklists, planilhas e
    treinamentos, no OneDrive da Ester, em `Consultoria/Produtos/Ana/Kit pasta pronta`.

**Decisões de projeto:**
- **Tudo da Ana é separado (correção da Ester em 05/12/2026).** A primeira versão punha
  alimentação como atividade no formulário da Ester. A Ester corrigiu: a ILPI fica só no formulário
  dela, porque as duas fazem juntas, e a alimentação vai para um formulário da Ana. Ficou assim:
  - link fixo próprio, `/pasta-alimentacao`, com o nome da Ana no cabeçalho;
  - formulário próprio no banco (`pasta-alimentacao`, consultora Ana Roberta), com a mesma tela da
    pasta e a atividade já marcada; o Cadastro não pergunta a atividade;
  - lista própria no painel (`/formularios/pasta-alimentacao`) e cartão próprio no início; o link
    criado ali nasce na pasta da Ana;
  - os avisos dizem "Enviar para a Ana" e "fale com a Ana";
  - CPF e CNPJ repetidos são conferidos dentro de cada pasta: a mesma cliente pode comprar as duas;
  - o PastaVISA recebe `formulario: "pasta-alimentacao"` no envio;
  - o formulário da Ester não oferece mais "Serviço de alimentação".
- **No Formulários, não no PastaVISA.** O plano de 03/12 previa uma coluna `modelo` no PastaVISA, mas
  o formulário da pasta mudou para o Formulários (PV-036 a PV-038). O caminho seguido é o da ILPI
  (PV-046):
  - a resposta da Ana nasce com a atividade "Serviço de alimentação";
  - com ela, Aparelhos e Serviços viram **Seu serviço** e **Boas práticas**;
  - Quem atende vira a equipe inteira, como na ILPI.

  As respostas ficam em `resposta.alim`. O painel e o PDF do planejamento (PV-038) leem as seções
  sem mudança no PastaVISA.
- **Todas as perguntas das 17 seções da Ana entram.** Algumas foram para outro lugar do formulário:
  - nome e CNPJ da dedetizadora e da limpeza da caixa d'água: terceirizados da etapa Estrutura,
    que já são obrigatórios;
  - dias e horário: Cadastro;
  - observações: Envio;
  - as áreas: ambientes da Estrutura, com uma lista própria de alimentação.

  A pergunta que depende de um "Sim" só aparece depois dele. As repetições do Google Forms caíram.
- **Um bloco por tipo de serviço.** Os tipos são os mesmos do diagnóstico da vistoria (PV-050).
  Cada bloco só aparece com o tipo marcado:
  - Distribuição: restaurante, bufê, institucional e escola;
  - lanchonete, hamburgueria ou pizzaria;
  - marmitaria;
  - cozinha compartilhada (dark kitchen);
  - padaria e confeitaria;
  - bufê e eventos;
  - cafeteria, açaiteria e sorveteria;
  - bar;
  - food truck;
  - cozinha institucional, escola ou creche.

  "Produção dentro de casa" aparece para quem tem a cozinha em casa.
- **Preparos de risco abrem o controle de cada um**, ligado às planilhas do kit da Ana:
  - fritura: troca e teste do óleo;
  - hambúrguer: ponto da carne;
  - peixe cru: origem e congelamento prévio;
  - maionese caseira;
  - comida congelada para venda;
  - produto rotulado: o que vai no rótulo.
- **Acréscimos fora das 17 seções:**
  - responsável pela manipulação e o curso dele;
  - fornecedores e conferência no recebimento;
  - alergênicos;
  - sobras;
  - tempo entre o preparo e a entrega.
- **Foto ou arquivo no lugar da escrita**, como na ILPI, em cardápio, estoque, estrutura, limpeza e
  documentos.
- **Na alimentação, a Estrutura muda:**
  - não pergunta "Materiais e produtos", porque esterilização e geladeira de produtos são de saúde;
  - não obriga a empresa de coleta, porque o lixo comum vai para a coleta da prefeitura;
  - oferece "Coleta de óleo usado", "Limpeza da caixa de gordura" e "Análise da água" nos
    terceirizados.
- **Equipe:**
  - funções de cozinha, atendimento e apoio;
  - vínculos CLT, PJ, freelancer e sócia ou familiar;
  - lista da equipe em arquivo dispensa o cadastro de uma por uma;
  - nutricionista e técnica em nutrição pedem CRN;
  - horário de trabalho opcional.
- **Código:** as funções de pendência, painel e anexos da ILPI viraram genéricas
  (`faltasDasPerguntas`, `secoesDasPerguntas`, `arquivosDasPerguntas`), e o bloco aceita
  `mostrarSe`. A ILPI segue igual.

**Verificação (ISO 9001 8.3.4):**
- 05/12/2026, depois da separação: 131 testes passaram. O teste novo em `tests/pasta.test.ts`
  confere que o link da Ana cria a resposta na pasta dela, com a atividade marcada e a consultora
  Ana; que a lista da Ana e a da Ester não se misturam; que o painel da Ana cria o link na pasta
  dela; que o CNPJ só repete dentro da mesma pasta; e que o envio sai como `pasta-alimentacao`.
  `tsc` e lint sem erro. No `:3200`: `/pasta-alimentacao` mostra Ana Roberta no cabeçalho, o
  Cadastro sem a pergunta da atividade, as etapas Seu serviço e Boas práticas e o botão "Enviar
  para a Ana"; a lista da Ana mostra só a cliente dela; a ficha volta para a lista da Ana; o início
  do painel tem o cartão da pasta de alimentação.
- 05/12/2026, primeira versão: 130 testes do Formulários passaram, 12 deles novos em `tests/alimentacao.test.ts`:
  - as 17 seções da Ana estão cobertas;
  - os blocos só aparecem com o tipo marcado;
  - os preparos de risco abrem os controles;
  - o "Sim" abre a pergunta dependente;
  - o anexo dispensa a escrita;
  - a lista da equipe dispensa o cadastro;
  - fora da alimentação nada muda.
- Os 13 testes da ILPI continuam passando.
- `tsc` sem erro.
- Lint sem erro nos arquivos mudados. A pasta `tests` já tinha 5 erros antes desta mudança.
- Conferência com uma cliente de teste no servidor local `:3200`:
  - a atividade aparecia no Cadastro (antes da separação);
  - as etapas viraram Equipe, Seu serviço e Boas práticas;
  - marcar bufê e food truck abre Distribuição, Bufê e eventos e Food truck;
  - marcar frituras abre a troca do óleo;
  - a Estrutura mostra os ambientes de alimentação, sem "Materiais e produtos";
  - as respostas salvam sozinhas, sem rolagem lateral;
  - o único erro no console é a Receita sem dados para o CNPJ de teste.

**Validação — falta:**
- A Ester e a Ana leem as perguntas no link `/pasta-alimentacao`.
- Depois, a primeira cliente real da pasta de alimentação envia o formulário.

**Achados (ISO 9001 10.2):**
- Resolvido em 05/12: a primeira versão usava o link da Ester (`/pasta`), com a atividade marcada
  no Cadastro e sem o nome da Ana. Agora a Ana tem link, lista e assinatura próprios.
- Ao publicar, o formulário `pasta-alimentacao` nasce no banco de produção no primeiro uso do link
  ou do painel da Ana. Não precisa de migration.
- **Respostas padronizadas (05/12/2026, pedido da Ester: "tem coisas que realmente precisam ser
  padronizadas").** 36 perguntas escritas viraram opções de marcar (de 55 campos de escrita para
  19): frequências de limpeza (bancadas, piso, paredes, equipamentos e utensílios, cada uma com
  "após cada uso" a "uma vez por mês"), produtos de limpeza, uniforme, EPI, treinamento, lixo,
  fornecedores, estoque, temperaturas da geladeira e do freezer em faixas, amostras, embalagens,
  tempos de exposição e de entrega em faixas, troca do óleo, maionese, resfriamento,
  equipamentos e as particularidades de cada tipo. "Outro" abre a escrita. Texto livre só para
  nomes, cardápio, marcas, endereço e datas. Motivo: menos preguiça para a cliente e resposta
  igual nos POPs e nas planilhas. Estoque e Estrutura ficaram sem nada a escrever, e o anexo deles
  passou a pedir foto "para deixar a pasta do jeito do seu negócio". 133 testes, tsc e lint sem
  erro; tela conferida no `:3200`. Publicado em 05/12 (`0f42259`).
- **Etapa e seção com obrigatório em branco ficam vermelhas (05/12/2026, pedido da Ester).** Vale
  para os dois formulários (pasta e triagens), no CSS e na tela comuns. Depois que a cliente passa
  por uma etapa, ou ao chegar no Envio:
  - a etapa com obrigatória em branco fica vermelha na lista lateral;
  - ao voltar a ela, a seção ganha a barra vermelha: na pasta, a faixa do título de cada bloco de
    perguntas da alimentação e da ILPI; na triagem, a borda de cima do cartão da etapa;
  - no topo da etapa aparece "Falta nesta etapa" com até 5 itens e "E mais N itens abaixo".

  Antes de a cliente passar pela etapa, nada fica vermelho. Conferido no `:3200` na pasta da Ana e
  na vistoria de alimentação.
- Corrigido em 05/12 (`eb4da1d`): logo depois de publicar, `/pasta-alimentacao` caía no login do
  painel em produção, porque a rota não estava na lista de caminhos públicos. No `:3200` não
  aparecia, porque o painel local está sempre logado. Entrou em `isPublicPath` e no
  `check-public-boundary`, com teste; conferido deslogado em produção (200, com o nome da Ana).
- O PastaVISA ainda guarda a cópia antiga do formulário (`components/formulario`), sem a
  alimentação. Não é usada pelo caminho novo.
- **Imagem de compartilhamento dos links (05/12/2026, pedido da Ester: "não tem uma foto de
  compartilhamento").** Cada link público ganhou título, texto e imagem 1200x630 para a prévia do
  WhatsApp e do e-mail. A faixa azul traz o nome do formulário e o botão rosa "Preencher agora". Ao
  lado vai a foto e a assinatura da consultora: Ana em `/pasta-alimentacao` e
  `/triagem/vistoria-alimentacao`; Ester em `/pasta`, `/triagem/vistoria` e
  `/triagem/consultoria-360`.
  - O link individual `/pasta/<código>` busca no banco de qual pasta é o código e mostra a imagem
    certa; código que não existe recebe a imagem geral, só com o logo.
  - As fotos são as das páginas de venda (`ana-retrato`, `ester-retrato`). O logo e as fontes vêm
    do PastaVISA.
  - As imagens saem de `scripts/imagens-de-compartilhamento.mjs`, que roda o Edge e grava em
    `public/compartilhar`, de 59 a 110 KB cada.
  - `/compartilhar` entrou em `isPublicPath` e no `check-public-boundary`, porque o robô do
    WhatsApp lê a imagem sem login.
  - 137 testes e tsc sem erro. As etiquetas foram conferidas no `:3200`; lá o endereço da imagem
    sai `localhost`, por regra do Next em dev, e em produção sai o `metadataBase`.
  - Publicado em 05/12 (`97b7779`). Conferido em produção, deslogado: os 6 links respondem 200,
    com título e imagem certos e endereço de produção, e as 6 imagens abrem (de 60 a 112 KB).

---

## PV-046 — Formulário da pasta personalizada de ILPI

> **Estado: PARCIAL.** Publicado em 04/12/2026 no repositório Formulários (`5756ce6` e `4fc4b49`). Falta a
> validação com a primeira cliente de ILPI de verdade.

**Prioridade:** P1 produto · **Esforço:** médio · **Depende de:** PV-036 e PV-037 (formulário no
app Formulários desde 03/12)
**Resultado:** quando a cliente marca ILPI no Cadastro, o formulário da pasta troca aparelhos e
serviços pelas perguntas da casa e pede a equipe com vínculo, carga horária e turno.

### Entradas (pedido e decisões da Ester, 04/12/2026)

Registro de requisitos do projeto (ISO 9001, 8.2 e 8.3.3). A fonte das perguntas é a Ester, com
base nas pastas mais recentes e na legislação da base `@visa/legislacao`.

- **Documentos que as respostas alimentam:** assistência de enfermagem, UAN e nutrição,
  administrativo, PIA e PAISI, plano de trabalho, regimento interno, contrato, planejamento de
  enfermagem, POPs (enfermagem, biossegurança, lavanderia, nutrição), manual de boas práticas da
  UAN, planilhas, PGRSS e memorial descritivo.
- **Referência de conteúdo:** conjunto Editáveis da Rede Sênior BH (08/2026), o mais completo.
  Também foram vistas as pastas da Barra da Tijuca e de Santorini e a pasta pronta de ILPI.
- **Normas:** RDC 502/2021; Lei RJ 8.049/2018 (verbete "Lei Ordinária RJ nº 8.049/2018" na base)
  para cliente do Rio de Janeiro; resoluções do COFEN; Estatuto do Idoso.
- **Forma:** completo sem ser exaustivo; pede foto e documento anexado.
- **Equipe multiprofissional:** vínculo, carga horária e turno de cada pessoa, e quem coordena cada
  área, para montar o organograma.
- **Planta (04/12):** a planta ou o projeto atualizado substitui a descrição dos cômodos para o
  memorial descritivo. A segurança dos residentes (barras, corrimão, piso, campainha, portas) é
  perguntada sempre, porque a planta não mostra. A área pode ser conferida no certificado do Corpo
  de Bombeiros.
- **Revisão da Ester (04/12, ISO 9001 8.3.4), aplicada:**
  - avaliações ganham a AGA e "Outro"; cuidados de enfermagem ganham "Outro";
  - quem registra em sistema informa o nome do sistema;
  - saem as perguntas de medicamento controlado, de como os medicamentos chegam (a família compra)
    e de vacinação; fica uma pergunta aberta e opcional sobre regras próprias de medicamentos
    (data de entrega pela família, guarda, quem separa e quem dá);
  - parcerias passam a valer para qualquer parceiro (igreja, fornecedor, voluntários, lazer,
    oficinas), não só a rede de saúde;
  - a foto do cronograma de atividades (de preferência o último enviado ao Ministério Público ou ao
    conselho do idoso) substitui a resposta escrita;
  - lavanderia terceirizada pede nome e CNPJ; enxoval ganha a opção de taxa cobrada pela casa;
  - documentos da casa podem ser modelos em branco ou com os dados pessoais cobertos, e só servem
    para montar a pasta;
  - em cada assunto a cliente pode mandar foto ou arquivo no lugar de escrever.
- **Segunda revisão da Ester (04/12, depois da publicação), aplicada:**
  - responsável técnico em três campos: nome completo, profissão, conselho e número de registro.
    São obrigatórios mesmo quando a casa anexa os documentos;
  - a etapa Equipe destaca quem cadastrar por nível: superior (médico, enfermeiro, nutricionista,
    fisioterapeuta, psicólogo, assistente social, terapeuta ocupacional), médio (técnicos de
    enfermagem, cuidadores, administrativo) e fundamental (cozinha, auxiliar de serviços gerais,
    limpeza, lavanderia, manutenção), e qualquer outra pessoa da casa. Entram na lista de
    profissões "Auxiliar de serviços gerais" e "Manutenção";
  - a cliente pode mandar a lista da equipe em arquivo (planilha, escala, foto, PDF ou Word). Com
    ela, o cadastro pessoa a pessoa fica opcional;
  - **regra do anexo:** quem manda foto ou arquivo de um assunto não é obrigada a escrever nada
    daquele assunto (texto e número). Continuam obrigatórias as perguntas de marcar, que levam
    segundos e abrem as condicionais, e os campos do responsável técnico.

### Implementação (Formulários)

- `lib/pasta/ilpi.ts`: perguntas por bloco, condicionais, anexos, pendências e seções do painel.
- `components/pasta/FormularioCliente.tsx`: na ILPI as etapas 2, 3 e 4 viram Equipe, Residentes e
  saúde, Rotina e gestão. Mesmas 8 etapas, então os índices de pendência não mudam.
- `lib/pasta/pendencias.ts`, `leitura.ts`, `arquivos.ts`, `opcoes.ts`: pendências, painel, campos
  de arquivo aceitos pelo servidor e conselhos das profissões novas.
- Fora da ILPI nada muda (teste próprio).
- **Não se coleta dado por residente** (nome, diagnóstico, PIA individual): só contagens por grau
  de dependência.

### Verificação (ISO 9001 8.3.4)

- Suíte do Formulários: 104 testes, `tsc` e `next lint` sem erro. `tests/ilpi.test.ts` cobre
  pendências, condicionais, "Outro", planta, cronograma, anexo por assunto, campos de arquivo
  aceitos e o painel.
- Navegador local (04/12): etapas renomeadas, campos da equipe, planta com e sem arquivo, foto do
  cronograma, documentos separados da caixa de resposta, lista de pendências do Envio, e o anexo
  de contrato dispensando a pergunta longa sem dispensar as curtas.

### Validação (ISO 9001 8.3.4) — falta

- Rodar com a primeira cliente de ILPI de verdade e gerar a pasta a partir da resposta. Medir:
  tempo de preenchimento, perguntas deixadas em branco ou respondidas só por anexo, e o que a
  Ester ainda precisou perguntar à cliente depois do envio.

### Achados (ISO 9001 10.2)

Erros nos Editáveis da Rede Sênior BH, que viram checagem na produção das pastas de ILPI:
- UBS de "Vila Valqueire" (Rio de Janeiro) num documento de Belo Horizonte;
- capacidade 60 num documento e 43 em outro;
- médico RT com 20 horas num ponto e 5 visitas em outro.

Checagens sugeridas para a lista CHK da página do SGQ, a confirmar com a Ester: UBS e município
coerentes com o endereço; capacidade igual em todos os documentos; carga do RT igual em todos;
equipe informada contra os graus de dependência (proporção de cuidadores e, no RJ, de técnicos);
RT com curso superior.

### Resultado — 04/12/2026

- **Commit:** `5756ce6` no repositório `EsterSouza/formularios`, `main`. Arquivos: `lib/pasta/ilpi.ts`,
  `components/pasta/FormularioCliente.tsx`, `lib/pasta/pendencias.ts`, `leitura.ts`, `arquivos.ts`,
  `opcoes.ts` e `tests/ilpi.test.ts`.
- **Testes:** 104 de 104 no Formulários, `tsc` e `next lint` sem erro.
- **Produção:** Vercel (conta do Michel, projeto `formularios`), `dpl_8UQ9qkY8rycqShpWiQyZ9J6sS968` `READY`, alias `formularios.treinavisa.com.br`; `/pasta` respondeu 200.
- **Evidência local:** formulário de teste no SQLite local (`prisma/dev.db`), CNPJ fictício, nada no
  banco de produção.
- **Fora de escopo, registrado:** o PastaVISA guarda a resposta (`RespostaFormulario.dados`) mas
  nenhuma tela lê os campos dela ainda, nem os de ILPI nem os dos outros segmentos. As checagens
  sugeridas acima ficam para a lista CHK do SGQ, com a Ester.

### Resultado — 04/12/2026, segunda revisão

- **Commit:** `4fc4b49` no repositório `EsterSouza/formularios`, `main`: responsável técnico em
  três campos, equipe por nível, lista da equipe em arquivo e a regra do anexo (seção Entradas).
- **Testes:** 106 de 106 no Formulários, `tsc` e `next lint` sem erro. Novos: RT obrigatório mesmo
  com os documentos da casa; lista da equipe dispensando o cadastro pessoa a pessoa e aceitando
  planilha; anexo do assunto dispensando texto e número, e não as perguntas de marcar.
- **Evidência local:** com a lista da equipe enviada, os seis avisos da etapa Equipe saíram das
  pendências e os asteriscos sumiram da tela.
- **Produção:** Vercel `dpl_GBpDopUNbeoY8vfCkhAMCJVuqfpP` `READY`, alias `formularios.treinavisa.com.br`;
  o CSS novo (faixas por nível) já era servido no domínio na primeira checagem.

## PV-047 — Painel do Formulários: copiar link, editar e apagar resposta

> **Estado: PARCIAL.** Publicado em 04/12/2026 (`ab8f5fb`, Formulários). Apagar já validado pela
> Ester em produção; falta copiar o link de uma cliente que parou no meio.

**Prioridade:** P1 operação · **Esforço:** médio · **Depende de:** PV-036 e PV-037
**Resultado:** na ficha de cada formulário (pasta e triagem) a Ester copia o mesmo link que a
cliente recebeu, abre o formulário para corrigir, gera outro link e apaga cadastros de teste.

### Entradas (pedido da Ester, 04/12/2026)

Registro de requisitos (ISO 9001, 8.2 e 8.3.3):
- clicar em "TreinaVISA Formulários" volta para a página inicial do painel;
- apagar respostas, por exemplo os clientes de teste do diagnóstico inicial e o teste de ILPI;
- editar respostas;
- reenviar ou copiar o link que a pessoa recebeu, para ela continuar de onde parou. "Temos que
  ver o que é possível": decisão dela por fazer pelo painel.

### Decisões de projeto

- **Link original:** o banco só guardava o SHA-256 do código, então o link antigo não tinha como
  ser recuperado. A partir de agora o código vai também cifrado (`Convite.tokenCifrado`,
  AES-256-GCM, chave por HKDF do segredo do servidor com rótulo próprio, o mesmo padrão do CPF).
  Só a rota de administradora decifra. Links anteriores, vencidos ou revogados não têm cópia: o
  painel oferece "Gerar outro link", que derruba o anterior e mantém as respostas. A triagem
  ganhou esse botão também.
- **Editar:** o botão "Abrir formulário para editar" abre o próprio link da cliente; o que a
  Ester muda fica salvo para ela. Abrir logada no painel não conta como acesso da cliente
  ("Abriu pela primeira vez" e "Último acesso" ficam como estavam). Pasta já enviada continua
  pedindo "Liberar para a cliente corrigir" antes.
- **Apagar:** em dois passos ("Apagar" e "Sim, apagar de vez"). Saem os arquivos do Storage,
  a fila de envio, a resposta e o link. Os arquivos saem primeiro: se um falhar, nada mais é
  apagado. A cópia que já chegou ao PastaVISA continua lá.

### Verificação (ISO 9001 8.3.4)

- Suíte do Formulários: 113 testes, `tsc`, `next lint` e a checagem da fronteira pública sem
  erro. Novos: o painel devolve o mesmo link e o banco não guarda o código em claro; outro
  segredo não decifra; outro link troca o da ficha; vencido ou sem cópia não mostra link;
  apagar leva arquivos, fila, resposta e link, e recusa quem não é administradora; falha no
  Storage não apaga o resto; a Ester logada abrindo o link não conta como acesso; o mesmo na
  triagem, inclusive apagar antes da primeira resposta.
- Navegador local (04/12): gerar outro link num cadastro antigo, copiar, abrir o formulário (o
  andamento ficou "Ainda não"), apagar um cadastro de teste com volta para a lista, ficha da
  triagem com o link e o logo voltando para `/formularios`.

### Validação — em parte

- 04/12/2026: a Ester apagou formulários pelo painel de produção ("eu já apaguei formulário").
- Falta: copiar o link de uma cliente que parou no meio e conferir que ele abre onde ela parou.
  Link criado antes do PV-047 não tem cópia guardada; nesse caso o painel oferece gerar outro.

### Achados (ISO 9001 10.2)

- Os links criados até 04/12 não podem ser copiados: só existe o hash. Para cliente que perdeu o
  link, gerar outro.
- Em desenvolvimento, o servidor guardava o cliente do banco antigo depois de `prisma generate`
  e recusava a coluna nova. `lib/prisma.ts` agora troca o cliente guardado quando a classe muda.

### Resultado — 04/12/2026

- **Banco:** migração `formularios_convite_token_cifrado` no Supabase (`imywcumdngkzkeszvyxv`),
  coluna `tokenCifrado` nula em `formularios."Convite"`, aplicada antes do deploy.
- **Commit:** `ab8f5fb` no repositório `EsterSouza/formularios`, `main`. Levou junto o ajuste do
  celular nas faixas por nível da equipe da ILPI (PV-046).
- **Testes:** 113 de 113 no Formulários, `tsc`, `next lint` e fronteira pública sem erro.
- **Produção:** Vercel `dpl_5mAmqjcUX7bEe2umV7K5bcW4msoE` `READY`, alias
  `formularios.treinavisa.com.br`; o CSS novo servido no domínio; `/pasta`, `/triagem/vistoria` e
  `/login` responderam 200 e `/formularios` mandou para o login (307).
- **Falta:** copiar o link de uma cliente pelo painel de produção (seção Validação). Apagar já foi
  validado pela Ester em 04/12.

---

## PV-048 — Formulários da cliente no celular

> **Estado: CONCLUÍDO.** Publicado em 04/12/2026 (`be6f3e3`, Formulários) e validado pela Ester
> no próprio celular no mesmo dia.

**Prioridade:** P1 cliente · **Esforço:** pequeno · **Depende de:** PV-037 e PV-046
**Resultado:** campos e botões dos formulários da cliente voltam ao tamanho de letra combinado
em 03/12. No iPhone, o campo deixa de dar zoom quando a cliente toca nele.

### Entradas (pedido da Ester, 04/12/2026)

- "Agora vamos ver o formulário no celular": revisar no tamanho de celular o formulário da pasta
  personalizada e a triagem.
- Padrão de 03/12, anotado no topo de `app/formulario.css`: no celular, texto, campos e opções
  em 16 px, perguntas em 16 px, explicações em 15 px, título da etapa em 24 px, campos e botões
  com 48 px de altura; no computador, texto em 18 px.

### Decisões de projeto

- **Causa:** o CSS escrevia `font:16px/1.4 inherit` e `font:700 16px inherit`. O navegador
  descarta a regra inteira, porque `inherit` não vale dentro do atalho `font`. Campos e botões
  caíam no padrão do navegador: 13,3 px, sem negrito.
- **Correção:** tamanho, altura de linha e peso foram escritos em propriedades separadas, em
  `app/formulario.css` (campos, botões, links, "Apagar", "+ Adicionar") e em `app/painel.css`
  (botões do painel, com a mesma falha).
- **Toque:** na etapa Envio, os links "Ir para…" de cada pendência tinham 21 px de altura. A
  área de toque cresceu 12 px para cima e para baixo, sem mudar o desenho.

### Verificação (ISO 9001 8.3.4)

- Navegador local em 375 × 812:
  - as 8 etapas da pasta, com o teste de ILPI, e as 5 da triagem da vistoria;
  - medido por script em cada etapa: nada passa da borda da tela, nenhum campo fica abaixo de
    16 px e nenhum botão ou link fica abaixo de 40 px de altura;
  - antes da correção, campos e botões mediam 13,3 px.
- Em 1280 × 800, o desenho do computador ficou igual, agora com campos e botões em 16 px.

### Validação (ISO 9001 8.3.4)

- 04/12/2026: a Ester abriu o formulário no próprio celular e tocou num campo. A tela não deu
  zoom ("testei no celular, não deu zoom").

### Achados (ISO 9001 10.2)

- A falha existia desde o PV-037 e passou porque os campos pareciam apenas "um pouco menores".
  Ao revisar tela, medir o tamanho calculado do campo, e não só olhar a captura.
- Ficaram como estão, por serem escolhas e não erros:
  - os termos rolam dentro de uma caixa de 320 px;
  - o espaço vazio do aviso "Salvo às…" no título da etapa, antes do primeiro salvamento.


### Resultado — 04/12/2026

- **Commit:** `be6f3e3` no repositório `EsterSouza/formularios`, `main`. Só CSS (`app/formulario.css`
  e `app/painel.css`); a suíte de testes não foi rodada de novo.
- **Produção:** Vercel `dpl_5CHT3G5kgqp5oBNYALFFb7RwLPuV` `READY`, alias
  `formularios.treinavisa.com.br`. O CSS servido no domínio já traz a regra corrigida.
  `/pasta`, `/triagem/vistoria` e `/login` responderam 200, e `/formularios` mandou para o login
  (307).
- **Validação:** feita pela Ester no celular em 04/12/2026, sem zoom (seção Validação).

---

## PV-049 — Diagnóstico inicial da vistoria e da Consultoria 360º

> **Estado: PUBLICADO SEM VALIDAÇÃO.** No ar desde 04/12/2026 no Formulários (`fbd064c` a
> `da4c8d4`). O card foi aberto em 05/12/2026, depois da publicação (Achado 1). A Ester ainda não
> passou pelas perguntas.

**Prioridade:** P1 produto · **Esforço:** médio · **Depende de:** PV-036 e PV-047
**Resultado:** quem compra a vistoria ou a Consultoria 360º preenche o diagnóstico no Formulários,
e não mais no forms.app. Os links são `formularios.treinavisa.com.br/triagem/vistoria` e
`/triagem/consultoria-360`.

### Entradas

- Pedido da Ester em 04/12/2026: uma página inicial no painel com a pasta e com a triagem da
  vistoria e da Consultoria 360.
- Base: "Diagnóstico Inicial - Consultoria Sanitária" do forms.app, o mesmo para os dois
  serviços. Aqui virou um formulário só (`modelos/diagnostico-inicial.json`), com um link fixo
  por serviço. Cada resposta guarda o serviço comprado.
- Ajustes da Ester em 04/12/2026, nos commits:
  - situação, intimação e planta (`eeac63e`);
  - o CNPJ preenche razão social e nome fantasia pela Receita (`0a94a75`);
  - planta e intimação passam a ser opcionais (`df50b4d`);
  - nome "Consultoria 360º" (`da4c8d4`).
- 05/12/2026: o doc da Ana Roberta (a Ester mandou cópia em
  `OneDrive/Consultoria/Produtos/Ana/Inspeção/Cópia de Formulário de Diagnóstico Sanitário –
  TreinaVisa.md`). É o diagnóstico da vistoria com plano de ação para **serviços de
  alimentação**, baseado na RDC 216/2004. Tem 14 seções:
  1. tipo de serviço;
  2. dados do negócio;
  3. situação nos órgãos;
  4. identidade visual;
  5. equipe e manipuladores;
  6. estrutura física;
  7. produção dentro de casa;
  8. água, esgoto, gás e segurança;
  9. equipamentos;
  10. cardápio e produção;
  11. fornecedores e armazenamento;
  12. etiquetas e validade;
  13. higienização, pragas, resíduos e entrega;
  14. documentos e fotos.

  Leva de 30 a 45 minutos para preencher.

### O formulário hoje (7 etapas, algumas só aparecem conforme a resposta)

1. **Quem fala com a consultora:** nome, e-mail, telefone e cargo.
2. **Seu negócio:** atividade (ILPI, estética, saúde ou embelezamento), situação e município.
3. **Dados da empresa:** CNPJ, razão social, nome fantasia, inscrição municipal e representante
   legal (nome, RG, CPF e estado civil).
4. **A intimação:** só aparece para quem recebeu uma.
5. **Como o negócio funciona hoje:** só aparece para quem já funciona. A ILPI responde a
   capacidade e os graus de dependência. Estética e saúde respondem sobre procedimentos
   invasivos e esterilização.
6. **Como o novo local vai funcionar:** só aparece para quem vai abrir.
7. **Os objetivos.**

### Comparação com o doc da Ana (05/12/2026)

- **Alimentação fica de fora.** A pergunta "atividade" não tem serviço de alimentação. Uma
  cliente de alimentação que compre a vistoria não tem resposta que sirva, e o diagnóstico não
  pergunta nada do que a Ana usa: manipuladores, cardápio, água, frio, etiquetas, fornecedores e
  entrega. O doc da Ana não cabe como mais um ramo deste formulário: tem o dobro do tamanho e é
  outro serviço, da Ana.
- **O que o doc da Ana pergunta e o diagnóstico da Ester não pergunta,** mas serviria a qualquer
  atividade:
  - alvará de funcionamento da prefeitura, separado do alvará sanitário;
  - certificado ou dispensa do Corpo de Bombeiros;
  - endereço completo do estabelecimento;
  - se o imóvel é próprio, alugado ou cedido, e se é comercial, residencial ou misto;
  - CNAE principal, CNAEs secundários e porte da empresa. CNAE e endereço podem vir da Receita
    pelo CNPJ, como no formulário da pasta (`components/pasta/FormularioCliente.tsx`), sem
    pergunta nova;
  - fotos e vídeo do local, além da planta;
  - lista de documentos para anexar: licença, notificações, contrato social e documentos da
    equipe.
- **O diagnóstico da Ester já tem e o doc da Ana não tem:**
  - o desvio por situação (já funciona, vai abrir, recebeu intimação);
  - a resposta "não sei";
  - a busca do CNPJ.

### Decisões que são da Ester

1. Se o diagnóstico da Ana vira triagem própria no Formulários, com link próprio de vistoria de
   alimentação. A sugestão é usar o conteúdo dela e trocar o "envie pelo WhatsApp" por campos de
   anexo.
2. Quais itens da lista acima entram no diagnóstico da vistoria e da Consultoria 360º.
3. O CPF do representante legal fica gravado em texto na resposta (Achado 2).

### Verificação (ISO 9001 8.3.4)

- 05/12/2026:
  - 114 testes do Formulários passaram;
  - `/triagem/consultoria-360` abriu em produção com a tela "Comece seu formulário";
  - no banco de produção há um formulário da Consultoria 360º aberto, nenhum enviado, e nenhum
    da vistoria.

### Validação — falta

- A Ester passa pelas perguntas e diz o que muda.
- Depois, a primeira cliente real da vistoria ou da Consultoria 360º envia o diagnóstico.

### Achados (ISO 9001 10.2)

1. **O formulário foi publicado sem card.** Os cinco commits de 04/12 não abriram um PV, e o
   card só foi aberto em 05/12, quando a Ester perguntou se o formulário estava redondo.
   - Correção: a partir de agora, formulário novo no Formulários abre card antes do commit,
     como a pasta (PV-036 a PV-048).
2. **CPF do representante legal em texto.** Ele entrou para o contrato e fica no JSON da
   resposta, visível só no painel, que é restrito a `admin`. Isso difere do CPF da compra, que
   nunca é gravado em texto. Fica como está até a Ester decidir (Decisão 3).
3. **A resposta não sai do painel.** Nada vai para o InspecVISA (roteiro da vistoria, previsto em
   `docs/PLANO.md` do Formulários) nem para a montagem dos documentos da 360º.

---

## PV-050 — Diagnóstico sanitário da vistoria de alimentação

> **Estado: PUBLICADO SEM VALIDAÇÃO.** No ar desde 05/12/2026 (`7bc7413`, Formulários), com o ok
> da Ester ("Pode publicar"). Falta a leitura da Ester e da Ana e a primeira cliente real.

**Prioridade:** P1 produto · **Esforço:** médio · **Depende de:** PV-049
**Resultado:** quem compra a vistoria de serviço de alimentação preenche o diagnóstico da Ana
Roberta no link fixo `formularios.treinavisa.com.br/triagem/vistoria-alimentacao`. O formulário é
assinado pela Ana e chega no painel ao lado dos outros.

### Entradas

- Decisão da Ester em 05/12/2026 ("triagem propria para alimentação"): é a Decisão 1 do PV-049.
- Conteúdo: o doc da Ana "Formulário de Diagnóstico Sanitário" (cópia `.md` no OneDrive da Ester,
  em `Consultoria/Produtos/Ana/Inspeção`), com 14 seções e base na RDC 216/2004.

### Decisões de projeto

- **Formulário à parte, no motor genérico:** `modelos/diagnostico-alimentacao.json` e uma entrada
  em `lib/catalogo.ts`. A rota, o painel e a ficha são os mesmos do diagnóstico inicial; não há
  migration.
- **Assinatura da Ana:** o catálogo diz quem assina cada formulário (`consultora`). No cabeçalho
  aparece "Ana Roberta, Consultora sanitária", sobre a marca TreinaVISA (decisão de 03/12/2026).
  O diagnóstico inicial continua com a Ester.
- **Do doc da Ana para a tela:**
  - **14 etapas, 12 sempre visíveis, mais o Envio.** "Identidade visual" entrou em "Dados da empresa". "Fornecedores" e "Etiquetas"
    viraram uma etapa só, "Compras, estoque e validade".
  - **Etapas que só aparecem quando valem:**
    - "Produção dentro de casa" aparece só para quem responde que a cozinha fica dentro de
      casa ou no mesmo terreno;
    - "Entrega" aparece só para quem marca "Recebe por entrega".
  - **Respostas fechadas onde o doc pedia sim ou não**, como ralos, pia das mãos, gás e
    extintores. Ficaram abertas as perguntas que pedem descrição, como piso, paredes, uniforme e
    descongelamento.
  - **A tabela de equipamentos virou duas perguntas:** a lista para marcar e "quantos, marca e
    estado" em texto.
  - **"Escreva não sei" virou "Não tenho essa informação"** nas perguntas de dado, como CNPJ,
    validade, análise da água e caixa de gordura.
  - **Documentos e fotos em 7 campos de anexo,** no lugar de "envie pelo WhatsApp". O motor não
    aceita vídeo: a cliente avisa no último campo e manda o vídeo pelo WhatsApp.
  - **O CNPJ preenche razão social, nome fantasia, endereço e município pela Receita.**
- **Obrigatórias:** identificação, tipo de serviço, o que vende, como o cliente recebe, cozinha
  em casa, tempo de funcionamento, CNPJ, razão social, endereço, município, alvará da Prefeitura,
  licença sanitária, visita da Vigilância, objetivo, número de pessoas e de manipuladores,
  ambientes, origem da água, equipamentos, alimentos de risco e controle de pragas. O resto é
  opcional, porque o doc da Ana aceita "pule" e "não se aplica".
- **Fica de fora o CPF do responsável legal,** que o doc da Ana pede. Ele espera a Decisão 3 do
  PV-049.

### Verificação (ISO 9001 8.3.4)

- 05/12/2026: 116 testes do Formulários passaram, com dois novos em `tests/triagem.test.ts`:
  - o link abre o formulário da Ana, grava o serviço "Vistoria de alimentação" e trava o envio
    sem as obrigatórias;
  - com tudo respondido, a cliente envia. Quem marca entrega e cozinha em casa vê as duas etapas
    a mais; quem só atende no local não vê.
- `tsc` sem erro e lint limpo.
- Servidor local em `:3200`:
  - a triagem abriu com "Ana Roberta" no cabeçalho;
  - as 12 etapas visíveis e o Envio carregaram, sem rolagem lateral e sem erro no console.
- Produção, 05/12/2026: deploy `dpl_6Uup2gpvynsRcw8fCt6UpL9XhVUB` `READY` no domínio
  `formularios.treinavisa.com.br`. O link `/triagem/vistoria-alimentacao` abriu com o título
  "Diagnóstico sanitário da Vistoria de alimentação". O registro do formulário e da Ana no banco
  nasce no primeiro "Começar" ou quando o painel abre; ninguém entrou no painel de produção nesta
  conferência, então o cabeçalho com a Ana em produção ainda não foi visto.

### Validação — falta

- A Ester e a Ana leem as perguntas e dizem o que muda.
- Depois, a primeira cliente real da vistoria de alimentação envia o diagnóstico.

### Execução de 05/12/2026, enxugamento

**Entrada:** a Ester pediu o mesmo enxugamento da pasta de alimentação (PV-045) na vistoria, para
evitar preguiça ao preencher e padronizar as respostas.

**Decisão:** onde a resposta tem poucos jeitos possíveis, a cliente marca. Os campos de escrita
caíram de 66 para 20, que ficam para nomes, dados da empresa (vários vêm da Receita pelo CNPJ),
cardápio, objetivo da vistoria, o que a Vigilância pediu e observações. Viraram opções:
- tamanho da área, piso, paredes e teto, problemas de conservação, telas e ventilação;
- caixa d'água (tampa, última limpeza, comprovante), potabilidade, filtro, caixa de gordura e
  botijões;
- materiais de bancadas, tábuas, utensílios e prateleiras, e lixeiras;
- antecedência, congelamento, resfriamento, exposição com tempo em faixas e hortifrúti;
- fornecedores, produtos sem rótulo, embalagens abertas, organização da geladeira e prazos;
- produtos de limpeza e registro na Anvisa, frequência de limpeza por superfície, panos;
- última dedetização e certificado, lixo, óleo;
- embalagens, bag e tempo e distância da entrega;
- funções da equipe, certificado do curso, uniforme e quem lava, conduta com quem está doente;
- canais de venda e horário de pico.

"Outro" abre a escrita. A resposta de quem já começou continua na versão em que começou: o motor
publica versão nova do modelo e não muda a das clientes em andamento.

**Verificação:** 134 testes; um novo confere que essas perguntas são de marcar e que a escrita
não passa de 20 campos. `tsc` e lint sem erro. No `:3200`, a etapa Estrutura ficou só de marcar,
exceto o número de pias.

A marcação em vermelho da etapa e da seção com obrigatório em branco está no card PV-045.

**Estado:** publicado em 05/12/2026 com o ok da Ester (`0f42259`, Formulários), junto com a
padronização da pasta de alimentação e a marcação vermelha.

### Achados (ISO 9001 10.2)

- O motor genérico não aceita vídeo como anexo. A Ana pede um vídeo do local. Fica pelo WhatsApp
  até alguém pedir o vídeo no formulário.
- O nome do serviço gravado na resposta é "Vistoria de alimentação". O nome do produto no
  checkout ainda não foi conferido.

## PV-051 — E-mail de entrega: abertura editável, entrega sem apreciação e aviso de backup

> **Estado: PUBLICADO SEM VALIDAÇÃO.** No ar desde 07/12/2026 (`536d763`), com o ok da Ester
> ("Sim, publique"). Falta a primeira entrega real sem retorno da apreciação.

**Prioridade:** P1 cliente · **Esforço:** pequeno · **Depende de:** nada
**Resultado:** nos dois e-mails de entrega (só digital e digital + física), a Ester edita os
parágrafos da abertura antes de enviar, marca "Cliente não respondeu a apreciação" quando a cliente
some no período de apreciação, e todo e-mail de entrega traz o aviso fixo de que o link é o backup.

### Entradas

- Pedido da Ester em 07/12/2026: há cliente que passa dois meses sem responder a apreciação; a
  entrega precisa justificar que sai sem a apreciação (caso eventual). O e-mail também precisa
  explicar que a pasta do link é o BACKUP, que a versão original não pode ser modificada direto
  nela, que a cliente faz uma cópia ou baixa para a nuvem ou o dispositivo dela, e que não fazemos
  controle das cópias modificadas por terceiros (padrão em toda entrega).

### Decisões de projeto

- **Os modelos HTML da Ester não foram tocados.** `lib/emails/modelos-html.ts` é gerado por
  `scripts/importar-modelos-email.js`; a troca da abertura e o aviso entram em `montarEmail`
  (`lib/emails/pasta-emails.ts`), então sobrevivem a uma nova importação.
- **Abertura editável:** campo "Texto de abertura" com o texto atual dos modelos. Linha em branco
  separa parágrafos; `**texto**` sai em negrito. O resto do e-mail (cartões, guia, assinatura)
  segue fixo.
- **Sem retorno:** a caixa troca o primeiro parágrafo por "Enviamos sua pasta para apreciação em
  DD/MM/AAAA e não recebemos seu retorno. Por isso, estamos concluindo e liberando ... na versão
  enviada para apreciação, sem modificações." A data é a do primeiro e-mail de apreciação enviado
  pelo app; sem ele, a frase sai sem data.
- **Aviso de backup:** bloco azul-claro com borda azul da marca, logo abaixo do botão da pasta
  digital, antes do Guia de Utilização.

### Verificação (ISO 9001 8.3.4)

- 07/12/2026: `tests/lib/pasta-emails.test.ts` com 7 testes passando (2 novos: abertura padrão,
  editada com escape e negrito, aviso de backup na posição certa e fora da apreciação; texto da
  entrega sem retorno com e sem data). `tsc` sem erro, lint limpo.
- Servidor local `:3100`, pasta de teste: a caixa trocou o texto, a prévia mostrou a justificativa
  e o aviso de backup abaixo do botão; sem erro no console. Nada foi enviado.
- Produção, 07/12/2026: deploy `dpl_J9gPyx1JY7Qs6zadY4JdWtz6rb7T` `READY`, alvo production, com
  alias `pastavisa.treinavisa.com.br`. A tela em produção pede login da Ester e não foi aberta
  nesta conferência.

### Validação — falta

- Usar na primeira entrega real de cliente que não respondeu a apreciação.

### Execução de 07/12/2026, contagem obrigatória na entrega

**Entrada:** a Ester notou que as pastas digitais nunca entram em Impressões e que as outras só
entram quando ela lembra de apertar "Contar páginas". Decisão dela: o e-mail de entrega "trava até
contar".

**Decisões:**
- O app não lê os PDFs sozinho: eles estão no computador ou no OneDrive, e o navegador só lê a
  pasta que ela escolhe. Por isso a trava fica na hora da entrega.
- Na tela do e-mail de entrega sem contagem aparece "Conte as páginas antes de entregar" com o
  botão "Contar páginas". "Enviar e-mail" e "Copiar para o Gmail" ficam travados até contar.
- O servidor também recusa o envio da entrega sem contagem (`POST /api/pastas/[id]/emails`, 400).
- A contagem foi para `components/pasta/ContarPaginas.tsx`, usado pelo card de páginas e pelo
  e-mail; ao contar no e-mail, o card da pasta se atualiza sem recarregar.
- O aviso "Falta contar as páginas" (lista de pastas e Impressões) agora vale para toda pasta
  entregue, digital ou impressa, e para a impressa na etapa de impressão (`faltaContar`). As
  digitais já entregues sem contagem passam a aparecer nesse aviso.

**Verificação:** 469 testes passaram (novo: `faltaContar`), `tsc` e lint limpos. Navegador local
com a pasta de teste: a trava apareceu, os dois botões ficaram travados e o envio direto pela API
voltou 400 "Conte as páginas da pasta antes de entregar."; nada foi enviado. O banco local não tem
pasta entregue, então a lista do aviso em Impressões não foi vista com dado.

**Publicação:** 07/12/2026, com o ok da Ester ("Sim, publique"): `8cda2bb`, deploy
`dpl_5JiuWkTJRKpsdDZXGUqS1Mbbt3EE` `READY`, alvo production, alias `pastavisa.treinavisa.com.br`.
A tela em produção pede login da Ester e não foi aberta nesta conferência.

**Validação — falta:** a primeira entrega real passando pela trava, e a lista de digitais antigas
sem contagem em Impressões.

---

## PV-052 — Pasta personalizada de clínica ou consultório odontológico

> **Estado: PUBLICADO SEM VALIDAÇÃO.** No ar desde 07/12/2026, com o ok da Ester ("Sim, publique"):
> planner `6e633b3` e Formulários `cc91378`. Falta a leitura da Ester e a primeira cliente real.

**Prioridade:** P1 cliente · **Esforço:** médio · **Depende de:** nada
**Resultado:** "Clínica ou consultório odontológico" vira opção de atividade no Cadastro. Marcada
essa opção, a etapa Serviços dá lugar a "Odontologia", com as perguntas da clínica; Aparelhos
continua. O planner comercial deixa de recusar odontologia e cirurgia.

### Entradas

- Pedido da Ester em 07/12/2026: a sessão de pastas personalizadas levantou 45 perguntas para
  serviços odontológicos. Analisar contra o formulário atual e o guia
  `GUIA DE ESTUDO · Odontologia no Rio de Janeiro.pdf` (Drive, só leitura): tirar o que já é
  perguntado, padronizar o que der, agilizar o preenchimento e deixar odontologia explícita nas
  atividades.
- Depois da análise, a Ester: achava que o RT substituto só é pedido em consultório coletivo,
  "mas tem que confirmar lá no guia"; pacientes por dia e kits de instrumental são estimativa,
  porque a clínica pode ainda não funcionar; "Pode montar, então. E aí, você vai precisar, então,
  primeiro tirar essas restrições, tá? Do scope.ts 2.38."

### Decisões de projeto

- **RT substituto, resolvido pela fonte.** O guia diz que a RDC 1.002/2025 (art. 5º, § 1º) pede
  substituto quando há mais de um dentista, em qualquer modalidade, e que no estado do RJ a
  Resolução SES-RJ 1.219/2015 (art. 2º) pede sempre (guia, p. 55 e 64). A pergunta é obrigatória,
  com a opção "Não tem substituto" e a dica "Com mais de um dentista, a vigilância pede um RT
  substituto." A Ester pediu em 07/12 que nenhuma dica fale do RJ.
- **Estimativa:** pacientes por dia e kits de instrumental são faixas de marcar, com a dica "Se
  ainda não abriu, faça uma estimativa."
- **Tirado por já existir no formulário:** CNPJ e endereço, horário, equipe com conselho,
  aparelhos com registro, ambientes, coleta de resíduos e terceirizados. TSB, ASB e TPD entram na
  lista de profissões, com CRO; laboratório de prótese, esterilização terceirizada e laudo do raio
  X entram nos terceirizados.
- **Padronizado:** quase tudo é de marcar. Só se escreve o número de equipos, o hospital de
  referência, o que fazer em acidente com material biológico e o sistema de prontuário.
- **Nomes da equipe:** RT, substituto, quem faz harmonização, quem faz sedação, suporte de vida e
  supervisor do raio X são escolhidos da equipe cadastrada (`daEquipe`). Se a pessoa sai da
  equipe, a pendência pede "Escolha de novo".
- **Sedação abre perguntas:** marcada sedação, aparecem quem seda e os equipamentos de emergência
  (a classe da sala depende da sedação, guia p. 66). Sem raio X, não pede supervisor nem laudo.
- **Escopo do planner (`lib/commercial-planner/scope.ts`):** o grupo de odontologia saiu de
  FORA_DO_ESCOPO. Raio X e tomografia só passam quando a palavra seguinte é dental (`seguidoDe`);
  a janela de contexto de 30 letras foi descartada porque "clareamento dental" ao lado salvava
  ultrassonografia e hemodiálise.
- **Cirurgia entra na pasta.** Primeiro a cirurgia passava só quando era odontológica. A Ester
  pediu em 07/12 ("cirurgia tbm pode ser aceita") e escolheu "Toda cirurgia": o grupo de cirurgia
  saiu de FORA_DO_ESCOPO. Lipoaspiração, abdominoplastia, rinoplastia, implante capilar e centro
  cirúrgico deixam de gerar aviso e podem virar POP e TCLE.
- **Sem dica do RJ:** a Ester pediu em 07/12 que nenhuma dica do formulário fale do RJ.
- **Card de materiais que entram na pele:** some na odontologia.

### Verificação (ISO 9001 8.3.4)

- 07/12/2026, PASTAVISA: suíte inteira com 469 testes passando, `tsc` sem erro. Novos dentro:
  clareamento, ortodontia, toxina por dentista, raio X intraoral e panorâmico, tomografia cone
  beam, centro cirúrgico odontológico, siso, cirurgia orofacial, lipoaspiração, lipo HD,
  abdominoplastia, rinoplastia, blefaroplastia cirúrgica, implante capilar e centro cirúrgico.
  Novos fora: raio X de tórax e tomografia computadorizada. Os testes de aviso que usavam
  lipoaspiração passaram a usar ultrassonografia.
- 07/12/2026, Formulários: `tests/odontologia.test.ts` com 12 testes (atividade, ids e condições,
  só 4 campos escritos, CRO, anexos, pendências, RT que saiu, leitura no painel); suíte com 149
  testes passando.
- Servidor local `:3200`, link de teste local: a etapa 4 virou "Odontologia", TSB, ASB e TPD
  apareceram nas profissões, o RT mostrou a pessoa cadastrada, a sedação abriu as duas perguntas
  e Estrutura escondeu "Materiais e produtos". Sem erro no console.

### Validação — falta

- Leitura da Ester nas perguntas da etapa Odontologia.
- Primeira cliente odontológica real passando pelo formulário e pelo planner.
- O acervo do PASTAVISA ainda não tem templates odontológicos: a pasta dessa cliente sai pelo
  planejamento, com os documentos que existirem.

---

## PV-053 — Representante legal obrigatório nos diagnósticos

> **Estado: PUBLICADO SEM VALIDAÇÃO.** No ar desde 07/12/2026 (`be97cfd`, Formulários). A Ester
> pediu como urgente e para aplicar já. Falta a primeira resposta real passando pela trava.

**Prioridade:** P0 contrato · **Esforço:** pequeno · **Depende de:** nada
**Resultado:** nos diagnósticos da vistoria, da Consultoria 360º e da vistoria de alimentação, o
envio trava sem o nome completo do representante legal e sem o CPF ou o RG. Vale também para quem
já começou e ainda não enviou.

### Entradas

- Pedido da Ester em 07/12/2026: "urgente, vc tbm não pode deixar que a pessoa de vistoria ou
  consultoria não preencha nome completo do representante legal e pelo menos o CPF ou RG, pq
  preciso disso para o contrato de prestação de serviços né"; depois, "é pra ser aplicado agora,
  mesmo nos que estão em aberto".
- Isso fecha a decisão 3 do PV-049 (CPF do representante), que estava em aberto.

### Decisões de projeto

- **CPF ou RG:** o motor genérico ganhou o campo `ou` (`lib/definicao.ts`, `lib/regras.ts`):
  obrigatório com alternativa. O CPF leva a obrigação e a dica "Preencha o CPF ou o RG."; sem os
  dois, a pendência é "Falta responder: CPF ou RG do representante legal.". O CPF preenchido
  continua conferido pelos dígitos.
- **Nome completo:** obrigatório, com a dica "Usamos no contrato.". Nenhum dos três campos tem
  "Não tenho essa informação".
- **Alimentação:** o diagnóstico da Ana não tinha CPF nem RG; os dois entraram logo depois do nome.
- **Quem está no meio:** antes, o rascunho ficava na versão em que começou. Agora, ao abrir o link,
  quem ainda não enviou passa para a versão mais nova do modelo, desde que nenhuma pergunta da
  versão antiga tenha sumido (nada se perde). A versão nova é publicada no primeiro acesso depois
  do deploy. Quem já enviou fica na versão em que respondeu e não é cobrado.

### Verificação (ISO 9001 8.3.4)

- 07/12/2026: 160 testes do Formulários passando, `tsc` e lint limpos, fronteira pública conferida.
  Novos: `tests/representante.test.ts` (os dois modelos: trava sem nome e sem documento, RG sozinho
  basta, CPF sozinho basta e precisa existir; alternativa inexistente recusada) e, em
  `tests/triagem.test.ts`, rascunho aberto na versão antiga indo para a nova e travando sem o
  documento, enquanto a resposta já enviada fica na versão 1. O teste que proibia CPF na
  alimentação (PV-049, decisão 3) foi invertido.
- Servidor local `:3200`, vistoria nova: etapa Empresa com nome e CPF marcados como obrigatórios e
  as duas pendências na lista.

### Validação — falta

- Primeira resposta real de vistoria ou consultoria passando pela trava.
- Respostas já enviadas antes de 07/12 sem CPF ou RG: a equipe pede à cliente na hora do contrato.

---

## PV-054 — Aviso "Seus dados" (LGPD) nos formulários

> **Estado: PUBLICADO SEM VALIDAÇÃO.** No ar desde 07/12/2026 (`b59ad05`, Formulários). A Ester
> aprovou o texto e mandou publicar. Quadro conferido em produção nas triagens da vistoria e da
> vistoria de alimentação. Falta a leitura da Ester na tela.

**Prioridade:** P1 conformidade · **Esforço:** pequeno · **Depende de:** nada
**Resultado:** a cliente vê, antes de responder, quem usa os dados, para quê, que não são
repassados e como pedir para ver, corrigir ou apagar, com link para a política de privacidade.

### Entradas

- Pedido da Ester em 07/12/2026: "temos precisamos adicionar as informações de tratamento de dados
  e LGPD em algum cantinho não?"; depois indicou a política
  `https://inspecvisa.consultorasanitaria.com.br/privacidade` e corrigiu: "consultora é do treinavisa
  é uma coisa só".
- A política nomeia como controladora a HUB TreinaVISA Serviços e o contato
  suporte@consultorasanitaria.com.br.

### Decisões de projeto

- **Onde:** um quadro só (`components/SeusDados.tsx`) na tela de começo (triagem e pasta) e na
  primeira etapa de cada formulário, para quem abre direto pelo link. Nos formulários genéricos,
  só nos de tipo triagem.
- **Duas versões do primeiro parágrafo:** diagnóstico (diagnóstico, contrato e serviço; CPF ou RG
  do representante só no contrato) e pasta (respostas, fotos e documentos para a pasta; nomes da
  equipe só nos documentos; CPF de quem comprou para conferir a compra e enviar a pasta impressa,
  como em `lib/pasta/cpf.ts`).
- **Marca:** "A TreinaVISA (HUB TreinaVISA Serviços)", sem citar a Consultora Sanitária como outra
  empresa.
- **Visual:** quadro azul-claro com faixa azul da marca na lateral; texto na largura toda do card.

### Verificação (ISO 9001 8.3.4)

- 07/12/2026: 160 testes do Formulários passando, `tsc` e lint limpos. Servidor local `:3200`: tela
  de começo e primeira etapa do diagnóstico e da pasta com o quadro, link da política abrindo em
  nova aba, sem erro no console.

### Validação — falta

- Conferir o quadro em produção e a leitura da Ester na tela.
- A política do InspecVISA não tem seção sobre os dados dos formulários; acrescentá-la é trabalho
  do projeto InspecVISA.
- E-mail de contato: o quadro usa o suporte@ da política; a autorização de uso da pasta usa
  contato@. Unificar se a Ester preferir.

---

## PV-055 — Link fixo reabre o formulário de quem fechou a página

> **Estado: PUBLICADO SEM VALIDAÇÃO.** No ar desde 07/12/2026 (`db5197a` e `e2f145b`, Formulários).
> A Ester aprovou e mandou publicar as duas partes. Falta uma cliente real voltando pelo link fixo.

**Prioridade:** P0 defeito · **Esforço:** pequeno · **Depende de:** nada
**Resultado:** a cliente que fecha a página e volta pelo link fixo com os mesmos dados cai no
formulário dela, de onde parou, em vez de ser barrada.

### Entradas

- Relato da Ester em 07/12/2026: "qnd o cliente fecha e abre novamente tá dizendo que ele já tem
  cadastro e não pode preencher"; e "se ele não tem link personalizado, como vai voltar a preencher?"
- Causa: os links fixos (`/triagem/*` e `/pasta`) criavam um formulário novo a cada "Começar" e
  recusavam e-mail (diagnóstico) ou CPF/CNPJ (pasta) repetido. O link pessoal só ficava na barra
  do navegador; o Formulários não manda e-mail.

### Decisões de projeto

- **Diagnósticos:** o mesmo e-mail, no mesmo serviço, devolve o link guardado (`codigoAberto` em
  `lib/pasta/linkGuardado.ts`).
- **Enviado fica só para leitura** (pedido da Ester no mesmo dia: "ela já deveria abrir o formulário
  que enviou sem opção de editar né"): o link abre o que ela respondeu com os campos travados, o
  aviso "Ele fica só para leitura. Para corrigir, fale com a gente no WhatsApp" e sem os botões de
  salvar e enviar. O servidor recusa salvar, mandar e apagar arquivo (409 `enviada`); enviar de
  novo devolve a tela sem criar outro evento. Antes, a cliente podia mudar e reenviar.
- **Liberar para corrigir** (pedido da Ester no mesmo dia): a ficha do diagnóstico enviado no
  painel tem o card "Corrigir depois do envio", com confirmação. Volta a "Preenchendo" com as
  respostas (`POST /api/formularios/r/[id]/liberar`, só administradora); a cliente vê "Seu
  formulário foi liberado para correção. Corrija o que precisar e envie de novo." e envia pelo mesmo
  link. A pasta segue com a correção pelo CPF da compra.
- **Pasta:** reabre só com o mesmo e-mail e o mesmo CPF ou CNPJ (`codigoParaVoltar` em
  `lib/pasta/fixo.ts`). Documento igual com outro e-mail segue barrado. A pasta enviada já pede o
  CPF da compra para corrigir.
- **Teto do dia:** a volta não conta como formulário novo e passa antes do teto.
- **Link trocado no painel:** a volta abre o link mais novo. Link sem cópia guardada, revogado ou
  vencido mantém o aviso antigo.
- **Tela de começo:** "Para continuar depois, volte a esta página e digite o mesmo e-mail" (na
  pasta, "e o mesmo CPF ou CNPJ").
- **Risco aceito pela Ester:** no diagnóstico, quem souber o e-mail da cliente abre o rascunho
  dela até o envio. Alternativa futura: mandar o link por e-mail.

### Verificação (ISO 9001 8.3.4)

- 07/12/2026: 161 testes do Formulários passando, `tsc` e lint limpos. Testes novos ou ajustados:
  diagnóstico com o mesmo e-mail devolve o mesmo código sem criar convite; enviado abre e recusa
  salvar, arquivo e novo evento (o teste antigo "apagar reabre o envio" foi invertido); link
  trocado no painel volta pelo novo; pasta com o mesmo e-mail e CPF ou CNPJ volta, com outro
  e-mail recusa.
- Servidor local `:3200`: vistoria começada, página trocada, volta pelo link fixo com o e-mail em
  maiúsculas caiu no mesmo `/f/`. Marcado como enviado no banco local, a volta abriu o mesmo
  `/f/` com os 8 campos travados, o aviso de leitura e a etapa Envio sem botão de enviar.

### Validação — falta

- Uma cliente real fechando e voltando pelo link fixo.
- A primeira liberação real pelo painel.

---

## PV-056 — Resposta do Formulários chega ao PastaVISA na hora

> **Estado: PUBLICADO SEM VALIDAÇÃO.** No ar desde 08/12/2026 (`4a5ab9b`, Formulários).
> A Ester mandou publicar. Falta uma cliente real enviando e a resposta aparecendo logo no planejamento.

**Prioridade:** P0 defeito · **Esforço:** pequeno · **Depende de:** PV-038
**Resultado:** a pasta enviada pela cliente aparece em "Trazer do Formulários" assim que ela envia
(ou assim que a venda é confirmada), sem esperar outro acesso ao Formulários.

### Entradas

- Relato da Ester em 08/12/2026: "PARECE que o pastavisa não tá conseguindo puxar o formulário em
  pdf do app de formulários".
- Medido em produção: a tabela `RespostaFormulario` do PastaVISA tinha só 2 respostas, enviadas em
  07/12 às 20h45 e às 22h00 (horário de Brasília), e as duas chegaram juntas em 08/12 às 18h04.
  Uma terceira, enviada em 08/12 às 17h55, estava pendente na fila (`formularios."Evento"`) com
  `TimeoutError` e nenhum pedido registrado no PastaVISA.
- Causa: o envio e a confirmação da venda disparavam a fila com `void entregarFila()` depois de
  responder. Na Vercel, a função congela ao responder; o `fetch` ficava parado até outro acesso
  acordar a instância, e aí o relógio de 15 s já tinha estourado. O PDF em si nunca falhou.

### Decisões de projeto

- `entregarDepois()` em `lib/fila.ts` passa a fila ao `waitUntil` de `@vercel/functions` (pacote
  oficial da Vercel, dependência nova), que mantém a função viva até a entrega terminar. Usado no
  envio da cliente e na confirmação da venda.
- Rede de segurança: abrir a lista do painel do Formulários (`GET /api/formularios`) entrega o
  que estiver pendente. Duas rodadas ao mesmo tempo não duplicam: o PastaVISA grava por `origemId`.
- Fora da Vercel (testes, servidor local) a promessa só roda, como antes.

### Verificação (ISO 9001 8.3.4)

- 08/12/2026: 163 testes do Formulários passando, `tsc` e lint limpos. Teste novo
  `tests/fila-depois.test.ts`: a fila vai ao `waitUntil`; sem a correção, ele falha.

### Validação — falta

- Uma cliente real enviando a pasta e a resposta aparecendo em "Trazer do Formulários" na hora.

---

## PV-057 — Etiquetas do PastaVISA, apagar na lista e limpar assinatura

> **Estado: PUBLICADO SEM VALIDAÇÃO.** No ar desde 08/12/2026 (`7628d55` FichaVISA, `609fde6` PastaVISA).
> A Ester mandou publicar. Falta ela ver as etiquetas numa resposta real e uma cliente assinando.

**Prioridade:** P1 · **Esforço:** pequeno · **Depende de:** PV-038, PV-056
**Resultado:** na lista do FichaVISA, a Ester vê de relance o que já chegou ao PastaVISA e o que já
virou pasta; apaga sem abrir a ficha; a cliente limpa a assinatura sem mandar quadro em branco.

### Entradas

- Pedido da Ester em 08/12/2026: "ele deveria ter uma etiqueta pastavisa ou em produção, alguma
  coisa assim que sinalizasse rápido e fácil"; "novamente, vou te pedir a opção de excluir os
  formulários sem ter que abrir eles diretamente lá na página inicial".
- No mesmo dia, sobre a assinatura: "o pessoal tá fazendo umas coisas muito estranhas [...] Não sei
  se tem um botão fácil de apagar".
- Achados no código: `travadaEm` ("Em produção") existia mas nada o preenchia; o limpar da
  assinatura era um link pequeno, e limpar até 1,2 s depois de riscar mandava o quadro em branco
  como rubrica e marcava "Li e concordo".

### Decisões de projeto

- **"No PastaVISA"**: resposta enviada com evento de entrega `entregue` (`sincronizarComPastavisa`
  em `lib/fila.ts`).
- **"Em produção"**: o FichaVISA pergunta ao PastaVISA (`GET /api/integracao/formularios?ids=`,
  mesma chave, devolve só os `origemId` com pasta) ao abrir a lista; os que viraram pasta ganham
  `travadaEm`, que já impede a cliente de mudar. Selo em bloco azul da marca. PastaVISA fora do ar:
  a lista abre sem perguntar (4 s de limite).
- **Apagar na linha** (`components/painel/ApagarNaLinha.tsx`): nas listas das pastas e dos
  diagnósticos, dois passos ("Apagar" → "Apagar de vez? Não tem como desfazer." → "Sim, apagar"),
  usando as rotas de apagar que a ficha já usava.
- **Assinatura**: botão "Limpar assinatura" no canto do quadro; limpar cancela o envio pendente;
  quadro sem traço não é enviado; avisos "Assinatura recebida. Para trocar, clique em Limpar
  assinatura e assine de novo." e "Quadro limpo. Assine de novo."
- O que a Ester chamou de "coisas estranhas" na assinatura não foi visto; pedido um exemplo.
- **Segunda rodada, no mesmo dia** (a Ester: "o em produção ficou parecendo muito uma etiqueta
  comum"; e pediu a versão "pelo que eu coloquei lá na pastavisa"): a linha "Em produção" fica
  inteira em azul claro com barra azul à esquerda, e o selo vira bloco retangular. A consulta ao
  PastaVISA devolve também `versoes` (a `versaoPasta` da pasta); a coluna Versão mostra essa versão
  com "Marcada no PastaVISA" e, sem ela, a da compra.

### Verificação (ISO 9001 8.3.4)

- 08/12/2026: 164 testes do FichaVISA (teste novo: etiqueta, consulta com a chave, trava, versão e
  PastaVISA fora do ar) e 10 da integração no PastaVISA (consulta com e sem chave, só ids com
  pasta, id inválido). `tsc` e lint limpos nos dois; fronteira pública do PastaVISA OK.
- Servidor local `:3200`: lista com "No PastaVISA" e "Em produção" (marcas de teste no banco
  local, desfeitas depois), botão Apagar e confirmação na linha; assinatura riscada e limpa em
  seguida não foi enviada nem marcou o aceite; assinada e solta, foi recebida e marcou.

### Validação — falta

- A Ester ver "No PastaVISA" e "Em produção" numa resposta real.
- Uma cliente assinando com o botão novo; exemplo das "coisas estranhas".

---

## PV-058 — FichaVISA liga a cliente do link fixo à venda do ERP

> **Estado: CONCLUÍDO.** No ar desde 08/12/2026 (`c571c9c`, FichaVISA). Validado no mesmo dia
> pela Ester: ao abrir a lista, o cliente da Cakto saiu de "Sem venda" ("agora foi").

**Prioridade:** P0 defeito · **Esforço:** pequeno · **Depende de:** nada
**Resultado:** a cliente que começa pelo link fixo `/pasta` fica ligada à venda paga do ERP sem a
Ester confirmar à mão, mesmo quando começa antes de a venda chegar ao ERP.

### Entradas

- Relato da Ester em 08/12/2026: um cliente comprou direto pela Cakto e "pedro continuar sem
  aparecer a venda".
- Medido: a compra existe na Cakto, paga às 16h10 de 08/12, produto "Pasta Sanitária
  Personalizada (Serviço)", oferta principal. O cliente começou o formulário às 16h11. No banco do
  FichaVISA, nenhum convite do link fixo tinha venda ligada sozinho; os ligados eram confirmações
  manuais.
- Causa 1: `ligarVenda` e `marcarNoErp` chamavam o ERP com `fetch`, que manda `Sec-Fetch-Mode`; o
  ERP recusa com 401 o que parece navegador (`PareceNavegador` em
  `ERP/backend/internal/auth/chave_api.go`). O PastaVISA já tinha caído nisso em 04/12.
- Causa 2: a busca só rodava ao começar e ao enviar; quem começa antes de a venda chegar ao ERP
  (webhook por produto ou carga diária às 00h05) ficava "Sem venda" até enviar.

### Decisões de projeto

- `transporteErp.pedir` em `lib/pasta/fixo.ts`, por `node:https`, como `getDeServidor` do PastaVISA.
- A busca usa `GET /api/integracao/pastas?email=` (o ERP procura em todas as identidades da pessoa)
  e liga só com uma venda paga.
- Abrir a lista da pasta no painel tenta de novo quem está "Sem venda" (até 20). Se ligar, o evento
  `aguardando_venda` volta a `pendente` e segue para o PastaVISA.
- Erro do ERP vai para o log só com o status, sem dado da cliente.

### Verificação (ISO 9001 8.3.4)

- 08/12/2026: 164 testes do FichaVISA, `tsc` e lint limpos. O teste da venda agora proíbe `fetch`
  para o ERP e cobre a busca por e-mail, o aviso de enviado, duas vendas no mesmo e-mail e a
  cliente que começa antes da venda e é ligada ao abrir a lista.

### Validação (ISO 9001 8.3.4)

- 08/12/2026: a Ester abriu a lista da pasta no painel de produção e o cliente da Cakto de 08/12
  saiu de "Sem venda": "agora foi".

---

## PV-059 — Diagnóstico inicial separa procedimento invasivo cirúrgico e não cirúrgico

> **Estado: PUBLICADO SEM VALIDAÇÃO.** No ar desde 09/12/2026 (`0f9f62b`, `dpl_CNLq4V1EwdBFY5L8Btmdc5m6aqv4` `READY`, FichaVISA).
> A Ester mandou publicar. Falta o primeiro diagnóstico real de clínica com cirurgia.

**Prioridade:** P1 · **Esforço:** pequeno · **Depende de:** nada
**Resultado:** o diagnóstico inicial da vistoria e da Consultoria 360º traz o que a consultora
precisa saber de uma clínica com cirurgia antes da visita, sem perguntas que a cliente tenha
preguiça de responder.

### Entradas

- Pedido da Ester em 09/12/2026, vindo da sessão "Clínica expansão e regulamentação": uma clínica
  no Rio que vai montar sala de pequenas cirurgias com anestesia local. O diagnóstico só tinha
  "Há procedimentos invasivos? Sim/Não" e um texto livre para quem vai abrir.
- Base apurada naquela sessão: CFM 1.886/2008 (consultório Tipo I x Tipo II), Parecer CRM-SC
  2/2025 e CFM 2.471/2026 (sedação em todos os níveis, inclusive ansiólise).
- Decisões da Ester: basta perguntar anestesia e sedação, numa pergunta só; duração e quantidade
  por semana não importam; a planta pode substituir as medidas da sala; mais opções de cirurgia
  estética; tudo prático como os outros formulários.

### Decisões de projeto

- `modelos/diagnostico-inicial.json`: `invasivosTipo` (múltipla, no Negócio) troca `invasivos` e
  `invasivosFuturos`. Etapa `invasivos` só abre com invasivo marcado.
- Não cirúrgico: lista de 11 opções e `anestesiaSedacao`. Cirúrgico: lista de 19 opções,
  `anestesiaSedacao`, `profissaoCirurgia`, `plantaSala` ou `salaCirurgica` (regra `ou`),
  `estruturaCirurgica`, `registrosCirurgia`, `documentosCirurgia`.
- Situação nova "Já funciono e vou ampliar ou reformar" abre `obraMudanca`, `obraInicio`,
  `obraArquiteto` e `obraPlanta`.
- Fora: detalhes por especialidade, tipo de ar-condicionado e CNAE (vem do CNPJ).
- 09/12/2026, decisão da Ester: quem opera vira lista de profissões (médico, dentista,
  biomédico, enfermeiro, outro). A profissão diz se a pessoa pode fazer a cirurgia; a
  especialidade fica para a visita. Id novo `profissaoCirurgia` no lugar de `quemOpera` (texto)
  (`4df3acc`, `dpl_73qvvbh9XDZuLJepWuZFoSmWFJUD` `READY`).
- Quem já tinha começado fica na versão antiga até enviar (perguntas removidas).

### Verificação (ISO 9001 8.3.4)

- 09/12/2026: 196 testes do FichaVISA (4 novos em `tests/diagnostico-invasivos.test.ts`, mais
  `tests/triagem.test.ts` ajustado), `tsc` e lint limpos, junto com o PR #1 (login e Storage por
  env) que entrou antes. Conferido na tela local: clínica que vai ampliar e faz cirurgia vê a
  etapa Procedimentos com todas as perguntas.

### Validação — falta

- O primeiro diagnóstico real de clínica com cirurgia chegar com as respostas novas no painel.

---

## PV-060 — Pasta personalizada aceita foto, PDF e Word em todo campo, até 50 MB

> **Estado: PUBLICADO SEM VALIDAÇÃO.** No ar desde 09/12/2026 (`c7be61e` e `7222387`, FichaVISA,
> deploys `success`). A Ester mandou publicar. Falta uma cliente mandar Word num campo que antes
> recusava.

**Prioridade:** P0 defeito · **Esforço:** pequeno · **Depende de:** nada
**Resultado:** a cliente manda o documento no formato que tem, sem o formulário recusar.

### Entradas

- Relato de uma cliente de ILPI em 09/12/2026: não conseguiu enviar o modelo que tem nem o plano
  de trabalho e cronograma de atividades; "o sistema não aceitou". O formulário dela foi enviado
  sem nenhum arquivo no cronograma nem em documentos da casa.
- Causa: `ilpiCronograma` e `ilpiPlanta` (e as fotos, projeto e obra) aceitavam só foto ou PDF.
- Decisão da Ester: todo campo aceita PDF, Word e foto, até 50 MB.

### Decisões de projeto

- `lib/pasta/arquivos.ts`: todas as chaves fixas passam a `TERMO_PROPRIO` (foto, PDF, Word); a lista
  da equipe segue com planilha. Ficam fora: `logo` (vai no documento), `rubrica` (desenho da tela)
  e a etiqueta `et<id>` dos aparelhos.
- `TAMANHO_MAXIMO` de 25 para 50 MB, o teto do Storage (o bucket não tem limite próprio). O envio
  maior que 4 MB já vai direto do navegador ao Storage.
- Dicas que diziam "Foto ou PDF" passam a "Foto, PDF ou Word". O pacote do painel já levava Word
  como arquivo separado.
- A pergunta da cliente sobre "planejamento e organização da enfermagem" no pacote é comercial e
  ficou com a Ester.

### Verificação (ISO 9001 8.3.4)

- 09/12/2026: 198 testes do FichaVISA (novos em `tests/ilpi.test.ts`: Word aceito em espaço,
  projeto, planta, cronograma, documentos e termos; logo, assinatura e etiqueta recusam Word;
  50 MB passa e 50 MB + 1 byte recusa), `tsc` e lint limpos.

### Validação — falta

- Uma cliente mandar Word ou PDF grande num campo que antes recusava, e o arquivo aparecer no painel.

---

## PV-061 — Diagnóstico mais inteligente: pontos de atenção, Receita completa e baixar arquivos

> **Estado: PUBLICADO SEM VALIDAÇÃO.** No ar desde 09/12/2026 (`b6ff94e` e `5fb8a8b`, FichaVISA,
> deploys `success`). A Ester mandou publicar. Falta o primeiro diagnóstico real lido com os
> pontos de atenção e baixado pelo zip.

**Prioridade:** P1 · **Esforço:** médio · **Depende de:** PV-059
**Resultado:** a consultora abre a ficha do diagnóstico e já vê o que exige atenção, baixa todos os
arquivos de uma vez, e a cliente digita menos.

### Entradas

- Pedido da Ester em 09/12/2026: analisar os formulários enviados, principalmente o da Consultoria
  360º, e deixar o diagnóstico mais inteligente. Amostra: um diagnóstico enviado em 09/12 e um
  parado desde 07/12 na última etapa.
- Achados: "Outro" em lista de marcar não abria texto (a cliente marcou "Outro" em cirurgias sem
  dizer qual); a planta já enviada não dispensava as medidas da sala; procedimentos e aparelhos
  escritos à mão fora das listas; injetáveis repetidos no texto de serviços; pasta e treinamento
  escritos no campo livre; o diagnóstico não tinha como baixar os arquivos.
- Decisões da Ester: fazer tudo; nenhum aviso para a cliente; tudo que vem da Receita (endereço,
  sócios, CNAE); baixar arquivos em todos os formulários.

### Decisões de projeto

- Motor genérico: múltipla com "Outro" abre o texto e exige escrever; condição `nao` (respondeu e
  não contém); `ou` aceita vários campos; `alertas` na definição (todas as condições batem,
  `{campo}` vira a resposta), calculados em `alertasDe` e mostrados só no painel.
- Diagnóstico: 24 pontos de atenção (intimação, alvará, RT, documentos, obra, esterilização,
  estrutura e documentos da cirurgia, sedação e CFM 2.471/2026, anestesia geral e CFM 1.886/2008,
  cirurgia por não médico, glúteo, aparelhos); listas novas; pergunta de aparelhos; objetivos de
  pasta e treinamento; município, endereço, sócios e CNAEs pelo CNPJ.
- `app/api/formularios/r/[id]/pacote`: arquivos da triagem para o PDF e o zip, uma pasta por
  pergunta; `BaixarEnvio` passa a servir pasta e triagens.

### Verificação (ISO 9001 8.3.4)

- 09/12/2026: 203 testes do FichaVISA (Outro com texto, planta de outra etapa, pontos de atenção de
  um caso de cirurgia, nada para o que não foi respondido, pacote da triagem sem caminho interno,
  Receita completa), `tsc` e lint limpos. Na tela local: Outro abre o texto; o quadro azul aparece
  na ficha; o PDF da triagem gera; o CNPJ público do Banco do Brasil preenche endereço, sócios e
  CNAEs.

### Validação — falta

- Primeiro diagnóstico real com pontos de atenção úteis e arquivos baixados pelo zip.

### Achado e correção — 11/12/2026 (`6a376c0`, FichaVISA)

- A Ester viu diagnósticos sem endereço. Causa: os começados antes de `5fb8a8b` não tinham o campo
  e a Receita só era consultada ao digitar o CNPJ. A pasta personalizada não tinha o problema
  (os 4 envios têm endereço).
- Correção: o formulário completa pela Receita os campos vazios ao abrir a etapa, quando o CNPJ já
  está digitado; a ficha mostra os dados da Receita mesmo fora da versão da cliente.
- Dados: os 2 diagnósticos sem endereço (1 enviado em 09/12, 1 em preenchimento na versão 33)
  completados no banco pela Receita, só nos campos vazios. Limite: o da versão 33 perde o endereço
  se a cliente salvar de novo (a versão dela não tem o campo); completar de novo após o envio.
- Verificação: 204 testes (ficha de envio anterior mostra endereço e sócios), tela local
  (campos apagados voltam ao reabrir a etapa), deploy `success`.
- Seguimento (`fc02dde`, a pedido da Ester): a resposta em preenchimento passou para a versão 98
  (todas as respostas cabem; a antiga "invasivos: Sim" saiu e a cliente responde a pergunta nova
  de tipos na etapa Negócio). Regra nova: troca de versão quando nenhuma RESPOSTA se perde, não
  quando nenhuma pergunta sai. Achado: o modelo era comparado com a ordem de chaves do jsonb e cada
  servidor novo publicava versão idêntica (93 a 98 iguais); agora compara sem ordem. 207 testes,
  deploy `success`.

---

| Data | Card | Estado | Commit | Produção | Observação |
|---|---|---|---|---|---|
| 08/08/2026 | PV-000 | Concluído | `146b73c` | Vercel `success`; sem ação funcional | Handoff único publicado; temporários removidos. |
| 08/08/2026 | PV-001 | Concluído | `c0d072a` | Nenhuma ação remota | Vitest configurado; build, lint e 2 testes passaram. |
| 08/08/2026 | Ajuste correção em lote | Concluído | `2a31f1e` | Push em `origin/main` | Exclusão múltipla estrita; restante do PV-005 continua pendente. |
| 08/08/2026 | PV-006 | Concluído | `a60cc73` | Push em `origin/main`; smoke Production aprovado em 10/08 | Motor sanitário server-only; resposta 200 com duas técnicas distintas, esterilização condicionada e saída sem campos internos. |
| 09/08/2026 | PV-008 | Implementação local | `3c77a71` | Nenhuma ação remota | Design system, shells e ativo oficial; screenshot/zoom/teclado em navegador local ou QA pendentes. |
| 10/08/2026 | PV-007 | Concluído | `e9de691` | Vercel Production `Ready`; WAF `live`; 429 comprovado | Segredo sensível configurado; uma regra Hobby para os dois POSTs; observação, revisão e publicação concluídas. |
| 10/08/2026 | PV-008 | Correção publicada | `0c15e69` | Vercel Production `success`; smoke público aprovado | Logos e favicons 200, tema persistente, login 200 e fronteira interna preservada; zoom 200% e ordem completa de teclado pendentes. |
| 09/08/2026 | PV-002 | Concluído | `1a03f6f` | Migration aplicada em `imywcumdngkzkeszvyxv` | Registro reconstruído na auditoria de 17/08. RLS ativa e **zero grants** para `anon`/`authenticated` confirmados em produção. |
| 09/08/2026 | PV-003 | Concluído | `b7d1272` | 2 contas criadas em `auth.users` | Registro reconstruído na auditoria de 17/08. `lib/session-auth.ts` removido; 1 `admin` e 1 `operador`, ambos com papel em `app_metadata`. |
| 17/08/2026 | Auditoria de retomada | Concluído | `443f27e` | Nenhuma ação remota | Estado real medido contra código, Supabase e Vercel. Mapa de cards corrigido (PV-002/PV-003 estavam marcados como pendentes). Abertos PV-013 a PV-018. |
| 17/08/2026 | PV-004 | Concluído (ressalva encerrada no mesmo dia) | `9ed5856` | **Deployado** (via `99e97bc`/`536e055`) | Motor reescrito com preflight, trava 409 e preservação estrutural. 95 testes + smoke em 900 documentos reais (zero falhas; A/B mostrou 1 dano estrutural e 6 não-aplicações do motor antigo). `hashOrigem` opcional até o PV-005, que passou a enviá-lo em `6cb4eee`. A ressalva de nenhum documento aberto no Word foi encerrada em 17/08, com a Ester aprovando três documentos reais corrigidos. |
| 17/08/2026 | PV-013 | **Parado na verificação** | `cbfe5bd` | Deploy de produção (o `[skip ci]` não impediu) | Cláusula de parada do próprio card acionada: a rota `/api/pastas/teste` tem chamador de UI, ao contrário do que o card afirmava. Achado registrado, nada removido. |
| 17/08/2026 | PV-013 | **Parcial — achado 2** | `5e446e8` | `dpl_CLTUwEkGMyJ5jaZyttBuD7qwweYn` `READY` | `docxtemplater-image-module-free` removido; 2 pacotes fora, incluindo `xmldom@0.1.31`. `npm audit` 19→17, **crítica 1→0**. Sem `npm audit fix`, então a queda é atribuível. Suíte (95), tsc, lint, `check:deploy` e build aprovados. A rota de teste **continua em produção** → PV-019. |
| 17/08/2026 | Revisão do mapa de cards | Concluído | `1ae52d4` | `dpl_AQScP8no…` `READY` (docs ainda deployava) | Seção 4 reescrita: vocabulário de estado, painel com os 21 cards, os 4 itens que faltam no PV-005 registrados por escrito, fila reordenada. Abertos PV-019 e PV-020. Corrigido o SHA de 2.1, que apontava para `c702ec3` quando `origin` já estava em `536e055`. |
| 17/08/2026 | PV-020 | Concluído | `2826545` | `dpl_D1FGTxCsrivVUGDjHbpR5XJaHQ6Z` `READY` | `ignoreCommand` em `vercel.json` apontando para `scripts/vercel-ignore-build.js`: ignora build só quando todo caminho alterado é `docs/**` ou `*.md`, e resolve toda dúvida para build. 4 ramos testados localmente contra histórico real. Commit de código continua deployando — comprovado por este próprio deployment. `[skip ci]` removido das convenções. |
| 17/08/2026 | PV-020 — prova do filtro | Concluído | `05139b3`, `d778677` | `dpl_E4c6fcR4…` e `dpl_8t24PZwx…`, ambos **`CANCELED`**, sem build | Dois commits só de `docs/HANDOFF.md`. O filtro cancelou antes do build nos dois; o alias de produção permaneceu em `2826545`, verificado por HTTP (`/login` 200, `/api/health` 200). **Daqui em diante esta coluna é confiável.** |
| 17/08/2026 | PV-019 | Concluído | `a12064d` | `dpl_5KM2gRV9Qybp4To71cDwCm1gJVKs` `READY` | Rota `app/api/pastas/teste/route.ts` e todo o caminho de UI removidos em um commit: botão, `handleCriarTeste`, `criandoTeste` e o `useRouter` que ficou morto. Banco consultado antes, somente leitura: **0 pastas de teste** entre as 6 existentes, nenhuma `Pasta` removida. Rotas 38→37 (o "37" do handoff estava velho desde o PV-004). Ausência da rota confirmada no manifesto do build de produção; produção servindo (`/login` 200, `/api/health` 200). Smoke autenticado de 404 delegado à Ester por exigir login. |
| 17/08/2026 | PV-005 — alvo da logo | Concluído | `c4a785f` | Sem deployment próprio (empurrado junto de `6cb4eee`) | `replaceLogoInHeadersAndFooters` deixou de disputar imagens só declaradas no rels e de percorrer partes órfãs, e passou a preferir a imagem em célula de tabela. **Terceiro defeito descoberto ao escrever o teste:** o redimensionamento reescrevia os extents da parte inteira, esticando qualquer outra imagem do cabeçalho para a caixa da logo — agora é restrito ao `<w:drawing>` da logo. 5 testes novos. Grafo irresolvível cai para o comportamento anterior. |
| 17/08/2026 | PV-005 — tamanho da logo | Concluído em parte | `d90d7dc` | Sem deployment próprio até o próximo push de código | Teto de altura da logo deixou de ser fixo em 1,9 cm e passou a vir do `<w:trHeight>` da linha. Medição em célula de 8 cm mostrou que só logo mais larga que ~3,9:1 preenchia a célula: 2:1 saía com 52%, quadrada com 26% — o "fica pequena" que a Ester relatou. Largura da célula segue limite duro, então a tabela do cabeçalho nunca alarga. **Resto é decisão de produto, em 4.7:** preencher a largura com logo 2:1 obriga 3,68 cm de altura. `.docx` sintéticos passados pelo motor real entregues para inspeção no Word. |
| 17/08/2026 | PV-005 — altura da logo, 3ª tentativa | Concluído | `bd6de08` | Segue no próximo push de código | **Regra certa, depois de dois erros meus.** A logo nova não pode passar da altura que o desenho substituído já ocupava: a linha do cabeçalho tem exatamente a altura da imagem que está lá, então essa altura é a faixa disponível. Vale o menor entre ela, teto de linha `hRule="exact"` e 1,9 cm de último recurso. Sem recuo na altura, para ficar justo. Verificado nos três documentos reais em 4 formatos de logo, 12 combinações: **altura do cabeçalho não cresceu em nenhuma**. Testes reescritos sobre as invariantes em vez de espelhar constante. |
| 17/08/2026 | PV-005 — teto da logo, 2ª tentativa | **Revertido no mesmo dia** | `b5bd95d` | `dpl_84BLyKFs…` `READY` | Subiu o teto fixo de 1,9 para 2,6 cm. **Errado:** cresceu a faixa do cabeçalho, que a Ester havia vetado desde o começo. Eu havia invertido a restrição — lido "caber na largura" como objetivo e tratado a altura como orçamento, quando a altura é o limite duro. Superado por `bd6de08`. |
| 17/08/2026 | PV-005 — correção de erro meu | Concluído | `1b89a59` | Segue no próximo push de código | `d90d7dc` lia `<w:trHeight>` como teto de altura. Está errado: com `w:hRule="atLeast"`, que é **o padrão quando o atributo está ausente**, o valor é altura *mínima* e a linha cresce com o conteúdo. Nos três documentos reais a linha declara `<w:trHeight w:val="419"/>` sem `hRule` — 0,74 cm de mínimo — enquanto a logo tem 1,90 cm: `d90d7dc` teria encolhido a logo a um terço, o oposto do que motivou a mudança. Agora o teto vem da linha só com `hRule="exact"`. Testes reescritos por valor de `hRule`, incluindo o atributo ausente. |
| 17/08/2026 | PV-005 — smoke em acervo real | Concluído com ressalva | (sem commit; execução local) | Nenhuma — nada gravado no OneDrive nem em produção | Três `.docx` de uma pasta de cliente fornecidos pela Ester. **3/3 saíram válidos** e em todos a contagem do preflight bateu exatamente com a aplicada; substituições atravessaram corpo, cabeçalho e rodapé, e o par ausente na planilha foi relatado como "não encontrado" sem alterar o arquivo. Geometria real medida: célula da logo de **2,74 a 3,24 cm**, não os 8 cm que eu havia estimado — o que reabriu a decisão de 4.7. **Limite deste acervo:** uma única imagem por documento e zero partes órfãs, então a correção de alvo de `c4a785f` não seria exercitada aqui. **Ressalva:** os arquivos foram entregues, mas a inspeção no Word é da Ester. |
| 17/08/2026 | PV-005 | **Concluído com ressalva** | `6cb4eee` | `dpl_7fc5PoUq2QLYSrHPeHuBeXHoebSf` `READY` | Fluxo em 5 etapas com revisão obrigatória: a UI analisa por documento e envia `hashOrigem`, o que **faz a trava 409 do PV-004 disparar pela primeira vez**. Rota `restaurar` (original ou versão intermediária) só acrescenta versão, nunca remove; `alvo` ausente é 400 em vez de padrão silencioso. Confirmação explícita para zero ocorrências, casamento excessivo e falha de análise; documento não analisado é bloqueio, não confirmação. Retry seletivo dos documentos com erro. Modal de preview com `role="dialog"`, Esc, ciclo de Tab e devolução de foco. `vitest.config.ts` passou a definir `oxc.jsx.runtime`, sem o que nenhum teste de componente parseava. Suíte **22 arquivos / 119 testes**, tsc, lint, `check:deploy` e build aprovados; rotas 37→38. Rota presente no manifesto de produção, `POST` anônimo devolve **401**. **Ressalva:** nada aberto no Word e alvo da logo sem inspeção visual — roteiro em 4.3. |
| 17/08/2026 | PV-004 e PV-005 — ressalva encerrada | **Concluídos** | (sem commit; verificação da Ester) | Nenhuma | A Ester abriu no Word os três documentos reais corrigidos pelo motor novo e aprovou: *"agora tá certo o cabeçalho"*. É a evidência que faltava desde o PV-004 — documento corrigido, aberto no Word, logo na caixa certa e cabeçalho do mesmo tamanho do original. **PV-004 e PV-005 passam de "concluído com ressalva" a concluídos**, e o projeto fica sem nenhuma ressalva pendente. Segue sem confirmação visual só o caso de cabeçalho com mais de uma imagem ou parte órfã, que o acervo inspecionado não tinha. |
| 18/08/2026 | PV-018 | **Concluído** | `80b3bf4` | `dpl_JD5JPcXneJ3Rayw5ZfshGR5EzmCb` `READY` | Fecha os dois critérios que o PV-008 deixou sem evidência, medidos em produção autenticada com dados reais — a Ester digitou as credenciais ela mesma. Três defeitos encontrados e corrigidos, todos **anteriores ao PV-010** (verificado por `git show --stat`, não presumido): anel de foco a 1,89–2,30:1 no tema escuro contra os 3:1 da WCAG 2.2 SC 1.4.11, agora 5,45–6,64:1 via `--color-focus-ring`; URL de 265 caracteres num título de legislação empurrando a página em 630 px, agora `overflow-wrap: break-word` herdado do `body`; e checkbox de documento com alvo real de 16×16, agora 44×44. O que falhou no PV-010 foi a verificação, feita contra mock com títulos curtos. Suíte 166→169, com os dois testes novos vistos falhar antes de passar. Escopo descoberto virou PV-021 e PV-022. |
| 18/08/2026 | PV-011 | **Concluído** | `6b2c0dc` | `dpl_GtXkWCseKsP6dTVdo9Mg6oYwo3Ew` `READY` | `templates` (1128→509 linhas) e `legislacoes` (614→269) refatoradas para `components/templates/` (9 arquivos) e `components/legislacoes/` (7 arquivos), reaproveitando o kit do PV-010. Toda API, filtro, importação, preview, duplicação, variáveis, versões e restauração preservados; exclusões passam a confirmar pelo nome via `ConfirmDialog` em vez de `confirm()` nativo. Corrigido um defeito herdado do PV-010: badges de processamento e de esfera usavam classes `purple/indigo/teal/orange` sem token em `tailwind.config.ts`, saindo sem cor. 17 testes novos, suíte 169→186. `/templates` e `/legislacoes` responderam 200 com dados reais numa aba já autenticada de sessão anterior — sem digitar credencial, sem ação destrutiva testada por mim. A Ester ainda vai clicar nos fluxos ela mesma. |
| 18/08/2026 | PV-023 | **Concluído** | `20c2529`, `995a1ea`, `e048f48`, `1e124ab` | Não publicado — branch ainda não mergeada quando esta linha foi escrita | Base de legislação unificada com a do InspecVISA no pacote `@visa/legislacao` (repo público, tag `v1.0.3`). O `seed/legislacoes.ts` deixou de ser lista à mão e virou projeção da biblioteca: **47 → 119 atos**, ganhando PR, SC, AM, PA, GO, MG e as resoluções COFEN de estética. Campo `municipio` fecha um vazamento real: sem ele, o Decreto Rio nº 23.915/2004 (capital) era associado a cliente de Niterói. **Dois bugs achados no caminho:** (1) `criarChaveReferencia` lia título e ementa juntos com prioridade fixa, então o Decreto Rio 45.585/2018 herdava a chave da Lei Complementar 197/2018 que ele cita na própria ementa, e os dois viravam a mesma linha na tabela; (2) mudar esse algoritmo invalidou as chaves já gravadas e o seed reinseriu a base inteira em duplicata (117 → 191 linhas no banco local) — o seed agora casa por título mesmo com chave gravada e colapsa as irmãs, poupando as que alguma pasta já referencia. Suíte 186 → 198. Os 31 atos herdados entraram como `nao_verificado`: são normas reais, mas ninguém apurou a vigência, e o teste falha se alguém carimbar `vigente` sem data. |
| 18/08/2026 | PV-024 | **Concluído** | `d378356` | Não publicado — mesma branch do PV-023 | Campo de cópia do link do pré-planejamento comercial no menu lateral. **Não** virou item de navegação: a regra global 7 mantém `/planner` público e sem login, e um link no menu interno lhe daria porta de entrada autenticada. Campo somente-leitura em vez de só um botão porque `navigator.clipboard` não existe fora de contexto seguro — aí a URL ainda pode ser selecionada à mão. 5 testes, incluindo o caminho sem clipboard e a trava de que `/planner` não entra no array de navegação. Verificação visual autenticada segue sendo da Ester: o checkout local não tem Supabase configurado. |
| 18/08/2026 | Flake dos testes de PDF | **Concluído** | `7cd4ea0` | Nenhuma | Os dois testes de PDF do planner estouravam os 5 s de `testTimeout` de forma intermitente quando a suíte inteira disputava CPU. Não era regressão: reproduzia em `49a7358`. Causa medida: carga preguiçosa do pdf-parse e inicialização do fontkit, ~0,9 s ocioso e ~2,7 s sob carga, caindo no orçamento do primeiro `it`. `warm-pdf.ts` aquece o pipeline num `beforeAll`. Suíte cheia com paralelismo: 198/198. |
| 19/08/2026 | PV-012 | **Parcial** | `01b3de2` | `dpl_FjKvKGFX9a122dEbpSVMvyadUxqR` `READY`, alias `pastavisa.vercel.app` | Playwright com 3 specs em `tests/e2e`, `scripts/check-public-boundary.mjs` e `tests/correction/lifecycle-route.test.ts`. **Comprovado em produção:** 16/16 da fronteira anônima contra o deployment novo, e o caminho completo do planner — formulário, análise real, revisão, formato e PDF com cabeçalho `%PDF-`. **Firewall medido, não presumido:** 429 com `x-vercel-mitigated: deny`. Advisor de segurança do Supabase: 0 erro, 10 `INFO` de RLS sem policy (postura desejada do PV-002) e 1 `WARN` de senha vazada, que é o PV-014. Rollback registrado em 2.1. O teste em Vitest achou um erro que eu teria entregado: as duas specs E2E liam `contagens` onde o `preflight` devolve `totalOcorrencias`. A auditoria de bundle também precisou ficar exata — procurava a palavra `service_role` e acusava um comentário do SDK num bundle de `next dev`; passou a decodificar o JWT e a recusar bundle de desenvolvimento. Suíte 244→250. **Falta a rodada autenticada → PV-025.** Abertos também PV-026 (original enviado nunca sai do Storage) e PV-027 (teto do planner é por IP). |
| 19/08/2026 | PV-026 | **Parcial** | `534f78b` | Nenhuma — remoção direta no Storage de produção, sem deploy | Bucket `pasta-visa` de **713,1 MB / 1.314 objetos para 534,7 MB / 981**: saíram **333 objetos e 178,4 MB**, 25% do acervo, que linha nenhuma do banco referenciava. `output/` e `templates/` intactos. Aceite conferido depois da remoção: sobram 2 órfãos, 0,7 MB, todos em `templates/` — a área que a allowlist recusa de propósito. **O desenho mudou por um achado de segurança:** as tabelas de `public` dão grant só a `postgres`, então o script não consegue — nem deve — descobrir sozinho o que é órfão; dar `SELECT` a `service_role` abriria por HTTPS todo o acervo de documentos de cliente. Quem classifica é consulta privilegiada fora do script, e o resultado chega como manifesto selado por md5, com validade de 2 h, allowlist de área, reconferência no bucket e piso de idade de 24 h. O selo foi calculado dos dois lados e bateu, então a lista é byte a byte a que o banco aponta. O manifesto foi apagado depois do uso — carregava nome de documento de cliente. **Falta decidir a retenção de `output/`.** |
| 19/08/2026 | PV-026 — torneiras | **Parcial** | `b451225` (código, por engano de sessão paralela), `ad9ace1` (testes) | Nenhuma — mudança de servidor, sem deploy nesta janela | Decisão da Ester depois de ver a medição: **o arquivo sai junto com a linha que aponta para ele.** `lib/file-storage.ts` ganhou remoção por área, com a mesma trava do PV-004 — área literal no código de quem chama, e referência de fora dela faz lançar em vez de apagar. `DELETE /api/pastas/[id]` passa a levar o `uploadPath` de cada correção **e os dois arquivos da extração**, que ninguém tinha notado; a exclusão em lote leva o `uploadPath`, e o comentário que defendia a escolha antiga saiu junto. **A logo quase virou perda de dado:** `duplicar` copia o `clienteLogoPath` em vez de gerar cópia no Storage, então o mesmo arquivo pode ter mais de um dono — só sai quando nenhuma outra pasta aponta, com teste nos dois sentidos. Falha ao apagar derruba a exclusão inteira, de propósito. Suíte 263 → 282, em três arquivos: a trava de área, a decisão da rota em mock, e a decisão chegando ao disco sem mock nenhum. **Achados registrados e não executados:** `DELETE /api/templates/[id]` deixa o `arquivoPath` (a terceira torneira, que precisa de desenho próprio porque `TemplateVersao` compartilha o caminho e é lida por `$queryRaw`), e `/api/extrair` grava em `uploads` antes de existir `Pasta`, o que faz assistente abandonado nascer órfão. **Ressalva de processo:** uma sessão paralela rodou `git add -A` e levou o código deste card para dentro de um commit de tutorial. Nada se perdeu; a regra global 3 existe exatamente para isso. |
| 19/08/2026 | PV-025 | **Concluído** | `9e29b35`, `07f7a12` | Nenhuma — a rodada usa produção como alvo, sem publicar nada | Homologação autenticada rodada duas vezes: local **25/25** e contra `pastavisa.vercel.app` **26/27**, sendo o restante a análise paga do planner, que fica atrás de trava. Papéis nos dois sentidos — operador 200 em `/api/pastas`, 403 em `/api/templates` e `/api/legislacoes`, 403 ao excluir pasta; admin 200 nos três — e o ciclo completo pasta → documento → análise → aplicação → prévia → download → restauração → limpeza. **Limpeza conferida em produção depois da rodada:** 6 pastas e 54 documentos, zero com prefixo `QA-E2E`, e os órfãos do bucket seguem sendo os mesmos 2 de `templates/`. De graça, provou a torneira do PV-026 em produção: a pasta QA saiu e o documento enviado saiu junto. **A premissa do card estava errada e custou três tentativas:** as "contas QA" eram duas contas no total, uma delas a conta real da Ester, e a outra criada pelo PV-003 em 08/08 que **nunca fez login uma vez sequer** — senha gerada na criação e, pela regra 6, nunca escrita em lugar nenhum. Conta inutilizável que contava como pronta. Substituída. **Fechou também o smoke que o PV-019 deixou, corrigindo a previsão:** `POST /api/pastas/teste` responde **405**, não 404, porque o caminho casa com o segmento dinâmico `[id]`, que não tem `POST`; o que importava — nenhuma pasta criada — foi medido junto. Rotação de credenciais: decisão da Ester de não rotacionar, registrada no card com o alcance de cada credencial. |
| 03/12/2026 | PV-041 | **Concluído** | `e3b3b10`, `6ccf3e3` | Nenhuma: commits no branch do worktree, sem push | Checagem da indicação de uso por par procedimento × equipamento, com alerta só na tela. Aceite rodado com o texto dos manuais reais: Adorned e Ultramed em uso íntimo geram alerta; facial e corporal ficam dentro. Os manuais indicam por condição, então região íntima e mucosa só valem se escritas. |
| 04/12/2026 | PV-046 | **Parcial** | `5756ce6` (Formulários) | `dpl_8UQ9qkY8rycqShpWiQyZ9J6sS968` `READY` | Perguntas de ILPI no formulário da pasta, com a revisão da Ester do mesmo dia. 104 testes. Falta validar com a primeira cliente de ILPI. |
| 04/12/2026 | PV-047 | **Parcial** | `ab8f5fb` (Formulários) | `dpl_5mAmqjcUX7bEe2umV7K5bcW4msoE` `READY` | Copiar o link da cliente, abrir para editar, gerar outro link (pasta e triagem), apagar formulário e logo voltando ao início. Coluna `tokenCifrado` migrada antes. 113 testes. Falta o uso da Ester no painel. |
| 04/12/2026 | PV-047 | **Parcial** | `ab8f5fb` (Formulários) | sem novo deploy | Validação em parte: a Ester apagou formulários pelo painel de produção. Falta copiar o link de uma cliente. |
| 04/12/2026 | PV-048 | **Parcial** | `be6f3e3` (Formulários) | `dpl_5CHT3G5kgqp5oBNYALFFb7RwLPuV` `READY` | Formulários da cliente no celular: campos e botões de 13,3 px para 16 px (atalho `font` com `inherit` era descartado), também no painel; links "Ir para…" com área de toque maior. Só CSS. Falta a Ester abrir no celular. |
| 04/12/2026 | PV-048 | **Concluído** | `be6f3e3` (Formulários) | sem novo deploy | Validação: a Ester abriu o formulário no próprio celular e o campo não deu zoom ao toque. |
| 04/12/2026 | PV-038 | **Parcial** | `05e7814` (PastaVISA), `3544e6c` (Formulários) | `dpl_4AfCL2eiwJoNCNeEK13YWY5gWE1U` e `dpl_8zhQ5HHtnpFNcvzbWA9HjXFQJEHW` `READY` | "Trazer do Formulários" no planejamento: PDF pelas seções legíveis, pendências e aceite, mais logo, fotos e termos do Storage; pasta ligada à resposta. Coluna `leitura` migrada antes. 466 + 114 testes. Falta uma cliente real. |
| 04/12/2026 | PV-046, segunda revisão | **Parcial** | `4fc4b49` (Formulários) | `dpl_GBpDopUNbeoY8vfCkhAMCJVuqfpP` `READY` | Responsável técnico em três campos, equipe por nível, lista da equipe em arquivo e anexo no lugar da escrita. 106 testes. Falta validar com a primeira cliente de ILPI. |
| 05/12/2026 | PV-050 | **Parcial** | `7bc7413` (Formulários) | `dpl_6Uup2gpvynsRcw8fCt6UpL9XhVUB` `READY` | Triagem própria do diagnóstico de alimentação, assinada pela Ana, em `/triagem/vistoria-alimentacao`. Sem CPF do representante. 116 testes. Falta a leitura da Ester e da Ana e a primeira cliente real. |
| 07/12/2026 | PV-051 | **Publicado sem validação** | `536d763` | `dpl_J9gPyx1JY7Qs6zadY4JdWtz6rb7T` `READY` | E-mails de entrega: abertura editável, caixa "Cliente não respondeu a apreciação" com justificativa e data, aviso fixo de backup. 7 testes do arquivo. Falta a primeira entrega real sem retorno. |
| 07/12/2026 | PV-051 | **Publicado sem validação** | `8cda2bb` | `dpl_5JiuWkTJRKpsdDZXGUqS1Mbbt3EE` `READY` | Entrega trava até contar as páginas (tela e servidor); aviso de contagem vale para toda pasta entregue, inclusive digital. 469 testes. Falta a primeira entrega real pela trava. |
| 07/12/2026 | PV-052 | **Publicado sem validação** | `6e633b3` | `dpl_DW3FywCDz4h9xsqW8Bnqu9Gm9DcD` `READY` | Planner aceita odontologia e cirurgia; raio X e tomografia só quando a palavra seguinte é odontológica. 469 testes. |
| 07/12/2026 | PV-052 | **Publicado sem validação** | `cc91378` (Formulários) | `dpl_GmGspTTQpHtnhkzFnoEnzKv3dSm7` `READY` | Atividade "Clínica ou consultório odontológico" e etapa Odontologia na pasta personalizada, sem dica do RJ. 149 testes. Falta a leitura da Ester e a primeira cliente real. |
| 07/12/2026 | PV-053 | **Publicado sem validação** | `be97cfd` (Formulários) | `dpl_7nzZRkyjsjsACex6ZVPE2SoGtt6o` `READY` | Nome completo e CPF ou RG do representante obrigatórios nos diagnósticos; rascunho aberto vai para a regra nova. 160 testes. |
| 07/12/2026 | PV-054 | **Publicado sem validação** | `b59ad05` (Formulários) | `dpl_AwB561RVFoeB2BzNBDm8wxAzLC2u` `READY` | Quadro "Seus dados" (LGPD) na tela de começo e na primeira etapa dos diagnósticos e da pasta. 160 testes. |
| 07/12/2026 | PV-055 | **Publicado sem validação** | `db5197a` (Formulários) | `dpl_ENSMaZ3NaRxWjyTL4wfCvJKBc9Fw` `READY` | Link fixo reabre o formulário de quem fechou a página (mesmo e-mail; na pasta, também o CPF ou CNPJ). 161 testes. |
| 07/12/2026 | PV-055 | **Publicado sem validação** | `e2f145b` (Formulários) | `dpl_CiLTze7q8Pxk55caTBEjPYxvtm2i` `READY` | Diagnóstico enviado fica só para leitura: campos travados, servidor recusa salvar e mexer em arquivo, sem reenvio. 161 testes. |
| 07/12/2026 | PV-055 | **Publicado sem validação** | `7b3f331` (Formulários) | `dpl_33LGz2R2vn6rRRcpdnDsunsAq1NU` `READY` | Botão "Liberar para corrigir" na ficha do diagnóstico enviado; a cliente corrige pelo mesmo link. 162 testes. |
| 08/12/2026 | PV-056 | **Publicado sem validação** | `4a5ab9b` (Formulários) | `dpl_BFUh4ZLxNh2hfp4pRAbkKsiPN6Nf` `READY` | Envio ao PastaVISA não congela depois de responder (`waitUntil`); lista do painel entrega o pendente. 163 testes. |
| 08/12/2026 | Nome FichaVISA | **Publicado** | `9512f38` (FichaVISA), `60e6778` (PastaVISA) | `dpl_BZLCXovqAvz7HdfpDg5c1hc3UWBK` e `dpl_FxDAnUFnK3DFEjaTuuHEUN5ZtTsF` `READY` | Decisão da Ester: o app Formulários passa a se chamar FichaVISA. Painel (barra, aba, login), autor do PDF do pacote e "Trazer do FichaVISA" no planejamento. Telas da cliente seguem TreinaVISA; endereço `formularios.treinavisa.com.br` e repositório `formularios` não mudam. 163 + 15 testes. |
| 08/12/2026 | PV-057 | **Publicado sem validação** | `7628d55` (FichaVISA), `609fde6` (PastaVISA) | `dpl_FrMfuxkxuR8o9k4T7Cw4xGRxyMyM` e `dpl_WNQp6WpE9d3G3K2YTDwW3nz7cvnc` `READY` | Etiquetas "No PastaVISA" e "Em produção", Apagar na linha das listas, "Limpar assinatura" sem envio em branco. 164 + 10 testes. |
| 08/12/2026 | PV-057 | **Publicado sem validação** | `738728d` (FichaVISA), `5dd978d` (PastaVISA) | `dpl_6143NJDTdWkZbhBhJwyhkojMovYG` e `dpl_6KX3q2XyhwHgwryVLPJK9fYbmPev` `READY` | Linha "Em produção" destacada (fundo e barra azul, selo em bloco) e versão marcada no PastaVISA na coluna Versão. 164 + 10 testes. |
| 08/12/2026 | PV-058 | **Publicado sem validação** | `c571c9c` (FichaVISA) | `dpl_Ho7LhEGANByjvaqMnh6hyyFWcEHd` `READY` | Venda do ERP por `node:https` e pelo e-mail; abrir a lista religa quem está "Sem venda". 164 testes. |
| 08/12/2026 | PV-058 | **Concluído** | `c571c9c` (FichaVISA) | sem novo deploy | Validação: a Ester abriu a lista e o cliente da Cakto saiu de "Sem venda" ("agora foi"). |
| 09/12/2026 | PV-059 | **Publicado sem validação** | `0f9f62b` (FichaVISA) | `dpl_CNLq4V1EwdBFY5L8Btmdc5m6aqv4` `READY` | Diagnóstico inicial com etapa Procedimentos (cirúrgico e não cirúrgico) e obra de quem amplia. 196 testes. |
| 09/12/2026 | PV-059 | **Publicado sem validação** | `4df3acc` (FichaVISA) | `dpl_73qvvbh9XDZuLJepWuZFoSmWFJUD` `READY` | Quem opera passa a ser lista de profissões; especialidade fica para a visita. 196 testes. |
| 09/12/2026 | PV-059 | **Publicado sem validação** | `61121bb` (FichaVISA) | deploy `success` | Exemplo da pergunta da obra trocado por um genérico: o anterior repetia o caso de uma cliente. |
| 09/12/2026 | PV-060 | **Publicado sem validação** | `c7be61e`, `7222387` (FichaVISA) | deploys `success` | Cronograma da ILPI aceita Word; depois todo campo aceita foto, PDF e Word até 50 MB. 198 testes. |
| 09/12/2026 | PV-061 | **Publicado sem validação** | `b6ff94e`, `5fb8a8b` (FichaVISA) | deploys `success` | Pontos de atenção, Outro com texto, listas e aparelhos, Receita completa, baixar PDF e zip em todas as triagens. 203 testes. |
| 11/12/2026 | PV-061 | **Publicado sem validação** | `6a376c0` (FichaVISA) | deploy `success` | Endereço, sócios e CNAEs em diagnósticos começados antes dos campos; 2 respostas completadas pela Receita. 204 testes. |
| 11/12/2026 | PV-061 | **Publicado sem validação** | `fc02dde` (FichaVISA) | deploy `success` | Troca de versão por resposta; fim das versões repetidas; resposta em preenchimento levada à versão 98. 207 testes. |

**As linhas de 17/08 estão agrupadas por assunto, não em ordem cronológica estrita** — o dia teve várias
idas e vindas no mesmo tema. A última linha da tabela é sempre o estado mais recente.

**Aviso sobre a coluna "Produção" nas linhas acima de 17/08.** Ela não é confiável. Foi preenchida
assumindo que `[skip ci]` impedia deploy, o que é falso neste projeto (ver PV-020). Onde se lê
"Nenhuma ação remota" em um commit `[skip ci]`, houve provavelmente um deployment de produção. As
linhas a partir do PV-013 já usam o estado real medido na Vercel.
