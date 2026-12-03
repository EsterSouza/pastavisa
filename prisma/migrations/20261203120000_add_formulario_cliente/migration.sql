-- CreateTable
CREATE TABLE "FormularioCliente" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tokenHash" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'rascunho',
    "compraNome" TEXT,
    "compraEmail" TEXT,
    "compraVersao" TEXT,
    "vendaOrigem" TEXT,
    "vendaId" TEXT,
    "pastaId" TEXT,
    "resposta" TEXT NOT NULL DEFAULT '{}',
    "arquivos" TEXT NOT NULL DEFAULT '{}',
    "pendencias" TEXT,
    "aceiteEm" DATETIME,
    "aceiteNome" TEXT,
    "autorizaUso" TEXT,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL,
    "enviadoEm" DATETIME,
    "expiraEm" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "FormularioCliente_tokenHash_key" ON "FormularioCliente"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "FormularioCliente_vendaId_key" ON "FormularioCliente"("vendaId");

-- CreateIndex
CREATE INDEX "FormularioCliente_estado_criadoEm_idx" ON "FormularioCliente"("estado", "criadoEm");
