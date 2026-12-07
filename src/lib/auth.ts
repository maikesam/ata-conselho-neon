import { Usuario } from "@/types";

const AUTH_KEY = "ata_escola_auth_user";

export function getStoredUser(): Usuario | null {
  if (typeof window === "undefined") return null;
  const data = localStorage.getItem(AUTH_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data) as Usuario;
  } catch {
    return null;
  }
}

export function setStoredUser(user: Usuario): void {
  if (typeof window === "undefined") return;
  // Armazena apenas metadados mínimos de sessão para renderização da UI (sem hashes ou segredos)
  const minimalUser: Usuario = {
    id: String(user.id),
    nome: String(user.nome),
    email: String(user.email),
    perfil: user.perfil === "ADMIN" ? "ADMIN" : "PROFESSOR",
    ativo: Boolean(user.ativo),
  };
  localStorage.setItem(AUTH_KEY, JSON.stringify(minimalUser));
}

export function clearStoredUser(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(AUTH_KEY);
}
