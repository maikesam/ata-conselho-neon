import { neon, NeonQueryFunction } from "@neondatabase/serverless";
import crypto from "crypto";
import { normalizarUrlFoto } from "@/lib/foto-url";

if (typeof window !== "undefined") {
  throw new Error("src/lib/db.ts só pode ser executado no servidor.");
}

let cachedSql: NeonQueryFunction<false, false> | null = null;
let schemaEnsured = false;
let schemaPromise: Promise<void> | null = null;
let logsTableEnsured = false;
let logsTablePromise: Promise<void> | null = null;
let systemInfoTableEnsured = false;
let systemInfoTablePromise: Promise<void> | null = null;

/**
 * Obtém e valida a string de conexão DATABASE_URL.
 */
export function getDatabaseUrl(): string {
  const url = String(process.env.DATABASE_URL || "").trim();
  if (!url) {
    throw new Error(
      "Variável de ambiente DATABASE_URL não está definida. Configure DATABASE_URL no arquivo .env.local para conectar ao PostgreSQL (Neon)."
    );
  }
  return url;
}

/**
 * Retorna a instância configurada do cliente serverless do Neon.
 */
export function getDb(): NeonQueryFunction<false, false> {
  if (!cachedSql) {
    const url = getDatabaseUrl();
    cachedSql = neon(url);
  }
  return cachedSql;
}

/**
 * Gera o hash SHA-256 em hexadecimal para armazenamento e validação de senhas.
 */
export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(String(password)).digest("hex");
}

/**
 * Verifica se uma string já está no formato SHA-256 hexadecimal (64 caracteres).
 */
export function isSha256Hex(value: string): boolean {
  return /^[a-f0-9]{64}$/i.test(String(value || "").trim());
}

/**
 * Garante de forma idempotente as colunas adicionais necessárias para compatibilidade
 * total entre o schema PostgreSQL e o frontend (ordem/padrao em disciplinas, etapa em turmas, turma_id em conselhos).
 */
export async function ensureSchema(): Promise<void> {
  if (schemaEnsured) return;
  if (schemaPromise) return schemaPromise;

  schemaPromise = (async () => {
    const sql = getDb();
    await sql`ALTER TABLE disciplinas ADD COLUMN IF NOT EXISTS ordem integer NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE disciplinas ADD COLUMN IF NOT EXISTS padrao boolean NOT NULL DEFAULT false`;
    await sql`ALTER TABLE turmas ADD COLUMN IF NOT EXISTS etapa text`;
    await sql`ALTER TABLE conselhos ADD COLUMN IF NOT EXISTS turma_id text REFERENCES turmas(id) ON DELETE SET NULL`;
    await sql`ALTER TABLE alunos ADD COLUMN IF NOT EXISTS foto_url text`;

    // Migra registros antigos de fotos do Google Drive para o endpoint CDN direto (lh3.googleusercontent.com)
    const legacyFotos = await sql`
      SELECT id, foto_url
      FROM alunos
      WHERE foto_url IS NOT NULL
        AND (foto_url ILIKE '%drive.google.com%' OR foto_url ILIKE '%docs.google.com%')
    `;
    for (const row of legacyFotos) {
      const { url } = normalizarUrlFoto(row.foto_url);
      if (url && url !== row.foto_url) {
        await sql`UPDATE alunos SET foto_url = ${url} WHERE id = ${String(row.id)}`;
      }
    }

    schemaEnsured = true;
  })().finally(() => {
    schemaPromise = null;
  });

  return schemaPromise;
}

/**
 * Garante de forma idempotente a existência da tabela logs_erros no Neon.
 */
export async function ensureLogsTable(): Promise<void> {
  if (logsTableEnsured) return;
  if (logsTablePromise) return logsTablePromise;

  logsTablePromise = (async () => {
    const sql = getDb();
    await sql`
      CREATE TABLE IF NOT EXISTS logs_erros (
        id TEXT PRIMARY KEY,
        criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        usuario_id TEXT,
        usuario_nome TEXT,
        usuario_email TEXT,
        usuario_perfil TEXT,
        origem TEXT NOT NULL,
        acao_ou_rota TEXT,
        mensagem TEXT NOT NULL,
        stack_trace TEXT,
        contexto_json JSONB,
        relato_usuario TEXT,
        resolvido BOOLEAN NOT NULL DEFAULT FALSE
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_logs_erros_criado_em ON logs_erros (criado_em DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_logs_erros_resolvido ON logs_erros (resolvido)`;
    logsTableEnsured = true;
  })().finally(() => {
    logsTablePromise = null;
  });

  return logsTablePromise;
}

/**
 * Garante de forma idempotente a existência da tabela configuracoes_sistema no Neon
 * com o registro único ('geral').
 */
export async function ensureSystemInfoTable(): Promise<void> {
  if (systemInfoTableEnsured) return;
  if (systemInfoTablePromise) return systemInfoTablePromise;

  systemInfoTablePromise = (async () => {
    const sql = getDb();
    await sql`
      CREATE TABLE IF NOT EXISTS configuracoes_sistema (
        id TEXT PRIMARY KEY,
        nome_sistema TEXT NOT NULL DEFAULT 'Sistema de Ata do Conselho de Classe',
        descricao TEXT NOT NULL DEFAULT '',
        versao TEXT NOT NULL DEFAULT '1.0.0',
        data_lancamento TEXT NOT NULL DEFAULT '',
        desenvolvedor TEXT NOT NULL DEFAULT '',
        atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      INSERT INTO configuracoes_sistema (
        id, nome_sistema, descricao, versao, data_lancamento, desenvolvedor
      )
      VALUES (
        'geral',
        'Sistema de Ata do Conselho de Classe',
        'Plataforma integrada para lançamento de apontamentos pedagógicos, acompanhamento de turmas e emissão oficial da Ata do Conselho de Classe.',
        '1.0.0',
        '',
        ''
      )
      ON CONFLICT (id) DO NOTHING
    `;
    systemInfoTableEnsured = true;
  })().finally(() => {
    systemInfoTablePromise = null;
  });

  return systemInfoTablePromise;
}

/**
 * Caso a tabela usuarios esteja completamente vazia no primeiro acesso,
 * cria automaticamente o administrador inicial (admin@escola.com / admin123).
 */
export async function ensureInitialAdmin(): Promise<void> {
  const sql = getDb();
  const rows = await sql`SELECT COUNT(*)::int AS total FROM usuarios`;
  const total = Number(rows[0]?.total || 0);

  if (total === 0) {
    const adminHash = hashPassword("admin123");
    await sql`
      INSERT INTO usuarios (id, nome, email, senha_hash, perfil, ativo)
      VALUES ('usr_admin', 'Coordenação Pedagógica', 'admin@escola.com', ${adminHash}, 'ADMIN', true)
      ON CONFLICT (email) DO NOTHING
    `;
  }
}
