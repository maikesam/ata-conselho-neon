import crypto from "crypto";
import {
  Aluno,
  Conselho,
  Disciplina,
  Permissao,
  RegistroAta,
  StatusConselho,
  SystemInfo,
  Turma,
  Usuario,
} from "@/types";
import {
  ensureInitialAdmin,
  ensureSchema,
  ensureSystemInfoTable,
  getDb,
  hashPassword,
  isSha256Hex,
} from "@/lib/db";
import { normalizarUrlFoto } from "@/lib/foto-url";

if (typeof window !== "undefined") {
  throw new Error("src/lib/ata-db.ts só pode ser executado no servidor.");
}

function toBoolean(val: unknown, fallback = false): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "number") return val !== 0;
  if (typeof val === "string") {
    const clean = val.trim().toLowerCase();
    if (clean === "true" || clean === "1" || clean === "sim") return true;
    if (clean === "false" || clean === "0" || clean === "não" || clean === "nao") return false;
  }
  return fallback;
}

function mapUsuarioRow(row: any): Usuario {
  return {
    id: String(row.id),
    nome: String(row.nome || ""),
    email: String(row.email || ""),
    perfil: (String(row.perfil || "PROFESSOR").toUpperCase() === "ADMIN"
      ? "ADMIN"
      : "PROFESSOR") as Usuario["perfil"],
    ativo: Boolean(row.ativo),
  };
}

function mapDisciplinaRow(row: any): Disciplina {
  return {
    id: String(row.id),
    nome: String(row.nome || ""),
    sigla: String(row.sigla || ""),
    ordem: Number(row.ordem ?? 0),
  };
}

function mapTurmaRow(row: any): Turma {
  return {
    id: String(row.id),
    nome: String(row.nome || ""),
    ano_letivo: Number(row.ano_letivo) || new Date().getFullYear(),
    etapa: String(row.etapa ?? row.turno ?? ""),
  };
}

function sanitizeFotoUrl(raw: unknown): string | null {
  const { url } = normalizarUrlFoto(raw);
  return url || null;
}

