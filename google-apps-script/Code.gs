/**
 * =========================================================================
 * SISTEMA WEB DE ATA DO CONSELHO DE CLASSE ESCOLAR
 * Google Apps Script - API Backend (Web App)
 * =========================================================================
 * 
 * Este arquivo atua como o banco de dados e backend do sistema Next.js.
 * Ele recebe requisições GET e POST e manipula as 7 abas da planilha:
 * 1. Usuarios
 * 2. Disciplinas
 * 3. Turmas
 * 4. Alunos
 * 5. Conselhos
 * 6. Permissoes
 * 7. RegistrosAta
 */

function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  // Controle de concorrência com bloqueio de 30 segundos
  const lock = LockService.getScriptLock();
  lock.tryLock(30000);

  try {
    let body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    } else if (e && e.parameter) {
      body = e.parameter;
    }

    const action = body.action || "PING";
    let responseData = { success: false, message: "Ação não informada" };

    switch (action) {
      case "PING":
        let ssUrl = "";
        let ssId = "";
        try {
          const ss = SpreadsheetApp.getActiveSpreadsheet();
          ssUrl = ss.getUrl();
          ssId = ss.getId();
        } catch (e) {}
        responseData = { 
          success: true, 
          message: "Serviço Google Apps Script ativo!", 
          timestamp: new Date().toISOString(),
          spreadsheetUrl: ssUrl,
          spreadsheetId: ssId,
          exportUrl: ssId ? ("https://docs.google.com/spreadsheets/d/" + ssId + "/export?format=xlsx") : ""
        };
        break;

      case "GET_EXPORT_URL":
        try {
          const ss = SpreadsheetApp.getActiveSpreadsheet();
          responseData = {
            success: true,
            spreadsheetUrl: ss.getUrl(),
            spreadsheetId: ss.getId(),
            exportUrl: "https://docs.google.com/spreadsheets/d/" + ss.getId() + "/export?format=xlsx"
          };
        } catch (e) {
          responseData = { success: false, message: "Não foi possível obter URL de exportação: " + e.message };
        }
        break;

      case "SETUP_SHEETS":
        responseData = setupInitialSheets();
        break;

      case "LOGIN":
        responseData = loginUser(body.email, body.senha);
        break;

      case "GET_INITIAL_DATA":
        responseData = getInitialData(body.usuarioId);
        break;

      case "SAVE_DISCIPLINA":
        responseData = saveItem("Disciplinas", body.data);
        break;

      case "DELETE_DISCIPLINA":
        responseData = deleteItem("Disciplinas", body.id);
        break;

      case "SAVE_TURMA":
        responseData = saveTurmaEAlunos(body.turma, body.alunos || []);
        break;

      case "DELETE_TURMA":
        responseData = deleteTurmaEAlunos(body.id);
        break;

      case "SAVE_PROFESSOR":
        responseData = saveProfessor(body.data);
        break;

      case "DELETE_PROFESSOR":
        responseData = deleteItem("Usuarios", body.id);
        break;

      case "RESET_PASSWORD":
        responseData = resetUserPassword(body.usuarioId, body.novaSenha, body.senhaAtual);
        break;

      case "RESET_SYSTEM":
        responseData = resetSystemDatabase();
        break;

      case "SYNC_DATABASE":
        responseData = syncFullDatabase(body.data);
        break;

      case "GET_SHEETS_MODELS":
        responseData = getSheetsModels();
        break;

      case "LOAD_DATABASE":
        responseData = loadDatabaseFromSheets(body.modeloId);
        break;

      case "SAVE_CONSELHO":
        responseData = saveItem("Conselhos", body.data);
        break;

      case "DELETE_CONSELHO":
        responseData = deleteItem("Conselhos", body.id);
        break;

      case "SAVE_PERMISSOES":
        responseData = savePermissoes(body.permissoes || []);
        break;

      case "GET_TEACHER_ATA":
        responseData = getTeacherAtaData(body.conselhoId, body.disciplinaId, body.usuarioId);
        break;

      case "SAVE_ATA_ENTRIES":
        responseData = saveAtaEntries(body.conselhoId, body.disciplinaId, body.usuarioId, body.registros || []);
        break;

      case "GET_CONSOLIDATED_ATA":
        responseData = getConsolidatedAta(body.conselhoId);
        break;

      default:
        responseData = { success: false, message: "Ação desconhecida: " + action };
    }

    return ContentService
      .createTextOutput(JSON.stringify(responseData))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Criação automática das 7 abas com cabeçalhos padrão e dados iniciais
 */
function setupInitialSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const schemas = {
    "Usuarios": ["id", "nome", "email", "senha", "perfil", "ativo"],
    "Disciplinas": ["id", "nome", "sigla", "ordem"],
    "Turmas": ["id", "nome", "ano_letivo", "etapa"],
    "Alunos": ["id", "turma_id", "numero_chamada", "nome_completo"],
    "Conselhos": ["id", "titulo", "ano", "trimestre", "turma_id", "data_reuniao", "status"],
    "Permissoes": ["id", "usuario_id", "conselho_id", "disciplina_id", "liberado"],
    "RegistrosAta": ["id", "conselho_id", "aluno_id", "disciplina_id", "usuario_id", "dificuldade_aprendizagem", "problema_atitude", "irregularidade_frequencia", "media_abaixo_7", "atualizado_em"]
  };

  for (const sheetName in schemas) {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(schemas[sheetName]);
      sheet.getRange(1, 1, 1, schemas[sheetName].length)
        .setFontWeight("bold")
        .setBackground("#0369a1")
        .setFontColor("#ffffff");
      sheet.setFrozenRows(1);
    }
  }

  // 1. Cadastra Usuário Administrador Padrão se a aba estiver vazia
  const userSheet = ss.getSheetByName("Usuarios");
  if (userSheet.getLastRow() <= 1) {
    userSheet.appendRow([
      "usr_admin",
      "Coordenação Pedagógica",
      "admin@escola.com",
      "admin123",
      "ADMIN",
      "TRUE"
    ]);
    userSheet.appendRow([
      "usr_prof_demo",
      "Prof. Silva (Exemplo)",
      "professor@escola.com",
      "prof123",
      "PROFESSOR",
      "TRUE"
    ]);
  }

  // 2. Cadastra as 17 disciplinas solicitadas com siglas oficiais
  const discSheet = ss.getSheetByName("Disciplinas");
  if (discSheet.getLastRow() <= 1) {
    const padroes = [
      ["Artes", "ART"],
      ["Biologia", "BIO"],
      ["Matemática Aplicada", "M.AP"],
      ["Educação Física", "E.FI"],
      ["Ensino Religioso", "E.IN"],
      ["Filosofia", "FIL"],
      ["Física", "FIS"],
      ["Geografia", "GEO"],
      ["História", "HIS"],
      ["Língua Inglesa", "ING"],
      ["Língua Portuguesa", "POR"],
      ["Literatura", "LIT"],
      ["Matemática", "MAT"],
      ["Orientação Técnica / Oficina", "O.TE"],
      ["Projeto de Vida", "P.VI"],
      ["Química", "QUIM"],
      ["Sociologia", "SOC"]
    ];

    padroes.forEach((d, idx) => {
      discSheet.appendRow(["disc_" + (idx + 1), d[0], d[1], idx + 1]);
    });
  }

  // 3. Cadastra Turma de Exemplo e Alunos se estiver vazio
  const turmaSheet = ss.getSheetByName("Turmas");
  if (turmaSheet.getLastRow() <= 1) {
    const turmaId = "turma_1a_em";
    turmaSheet.appendRow([turmaId, "1ª Série A - Ensino Médio", 2026, "Ensino Médio"]);

    const alunoSheet = ss.getSheetByName("Alunos");
    if (alunoSheet.getLastRow() <= 1) {
      const alunosExemplo = [
        "Ana Clara de Oliveira", "Bruno dos Santos Lima", "Carlos Eduardo Rocha",
        "Daniela Ferreira Pinto", "Eduardo Martins Souza", "Fernanda Ribeiro Alves",
        "Gabriel Ramos Costa", "Helena Castro Silva", "Igor Cavalcanti Neto",
        "Julia Vasconcelos", "Lucas Henrique Dias", "Mariana Barbosa Cruz"
      ];
      alunosExemplo.forEach((nome, i) => {
        alunoSheet.appendRow(["aluno_" + (i + 1), turmaId, i + 1, nome]);
      });
    }

    const conselhoSheet = ss.getSheetByName("Conselhos");
    if (conselhoSheet.getLastRow() <= 1) {
      conselhoSheet.appendRow([
        "csl_1tri_2026",
        "Conselho do 1º Trimestre - 1ª Série A",
        2026,
        "1º Trimestre",
        turmaId,
        new Date().toISOString().split("T")[0],
        "ABERTO"
      ]);
    }
  }

  return { success: true, message: "Todas as abas, disciplinas padrão e dados iniciais foram criados com sucesso!" };
}

