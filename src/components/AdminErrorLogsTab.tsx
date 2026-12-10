"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { LogErro, OrigemLogErro } from "@/types";
import {
  Bug,
  RefreshCw,
  CheckCircle2,
  Clock,
  Trash2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  User,
} from "lucide-react";

interface Props {
  corPrimaria: string;
}

const ORIGEM_BADGE: Record<OrigemLogErro, { label: string; classes: string }> = {
  FRONTEND_ERROR: {
    label: "Erro Frontend",
    classes: "bg-red-100 text-red-800 border-red-200",
  },
  PROMISE_REJECTION: {
    label: "Promise Rejeitada",
    classes: "bg-orange-100 text-orange-800 border-orange-200",
  },
  API_ERROR: {
    label: "Erro de API",
    classes: "bg-purple-100 text-purple-800 border-purple-200",
  },
  USER_REPORT: {
    label: "Relato de Usuário",
    classes: "bg-rose-100 text-[#4C0519] border-rose-200",
  },
};

export default function AdminErrorLogsTab({ corPrimaria }: Props) {
  const [logs, setLogs] = useState<LogErro[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState<"todos" | "pendentes" | "resolvidos">("todos");
  const [expandidoId, setExpandidoId] = useState<string | null>(null);
  const [atualizandoId, setAtualizandoId] = useState<string | null>(null);
  const [limpando, setLimpando] = useState(false);
  const [feedback, setFeedback] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  const carregarLogs = async (filtroAtual = filtro) => {
    setLoading(true);
    setFeedback(null);
    const res = await fetchApi<{ logs: LogErro[] }>("GET_ERROR_LOGS", {
      limit: 100,
      filtroStatus: filtroAtual,
    });
    if (res.success && res.data?.logs) {
      setLogs(res.data.logs);
    } else {
      setFeedback({
        tipo: "erro",
        texto: res.message || "Não foi possível carregar os registros de erros.",
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    carregarLogs(filtro);
  }, [filtro]);

  const handleToggleResolvido = async (log: LogErro) => {
    setAtualizandoId(log.id);
    const res = await fetchApi("TOGGLE_ERROR_LOG_RESOLVED", {
      id: log.id,
      resolvido: !log.resolvido,
    });
    if (res.success) {
      setLogs((prev) =>
        prev.map((item) =>
          item.id === log.id ? { ...item, resolvido: !log.resolvido } : item
        )
      );
    } else {
      setFeedback({ tipo: "erro", texto: res.message || "Falha ao atualizar status." });
    }
    setAtualizandoId(null);
  };

  const handleLimparResolvidos = async () => {
    if (!confirm("Remover permanentemente todos os logs já marcados como resolvidos?")) return;
    setLimpando(true);
    const res = await fetchApi("CLEAR_ERROR_LOGS", { mode: "resolvidos" });
    if (res.success) {
      setFeedback({ tipo: "ok", texto: res.message || "Logs resolvidos removidos." });
      await carregarLogs(filtro);
    } else {
      setFeedback({ tipo: "erro", texto: res.message || "Erro ao limpar logs." });
    }
    setLimpando(false);
  };

  const totalPendentes = logs.filter((l) => !l.resolvido).length;
  const totalResolvidos = logs.filter((l) => l.resolvido).length;

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Bug className="w-5 h-5" style={{ color: corPrimaria }} />
            Monitoramento de Erros e Relatos de Bugs
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Acompanhe falhas automáticas do sistema e relatos enviados pelos usuários autenticados no Neon.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-100 rounded-lg p-1 text-xs">
            {(["todos", "pendentes", "resolvidos"] as const).map((op) => (
              <button
                key={op}
                type="button"
                onClick={() => setFiltro(op)}
                className={`px-3 py-1.5 rounded-md font-semibold capitalize transition cursor-pointer ${
                  filtro === op
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {op}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => carregarLogs(filtro)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </button>

          <button
            type="button"
            onClick={handleLimparResolvidos}
            disabled={limpando || totalResolvidos === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition cursor-pointer disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Limpar Resolvidos
          </button>
        </div>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-bold uppercase text-slate-500 block">Exibidos</span>
          <span className="text-2xl font-bold text-slate-800 mt-1 block">{logs.length}</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-sm">
          <span className="text-[11px] font-bold uppercase text-amber-700 block">Pendentes</span>
          <span className="text-2xl font-bold text-amber-700 mt-1 block">{totalPendentes}</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-sm">
          <span className="text-[11px] font-bold uppercase text-emerald-700 block">Resolvidos</span>
          <span className="text-2xl font-bold text-emerald-700 mt-1 block">{totalResolvidos}</span>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center gap-2 ${
            feedback.tipo === "ok"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {feedback.tipo === "ok" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600" />
          )}
          <span>{feedback.texto}</span>
        </div>
      )}

      {/* Lista de Logs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Carregando logs registrados no Neon...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Nenhum erro registrado</p>
            <p className="text-xs text-slate-500">
              Não há registros para o filtro selecionado no momento.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {logs.map((log) => {
              const badge = ORIGEM_BADGE[log.origem] || ORIGEM_BADGE.FRONTEND_ERROR;
              const isOpen = expandidoId === log.id;
              const dataFormatada = new Date(log.criado_em).toLocaleString("pt-BR");

              return (
                <div
                  key={log.id}
                  className={`p-4 transition ${
                    log.resolvido ? "bg-slate-50/60 opacity-85" : "bg-white hover:bg-slate-50/50"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            log.resolvido
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {log.resolvido ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {log.resolvido ? "Resolvido" : "Pendente"}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">{dataFormatada}</span>
                        {log.acao_ou_rota && (
                          <span className="text-[11px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                            {log.acao_ou_rota}
                          </span>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm font-semibold text-slate-900 break-words">
                        {log.mensagem}
                      </p>

                      {log.relato_usuario && (
                        <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200 text-xs text-slate-800">
                          <strong className="text-[#4C0519] block text-[11px] uppercase mb-0.5">
                            Relato do Usuário:
                          </strong>
                          {log.relato_usuario}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {log.usuario_nome || "Sessão desconhecida"}{" "}
                          {log.usuario_email ? `(${log.usuario_email})` : ""}
                          {log.usuario_perfil ? ` [${log.usuario_perfil}]` : ""}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-start flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandidoId(isOpen ? null : log.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                      >
                        {isOpen ? (
                          <>
                            <ChevronUp className="w-3.5 h-3.5" />
                            Ocultar Detalhes
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-3.5 h-3.5" />
                            Detalhes
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleResolvido(log)}
                        disabled={atualizandoId === log.id}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold rounded-lg transition cursor-pointer disabled:opacity-50 ${
                          log.resolvido
                            ? "bg-slate-200 text-slate-700 hover:bg-slate-300"
                            : "text-white shadow-sm hover:opacity-95"
                        }`}
                        style={!log.resolvido ? { backgroundColor: corPrimaria } : undefined}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {log.resolvido ? "Reabrir" : "Marcar Resolvido"}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-3 pt-3 border-t border-slate-200 space-y-2 text-[11px]">
                      {log.stack_trace && (
                        <div>
                          <span className="font-bold text-slate-700 uppercase block mb-1">
                            Stack Trace:
                          </span>
                          <pre className="p-2.5 rounded-lg bg-slate-900 text-slate-100 overflow-x-auto font-mono text-[10px] leading-relaxed whitespace-pre-wrap">
                            {log.stack_trace}
                          </pre>
                        </div>
                      )}
                      {log.contexto_json && (
                        <div>
                          <span className="font-bold text-slate-700 uppercase block mb-1">
                            Contexto Capturado:
                          </span>
                          <pre className="p-2.5 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 overflow-x-auto font-mono text-[10px] leading-relaxed whitespace-pre-wrap">
                            {JSON.stringify(log.contexto_json, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
