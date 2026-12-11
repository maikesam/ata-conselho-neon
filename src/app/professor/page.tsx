"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchApi, formatarData } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import { useSettings } from "@/lib/settings";
import { detectarAnoLetivo, matchesAnoLetivo } from "@/lib/ano-letivo";
import AnoLetivoFilter from "@/components/AnoLetivoFilter";
import { Conselho, Disciplina, Permissao, Turma, Usuario } from "@/types";
import {
  BookOpen,
  Calendar,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Lock,
  Eye,
  Clock,
  Layers,
  Users,
} from "lucide-react";

interface Atribuicao {
  conselho: Conselho;
  turma: Turma;
  disciplina: Disciplina;
}

export default function ProfessorDashboardPage() {
  const [user, setUser] = useState<Usuario | null>(null);
  const [atribuicoes, setAtribuicoes] = useState<Atribuicao[]>([]);
  const [anoFiltro, setAnoFiltro] = useState<string>("ALL");
  const [anosDisponiveis, setAnosDisponiveis] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const config = useSettings();

  useEffect(() => {
    const anoAtual = new Date().getFullYear();
    setAnosDisponiveis((prev) => (prev.length > 0 ? prev : [anoAtual]));
    const u = getStoredUser();
    setUser(u);
    if (u) {
      carregar(u.id);
    } else {
      setLoading(false);
    }
  }, []);

  const carregar = async (userId: string) => {
    setLoading(true);
    setErro(null);
    const res = await fetchApi<{
      conselhos: Conselho[];
      turmas: Turma[];
      disciplinas: Disciplina[];
      permissoes: Permissao[];
    }>("GET_INITIAL_DATA", { usuarioId: userId });

    if (res.success && res.data) {
      const { conselhos, turmas, disciplinas, permissoes } = res.data;

      // Filtra apenas as permissões liberadas para este professor
      const minhasPerms = (permissoes || []).filter(
        (p) =>
          String(p.usuario_id) === String(userId) &&
          (p.liberado === true || String(p.liberado).toUpperCase() === "TRUE")
      );

      const lista: Atribuicao[] = [];
      minhasPerms.forEach((p) => {
        const c = (conselhos || []).find((item) => String(item.id) === String(p.conselho_id));
        const d = (disciplinas || []).find((item) => String(item.id) === String(p.disciplina_id));
        if (c && d) {
          const t = (turmas || []).find((item) => String(item.id) === String(c.turma_id));
          if (t) {
            lista.push({ conselho: c, turma: t, disciplina: d });
          }
        }
      });

      setAtribuicoes(lista);
      const { anosDisponiveis: anos, anoPadrao } = detectarAnoLetivo({
        turmas: lista.map((i) => i.turma),
        conselhos: lista.map((i) => i.conselho),
      });
      setAnosDisponiveis(anos);
      setAnoFiltro(String(anoPadrao));
    } else {
      setErro(res.message || "Não foi possível carregar suas atribuições liberadas.");
    }
    setLoading(false);
  };

  const atribuicoesFiltradas = useMemo(() => {
    return atribuicoes.filter((item) =>
      matchesAnoLetivo(item.conselho.ano || item.turma.ano_letivo, anoFiltro)
    );
  }, [atribuicoes, anoFiltro]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div
          className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin"
          style={{ borderColor: config.corPrimaria, borderTopColor: "transparent" }}
        />
        <p className="text-xs text-slate-500 font-medium">Carregando suas atribuições...</p>
      </div>
    );
  }

  const totalTurmasUnicas = new Set(atribuicoesFiltradas.map((item) => item.turma.id)).size;
  const totalConselhosAbertos = atribuicoesFiltradas.filter(
    (item) => !item.conselho.status || String(item.conselho.status).toUpperCase() === "ABERTO"
  ).length;

  return (
    <div className="space-y-6">
      {/* Banner do Docente */}
      <div
        className="rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all duration-300"
        style={{ background: `linear-gradient(135deg, ${config.corPrimariaEscura}, ${config.corPrimaria})` }}
      >
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-white/80 block mb-1">
            Portal do Professor
          </span>
          <h1 className="text-2xl font-bold tracking-tight">Olá, {user?.nome}</h1>
          <p className="text-white/85 text-xs sm:text-sm mt-1">
            Selecione uma atribuição liberada abaixo para lançar ou consultar os apontamentos dos alunos.
          </p>
        </div>

        {/* Cartão de Resumo diferenciando Atribuições Liberadas e Turmas */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex-1 sm:flex-initial bg-white/15 backdrop-blur-sm px-4 py-2.5 rounded-xl border border-white/25 text-left sm:text-right min-w-[140px]">
            <span className="text-[11px] text-white/85 flex items-center sm:justify-end gap-1 font-medium">
              <Layers className="w-3.5 h-3.5" />
              Atribuições Liberadas
            </span>
            <span className="text-xl font-bold text-white block mt-0.5">{atribuicoesFiltradas.length}</span>
          </div>

          <div className="flex-1 sm:flex-initial bg-white/15 backdrop-blur-sm px-4 py-2.5 rounded-xl border border-white/25 text-left sm:text-right min-w-[120px]">
            <span className="text-[11px] text-white/85 flex items-center sm:justify-end gap-1 font-medium">
              <Users className="w-3.5 h-3.5" />
              Turmas Distintas
            </span>
            <span className="text-xl font-bold text-white block mt-0.5">{totalTurmasUnicas}</span>
          </div>
        </div>
      </div>

      {erro && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {/* Lista de Atribuições Liberadas */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" style={{ color: config.corPrimaria }} />
              Minhas Atribuições Liberadas para Preenchimento
            </h2>
            {atribuicoesFiltradas.length > 0 && (
              <span className="text-xs text-slate-500 font-medium block mt-0.5">
                {totalConselhosAbertos} {totalConselhosAbertos === 1 ? "aberta para edição" : "abertas para edição"} de{" "}
                {atribuicoesFiltradas.length} {atribuicoesFiltradas.length === 1 ? "atribuição" : "atribuições"}
              </span>
            )}
          </div>

          <AnoLetivoFilter
            value={anoFiltro}
            anos={anosDisponiveis}
            onChange={setAnoFiltro}
          />
        </div>

        {atribuicoesFiltradas.length === 0 ? (
          <div className="bg-white rounded-xl p-8 border border-slate-200 text-center shadow-sm">
            <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">
              {atribuicoes.length > 0
                ? `Nenhuma atribuição liberada em ${anoFiltro}`
                : "Nenhuma liberação ativa"}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {atribuicoes.length > 0
                ? "Selecione outro ano letivo ou \"Todos os anos\" no filtro acima para consultar conselhos anteriores."
                : "No momento você não possui turmas ou disciplinas liberadas pela Coordenação Pedagógica para preenchimento da Ata."}
            </p>
            {atribuicoes.length > 0 && anoFiltro !== "ALL" && (
              <button
                type="button"
                onClick={() => setAnoFiltro("ALL")}
                className="mt-4 px-4 py-2 text-xs font-bold text-white rounded-lg cursor-pointer"
                style={{ backgroundColor: config.corPrimaria }}
              >
                Ver Todos os Anos
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {atribuicoesFiltradas.map((item, idx) => {
              const statusUpper = String(item.conselho.status || "ABERTO").toUpperCase();
              const conselhoAberto = statusUpper === "ABERTO";

              return (
                <div
                  key={`${item.conselho.id}_${item.disciplina.id}_${idx}`}
                  className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col justify-between"
                >
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-[#BE123C] border border-rose-200">
                        {item.conselho.trimestre} / {item.conselho.ano}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          conselhoAberto
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-600 border border-slate-300"
                        }`}
                      >
                        {conselhoAberto ? (
                          <>
                            <Clock className="w-3 h-3" />
                            Aberto
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" />
                            {statusUpper === "ARQUIVADO" ? "Arquivado" : "Encerrado"}
                          </>
                        )}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 mb-1.5">{item.turma.nome}</h3>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-700 mb-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <BookOpen className="w-4 h-4 flex-shrink-0" style={{ color: config.corPrimaria }} />
                        <span className="font-semibold text-slate-800 truncate">{item.disciplina.nome}</span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 uppercase flex-shrink-0">
                        {item.disciplina.sigla}
                      </span>
                    </div>

                    <div className="space-y-1 text-[11px] text-slate-500 border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="truncate">Conselho: {item.conselho.titulo}</span>
                      </div>
                      <p className="pl-5 text-slate-400">
                        Reunião: {formatarData(item.conselho.data_reuniao)}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 border-t border-slate-100">
                    {conselhoAberto ? (
                      <Link
                        href={`/professor/preencher/${item.conselho.id}/${item.disciplina.id}`}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white rounded-lg shadow-sm hover:opacity-95 transition"
                        style={{ backgroundColor: config.corPrimaria }}
                      >
                        <span>Lançar Apontamentos</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    ) : (
                      <Link
                        href={`/professor/preencher/${item.conselho.id}/${item.disciplina.id}`}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-200/80 hover:bg-slate-200 rounded-lg transition"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Visualizar (Somente Leitura)</span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
