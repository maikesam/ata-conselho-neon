"use client";

import { useEffect, useState } from "react";
import { Aluno } from "@/types";
import { normalizarUrlFoto } from "@/lib/foto-url";
import { X, CameraOff, User } from "lucide-react";

interface Props {
  aluno: Aluno | null;
  turmaNome?: string;
  corPrimaria?: string;
  corPrimariaEscura?: string;
  onClose: () => void;
}

export function getInitials(nome: string): string {
  const parts = String(nome || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AlunoAvatar({
  nome,
  fotoUrl,
  sizeClass = "w-7 h-7 text-[10px]",
}: {
  nome: string;
  fotoUrl?: string | null;
  sizeClass?: string;
}) {
  const normalizedUrl = normalizarUrlFoto(fotoUrl).url;
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [normalizedUrl]);

  if (normalizedUrl && !imgError) {
    return (
      <img
        src={normalizedUrl}
        alt={nome}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-full object-cover border border-slate-200 flex-shrink-0 bg-slate-100`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} rounded-full bg-slate-200 text-slate-600 font-bold flex items-center justify-center flex-shrink-0`}
    >
      {getInitials(nome)}
    </span>
  );
}

export default function StudentPhotoModal({
  aluno,
  turmaNome,
  corPrimaria = "#BE123C",
  corPrimariaEscura = "#4C0519",
  onClose,
}: Props) {
  const [imgError, setImgError] = useState(false);
  const fotoUrl = normalizarUrlFoto(aluno?.foto_url).url;

  useEffect(() => {
    setImgError(false);
  }, [aluno?.id, fotoUrl]);

  useEffect(() => {
    if (!aluno) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [aluno, onClose]);

  if (!aluno) return null;

  const temFotoValida = Boolean(fotoUrl) && !imgError;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-photo-title"
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-sm w-full border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho com identidade visual */}
        <div
          className="px-4 py-3.5 text-white flex items-center justify-between gap-3"
          style={{ background: `linear-gradient(135deg, ${corPrimariaEscura}, ${corPrimaria})` }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-white/20 border border-white/25 flex items-center justify-center text-xs font-extrabold flex-shrink-0">
              {aluno.numero_chamada}
            </span>
            <div className="min-w-0">
              <h2
                id="student-photo-title"
                className="text-sm font-bold text-white leading-tight truncate"
              >
                {aluno.nome_completo}
              </h2>
              {turmaNome && (
                <p className="text-[11px] text-white/80 truncate">{turmaNome}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar visualização da foto"
            title="Fechar (Esc)"
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition cursor-pointer flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Área da Foto Ampliada */}
        <div className="p-5 flex flex-col items-center text-center space-y-4">
          {temFotoValida ? (
            <div className="w-64 h-64 sm:w-72 sm:h-72 rounded-2xl overflow-hidden border-2 border-slate-200 shadow-inner bg-slate-100">
              <img
                src={fotoUrl}
                alt={`Foto de ${aluno.nome_completo}`}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="w-64 h-64 sm:w-72 sm:h-72 rounded-2xl border-2 border-dashed border-rose-200 bg-rose-50/40 flex flex-col items-center justify-center gap-3 p-6">
              <div
                className="w-24 h-24 rounded-full text-white flex items-center justify-center text-3xl font-extrabold shadow-md"
                style={{ background: `linear-gradient(135deg, ${corPrimariaEscura}, ${corPrimaria})` }}
              >
                {getInitials(aluno.nome_completo)}
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-500 shadow-sm">
                <CameraOff className="w-3.5 h-3.5 text-slate-400" />
                <span>Sem foto cadastrada</span>
              </div>
            </div>
          )}

          <div className="w-full pt-2 border-t border-slate-100 flex items-center justify-between gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-medium truncate">
              <User className="w-3.5 h-3.5 text-[#BE123C] flex-shrink-0" />
              Chamada nº <strong className="text-slate-900">{aluno.numero_chamada}</strong>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg text-xs font-bold text-white shadow-sm hover:opacity-95 transition cursor-pointer"
              style={{ backgroundColor: corPrimaria }}
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
