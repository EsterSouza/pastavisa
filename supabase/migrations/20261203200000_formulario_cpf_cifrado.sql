-- CPF da compra cifrado (AES-256-GCM) para a etiqueta de envio (03/12/2026, decisão da Ester).
-- Só a rota interna de administradora decifra; a chave fica no servidor, nunca no banco.
alter table public."FormularioCliente"
  add column if not exists "compraCpfCifrado" text;
