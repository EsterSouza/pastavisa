"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Feedback, StatusBadge, ToneMark } from "@/components/ui/Status";
import { Card, PageHeader } from "@/components/ui/Surface";
import { CopiarTexto } from "../CopiarTexto";
import { dataHora, TOM_DA_SITUACAO } from "../situacao";

type Arquivo = { indice: number; nome: string; tipo: string; tamanho: number; em: string };
type Formulario = {
  id: string;
  nome: string | null;
  email: string | null;
  versao: string | null;
  situacao: string;
  estado: string;
  travado: boolean;
  cpfMascara: string | null;
  temCpf: boolean;
  criadoEm: string;
  atualizadoEm: string;
  enviadoEm: string | null;
  expiraEm: string;
  aceiteEm: string | null;
  aceiteNome: string | null;
  livreAte: string | null;
  bloqueadoAte: string | null;
  secoes: Array<{ titulo: string; linhas: Array<[string, string]> }>;
  arquivos: Array<{ chave: string; titulo: string; arquivos: Arquivo[] }>;
  pendencias: Array<{ texto: string; bloqueia: boolean; interno?: boolean }>;
};

const MOSTRA_FOTO = /^image\/(jpeg|png|webp)$/;
const tamanho = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/** Um formulário: o que a cliente respondeu, os arquivos, o CPF da etiqueta e as ações da Ester. */
export default function FormularioDaCliente({ params }: { params: { id: string } }) {
  const api = `/api/formularios/${params.id}`;
  const [f, setF] = useState<Formulario | null>(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      const r = await fetch(api, { cache: "no-store" });
      if (!r.ok) throw new Error(r.status === 404 ? "Formulário não encontrado." : "Não deu para carregar o formulário.");
      setF(await r.json());
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu para carregar o formulário.");
    }
  }, [api]);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (erro) return <Feedback tone="erro">{erro}</Feedback>;
  if (!f) return <p className="text-sm text-ink-muted">Carregando…</p>;

  const faltas = f.pendencias.filter((p) => p.bloqueia);
  const avisos = f.pendencias.filter((p) => !p.bloqueia);

  return (
    <div className="grid gap-6">
      <div>
        <Link href="/formularios" className="text-sm text-ink-muted underline-offset-2 hover:underline">
          Voltar para Formulários
        </Link>
      </div>
      <PageHeader
        title={f.nome || "Sem nome"}
        description={[f.email, f.versao].filter(Boolean).join(" · ")}
        badge={<StatusBadge tone={TOM_DA_SITUACAO[f.situacao] ?? "neutro"}>{f.situacao}</StatusBadge>}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-4">
          <h2 className="font-display text-base text-ink">Andamento</h2>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <Item rotulo="Link criado" valor={dataHora(f.criadoEm)} />
            <Item rotulo="Última mudança" valor={dataHora(f.atualizadoEm)} />
            <Item rotulo="Enviado" valor={dataHora(f.enviadoEm) || "Ainda não"} />
            <Item rotulo="Aceite dos termos" valor={f.aceiteEm ? `${f.aceiteNome || ""}, ${dataHora(f.aceiteEm)}` : "Ainda não"} />
            <Item rotulo="Link vale até" valor={dataHora(f.expiraEm)} />
            {f.livreAte && <Item rotulo="Edita sem CPF até" valor={dataHora(f.livreAte)} />}
            {f.bloqueadoAte && <Item rotulo="Travado por CPF errado até" valor={dataHora(f.bloqueadoAte)} />}
          </dl>
        </Card>
        <CpfDaEtiqueta api={api} mascara={f.cpfMascara} temCpf={f.temCpf} />
        <Acoes api={api} f={f} onMudou={carregar} />
      </div>

      {(faltas.length > 0 || avisos.length > 0) && (
        <Card className="p-4">
          <h2 className="font-display text-base text-ink">Pendências e avisos</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {[...faltas, ...avisos].map((p, i) => (
              <li key={`${p.texto}-${i}`} className="flex items-start gap-2 text-ink">
                <ToneMark tone={p.bloqueia ? "erro" : p.interno ? "atencao" : "info"} />
                <span>{p.texto}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {f.secoes.map((s) => (
        <Card key={s.titulo} className="p-4">
          <h2 className="font-display text-base text-ink">{s.titulo}</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm md:grid-cols-[14rem_1fr]">
            {s.linhas.map(([rotulo, valor], i) => (
              <Item key={`${rotulo}-${i}`} rotulo={rotulo} valor={valor} />
            ))}
          </dl>
        </Card>
      ))}
      {!f.secoes.length && <Feedback tone="neutro">A cliente ainda não respondeu nada.</Feedback>}

      {f.arquivos.map((g) => (
        <Card key={g.chave} className="p-4">
          <h2 className="font-display text-base text-ink">
            {g.titulo} <span className="text-sm font-normal text-ink-muted">({g.arquivos.length})</span>
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {g.arquivos.map((a) => {
              const href = `${api}/arquivo?chave=${encodeURIComponent(g.chave)}&i=${a.indice}`;
              return (
                <li key={a.indice} className="text-sm">
                  <a href={href} target="_blank" rel="noreferrer" className="block rounded-md border border-gray-200 p-2 hover:border-gray-400">
                    {MOSTRA_FOTO.test(a.tipo) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={href} alt={a.nome} loading="lazy" className="h-32 w-full rounded object-cover" />
                    ) : (
                      <span className="flex h-32 items-center justify-center rounded bg-surface-card text-ink-muted">{a.tipo.split("/")[1]?.toUpperCase() || "Arquivo"}</span>
                    )}
                    <span className="mt-1 block truncate text-ink">{a.nome}</span>
                    <span className="block text-ink-muted">{tamanho(a.tamanho)}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
    </div>
  );
}

function Item({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <>
      <dt className="text-ink-muted">{rotulo}</dt>
      <dd className="whitespace-pre-wrap text-ink">{valor}</dd>
    </>
  );
}

function CpfDaEtiqueta({ api, mascara, temCpf }: { api: string; mascara: string | null; temCpf: boolean }) {
  const [cpf, setCpf] = useState("");
  const [erro, setErro] = useState("");
  return (
    <Card className="p-4">
      <h2 className="font-display text-base text-ink">CPF para a etiqueta</h2>
      {!temCpf ? (
        <p className="mt-3 text-sm text-ink-muted">Esta compra está sem CPF guardado. Grave em Ações, no botão Trocar CPF da compra.</p>
      ) : cpf ? (
        <>
          <CopiarTexto texto={cpf} />
          <Button type="button" variant="quiet" className="mt-2" onClick={() => setCpf("")}>
            Esconder
          </Button>
        </>
      ) : (
        <>
          <p className="mt-3 text-sm text-ink">{mascara}</p>
          <Button
            type="button"
            variant="secondary"
            className="mt-3"
            onClick={async () => {
              setErro("");
              const r = await fetch(`${api}/cpf`, { cache: "no-store" });
              const d = await r.json().catch(() => ({}));
              if (r.ok) setCpf(d.cpf);
              else setErro(d.error || "Não deu para mostrar o CPF.");
            }}
          >
            Mostrar CPF completo
          </Button>
        </>
      )}
      {erro && <Feedback tone="erro" className="mt-3">{erro}</Feedback>}
    </Card>
  );
}

function Acoes({ api, f, onMudou }: { api: string; f: Formulario; onMudou: () => void }) {
  const [msg, setMsg] = useState<{ tom: "erro" | "sucesso"; texto: string; link?: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [trocando, setTrocando] = useState(false);
  const [novoCpf, setNovoCpf] = useState("");

  async function pedir(caminho: string, corpo: object, ok: (d: { link?: string }) => { texto: string; link?: string }) {
    setOcupado(true);
    setMsg(null);
    try {
      const r = await fetch(`${api}/${caminho}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) setMsg({ tom: "erro", texto: d.error || "Não deu certo. Tente de novo." });
      else {
        setMsg({ tom: "sucesso", ...ok(d) });
        onMudou();
      }
    } catch {
      setMsg({ tom: "erro", texto: "Não deu certo. Tente de novo." });
    } finally {
      setOcupado(false);
      setNovoCpf("");
    }
  }

  return (
    <Card className="p-4">
      <h2 className="font-display text-base text-ink">Ações</h2>
      <div className="mt-3 grid gap-2">
        {f.estado === "enviada" && !f.travado && (
          <Button type="button" variant="secondary" disabled={ocupado} onClick={() => void pedir("liberar", {}, () => ({ texto: "Liberado. A cliente já pode corrigir pelo mesmo link." }))}>
            Liberar para a cliente corrigir
          </Button>
        )}
        <Button
          type="button"
          variant="secondary"
          disabled={ocupado}
          onClick={() => void pedir("link", {}, (d) => ({ texto: "Link novo criado. O anterior parou de abrir. Mande este:", link: d.link }))}
        >
          Gerar link novo
        </Button>
        {!f.travado &&
          (trocando ? (
            <form
              className="grid gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void pedir("liberar", { cpf: novoCpf, soCpf: true }, () => ({ texto: "CPF da compra gravado." })).then(() => setTrocando(false));
              }}
            >
              <input
                aria-label="CPF correto de quem comprou"
                className="w-full rounded-md border border-gray-300 bg-surface-card px-3 py-2 text-sm text-ink"
                placeholder="000.000.000-00"
                autoComplete="off"
                value={novoCpf}
                onChange={(e) => setNovoCpf(e.target.value.replace(/[^\d.\-]/g, "").slice(0, 14))}
              />
              <Button type="submit" disabled={ocupado || novoCpf.replace(/\D/g, "").length !== 11}>
                Gravar CPF
              </Button>
            </form>
          ) : (
            <Button type="button" variant="quiet" onClick={() => setTrocando(true)}>
              Trocar CPF da compra
            </Button>
          ))}
      </div>
      {msg && (
        <Feedback tone={msg.tom} className="mt-3" live>
          <p>{msg.texto}</p>
          {msg.link && <CopiarTexto texto={msg.link} />}
        </Feedback>
      )}
    </Card>
  );
}
