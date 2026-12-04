"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PastaHeader, usePastaCabecalho } from "@/components/pasta/PastaHeader";
import { Plus, Save, Trash2, X } from "lucide-react";
import { Button, IconButton } from "@/components/ui/Button";
import { DateField, fieldClass, fileInputClass, SelectField, TextField } from "@/components/ui/Field";
import { detectarFundoLogo } from "@/components/pasta/detectarFundoLogo";
import { FormSection } from "@/components/ui/Surface";
import { describeErrorOrigin, Feedback } from "@/components/ui/Status";

interface Equipamento { nome: string; marca: string; modelo: string; registro_anvisa: string }
interface ProdutoInsumo { nome: string; categoria: string; fabricante: string; registro_anvisa: string; uso: string }
interface Funcionario { nome: string; funcao: string; conselho: string }
interface ResponsavelTecnico { nome: string; profissao: string; conselho: string; setor: string }
interface Terceirizado { servico: string; razao_social: string; cnpj: string }

interface FormData {
  clienteNomeFantasia: string;
  clienteRazaoSocial: string;
  clienteCnpj: string;
  clienteEndereco: string;
  clienteCidade: string;
  clienteEstado: string;
  clienteEstadoExtenso: string;
  clienteTelefone: string;
  clienteEmail: string;
  clienteHorario: string;
  clienteProprietarioNome: string;
  clienteRtNome: string;
  clienteRtProfissao: string;
  clienteRtConselho: string;
  clienteResponsaveisTecnicos: ResponsavelTecnico[];
  clienteEstrutura: string;
  clienteMemorialDescritivoMbp: string;
  clienteServicos: string[];
  clienteFuncionarios: Funcionario[];
  clienteEquipamentos: Equipamento[];
  clienteProdutosInsumos: ProdutoInsumo[];
  clienteTerceirizados: Terceirizado[];
  clienteColetaRazao: string;
  clienteColetaCnpj: string;
  clienteResiduosA: string;
  clienteResiduosD: string;
  clienteResiduosE: string;
  clienteLogoBgHex: string;
  clienteInfoAdicionais: string;
  docElaborador: string;
  docMesExtenso: string;
  docAno: string;
  inicioProjeto: string;
  apreciacaoInicio: string;
  apreciacaoFim: string;
  entregaFinal: string;
  versaoPasta: string;
  linkDrive: string;
  linkOneDrive: string;
  senhaOneDrive: string;
}

// O banco guarda as datas de prazo ao meio-dia UTC; o input date quer AAAA-MM-DD.
function diaDoBanco(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : "";
}

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

/**
 * Editor de lista com colunas fixas. Todas as listas do cadastro têm a mesma
 * forma — registros planos de texto — e antes cada uma repetia o mesmo bloco de
 * input, handler e botão de remover, sem rótulo acessível em nenhum campo.
 */
function ListaEditavel<T extends object>({
  itens,
  campos,
  onChange,
  novoItem,
  rotuloAdicionar,
  rotuloItem,
  vazio,
  colunas = "sm:grid-cols-3",
}: {
  itens: T[];
  campos: Array<{ key: keyof T & string; label: string }>;
  onChange: (itens: T[]) => void;
  novoItem: () => T;
  rotuloAdicionar: string;
  rotuloItem: string;
  vazio?: string;
  colunas?: string;
}) {
  return (
    <div className="space-y-3">
      {itens.length === 0 && vazio && <p className="text-sm text-ink-muted">{vazio}</p>}
      {itens.map((item, index) => (
        <div key={index} className="flex items-start gap-2">
          <div className={`grid flex-1 gap-2 ${colunas}`}>
          {campos.map((campo) => (
            <input
              key={campo.key}
              type="text"
              value={(item[campo.key] as string) ?? ""}
              aria-label={`${campo.label} — ${rotuloItem} ${index + 1}`}
              placeholder={campo.label}
              onChange={(event) => {
                const atualizados = [...itens];
                atualizados[index] = { ...atualizados[index], [campo.key]: event.target.value };
                onChange(atualizados);
              }}
              className={fieldClass}
            />
          ))}
          </div>
          <IconButton
            label={`Remover ${rotuloItem} ${index + 1}`}
            icon={<Trash2 aria-hidden="true" />}
            tone="perigo"
            onClick={() => onChange(itens.filter((_, outro) => outro !== index))}
          />
        </div>
      ))}
      <Button variant="secondary" size="sm" icon={<Plus aria-hidden="true" />} onClick={() => onChange([...itens, novoItem()])}>
        {rotuloAdicionar}
      </Button>
    </div>
  );
}


