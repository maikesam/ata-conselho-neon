import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getDb } from "@/lib/db";
import {
  deleteAluno,
  deleteConselho,
  deleteDisciplina,
  deleteTurma,
  deleteUsuario,
  getConsolidatedAta,
  getDefaultDisciplinas,
  getFullBackup,
  getInitialData,
  getInitialDataForProfessor,
  getSystemInfo,
  getTeacherAta,
  hasProfessorPermission,
  importDatasetToNeon,
  importFotosLote,
  loginUsuario,
  migrarAlunos,
  resetPassword,
  resetSystem,
  saveAluno,
  saveAtaEntries,
  saveConselho,
  saveDisciplina,
  savePermissoes,
  saveSystemInfo,
  saveTurma,
  saveUsuario,
  setDefaultDisciplinas,
  toggleUsuarioAtivo,
} from "@/lib/ata-db";
import {
  clearSessionCookie,
  getVerifiedSession,
  setSessionCookie,
} from "@/lib/session";
import {
  clearErrorLogs,
  listErrorLogs,
  recordErrorLogSafe,
  toggleErrorLogResolved,
} from "@/lib/logs-db";
import { Usuario } from "@/types";

let dynamicScriptUrl = process.env.GOOGLE_SCRIPT_URL || "";

const ADMIN_ONLY_ACTIONS = new Set([
  "GET_SHEETS_CONFIG",
  "GET_CODE_GS",
  "SAVE_SHEETS_URL",
  "TEST_SHEETS_CONNECTION",
  "GET_EXPORT_URL",
  "GET_SHEETS_MODELS",
  "SETUP_SHEETS",
  "SAVE_DISCIPLINA",
  "DELETE_DISCIPLINA",
  "SET_DEFAULT_DISCIPLINAS",
  "GET_DEFAULT_DISCIPLINAS",
  "SAVE_TURMA",
  "DELETE_TURMA",
  "IMPORT_ALUNOS",
  "IMPORT_FOTOS_LOTE",
  "MOVE_ALUNOS",
  "COPY_ALUNOS",
  "SAVE_ALUNO",
  "DELETE_ALUNO",
  "SAVE_PROFESSOR",
  "SAVE_USUARIO",
  "TOGGLE_USUARIO_ATIVO",
  "TOGGLE_PROFESSOR_ATIVO",
  "DELETE_PROFESSOR",
  "DELETE_USUARIO",
  "SAVE_CONSELHO",
  "DELETE_CONSELHO",
  "SAVE_PERMISSOES",
  "GET_CONSOLIDATED_ATA",
  "GET_FULL_BACKUP",
  "RESTORE_BACKUP",
  "IMPORT_FROM_SHEETS",
  "LOAD_DATABASE_FROM_SHEETS",
  "LOAD_DATABASE",
  "SYNC_DATABASE_TO_SHEETS",
  "SYNC_DATABASE",
  "RESET_SYSTEM",
  "GET_ERROR_LOGS",
  "TOGGLE_ERROR_LOG_RESOLVED",
  "CLEAR_ERROR_LOGS",
  "SAVE_SYSTEM_INFO",
]);

function isValidScriptUrl(url: string): boolean {
  const clean = String(url || "").trim();
  return Boolean(clean && clean.startsWith("http") && !clean.includes("SEU_SCRIPT_ID_AQUI"));
}

function updateEnvLocalGoogleScriptUrl(cleanUrl: string): void {
  const envPath = path.join(process.cwd(), ".env.local");
  let existingLines: string[] = [];
  if (fs.existsSync(envPath)) {
    existingLines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  }
  let updated = false;
  const nextLines = existingLines.map((line) => {
    if (/^\s*GOOGLE_SCRIPT_URL\s*=/.test(line)) {
      updated = true;
      return `GOOGLE_SCRIPT_URL=${cleanUrl}`;
    }
    return line;
  });
  if (!updated) {
    if (nextLines.length > 0 && nextLines[nextLines.length - 1] !== "") {
      nextLines.push("");
    }
    nextLines.push("# URL da implantação do Google Apps Script (Web App)");
    nextLines.push(`GOOGLE_SCRIPT_URL=${cleanUrl}`);
  }
  fs.writeFileSync(envPath, nextLines.join("\n"), "utf8");
}

