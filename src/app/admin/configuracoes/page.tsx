"use client";

import { useEffect, useState, useRef } from "react";
import { 
  useSettings, 
  saveStoredSettings, 
  CONFIG_PADRAO, 
  TEMAS_PREDEFINIDOS, 
  generateDarkerColor 
} from "@/lib/settings";
import { fetchApi } from "@/lib/api";
import { getStoredUser, setStoredUser } from "@/lib/auth";
import { AppConfig, Usuario } from "@/types";
import { 
  Palette, 
  Image as ImageIcon, 
  Key, 
  Upload, 
  Trash2, 
  Eye, 
  EyeOff, 
  Check, 
  AlertCircle, 
  RefreshCw, 
  Sparkles, 
  Copy, 
  Sliders, 
  Building, 
  ShieldCheck, 
  ArrowRight,
  FileCheck,
  CheckCircle2
} from "lucide-react";

export default function ConfiguracoesPage() {
  const currentConfig = useSettings();
  const [activeTab, setActiveTab] = useState<"logos" | "cores" | "senhas">("logos");

  // Estados de Configuração Visual
  const [nomeEscola, setNomeEscola] = useState(currentConfig.nomeEscola || "");
  const [subtituloEscola, setSubtituloEscola] = useState(currentConfig.subtituloEscola || "");
  const [logoEsquerda, setLogoEsquerda] = useState(currentConfig.logoEsquerdaUrl || "");
  const [logoDireita, setLogoDireita] = useState(currentConfig.logoDireitaUrl || "");
  
  // Estados do Seletor de Cores
  const [corPrimaria, setCorPrimaria] = useState(currentConfig.corPrimaria || "#0284c7");
  const [corPrimariaEscura, setCorPrimariaEscura] = useState(currentConfig.corPrimariaEscura || "#0c4a6e");
  const [autoDark, setAutoDark] = useState(true);

  // Estados de Notificação
  const [alerta, setAlerta] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  // Estados de Usuários & Senhas
  const [currentUser, setCurrentUser] = useState<Usuario | null>(null);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [carregandoUsuarios, setCarregandoUsuarios] = useState(false);

  // Minha Senha
  const [minhaSenhaAtual, setMinhaSenhaAtual] = useState("");
  const [minhaNovaSenha, setMinhaNovaSenha] = useState("");
  const [minhaConfirmaSenha, setMinhaConfirmaSenha] = useState("");
  const [verMinhaSenha, setVerMinhaSenha] = useState(false);
  const [salvandoMinhaSenha, setSalvandoMinhaSenha] = useState(false);

  // Senha de Outros Usuários
  const [usuarioSelecionadoId, setUsuarioSelecionadoId] = useState("");
  const [buscaUsuario, setBuscaUsuario] = useState("");
  const [novaSenhaOutro, setNovaSenhaOutro] = useState("");
  const [verNovaSenhaOutro, setVerNovaSenhaOutro] = useState(false);
  const [salvandoOutraSenha, setSalvandoOutraSenha] = useState(false);
  const [senhaCopiada, setSenhaCopiada] = useState(false);

  // Refs para inputs de arquivo
  const fileInputEsquerdaRef = useRef<HTMLInputElement>(null);
  const fileInputDireitaRef = useRef<HTMLInputElement>(null);

  // Carregar dados iniciais
  useEffect(() => {
    setCurrentUser(getStoredUser());
    carregarUsuarios();
  }, []);

  // Sincronizar estados com as configurações salvas
  useEffect(() => {
    setNomeEscola(currentConfig.nomeEscola || "");
    setSubtituloEscola(currentConfig.subtituloEscola || "");
    setLogoEsquerda(currentConfig.logoEsquerdaUrl || "");
    setLogoDireita(currentConfig.logoDireitaUrl || "");
    setCorPrimaria(currentConfig.corPrimaria || "#0284c7");
    setCorPrimariaEscura(currentConfig.corPrimariaEscura || "#0c4a6e");
  }, [currentConfig]);

  const carregarUsuarios = async () => {
    setCarregandoUsuarios(true);
    try {
      const res = await fetchApi<{ usuarios: Usuario[] }>("GET_INITIAL_DATA");
      if (res.success && res.data?.usuarios) {
        setUsuarios(res.data.usuarios);
        if (res.data.usuarios.length > 0 && !usuarioSelecionadoId) {
          // Seleciona um professor padrão se houver
          const prof = res.data.usuarios.find(u => u.perfil === "PROFESSOR") || res.data.usuarios[0];
          setUsuarioSelecionadoId(prof.id);
        }
      }
    } catch {
      // Ignora falha silenciosa no carregamento inicial
    } finally {
      setCarregandoUsuarios(false);
    }
  };

  // Processa arquivo de imagem com compressão inteligente em canvas
  const processarArquivoImagem = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith("image/")) {
        reject(new Error("Selecione um arquivo de imagem válido (PNG, JPG, SVG, WebP)."));
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (file.type === "image/svg+xml") {
          resolve(result);
          return;
        }

        const img = new Image();
        img.onload = () => {
          const MAX_W = 400;
          const MAX_H = 260;
          let w = img.width;
          let h = img.height;

          if (w > MAX_W || h > MAX_H) {
            const ratio = Math.min(MAX_W / w, MAX_H / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }

          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(result);
            return;
          }

          ctx.drawImage(img, 0, 0, w, h);
          const isTransparent = file.type === "image/png" || file.type === "image/webp";
          const compressed = canvas.toDataURL(isTransparent ? "image/png" : "image/jpeg", 0.9);
          resolve(compressed);
        };
        img.onerror = () => resolve(result);
        img.src = result;
      };
      reader.onerror = () => reject(new Error("Erro ao ler o arquivo de imagem."));
      reader.readAsDataURL(file);
    });
  };

  // Upload Logo Esquerda
  const handleUploadLogoEsquerda = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await processarArquivoImagem(file);
      setLogoEsquerda(dataUrl);
      setAlerta({ tipo: "ok", texto: "Logo esquerdo carregado! Clique em 'Salvar Configurações' para aplicar." });
    } catch (err: any) {
      setAlerta({ tipo: "erro", texto: err?.message || "Erro ao processar imagem." });
    }
  };

  // Upload Logo Direita
  const handleUploadLogoDireita = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await processarArquivoImagem(file);
      setLogoDireita(dataUrl);
      setAlerta({ tipo: "ok", texto: "Logo direito carregado! Clique em 'Salvar Configurações' para aplicar." });
    } catch (err: any) {
      setAlerta({ tipo: "erro", texto: err?.message || "Erro ao processar imagem." });
    }
  };

  // Salvar Identidade do Relatório (Logos e Nomes)
  const handleSalvarLogosERelatorio = () => {
    const novaConfig: AppConfig = {
      ...currentConfig,
      nomeEscola: nomeEscola.trim(),
      subtituloEscola: subtituloEscola.trim(),
      logoEsquerdaUrl: logoEsquerda.trim(),
      logoDireitaUrl: logoDireita.trim(),
    };

    saveStoredSettings(novaConfig);
    setAlerta({ tipo: "ok", texto: "Identidade visual do relatório salva com sucesso!" });
    setTimeout(() => setAlerta(null), 4000);
  };

  // Mudança de Cor Primária pelo Seletor
  const handleCorPrimariaChange = (novaCor: string) => {
    setCorPrimaria(novaCor);
    if (autoDark) {
      const escurecida = generateDarkerColor(novaCor, 35);
      setCorPrimariaEscura(escurecida);
    }
  };

  // Aplicar Tema Pré-definido
  const handleSelecionarTema = (tema: typeof TEMAS_PREDEFINIDOS[0]) => {
    setCorPrimaria(tema.corPrimaria);
    setCorPrimariaEscura(tema.corPrimariaEscura);
    setAutoDark(false);
  };

  // Salvar Cores do Sistema
  const handleSalvarCores = () => {
    const novaConfig: AppConfig = {
      ...currentConfig,
      corPrimaria,
      corPrimariaEscura,
      temaNome: "Personalizado",
    };

    saveStoredSettings(novaConfig);
    setAlerta({ tipo: "ok", texto: "Nova cor do sistema aplicada com sucesso em toda a interface!" });
    setTimeout(() => setAlerta(null), 4000);
  };

  // Restaurar Cores Padrão
  const handleRestaurarCoresPadrao = () => {
    setCorPrimaria(CONFIG_PADRAO.corPrimaria);
    setCorPrimariaEscura(CONFIG_PADRAO.corPrimariaEscura);
    setAutoDark(true);
    const novaConfig: AppConfig = {
      ...currentConfig,
      corPrimaria: CONFIG_PADRAO.corPrimaria,
      corPrimariaEscura: CONFIG_PADRAO.corPrimariaEscura,
      temaNome: CONFIG_PADRAO.temaNome,
    };
    saveStoredSettings(novaConfig);
    setAlerta({ tipo: "ok", texto: "Cores restauradas para o padrão azul escolar." });
    setTimeout(() => setAlerta(null), 3000);
  };

  // Alteração da Própria Senha (Coordenador)
  const handleAlterarMinhaSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (!minhaSenhaAtual) {
      setAlerta({ tipo: "erro", texto: "Por favor, digite sua senha atual." });
      return;
    }
    if (minhaNovaSenha.length < 4) {
      setAlerta({ tipo: "erro", texto: "A nova senha deve ter no mínimo 4 caracteres." });
      return;
    }
    if (minhaNovaSenha !== minhaConfirmaSenha) {
      setAlerta({ tipo: "erro", texto: "A confirmação da nova senha não confere." });
      return;
    }

    setSalvandoMinhaSenha(true);
    try {
      const res = await fetchApi("RESET_PASSWORD", {
        usuarioId: currentUser.id,
        senhaAtual: minhaSenhaAtual,
        novaSenha: minhaNovaSenha,
      });

      if (res.success) {
        setAlerta({ tipo: "ok", texto: "Sua senha foi alterada com sucesso!" });
        setMinhaSenhaAtual("");
        setMinhaNovaSenha("");
        setMinhaConfirmaSenha("");
      } else {
        setAlerta({ tipo: "erro", texto: res.message || "Erro ao atualizar senha." });
      }
    } catch {
      setAlerta({ tipo: "erro", texto: "Erro de conexão ao salvar a nova senha." });
    } finally {
      setSalvandoMinhaSenha(false);
    }
  };

  // Gerar Senha Temporária para Usuário
  const handleGerarSenhaTemporaria = () => {
    const sufixo = Math.floor(1000 + Math.random() * 9000);
    const nova = `escola${sufixo}!`;
    setNovaSenhaOutro(nova);
    setSenhaCopiada(false);
  };

  const handleCopiarSenha = () => {
    if (!novaSenhaOutro) return;
    navigator.clipboard.writeText(novaSenhaOutro);
    setSenhaCopiada(true);
    setTimeout(() => setSenhaCopiada(false), 3000);
  };

  // Redefinir Senha de Outro Usuário (Professor ou Coordenador)
  const handleRedefinirSenhaOutro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuarioSelecionadoId) {
      setAlerta({ tipo: "erro", texto: "Selecione um usuário para redefinir a senha." });
      return;
    }
    if (!novaSenhaOutro || novaSenhaOutro.trim().length < 4) {
      setAlerta({ tipo: "erro", texto: "A nova senha deve ter no mínimo 4 caracteres." });
      return;
    }

    setSalvandoOutraSenha(true);
    try {
      const res = await fetchApi("RESET_PASSWORD", {
        usuarioId: usuarioSelecionadoId,
        novaSenha: novaSenhaOutro.trim(),
      });

      if (res.success) {
        const usuarioAlvo = usuarios.find(u => u.id === usuarioSelecionadoId);
        setAlerta({
          tipo: "ok",
          texto: `Senha de ${usuarioAlvo?.nome || "usuário"} redefinida com sucesso para "${novaSenhaOutro.trim()}".`,
        });
      } else {
        setAlerta({ tipo: "erro", texto: res.message || "Erro ao redefinir senha." });
      }
    } catch {
      setAlerta({ tipo: "erro", texto: "Falha de comunicação ao redefinir a senha." });
    } finally {
      setSalvandoOutraSenha(false);
    }
  };

  const usuarioSelecionado = usuarios.find(u => u.id === usuarioSelecionadoId);
  const usuariosFiltrados = usuarios.filter(u => 
    u.nome.toLowerCase().includes(buscaUsuario.toLowerCase()) || 
    u.email.toLowerCase().includes(buscaUsuario.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Página */}
      <div 
        className="rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all"
        style={{ background: `linear-gradient(135deg, ${corPrimariaEscura}, ${corPrimaria})` }}
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center border border-white/30 shadow-inner">
            <Sliders className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Configurações do Sistema</h1>
            <p className="text-xs sm:text-sm text-white/80 mt-0.5">
              Personalize os logotipos da Ata de Conselho, seletor de cores do sistema e redefinição de senhas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs bg-white/20 px-3 py-1.5 rounded-lg border border-white/30 font-medium">
            Painel da Coordenação
          </span>
        </div>
      </div>

      {/* Alerta de Feedback */}
      {alerta && (
        <div 
          className={`flex items-start gap-3 p-4 rounded-xl text-sm transition-all shadow-sm ${
            alerta.tipo === "ok" 
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800" 
              : "bg-red-50 border border-red-200 text-red-800"
          }`}
        >
          {alerta.tipo === "ok" ? (
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600 mt-0.5" />
          )}
          <div className="flex-1">
            <p className="font-semibold">{alerta.tipo === "ok" ? "Sucesso!" : "Atenção"}</p>
            <p className="text-xs mt-0.5">{alerta.texto}</p>
          </div>
          <button 
            onClick={() => setAlerta(null)}
            className="text-xs text-slate-400 hover:text-slate-600 p-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Navegação entre Abas */}
      <div className="flex border-b border-slate-200 bg-white rounded-xl p-1.5 shadow-sm gap-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab("logos")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === "logos"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          Logos no Relatório (Ata Oficial)
        </button>

        <button
          onClick={() => setActiveTab("cores")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === "cores"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Palette className="w-4 h-4" />
          Cores & Tema do Sistema
        </button>

        <button
          onClick={() => setActiveTab("senhas")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === "senhas"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Key className="w-4 h-4" />
          Redefinição de Senhas
        </button>
      </div>

      {/* =========================================================================
          ABA 1: LOGOS E CABEÇALHO DO RELATÓRIO (ATA OFICIAL)
         ========================================================================= */}
      {activeTab === "logos" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card: Logo Canto Superior Esquerdo */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
                    <h2 className="font-bold text-slate-800 text-sm">Logo Canto Superior Esquerdo</h2>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    Brasão do Estado / Secretaria
                  </span>
                </div>

                {/* Área de Visualização do Logo Esquerdo */}
                <div className="mb-4">
                  <div className="w-full h-32 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 flex flex-col items-center justify-center p-3 text-center relative overflow-hidden group">
                    {logoEsquerda ? (
                      <>
                        <img 
                          src={logoEsquerda} 
                          alt="Logo Superior Esquerdo" 
                          className="max-h-24 max-w-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => setLogoEsquerda("")}
                          className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition"
                          title="Remover este logo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <div className="text-slate-400 flex flex-col items-center gap-1.5">
                        <ImageIcon className="w-8 h-8 stroke-1" />
                        <span className="text-xs font-medium">Nenhum logo esquerdo selecionado</span>
                        <span className="text-[10px] text-slate-400">Recomendado: Imagem PNG ou SVG com fundo transparente</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Opções de Upload e URL */}
                <div className="space-y-3">
                  <div>
                    <input
                      type="file"
                      ref={fileInputEsquerdaRef}
                      onChange={handleUploadLogoEsquerda}
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputEsquerdaRef.current?.click()}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition cursor-pointer border border-slate-200"
                    >
                      <Upload className="w-4 h-4 text-sky-600" />
                      Escolher Arquivo do Computador
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                      Ou informe o link / URL da imagem
                    </label>
                    <input
                      type="url"
                      value={logoEsquerda.startsWith("data:") ? "Imagem carregada via upload (Base64)" : logoEsquerda}
                      disabled={logoEsquerda.startsWith("data:")}
                      onChange={(e) => setLogoEsquerda(e.target.value)}
                      placeholder="https://exemplo.com/brasao.png"
                      className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 outline-none transition disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Card: Logo Canto Superior Direito */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                    <h2 className="font-bold text-slate-800 text-sm">Logo Canto Superior Direito</h2>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    Brasão da Escola / Município
                  </span>
                </div>

                {/* Área de Visualização do Logo Direito */}
                <div className="mb-4">
                  <div className="w-full h-32 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 flex flex-col items-center justify-center p-3 text-center relative overflow-hidden group">
                    {logoDireita ? (
                      <>
                        <img 
                          src={logoDireita} 
                          alt="Logo Superior Direito" 
                          className="max-h-24 max-w-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => setLogoDireita("")}
                          className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition"
                          title="Remover este logo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <div className="text-slate-400 flex flex-col items-center gap-1.5">
                        <ImageIcon className="w-8 h-8 stroke-1" />
                        <span className="text-xs font-medium">Nenhum logo direito selecionado</span>
                        <span className="text-[10px] text-slate-400">Recomendado: Imagem PNG ou SVG com fundo transparente</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Opções de Upload e URL */}
                <div className="space-y-3">
                  <div>
                    <input
                      type="file"
                      ref={fileInputDireitaRef}
                      onChange={handleUploadLogoDireita}
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputDireitaRef.current?.click()}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition cursor-pointer border border-slate-200"
                    >
                      <Upload className="w-4 h-4 text-emerald-600" />
                      Escolher Arquivo do Computador
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                      Ou informe o link / URL da imagem
                    </label>
                    <input
                      type="url"
                      value={logoDireita.startsWith("data:") ? "Imagem carregada via upload (Base64)" : logoDireita}
                      disabled={logoDireita.startsWith("data:")}
                      onChange={(e) => setLogoDireita(e.target.value)}
                      placeholder="https://exemplo.com/logo-escola.png"
                      className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 outline-none transition disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Textos Institucionais do Cabeçalho */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <Building className="w-4 h-4 text-slate-600" />
              Identificação Institucional da Ata
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Nome da Instituição / Escola
                </label>
                <input
                  type="text"
                  value={nomeEscola}
                  onChange={(e) => setNomeEscola(e.target.value)}
                  placeholder="EX: COLÉGIO ESTADUAL PROFESSOR SILVA"
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-2 focus:ring-sky-100 outline-none uppercase font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Órgão Mantenedor / Secretaria de Educação
                </label>
                <input
                  type="text"
                  value={subtituloEscola}
                  onChange={(e) => setSubtituloEscola(e.target.value)}
                  placeholder="EX: SECRETARIA DE ESTADO DE EDUCAÇÃO"
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-2 focus:ring-sky-100 outline-none uppercase font-medium"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleSalvarLogosERelatorio}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition cursor-pointer"
                style={{ backgroundColor: corPrimaria }}
              >
                <Check className="w-4 h-4" />
                Salvar Configurações da Ata
              </button>
            </div>
          </div>

          {/* SIMULADOR / PRÉ-VISUALIZAÇÃO DA ATA OFICIAL */}
          <div className="bg-slate-900/5 p-6 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-sky-700" />
                Pré-visualização do Cabeçalho Impresso na Ata Oficial (Padrão A4)
              </h3>
              <span className="text-[11px] text-slate-500">
                Visualização em tempo real
              </span>
            </div>

            {/* Cabeçalho Oficial Simulado */}
            <div className="border border-slate-800 bg-white p-4 text-slate-900 rounded shadow-sm">
              <div className="flex items-center justify-between pb-3 border-b border-slate-300 gap-4">
                {/* Logo Canto Superior Esquerdo */}
                <div className="w-28 h-16 flex items-center justify-center flex-shrink-0">
                  {logoEsquerda ? (
                    <img
                      src={logoEsquerda}
                      alt="Logo Esquerda"
                      className="max-h-16 max-w-28 object-contain"
                    />
                  ) : (
                    <div className="w-20 h-14 border border-dashed border-slate-300 rounded flex items-center justify-center text-[9px] text-slate-400 text-center p-1">
                      Logo Esquerdo
                    </div>
                  )}
                </div>

                {/* Textos Institucionais Centrais */}
                <div className="text-center flex-1">
                  <h2 className="text-[11px] font-semibold tracking-wider uppercase text-slate-700">
                    {subtituloEscola || "SECRETARIA DE ESTADO DE EDUCAÇÃO"}
                  </h2>
                  <h3 className="text-xs font-bold tracking-tight uppercase text-slate-800">
                    {nomeEscola || "UNIDADE ESCOLAR"}
                  </h3>
                  <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 uppercase mt-1">
                    ATA DO CONSELHO DE CLASSE
                  </h1>
                </div>

                {/* Logo Canto Superior Direito */}
                <div className="w-28 h-16 flex items-center justify-center flex-shrink-0">
                  {logoDireita ? (
                    <img
                      src={logoDireita}
                      alt="Logo Direita"
                      className="max-h-16 max-w-28 object-contain"
                    />
                  ) : (
                    <div className="w-20 h-14 border border-dashed border-slate-300 rounded flex items-center justify-center text-[9px] text-slate-400 text-center p-1">
                      Logo Direito
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-3 text-xs">
                <div className="border border-slate-200 p-2 bg-slate-50">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase">Ano Letivo</span>
                  <span className="font-bold text-slate-800 text-sm">2026</span>
                </div>
                <div className="border border-slate-200 p-2 bg-slate-50">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase">Período / Etapa</span>
                  <span className="font-bold text-slate-800 text-sm">1º Trimestre</span>
                </div>
                <div className="border border-slate-200 p-2 bg-slate-50">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase">Turma</span>
                  <span className="font-bold text-slate-800 text-sm">1ª Série A - Ensino Médio</span>
                </div>
                <div className="border border-slate-200 p-2 bg-slate-50">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase">Data da Reunião</span>
                  <span className="font-bold text-slate-800 text-sm">15/04/2026</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          ABA 2: CORES & TEMA DO SISTEMA (SELETOR DE CORES)
         ========================================================================= */}
      {activeTab === "cores" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Coluna 1 e 2: Seletor Interativo e Temas */}
            <div className="lg:col-span-2 space-y-6">
              {/* Card do Seletor de Cores */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
                <div>
                  <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                    <Palette className="w-5 h-5 text-sky-600" />
                    Seletor de Cores do Sistema
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Escolha a cor principal que definirá a identidade da barra superior, botões e destaques visuais do sistema.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  {/* Cor Primária */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Cor Principal / Primária
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <input
                          type="color"
                          value={corPrimaria}
                          onChange={(e) => handleCorPrimariaChange(e.target.value)}
                          className="w-14 h-14 rounded-xl cursor-pointer border-2 border-white shadow-md p-0 overflow-hidden bg-transparent"
                        />
                      </div>
                      <div className="flex-1">
                        <input
                          type="text"
                          value={corPrimaria.toUpperCase()}
                          onChange={(e) => handleCorPrimariaChange(e.target.value)}
                          placeholder="#0284C7"
                          maxLength={7}
                          className="w-full font-mono text-sm px-3 py-2 rounded-lg border border-slate-300 uppercase font-bold text-slate-800 focus:border-sky-600 outline-none"
                        />
                        <span className="text-[10px] text-slate-500 mt-1 block">Clique na caixa para abrir o seletor visual</span>
                      </div>
                    </div>
                  </div>

                  {/* Cor Secundária / Escura (Navbar) */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Tom Escuro (Barra Superior)
                      </label>
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoDark}
                          onChange={(e) => setAutoDark(e.target.checked)}
                          className="rounded text-sky-600"
                        />
                        <span>Auto</span>
                      </label>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <input
                          type="color"
                          value={corPrimariaEscura}
                          disabled={autoDark}
                          onChange={(e) => setCorPrimariaEscura(e.target.value)}
                          className="w-14 h-14 rounded-xl cursor-pointer border-2 border-white shadow-md p-0 overflow-hidden bg-transparent disabled:opacity-60"
                        />
                      </div>
                      <div className="flex-1">
                        <input
                          type="text"
                          value={corPrimariaEscura.toUpperCase()}
                          disabled={autoDark}
                          onChange={(e) => setCorPrimariaEscura(e.target.value)}
                          placeholder="#0C4A6E"
                          maxLength={7}
                          className="w-full font-mono text-sm px-3 py-2 rounded-lg border border-slate-300 uppercase font-bold text-slate-800 focus:border-sky-600 outline-none disabled:bg-slate-200/60"
                        />
                        <span className="text-[10px] text-slate-500 mt-1 block">
                          {autoDark ? "Sincronizado automaticamente com a cor primária" : "Ajuste manual da tonalidade"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleRestaurarCoresPadrao}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                  >
                    Restaurar Padrão Escolar
                  </button>

                  <button
                    type="button"
                    onClick={handleSalvarCores}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition cursor-pointer"
                    style={{ backgroundColor: corPrimaria }}
                  >
                    <Check className="w-4 h-4" />
                    Salvar e Aplicar Nova Cor
                  </button>
                </div>
              </div>

              {/* Paleta de Temas Rápidos */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    Paletas Institucionais Recomendadas
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Selecione um tema pré-definido com harmonização de contraste oficial:
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {TEMAS_PREDEFINIDOS.map((t) => {
                    const isSelected = corPrimaria.toLowerCase() === t.corPrimaria.toLowerCase();
                    return (
                      <button
                        key={t.nome}
                        type="button"
                        onClick={() => handleSelecionarTema(t)}
                        className={`p-3 rounded-xl border text-left transition flex items-center gap-3 cursor-pointer ${
                          isSelected 
                            ? "border-slate-800 bg-slate-50 shadow-sm ring-2 ring-slate-800/10" 
                            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50"
                        }`}
                      >
                        <div 
                          className="w-8 h-8 rounded-lg shadow-sm flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: t.corPrimaria }}
                        >
                          {isSelected && <Check className="w-4 h-4 text-white stroke-[3]" />}
                        </div>
                        <div className="overflow-hidden">
                          <span className="text-xs font-bold text-slate-800 block truncate">{t.nome}</span>
                          <span className="text-[10px] font-mono text-slate-400 uppercase">{t.corPrimaria}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Coluna 3: Pré-visualização da Interface */}
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 sticky top-20">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Pré-visualização do Tema</h3>
                  <p className="text-xs text-slate-500">Veja em tempo real como ficarão os elementos do sistema com as cores selecionadas:</p>
                </div>

                {/* Mini Navbar Simulada */}
                <div 
                  className="rounded-xl p-3 text-white shadow-md transition-colors duration-300"
                  style={{ backgroundColor: corPrimariaEscura }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
                        style={{ backgroundColor: "rgba(255, 255, 255, 0.2)" }}
                      >
                        Ata
                      </div>
                      <div>
                        <span className="font-bold text-xs block leading-tight">Ata do Conselho</span>
                        <span className="text-[9px] text-white/70 block">Coordenação</span>
                      </div>
                    </div>
                    <div className="text-[9px] px-2 py-0.5 rounded bg-white/20 font-bold">
                      ADMIN
                    </div>
                  </div>

                  <div className="flex gap-1.5 mt-2.5 pt-2 border-t border-white/10 text-[10px]">
                    <span className="px-2 py-1 rounded bg-white/25 font-bold">Visão Geral</span>
                    <span className="px-2 py-1 rounded text-white/75">Turmas</span>
                    <span className="px-2 py-1 rounded text-white/75">Conselhos</span>
                  </div>
                </div>

                {/* Elementos de Demonstração */}
                <div className="space-y-3 pt-2">
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 uppercase block mb-1.5">Botão de Ação Primária:</span>
                    <button
                      type="button"
                      className="w-full py-2.5 px-4 rounded-lg text-xs font-bold text-white shadow-sm flex items-center justify-center gap-2"
                      style={{ backgroundColor: corPrimaria }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      Botão Oficial do Sistema
                    </button>
                  </div>

                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 uppercase block mb-1.5">Banner com Gradiente:</span>
                    <div 
                      className="p-3 rounded-xl text-white text-xs font-medium"
                      style={{ background: `linear-gradient(135deg, ${corPrimariaEscura}, ${corPrimaria})` }}
                    >
                      Painel Pedagógico da Coordenação
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 uppercase block mb-1.5">Indicador de Destaque:</span>
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                      <span 
                        className="w-2.5 h-2.5 rounded-full" 
                        style={{ backgroundColor: corPrimaria }}
                      />
                      <span className="text-slate-700 font-semibold">1ª Série A • Ensino Médio</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          ABA 3: GERENCIAMENTO E REDEFINIÇÃO DE SENHAS
         ========================================================================= */}
      {activeTab === "senhas" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Card 1: Alterar Minha Própria Senha (Coordenador) */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
              <div className="pb-3 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-sky-600" />
                  Minha Senha de Acesso
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Altere a sua senha pessoal de coordenador pedagógico.
                </p>
              </div>

              {currentUser && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-800 block">{currentUser.nome}</span>
                    <span className="text-slate-500 font-mono text-[11px]">{currentUser.email}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-bold text-[10px]">
                    {currentUser.perfil}
                  </span>
                </div>
              )}

              <form onSubmit={handleAlterarMinhaSenha} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Senha Atual
                  </label>
                  <div className="relative">
                    <input
                      type={verMinhaSenha ? "text" : "password"}
                      value={minhaSenhaAtual}
                      onChange={(e) => setMinhaSenhaAtual(e.target.value)}
                      placeholder="Sua senha atual"
                      className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 outline-none pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setVerMinhaSenha(!verMinhaSenha)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {verMinhaSenha ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Nova Senha
                  </label>
                  <input
                    type={verMinhaSenha ? "text" : "password"}
                    value={minhaNovaSenha}
                    onChange={(e) => setMinhaNovaSenha(e.target.value)}
                    placeholder="Mínimo de 4 caracteres"
                    className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Confirmar Nova Senha
                  </label>
                  <input
                    type={verMinhaSenha ? "text" : "password"}
                    value={minhaConfirmaSenha}
                    onChange={(e) => setMinhaConfirmaSenha(e.target.value)}
                    placeholder="Repita a nova senha"
                    className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 outline-none"
                    required
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={salvandoMinhaSenha}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition cursor-pointer disabled:opacity-60"
                    style={{ backgroundColor: corPrimaria }}
                  >
                    {salvandoMinhaSenha ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    Atualizar Minha Senha
                  </button>
                </div>
              </form>
            </div>

            {/* Card 2: Redefinição de Senhas de Professores e Outros Usuários */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
              <div className="pb-3 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Key className="w-5 h-5 text-emerald-600" />
                  Redefinir Senha de Professores e Usuários
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Defina uma nova senha para qualquer professor ou usuário do sistema escolar.
                </p>
              </div>

              <form onSubmit={handleRedefinirSenhaOutro} className="space-y-4">
                {/* Seleção do Usuário */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Selecione o Usuário
                  </label>
                  
                  {/* Busca Rápida de Usuário */}
                  <div className="mb-2">
                    <input
                      type="text"
                      value={buscaUsuario}
                      onChange={(e) => setBuscaUsuario(e.target.value)}
                      placeholder="Filtrar por nome ou e-mail..."
                      className="w-full text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none"
                    />
                  </div>

                  <select
                    value={usuarioSelecionadoId}
                    onChange={(e) => setUsuarioSelecionadoId(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 outline-none bg-white font-medium"
                    required
                  >
                    <option value="">-- Selecione um usuário --</option>
                    {usuariosFiltrados.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nome} ({u.email}) - [{u.perfil}]
                      </option>
                    ))}
                  </select>
                </div>

                {/* Usuário Selecionado Card Resumo */}
                {usuarioSelecionado && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Usuário Selecionado:</span>
                    <span className="font-bold text-slate-800 text-sm block">{usuarioSelecionado.nome}</span>
                    <span className="text-slate-500 font-mono text-[11px] block">{usuarioSelecionado.email}</span>
                  </div>
                )}

                {/* Campo da Nova Senha */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Nova Senha para o Usuário
                    </label>
                    <button
                      type="button"
                      onClick={handleGerarSenhaTemporaria}
                      className="text-[11px] font-bold text-sky-700 hover:text-sky-900 flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      Gerar Senha Temporária
                    </button>
                  </div>

                  <div className="relative">
                    <input
                      type={verNovaSenhaOutro ? "text" : "password"}
                      value={novaSenhaOutro}
                      onChange={(e) => setNovaSenhaOutro(e.target.value)}
                      placeholder="Ex: prof2026! ou clique em Gerar"
                      className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 outline-none font-mono pr-20"
                      required
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      {novaSenhaOutro && (
                        <button
                          type="button"
                          onClick={handleCopiarSenha}
                          className="p-1 text-slate-400 hover:text-slate-700"
                          title="Copiar senha"
                        >
                          {senhaCopiada ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setVerNovaSenhaOutro(!verNovaSenhaOutro)}
                        className="p-1 text-slate-400 hover:text-slate-700"
                        title={verNovaSenhaOutro ? "Ocultar" : "Mostrar"}
                      >
                        {verNovaSenhaOutro ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  {senhaCopiada && (
                    <span className="text-[10px] text-emerald-600 font-semibold mt-1 block">
                      ✓ Senha copiada para a área de transferência!
                    </span>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={salvandoOutraSenha || !usuarioSelecionadoId}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition cursor-pointer disabled:opacity-60 bg-emerald-700 hover:bg-emerald-800"
                  >
                    {salvandoOutraSenha ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Key className="w-4 h-4" />
                    )}
                    Redefinir Senha do Usuário
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
