"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { Turma, Aluno } from "@/types";
import { Users, Plus, Trash2, Edit2, Check, AlertCircle, FileSpreadsheet, Eye } from "lucide-react";

export default function TurmasPage() {
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [turmaSelecionada, setTurmaSelecionada] = useState<string | null>(null);

  const [form, setForm] = useState<{
    id?: string;
    nome: string;
    ano_letivo: number;
    etapa: string;
    alunosTexto: string;
  }>({
    nome: "",
    ano_letivo: 2026,
    etapa: "Ensino Médio",
    alunosTexto: "",
  });

  const [editando, setEditando] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  useEffect(() => {
    carregar();
  }, []);

  const carregar = async () => {
    setLoading(true);
    const res = await fetchApi<{ turmas: Turma[]; alunos: Aluno[] }>("GET_INITIAL_DATA");
    if (res.success && res.data) {
      setTurmas(res.data.turmas || []);
      setAlunos(res.data.alunos || []);
      if (!turmaSelecionada && (res.data.turmas?.length || 0) > 0) {
        setTurmaSelecionada(res.data.turmas[0].id);
      }
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nome) {
      setMsg({ tipo: "erro", texto: "Informe o nome da turma." });
      return;
    }

    setSalvando(true);
    setMsg(null);

    // Converte a lista de alunos colada em texto em array de objetos com número de chamada automático
    const linhas = form.alunosTexto
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    // Preserva IDs dos alunos já cadastrados quando editando a turma para não perder vínculos na Ata
    const alunosExistentesDaTurma = form.id
      ? alunos.filter((a) => String(a.turma_id) === String(form.id))
      : [];
    const idsUsados = new Set<string>();

    const alunosArray = linhas.map((nome, idx) => {
      const nomeLimpo = nome.replace(/^\d+[\.\-\s]+/, "").trim(); // Limpa números no início se o usuário já tiver colado com número
      const nomeNorm = nomeLimpo.toLowerCase();
      const matchExistente = alunosExistentesDaTurma.find(
        (a) => !idsUsados.has(a.id) && a.nome_completo.trim().toLowerCase() === nomeNorm
      );
      if (matchExistente) {
        idsUsados.add(matchExistente.id);
      }
      return {
        id: matchExistente?.id,
        numero_chamada: idx + 1,
        nome_completo: nomeLimpo,
      };
    });

    const turmaPayload = {
      id: form.id,
      nome: form.nome.trim(),
      ano_letivo: Number(form.ano_letivo),
      etapa: form.etapa.trim(),
    };

    const res = await fetchApi("SAVE_TURMA", {
      turma: turmaPayload,
      alunos: alunosArray,
    });

    if (res.success) {
      setMsg({ tipo: "ok", texto: editando ? "Turma atualizada!" : "Turma e alunos cadastrados com sucesso!" });
      setForm({
        nome: "",
        ano_letivo: 2026,
        etapa: "Ensino Médio",
        alunosTexto: "",
      });
      setEditando(false);
      await carregar();
      if (res.turmaId) setTurmaSelecionada(res.turmaId);
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao salvar turma." });
    }
    setSalvando(false);
  };

  const handleEditar = (t: Turma) => {
    const alunosDaTurma = alunos
      .filter((a) => a.turma_id === t.id)
      .sort((a, b) => a.numero_chamada - b.numero_chamada);

    const textoAlunos = alunosDaTurma.map((a) => a.nome_completo).join("\n");

    setForm({
      id: t.id,
      nome: t.nome,
      ano_letivo: t.ano_letivo,
      etapa: t.etapa,
      alunosTexto: textoAlunos,
    });
    setEditando(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExcluir = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir esta turma e todos os seus alunos?")) return;
    const res = await fetchApi("DELETE_TURMA", { id });
    if (res.success) {
      setMsg({ tipo: "ok", texto: "Turma removida com sucesso!" });
      carregar();
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao excluir turma." });
    }
  };

  const alunosExibidos = alunos
    .filter((a) => a.turma_id === turmaSelecionada)
    .sort((a, b) => a.numero_chamada - b.numero_chamada);

  const turmaAtual = turmas.find((t) => t.id === turmaSelecionada);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Turmas e Alunos</h1>
        <p className="text-xs text-slate-500">
          Cadastre as turmas escolares e importe a lista nominal com números de chamada para as Atas.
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

      {/* Formulário de Turma com Importação em Lote de Alunos */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
          {editando ? <Edit2 className="w-4 h-4 text-amber-600" /> : <Plus className="w-4 h-4 text-sky-600" />}
          {editando ? "Editar Turma e Lista de Alunos" : "Cadastrar Nova Turma com Alunos"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nome da Turma</label>
              <input
                type="text"
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                placeholder="Ex: 1ª Série A - Ensino Médio"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ano Letivo</label>
              <input
                type="number"
                value={form.ano_letivo}
                onChange={(e) => setForm({ ...form, ano_letivo: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Etapa / Nível</label>
              <input
                type="text"
                value={form.etapa}
                onChange={(e) => setForm({ ...form, etapa: e.target.value })}
                placeholder="Ex: Ensino Médio"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Lista de Alunos (Cole um nome por linha):
              </label>
              <span className="text-[11px] text-slate-400">
                O número de chamada de 1 a N será gerado automaticamente pela ordem das linhas.
              </span>
            </div>
            <textarea
              rows={6}
              value={form.alunosTexto}
              onChange={(e) => setForm({ ...form, alunosTexto: e.target.value })}
              placeholder={`Ana Clara de Oliveira\nBruno dos Santos Lima\nCarlos Eduardo Rocha\nDaniela Ferreira Pinto...`}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            {editando && (
              <button
                type="button"
                onClick={() => {
                  setEditando(false);
                  setForm({ nome: "", ano_letivo: 2026, etapa: "Ensino Médio", alunosTexto: "" });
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
              {salvando ? "Salvando..." : editando ? "Atualizar Turma & Alunos" : "Salvar Turma & Alunos"}
            </button>
          </div>
        </form>
      </div>

      {/* Grid com Lista de Turmas e Alunos da Turma Selecionada */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Coluna 1: Lista de Turmas */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden lg:col-span-1">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-700 uppercase">
            Turmas ({turmas.length})
          </div>
          <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
            {turmas.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">Nenhuma turma cadastrada.</div>
            ) : (
              turmas.map((t) => {
                const count = alunos.filter((a) => a.turma_id === t.id).length;
                const isSelected = turmaSelecionada === t.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => setTurmaSelecionada(t.id)}
                    className={`p-3 flex items-center justify-between cursor-pointer transition ${
                      isSelected ? "bg-sky-50 border-l-4 border-sky-600" : "hover:bg-slate-50"
                    }`}
                  >
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{t.nome}</h4>
                      <p className="text-[11px] text-slate-500">
                        {t.ano_letivo} • {count} alunos
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditar(t);
                        }}
                        className="p-1 text-slate-400 hover:text-sky-700"
                        title="Editar"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleExcluir(t.id);
                        }}
                        className="p-1 text-slate-400 hover:text-red-700"
                        title="Excluir"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Coluna 2: Alunos da Turma Selecionada */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden lg:col-span-2">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="font-bold text-xs text-slate-700 uppercase">
              Lista Nominal: {turmaAtual?.nome || "Selecione uma turma"} ({alunosExibidos.length} estudantes)
            </span>
            <span className="text-[11px] text-slate-500 font-medium">Ordem de Chamada</span>
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] sticky top-0">
                <tr>
                  <th className="px-4 py-2 text-center w-12">Nº</th>
                  <th className="px-4 py-2">Nome Completo do Aluno</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alunosExibidos.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-4 py-8 text-center text-slate-500">
                      Nenhum aluno cadastrado nesta turma. Edite a turma acima para colar a lista.
                    </td>
                  </tr>
                ) : (
                  alunosExibidos.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="px-4 py-1.5 text-center font-bold text-slate-600 bg-slate-50 w-12">
                        {a.numero_chamada}
                      </td>
                      <td className="px-4 py-1.5 font-medium text-slate-900">{a.nome_completo}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
