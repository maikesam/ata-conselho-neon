"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { fetchApi } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import { useSettings } from "@/lib/settings";
import { TeacherAtaData, RegistroAta, Permissao, Aluno } from "@/types";
import StudentPhotoModal from "@/components/StudentPhotoModal";
import {
  ArrowLeft,
  Save,
  Check,
  AlertCircle,
  Search,
  X,
  Lock,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Users,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Camera,
} from "lucide-react";

type CriterioKey =
  | "dificuldade_aprendizagem"
  | "problema_atitude"
  | "irregularidade_frequencia"
  | "media_abaixo_7";

interface CriterioOption {
  key: CriterioKey;
  tituloCurto: string;
  tituloLongo: string;
  activeClasses: string;
  inactiveClasses: string;
  bulkClasses: string;
  checkBoxBorder: string;
}

const CRITERIOS_OPCOES: CriterioOption[] = [
  {
    key: "dificuldade_aprendizagem",
    tituloCurto: "Dific. Aprendizagem",
    tituloLongo: "1. Dificuldades de Aprendizagem",
    activeClasses: "bg-sky-600 text-white border-sky-700 shadow-sm",
    inactiveClasses: "bg-sky-50/70 text-sky-950 border-sky-200 hover:bg-sky-100/70",
    bulkClasses: "bg-sky-50 text-sky-900 border-sky-200 hover:bg-sky-100",
    checkBoxBorder: "border-sky-300 bg-white",
  },
  {
    key: "problema_atitude",
    tituloCurto: "Probl. de Atitude",
    tituloLongo: "2. Problemas de Atitude",
    activeClasses: "bg-amber-600 text-white border-amber-700 shadow-sm",
    inactiveClasses: "bg-amber-50/70 text-amber-950 border-amber-200 hover:bg-amber-100/70",
    bulkClasses: "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100",
    checkBoxBorder: "border-amber-300 bg-white",
  },
  {
    key: "irregularidade_frequencia",
    tituloCurto: "Irreg. Frequência",
    tituloLongo: "3. Irregularidade na Frequência",
    activeClasses: "bg-purple-600 text-white border-purple-700 shadow-sm",
    inactiveClasses: "bg-purple-50/70 text-purple-950 border-purple-200 hover:bg-purple-100/70",
    bulkClasses: "bg-purple-50 text-purple-900 border-purple-200 hover:bg-purple-100",
    checkBoxBorder: "border-purple-300 bg-white",
  },
  {
    key: "media_abaixo_7",
    tituloCurto: "Média < 7,0",
    tituloLongo: "4. Média Abaixo de 7,0",
    activeClasses: "bg-red-600 text-white border-red-700 shadow-sm",
    inactiveClasses: "bg-red-50/70 text-red-950 border-red-200 hover:bg-red-100/70",
    bulkClasses: "bg-red-50 text-red-900 border-red-200 hover:bg-red-100",
    checkBoxBorder: "border-red-300 bg-white",
  },
];

type MarcacaoAluno = {
  dificuldade_aprendizagem: boolean;
  problema_atitude: boolean;
  irregularidade_frequencia: boolean;
  media_abaixo_7: boolean;
};

type MarcacoesMap = { [alunoId: string]: MarcacaoAluno };

const EMPTY_MARCACAO: MarcacaoAluno = {
  dificuldade_aprendizagem: false,
  problema_atitude: false,
  irregularidade_frequencia: false,
  media_abaixo_7: false,
};

function serializeMarcacoes(map: MarcacoesMap, alunoIds: string[]): string {
  return alunoIds
    .map((id) => {
      const m = map[id] || EMPTY_MARCACAO;
      return `${id}:${m.dificuldade_aprendizagem ? 1 : 0}${m.problema_atitude ? 1 : 0}${
        m.irregularidade_frequencia ? 1 : 0
      }${m.media_abaixo_7 ? 1 : 0}`;
    })
    .join("|");
}