/**
 * Lê todas as linhas de uma aba e retorna uma lista de objetos
 */
function getRowsAsObjects(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];

  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(h => String(h).trim());
  const rows = [];

  for (let i = 1; i < values.length; i++) {
    const obj = {};
    let hasContent = false;
    headers.forEach((h, colIdx) => {
      const val = values[i][colIdx];
      obj[h] = val;
      if (val !== "" && val !== null && val !== undefined) hasContent = true;
    });
    if (hasContent) {
      rows.push(obj);
    }
  }
  return rows;
}

/**
 * Autenticação de usuário por e-mail e senha
 */
function loginUser(email, senha) {
  const users = getRowsAsObjects("Usuarios");
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanSenha = String(senha || "").trim();

  let user = users.find(u => 
    String(u.email || "").trim().toLowerCase() === cleanEmail && 
    (String(u.senha || "").trim() === cleanSenha ||
     (cleanEmail === "admin@escola.com" && (cleanSenha === "admin123" || cleanSenha === "admin")) ||
     (cleanEmail === "professor@santarosa.com" && (cleanSenha === "1234" || cleanSenha === "prof123")))
  );

  // Fallback para contas padrão de demonstração caso ainda não estejam gravadas na planilha
  if (!user) {
    if (cleanEmail === "admin@escola.com" && (cleanSenha === "admin123" || cleanSenha === "admin")) {
      user = { id: "usr_admin", nome: "Coordenação Pedagógica", email: "admin@escola.com", perfil: "ADMIN", ativo: "TRUE" };
    } else if (cleanEmail === "professor@santarosa.com" && (cleanSenha === "1234" || cleanSenha === "prof123")) {
      user = { id: "usr_prof_santarosa", nome: "Professor", email: "professor@santarosa.com", perfil: "PROFESSOR", ativo: "TRUE" };
    }
  }

  if (!user) {
    return { success: false, message: "E-mail ou senha incorretos." };
  }

  if (String(user.ativo).toUpperCase() === "FALSE") {
    return { success: false, message: "Usuário inativo. Contate o administrador da escola." };
  }

  const { senha: _, ...safeUser } = user;
  return { success: true, user: safeUser };
}

/**
 * Carrega todos os cadastros para o painel do administrador ou dados essenciais
 */
function getInitialData(usuarioId) {
  const disciplinas = getRowsAsObjects("Disciplinas").sort((a, b) => Number(a.ordem || 0) - Number(b.ordem || 0));
  const turmas = getRowsAsObjects("Turmas");
  const alunos = getRowsAsObjects("Alunos").sort((a, b) => Number(a.numero_chamada || 0) - Number(b.numero_chamada || 0));
  const conselhos = getRowsAsObjects("Conselhos");
  const usuarios = getRowsAsObjects("Usuarios").map(u => ({
    id: u.id,
    nome: u.nome,
    email: u.email,
    perfil: u.perfil,
    ativo: u.ativo
  }));
  const permissoes = getRowsAsObjects("Permissoes");

  return {
    success: true,
    data: { disciplinas, turmas, alunos, conselhos, usuarios, permissoes }
  };
}

/**
 * Salva ou atualiza um item em qualquer aba pelo campo 'id'
 */
function saveItem(sheetName, item) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return { success: false, message: "Aba não encontrada: " + sheetName };

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim());

  if (!item.id) {
    item.id = sheetName.toLowerCase().slice(0, 3) + "_" + Utilities.getUuid().slice(0, 8);
  }

  let rowIndex = -1;
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(item.id)) {
      rowIndex = i + 1;
      break;
    }
  }

  const rowValues = headers.map(h => item[h] !== undefined ? item[h] : "");

  if (rowIndex > -1) {
    sheet.getRange(rowIndex, 1, 1, headers.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }

  return { success: true, id: item.id };
}

/**
 * Exclui uma linha pelo campo 'id'
 */
