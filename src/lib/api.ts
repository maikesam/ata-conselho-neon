import { ApiResponse } from "@/types";
import { clearStoredUser } from "@/lib/auth";
import { reportError } from "@/lib/error-monitor";

export async function fetchApi<T = any>(action: string, payload: Record<string, any> = {}): Promise<ApiResponse<T>> {
  try {
    const res = await fetch("/api/sheets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action, ...payload }),
    });

    const data = await res.json().catch(() => null);

    if (res.status === 401 || data?.unauthorized) {
      if (action !== "LOGIN" && typeof window !== "undefined") {
        clearStoredUser();
        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
      }
      return (
        data || {
          success: false,
          message: "Sessão expirada ou não autenticada. Faça login novamente.",
        }
      );
    }

    if (!res.ok) {
      if (res.status >= 500 && action !== "LOG_ERROR" && action !== "LOGIN" && action !== "LOGOUT") {
        void reportError({
          origem: "API_ERROR",
          acaoOuRota: action,
          mensagem: data?.message || `Erro HTTP ${res.status} ao executar ação ${action}`,
          contexto: { httpStatus: res.status },
        });
      }
      return (
        data || {
          success: false,
          message: `Erro na requisição (${res.status}).`,
        }
      );
    }

    return data;
  } catch (error: any) {
    console.error(`Erro ao chamar ação ${action}:`, error);
    if (action !== "LOG_ERROR" && action !== "LOGIN" && action !== "LOGOUT") {
      void reportError({
        origem: "API_ERROR",
        acaoOuRota: action,
        mensagem: error?.message || `Falha de rede/comunicação na ação ${action}`,
        stackTrace: error?.stack,
      });
    }
    return {
      success: false,
      message: error?.message || "Erro de comunicação com o servidor",
    };
  }
}

export function formatarData(dataStr?: string | null): string {
  if (!dataStr) return "-";
  const raw = String(dataStr).trim();
  const datePart = raw.split("T")[0];
  const parts = datePart.split("-");
  if (parts.length === 3 && parts[0].length === 4) {
    const [ano, mes, dia] = parts;
    return `${dia}/${mes}/${ano}`;
  }
  const d = new Date(raw);
  if (!isNaN(d.getTime())) {
    return d.toLocaleDateString("pt-BR", { timeZone: "UTC" });
  }
  return "-";
}
