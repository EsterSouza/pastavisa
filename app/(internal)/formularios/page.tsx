"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Field";
import { Feedback, StatusBadge } from "@/components/ui/Status";
import { Card, EmptyState, PageHeader } from "@/components/ui/Surface";
import { VERSOES_PASTA } from "@/lib/formulario/opcoes";
import { CopiarTexto } from "./CopiarTexto";
import { dataHora, TOM_DA_SITUACAO } from "./situacao";

type Item = { id: string; nome: string | null; email: string | null; versao: string | null; situacao: string; atualizadoEm: string; enviadoEm: string | null };

/** Formulários da Pasta Personalizada: criar o link de cada compra e acompanhar as respostas. */
export default function Formularios() {
  const [itens, setItens] = useState<Item[] | null>(null);
  const [erro, setErro] = useState("");

  async function carregar() {
    try {
      const r = await fetch("/api/formularios", { cache: "no-store" });
      if (!r.ok) throw new Error();
      setItens((await r.json()).formularios);
    } catch {
      setErro("Não deu para carregar os formulários.");
    }
  }
  useEffect(() => {
    void carregar();
  }, []);

  return (
    <div className="grid gap-6">
      <PageHeader title="Formulários" description="Crie o link de cada compra e leia o que a cliente enviou." />
      <NovoLink onCriado={carregar} />
      {erro && <Feedback tone="erro">{erro}</Feedback>}
      {!itens && !erro && <p className="text-sm text-ink-muted">Carregando…</p>}
      {itens && !itens.length && <EmptyState title="Nenhum formulário ainda" description="Crie o primeiro link acima." />}
      {itens && itens.length > 0 && (
        <Card className="p-4">
          <table className="w-full text-sm">
            <thead className="text-left text-ink-muted">
              <tr>
                <th className="py-2 font-normal">Cliente</th>
                <th className="py-2 font-normal">Versão</th>
                <th className="py-2 font-normal">Situação</th>
                <th className="py-2 font-normal">Enviado em</th>
                <th className="py-2 font-normal">Última mudança</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 border-t border-gray-200">
              {itens.map((f) => (
                <tr key={f.id}>
                  <td className="py-2.5">
                    <Link href={`/formularios/${f.id}`} className="font-semibold text-ink underline-offset-2 hover:underline">
                      {f.nome || "Sem nome"}
                    </Link>
                    {f.email && <span className="block text-ink-muted">{f.email}</span>}
                  </td>
                  <td className="py-2.5 text-ink">{f.versao}</td>
                  <td className="py-2.5">
                    <StatusBadge tone={TOM_DA_SITUACAO[f.situacao] ?? "neutro"}>{f.situacao}</StatusBadge>
                  </td>
                  <td className="py-2.5 text-ink">{dataHora(f.enviadoEm)}</td>
                  <td className="py-2.5 text-ink-muted">{dataHora(f.atualizadoEm)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

function NovoLink({ onCriado }: { onCriado: () => void }) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [versao, setVersao] = useState(VERSOES_PASTA[0][0]);
  const [cpf, setCpf] = useState("");
  const [criando, setCriando] = useState(false);
  const [msg, setMsg] = useState<{ tom: "erro" | "sucesso"; texto: string; link?: string } | null>(null);

  async function criar() {
    setCriando(true);
    setMsg(null);
    try {
      const r = await fetch("/api/formularios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, email, versao, cpf }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setMsg({ tom: "erro", texto: d.error || "Não deu para criar o link." });
        return;
      }
      setMsg({ tom: "sucesso", texto: `Link criado. Vale até ${dataHora(d.expiraEm)}. Copie e mande para a cliente:`, link: d.link });
      setNome("");
      setEmail("");
      setCpf("");
      onCriado();
    } catch {
      setMsg({ tom: "erro", texto: "Não deu para criar o link." });
    } finally {
      setCriando(false);
    }
  }

  return (
    <Card className="p-4 sm:p-5">
      <h2 className="font-display text-base text-ink">Novo link para uma compra</h2>
      <p className="mt-1 text-sm text-ink-muted">Cada cliente recebe um link só dela. O CPF fica cifrado e a cliente vê só dois dígitos.</p>
      <form
        className="mt-4 grid gap-4 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!criando) void criar();
        }}
      >
        <TextField label="Nome de quem comprou" value={nome} onChange={setNome} />
        <TextField label="E-mail da compra" value={email} onChange={setEmail} />
        <SelectField label="Versão comprada" value={versao} onChange={setVersao} options={VERSOES_PASTA.map(([v]) => ({ value: v, label: v }))} />
        <TextField label="CPF de quem comprou" value={cpf} onChange={(v) => setCpf(v.replace(/[^\d.\-]/g, "").slice(0, 14))} placeholder="000.000.000-00" hint="Usado na etiqueta de envio e para a cliente corrigir depois de 24 horas." />
        <div className="md:col-span-2">
          <Button type="submit" disabled={criando || !nome.trim()}>
            {criando ? "Criando…" : "Criar link"}
          </Button>
        </div>
      </form>
      {msg && (
        <Feedback tone={msg.tom} className="mt-4" live>
          <p>{msg.texto}</p>
          {msg.link && <CopiarTexto texto={msg.link} />}
        </Feedback>
      )}
    </Card>
  );
}
