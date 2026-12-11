"use client";

import { useEffect, useState } from "react";
import { Calendar } from "lucide-react";

interface Props {
  value: string;
  anos: number[];
  onChange: (novoAno: string) => void;
  allLabel?: string;
  compact?: boolean;
  label?: string;
}

export default function AnoLetivoFilter({
  value,
  anos,
  onChange,
  allLabel = "Todos os anos",
  compact = false,
  label = "Ano Letivo",
}: Props) {
  const [anoCorrente, setAnoCorrente] = useState<number | null>(null);

  useEffect(() => {
    setAnoCorrente(new Date().getFullYear());
  }, []);

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white ${
        compact ? "px-2.5 py-1.5" : "px-3 py-1.5"
      } shadow-sm`}
    >
      <Calendar className="w-3.5 h-3.5 text-[#BE123C] flex-shrink-0" />
      <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide whitespace-nowrap">
        {label}:
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="text-xs font-bold text-slate-900 bg-transparent outline-none cursor-pointer pr-1 focus:text-[#BE123C]"
      >
        {anos.map((ano) => (
          <option key={ano} value={String(ano)}>
            {ano}
            {anoCorrente !== null && ano === anoCorrente ? " (Atual)" : ""}
          </option>
        ))}
        <option value="ALL">{allLabel}</option>
      </select>
    </div>
  );
}