function normalizeTextMatch(val: string): string {
  return String(val || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function stripAccents(val: string): string {
  return normalizeTextMatch(val)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function mapAlunoRow(row: any): Aluno {
  const rawFoto = row.foto_url ? String(row.foto_url) : "";
  const normalizedFoto = rawFoto ? normalizarUrlFoto(rawFoto).url : "";
  return {
    id: String(row.id),
    turma_id: String(row.turma_id),
    numero_chamada: Number(row.numero_chamada ?? 0),
    nome_completo: String(row.nome_completo ?? row.nome ?? ""),
    foto_url: normalizedFoto,
  };
}

function mapConselhoRow(row: any): Conselho {
  const statusUpper = String(row.status || "ABERTO").toUpperCase();
  return {
    id: String(row.id),
    titulo: String(row.titulo || ""),
    ano: Number(row.ano_letivo ?? row.ano) || new Date().getFullYear(),
    trimestre: String(row.trimestre || ""),
    turma_id: String(row.turma_id || ""),
    data_reuniao: String(row.data_conselho ?? row.data_reuniao ?? ""),
    status: statusUpper as StatusConselho,
  };
}

function mapPermissaoRow(row: any): Permissao {
  return {
    id: String(row.id),
    usuario_id: String(row.usuario_id),
    conselho_id: String(row.conselho_id),
    disciplina_id: String(row.disciplina_id),
    liberado: Boolean(row.liberado),
  };
}

function mapRegistroRow(row: any): RegistroAta {
  return {
    id: String(row.id),
    conselho_id: String(row.conselho_id),
    aluno_id: String(row.aluno_id),
    disciplina_id: String(row.disciplina_id),
    usuario_id: String(row.usuario_id || ""),
    dificuldade_aprendizagem: row.dificuldade_aprendizagem ? 1 : 0,
    problema_atitude: row.problema_atitude ? 1 : 0,
    irregularidade_frequencia: row.irregularidade_frequencia ? 1 : 0,
    media_abaixo_7: row.media_abaixo_7 ? 1 : 0,
    atualizado_em: row.atualizado_em ? new Date(row.atualizado_em).toISOString() : undefined,
  };
}

async function resolveTurmaIdForConselho(conselhoId: string): Promise<string> {
  const sql = getDb();
  const rows = await sql`SELECT turma_id FROM conselhos WHERE id = ${conselhoId} LIMIT 1`;
  if (rows[0]?.turma_id) return String(rows[0].turma_id);

  const permRows = await sql`
    SELECT turma_id FROM permissoes WHERE conselho_id = ${conselhoId} AND turma_id IS NOT NULL LIMIT 1
  `;
  if (permRows[0]?.turma_id) return String(permRows[0].turma_id);

  const regRows = await sql`
    SELECT turma_id FROM registros_ata WHERE conselho_id = ${conselhoId} AND turma_id IS NOT NULL LIMIT 1
  `;
  return regRows[0]?.turma_id ? String(regRows[0].turma_id) : "";
}

export async function loginUsuario(email: string, senha: string) {
  await ensureSchema();
  await ensureInitialAdmin();

  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanSenha = String(senha || "").trim();
  if (!cleanEmail || !cleanSenha) {
    return { success: false, message: "E-mail e senha são obrigatórios." };
  }

  const sql = getDb();
  const senhaHash = hashPassword(cleanSenha);

  const rows = await sql`
    SELECT id, nome, email, senha_hash, perfil, ativo
    FROM usuarios
    WHERE LOWER(TRIM(email)) = ${cleanEmail}
    LIMIT 1
  `;

  const user = rows[0];
  if (!user || String(user.senha_hash) !== senhaHash) {
    return { success: false, message: "E-mail ou senha incorretos." };
  }

  if (!user.ativo) {
    return {
      success: false,
      message: "Usuário inativo. Contate a coordenação pedagógica.",
    };
  }

  return { success: true, user: mapUsuarioRow(user) };
}

export async function getUsuarioById(id: string): Promise<Usuario | null> {
  await ensureSchema();
  const sql = getDb();
  const rows = await sql`
    SELECT id, nome, email, perfil, ativo
    FROM usuarios
    WHERE id = ${id}
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  return mapUsuarioRow(rows[0]);
}

export async function hasProfessorPermission(
  usuarioId: string,
  conselhoId: string,
  disciplinaId: string
): Promise<boolean> {
  await ensureSchema();
  const sql = getDb();
  const rows = await sql`
    SELECT 1
    FROM permissoes
    WHERE usuario_id = ${usuarioId}
      AND conselho_id = ${conselhoId}
      AND disciplina_id = ${disciplinaId}
      AND liberado = true
    LIMIT 1
  `;
  return rows.length > 0;
}

export async function getInitialDataForProfessor(usuarioId: string) {
  await ensureSchema();
  const sql = getDb();

  const [userRows, permissoesRows] = await Promise.all([
    sql`SELECT id, nome, email, perfil, ativo FROM usuarios WHERE id = ${usuarioId} LIMIT 1`,
    sql`
      SELECT id, usuario_id, turma_id, disciplina_id, conselho_id, liberado
      FROM permissoes
      WHERE usuario_id = ${usuarioId} AND liberado = true
    `,
  ]);

  const conselhoIds = Array.from(new Set(permissoesRows.map((p) => String(p.conselho_id))));
  const disciplinaIds = Array.from(new Set(permissoesRows.map((p) => String(p.disciplina_id))));

  const conselhosRows =
    conselhoIds.length > 0
      ? await sql`
          SELECT id, titulo, ano_letivo, trimestre, turma_id, data_conselho, status
          FROM conselhos
          WHERE id = ANY(${conselhoIds})
          ORDER BY ano_letivo DESC, data_conselho DESC, titulo ASC
        `
      : [];

  const turmaIds = Array.from(
    new Set([
      ...permissoesRows.map((p) => String(p.turma_id)).filter(Boolean),
      ...conselhosRows.map((c) => String(c.turma_id || "")).filter(Boolean),
    ])
  );

  const [turmasRows, disciplinasRows, systemInfo] = await Promise.all([
    turmaIds.length > 0
      ? sql`
          SELECT id, nome, ano_letivo, COALESCE(etapa, turno, '') AS etapa
          FROM turmas
          WHERE ativa = true AND id = ANY(${turmaIds})
          ORDER BY ano_letivo DESC, nome ASC
        `
      : Promise.resolve([]),
    disciplinaIds.length > 0
      ? sql`
          SELECT id, nome, sigla, COALESCE(ordem, 0) AS ordem
          FROM disciplinas
          WHERE ativa = true AND id = ANY(${disciplinaIds})
          ORDER BY COALESCE(ordem, 0) ASC, nome ASC
        `
      : Promise.resolve([]),
    getSystemInfo(),
  ]);

  return {
    usuarios: userRows.map(mapUsuarioRow),
    disciplinas: disciplinasRows.map(mapDisciplinaRow),
    turmas: turmasRows.map(mapTurmaRow),
    alunos: [],
    conselhos: conselhosRows.map(mapConselhoRow),
    permissoes: permissoesRows.map(mapPermissaoRow),
    systemInfo,
  };
}

export async function getInitialData() {
  await ensureSchema();
  await ensureInitialAdmin();
  const sql = getDb();

  const [
    usuariosRows,
    disciplinasRows,
    turmasRows,
    alunosRows,
    conselhosRows,
    permissoesRows,
    registrosRows,
    systemInfo,
  ] = await Promise.all([
    sql`SELECT id, nome, email, perfil, ativo FROM usuarios ORDER BY perfil ASC, nome ASC`,
    sql`
      SELECT id, nome, sigla, COALESCE(ordem, 0) AS ordem
      FROM disciplinas
      WHERE ativa = true
      ORDER BY COALESCE(ordem, 0) ASC, nome ASC
    `,
    sql`
      SELECT id, nome, ano_letivo, COALESCE(etapa, turno, '') AS etapa
      FROM turmas
      WHERE ativa = true
      ORDER BY ano_letivo DESC, nome ASC
    `,
    sql`
      SELECT id, turma_id, COALESCE(numero_chamada, 0) AS numero_chamada, nome AS nome_completo, foto_url
      FROM alunos
      WHERE ativo = true
      ORDER BY turma_id ASC, COALESCE(numero_chamada, 0) ASC, nome ASC
    `,
    sql`
      SELECT id, titulo, ano_letivo, trimestre, turma_id, data_conselho, status
      FROM conselhos
      ORDER BY ano_letivo DESC, data_conselho DESC, titulo ASC
    `,
    sql`SELECT id, usuario_id, turma_id, disciplina_id, conselho_id, liberado FROM permissoes`,
    sql`
      SELECT id, conselho_id, turma_id, aluno_id, disciplina_id, usuario_id,
             dificuldade_aprendizagem, problema_atitude, irregularidade_frequencia,
             media_abaixo_7, atualizado_em
      FROM registros_ata
    `,
    getSystemInfo(),
  ]);

  return {
    usuarios: usuariosRows.map(mapUsuarioRow),
    disciplinas: disciplinasRows.map(mapDisciplinaRow),
    turmas: turmasRows.map(mapTurmaRow),
    alunos: alunosRows.map(mapAlunoRow),
    conselhos: conselhosRows.map(mapConselhoRow),
    permissoes: permissoesRows.map(mapPermissaoRow),
    registrosAta: registrosRows.map(mapRegistroRow),
    systemInfo,
  };
}

export async function saveDisciplina(data: Partial<Disciplina>) {
  await ensureSchema();
  const sql = getDb();

  const nome = String(data.nome || "").trim();
  const sigla = String(data.sigla || "").trim().toUpperCase();
  if (!nome || !sigla) {
    return { success: false, message: "Nome e sigla da disciplina são obrigatórios." };
  }

  const id = String(data.id || "").trim() || `disc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const ordem = Number(data.ordem) || 0;

  await sql`
    INSERT INTO disciplinas (id, nome, sigla, ordem, ativa)
    VALUES (${id}, ${nome}, ${sigla}, ${ordem}, true)
    ON CONFLICT (id) DO UPDATE SET
      nome = EXCLUDED.nome,
      sigla = EXCLUDED.sigla,
      ordem = EXCLUDED.ordem,
      ativa = true
  `;

  return { success: true, id };
}

export async function deleteDisciplina(id: string) {
  await ensureSchema();
  const sql = getDb();

  const emUso = await sql`SELECT 1 FROM registros_ata WHERE disciplina_id = ${id} LIMIT 1`;
  if (emUso.length > 0) {
    return {
      success: false,
      message: "Não é possível excluir esta disciplina pois já existem registros lançados em Atas.",
    };
  }

  await sql.transaction((tx) => [
    tx`DELETE FROM permissoes WHERE disciplina_id = ${id}`,
    tx`DELETE FROM disciplinas WHERE id = ${id}`,
  ]);

  return { success: true, message: "Registro excluído" };
}

export async function setDefaultDisciplinas(disciplinas: { nome: string; sigla: string; ordem: number }[]) {
  await ensureSchema();
  const sql = getDb();

  await sql`UPDATE disciplinas SET padrao = false`;
  for (let i = 0; i < disciplinas.length; i++) {
    const d = disciplinas[i];
    const nome = String(d.nome || "").trim();
    const sigla = String(d.sigla || "").trim().toUpperCase();
    const ordem = Number(d.ordem) || i + 1;
    if (!nome || !sigla) continue;

    const existing = await sql`
      SELECT id FROM disciplinas WHERE UPPER(TRIM(sigla)) = ${sigla} OR LOWER(TRIM(nome)) = ${nome.toLowerCase()} LIMIT 1
    `;
    if (existing[0]?.id) {
      await sql`
        UPDATE disciplinas SET padrao = true, ordem = ${ordem}, nome = ${nome}, sigla = ${sigla}, ativa = true
        WHERE id = ${existing[0].id}
      `;
    } else {
      const id = `disc_${Date.now()}_${i}`;
      await sql`
        INSERT INTO disciplinas (id, nome, sigla, ordem, ativa, padrao)
        VALUES (${id}, ${nome}, ${sigla}, ${ordem}, true, true)
      `;
    }
  }

  return {
    success: true,
    message: `${disciplinas.length} disciplinas definidas como padrão do sistema! Elas serão restauradas automaticamente ao zerar.`,
  };
}

export async function getDefaultDisciplinas() {
  await ensureSchema();
  const sql = getDb();
  const rows = await sql`
    SELECT id, nome, sigla, COALESCE(ordem, 0) AS ordem
    FROM disciplinas
    WHERE padrao = true AND ativa = true
    ORDER BY COALESCE(ordem, 0) ASC, nome ASC
  `;
  return rows.map(mapDisciplinaRow);
}

export async function saveTurma(turmaInput: Partial<Turma>, alunosInput?: Partial<Aluno>[]) {
  await ensureSchema();
  const sql = getDb();

  const nome = String(turmaInput.nome || "").trim();
  if (!nome) {
    return { success: false, message: "Informe o nome da turma." };
  }

  const turmaId = String(turmaInput.id || "").trim() || `turma_${Date.now()}`;
  const anoLetivo = String(turmaInput.ano_letivo || new Date().getFullYear());
  const etapa = String(turmaInput.etapa || "").trim();

  await sql`
    INSERT INTO turmas (id, nome, ano_letivo, turno, etapa, ativa)
    VALUES (${turmaId}, ${nome}, ${anoLetivo}, ${etapa}, ${etapa}, true)
    ON CONFLICT (id) DO UPDATE SET
      nome = EXCLUDED.nome,
      ano_letivo = EXCLUDED.ano_letivo,
      turno = EXCLUDED.turno,
      etapa = EXCLUDED.etapa,
      ativa = true
  `;

  if (Array.isArray(alunosInput)) {
    const existingAlunos = await sql`SELECT id FROM alunos WHERE turma_id = ${turmaId}`;
    const incomingIds = new Set<string>();
    const prepared: { id: string; numero_chamada: number; nome: string; foto_url: string | null }[] = [];

    const now = Date.now();
    alunosInput.forEach((a, idx) => {
      const cleanName = String(a.nome_completo ?? (a as any).nome ?? "").trim();
      if (!cleanName) return;
      const alnId = String(a.id || "").trim() || `aln_${turmaId}_${idx + 1}_${now}_${idx}`;
      incomingIds.add(alnId);
      prepared.push({
        id: alnId,
        numero_chamada: Number(a.numero_chamada) || idx + 1,
        nome: cleanName,
        foto_url: sanitizeFotoUrl(a.foto_url),
      });
    });

    const removedIds = existingAlunos
      .map((r) => String(r.id))
      .filter((id) => !incomingIds.has(id));

    await sql.transaction((tx) => {
      const queries = [];
      for (const aln of prepared) {
        queries.push(
          tx`
            INSERT INTO alunos (id, turma_id, numero_chamada, nome, foto_url, ativo)
            VALUES (${aln.id}, ${turmaId}, ${aln.numero_chamada}, ${aln.nome}, ${aln.foto_url}, true)
            ON CONFLICT (id) DO UPDATE SET
              turma_id = EXCLUDED.turma_id,
              numero_chamada = EXCLUDED.numero_chamada,
              nome = EXCLUDED.nome,
              foto_url = COALESCE(EXCLUDED.foto_url, alunos.foto_url),
              ativo = true
          `
        );
      }
      for (const remId of removedIds) {
        // Exclui se não tiver registro na ata; caso tenha, inativa para preservar integridade referencial
        queries.push(
          tx`
            DELETE FROM alunos
            WHERE id = ${remId}
              AND NOT EXISTS (SELECT 1 FROM registros_ata r WHERE r.aluno_id = ${remId})
          `
        );
        queries.push(
          tx`
            UPDATE alunos SET ativo = false
            WHERE id = ${remId}
              AND EXISTS (SELECT 1 FROM registros_ata r WHERE r.aluno_id = ${remId})
          `
        );
      }
      return queries;
    });
  }

  return { success: true, turmaId };
}

export async function deleteTurma(id: string) {
  await ensureSchema();
  const sql = getDb();

  await sql.transaction((tx) => [
    tx`DELETE FROM registros_ata WHERE turma_id = ${id} OR conselho_id IN (SELECT id FROM conselhos WHERE turma_id = ${id})`,
    tx`DELETE FROM permissoes WHERE turma_id = ${id} OR conselho_id IN (SELECT id FROM conselhos WHERE turma_id = ${id})`,
    tx`DELETE FROM conselhos WHERE turma_id = ${id}`,
    tx`DELETE FROM alunos WHERE turma_id = ${id}`,
    tx`DELETE FROM turmas WHERE id = ${id}`,
  ]);

  return { success: true, message: "Turma e dependências excluídas com sucesso!" };
}

export async function saveAluno(data: Partial<Aluno> & { nome?: string; ativo?: boolean }) {
  await ensureSchema();
  const sql = getDb();

  const turmaId = String(data.turma_id || "").trim();
  const nome = String(data.nome_completo ?? data.nome ?? "").trim();
  if (!turmaId || !nome) {
    return { success: false, message: "Turma e nome do aluno são obrigatórios." };
  }

  const id = String(data.id || "").trim() || `aln_${turmaId}_${Date.now()}`;
  const numeroChamada = Number(data.numero_chamada) || 1;
  const ativo = data.ativo !== undefined ? toBoolean(data.ativo, true) : true;
  const hasFotoField = data.foto_url !== undefined;
  const fotoUrl = sanitizeFotoUrl(data.foto_url);

  if (hasFotoField) {
    await sql`
      INSERT INTO alunos (id, turma_id, numero_chamada, nome, foto_url, ativo)
      VALUES (${id}, ${turmaId}, ${numeroChamada}, ${nome}, ${fotoUrl}, ${ativo})
      ON CONFLICT (id) DO UPDATE SET
        turma_id = EXCLUDED.turma_id,
        numero_chamada = EXCLUDED.numero_chamada,
        nome = EXCLUDED.nome,
        foto_url = EXCLUDED.foto_url,
        ativo = EXCLUDED.ativo
    `;
  } else {
    await sql`
      INSERT INTO alunos (id, turma_id, numero_chamada, nome, ativo)
      VALUES (${id}, ${turmaId}, ${numeroChamada}, ${nome}, ${ativo})
      ON CONFLICT (id) DO UPDATE SET
        turma_id = EXCLUDED.turma_id,
        numero_chamada = EXCLUDED.numero_chamada,
        nome = EXCLUDED.nome,
        ativo = EXCLUDED.ativo
    `;
  }

  return { success: true, id };
}

export async function deleteAluno(id: string) {
  await ensureSchema();
  const sql = getDb();

  const emUso = await sql`SELECT 1 FROM registros_ata WHERE aluno_id = ${id} LIMIT 1`;
  if (emUso.length > 0) {
    await sql`UPDATE alunos SET ativo = false WHERE id = ${id}`;
  } else {
    await sql`DELETE FROM alunos WHERE id = ${id}`;
  }
  return { success: true, message: "Aluno removido com sucesso!" };
}

export async function importFotosLote(params: {
  turmaId?: string;
  texto?: string;
}) {
  await ensureSchema();
  const sql = getDb();

  const turmaId = params.turmaId && params.turmaId !== "ALL" ? String(params.turmaId).trim() : "";
  const rawLines = String(params.texto || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (rawLines.length === 0) {
    return {
      success: false,
      message: "Cole pelo menos uma linha no formato MATRICULA;LINK ou NOME_DO_ALUNO;LINK.",
    };
  }

  const alunosRows = turmaId
    ? await sql`
        SELECT id, turma_id, numero_chamada, nome
        FROM alunos
        WHERE turma_id = ${turmaId} AND ativo = true
      `
    : await sql`
        SELECT id, turma_id, numero_chamada, nome
        FROM alunos
        WHERE ativo = true
      `;

  const byId = new Map<string, any>();
  const byChamada = new Map<number, any>();
  const byNome = new Map<string, any[]>();
  const byNomeSemAcento = new Map<string, any[]>();

  for (const row of alunosRows) {
    byId.set(String(row.id).trim().toLowerCase(), row);
    if (turmaId && row.numero_chamada !== null && row.numero_chamada !== undefined) {
      byChamada.set(Number(row.numero_chamada), row);
    }
    const norm = normalizeTextMatch(String(row.nome || ""));
    if (!byNome.has(norm)) byNome.set(norm, []);
    byNome.get(norm)!.push(row);

    const semAcento = stripAccents(String(row.nome || ""));
    if (!byNomeSemAcento.has(semAcento)) byNomeSemAcento.set(semAcento, []);
    byNomeSemAcento.get(semAcento)!.push(row);
  }

  const updates: { id: string; fotoUrl: string }[] = [];
  const updatedIds = new Set<string>();
  const naoEncontrados: string[] = [];

  for (const line of rawLines) {
    const sepIdx = line.indexOf(";");
    if (sepIdx === -1) {
      naoEncontrados.push(`${line} (formato inválido: use ';')`);
      continue;
    }

    const identificador = line.slice(0, sepIdx).trim();
    const rawUrl = line.slice(sepIdx + 1).trim();
    const { url } = normalizarUrlFoto(rawUrl);

    if (!identificador) {
      naoEncontrados.push(`${line} (identificador vazio)`);
      continue;
    }
    if (!url) {
      naoEncontrados.push(`${identificador} (link de foto inválido)`);
      continue;
    }

    let matched: any[] = [];
    const idLower = identificador.toLowerCase();

    if (byId.has(idLower)) {
      matched = [byId.get(idLower)];
    } else if (turmaId && /^\d+$/.test(identificador) && byChamada.has(Number(identificador))) {
      matched = [byChamada.get(Number(identificador))];
    } else {
      const norm = normalizeTextMatch(identificador);
      const semAcento = stripAccents(identificador);
      matched = byNome.get(norm) || byNomeSemAcento.get(semAcento) || [];
    }

    if (matched.length === 0) {
      naoEncontrados.push(identificador);
      continue;
    }

    for (const aln of matched) {
      const alnId = String(aln.id);
      updates.push({ id: alnId, fotoUrl: url });
      updatedIds.add(alnId);
    }
  }

  if (updates.length > 0) {
    await sql.transaction((tx) =>
      updates.map((u) => tx`UPDATE alunos SET foto_url = ${u.fotoUrl} WHERE id = ${u.id}`)
    );
  }

  return {
    success: true,
    message: `${updatedIds.size} aluno(s) atualizado(s) com sucesso.`,
    data: {
      atualizados: updatedIds.size,
      totalLinhas: rawLines.length,
      naoEncontrados,
    },
  };
}

export async function migrarAlunos(params: {
  modo: "MOVE" | "COPY";
  alunoIds: string[];
  turmaOrigemId: string;
  turmaDestinoId: string;
  numeracao?: "ALFABETICA" | "FINAL";
}) {
  await ensureSchema();
  const sql = getDb();

  const modo = params.modo === "COPY" ? "COPY" : "MOVE";
  const numeracao = params.numeracao === "FINAL" ? "FINAL" : "ALFABETICA";
  const turmaOrigemId = String(params.turmaOrigemId || "").trim();
  const turmaDestinoId = String(params.turmaDestinoId || "").trim();
  const alunoIds = Array.from(
    new Set((params.alunoIds || []).map((id) => String(id || "").trim()).filter(Boolean))
  );

  if (!turmaOrigemId || !turmaDestinoId) {
    return { success: false, message: "Informe a turma de origem e a turma de destino." };
  }
  if (turmaOrigemId === turmaDestinoId) {
    return { success: false, message: "A turma de destino deve ser diferente da turma de origem." };
  }
  if (alunoIds.length === 0) {
    return { success: false, message: "Selecione pelo menos um aluno para migrar." };
  }

  const [turmaOrigemRows, turmaDestinoRows, selectedRows, destExistingRows] = await Promise.all([
    sql`SELECT id, nome FROM turmas WHERE id = ${turmaOrigemId} AND ativa = true LIMIT 1`,
    sql`SELECT id, nome FROM turmas WHERE id = ${turmaDestinoId} AND ativa = true LIMIT 1`,
    sql`
      SELECT id, turma_id, numero_chamada, nome, foto_url
      FROM alunos
      WHERE id = ANY(${alunoIds}) AND turma_id = ${turmaOrigemId} AND ativo = true
      ORDER BY COALESCE(numero_chamada, 0) ASC, nome ASC
    `,
    sql`
      SELECT id, turma_id, numero_chamada, nome, foto_url
      FROM alunos
      WHERE turma_id = ${turmaDestinoId} AND ativo = true
      ORDER BY COALESCE(numero_chamada, 0) ASC, nome ASC
    `,
  ]);

  if (turmaOrigemRows.length === 0 || turmaDestinoRows.length === 0) {
    return { success: false, message: "Turma de origem ou de destino não encontrada." };
  }
  if (selectedRows.length === 0) {
    return { success: false, message: "Nenhum aluno ativo selecionado foi encontrado na turma de origem." };
  }

  const destNames = new Set<string>();
  const destNamesSemAcento = new Set<string>();
  destExistingRows.forEach((r) => {
    destNames.add(normalizeTextMatch(String(r.nome || "")));
    destNamesSemAcento.add(stripAccents(String(r.nome || "")));
  });

  const toProcess: any[] = [];
  const ignoradosDuplicados: string[] = [];

  for (const row of selectedRows) {
    const nome = String(row.nome || "").trim();
    const norm = normalizeTextMatch(nome);
    const semAcento = stripAccents(nome);
    if (destNames.has(norm) || destNamesSemAcento.has(semAcento)) {
      ignoradosDuplicados.push(nome);
      continue;
    }
    destNames.add(norm);
    destNamesSemAcento.add(semAcento);
    toProcess.push(row);
  }

  if (toProcess.length === 0) {
    return {
      success: false,
      message: "Todos os alunos selecionados já existem na turma de destino (mesmo nome).",
      data: { processados: 0, ignoradosDuplicados },
    };
  }

  const processedIds = new Set(toProcess.map((r) => String(r.id)));
  const origemRestantes =
    modo === "MOVE"
      ? await sql`
          SELECT id, numero_chamada, nome
          FROM alunos
          WHERE turma_id = ${turmaOrigemId} AND ativo = true AND NOT (id = ANY(${Array.from(processedIds)}))
          ORDER BY COALESCE(numero_chamada, 0) ASC, nome ASC
        `
      : [];

  const maxDestNum = destExistingRows.reduce(
    (max, r) => Math.max(max, Number(r.numero_chamada || 0)),
    0
  );
  const now = Date.now();

  await sql.transaction((tx) => {
    const queries: any[] = [];

    if (modo === "MOVE") {
      if (numeracao === "ALFABETICA") {
        const combinedDest = [...destExistingRows, ...toProcess].sort((a, b) =>
          String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR", {
            sensitivity: "base",
          })
        );
        combinedDest.forEach((aln, idx) => {
          const num = idx + 1;
          queries.push(
            tx`
              UPDATE alunos
              SET turma_id = ${turmaDestinoId}, numero_chamada = ${num}
              WHERE id = ${String(aln.id)}
            `
          );
        });

        const sortedOrigem = [...origemRestantes].sort((a, b) =>
          String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR", {
            sensitivity: "base",
          })
        );
        sortedOrigem.forEach((aln, idx) => {
          queries.push(
            tx`UPDATE alunos SET numero_chamada = ${idx + 1} WHERE id = ${String(aln.id)}`
          );
        });
      } else {
        toProcess.forEach((aln, idx) => {
          const num = maxDestNum + idx + 1;
          queries.push(
            tx`
              UPDATE alunos
              SET turma_id = ${turmaDestinoId}, numero_chamada = ${num}
              WHERE id = ${String(aln.id)}
            `
          );
        });
      }
    } else {
      // MODO COPY (Promoção / Virada de Ano Letivo)
      const newCopies = toProcess.map((aln, idx) => ({
        id: `aln_${turmaDestinoId}_${now}_${idx}_${crypto.randomBytes(2).toString("hex")}`,
        nome: String(aln.nome || "").trim(),
        foto_url: sanitizeFotoUrl(aln.foto_url),
        origNum: Number(aln.numero_chamada || 0),
        isNew: true,
      }));

      if (numeracao === "ALFABETICA") {
        const combinedDest = [
          ...destExistingRows.map((r) => ({
            id: String(r.id),
            nome: String(r.nome || ""),
            foto_url: sanitizeFotoUrl(r.foto_url),
            isNew: false,
          })),
          ...newCopies,
        ].sort((a, b) =>
          a.nome.localeCompare(b.nome, "pt-BR", {
            sensitivity: "base",
          })
        );

        combinedDest.forEach((item: any, idx) => {
          const num = idx + 1;
          if (item.isNew) {
            queries.push(
              tx`
                INSERT INTO alunos (id, turma_id, numero_chamada, nome, foto_url, ativo)
                VALUES (${item.id}, ${turmaDestinoId}, ${num}, ${item.nome}, ${item.foto_url}, true)
              `
            );
          } else {
            queries.push(
              tx`UPDATE alunos SET numero_chamada = ${num} WHERE id = ${String(item.id)}`
            );
          }
        });
      } else {
        newCopies.forEach((item, idx) => {
          const num = maxDestNum + idx + 1;
          queries.push(
            tx`
              INSERT INTO alunos (id, turma_id, numero_chamada, nome, foto_url, ativo)
              VALUES (${item.id}, ${turmaDestinoId}, ${num}, ${item.nome}, ${item.foto_url}, true)
            `
          );
        });
      }
    }

    return queries;
  });

  const acaoLabel = modo === "MOVE" ? "movido(s)" : "promovido(s)/copiado(s)";
  const dupNote =
    ignoradosDuplicados.length > 0
      ? ` ${ignoradosDuplicados.length} ignorado(s) por já existirem na turma de destino.`
      : "";

  return {
    success: true,
    message: `${toProcess.length} aluno(s) ${acaoLabel} para "${turmaDestinoRows[0].nome}" com sucesso!${dupNote}`,
    data: {
      processados: toProcess.length,
      ignoradosDuplicados,
    },
  };
}