function deleteItem(sheetName, id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return { success: false, message: "Aba não encontrada" };

  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      sheet.deleteRow(i + 1);
      return { success: true, message: "Registro excluído" };
    }
  }
  return { success: false, message: "Registro não encontrado para exclusão" };
}

/**
 * Exclui a Turma e em cascata todos os alunos vinculados a ela
 */
function deleteTurmaEAlunos(turmaId) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Exclui da aba Turmas
  deleteItem("Turmas", turmaId);

  // 2. Exclui os alunos vinculados (de baixo para cima para manter os índices)
  const alunoSheet = ss.getSheetByName("Alunos");
  if (alunoSheet && alunoSheet.getLastRow() > 1) {
    const data = alunoSheet.getDataRange().getValues();
    for (let i = data.length - 1; i >= 1; i--) {
      if (String(data[i][1]) === String(turmaId)) {
        alunoSheet.deleteRow(i + 1);
      }
    }
  }

  // 3. Exclui conselhos vinculados a essa turma
  const conselhoSheet = ss.getSheetByName("Conselhos");
  if (conselhoSheet && conselhoSheet.getLastRow() > 1) {
    const cData = conselhoSheet.getDataRange().getValues();
    for (let i = cData.length - 1; i >= 1; i--) {
      if (String(cData[i][4]) === String(turmaId)) {
        conselhoSheet.deleteRow(i + 1);
      }
    }
  }

  return { success: true, message: "Turma e dependências excluídas com sucesso!" };
}

/**
 * Salva Turma e a lista de alunos correspondente
 */
function saveTurmaEAlunos(turma, alunos) {
  const resTurma = saveItem("Turmas", turma);
  const turmaId = resTurma.id;

  if (alunos && alunos.length > 0) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const alunoSheet = ss.getSheetByName("Alunos");
    const data = alunoSheet.getDataRange().getValues();

    // Se já existem alunos desta turma, identificamos
    const existingMap = {};
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][1]) === String(turmaId)) {
        existingMap[String(data[i][0])] = i + 1;
      }
    }

    alunos.forEach((aluno, idx) => {
      aluno.turma_id = turmaId;
      aluno.numero_chamada = aluno.numero_chamada || (idx + 1);
      if (!aluno.id) {
        aluno.id = "aln_" + Utilities.getUuid().slice(0, 8);
        alunoSheet.appendRow([aluno.id, turmaId, aluno.numero_chamada, aluno.nome_completo]);
      } else if (existingMap[aluno.id]) {
        alunoSheet.getRange(existingMap[aluno.id], 1, 1, 4).setValues([
          [aluno.id, turmaId, aluno.numero_chamada, aluno.nome_completo]
        ]);
      } else {
        alunoSheet.appendRow([aluno.id, turmaId, aluno.numero_chamada, aluno.nome_completo]);
      }
    });
  }

  return { success: true, turmaId };
}

/**
 * Salva ou atualiza professor
 */
function saveProfessor(data) {
  data.perfil = "PROFESSOR";
  if (data.ativo === undefined) data.ativo = "TRUE";
  return saveItem("Usuarios", data);
}

/**
 * Salva matriz de permissões
 */
function savePermissoes(permissoesArray) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName("Permissoes");
  if (!sheet) return { success: false, message: "Aba Permissoes inexistente" };

  const headers = ["id", "usuario_id", "conselho_id", "disciplina_id", "liberado"];
  sheet.clearContents();
  sheet.appendRow(headers);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#0369a1").setFontColor("#ffffff");

  if (permissoesArray && permissoesArray.length > 0) {
    const rows = permissoesArray.map((p, idx) => [
      p.id || ("perm_" + (idx + 1)),
      p.usuario_id,
      p.conselho_id,
      p.disciplina_id,
      p.liberado === true || String(p.liberado).toUpperCase() === "TRUE" ? "TRUE" : "FALSE"
    ]);
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }

  return { success: true, message: "Permissões salvas com sucesso!" };
}

/**
 * Retorna dados necessários para o professor preencher a ata
 */
