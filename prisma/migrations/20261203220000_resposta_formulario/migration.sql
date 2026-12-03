-- Respostas enviadas pelo app Formulários, por integração (03/12/2026).
CREATE TABLE "RespostaFormulario" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "origemId" TEXT NOT NULL,
    "formulario" TEXT NOT NULL,
    "compraNome" TEXT,
    "compraEmail" TEXT,
    "compraVersao" TEXT,
    "vendaId" TEXT,
    "dados" TEXT NOT NULL,
    "arquivos" TEXT NOT NULL DEFAULT '{}',
    "pendencias" TEXT,
    "aceiteEm" DATETIME,
    "aceiteNome" TEXT,
    "enviadaEm" DATETIME NOT NULL,
    "recebidaEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadaEm" DATETIME NOT NULL,
    "pastaId" TEXT
);
CREATE UNIQUE INDEX "RespostaFormulario_origemId_key" ON "RespostaFormulario"("origemId");
CREATE INDEX "RespostaFormulario_formulario_enviadaEm_idx" ON "RespostaFormulario"("formulario", "enviadaEm");
