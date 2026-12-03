import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import {
  Disciplina, Turma, Aluno, Conselho, Usuario, Permissao, RegistroAta
} from "@/types";

let dynamicScriptUrl = process.env.GOOGLE_SCRIPT_URL || "";

// Arquivo de persistência local para garantir que os dados NUNCA sejam perdidos no modo local
const DB_FILE = path.join(process.cwd(), ".data", "local_db.json");

interface LocalDatabase {
  disciplinas: Disciplina[];
  turmas: Turma[];
  alunos: Aluno[];
  usuarios: (Usuario & { senha?: string })[];
  conselhos: Conselho[];
  permissoes: Permissao[];
  registros: RegistroAta[];
  defaultDisciplinas?: { nome: string; sigla: string; ordem: number }[];
}

function isValidScriptUrl(url: string): boolean {
  const clean = String(url || "").trim();
  return Boolean(clean && clean.startsWith("http") && !clean.includes("SEU_SCRIPT_ID_AQUI"));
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

    // Detecta explicitamente respostas HTML antes de tentar JSON.parse (ex.: página de login/permissão do Google)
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
        : `Falha de comunicação com o Google Apps Script: ${err?.message || "Erro de rede"}.`,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

// Base de dados inicial padrão caso o arquivo local ainda não exista
const initialMockDisciplinas: Disciplina[] = [
  { id: "disc_1", nome: "Artes", sigla: "ART", ordem: 1 },
  { id: "disc_2", nome: "Biologia", sigla: "BIO", ordem: 2 },
  { id: "disc_3", nome: "Matemática Aplicada", sigla: "M.AP", ordem: 3 },
  { id: "disc_4", nome: "Educação Física", sigla: "E.FI", ordem: 4 },
  { id: "disc_5", nome: "Ensino Religioso", sigla: "E.IN", ordem: 5 },
  { id: "disc_6", nome: "Filosofia", sigla: "FIL", ordem: 6 },
  { id: "disc_7", nome: "Física", sigla: "FIS", ordem: 7 },
  { id: "disc_8", nome: "Geografia", sigla: "GEO", ordem: 8 },
  { id: "disc_9", nome: "História", sigla: "HIS", ordem: 9 },
  { id: "disc_10", nome: "Língua Inglesa", sigla: "ING", ordem: 10 },
  { id: "disc_11", nome: "Língua Portuguesa", sigla: "POR", ordem: 11 },
  { id: "disc_12", nome: "Literatura", sigla: "LIT", ordem: 12 },
  { id: "disc_13", nome: "Matemática", sigla: "MAT", ordem: 13 },
  { id: "disc_14", nome: "Orientação Técnica", sigla: "O.TE", ordem: 14 },
  { id: "disc_15", nome: "Projeto de Vida", sigla: "P.VI", ordem: 15 },
  { id: "disc_16", nome: "Química", sigla: "QUIM", ordem: 16 },
  { id: "disc_17", nome: "Sociologia", sigla: "SOC", ordem: 17 },
];

const initialMockTurmas: Turma[] = [
  { id: "turma_1", nome: "1ª Série A - Ensino Médio", ano_letivo: 2026, etapa: "Ensino Médio" },
  { id: "turma_2", nome: "2ª Série B - Ensino Médio", ano_letivo: 2026, etapa: "Ensino Médio" },
];

const initialMockAlunos: Aluno[] = [
  { id: "aln_1", turma_id: "turma_1", numero_chamada: 1, nome_completo: "Ana Clara de Oliveira" },
  { id: "aln_2", turma_id: "turma_1", numero_chamada: 2, nome_completo: "Bruno dos Santos Lima" },
  { id: "aln_3", turma_id: "turma_1", numero_chamada: 3, nome_completo: "Carlos Eduardo Rocha" },
  { id: "aln_4", turma_id: "turma_1", numero_chamada: 4, nome_completo: "Daniela Ferreira Pinto" },
  { id: "aln_5", turma_id: "turma_1", numero_chamada: 5, nome_completo: "Eduardo Martins Souza" },
  { id: "aln_6", turma_id: "turma_1", numero_chamada: 6, nome_completo: "Fernanda Ribeiro Alves" },
  { id: "aln_7", turma_id: "turma_1", numero_chamada: 7, nome_completo: "Gabriel Ramos Costa" },
  { id: "aln_8", turma_id: "turma_1", numero_chamada: 8, nome_completo: "Helena Castro Silva" },
  { id: "aln_9", turma_id: "turma_1", numero_chamada: 9, nome_completo: "Igor Cavalcanti Neto" },
  { id: "aln_10", turma_id: "turma_1", numero_chamada: 10, nome_completo: "Julia Vasconcelos" },
  { id: "aln_11", turma_id: "turma_1", numero_chamada: 11, nome_completo: "Lucas Henrique Dias" },
  { id: "aln_12", turma_id: "turma_1", numero_chamada: 12, nome_completo: "Mariana Barbosa Cruz" },
];

const initialMockUsuarios: (Usuario & { senha?: string })[] = [
  { id: "usr_admin", nome: "Coordenação Pedagógica", email: "admin@escola.com", senha: "admin123", perfil: "ADMIN", ativo: true },
  { id: "usr_prof_santarosa", nome: "Professor", email: "professor@santarosa.com", senha: "1234", perfil: "PROFESSOR", ativo: true },
  { id: "usr_prof_demo", nome: "Professor Geral (Demonstração)", email: "professor@escola.com", senha: "prof123", perfil: "PROFESSOR", ativo: true },
  { id: "usr_prof_1", nome: "Prof. Marcos (Matemática / Física)", email: "marcos@escola.com", senha: "prof123", perfil: "PROFESSOR", ativo: true },
  { id: "usr_prof_2", nome: "Profa. Renata (Português / Literatura)", email: "renata@escola.com", senha: "prof123", perfil: "PROFESSOR", ativo: true },
  { id: "usr_prof_3", nome: "Prof. André (Biologia / Química)", email: "andre@escola.com", senha: "prof123", perfil: "PROFESSOR", ativo: true },
];

const initialMockConselhos: Conselho[] = [
  { id: "csl_1", titulo: "1º Trimestre - 1ª Série A", ano: 2026, trimestre: "1º Trimestre", turma_id: "turma_1", data_reuniao: "2026-04-15", status: "ABERTO" },
];

const initialMockPermissoes: Permissao[] = [
  { id: "perm_1", usuario_id: "usr_prof_1", conselho_id: "csl_1", disciplina_id: "disc_13", liberado: true },
  { id: "perm_2", usuario_id: "usr_prof_1", conselho_id: "csl_1", disciplina_id: "disc_7", liberado: true },
  { id: "perm_3", usuario_id: "usr_prof_2", conselho_id: "csl_1", disciplina_id: "disc_11", liberado: true },
  { id: "perm_4", usuario_id: "usr_prof_2", conselho_id: "csl_1", disciplina_id: "disc_12", liberado: true },
  { id: "perm_5", usuario_id: "usr_prof_3", conselho_id: "csl_1", disciplina_id: "disc_2", liberado: true },
  { id: "perm_6", usuario_id: "usr_prof_3", conselho_id: "csl_1", disciplina_id: "disc_16", liberado: true },
];

const initialMockRegistros: RegistroAta[] = [
  { id: "reg_1", conselho_id: "csl_1", aluno_id: "aln_3", disciplina_id: "disc_13", usuario_id: "usr_prof_1", dificuldade_aprendizagem: 1, problema_atitude: 1, irregularidade_frequencia: 0, media_abaixo_7: 1, atualizado_em: "2026-04-14T10:00:00Z" },
  { id: "reg_2", conselho_id: "csl_1", aluno_id: "aln_7", disciplina_id: "disc_13", usuario_id: "usr_prof_1", dificuldade_aprendizagem: 1, problema_atitude: 0, irregularidade_frequencia: 1, media_abaixo_7: 1, atualizado_em: "2026-04-14T10:05:00Z" },
  { id: "reg_3", conselho_id: "csl_1", aluno_id: "aln_3", disciplina_id: "disc_11", usuario_id: "usr_prof_2", dificuldade_aprendizagem: 0, problema_atitude: 1, irregularidade_frequencia: 0, media_abaixo_7: 0, atualizado_em: "2026-04-14T11:00:00Z" },
  { id: "reg_4", conselho_id: "csl_1", aluno_id: "aln_11", disciplina_id: "disc_11", usuario_id: "usr_prof_2", dificuldade_aprendizagem: 1, problema_atitude: 0, irregularidade_frequencia: 0, media_abaixo_7: 1, atualizado_em: "2026-04-14T11:15:00Z" },
  { id: "reg_5", conselho_id: "csl_1", aluno_id: "aln_7", disciplina_id: "disc_2", usuario_id: "usr_prof_3", dificuldade_aprendizagem: 0, problema_atitude: 0, irregularidade_frequencia: 1, media_abaixo_7: 0, atualizado_em: "2026-04-14T14:20:00Z" },
];

function getLocalDb(): LocalDatabase {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.disciplinas)) {
        return {
          disciplinas: parsed.disciplinas || [],
          turmas: parsed.turmas || [],
          alunos: parsed.alunos || [],
          usuarios: parsed.usuarios || [],
          conselhos: parsed.conselhos || [],
          permissoes: parsed.permissoes || [],
          registros: parsed.registros || [],
          defaultDisciplinas: Array.isArray(parsed.defaultDisciplinas) ? parsed.defaultDisciplinas : [],
        };
      }
    }
  } catch (err) {
    console.error("Erro ao ler DB_FILE:", err);
  }
  const initialDb: LocalDatabase = {
    disciplinas: [...initialMockDisciplinas],
    turmas: [...initialMockTurmas],
    alunos: [...initialMockAlunos],
    usuarios: [...initialMockUsuarios],
    conselhos: [...initialMockConselhos],
    permissoes: [...initialMockPermissoes],
    registros: [...initialMockRegistros],
    defaultDisciplinas: [],
  };
  saveLocalDb(initialDb);
  return initialDb;
}

