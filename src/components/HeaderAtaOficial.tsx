import React from "react";
import { Conselho, Turma } from "@/types";
import { formatarData } from "@/lib/api";
import { useSettings } from "@/lib/settings";

interface Props {
  conselho: Conselho;
  turma?: Turma | null;
}

export default function HeaderAtaOficial({ conselho, turma }: Props) {
  const dataFormatada = formatarData(conselho.data_reuniao);
  const config = useSettings();

  return (
    <div className="border border-slate-800 bg-white p-4 mb-4 text-slate-900">
      <div className="flex items-center justify-between pb-3 border-b border-slate-300 gap-4">
        {/* Logo Canto Superior Esquerdo */}
        <div className="w-28 h-16 flex items-center justify-center flex-shrink-0">
          {config.logoEsquerdaUrl ? (
            <img
              src={config.logoEsquerdaUrl}
              alt="Logo Esquerda"
              className="max-h-16 max-w-28 object-contain"
            />
          ) : (
            <div className="w-20 h-14 border border-dashed border-slate-300 rounded flex items-center justify-center text-[9px] text-slate-400 text-center p-1 no-print">
              Logo Esquerdo
            </div>
          )}
        </div>

        {/* Textos Institucionais Centrais */}
        <div className="text-center flex-1">
          <h2 className="text-[11px] font-semibold tracking-wider uppercase text-slate-700">
            {config.subtituloEscola || "SECRETARIA DE ESTADO DE EDUCAÇÃO"}
          </h2>
          <h3 className="text-xs font-bold tracking-tight uppercase text-slate-800">
            {config.nomeEscola || "UNIDADE ESCOLAR"}
          </h3>
          <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 uppercase mt-1">
            ATA DO CONSELHO DE CLASSE
          </h1>
        </div>

        {/* Logo Canto Superior Direito */}
        <div className="w-28 h-16 flex items-center justify-center flex-shrink-0">
          {config.logoDireitaUrl ? (
            <img
              src={config.logoDireitaUrl}
              alt="Logo Direita"
              className="max-h-16 max-w-28 object-contain"
            />
          ) : (
            <div className="w-20 h-14 border border-dashed border-slate-300 rounded flex items-center justify-center text-[9px] text-slate-400 text-center p-1 no-print">
              Logo Direito
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 text-xs">
        <div className="border border-slate-200 p-2 bg-slate-50">
          <span className="block text-[10px] text-slate-500 font-bold uppercase">Ano Letivo</span>
          <span className="font-bold text-slate-800 text-sm">{conselho.ano}</span>
        </div>
        <div className="border border-slate-200 p-2 bg-slate-50">
          <span className="block text-[10px] text-slate-500 font-bold uppercase">Período / Etapa</span>
          <span className="font-bold text-slate-800 text-sm">{conselho.trimestre}</span>
        </div>
        <div className="border border-slate-200 p-2 bg-slate-50">
          <span className="block text-[10px] text-slate-500 font-bold uppercase">Turma</span>
          <span className="font-bold text-slate-800 text-sm">{turma?.nome || "Turma não encontrada"}</span>
        </div>
        <div className="border border-slate-200 p-2 bg-slate-50">
          <span className="block text-[10px] text-slate-500 font-bold uppercase">Data da Reunião</span>
          <span className="font-bold text-slate-800 text-sm">{dataFormatada}</span>
        </div>
      </div>
    </div>
  );
}
