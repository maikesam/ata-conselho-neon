"use client";

import { useEffect, useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { fetchApi } from "@/lib/api";
import { Conselho, Disciplina, Permissao, Turma, Usuario } from "@/types";
import { CheckSquare, Square, Save, Check, AlertCircle, Filter, UserCheck, Calendar } from "lucide-react";

function LiberacoesContent() {
  const searchParams = useSearchParams();
  const initialProfId = searchParams.get("profId") || "";
  const initialConselhoId = searchParams.get("conselhoId") || "";

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([]);
  const [conselhos, setConselhos] = useState<Conselho[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [permissoes, setPermissoes] = useState<Permissao[]>([]);

  const [selectedProfId, setSelectedProfId] = useState<string>(initialProfId);
  const [selectedConselhoId, setSelectedConselhoId] = useState<string>(initialConselhoId);
  const [dirtyScopes, setDirtyScopes] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  useEffect(() => {
    carregar();
  }, []);

  const carregar = async () => {
    setLoading(true);
    const res = await fetchApi<{
      usuarios: Usuario[];
      disciplinas: Disciplina[];
      conselhos: Conselho[];
      turmas: Turma[];
      permissoes: Permissao[];
    }>("GET_INITIAL_DATA");

    if (res.success && res.data) {
      const profs = (res.data.usuarios || []).filter((u) => u.perfil === "PROFESSOR");
      setUsuarios(profs);
      setDisciplinas(res.data.disciplinas || []);
      setConselhos(res.data.conselhos || []);
      setTurmas(res.data.turmas || []);
      setPermissoes(res.data.permissoes || []);

      if (!selectedProfId && profs.length > 0) {
        setSelectedProfId(profs[0].id);
      }
      if (!selectedConselhoId && (res.data.conselhos?.length || 0) > 0) {
        setSelectedConselhoId(res.data.conselhos[0].id);
      }
    }
    setLoading(false);
  };

  // Helper para verificar se está liberado
  const isLiberado = (profId: string, conselhoId: string, discId: string) => {
    return permissoes.some(
      (p) =>
        String(p.usuario_id) === String(profId) &&
        String(p.conselho_id) === String(conselhoId) &&
        String(p.disciplina_id) === String(discId) &&
        (p.liberado === true || String(p.liberado).toUpperCase() === "TRUE")
    );
  };

  // Alterna uma permissão específica
  const togglePermissao = (profId: string, conselhoId: string, discId: string) => {
    const scopeKey = `${profId}:::${conselhoId}`;
    setDirtyScopes((prev) => (prev.includes(scopeKey) ? prev : [...prev, scopeKey]));

    setPermissoes((prev) => {
      const idx = prev.findIndex(
        (p) =>
          String(p.usuario_id) === String(profId) &&
          String(p.conselho_id) === String(conselhoId) &&
          String(p.disciplina_id) === String(discId)
      );

      if (idx > -1) {
        const atual = prev[idx].liberado === true || String(prev[idx].liberado).toUpperCase() === "TRUE";
        const copy = [...prev];
        copy[idx] = { ...copy[idx], liberado: !atual };
        return copy;
      } else {
        return [
          ...prev,
          {
            id: `perm_${Date.now()}_${Math.random().toString(36).substring(7)}`,
            usuario_id: profId,
            conselho_id: conselhoId,
            disciplina_id: discId,
            liberado: true,
          },
        ];
      }
    });
  };

  // Salvar permissões no Google Sheets enviando usuarioId e conselhoId por escopo para preservar os demais
  const handleSalvar = async () => {
    setSalvando(true);
    setMsg(null);

    try {
      const scopesToSave: { usuarioId: string; conselhoId: string }[] = [];

      if (dirtyScopes.length > 0) {
        dirtyScopes.forEach((key) => {
          const [uId, cId] = key.split(":::");
          if (uId && cId) {
            scopesToSave.push({ usuarioId: uId, conselhoId: cId });
          }
        });
      } else if (selectedProfId && selectedConselhoId && selectedConselhoId !== "ALL") {
        scopesToSave.push({ usuarioId: selectedProfId, conselhoId: selectedConselhoId });
      } else if (selectedProfId && selectedConselhoId === "ALL") {
        conselhos.forEach((c) => {
          scopesToSave.push({ usuarioId: selectedProfId, conselhoId: c.id });
        });
      }

      if (scopesToSave.length > 0) {
        for (const scope of scopesToSave) {
          const permissoesEscopo = permissoes.filter(
            (p) =>
              String(p.usuario_id) === String(scope.usuarioId) &&
              String(p.conselho_id) === String(scope.conselhoId)
          );
          const res = await fetchApi("SAVE_PERMISSOES", {
            permissoes: permissoesEscopo,
            usuarioId: scope.usuarioId,
            conselhoId: scope.conselhoId,
          });
          if (!res.success) {
            setMsg({ tipo: "erro", texto: res.message || "Erro ao salvar permissões." });
            setSalvando(false);
            return;
          }
        }
        setDirtyScopes([]);
        setMsg({ tipo: "ok", texto: "Permissões de liberação salvas com sucesso!" });
      } else {
        const res = await fetchApi("SAVE_PERMISSOES", { permissoes });
        if (res.success) {
          setMsg({ tipo: "ok", texto: "Permissões de liberação salvas com sucesso!" });
        } else {
          setMsg({ tipo: "erro", texto: res.message || "Erro ao salvar permissões." });
        }
      }
    } catch {
      setMsg({ tipo: "erro", texto: "Erro de comunicação ao salvar permissões." });
    } finally {
      setSalvando(false);
    }
  };

  const professorAtual = usuarios.find((u) => u.id === selectedProfId);
  const conselhoAtual = conselhos.find((c) => c.id === selectedConselhoId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Controle de Liberação para Professores</h1>
          <p className="text-xs text-slate-500">
            Marque com checkboxes as combinações de [Turma + Disciplina + Conselho] que cada professor pode preencher.
          </p>
        </div>

        <button
          onClick={handleSalvar}
          disabled={salvando}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg shadow-sm transition disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {salvando ? "Gravando no Sheets..." : "Salvar Todas as Permissões"}
        </button>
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

      {/* Seletor de Professor */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center gap-4">
        <div className="w-full sm:w-1/2">
          <label className="block text-xs font-bold text-slate-700 uppercase mb-1 flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-sky-600" />
            Selecione o Professor:
          </label>
          <select
            value={selectedProfId}
            onChange={(e) => setSelectedProfId(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 outline-none font-medium bg-white"
          >
            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome} ({u.email})
              </option>
            ))}
          </select>
        </div>

        <div className="w-full sm:w-1/2">
          <label className="block text-xs font-bold text-slate-700 uppercase mb-1 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-purple-600" />
            Filtrar por Conselho de Classe / Turma:
          </label>
          <select
            value={selectedConselhoId}
            onChange={(e) => setSelectedConselhoId(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 outline-none font-medium bg-white"
          >
            <option value="ALL">Visualizar Todos os Conselhos</option>
            {conselhos.map((c) => {
              const turma = turmas.find((t) => t.id === c.turma_id);
              return (
                <option key={c.id} value={c.id}>
                  {c.titulo} ({turma?.nome || "Turma"})
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Matriz de Liberação */}
      <div className="space-y-6">
        {(selectedConselhoId === "ALL" ? conselhos : conselhos.filter((c) => c.id === selectedConselhoId)).map((conselho) => {
          const turma = turmas.find((t) => t.id === conselho.turma_id);

          return (
            <div key={conselho.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-slate-800 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold tracking-tight">{conselho.titulo}</h3>
                  <p className="text-xs text-sky-200">
                    Turma: {turma?.nome || "-"} • Período: {conselho.trimestre} ({conselho.ano})
                  </p>
                </div>
                <span className="text-[11px] font-semibold bg-sky-900 px-2.5 py-1 rounded text-sky-200 border border-sky-700">
                  Professor Selecionado: {professorAtual?.nome || "Nenhum"}
                </span>
              </div>

              <div className="p-5">
                <p className="text-xs text-slate-600 mb-3 font-medium">
                  Marque as disciplinas que <strong>{professorAtual?.nome}</strong> leciona nesta turma e que estão liberadas para preenchimento:
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {disciplinas.map((disc) => {
                    const liberado = selectedProfId ? isLiberado(selectedProfId, conselho.id, disc.id) : false;

                    return (
                      <div
                        key={disc.id}
                        onClick={() => selectedProfId && togglePermissao(selectedProfId, conselho.id, disc.id)}
                        className={`p-3 rounded-lg border text-xs cursor-pointer select-none transition flex items-start gap-2.5 ${
                          liberado
                            ? "bg-sky-50 border-sky-500 text-sky-950 shadow-sm"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        <div className="mt-0.5">
                          {liberado ? (
                            <CheckSquare className="w-4 h-4 text-sky-700" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                        <div>
                          <span className="font-bold block text-slate-900">{disc.sigla}</span>
                          <span className="text-[11px] text-slate-500 leading-tight block">{disc.nome}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function LiberacoesPage() {
  return (
    <Suspense fallback={
      <div className="flex justify-center items-center py-20">
        <div className="w-8 h-8 border-4 border-sky-600 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <LiberacoesContent />
    </Suspense>
  );
}
