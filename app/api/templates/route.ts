import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { detectProcessingType } from "@/lib/classifier";
import { countAiAdaptBlocks } from "@/lib/ai-adapt-blocks";
import { safeStorageFileName, saveStorageBuffer } from "@/lib/file-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Lista os templates com `atualizadoEm`: o dia em que entrou o template novo ou o
 * último DOCX (importação em lote ou restauração). Cada troca guarda uma versão
 * antes de mudar; a edição de metadados (nome, tipo, ativar) não conta.
 */
export async function GET() {
  try {
    const [templates, versoes] = await Promise.all([
      prisma.template.findMany({ orderBy: { criadoEm: "desc" } }),
      prisma.templateVersao.groupBy({
        by: ["templateId"],
        where: { OR: [{ motivo: null }, { motivo: { not: "Antes da edição de metadados" } }] },
        _max: { criadaEm: true },
      }),
    ]);
    const ultima = new Map(versoes.map((v) => [v.templateId, v._max.criadaEm]));
    return NextResponse.json(
      templates.map((t) => {
        const versao = ultima.get(t.id);
        return { ...t, atualizadoEm: versao && versao > t.criadoEm ? versao : t.criadoEm };
      })
    );
  } catch (error) {
    console.error("Erro ao carregar templates:", error);
    return NextResponse.json({ error: "Erro ao carregar templates" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("arquivo") as File | null;
    const nome = formData.get("nome") as string;
    const tipo = formData.get("tipo") as string;
    const padraoHeader = formData.get("padraoHeader") as string;
    const processingType = (formData.get("processingType") as string) || detectProcessingType(nome || "");

    if (!file || !nome || !tipo || !padraoHeader) {
      return NextResponse.json({ error: "Campos obrigatórios ausentes" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = safeStorageFileName(`${Date.now()}_${file.name}`);
    const filePath = await saveStorageBuffer(
      "templates",
      fileName,
      buffer,
      file.type || "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

    // A template with zero [AI_ADAPT_START] blocks never calls the AI model
    // regardless of its label (see lib/generator.ts) — force it to HEADER_ONLY
    // so the cost/effort badge shown to the user matches reality. Never
    // auto-upgrade/downgrade among the other levels: that depends on content
    // judgement the name-based guess or the user's manual pick already covers.
    const blockCount = countAiAdaptBlocks(buffer);
    const finalProcessingType = blockCount === 0 ? "HEADER_ONLY" : processingType;

    const template = await prisma.template.create({
      data: { nome, tipo, padraoHeader, processingType: finalProcessingType, arquivoPath: filePath },
    });

    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    console.error("Erro ao criar template:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erro ao criar template" },
      { status: 500 }
    );
  }
}
