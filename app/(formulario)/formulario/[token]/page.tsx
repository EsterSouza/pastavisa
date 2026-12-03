import type { Metadata } from "next";
import { FormularioCliente } from "@/components/formulario/FormularioCliente";
import "../formulario.css";

export const metadata: Metadata = {
  title: "Formulário da Pasta Personalizada",
  robots: { index: false, follow: false },
};

/** Formulário da cliente (PV-037). Público: quem abre é o token do link. */
export default function FormularioPage({ params }: { params: { token: string } }) {
  return <FormularioCliente token={params.token} />;
}