async function callGoogleAppsScript(
  targetUrl: string,
  payload: Record<string, any>,
  timeoutMs = 35000
): Promise<{ ok: boolean; data?: any; message?: string }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(targetUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "follow",
      cache: "no-store",
      signal: controller.signal,
    });

    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    const rawText = await res.text();
    const trimmed = rawText.trim();

    const isHtmlResponse =
      contentType.includes("text/html") ||
      /^<(?:!doctype|html|head|body|script)/i.test(trimmed);

    if (isHtmlResponse) {
      const lowerHtml = trimmed.toLowerCase();
      const isLoginOrAuthPage =
        lowerHtml.includes("accounts.google.com") ||
        lowerHtml.includes("servicelogin") ||
        lowerHtml.includes("fazer login") ||
        lowerHtml.includes("sign in") ||
        lowerHtml.includes("authorization");

      return {
        ok: false,
        message: isLoginOrAuthPage
          ? "O Google Apps Script retornou uma página de login/autorização (HTML) em vez de JSON. Na implantação do Web App, defina 'Quem tem acesso' como 'Qualquer pessoa' e confirme se a URL termina com /exec."
          : `O Google Apps Script retornou HTML (HTTP ${res.status}) em vez de JSON. Verifique se o Web App foi implantado corretamente com o código atualizado e se a URL termina com /exec.`,
      };
    }

    if (!trimmed) {
      return {
        ok: false,
        message: `O Google Apps Script retornou uma resposta vazia (HTTP ${res.status}).`,
      };
    }

    let parsed: any = null;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return {
        ok: false,
        message:
          "O Google Apps Script retornou uma resposta em formato inválido (não-JSON). Verifique a implantação do Web App e tente novamente.",
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        message:
          parsed?.message ||
          `Erro HTTP ${res.status} ao comunicar com o Google Apps Script.`,
      };
    }

    if (!parsed || typeof parsed !== "object") {
      return {
        ok: false,
        message: "O Google Apps Script retornou uma resposta JSON inválida.",
      };
    }

    return { ok: true, data: parsed };
  } catch (err: any) {
    const isAbort = err?.name === "AbortError";
    return {
      ok: false,
      message: isAbort
        ? `Tempo limite excedido (${Math.round(timeoutMs / 1000)}s) ao comunicar com o Google Apps Script. Tente novamente em alguns instantes.`
        : "Falha de comunicação com o serviço do Google Apps Script.",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function POST(req: NextRequest) {
  let currentAction = "";
  let currentSession: Usuario | null = null;
  try {
    const body = await req.json();
    const action = String(body?.action || "").trim();
    currentAction = action;
    const activeUrl = String(dynamicScriptUrl || process.env.GOOGLE_SCRIPT_URL || "").trim();

    if (!action) {
      return NextResponse.json(
        { success: false, message: "Ação não informada." },
        { status: 400 }
      );
    }

    // =========================================================================
    // AÇÕES PÚBLICAS (PING, LOGIN, LOGOUT)
    // =========================================================================
    if (action === "PING") {
      const sql = getDb();
      await sql`SELECT 1 AS ok`;
      return NextResponse.json({
        success: true,
        message: "Serviço operacional.",
        timestamp: new Date().toISOString(),
      });
    }

    if (action === "LOGOUT") {
      const res = NextResponse.json({ success: true, message: "Sessão encerrada." });
      clearSessionCookie(res);
      return res;
    }

    if (action === "LOGIN") {
      const result = await loginUsuario(body.email, body.senha);
      if (!result.success || !result.user) {
        return NextResponse.json(result, { status: 401 });
      }
      const res = NextResponse.json(result);
      setSessionCookie(res, result.user);
      return res;
    }

    // =========================================================================
    // VERIFICAÇÃO OBRIGATÓRIA DE SESSÃO AUTENTICADA NO SERVIDOR
    // =========================================================================
    const session = await getVerifiedSession(req);
    currentSession = session;
    if (!session) {
      const res = NextResponse.json(
        {
          success: false,
          unauthorized: true,
          message: "Sessão expirada ou não autenticada. Faça login novamente.",
        },
        { status: 401 }
      );
      clearSessionCookie(res);
      return res;
    }

    if (action === "GET_SESSION") {
      return NextResponse.json({ success: true, user: session });
    }

    // =========================================================================
    // CONTROLE DE ACESSO POR PERFIL (ADMIN vs PROFESSOR)
    // =========================================================================
    if (ADMIN_ONLY_ACTIONS.has(action) && session.perfil !== "ADMIN") {
      return NextResponse.json(
        {
          success: false,
          message: "Acesso negado. Esta operação é restrita à Coordenação Pedagógica (ADMIN).",
        },
        { status: 403 }
      );
    }

    switch (action) {
      // =========================================================================
      // 1. CONFIGURAÇÃO E CONECTIVIDADE (ADMIN)
      // =========================================================================
      case "GET_SHEETS_CONFIG": {
        const isConfigured = isValidScriptUrl(activeUrl);
        const hasDatabase = Boolean(String(process.env.DATABASE_URL || "").trim());
        return NextResponse.json({
          success: true,
          scriptUrl: activeUrl,
          isConfigured,
          hasDatabase,
          mode: hasDatabase ? "NEON_POSTGRES" : "UNCONFIGURED",
        });
      }

      case "GET_CODE_GS": {
        try {
          const codePath = path.join(process.cwd(), "google-apps-script", "Code.gs");
          const code = fs.readFileSync(codePath, "utf8");
          return NextResponse.json({ success: true, code });
        } catch {
          return NextResponse.json({
            success: false,
            message: "Arquivo Code.gs não encontrado no servidor.",
          });
        }
      }

      case "SAVE_SHEETS_URL": {
        const cleanUrl = String(body.scriptUrl || "").trim();
        dynamicScriptUrl = cleanUrl;
        process.env.GOOGLE_SCRIPT_URL = cleanUrl;
        try {
          updateEnvLocalGoogleScriptUrl(cleanUrl);
        } catch (err) {
          console.error("Erro ao atualizar GOOGLE_SCRIPT_URL no .env.local:", err);
        }
        return NextResponse.json({
          success: true,
          message: cleanUrl
            ? "URL da Planilha Google salva para importação/exportação!"
            : "URL da Planilha Google removida. O sistema continua operando normalmente com o banco de dados.",
          scriptUrl: cleanUrl,
        });
      }

      case "TEST_SHEETS_CONNECTION": {
        const targetUrl = String(body.scriptUrl || activeUrl).trim();
        if (!isValidScriptUrl(targetUrl)) {
          return NextResponse.json({
            success: false,
            message: "Informe uma URL válida do Google Apps Script (iniciando com https://) para testar.",
          });
        }

        const startTime = Date.now();
        const result = await callGoogleAppsScript(targetUrl, { action: "PING" }, 30000);
        const latencyMs = Date.now() - startTime;

        if (!result.ok) {
          return NextResponse.json({ success: false, message: result.message });
        }

        const data = result.data;
        if (data && data.success) {
          return NextResponse.json({
            success: true,
            message: `Conexão bem-sucedida com a Planilha Google! (${latencyMs}ms)`,
            latencyMs,
            data,
            exportUrl: data.exportUrl,
            spreadsheetUrl: data.spreadsheetUrl,
            spreadsheetId: data.spreadsheetId,
          });
        }
        return NextResponse.json({
          success: false,
          message: data?.message || "O serviço da planilha respondeu mas retornou mensagem de erro.",
        });
      }

      case "GET_EXPORT_URL": {
        const targetUrl = String(body.scriptUrl || activeUrl).trim();
        if (!isValidScriptUrl(targetUrl)) {
          return NextResponse.json({
            success: false,
            message: "Nenhuma URL de planilha Google configurada.",
          });
        }

        const result = await callGoogleAppsScript(targetUrl, { action: "GET_EXPORT_URL" });
        if (!result.ok) {
          return NextResponse.json({ success: false, message: result.message });
        }

        const exportData = result.data;
        return NextResponse.json({
          success: Boolean(exportData?.success),
          exportUrl: exportData?.exportUrl || "",
          spreadsheetUrl: exportData?.spreadsheetUrl || "",
          spreadsheetId: exportData?.spreadsheetId || "",
          message: exportData?.message || "",
        });
      }

      case "GET_SHEETS_MODELS": {
        const targetUrl = String(body.scriptUrl || activeUrl).trim();
        if (isValidScriptUrl(targetUrl)) {
          const result = await callGoogleAppsScript(targetUrl, { action: "GET_SHEETS_MODELS" });
          if (!result.ok) {
            return NextResponse.json({ success: false, message: result.message });
          }
          const resData = result.data;
          if (resData && resData.success && Array.isArray(resData.models)) {
            return NextResponse.json(resData);
          }
          return NextResponse.json({
            success: false,
            message: resData?.message || "Não foi possível listar os modelos da Planilha Google.",
          });
        }
        return NextResponse.json({
          success: false,
          message: "Nenhuma URL do Google Apps Script configurada.",
        });
      }

      case "SETUP_SHEETS": {
        await getInitialData();
        return NextResponse.json({
          success: true,
          message: "Banco de dados PostgreSQL (Neon) verificado com sucesso!",
        });
      }

      // =========================================================================
      // 2. DADOS INICIAIS (ESCOPO SEPARADO POR PERFIL)
      // =========================================================================
      case "GET_INITIAL_DATA": {
        if (session.perfil === "ADMIN") {
          const data = await getInitialData();
          return NextResponse.json({ success: true, data });
        }
        const data = await getInitialDataForProfessor(session.id);
        return NextResponse.json({ success: true, data });
      }

      // =========================================================================
      // 3. CRUD DISCIPLINAS (ADMIN)
      // =========================================================================
      case "SAVE_DISCIPLINA": {
        const res = await saveDisciplina(body.data || {});
        return NextResponse.json(res);
      }

      case "DELETE_DISCIPLINA": {
        const res = await deleteDisciplina(String(body.id || ""));
        return NextResponse.json(res);
      }

      case "SET_DEFAULT_DISCIPLINAS": {
        const discs = body.disciplinas;
        if (!discs || !Array.isArray(discs) || discs.length === 0) {
          return NextResponse.json({
            success: false,
            message: "Nenhuma disciplina enviada para definir como padrão.",
          });
        }
        const res = await setDefaultDisciplinas(discs);
        return NextResponse.json(res);
      }

      case "GET_DEFAULT_DISCIPLINAS": {
        const disciplinasPadrao = await getDefaultDisciplinas();
        return NextResponse.json({
          success: true,
          data: { disciplinasPadrao },
        });
      }

      // =========================================================================
      // 4. CRUD TURMAS E ALUNOS (ADMIN)
      // =========================================================================
      case "SAVE_TURMA": {
        const res = await saveTurma(body.turma || {}, body.alunos);
        return NextResponse.json(res);
      }

      case "DELETE_TURMA": {
        const res = await deleteTurma(String(body.id || ""));
        return NextResponse.json(res);
      }

      case "IMPORT_ALUNOS": {
        const turmaId = String(body.turmaId || body.turma?.id || "").trim();
        if (!turmaId || !Array.isArray(body.alunos)) {
          return NextResponse.json({
            success: false,
            message: "Informe a turma e a lista de alunos para importação.",
          });
        }
        const existing = await getInitialData();
        const turma = existing.turmas.find((t) => t.id === turmaId);
        if (!turma) {
          return NextResponse.json({ success: false, message: "Turma não encontrada." });
        }
        const res = await saveTurma(turma, body.alunos);
        return NextResponse.json(res);
      }

      case "IMPORT_FOTOS_LOTE": {
        const res = await importFotosLote({
          turmaId: body.turmaId ? String(body.turmaId) : undefined,
          texto: body.texto ? String(body.texto) : "",
        });
        return NextResponse.json(res);
      }

      case "MOVE_ALUNOS":
      case "COPY_ALUNOS": {
        const res = await migrarAlunos({
          modo: action === "COPY_ALUNOS" ? "COPY" : "MOVE",
          alunoIds: Array.isArray(body.alunoIds) ? body.alunoIds : [],
          turmaOrigemId: String(body.turmaOrigemId || ""),
          turmaDestinoId: String(body.turmaDestinoId || ""),
          numeracao: body.numeracao === "FINAL" ? "FINAL" : "ALFABETICA",
        });
        return NextResponse.json(res);
      }

      case "SAVE_ALUNO": {
        const res = await saveAluno(body.data || body.aluno || {});
        return NextResponse.json(res);
      }

      case "DELETE_ALUNO": {
        const res = await deleteAluno(String(body.id || ""));
        return NextResponse.json(res);
      }

      // =========================================================================
      // 5. CRUD USUÁRIOS / PROFESSORES E SENHAS
      // =========================================================================
      case "SAVE_PROFESSOR": {
        const res = await saveUsuario(body.data || {}, "PROFESSOR");
        return NextResponse.json(res);
      }

      case "SAVE_USUARIO": {
        const res = await saveUsuario(body.data || {});
        return NextResponse.json(res);
      }

      case "TOGGLE_USUARIO_ATIVO":
      case "TOGGLE_PROFESSOR_ATIVO": {
        const res = await toggleUsuarioAtivo(String(body.id || ""), body.ativo);
        return NextResponse.json(res);
      }

      case "DELETE_PROFESSOR":
      case "DELETE_USUARIO": {
        const res = await deleteUsuario(String(body.id || ""));
        return NextResponse.json(res);
      }

      case "RESET_PASSWORD": {
        const targetId = String(body.usuarioId || "").trim();
        if (session.perfil !== "ADMIN") {
          if (targetId !== session.id) {
            return NextResponse.json(
              { success: false, message: "Você só tem permissão para alterar a própria senha." },
              { status: 403 }
            );
          }
          if (!body.senhaAtual || String(body.senhaAtual).trim() === "") {
            return NextResponse.json(
              { success: false, message: "Informe sua senha atual para alterá-la." },
              { status: 400 }
            );
          }
        }
        const res = await resetPassword(
          targetId,
          String(body.novaSenha || ""),
          body.senhaAtual
        );
        return NextResponse.json(res);
      }

      // =========================================================================
      // 6. CRUD CONSELHOS E PERMISSÕES (ADMIN)
      // =========================================================================
      case "SAVE_CONSELHO": {
        const res = await saveConselho(body.data || {});
        return NextResponse.json(res);
      }

      case "DELETE_CONSELHO": {
        const res = await deleteConselho(String(body.id || ""));
        return NextResponse.json(res);
      }

      case "SAVE_PERMISSOES": {
        const res = await savePermissoes(
          body.permissoes || [],
          body.usuarioId,
          body.conselhoId
        );
        return NextResponse.json(res);
      }

      // =========================================================================
      // 7. LANÇAMENTO E CONSOLIDAÇÃO DA ATA
      // =========================================================================
      case "GET_TEACHER_ATA": {
        const conselhoId = String(body.conselhoId || "").trim();
        const disciplinaId = String(body.disciplinaId || "").trim();

        if (session.perfil !== "ADMIN") {
          const permitido = await hasProfessorPermission(session.id, conselhoId, disciplinaId);
          if (!permitido) {
            return NextResponse.json(
              {
                success: false,
                message: "Você não possui permissão ativa para acessar esta turma/disciplina.",
              },
              { status: 403 }
            );
          }
        }

        const res = await getTeacherAta(conselhoId, disciplinaId);
        return NextResponse.json(res);
      }

      case "SAVE_ATA_ENTRIES": {
        const conselhoId = String(body.conselhoId || "").trim();
        const disciplinaId = String(body.disciplinaId || "").trim();

        if (session.perfil !== "ADMIN") {
          const permitido = await hasProfessorPermission(session.id, conselhoId, disciplinaId);
          if (!permitido) {
            return NextResponse.json(
              {
                success: false,
                message: "Você não possui permissão ativa para salvar apontamentos nesta turma/disciplina.",
              },
              { status: 403 }
            );
          }
        }

        // Usa estritamente session.id do usuário autenticado no servidor
        const res = await saveAtaEntries(
          conselhoId,
          disciplinaId,
          session.id,
          body.registros || []
        );
        return NextResponse.json(res);
      }

      case "GET_CONSOLIDATED_ATA": {
        const res = await getConsolidatedAta(
          String(body.conselhoId || ""),
          body.turmaId ? String(body.turmaId) : undefined
        );
        return NextResponse.json(res);
      }

      // =========================================================================
      // 8. BACKUP JSON, RESTAURAÇÃO E MIGRAÇÃO DO GOOGLE SHEETS PARA NEON (ADMIN)
      // =========================================================================
      case "GET_FULL_BACKUP": {
        const backupData = await getFullBackup();
        return NextResponse.json({
          success: true,
          data: backupData,
        });
      }

      case "RESTORE_BACKUP": {
        const payload = body.data || body.backup;
        if (!payload || typeof payload !== "object") {
          return NextResponse.json({
            success: false,
            message: "Arquivo de backup JSON inválido ou vazio.",
          });
        }
        const res = await importDatasetToNeon(payload);
        if (!res.success) {
          return NextResponse.json(res);
        }
        return NextResponse.json({
          success: true,
          message: `Backup restaurado com sucesso no PostgreSQL (Neon)! (${res.contagens?.disciplinas ?? 0} disciplinas, ${res.contagens?.turmas ?? 0} turmas, ${res.contagens?.alunos ?? 0} alunos, ${res.contagens?.conselhos ?? 0} conselhos e ${res.contagens?.registros ?? 0} registros).`,
          data: res.data,
          contagens: res.contagens,
        });
      }

      case "IMPORT_FROM_SHEETS":
      case "LOAD_DATABASE_FROM_SHEETS":
      case "LOAD_DATABASE": {
        const targetUrl = String(body.scriptUrl || activeUrl).trim();
        if (!isValidScriptUrl(targetUrl)) {
          return NextResponse.json({
            success: false,
            message: "Nenhuma URL do Google Apps Script configurada para importar da Planilha Google.",
          });
        }

        const result = await callGoogleAppsScript(targetUrl, {
          action: "LOAD_DATABASE",
          modeloId: body.modeloId || "oficial",
        });

        if (!result.ok) {
          return NextResponse.json({
            success: false,
            message: `${result.message} Os dados atuais do PostgreSQL (Neon) foram preservados.`,
          });
        }

        const resData = result.data;
        if (!resData || !resData.success || !resData.data) {
          return NextResponse.json({
            success: false,
            message:
              resData?.message ||
              "A Planilha Google não retornou dados estruturados válidos.",
          });
        }

        const importRes = await importDatasetToNeon(resData.data);
        if (!importRes.success) {
          return NextResponse.json(importRes);
        }

        return NextResponse.json({
          success: true,
          message: `Dados importados da Planilha Google para o PostgreSQL (Neon) com sucesso! (${importRes.contagens?.disciplinas ?? 0} disciplinas, ${importRes.contagens?.turmas ?? 0} turmas, ${importRes.contagens?.alunos ?? 0} alunos, ${importRes.contagens?.professores ?? 0} professores).`,
          data: importRes.data,
          contagens: importRes.contagens,
        });
      }

      case "SYNC_DATABASE_TO_SHEETS":
      case "SYNC_DATABASE": {
        const targetUrl = String(body.scriptUrl || activeUrl).trim();
        if (!isValidScriptUrl(targetUrl)) {
          return NextResponse.json({
            success: false,
            message: "Configure uma URL válida do Google Apps Script para exportar para a Planilha Google.",
          });
        }

        const currentNeon = await getFullBackup();
        const payloadToSync =
          body.data && typeof body.data === "object" && Array.isArray(body.data.disciplinas)
            ? body.data
            : currentNeon;

        const result = await callGoogleAppsScript(targetUrl, {
          action: "SYNC_DATABASE",
          data: payloadToSync,
        });

        if (!result.ok || !result.data?.success) {
          return NextResponse.json({
            success: false,
            message:
              result.message ||
              result.data?.message ||
              "Erro ao exportar dados para a Planilha Google.",
          });
        }

        return NextResponse.json({
          success: true,
          message: "Dados do PostgreSQL (Neon) exportados com sucesso para a Planilha Google!",
          contagens: {
            disciplinas: (payloadToSync.disciplinas || []).length,
            turmas: (payloadToSync.turmas || []).length,
            alunos: (payloadToSync.alunos || []).length,
            professores: (payloadToSync.usuarios || []).filter((u: any) => u.perfil === "PROFESSOR")
              .length,
          },
        });
      }

      case "RESET_SYSTEM": {
        const res = await resetSystem();
        return NextResponse.json(res);
      }

      // =========================================================================
      // 9. MONITORAMENTO E REGISTRO DE ERROS / BUGS (NEON logs_erros)
      // =========================================================================
      case "LOG_ERROR": {
        const res = await recordErrorLogSafe({
          usuario: session,
          origem: String(body.origem || "FRONTEND_ERROR"),
          acaoOuRota: body.acaoOuRota ? String(body.acaoOuRota) : undefined,
          mensagem: String(body.mensagem || "Erro não especificado"),
          stackTrace: body.stackTrace ? String(body.stackTrace) : undefined,
          contexto: body.contexto,
          relatoUsuario: body.relatoUsuario ? String(body.relatoUsuario) : undefined,
        });
        return NextResponse.json({
          success: true,
          id: res.id,
          message: res.success
            ? "Registro enviado com sucesso! Obrigado por contribuir com a melhoria do sistema."
            : "Registro processado.",
        });
      }

      case "GET_ERROR_LOGS": {
        const logs = await listErrorLogs({
          limit: body.limit,
          filtroStatus: body.filtroStatus,
        });
        return NextResponse.json({ success: true, data: { logs } });
      }

      case "TOGGLE_ERROR_LOG_RESOLVED": {
        const res = await toggleErrorLogResolved(
          String(body.id || ""),
          body.resolvido
        );
        return NextResponse.json(res);
      }

      case "CLEAR_ERROR_LOGS": {
        const mode = body.mode === "todos" ? "todos" : "resolvidos";
        const res = await clearErrorLogs(mode);
        return NextResponse.json(res);
      }

      // =========================================================================
      // 10. INFORMAÇÕES DO SISTEMA ("SOBRE")
      // =========================================================================
      case "GET_SYSTEM_INFO": {
        const systemInfo = await getSystemInfo();
        return NextResponse.json({ success: true, data: systemInfo, systemInfo });
      }

      case "SAVE_SYSTEM_INFO": {
        const res = await saveSystemInfo(body.data || body);
        return NextResponse.json(res);
      }

      default:
        return NextResponse.json(
          {
            success: false,
            message: "Ação não reconhecida.",
          },
          { status: 400 }
        );
    }
  } catch (error: any) {
    console.error("Erro interno na API /api/sheets:", error);
    if (currentAction !== "LOG_ERROR") {
      await recordErrorLogSafe({
        usuario: currentSession,
        origem: "API_ERROR",
        acaoOuRota: currentAction || "/api/sheets",
        mensagem: error?.message || "Erro interno na API",
        stackTrace: error?.stack,
        contexto: { rota: "/api/sheets", action: currentAction || null },
      });
    }
    return NextResponse.json(
      {
        success: false,
        message: "Erro interno ao processar a solicitação. Tente novamente.",
      },
      { status: 500 }
    );
  }
}
