"use client";

import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { reportErrorFireAndForget } from "@/lib/error-monitor";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  sectionName?: string;
  fallbackTitle?: string;
  resetKeys?: unknown[];
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

function areResetKeysChanged(prevKeys: unknown[] = [], nextKeys: unknown[] = []): boolean {
  if (prevKeys.length !== nextKeys.length) return true;
  for (let i = 0; i < prevKeys.length; i++) {
    if (!Object.is(prevKeys[i], nextKeys[i])) return true;
  }
  return false;
}

export default class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: "",
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || "Erro inesperado ao renderizar este conteúdo.",
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    const section = this.props.sectionName || "Conteúdo";
    const combinedStack = [error?.stack, errorInfo?.componentStack]
      .filter(Boolean)
      .join("\n\n--- React Component Stack ---\n");

    reportErrorFireAndForget({
      origem: "FRONTEND_ERROR",
      acaoOuRota:
        typeof window !== "undefined" ? window.location.pathname || "/" : undefined,
      mensagem: `[ErrorBoundary: ${section}] ${error?.message || "Falha de renderização"}`,
      stackTrace: combinedStack || undefined,
      contexto: {
        captura: "ERROR_BOUNDARY",
        secao: section,
      },
    });
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (
      this.state.hasError &&
      areResetKeysChanged(prevProps.resetKeys, this.props.resetKeys)
    ) {
      this.setState({ hasError: false, errorMessage: "" });
    }
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: "" });
    if (this.props.onReset) {
      try {
        this.props.onReset();
      } catch {
        // Ignora erro no callback opcional de reset
      }
    }
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const section = this.props.sectionName || "esta seção";
    const title =
      this.props.fallbackTitle || `Ocorreu um erro ao carregar ${section}`;

    return (
      <div
        role="alert"
        className="bg-white rounded-2xl border border-rose-200 shadow-sm p-6 text-center space-y-4 my-2"
      >
        <div className="w-12 h-12 rounded-xl bg-rose-50 text-[#BE123C] border border-rose-200 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>

        <div className="max-w-lg mx-auto space-y-1.5">
          <h2 className="text-sm sm:text-base font-bold text-[#4C0519]">
            {title}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            A falha foi registrada automaticamente para análise técnica. Você pode tentar
            recarregar apenas esta área sem perder o acesso ao restante do sistema.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={this.handleRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#BE123C] hover:bg-[#9F1239] rounded-lg shadow-sm transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Tentar novamente
          </button>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.location.reload();
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
          >
            Recarregar página
          </button>
        </div>
      </div>
    );
  }
}
