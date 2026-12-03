/**
 * =========================================================================
 * SISTEMA WEB DE ATA DO CONSELHO DE CLASSE ESCOLAR
 * Google Apps Script - API Backend (Web App) - Versão Otimizada e Segura
 * =========================================================================
 */

const SCRIPT_SALT = "ATA_CONSELHO_SALT_2026_V1";
// Opcional: defina uma chave aqui e no Next.js (ex: "MINHA_CHAVE_SECRETA_123").
// Deixe "" (vazio) enquanto não configurar no frontend para não bloquear o acesso atual.
const API_SECRET_TOKEN = "";

function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  const lock = LockService.getScriptLock();
  const hasLock = lock.tryLock(30000);

  if (!hasLock) {
    return jsonResponse({
      success: false,
      message: "O servidor está ocupado processando outra gravação. Tente novamente em alguns segundos."
    });
  }

  try {
    let body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    } else if (e && e.parameter) {
      body = e.parameter;
    }

    const action = body.action || "PING";

    // Validação opcional de token para ações sensíveis (exceto PING)
    if (API_SECRET_TOKEN && action !== "PING") {
      if (String(body.apiToken || "") !== API_SECRET_TOKEN) {
        return jsonResponse({ success: false, message: "Acesso não autorizado (Token inválido)." });
      }
    }

    let responseData = { success: false, message: "Ação não informada" };

    switch (action) {
      case "PING":
        let ssUrl = "";
        let ssId = "";
        try {
          const ss = SpreadsheetApp.getActiveSpreadsheet();
          ssUrl = ss.getUrl();
          ssId = ss.getId();
        } catch (err) {}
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
        } catch (err) {
          responseData = { success: false, message: "Não foi possível obter URL de exportação: " + err.message };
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
        if (body.data && body.data.ordem !== undefined && body.data.ordem !== "") {
          body.data.ordem = Number(body.data.ordem);
        }
        responseData = saveItem("Disciplinas", body.data);
        break;

      case "DELETE_DISCIPLINA":
        responseData = deleteDisciplinaComValidacao(body.id);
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
        responseData = deleteConselhoComDependencias(body.id);
        break;

      case "SAVE_PERMISSOES":
        responseData = savePermissoes(body.permissoes || [], body.usuarioId, body.conselhoId);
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

    return jsonResponse(responseData);

  } catch (error) {
    return jsonResponse({ success: false, message: "Erro interno: " + error.message, error: error.toString() });
  } finally {
    if (hasLock) {
      lock.releaseLock();
    }
  }
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Gera hash SHA-256 para senhas (mantém compatibilidade com senhas antigas em texto puro na migração)
 */
function hashPassword(plainPassword) {
  const clean = String(plainPassword || "").trim();
  if (!clean) return "";
  if (clean.startsWith("sha256:")) return clean; // Já está com hash
  const rawHash = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    SCRIPT_SALT + ":" + clean,
    Utilities.Charset.UTF_8
  );
  const hex = rawHash.map(b => ("0" + (b & 0xFF).toString(16)).slice(-2)).join("");
  return "sha256:" + hex;
}

function verifyPassword(storedPassword, inputPassword) {
  const stored = String(storedPassword || "").trim();
  const input = String(inputPassword || "").trim();
  if (!stored || !input) return false;
  if (stored.startsWith("sha256:")) {
    return stored === hashPassword(input);
  }
  // Compatibilidade retroativa com senhas antigas ainda não criptografadas
  return stored === input;
}

/**
 * Garante a criação das 7 abas e cabeçalhos padrão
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
        .setBackground("#4C0519")
        .setFontColor("#ffffff");
      sheet.setFrozenRows(1);
    }
  }
}

/**
 * Criação automática das 7 abas com dados iniciais (somente se estiverem vazias)
 */
function setupInitialSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheetSchemas(ss);

  const userSheet = ss.getSheetByName("Usuarios");
  if (userSheet.getLastRow() <= 1) {
    userSheet.getRange(2, 1, 2, 6).setValues([
      ["usr_admin", "Coordenação Pedagógica", "admin@escola.com", hashPassword("admin123"), "ADMIN", "TRUE"],
      ["usr_prof_demo", "Prof. Silva (Exemplo)", "professor@escola.com", hashPassword("prof123"), "PROFESSOR", "TRUE"]
    ]);
  }

  const discSheet = ss.getSheetByName("Disciplinas");
  if (discSheet.getLastRow() <= 1) {
    const padroes = [
      ["Artes", "ART"], ["Biologia", "BIO"], ["Matemática Aplicada", "M.AP"],
      ["Educação Física", "E.FI"], ["Formação Humana", "FH"], ["Filosofia", "FIL"],
      ["Física", "FIS"], ["Geografia", "GEO"], ["História", "HIS"],
      ["Língua Inglesa", "ING"], ["Língua Portuguesa", "POR"], ["Literatura", "LIT"],
      ["Matemática", "MAT"], ["Escola da Inteligência", "EI"], ["Projeto de Vida", "P.VI"],
      ["Química", "QUIM"], ["Sociologia", "SOC"], ["Redação Nota Máxima", "REDAÇÃO"]
    ];
    const rows = padroes.map((d, idx) => ["disc_" + (idx + 1), d[0], d[1], idx + 1]);
    discSheet.getRange(2, 1, rows.length, 4).setValues(rows);
  }

  return { success: true, message: "Abas e estrutura inicial verificadas com sucesso!" };
}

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
 * Autenticação sem backdoors fixos no código
 */
function loginUser(email, senha) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheetSchemas(ss);

  const users = getRowsAsObjects("Usuarios");
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanSenha = String(senha || "").trim();

  // Apenas se a planilha estiver completamente sem nenhum usuário, cria o admin inicial
  if (users.length === 0 && cleanEmail === "admin@escola.com" && cleanSenha === "admin123") {
    const userSheet = ss.getSheetByName("Usuarios");
    userSheet.appendRow(["usr_admin", "Coordenação Pedagógica", "admin@escola.com", hashPassword("admin123"), "ADMIN", "TRUE"]);
    return {
      success: true,
      user: { id: "usr_admin", nome: "Coordenação Pedagógica", email: "admin@escola.com", perfil: "ADMIN", ativo: "TRUE" }
    };
  }

  const user = users.find(u =>
    String(u.email || "").trim().toLowerCase() === cleanEmail &&
    verifyPassword(u.senha, cleanSenha)
  );

  if (!user) {
    return { success: false, message: "E-mail ou senha incorretos." };
  }

  if (String(user.ativo).toUpperCase() === "FALSE") {
    return { success: false, message: "Usuário inativo. Contate a coordenação pedagógica." };
  }

  const { senha: _, ...safeUser } = user;
  return { success: true, user: safeUser };
}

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
 * Impede exclusão de disciplina se já houver registros lançados na Ata
 */
function deleteDisciplinaComValidacao(disciplinaId) {
  const registros = getRowsAsObjects("RegistrosAta");
  const emUso = registros.some(r => String(r.disciplina_id) === String(disciplinaId));
  if (emUso) {
    return {
      success: false,
      message: "Não é possível excluir esta disciplina pois já existem registros lançados em Atas."
    };
  }
  // Remove permissões órfãs da disciplina antes de excluir
  deleteByColumnValue("Permissoes", 3, disciplinaId);
  return deleteItem("Disciplinas", disciplinaId);
}

/**
 * Exclui conselho e limpa suas permissões e registros vinculados
 */
function deleteConselhoComDependencias(conselhoId) {
  deleteByColumnValue("Permissoes", 2, conselhoId);
  deleteByColumnValue("RegistrosAta", 1, conselhoId);
  return deleteItem("Conselhos", conselhoId);
}

/**
 * Exclui a Turma e em cascata todos os alunos, conselhos, permissões e registros vinculados
 */
function deleteTurmaEAlunos(turmaId) {
  const conselhos = getRowsAsObjects("Conselhos").filter(c => String(c.turma_id) === String(turmaId));
  conselhos.forEach(c => {
    deleteByColumnValue("Permissoes", 2, c.id);
    deleteByColumnValue("RegistrosAta", 1, c.id);
  });

  deleteByColumnValue("Conselhos", 4, turmaId);
  deleteByColumnValue("Alunos", 1, turmaId);
  deleteItem("Turmas", turmaId);

  return { success: true, message: "Turma e dependências excluídas com sucesso!" };
}

