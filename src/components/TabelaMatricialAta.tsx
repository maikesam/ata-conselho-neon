import React from "react";
import { Aluno, Disciplina, RegistroAta } from "@/types";

interface Props {
  titulo: string;
  disciplinas: Disciplina[];
  alunos: Aluno[];
  registros: RegistroAta[];
  criterioKey: "dificuldade_aprendizagem" | "problema_atitude" | "irregularidade_frequencia" | "media_abaixo_7";
}

export default function TabelaMatricialAta({
  titulo,
  disciplinas,
  alunos,
  registros,
  criterioKey,
}: Props) {
  // Cria mapa para busca rápida O(1): key = `${aluno_id}_${disciplina_id}`
  const marcacoesMap = new Set<string>();
  registros.forEach((reg) => {
    if (Number(reg[criterioKey]) === 1) {
      marcacoesMap.add(`${reg.aluno_id}_${reg.disciplina_id}`);
    }
  });

  return (
    <div className="mb-6 avoid-break">
      <div className="bg-slate-800 text-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider border border-slate-800">
        {titulo}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-slate-700 text-[10px]">
          <thead>
            <tr className="bg-slate-100 text-slate-800">
              <th className="border border-slate-400 px-1.5 py-1 text-center w-8 font-bold">
                Nº
              </th>
              <th className="border border-slate-400 px-2 py-1 text-left min-w-[170px] font-bold">
                Nome do(a) Estudante
              </th>
              {disciplinas.map((disc) => (
                <th
                  key={disc.id}
                  title={disc.nome}
                  className="border border-slate-400 px-1 py-1 text-center w-8 font-bold whitespace-nowrap text-[9px] bg-slate-50"
                >
                  {disc.sigla}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {alunos.length === 0 ? (
              <tr>
                <td
                  colSpan={disciplinas.length + 2}
                  className="border border-slate-400 text-center py-3 text-slate-500 italic"
                >
                  Nenhum aluno cadastrado nesta turma.
                </td>
              </tr>
            ) : (
              alunos.map((aluno, index) => {
                const isEven = index % 2 === 0;
                return (
                  <tr
                    key={aluno.id}
                    className={isEven ? "bg-white" : "bg-slate-50/70"}
                  >
                    <td className="border border-slate-300 text-center font-bold px-1 py-0.5 text-slate-700">
                      {aluno.numero_chamada}
                    </td>
                    <td className="border border-slate-300 px-2 py-0.5 text-slate-900 font-medium whitespace-nowrap truncate max-w-[200px]">
                      {aluno.nome_completo}
                    </td>
                    {disciplinas.map((disc) => {
                      const foiMarcado = marcacoesMap.has(`${aluno.id}_${disc.id}`);
                      return (
                        <td
                          key={disc.id}
                          className={`border border-slate-300 text-center font-black px-0.5 py-0.5 ${
                            foiMarcado ? "text-slate-950 bg-amber-50/60 font-bold" : "text-transparent"
                          }`}
                        >
                          {foiMarcado ? "X" : "-"}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
