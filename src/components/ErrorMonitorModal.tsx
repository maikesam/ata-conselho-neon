"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Bug, X, Send, CheckCircle2, AlertCircle } from "lucide-react";
import { reportError } from "@/lib/error-monitor";
import { useSettings } from "@/lib/settings";
import { Usuario } from "@/types";

interface Props {
  user: Usuario;
}

export default function ErrorMonitorModal({ user }: Props) {
  const pathname = usePathname();
  const config = useSettings();
  const [open, setOpen] = useState(false);
  const [resumo, setResumo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  // Ativa listeners globais de erros somente enquanto há usuário autenticado montado
  useEffect(() => {
    const handleWindowError = (event: ErrorEvent) => {
      const msg = event.message || event.error?.message || "Erro inesperado de execução no navegador";
      const stack = event.error?.stack || `${event.filename || ""}:${event.lineno || 0}:${event.colno || 0}`;
      void reportError({
        origem: "FRONTEND_ERROR",
        acaoOuRota: window.location.pathname,
        mensagem: msg,
        stackTrace: stack,
        contexto: {
          arquivo: event.filename || undefined,
          linha: event.lineno || undefined,
          coluna: event.colno || undefined,
        },
      });
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const msg =
        reason instanceof Error
          ? reason.message
          : typeof reason === "string"
          ? reason
          : "Promise rejeitada sem tratamento";
      const stack = reason instanceof Error ? reason.stack : undefined;
      void reportError({
        origem: "PROMISE_REJECTION",
        acaoOuRota: window.location.pathname,
        mensagem: msg,
        stackTrace: stack,
      });
    };

    window.addEventListener("error", handleWindowError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
      window.removeEventListener("error", handleWindowError);
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
    };
  }, [user.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim()) {
      setStatusMsg({ tipo: "erro", texto: "Descreva brevemente o problema encontrado." });
      return;
    }

    setEnviando(true);
    setStatusMsg(null);

    const res = await reportError({
      origem: "USER_REPORT",
      acaoOuRota: pathname || "/",
      mensagem: resumo.trim() || "Relato de erro/bug enviado pelo usuário",
      relatoUsuario: descricao.trim(),
    });

    setEnviando(false);
    if (res.success) {
      setStatusMsg({
        tipo: "ok",
        texto: "Relato registrado com sucesso! A equipe técnica irá analisá-lo.",
      });
      setResumo("");
      setDescricao("");
      setTimeout(() => {
        setOpen(false);
        setStatusMsg(null);
      }, 1800);
    } else {
      setStatusMsg({
        tipo: "erro",
        texto: res.message || "Não foi possível enviar o relato agora.",
      });
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStatusMsg(null);
          setOpen(true);
        }}
        title="Reportar erro ou bug encontrado nesta tela"
        aria-label="Reportar erro ou bug"
        className="px-2.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white transition flex items-center gap-1.5 text-xs font-medium cursor-pointer border border-white/15"
      >
        <Bug className="w-3.5 h-3.5" />
        <span className="hidden lg:inline">Reportar Bug</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 text-slate-900"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-bug-title"
        >
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden">
            <div
              className="px-5 py-4 text-white flex items-center justify-between"
              style={{ background: `linear-gradient(135deg, ${config.corPrimariaEscura}, ${config.corPrimaria})` }}
            >
              <div className="flex items-center gap-2.5">
                <Bug className="w-5 h-5" />
                <div>
                  <h2 id="report-bug-title" className="text-sm font-bold">
                    Reportar Erro / Bug
                  </h2>
                  <p className="text-[11px] text-white/80">
                    Os dados da tela atual serão anexados automaticamente.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {statusMsg && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
                    statusMsg.tipo === "ok"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-red-50 text-red-800 border border-red-200"
                  }`}
                >
                  {statusMsg.tipo === "ok" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  )}
                  <span>{statusMsg.texto}</span>
                </div>
              )}

              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-0.5">
                <div>
                  <strong>Usuário:</strong> {user.nome} ({user.perfil})
                </div>
                <div className="truncate">
                  <strong>Tela:</strong> <span className="font-mono">{pathname || "/"}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Título / Resumo (opcional)
                </label>
                <input
                  type="text"
                  value={resumo}
                  onChange={(e) => setResumo(e.target.value)}
                  maxLength={120}
                  placeholder="Ex: Botão de salvar não respondeu na turma 1º A"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#BE123C] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  O que aconteceu?
                </label>
                <textarea
                  rows={4}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  maxLength={1800}
                  placeholder="Descreva o que você estava fazendo e o erro ou comportamento inesperado que ocorreu..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#BE123C] outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={enviando}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={enviando}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white rounded-lg shadow-sm hover:opacity-95 transition disabled:opacity-50 cursor-pointer"
                  style={{ backgroundColor: config.corPrimaria }}
                >
                  <Send className="w-3.5 h-3.5" />
                  {enviando ? "Enviando..." : "Enviar Relato"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
