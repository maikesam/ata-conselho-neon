"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { Disciplina } from "@/types";
import { BookOpen, Plus, Trash2, Edit2, Check, RefreshCw, AlertCircle, Star, Shield } from "lucide-react";

export default function DisciplinasPage() {
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [salvandoPadrao, setSalvandoPadrao] = useState(false);
  const [temPadrao, setTemPadrao] = useState(false);
  const [qtdPadrao, setQtdPadrao] = useState(0);
  const [form, setForm] = useState<{ id?: string; nome: string; sigla: string; ordem: number }>({
    nome: "",
    sigla: "",
    ordem: 1,
  });
  const [editando, setEditando] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  useEffect(() => {
    carregar();
    verificarPadrao();
  }, []);

  const carregar = async () => {
    setLoading(true);
    const res = await fetchApi<{ disciplinas: Disciplina[] }>("GET_INITIAL_DATA");
    if (res.success && res.data) {
      setDisciplinas(res.data.disciplinas || []);
      setForm((prev) => ({ ...prev, ordem: (res.data?.disciplinas?.length || 0) + 1 }));
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nome || !form.sigla) {
      setMsg({ tipo: "erro", texto: "Preencha o nome e a sigla da disciplina." });
      return;
    }

    setSalvando(true);
    setMsg(null);

    const payload = {
      id: form.id,
      nome: form.nome.trim(),
      sigla: form.sigla.trim().toUpperCase(),
      ordem: Number(form.ordem) || disciplinas.length + 1,
    };

    const res = await fetchApi("SAVE_DISCIPLINA", { data: payload });
    if (res.success) {
      setMsg({ tipo: "ok", texto: editando ? "Disciplina atualizada!" : "Disciplina cadastrada com sucesso!" });
      setForm({ nome: "", sigla: "", ordem: disciplinas.length + 2 });
      setEditando(false);
      carregar();
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao salvar disciplina." });
    }
    setSalvando(false);
  };

  const handleEditar = (d: Disciplina) => {
    setForm({ id: d.id, nome: d.nome, sigla: d.sigla, ordem: d.ordem });
    setEditando(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExcluir = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir esta disciplina?")) return;
    const res = await fetchApi("DELETE_DISCIPLINA", { id });
    if (res.success) {
      setMsg({ tipo: "ok", texto: "Disciplina removida com sucesso!" });
      carregar();
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Não foi possível excluir a disciplina." });
    }
  };

  const verificarPadrao = async () => {
    try {
      const res = await fetchApi<{ disciplinasPadrao: Disciplina[] }>("GET_DEFAULT_DISCIPLINAS");
      if (res.success && res.data?.disciplinasPadrao && res.data.disciplinasPadrao.length > 0) {
        setTemPadrao(true);
        setQtdPadrao(res.data.disciplinasPadrao.length);
      } else {
        setTemPadrao(false);
        setQtdPadrao(0);
      }
    } catch {
      setTemPadrao(false);
    }
  };

  const handleDefinirPadrao = async () => {
    if (disciplinas.length === 0) {
      setMsg({ tipo: "erro", texto: "Cadastre pelo menos uma disciplina antes de definir como padrão." });
      return;
    }
    if (!confirm(
      `Deseja definir as ${disciplinas.length} disciplinas atuais como PADRÃO do sistema?\n\n` +
      `Após essa ação, sempre que o sistema for zerado, essas ${disciplinas.length} disciplinas serão automaticamente restauradas.`
    )) return;

    setSalvandoPadrao(true);
    try {
      const res = await fetchApi("SET_DEFAULT_DISCIPLINAS", {
        disciplinas: disciplinas.map(d => ({ nome: d.nome, sigla: d.sigla, ordem: d.ordem })),
      });
      if (res.success) {
        setMsg({ tipo: "ok", texto: `As ${disciplinas.length} disciplinas atuais foram definidas como padrão do sistema! Elas serão restauradas automaticamente ao zerar o sistema.` });
        setTemPadrao(true);
        setQtdPadrao(disciplinas.length);
      } else {
        setMsg({ tipo: "erro", texto: res.message || "Erro ao salvar disciplinas padrão." });
      }
    } catch {
      setMsg({ tipo: "erro", texto: "Erro de conexão ao definir disciplinas padrão." });
    } finally {
      setSalvandoPadrao(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Cadastro de Disciplinas</h1>
          <p className="text-xs text-slate-500">
            Configure as disciplinas e suas siglas oficiais que compõem as colunas da Ata do Conselho.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {temPadrao && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg">
              <Shield className="w-3 h-3" />
              {qtdPadrao} disciplinas padrão definidas
            </span>
          )}
          <button
            type="button"
            onClick={handleDefinirPadrao}
            disabled={salvandoPadrao || disciplinas.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition disabled:opacity-50 cursor-pointer"
          >
            {salvandoPadrao ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Star className="w-3.5 h-3.5" />}
            Definir como Disciplinas Padrão
          </button>
        </div>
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

      {/* Formulário de Adicionar / Editar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
          {editando ? <Edit2 className="w-4 h-4 text-amber-600" /> : <Plus className="w-4 h-4 text-sky-600" />}
          {editando ? "Editar Disciplina" : "Cadastrar Nova Disciplina"}
        </h2>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nome da Disciplina</label>
            <input
              type="text"
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              placeholder="Ex: Matemática"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Sigla Oficial (Cabeçalho)</label>
            <input
              type="text"
              value={form.sigla}
              onChange={(e) => setForm({ ...form, sigla: e.target.value })}
              placeholder="Ex: MAT"
              maxLength={8}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none uppercase font-bold"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ordem na Tabela</label>
            <input
              type="number"
              value={form.ordem}
              onChange={(e) => setForm({ ...form, ordem: Number(e.target.value) })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
              required
            />
          </div>

          <div className="sm:col-span-4 flex justify-end gap-2 mt-2">
            {editando && (
              <button
                type="button"
                onClick={() => {
                  setEditando(false);
                  setForm({ nome: "", sigla: "", ordem: disciplinas.length + 1 });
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
              {salvando ? "Salvando..." : editando ? "Atualizar Disciplina" : "Salvar Disciplina"}
            </button>
          </div>
        </form>
      </div>

      {/* Tabela de Disciplinas */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 uppercase">Disciplinas Cadastradas ({disciplinas.length})</span>
          <span className="text-[11px] text-slate-500">Colunas que aparecerão na Ata Oficial</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
              <tr>
                <th className="px-4 py-2.5 text-center w-16">Ordem</th>
                <th className="px-4 py-2.5">Nome Completo</th>
                <th className="px-4 py-2.5 text-center w-24">Sigla</th>
                <th className="px-4 py-2.5 text-right w-28">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {disciplinas.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    Nenhuma disciplina cadastrada.
                  </td>
                </tr>
              ) : (
                disciplinas.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2 text-center font-bold text-slate-600">{d.ordem}</td>
                    <td className="px-4 py-2 font-medium text-slate-900">{d.nome}</td>
                    <td className="px-4 py-2 text-center">
                      <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-bold text-[11px] border border-sky-200">
                        {d.sigla}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleEditar(d)}
                          title="Editar"
                          className="p-1.5 text-slate-500 hover:text-sky-700 rounded hover:bg-slate-100"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleExcluir(d.id)}
                          title="Excluir"
                          className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-slate-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
