import { getStoredUser } from "@/lib/auth";
import { OrigemLogErro } from "@/types";

const DEDUP_WINDOW_MS = 10_000;
const recentErrors = new Map<string, number>();
let isReporting = false;

export interface ReportErrorParams {
  origem: OrigemLogErro;
  acaoOuRota?: string;
  mensagem: string;
  stackTrace?: string;
  contexto?: Record<string, unknown>;
  relatoUsuario?: string;
}

function extractScreenContext(): Record<string, unknown> {
  if (typeof window === "undefined") return {};
  const pathname = window.location.pathname || "";
  const search = window.location.search || "";
  const ctx: Record<string, unknown> = {
    rota: pathname + search,
    userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
    viewport: `${window.innerWidth}x${window.innerHeight}`,
  };

  // Extrai identificadores pedagógicos da URL sem incluir dados sensíveis
  const preencherMatch = pathname.match(/^\/professor\/preencher\/([^/]+)\/([^/]+)/);
  if (preencherMatch) {
    ctx.conselhoId = preencherMatch[1];
    ctx.disciplinaId = preencherMatch[2];
  }
  const ataMatch = pathname.match(/^\/admin\/ata\/([^/]+)/);
  if (ataMatch) {
    ctx.conselhoId = ataMatch[1];
  }

  if (search) {
    const params = new URLSearchParams(search);
    if (params.get("conselhoId")) ctx.conselhoId = params.get("conselhoId");
    if (params.get("profId")) ctx.profId = params.get("profId");
  }

  return ctx;
}

function isDuplicate(key: string): boolean {
  const now = Date.now();
  const prev = recentErrors.get(key);
  if (prev && now - prev < DEDUP_WINDOW_MS) {
    return true;
  }
  if (recentErrors.size > 50) {
    recentErrors.forEach((ts, k) => {
      if (now - ts >= DEDUP_WINDOW_MS) recentErrors.delete(k);
    });
  }
  recentErrors.set(key, now);
  return false;
}

export async function reportError(
  params: ReportErrorParams
): Promise<{ success: boolean; message?: string }> {
  if (typeof window === "undefined") return { success: false };

  const user = getStoredUser();
  if (!user) return { success: false };

  const mensagem = String(params.mensagem || "Erro não especificado").trim();
  const acaoOuRota = params.acaoOuRota || window.location.pathname;

  if (params.origem !== "USER_REPORT") {
    const dedupKey = `${params.origem}|${acaoOuRota}|${mensagem.slice(0, 120)}`;
    if (isDuplicate(dedupKey)) {
      return { success: true };
    }
  }

  if (isReporting && params.origem !== "USER_REPORT") {
    return { success: false };
  }

  isReporting = true;
  try {
    const contexto = {
      ...extractScreenContext(),
      ...(params.contexto || {}),
    };

    const res = await fetch("/api/sheets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({
        action: "LOG_ERROR",
        origem: params.origem,
        acaoOuRota,
        mensagem,
        stackTrace: params.stackTrace || undefined,
        contexto,
        relatoUsuario: params.relatoUsuario || undefined,
      }),
    });

    const data = await res.json().catch(() => null);
    return data || { success: res.ok };
  } catch {
    return { success: false, message: "Não foi possível enviar o relato no momento." };
  } finally {
    isReporting = false;
  }
}
