import { ApiResponse } from "@/types";

export async function fetchApi<T = any>(action: string, payload: Record<string, any> = {}): Promise<ApiResponse<T>> {
  try {
    const res = await fetch("/api/sheets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...payload }),
    });

    if (!res.ok) {
      throw new Error(`Erro na requisição: ${res.statusText}`);
    }

    return await res.json();
  } catch (error: any) {
    console.error(`Erro ao chamar ação ${action}:`, error);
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
