"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { Button, buttonClass } from "@/components/ui/Button";
import { DateField, fieldClass, SelectField, TextField } from "@/components/ui/Field";
import { Feedback, StatusBadge, type Tone } from "@/components/ui/Status";
import { detectarFundoLogo } from "@/components/pasta/detectarFundoLogo";
import { Card, CardHeader, FormSection, PageHeader } from "@/components/ui/Surface";
import type {
  AtividadeCnae,
  EquipamentoPlanejado,
  GrupoReferencias,
  IndicacaoUso,
  InsumoPlanejado,
  LinhaMatriz,
  Planejamento,
  ReferenciaPlanejada,
} from "@/lib/planejamento/tipos";
import { chaveIndicacao, conferirIndicacoes, type SituacaoIndicacao } from "@/lib/planejamento/indicacao";
import { CamposRotulados, ListaLinhas, proximoId, TabelaEditavel } from "./editores";

interface Pendencia {
  assunto: string;
  detalhe: string;
  para: "cliente" | "ester";
}

interface ItemRevisao {
  secao: string;
  nome: string;
  template: string;
}

interface Rascunho {
  planejamento: Planejamento;
  itens: ItemRevisao[];
  pendencias: Pendencia[];
  profissoes: string[];
  avisoFormulario: string;
  cidade: string;
  uf: string;
}

interface ArquivoEnviado {
  nome: string;
  ref: string;
}

interface Salvo {
  rascunho: Rascunho;
  plano: Planejamento;
  resolvidas: number[];
  /** Referências no storage dos arquivos lidos (só no envio direto ao Supabase). */
  enviados?: ArquivoEnviado[];
  /** Resposta do app Formulários trazida para este planejamento; a pasta nasce ligada a ela. */
  respostaFormularioId?: string | null;
}

type Fase = "envio" | "lendo" | "revisao";

const CHAVE_LOCAL = "pastavisa.planejamento.rascunho";
const ACEITOS = ".pdf,.png,.jpg,.jpeg,.webp,.gif,.heic,.docx,.txt";
const EXTENSAO_ACEITA = /\.(pdf|png|jpe?g|webp|gif|heic|docx|txt)$/i;

/** Resposta listada para trazer: do forms.app ou do app Formulários (PV-038). */
interface RespostaParaTrazer {
  id: string;
  nome: string;
  enviadaEm: string;
  versao: string;
  arquivos: number;
  plataforma?: string;
  /** Só no Formulários. */
  empresa?: string;
  pastaId?: string | null;
}

type OrigemDaResposta = "formularios" | "formsapp";

const ORIGEM: Record<OrigemDaResposta, { api: string; nome: string }> = {
  formularios: { api: "/api/respostas-formulario", nome: "Formulários" },
  formsapp: { api: "/api/formsapp/respostas", nome: "forms.app" },
};

