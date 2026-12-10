import crypto from "crypto";
import { ensureLogsTable, getDb } from "@/lib/db";
import { LogErro, OrigemLogErro, Usuario } from "@/types";

if (typeof window !== "undefined") {
  throw new Error("src/lib/logs-db.ts só pode ser executado no servidor.");
}

const VALID_ORIGINS = new Set<OrigemLogErro>([
  "FRONTEND_ERROR",
  "PROMISE_REJECTION",
  "API_ERROR",
  "USER_REPORT",
]);

const SENSITIVE_KEY_PATTERN =
  /senha|password|hash|secret|token|cookie|authorization|database_url|script_url|apikey|api_key/i;

function truncate(val: unknown, maxLen: number): string {
  const str = String(val ?? "").trim();
  if (!str) return "";
  return str.length > maxLen ? str.slice(0, maxLen) + "..." : str;
}

function redactTextSecrets(text: string): string {
  return text
    .replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, "[REDACTED_DB_URL]")
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED]");
}

function sanitizeContext(input: unknown, depth = 0): unknown {
  if (depth > 4) return "[MAX_DEPTH]";
  if (input === null || input === undefined) return null;
  if (typeof input === "string") return redactTextSecrets(truncate(input, 500));
  if (typeof input === "number" || typeof input === "boolean") return input;
  if (Array.isArray(input)) {
    return input.slice(0, 20).map((item) => sanitizeContext(item, depth + 1));
  }
  if (typeof input === "object") {
    const out: Record<string, unknown> = {};
    const entries = Object.entries(input as Record<string, unknown>).slice(0, 30);
    for (const [k, v] of entries) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = sanitizeContext(v, depth + 1);
      }
    }
    return out;
  }
  return String(input);
}

export interface CreateErrorLogInput {
  usuario?: Usuario | null;
  origem: string;
  acaoOuRota?: string;
  mensagem: string;
  stackTrace?: string;
  contexto?: unknown;
  relatoUsuario?: string;
}

/**
 * Grava um registro de erro/bug no Neon de forma segura e tolerante a falhas
 * (nunca lança erro para evitar cascata).
 */
