"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { fetchApi } from "@/lib/api";
import { ConsolidatedAtaData, Conselho, Turma } from "@/types";
import { useSettings } from "@/lib/settings";
import { detectarAnoLetivo, matchesAnoLetivo } from "@/lib/ano-letivo";
import AnoLetivoFilter from "@/components/AnoLetivoFilter";
import ErrorBoundary from "@/components/ErrorBoundary";
import HeaderAtaOficial from "@/components/HeaderAtaOficial";
import TabelaMatricialAta from "@/components/TabelaMatricialAta";
import ResumoAutomaticoAta from "@/components/ResumoAutomaticoAta";
import ProfessoresListaAta from "@/components/ProfessoresListaAta";
import { Printer, ArrowLeft, RefreshCw, AlertCircle, FileCheck } from "lucide-react";

export default function AtaConsolidadaPage() {
  const params = useParams();
  const router = useRouter();
  const config = useSettings();
  const conselhoId = params?.conselhoId as string;

  const [ataData, setAtaData] = useState<ConsolidatedAtaData | null>(null);
  const [todosConselhos, setTodosConselhos] = useState<Conselho[]>([]);
  const [todasTurmas, setTodasTurmas] = useState<Turma[]>([]);
  const [anoFiltro, setAnoFiltro] = useState<string>("ALL");
  const [anosDisponiveis, setAnosDisponiveis] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const anoAtual = new Date().getFullYear();
    setAnosDisponiveis((prev) => (prev.length > 0 ? prev : [anoAtual]));
    carregarListaConselhos();
  }, []);

  useEffect(() => {
    if (conselhoId) {
      carregarAta();
    }
  }, [conselhoId]);

  const carregarListaConselhos = async () => {
    const res = await fetchApi<{ conselhos: Conselho[]; turmas: Turma[] }>("GET_INITIAL_DATA");
    if (res.success && res.data) {
      const listaConselhos = res.data.conselhos || [];
      const listaTurmas = res.data.turmas || [];
      setTodosConselhos(listaConselhos);
      setTodasTurmas(listaTurmas);
      const { anosDisponiveis: anos, anoPadrao } = detectarAnoLetivo({
        turmas: listaTurmas,
        conselhos: listaConselhos,
      });
      setAnosDisponiveis(anos);
      const atual = listaConselhos.find((c) => c.id === conselhoId);
      setAnoFiltro(atual?.ano ? String(atual.ano) : String(anoPadrao));
    }
  };

  const conselhosFiltrados = useMemo(() => {
    return todosConselhos.filter((c) => matchesAnoLetivo(c.ano, anoFiltro));
  }, [todosConselhos, anoFiltro]);

  const carregarAta = async () => {
    setLoading(true);
    setErro(null);
    try {
      const res = await fetchApi<ConsolidatedAtaData>("GET_CONSOLIDATED_ATA", { conselhoId });
      if (res.success && res.data) {
        setAtaData(res.data);
      } else {
        setErro(res.message || "Não foi possível carregar os dados desta Ata.");
      }
    } catch {
      setErro("Falha de conexão ao carregar a ata consolidada.");
    } finally {
      setLoading(false);
    }
  };

  const handleImprimir = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-10 h-10 border-4 border-sky-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Consolidando dados da Ata...</p>
      </div>
    );
  }

  if (erro || !ataData) {
    return (
      <div className="max-w-md mx-auto p-6 bg-white rounded-xl shadow-sm border border-slate-200 text-center">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
        <h2 className="text-base font-bold text-slate-800">Erro ao carregar Ata</h2>
        <p className="text-xs text-slate-500 mt-1 mb-4">{erro}</p>
        <button
          onClick={() => router.push("/admin/conselhos")}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
        >
          Voltar para Conselhos
        </button>
      </div>
    );
  }

  const { conselho, turma, alunos, disciplinas, registros, professoresPreencheram } = ataData;

  return (
    <div className="space-y-6">
      {/* Barra Superior de Ações (Oculta na Impressão) */}
      <ErrorBoundary sectionName="Barra de Filtros da Ata" resetKeys={[conselhoId]}>
        <div className="no-print bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/admin/conselhos")}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
              title="Voltar para a lista de conselhos"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-sky-600" />
                Ata Consolidada Oficial • {turma?.nome || "Turma não encontrada"}
              </h1>
              <p className="text-xs text-slate-500">
                {conselho.trimestre} / {conselho.ano} • {professoresPreencheram.length} professores com registros enviados
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={carregarAta}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Recarregar Dados
            </button>

            <button
              onClick={handleImprimir}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition cursor-pointer"
              style={{ backgroundColor: config.corPrimaria }}
            >
              <Printer className="w-4 h-4" />
              Imprimir / Salvar em PDF
            </button>
          </div>
        </div>

        {/* Navegação rápida entre Atas filtradas por Ano Letivo */}
        {todosConselhos.length > 0 && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <AnoLetivoFilter
              value={anoFiltro}
              anos={anosDisponiveis}
              onChange={(novoAno) => {
                setAnoFiltro(novoAno);
                const lista = todosConselhos.filter((c) => matchesAnoLetivo(c.ano, novoAno));
                if (lista.length > 0 && !lista.some((c) => c.id === conselhoId)) {
                  router.push(`/admin/ata/${lista[0].id}`);
                }
              }}
              compact
            />

            <div className="flex-1 min-w-[220px]">
              <select
                value={conselhosFiltrados.some((c) => c.id === conselhoId) ? conselhoId : ""}
                onChange={(e) => {
                  if (e.target.value) router.push(`/admin/ata/${e.target.value}`);
                }}
                aria-label="Selecionar Ata do Ano Letivo"
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#BE123C] outline-none font-medium"
              >
                {!conselhosFiltrados.some((c) => c.id === conselhoId) && (
                  <option value="">
                    Ata atual fora do filtro ({conselho.titulo} - {conselho.ano})
                  </option>
                )}
                {conselhosFiltrados.map((c) => {
                  const t = todasTurmas.find((item) => item.id === c.turma_id);
                  return (
                    <option key={c.id} value={c.id}>
                      {c.titulo} • {t?.nome || "Turma"} ({c.status})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        )}
      </div>
      </ErrorBoundary>

      {/* DOCUMENTO OFICIAL FORMATADO PARA IMPRESSÃO / PDF */}
      <ErrorBoundary sectionName="Ata Consolidada Oficial" resetKeys={[conselhoId]} onReset={carregarAta}>
        <div className="bg-white border border-slate-300 shadow-lg p-6 sm:p-8 rounded-xl max-w-5xl mx-auto print:border-none print:shadow-none print:p-0 print:max-w-none">
        {/* Cabeçalho Oficial */}
        <HeaderAtaOficial conselho={conselho} turma={turma} />

        {/* Tabela 1: Dificuldades na Aprendizagem */}
        <TabelaMatricialAta
          titulo="1. Estudantes que enfrentam dificuldades na aprendizagem"
          disciplinas={disciplinas}
          alunos={alunos}
          registros={registros}
          criterioKey="dificuldade_aprendizagem"
        />

        {/* Tabela 2: Problemas de Atitude e Indisciplina */}
        <TabelaMatricialAta
          titulo="2. Estudantes que apresentam problemas de atitude e indisciplina"
          disciplinas={disciplinas}
          alunos={alunos}
          registros={registros}
          criterioKey="problema_atitude"
        />

        {/* Tabela 3: Irregularidade na Frequência */}
        <TabelaMatricialAta
          titulo="3. Estudantes com irregularidade na frequência"
          disciplinas={disciplinas}
          alunos={alunos}
          registros={registros}
          criterioKey="irregularidade_frequencia"
        />

        {/* Tabela 4: Média Abaixo de 7,0 */}
        <TabelaMatricialAta
          titulo="4. Estudantes com média abaixo de 7,0"
          disciplinas={disciplinas}
          alunos={alunos}
          registros={registros}
          criterioKey="media_abaixo_7"
        />

        {/* Resumo Automático Consolidado (Texto Corrido com siglas entre parênteses) */}
        <ResumoAutomaticoAta
          alunos={alunos}
          disciplinas={disciplinas}
          registros={registros}
        />

        {/* Relação dos Professores que Preencheram e Linhas de Assinatura */}
        <ProfessoresListaAta professores={professoresPreencheram} />
      </div>
      </ErrorBoundary>
    </div>
  );
}
