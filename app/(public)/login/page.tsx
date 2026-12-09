import { LoginKeycloak } from "@/components/auth/LoginKeycloak";
import { LoginSenha } from "@/components/auth/LoginSenha";
import { authProvider } from "@/lib/auth/provider";

// A tela depende de AUTH_PROVIDER, lida a cada pedido e não no build.
export const dynamic = "force-dynamic";

export default function LoginPage() {
  return authProvider() === "keycloak" ? <LoginKeycloak /> : <LoginSenha />;
}
