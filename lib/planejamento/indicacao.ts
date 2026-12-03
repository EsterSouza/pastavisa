import type { EquipamentoPlanejado, IndicacaoUso, LinhaMatriz } from "./tipos";

// PV-041: confere cada par procedimento × equipamento da matriz contra a indicação
// de uso do manual registrado. Achado de 02/12/2026: a pasta descrevia em uso íntimo
// dois aparelhos cujo manual não traz a região íntima. O resultado vai só para a
// tela; nada daqui entra no DOCX.
//
// Os dois manuais do achado (Adorned V1.3 e Ultramed MPT) indicam por condição
// (estrias, flacidez, gordura localizada) e não por região. Por isso a região íntima
// e o uso em mucosa precisam estar escritos no manual; face, olhos, pescoço, corpo e
// couro cabeludo só são cobrados quando o manual delimita regiões ou exclui a região.

type Alvo = "intima" | "olhos" | "face" | "pescoco" | "corpo" | "couro" | "intracavitaria";

const ROTULO_ALVO: Record<Alvo, string> = {
  intima: "região íntima",
  olhos: "região dos olhos",
  face: "face",
  pescoco: "pescoço e colo",
  corpo: "corpo",
  couro: "couro cabeludo",
  intracavitaria: "uso intracavitário ou em mucosa",
};

interface Termo {
  alvo: Alvo;
  re: RegExp;
  /** Termo que nomeia a região inteira: excluído no manual, exclui o alvo todo. */
  geral?: boolean;
}

// Texto já sem acento e em minúsculas. A ordem importa: "pequenos lábios" sai do
// texto antes de "lábios" (face) ser procurado.
const TERMOS: Termo[] = [
  { alvo: "intracavitaria", re: /\b(intra-?vagina\w*|endo-?vagina\w*|trans-?vagina\w*|canal vaginal|intra-?cavit\w*|intra-?anal|intra-?rreta\w*|mucosas?)\b/g, geral: true },
  { alvo: "intima", re: /\b(intim[ao]s?|regiao genital|genita(l|is)|vulva\w*|vagina(l|is)?|perine\w*|perianal|anal|pequenos labios|grandes labios|clitor\w*|monte de venus|ninfo\w*)\b/g },
  { alvo: "couro", re: /\b(couro cabeludo|capilar(es)?|cabelos?)\b/g, geral: true },
  { alvo: "pescoco", re: /\b(pescoco|colo(?! (do )?uter)|papada)\b/g, geral: true },
  { alvo: "olhos", re: /\b(regiao ocular|oculare?s?|olhos?|palpebra\w*|periorbita\w*|periocular(es)?|olheiras?)\b/g, geral: true },
  { alvo: "face", re: /\b(face|facia(l|is)|rosto|perioral|labios?|testa|mento)\b/g },
  { alvo: "corpo", re: /\b(corpo|corpora(l|is)|abdom\w*|barriga|glute\w*|coxas?|culotes?|flancos?|bracos?|costas|dorso|pernas?|quadris?|mamas?|seios?)\b/g },
];

/** Gerais além dos marcados acima: estes termos nomeiam a região toda. */
const GERAL = /^(intim[ao]s?|regiao genital|genita(l|is)|face|facia(l|is)|rosto|corpo|corpora(l|is))$/;

/** Só contam como indicadas se o manual as escrever com todas as letras. */
const SENSIVEIS = new Set<Alvo>(["intima", "intracavitaria"]);
/** A região de dentro fica coberta quando o manual indica a de fora. */
const DENTRO_DE: Partial<Record<Alvo, Alvo>> = { olhos: "face" };

/** Palavras que viram a frase ao contrário a partir de onde aparecem. */
const NEGACAO = /\b(nao|nunca|exceto|salvo|evit\w*|proibid\w*|vedad\w*|contra-?indica\w*)\b/;
/** Título de bloco de contraindicações, advertências ou precauções (vale até a linha em branco). */
const TITULO_NEGATIVO = /^[\W\d]*(contra-?indica\w*|advertencias?|precau\w*|restri\w*)\b[^.]{0,40}:?\s*$/;
const TITULO_POSITIVO = /^[\W\d]*(indica\w*|aplica\w*|finalidade|uso pretendido|destina\w*)\b[^.]{0,40}:?\s*$/;
/** "Partes do corpo que não deve ser utilizado" (Ultramed MPT) não fala do corpo como região. */
const GENERICO = /\b(partes|regioes|areas) do corpo\b/g;

/**
 * Nome de acessório não é indicação: no achado de 02/12/2026 o "aplicador íntimo" do
 * Ultramed MPT é indicado só para a pele. O adjetivo depois do acessório sai da leitura.
 */
const NOME_DE_ACESSORIO =
  /\b(aplicador(es)?|ponteiras?|manoplas?|cabecotes?|transdutor(es)?|eletrodos?|acessorios?|canetas?|sondas?) (intim[ao]s?|facia(l|is)|corpora(l|is)|capilar(es)?|vagina(l|is)|genita(l|is))\b/g;

/** Acentos que sobram do NFD (U+0300 a U+036F), montados sem escape para não virar caractere invisível. */
const ACENTOS = new RegExp(`[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`, "g");

function normalizar(texto: string): string {
  // Texto extraído de PDF vem com espaços duplos ("Aplicador  Íntimo"): vira um espaço só.
  return texto.normalize("NFD").replace(ACENTOS, "").replace(/[^\S\n]+/g, " ").toLocaleLowerCase("pt-BR");
}

