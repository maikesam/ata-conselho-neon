"use client";

import { useEffect, useState } from "react";
import { Info, X, GraduationCap, Calendar, Code2, Tag } from "lucide-react";
import { fetchApi, formatarData } from "@/lib/api";
import { useSettings } from "@/lib/settings";
import { SystemInfo } from "@/types";

export const FALLBACK_SYSTEM_INFO: SystemInfo = {
  id: "geral",
  nome_sistema: "Sistema de Ata do Conselho de Classe",
  descricao:
    "Plataforma integrada para lançamento de apontamentos pedagógicos, acompanhamento de turmas e emissão oficial da Ata do Conselho de Classe.",
  versao: "1.0.0",
  data_lancamento: "",
  desenvolvedor: "",
};

export function formatarDataLancamento(dataStr?: string | null): string {
  const raw = String(dataStr || "").trim();
  if (!raw) return "Não informada";
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(raw)) return raw;
  const formatted = formatarData(raw);
  return formatted && formatted !== "-" ? formatted : raw;
}

interface CardProps {
  info: Partial<SystemInfo>;
  corPrimaria?: string;
  corPrimariaEscura?: string;
}

export function AboutSystemCard({
  info,
  corPrimaria = "#BE123C",
  corPrimariaEscura = "#4C0519",
}: CardProps) {
  const nomeSistema =
    String(info.nome_sistema || "").trim() || FALLBACK_SYSTEM_INFO.nome_sistema;
  const descricao =
    String(info.descricao || "").trim() || FALLBACK_SYSTEM_INFO.descricao;
  const versaoRaw = String(info.versao || "").trim() || "1.0.0";
  const versao = versaoRaw.toLowerCase().startsWith("v")
    ? versaoRaw
    : `v${versaoRaw}`;
  const dataLancamento = formatarDataLancamento(info.data_lancamento);
  const desenvolvedor =
    String(info.desenvolvedor || "").trim() || "Não informado";

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden text-slate-800">
      {/* Cabeçalho institucional */}
      <div
        className="px-5 py-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{
          background: `linear-gradient(135deg, ${corPrimariaEscura}, ${corPrimaria})`,
        }}
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center flex-shrink-0 shadow-inner">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider font-semibold text-white/80 block">
              Informações do Sistema
            </span>
            <h3 className="text-base font-bold leading-snug text-white">
              {nomeSistema}
            </h3>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 self-start sm:self-center px-3 py-1 rounded-full text-xs font-bold bg-white/20 text-white border border-white/30 whitespace-nowrap">
          <Tag className="w-3.5 h-3.5" />
          {versao}
        </span>
      </div>

      {/* Corpo */}
      <div className="p-5 space-y-4">
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Sobre a Plataforma
          </span>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
            {descricao}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-[#BE123C] border border-rose-200 flex items-center justify-center flex-shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Data de Lançamento
              </span>
              <span className="text-xs sm:text-sm font-semibold text-slate-900 block truncate">
                {dataLancamento}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-[#4C0519] border border-rose-200 flex items-center justify-center flex-shrink-0">
              <Code2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Desenvolvedor / Responsável
              </span>
              <span className="text-xs sm:text-sm font-semibold text-slate-900 block break-words">
                {desenvolvedor}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ModalProps {
  compactMobile?: boolean;
}

export default function AboutSystemModal({ compactMobile = false }: ModalProps) {
  const config = useSettings();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<SystemInfo>(FALLBACK_SYSTEM_INFO);

  const abrirModal = async () => {
    setOpen(true);
    setLoading(true);
    try {
      const res = await fetchApi<SystemInfo>("GET_SYSTEM_INFO");
      if (res.success && (res.data || res.systemInfo)) {
        setInfo(res.data || res.systemInfo || FALLBACK_SYSTEM_INFO);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={abrirModal}
        title="Sobre o sistema"
        aria-label="Sobre o sistema"
        className={
          compactMobile
            ? "px-3 py-2 rounded-lg text-white/85 hover:bg-white/10 hover:text-white transition flex items-center gap-1.5 text-xs font-medium cursor-pointer whitespace-nowrap"
            : "px-2.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white transition flex items-center gap-1.5 text-xs font-medium cursor-pointer border border-white/15"
        }
      >
        <Info className="w-3.5 h-3.5" />
        <span className={compactMobile ? "inline" : "hidden sm:inline"}>Sobre</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4 text-slate-900"
          role="dialog"
          aria-modal="true"
          aria-label="Sobre o Sistema"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative w-full max-w-lg animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar janela Sobre"
              className="absolute top-3 right-3 z-10 p-1.5 rounded-lg bg-black/25 hover:bg-black/40 text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {loading ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 flex flex-col items-center justify-center gap-3 shadow-xl">
                <div
                  className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin"
                  style={{
                    borderColor: `${config.corPrimaria} transparent ${config.corPrimaria} ${config.corPrimaria}`,
                  }}
                />
                <span className="text-xs text-slate-500 font-medium">
                  Carregando informações do sistema...
                </span>
              </div>
            ) : (
              <AboutSystemCard
                info={info}
                corPrimaria={config.corPrimaria}
                corPrimariaEscura={config.corPrimariaEscura}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}
