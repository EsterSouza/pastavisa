-- Formulário próprio da Pasta Personalizada (PV-036). Guarda dado pessoal,
-- fotos (por referência ao Storage) e o aceite dos termos. Só o servidor lê e
-- escreve, pela conexão do Prisma; o navegador nunca fala com esta tabela.
create table if not exists public."FormularioCliente" (
  "id" text primary key,
  "tokenHash" text not null unique,
  "estado" text not null default 'rascunho',
  "compraNome" text,
  "compraEmail" text,
  "compraVersao" text,
  "vendaOrigem" text,
  "vendaId" text unique,
  "pastaId" text,
  "resposta" text not null default '{}',
  "arquivos" text not null default '{}',
  "pendencias" text,
  "aceiteEm" timestamptz,
  "aceiteNome" text,
  "autorizaUso" text,
  "criadoEm" timestamptz not null default now(),
  "atualizadoEm" timestamptz not null default now(),
  "enviadoEm" timestamptz,
  "expiraEm" timestamptz not null
);

create index if not exists "FormularioCliente_estado_criadoEm_idx"
  on public."FormularioCliente" ("estado", "criadoEm");

alter table public."FormularioCliente" enable row level security;

revoke all privileges on table public."FormularioCliente"
from anon, authenticated, service_role;
