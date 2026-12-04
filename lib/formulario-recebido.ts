import { readStorageBuffer } from "@/lib/file-storage";
import type { ArquivoRecebido, LeituraRecebida } from "@/lib/integracao/resposta-formulario";
import { nomeDeArquivoSeguro, pdfDeRespostas, type BlocoDoPdf } from "@/lib/pdf-respostas";
import { prisma } from "@/lib/prisma";

/**
 * Respostas que o app Formulários mandou (tabela `RespostaFormulario`), prontas para o
 * planejamento como o forms.app: um PDF com as respostas e os arquivos baixados um a um
 * (PV-038, 04/12/2026). Os arquivos já estão no Storage do PastaVISA.
 */

export class RespostaRecebidaErro extends Error {}

type Obj = Record<string, unknown>;
type Pendencia = { texto?: unknown; bloqueia?: unknown; interno?: unknown };

function json<T>(texto: string | null | undefined, reserva: T): T {
  if (!texto) return reserva;
  try {
    return JSON.parse(texto) as T;
  } catch {
    return reserva;
  }
}

const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const txt = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** A assinatura só prova o aceite; não serve ao planejamento. */
const FORA_DO_PLANEJAMENTO = new Set(["rubrica"]);

const dataBr = (d: Date) => d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

function empresaDa(dados: Obj): string {
  const cad = obj(dados.cad);
  return txt(obj(cad.rf).fantasia) || txt(obj(cad.rf).razao) || txt(cad.nome);
}

export interface ArquivoDaRespostaRecebida {
  /** `<campo>.<posição>`, como a rota de download espera. */
  id: string;
  /** "logo" no campo da logo (o planejamento marca a logo pelo nome); nos outros, o título do campo. */
  tipo: string;
}

export function arquivosParaPlanejamento(arquivos: Record<string, ArquivoRecebido[]>, leitura: LeituraRecebida | null): ArquivoDaRespostaRecebida[] {
  return Object.entries(arquivos)
    .filter(([chave]) => !FORA_DO_PLANEJAMENTO.has(chave))
    .flatMap(([chave, lista]) =>
      lista.map((_, i) => ({ id: `${chave}.${i}`, tipo: chave === "logo" ? "logo" : leitura?.arquivos[chave] || chave }))
    );
}

/** Sem a leitura (resposta antiga), os dados crus viram "caminho: valor", para nada se perder. */
export function linhasCruas(valor: unknown, caminho = ""): Array<[string, string]> {
  if (valor === null || valor === undefined || valor === "" || valor === false) return [];
  if (Array.isArray(valor)) {
    if (valor.every((v) => typeof v !== "object" || v === null)) return caminho ? [[caminho, valor.filter((v) => v !== null && v !== "").join(", ")]] : [];
    return valor.flatMap((v, i) => linhasCruas(v, `${caminho} ${i + 1}`.trim()));
  }
  if (typeof valor === "object") return Object.entries(valor as Obj).flatMap(([k, v]) => linhasCruas(v, caminho ? `${caminho}.${k}` : k));
  return [[caminho || "valor", valor === true ? "sim" : String(valor)]];
}

/** Blocos do PDF: as seções legíveis, as pendências do envio e o aceite. */
export function blocosDaResposta(r: {
  dados: string;
  leitura: string | null;
  pendencias: string | null;
  aceiteEm: Date | null;
  aceiteNome: string | null;
}): BlocoDoPdf[] {
  const leitura = json<LeituraRecebida | null>(r.leitura, null);
  const blocos: BlocoDoPdf[] = leitura?.secoes.length
    ? leitura.secoes.map((s) => ({ titulo: s.titulo, linhas: s.linhas }))
    : [{ titulo: "Respostas", linhas: linhasCruas(json<Obj>(r.dados, {})) }];
  const pendencias = json<Pendencia[]>(r.pendencias, []).filter((p) => txt(p.texto));
  if (pendencias.length) {
    blocos.push({
      titulo: "Pendências no envio",
      linhas: pendencias.map((p) => [p.interno ? "Aviso para a equipe" : p.bloqueia ? "Faltava para enviar" : "Aviso à cliente", txt(p.texto)]),
    });
  }
  if (r.aceiteEm) blocos.push({ titulo: "Aceite", linhas: [["Aceito por", `${r.aceiteNome || "(sem nome)"} em ${dataBr(r.aceiteEm)}`]] });
  return blocos;
}