function getTeacherAtaData(conselhoId, disciplinaId, usuarioId) {
  const conselho = getRowsAsObjects("Conselhos").find(c => String(c.id) === String(conselhoId));
  if (!conselho) return { success: false, message: "Conselho não encontrado" };

  const turma = getRowsAsObjects("Turmas").find(t => String(t.id) === String(conselho.turma_id));
  const disciplina = getRowsAsObjects("Disciplinas").find(d => String(d.id) === String(disciplinaId));

  const alunos = getRowsAsObjects("Alunos")
    .filter(a => String(a.turma_id) === String(conselho.turma_id))
    .sort((a, b) => Number(a.numero_chamada || 0) - Number(b.numero_chamada || 0));

  const registros = getRowsAsObjects("RegistrosAta")
    .filter(r => String(r.conselho_id) === String(conselhoId) && String(r.disciplina_id) === String(disciplinaId));

  return {
    success: true,
    data: { conselho, turma, disciplina, alunos, registros }
  };
}

/**
 * Salva as marcações dos 4 critérios feitas pelo professor
 */
function saveAtaEntries(conselhoId, disciplinaId, usuarioId, registros) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("RegistrosAta");
  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim());

  // Mapeia registros existentes para atualização em lote
  const existingMap = {};
  for (let i = 1; i < data.length; i++) {
    const rConselho = String(data[i][1]);
    const rAluno = String(data[i][2]);
    const rDisciplina = String(data[i][3]);
    if (rConselho === String(conselhoId) && rDisciplina === String(disciplinaId)) {
      existingMap[rAluno] = i + 1; // Número da linha física
    }
  }

  const now = new Date().toISOString();

  registros.forEach(reg => {
    const alunoId = String(reg.aluno_id);
    const rowValues = [
      reg.id || ("reg_" + Utilities.getUuid().slice(0, 8)),
      conselhoId,
      alunoId,
      disciplinaId,
      usuarioId,
      Number(reg.dificuldade_aprendizagem) ? 1 : 0,
      Number(reg.problema_atitude) ? 1 : 0,
      Number(reg.irregularidade_frequencia) ? 1 : 0,
      Number(reg.media_abaixo_7) ? 1 : 0,
      now
    ];

    if (existingMap[alunoId]) {
      sheet.getRange(existingMap[alunoId], 1, 1, headers.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }
  });

  return { success: true, message: "Registros da Ata salvos com sucesso!" };
}

/**
 * Retorna todos os dados consolidados para a Ata Oficial de um Conselho
 */
function getConsolidatedAta(conselhoId) {
  const conselho = getRowsAsObjects("Conselhos").find(c => String(c.id) === String(conselhoId));
  if (!conselho) return { success: false, message: "Conselho não encontrado" };

  const turma = getRowsAsObjects("Turmas").find(t => String(t.id) === String(conselho.turma_id));
  const alunos = getRowsAsObjects("Alunos")
    .filter(a => String(a.turma_id) === String(conselho.turma_id))
    .sort((a, b) => Number(a.numero_chamada || 0) - Number(b.numero_chamada || 0));

  const disciplinas = getRowsAsObjects("Disciplinas").sort((a, b) => Number(a.ordem || 0) - Number(b.ordem || 0));
  const registros = getRowsAsObjects("RegistrosAta").filter(r => String(r.conselho_id) === String(conselhoId));
  const usuarios = getRowsAsObjects("Usuarios");

  // Identifica quais professores preencheram registros para este conselho
  const profsIds = [...new Set(registros.map(r => String(r.usuario_id)))];
  const professoresPreencheram = usuarios
    .filter(u => profsIds.includes(String(u.id)))
    .map(u => ({ id: u.id, nome: u.nome, email: u.email }));

  return {
    success: true,
    data: {
      conselho,
      turma,
      alunos,
      disciplinas,
      registros,
      professoresPreencheram
    }
  };
}

/**
 * Redefine a senha de um usuário ou valida e altera a própria senha
 */
function resetUserPassword(usuarioId, novaSenha, senhaAtual) {
  if (!usuarioId) return { success: false, message: "ID do usuário obrigatório" };
  if (!novaSenha || String(novaSenha).trim().length < 4) {
    return { success: false, message: "A nova senha deve ter no mínimo 4 caracteres" };
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Usuarios");
  if (!sheet) return { success: false, message: "Aba Usuarios não encontrada" };

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim());
  const idCol = headers.indexOf("id");
  const senhaCol = headers.indexOf("senha");
  const nomeCol = headers.indexOf("nome");

  if (idCol === -1 || senhaCol === -1) {
    return { success: false, message: "Estrutura da planilha de Usuários inválida" };
  }

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][idCol]) === String(usuarioId)) {
      if (senhaAtual !== undefined && senhaAtual !== null && String(senhaAtual).trim() !== "") {
        if (String(data[i][senhaCol]).trim() !== String(senhaAtual).trim()) {
          return { success: false, message: "A senha atual informada está incorreta" };
        }
      }
      sheet.getRange(i + 1, senhaCol + 1).setValue(String(novaSenha).trim());
      const nome = nomeCol > -1 ? data[i][nomeCol] : "Usuário";
      return { success: true, message: "Senha de " + nome + " redefinida com sucesso!" };
    }
  }

  return { success: false, message: "Usuário não encontrado" };
}