export async function saveUsuario(
  data: Partial<Usuario> & { senha?: string; senha_hash?: string },
  forcePerfil?: "PROFESSOR" | "ADMIN"
) {
  await ensureSchema();
  const sql = getDb();

  const nome = String(data.nome || "").trim();
  const email = String(data.email || "").trim().toLowerCase();
  if (!nome || !email) {
    return { success: false, message: "Nome e e-mail são obrigatórios." };
  }

  const id =
    String(data.id || "").trim() ||
    `usr_${(forcePerfil || data.perfil || "prof").toLowerCase()}_${Date.now()}`;
  const perfil =
    forcePerfil ||
    (String(data.perfil || "PROFESSOR").toUpperCase() === "ADMIN" ? "ADMIN" : "PROFESSOR");
  const ativo = data.ativo !== undefined ? toBoolean(data.ativo, true) : true;

  // Verifica conflito de e-mail com outro ID
  const emailConflict = await sql`
    SELECT id FROM usuarios WHERE LOWER(TRIM(email)) = ${email} AND id <> ${id} LIMIT 1
  `;
  if (emailConflict.length > 0) {
    return { success: false, message: "Já existe outro usuário cadastrado com este e-mail." };
  }

  const existing = await sql`SELECT id, senha_hash FROM usuarios WHERE id = ${id} LIMIT 1`;
  const rawSenha = String(data.senha || "").trim();

  if (existing.length > 0) {
    const nextHash = rawSenha
      ? isSha256Hex(rawSenha)
        ? rawSenha
        : hashPassword(rawSenha)
      : String(existing[0].senha_hash);

    await sql`
      UPDATE usuarios
      SET nome = ${nome}, email = ${email}, senha_hash = ${nextHash}, perfil = ${perfil}, ativo = ${ativo}
      WHERE id = ${id}
    `;
  } else {
    const initialPass = rawSenha;
    if (!initialPass && !(data.senha_hash && isSha256Hex(data.senha_hash))) {
      return { success: false, message: "Defina uma senha inicial para o novo usuário." };
    }
    const nextHash = data.senha_hash && isSha256Hex(data.senha_hash)
      ? data.senha_hash
      : isSha256Hex(initialPass)
      ? initialPass
      : hashPassword(initialPass);

    await sql`
      INSERT INTO usuarios (id, nome, email, senha_hash, perfil, ativo)
      VALUES (${id}, ${nome}, ${email}, ${nextHash}, ${perfil}, ${ativo})
    `;
  }

  return { success: true, id };
}

