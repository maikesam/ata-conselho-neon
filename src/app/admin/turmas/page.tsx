"use client";

import { useEffect, useRef, useState } from "react";
import { fetchApi } from "@/lib/api";
import { Turma, Aluno } from "@/types";
import { AlunoAvatar, getInitials } from "@/components/StudentPhotoModal";
import { normalizarUrlFoto } from "@/lib/foto-url";
import {
  Users,
  Plus,
  Trash2,
  Edit2,
  Check,
  AlertCircle,
  Camera,
  Upload,
  X,
  CheckCircle2,
  Images,
} from "lucide-react";

export default function TurmasPage() {
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [turmaSelecionada, setTurmaSelecionada] = useState<string | null>(null);

  const [form, setForm] = useState<{
    id?: string;
    nome: string;
    ano_letivo: number;
    etapa: string;
    alunosTexto: string;
  }>({
    nome: "",
    ano_letivo: 2026,
    etapa: "Ensino Médio",
    alunosTexto: "",
  });

  const [editando, setEditando] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  // Modal de edição de aluno / foto
  const [alunoEditando, setAlunoEditando] = useState<Aluno | null>(null);
  const [fotoUrlEdit, setFotoUrlEdit] = useState("");
  const [driveConvertido, setDriveConvertido] = useState(false);
  const [nomeAlunoEdit, setNomeAlunoEdit] = useState("");
  const [erroPreviewFoto, setErroPreviewFoto] = useState(false);
  const [salvandoAluno, setSalvandoAluno] = useState(false);
  const fileInputFotoRef = useRef<HTMLInputElement>(null);

  // Modal de importação de fotos em lote
  const [modalLoteAberto, setModalLoteAberto] = useState(false);
  const [loteTurmaScope, setLoteTurmaScope] = useState<string>("CURRENT");
  const [loteTexto, setLoteTexto] = useState("");
  const [importandoLote, setImportandoLote] = useState(false);
  const [resultadoLote, setResultadoLote] = useState<{
    atualizados: number;
    totalLinhas: number;
    naoEncontrados: string[];
  } | null>(null);

  useEffect(() => {
    carregar();
  }, []);

  useEffect(() => {
    setErroPreviewFoto(false);
  }, [fotoUrlEdit]);

  const carregar = async () => {
    setLoading(true);
    const res = await fetchApi<{ turmas: Turma[]; alunos: Aluno[] }>("GET_INITIAL_DATA");
    if (res.success && res.data) {
      setTurmas(res.data.turmas || []);
      setAlunos(res.data.alunos || []);
      if (!turmaSelecionada && (res.data.turmas?.length || 0) > 0) {
        setTurmaSelecionada(res.data.turmas[0].id);
      }
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nome) {
      setMsg({ tipo: "erro", texto: "Informe o nome da turma." });
      return;
    }

    setSalvando(true);
    setMsg(null);

    // Converte a lista de alunos colada em texto em array de objetos com número de chamada automático
    const linhas = form.alunosTexto
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    // Preserva IDs dos alunos já cadastrados quando editando a turma para não perder vínculos na Ata
    const alunosExistentesDaTurma = form.id
      ? alunos.filter((a) => String(a.turma_id) === String(form.id))
      : [];
    const idsUsados = new Set<string>();

    const alunosArray = linhas.map((nome, idx) => {
      const nomeLimpo = nome.replace(/^\d+[\.\-\s]+/, "").trim(); // Limpa números no início se o usuário já tiver colado com número
      const nomeNorm = nomeLimpo.toLowerCase();
      const matchExistente = alunosExistentesDaTurma.find(
        (a) => !idsUsados.has(a.id) && a.nome_completo.trim().toLowerCase() === nomeNorm
      );
      if (matchExistente) {
        idsUsados.add(matchExistente.id);
      }
      return {
        id: matchExistente?.id,
        numero_chamada: idx + 1,
        nome_completo: nomeLimpo,
        foto_url: matchExistente?.foto_url || undefined,
      };
    });

    const turmaPayload = {
      id: form.id,
      nome: form.nome.trim(),
      ano_letivo: Number(form.ano_letivo),
      etapa: form.etapa.trim(),
    };

    const res = await fetchApi("SAVE_TURMA", {
      turma: turmaPayload,
      alunos: alunosArray,
    });

    if (res.success) {
      setMsg({ tipo: "ok", texto: editando ? "Turma atualizada!" : "Turma e alunos cadastrados com sucesso!" });
      setForm({
        nome: "",
        ano_letivo: 2026,
        etapa: "Ensino Médio",
        alunosTexto: "",
      });
      setEditando(false);
      await carregar();
      if (res.turmaId) setTurmaSelecionada(res.turmaId);
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao salvar turma." });
    }
    setSalvando(false);
  };

  const handleEditar = (t: Turma) => {
    const alunosDaTurma = alunos
      .filter((a) => a.turma_id === t.id)
      .sort((a, b) => a.numero_chamada - b.numero_chamada);

    const textoAlunos = alunosDaTurma.map((a) => a.nome_completo).join("\n");

    setForm({
      id: t.id,
      nome: t.nome,
      ano_letivo: t.ano_letivo,
      etapa: t.etapa,
      alunosTexto: textoAlunos,
    });
    setEditando(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExcluir = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir esta turma e todos os seus alunos?")) return;
    const res = await fetchApi("DELETE_TURMA", { id });
    if (res.success) {
      setMsg({ tipo: "ok", texto: "Turma removida com sucesso!" });
      carregar();
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao excluir turma." });
    }
  };

  const alunosExibidos = alunos
    .filter((a) => a.turma_id === turmaSelecionada)
    .sort((a, b) => a.numero_chamada - b.numero_chamada);

  const turmaAtual = turmas.find((t) => t.id === turmaSelecionada);

  const abrirModalFotoAluno = (aluno: Aluno) => {
    setAlunoEditando(aluno);
    setNomeAlunoEdit(aluno.nome_completo);
    const norm = normalizarUrlFoto(aluno.foto_url || "");
    setFotoUrlEdit(norm.url || aluno.foto_url || "");
    setDriveConvertido(norm.converted);
    setErroPreviewFoto(false);
  };

  const handleFotoUrlChange = (rawValue: string) => {
    const norm = normalizarUrlFoto(rawValue);
    if (norm.isGoogleDrive) {
      setFotoUrlEdit(norm.url);
      setDriveConvertido(true);
    } else {
      setFotoUrlEdit(rawValue);
      setDriveConvertido(false);
    }
    setErroPreviewFoto(false);
  };

  const handleImportarFotosLote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loteTexto.trim()) return;

    setImportandoLote(true);
    setResultadoLote(null);
    const targetTurmaId =
      loteTurmaScope === "CURRENT" ? turmaSelecionada || undefined : "ALL";

    const res = await fetchApi<{
      atualizados: number;
      totalLinhas: number;
      naoEncontrados: string[];
    }>("IMPORT_FOTOS_LOTE", {
      turmaId: targetTurmaId,
      texto: loteTexto,
    });

    if (res.success && res.data) {
      setResultadoLote(res.data);
      await carregar();
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao importar fotos em lote." });
    }
    setImportandoLote(false);
  };

  const handleUploadFotoAluno = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMsg({ tipo: "erro", texto: "Selecione uma imagem válida (PNG, JPG, WebP)." });
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const MAX_SIZE = 360;
        let w = img.width;
        let h = img.height;
        if (w > MAX_SIZE || h > MAX_SIZE) {
          const ratio = Math.min(MAX_SIZE / w, MAX_SIZE / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL("image/jpeg", 0.85);
          setFotoUrlEdit(compressed);
        } else {
          setFotoUrlEdit(result);
        }
        setErroPreviewFoto(false);
      };
      img.onerror = () => {
        setFotoUrlEdit(result);
        setErroPreviewFoto(false);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSalvarAlunoFoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alunoEditando) return;
    if (!nomeAlunoEdit.trim()) {
      setMsg({ tipo: "erro", texto: "O nome do aluno não pode ficar vazio." });
      return;
    }

    setSalvandoAluno(true);
    const res = await fetchApi("SAVE_ALUNO", {
      data: {
        id: alunoEditando.id,
        turma_id: alunoEditando.turma_id,
        numero_chamada: alunoEditando.numero_chamada,
        nome_completo: nomeAlunoEdit.trim(),
        foto_url: fotoUrlEdit.trim(),
      },
    });

    if (res.success) {
      setAlunos((prev) =>
        prev.map((a) =>
          a.id === alunoEditando.id
            ? { ...a, nome_completo: nomeAlunoEdit.trim(), foto_url: fotoUrlEdit.trim() }
            : a
        )
      );
      setMsg({ tipo: "ok", texto: `Dados/foto de ${nomeAlunoEdit.trim()} atualizados com sucesso!` });
      setAlunoEditando(null);
    } else {
      setMsg({ tipo: "erro", texto: res.message || "Erro ao salvar foto do aluno." });
    }
    setSalvandoAluno(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Turmas e Alunos</h1>
        <p className="text-xs text-slate-500">
          Cadastre as turmas escolares e importe a lista nominal com números de chamada para as Atas.
        </p>
      </div>

      {msg && (
        <div
          className={`p-3.5 rounded-lg text-xs flex items-center gap-2 ${
            msg.tipo === "ok" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {msg.tipo === "ok" ? <Check className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-red-600" />}
          <span>{msg.texto}</span>
        </div>
      )}

      {/* Formulário de Turma com Importação em Lote de Alunos */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
          {editando ? <Edit2 className="w-4 h-4 text-amber-600" /> : <Plus className="w-4 h-4 text-sky-600" />}
          {editando ? "Editar Turma e Lista de Alunos" : "Cadastrar Nova Turma com Alunos"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nome da Turma</label>
              <input
                type="text"
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                placeholder="Ex: 1ª Série A - Ensino Médio"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ano Letivo</label>
              <input
                type="number"
                value={form.ano_letivo}
                onChange={(e) => setForm({ ...form, ano_letivo: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Etapa / Nível</label>
              <input
                type="text"
                value={form.etapa}
                onChange={(e) => setForm({ ...form, etapa: e.target.value })}
                placeholder="Ex: Ensino Médio"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Lista de Alunos (Cole um nome por linha):
              </label>
              <span className="text-[11px] text-slate-400">
                O número de chamada de 1 a N será gerado automaticamente pela ordem das linhas.
              </span>
            </div>
            <textarea
              rows={6}
              value={form.alunosTexto}
              onChange={(e) => setForm({ ...form, alunosTexto: e.target.value })}
              placeholder={`Ana Clara de Oliveira\nBruno dos Santos Lima\nCarlos Eduardo Rocha\nDaniela Ferreira Pinto...`}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-100 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            {editando && (
              <button
                type="button"
                onClick={() => {
                  setEditando(false);
                  setForm({ nome: "", ano_letivo: 2026, etapa: "Ensino Médio", alunosTexto: "" });
                }}
                className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              disabled={salvando}
              className="px-4 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg shadow-sm transition disabled:opacity-50"
            >
              {salvando ? "Salvando..." : editando ? "Atualizar Turma & Alunos" : "Salvar Turma & Alunos"}
            </button>
          </div>
        </form>
      </div>

      {/* Grid com Lista de Turmas e Alunos da Turma Selecionada */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Coluna 1: Lista de Turmas */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden lg:col-span-1">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-700 uppercase">
            Turmas ({turmas.length})
          </div>
          <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
            {turmas.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">Nenhuma turma cadastrada.</div>
            ) : (
              turmas.map((t) => {
                const count = alunos.filter((a) => a.turma_id === t.id).length;
                const isSelected = turmaSelecionada === t.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => setTurmaSelecionada(t.id)}
                    className={`p-3 flex items-center justify-between cursor-pointer transition ${
                      isSelected ? "bg-sky-50 border-l-4 border-sky-600" : "hover:bg-slate-50"
                    }`}
                  >
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{t.nome}</h4>
                      <p className="text-[11px] text-slate-500">
                        {t.ano_letivo} • {count} alunos
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditar(t);
                        }}
                        className="p-1 text-slate-400 hover:text-sky-700"
                        title="Editar"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleExcluir(t.id);
                        }}
                        className="p-1 text-slate-400 hover:text-red-700"
                        title="Excluir"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Coluna 2: Alunos da Turma Selecionada */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden lg:col-span-2">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-xs text-slate-700 uppercase">
              Lista Nominal: {turmaAtual?.nome || "Selecione uma turma"} ({alunosExibidos.length} estudantes)
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setResultadoLote(null);
                  setLoteTexto("");
                  setLoteTurmaScope(turmaSelecionada ? "CURRENT" : "ALL");
                  setModalLoteAberto(true);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#BE123C] bg-rose-50 hover:bg-rose-100 border border-rose-200 transition cursor-pointer"
              >
                <Images className="w-3.5 h-3.5" />
                Importar Fotos em Lote
              </button>
              <span className="hidden sm:inline text-[11px] text-slate-500 font-medium">Ordem de Chamada</span>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] sticky top-0">
                <tr>
                  <th className="px-4 py-2 text-center w-12">Nº</th>
                  <th className="px-4 py-2">Nome Completo do Aluno</th>
                  <th className="px-4 py-2 text-right w-28">Foto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alunosExibidos.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-slate-500">
                      Nenhum aluno cadastrado nesta turma. Edite a turma acima para colar a lista.
                    </td>
                  </tr>
                ) : (
                  alunosExibidos.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="px-4 py-1.5 text-center font-bold text-slate-600 bg-slate-50 w-12">
                        {a.numero_chamada}
                      </td>
                      <td className="px-4 py-1.5 font-medium text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <AlunoAvatar nome={a.nome_completo} fotoUrl={a.foto_url} />
                          <span>{a.nome_completo}</span>
                        </div>
                      </td>
                      <td className="px-4 py-1.5 text-right">
                        <button
                          type="button"
                          onClick={() => abrirModalFotoAluno(a)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-[#BE123C] border border-slate-200 hover:border-rose-200 transition cursor-pointer"
                        >
                          <Camera className="w-3 h-3" />
                          {a.foto_url ? "Editar Foto" : "Add Foto"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal de Cadastro / Edição da Foto do Aluno */}
      {alunoEditando && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setAlunoEditando(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#4C0519] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <Camera className="w-4 h-4 flex-shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold truncate">Foto e Dados do Aluno</h3>
                  <p className="text-[11px] text-white/75 truncate">
                    Nº {alunoEditando.numero_chamada} • {turmaAtual?.nome || ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAlunoEditando(null)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSalvarAlunoFoto} className="p-5 space-y-4">
              {/* Pré-visualização */}
              <div className="flex flex-col items-center gap-2">
                {(() => {
                  const previewUrl = normalizarUrlFoto(fotoUrlEdit).url || fotoUrlEdit.trim();
                  return previewUrl && !erroPreviewFoto ? (
                    <div className="w-32 h-32 rounded-2xl overflow-hidden border-2 border-slate-200 shadow-sm bg-slate-100">
                      <img
                        src={previewUrl}
                        alt={nomeAlunoEdit}
                        referrerPolicy="no-referrer"
                        onError={() => setErroPreviewFoto(true)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center gap-1.5">
                      <span className="w-14 h-14 rounded-full bg-[#4C0519] text-white font-extrabold text-lg flex items-center justify-center">
                        {getInitials(nomeAlunoEdit)}
                      </span>
                      <span className="text-[10px] text-slate-400">Sem foto</span>
                    </div>
                  );
                })()}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome Completo
                </label>
                <input
                  type="text"
                  value={nomeAlunoEdit}
                  onChange={(e) => setNomeAlunoEdit(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#BE123C] outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  URL da Foto (opcional — aceita link do Google Drive)
                </label>
                <input
                  type="text"
                  value={fotoUrlEdit.startsWith("data:") ? "Imagem carregada via upload" : fotoUrlEdit}
                  disabled={fotoUrlEdit.startsWith("data:")}
                  onChange={(e) => handleFotoUrlChange(e.target.value)}
                  placeholder="https://drive.google.com/file/d/... ou URL direta"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#BE123C] outline-none disabled:bg-slate-100 disabled:text-slate-500"
                />
                {driveConvertido && (
                  <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Link do Google Drive convertido automaticamente
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputFotoRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleUploadFotoAluno}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputFotoRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Enviar Arquivo
                </button>
                {fotoUrlEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setFotoUrlEdit("");
                      setDriveConvertido(false);
                      setErroPreviewFoto(false);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Limpar Foto
                  </button>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAlunoEditando(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoAluno}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#BE123C] hover:bg-[#9f0f32] rounded-lg shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {salvandoAluno ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Importação de Fotos em Lote */}
      {modalLoteAberto && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalLoteAberto(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#4C0519] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <Images className="w-4 h-4 flex-shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold truncate">Importar Fotos em Lote</h3>
                  <p className="text-[11px] text-white/75 truncate">
                    Links do Google Drive são convertidos automaticamente.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalLoteAberto(false)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleImportarFotosLote} className="p-5 space-y-4">
              {turmaAtual && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Escopo da Associação
                  </label>
                  <select
                    value={loteTurmaScope}
                    onChange={(e) => setLoteTurmaScope(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-[#BE123C] outline-none"
                  >
                    <option value="CURRENT">
                      Somente turma selecionada ({turmaAtual.nome})
                    </option>
                    <option value="ALL">Todas as turmas (por ID ou Nome completo)</option>
                  </select>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Linhas (`MATRICULA;LINK` ou `NOME_DO_ALUNO;LINK`)
                  </label>
                  <span className="text-[10px] text-slate-400">1 aluno por linha</span>
                </div>
                <textarea
                  rows={7}
                  value={loteTexto}
                  onChange={(e) => setLoteTexto(e.target.value)}
                  placeholder={`Ana Clara de Oliveira;https://drive.google.com/file/d/1AbCDef.../view?usp=sharing\n2;https://drive.google.com/open?id=9XyZ123...\naln_123;/alunos/foto.jpg`}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:border-[#BE123C] outline-none"
                  required
                />
              </div>

              {resultadoLote && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      {resultadoLote.atualizados} aluno(s) atualizado(s)
                    </span>
                    <span className="text-[11px] text-slate-500">
                      de {resultadoLote.totalLinhas} linha(s)
                    </span>
                  </div>

                  {resultadoLote.naoEncontrados.length > 0 && (
                    <div className="pt-2 border-t border-slate-200">
                      <p className="font-semibold text-amber-800 text-[11px] mb-1">
                        Não encontrados / inválidos ({resultadoLote.naoEncontrados.length}):
                      </p>
                      <ul className="max-h-28 overflow-y-auto text-[11px] text-slate-600 list-disc pl-4 space-y-0.5 font-mono">
                        {resultadoLote.naoEncontrados.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalLoteAberto(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  disabled={importandoLote || !loteTexto.trim()}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#BE123C] hover:bg-[#9f0f32] rounded-lg shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {importandoLote ? "Importando..." : "Importar Fotos"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