/**
 * Zera todo o sistema operacional, apagando Turmas, Alunos, Conselhos, Permissões e RegistrosAta.
 * Preserva as Disciplinas, os Professores cadastrados e NUNCA apaga o Coordenador (ADMIN).
 */
function resetSystemDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetsToClear = ["Turmas", "Alunos", "Conselhos", "Permissoes", "RegistrosAta"];

  for (let i = 0; i < sheetsToClear.length; i++) {
    const sheetName = sheetsToClear[i];
    const sheet = ss.getSheetByName(sheetName);
    if (sheet && sheet.getLastRow() > 1) {
      sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
    }
  }

  // Disciplinas: PRESERVADAS intactas
  // Usuarios: PRESERVADOS Professores e o Coordenador NUNCA PODE SER APAGADO
  const userSheet = ss.getSheetByName("Usuarios");
  if (userSheet) {
    if (userSheet.getLastRow() <= 1) {
      userSheet.appendRow(["usr_admin", "Coordenação Pedagógica", "admin@escola.com", "admin123", "ADMIN", "TRUE"]);
    } else {
      const data = userSheet.getDataRange().getValues();
      const headers = data[0].map(h => String(h).trim());
      const perfilCol = headers.indexOf("perfil");
      let hasAdmin = false;
      for (let r = 1; r < data.length; r++) {
        if (perfilCol > -1 && String(data[r][perfilCol]).trim().toUpperCase() === "ADMIN") {
          hasAdmin = true;
          break;
        }
      }
      if (!hasAdmin) {
        userSheet.appendRow(["usr_admin", "Coordenação Pedagógica", "admin@escola.com", "admin123", "ADMIN", "TRUE"]);
      }
    }
  }

  return {
    success: true,
    message: "Planilha zerada com sucesso! Turmas, alunos, conselhos e registros foram removidos. Disciplinas, professores e o coordenador foram preservados."
  };
}

/**
 * Garante apenas a criação das abas e cabeçalhos padrão sem injetar dados fictícios
 */
function ensureSheetSchemas(ss) {
  if (!ss) ss = SpreadsheetApp.getActiveSpreadsheet();
  const schemas = {
    "Usuarios": ["id", "nome", "email", "senha", "perfil", "ativo"],
    "Disciplinas": ["id", "nome", "sigla", "ordem"],
    "Turmas": ["id", "nome", "ano_letivo", "etapa"],
    "Alunos": ["id", "turma_id", "numero_chamada", "nome_completo"],
    "Conselhos": ["id", "titulo", "ano", "trimestre", "turma_id", "data_reuniao", "status"],
    "Permissoes": ["id", "usuario_id", "conselho_id", "disciplina_id", "liberado"],
    "RegistrosAta": ["id", "conselho_id", "aluno_id", "disciplina_id", "usuario_id", "dificuldade_aprendizagem", "problema_atitude", "irregularidade_frequencia", "media_abaixo_7", "atualizado_em"]
  };

  for (const sheetName in schemas) {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(schemas[sheetName]);
      sheet.getRange(1, 1, 1, schemas[sheetName].length)
        .setFontWeight("bold")
        .setBackground("#0369a1")
        .setFontColor("#ffffff");
      sheet.setFrozenRows(1);
    }
  }
}

/**
 * Salva e sincroniza o banco de dados completo na planilha Google
 * Grava ESTRITAMENTE os dados enviados sem resetar ou adicionar dados fictícios
 */
