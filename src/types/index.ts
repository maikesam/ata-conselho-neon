export type PerfilUsuario = 'ADMIN' | 'PROFESSOR';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  ativo: boolean | string;
}

export interface Disciplina {
  id: string;
  nome: string;
  sigla: string;
  ordem: number;
}

export interface Turma {
  id: string;
  nome: string;
  ano_letivo: number;
  etapa: string;
}

export interface Aluno {
  id: string;
  turma_id: string;
  numero_chamada: number;
  nome_completo: string;
  foto_url?: string | null;
}

export type StatusConselho = 'ABERTO' | 'CONCLUIDO' | 'ARQUIVADO' | 'FECHADO';

export interface Conselho {
  id: string;
  titulo: string;
  ano: number;
  trimestre: string; // Ex: '1º Trimestre'
  turma_id: string;
  data_reuniao: string;
  status: StatusConselho;
}

export interface Permissao {
  id?: string;
  usuario_id: string;
  conselho_id: string;
  disciplina_id: string;
  liberado: boolean;
}

export interface RegistroAta {
  id?: string;
  conselho_id: string;
  aluno_id: string;
  disciplina_id: string;
  usuario_id: string;
  dificuldade_aprendizagem: number; // 0 ou 1
  problema_atitude: number;        // 0 ou 1
  irregularidade_frequencia: number; // 0 ou 1
  media_abaixo_7: number;          // 0 ou 1
  atualizado_em?: string;
}

export interface SystemInfo {
  id: string;
  nome_sistema: string;
  descricao: string;
  versao: string;
  data_lancamento: string;
  desenvolvedor: string;
  atualizado_em?: string;
}

export interface InitialDataResponse {
  disciplinas: Disciplina[];
  turmas: Turma[];
  alunos: Aluno[];
  conselhos: Conselho[];
  usuarios: Usuario[];
  permissoes: Permissao[];
  registrosAta?: RegistroAta[];
  systemInfo?: SystemInfo;
}

export interface TeacherAtaData {
  conselho: Conselho;
  turma: Turma;
  disciplina: Disciplina;
  alunos: Aluno[];
  registros: RegistroAta[];
}

export interface ConsolidatedAtaData {
  conselho: Conselho;
  turma: Turma;
  alunos: Aluno[];
  disciplinas: Disciplina[];
  registros: RegistroAta[];
  professoresPreencheram: {
    id: string;
    nome: string;
    email: string;
  }[];
}

export interface AppConfig {
  corPrimaria: string;
  corPrimariaEscura: string;
  temaNome: string;
  nomeEscola: string;
  subtituloEscola: string;
  logoEsquerdaUrl?: string; // Base64 data URL ou link HTTPS
  logoDireitaUrl?: string;  // Base64 data URL ou link HTTPS
}

export interface BackupData {
  versao: string;
  dataExportacao: string;
  escola?: string;
  disciplinas: Disciplina[];
  turmas: Turma[];
  alunos: Aluno[];
  conselhos: Conselho[];
  usuarios: Usuario[];
  permissoes: Permissao[];
  registrosAta?: RegistroAta[];
  configuracoes?: AppConfig;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
  user?: Usuario;
  id?: string;
  turmaId?: string;
  scriptUrl?: string;
  isConfigured?: boolean;
  latencyMs?: number;
  code?: string;
  exportUrl?: string;
  spreadsheetUrl?: string;
  spreadsheetId?: string;
  models?: any[];
  contagens?: any;
  hasDatabase?: boolean;
  mode?: string;
  systemInfo?: SystemInfo;
}

export type OrigemLogErro =
  | 'FRONTEND_ERROR'
  | 'PROMISE_REJECTION'
  | 'API_ERROR'
  | 'USER_REPORT';

export interface LogErro {
  id: string;
  criado_em: string;
  usuario_id: string | null;
  usuario_nome: string | null;
  usuario_email: string | null;
  usuario_perfil: string | null;
  origem: OrigemLogErro;
  acao_ou_rota: string | null;
  mensagem: string;
  stack_trace: string | null;
  contexto_json: Record<string, any> | null;
  relato_usuario: string | null;
  resolvido: boolean;
}
