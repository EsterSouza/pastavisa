-- CPF da compra só como HMAC e máscara, e trava de tentativas para corrigir depois de enviar.
ALTER TABLE "FormularioCliente" ADD COLUMN "compraCpfHash" TEXT;
ALTER TABLE "FormularioCliente" ADD COLUMN "compraCpfMascara" TEXT;
ALTER TABLE "FormularioCliente" ADD COLUMN "liberarErros" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "FormularioCliente" ADD COLUMN "liberarBloqueadoAte" DATETIME;