export async function recordErrorLogSafe(
  input: CreateErrorLogInput
): Promise<{ success: boolean; id?: string }> {
  try {
    await ensureLogsTable();
    const sql = getDb();

    const origemUpper = String(input.origem || "FRONTEND_ERROR").toUpperCase() as OrigemLogErro;
    const origem: OrigemLogErro = VALID_ORIGINS.has(origemUpper)
      ? origemUpper
      : "FRONTEND_ERROR";

    const id = `err_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const mensagem = redactTextSecrets(truncate(input.mensagem || "Erro não especificado", 2000));
    const acaoOuRota = redactTextSecrets(truncate(input.acaoOuRota || "", 300)) || null;
    const stackTrace = redactTextSecrets(truncate(input.stackTrace || "", 8000)) || null;
    const relatoUsuario = redactTextSecrets(truncate(input.relatoUsuario || "", 2000)) || null;

    let contextoJsonStr: string | null = null;
    if (input.contexto !== undefined && input.contexto !== null) {
      const sanitized = sanitizeContext(input.contexto);
      const serialized = JSON.stringify(sanitized);
      contextoJsonStr = serialized.length > 4000 ? serialized.slice(0, 4000) : serialized;
    }

    const u = input.usuario;
    await sql`
      INSERT INTO logs_erros (
        id, usuario_id, usuario_nome, usuario_email, usuario_perfil,
        origem, acao_ou_rota, mensagem, stack_trace, contexto_json, relato_usuario, resolvido
      )
      VALUES (
        ${id},
        ${u?.id ? String(u.id) : null},
        ${u?.nome ? truncate(u.nome, 150) : null},
        ${u?.email ? truncate(u.email, 150) : null},
        ${u?.perfil ? String(u.perfil) : null},
        ${origem},
        ${acaoOuRota},
        ${mensagem},
        ${stackTrace},
        ${contextoJsonStr}::jsonb,
        ${relatoUsuario},
        false
      )
    `;

    return { success: true, id };
  } catch (err) {
    console.error("Falha silenciosa ao gravar em logs_erros:", err);
    return { success: false };
  }
}

export async function listErrorLogs(options?: {
  limit?: number;
  filtroStatus?: "todos" | "pendentes" | "resolvidos";
}): Promise<LogErro[]> {
  await ensureLogsTable();
  const sql = getDb();
  const limit = Math.min(Math.max(Number(options?.limit) || 100, 1), 300);
  const filtro = options?.filtroStatus || "todos";

  const rows =
    filtro === "pendentes"
      ? await sql`
          SELECT id, criado_em, usuario_id, usuario_nome, usuario_email, usuario_perfil,
                 origem, acao_ou_rota, mensagem, stack_trace, contexto_json, relato_usuario, resolvido
          FROM logs_erros
          WHERE resolvido = false
          ORDER BY criado_em DESC
          LIMIT ${limit}
        `
      : filtro === "resolvidos"
      ? await sql`
          SELECT id, criado_em, usuario_id, usuario_nome, usuario_email, usuario_perfil,
                 origem, acao_ou_rota, mensagem, stack_trace, contexto_json, relato_usuario, resolvido
          FROM logs_erros
          WHERE resolvido = true
          ORDER BY criado_em DESC
          LIMIT ${limit}
        `
      : await sql`
          SELECT id, criado_em, usuario_id, usuario_nome, usuario_email, usuario_perfil,
                 origem, acao_ou_rota, mensagem, stack_trace, contexto_json, relato_usuario, resolvido
          FROM logs_erros
          ORDER BY criado_em DESC
          LIMIT ${limit}
        `;

  return rows.map((r) => ({
    id: String(r.id),
    criado_em: r.criado_em ? new Date(r.criado_em).toISOString() : new Date().toISOString(),
    usuario_id: r.usuario_id ? String(r.usuario_id) : null,
    usuario_nome: r.usuario_nome ? String(r.usuario_nome) : null,
    usuario_email: r.usuario_email ? String(r.usuario_email) : null,
    usuario_perfil: r.usuario_perfil ? String(r.usuario_perfil) : null,
    origem: String(r.origem) as OrigemLogErro,
    acao_ou_rota: r.acao_ou_rota ? String(r.acao_ou_rota) : null,
    mensagem: String(r.mensagem || ""),
    stack_trace: r.stack_trace ? String(r.stack_trace) : null,
    contexto_json: r.contexto_json ?? null,
    relato_usuario: r.relato_usuario ? String(r.relato_usuario) : null,
    resolvido: Boolean(r.resolvido),
  }));
}

export async function toggleErrorLogResolved(id: string, resolvido?: boolean) {
  await ensureLogsTable();
  const sql = getDb();
  const rows = await sql`SELECT id, resolvido FROM logs_erros WHERE id = ${id} LIMIT 1`;
  if (rows.length === 0) {
    return { success: false, message: "Registro de log não encontrado." };
  }
  const next = resolvido !== undefined ? Boolean(resolvido) : !Boolean(rows[0].resolvido);
  await sql`UPDATE logs_erros SET resolvido = ${next} WHERE id = ${id}`;
  return { success: true, resolvido: next };
}

export async function clearErrorLogs(mode: "resolvidos" | "todos" = "resolvidos") {
  await ensureLogsTable();
  const sql = getDb();
  if (mode === "todos") {
    await sql`DELETE FROM logs_erros`;
    return { success: true, message: "Todos os logs foram removidos." };
  }
  await sql`DELETE FROM logs_erros WHERE resolvido = true`;
  return { success: true, message: "Logs resolvidos foram limpos com sucesso." };
}