function deleteByColumnValue(sheetName, colZeroIndex, targetValue) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return;

  const data = sheet.getDataRange().getValues();
  const keptRows = [data[0]];
  let changed = false;

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][colZeroIndex]) === String(targetValue)) {
      changed = true;
    } else {
      keptRows.push(data[i]);
    }
  }

  if (changed) {
    sheet.clearContents();
    sheet.getRange(1, 1, keptRows.length, keptRows[0].length).setValues(keptRows);
    sheet.getRange(1, 1, 1, keptRows[0].length).setFontWeight("bold").setBackground("#4C0519").setFontColor("#ffffff");
  }
}

/**
 * Salva Turma e sincroniza a lista de alunos em lote (inclui remoção se um aluno foi tirado da lista)
 */
function saveTurmaEAlunos(turma, alunos) {
  const resTurma = saveItem("Turmas", turma);
  const turmaId = resTurma.id;

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const alunoSheet = ss.getSheetByName("Alunos");
  const data = alunoSheet.getDataRange().getValues();

  // Mantém alunos de OUTRAS turmas e substitui os desta turma em lote
  const otherTurmasRows = [];
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][1]) !== String(turmaId)) {
      otherTurmasRows.push(data[i]);
    }
  }

  const newTurmaRows = (alunos || []).map((aluno, idx) => [
    aluno.id || ("aln_" + Utilities.getUuid().slice(0, 8)),
    turmaId,
    Number(aluno.numero_chamada) || (idx + 1),
    String(aluno.nome_completo || "").trim()
  ]);

  const allRows = [data[0], ...otherTurmasRows, ...newTurmaRows];
  alunoSheet.clearContents();
  alunoSheet.getRange(1, 1, allRows.length, 4).setValues(allRows);
  alunoSheet.getRange(1, 1, 1, 4).setFontWeight("bold").setBackground("#4C0519").setFontColor("#ffffff");

  return { success: true, turmaId };
}

/**
 * Salva ou atualiza professor com hash de senha (sem apagar senha existente se vier vazia na edição)
 */
function saveProfessor(data) {
  data.perfil = "PROFESSOR";
  if (data.ativo === undefined) data.ativo = "TRUE";

  if (data.id) {
    const existing = getRowsAsObjects("Usuarios").find(u => String(u.id) === String(data.id));
    if (existing) {
      data.senha = (data.senha && String(data.senha).trim() !== "")
        ? hashPassword(data.senha)
        : existing.senha;
    } else {
      data.senha = hashPassword(data.senha || "prof1234");
    }
  } else {
    data.senha = hashPassword(data.senha || "prof1234");
  }

  return saveItem("Usuarios", data);
}

/**
 * Salva matriz de permissões sem apagar permissões de outros professores/conselhos caso o envio seja parcial
 */
function savePermissoes(permissoesArray, filterUsuarioId, filterConselhoId) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Permissoes");
  if (!sheet) return { success: false, message: "Aba Permissoes inexistente" };

  const headers = ["id", "usuario_id", "conselho_id", "disciplina_id", "liberado"];
  const existing = getRowsAsObjects("Permissoes");

  // Se o frontend enviou um filtro específico (1 professor + 1 conselho), preserva o restante
  let preserved = [];
  if (filterUsuarioId && filterConselhoId) {
    preserved = existing.filter(p =>
      !(String(p.usuario_id) === String(filterUsuarioId) && String(p.conselho_id) === String(filterConselhoId))
    );
  }

  const incoming = (permissoesArray || []).map((p, idx) => ({
    id: p.id || ("perm_" + Utilities.getUuid().slice(0, 8)),
    usuario_id: p.usuario_id,
    conselho_id: p.conselho_id,
    disciplina_id: p.disciplina_id,
    liberado: (p.liberado === true || String(p.liberado).toUpperCase() === "TRUE") ? "TRUE" : "FALSE"
  }));

  const finalList = [...preserved, ...incoming];
  sheet.clearContents();
  sheet.appendRow(headers);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#4C0519").setFontColor("#ffffff");

  if (finalList.length > 0) {
    const rows = finalList.map(p => [p.id, p.usuario_id, p.conselho_id, p.disciplina_id, p.liberado]);
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }

  return { success: true, message: "Permissões salvas com sucesso!" };
}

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
 * Gravação em lote de alta velocidade para os lançamentos dos professores
 */
