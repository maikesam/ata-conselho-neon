import React from "react";

interface Props {
  professores: {
    id: string;
    nome: string;
    email: string;
  }[];
}

export default function ProfessoresListaAta({ professores }: Props) {
  return (
    <div className="border border-slate-800 bg-white p-4 mb-6 avoid-break">
      <div className="bg-slate-800 text-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider -mx-4 -mt-4 mb-4">
        PROFESSORES PARTICIPANTES QUE PREENCHERAM A ATA
      </div>

      {professores.length === 0 ? (
        <p className="text-xs text-slate-500 italic py-2">
          Nenhum professor registrou apontamentos para este conselho até o momento.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
          {professores.map((prof) => (
            <div key={prof.id} className="border-b border-slate-400 pb-1 text-center">
              <div className="h-9"></div> {/* Espaço para rubrica / assinatura manual */}
              <p className="text-xs font-bold text-slate-900 uppercase truncate">
                {prof.nome}
              </p>
              <p className="text-[10px] text-slate-500">Docente</p>
            </div>
          ))}
        </div>
      )}

      {/* Espaço para Coordenação e Direção */}
      <div className="grid grid-cols-2 gap-8 mt-8 pt-4 border-t border-slate-200">
        <div className="text-center">
          <div className="border-t border-slate-800 pt-1 mx-8">
            <p className="text-xs font-bold uppercase text-slate-900">Coordenação Pedagógica</p>
          </div>
        </div>
        <div className="text-center">
          <div className="border-t border-slate-800 pt-1 mx-8">
            <p className="text-xs font-bold uppercase text-slate-900">Direção Escolar</p>
          </div>
        </div>
      </div>
    </div>
  );
}
