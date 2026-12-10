-- Tabela de monitoramento e registro de erros/bugs no PostgreSQL (Neon)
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
);

CREATE INDEX IF NOT EXISTS idx_logs_erros_criado_em ON logs_erros (criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_logs_erros_resolvido ON logs_erros (resolvido);