export async function toggleUsuarioAtivo(id: string, ativo?: boolean) {
  await ensureSchema();
  const sql = getDb();

  const rows = await sql`SELECT id, perfil, ativo FROM usuarios WHERE id = ${id} LIMIT 1`;
  if (rows.length === 0) {
    return { success: false, message: "Usuário não encontrado." };
  }

  const nextAtivo = ativo !== undefined ? toBoolean(ativo) : !Boolean(rows[0].ativo);
  if (!nextAtivo && String(rows[0].perfil).toUpperCase() === "ADMIN") {
    const admins = await sql`SELECT COUNT(*)::int AS total FROM usuarios WHERE perfil = 'ADMIN' AND ativo = true AND id <> ${id}`;
    if (Number(admins[0]?.total || 0) === 0) {
      return { success: false, message: "Não é possível desativar o único administrador ativo do sistema." };
    }
  }

  await sql`UPDATE usuarios SET ativo = ${nextAtivo} WHERE id = ${id}`;
  return { success: true, ativo: nextAtivo };
}

export async function deleteUsuario(id: string) {
  await ensureSchema();
  const sql = getDb();

  const rows = await sql`SELECT id, perfil FROM usuarios WHERE id = ${id} LIMIT 1`;
  if (rows.length === 0) {
    return { success: false, message: "Registro não encontrado para exclusão" };
  }

  if (String(rows[0].perfil).toUpperCase() === "ADMIN") {
    const otherAdmins = await sql`SELECT COUNT(*)::int AS total FROM usuarios WHERE perfil = 'ADMIN' AND id <> ${id}`;
    if (Number(otherAdmins[0]?.total || 0) === 0) {
      return { success: false, message: "Não é possível excluir o único administrador do sistema." };
    }
  }

  await sql.transaction((tx) => [
    tx`DELETE FROM permissoes WHERE usuario_id = ${id}`,
    tx`UPDATE registros_ata SET usuario_id = NULL WHERE usuario_id = ${id}`,
    tx`DELETE FROM usuarios WHERE id = ${id}`,
  ]);

  return { success: true, message: "Registro excluído" };
}

