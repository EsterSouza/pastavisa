import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findMany: vi.fn(), groupBy: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: { template: { findMany: mocks.findMany }, templateVersao: { groupBy: mocks.groupBy } },
}));

import { GET } from "@/app/api/templates/route";
import { filtrarTemplates } from "@/components/templates/TemplateList";
import type { Template } from "@/components/templates/constants";

describe("data da última atualização dos templates", () => {
  beforeEach(() => vi.resetAllMocks());

  it("usa o último DOCX enviado e ignora a edição de metadados", async () => {
    mocks.findMany.mockResolvedValue([
      { id: "a", nome: "A", criadoEm: new Date("2026-06-01T12:00:00Z") },
      { id: "b", nome: "B", criadoEm: new Date("2026-12-01T12:00:00Z") },
    ]);
    mocks.groupBy.mockResolvedValue([{ templateId: "a", _max: { criadaEm: new Date("2026-11-20T12:00:00Z") } }]);
    const lista = await (await GET()).json();
    expect(lista.map((t: Template) => t.atualizadoEm)).toEqual(["2026-11-20T12:00:00.000Z", "2026-12-01T12:00:00.000Z"]);
    expect(mocks.groupBy.mock.calls[0][0].where).toEqual({
      OR: [{ motivo: null }, { motivo: { not: "Antes da edição de metadados" } }],
    });
  });

  it("ordena por nome ou pelos atualizados por último", () => {
    const t = (nome: string, atualizadoEm: string) =>
      ({ id: nome, nome, tipo: "POP", padraoHeader: "A", processingType: "HEADER_ONLY", ativo: true, criadoEm: "2026-01-01T00:00:00Z", atualizadoEm }) as Template;
    const lista = [t("Banho", "2026-10-01T00:00:00Z"), t("Água", "2026-12-03T00:00:00Z"), t("Cozinha", "2026-11-01T00:00:00Z")];
    expect(filtrarTemplates(lista, "", "", "").map((x) => x.nome)).toEqual(["Água", "Banho", "Cozinha"]);
    expect(filtrarTemplates(lista, "", "", "", "atualizacao").map((x) => x.nome)).toEqual(["Água", "Cozinha", "Banho"]);
  });
});