function buildPatchPayload(form: FormData) {
  return {
    ...form,
    clienteServicos: JSON.stringify(form.clienteServicos),
    clienteResponsaveisTecnicos: JSON.stringify(form.clienteResponsaveisTecnicos),
    clienteFuncionarios: JSON.stringify(form.clienteFuncionarios),
    clienteEquipamentos: JSON.stringify(form.clienteEquipamentos),
    clienteProdutosInsumos: JSON.stringify(form.clienteProdutosInsumos),
    clienteTerceirizados: JSON.stringify(form.clienteTerceirizados),
  };
}

export default function EditarPasta() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [form, setForm] = useState<FormData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [fundoDetectado, setFundoDetectado] = useState<string | null | undefined>(undefined);
  const [novoServico, setNovoServico] = useState("");
  const [initialPayload, setInitialPayload] = useState("");
  const cabecalho = usePastaCabecalho(id);

  useEffect(() => {
    fetch(`/api/pastas/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error(`O banco não devolveu esta pasta (HTTP ${r.status}).`);
        return r.json();
      })
      .then((pasta) => {
        const nextForm = {
          clienteNomeFantasia: pasta.clienteNomeFantasia || "",
          clienteRazaoSocial: pasta.clienteRazaoSocial || "",
          clienteCnpj: pasta.clienteCnpj || "",
          clienteEndereco: pasta.clienteEndereco || "",
          clienteCidade: pasta.clienteCidade || "",
          clienteEstado: pasta.clienteEstado || "",
          clienteEstadoExtenso: pasta.clienteEstadoExtenso || "",
          clienteTelefone: pasta.clienteTelefone || "",
          clienteEmail: pasta.clienteEmail || "",
          clienteHorario: pasta.clienteHorario || "",
          clienteProprietarioNome: pasta.clienteProprietarioNome || "",
          clienteRtNome: pasta.clienteRtNome || "",
          clienteRtProfissao: pasta.clienteRtProfissao || "",
          clienteRtConselho: pasta.clienteRtConselho || "",
          clienteResponsaveisTecnicos: pasta.clienteResponsaveisTecnicos ? JSON.parse(pasta.clienteResponsaveisTecnicos) : [],
          clienteEstrutura: pasta.clienteEstrutura || "",
          clienteMemorialDescritivoMbp: pasta.clienteMemorialDescritivoMbp || "",
          clienteServicos: pasta.clienteServicos ? JSON.parse(pasta.clienteServicos) : [],
          clienteFuncionarios: pasta.clienteFuncionarios ? JSON.parse(pasta.clienteFuncionarios) : [],
          clienteEquipamentos: pasta.clienteEquipamentos ? JSON.parse(pasta.clienteEquipamentos) : [],
          clienteProdutosInsumos: pasta.clienteProdutosInsumos ? JSON.parse(pasta.clienteProdutosInsumos) : [],
          clienteTerceirizados: pasta.clienteTerceirizados ? JSON.parse(pasta.clienteTerceirizados) : [],
          clienteColetaRazao: pasta.clienteColetaRazao || "",
          clienteColetaCnpj: pasta.clienteColetaCnpj || "",
          clienteResiduosA: pasta.clienteResiduosA || "",
          clienteResiduosD: pasta.clienteResiduosD || "",
          clienteResiduosE: pasta.clienteResiduosE || "",
          clienteLogoBgHex: pasta.clienteLogoBgHex || "",
          clienteInfoAdicionais: pasta.clienteInfoAdicionais || "",
          docElaborador: pasta.docElaborador || "",
          docMesExtenso: pasta.docMesExtenso || "",
          docAno: pasta.docAno || "",
          inicioProjeto: diaDoBanco(pasta.inicioProjeto),
          apreciacaoInicio: diaDoBanco(pasta.apreciacaoInicio),
          apreciacaoFim: diaDoBanco(pasta.apreciacaoFim),
          entregaFinal: diaDoBanco(pasta.entregaFinal),
          versaoPasta: pasta.versaoPasta || "",
          linkDrive: pasta.linkDrive || "",
          linkOneDrive: pasta.linkOneDrive || "",
          senhaOneDrive: pasta.senhaOneDrive || "",
        };
        setForm(nextForm);
        setInitialPayload(JSON.stringify(buildPatchPayload(nextForm)));
      })
      .catch((error: unknown) => {
        setLoadError(
          error instanceof Error ? error.message : "Não foi possível carregar a pasta do banco."
        );
      });
  }, [id]);

  function set(key: keyof FormData, value: unknown) {
    setForm((f) => (f ? { ...f, [key]: value } : f));
  }

  async function handleSave() {
    if (!form) return;
    setSaving(true);
    setSaveError("");

    const payload = buildPatchPayload(form);
    const dadosAlterados = JSON.stringify(payload) !== initialPayload || !!logoFile;
    const response = await fetch(`/api/pastas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setSaveError(data.error || "O banco recusou os dados da pasta.");
      setSaving(false);
      return;
    }

    if (logoFile) {
      const fd = new FormData();
      fd.append("logo", logoFile);
      const logoResponse = await fetch(`/api/pastas/${id}/logo`, { method: "POST", body: fd });
      if (!logoResponse.ok) {
        const data = await logoResponse.json().catch(() => ({}));
        setSaveError(data.error || "Dados salvos, mas a logo não foi gravada.");
        setSaving(false);
        return;
      }
    }

    const confirmResponse = await fetch(`/api/pastas/${id}`);
    if (confirmResponse.ok) {
      const updated = await confirmResponse.json();
      const memorialSalvo = updated.clienteMemorialDescritivoMbp || "";
      if ((form.clienteMemorialDescritivoMbp || "") !== memorialSalvo) {
        setSaveError("O memorial não confirmou persistência no banco. Verifique a migração da coluna clienteMemorialDescritivoMbp.");
        setSaving(false);
        return;
      }
      if (logoFile && !updated.clienteLogoPath) {
        setSaveError("A logo foi enviada, mas o caminho não ficou salvo na pasta.");
        setSaving(false);
        return;
      }
    }

    if (!confirmResponse.ok) {
      setSaveError("Dados salvos, mas o banco não confirmou a persistência.");
      setSaving(false);
      return;
    }

    setSaving(false);
    router.push(`/pasta/${id}/processar${dadosAlterados ? "?regenerar=dados" : ""}`);
  }

  const topo = (
    <PastaHeader id={id} nome={cabecalho ? cabecalho.nome : undefined} status={cabecalho?.status} meta={cabecalho?.local || undefined} />
  );

  if (loadError) {
    return (
      <div className="mx-auto max-w-[80rem]">
        {topo}
        <Feedback tone="erro" title={describeErrorOrigin(loadError).rotulo} live>
          {loadError} Atualize a página para tentar novamente.
        </Feedback>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="mx-auto max-w-[80rem]">
        {topo}
        <p className="text-sm text-ink-muted">Carregando cadastro...</p>
      </div>
    );
  }

  const hexValido = /^#?[0-9a-fA-F]{6}$/.test(form.clienteLogoBgHex.trim());
  const hexNormalizado = form.clienteLogoBgHex.trim().startsWith("#")
    ? form.clienteLogoBgHex.trim()
    : `#${form.clienteLogoBgHex.trim()}`;

  return (
    <div className="mx-auto max-w-[80rem]">
      {topo}
      <div>

        <div aria-live="polite">
          {saveError && (
            <Feedback tone="erro" title={describeErrorOrigin(saveError).rotulo} className="mb-6">
              {saveError}
            </Feedback>
          )}
        </div>

        <div className="grid items-start gap-6 xl:grid-cols-2">
          <FormSection title="Estabelecimento" className="xl:col-span-2">
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField label="Nome fantasia" value={form.clienteNomeFantasia} onChange={(v) => set("clienteNomeFantasia", v)} />
              <TextField label="Razão social" value={form.clienteRazaoSocial} onChange={(v) => set("clienteRazaoSocial", v)} />
              <TextField label="CNPJ" value={form.clienteCnpj} onChange={(v) => set("clienteCnpj", v)} />
              <TextField label="Telefone" value={form.clienteTelefone} onChange={(v) => set("clienteTelefone", v)} />
              <TextField label="E-mail" value={form.clienteEmail} onChange={(v) => set("clienteEmail", v)} />
              <TextField label="Horário de funcionamento" value={form.clienteHorario} onChange={(v) => set("clienteHorario", v)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem_6rem_12rem]">
              <TextField label="Endereço completo" value={form.clienteEndereco} onChange={(v) => set("clienteEndereco", v)} />
              <TextField label="Cidade" value={form.clienteCidade} onChange={(v) => set("clienteCidade", v)} />
              <TextField label="UF" value={form.clienteEstado} onChange={(v) => set("clienteEstado", v)} />
              <TextField label="Estado por extenso" value={form.clienteEstadoExtenso} onChange={(v) => set("clienteEstadoExtenso", v)} />
            </div>
          </FormSection>

          <FormSection title="Responsável técnico" className="xl:col-span-2">
            <div className="grid gap-4 sm:grid-cols-4">
              <TextField label="Proprietário" value={form.clienteProprietarioNome} onChange={(v) => set("clienteProprietarioNome", v)} />
              <TextField label="Nome" value={form.clienteRtNome} onChange={(v) => set("clienteRtNome", v)} />
              <TextField label="Profissão" value={form.clienteRtProfissao} onChange={(v) => set("clienteRtProfissao", v)} />
              <TextField label="Conselho" placeholder="COREN-PA 920468" value={form.clienteRtConselho} onChange={(v) => set("clienteRtConselho", v)} />
            </div>
          </FormSection>

          <FormSection title="Responsáveis técnicos por setor" className="xl:col-span-2">
            <ListaEditavel<ResponsavelTecnico>
              itens={form.clienteResponsaveisTecnicos}
              campos={[
                { key: "setor", label: "Setor ou área" },
                { key: "nome", label: "Nome" },
                { key: "profissao", label: "Profissão" },
                { key: "conselho", label: "Conselho ou registro" },
              ]}
              colunas="sm:grid-cols-2 lg:grid-cols-4"
              onChange={(itens) => set("clienteResponsaveisTecnicos", itens)}
              novoItem={() => ({ nome: "", profissao: "", conselho: "", setor: "" })}
              rotuloAdicionar="Adicionar responsável por setor"
              rotuloItem="responsável por setor"
              vazio="Nenhum responsável por setor cadastrado."
            />
          </FormSection>

          <FormSection title="Estrutura física">
            <TextField
              label="Descrição da estrutura física"
              value={form.clienteEstrutura}
              onChange={(v) => set("clienteEstrutura", v)}
              multiline
            />
          </FormSection>

          <FormSection title="Serviços">
            <ul className="space-y-2">
              {form.clienteServicos.map((servico, index) => (
                <li key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={servico}
                    aria-label={`Serviço ${index + 1}`}
                    onChange={(event) => {
                      const atualizados = [...form.clienteServicos];
                      atualizados[index] = event.target.value;
                      set("clienteServicos", atualizados);
                    }}
                    className={fieldClass}
                  />
                  <IconButton
                    label={`Remover serviço ${index + 1}`}
                    icon={<Trash2 aria-hidden="true" />}
                    tone="perigo"
                    onClick={() => set("clienteServicos", form.clienteServicos.filter((_, outro) => outro !== index))}
                  />
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <input
                type="text"
                value={novoServico}
                aria-label="Novo serviço"
                placeholder="Novo serviço"
                onChange={(event) => setNovoServico(event.target.value)}
                className={fieldClass}
              />
              <Button
                variant="secondary"
                icon={<Plus aria-hidden="true" />}
                onClick={() => {
                  if (novoServico.trim()) {
                    set("clienteServicos", [...form.clienteServicos, novoServico.trim()]);
                    setNovoServico("");
                  }
                }}
              >
                Adicionar
              </Button>
            </div>
          </FormSection>

          <FormSection title="Memorial descritivo do MBP" className="xl:col-span-2">
            <TextField
              label="Memorial descritivo"
              value={form.clienteMemorialDescritivoMbp}
              onChange={(v) => set("clienteMemorialDescritivoMbp", v)}
              multiline
              rows={12}
              className="min-h-[18rem]"
            />
          </FormSection>

          <FormSection title="Funcionários" className="xl:col-span-2">
            <ListaEditavel<Funcionario>
              itens={form.clienteFuncionarios}
              campos={[
                { key: "nome", label: "Nome" },
                { key: "funcao", label: "Função" },
                { key: "conselho", label: "Conselho ou registro" },
              ]}
              colunas="sm:grid-cols-2 lg:grid-cols-3"
              onChange={(itens) => set("clienteFuncionarios", itens)}
              novoItem={() => ({ nome: "", funcao: "", conselho: "" })}
              rotuloAdicionar="Adicionar funcionário"
              rotuloItem="funcionário"
              vazio="Nenhum funcionário cadastrado."
            />
          </FormSection>

          <FormSection title="Equipamentos" className="xl:col-span-2">
            <ListaEditavel<Equipamento>
              itens={form.clienteEquipamentos}
              campos={[
                { key: "nome", label: "Nome" },
                { key: "marca", label: "Marca" },
                { key: "modelo", label: "Modelo" },
                { key: "registro_anvisa", label: "Registro ANVISA" },
              ]}
              colunas="sm:grid-cols-2 lg:grid-cols-4"
              onChange={(itens) => set("clienteEquipamentos", itens)}
              novoItem={() => ({ nome: "", marca: "", modelo: "", registro_anvisa: "" })}
              rotuloAdicionar="Adicionar equipamento"
              rotuloItem="equipamento"
              vazio="Nenhum equipamento cadastrado."
            />
          </FormSection>

          <FormSection title="Produtos, insumos, medicamentos e cosméticos" className="xl:col-span-2">
            <ListaEditavel<ProdutoInsumo>
              itens={form.clienteProdutosInsumos}
              campos={[
                { key: "nome", label: "Nome" },
                { key: "categoria", label: "Tipo" },
                { key: "fabricante", label: "Fabricante" },
                { key: "registro_anvisa", label: "Registro ANVISA" },
                { key: "uso", label: "Uso ou procedimento" },
              ]}
              colunas="sm:grid-cols-2 lg:grid-cols-3"
              onChange={(itens) => set("clienteProdutosInsumos", itens)}
              novoItem={() => ({ nome: "", categoria: "", fabricante: "", registro_anvisa: "", uso: "" })}
              rotuloAdicionar="Adicionar produto ou insumo"
              rotuloItem="produto"
              vazio="Nenhum produto ou insumo cadastrado."
            />
          </FormSection>

          <FormSection title="Serviços terceirizados" className="xl:col-span-2">
            <ListaEditavel<Terceirizado>
              itens={form.clienteTerceirizados}
              campos={[
                { key: "servico", label: "Serviço" },
                { key: "razao_social", label: "Razão social" },
                { key: "cnpj", label: "CNPJ" },
              ]}
              colunas="sm:grid-cols-2 lg:grid-cols-3"
              onChange={(itens) => set("clienteTerceirizados", itens)}
              novoItem={() => ({ servico: "", razao_social: "", cnpj: "" })}
              rotuloAdicionar="Adicionar terceirizado"
              rotuloItem="terceirizado"
              vazio="Nenhum serviço terceirizado cadastrado."
            />
          </FormSection>

          <FormSection title="Empresa de coleta de resíduos">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Razão social" value={form.clienteColetaRazao} onChange={(v) => set("clienteColetaRazao", v)} />
              <TextField label="CNPJ" value={form.clienteColetaCnpj} onChange={(v) => set("clienteColetaCnpj", v)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField label="Grupo A (kg/mês)" value={form.clienteResiduosA} onChange={(v) => set("clienteResiduosA", v)} />
              <TextField label="Grupo D (kg/mês)" value={form.clienteResiduosD} onChange={(v) => set("clienteResiduosD", v)} />
              <TextField label="Grupo E (kg/mês)" value={form.clienteResiduosE} onChange={(v) => set("clienteResiduosE", v)} />
            </div>
          </FormSection>

          <FormSection title="Prazos da pasta">
            <div className="grid gap-4 sm:grid-cols-2">
              <DateField label="Início do projeto" value={form.inicioProjeto} onChange={(v) => set("inicioProjeto", v)} />
              <DateField label="Apreciação: início" value={form.apreciacaoInicio} onChange={(v) => set("apreciacaoInicio", v)} />
              <DateField label="Apreciação: fim" value={form.apreciacaoFim} onChange={(v) => set("apreciacaoFim", v)} />
              <DateField label="Entrega final" value={form.entregaFinal} onChange={(v) => set("entregaFinal", v)} />
            </div>
            <TextField
              label="Versão da pasta"
              placeholder="Digital + Colorida"
              value={form.versaoPasta}
              onChange={(v) => set("versaoPasta", v)}
            />
          </FormSection>

          <FormSection title="Links da pasta">
            <TextField
              label="Pasta digital da cliente (Google Drive)"
              placeholder="https://drive.google.com/drive/folders/..."
              value={form.linkDrive}
              onChange={(v) => set("linkDrive", v)}
            />
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_16rem]">
              <TextField
                label="Pasta dos PDFs (OneDrive)"
                placeholder="https://..."
                value={form.linkOneDrive}
                onChange={(v) => set("linkOneDrive", v)}
              />
              <TextField
                label="Senha do link do OneDrive"
                value={form.senhaOneDrive}
                onChange={(v) => set("senhaOneDrive", v)}
              />
            </div>
          </FormSection>

          <FormSection title="Dados do documento">
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField label="Elaborador" value={form.docElaborador} onChange={(v) => set("docElaborador", v)} />
              <SelectField
                label="Mês por extenso"
                value={form.docMesExtenso}
                onChange={(v) => set("docMesExtenso", v)}
                options={[{ value: "", label: "— automático —" }, ...MESES.map((mes) => ({ value: mes, label: mes }))]}
              />
              <TextField label="Ano" value={form.docAno} onChange={(v) => set("docAno", v)} />
            </div>
          </FormSection>

          <FormSection title="Logo do cliente">
            <div>
              <label htmlFor="logo-cliente" className="mb-1.5 block text-sm font-semibold text-ink">
                Arquivo da logo (.png ou .jpg)
              </label>
              <input
                id="logo-cliente"
                type="file"
                accept=".png,.jpg,.jpeg"
                onChange={(event) => {
                  const arquivo = event.target.files?.[0] || null;
                  setLogoFile(arquivo);
                  setFundoDetectado(undefined);
                  if (!arquivo) return;
                  void detectarFundoLogo(arquivo).then((hex) => {
                    setFundoDetectado(hex);
                    if (hex) set("clienteLogoBgHex", hex);
                  });
                }}
                className={fileInputClass}
              />
              {logoFile && (
                <p className="mt-2 text-sm text-ink-muted">
                  Nova logo: <span className="font-semibold text-ink">{logoFile.name}</span>
                  {fundoDetectado && ` · fundo ${fundoDetectado}`}
                  {fundoDetectado === null && " · fundo sem cor única"}
                </p>
              )}
            </div>

            <div className="border-t border-gray-200 pt-4">
              <label htmlFor="logo-bg-hex" className="mb-1.5 block text-sm font-semibold text-ink">
                Cor de fundo da logo (opcional)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="color"
                  value={hexValido ? hexNormalizado : "#1b4332"}
                  onChange={(event) => set("clienteLogoBgHex", event.target.value)}
                  className="h-11 w-14 cursor-pointer rounded-lg border border-gray-300 bg-surface-card p-1 shadow-sm"
                  aria-label="Seletor de cor de fundo da logo"
                />
                <input
                  id="logo-bg-hex"
                  type="text"
                  value={form.clienteLogoBgHex}
                  onChange={(event) => set("clienteLogoBgHex", event.target.value)}
                  placeholder="#1B4332"
                  className={`${fieldClass} max-w-[11rem]`}
                />
                {form.clienteLogoBgHex.trim() && (
                  <Button variant="quiet" icon={<X aria-hidden="true" />} onClick={() => set("clienteLogoBgHex", "")}>
                    Limpar cor
                  </Button>
                )}
              </div>
            </div>
          </FormSection>

          <FormSection title="Informações adicionais">
            <TextField
              label="Complementos"
              value={form.clienteInfoAdicionais}
              onChange={(v) => set("clienteInfoAdicionais", v)}
              multiline
            />
          </FormSection>

        </div>

        <div className="page-band brand-dark sticky bottom-4 z-10 mt-6 flex items-center justify-end gap-3 rounded-xl bg-band px-6 py-3 shadow-lg">
          <Button
            icon={<Save aria-hidden="true" />}
            onClick={() => {
              void handleSave();
            }}
            disabled={saving}
          >
            {saving ? "Salvando..." : "Salvar e ir para a geração"}
          </Button>
        </div>
      </div>
    </div>
  );
}
