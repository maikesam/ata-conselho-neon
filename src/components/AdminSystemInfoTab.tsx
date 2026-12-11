"use client";

import { useEffect, useState } from "react";
import { Info, Save, CheckCircle2, AlertCircle, Eye } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { SystemInfo } from "@/types";
import { AboutSystemCard, FALLBACK_SYSTEM_INFO } from "@/components/AboutSystemModal";

interface Props {
  corPrimaria: string;
  corPrimariaEscura: string;
}

export default function AdminSystemInfoTab({
  corPrimaria,
  corPrimariaEscura,
}: Props) {
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState<{
    tipo: "ok" | "erro";
    texto: string;
  } | null>(null);

  const [form, setForm] = useState<SystemInfo>({ ...FALLBACK_SYSTEM_INFO });

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchApi<SystemInfo>("GET_SYSTEM_INFO").then((res) => {
      if (!active) return;
      if (res.success && (res.data || res.systemInfo)) {
        setForm(res.data || res.systemInfo || { ...FALLBACK_SYSTEM_INFO });
      } else {
        setFeedback({
          tipo: "erro",
          texto:
            res.message ||
            "Não foi possível carregar as informações do sistema.",
        });
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setFeedback(null);

    const res = await fetchApi<SystemInfo>("SAVE_SYSTEM_INFO", {
      data: {
        nome_sistema: form.nome_sistema,
        descricao: form.descricao,
        versao: form.versao,
        data_lancamento: form.data_lancamento,
        desenvolvedor: form.desenvolvedor,
      },
    });

    if (res.success) {
      if (res.data) setForm(res.data);
      setFeedback({
        tipo: "ok",
        texto:
          res.message || "Informações do sistema atualizadas com sucesso!",
      });
    } else {
      setFeedback({
        tipo: "erro",
        texto: res.message || "Erro ao salvar informações do sistema.",
      });
    }

    setSalvando(false);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 flex flex-col items-center justify-center gap-3">
        <div
          className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin"
          style={{
            borderColor: `${corPrimaria} transparent ${corPrimaria} ${corPrimaria}`,
          }}
        />
        <span className="text-xs text-slate-500 font-medium">
          Carregando configurações do módulo Sobre...
        </span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Formulário de Edição */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#BE123C] border border-rose-200 flex items-center justify-center">
            <Info className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-slate-800 text-sm sm:text-base">
              Editar Informações do Sistema (&quot;Sobre&quot;)
            </h2>
            <p className="text-[11px] text-slate-500">
              Esses dados ficam visíveis no menu &quot;Sobre&quot; para todos os
              professores e administradores.
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
              feedback.tipo === "ok"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            {feedback.tipo === "ok" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
            )}
            <span>{feedback.texto}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nome do Sistema
            </label>
            <input
              type="text"
              value={form.nome_sistema}
              onChange={(e) =>
                setForm({ ...form, nome_sistema: e.target.value })
              }
              maxLength={150}
              placeholder="Ex: Sistema de Ata do Conselho de Classe"
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 focus:border-[#BE123C] outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Descrição do Sistema
            </label>
            <textarea
              rows={4}
              value={form.descricao}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
              maxLength={3000}
              placeholder="Descreva o objetivo da plataforma, orientações aos professores e funcionamento geral..."
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 focus:border-[#BE123C] outline-none leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Versão
              </label>
              <input
                type="text"
                value={form.versao}
                onChange={(e) => setForm({ ...form, versao: e.target.value })}
                maxLength={40}
                placeholder="Ex: 1.0.0"
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 focus:border-[#BE123C] outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Data de Lançamento
              </label>
              <input
                type="date"
                value={form.data_lancamento}
                onChange={(e) =>
                  setForm({ ...form, data_lancamento: e.target.value })
                }
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 focus:border-[#BE123C] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Desenvolvedor / Responsável Técnico
            </label>
            <input
              type="text"
              value={form.desenvolvedor}
              onChange={(e) =>
                setForm({ ...form, desenvolvedor: e.target.value })
              }
              maxLength={150}
              placeholder="Nome completo ou equipe responsável"
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 focus:border-[#BE123C] outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white rounded-xl shadow-sm hover:opacity-95 transition disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: corPrimaria }}
            >
              <Save className="w-4 h-4" />
              {salvando ? "Salvando..." : "Salvar Informações"}
            </button>
          </div>
        </form>
      </div>

      {/* Pré-visualização em Tempo Real */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-[#BE123C]" />
            Pré-visualização para Professores &amp; Usuários
          </span>
        </div>

        <AboutSystemCard
          info={form}
          corPrimaria={corPrimaria}
          corPrimariaEscura={corPrimariaEscura}
        />
      </div>
    </div>
  );
}