export interface ResumoDaRespostaRecebida {
  id: string;
  nome: string;
  empresa: string;
  enviadaEm: string;
  versao: string;
  arquivos: number;
  /** A resposta já virou pasta: trazer de novo ainda pode, mas a Ester vê o aviso. */
  pastaId: string | null;
}

/** As 50 mais recentes, da mais nova para a mais antiga. */
export async function listarRespostasRecebidas(): Promise<ResumoDaRespostaRecebida[]> {
  const linhas = await prisma.respostaFormulario.findMany({
    orderBy: { enviadaEm: "desc" },
    take: 50,
    select: { id: true, compraNome: true, compraVersao: true, dados: true, arquivos: true, leitura: true, enviadaEm: true, pastaId: true },
  });
  return linhas.map((l) => ({
    id: l.id,
    nome: l.compraNome || "Cliente",
    empresa: empresaDa(json<Obj>(l.dados, {})),
    enviadaEm: l.enviadaEm.toISOString(),
    versao: l.compraVersao || "",
    arquivos: arquivosParaPlanejamento(json(l.arquivos, {}), json(l.leitura, null)).length,
    pastaId: l.pastaId,
  }));
}

export async function respostaRecebidaCompleta(id: string) {
  const r = await prisma.respostaFormulario.findUnique({ where: { id } });
  if (!r) throw new RespostaRecebidaErro("Essa resposta não existe mais.");
  const nome = r.compraNome || "Cliente";
  const empresa = empresaDa(json<Obj>(r.dados, {}));
  const quando = dataBr(r.enviadaEm);
  const pdf = await pdfDeRespostas(
    "Formulário da Pasta Sanitária Personalizada",
    [nome, empresa, `enviado em ${quando}`, r.compraVersao].filter(Boolean).join(" · "),
    blocosDaResposta(r)
  );
  return {
    nome,
    nomePdf: nomeDeArquivoSeguro(`Formulário - ${empresa || nome} - ${quando}.pdf`),
    pdf,
    arquivos: arquivosParaPlanejamento(json(r.arquivos, {}), json(r.leitura, null)),
  };
}

/** Um arquivo da resposta, pelo id `<campo>.<posição>`. Só o que a integração aceitou (ref do formulário). */
export async function arquivoDaRespostaRecebida(id: string, arquivoId: string): Promise<{ nome: string; tipo: string; conteudo: Buffer }> {
  const m = /^([a-z][a-z0-9]{0,30})\.(\d{1,3})$/i.exec(arquivoId);
  if (!m || FORA_DO_PLANEJAMENTO.has(m[1])) throw new RespostaRecebidaErro("Arquivo inválido.");
  const r = await prisma.respostaFormulario.findUnique({ where: { id }, select: { arquivos: true } });
  const arquivo = json<Record<string, ArquivoRecebido[]>>(r?.arquivos, {})[m[1]]?.[Number(m[2])];
  if (!arquivo) throw new RespostaRecebidaErro("Esse arquivo não está na resposta.");
  try {
    return { nome: arquivo.nome, tipo: arquivo.tipo || "application/octet-stream", conteudo: await readStorageBuffer(arquivo.ref) };
  } catch {
    throw new RespostaRecebidaErro(`Não deu para baixar ${arquivo.nome} do Storage.`);
  }
}

/** Liga a resposta à pasta criada no planejamento; a partir daí o Formulários não muda mais a resposta. */
export async function ligarRespostaAPasta(respostaId: string | undefined, pastaId: string): Promise<boolean> {
  if (!respostaId) return false;
  const { count } = await prisma.respostaFormulario.updateMany({ where: { id: respostaId, pastaId: null }, data: { pastaId } });
  return count > 0;
}