export default function PreencherAtaPage() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const config = useSettings();
  const conselhoId = params?.conselhoId as string;
  const disciplinaId = params?.disciplinaId as string;

  const [data, setData] = useState<TeacherAtaData | null>(null);
  const [temPermissao, setTemPermissao] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [ultimoSalvamento, setUltimoSalvamento] = useState<string | null>(null);
  const [buscaAluno, setBuscaAluno] = useState("");
  const [acoesMassaAbertas, setAcoesMassaAbertas] = useState(false);
  const [alunoFotoModal, setAlunoFotoModal] = useState<Aluno | null>(null);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  const [marcacoes, setMarcacoes] = useState<MarcacoesMap>({});
  const [marcacoesSalvas, setMarcacoesSalvas] = useState<MarcacoesMap>({});

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      router.replace("/login");
      return;
    }
    carregar(user.id, user.perfil);
  }, [conselhoId, disciplinaId]);

  const carregar = async (userId: string, perfil: string) => {
    setLoading(true);
    setMsg(null);

    const [resAta, resInit] = await Promise.all([
      fetchApi<TeacherAtaData>("GET_TEACHER_ATA", {
        conselhoId,
        disciplinaId,
        usuarioId: userId,
      }),
      fetchApi<{ permissoes: Permissao[] }>("GET_INITIAL_DATA", { usuarioId: userId }),
    ]);

    if (resInit.success && resInit.data?.permissoes) {
      if (perfil === "ADMIN") {
        setTemPermissao(true);
      } else {
        const liberada = resInit.data.permissoes.some(
          (p) =>
            String(p.usuario_id) === String(userId) &&
            String(p.conselho_id) === String(conselhoId) &&
            String(p.disciplina_id) === String(disciplinaId) &&
            (p.liberado === true || String(p.liberado).toUpperCase() === "TRUE")
        );
        setTemPermissao(liberada);
      }
    } else if (perfil !== "ADMIN") {
      // Se não foi possível confirmar permissões, não libera edição por segurança
      setTemPermissao(false);
    }

    if (resAta.success && resAta.data) {
      setData(resAta.data);

      const mapaInicial: MarcacoesMap = {};
      const { alunos, registros } = resAta.data;

      (alunos || []).forEach((aluno) => {
        const reg = (registros || []).find((r) => String(r.aluno_id) === String(aluno.id));
        mapaInicial[aluno.id] = {
          dificuldade_aprendizagem: reg ? Number(reg.dificuldade_aprendizagem) === 1 : false,
          problema_atitude: reg ? Number(reg.problema_atitude) === 1 : false,
          irregularidade_frequencia: reg ? Number(reg.irregularidade_frequencia) === 1 : false,
          media_abaixo_7: reg ? Number(reg.media_abaixo_7) === 1 : false,
        };
      });

      setMarcacoes(mapaInicial);
      setMarcacoesSalvas(mapaInicial);
      setUltimoSalvamento(null);
    } else {
      setMsg({ tipo: "erro", texto: resAta.message || "Erro ao carregar dados da turma." });
    }
    setLoading(false);
  };

  const statusConselho = String(data?.conselho?.status || "ABERTO").toUpperCase();
  const conselhoEncerrado = Boolean(data?.conselho && statusConselho !== "ABERTO");
  const bloqueado = !temPermissao || conselhoEncerrado;

  const alunoIds = useMemo(() => (data?.alunos || []).map((a) => a.id), [data?.alunos]);

  const temAlteracoes = useMemo(() => {
    if (!data || bloqueado) return false;
    return serializeMarcacoes(marcacoes, alunoIds) !== serializeMarcacoes(marcacoesSalvas, alunoIds);
  }, [data, bloqueado, marcacoes, marcacoesSalvas, alunoIds]);

  // Alerta ao tentar recarregar ou fechar o separador com alterações não guardadas
  useEffect(() => {
    if (!temAlteracoes || salvando) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [temAlteracoes, salvando]);

  // Intercetar navegação via links internos (ex.: Navbar) se houver alterações pendentes
  useEffect(() => {
    if (!temAlteracoes || salvando) return;
    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href === pathname) return;

      const confirmar = window.confirm(
        "Existem alterações não guardadas nesta Ata.\n\nSe sair agora, as marcações não guardadas serão perdidas. Deseja sair mesmo assim?"
      );
      if (!confirmar) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () => document.removeEventListener("click", handleDocumentClick, true);
  }, [temAlteracoes, salvando, pathname]);

  const alunosFiltrados = useMemo(() => {
    const lista = data?.alunos || [];
    const termo = buscaAluno.trim().toLowerCase();
    if (!termo) return lista;
    return lista.filter(
      (a) =>
        a.nome_completo.toLowerCase().includes(termo) ||
        String(a.numero_chamada).includes(termo)
    );
  }, [data?.alunos, buscaAluno]);

  const resumoContagens = useMemo(() => {
    const lista = data?.alunos || [];
    let comApontamento = 0;
    let dificuldade = 0;
    let atitude = 0;
    let frequencia = 0;
    let media = 0;

    lista.forEach((a) => {
      const m = marcacoes[a.id] || EMPTY_MARCACAO;
      if (m.dificuldade_aprendizagem) dificuldade++;
      if (m.problema_atitude) atitude++;
      if (m.irregularidade_frequencia) frequencia++;
      if (m.media_abaixo_7) media++;
      if (
        m.dificuldade_aprendizagem ||
        m.problema_atitude ||
        m.irregularidade_frequencia ||
        m.media_abaixo_7
      ) {
        comApontamento++;
      }
    });

    return { comApontamento, dificuldade, atitude, frequencia, media };
  }, [data?.alunos, marcacoes]);

  const handleToggle = (alunoId: string, campo: CriterioKey) => {
    if (bloqueado || salvando) return;
    setMarcacoes((prev) => ({
      ...prev,
      [alunoId]: {
        ...(prev[alunoId] || EMPTY_MARCACAO),
        [campo]: !prev[alunoId]?.[campo],
      },
    }));
  };

  const handleMarcarTodosColuna = (campo: CriterioKey) => {
    if (!data || bloqueado || salvando || alunosFiltrados.length === 0) return;
    const todosMarcados = alunosFiltrados.every((a) => marcacoes[a.id]?.[campo]);
    const novoValor = !todosMarcados;

    setMarcacoes((prev) => {
      const copy = { ...prev };
      alunosFiltrados.forEach((a) => {
        copy[a.id] = {
          ...(copy[a.id] || EMPTY_MARCACAO),
          [campo]: novoValor,
        };
      });
      return copy;
    });
  };

  const handleVoltar = () => {
    if (temAlteracoes) {
      const confirmar = window.confirm(
        "Existem alterações não guardadas nesta Ata.\n\nSe sair agora, as marcações não guardadas serão perdidas. Deseja voltar mesmo assim?"
      );
      if (!confirmar) return;
    }
    router.push("/professor");
  };

  const handleSalvar = async () => {
    const user = getStoredUser();
    if (!user || !data || bloqueado || salvando) return;

    setSalvando(true);
    setMsg(null);

    const registrosParaSalvar: Partial<RegistroAta>[] = data.alunos.map((a) => {
      const m = marcacoes[a.id] || EMPTY_MARCACAO;

      return {
        aluno_id: a.id,
        conselho_id: conselhoId,
        disciplina_id: disciplinaId,
        usuario_id: user.id,
        dificuldade_aprendizagem: m.dificuldade_aprendizagem ? 1 : 0,
        problema_atitude: m.problema_atitude ? 1 : 0,
        irregularidade_frequencia: m.irregularidade_frequencia ? 1 : 0,
        media_abaixo_7: m.media_abaixo_7 ? 1 : 0,
      };
    });

    const res = await fetchApi("SAVE_ATA_ENTRIES", {
      conselhoId,
      disciplinaId,
      usuarioId: user.id,
      registros: registrosParaSalvar,
    });

    if (res.success) {
      const agora = new Date().toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      const snapshot: MarcacoesMap = {};
      Object.keys(marcacoes).forEach((k) => {
        snapshot[k] = { ...marcacoes[k] };
      });
      setMarcacoesSalvas(snapshot);
      setUltimoSalvamento(agora);
      setMsg({
        tipo: "ok",
        texto: `Apontamentos guardados com sucesso às ${agora}!`,
      });
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao guardar registros." });
    }
    setSalvando(false);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div
          className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin"
          style={{ borderColor: config.corPrimaria, borderTopColor: "transparent" }}
        />
        <p className="text-xs text-slate-500 font-medium">Carregando alunos e registros...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-md mx-auto p-6 bg-white rounded-xl shadow-sm border border-slate-200 text-center">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
        <h2 className="text-base font-bold text-slate-800">Turma não encontrada</h2>
        <p className="text-xs text-slate-500 mt-1 mb-4">
          {msg?.texto || "Verifique se este conselho ainda existe ou se possui permissão para esta turma."}
        </p>
        <button
          type="button"
          onClick={() => router.push("/professor")}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
        >
          Voltar para Minhas Turmas
        </button>
      </div>
    );
  }

  const { conselho, turma, disciplina, alunos } = data;

  return (
    <div className="space-y-3.5 md:space-y-5 pb-24 md:pb-0">
      {/* Banner Identitário Compacto + Barra de Ações (Fixa no Topo apenas em Telas Médias/Grandes) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm md:sticky md:top-16 z-30 overflow-hidden">
        <div
          className="h-1.5 w-full"
          style={{ background: `linear-gradient(90deg, ${config.corPrimariaEscura}, ${config.corPrimaria})` }}
        />
        <div className="p-3 md:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 md:gap-4">
          <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
            <button
              type="button"
              onClick={handleVoltar}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer flex-shrink-0"
              title="Voltar para Minhas Turmas"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {turma?.nome || "Turma"}
                </h1>
                <span className="px-2 md:px-2.5 py-0.5 rounded-full bg-rose-50 text-[#BE123C] border border-rose-200 text-[10px] font-bold uppercase">
                  {disciplina?.sigla || "-"} - {disciplina?.nome || "Disciplina"}
                </span>
                {conselhoEncerrado && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-300 text-[10px] font-bold uppercase">
                    <Lock className="w-3 h-3" />
                    {statusConselho}
                  </span>
                )}
              </div>
              <p className="text-[11px] md:text-xs text-slate-500 mt-0.5 truncate">
                {conselho?.titulo || "Conselho"} • {alunos.length} estudantes
              </p>
            </div>
          </div>

          <div className="hidden md:flex flex-wrap items-center justify-between lg:justify-end gap-3">
            {/* Indicador de Estado de Alterações / Último Salvamento (Desktop) */}
            {!bloqueado && (
              <div className="flex items-center gap-2 text-xs">
                {temAlteracoes ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    Alterações não guardadas
                  </span>
                ) : ultimoSalvamento ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Guardado às {ultimoSalvamento}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-medium">
                    <Clock className="w-3.5 h-3.5" />
                    Sem alterações pendentes
                  </span>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleSalvar}
              disabled={salvando || bloqueado}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-white rounded-lg shadow-sm hover:opacity-95 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none"
              style={{ backgroundColor: config.corPrimaria }}
            >
              {salvando ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>A guardar...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Salvar Registros</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Alerta de Bloqueio (Conselho Encerrado ou Sem Permissão) */}
      {bloqueado && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-3 shadow-sm">
          <Lock className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-sm">
              {!temPermissao
                ? "Sem Permissão Ativa para Edição"
                : `Conselho ${statusConselho === "ARQUIVADO" ? "Arquivado" : "Encerrado"} (Somente Leitura)`}
            </p>
            <p className="text-amber-900 leading-relaxed">
              {!temPermissao
                ? "Você não possui permissão ativa para alterar apontamentos nesta turma/disciplina. Caso precise de acesso, contacte a Coordenação Pedagógica."
                : "Este Conselho de Classe não está aberto para novos lançamentos. Os dados abaixo estão bloqueados para edição."}
            </p>
          </div>
        </div>
      )}

      {/* Alerta de Feedback (Sucesso / Erro) */}
      {msg && (
        <div
          role="status"
          className={`p-4 rounded-xl text-xs flex items-center gap-3 ${
            msg.tipo === "ok"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {msg.tipo === "ok" ? (
            <Check className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          )}
          <span className="font-medium">{msg.texto}</span>
        </div>
      )}

      {/* Instruções + Barra de Pesquisa + Resumo Rápido (Compacto no Mobile) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 md:p-4 space-y-2.5 md:space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-3">
          <p className="hidden md:block text-xs text-slate-600 leading-relaxed">
            Assinale os alunos em cada um dos 4 critérios na disciplina{" "}
            <strong className="text-slate-900">{disciplina?.sigla || "-"}</strong>.
            {!bloqueado && " Clique em \"Salvar Registros\" ao concluir."}
          </p>

          {/* Barra de Pesquisa Rápida */}
          <div className="relative w-full md:w-72 flex-shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={buscaAluno}
              onChange={(e) => setBuscaAluno(e.target.value)}
              placeholder="Pesquisar aluno por nome ou nº..."
              className="w-full pl-9 pr-8 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#BE123C] focus:ring-2 focus:ring-rose-100 outline-none transition bg-slate-50 focus:bg-white"
            />
            {buscaAluno && (
              <button
                type="button"
                onClick={() => setBuscaAluno("")}
                title="Limpar pesquisa"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Resumo Rápido por Critério */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 md:gap-2 pt-2 md:pt-3 border-t border-slate-100 text-[10px] md:text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 md:px-2.5 md:py-1 rounded-md md:rounded-lg bg-slate-100 text-slate-800 font-semibold border border-slate-200">
              <Users className="w-3 h-3 md:w-3.5 md:h-3.5 text-slate-600" />
              Apontados: <strong>{resumoContagens.comApontamento}</strong>/{alunos.length}
            </span>
            <span className="px-2 py-0.5 md:px-2.5 md:py-1 rounded-md md:rounded-lg bg-sky-50 text-sky-900 border border-sky-200 font-medium">
              Aprend.: <strong>{resumoContagens.dificuldade}</strong>
            </span>
            <span className="px-2 py-0.5 md:px-2.5 md:py-1 rounded-md md:rounded-lg bg-amber-50 text-amber-900 border border-amber-200 font-medium">
              Atitude: <strong>{resumoContagens.atitude}</strong>
            </span>
            <span className="px-2 py-0.5 md:px-2.5 md:py-1 rounded-md md:rounded-lg bg-purple-50 text-purple-900 border border-purple-200 font-medium">
              Freq.: <strong>{resumoContagens.frequencia}</strong>
            </span>
            <span className="px-2 py-0.5 md:px-2.5 md:py-1 rounded-md md:rounded-lg bg-red-50 text-red-900 border border-red-200 font-medium">
              Média &lt;7: <strong>{resumoContagens.media}</strong>
            </span>
          </div>

          <span className="hidden sm:inline text-slate-500 font-medium">
            Exibindo <strong>{alunosFiltrados.length}</strong> de {alunos.length} alunos
          </span>
        </div>

        {/* Painel Recolhível de Ações em Massa (Exclusivo Mobile para evitar toques acidentais) */}
        {!bloqueado && alunosFiltrados.length > 0 && (
          <div className="md:hidden pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAcoesMassaAbertas((prev) => !prev)}
              aria-expanded={acoesMassaAbertas}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#BE123C]" />
                Ações em massa (Marcar/Desmarcar todos)
              </span>
              {acoesMassaAbertas ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>

            {acoesMassaAbertas && (
              <div className="grid grid-cols-2 gap-2 mt-2">
                {CRITERIOS_OPCOES.map((crit) => (
                  <button
                    key={crit.key}
                    type="button"
                    disabled={bloqueado || salvando || alunosFiltrados.length === 0}
                    onClick={() => handleMarcarTodosColuna(crit.key)}
                    className={`px-2.5 py-2 rounded-lg border text-[11px] font-bold text-center transition cursor-pointer disabled:opacity-40 ${crit.bulkClasses}`}
                  >
                    {crit.tituloCurto}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* VISUALIZAÇÃO EM CARTÕES PARA CELULARES (md:hidden) */}
      <div className="md:hidden space-y-2.5">
        {alunos.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500">
            Nenhum aluno encontrado nesta turma.
          </div>
        ) : alunosFiltrados.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500">
            Nenhum aluno corresponde à pesquisa &quot;{buscaAluno}&quot;.
          </div>
        ) : (
          alunosFiltrados.map((aluno) => {
            const m = marcacoes[aluno.id] || EMPTY_MARCACAO;
            const qtdMarcados = [
              m.dificuldade_aprendizagem,
              m.problema_atitude,
              m.irregularidade_frequencia,
              m.media_abaixo_7,
            ].filter(Boolean).length;

            return (
              <div
                key={aluno.id}
                className={`rounded-xl border shadow-sm p-3 transition-colors ${
                  qtdMarcados > 0
                    ? "bg-rose-50/40 border-rose-200"
                    : "bg-white border-slate-200"
                }`}
              >
                {/* Cabeçalho do Cartão: Número de Chamada e Nome Completo (Tocável para ver foto) */}
                <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={() => setAlunoFotoModal(aluno)}
                    className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BE123C] rounded-lg pr-1"
                    title="Toque para visualizar a foto do aluno"
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#4C0519]/10 text-[#4C0519] font-extrabold text-xs flex items-center justify-center flex-shrink-0">
                      {aluno.numero_chamada}
                    </span>
                    <span className="text-xs font-bold text-slate-900 group-hover:text-[#BE123C] group-active:text-[#BE123C] underline-offset-2 group-hover:underline leading-snug break-words flex items-center gap-1.5">
                      <span>{aluno.nome_completo}</span>
                      <Camera
                        className={`w-3.5 h-3.5 flex-shrink-0 ${
                          aluno.foto_url ? "text-[#BE123C]" : "text-slate-400"
                        }`}
                      />
                    </span>
                  </button>

                  {qtdMarcados > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-[#BE123C] text-[10px] font-bold flex-shrink-0">
                      {qtdMarcados} {qtdMarcados === 1 ? "item" : "itens"}
                    </span>
                  )}
                </div>

                {/* Grade 2x2 de Critérios */}
                <div className="grid grid-cols-2 gap-2 mt-2.5">
                  {CRITERIOS_OPCOES.map((crit) => {
                    const ativo = m[crit.key];
                    return (
                      <button
                        key={crit.key}
                        type="button"
                        onClick={() => handleToggle(aluno.id, crit.key)}
                        disabled={bloqueado || salvando}
                        aria-pressed={ativo}
                        className={`min-h-[46px] px-2.5 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition select-none active:scale-[0.98] ${
                          ativo ? crit.activeClasses : crit.inactiveClasses
                        } ${bloqueado ? "opacity-70 cursor-not-allowed" : "cursor-pointer"}`}
                      >
                        <span className="text-[11px] font-bold leading-tight">
                          {crit.tituloCurto}
                        </span>
                        <span
                          className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 ${
                            ativo
                              ? "bg-white/25 text-white"
                              : `border-2 ${crit.checkBoxBorder}`
                          }`}
                        >
                          {ativo && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* TABELA MATRICIAL PARA TELAS MÉDIAS E GRANDES (hidden md:block) */}
      <div className="hidden md:block bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="max-h-[65vh] overflow-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase text-[10px] shadow-[inset_0_-1px_0_0_#cbd5e1]">
              <tr>
                <th className="px-3 py-3 text-center w-14 border-r border-slate-200 bg-slate-100">Nº</th>
                <th className="px-4 py-3 min-w-[210px] border-r border-slate-200 bg-slate-100">
                  Nome do Aluno
                </th>

                {/* Critério 1 */}
                <th className="px-3 py-2.5 text-center w-44 border-r border-slate-200 bg-sky-50">
                  <div className="leading-tight text-sky-950 font-bold">
                    1. Dificuldades de Aprendizagem
                  </div>
                  <button
                    type="button"
                    disabled={bloqueado || salvando || alunosFiltrados.length === 0}
                    onClick={() => handleMarcarTodosColuna("dificuldade_aprendizagem")}
                    className="mt-2 px-2 py-0.5 rounded bg-white/90 hover:bg-white border border-sky-300 text-[10px] text-sky-800 font-semibold block mx-auto transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Marcar/Desmarcar todos
                  </button>
                </th>

                {/* Critério 2 */}
                <th className="px-3 py-2.5 text-center w-44 border-r border-slate-200 bg-amber-50">
                  <div className="leading-tight text-amber-950 font-bold">
                    2. Problemas de Atitude
                  </div>
                  <button
                    type="button"
                    disabled={bloqueado || salvando || alunosFiltrados.length === 0}
                    onClick={() => handleMarcarTodosColuna("problema_atitude")}
                    className="mt-2 px-2 py-0.5 rounded bg-white/90 hover:bg-white border border-amber-300 text-[10px] text-amber-800 font-semibold block mx-auto transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Marcar/Desmarcar todos
                  </button>
                </th>

                {/* Critério 3 */}
                <th className="px-3 py-2.5 text-center w-44 border-r border-slate-200 bg-purple-50">
                  <div className="leading-tight text-purple-950 font-bold">
                    3. Irregularidade na Frequência
                  </div>
                  <button
                    type="button"
                    disabled={bloqueado || salvando || alunosFiltrados.length === 0}
                    onClick={() => handleMarcarTodosColuna("irregularidade_frequencia")}
                    className="mt-2 px-2 py-0.5 rounded bg-white/90 hover:bg-white border border-purple-300 text-[10px] text-purple-800 font-semibold block mx-auto transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Marcar/Desmarcar todos
                  </button>
                </th>

                {/* Critério 4 */}
                <th className="px-3 py-2.5 text-center w-44 bg-red-50">
                  <div className="leading-tight text-red-950 font-bold">
                    4. Média Abaixo de 7,0
                  </div>
                  <button
                    type="button"
                    disabled={bloqueado || salvando || alunosFiltrados.length === 0}
                    onClick={() => handleMarcarTodosColuna("media_abaixo_7")}
                    className="mt-2 px-2 py-0.5 rounded bg-white/90 hover:bg-white border border-red-300 text-[10px] text-red-800 font-semibold block mx-auto transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Marcar/Desmarcar todos
                  </button>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {alunos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Nenhum aluno encontrado nesta turma.
                  </td>
                </tr>
              ) : alunosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Nenhum aluno corresponde à pesquisa &quot;{buscaAluno}&quot;.
                  </td>
                </tr>
              ) : (
                alunosFiltrados.map((aluno, index) => {
                  const m = marcacoes[aluno.id] || EMPTY_MARCACAO;
                  const temAlgumaMarcacao =
                    m.dificuldade_aprendizagem ||
                    m.problema_atitude ||
                    m.irregularidade_frequencia ||
                    m.media_abaixo_7;
                  const isEven = index % 2 === 0;

                  return (
                    <tr
                      key={aluno.id}
                      className={`transition-colors ${
                        temAlgumaMarcacao
                          ? "bg-rose-50/30 hover:bg-rose-50/70"
                          : isEven
                          ? "bg-white hover:bg-slate-100/80"
                          : "bg-slate-50/60 hover:bg-slate-100/90"
                      }`}
                    >
                      <td className="px-3 py-2.5 text-center font-bold text-slate-600 border-r border-slate-200">
                        {aluno.numero_chamada}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900 border-r border-slate-200 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setAlunoFotoModal(aluno)}
                          className="inline-flex items-center gap-1.5 text-left font-medium text-slate-900 hover:text-[#BE123C] hover:underline underline-offset-2 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BE123C] rounded"
                          title="Clique para visualizar a foto do aluno"
                        >
                          <span>{aluno.nome_completo}</span>
                          <Camera
                            className={`w-3.5 h-3.5 flex-shrink-0 ${
                              aluno.foto_url ? "text-[#BE123C]" : "text-slate-300 group-hover:text-slate-500"
                            }`}
                          />
                        </button>
                      </td>

                      {/* Checkbox 1: Dificuldades */}
                      <td
                        onClick={() => handleToggle(aluno.id, "dificuldade_aprendizagem")}
                        className={`px-3 py-2.5 text-center border-r border-slate-200 select-none ${
                          bloqueado ? "cursor-not-allowed opacity-70" : "cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center justify-center">
                          {m.dificuldade_aprendizagem ? (
                            <div className="w-5 h-5 rounded bg-sky-600 flex items-center justify-center text-white shadow-sm">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded border-2 border-slate-300 hover:border-sky-400 bg-white" />
                          )}
                        </div>
                      </td>

                      {/* Checkbox 2: Atitude */}
                      <td
                        onClick={() => handleToggle(aluno.id, "problema_atitude")}
                        className={`px-3 py-2.5 text-center border-r border-slate-200 select-none ${
                          bloqueado ? "cursor-not-allowed opacity-70" : "cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center justify-center">
                          {m.problema_atitude ? (
                            <div className="w-5 h-5 rounded bg-amber-600 flex items-center justify-center text-white shadow-sm">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded border-2 border-slate-300 hover:border-amber-400 bg-white" />
                          )}
                        </div>
                      </td>

                      {/* Checkbox 3: Frequência */}
                      <td
                        onClick={() => handleToggle(aluno.id, "irregularidade_frequencia")}
                        className={`px-3 py-2.5 text-center border-r border-slate-200 select-none ${
                          bloqueado ? "cursor-not-allowed opacity-70" : "cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center justify-center">
                          {m.irregularidade_frequencia ? (
                            <div className="w-5 h-5 rounded bg-purple-600 flex items-center justify-center text-white shadow-sm">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded border-2 border-slate-300 hover:border-purple-400 bg-white" />
                          )}
                        </div>
                      </td>

                      {/* Checkbox 4: Média Abaixo de 7,0 */}
                      <td
                        onClick={() => handleToggle(aluno.id, "media_abaixo_7")}
                        className={`px-3 py-2.5 text-center select-none ${
                          bloqueado ? "cursor-not-allowed opacity-70" : "cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center justify-center">
                          {m.media_abaixo_7 ? (
                            <div className="w-5 h-5 rounded bg-red-600 flex items-center justify-center text-white shadow-sm">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded border-2 border-slate-300 hover:border-red-400 bg-white" />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Rodapé Fixo / Base com Estado e Botão Salvar Registros */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-600 flex items-center gap-2">
            {bloqueado ? (
              <span className="inline-flex items-center gap-1.5 text-amber-800 font-medium">
                <Lock className="w-3.5 h-3.5" />
                Edição desativada (somente consulta).
              </span>
            ) : temAlteracoes ? (
              <span className="inline-flex items-center gap-1.5 text-amber-700 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                Você tem alterações pendentes por guardar.
              </span>
            ) : ultimoSalvamento ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Último salvamento às {ultimoSalvamento}.
              </span>
            ) : (
              <span>Lembre-se de guardar os apontamentos antes de sair da página.</span>
            )}
          </div>

          <button
            type="button"
            onClick={handleSalvar}
            disabled={salvando || bloqueado}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold text-white rounded-lg shadow-sm hover:opacity-95 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none"
            style={{ backgroundColor: config.corPrimaria }}
          >
            {salvando ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>A guardar...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Salvar Registros</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* BARRA FIXA DISCRETA NO RODAPÉ DO MOBILE PARA ACESSO COM O POLEGAR */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,23,42,0.08)] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2.5 max-w-lg mx-auto">
          <div className="min-w-0 text-[11px]">
            {bloqueado ? (
              <span className="inline-flex items-center gap-1.5 text-amber-800 font-semibold truncate">
                <Lock className="w-3.5 h-3.5 flex-shrink-0" />
                Somente leitura
              </span>
            ) : temAlteracoes ? (
              <span className="inline-flex items-center gap-1.5 text-amber-800 font-bold truncate">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse flex-shrink-0" />
                Alterações pendentes
              </span>
            ) : ultimoSalvamento ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold truncate">
                <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                Salvo às {ultimoSalvamento}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium truncate">
                <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                Sem pendências
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleSalvar}
            disabled={salvando || bloqueado}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white rounded-xl shadow-sm active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none flex-shrink-0"
            style={{ backgroundColor: config.corPrimaria }}
          >
            {salvando ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Salvando...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Salvar Registros</span>
              </>
            )}
          </button>
        </div>
      </div>
      {/* Modal de Visualização da Foto do Aluno */}
      <StudentPhotoModal
        aluno={alunoFotoModal}
        turmaNome={turma?.nome}
        corPrimaria={config.corPrimaria}
        corPrimariaEscura={config.corPrimariaEscura}
        onClose={() => setAlunoFotoModal(null)}
      />
    </div>
  );
}
