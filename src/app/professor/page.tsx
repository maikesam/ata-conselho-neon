"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import { Conselho, Disciplina, Permissao, Turma, Usuario } from "@/types";
import { BookOpen, Calendar, ArrowRight, AlertCircle, CheckCircle2, GraduationCap } from "lucide-react";

interface Atribuicao {
  conselho: Conselho;
  turma: Turma;
  disciplina: Disciplina;
}

export default function ProfessorDashboardPage() {
  const [user, setUser] = useState<Usuario | null>(null);
  const [atribuicoes, setAtribuicoes] = useState<Atribuicao[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const u = getStoredUser();
    setUser(u);
    if (u) {
      carregar(u.id);
    }
  }, []);

  const carregar = async (userId: string) => {
    setLoading(true);
    const res = await fetchApi<{
      conselhos: Conselho[];
      turmas: Turma[];
      disciplinas: Disciplina[];
      permissoes: Permissao[];
    }>("GET_INITIAL_DATA", { usuarioId: userId });

    if (res.success && res.data) {
      const { conselhos, turmas, disciplinas, permissoes } = res.data;

      // Filtra apenas as permissões liberadas para este professor
      const minhasPerms = (permissoes || []).filter(
        (p) =>
          String(p.usuario_id) === String(userId) &&
          (p.liberado === true || String(p.liberado).toUpperCase() === "TRUE")
      );

      const lista: Atribuicao[] = [];
      minhasPerms.forEach((p) => {
        const c = conselhos.find((item) => String(item.id) === String(p.conselho_id));
        const d = disciplinas.find((item) => String(item.id) === String(p.disciplina_id));
        if (c && d) {
          const t = turmas.find((item) => String(item.id) === String(c.turma_id));
          if (t) {
            lista.push({ conselho: c, turma: t, disciplina: d });
          }
        }
      });

      setAtribuicoes(lista);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="w-8 h-8 border-4 border-sky-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Banner do Docente */}
      <div className="bg-gradient-to-r from-sky-800 to-sky-950 rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-300 block mb-1">
            Portal do Professor
          </span>
          <h1 className="text-2xl font-bold tracking-tight">Olá, {user?.nome}</h1>
          <p className="text-sky-200 text-xs mt-1">
            Selecione uma turma e disciplina liberada abaixo para lançar os apontamentos dos seus alunos.
          </p>
        </div>

        <div className="bg-sky-900/80 px-4 py-2.5 rounded-xl border border-sky-600/40 text-right">
          <span className="text-[11px] text-sky-300 block">Turmas Liberadas</span>
          <span className="text-xl font-bold text-white">{atribuicoes.length}</span>
        </div>
      </div>

      {/* Lista de Atribuições Liberadas */}
      <div>
        <h2 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-sky-600" />
          Minhas Atribuições Liberadas para Preenchimento
        </h2>

        {atribuicoes.length === 0 ? (
          <div className="bg-white rounded-xl p-8 border border-slate-200 text-center shadow-sm">
            <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">Nenhuma liberação ativa</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              No momento você não possui turmas ou disciplinas liberadas pela Coordenação Pedagógica para preenchimento da Ata.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {atribuicoes.map((item, idx) => (
              <div
                key={`${item.conselho.id}_${item.disciplina.id}_${idx}`}
                className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col justify-between"
              >
                <div className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800">
                      {item.conselho.trimestre} / {item.conselho.ano}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 uppercase">
                      Sigla: {item.disciplina.sigla}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mb-1">{item.turma.nome}</h3>
                  <div className="flex items-center gap-2 text-xs text-slate-600 mb-3">
                    <BookOpen className="w-4 h-4 text-sky-600 flex-shrink-0" />
                    <span className="font-semibold text-slate-800">{item.disciplina.nome}</span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 border-t border-slate-100 pt-3">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Conselho: {item.conselho.titulo}</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-100">
                  <a
                    href={`/professor/preencher/${item.conselho.id}/${item.disciplina.id}`}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg shadow-sm transition"
                  >
                    <span>Lançar Apontamentos</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