/** A logo marcada na tela; sem marcação, a imagem com "logo" no nome. */
export function logoDosArquivos(arquivos: File[], marcada: string | null): File | undefined {
  const imagens = arquivos.filter((a) => /^image\//.test(a.type));
  return imagens.find((a) => a.name === marcada) || imagens.find((a) => /logo/i.test(a.name));
}

const SECOES_SUGERIDAS = [
  "DOCUMENTOS INSTITUCIONAIS, GERENCIAIS E DE SEGURANÇA",
  "POPs - ROTINAS GERAIS DE BIOSSEGURANÇA, LIMPEZA, ESTRUTURA E CONTROLE",
  "POPs - AVALIAÇÃO, REGISTRO E SEGURANÇA ASSISTENCIAL",
  "POPs - PROCEDIMENTOS ESTÉTICOS E TECNOLOGIAS",
  "POPs - PROCEDIMENTOS FACIAIS, CORPORAIS E CAPILARES",
  "POPs - PROCEDIMENTOS ESTÉTICOS INJETÁVEIS",
  "POPs - RECURSOS TERAPÊUTICOS MANUAIS, ELETROTERAPIA E REABILITAÇÃO",
  "POPs - PRÁTICAS INTEGRATIVAS E COMPLEMENTARES",
  "FICHAS DE ANAMNESE E AVALIAÇÃO",
  "TERMOS DE CONSENTIMENTO LIVRE E ESCLARECIDO E TERMOS CORRELATOS",
  "PLANILHAS, FORMULÁRIOS E REGISTROS DE CONTROLE",
];

function hojeIso(): string {
  const agora = new Date();
  return new Date(agora.getTime() - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function lerLocal(): Salvo | null {
  try {
    const texto = window.localStorage.getItem(CHAVE_LOCAL);
    return texto ? (JSON.parse(texto) as Salvo) : null;
  } catch {
    return null;
  }
}

function gravarLocal(salvo: Salvo | null) {
  try {
    if (salvo) window.localStorage.setItem(CHAVE_LOCAL, JSON.stringify(salvo));
    else window.localStorage.removeItem(CHAVE_LOCAL);
  } catch {
    // Sem armazenamento local (janela anônima): a tela funciona igual, só não guarda.
  }
}

async function lerResposta<T>(res: Response, padrao: string): Promise<T> {
  const texto = await res.text();
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    if (res.status === 504 || /timeout|FUNCTION_INVOCATION_TIMEOUT/i.test(texto)) {
      throw new Error("A leitura passou do tempo do servidor (5 min). Tente com menos arquivos ou de novo.");
    }
    throw new Error(padrao);
  }
  if (!res.ok) throw new Error((dados as { error?: string }).error || padrao);
  return dados as T;
}

/** Resumo da cliente para a IA escolher as normas. */
function perfilDaCliente(plano: Planejamento, profissoes: string[]): string {
  const campo = (rotulo: RegExp) => plano.identificacao.find((c) => rotulo.test(c.rotulo))?.valor || "";
  return [
    `Nome: ${plano.nomeCliente}`,
    `Cidade/UF: ${plano.cidadeUf}`,
    `Atividade: ${campo(/atividade/i)}`,
    `Profissões da equipe: ${profissoes.join(", ") || campo(/forma[cç][aã]o/i)}`,
    `Responsável técnica: ${campo(/respons[aá]vel/i)}`,
    `Procedimentos: ${plano.procedimentos.join("; ")}`,
    `Equipamentos: ${plano.equipamentos.map((e) => e.nome).join("; ")}`,
    `Terceirizados e esterilização: ${plano.terceirizados.map((t) => `${t.rotulo}: ${t.valor || "não informado"}`).join("; ")}`,
    `Estrutura física: ${plano.estruturaFisica.join(" ")}`,
    `Documentos planejados: ${plano.secoes.flatMap((s) => s.itens).join("; ")}`,
  ].join("\n");
}

/** O plano como vai para o DOCX e para a pasta: sem linhas vazias e sem o que é só da tela. */
function planoLimpo(plano: Planejamento): Planejamento {
  return {
    ...plano,
    indicacoes: undefined,
    procedimentos: plano.procedimentos.map((p) => p.trim()).filter(Boolean),
    secoes: plano.secoes.map((s) => ({ ...s, itens: s.itens.map((i) => i.trim()).filter(Boolean) })),
  };
}

/** O Forms entre os arquivos enviados: o PDF com "form" no nome, senão o único PDF. */
function refDoForms(enviados: ArquivoEnviado[]): string | undefined {
  const pdfs = enviados.filter((a) => /\.pdf$/i.test(a.nome));
  return (pdfs.find((a) => /form/i.test(a.nome)) || (pdfs.length === 1 ? pdfs[0] : undefined))?.ref;
}

function nomeDoArquivo(plano: Planejamento): string {
  const nome = plano.nomeCliente.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
  return `Documentos em elaboração - ${nome.toLocaleUpperCase("pt-BR")}.docx`;
}

const SITUACAO_INDICACAO: Record<SituacaoIndicacao, { tom: Tone; rotulo: string }> = {
  fora: { tom: "erro", rotulo: "Fora da indicação" },
  dentro: { tom: "sucesso", rotulo: "Dentro da indicação" },
  "sem-indicacao": { tom: "atencao", rotulo: "Sem indicação registrada" },
  "sem-regiao": { tom: "neutro", rotulo: "Procedimento sem região ou via" },
};

function TextoReferencia({ referencia }: { referencia: ReferenciaPlanejada }) {
  const { texto, destaque, url } = referencia;
  const i = destaque ? texto.indexOf(destaque) : -1;
  return (
    <span>
      {referencia.naoConferida && (
        <span className="mr-1 rounded bg-status-warning-soft px-1.5 py-0.5 text-xs font-semibold text-status-warning">
          ainda não conferida no banco
        </span>
      )}
      {i >= 0 ? (
        <>
          {texto.slice(0, i)}
          <strong>{destaque}</strong>
          {texto.slice(i + destaque!.length)}
        </>
      ) : (
        texto
      )}
      {url && (
        <>
          {" "}
          <a href={url} target="_blank" rel="noreferrer" className="break-all text-brand-accent underline-offset-4 hover:underline">
            Abrir ↗
          </a>
        </>
      )}
    </span>
  );
}

export function PlanejamentoEditor() {
  const router = useRouter();
  const [fase, setFase] = useState<Fase>("envio");
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [logoMarcada, setLogoMarcada] = useState<string | null>(null);
  const seletorDePasta = useRef<HTMLInputElement>(null);
  const [formsLista, setFormsLista] = useState<RespostaParaTrazer[] | null>(null);
  const [formsOrigem, setFormsOrigem] = useState<OrigemDaResposta>("formularios");
  const [respostaFormularioId, setRespostaFormularioId] = useState<string | null>(null);
  const [formsCarregando, setFormsCarregando] = useState("");
  const [formsAviso, setFormsAviso] = useState("");
  const [enviados, setEnviados] = useState<ArquivoEnviado[]>([]);
  const [criando, setCriando] = useState(false);
  const [observacoes, setObservacoes] = useState("");
  const [dataPlanejamento, setDataPlanejamento] = useState(hojeIso());
  const [versaoPasta, setVersaoPasta] = useState("Digital");
  const [plataforma, setPlataforma] = useState("Google Drive");
  const [corLogo, setCorLogo] = useState("");
  const [erro, setErro] = useState("");
  const [etapa, setEtapa] = useState("");
  const [segundos, setSegundos] = useState(0);

  const [rascunho, setRascunho] = useState<Rascunho | null>(null);
  const [plano, setPlano] = useState<Planejamento | null>(null);
  const [resolvidas, setResolvidas] = useState<number[]>([]);
  const [refsCarregando, setRefsCarregando] = useState(false);
  const [refsErro, setRefsErro] = useState("");
  const [refsPendencias, setRefsPendencias] = useState<Pendencia[]>([]);
  const [baixando, setBaixando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [salvoAnterior, setSalvoAnterior] = useState<Salvo | null>(null);
  const relogio = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setSalvoAnterior(lerLocal());
  }, []);

  useEffect(() => {
    if (fase === "revisao" && rascunho && plano) gravarLocal({ rascunho, plano, resolvidas, enviados, respostaFormularioId });
  }, [fase, rascunho, plano, resolvidas, enviados, respostaFormularioId]);

  // A pasta da cliente no Drive (o forms.app cria uma por resposta) traz o PDF
  // do formulário, as fotos e a logo; o que não for desses tipos fica de fora.
  function adicionarArquivos(lista: FileList | File[] | null) {
    const novos = Array.from(lista || []).filter((n) => EXTENSAO_ACEITA.test(n.name));
    setArquivos((atuais) => [...atuais, ...novos.filter((n) => !atuais.some((a) => a.name === n.name && a.size === n.size))]);
  }

  // Respostas do app Formulários ou do forms.app: o PDF com as respostas é montado no
  // servidor e as fotos e a logo descem uma a uma, como se tivessem vindo da pasta do Drive.
  async function abrirRespostas(origem: OrigemDaResposta) {
    const { api, nome } = ORIGEM[origem];
    setFormsAviso("");
    setFormsLista(null);
    setFormsOrigem(origem);
    setFormsCarregando(`lista-${origem}`);
    try {
      const dados = await lerResposta<{ respostas: RespostaParaTrazer[] }>(await fetch(api), `Não deu para consultar o ${nome}.`);
      setFormsLista(dados.respostas);
    } catch (error) {
      setFormsAviso(error instanceof Error ? error.message : `Não deu para consultar o ${nome}.`);
    } finally {
      setFormsCarregando("");
    }
  }

  async function trazerResposta(resposta: RespostaParaTrazer) {
    const { api, nome: origemNome } = ORIGEM[formsOrigem];
    setFormsAviso("");
    setFormsCarregando(resposta.id);
    try {
      const dados = await lerResposta<{ nomePdf: string; pdf: string; arquivos: Array<{ id: string; tipo: string }> }>(
        await fetch(`${api}/${resposta.id}`),
        `Não deu para ler a resposta do ${origemNome}.`
      );
      const novos = [
        new File([Uint8Array.from(atob(dados.pdf), (c) => c.charCodeAt(0))], dados.nomePdf, { type: "application/pdf" }),
      ];
      const falhas: string[] = [];
      for (let i = 0; i < dados.arquivos.length; i++) {
        const item = dados.arquivos[i];
        setFormsAviso(`Baixando ${i + 1} de ${dados.arquivos.length} arquivos de ${resposta.nome}…`);
        const res = await fetch(`${api}/${resposta.id}/arquivos/${item.id}`);
        if (!res.ok) {
          const corpo = await res.json().catch(() => ({}));
          falhas.push(corpo.error || `arquivo ${i + 1}`);
          continue;
        }
        let nome = `${item.tipo} - ${decodeURIComponent(res.headers.get("X-Nome-Arquivo") || `arquivo ${i + 1}`)}`;
        for (let n = 2; novos.some((f) => f.name === nome); n++) nome = nome.replace(/( \(\d+\))?(\.[^.]+)?$/, ` (${n})$2`);
        novos.push(new File([await res.blob()], nome, { type: res.headers.get("Content-Type") || "" }));
      }
      adicionarArquivos(novos);
      if (/color/i.test(resposta.versao)) setVersaoPasta("Digital + Colorida");
      else if (/preto|p\s*&\s*b/i.test(resposta.versao)) setVersaoPasta("Digital + Preto e Branco");
      else if (/digital/i.test(resposta.versao)) setVersaoPasta("Digital");
      if (resposta.plataforma) setPlataforma(resposta.plataforma);
      setRespostaFormularioId(formsOrigem === "formularios" ? resposta.id : null);
      setFormsLista(null);
      setFormsAviso(
        falhas.length
          ? `Vieram ${novos.length} arquivo(s) de ${resposta.nome}. Faltou: ${falhas.join("; ")}`
          : `Vieram ${novos.length} arquivo(s) de ${resposta.nome}: o formulário em PDF, as fotos e a logo.`
      );
    } catch (error) {
      setFormsAviso(error instanceof Error ? error.message : `Não deu para trazer a resposta do ${origemNome}.`);
    } finally {
      setFormsCarregando("");
    }
  }

  function iniciarRelogio(texto: string) {
    setEtapa(texto);
    setSegundos(0);
    if (relogio.current) clearInterval(relogio.current);
    relogio.current = setInterval(() => setSegundos((s) => s + 1), 1000);
  }

  function pararRelogio() {
    if (relogio.current) clearInterval(relogio.current);
    relogio.current = null;
  }

  async function buscarReferencias(base: Planejamento, uf: string, cidade: string, profissoes: string[]) {
    setRefsCarregando(true);
    setRefsErro("");
    try {
      const res = await fetch("/api/planejamento/referencias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uf, municipio: cidade, perfil: perfilDaCliente(base, profissoes) }),
      });
      const dados = await lerResposta<{ grupos: GrupoReferencias[]; pendencias: Pendencia[] }>(
        res,
        "Não deu para escolher as referências."
      );
      setPlano((atual) => (atual ? { ...atual, referencias: dados.grupos } : atual));
      setRefsPendencias(dados.pendencias);
    } catch (error) {
      setRefsErro(error instanceof Error ? error.message : "Não deu para escolher as referências.");
    } finally {
      setRefsCarregando(false);
    }
  }

  async function montar(e: React.FormEvent) {
    e.preventDefault();
    if (arquivos.length === 0 && !observacoes.trim()) {
      setErro("Anexe o formulário (e o que mais a cliente mandou) ou cole as informações.");
      return;
    }
    setErro("");
    setFase("lendo");
    iniciarRelogio("Enviando os arquivos…");
    const opcoes = { dataPlanejamento, versaoPasta, plataforma, corLogo, observacoes };

    try {
      let res: Response;
      const planoUpload =
        arquivos.length > 0
          ? await lerResposta<
              | { mode: "multipart" }
              | {
                  mode: "direct";
                  supabaseUrl: string;
                  supabaseAnonKey: string;
                  bucket: string;
                  arquivos: Array<{ path: string; token: string; ref: string }>;
                }
            >(
              await fetch("/api/uploads/sign", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ arquivos: arquivos.map((a) => a.name) }),
              }),
              "Não deu para preparar o envio dos arquivos."
            )
          : null;

      if (planoUpload?.mode === "direct") {
        const supabase = createClient(planoUpload.supabaseUrl, planoUpload.supabaseAnonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        for (let i = 0; i < arquivos.length; i++) {
          setEtapa(`Enviando ${i + 1} de ${arquivos.length}: ${arquivos[i].name}`);
          const alvo = planoUpload.arquivos[i];
          const { error } = await supabase.storage
            .from(planoUpload.bucket)
            .uploadToSignedUrl(alvo.path, alvo.token, arquivos[i], { contentType: arquivos[i].type || undefined });
          if (error) throw new Error(`Erro no envio de ${arquivos[i].name}: ${error.message}`);
        }
        setEnviados(planoUpload.arquivos.map((a, i) => ({ nome: arquivos[i].name, ref: a.ref })));
        iniciarRelogio("Lendo os arquivos e montando o planejamento (leva de 1 a 4 minutos)…");
        res = await fetch("/api/planejamento/rascunho", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...opcoes,
            arquivos: planoUpload.arquivos.map((a, i) => ({ ref: a.ref, nome: arquivos[i].name })),
          }),
        });
      } else {
        setEnviados([]);
        const form = new FormData();
        for (const arquivo of arquivos) form.append("arquivos", arquivo);
        for (const [chave, valor] of Object.entries(opcoes)) form.append(chave, valor);
        iniciarRelogio("Lendo os arquivos e montando o planejamento (leva de 1 a 4 minutos)…");
        res = await fetch("/api/planejamento/rascunho", { method: "POST", body: form });
      }

      const dados = await lerResposta<Rascunho>(res, "Não deu para ler os arquivos.");
      setRascunho(dados);
      setPlano(dados.planejamento);
      setResolvidas([]);
      setRefsPendencias([]);
      setFase("revisao");
      void buscarReferencias(dados.planejamento, dados.uf, dados.cidade, dados.profissoes);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não deu para montar o planejamento.");
      setFase("envio");
    } finally {
      pararRelogio();
    }
  }

  function continuarSalvo() {
    if (!salvoAnterior) return;
    setRascunho(salvoAnterior.rascunho);
    setPlano(salvoAnterior.plano);
    setResolvidas(salvoAnterior.resolvidas);
    setEnviados(salvoAnterior.enviados || []);
    setRespostaFormularioId(salvoAnterior.respostaFormularioId ?? null);
    setFase("revisao");
  }

  function recomecar() {
    gravarLocal(null);
    setSalvoAnterior(null);
    setRascunho(null);
    setPlano(null);
    setArquivos([]);
    setLogoMarcada(null);
    setEnviados([]);
    setRespostaFormularioId(null);
    setObservacoes("");
    setFase("envio");
  }

  async function baixar() {
    if (!plano) return;
    setBaixando(true);
    setAviso("");
    try {
      const corpo = planoLimpo(plano);
      const res = await fetch("/api/planejamento/docx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
      });
      if (!res.ok) {
        const dados = await res.json().catch(() => ({}));
        throw new Error(dados.error || "Não deu para gerar o DOCX.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nomeDoArquivo(plano);
      a.click();
      URL.revokeObjectURL(url);
      setAviso(`Baixado: ${nomeDoArquivo(plano)}. Abra no Word, ajuste o que quiser e salve na pasta da cliente.`);
    } catch (error) {
      setAviso(error instanceof Error ? error.message : "Não deu para gerar o DOCX.");
    } finally {
      setBaixando(false);
    }
  }

  async function criarPasta() {
    if (!plano || criando) return;
    setCriando(true);
    setAviso("");
    try {
      const res = await fetch("/api/planejamento/criar-pasta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plano: planoLimpo(plano),
          formsRef: refDoForms(enviados),
          respostaFormularioId: respostaFormularioId ?? undefined,
          templates: Object.fromEntries((rascunho?.itens || []).filter((i) => i.template).map((i) => [i.nome, i.template])),
        }),
      });
      const { pastaId } = await lerResposta<{ pastaId: string }>(res, "Não deu para criar a pasta.");
      // A logo segue se ainda estiver na tela (some ao recarregar a página).
      if (logo) {
        const form = new FormData();
        form.append("logo", logo);
        await fetch(`/api/pastas/${pastaId}/logo`, { method: "POST", body: form }).catch(() => undefined);
      }
      router.push(`/pasta/${pastaId}/editar`);
    } catch (error) {
      setAviso(error instanceof Error ? error.message : "Não deu para criar a pasta.");
      setCriando(false);
    }
  }

  const pendencias = useMemo(() => [...(rascunho?.pendencias || []), ...refsPendencias], [rascunho, refsPendencias]);
  const semTemplate = (rascunho?.itens || []).filter((i) => !i.template);
  const logo = logoDosArquivos(arquivos, logoMarcada);

  // Cor de fundo lida da borda da logo, como na edição da pasta. O que a Ester digitar prevalece.
  const corAutomatica = useRef("");
  useEffect(() => {
    if (!logo) return;
    let vivo = true;
    detectarFundoLogo(logo)
      .then((hex) => {
        if (!vivo || !hex) return;
        setCorLogo((atual) => (!atual || atual === corAutomatica.current ? hex : atual));
        corAutomatica.current = hex;
      })
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [logo]);

  // ── Envio ────────────────────────────────────────────────────────────────
  if (fase !== "revisao" || !plano || !rascunho) {
    return (
      <div>
        <PageHeader
          title="Planejamento"
          description="Monte o Documentos em Elaboração a partir do que a cliente mandou. No fim você baixa o DOCX ou cria a pasta direto, sem nova leitura."
          actions={
            <Link href="/pasta/nova" className={buttonClass("secondary")}>
              Já tenho o planejamento pronto ›
            </Link>
          }
        />
        {salvoAnterior && fase === "envio" && (
          <div className="mb-4">
            <Feedback tone="info" title="Há um planejamento em revisão neste navegador">
              {salvoAnterior.plano.nomeCliente}.{" "}
              <Button variant="quiet" onClick={continuarSalvo}>
                Continuar de onde parei
              </Button>
              <Button variant="quiet" onClick={recomecar}>
                Descartar
              </Button>
            </Feedback>
          </div>
        )}
        <form onSubmit={montar} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <FormSection
            title="O que a cliente mandou"
            description="Traga a resposta direto do Formulários ou do forms.app (formulário em PDF, fotos e logo), escolha a pasta da cliente no Google Drive ou os arquivos soltos: outros PDFs, fotos, documentos do Word."
          >
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={fase === "lendo"}
                onClick={() => seletorDePasta.current?.click()}
              >
                Escolher a pasta da cliente
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={fase === "lendo" || Boolean(formsCarregando)}
                onClick={() => void abrirRespostas("formularios")}
              >
                {formsCarregando === "lista-formularios" ? "Consultando o Formulários…" : "Trazer do Formulários"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={fase === "lendo" || Boolean(formsCarregando)}
                onClick={() => void abrirRespostas("formsapp")}
              >
                {formsCarregando === "lista-formsapp" ? "Consultando o forms.app…" : "Trazer do forms.app"}
              </Button>
              <input
                ref={seletorDePasta}
                type="file"
                multiple
                className="hidden"
                aria-label="Pasta da cliente"
                {...{ webkitdirectory: "" }}
                onChange={(e) => {
                  adicionarArquivos(e.target.files);
                  e.target.value = "";
                }}
              />
              <input
                type="file"
                multiple
                accept={ACEITOS}
                aria-label="Arquivos da cliente"
                disabled={fase === "lendo"}
                onChange={(e) => {
                  adicionarArquivos(e.target.files);
                  e.target.value = "";
                }}
                className="block min-w-0 flex-1 rounded-md border border-gray-300 bg-surface-card p-1 text-sm text-ink file:mr-3 file:rounded-md file:border-0 file:bg-surface-subtle file:px-4 file:py-2 file:text-sm file:font-semibold file:text-brand-accent"
              />
            </div>
            {formsLista && (
              <div className="rounded-md border border-gray-200">
                <div className="flex items-center justify-between gap-2 border-b border-gray-200 px-3 py-2">
                  <p className="text-sm font-semibold text-ink">Respostas do formulário da Pasta Sanitária ({ORIGEM[formsOrigem].nome})</p>
                  <Button type="button" variant="quiet" onClick={() => setFormsLista(null)}>
                    Fechar
                  </Button>
                </div>
                {formsLista.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-ink-muted">Nenhuma resposta enviada no {ORIGEM[formsOrigem].nome}.</p>
                ) : (
                  <ul className="divide-y divide-gray-200 text-sm">
                    {formsLista.map((r) => (
                      <li key={r.id} className="flex items-center justify-between gap-3 px-3 py-2">
                        <span className="min-w-0">
                          <span className="font-semibold text-ink">{r.nome}</span>
                          <span className="text-ink-muted">
                            {r.empresa && ` · ${r.empresa}`}
                            {" "}
                            · {new Date(r.enviadaEm).toLocaleDateString("pt-BR")}
                            {r.versao && ` · ${r.versao}`} · {r.arquivos} arquivo(s)
                          </span>
                          {r.pastaId && (
                            <span className="ml-2 rounded bg-status-warning-soft px-1.5 py-0.5 text-xs font-semibold text-status-warning">
                              já virou pasta
                            </span>
                          )}
                        </span>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={Boolean(formsCarregando)}
                          onClick={() => void trazerResposta(r)}
                        >
                          {formsCarregando === r.id ? "Trazendo…" : "Trazer"}
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            {formsAviso && (
              <p className="text-sm text-ink-muted" role="status">
                {formsAviso}
              </p>
            )}
            {arquivos.length > 0 && (
              <ul className="divide-y divide-gray-200 rounded-md border border-gray-200 text-sm">
                {arquivos.map((arquivo, i) => (
                  <li key={`${arquivo.name}-${i}`} className="flex items-center justify-between gap-2 px-3 py-1.5">
                    <span className="min-w-0 truncate">{arquivo.name}</span>
                    <span className="flex shrink-0 items-center gap-2 text-ink-muted">
                      {(arquivo.size / 1024 / 1024).toFixed(1)} MB
                      {/^image\//.test(arquivo.type) && (
                        <Button
                          type="button"
                          variant="quiet"
                          aria-pressed={logo?.name === arquivo.name}
                          disabled={fase === "lendo"}
                          onClick={() => setLogoMarcada(arquivo.name)}
                        >
                          {logo?.name === arquivo.name ? "É a logo" : "Usar como logo"}
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="quiet"
                        disabled={fase === "lendo"}
                        onClick={() => setArquivos((atuais) => atuais.filter((_, j) => j !== i))}
                      >
                        Tirar
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <TextField
              label="Informações que vieram por fora (opcional)"
              hint="Cole mensagens de WhatsApp, e-mails ou o que ela contou. Vale mais que o formulário quando divergir."
              multiline
              rows={7}
              value={observacoes}
              onChange={setObservacoes}
            />
          </FormSection>

          <div className="space-y-4">
            <FormSection title="Dados do planejamento">
              <DateField label="Data do planejamento" value={dataPlanejamento} onChange={setDataPlanejamento} hint="Os prazos saem desta data." />
              <SelectField
                label="Versão da Pasta"
                value={versaoPasta}
                onChange={setVersaoPasta}
                options={["Digital", "Digital + Colorida", "Digital + Preto e Branco"].map((v) => ({ value: v, label: v }))}
              />
              <TextField label="Plataforma de entrega" value={plataforma} onChange={setPlataforma} />
              <TextField label="Cor de fundo da logomarca" value={corLogo} onChange={setCorLogo} placeholder="#000000" />
            </FormSection>
            {erro && <Feedback tone="erro" title="Não deu certo">{erro}</Feedback>}
            {fase === "lendo" ? (
              <Feedback tone="info" title="Montando o planejamento">
                {etapa} {segundos > 0 && `(${segundos} s)`}
              </Feedback>
            ) : (
              <Button type="submit" className="w-full">
                Montar planejamento
              </Button>
            )}
          </div>
        </form>
      </div>
    );
  }

  // ── Revisão ──────────────────────────────────────────────────────────────
  const mudar = (parte: Partial<Planejamento>) => setPlano((atual) => (atual ? { ...atual, ...parte } : atual));
  const paraCliente = pendencias.map((p, i) => ({ ...p, i })).filter((p) => p.para === "cliente");
  const paraEster = pendencias.map((p, i) => ({ ...p, i })).filter((p) => p.para !== "cliente");
  const conferencias = conferirIndicacoes(plano.matriz, plano.equipamentos, plano.indicacoes);
  const foraDaIndicacao = conferencias.filter((c) => c.situacao === "fora");
  const indicacaoDe = (procedimento: string, equipamento: string) =>
    plano.indicacoes?.find((i) => chaveIndicacao(i.procedimento, i.equipamento) === chaveIndicacao(procedimento, equipamento));
  function mudarIndicacao(procedimento: string, equipamento: string, parte: Partial<IndicacaoUso>) {
    const atual = indicacaoDe(procedimento, equipamento) || { procedimento, equipamento, texto: "", fonte: "digitada pela Ester" };
    const outras = (plano!.indicacoes || []).filter((i) => i !== atual);
    mudar({ indicacoes: [...outras, { ...atual, ...parte }] });
  }

  async function copiarPerguntas() {
    const texto = paraCliente
      .filter((p) => !resolvidas.includes(p.i))
      .map((p, n) => `${n + 1}. ${p.detalhe}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("Perguntas copiadas. Cole na conversa com a cliente.");
    } catch {
      setAviso("O navegador bloqueou a cópia.");
    }
  }

  const ListaPendencias = ({ itens }: { itens: Array<Pendencia & { i: number }> }) => (
    <ul className="space-y-2">
      {itens.map((p) => (
        <li key={p.i} className="flex gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            aria-label={`Resolvido: ${p.assunto}`}
            checked={resolvidas.includes(p.i)}
            onChange={(e) => setResolvidas((r) => (e.target.checked ? [...r, p.i] : r.filter((x) => x !== p.i)))}
          />
          <span className={resolvidas.includes(p.i) ? "text-ink-subtle line-through" : ""}>
            <strong>{p.assunto}</strong>: {p.detalhe}
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <div>
      <PageHeader
        title={`Planejamento: ${plano.nomeCliente || "cliente"}`}
        description="Confira e corrija aqui. O que está à esquerda não vai para o documento."
        actions={
          <>
            <Button variant="secondary" onClick={recomecar}>
              Começar outro
            </Button>
            <Button variant="secondary" onClick={() => void baixar()} disabled={baixando}>
              {baixando ? "Gerando…" : "Baixar DOCX"}
            </Button>
            <Button onClick={() => void criarPasta()} disabled={criando}>
              {criando ? "Criando a pasta…" : "Criar pasta"}
            </Button>
          </>
        }
      />
      {aviso && (
        <div className="mb-4">
          <Feedback tone="info">{aviso}</Feedback>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[24rem_minmax(0,1fr)]">
        <aside className="space-y-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:self-start lg:overflow-y-auto">
          {foraDaIndicacao.length > 0 && (
            <Feedback tone="erro" title={`Fora da indicação de uso (${foraDaIndicacao.length})`}>
              <ul className="mt-1 space-y-1">
                {foraDaIndicacao.map((c) => (
                  <li key={chaveIndicacao(c.procedimentoId, c.equipamentoId)}>
                    <strong>
                      {c.procedimentoId} {c.procedimento} × {c.equipamentoId} {c.equipamento}
                    </strong>
                    : {c.motivos.join("; ")}.
                  </li>
                ))}
              </ul>
            </Feedback>
          )}
          {rascunho.avisoFormulario && (
            <Feedback tone="erro" title="Formulário incompleto">
              {rascunho.avisoFormulario}
            </Feedback>
          )}
          <Card>
            <CardHeader
              title="Perguntar à cliente"
              meta={`${paraCliente.length}`}
              actions={
                paraCliente.length > 0 && (
                  <Button variant="quiet" onClick={() => void copiarPerguntas()}>
                    Copiar
                  </Button>
                )
              }
            />
            <div className="p-4">{paraCliente.length ? <ListaPendencias itens={paraCliente} /> : <p className="text-sm text-ink-muted">Nada.</p>}</div>
          </Card>
          <Card>
            <CardHeader title="Para você decidir" meta={`${paraEster.length}`} />
            <div className="p-4">{paraEster.length ? <ListaPendencias itens={paraEster} /> : <p className="text-sm text-ink-muted">Nada.</p>}</div>
          </Card>
          {semTemplate.length > 0 && (
            <Card>
              <CardHeader title="Sem template no acervo" meta={`${semTemplate.length}`} />
              <ul className="space-y-1 p-4 text-sm">
                {semTemplate.map((item, i) => (
                  <li key={i}>{item.nome}</li>
                ))}
              </ul>
            </Card>
          )}
        </aside>

        <div className="space-y-4">
          <FormSection title="Cliente">
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="Nome nos títulos e no rodapé" value={plano.nomeCliente} onChange={(v) => mudar({ nomeCliente: v })} />
              <TextField label="Cidade/UF no rodapé" value={plano.cidadeUf} onChange={(v) => mudar({ cidadeUf: v })} />
            </div>
            <TextField label="Introdução" multiline rows={4} value={plano.introducao} onChange={(v) => mudar({ introducao: v })} />
          </FormSection>

          <FormSection title="Prazos e status" description="Calculados pela data do planejamento (15 dias úteis, sem feriados nacionais).">
            <CamposRotulados campos={plano.cronograma} onChange={(cronograma) => mudar({ cronograma })} />
          </FormSection>

          <FormSection title="Identificação">
            <CamposRotulados campos={plano.identificacao} onChange={(identificacao) => mudar({ identificacao })} />
          </FormSection>

          <FormSection title="Estrutura física informada" description="Um parágrafo por bloco; linha em branco separa os parágrafos.">
            <textarea
              aria-label="Estrutura física"
              className={fieldClass}
              rows={8}
              value={plano.estruturaFisica.join("\n\n")}
              onChange={(e) => mudar({ estruturaFisica: e.target.value.split(/\n\s*\n/) })}
            />
          </FormSection>

          <FormSection title="Serviços terceirizados informados">
            <CamposRotulados campos={plano.terceirizados} onChange={(terceirizados) => mudar({ terceirizados })} rotuloNovo="Serviço" />
          </FormSection>

          <FormSection title="Relação geral de serviços e procedimentos" description="Um por linha.">
            <ListaLinhas rotulo="Procedimentos" itens={plano.procedimentos} onChange={(procedimentos) => mudar({ procedimentos })} />
          </FormSection>

          <FormSection title="Documentos a elaborar" description="Um documento por linha. A numeração em algarismos romanos sai sozinha.">
            {plano.secoes.map((secao, i) => (
              <div key={i} className="space-y-2 rounded-md border border-gray-200 p-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink-muted">{i + 1}.</span>
                  <input
                    aria-label="Título da seção"
                    className={`${fieldClass} font-semibold`}
                    value={secao.titulo}
                    onChange={(e) => mudar({ secoes: plano.secoes.map((s, j) => (j === i ? { ...s, titulo: e.target.value } : s)) })}
                  />
                  <Button variant="quiet" onClick={() => mudar({ secoes: plano.secoes.filter((_, j) => j !== i) })}>
                    Tirar
                  </Button>
                </div>
                <ListaLinhas
                  rotulo={secao.titulo}
                  itens={secao.itens}
                  onChange={(itens) => mudar({ secoes: plano.secoes.map((s, j) => (j === i ? { ...s, itens } : s)) })}
                />
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Acrescentar seção"
                className={`${fieldClass} max-w-md`}
                value=""
                onChange={(e) => e.target.value && mudar({ secoes: [...plano.secoes, { titulo: e.target.value, itens: [] }] })}
              >
                <option value="">+ Acrescentar seção…</option>
                {SECOES_SUGERIDAS.filter((t) => !plano.secoes.some((s) => s.titulo === t)).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={plano.avisoPrazo} onChange={(e) => mudar({ avisoPrazo: e.target.checked })} />
                Aviso amarelo &quot;PRAZO DE CONFECÇÃO: ATÉ 15 DIAS ÚTEIS&quot;
              </label>
            </div>
          </FormSection>

          <FormSection title="Tabela de equipamentos">
            <TabelaEditavel<EquipamentoPlanejado>
              colunas={[
                { chave: "id", titulo: "ID", largura: "4.5rem" },
                { chave: "nome", titulo: "Equipamento", largura: "minmax(0,2fr)" },
                { chave: "marca", titulo: "Marca", largura: "minmax(0,1fr)" },
                { chave: "serie", titulo: "Nº de série", largura: "minmax(0,1fr)" },
                { chave: "registroAnvisa", titulo: "Registro Anvisa", largura: "minmax(0,1fr)" },
              ]}
              linhas={plano.equipamentos}
              onChange={(equipamentos) => mudar({ equipamentos })}
              nova={(l) => ({ id: proximoId("E", l), nome: "", marca: "", serie: "", registroAnvisa: "" })}
            />
          </FormSection>

          <FormSection title="Tabela de insumos" description="Só os informados pelo nome. Sem linhas, a tabela não sai.">
            <TabelaEditavel<InsumoPlanejado>
              colunas={[
                { chave: "id", titulo: "ID", largura: "4.5rem" },
                { chave: "nome", titulo: "Insumo, produto ou material", largura: "minmax(0,2fr)" },
                { chave: "marca", titulo: "Marca ou linha", largura: "minmax(0,1fr)" },
              ]}
              linhas={plano.insumos}
              onChange={(insumos) => mudar({ insumos })}
              nova={(l) => ({ id: proximoId("I", l), nome: "", marca: "" })}
            />
          </FormSection>

          <FormSection title="Procedimentos × equipamentos × insumos">
            <TabelaEditavel<LinhaMatriz>
              colunas={[
                { chave: "id", titulo: "ID", largura: "4.5rem" },
                { chave: "procedimento", titulo: "Procedimento", largura: "minmax(0,2fr)" },
                { chave: "equipamentos", titulo: "Equipamentos", largura: "minmax(0,1fr)" },
                { chave: "insumos", titulo: "Insumos", largura: "minmax(0,1fr)" },
              ]}
              linhas={plano.matriz}
              onChange={(matriz) => mudar({ matriz })}
              nova={(l) => ({ id: proximoId("P", l), procedimento: "", equipamentos: "", insumos: "" })}
            />
          </FormSection>

          <FormSection
            title="Indicação de uso dos equipamentos"
            description="Para cada procedimento e aparelho da tabela acima, o trecho do manual registrado com a indicação de uso e as contraindicações de região ou via. O app compara com o nome do procedimento. Fica só na tela, não vai para o documento."
          >
            {conferencias.length === 0 ? (
              <p className="text-sm text-ink-muted">Nenhum procedimento com equipamento (E01, E02...) na tabela acima.</p>
            ) : (
              conferencias.map((c) => {
                const indicacao = indicacaoDe(c.procedimentoId, c.equipamentoId);
                const situacao = SITUACAO_INDICACAO[c.situacao];
                return (
                  <div key={chaveIndicacao(c.procedimentoId, c.equipamentoId)} className="space-y-2 rounded-md border border-gray-200 p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-sm">
                        <strong>
                          {c.procedimentoId} {c.procedimento}
                        </strong>{" "}
                        × {c.equipamentoId} {c.equipamento || "(equipamento fora da tabela)"}
                      </p>
                      <StatusBadge tone={situacao.tom}>{situacao.rotulo}</StatusBadge>
                    </div>
                    {c.motivos.length > 0 && <p className="text-sm text-status-danger">{c.motivos.join("; ")}.</p>}
                    <textarea
                      aria-label={`Indicação de uso: ${c.procedimentoId} × ${c.equipamentoId}`}
                      className={fieldClass}
                      rows={3}
                      placeholder="Cole aqui o trecho do manual registrado (indicação e contraindicações)."
                      value={indicacao?.texto || ""}
                      onChange={(e) => mudarIndicacao(c.procedimentoId, c.equipamentoId, { texto: e.target.value })}
                    />
                    <input
                      aria-label={`Fonte da indicação: ${c.procedimentoId} × ${c.equipamentoId}`}
                      className={`${fieldClass} text-sm`}
                      placeholder="Fonte: manual, versão e página"
                      value={indicacao?.fonte || ""}
                      onChange={(e) => mudarIndicacao(c.procedimentoId, c.equipamentoId, { fonte: e.target.value })}
                    />
                  </div>
                );
              })
            )}
          </FormSection>

          <FormSection
            title="Legislação e referências"
            description="Só normas do banco VISA Legislação, já conferidas na fonte. Em negrito, o que sai em negrito no documento."
          >
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                disabled={refsCarregando}
                onClick={() => void buscarReferencias(plano, rascunho.uf, rascunho.cidade, rascunho.profissoes)}
              >
                {refsCarregando ? "Escolhendo no banco…" : plano.referencias.length ? "Escolher de novo" : "Escolher no banco"}
              </Button>
            </div>
            {refsErro && <Feedback tone="erro">{refsErro}</Feedback>}
            {plano.referencias.map((grupo, g) => (
              <div key={g} className="space-y-2 rounded-md border border-gray-200 p-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink-muted">{g + 1}.</span>
                  <input
                    aria-label="Título do grupo"
                    className={`${fieldClass} font-semibold`}
                    value={grupo.titulo}
                    onChange={(e) =>
                      mudar({ referencias: plano.referencias.map((x, j) => (j === g ? { ...x, titulo: e.target.value } : x)) })
                    }
                  />
                </div>
                <ul className="space-y-2">
                  {grupo.itens.map((ref, r) => (
                    <li key={r} className="flex items-start justify-between gap-2 text-sm">
                      <TextoReferencia referencia={ref} />
                      <Button
                        variant="quiet"
                        onClick={() =>
                          mudar({
                            referencias: plano.referencias
                              .map((x, j) => (j === g ? { ...x, itens: x.itens.filter((_, k) => k !== r) } : x))
                              .filter((x) => x.itens.length),
                          })
                        }
                      >
                        Tirar
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </FormSection>

          <FormSection title="Atividades econômicas (CNAE)" description="Só com cartão CNPJ. Sem linhas, a tabela não sai.">
            <TabelaEditavel<AtividadeCnae>
              colunas={[
                { chave: "tipo", titulo: "Tipo", largura: "8rem" },
                { chave: "codigo", titulo: "Código", largura: "9rem" },
                { chave: "descricao", titulo: "Descrição", largura: "minmax(0,1fr)" },
              ]}
              linhas={plano.cnaes}
              onChange={(cnaes) => mudar({ cnaes })}
              nova={() => ({ tipo: "Secundária", codigo: "", descricao: "" })}
            />
          </FormSection>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => void baixar()} disabled={baixando}>
              {baixando ? "Gerando…" : "Baixar DOCX"}
            </Button>
            <Button onClick={() => void criarPasta()} disabled={criando}>
              {criando ? "Criando a pasta…" : "Criar pasta"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