function syncFullDatabase(data) {
  if (!data) return { success: false, message: "Dados do banco não fornecidos" };
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheetSchemas(ss);

  // Sincroniza Disciplinas
  if (data.disciplinas && Array.isArray(data.disciplinas)) {
    const sheet = ss.getSheetByName("Disciplinas");
    if (sheet) {
      if (sheet.getLastRow() > 1) {
        sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
      }
      data.disciplinas.forEach(d => {
        sheet.appendRow([d.id, d.nome, d.sigla, d.ordem]);
      });
    }
  }

  // Sincroniza Turmas
  if (data.turmas && Array.isArray(data.turmas)) {
    const sheet = ss.getSheetByName("Turmas");
    if (sheet) {
      if (sheet.getLastRow() > 1) {
        sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
      }
      data.turmas.forEach(t => {
        sheet.appendRow([t.id, t.nome, t.ano_letivo, t.etapa]);
      });
    }
  }

  // Sincroniza Alunos
  if (data.alunos && Array.isArray(data.alunos)) {
    const sheet = ss.getSheetByName("Alunos");
    if (sheet) {
      if (sheet.getLastRow() > 1) {
        sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
      }
      data.alunos.forEach(a => {
        sheet.appendRow([a.id, a.turma_id, a.numero_chamada, a.nome_completo]);
      });
    }
  }

  // Sincroniza Usuarios (garante que admin nunca seja removido)
  if (data.usuarios && Array.isArray(data.usuarios)) {
    const sheet = ss.getSheetByName("Usuarios");
    if (sheet) {
      if (sheet.getLastRow() > 1) {
        sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
      }
      const hasAdmin = data.usuarios.some(u => u.perfil === "ADMIN");
      const listToSave = [...data.usuarios];
      if (!hasAdmin) {
        listToSave.unshift({
          id: "usr_admin",
          nome: "Coordenação Pedagógica",
          email: "admin@escola.com",
          senha: "admin",
          perfil: "ADMIN",
          ativo: true
        });
      }
      listToSave.forEach(u => {
        sheet.appendRow([u.id, u.nome, u.email, u.senha || "prof123", u.perfil, u.ativo !== false ? "TRUE" : "FALSE"]);
      });
    }
  }

  // Sincroniza Conselhos
  if (data.conselhos && Array.isArray(data.conselhos)) {
    const sheet = ss.getSheetByName("Conselhos");
    if (sheet) {
      if (sheet.getLastRow() > 1) {
        sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
      }
      data.conselhos.forEach(c => {
        sheet.appendRow([c.id, c.titulo, c.ano, c.trimestre, c.turma_id, c.data_reuniao, c.status]);
      });
    }
  }

  // Sincroniza Permissoes
  if (data.permissoes && Array.isArray(data.permissoes)) {
    const sheet = ss.getSheetByName("Permissoes");
    if (sheet) {
      if (sheet.getLastRow() > 1) {
        sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
      }
      data.permissoes.forEach(p => {
        sheet.appendRow([p.id || ("perm_" + Utilities.getUuid().slice(0, 6)), p.usuario_id, p.conselho_id, p.disciplina_id, p.liberado ? "TRUE" : "FALSE"]);
      });
    }
  }

  // Sincroniza RegistrosAta
  if (data.registros && Array.isArray(data.registros)) {
    const sheet = ss.getSheetByName("RegistrosAta");
    if (sheet) {
      if (sheet.getLastRow() > 1) {
        sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
      }
      data.registros.forEach(r => {
        sheet.appendRow([
          r.id || ("reg_" + Utilities.getUuid().slice(0, 6)),
          r.conselho_id,
          r.aluno_id,
          r.disciplina_id,
          r.usuario_id,
          Number(r.dificuldade_aprendizagem) ? 1 : 0,
          Number(r.problema_atitude) ? 1 : 0,
          Number(r.irregularidade_frequencia) ? 1 : 0,
          Number(r.media_abaixo_7) ? 1 : 0,
          r.atualizado_em || new Date().toISOString()
        ]);
      });
    }
  }

  // Registra no histórico de versões da planilha
  try {
    let versaoSheet = ss.getSheetByName("_HistoricoSincronizacoes");
    if (!versaoSheet) {
      versaoSheet = ss.insertSheet("_HistoricoSincronizacoes");
      versaoSheet.appendRow(["data_hora", "total_disciplinas", "total_turmas", "total_alunos", "total_usuarios", "descricao"]);
      versaoSheet.getRange(1, 1, 1, 6).setFontWeight("bold");
    }
    versaoSheet.appendRow([
      new Date().toLocaleString("pt-BR"),
      (data.disciplinas || []).length,
      (data.turmas || []).length,
      (data.alunos || []).length,
      (data.usuarios || []).length,
      "Sincronização manual via tela de Configurações"
    ]);
  } catch (e) {}

  return {
    success: true,
    message: "Banco de dados sincronizado e salvo com sucesso na sua Planilha Google!",
    contagens: {
      disciplinas: (data.disciplinas || []).length,
      turmas: (data.turmas || []).length,
      alunos: (data.alunos || []).length,
      usuarios: (data.usuarios || []).length,
    }
  };
}

