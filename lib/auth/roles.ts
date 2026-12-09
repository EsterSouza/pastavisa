/** Papéis do app. Iguais nos dois provedores de login. */
export const ROLES = ["admin", "operador"] as const;
export type UserRole = (typeof ROLES)[number];

export function isRole(value: unknown): value is UserRole {
  return ROLES.some((role) => role === value);
}
