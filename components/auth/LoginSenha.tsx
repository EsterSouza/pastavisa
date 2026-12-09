"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn, TriangleAlert } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/Button";
import { fieldClass } from "@/components/ui/Field";
import { safeNextPath } from "@/lib/auth/next-path";

/** Login do Supabase Auth: e-mail e senha no próprio app (AUTH_PROVIDER=supabase, o padrão). */
export function LoginSenha() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        setError("E-mail ou senha inválidos.");
        return;
      }

      const nextPath = safeNextPath(new URLSearchParams(window.location.search).get("next"));
      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Não foi possível entrar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="m-auto grid w-full max-w-4xl overflow-hidden rounded-xl border border-gray-200 bg-surface-card shadow-lg md:grid-cols-[0.9fr_1.1fr]">
      <div className="brand-dark flex flex-col justify-between gap-10 bg-band p-10 text-brand-on-dark">
        <BrandLogo surface="dark" priority />
        <p className="font-display text-4xl leading-tight">Pasta Sanitária</p>
      </div>

      <form onSubmit={handleSubmit} className="p-10">
        <h1 className="mb-8 font-display text-2xl text-ink">Entrar</h1>

        <div className="space-y-5">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-ink">E-mail</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-describedby={error ? "login-error" : undefined}
              className={`${fieldClass} min-h-11`}
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-ink">Senha</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-describedby={error ? "login-error" : undefined}
              className={`${fieldClass} min-h-11`}
              required
            />
          </div>

          {error && (
            <p id="login-error" role="alert" className="flex items-center gap-2 rounded-lg bg-status-danger-soft px-3 py-2 text-sm font-semibold text-status-danger ring-1 ring-inset ring-status-danger/30">
              <TriangleAlert aria-hidden="true" className="h-4 w-4 shrink-0" />
              {error}
            </p>
          )}

          <Button type="submit" icon={<LogIn aria-hidden="true" />} disabled={loading} className="w-full">
            {loading ? "Entrando..." : "Entrar"}
          </Button>
        </div>
      </form>
    </section>
  );
}