export async function resetPassword(usuarioId: string, novaSenha: string, senhaAtual?: string) {
  await ensureSchema();
  const sql = getDb();

  if (!usuarioId) {
    return { success: false, message: "ID do usuário obrigatório" };
  }
  const cleanNova = String(novaSenha || "").trim();
  if (cleanNova.length < 4) {
    return { success: false, message: "A nova senha deve ter no mínimo 4 caracteres" };
  }

  const rows = await sql`SELECT id, nome, senha_hash FROM usuarios WHERE id = ${usuarioId} LIMIT 1`;
  const user = rows[0];
  if (!user) {
    return { success: false, message: "Usuário não encontrado" };
  }

  if (senhaAtual !== undefined && senhaAtual !== null && String(senhaAtual).trim() !== "") {
    const atualHash = hashPassword(String(senhaAtual).trim());
    if (String(user.senha_hash) !== atualHash) {
      return { success: false, message: "A senha atual informada está incorreta" };
    }
  }

  const novaHash = hashPassword(cleanNova);
  await sql`UPDATE usuarios SET senha_hash = ${novaHash} WHERE id = ${usuarioId}`;

  return {
    success: true,
    message: `Senha de ${user.nome} redefinida com sucesso!`,
  };
}

export async function saveConselho(data: Partial<Conselho>) {
  await ensureSchema();
  const sql = getDb();

  const titulo = String(data.titulo || "").trim();
  const trimestre = String(data.trimestre || "").trim();
  const anoLetivo = String(data.ano ?? (data as any).ano_letivo ?? new Date().getFullYear());
  const turmaId = data.turma_id ? String(data.turma_id).trim() : null;
  const dataConselho = String(data.data_reuniao ?? (data as any).data_conselho ?? "").trim();
  const status = String(data.status || "ABERTO").trim().toUpperCase();

  if (!titulo) {
    return { success: false, message: "O título do conselho é obrigatório." };
  }

  const id = String(data.id || "").trim() || `csl_${Date.now()}`;

  await sql`
    INSERT INTO conselhos (id, titulo, trimestre, ano_letivo, turma_id, data_conselho, status)
    VALUES (${id}, ${titulo}, ${trimestre}, ${anoLetivo}, ${turmaId}, ${dataConselho}, ${status})
    ON CONFLICT (id) DO UPDATE SET
      titulo = EXCLUDED.titulo,
      trimestre = EXCLUDED.trimestre,
      ano_letivo = EXCLUDED.ano_letivo,
      turma_id = EXCLUDED.turma_id,
      data_conselho = EXCLUDED.data_conselho,
      status = EXCLUDED.status
  `;

  return { success: true, id };
}

export async function deleteConselho(id: string) {
  await ensureSchema();
  const sql = getDb();

  await sql.transaction((tx) => [
    tx`DELETE FROM permissoes WHERE conselho_id = ${id}`,
    tx`DELETE FROM registros_ata WHERE conselho_id = ${id}`,
    tx`DELETE FROM conselhos WHERE id = ${id}`,
  ]);

  return { success: true, message: "Registro excluído" };
}

export async function savePermissoes(
  permissoesInput: (Permissao & { turma_id?: string })[],
  filterUsuarioId?: string,
  filterConselhoId?: string
) {
  await ensureSchema();
  const sql = getDb();

  const conselhosRows = await sql`SELECT id, turma_id FROM conselhos`;
  const conselhoTurmaMap = new Map<string, string>();
  conselhosRows.forEach((c) => {
    if (c.turma_id) conselhoTurmaMap.set(String(c.id), String(c.turma_id));
  });

  const prepared: {
    id: string;
    usuario_id: string;
    turma_id: string;
    disciplina_id: string;
    conselho_id: string;
    liberado: boolean;
  }[] = [];

  for (let i = 0; i < (permissoesInput || []).length; i++) {
    const p = permissoesInput[i];
    const turmaId = String(p.turma_id || conselhoTurmaMap.get(String(p.conselho_id)) || "").trim();
    if (!p.usuario_id || !p.conselho_id || !p.disciplina_id || !turmaId) continue;
    prepared.push({
      id:
        String(p.id || "").trim() ||
        `perm_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}`,
      usuario_id: String(p.usuario_id),
      turma_id: turmaId,
      disciplina_id: String(p.disciplina_id),
      conselho_id: String(p.conselho_id),
      liberado: toBoolean(p.liberado, false),
    });
  }

  await sql.transaction((tx) => {
    const queries = [];
    if (filterUsuarioId && filterConselhoId) {
      queries.push(
        tx`DELETE FROM permissoes WHERE usuario_id = ${filterUsuarioId} AND conselho_id = ${filterConselhoId}`
      );
    } else {
      queries.push(tx`DELETE FROM permissoes`);
    }

    for (const p of prepared) {
      queries.push(
        tx`
          INSERT INTO permissoes (id, usuario_id, turma_id, disciplina_id, conselho_id, liberado)
          VALUES (${p.id}, ${p.usuario_id}, ${p.turma_id}, ${p.disciplina_id}, ${p.conselho_id}, ${p.liberado})
          ON CONFLICT (id) DO UPDATE SET
            usuario_id = EXCLUDED.usuario_id,
            turma_id = EXCLUDED.turma_id,
            disciplina_id = EXCLUDED.disciplina_id,
            conselho_id = EXCLUDED.conselho_id,
            liberado = EXCLUDED.liberado
        `
      );
    }
    return queries;
  });

  return { success: true, message: "Permissões salvas com sucesso!" };
}

export async function getTeacherAta(conselhoId: string, disciplinaId: string) {
  await ensureSchema();
  const sql = getDb();

  const conselhosRows = await sql`
    SELECT id, titulo, ano_letivo, trimestre, turma_id, data_conselho, status
    FROM conselhos
    WHERE id = ${conselhoId}
    LIMIT 1
  `;
  if (conselhosRows.length === 0) {
    return { success: false, message: "Conselho não encontrado" };
  }

  const conselho = mapConselhoRow(conselhosRows[0]);
  const turmaId = conselho.turma_id || (await resolveTurmaIdForConselho(conselhoId));
  if (!conselho.turma_id && turmaId) conselho.turma_id = turmaId;

  const [turmasRows, disciplinasRows, alunosRows, registrosRows] = await Promise.all([
    turmaId
      ? sql`SELECT id, nome, ano_letivo, COALESCE(etapa, turno, '') AS etapa FROM turmas WHERE id = ${turmaId} LIMIT 1`
      : Promise.resolve([]),
    sql`SELECT id, nome, sigla, COALESCE(ordem, 0) AS ordem FROM disciplinas WHERE id = ${disciplinaId} LIMIT 1`,
    turmaId
      ? sql`
          SELECT id, turma_id, COALESCE(numero_chamada, 0) AS numero_chamada, nome AS nome_completo, foto_url
          FROM alunos
          WHERE turma_id = ${turmaId} AND ativo = true
          ORDER BY COALESCE(numero_chamada, 0) ASC, nome ASC
        `
      : Promise.resolve([]),
    sql`
      SELECT id, conselho_id, turma_id, aluno_id, disciplina_id, usuario_id,
             dificuldade_aprendizagem, problema_atitude, irregularidade_frequencia,
             media_abaixo_7, atualizado_em
      FROM registros_ata
      WHERE conselho_id = ${conselhoId} AND disciplina_id = ${disciplinaId}
    `,
  ]);

  return {
    success: true,
    data: {
      conselho,
      turma: turmasRows[0] ? mapTurmaRow(turmasRows[0]) : null,
      disciplina: disciplinasRows[0] ? mapDisciplinaRow(disciplinasRows[0]) : null,
      alunos: alunosRows.map(mapAlunoRow),
      registros: registrosRows.map(mapRegistroRow),
    },
  };
}

