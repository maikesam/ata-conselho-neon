import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import {
  Disciplina, Turma, Aluno, Conselho, Usuario, Permissao, RegistroAta
} from "@/types";

let dynamicScriptUrl = process.env.GOOGLE_SCRIPT_URL || "";

// Disciplinas padrão definidas pelo coordenador (restauradas ao zerar o sistema)
let defaultDisciplinas: { nome: string; sigla: string; ordem: number }[] = [];

// Base de dados em memória para testes quando GOOGLE_SCRIPT_URL não estiver configurado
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
    if (action === "SYNC_DATABASE_TO_SHEETS") {
      const targetUrl = String(body.scriptUrl || activeUrl).trim();
      const payload = {
        disciplinas: mockDisciplinas,
        turmas: mockTurmas,
        alunos: mockAlunos,
        usuarios: mockUsuarios,
        conselhos: mockConselhos,
        permissoes: mockPermissoes,
        registros: mockRegistros,
      };

      if (targetUrl && targetUrl.startsWith("http") && !targetUrl.includes("SEU_SCRIPT_ID_AQUI")) {
        try {
          const res = await fetch(targetUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "SYNC_DATABASE", data: payload }),
            redirect: "follow",
            cache: "no-store",
          });
          const resData = await res.json();
          if (resData && resData.success) {
            return NextResponse.json({
              success: true,
              message: "Banco de dados completo salvo e sincronizado com sucesso na sua Planilha Google!",
              data: payload,
            });
          } else {
            return NextResponse.json({
              success: false,
              message: resData?.message || "A planilha Google retornou erro ao sincronizar os dados.",
              data: payload,
            });
          }
        } catch (err: any) {
          return NextResponse.json({
            success: false,
            message: `Não foi possível enviar para a planilha Google: ${err?.message || "Falha de rede"}. Os dados locais foram preservados.`,
            data: payload,
          });
        }
      } else {
        return NextResponse.json({
          success: true,
          message: "Dados preparados com sucesso! Para sincronizar com o Google Drive, informe a URL do Web App acima.",
          data: payload,
        });
      }
    }

    // ZERAR TODO O SISTEMA OPERACIONAL
    // Apaga todas as turmas, alunos, conselhos, permissões e atas
    // MANTÉM disciplinas, professores e NUNCA apaga o usuário coordenador
    if (action === "RESET_SYSTEM") {
      const turmasRemovidas = mockTurmas.length;
      const alunosRemovidos = mockAlunos.length;
      const conselhosRemovidos = mockConselhos.length;
      const registrosRemovidos = mockRegistros.length;

      // 1. Zera dados operacionais
      mockTurmas = [];
      mockAlunos = [];
      mockConselhos = [];
      mockPermissoes = [];
      mockRegistros = [];

      // 2. Se há disciplinas padrão definidas pelo coordenador, restaurá-las
      if (defaultDisciplinas.length > 0) {
        mockDisciplinas = defaultDisciplinas.map((d, i) => ({
          id: "disc_default_" + (i + 1) + "_" + Date.now(),
          nome: d.nome,
          sigla: d.sigla,
          ordem: d.ordem || (i + 1),
        }));
      }
      // Se não há padrão definido, disciplinas são mantidas intactas

      // 3. Professores e Coordenador são PRESERVADOS (O Coordenador nunca pode ser apagado!)
      mockUsuarios = mockUsuarios.filter(u => u.perfil === "ADMIN" || u.perfil === "PROFESSOR");
      const hasAdmin = mockUsuarios.some(u => u.perfil === "ADMIN");
      if (!hasAdmin) {
        mockUsuarios.unshift({
          id: "usr_admin",
          nome: "Coordenação Pedagógica",
          email: "admin@escola.com",
          senha: "admin123",
          perfil: "ADMIN",
          ativo: true,
        });
      }

      // 4. Se houver Google Script conectado, envia ação de zerar também para a Planilha Google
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
        ? ` As ${mockDisciplinas.length} disciplinas padrão foram restauradas.`
        : ` Todas as ${mockDisciplinas.length} disciplinas cadastradas foram preservadas.`;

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
        const user = mockUsuarios.find(u => {
          if (u.email.toLowerCase() !== cleanEmail) return false;
          if (u.senha === cleanSenha) return true;
          if (u.senha === "admin123" && cleanSenha === "admin") return true;
          if (u.senha === "admin" && cleanSenha === "admin123") return true;
          if (u.senha === "prof123" && cleanSenha === "prof") return true;
          if (u.senha === "prof" && cleanSenha === "prof123") return true;
          return false;
        });
        if (!user) {
          return NextResponse.json({ success: false, message: "E-mail ou senha inválidos." });
        }
        const { senha: _, ...safeUser } = user;
        return NextResponse.json({ success: true, user: safeUser });
      }

      case "GET_INITIAL_DATA": {
        const safeUsers = mockUsuarios.map(({ senha: _, ...u }) => u);
        return NextResponse.json({
          success: true,
          data: {
            disciplinas: mockDisciplinas,
            turmas: mockTurmas,
            alunos: mockAlunos,
            conselhos: mockConselhos,
            usuarios: safeUsers,
            permissoes: mockPermissoes,
          }
        });
      }

      case "SAVE_DISCIPLINA": {
        const d = body.data as Disciplina;
        if (!d.id) {
          d.id = "disc_" + Date.now();
          mockDisciplinas.push(d);
        } else {
          const idx = mockDisciplinas.findIndex(item => item.id === d.id);
          if (idx > -1) mockDisciplinas[idx] = d;
          else mockDisciplinas.push(d);
        }
        return NextResponse.json({ success: true, id: d.id });
      }

      case "DELETE_DISCIPLINA": {
        mockDisciplinas = mockDisciplinas.filter(d => d.id !== body.id);
        return NextResponse.json({ success: true });
      }

      case "SAVE_TURMA": {
        const turma = body.turma as Turma;
        const alunos = (body.alunos || []) as Aluno[];
        if (!turma.id) {
          turma.id = "turma_" + Date.now();
          mockTurmas.push(turma);
        } else {
          const idx = mockTurmas.findIndex(t => t.id === turma.id);
          if (idx > -1) mockTurmas[idx] = turma;
          else mockTurmas.push(turma);
        }

        // Atualiza ou insere alunos
        if (alunos.length > 0) {
          mockAlunos = mockAlunos.filter(a => a.turma_id !== turma.id);
          alunos.forEach((a, idx) => {
            mockAlunos.push({
              id: a.id || ("aln_" + turma.id + "_" + (idx + 1)),
              turma_id: turma.id,
              numero_chamada: a.numero_chamada || (idx + 1),
              nome_completo: a.nome_completo
            });
          });
        }
        return NextResponse.json({ success: true, turmaId: turma.id });
      }

      case "DELETE_TURMA": {
        mockTurmas = mockTurmas.filter(t => t.id !== body.id);
        mockAlunos = mockAlunos.filter(a => a.turma_id !== body.id);
        return NextResponse.json({ success: true });
      }

      case "SAVE_PROFESSOR": {
        const prof = body.data;
        prof.perfil = "PROFESSOR";
        if (prof.ativo === undefined) prof.ativo = true;
        if (!prof.id) {
          prof.id = "usr_prof_" + Date.now();
          mockUsuarios.push(prof);
        } else {
          const idx = mockUsuarios.findIndex(u => u.id === prof.id);
          if (idx > -1) mockUsuarios[idx] = { ...mockUsuarios[idx], ...prof };
          else mockUsuarios.push(prof);
        }
        return NextResponse.json({ success: true, id: prof.id });
      }

      case "DELETE_PROFESSOR": {
        mockUsuarios = mockUsuarios.filter(u => u.id !== body.id);
        return NextResponse.json({ success: true });
      }

      case "RESET_PASSWORD": {
        const { usuarioId, novaSenha, senhaAtual } = body;
        if (!usuarioId) {
          return NextResponse.json({ success: false, message: "ID do usuário não fornecido." });
        }
        if (!novaSenha || String(novaSenha).trim().length < 4) {
          return NextResponse.json({ success: false, message: "A nova senha deve possuir pelo menos 4 caracteres." });
        }

        const user = mockUsuarios.find(u => u.id === usuarioId);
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
        return NextResponse.json({
          success: true,
          message: `Senha de ${user.nome} redefinida com sucesso!`
        });
      }

      case "SAVE_CONSELHO": {
        const cons = body.data as Conselho;
        if (!cons.id) {
          cons.id = "csl_" + Date.now();
          mockConselhos.push(cons);
        } else {
          const idx = mockConselhos.findIndex(c => c.id === cons.id);
          if (idx > -1) mockConselhos[idx] = cons;
          else mockConselhos.push(cons);
        }
        return NextResponse.json({ success: true, id: cons.id });
      }

      case "DELETE_CONSELHO": {
        mockConselhos = mockConselhos.filter(c => c.id !== body.id);
        return NextResponse.json({ success: true });
      }

      case "SAVE_PERMISSOES": {
        const novasPermissoes = body.permissoes as Permissao[];
        mockPermissoes = novasPermissoes;
        return NextResponse.json({ success: true });
      }

      case "GET_TEACHER_ATA": {
        const { conselhoId, disciplinaId } = body;
        const conselho = mockConselhos.find(c => c.id === conselhoId);
        if (!conselho) return NextResponse.json({ success: false, message: "Conselho não encontrado" });
        const turma = mockTurmas.find(t => t.id === conselho.turma_id);
        const disciplina = mockDisciplinas.find(d => d.id === disciplinaId);
        const alunos = mockAlunos
          .filter(a => a.turma_id === conselho.turma_id)
          .sort((a, b) => a.numero_chamada - b.numero_chamada);
        const registros = mockRegistros.filter(
          r => r.conselho_id === conselhoId && r.disciplina_id === disciplinaId
        );

        return NextResponse.json({
          success: true,
          data: { conselho, turma, disciplina, alunos, registros }
        });
      }

      case "SAVE_ATA_ENTRIES": {
        const { conselhoId, disciplinaId, usuarioId, registros } = body;
        (registros as RegistroAta[]).forEach(reg => {
          const idx = mockRegistros.findIndex(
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
            mockRegistros[idx] = item;
          } else {
            mockRegistros.push(item);
          }
        });

        return NextResponse.json({ success: true, message: "Registros salvos com sucesso!" });
      }

      case "GET_CONSOLIDATED_ATA": {
        const { conselhoId } = body;
        const conselho = mockConselhos.find(c => c.id === conselhoId);
        if (!conselho) return NextResponse.json({ success: false, message: "Conselho não encontrado" });
        const turma = mockTurmas.find(t => t.id === conselho.turma_id);
        const alunos = mockAlunos
          .filter(a => a.turma_id === conselho.turma_id)
          .sort((a, b) => a.numero_chamada - b.numero_chamada);
        const disciplinas = [...mockDisciplinas].sort((a, b) => a.ordem - b.ordem);
        const registros = mockRegistros.filter(r => r.conselho_id === conselhoId);

        const profsIds = Array.from(new Set(registros.map(r => r.usuario_id)));
        const professoresPreencheram = mockUsuarios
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
        // Fallback local: monta o payload e tenta enviar ao Google Apps Script
        const syncTargetUrl = String(body.scriptUrl || activeUrl).trim();
        const syncPayload = {
          disciplinas: mockDisciplinas,
          turmas: mockTurmas,
          alunos: mockAlunos,
          usuarios: mockUsuarios,
          conselhos: mockConselhos,
          permissoes: mockPermissoes,
          registros: mockRegistros,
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
              return NextResponse.json({
                success: true,
                message: "Banco de dados completo salvo e sincronizado com sucesso na sua Planilha Google!",
                data: syncPayload,
              });
            } else {
              return NextResponse.json({
                success: false,
                message: syncData?.message || "A planilha Google retornou erro ao sincronizar os dados.",
                data: syncPayload,
              });
            }
          } catch (syncErr: any) {
            return NextResponse.json({
              success: false,
              message: `Não foi possível enviar para a planilha Google: ${syncErr?.message || "Falha de rede"}. Os dados locais foram preservados.`,
              data: syncPayload,
            });
          }
        }

        return NextResponse.json({
          success: true,
          message: "Dados preparados com sucesso! Para sincronizar com o Google Drive, informe a URL do Web App.",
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