function saveAtaEntries(conselhoId, disciplinaId, usuarioId, registros) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("RegistrosAta");
  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim());

  const existingMap = {};
  for (let i = 1; i < data.length; i++) {
    const rConselho = String(data[i][1]);
    const rAluno = String(data[i][2]);
    const rDisciplina = String(data[i][3]);
    if (rConselho === String(conselhoId) && rDisciplina === String(disciplinaId)) {
      existingMap[rAluno] = i; // Índice no array `data`
    }
  }

  const now = new Date().toISOString();
  const newRows = [];

  (registros || []).forEach(reg => {
    const alunoId = String(reg.aluno_id);
    const existingIdx = existingMap[alunoId];
    const rowValues = [
      reg.id || (existingIdx ? data[existingIdx][0] : ("reg_" + Utilities.getUuid().slice(0, 8))),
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

    if (existingIdx) {
      data[existingIdx] = rowValues;
    } else {
      newRows.push(rowValues);
    }
  });

  const finalData = [...data, ...newRows];
  if (finalData.length > 1) {
    sheet.getRange(1, 1, finalData.length, headers.length).setValues(finalData);
  }

  return { success: true, message: "Registros da Ata salvos com sucesso!" };
}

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

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][idCol]) === String(usuarioId)) {
      if (senhaAtual !== undefined && senhaAtual !== null && String(senhaAtual).trim() !== "") {
        if (!verifyPassword(data[i][senhaCol], senhaAtual)) {
          return { success: false, message: "A senha atual informada está incorreta" };
        }
      }
      sheet.getRange(i + 1, senhaCol + 1).setValue(hashPassword(novaSenha));
      const nome = nomeCol > -1 ? data[i][nomeCol] : "Usuário";
      return { success: true, message: "Senha de " + nome + " redefinida com sucesso!" };
    }
  }

  return { success: false, message: "Usuário não encontrado" };
}

function resetSystemDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetsToClear = ["Turmas", "Alunos", "Conselhos", "Permissoes", "RegistrosAta"];

  sheetsToClear.forEach(sheetName => {
    const sheet = ss.getSheetByName(sheetName);
    if (sheet && sheet.getLastRow() > 1) {
      sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
    }
  });

  const userSheet = ss.getSheetByName("Usuarios");
  if (userSheet) {
    if (userSheet.getLastRow() <= 1) {
      userSheet.appendRow(["usr_admin", "Coordenação Pedagógica", "admin@escola.com", hashPassword("admin123"), "ADMIN", "TRUE"]);
    } else {
      const data = userSheet.getDataRange().getValues();
      const headers = data[0].map(h => String(h).trim());
      const perfilCol = headers.indexOf("perfil");
      const hasAdmin = data.slice(1).some(r => perfilCol > -1 && String(r[perfilCol]).trim().toUpperCase() === "ADMIN");
      if (!hasAdmin) {
        userSheet.appendRow(["usr_admin", "Coordenação Pedagógica", "admin@escola.com", hashPassword("admin123"), "ADMIN", "TRUE"]);
      }
    }
  }

  return {
    success: true,
    message: "Planilha zerada com sucesso! Turmas, alunos, conselhos e registros foram removidos. Disciplinas, professores e o coordenador foram preservados."
  };
}

/**
 * Escreve um array de linhas em lote em uma aba (substituindo linhas abaixo do cabeçalho)
 */
function writeBatchToSheet(ss, sheetName, rows) {
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return;
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
  }
  if (rows && rows.length > 0) {
    sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  }
}

/**
 * Sincroniza todo o banco em lote (executa em menos de 1 segundo mesmo com centenas de alunos)
 */
