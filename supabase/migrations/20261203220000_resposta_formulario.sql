-- Respostas enviadas pelo app Formulários, por integração (03/12/2026, decisão da Ester:
-- o formulário é app próprio e manda a resposta da pasta personalizada para o PastaVISA).
-- RLS ligada sem política: só o servidor (Prisma, conexão direta) lê e grava.
create table if not exists public."RespostaFormulario" (
  "id" text primary key,
  "origemId" text not null unique,
  "formulario" text not null,
  "compraNome" text,
  "compraEmail" text,
  "compraVersao" text,
  "vendaId" text,
  "dados" text not null,
  "arquivos" text not null default '{}',
  "pendencias" text,
  "aceiteEm" timestamptz,
  "aceiteNome" text,
  "enviadaEm" timestamptz not null,
  "recebidaEm" timestamptz not null default now(),
  "atualizadaEm" timestamptz not null,
  "pastaId" text
);
create index if not exists "RespostaFormulario_formulario_enviadaEm_idx" on public."RespostaFormulario" ("formulario", "enviadaEm");
alter table public."RespostaFormulario" enable row level security;
revoke all privileges on table public."RespostaFormulario"
from anon, authenticated, service_role;
