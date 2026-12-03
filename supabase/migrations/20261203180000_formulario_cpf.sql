-- PV-037, 03/12/2026: CPF de quem comprou, com cuidado de LGPD. O CPF nunca é gravado:
-- só o HMAC-SHA256 com chave do servidor (para conferir o que a cliente digita) e a
-- máscara "***.456.789-**" (para ela conferir). Depois de enviado, corrigir pede o CPF;
-- 5 erros travam por 24 h. A tabela continua sem privilégio para anon e authenticated.
alter table public."FormularioCliente"
  add column if not exists "compraCpfHash" text,
  add column if not exists "compraCpfMascara" text,
  add column if not exists "liberarErros" integer not null default 0,
  add column if not exists "liberarBloqueadoAte" timestamptz;
