/**
 * O que falta na resposta da cliente. Porta a função `pend()` do protótipo v2
 * com os ajustes de 30/11 (fachada deixa de ser obrigatória, vínculo CLT ou PJ,
 * via facultativa e com mais de uma opção) e as checagens da seção 5 do
 * handoff do formulário.
 *
 * Quatro coisas travam o envio (seção 4): as fotos obrigatórias (ou o projeto,
 * se está em obra), a logo, o aceite do termo de contratação e a rubrica com o
 * nome de quem assina. O resto vai como pendência, gravada com a resposta.
 * `interno` marca o aviso que é só para a Ester e não aparece para a cliente.
 */

import type { ArquivosFormulario } from "./arquivos";
import { CATALOGO_SERVICOS, SERVICOS_SAUDE } from "./opcoes";

export interface Pendencia {
  texto: string;
  bloqueia: boolean;
  interno?: boolean;
}

type Obj = Record<string, unknown>;

const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const lista = (v: unknown): Obj[] => (Array.isArray(v) ? v.map(obj) : []);
const txt = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** Termos vagos que obrigam a Ester a decidir no lugar da cliente (diagnóstico de 30/11). */
const GENERICOS = /^(injet[aá]veis|peelings?|laser|c[ií]lios|est[eé]tica|harmoniza[cç][aã]o)$/i;
/** Vias que o protótipo aceitava para o ozônio sem alerta. */
const VIAS_OZONIO_SEM_ALERTA = new Set(["Não se aplica", "Tópica"]);
const PROFISSOES_SEM_COMPETENCIA = new Set(["Esteticista", "Outra", ""]);

export function calcularPendencias(respostaBruta: unknown, arquivos: ArquivosFormulario): Pendencia[] {
  const r = obj(respostaBruta);
  const cad = obj(r.cad);
  const est = obj(r.est);
  const eu = obj(r.eu);
  const equipe = lista(r.equipe);
  const aparelhos = lista(r.aparelhos);
  const servicos = lista(r.servicos).filter((s) => txt(s.proc));
  const papel = txt(r.papel);
  const sozinha = papel === "sozinha";
  const obra = txt(cad.func) === "obra";

  const out: Pendencia[] = [];
  const falta = (texto: string, bloqueia = false, interno = false) =>
    out.push(interno ? { texto, bloqueia, interno } : { texto, bloqueia });
  const temArquivo = (chave: string) => (arquivos[chave]?.length ?? 0) > 0;

  // Cadastro
  if (cad.semCnpj === true) falta("Ainda sem CNPJ: conferir a situação cadastral no planejamento.");
  else if (!cad.rf) falta("CNPJ não consultado na Receita.");
  if (txt(cad.confere) === "nao") {
    falta(`Dados diferentes da Receita: ${(txt(cad.difer) || "sem detalhe").replace(/\.+$/, "")}.`);
  }
  if (!txt(cad.ativ)) falta("Falta a atividade.");
  if (!txt(cad.func)) falta("Falta dizer se já está funcionando ou em obra.");

  // Quem atende
  if (!papel) falta("Falta dizer quem atende.");
  equipe.forEach((p, i) => {
    const nome = txt(p.nome) || `Pessoa ${i + 1}`;
    if (txt(p.vinc) === "PJ" && !txt(p.cnpj)) falta(`Parceira PJ "${nome}" sem CNPJ.`);
  });

  // Serviços
  if (!servicos.length) falta("Nenhum serviço informado.");
  servicos.forEach((s) => {
    const proc = txt(s.proc);
    if (GENERICOS.test(proc)) falta(`"${proc}" é genérico: dizer qual técnica.`);
    else if (!CATALOGO_SERVICOS.includes(proc)) falta(`"${proc}" não está na lista: decidir no planejamento.`);
    if (!strs(s.area).length) falta(`"${proc}" sem região.`);
    const vias = strs(s.vias);
    if (/oz[oô]n/i.test(proc) && vias.some((v) => !VIAS_OZONIO_SEM_ALERTA.has(v))) {
      falta(`Ozônio por via ${vias.join(", ").toLowerCase()}: conferir na NT Anvisa 41/2026 no planejamento.`);
    }
    if (!sozinha) {
      const quem = strs(s.quem);
      if (!quem.length) falta(`"${proc}" sem quem faz.`);
      quem.forEach((k) => {
        const p = k === "eu" ? eu : equipe[Number(k.slice(1))];
        if (p && SERVICOS_SAUDE.has(proc) && PROFISSOES_SEM_COMPETENCIA.has(txt(p.prof))) {
          falta(
            `Aviso interno: "${proc}" feito por ${txt(p.nome) || "pessoa sem nome"}, ${txt(p.prof) || "sem profissão"}. Conferir a competência.`,
            false,
            true
          );
        }
      });
    }
  });

  // Aparelhos
  aparelhos.forEach((a) => {
    const nome = txt(a.nome) || "sem nome";
    if (!servicos.some((s) => txt(s.ap) && txt(s.ap) === txt(a.id))) {
      falta(`Aparelho "${nome}" não aparece em nenhum serviço.`);
    }
    if (a.sel !== true && !temArquivo(`et${txt(a.id)}`)) falta(`Aparelho "${nome}" sem registro e sem foto da etiqueta.`);
    const posse = txt(a.posse);
    if ((posse === "Alugado" || posse === "Emprestado") && (!txt(a.loc) || !txt(a.locCnpj))) {
      falta(`Aparelho "${nome}" ${posse.toLowerCase()} sem nome ou CNPJ da empresa.`);
    }
  });

  // Terceirizados
  lista(r.terc).forEach((t) => {
    if (!txt(t.cnpj)) falta(`Terceirizado "${txt(t.serv) || txt(t.nome) || "sem nome"}" sem CNPJ.`);
  });
  if (txt(est.coleta) && !txt(est.coletaCnpj)) falta("Empresa da coleta de resíduos sem CNPJ.");

  // Fotos: travam o envio
  if (obra) {
    if (!temArquivo("projeto")) falta("Falta o projeto arquitetônico ou 3D.", true);
  } else {
    if (!temArquivo("salas")) falta("Falta foto: salas de atendimento.", true);
    if (!temArquivo("banheiro")) falta("Falta foto: banheiro.", true);
    const dml = txt(est.dml);
    if (dml && dml !== "Não tem" && !temArquivo("dml")) falta("Falta foto do DML.", true);
    const res = txt(est.res);
    if (res && !res.startsWith("Na própria") && !temArquivo("abrigo")) falta("Falta foto do abrigo de resíduos.", true);
  }
  if (!temArquivo("logo")) falta("Falta a logo.", true);

  // Termos: travam o envio, menos a autorização de uso, que é facultativa
  if (r.termos !== true) falta("Termos de contratação não aceitos.", true);
  if (!temArquivo("rubrica")) falta("Falta a rubrica.", true);
  if (!txt(r.rubNome)) falta("Falta o nome de quem assina.", true);
  if (!txt(r.autoriza)) falta("Falta responder à autorização de uso institucional.");

  return out;
}

export const bloqueios = (pendencias: Pendencia[]) => pendencias.filter((p) => p.bloqueia);
export const paraCliente = (pendencias: Pendencia[]) => pendencias.filter((p) => !p.interno);
