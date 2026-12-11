"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchApi, formatarData } from "@/lib/api";
import { useSettings } from "@/lib/settings";
import { detectarAnoLetivo, matchesAnoLetivo } from "@/lib/ano-letivo";
import AnoLetivoFilter from "@/components/AnoLetivoFilter";
import { InitialDataResponse, Conselho } from "@/types";
import { 
  BookOpen, 
  Users, 
  UserCheck, 
  Calendar, 
  FileText, 
  ArrowRight, 
  Printer, 
  PlusCircle, 
  CheckCircle2, 
  Clock,
  Settings
} from "lucide-react";

export default function AdminDashboardPage() {
  const [data, setData] = useState<InitialDataResponse | null>(null);
  const [anoFiltro, setAnoFiltro] = useState<string>("ALL");
  const [anosDisponiveis, setAnosDisponiveis] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const config = useSettings();

  useEffect(() => {
    const anoAtual = new Date().getFullYear();
    setAnosDisponiveis((prev) => (prev.length > 0 ? prev : [anoAtual]));
    carregarDados();
  }, []);

  const carregarDados = async () => {
    setLoading(true);
    const res = await fetchApi<InitialDataResponse>("GET_INITIAL_DATA");
    if (res.success && res.data) {
      setData(res.data);
      const { anosDisponiveis: anos, anoPadrao } = detectarAnoLetivo({
        turmas: res.data.turmas || [],
        conselhos: res.data.conselhos || [],
      });
      setAnosDisponiveis(anos);
      setAnoFiltro(String(anoPadrao));
    }
    setLoading(false);
  };

  const conselhosFiltrados = useMemo(() => {
    return (data?.conselhos || []).filter((c) => matchesAnoLetivo(c.ano, anoFiltro));
  }, [data?.conselhos, anoFiltro]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="w-8 h-8 border-4 border-sky-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const conselhos = data?.conselhos || [];
  const turmas = data?.turmas || [];
  const disciplinas = data?.disciplinas || [];
  const professores = (data?.usuarios || []).filter((u) => u.perfil === "PROFESSOR");
  const alunos = data?.alunos || [];

  return (
    <div className="space-y-6">
      {/* Banner de Boas-Vindas */}
      <div 
        className="rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all duration-300"
        style={{ background: `linear-gradient(135deg, ${config.corPrimariaEscura}, ${config.corPrimaria})` }}
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Painel da Coordenação Pedagógica</h1>
          <p className="text-white/80 text-sm mt-1">
            Gestão escolar, cadastros, liberações e consolidação da Ata do Conselho de Classe.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/admin/configuracoes"
            className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white text-xs font-semibold px-4 py-2.5 rounded-lg border border-white/20 shadow-sm transition"
          >
            <Settings className="w-4 h-4" />
            Configurações
          </a>
          <a
            href="/admin/conselhos"
            className="inline-flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white text-xs font-semibold px-4 py-2.5 rounded-lg border border-white/30 shadow-sm transition"
          >
            <PlusCircle className="w-4 h-4" />
            Novo Conselho / Ata
          </a>
        </div>
      </div>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Disciplinas</span>
            <BookOpen className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-slate-800 mt-2">{disciplinas.length}</p>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Turmas</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-800 mt-2">{turmas.length}</p>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Alunos</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-800 mt-2">{alunos.length}</p>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Professores</span>
            <UserCheck className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-800 mt-2">{professores.length}</p>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Conselhos</span>
            <Calendar className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl font-bold text-slate-800 mt-2">{conselhos.length}</p>
        </div>
      </div>

      {/* Lista de Conselhos de Classe Ativos */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-800">Conselhos de Classe &amp; Emissão de Atas</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Acompanhe o andamento e visualize a Ata consolidada oficial de cada turma.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <AnoLetivoFilter
              value={anoFiltro}
              anos={anosDisponiveis}
              onChange={setAnoFiltro}
            />
            <a
              href="/admin/conselhos"
              className="text-xs text-sky-700 font-semibold hover:underline flex items-center gap-1"
            >
              Gerenciar Conselhos <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {conselhosFiltrados.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              {conselhos.length > 0
                ? `Nenhum conselho registrado no ano letivo ${anoFiltro}.`
                : "Nenhum conselho cadastrado até o momento."}
            </div>
          ) : (
            conselhosFiltrados.map((c) => {
              const turma = turmas.find((t) => t.id === c.turma_id);
              const dataFormatada = formatarData(c.data_reuniao);

              return (
                <div key={c.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-900 text-sm">{c.titulo}</h3>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                        {c.trimestre}
                      </span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        c.status === "CONCLUIDO" 
                          ? "bg-emerald-100 text-emerald-800" 
                          : "bg-amber-100 text-amber-800"
                      }`}>
                        {c.status === "CONCLUIDO" ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {c.status || "ABERTO"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Turma: <strong className="text-slate-700">{turma?.nome || "Não vinculada"}</strong> • Ano: {c.ano} • Data da Reunião: {dataFormatada}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <a
                      href={`/admin/liberacoes?conselhoId=${c.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                    >
                      Permissões
                    </a>
                    <a
                      href={`/admin/ata/${c.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition"
                      style={{ backgroundColor: config.corPrimaria }}
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Visualizar & Imprimir Ata
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
