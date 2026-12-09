# Login e arquivos por env (dois mundos)

O PastaVISA vai sair do Supabase na nuvem (banco, login e arquivos) e **continua na Vercel**. Até o
corte, o mesmo build roda nos dois mundos. Quem escolhe é a env de cada ambiente:

| Env | Valores | Sem a env |
|---|---|---|
| `AUTH_PROVIDER` | `supabase` \| `keycloak` | `supabase` (Supabase Auth, como sempre) |
| `FILE_STORAGE_DRIVER` | `supabase` \| `s3` \| `local` | como sempre: `supabase` na Vercel com as envs do Supabase; `local` fora dela |

As duas são independentes e só trocam com o valor explícito: ter as envs `OIDC_*` ou `S3_*`
preenchidas não muda nada sozinho. Valor desconhecido em `AUTH_PROVIDER` conta como `supabase`.

`/api/health` mostra `authProvider` e `storageDriver` do ambiente e confere as envs do mundo ativo.

## Mundo Supabase (produção hoje)

Nada mudou: `NEXT_PUBLIC_SUPABASE_URL`/`SUPABASE_URL`, a chave pública
(`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` ou `SUPABASE_ANON_KEY`),
`SUPABASE_SERVICE_ROLE_KEY` (só servidor) e `SUPABASE_STORAGE_BUCKET` (padrão `pasta-visa`).

## Mundo da infra (homologação; produção depois do corte)

### Login: `AUTH_PROVIDER=keycloak`

| Env | O que é |
|---|---|
| `OIDC_ISSUER` | `https://login.treinavisa.com.br/realms/treinavisa` |
| `OIDC_CLIENT_ID` | `pastavisa` (client confidencial, PKCE S256) |
| `OIDC_CLIENT_SECRET` | segredo do client. Só servidor |
| `APP_URL` | endereço público **deste** ambiente, sem barra no fim. O callback é `APP_URL/api/auth/callback` e tem de estar nos redirect URIs do client; a volta do logout é `APP_URL/login` |
| `SESSION_SECRET` | assina o cookie de sessão do app. Mínimo de 32 caracteres. Só servidor |

- O papel vem dos **client roles** do client `pastavisa` no access token (`resource_access.pastavisa.roles`):
  `admin` ou `operador`; com os dois, vale `admin`. Papel de realm ou de outro client não conta.
  Conta sem papel não entra (volta ao login com aviso).
- O id do usuário é o `sub` do Keycloak. Os usuários são importados com o mesmo id que tinham no
  Supabase, então o id não muda de um mundo para o outro.
- A sessão é um cookie `pv_session` (JWT HS256 do próprio app, 8 h). Não há renovação: passadas
  8 h, ou depois de mudar o papel no Keycloak, a pessoa entra de novo.
- `/api/auth/login` (GET) começa o login; `/api/auth/callback` termina; `/api/auth/logout` sai do
  app e do Keycloak. A tela `/login` mostra o botão "Entrar com a conta Treinavisa" no lugar do
  formulário de senha.

### Arquivos: `FILE_STORAGE_DRIVER=s3`

| Env | O que é |
|---|---|
| `S3_ENDPOINT` | `https://storage.treinavisa.com.br` (Garage, path-style) |
| `S3_REGION` | padrão `garage` |
| `S3_BUCKET` | padrão `pastavisa` |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | chave do bucket. Só servidor, nunca com `NEXT_PUBLIC_` |

- **Referências no banco.** O Supabase grava `supabase://pasta-visa/<chave>`; o S3 grava
  `s3://pastavisa/<chave>`. As chaves de objeto são as mesmas. O app **lê as duas formas** e grava
  na forma do driver ativo. Com um driver remoto ativo, o arquivo é sempre buscado nele, pela
  chave: uma referência `supabase://` que tenha sobrado no banco da homologação é lida no bucket do
  S3 (e o contrário também vale).
- **Upload direto do navegador continua.** A rota de assinatura devolve, no Supabase, o token do
  upload assinado (como antes) e, no S3, uma URL pré-assinada de `PUT`, válida por 2 h. O arquivo
  não passa pelo app, por causa do limite de corpo da Vercel. O navegador usa
  `enviarDireto` (`lib/arquivos/upload-direto.ts`) nas quatro telas: nova pasta, correção em lote,
  planejamento e formulário da cliente.
- **CORS é do bucket (infra):** precisa aceitar `PUT` com o cabeçalho `Content-Type` vindo dos
  domínios da Vercel. Sem isso o upload direto falha no navegador.
- A URL pré-assinada do S3 não impõe tamanho máximo. No formulário da cliente a rota continua
  conferindo o tamanho **declarado** antes de assinar, mas quem tem a URL pode mandar mais.

## Onde fica no código

- Login: `lib/auth/provider.ts` (escolha), `lib/auth/authorization.ts` (`getSessionUser`,
  `requireRole`, `requireAdmin`), `lib/auth/middleware-session.ts` (sessão no middleware),
  `lib/auth/oidc.ts` e `lib/auth/session.ts` (Keycloak), `lib/supabase/*` (Supabase).
- Arquivos: `lib/file-storage.ts` (interface: gravar, ler, conferir, assinar upload, assinar
  download, apagar), `lib/arquivos/refs.ts` (escolha do driver e referências),
  `lib/arquivos/supabase-driver.ts` e `lib/arquivos/s3-driver.ts`.

## Fora deste contrato

- E-mail (`SMTP_*`, `IMAP_*`): com as envs vazias a tela de e-mails avisa que o envio não está
  configurado e não manda nada; o resto do app segue normal.
- Os scripts de operação (`sync:templates`, `migrate:*`, `audit-storage-orphans`) continuam só para
  o Supabase.
