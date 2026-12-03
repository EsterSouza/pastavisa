# Formulário próprio da Pasta Personalizada e SGQ: passagem do Cowork para o Code

**Data:** 30/11/2026
**Origem:** conversa de Ester com Claude no Cowork (projeto "Pastas personalizadas"), de 29 a 30/11/2026.
**Destino:** sessões do Claude Code neste repositório (`C:\Saas\PASTAVISA`).

Este documento reúne o que foi decidido na conversa para que o trabalho continue em código sem
reabrir a discussão. Leia junto com `docs/HANDOFF.md`, cujas regras globais continuam valendo
(um card por task, staging só dos arquivos do card, nada relevante só na conversa).

Nada aqui foi commitado. Os arquivos foram gravados na pasta e ficam para a primeira sessão do
Code decidir, com Ester, o commit e o card correspondente.

**Commit de 03/12/2026:** antes de entrar no git, os nomes das clientes foram trocados por códigos
(Cliente A a K), porque o repositório era público. A correspondência fica só no disco da Ester, em
`docs/formulario-proprio/correspondencia-clientes.local.md`, listado em `.git/info/exclude`.

---

## 1. Arquivos desta pasta

| Arquivo | O que é |
|---|---|
| `HANDOFF-FORMULARIO-E-SGQ.md` | Este documento. |
| `prototipo-formulario-v2.html` | Protótipo navegável do formulário próprio (versão 2), HTML único. Contém as listas de opções, as regras de condicional, os bloqueios de envio e o **texto integral dos dois termos** do forms.app atual. É a especificação de comportamento. |
| `sgq-pasta-personalizada.html` | Página do sistema da qualidade (diagnóstico de 10 pastas, rota de 9 estações, KPIs, riscos, roteiro em 4 fases, cláusulas ISO). |
| `teste-prototipo.py` | Teste Playwright usado no protótipo (fluxo completo com dados de teste, erros de JS, rolagem horizontal a 390 px). |

As duas páginas também estão publicadas como artifacts privados da Ester:

- Protótipo: slug `6e120d0a-256c-4e76-b9f8-a6e18e55b554`
- SGQ: slug `f405c30f-954a-4627-b600-f648a923a713` (https://claude.ai/artifact/X8iD75sbD6ecoA3dgUBZ9c)

O protótipo grava respostas no banco do artifact (coleção `respostas`) ou no `localStorage`
(`pasta-form-v2`). Isso é só para teste: no PastaVISA a gravação vai para o Supabase.

---

## 2. Contexto

Ester decidiu montar um sistema de gestão da qualidade com base na ISO 9001 para o serviço Pasta
Sanitária Personalizada. A norma é usada como base de gestão agora, com certificação depois. O
escopo é só a Pasta Personalizada. Ester produz as pastas sozinha, com Claude.

O primeiro entregável foi o diagnóstico e o mapa do processo (página SGQ). A conclusão principal
levou à segunda frente: sair do forms.app e ter um formulário próprio dentro do PastaVISA.

### 2.1 Diagnóstico das 10 pastas analisadas

Pastas: Cliente A, Cliente B, Cliente C, Cliente D, Cliente E, Cliente F, Cliente G, Cliente K,
Cliente I, Cliente H.

- 17 tipos de falha, 11 deles repetidos em mais de uma pasta.
- Quem achou: Ester 14, a cliente 5, ninguém (escaparam) 6.
- Escaparam: cabeçalho e rodapé ausentes (Cliente C), TCLE com 4 colunas no formato antigo (Cliente E e
  Cliente C), fonte das caixas (Cliente C, Cliente K, Cliente A).
- Prazo cumprido em todas as pastas com PDF: 8 a 15 dias úteis do formulário à entrega.
  Planejamento entre 0 e 1 dia útil (Cliente F 6, esperando a cliente).
- A triagem é a etapa que atinge mais pastas. A causa é a resposta vaga da cliente ("cílios",
  "laser de luz pulsada", "vapor de ozônio", "injetáveis", "peeling"), que obriga Ester a decidir
  no lugar dela.

### 2.2 Reclamações conhecidas do formulário atual

- Longo e complexo; a cliente demora a preencher e isso atrasa a entrega.
- A cliente pergunta "quando vai chegar" sem ter preenchido.
- Algumas perdem o rascunho.
- Terceirizados ficam em branco com frequência.
- No forms.app não dá para fazer condicional por tipo de estabelecimento.

---

## 3. Decisões de Ester sobre o formulário próprio

Cumulativas. As de 30/11 à tarde (seção 3.9) ainda **não** estão no protótipo v2 e devem entrar
direto no código.

### 3.1 Geral
- Formulário próprio, construído do zero dentro do PastaVISA. Sai o forms.app; o Typeform também
  não será usado.
- Somente online. A função de funcionar sem internet foi descartada.
- Rascunho salvo automaticamente para continuar depois (inclusive em outro aparelho, via link).
- Condicionais por tipo de estabelecimento, só onde fazem sentido.
- Usabilidade é prioridade: o v1 foi reprovado por legibilidade. O v2 usa coluna única de 640 px,
  fundo `#F3F7FD` com cartões brancos, corpo 17 px, etapas nomeadas no topo e botão fixo embaixo.

### 3.2 Cadastro
- CNPJ, razão social e nome fantasia continuam obrigatórios.
- Consulta do CNPJ na Receita via BrasilAPI (`https://brasilapi.com.br/api/cnpj/v1/{cnpj}`,
  gratuita, sem chave). Alternativas: ReceitaWS, CNPJ.ws, CNPJá. A cliente confere e corrige.
- Opção "Ainda não tenho CNPJ" abre os campos manuais.
- Inscrição municipal sai do formulário.
- Atividade: as cinco opções do forms.app (ILPI; Clínica/Centro de Estética; Salão/Estúdio de
  embelezamento; Consultório de saúde; Clínica de saúde em geral, exceto odontologia) mais
  "Outra", com campo para escrever.
- Funcionamento: pergunta se já funciona ou está em obra.

### 3.3 Quem atende
- Primeira pergunta: trabalha sozinha, tem equipe ou é administradora (não é a profissional).
- Sozinha: o nome e o conselho dela vão automaticamente para todos os serviços e o campo "quem
  faz" não aparece.
- Equipe ou administradora: cadastra as pessoas uma vez e marca quem faz cada serviço.

### 3.4 Aparelhos
- Fonte dos equipamentos: a **consulta Anvisa que já existe no InspecVISA**, atualizada
  periodicamente. Não usar base de terceiros. Busca por número de registro ou notificação, nome
  ou marca; a cliente seleciona e corrige.
- Se não achar, ela escreve ("Não achei, vou escrever").
- Foto da etiqueta como alternativa (leitura da etiqueta fica para a fase 4).
- Posse: próprio, alugado ou emprestado. Alugado ou emprestado exige nome e CNPJ da empresa.
- Para conferência manual de registro, a referência de Ester é o SmERP
  (`smerp.com.br/registro/NÚMERO`).

### 3.5 Serviços
- Para qualquer serviço: região, via e produto (decisão revista em 30/11, ver 3.9).
- Catálogo de sugestões (datalist), com os itens de saúde escondidos quando a atividade é
  embelezamento. A cliente pode escrever um serviço fora do catálogo.
- Alerta quando a via for ozônio fora da NT Anvisa 41/2026.
- Campo para serviços que pretende oferecer no futuro.

### 3.6 Estrutura
- Caixas de múltipla escolha para ambientes, número de salas e **campo livre** para ela descrever
  do jeito dela. As duas formas convivem.
- DML: existe? onde? Resíduos, esterilização e refrigerador (estes dois só para saúde).
- Coleta de resíduos: nome e CNPJ da empresa.
- Funcionários e terceirizados: no mínimo nome e CNPJ (a razão social pode vir da consulta).

### 3.7 Fotos
- Fotos do espaço são obrigatórias, porque são a base do memorial descritivo.
- Se estiver em obra, no lugar das fotos é obrigatório o projeto arquitetônico ou 3D.
- DML e abrigo de resíduos: pergunta se existe, como é e se é próprio; foto quando existe.
- Logo obrigatória.

### 3.8 Termos
- Os dois termos do forms.app atual, com texto integral (estão no protótipo, constantes `TERMS` e
  `AUTH`): "Termos de contratação, personalização, cancelamento e reembolso" (9 itens) e
  "Autorização opcional de uso institucional e prova social" (Autorizo / Não autorizo).
- Item 9 do termo atual cita a **Hotmart**; o correto é **Cakto**. No protótipo já está corrigido,
  com "realizadas" e "à" também ajustados. O forms.app no ar ainda está com o erro.
- Aceite obrigatório, rubrica desenhada (dedo ou mouse) e nome de quem assina.
- Consultoria 360: Sim / Não, mas quero me blindar / Não, quero perder a oferta.

### 3.9 Ajustes de 30/11 à tarde (ainda não aplicados no protótipo)

1. **Vínculo de quem atende**: cada pessoa da equipe é **Funcionária (CLT)** ou **Parceira (PJ)**.
   Parceira PJ pede nome e CNPJ; funcionária pede nome, profissão e conselho quando houver.
2. **Fachada deixa de ser obrigatória.** Continuam obrigatórias salas e banheiro, e DML e abrigo
   quando existem. Em obra, continua obrigatório o projeto.
3. **Região**: só as caixas Facial, Corporal, Capilar e Íntima. O campo "quais regiões" fica
   **facultativo**, porque as clientes nunca detalham além disso.
4. **Via**: facultativa, porque nem todo procedimento tem via. Opções: Não se aplica, Tópica, Oral,
   Intradérmica, Subcutânea, Intramuscular, Intravenosa, Intraóssea, Vaginal, Anal ou retal,
   Outra (com campo). Pode marcar mais de uma.
5. Produto continua em campo livre.

---

## 4. Regras de envio (como no protótipo)

- O envio fica **travado** sem: fotos obrigatórias (ou o projeto, se em obra), logo, aceite do
  termo de contratação e rubrica.
- O resto pode ir como pendência, listada na tela de envio para a cliente e para Ester.
- Ao enviar, gravar a resposta completa (JSON), as fotos e a rubrica.

## 5. Encaixe no PastaVISA (pontos de partida, a confirmar no código)

- Hoje as respostas vêm do forms.app por `lib/formsapp.ts` (`FORMULARIO_PASTA`) e pelas rotas
  `app/api/formsapp/respostas/**`. O formulário próprio substitui essa fonte; a criação de pasta
  (`lib/pasta-criar.ts`) passa a ler da tabela nova.
- O modelo `Pasta` (Prisma) guarda os dados da cliente em campos de texto
  (`clienteNomeFantasia`, `clienteRazaoSocial`, `clienteCnpj`, `clienteEndereco`, `clienteCidade`,
  `clienteEstado`, `clienteTelefone`, `clienteEmail`, `clienteHorario`, `clienteRtNome`,
  `clienteRtProfissao`, `clienteRtConselho`, `clienteResponsaveisTecnicos`, `clienteEstrutura`,
  `clienteServicos`, `clienteFuncionarios`, `clienteEquipamentos`, `clienteTerceirizados`,
  `clienteColetaRazao`, `clienteColetaCnpj`, `clienteInfoAdicionais`, `clienteLogoPath`).
  Sugestão: guardar a resposta estruturada numa tabela própria e gerar esses campos a partir dela,
  para não quebrar o gerador.
- Fotos, logo e rubrica no Supabase Storage, respeitando a retenção já existente (cron de 30 dias
  para pastas concluídas, PV-026).
- O formulário é público para a cliente (link por compra). Ver as regras 7 a 9 do
  `docs/HANDOFF.md` sobre o que a interface pública pode dizer e guardar; o formulário precisa
  guardar dados, então isso pede decisão explícita no card.
- Checagens que o PastaVISA deve fazer na resposta (lista CHK da página SGQ): serviço sem
  aparelho correspondente e o inverso, aparelho alugado sem CNPJ, termo genérico ("injetáveis",
  "peeling", "laser") sem técnica, terceirizado sem CNPJ, falta de foto.

## 6. Identidade visual

Manual de Marca TreinaVISA **3.0** (o repositório tem o PDF da 2.0 e `docs/DESIGN.md`; conferir
divergências). Sora nos títulos, Source Sans 3 no corpo. Navy `#07182E` / `#0B1F3A`, azul
TreinaVISA `#244A9B`, azul vivo `#3563E9`, azul claro `#6F95F6`, azul muito claro `#EAF3FC`, rosa
`#E2408C` (texto em rosa escuro `#B8226A`). Azul, rosa e branco juntos são permitidos. Sem ícones
decorativos e sem glassmorphism. Ester gosta do rosa, mas a marca é azul.

## 7. Roteiro do SGQ (resumo da página)

- **Fase 1** (feito): correção da pasta da Cliente C em 29/11 (cabeçalho e rodapé, TCLEs de 6
  colunas, caixas). A pasta da Cliente E está fechada e fica como está.
- **Fase 2**: formulário próprio, primeira etapa (este documento).
- **Fase 3**: documentos do SGQ (política e escopo, checklists de liberação, registro de não
  conformidade) e indicadores.
- **Fase 4**: leitura da etiqueta do aparelho por foto e página de acompanhamento para a cliente.

## 8. Pendências abertas

- Ester: conferir se a Cliente C mandou logo (nenhum dos 93 documentos dela tem logo) e gerar de novo
  no Word os PDFs dos 30 documentos corrigidos.
- Ester: corrigir o item 9 do termo no forms.app enquanto ele estiver no ar.
- Perguntar ao Michel em que ponto está a automação dos formulários.
- Decidir se a via aparece para todo serviço ou só para alguns (hoje: para todos, facultativa).
- Definir onde mora a consulta Anvisa do InspecVISA e como o PastaVISA a chama (API, tabela
  compartilhada ou cópia periódica).

## 9. Regras de escrita para qualquer texto voltado à cliente

- Nunca usar travessão nem meia-risca.
- Sem estrutura "não é X, é Y", sem tom de coach, sem frase de efeito.
- TreinaVISA no masculino ("o TreinaVISA").
- Embelezamento: cliente, estúdio, salão, espaço; nunca paciente, clínica ou responsável técnica.
- Contato comercial: consultorasanitaria.com.br, @consultora.sanitaria,
  suporte@consultorasanitaria.com.br, WhatsApp (21) 99339-7315. Vendas pela Cakto.

---

## 10. Achados de 02 e 03/12/2026 (pasta da Cliente G)

Registrados também na página do SGQ (versão de 03/12). Cada um vira checagem ou regra no PastaVISA.

| Achado | Quem percebeu | O que o PastaVISA precisa fazer |
|---|---|---|
| Termo próprio da cliente (TCLE de ninfomodelação) reescrito no padrão da pasta: ganhou cuidados sem fonte e perdeu o laser e o LED do acompanhamento. Refeito com o texto dela. | A cliente | No formulário, campo para a cliente anexar os termos que já usa. Na produção, quando houver termo próprio, partir do texto dela e listar as mudanças técnicas para Ester aprovar. |
| Equipamento usado fora das indicações do manual registrado: o manual V1.3 do Adorned (Probio, notificação 81405469002) não traz região íntima; o aplicador íntimo do Ultramed MPT (Medical San, registro 81243819008) é só para pele. | Ester | No planejamento, para cada par procedimento e equipamento, registrar a indicação de uso do manual registrado e sinalizar quando o procedimento não estiver nela. |
| Arquivo sobrescrito: o DOCX "MODELO DE PROTOCOLO INSTITUCIONAL" ficou idêntico ao protocolo curto, e o PDF gerado dele ia para a impressão com o nome do modelo. | Revisão (Claude) | Varredura: alertar dois arquivos com o mesmo conteúdo (hash) e nomes diferentes. |
| PDFs com nome antigo (microagulhamento) ao lado dos renomeados, na pasta de impressão e no Drive da cliente. | Revisão (Claude) | Na liberação, comparar a lista do Guia de Utilização com os arquivos da pasta de entrega e apontar o que sobra ou falta. |
| A correção feita depois da entrega precisou ser levada à mão para o Drive da cliente, em DOCX e PDF. | Revisão (Claude) | Registro de alteração pós-entrega com as duas cópias (pasta de trabalho e Drive da cliente) marcadas como atualizadas. |