export async function saveAtaEntries(
  conselhoId: string,
  disciplinaId: string,
  usuarioId: string,
  registros: Partial<RegistroAta>[]
) {
  await ensureSchema();
  const sql = getDb();

  const conselhoRows = await sql`
    SELECT id, turma_id, status FROM conselhos WHERE id = ${conselhoId} LIMIT 1
  `;
  if (conselhoRows.length === 0) {
    return { success: false, message: "Conselho não encontrado." };
  }

  const conselhoStatus = String(conselhoRows[0].status || "ABERTO").toUpperCase();
  if (conselhoStatus !== "ABERTO") {
    return {
      success: false,
      message: `Este conselho está com status "${conselhoStatus}" e não permite novas alterações.`,
    };
  }

  let turmaId = conselhoRows[0].turma_id ? String(conselhoRows[0].turma_id) : "";
  if (!turmaId && Array.isArray(registros) && registros.length > 0 && registros[0].aluno_id) {
    const alnRows = await sql`SELECT turma_id FROM alunos WHERE id = ${String(registros[0].aluno_id)} LIMIT 1`;
    turmaId = alnRows[0]?.turma_id ? String(alnRows[0].turma_id) : "";
  }
  if (!turmaId) {
    turmaId = await resolveTurmaIdForConselho(conselhoId);
  }
  if (!turmaId) {
    return { success: false, message: "Não foi possível identificar a turma vinculada a este conselho." };
  }

  const items = (registros || []).filter((r) => Boolean(r.aluno_id));
  if (items.length === 0) {
    return { success: true, message: "Nenhum registro para salvar." };
  }

  await sql.transaction((tx) =>
    items.map((reg, idx) => {
      const id =
        String(reg.id || "").trim() ||
        `reg_${conselhoId}_${disciplinaId}_${reg.aluno_id}_${Date.now()}_${idx}`;
      const dif = toBoolean(reg.dificuldade_aprendizagem, false);
      const ati = toBoolean(reg.problema_atitude, false);
      const freq = toBoolean(reg.irregularidade_frequencia, false);
      const med = toBoolean(reg.media_abaixo_7, false);
      const obs = String((reg as any).observacao || "");
      const usrId = usuarioId ? String(usuarioId) : null;

      return tx`
        INSERT INTO registros_ata (
          id, conselho_id, turma_id, disciplina_id, aluno_id, usuario_id,
          dificuldade_aprendizagem, problema_atitude, irregularidade_frequencia,
          media_abaixo_7, observacao, atualizado_em
        )
        VALUES (
          ${id}, ${conselhoId}, ${turmaId}, ${disciplinaId}, ${String(reg.aluno_id)}, ${usrId},
          ${dif}, ${ati}, ${freq}, ${med}, ${obs}, NOW()
        )
        ON CONFLICT (conselho_id, turma_id, disciplina_id, aluno_id)
        DO UPDATE SET
          usuario_id = EXCLUDED.usuario_id,
          dificuldade_aprendizagem = EXCLUDED.dificuldade_aprendizagem,
          problema_atitude = EXCLUDED.problema_atitude,
          irregularidade_frequencia = EXCLUDED.irregularidade_frequencia,
          media_abaixo_7 = EXCLUDED.media_abaixo_7,
          observacao = EXCLUDED.observacao,
          atualizado_em = NOW()
      `;
    })
  );

  return { success: true, message: "Registros da Ata salvos com sucesso!" };
}

export async function getConsolidatedAta(conselhoId: string, requestedTurmaId?: string) {
  await ensureSchema();
  const sql = getDb();

  const conselhosRows = await sql`
    SELECT id, titulo, ano_letivo, trimestre, turma_id, data_conselho, status
    FROM conselhos
    WHERE id = ${conselhoId}
    LIMIT 1
  `;
  if (conselhosRows.length === 0) {
    return { success: false, message: "Conselho não encontrado" };
  }

  const conselho = mapConselhoRow(conselhosRows[0]);
  const turmaId = requestedTurmaId || conselho.turma_id || (await resolveTurmaIdForConselho(conselhoId));
  if (!conselho.turma_id && turmaId) conselho.turma_id = turmaId;

  const [turmasRows, alunosRows, disciplinasRows, registrosRows, profsRows] = await Promise.all([
    turmaId
      ? sql`SELECT id, nome, ano_letivo, COALESCE(etapa, turno, '') AS etapa FROM turmas WHERE id = ${turmaId} LIMIT 1`
      : Promise.resolve([]),
    turmaId
      ? sql`
          SELECT id, turma_id, COALESCE(numero_chamada, 0) AS numero_chamada, nome AS nome_completo, foto_url
          FROM alunos
          WHERE turma_id = ${turmaId} AND ativo = true
          ORDER BY COALESCE(numero_chamada, 0) ASC, nome ASC
        `
      : Promise.resolve([]),
    sql`
      SELECT id, nome, sigla, COALESCE(ordem, 0) AS ordem
      FROM disciplinas
      WHERE ativa = true
      ORDER BY COALESCE(ordem, 0) ASC, nome ASC
    `,
    turmaId
      ? sql`
          SELECT id, conselho_id, turma_id, aluno_id, disciplina_id, usuario_id,
                 dificuldade_aprendizagem, problema_atitude, irregularidade_frequencia,
                 media_abaixo_7, atualizado_em
          FROM registros_ata
          WHERE conselho_id = ${conselhoId} AND turma_id = ${turmaId}
        `
      : sql`
          SELECT id, conselho_id, turma_id, aluno_id, disciplina_id, usuario_id,
                 dificuldade_aprendizagem, problema_atitude, irregularidade_frequencia,
                 media_abaixo_7, atualizado_em
          FROM registros_ata
          WHERE conselho_id = ${conselhoId}
        `,
    sql`
      SELECT DISTINCT u.id, u.nome, u.email
      FROM usuarios u
      INNER JOIN registros_ata r ON r.usuario_id = u.id
      WHERE r.conselho_id = ${conselhoId}
      ORDER BY u.nome ASC
    `,
  ]);

  return {
    success: true,
    data: {
      conselho,
      turma: turmasRows[0] ? mapTurmaRow(turmasRows[0]) : null,
      alunos: alunosRows.map(mapAlunoRow),
      disciplinas: disciplinasRows.map(mapDisciplinaRow),
      registros: registrosRows.map(mapRegistroRow),
      professoresPreencheram: profsRows.map((p) => ({
        id: String(p.id),
        nome: String(p.nome),
        email: String(p.email),
      })),
    },
  };
}

export async function getFullBackup() {
  const initial = await getInitialData();
  return {
    versao: "2.0-neon",
    dataExportacao: new Date().toISOString(),
    disciplinas: initial.disciplinas,
    turmas: initial.turmas,
    alunos: initial.alunos,
    usuarios: initial.usuarios,
    conselhos: initial.conselhos,
    permissoes: initial.permissoes,
    registrosAta: initial.registrosAta,
    registros: initial.registrosAta,
  };
}

export interface ImportDatasetPayload {
  usuarios?: any[];
  disciplinas?: any[];
  turmas?: any[];
  alunos?: any[];
  conselhos?: any[];
  permissoes?: any[];
  registrosAta?: any[];
  registros?: any[];
}

/**
 * Importa/restaura um dataset completo para as 7 tabelas PostgreSQL do Neon
 * utilizando ON CONFLICT DO UPDATE / DO NOTHING, preservando integridade referencial
 * e sem duplicar registros.
 */
