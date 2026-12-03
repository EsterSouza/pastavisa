-- CPF da compra cifrado (AES-256-GCM) para a etiqueta de envio; só a rota de administradora decifra.
ALTER TABLE "FormularioCliente" ADD COLUMN "compraCpfCifrado" TEXT;