function saveLocalDb(data: LocalDatabase): void {
  try {
    const dir = path.dirname(DB_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Erro ao salvar DB_FILE:", err);
  }
}

function mergeLocalPasswords(
  incomingUsers: (Usuario & { senha?: string })[],
  existingUsers: (Usuario & { senha?: string })[]
): (Usuario & { senha?: string })[] {
  const existingMap = new Map<string, Usuario & { senha?: string }>();
  existingUsers.forEach((u) => existingMap.set(String(u.id), u));
  return incomingUsers.map((u) => {
    const prev = existingMap.get(String(u.id));
    if (!u.senha && prev?.senha) {
      return { ...u, senha: prev.senha };
    }
    return u;
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;
    const activeUrl = String(dynamicScriptUrl || process.env.GOOGLE_SCRIPT_URL || "").trim();

    // =========================================================================
    // 1. AÇÕES DE GERENCIAMENTO DA PLANILHA GOOGLE E DO SISTEMA
    // =========================================================================

    if (action === "GET_SHEETS_CONFIG") {
      const isConfigured = isValidScriptUrl(activeUrl);
      return NextResponse.json({
        success: true,
        scriptUrl: activeUrl,
        isConfigured,
        mode: isConfigured ? "GOOGLE_SHEETS" : "LOCAL_MOCK",
      });
    }

    if (action === "GET_CODE_GS") {
      try {
        const codePath = path.join(process.cwd(), "google-apps-script", "Code.gs");
        const code = fs.readFileSync(codePath, "utf8");
        return NextResponse.json({ success: true, code });
      } catch {
        return NextResponse.json({ success: false, message: "Arquivo Code.gs não encontrado no servidor." });
      }
    }

    if (action === "SAVE_SHEETS_URL") {
      const cleanUrl = String(body.scriptUrl || "").trim();
      dynamicScriptUrl = cleanUrl;
      process.env.GOOGLE_SCRIPT_URL = cleanUrl;
      try {
        const envPath = path.join(process.cwd(), ".env.local");
        fs.writeFileSync(envPath, `# URL da implantação do Google Apps Script (Web App)\nGOOGLE_SCRIPT_URL=${cleanUrl}\n`, "utf8");
      } catch (err) {
        console.error("Erro ao escrever .env.local:", err);
      }
      return NextResponse.json({
        success: true,
        message: cleanUrl
          ? "URL da Planilha Google salva com sucesso!"
          : "URL removida. Sistema operando em modo local.",
        scriptUrl: cleanUrl,
      });
    }

    if (action === "TEST_SHEETS_CONNECTION") {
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

    if (action === "GET_EXPORT_URL") {
      const targetUrl = String(body.scriptUrl || activeUrl).trim();
      if (!isValidScriptUrl(targetUrl)) {
        return NextResponse.json({ success: false, message: "Nenhuma URL de planilha Google configurada." });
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

    if (action === "SET_DEFAULT_DISCIPLINAS") {
      const discs = body.disciplinas;
      if (!discs || !Array.isArray(discs) || discs.length === 0) {
        return NextResponse.json({ success: false, message: "Nenhuma disciplina enviada para definir como padrão." });
      }
      const normalized = discs.map((d: any, i: number) => ({
        nome: String(d.nome || "").trim(),
        sigla: String(d.sigla || "").trim().toUpperCase(),
        ordem: Number(d.ordem) || (i + 1),
      }));
      const currentLocal = getLocalDb();
      currentLocal.defaultDisciplinas = normalized;
      saveLocalDb(currentLocal);

      return NextResponse.json({
        success: true,
        message: `${normalized.length} disciplinas definidas como padrão do sistema! Elas serão restauradas automaticamente ao zerar.`,
      });
    }

    if (action === "GET_DEFAULT_DISCIPLINAS") {
      const currentLocal = getLocalDb();
      return NextResponse.json({
        success: true,
        data: { disciplinasPadrao: currentLocal.defaultDisciplinas || [] },
      });
    }

    // Salvar e Sincronizar o Banco de Dados Completo na Planilha Google
    if (action === "SYNC_DATABASE_TO_SHEETS" || action === "SYNC_DATABASE") {
      const targetUrl = String(body.scriptUrl || activeUrl).trim();
      const currentLocal = getLocalDb();

      let payloadToSync = body.data;
      if (!payloadToSync || typeof payloadToSync !== "object" || !Array.isArray(payloadToSync.disciplinas)) {
        payloadToSync = {
          disciplinas: currentLocal.disciplinas || [],
          turmas: currentLocal.turmas || [],
          alunos: currentLocal.alunos || [],
          usuarios: currentLocal.usuarios || [],
          conselhos: currentLocal.conselhos || [],
          permissoes: currentLocal.permissoes || [],
          registros: currentLocal.registros || [],
        };
      }

      // TRAVA DE SEGURANÇA: Impede que o sistema envie uma lista vazia e apague a planilha por engano
      if (
        (!payloadToSync.disciplinas || payloadToSync.disciplinas.length === 0) &&
        (currentLocal.disciplinas && currentLocal.disciplinas.length > 0)
      ) {
        return NextResponse.json({
          success: false,
          message: "Operação cancelada por segurança: o conjunto de disciplinas a ser enviado estava vazio. Seus dados locais foram protegidos.",
          data: currentLocal,
        });
      }

      const usuariosParaEnvio = Array.isArray(payloadToSync.usuarios) ? [...payloadToSync.usuarios] : [];
      if (!usuariosParaEnvio.some((u: any) => u.perfil === "ADMIN")) {
        usuariosParaEnvio.unshift({
          id: "usr_admin",
          nome: "Coordenação Pedagógica",
          email: "admin@escola.com",
          senha: "admin123",
          perfil: "ADMIN",
          ativo: true,
        });
      }
      const normalizedPayload = {
        ...payloadToSync,
        usuarios: usuariosParaEnvio,
      };

      if (isValidScriptUrl(targetUrl)) {
        const result = await callGoogleAppsScript(targetUrl, {
          action: "SYNC_DATABASE",
          data: normalizedPayload,
        });

        if (!result.ok) {
          return NextResponse.json({
            success: false,
            message: `${result.message} Os dados locais foram preservados intactos.`,
            data: currentLocal,
          });
        }

        const resData = result.data;
        if (resData && resData.success) {
          saveLocalDb({
            ...currentLocal,
            disciplinas: normalizedPayload.disciplinas || currentLocal.disciplinas,
            turmas: normalizedPayload.turmas || currentLocal.turmas,
            alunos: normalizedPayload.alunos || currentLocal.alunos,
            usuarios: mergeLocalPasswords(normalizedPayload.usuarios, currentLocal.usuarios),
            conselhos: normalizedPayload.conselhos || currentLocal.conselhos,
            permissoes: normalizedPayload.permissoes || currentLocal.permissoes,
            registros: Array.isArray(normalizedPayload.registros)
              ? normalizedPayload.registros
              : currentLocal.registros,
          });
          return NextResponse.json({
            success: true,
            message: "Banco de dados completo salvo e sincronizado com sucesso na sua Planilha Google!",
            data: normalizedPayload,
            contagens: {
              disciplinas: normalizedPayload.disciplinas.length,
              turmas: (normalizedPayload.turmas || []).length,
              alunos: (normalizedPayload.alunos || []).length,
              professores: usuariosParaEnvio.filter((u: any) => u.perfil === "PROFESSOR").length,
            },
          });
        }
        return NextResponse.json({
          success: false,
          message: resData?.message || "A planilha Google retornou erro ao sincronizar os dados.",
          data: currentLocal,
        });
      } else {
        saveLocalDb({
          ...currentLocal,
          disciplinas: normalizedPayload.disciplinas || currentLocal.disciplinas,
          turmas: normalizedPayload.turmas || currentLocal.turmas,
          alunos: normalizedPayload.alunos || currentLocal.alunos,
          usuarios: mergeLocalPasswords(normalizedPayload.usuarios, currentLocal.usuarios),
          conselhos: normalizedPayload.conselhos || currentLocal.conselhos,
          permissoes: normalizedPayload.permissoes || currentLocal.permissoes,
          registros: Array.isArray(normalizedPayload.registros)
            ? normalizedPayload.registros
            : currentLocal.registros,
        });
        return NextResponse.json({
          success: true,
          message: "Dados salvos com sucesso no banco de dados local!",
          data: normalizedPayload,
          contagens: {
            disciplinas: normalizedPayload.disciplinas.length,
            turmas: (normalizedPayload.turmas || []).length,
            alunos: (normalizedPayload.alunos || []).length,
            professores: usuariosParaEnvio.filter((u: any) => u.perfil === "PROFESSOR").length,
          },
        });
      }
    }

    if (action === "GET_SHEETS_MODELS") {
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

      const currentLocal = getLocalDb();
      return NextResponse.json({
        success: true,
        models: [
          {
            id: "oficial",
            nome: "Banco de Dados Local (Modo Offline)",
            descricao: `Dados locais: ${currentLocal.disciplinas.length} disciplinas, ${currentLocal.turmas.length} turma(s), ${currentLocal.alunos.length} aluno(s), ${currentLocal.usuarios.filter(u => u.perfil === "PROFESSOR").length} professor(es).`,
            contagens: {
              disciplinas: currentLocal.disciplinas.length,
              turmas: currentLocal.turmas.length,
              alunos: currentLocal.alunos.length,
              professores: currentLocal.usuarios.filter(u => u.perfil === "PROFESSOR").length,
              usuarios: currentLocal.usuarios.length,
            },
            isPadrao: true,
          },
        ],
        totalModelos: 1,
      });
    }

    if (action === "LOAD_DATABASE_FROM_SHEETS" || action === "LOAD_DATABASE") {
      const targetUrl = String(body.scriptUrl || activeUrl).trim();
      const currentLocal = getLocalDb();

      if (!isValidScriptUrl(targetUrl)) {
        return NextResponse.json({
          success: false,
          message: "Configure e salve a URL do Web App da Planilha Google antes de carregar os dados.",
        });
      }

      const result = await callGoogleAppsScript(targetUrl, {
        action: "LOAD_DATABASE",
        modeloId: body.modeloId || "oficial",
      });

      if (!result.ok) {
        return NextResponse.json({
          success: false,
          message: `${result.message} Seus dados locais foram preservados intactos.`,
        });
      }

      const resData = result.data;
      if (!resData || !resData.success || !resData.data) {
        return NextResponse.json({
          success: false,
          message: resData?.message || "A Planilha Google não retornou dados estruturados válidos. Seus dados locais foram preservados.",
        });
      }

      const incoming = resData.data;

      if (
        (!incoming.disciplinas || incoming.disciplinas.length === 0) &&
        (!incoming.turmas || incoming.turmas.length === 0) &&
        (!incoming.usuarios || incoming.usuarios.length === 0)
      ) {
        return NextResponse.json({
          success: false,
          message: "A Planilha Google retornou um banco de dados totalmente vazio. Os dados locais não foram substituídos por segurança.",
        });
      }

      const incomingUsuarios = Array.isArray(incoming.usuarios) ? [...incoming.usuarios] : [];
      if (!incomingUsuarios.some((u: any) => u.perfil === "ADMIN")) {
        incomingUsuarios.unshift({
          id: "usr_admin",
          nome: "Coordenação Pedagógica",
          email: "admin@escola.com",
          senha: "admin123",
          perfil: "ADMIN",
          ativo: true,
        });
      }

      const novoDb: LocalDatabase = {
        disciplinas: Array.isArray(incoming.disciplinas) && incoming.disciplinas.length > 0 ? incoming.disciplinas : currentLocal.disciplinas,
        turmas: Array.isArray(incoming.turmas) ? incoming.turmas : [],
        alunos: Array.isArray(incoming.alunos) ? incoming.alunos : [],
        usuarios: incomingUsuarios.length > 0
          ? mergeLocalPasswords(incomingUsuarios, currentLocal.usuarios)
          : currentLocal.usuarios,
        conselhos: Array.isArray(incoming.conselhos) ? incoming.conselhos : [],
        permissoes: Array.isArray(incoming.permissoes) ? incoming.permissoes : [],
        registros: Array.isArray(incoming.registros) ? incoming.registros : [],
        defaultDisciplinas: currentLocal.defaultDisciplinas,
      };

      saveLocalDb(novoDb);

      return NextResponse.json({
        success: true,
        message: "Dados importados da Planilha Google com sucesso para o sistema!",
        data: novoDb,
        contagens: {
          disciplinas: novoDb.disciplinas.length,
          turmas: novoDb.turmas.length,
          alunos: novoDb.alunos.length,
          professores: novoDb.usuarios.filter(u => u.perfil === "PROFESSOR").length,
          usuarios: novoDb.usuarios.length,
          conselhos: novoDb.conselhos.length,
        },
      });
    }

    // Exportação somente-leitura para gerar backup JSON sem sobrescrever a planilha
    if (action === "GET_FULL_BACKUP") {
      const targetUrl = String(body.scriptUrl || activeUrl).trim();
      if (isValidScriptUrl(targetUrl)) {
        const result = await callGoogleAppsScript(targetUrl, {
          action: "LOAD_DATABASE",
          modeloId: "oficial",
        });
        if (!result.ok) {
          return NextResponse.json({ success: false, message: result.message });
        }
        if (result.data?.success && result.data?.data) {
          return NextResponse.json({ success: true, data: result.data.data });
        }
        return NextResponse.json({
          success: false,
          message: result.data?.message || "Não foi possível obter os dados da Planilha Google para backup.",
        });
      }

      const currentLocal = getLocalDb();
      const safeUsuarios = (currentLocal.usuarios || []).map(({ senha: _, ...u }) => u);
      return NextResponse.json({
        success: true,
        data: {
          disciplinas: currentLocal.disciplinas,
          turmas: currentLocal.turmas,
          alunos: currentLocal.alunos,
          usuarios: safeUsuarios,
          conselhos: currentLocal.conselhos,
          permissoes: currentLocal.permissoes,
          registros: currentLocal.registros,
        },
      });
    }

    if (action === "RESET_SYSTEM") {
      const currentLocal = getLocalDb();
      const turmasRemovidas = currentLocal.turmas.length;
      const alunosRemovidos = currentLocal.alunos.length;
      const conselhosRemovidos = currentLocal.conselhos.length;
      const registrosRemovidos = currentLocal.registros.length;
      const savedDefaults = currentLocal.defaultDisciplinas || [];

      let novasDisciplinas = [...currentLocal.disciplinas];
      if (savedDefaults.length > 0) {
        novasDisciplinas = savedDefaults.map((d, i) => ({
          id: "disc_default_" + (i + 1) + "_" + Date.now(),
          nome: d.nome,
          sigla: d.sigla,
          ordem: d.ordem || (i + 1),
        }));
      }

      const novosUsuarios = currentLocal.usuarios.filter(u => u.perfil === "ADMIN" || u.perfil === "PROFESSOR");
      if (!novosUsuarios.some(u => u.perfil === "ADMIN")) {
        novosUsuarios.unshift({
          id: "usr_admin",
          nome: "Coordenação Pedagógica",
          email: "admin@escola.com",
          senha: "admin123",
          perfil: "ADMIN",
          ativo: true,
        });
      }

      const zeraDb: LocalDatabase = {
        disciplinas: novasDisciplinas,
        turmas: [],
        alunos: [],
        usuarios: novosUsuarios,
        conselhos: [],
        permissoes: [],
        registros: [],
        defaultDisciplinas: savedDefaults,
      };

      saveLocalDb(zeraDb);

      let sheetsMsg = "";
      if (isValidScriptUrl(activeUrl)) {
        const remoteRes = await callGoogleAppsScript(activeUrl, { action: "RESET_SYSTEM" });
        if (!remoteRes.ok || !remoteRes.data?.success) {
          return NextResponse.json({
            success: false,
            message: remoteRes.message || remoteRes.data?.message || "Erro ao zerar a Planilha Google remota.",
          });
        }
        if (savedDefaults.length > 0) {
          await callGoogleAppsScript(activeUrl, {
            action: "SYNC_DATABASE",
            data: { disciplinas: novasDisciplinas },
          });
        }
        sheetsMsg = " A Planilha Google remota também foi limpa com sucesso.";
      }

      const discMsg = savedDefaults.length > 0
        ? ` As ${novasDisciplinas.length} disciplinas padrão foram restauradas.`
        : ` Todas as ${novasDisciplinas.length} disciplinas cadastradas foram preservadas.`;

      return NextResponse.json({
        success: true,
        message: `Sistema zerado com sucesso! Foram removidas ${turmasRemovidas} turmas, ${alunosRemovidos} alunos, ${conselhosRemovidos} reuniões de conselho e ${registrosRemovidos} registros de atas.${discMsg} Os professores e o usuário de coordenador foram preservados com segurança.${sheetsMsg}`,
      });
    }

    // =========================================================================
    // 2. ENCAMINHAMENTO ESTRITO PARA O GOOGLE APPS SCRIPT (QUANDO CONECTADO)
    // Sem fallback para mock local nem backdoors quando a planilha está conectada
    // =========================================================================
    if (isValidScriptUrl(activeUrl)) {
      const result = await callGoogleAppsScript(activeUrl, body);
      if (!result.ok) {
        return NextResponse.json({
          success: false,
          message: result.message || "Falha ao comunicar com o Google Apps Script.",
        });
      }
      return NextResponse.json(result.data);
    }

    // =========================================================================
    // 3. MODO LOCAL (APENAS QUANDO NÃO HÁ GOOGLE_SCRIPT_URL CONFIGURADA)
    // =========================================================================
    switch (action) {
      case "PING": {
        return NextResponse.json({
          success: true,
          message: "Serviço local ativo (sem Planilha Google configurada).",
          timestamp: new Date().toISOString(),
        });
      }

      case "SETUP_SHEETS": {
        getLocalDb();
        return NextResponse.json({
          success: true,
          message: "Base local verificada com sucesso!",
        });
      }

      case "LOGIN": {
        const cleanEmail = String(body.email || "").trim().toLowerCase();
        const cleanSenha = String(body.senha || "").trim();
        const currentDb = getLocalDb();

        const user = (currentDb.usuarios || []).find(
          (u) =>
            String(u.email || "").trim().toLowerCase() === cleanEmail &&
            String(u.senha || "").trim() === cleanSenha
        );

        if (!user) {
          return NextResponse.json({ success: false, message: "E-mail ou senha incorretos." });
        }

        if (String(user.ativo).toUpperCase() === "FALSE") {
          return NextResponse.json({
            success: false,
            message: "Usuário inativo. Contate a coordenação pedagógica.",
          });
        }

        const { senha: _, ...safeUser } = user;
        return NextResponse.json({ success: true, user: safeUser });
      }

      case "GET_INITIAL_DATA": {
        const currentDb = getLocalDb();
        const safeUsers = (currentDb.usuarios || []).map(({ senha: _, ...u }) => u);
        const disciplinas = [...(currentDb.disciplinas || [])].sort(
          (a, b) => Number(a.ordem || 0) - Number(b.ordem || 0)
        );
        const alunos = [...(currentDb.alunos || [])].sort(
          (a, b) => Number(a.numero_chamada || 0) - Number(b.numero_chamada || 0)
        );
        return NextResponse.json({
          success: true,
          data: {
            disciplinas,
            turmas: currentDb.turmas || [],
            alunos,
            conselhos: currentDb.conselhos || [],
            usuarios: safeUsers,
            permissoes: currentDb.permissoes || [],
          },
        });
      }

      case "SAVE_DISCIPLINA": {
        const currentDb = getLocalDb();
        const d = { ...body.data } as Disciplina;
        if (d.ordem !== undefined && String(d.ordem) !== "") {
          d.ordem = Number(d.ordem);
        }
        if (!d.id) {
          d.id = "disc_" + Date.now();
          currentDb.disciplinas.push(d);
        } else {
          const idx = currentDb.disciplinas.findIndex(item => item.id === d.id);
          if (idx > -1) currentDb.disciplinas[idx] = d;
          else currentDb.disciplinas.push(d);
        }
        saveLocalDb(currentDb);
        return NextResponse.json({ success: true, id: d.id });
      }

      case "DELETE_DISCIPLINA": {
        const currentDb = getLocalDb();
        const emUso = currentDb.registros.some(r => String(r.disciplina_id) === String(body.id));
        if (emUso) {
          return NextResponse.json({
            success: false,
            message: "Não é possível excluir esta disciplina pois já existem registros lançados em Atas.",
          });
        }
        currentDb.permissoes = currentDb.permissoes.filter(p => String(p.disciplina_id) !== String(body.id));
        currentDb.disciplinas = currentDb.disciplinas.filter(d => String(d.id) !== String(body.id));
        saveLocalDb(currentDb);
        return NextResponse.json({ success: true, message: "Registro excluído" });
      }

      case "SAVE_TURMA": {
        const currentDb = getLocalDb();
        const turma = { ...body.turma } as Turma;
        const alunos = (body.alunos || []) as Aluno[];
        if (!turma.id) {
          turma.id = "turma_" + Date.now();
          currentDb.turmas.push(turma);
        } else {
          const idx = currentDb.turmas.findIndex(t => t.id === turma.id);
          if (idx > -1) currentDb.turmas[idx] = turma;
          else currentDb.turmas.push(turma);
        }

        if (Array.isArray(body.alunos)) {
          currentDb.alunos = currentDb.alunos.filter(a => a.turma_id !== turma.id);
          alunos.forEach((a, idx) => {
            currentDb.alunos.push({
              id: a.id || ("aln_" + turma.id + "_" + (idx + 1) + "_" + Date.now()),
              turma_id: turma.id,
              numero_chamada: Number(a.numero_chamada) || (idx + 1),
              nome_completo: String(a.nome_completo || "").trim(),
            });
          });
        }
        saveLocalDb(currentDb);
        return NextResponse.json({ success: true, turmaId: turma.id });
      }

      case "DELETE_TURMA": {
        const currentDb = getLocalDb();
        const conselhosDaTurma = currentDb.conselhos
          .filter(c => String(c.turma_id) === String(body.id))
          .map(c => String(c.id));

        currentDb.permissoes = currentDb.permissoes.filter(p => !conselhosDaTurma.includes(String(p.conselho_id)));
        currentDb.registros = currentDb.registros.filter(r => !conselhosDaTurma.includes(String(r.conselho_id)));
        currentDb.conselhos = currentDb.conselhos.filter(c => String(c.turma_id) !== String(body.id));
        currentDb.alunos = currentDb.alunos.filter(a => String(a.turma_id) !== String(body.id));
        currentDb.turmas = currentDb.turmas.filter(t => String(t.id) !== String(body.id));
        saveLocalDb(currentDb);
        return NextResponse.json({ success: true, message: "Turma e dependências excluídas com sucesso!" });
      }

      case "SAVE_PROFESSOR": {
        const currentDb = getLocalDb();
        const prof = { ...body.data };
        prof.perfil = "PROFESSOR";
        if (prof.ativo === undefined) prof.ativo = true;

        if (!prof.id) {
          prof.id = "usr_prof_" + Date.now();
          prof.senha = prof.senha && String(prof.senha).trim() !== "" ? String(prof.senha).trim() : "prof1234";
          currentDb.usuarios.push(prof);
        } else {
          const idx = currentDb.usuarios.findIndex(u => String(u.id) === String(prof.id));
          if (idx > -1) {
            const existingPass = currentDb.usuarios[idx].senha;
            const nextPass = prof.senha && String(prof.senha).trim() !== ""
              ? String(prof.senha).trim()
              : existingPass;
            currentDb.usuarios[idx] = { ...currentDb.usuarios[idx], ...prof, senha: nextPass };
          } else {
            prof.senha = prof.senha && String(prof.senha).trim() !== "" ? String(prof.senha).trim() : "prof1234";
            currentDb.usuarios.push(prof);
          }
        }
        saveLocalDb(currentDb);
        return NextResponse.json({ success: true, id: prof.id });
      }

      case "DELETE_PROFESSOR": {
        const currentDb = getLocalDb();
        const exists = currentDb.usuarios.some(u => String(u.id) === String(body.id));
        if (!exists) {
          return NextResponse.json({ success: false, message: "Registro não encontrado para exclusão" });
        }
        currentDb.usuarios = currentDb.usuarios.filter(u => String(u.id) !== String(body.id));
        saveLocalDb(currentDb);
        return NextResponse.json({ success: true, message: "Registro excluído" });
      }

      case "RESET_PASSWORD": {
        const currentDb = getLocalDb();
        const { usuarioId, novaSenha, senhaAtual } = body;
        if (!usuarioId) {
          return NextResponse.json({ success: false, message: "ID do usuário obrigatório" });
        }
        if (!novaSenha || String(novaSenha).trim().length < 4) {
          return NextResponse.json({ success: false, message: "A nova senha deve ter no mínimo 4 caracteres" });
        }

        const user = currentDb.usuarios.find(u => String(u.id) === String(usuarioId));
        if (!user) {
          return NextResponse.json({ success: false, message: "Usuário não encontrado" });
        }

        if (senhaAtual !== undefined && senhaAtual !== null && String(senhaAtual).trim() !== "") {
          if (String(user.senha || "").trim() !== String(senhaAtual).trim()) {
            return NextResponse.json({ success: false, message: "A senha atual informada está incorreta" });
          }
        }

        user.senha = String(novaSenha).trim();
        saveLocalDb(currentDb);
        return NextResponse.json({
          success: true,
          message: `Senha de ${user.nome} redefinida com sucesso!`,
        });
      }

      case "SAVE_CONSELHO": {
        const currentDb = getLocalDb();
        const cons = { ...body.data } as Conselho;
        if (!cons.id) {
          cons.id = "csl_" + Date.now();
          currentDb.conselhos.push(cons);
        } else {
          const idx = currentDb.conselhos.findIndex(c => c.id === cons.id);
          if (idx > -1) currentDb.conselhos[idx] = cons;
          else currentDb.conselhos.push(cons);
        }
        saveLocalDb(currentDb);
        return NextResponse.json({ success: true, id: cons.id });
      }

      case "DELETE_CONSELHO": {
        const currentDb = getLocalDb();
        currentDb.permissoes = currentDb.permissoes.filter(p => String(p.conselho_id) !== String(body.id));
        currentDb.registros = currentDb.registros.filter(r => String(r.conselho_id) !== String(body.id));
        currentDb.conselhos = currentDb.conselhos.filter(c => String(c.id) !== String(body.id));
        saveLocalDb(currentDb);
        return NextResponse.json({ success: true, message: "Registro excluído" });
      }

      case "SAVE_PERMISSOES": {
        const currentDb = getLocalDb();
        const incoming = (body.permissoes || []) as Permissao[];
        const filterUsuarioId = body.usuarioId;
        const filterConselhoId = body.conselhoId;

        let preserved: Permissao[] = [];
        if (filterUsuarioId && filterConselhoId) {
          preserved = (currentDb.permissoes || []).filter(
            (p) =>
              !(
                String(p.usuario_id) === String(filterUsuarioId) &&
                String(p.conselho_id) === String(filterConselhoId)
              )
          );
        }

        const normalizedIncoming: Permissao[] = incoming.map((p) => ({
          id: p.id || ("perm_" + Date.now() + "_" + Math.random().toString(36).substring(2, 8)),
          usuario_id: p.usuario_id,
          conselho_id: p.conselho_id,
          disciplina_id: p.disciplina_id,
          liberado: p.liberado === true || String(p.liberado).toUpperCase() === "TRUE",
        }));

        currentDb.permissoes = [...preserved, ...normalizedIncoming];
        saveLocalDb(currentDb);
        return NextResponse.json({ success: true, message: "Permissões salvas com sucesso!" });
      }

      case "GET_TEACHER_ATA": {
        const currentDb = getLocalDb();
        const { conselhoId, disciplinaId } = body;
        const conselho = currentDb.conselhos.find(c => String(c.id) === String(conselhoId));
        if (!conselho) return NextResponse.json({ success: false, message: "Conselho não encontrado" });
        const turma = currentDb.turmas.find(t => String(t.id) === String(conselho.turma_id));
        const disciplina = currentDb.disciplinas.find(d => String(d.id) === String(disciplinaId));
        const alunos = currentDb.alunos
          .filter(a => String(a.turma_id) === String(conselho.turma_id))
          .sort((a, b) => Number(a.numero_chamada || 0) - Number(b.numero_chamada || 0));
        const registros = currentDb.registros.filter(
          r => String(r.conselho_id) === String(conselhoId) && String(r.disciplina_id) === String(disciplinaId)
        );

        return NextResponse.json({
          success: true,
          data: { conselho, turma, disciplina, alunos, registros },
        });
      }

      case "SAVE_ATA_ENTRIES": {
        const currentDb = getLocalDb();
        const { conselhoId, disciplinaId, usuarioId, registros } = body;
        ((registros || []) as RegistroAta[]).forEach(reg => {
          const idx = currentDb.registros.findIndex(
            r =>
              String(r.conselho_id) === String(conselhoId) &&
              String(r.disciplina_id) === String(disciplinaId) &&
              String(r.aluno_id) === String(reg.aluno_id)
          );
          const existingId = idx > -1 ? currentDb.registros[idx].id : undefined;
          const item: RegistroAta = {
            id: reg.id || existingId || ("reg_" + Date.now() + "_" + Math.random().toString(36).substring(2, 8)),
            conselho_id: conselhoId,
            disciplina_id: disciplinaId,
            aluno_id: reg.aluno_id,
            usuario_id: usuarioId,
            dificuldade_aprendizagem: Number(reg.dificuldade_aprendizagem) ? 1 : 0,
            problema_atitude: Number(reg.problema_atitude) ? 1 : 0,
            irregularidade_frequencia: Number(reg.irregularidade_frequencia) ? 1 : 0,
            media_abaixo_7: Number(reg.media_abaixo_7) ? 1 : 0,
            atualizado_em: new Date().toISOString(),
          };

          if (idx > -1) {
            currentDb.registros[idx] = item;
          } else {
            currentDb.registros.push(item);
          }
        });
        saveLocalDb(currentDb);
        return NextResponse.json({ success: true, message: "Registros da Ata salvos com sucesso!" });
      }

      case "GET_CONSOLIDATED_ATA": {
        const currentDb = getLocalDb();
        const { conselhoId } = body;
        const conselho = currentDb.conselhos.find(c => String(c.id) === String(conselhoId));
        if (!conselho) return NextResponse.json({ success: false, message: "Conselho não encontrado" });
        const turma = currentDb.turmas.find(t => String(t.id) === String(conselho.turma_id));
        const alunos = currentDb.alunos
          .filter(a => String(a.turma_id) === String(conselho.turma_id))
          .sort((a, b) => Number(a.numero_chamada || 0) - Number(b.numero_chamada || 0));
        const disciplinas = [...currentDb.disciplinas].sort((a, b) => Number(a.ordem || 0) - Number(b.ordem || 0));
        const registros = currentDb.registros.filter(r => String(r.conselho_id) === String(conselhoId));

        const profsIds = Array.from(new Set(registros.map(r => String(r.usuario_id))));
        const professoresPreencheram = currentDb.usuarios
          .filter(u => profsIds.includes(String(u.id)))
          .map(u => ({ id: u.id, nome: u.nome, email: u.email }));

        return NextResponse.json({
          success: true,
          data: {
            conselho,
            turma,
            alunos,
            disciplinas,
            registros,
            professoresPreencheram,
          },
        });
      }

      default:
        return NextResponse.json({ success: false, message: "Ação desconhecida: " + action });
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Erro interno", error: error?.message || "Erro interno" },
      { status: 500 }
    );
  }
}