interface Ocorrencia {
  alvo: Alvo;
  termo: string;
  geral: boolean;
}

function acharTermos(trecho: string): Ocorrencia[] {
  let resto = trecho;
  const achados: Ocorrencia[] = [];
  for (const t of TERMOS) {
    resto = resto.replace(t.re, (termo) => {
      achados.push({ alvo: t.alvo, termo, geral: Boolean(t.geral) || GERAL.test(termo) });
      return " ";
    });
  }
  return achados;
}

/** Regiões e vias que o nome do procedimento declara. */
export function alvosDoProcedimento(procedimento: string): Ocorrencia[] {
  return acharTermos(normalizar(procedimento));
}

/** O que a indicação cobre e o que ela exclui, frase por frase. */
export function lerIndicacao(texto: string): { cobre: Ocorrencia[]; exclui: Ocorrencia[] } {
  const cobre: Ocorrencia[] = [];
  const exclui: Ocorrencia[] = [];
  let blocoNegativo = false;
  const limpo = normalizar(texto).replace(NOME_DE_ACESSORIO, "$1").replace(GENERICO, " ");
  for (const linha of limpo.split(/\n/)) {
    if (!linha.trim()) {
      blocoNegativo = false;
      continue;
    }
    if (TITULO_NEGATIVO.test(linha)) blocoNegativo = true;
    else if (TITULO_POSITIVO.test(linha)) blocoNegativo = false;
    // ";" separa itens de uma lista que segue sob o mesmo "não usar em": só o ponto fecha a frase.
    for (const frase of linha.split(/\./)) {
      const corte = blocoNegativo ? 0 : frase.search(NEGACAO);
      if (corte < 0) cobre.push(...acharTermos(frase));
      else {
        cobre.push(...acharTermos(frase.slice(0, corte)));
        exclui.push(...acharTermos(frase.slice(corte)));
      }
    }
  }
  return { cobre, exclui };
}

export type SituacaoIndicacao = "fora" | "dentro" | "sem-indicacao" | "sem-regiao";

export interface ConferenciaIndicacao {
  procedimentoId: string;
  procedimento: string;
  equipamentoId: string;
  equipamento: string;
  situacao: SituacaoIndicacao;
  /** Só em "fora": cada região ou via que o manual não cobre, já em frase. */
  motivos: string[];
}

/** Confere um procedimento contra o texto de indicação de um equipamento. */
export function conferirPar(procedimento: string, indicacao: string): { situacao: SituacaoIndicacao; motivos: string[] } {
  if (!indicacao.trim()) return { situacao: "sem-indicacao", motivos: [] };
  const pedidos = alvosDoProcedimento(procedimento);
  if (!pedidos.length) return { situacao: "sem-regiao", motivos: [] };
  const { cobre, exclui } = lerIndicacao(indicacao);
  // Manual que não cita região nenhuma indica por condição: só as sensíveis são cobradas.
  const delimitaRegioes = cobre.length > 0;
  const motivos: string[] = [];
  const vistos = new Set<string>();
  for (const pedido of pedidos) {
    const excluido = exclui.find((e) => e.alvo === pedido.alvo && (e.geral || e.termo === pedido.termo));
    const coberto =
      cobre.some((c) => c.alvo === pedido.alvo || c.alvo === DENTRO_DE[pedido.alvo]) ||
      (!SENSIVEIS.has(pedido.alvo) && !delimitaRegioes);
    const motivo = excluido
      ? `o manual exclui ${ROTULO_ALVO[pedido.alvo]}`
      : coberto
        ? ""
        : `a indicação não traz ${ROTULO_ALVO[pedido.alvo]}`;
    if (motivo && !vistos.has(motivo)) {
      vistos.add(motivo);
      motivos.push(motivo);
    }
  }
  return { situacao: motivos.length ? "fora" : "dentro", motivos };
}

/** Ids de equipamento citados numa linha da matriz ("E01, E03"). */
export function idsDeEquipamento(campo: string): string[] {
  return Array.from(new Set(campo.toUpperCase().match(/\bE\d+\b/g) || []));
}

export function chaveIndicacao(procedimentoId: string, equipamentoId: string): string {
  return `${procedimentoId}|${equipamentoId}`;
}

/** Todos os pares da matriz com a situação de cada um, na ordem da matriz. */
export function conferirIndicacoes(
  matriz: LinhaMatriz[],
  equipamentos: EquipamentoPlanejado[],
  indicacoes: IndicacaoUso[] = []
): ConferenciaIndicacao[] {
  const porChave = new Map(indicacoes.map((i) => [chaveIndicacao(i.procedimento, i.equipamento), i]));
  const porId = new Map(equipamentos.map((e) => [e.id.toUpperCase(), e]));
  return matriz.flatMap((linha) =>
    idsDeEquipamento(linha.equipamentos).map((eid) => {
      const equipamento = porId.get(eid);
      const texto = porChave.get(chaveIndicacao(linha.id, eid))?.texto || "";
      return {
        procedimentoId: linha.id,
        procedimento: linha.procedimento,
        equipamentoId: eid,
        equipamento: equipamento ? [equipamento.nome, equipamento.marca].filter(Boolean).join(" · ") : "",
        ...conferirPar(linha.procedimento, texto),
      };
    })
  );
}
