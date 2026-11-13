import React from "react";
import { Aluno, Disciplina, RegistroAta } from "@/types";

interface Props {
  alunos: Aluno[];
  disciplinas: Disciplina[];
  registros: RegistroAta[];
}

export default function ResumoAutomaticoAta({ alunos, disciplinas, registros }: Props) {
  // Mapa de siglas por ID de disciplina
  const siglaMap = new Map<string, string>();
  disciplinas.forEach((d) => siglaMap.set(d.id, d.sigla));

  // Função auxiliar para agrupar apontamentos por critério
  const gerarResumoCriterio = (
    criterioKey: "dificuldade_aprendizagem" | "problema_atitude" | "irregularidade_frequencia" | "media_abaixo_7"
  ) => {
    // Mapa: aluno_id -> Set de siglas de disciplinas
    const alunoDisciplinasMap = new Map<string, Set<string>>();

    registros.forEach((reg) => {
      if (Number(reg[criterioKey]) === 1) {
        if (!alunoDisciplinasMap.has(reg.aluno_id)) {
          alunoDisciplinasMap.set(reg.aluno_id, new Set());
        }
        const sigla = siglaMap.get(reg.disciplina_id);
        if (sigla) {
          alunoDisciplinasMap.get(reg.aluno_id)!.add(sigla);
        }
      }
    });

    if (alunoDisciplinasMap.size === 0) {
      return "Nenhum estudante apontado nesta categoria.";
    }

    // Ordena os alunos por número de chamada
    const alunosApontados = alunos
      .filter((a) => alunoDisciplinasMap.has(a.id))
      .sort((a, b) => a.numero_chamada - b.numero_chamada);

    const partes = alunosApontados.map((aluno) => {
      const siglas = Array.from(alunoDisciplinasMap.get(aluno.id)!).join(", ");
      return `${aluno.numero_chamada}. ${aluno.nome_completo} (${siglas})`;
    });

    return partes.join("; ") + ".";
  };

  return (
    <div className="border border-slate-800 bg-white p-4 mb-6 avoid-break">
      <div className="bg-slate-800 text-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider -mx-4 -mt-4 mb-3">
        RESUMO CONSOLIDADO POR CATEGORIA (TEXTO CORRIDO)
      </div>

      <div className="space-y-3 text-xs leading-relaxed text-slate-800">
        <div>
          <span className="font-bold text-slate-900 block uppercase text-[11px] mb-0.5">
            1. Estudantes com Dificuldades na Aprendizagem:
          </span>
          <p className="pl-3 border-l-2 border-sky-600 text-slate-700">
            {gerarResumoCriterio("dificuldade_aprendizagem")}
          </p>
        </div>

        <div>
          <span className="font-bold text-slate-900 block uppercase text-[11px] mb-0.5">
            2. Estudantes com Problemas de Atitude e Indisciplina:
          </span>
          <p className="pl-3 border-l-2 border-amber-600 text-slate-700">
            {gerarResumoCriterio("problema_atitude")}
          </p>
        </div>

        <div>
          <span className="font-bold text-slate-900 block uppercase text-[11px] mb-0.5">
            3. Estudantes com Irregularidade na Frequência:
          </span>
          <p className="pl-3 border-l-2 border-purple-600 text-slate-700">
            {gerarResumoCriterio("irregularidade_frequencia")}
          </p>
        </div>

        <div>
          <span className="font-bold text-slate-900 block uppercase text-[11px] mb-0.5">
            4. Estudantes com Média Abaixo de 7,0:
          </span>
          <p className="pl-3 border-l-2 border-red-600 text-slate-700">
            {gerarResumoCriterio("media_abaixo_7")}
          </p>
        </div>
      </div>
    </div>
  );
}
