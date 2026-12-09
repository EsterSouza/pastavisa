"use client";

import { useEffect, useState } from "react";
import { LogIn, TriangleAlert } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { buttonClass } from "@/components/ui/Button";
import { safeNextPath } from "@/lib/auth/next-path";

const ERROS: Record<string, string> = {
  "sem-acesso": "Sua conta não tem acesso à Pasta Sanitária. Fale com a administração.",
  cancelado: "O login foi cancelado.",
  expirado: "O login demorou demais. Tente de novo.",
  falhou: "Não foi possível entrar. Tente novamente.",
};

/** Login pelo Keycloak (AUTH_PROVIDER=keycloak): a senha é digitada lá, não aqui. */
export function LoginKeycloak() {
  const [href, setHref] = useState("/api/auth/login");
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setHref(`/api/auth/login?next=${encodeURIComponent(safeNextPath(params.get("next")))}`);
    const erro = params.get("erro");
    if (erro) setError(ERROS[erro] || ERROS.falhou);
  }, []);

  return (
    <section className="m-auto grid w-full max-w-4xl overflow-hidden rounded-xl border border-gray-200 bg-surface-card shadow-lg md:grid-cols-[0.9fr_1.1fr]">
      <div className="brand-dark flex flex-col justify-between gap-10 bg-band p-10 text-brand-on-dark">
        <BrandLogo surface="dark" priority />
        <p className="font-display text-4xl leading-tight">Pasta Sanitária</p>
      </div>

      <div className="p-10">
        <h1 className="mb-3 font-display text-2xl text-ink">Entrar</h1>
        <p className="mb-8 text-sm text-ink-muted">O acesso é pela conta Treinavisa, a mesma dos outros sistemas.</p>

        <div className="space-y-5">
          {error && (
            <p id="login-error" role="alert" className="flex items-center gap-2 rounded-lg bg-status-danger-soft px-3 py-2 text-sm font-semibold text-status-danger ring-1 ring-inset ring-status-danger/30">
              <TriangleAlert aria-hidden="true" className="h-4 w-4 shrink-0" />
              {error}
            </p>
          )}

          {/* Navegação inteira de propósito: a rota responde com redirect para o Keycloak. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href={href} className={buttonClass("primary", "w-full")}>
            <LogIn aria-hidden="true" className="h-4 w-4" />
            Entrar com a conta Treinavisa
          </a>
        </div>
      </div>
    </section>
  );
}
