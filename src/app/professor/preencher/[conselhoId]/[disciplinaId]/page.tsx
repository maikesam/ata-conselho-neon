"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { fetchApi } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import { TeacherAtaData, RegistroAta, Aluno } from "@/types";
import { 
  ArrowLeft, 
  Save, 
  Check, 
  AlertCircle, 
  BookOpen, 
  GraduationCap, 
  Calendar, 
  Users, 
  CheckSquare, 
  Square 
} from "lucide-react";

export default function PreencherAtaPage() {
  const params = useParams();
  const router = useRouter();
  const conselhoId = params?.conselhoId as string;
  const disciplinaId = params?.disciplinaId as string;

  const [data, setData] = useState<TeacherAtaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  // Armazena as seleções locais por aluno: { [alunoId]: { dificuldade_aprendizagem, problema_atitude, ... } }
  const [marcacoes, setMarcacoes] = useState<{
    [alunoId: string]: {
      dificuldade_aprendizagem: boolean;
      problema_atitude: boolean;
      irregularidade_frequencia: boolean;
      media_abaixo_7: boolean;
    };
  }>({});

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      router.replace("/login");
      return;
    }
    carregar(user.id);
  }, [conselhoId, disciplinaId]);

  const carregar = async (userId: string) => {
    setLoading(true);
    const res = await fetchApi<TeacherAtaData>("GET_TEACHER_ATA", {
      conselhoId,
      disciplinaId,
      usuarioId: userId,
    });

    if (res.success && res.data) {
      setData(res.data);

      // Preenche as marcações existentes salvas anteriormente
      const mapaInicial: typeof marcacoes = {};
      const { alunos, registros } = res.data;

      alunos.forEach((aluno) => {
        const reg = registros.find((r) => String(r.aluno_id) === String(aluno.id));
        mapaInicial[aluno.id] = {
          dificuldade_aprendizagem: reg ? Number(reg.dificuldade_aprendizagem) === 1 : false,
          problema_atitude: reg ? Number(reg.problema_atitude) === 1 : false,
          irregularidade_frequencia: reg ? Number(reg.irregularidade_frequencia) === 1 : false,
          media_abaixo_7: reg ? Number(reg.media_abaixo_7) === 1 : false,
        };
      });

      setMarcacoes(mapaInicial);
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao carregar dados da turma." });
    }
    setLoading(false);
  };

  const handleToggle = (
    alunoId: string,
    campo: "dificuldade_aprendizagem" | "problema_atitude" | "irregularidade_frequencia" | "media_abaixo_7"
  ) => {
    setMarcacoes((prev) => ({
      ...prev,
      [alunoId]: {
        ...prev[alunoId],
        [campo]: !prev[alunoId]?.[campo],
      },
    }));
  };

  const handleMarcarTodosColuna = (
    campo: "dificuldade_aprendizagem" | "problema_atitude" | "irregularidade_frequencia" | "media_abaixo_7"
  ) => {
    if (!data) return;
    // Se todos já estão marcados, desmarca; caso contrário, marca todos
    const todosMarcados = data.alunos.every((a) => marcacoes[a.id]?.[campo]);
    const novoValor = !todosMarcados;

    setMarcacoes((prev) => {
      const copy = { ...prev };
      data.alunos.forEach((a) => {
        copy[a.id] = {
          ...copy[a.id],
          [campo]: novoValor,
        };
      });
      return copy;
    });
  };

  const handleSalvar = async () => {
    const user = getStoredUser();
    if (!user || !data) return;

    setSalvando(true);
    setMsg(null);

    // Constrói array de registros para envio em lote
    const registrosParaSalvar: Partial<RegistroAta>[] = data.alunos.map((a) => {
      const m = marcacoes[a.id] || {
        dificuldade_aprendizagem: false,
        problema_atitude: false,
        irregularidade_frequencia: false,
        media_abaixo_7: false,
      };

      return {
        aluno_id: a.id,
        conselho_id: conselhoId,
        disciplina_id: disciplinaId,
        usuario_id: user.id,
        dificuldade_aprendizagem: m.dificuldade_aprendizagem ? 1 : 0,
        problema_atitude: m.problema_atitude ? 1 : 0,
        irregularidade_frequencia: m.irregularidade_frequencia ? 1 : 0,
        media_abaixo_7: m.media_abaixo_7 ? 1 : 0,
      };
    });

    const res = await fetchApi("SAVE_ATA_ENTRIES", {
      conselhoId,
      disciplinaId,
      usuarioId: user.id,
      registros: registrosParaSalvar,
    });

    if (res.success) {
      setMsg({ tipo: "ok", texto: "Seus apontamentos foram salvos com sucesso no Google Planilhas!" });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao salvar registros." });
    }
    setSalvando(false);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-8 h-8 border-4 border-sky-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Carregando alunos e registros...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-md mx-auto p-6 bg-white rounded-xl shadow-sm border border-slate-200 text-center">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
        <h2 className="text-base font-bold text-slate-800">Turma não encontrada</h2>
        <p className="text-xs text-slate-500 mt-1 mb-4">Verifique se você possui permissão para esta turma.</p>
        <button
          onClick={() => router.push("/professor")}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
        >
          Voltar para Minhas Turmas
        </button>
      </div>
    );
  }

  const { conselho, turma, disciplina, alunos } = data;

  return (
    <div className="space-y-6">
      {/* Barra de Título e Botão de Ação Sticky */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm sticky top-16 z-30 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/professor")}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
            title="Voltar para Minhas Turmas"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-slate-900">{turma?.nome || "Turma"}</h1>
              <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px] font-bold uppercase">
                {disciplina?.sigla || "-"} - {disciplina?.nome || "Disciplina"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {conselho?.titulo || "Conselho"} • Total de Estudantes: {alunos.length}
            </p>
          </div>
        </div>

        <button
          onClick={handleSalvar}
          disabled={salvando}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 active:bg-sky-900 rounded-lg shadow-sm hover:shadow transition disabled:opacity-50 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {salvando ? "Gravando no Sheets..." : "Salvar Registros"}
        </button>
      </div>

      {msg && (
        <div
          className={`p-4 rounded-xl text-xs flex items-center gap-3 ${
            msg.tipo === "ok" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {msg.tipo === "ok" ? <Check className="w-5 h-5 text-emerald-600 flex-shrink-0" /> : <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />}
          <span className="font-medium">{msg.texto}</span>
        </div>
      )}

      {/* Instruções para o Professor */}
      <div className="bg-sky-50 border border-sky-200 p-4 rounded-xl text-xs text-sky-900">
        <p className="font-semibold mb-1">Instruções de Preenchimento:</p>
        <p className="text-sky-800 leading-relaxed">
          Assinale com um clique nos checkboxes os alunos que apresentam cada um dos 4 critérios na sua disciplina (
          <strong>{disciplina?.sigla || "-"}</strong>). Ao finalizar, clique em <strong>&quot;Salvar Registros&quot;</strong> para registrar
          sua participação no Conselho de Classe.
        </p>
      </div>

      {/* Tabela de Preenchimento */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-200 uppercase text-[10px]">
              <tr>
                <th className="px-3 py-3 text-center w-12 border-r border-slate-200">Nº</th>
                <th className="px-4 py-3 min-w-[200px] border-r border-slate-200">Nome do Aluno</th>

                {/* Critério 1 */}
                <th className="px-3 py-2 text-center w-40 border-r border-slate-200 bg-sky-50/50">
                  <div className="leading-tight text-sky-950 font-bold">1. Dificuldades de Aprendizagem</div>
                  <button
                    type="button"
                    onClick={() => handleMarcarTodosColuna("dificuldade_aprendizagem")}
                    className="mt-1 text-[9px] text-sky-700 hover:underline font-normal block mx-auto"
                  >
                    Marcar/Desmarcar todos
                  </button>
                </th>

                {/* Critério 2 */}
                <th className="px-3 py-2 text-center w-40 border-r border-slate-200 bg-amber-50/50">
                  <div className="leading-tight text-amber-950 font-bold">2. Problemas de Atitude</div>
                  <button
                    type="button"
                    onClick={() => handleMarcarTodosColuna("problema_atitude")}
                    className="mt-1 text-[9px] text-amber-700 hover:underline font-normal block mx-auto"
                  >
                    Marcar/Desmarcar todos
                  </button>
                </th>

                {/* Critério 3 */}
                <th className="px-3 py-2 text-center w-40 border-r border-slate-200 bg-purple-50/50">
                  <div className="leading-tight text-purple-950 font-bold">3. Irregularidade na Frequência</div>
                  <button
                    type="button"
                    onClick={() => handleMarcarTodosColuna("irregularidade_frequencia")}
                    className="mt-1 text-[9px] text-purple-700 hover:underline font-normal block mx-auto"
                  >
                    Marcar/Desmarcar todos
                  </button>
                </th>

                {/* Critério 4 */}
                <th className="px-3 py-2 text-center w-40 bg-red-50/50">
                  <div className="leading-tight text-red-950 font-bold">4. Média Abaixo de 7,0</div>
                  <button
                    type="button"
                    onClick={() => handleMarcarTodosColuna("media_abaixo_7")}
                    className="mt-1 text-[9px] text-red-700 hover:underline font-normal block mx-auto"
                  >
                    Marcar/Desmarcar todos
                  </button>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {alunos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Nenhum aluno encontrado nesta turma.
                  </td>
                </tr>
              ) : (
                alunos.map((aluno, index) => {
                  const m = marcacoes[aluno.id] || {
                    dificuldade_aprendizagem: false,
                    problema_atitude: false,
                    irregularidade_frequencia: false,
                    media_abaixo_7: false,
                  };
                  const isEven = index % 2 === 0;

                  return (
                    <tr
                      key={aluno.id}
                      className={`transition ${isEven ? "bg-white" : "bg-slate-50/50"} hover:bg-sky-50/30`}
                    >
                      <td className="px-3 py-2 text-center font-bold text-slate-600 border-r border-slate-200">
                        {aluno.numero_chamada}
                      </td>
                      <td className="px-4 py-2 font-medium text-slate-900 border-r border-slate-200 whitespace-nowrap">
                        {aluno.nome_completo}
                      </td>

                      {/* Checkbox 1: Dificuldades */}
                      <td
                        onClick={() => handleToggle(aluno.id, "dificuldade_aprendizagem")}
                        className="px-3 py-2 text-center border-r border-slate-200 cursor-pointer select-none"
                      >
                        <div className="flex items-center justify-center">
                          {m.dificuldade_aprendizagem ? (
                            <div className="w-5 h-5 rounded bg-sky-600 flex items-center justify-center text-white shadow-sm">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded border-2 border-slate-300 hover:border-sky-400 bg-white" />
                          )}
                        </div>
                      </td>

                      {/* Checkbox 2: Atitude */}
                      <td
                        onClick={() => handleToggle(aluno.id, "problema_atitude")}
                        className="px-3 py-2 text-center border-r border-slate-200 cursor-pointer select-none"
                      >
                        <div className="flex items-center justify-center">
                          {m.problema_atitude ? (
                            <div className="w-5 h-5 rounded bg-amber-600 flex items-center justify-center text-white shadow-sm">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded border-2 border-slate-300 hover:border-amber-400 bg-white" />
                          )}
                        </div>
                      </td>

                      {/* Checkbox 3: Frequência */}
                      <td
                        onClick={() => handleToggle(aluno.id, "irregularidade_frequencia")}
                        className="px-3 py-2 text-center border-r border-slate-200 cursor-pointer select-none"
                      >
                        <div className="flex items-center justify-center">
                          {m.irregularidade_frequencia ? (
                            <div className="w-5 h-5 rounded bg-purple-600 flex items-center justify-center text-white shadow-sm">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded border-2 border-slate-300 hover:border-purple-400 bg-white" />
                          )}
                        </div>
                      </td>

                      {/* Checkbox 4: Média Abaixo de 7,0 */}
                      <td
                        onClick={() => handleToggle(aluno.id, "media_abaixo_7")}
                        className="px-3 py-2 text-center cursor-pointer select-none"
                      >
                        <div className="flex items-center justify-center">
                          {m.media_abaixo_7 ? (
                            <div className="w-5 h-5 rounded bg-red-600 flex items-center justify-center text-white shadow-sm">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded border-2 border-slate-300 hover:border-red-400 bg-white" />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Rodapé com Botão Salvar Registros */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            Lembre-se de salvar antes de sair da página.
          </span>
          <button
            onClick={handleSalvar}
            disabled={salvando}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg shadow-sm transition disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {salvando ? "Gravando no Sheets..." : "Salvar Registros"}
          </button>
        </div>
      </div>
    </div>
  );
}