function syncFullDatabase(data) {
  if (!data) return { success: false, message: "Dados do banco não fornecidos" };
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheetSchemas(ss);

  if (Array.isArray(data.disciplinas)) {
    writeBatchToSheet(ss, "Disciplinas", data.disciplinas.map(d => [d.id, d.nome, d.sigla, Number(d.ordem || 0)]));
  }

  if (Array.isArray(data.turmas)) {
    writeBatchToSheet(ss, "Turmas", data.turmas.map(t => [t.id, t.nome, t.ano_letivo, t.etapa]));
  }

  if (Array.isArray(data.alunos)) {
    writeBatchToSheet(ss, "Alunos", data.alunos.map(a => [a.id, a.turma_id, Number(a.numero_chamada || 0), a.nome_completo]));
  }

  if (Array.isArray(data.usuarios)) {
    const existingUsers = getRowsAsObjects("Usuarios");
    const existingPassMap = {};
    existingUsers.forEach(u => { existingPassMap[String(u.id)] = u.senha; });

    const hasAdmin = data.usuarios.some(u => u.perfil === "ADMIN");
    const listToSave = [...data.usuarios];
    if (!hasAdmin) {
      listToSave.unshift({
        id: "usr_admin",
        nome: "Coordenação Pedagógica",
        email: "admin@escola.com",
        senha: hashPassword("admin123"),
        perfil: "ADMIN",
        ativo: true
      });
    }

    writeBatchToSheet(ss, "Usuarios", listToSave.map(u => {
      const finalPass = u.senha ? hashPassword(u.senha) : (existingPassMap[String(u.id)] || hashPassword("prof123"));
      return [u.id, u.nome, u.email, finalPass, u.perfil, u.ativo !== false ? "TRUE" : "FALSE"];
    }));
  }

  if (Array.isArray(data.conselhos)) {
    writeBatchToSheet(ss, "Conselhos", data.conselhos.map(c => [c.id, c.titulo, c.ano, c.trimestre, c.turma_id, c.data_reuniao, c.status]));
  }

  if (Array.isArray(data.permissoes)) {
    writeBatchToSheet(ss, "Permissoes", data.permissoes.map(p => [
      p.id || ("perm_" + Utilities.getUuid().slice(0, 6)),
      p.usuario_id,
      p.conselho_id,
      p.disciplina_id,
      p.liberado ? "TRUE" : "FALSE"
    ]));
  }

  if (Array.isArray(data.registros)) {
    writeBatchToSheet(ss, "RegistrosAta", data.registros.map(r => [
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
    ]));
  }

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
      "Sincronização via tela de Configurações"
    ]);
  } catch (e) {}

  return {
    success: true,
    message: "Banco de dados sincronizado e salvo com sucesso na sua Planilha Google!",
    contagens: {
      disciplinas: (data.disciplinas || []).length,
      turmas: (data.turmas || []).length,
      alunos: (data.alunos || []).length,
      usuarios: (data.usuarios || []).length
    }
  };
}

/**
 * Lista modelos e versões disponíveis na planilha (função completada)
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
        registros: countRegistros
      },
      isPadrao: true
    }
  ];

  const oficialNames = ["Usuarios", "Disciplinas", "Turmas", "Alunos", "Conselhos", "Permissoes", "RegistrosAta", "_HistoricoSincronizacoes"];
  ss.getSheets()
    .filter(s => !oficialNames.includes(s.getName()))
    .forEach(s => {
      const name = s.getName();
      const rows = s.getLastRow() > 1 ? s.getLastRow() - 1 : 0;
      models.push({
        id: "extra_" + name,
        nome: "Aba Personalizada: " + name,
        descricao: `Contém ${rows} linha(s) de dados.`,
        isPadrao: false
      });
    });

  return { success: true, models };
}

/**
 * Carrega os dados da planilha Google para restaurar no sistema Next.js
 */
function loadDatabaseFromSheets(modeloId) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheetSchemas(ss);

  const disciplinas = getRowsAsObjects("Disciplinas").sort((a, b) => Number(a.ordem || 0) - Number(b.ordem || 0));
  const turmas = getRowsAsObjects("Turmas");
  const alunos = getRowsAsObjects("Alunos").sort((a, b) => Number(a.numero_chamada || 0) - Number(b.numero_chamada || 0));
  const conselhos = getRowsAsObjects("Conselhos");
  const permissoes = getRowsAsObjects("Permissoes");
  const registros = getRowsAsObjects("RegistrosAta");
  const usuarios = getRowsAsObjects("Usuarios").map(u => ({
    id: u.id,
    nome: u.nome,
    email: u.email,
    perfil: u.perfil,
    ativo: String(u.ativo).toUpperCase() !== "FALSE"
  }));

  return {
    success: true,
    message: "Dados carregados da Planilha Google com sucesso!",
    data: { disciplinas, turmas, alunos, usuarios, conselhos, permissoes, registros }
  };
}