export async function importDatasetToNeon(incoming: ImportDatasetPayload) {
  await ensureSchema();
  const sql = getDb();

  const usuariosList = Array.isArray(incoming.usuarios) ? incoming.usuarios : [];
  const disciplinasList = Array.isArray(incoming.disciplinas) ? incoming.disciplinas : [];
  const turmasList = Array.isArray(incoming.turmas) ? incoming.turmas : [];
  const alunosList = Array.isArray(incoming.alunos) ? incoming.alunos : [];
  const conselhosList = Array.isArray(incoming.conselhos) ? incoming.conselhos : [];
  const permissoesList = Array.isArray(incoming.permissoes) ? incoming.permissoes : [];
  const registrosList = Array.isArray(incoming.registrosAta)
    ? incoming.registrosAta
    : Array.isArray(incoming.registros)
    ? incoming.registros
    : [];

  if (
    usuariosList.length === 0 &&
    disciplinasList.length === 0 &&
    turmasList.length === 0 &&
    alunosList.length === 0 &&
    conselhosList.length === 0
  ) {
    return {
      success: false,
      message: "O arquivo ou planilha não contém dados válidos para importação.",
    };
  }

  // 1. Usuarios (com mapeamento de email -> id caso o mesmo email já exista com outro ID)
  const existingUsersRows = await sql`SELECT id, email, senha_hash FROM usuarios`;
  const existingEmailToId = new Map<string, string>();
  const existingIdToHash = new Map<string, string>();
  existingUsersRows.forEach((u) => {
    existingEmailToId.set(String(u.email).trim().toLowerCase(), String(u.id));
    existingIdToHash.set(String(u.id), String(u.senha_hash));
  });

  const userIdRemap = new Map<string, string>();
  const validUserIds = new Set<string>(existingUsersRows.map((u) => String(u.id)));

  for (const u of usuariosList) {
    const email = String(u.email || "").trim().toLowerCase();
    const nome = String(u.nome || "").trim();
    if (!email || !nome) continue;

    const rawId = String(u.id || "").trim() || `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const matchedIdByEmail = existingEmailToId.get(email);
    const targetId = matchedIdByEmail || rawId;
    if (matchedIdByEmail && matchedIdByEmail !== rawId) {
      userIdRemap.set(rawId, matchedIdByEmail);
    }

    const perfil = String(u.perfil || "PROFESSOR").toUpperCase() === "ADMIN" ? "ADMIN" : "PROFESSOR";
    const ativo = u.ativo !== undefined ? toBoolean(u.ativo, true) : true;

    const rawPass = String(u.senha_hash || u.senha || "").trim();
    let senhaHash = existingIdToHash.get(targetId) || "";
    if (rawPass) {
      senhaHash = isSha256Hex(rawPass) ? rawPass : hashPassword(rawPass);
    } else if (!senhaHash) {
      // Gera senha aleatória forte caso o backup não inclua hash/senha para novo usuário
      senhaHash = hashPassword(crypto.randomBytes(16).toString("hex"));
    }

    await sql`
      INSERT INTO usuarios (id, nome, email, senha_hash, perfil, ativo)
      VALUES (${targetId}, ${nome}, ${email}, ${senhaHash}, ${perfil}, ${ativo})
      ON CONFLICT (id) DO UPDATE SET
        nome = EXCLUDED.nome,
        email = EXCLUDED.email,
        senha_hash = CASE WHEN ${Boolean(rawPass)} THEN EXCLUDED.senha_hash ELSE usuarios.senha_hash END,
        perfil = EXCLUDED.perfil,
        ativo = EXCLUDED.ativo
    `;

    existingEmailToId.set(email, targetId);
    existingIdToHash.set(targetId, senhaHash);
    validUserIds.add(targetId);
  }

  await ensureInitialAdmin();

  // 2. Disciplinas
  const validDiscIds = new Set<string>();
  const existingDiscs = await sql`SELECT id FROM disciplinas`;
  existingDiscs.forEach((d) => validDiscIds.add(String(d.id)));

  for (let i = 0; i < disciplinasList.length; i++) {
    const d = disciplinasList[i];
    const id = String(d.id || "").trim() || `disc_imp_${i}_${Date.now()}`;
    const nome = String(d.nome || "").trim();
    const sigla = String(d.sigla || "").trim().toUpperCase();
    if (!nome || !sigla) continue;
    const ordem = Number(d.ordem ?? i + 1) || i + 1;
    const ativa = d.ativa !== undefined ? toBoolean(d.ativa, true) : true;

    await sql`
      INSERT INTO disciplinas (id, nome, sigla, ordem, ativa)
      VALUES (${id}, ${nome}, ${sigla}, ${ordem}, ${ativa})
      ON CONFLICT (id) DO UPDATE SET
        nome = EXCLUDED.nome,
        sigla = EXCLUDED.sigla,
        ordem = EXCLUDED.ordem,
        ativa = EXCLUDED.ativa
    `;
    validDiscIds.add(id);
  }

  // 3. Turmas
  const validTurmaIds = new Set<string>();
  const existingTurmas = await sql`SELECT id FROM turmas`;
  existingTurmas.forEach((t) => validTurmaIds.add(String(t.id)));

  for (let i = 0; i < turmasList.length; i++) {
    const t = turmasList[i];
    const id = String(t.id || "").trim() || `turma_imp_${i}_${Date.now()}`;
    const nome = String(t.nome || "").trim();
    if (!nome) continue;
    const anoLetivo = String(t.ano_letivo || new Date().getFullYear());
    const etapa = String(t.etapa ?? t.turno ?? "").trim();
    const ativa = t.ativa !== undefined ? toBoolean(t.ativa, true) : true;

    await sql`
      INSERT INTO turmas (id, nome, ano_letivo, turno, etapa, ativa)
      VALUES (${id}, ${nome}, ${anoLetivo}, ${etapa}, ${etapa}, ${ativa})
      ON CONFLICT (id) DO UPDATE SET
        nome = EXCLUDED.nome,
        ano_letivo = EXCLUDED.ano_letivo,
        turno = EXCLUDED.turno,
        etapa = EXCLUDED.etapa,
        ativa = EXCLUDED.ativa
    `;
    validTurmaIds.add(id);
  }

  // 4. Alunos
  const alunoTurmaMap = new Map<string, string>();
  const existingAlunos = await sql`SELECT id, turma_id FROM alunos`;
  existingAlunos.forEach((a) => alunoTurmaMap.set(String(a.id), String(a.turma_id)));

  for (let i = 0; i < alunosList.length; i++) {
    const a = alunosList[i];
    const turmaId = String(a.turma_id || "").trim();
    const nome = String(a.nome_completo ?? a.nome ?? "").trim();
    if (!turmaId || !nome || !validTurmaIds.has(turmaId)) continue;

    const id = String(a.id || "").trim() || `aln_imp_${i}_${Date.now()}`;
    const numChamada = Number(a.numero_chamada) || i + 1;
    const ativo = a.ativo !== undefined ? toBoolean(a.ativo, true) : true;
    const fotoUrl = sanitizeFotoUrl(a.foto_url);

    await sql`
      INSERT INTO alunos (id, turma_id, numero_chamada, nome, foto_url, ativo)
      VALUES (${id}, ${turmaId}, ${numChamada}, ${nome}, ${fotoUrl}, ${ativo})
      ON CONFLICT (id) DO UPDATE SET
        turma_id = EXCLUDED.turma_id,
        numero_chamada = EXCLUDED.numero_chamada,
        nome = EXCLUDED.nome,
        foto_url = COALESCE(EXCLUDED.foto_url, alunos.foto_url),
        ativo = EXCLUDED.ativo
    `;
    alunoTurmaMap.set(id, turmaId);
  }

  // 5. Conselhos
  const conselhoTurmaMap = new Map<string, string>();
  const existingConselhos = await sql`SELECT id, turma_id FROM conselhos`;
  existingConselhos.forEach((c) => {
    if (c.turma_id) conselhoTurmaMap.set(String(c.id), String(c.turma_id));
  });

  for (let i = 0; i < conselhosList.length; i++) {
    const c = conselhosList[i];
    const id = String(c.id || "").trim() || `csl_imp_${i}_${Date.now()}`;
    const titulo = String(c.titulo || "").trim() || `Conselho ${i + 1}`;
    const trimestre = String(c.trimestre || "").trim();
    const anoLetivo = String(c.ano ?? c.ano_letivo ?? new Date().getFullYear());
    const rawTurmaId = c.turma_id ? String(c.turma_id).trim() : "";
    const turmaId = rawTurmaId && validTurmaIds.has(rawTurmaId) ? rawTurmaId : null;
    const dataConselho = String(c.data_reuniao ?? c.data_conselho ?? "").trim();
    const status = String(c.status || "ABERTO").trim().toUpperCase();

    await sql`
      INSERT INTO conselhos (id, titulo, trimestre, ano_letivo, turma_id, data_conselho, status)
      VALUES (${id}, ${titulo}, ${trimestre}, ${anoLetivo}, ${turmaId}, ${dataConselho}, ${status})
      ON CONFLICT (id) DO UPDATE SET
        titulo = EXCLUDED.titulo,
        trimestre = EXCLUDED.trimestre,
        ano_letivo = EXCLUDED.ano_letivo,
        turma_id = COALESCE(EXCLUDED.turma_id, conselhos.turma_id),
        data_conselho = EXCLUDED.data_conselho,
        status = EXCLUDED.status
    `;
    if (turmaId) conselhoTurmaMap.set(id, turmaId);
  }

  // 6. Permissões
  for (let i = 0; i < permissoesList.length; i++) {
    const p = permissoesList[i];
    const rawUserId = String(p.usuario_id || "").trim();
    const usuarioId = userIdRemap.get(rawUserId) || rawUserId;
    const conselhoId = String(p.conselho_id || "").trim();
    const disciplinaId = String(p.disciplina_id || "").trim();
    const turmaId = String(p.turma_id || conselhoTurmaMap.get(conselhoId) || "").trim();

    if (
      !usuarioId ||
      !validUserIds.has(usuarioId) ||
      !conselhoId ||
      !disciplinaId ||
      !validDiscIds.has(disciplinaId) ||
      !turmaId ||
      !validTurmaIds.has(turmaId)
    ) {
      continue;
    }

    const id = String(p.id || "").trim() || `perm_imp_${i}_${Date.now()}`;
    const liberado = toBoolean(p.liberado, true);

    await sql`
      INSERT INTO permissoes (id, usuario_id, turma_id, disciplina_id, conselho_id, liberado)
      VALUES (${id}, ${usuarioId}, ${turmaId}, ${disciplinaId}, ${conselhoId}, ${liberado})
      ON CONFLICT (id) DO UPDATE SET
        usuario_id = EXCLUDED.usuario_id,
        turma_id = EXCLUDED.turma_id,
        disciplina_id = EXCLUDED.disciplina_id,
        conselho_id = EXCLUDED.conselho_id,
        liberado = EXCLUDED.liberado
    `;
  }

  // 7. Registros da Ata
  for (let i = 0; i < registrosList.length; i++) {
    const r = registrosList[i];
    const conselhoId = String(r.conselho_id || "").trim();
    const disciplinaId = String(r.disciplina_id || "").trim();
    const alunoId = String(r.aluno_id || "").trim();
    const turmaId = String(
      r.turma_id || alunoTurmaMap.get(alunoId) || conselhoTurmaMap.get(conselhoId) || ""
    ).trim();

    if (
      !conselhoId ||
      !disciplinaId ||
      !validDiscIds.has(disciplinaId) ||
      !alunoId ||
      !alunoTurmaMap.has(alunoId) ||
      !turmaId ||
      !validTurmaIds.has(turmaId)
    ) {
      continue;
    }

    const rawUserId = r.usuario_id ? String(r.usuario_id).trim() : "";
    const mappedUser = rawUserId ? userIdRemap.get(rawUserId) || rawUserId : "";
    const usuarioId = mappedUser && validUserIds.has(mappedUser) ? mappedUser : null;

    const id = String(r.id || "").trim() || `reg_imp_${i}_${Date.now()}`;
    const dif = toBoolean(r.dificuldade_aprendizagem, false);
    const ati = toBoolean(r.problema_atitude, false);
    const freq = toBoolean(r.irregularidade_frequencia, false);
    const med = toBoolean(r.media_abaixo_7, false);
    const obs = String(r.observacao || "");

    await sql`
      INSERT INTO registros_ata (
        id, conselho_id, turma_id, disciplina_id, aluno_id, usuario_id,
        dificuldade_aprendizagem, problema_atitude, irregularidade_frequencia,
        media_abaixo_7, observacao, atualizado_em
      )
      VALUES (
        ${id}, ${conselhoId}, ${turmaId}, ${disciplinaId}, ${alunoId}, ${usuarioId},
        ${dif}, ${ati}, ${freq}, ${med}, ${obs}, NOW()
      )
      ON CONFLICT (conselho_id, turma_id, disciplina_id, aluno_id)
      DO UPDATE SET
        usuario_id = EXCLUDED.usuario_id,
        dificuldade_aprendizagem = EXCLUDED.dificuldade_aprendizagem,
        problema_atitude = EXCLUDED.problema_atitude,
        irregularidade_frequencia = EXCLUDED.irregularidade_frequencia,
        media_abaixo_7 = EXCLUDED.media_abaixo_7,
        observacao = EXCLUDED.observacao,
        atualizado_em = NOW()
    `;
  }

  const finalData = await getInitialData();
  return {
    success: true,
    data: finalData,
    contagens: {
      disciplinas: finalData.disciplinas.length,
      turmas: finalData.turmas.length,
      alunos: finalData.alunos.length,
      professores: finalData.usuarios.filter((u) => u.perfil === "PROFESSOR").length,
      usuarios: finalData.usuarios.length,
      conselhos: finalData.conselhos.length,
      registros: finalData.registrosAta.length,
    },
  };
}

export async function resetSystem() {
  await ensureSchema();
  const sql = getDb();

  const [turmasCount, alunosCount, conselhosCount, registrosCount, discsCount] = await Promise.all([
    sql`SELECT COUNT(*)::int AS c FROM turmas`,
    sql`SELECT COUNT(*)::int AS c FROM alunos`,
    sql`SELECT COUNT(*)::int AS c FROM conselhos`,
    sql`SELECT COUNT(*)::int AS c FROM registros_ata`,
    sql`SELECT COUNT(*)::int AS c FROM disciplinas WHERE ativa = true`,
  ]);

  await sql.transaction((tx) => [
    tx`DELETE FROM registros_ata`,
    tx`DELETE FROM permissoes`,
    tx`DELETE FROM conselhos`,
    tx`DELETE FROM alunos`,
    tx`DELETE FROM turmas`,
  ]);

  await ensureInitialAdmin();

  const turmasRemovidas = Number(turmasCount[0]?.c || 0);
  const alunosRemovidos = Number(alunosCount[0]?.c || 0);
  const conselhosRemovidos = Number(conselhosCount[0]?.c || 0);
  const registrosRemovidos = Number(registrosCount[0]?.c || 0);
  const totalDiscs = Number(discsCount[0]?.c || 0);

  return {
    success: true,
    message: `Sistema zerado com sucesso no PostgreSQL (Neon)! Foram removidas ${turmasRemovidas} turmas, ${alunosRemovidos} alunos, ${conselhosRemovidos} reuniões de conselho e ${registrosRemovidos} registros de atas. Todas as ${totalDiscs} disciplinas cadastradas, os professores e o usuário coordenador foram preservados com segurança.`,
  };
}

const DEFAULT_SYSTEM_INFO: SystemInfo = {
  id: "geral",
  nome_sistema: "Sistema de Ata do Conselho de Classe",
  descricao:
    "Plataforma integrada para lançamento de apontamentos pedagógicos, acompanhamento de turmas e emissão oficial da Ata do Conselho de Classe.",
  versao: "1.0.0",
  data_lancamento: "",
  desenvolvedor: "",
};

function mapSystemInfoRow(row: any): SystemInfo {
  if (!row) return { ...DEFAULT_SYSTEM_INFO };
  return {
    id: String(row.id || "geral"),
    nome_sistema: String(row.nome_sistema || DEFAULT_SYSTEM_INFO.nome_sistema),
    descricao: String(row.descricao ?? ""),
    versao: String(row.versao || "1.0.0"),
    data_lancamento: String(row.data_lancamento || ""),
    desenvolvedor: String(row.desenvolvedor || ""),
    atualizado_em: row.atualizado_em
      ? new Date(row.atualizado_em).toISOString()
      : undefined,
  };
}

export async function getSystemInfo(): Promise<SystemInfo> {
  await ensureSystemInfoTable();
  const sql = getDb();
  const rows = await sql`
    SELECT id, nome_sistema, descricao, versao, data_lancamento, desenvolvedor, atualizado_em
    FROM configuracoes_sistema
    WHERE id = 'geral'
    LIMIT 1
  `;
  return mapSystemInfoRow(rows[0]);
}

export async function saveSystemInfo(
  input: Partial<SystemInfo>
): Promise<{ success: boolean; data?: SystemInfo; message?: string }> {
  await ensureSystemInfoTable();
  const sql = getDb();

  const nomeSistema =
    String(input.nome_sistema || "").trim().slice(0, 150) ||
    DEFAULT_SYSTEM_INFO.nome_sistema;
  const descricao = String(input.descricao || "").trim().slice(0, 3000);
  const versao = String(input.versao || "").trim().slice(0, 40) || "1.0.0";
  const dataLancamento = String(input.data_lancamento || "").trim().slice(0, 40);
  const desenvolvedor = String(input.desenvolvedor || "").trim().slice(0, 150);

  const rows = await sql`
    INSERT INTO configuracoes_sistema (
      id, nome_sistema, descricao, versao, data_lancamento, desenvolvedor, atualizado_em
    )
    VALUES (
      'geral', ${nomeSistema}, ${descricao}, ${versao}, ${dataLancamento}, ${desenvolvedor}, NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      nome_sistema = EXCLUDED.nome_sistema,
      descricao = EXCLUDED.descricao,
      versao = EXCLUDED.versao,
      data_lancamento = EXCLUDED.data_lancamento,
      desenvolvedor = EXCLUDED.desenvolvedor,
      atualizado_em = NOW()
    RETURNING id, nome_sistema, descricao, versao, data_lancamento, desenvolvedor, atualizado_em
  `;

  return {
    success: true,
    data: mapSystemInfoRow(rows[0]),
    message: "Informações do sistema atualizadas com sucesso!",
  };
}