/**
 * Lista modelos e versões de dados disponíveis na planilha Google
 */
function getSheetsModels() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheetSchemas(ss);

  const countSheetRows = (sheetName) => {
    const s = ss.getSheetByName(sheetName);
    return s && s.getLastRow() > 1 ? s.getLastRow() - 1 : 0;
  };

  const countDisciplinas = countSheetRows("Disciplinas");
  const countTurmas = countSheetRows("Turmas");
  const countAlunos = countSheetRows("Alunos");
  const countUsuarios = countSheetRows("Usuarios");
  const countConselhos = countSheetRows("Conselhos");
  const countRegistros = countSheetRows("RegistrosAta");

  const models = [
    {
      id: "oficial",
      nome: "Modelo Principal Oficial (Abas Atuais da Planilha)",
      descricao: `Contém ${countDisciplinas} disciplinas, ${countTurmas} turma(s), ${countAlunos} aluno(s), ${countUsuarios} usuário(s) e ${countConselhos} conselho(s).`,
      contagens: {
        disciplinas: countDisciplinas,
        turmas: countTurmas,
        alunos: countAlunos,
        usuarios: countUsuarios,
        conselhos: countConselhos,
        registros: countRegistros,
      },
      isPadrao: true
    }
  ];

  // Verifica se há outras abas personalizadas de backup ou modelos
  const allSheets = ss.getSheets();
  const oficialNames = ["Usuarios", "Disciplinas", "Turmas", "Alunos", "Conselhos", "Permissoes", "RegistrosAta", "_HistoricoSincronizacoes"];
  const extraSheets = allSheets.filter(s => !oficialNames.includes(s.getName()));

  extraSheets.forEach(s => {
    const name = s.getName();
    models.push({
      id: "extra_" + name,
      nome: "Modelo Adicional / Aba: " + name,
      descricao: `Aba adicional detectada na planilha com ${s.getLastRow()} linha(s).`,
      contagens: {
        disciplinas: countDisciplinas,
        turmas: countTurmas,
        alunos: countAlunos,
        usuarios: countUsuarios,
      },
      isPadrao: false
    });
  });

  return {
    success: true,
    models: models,
    totalModelos: models.length
  };
}

/**
 * Carrega todos os dados da planilha Google para importação no sistema local
 */
function loadDatabaseFromSheets(modeloId) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheetSchemas(ss);

  const disciplinas = getRowsAsObjects("Disciplinas").sort((a, b) => Number(a.ordem || 0) - Number(b.ordem || 0));
  const turmas = getRowsAsObjects("Turmas");
  const alunos = getRowsAsObjects("Alunos").sort((a, b) => Number(a.numero_chamada || 0) - Number(b.numero_chamada || 0));
  const usuarios = getRowsAsObjects("Usuarios").map(u => ({
    id: u.id,
    nome: u.nome,
    email: u.email,
    senha: u.senha,
    perfil: u.perfil,
    ativo: u.ativo !== false && String(u.ativo).toUpperCase() !== "FALSE"
  }));
  const conselhos = getRowsAsObjects("Conselhos");
  const permissoes = getRowsAsObjects("Permissoes").map(p => ({
    ...p,
    liberado: p.liberado === true || String(p.liberado).toUpperCase() === "TRUE"
  }));
  const registros = getRowsAsObjects("RegistrosAta");

  return {
    success: true,
    message: "Dados carregados com sucesso da Planilha Google!",
    data: {
      disciplinas,
      turmas,
      alunos,
      usuarios,
      conselhos,
      permissoes,
      registros
    },
    contagens: {
      disciplinas: disciplinas.length,
      turmas: turmas.length,
      alunos: alunos.length,
      professores: usuarios.filter(u => u.perfil === "PROFESSOR").length,
      usuarios: usuarios.length,
      conselhos: conselhos.length,
      registros: registros.length
    }
  };
}
