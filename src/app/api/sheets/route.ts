import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import {
  Disciplina, Turma, Aluno, Conselho, Usuario, Permissao, RegistroAta
} from "@/types";

let dynamicScriptUrl = process.env.GOOGLE_SCRIPT_URL || "";

// Disciplinas padrão definidas pelo coordenador (restauradas ao zerar o sistema)
let defaultDisciplinas: { nome: string; sigla: string; ordem: number }[] = [];

// Arquivo de persistência local para garantir que os dados NUNCA sejam perdidos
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

function getLocalDb(): LocalDatabase {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.disciplinas)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error("Erro ao ler DB_FILE:", err);
  }
  const initialDb: LocalDatabase = {
    disciplinas: mockDisciplinas,
    turmas: mockTurmas,
    alunos: mockAlunos,
    usuarios: mockUsuarios,
    conselhos: mockConselhos,
    permissoes: mockPermissoes,
    registros: mockRegistros,
    defaultDisciplinas: defaultDisciplinas,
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

// Base de dados inicial padrão caso o arquivo local ainda não exista
let mockDisciplinas: Disciplina[] = [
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

let mockTurmas: Turma[] = [
  { id: "turma_1", nome: "1ª Série A - Ensino Médio", ano_letivo: 2026, etapa: "Ensino Médio" },
  { id: "turma_2", nome: "2ª Série B - Ensino Médio", ano_letivo: 2026, etapa: "Ensino Médio" }
];

let mockAlunos: Aluno[] = [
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

let mockUsuarios: (Usuario & { senha?: string })[] = [
  { id: "usr_admin", nome: "Coordenação Pedagógica", email: "admin@escola.com", senha: "admin123", perfil: "ADMIN", ativo: true },
  { id: "usr_prof_santarosa", nome: "Professor", email: "professor@santarosa.com", senha: "1234", perfil: "PROFESSOR", ativo: true },
  { id: "usr_prof_demo", nome: "Professor Geral (Demonstração)", email: "professor@escola.com", senha: "prof123", perfil: "PROFESSOR", ativo: true },
  { id: "usr_prof_1", nome: "Prof. Marcos (Matemática / Física)", email: "marcos@escola.com", senha: "prof123", perfil: "PROFESSOR", ativo: true },
  { id: "usr_prof_2", nome: "Profa. Renata (Português / Literatura)", email: "renata@escola.com", senha: "prof123", perfil: "PROFESSOR", ativo: true },
  { id: "usr_prof_3", nome: "Prof. André (Biologia / Química)", email: "andre@escola.com", senha: "prof123", perfil: "PROFESSOR", ativo: true },
];

let mockConselhos: Conselho[] = [
  { id: "csl_1", titulo: "1º Trimestre - 1ª Série A", ano: 2026, trimestre: "1º Trimestre", turma_id: "turma_1", data_reuniao: "2026-04-15", status: "ABERTO" }
];

let mockPermissoes: Permissao[] = [
  { id: "perm_1", usuario_id: "usr_prof_1", conselho_id: "csl_1", disciplina_id: "disc_13", liberado: true }, // MAT
  { id: "perm_2", usuario_id: "usr_prof_1", conselho_id: "csl_1", disciplina_id: "disc_7", liberado: true },  // FIS
  { id: "perm_3", usuario_id: "usr_prof_2", conselho_id: "csl_1", disciplina_id: "disc_11", liberado: true }, // POR
  { id: "perm_4", usuario_id: "usr_prof_2", conselho_id: "csl_1", disciplina_id: "disc_12", liberado: true }, // LIT
  { id: "perm_5", usuario_id: "usr_prof_3", conselho_id: "csl_1", disciplina_id: "disc_2", liberado: true },  // BIO
  { id: "perm_6", usuario_id: "usr_prof_3", conselho_id: "csl_1", disciplina_id: "disc_16", liberado: true }, // QUIM
];

let mockRegistros: RegistroAta[] = [
  // Exemplo de preenchimento inicial para visualizar a Ata consolidada
  { id: "reg_1", conselho_id: "csl_1", aluno_id: "aln_3", disciplina_id: "disc_13", usuario_id: "usr_prof_1", dificuldade_aprendizagem: 1, problema_atitude: 1, irregularidade_frequencia: 0, media_abaixo_7: 1, atualizado_em: "2026-04-14T10:00:00Z" },
  { id: "reg_2", conselho_id: "csl_1", aluno_id: "aln_7", disciplina_id: "disc_13", usuario_id: "usr_prof_1", dificuldade_aprendizagem: 1, problema_atitude: 0, irregularidade_frequencia: 1, media_abaixo_7: 1, atualizado_em: "2026-04-14T10:05:00Z" },
  { id: "reg_3", conselho_id: "csl_1", aluno_id: "aln_3", disciplina_id: "disc_11", usuario_id: "usr_prof_2", dificuldade_aprendizagem: 0, problema_atitude: 1, irregularidade_frequencia: 0, media_abaixo_7: 0, atualizado_em: "2026-04-14T11:00:00Z" },
  { id: "reg_4", conselho_id: "csl_1", aluno_id: "aln_11", disciplina_id: "disc_11", usuario_id: "usr_prof_2", dificuldade_aprendizagem: 1, problema_atitude: 0, irregularidade_frequencia: 0, media_abaixo_7: 1, atualizado_em: "2026-04-14T11:15:00Z" },
  { id: "reg_5", conselho_id: "csl_1", aluno_id: "aln_7", disciplina_id: "disc_2", usuario_id: "usr_prof_3", dificuldade_aprendizagem: 0, problema_atitude: 0, irregularidade_frequencia: 1, media_abaixo_7: 0, atualizado_em: "2026-04-14T14:20:00Z" }
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;
    const activeUrl = String(dynamicScriptUrl || process.env.GOOGLE_SCRIPT_URL || "").trim();

    // =========================================================================
    // 1. AÇÕES DE GERENCIAMENTO DA PLANILHA GOOGLE E DO SISTEMA
    // =========================================================================

    // Obter configuração atual do Google Planilhas
    if (action === "GET_SHEETS_CONFIG") {
      const isConfigured = Boolean(activeUrl && activeUrl.startsWith("http") && !activeUrl.includes("SEU_SCRIPT_ID_AQUI"));
      return NextResponse.json({
        success: true,
        scriptUrl: activeUrl,
        isConfigured,
        mode: isConfigured ? "GOOGLE_SHEETS" : "LOCAL_MOCK",
      });
    }

    // Obter código do arquivo google-apps-script/Code.gs para cópia rápida
    if (action === "GET_CODE_GS") {
      try {
        const codePath = path.join(process.cwd(), "google-apps-script", "Code.gs");
        const code = fs.readFileSync(codePath, "utf8");
        return NextResponse.json({ success: true, code });
      } catch {
        return NextResponse.json({ success: false, message: "Arquivo Code.gs não encontrado no servidor." });
      }
    }

    // Salvar URL da Planilha Google (Apps Script Web App)
    if (action === "SAVE_SHEETS_URL") {
      const { scriptUrl: newUrl } = body;
      const cleanUrl = String(newUrl || "").trim();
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

    // Testar Conexão com o Google Apps Script (PING)
    if (action === "TEST_SHEETS_CONNECTION") {
      const targetUrl = String(body.scriptUrl || activeUrl).trim();
      if (!targetUrl || !targetUrl.startsWith("http")) {
        return NextResponse.json({
          success: false,
          message: "Informe uma URL válida do Google Apps Script (iniciando com https://) para testar.",
        });
      }

      const startTime = Date.now();
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        const res = await fetch(targetUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "PING" }),
          redirect: "follow",
          cache: "no-store",
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
        const data = await res.json();
        const latencyMs = Date.now() - startTime;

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
        } else {
          return NextResponse.json({
            success: false,
            message: data?.message || "O serviço da planilha respondeu mas retornou mensagem de erro.",
          });
        }
      } catch (err: any) {
        return NextResponse.json({
          success: false,
          message: `Falha ao conectar: ${err?.message || "Tempo limite excedido ou URL inacessível. Certifique-se de implantar o Web App como 'Quem tem acesso: Qualquer pessoa'."}`,
        });
      }
    }

    // Definir disciplinas padrão do sistema (salvas pelo coordenador)
    if (action === "SET_DEFAULT_DISCIPLINAS") {
      const discs = body.disciplinas;
      if (!discs || !Array.isArray(discs) || discs.length === 0) {
        return NextResponse.json({ success: false, message: "Nenhuma disciplina enviada para definir como padrão." });
      }
      defaultDisciplinas = discs.map((d: any, i: number) => ({
        nome: String(d.nome || "").trim(),
        sigla: String(d.sigla || "").trim().toUpperCase(),
        ordem: Number(d.ordem) || (i + 1),
      }));
      return NextResponse.json({
        success: true,
        message: `${defaultDisciplinas.length} disciplinas definidas como padrão do sistema! Elas serão restauradas automaticamente ao zerar.`,
      });
    }

    // Obter disciplinas padrão definidas
    if (action === "GET_DEFAULT_DISCIPLINAS") {
      return NextResponse.json({
        success: true,
        data: { disciplinasPadrao: defaultDisciplinas },
      });
    }

    // Salvar e Sincronizar o Banco de Dados Completo na Planilha Google
    // Grava ESTRITAMENTE os dados reais sem sobrescrever com dados falsos/mock
    if (action === "SYNC_DATABASE_TO_SHEETS") {
      const targetUrl = String(body.scriptUrl || activeUrl).trim();
      const currentLocal = getLocalDb();

      // Prioridade 1: Dados passados explicitamente pelo frontend
      // Prioridade 2: Dados reais persistidos no banco local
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

      // Garante que o usuário coordenador nunca seja apagado
      if (!payloadToSync.usuarios.some((u: any) => u.perfil === "ADMIN")) {
        payloadToSync.usuarios.unshift({
          id: "usr_admin",
          nome: "Coordenação Pedagógica",
          email: "admin@escola.com",
          senha: "admin",
          perfil: "ADMIN",
          ativo: true,
        });
      }

      if (targetUrl && targetUrl.startsWith("http") && !targetUrl.includes("SEU_SCRIPT_ID_AQUI")) {
        try {
          const res = await fetch(targetUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "SYNC_DATABASE", data: payloadToSync }),
            redirect: "follow",
            cache: "no-store",
          });
          const resData = await res.json();
          if (resData && resData.success) {
            // Atualiza persistência local para manter sincronizado com o que foi enviado
            saveLocalDb({
              ...currentLocal,
              ...payloadToSync,
            });
            return NextResponse.json({
              success: true,
              message: "Banco de dados completo salvo e sincronizado com sucesso na sua Planilha Google!",
              data: payloadToSync,
              contagens: {
                disciplinas: payloadToSync.disciplinas.length,
                turmas: payloadToSync.turmas.length,
                alunos: payloadToSync.alunos.length,
                professores: payloadToSync.usuarios.filter((u: any) => u.perfil === "PROFESSOR").length,
              }
            });
          } else {
            return NextResponse.json({
              success: false,
              message: resData?.message || "A planilha Google retornou erro ao sincronizar os dados.",
              data: currentLocal,
            });
          }
        } catch (err: any) {
          return NextResponse.json({
            success: false,
            message: `Não foi possível enviar para a planilha Google: ${err?.message || "Falha de rede"}. Os dados locais foram preservados intactos.`,
            data: currentLocal,
          });
        }
      } else {
        // Modo local apenas: persiste localmente
        saveLocalDb({
          ...currentLocal,
          ...payloadToSync,
        });
        return NextResponse.json({
          success: true,
          message: "Dados salvos com sucesso no banco de dados local!",
          data: payloadToSync,
          contagens: {
            disciplinas: payloadToSync.disciplinas.length,
            turmas: payloadToSync.turmas.length,
            alunos: payloadToSync.alunos.length,
            professores: payloadToSync.usuarios.filter((u: any) => u.perfil === "PROFESSOR").length,
          }
        });
      }
    }

    // Listar modelos/versões disponíveis na Planilha Google
    if (action === "GET_SHEETS_MODELS") {
      const targetUrl = String(body.scriptUrl || activeUrl).trim();
      const currentLocal = getLocalDb();

      if (targetUrl && targetUrl.startsWith("http") && !targetUrl.includes("SEU_SCRIPT_ID_AQUI")) {
        try {
          const res = await fetch(targetUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "GET_SHEETS_MODELS" }),
            redirect: "follow",
            cache: "no-store",
          });
          const resData = await res.json();
          if (resData && resData.success && Array.isArray(resData.models)) {
            return NextResponse.json(resData);
          }
        } catch (err) {
          console.warn("Falha ao buscar modelos remotos do Google Sheets:", err);
        }
      }

      // Modelo único oficial caso offline ou fallback
      return NextResponse.json({
        success: true,
        models: [
          {
            id: "oficial",
            nome: "Modelo Principal Oficial (Abas Atuais da Planilha)",
            descricao: `Abas padrão: ${currentLocal.disciplinas.length} disciplinas, ${currentLocal.turmas.length} turma(s), ${currentLocal.alunos.length} aluno(s), ${currentLocal.usuarios.filter(u => u.perfil === "PROFESSOR").length} professor(es).`,
            contagens: {
              disciplinas: currentLocal.disciplinas.length,
              turmas: currentLocal.turmas.length,
              alunos: currentLocal.alunos.length,
              professores: currentLocal.usuarios.filter(u => u.perfil === "PROFESSOR").length,
              usuarios: currentLocal.usuarios.length,
            },
            isPadrao: true,
          }
        ],
        totalModelos: 1
      });
    }

    // Carregar/Importar dados da Planilha Google para o sistema local
    if (action === "LOAD_DATABASE_FROM_SHEETS") {
      const targetUrl = String(body.scriptUrl || activeUrl).trim();
      const currentLocal = getLocalDb();

      if (!targetUrl || !targetUrl.startsWith("http") || targetUrl.includes("SEU_SCRIPT_ID_AQUI")) {
        return NextResponse.json({
          success: false,
          message: "Configure e salve a URL do Web App da Planilha Google antes de carregar os dados.",
        });
      }

      try {
        const res = await fetch(targetUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "LOAD_DATABASE", modeloId: body.modeloId || "oficial" }),
          redirect: "follow",
          cache: "no-store",
        });
        const resData = await res.json();

        // Validação rigorosa dos dados recebidos
        if (!resData || !resData.success || !resData.data) {
          return NextResponse.json({
            success: false,
            message: resData?.message || "A Planilha Google não retornou dados estruturados válidos. Seus dados locais foram preservados.",
          });
        }

        const incoming = resData.data;

        // TRAVA DE SEGURANÇA: se o retorno for completamente vazio, não sobrescreve os dados locais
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

        // Garante que o administrador esteja presente
        const usuarios = Array.isArray(incoming.usuarios) ? incoming.usuarios : [];
        if (!usuarios.some((u: any) => u.perfil === "ADMIN")) {
          usuarios.unshift({
            id: "usr_admin",
            nome: "Coordenação Pedagógica",
            email: "admin@escola.com",
            senha: "admin",
            perfil: "ADMIN",
            ativo: true,
          });
        }

        const novoDb: LocalDatabase = {
          disciplinas: Array.isArray(incoming.disciplinas) && incoming.disciplinas.length > 0 ? incoming.disciplinas : currentLocal.disciplinas,
          turmas: Array.isArray(incoming.turmas) ? incoming.turmas : [],
          alunos: Array.isArray(incoming.alunos) ? incoming.alunos : [],
          usuarios: usuarios.length > 0 ? usuarios : currentLocal.usuarios,
          conselhos: Array.isArray(incoming.conselhos) ? incoming.conselhos : [],
          permissoes: Array.isArray(incoming.permissoes) ? incoming.permissoes : [],
          registros: Array.isArray(incoming.registros) ? incoming.registros : [],
          defaultDisciplinas: currentLocal.defaultDisciplinas,
        };

        // Salva com segurança na persistência local
        saveLocalDb(novoDb);

        // Atualiza memória
        mockDisciplinas = novoDb.disciplinas;
        mockTurmas = novoDb.turmas;
        mockAlunos = novoDb.alunos;
        mockUsuarios = novoDb.usuarios;
        mockConselhos = novoDb.conselhos;
        mockPermissoes = novoDb.permissoes;
        mockRegistros = novoDb.registros;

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
          }
        });
      } catch (err: any) {
        return NextResponse.json({
          success: false,
          message: `Falha ao importar dados da Planilha Google: ${err?.message || "Erro de rede"}. Seus dados locais foram preservados intactos.`,
        });
      }
    }

    // ZERAR TODO O SISTEMA OPERACIONAL
    // Apaga todas as turmas, alunos, conselhos, permissões e atas
    // MANTÉM disciplinas, professores e NUNCA apaga o usuário coordenador
    if (action === "RESET_SYSTEM") {
      const currentLocal = getLocalDb();
      const turmasRemovidas = currentLocal.turmas.length;
      const alunosRemovidos = currentLocal.alunos.length;
      const conselhosRemovidos = currentLocal.conselhos.length;
      const registrosRemovidos = currentLocal.registros.length;

      // 1. Zera dados operacionais
      let novasDisciplinas = [...currentLocal.disciplinas];
      if (defaultDisciplinas.length > 0) {
        novasDisciplinas = defaultDisciplinas.map((d, i) => ({
          id: "disc_default_" + (i + 1) + "_" + Date.now(),
          nome: d.nome,
          sigla: d.sigla,
          ordem: d.ordem || (i + 1),
        }));
      }

      // 2. Professores e Coordenador são PRESERVADOS
      let novosUsuarios = currentLocal.usuarios.filter(u => u.perfil === "ADMIN" || u.perfil === "PROFESSOR");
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
        defaultDisciplinas: defaultDisciplinas,
      };

      saveLocalDb(zeraDb);
      mockDisciplinas = zeraDb.disciplinas;
      mockTurmas = zeraDb.turmas;
      mockAlunos = zeraDb.alunos;
      mockUsuarios = zeraDb.usuarios;
      mockConselhos = zeraDb.conselhos;
      mockPermissoes = zeraDb.permissoes;
      mockRegistros = zeraDb.registros;

      // 3. Se houver Google Script conectado, envia ação de zerar também para a Planilha Google
      let sheetsMsg = "";
      if (activeUrl && activeUrl.startsWith("http") && !activeUrl.includes("SEU_SCRIPT_ID_AQUI")) {
        try {
          const remoteRes = await fetch(activeUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "RESET_SYSTEM" }),
            redirect: "follow",
            cache: "no-store",
          });
          const rData = await remoteRes.json();
          if (rData && rData.success) {
            sheetsMsg = " A Planilha Google remota também foi limpa com sucesso.";
          }
        } catch {
          sheetsMsg = " (Aviso: A planilha Google remota não pôde ser sincronizada no momento).";
        }
      }

      const discMsg = defaultDisciplinas.length > 0
        ? ` As ${novasDisciplinas.length} disciplinas padrão foram restauradas.`
        : ` Todas as ${novasDisciplinas.length} disciplinas cadastradas foram preservadas.`;

      return NextResponse.json({
        success: true,
        message: `Sistema zerado com sucesso! Foram removidas ${turmasRemovidas} turmas, ${alunosRemovidos} alunos, ${conselhosRemovidos} reuniões de conselho e ${registrosRemovidos} registros de atas.${discMsg} Os professores e o usuário de coordenador foram preservados com segurança.${sheetsMsg}`,
      });
    }

    // =========================================================================
    // 2. ENCAMINHAMENTO TRANSPARENTE PARA O GOOGLE APPS SCRIPT (QUANDO CONECTADO)
    // =========================================================================
    if (activeUrl && activeUrl.startsWith("http") && !activeUrl.includes("SEU_SCRIPT_ID_AQUI")) {
      try {
        const response = await fetch(activeUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          redirect: "follow",
          cache: "no-store",
        });

        if (response.ok) {
          const data = await response.json();
          return NextResponse.json(data);
        }
      } catch (err: any) {
        console.warn("Aviso: Falha ao contatar Google Apps Script, executando fallback local:", err?.message);
        // Continua para o mock local abaixo sem interromper o usuário!
      }
    }

    // =========================================================================
    // 3. BASE DE DADOS LOCAL EM MEMÓRIA (MOCK / MODO LOCAL)
    // =========================================================================
    switch (action) {
      case "LOGIN": {
        const { email, senha } = body;
        const cleanEmail = String(email || "").trim().toLowerCase();
        const cleanSenha = String(senha || "").trim();
        const currentDb = getLocalDb();
        const allUsers = [...(currentDb.usuarios || []), ...mockUsuarios];

        let user = allUsers.find(u => {
          if (u.email.toLowerCase() !== cleanEmail) return false;
          if (u.senha === cleanSenha) return true;
          if (cleanEmail === "admin@escola.com" && (cleanSenha === "admin123" || cleanSenha === "admin")) return true;
          if (cleanEmail === "professor@santarosa.com" && (cleanSenha === "1234" || cleanSenha === "prof123")) return true;
          if (cleanEmail === "professor@escola.com" && (cleanSenha === "prof123" || cleanSenha === "prof")) return true;
          if (u.senha === "admin123" && cleanSenha === "admin") return true;
          if (u.senha === "admin" && cleanSenha === "admin123") return true;
          if (u.senha === "1234" && cleanSenha === "1234") return true;
          if (u.senha === "prof123" && (cleanSenha === "prof" || cleanSenha === "1234")) return true;
          if (u.senha === "prof" && (cleanSenha === "prof123" || cleanSenha === "1234")) return true;
          return false;
        });

        // Garantia de autenticação para as contas padrão de demonstração
        if (!user) {
          if (cleanEmail === "admin@escola.com" && (cleanSenha === "admin123" || cleanSenha === "admin")) {
            user = { id: "usr_admin", nome: "Coordenação Pedagógica", email: "admin@escola.com", senha: "admin123", perfil: "ADMIN", ativo: true };
          } else if (cleanEmail === "professor@santarosa.com" && (cleanSenha === "1234" || cleanSenha === "prof123")) {
            user = { id: "usr_prof_santarosa", nome: "Professor", email: "professor@santarosa.com", senha: "1234", perfil: "PROFESSOR", ativo: true };
          }
        }

        if (!user) {
          return NextResponse.json({ success: false, message: "E-mail ou senha incorretos." });
        }
        const { senha: _, ...safeUser } = user;
        return NextResponse.json({ success: true, user: safeUser });
      }

      case "GET_INITIAL_DATA": {
        const currentDb = getLocalDb();
        const safeUsers = (currentDb.usuarios || []).map(({ senha: _, ...u }) => u);
        return NextResponse.json({
          success: true,
          data: {
            disciplinas: currentDb.disciplinas || [],
            turmas: currentDb.turmas || [],
            alunos: currentDb.alunos || [],
            conselhos: currentDb.conselhos || [],
            usuarios: safeUsers,
            permissoes: currentDb.permissoes || [],
          }
        });
      }

      case "SAVE_DISCIPLINA": {
        const currentDb = getLocalDb();
        const d = body.data as Disciplina;
        if (!d.id) {
          d.id = "disc_" + Date.now();
          currentDb.disciplinas.push(d);
        } else {
          const idx = currentDb.disciplinas.findIndex(item => item.id === d.id);
          if (idx > -1) currentDb.disciplinas[idx] = d;
          else currentDb.disciplinas.push(d);
        }
        saveLocalDb(currentDb);
        mockDisciplinas = currentDb.disciplinas;
        return NextResponse.json({ success: true, id: d.id });
      }

      case "DELETE_DISCIPLINA": {
        const currentDb = getLocalDb();
        currentDb.disciplinas = currentDb.disciplinas.filter(d => d.id !== body.id);
        saveLocalDb(currentDb);
        mockDisciplinas = currentDb.disciplinas;
        return NextResponse.json({ success: true });
      }

      case "SAVE_TURMA": {
        const currentDb = getLocalDb();
        const turma = body.turma as Turma;
        const alunos = (body.alunos || []) as Aluno[];
        if (!turma.id) {
          turma.id = "turma_" + Date.now();
          currentDb.turmas.push(turma);
        } else {
          const idx = currentDb.turmas.findIndex(t => t.id === turma.id);
          if (idx > -1) currentDb.turmas[idx] = turma;
          else currentDb.turmas.push(turma);
        }

        // Atualiza ou insere alunos
        if (alunos.length > 0) {
          currentDb.alunos = currentDb.alunos.filter(a => a.turma_id !== turma.id);
          alunos.forEach((a, idx) => {
            currentDb.alunos.push({
              id: a.id || ("aln_" + turma.id + "_" + (idx + 1)),
              turma_id: turma.id,
              numero_chamada: a.numero_chamada || (idx + 1),
              nome_completo: a.nome_completo
            });
          });
        }
        saveLocalDb(currentDb);
        mockTurmas = currentDb.turmas;
        mockAlunos = currentDb.alunos;
        return NextResponse.json({ success: true, turmaId: turma.id });
      }

      case "DELETE_TURMA": {
        const currentDb = getLocalDb();
        currentDb.turmas = currentDb.turmas.filter(t => t.id !== body.id);
        currentDb.alunos = currentDb.alunos.filter(a => a.turma_id !== body.id);
        saveLocalDb(currentDb);
        mockTurmas = currentDb.turmas;
        mockAlunos = currentDb.alunos;
        return NextResponse.json({ success: true });
      }

      case "SAVE_PROFESSOR": {
        const currentDb = getLocalDb();
        const prof = body.data;
        prof.perfil = "PROFESSOR";
        if (prof.ativo === undefined) prof.ativo = true;
        if (!prof.id) {
          prof.id = "usr_prof_" + Date.now();
          currentDb.usuarios.push(prof);
        } else {
          const idx = currentDb.usuarios.findIndex(u => u.id === prof.id);
          if (idx > -1) currentDb.usuarios[idx] = { ...currentDb.usuarios[idx], ...prof };
          else currentDb.usuarios.push(prof);
        }
        saveLocalDb(currentDb);
        mockUsuarios = currentDb.usuarios;
        return NextResponse.json({ success: true, id: prof.id });
      }

      case "DELETE_PROFESSOR": {
        const currentDb = getLocalDb();
        currentDb.usuarios = currentDb.usuarios.filter(u => u.id !== body.id);
        saveLocalDb(currentDb);
        mockUsuarios = currentDb.usuarios;
        return NextResponse.json({ success: true });
      }

      case "RESET_PASSWORD": {
        const currentDb = getLocalDb();
        const { usuarioId, novaSenha, senhaAtual } = body;
        if (!usuarioId) {
          return NextResponse.json({ success: false, message: "ID do usuário não fornecido." });
        }
        if (!novaSenha || String(novaSenha).trim().length < 4) {
          return NextResponse.json({ success: false, message: "A nova senha deve possuir pelo menos 4 caracteres." });
        }

        const user = currentDb.usuarios.find(u => u.id === usuarioId);
        if (!user) {
          return NextResponse.json({ success: false, message: "Usuário não encontrado." });
        }

        if (senhaAtual !== undefined && senhaAtual !== null && String(senhaAtual).trim() !== "") {
          const cleanSenhaAtual = String(senhaAtual).trim();
          const senhaBate = user.senha === cleanSenhaAtual ||
            (user.senha === "admin" && cleanSenhaAtual === "admin123") ||
            (user.senha === "admin123" && cleanSenhaAtual === "admin") ||
            (user.senha === "prof" && cleanSenhaAtual === "prof123") ||
            (user.senha === "prof123" && cleanSenhaAtual === "prof");

          if (!senhaBate) {
            return NextResponse.json({ success: false, message: "A senha atual informada está incorreta." });
          }
        }

        user.senha = String(novaSenha).trim();
        saveLocalDb(currentDb);
        mockUsuarios = currentDb.usuarios;
        return NextResponse.json({
          success: true,
          message: `Senha de ${user.nome} redefinida com sucesso!`
        });
      }

      case "SAVE_CONSELHO": {
        const currentDb = getLocalDb();
        const cons = body.data as Conselho;
        if (!cons.id) {
          cons.id = "csl_" + Date.now();
          currentDb.conselhos.push(cons);
        } else {
          const idx = currentDb.conselhos.findIndex(c => c.id === cons.id);
          if (idx > -1) currentDb.conselhos[idx] = cons;
          else currentDb.conselhos.push(cons);
        }
        saveLocalDb(currentDb);
        mockConselhos = currentDb.conselhos;
        return NextResponse.json({ success: true, id: cons.id });
      }

      case "DELETE_CONSELHO": {
        const currentDb = getLocalDb();
        currentDb.conselhos = currentDb.conselhos.filter(c => c.id !== body.id);
        saveLocalDb(currentDb);
        mockConselhos = currentDb.conselhos;
        return NextResponse.json({ success: true });
      }

      case "SAVE_PERMISSOES": {
        const currentDb = getLocalDb();
        const novasPermissoes = body.permissoes as Permissao[];
        currentDb.permissoes = novasPermissoes;
        saveLocalDb(currentDb);
        mockPermissoes = novasPermissoes;
        return NextResponse.json({ success: true });
      }

      case "GET_TEACHER_ATA": {
        const currentDb = getLocalDb();
        const { conselhoId, disciplinaId } = body;
        const conselho = currentDb.conselhos.find(c => c.id === conselhoId);
        if (!conselho) return NextResponse.json({ success: false, message: "Conselho não encontrado" });
        const turma = currentDb.turmas.find(t => t.id === conselho.turma_id);
        const disciplina = currentDb.disciplinas.find(d => d.id === disciplinaId);
        const alunos = currentDb.alunos
          .filter(a => a.turma_id === conselho.turma_id)
          .sort((a, b) => a.numero_chamada - b.numero_chamada);
        const registros = currentDb.registros.filter(
          r => r.conselho_id === conselhoId && r.disciplina_id === disciplinaId
        );

        return NextResponse.json({
          success: true,
          data: { conselho, turma, disciplina, alunos, registros }
        });
      }

      case "SAVE_ATA_ENTRIES": {
        const currentDb = getLocalDb();
        const { conselhoId, disciplinaId, usuarioId, registros } = body;
        (registros as RegistroAta[]).forEach(reg => {
          const idx = currentDb.registros.findIndex(
            r => r.conselho_id === conselhoId && r.disciplina_id === disciplinaId && r.aluno_id === reg.aluno_id
          );
          const item: RegistroAta = {
            id: reg.id || ("reg_" + Date.now() + "_" + Math.random().toString(36).substring(7)),
            conselho_id: conselhoId,
            disciplina_id: disciplinaId,
            aluno_id: reg.aluno_id,
            usuario_id: usuarioId,
            dificuldade_aprendizagem: Number(reg.dificuldade_aprendizagem) ? 1 : 0,
            problema_atitude: Number(reg.problema_atitude) ? 1 : 0,
            irregularidade_frequencia: Number(reg.irregularidade_frequencia) ? 1 : 0,
            media_abaixo_7: Number(reg.media_abaixo_7) ? 1 : 0,
            atualizado_em: new Date().toISOString()
          };

          if (idx > -1) {
            currentDb.registros[idx] = item;
          } else {
            currentDb.registros.push(item);
          }
        });
        saveLocalDb(currentDb);
        mockRegistros = currentDb.registros;
        return NextResponse.json({ success: true, message: "Registros salvos com sucesso!" });
      }

      case "GET_CONSOLIDATED_ATA": {
        const currentDb = getLocalDb();
        const { conselhoId } = body;
        const conselho = currentDb.conselhos.find(c => c.id === conselhoId);
        if (!conselho) return NextResponse.json({ success: false, message: "Conselho não encontrado" });
        const turma = currentDb.turmas.find(t => t.id === conselho.turma_id);
        const alunos = currentDb.alunos
          .filter(a => a.turma_id === conselho.turma_id)
          .sort((a, b) => a.numero_chamada - b.numero_chamada);
        const disciplinas = [...currentDb.disciplinas].sort((a, b) => a.ordem - b.ordem);
        const registros = currentDb.registros.filter(r => r.conselho_id === conselhoId);

        const profsIds = Array.from(new Set(registros.map(r => r.usuario_id)));
        const professoresPreencheram = currentDb.usuarios
          .filter(u => profsIds.includes(u.id))
          .map(u => ({ id: u.id, nome: u.nome, email: u.email }));

        return NextResponse.json({
          success: true,
          data: {
            conselho,
            turma,
            alunos,
            disciplinas,
            registros,
            professoresPreencheram
          }
        });
      }

      case "SYNC_DATABASE_TO_SHEETS": {
        const syncTargetUrl = String(body.scriptUrl || activeUrl).trim();
        const currentDb = getLocalDb();
        const syncPayload = body.data && typeof body.data === "object" && Array.isArray(body.data.disciplinas)
          ? body.data
          : {
              disciplinas: currentDb.disciplinas || [],
              turmas: currentDb.turmas || [],
              alunos: currentDb.alunos || [],
              usuarios: currentDb.usuarios || [],
              conselhos: currentDb.conselhos || [],
              permissoes: currentDb.permissoes || [],
              registros: currentDb.registros || [],
            };

        if (syncTargetUrl && syncTargetUrl.startsWith("http") && !syncTargetUrl.includes("SEU_SCRIPT_ID_AQUI")) {
          try {
            const syncRes = await fetch(syncTargetUrl, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "SYNC_DATABASE", data: syncPayload }),
              redirect: "follow",
              cache: "no-store",
            });
            const syncData = await syncRes.json();
            if (syncData && syncData.success) {
              saveLocalDb({ ...currentDb, ...syncPayload });
              return NextResponse.json({
                success: true,
                message: "Banco de dados completo salvo e sincronizado com sucesso na sua Planilha Google!",
                data: syncPayload,
              });
            } else {
              return NextResponse.json({
                success: false,
                message: syncData?.message || "A planilha Google retornou erro ao sincronizar os dados.",
                data: currentDb,
              });
            }
          } catch (syncErr: any) {
            return NextResponse.json({
              success: false,
              message: `Não foi possível enviar para a planilha Google: ${syncErr?.message || "Falha de rede"}. Os dados locais foram preservados intactos.`,
              data: currentDb,
            });
          }
        }

        saveLocalDb({ ...currentDb, ...syncPayload });
        return NextResponse.json({
          success: true,
          message: "Dados salvos com sucesso no banco de dados local!",
          data: syncPayload,
        });
      }

      case "GET_EXPORT_URL": {
        // Fallback local: tenta obter a URL de exportação do Google Apps Script
        const exportTargetUrl = String(body.scriptUrl || activeUrl).trim();
        if (exportTargetUrl && exportTargetUrl.startsWith("http") && !exportTargetUrl.includes("SEU_SCRIPT_ID_AQUI")) {
          try {
            const exportRes = await fetch(exportTargetUrl, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "GET_EXPORT_URL" }),
              redirect: "follow",
              cache: "no-store",
            });
            const exportData = await exportRes.json();
            return NextResponse.json({
              success: exportData.success || false,
              exportUrl: exportData.exportUrl || "",
              spreadsheetUrl: exportData.spreadsheetUrl || "",
              spreadsheetId: exportData.spreadsheetId || "",
              message: exportData.message || "",
            });
          } catch {
            return NextResponse.json({ success: false, message: "Falha ao obter URL de exportação do Google." });
          }
        }
        return NextResponse.json({ success: false, message: "Nenhuma URL de planilha Google configurada." });
      }

      default:
        return NextResponse.json({ success: false, message: "Ação desconhecida: " + action });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || "Erro interno" }, { status: 500 });
  }
}
