"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { Usuario } from "@/types";
import { UserCheck, Plus, Trash2, Edit2, Check, AlertCircle, Shield, Key } from "lucide-react";

export default function ProfessoresPage() {
  const [professores, setProfessores] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [form, setForm] = useState<{
    id?: string;
    nome: string;
    email: string;
    senha: string;
  }>({
    nome: "",
    email: "",
    senha: "",
  });

  const [editando, setEditando] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  useEffect(() => {
    carregar();
  }, []);

  const carregar = async () => {
    setLoading(true);
    const res = await fetchApi<{ usuarios: Usuario[] }>("GET_INITIAL_DATA");
    if (res.success && res.data) {
      const profs = (res.data.usuarios || []).filter((u) => u.perfil === "PROFESSOR");
      setProfessores(profs);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nome || !form.email) {
      setMsg({ tipo: "erro", texto: "Preencha o nome e o e-mail." });
      return;
    }
    if (!editando && !form.senha) {
      setMsg({ tipo: "erro", texto: "Defina uma senha de acesso para o professor." });
      return;
    }

    setSalvando(true);
    setMsg(null);

    const payload: any = {
      id: form.id,
      nome: form.nome.trim(),
      email: form.email.trim(),
      perfil: "PROFESSOR",
      ativo: true,
    };
    if (form.senha) {
      payload.senha = form.senha.trim();
    }

    const res = await fetchApi("SAVE_PROFESSOR", { data: payload });
    if (res.success) {
      setMsg({ tipo: "ok", texto: editando ? "Professor atualizado!" : "Professor cadastrado com sucesso!" });
      setForm({ nome: "", email: "", senha: "" });
      setEditando(false);
      carregar();
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao salvar professor." });
    }
    setSalvando(false);
  };

  const handleEditar = (p: Usuario) => {
    setForm({ id: p.id, nome: p.nome, email: p.email, senha: "" });
    setEditando(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExcluir = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir o cadastro deste professor?")) return;
    const res = await fetchApi("DELETE_PROFESSOR", { id });
    if (res.success) {
      setMsg({ tipo: "ok", texto: "Professor removido com sucesso!" });
      carregar();
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao excluir professor." });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Cadastro de Professores</h1>
        <p className="text-xs text-slate-500">
          Gerencie o acesso do corpo docente que fará o lançamento das informações na Ata do Conselho.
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

      {/* Formulário */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
          {editando ? <Edit2 className="w-4 h-4 text-amber-600" /> : <Plus className="w-4 h-4 text-sky-600" />}
          {editando ? "Editar Professor" : "Cadastrar Novo Professor"}
        </h2>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nome Completo</label>
            <input
              type="text"
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              placeholder="Ex: Prof. Carlos Alberto"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail Institucional</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="carlos@escola.com"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Senha {editando && <span className="font-normal text-slate-400">(deixe em branco para manter)</span>}
            </label>
            <input
              type="password"
              value={form.senha}
              onChange={(e) => setForm({ ...form, senha: e.target.value })}
              placeholder={editando ? "••••••••" : "Defina a senha"}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
              required={!editando}
            />
          </div>

          <div className="sm:col-span-3 flex justify-end gap-2 mt-2">
            {editando && (
              <button
                type="button"
                onClick={() => {
                  setEditando(false);
                  setForm({ nome: "", email: "", senha: "" });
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
              {salvando ? "Salvando..." : editando ? "Atualizar Professor" : "Salvar Professor"}
            </button>
          </div>
        </form>
      </div>

      {/* Tabela de Professores */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 uppercase">Professores Cadastrados ({professores.length})</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
              <tr>
                <th className="px-4 py-2.5">Nome</th>
                <th className="px-4 py-2.5">E-mail</th>
                <th className="px-4 py-2.5 text-center">Liberações</th>
                <th className="px-4 py-2.5 text-right w-28">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {professores.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    Nenhum professor cadastrado.
                  </td>
                </tr>
              ) : (
                professores.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-medium text-slate-900">{p.nome}</td>
                    <td className="px-4 py-2.5 text-slate-600">{p.email}</td>
                    <td className="px-4 py-2.5 text-center">
                      <a
                        href={`/admin/liberacoes?profId=${p.id}`}
                        className="inline-block text-[11px] font-semibold text-sky-700 hover:text-sky-900 bg-sky-50 px-2 py-0.5 rounded border border-sky-200"
                      >
                        Gerenciar Liberações →
                      </a>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleEditar(p)}
                          title="Editar"
                          className="p-1.5 text-slate-500 hover:text-sky-700 rounded hover:bg-slate-100"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleExcluir(p.id)}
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
