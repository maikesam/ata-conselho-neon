"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fetchApi, formatarData } from "@/lib/api";
import { detectarAnoLetivo, matchesAnoLetivo } from "@/lib/ano-letivo";
import AnoLetivoFilter from "@/components/AnoLetivoFilter";
import ErrorBoundary from "@/components/ErrorBoundary";
import { Conselho, StatusConselho, Turma } from "@/types";
import { Calendar, Plus, Trash2, Edit2, Check, AlertCircle, Printer, CheckSquare, Clock } from "lucide-react";

export default function ConselhosPage() {
  const [conselhos, setConselhos] = useState<Conselho[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [anoFiltro, setAnoFiltro] = useState<string>("ALL");
  const [anosDisponiveis, setAnosDisponiveis] = useState<number[]>([]);
  const anoInicializadoRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [form, setForm] = useState<{
    id?: string;
    titulo: string;
    ano: number;
    trimestre: string;
    turma_id: string;
    data_reuniao: string;
    status: StatusConselho;
  }>({
    titulo: "",
    ano: 0,
    trimestre: "1º Trimestre",
    turma_id: "",
    data_reuniao: "",
    status: "ABERTO",
  });

  const [editando, setEditando] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  useEffect(() => {
    const hoje = new Date();
    const anoAtual = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");
    const dataLocal = `${anoAtual}-${mes}-${dia}`;

    setAnosDisponiveis((prev) => (prev.length > 0 ? prev : [anoAtual]));
    setForm((prev) => ({
      ...prev,
      ano: prev.ano || anoAtual,
      data_reuniao: prev.data_reuniao || dataLocal,
    }));
    carregar();
  }, []);

  const carregar = async () => {
    setLoading(true);
    const res = await fetchApi<{ conselhos: Conselho[]; turmas: Turma[] }>("GET_INITIAL_DATA");
    if (res.success && res.data) {
      const listaConselhos = res.data.conselhos || [];
      const listaTurmas = res.data.turmas || [];
      setConselhos(listaConselhos);
      setTurmas(listaTurmas);

      const { anosDisponiveis: anos, anoPadrao } = detectarAnoLetivo({
        turmas: listaTurmas,
        conselhos: listaConselhos,
      });
      setAnosDisponiveis(anos);

      let anoEfetivo = anoFiltro;
      if (!anoInicializadoRef.current) {
        anoInicializadoRef.current = true;
        anoEfetivo = String(anoPadrao);
        setAnoFiltro(anoEfetivo);
        setForm((prev) => ({ ...prev, ano: anoPadrao }));
      }

      if (!form.turma_id && listaTurmas.length > 0) {
        const turmasDoAno = listaTurmas.filter((t) => matchesAnoLetivo(t.ano_letivo, anoEfetivo));
        setForm((prev) => ({
          ...prev,
          turma_id: turmasDoAno[0]?.id || listaTurmas[0]?.id || "",
        }));
      }
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.turma_id) {
      setMsg({ tipo: "erro", texto: "Selecione uma turma." });
      return;
    }

    setSalvando(true);
    setMsg(null);

    const turmaNome = turmas.find((t) => t.id === form.turma_id)?.nome || "";
    const tituloFinal = form.titulo.trim() || `Conselho ${form.trimestre} - ${turmaNome}`;

    const payload = {
      id: form.id,
      titulo: tituloFinal,
      ano: Number(form.ano),
      trimestre: form.trimestre,
      turma_id: form.turma_id,
      data_reuniao: form.data_reuniao,
      status: form.status,
    };

    const res = await fetchApi("SAVE_CONSELHO", { data: payload });
    if (res.success) {
      setMsg({ tipo: "ok", texto: editando ? "Conselho atualizado!" : "Conselho criado com sucesso!" });
      setForm({
        titulo: "",
        ano: new Date().getFullYear(),
        trimestre: "1º Trimestre",
        turma_id: turmas[0]?.id || "",
        data_reuniao: new Date().toISOString().split("T")[0],
        status: "ABERTO",
      });
      setEditando(false);
      carregar();
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao salvar conselho." });
    }
    setSalvando(false);
  };

  const handleEditar = (c: Conselho) => {
    setForm({
      id: c.id,
      titulo: c.titulo,
      ano: c.ano,
      trimestre: c.trimestre,
      turma_id: c.turma_id,
      data_reuniao: c.data_reuniao,
      status: c.status,
    });
    setEditando(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExcluir = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este conselho?")) return;
    const res = await fetchApi("DELETE_CONSELHO", { id });
    if (res.success) {
      setMsg({ tipo: "ok", texto: "Conselho removido com sucesso!" });
      carregar();
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao excluir conselho." });
    }
  };

  const conselhosFiltrados = useMemo(() => {
    return conselhos.filter((c) => matchesAnoLetivo(c.ano, anoFiltro));
  }, [conselhos, anoFiltro]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Conselhos de Classe & Atas</h1>
        <p className="text-xs text-slate-500">
          Abra novas instâncias de conselho por turma e trimestre para que os professores possam preencher.
        </p>
      </div>

      {msg && (
        <div
          className={`p-3.5 rounded-lg text-xs flex items-center gap-2 ${
            msg.tipo === "ok" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {msg.tipo === "ok" ? <Check className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-red-600" />}
          <span>{msg.texto}</span>
        </div>
      )}

      {/* Formulário de Criação/Edição */}
      <ErrorBoundary sectionName="Formulário de Conselhos">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
          {editando ? <Edit2 className="w-4 h-4 text-amber-600" /> : <Plus className="w-4 h-4 text-sky-600" />}
          {editando ? "Editar Conselho de Classe" : "Configurar Novo Conselho de Classe"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Turma</label>
              <select
                value={form.turma_id}
                onChange={(e) => setForm({ ...form, turma_id: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none bg-white"
                required
              >
                <option value="">Selecione uma turma...</option>
                {turmas.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome} ({t.ano_letivo})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Trimestre / Etapa</label>
              <select
                value={form.trimestre}
                onChange={(e) => setForm({ ...form, trimestre: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none bg-white"
                required
              >
                <option value="1º Trimestre">1º Trimestre</option>
                <option value="2º Trimestre">2º Trimestre</option>
                <option value="3º Trimestre">3º Trimestre</option>
                <option value="Conselho Final">Conselho Final</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ano Letivo</label>
              <input
                type="number"
                value={form.ano || ""}
                onChange={(e) => setForm({ ...form, ano: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Data da Reunião</label>
              <input
                type="date"
                value={form.data_reuniao}
                onChange={(e) => setForm({ ...form, data_reuniao: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Título da Ata <span className="font-normal text-slate-400">(opcional - gerado automaticamente)</span>
              </label>
              <input
                type="text"
                value={form.titulo}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                placeholder="Ex: Conselho do 1º Trimestre - 1ª Série A"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none bg-white font-medium"
              >
                <option value="ABERTO">ABERTO (Preenchimento Liberado)</option>
                <option value="CONCLUIDO">CONCLUÍDO (Fechado para Edição)</option>
                <option value="FECHADO">FECHADO (Bloqueado para Edição)</option>
                <option value="ARQUIVADO">ARQUIVADO</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            {editando && (
              <button
                type="button"
                onClick={() => {
                  setEditando(false);
                  setForm({
                    titulo: "",
                    ano: new Date().getFullYear(),
                    trimestre: "1º Trimestre",
                    turma_id: turmas[0]?.id || "",
                    data_reuniao: new Date().toISOString().split("T")[0],
                    status: "ABERTO",
                  });
                }}
                className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              disabled={salvando}
              className="px-4 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg shadow-sm transition disabled:opacity-50"
            >
              {salvando ? "Salvando..." : editando ? "Atualizar Conselho" : "Criar Conselho"}
            </button>
          </div>
        </form>
      </div>
      </ErrorBoundary>

      {/* Tabela de Conselhos */}
      <ErrorBoundary sectionName="Conselhos & Atas" onReset={carregar}>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-slate-700 uppercase">
            Conselhos Cadastrados ({conselhosFiltrados.length})
          </span>
          <AnoLetivoFilter
            value={anoFiltro}
            anos={anosDisponiveis}
            onChange={setAnoFiltro}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
              <tr>
                <th className="px-4 py-2.5">Título / Turma</th>
                <th className="px-4 py-2.5 text-center">Trimestre / Ano</th>
                <th className="px-4 py-2.5 text-center">Data da Reunião</th>
                <th className="px-4 py-2.5 text-center">Status</th>
                <th className="px-4 py-2.5 text-right w-44">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {conselhosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    {conselhos.length > 0
                      ? `Nenhum conselho cadastrado em ${anoFiltro}.`
                      : "Nenhum conselho cadastrado."}
                  </td>
                </tr>
              ) : (
                conselhosFiltrados.map((c) => {
                  const turma = turmas.find((t) => t.id === c.turma_id);
                  const dataFormatada = formatarData(c.data_reuniao);

                  return (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{c.titulo}</div>
                        <div className="text-[11px] text-slate-500">Turma: {turma?.nome || "Não encontrada"}</div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-bold text-[11px]">
                          {c.trimestre} / {c.ano}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-medium text-slate-700">{dataFormatada}</td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            c.status === "CONCLUIDO"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {c.status || "ABERTO"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={`/admin/ata/${c.id}`}
                            title="Visualizar e Imprimir Ata Oficial"
                            className="p-1.5 bg-sky-50 text-sky-700 hover:bg-sky-100 rounded border border-sky-200"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </a>
                          <button
                            onClick={() => handleEditar(c)}
                            title="Editar"
                            className="p-1.5 text-slate-500 hover:text-sky-700 rounded hover:bg-slate-100"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleExcluir(c.id)}
                            title="Excluir"
                            className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-slate-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      </ErrorBoundary>
    </div>
  );
}
