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
import { getStoredUser } from "@/lib/auth";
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
  FileCheck,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Download,
  AlertTriangle,
  Lock,
  Layers,
  Cloud,
  ExternalLink,
  CloudDownload,
  X,
  Bug,
  Info
} from "lucide-react";
import AdminErrorLogsTab from "@/components/AdminErrorLogsTab";
import AdminSystemInfoTab from "@/components/AdminSystemInfoTab";
import ErrorBoundary from "@/components/ErrorBoundary";

export default function ConfiguracoesPage() {
  const currentConfig = useSettings();
  const [activeTab, setActiveTab] = useState<"logos" | "cores" | "senhas" | "planilha" | "logs" | "sobre" | "zerar">("logos");

  // Estados de Configuração Visual
  const [nomeEscola, setNomeEscola] = useState(currentConfig.nomeEscola || "");
  const [subtituloEscola, setSubtituloEscola] = useState(currentConfig.subtituloEscola || "");
  const [logoEsquerda, setLogoEsquerda] = useState(currentConfig.logoEsquerdaUrl || "");
  const [logoDireita, setLogoDireita] = useState(currentConfig.logoDireitaUrl || "");
  
  // Estados do Seletor de Cores
  const [corPrimaria, setCorPrimaria] = useState(currentConfig.corPrimaria || "#BE123C");
  const [corPrimariaEscura, setCorPrimariaEscura] = useState(currentConfig.corPrimariaEscura || "#4C0519");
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

  // Estados do Banco de Dados (Neon) & Google Planilhas
  const [hasDatabase, setHasDatabase] = useState(true);
  const [scriptUrl, setScriptUrl] = useState("");
  const [statusPlanilha, setStatusPlanilha] = useState<"verificando" | "conectado" | "local" | "erro">("verificando");
  const [latenciaPlanilha, setLatenciaPlanilha] = useState<number | null>(null);
  const [testandoConexao, setTestandoConexao] = useState(false);
  const [salvandoUrlPlanilha, setSalvandoUrlPlanilha] = useState(false);
  const [sincronizandoBanco, setSincronizandoBanco] = useState(false);
  const [restaurandoBackup, setRestaurandoBackup] = useState(false);
  const [importandoSheetsDireto, setImportandoSheetsDireto] = useState(false);
  const [copiouCodigoScript, setCopiouCodigoScript] = useState(false);
  const [copiandoCodigo, setCopiandoCodigo] = useState(false);
  const [baixandoExcel, setBaixandoExcel] = useState(false);
  const [exportUrlGoogle, setExportUrlGoogle] = useState("");

  // Estados para Carregar / Importar Dados da Planilha Google
  const [modalCarregarAberto, setModalCarregarAberto] = useState(false);
  const [carregandoModelos, setCarregandoModelos] = useState(false);
  const [modelosPlanilha, setModelosPlanilha] = useState<any[]>([]);
  const [modeloSelecionado, setModeloSelecionado] = useState<string>("oficial");
  const [importandoPlanilha, setImportandoPlanilha] = useState(false);

  // Estados de Zerar o Sistema
  const [textoConfirmacaoZerar, setTextoConfirmacaoZerar] = useState("");
  const [zerandoSistema, setZerandoSistema] = useState(false);
  const [contagens, setContagens] = useState({
    turmas: 0,
    alunos: 0,
    conselhos: 0,
    disciplinas: 0,
    professores: 0,
  });
  const [carregandoContagens, setCarregandoContagens] = useState(false);

  // Refs para inputs de arquivo
  const fileInputEsquerdaRef = useRef<HTMLInputElement>(null);
  const fileInputDireitaRef = useRef<HTMLInputElement>(null);
  const fileInputBackupRef = useRef<HTMLInputElement>(null);

  // Carregar dados iniciais
  useEffect(() => {
    setCurrentUser(getStoredUser());
    carregarUsuarios();
    carregarConfigPlanilha();
    carregarContagens();
  }, []);

  // Sincronizar estados com as configurações salvas
  useEffect(() => {
    setNomeEscola(currentConfig.nomeEscola || "");
    setSubtituloEscola(currentConfig.subtituloEscola || "");
    setLogoEsquerda(currentConfig.logoEsquerdaUrl || "");
    setLogoDireita(currentConfig.logoDireitaUrl || "");
    setCorPrimaria(currentConfig.corPrimaria || "#BE123C");
    setCorPrimariaEscura(currentConfig.corPrimariaEscura || "#4C0519");
  }, [currentConfig]);

  const carregarUsuarios = async () => {
    setCarregandoUsuarios(true);
    try {
      const res = await fetchApi<{ usuarios: Usuario[] }>("GET_INITIAL_DATA");
      if (res.success && res.data?.usuarios) {
        const lista = res.data.usuarios;
        setUsuarios(lista);
        setUsuarioSelecionadoId((prevId) => {
          if (prevId && lista.some((u) => u.id === prevId)) {
            return prevId;
          }
          if (lista.length > 0) {
            const prof = lista.find((u) => u.perfil === "PROFESSOR") || lista[0];
            return prof.id;
          }
          return "";
        });
      }
    } catch {
      // Falha silenciosa
    } finally {
      setCarregandoUsuarios(false);
    }
  };

  const carregarConfigPlanilha = async () => {
    try {
      const res = await fetchApi<{ scriptUrl: string; isConfigured: boolean; hasDatabase?: boolean; mode: string }>("GET_SHEETS_CONFIG");
      if (res.success) {
        setScriptUrl(res.scriptUrl || "");
        setHasDatabase(res.hasDatabase ?? true);
        setStatusPlanilha(res.isConfigured ? "conectado" : "local");
      } else {
        setStatusPlanilha("local");
      }
    } catch {
      setStatusPlanilha("local");
    }
  };

  const carregarContagens = async () => {
    setCarregandoContagens(true);
    try {
      const res = await fetchApi<any>("GET_INITIAL_DATA");
      if (res.success && res.data) {
        const d = res.data;
        setContagens({
          turmas: d.turmas?.length || 0,
          alunos: d.alunos?.length || 0,
          conselhos: d.conselhos?.length || 0,
          disciplinas: d.disciplinas?.length || 0,
          professores: (d.usuarios || []).filter((u: any) => u.perfil === "PROFESSOR").length,
        });
      }
    } catch {
      // Ignora falha silenciosa
    } finally {
      setCarregandoContagens(false);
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
    setAutoDark(false);
    const novaConfig: AppConfig = {
      ...currentConfig,
      corPrimaria: CONFIG_PADRAO.corPrimaria,
      corPrimariaEscura: CONFIG_PADRAO.corPrimariaEscura,
      temaNome: CONFIG_PADRAO.temaNome,
    };
    saveStoredSettings(novaConfig);
    setAlerta({ tipo: "ok", texto: "Cores restauradas para o padrão oficial (#BE123C / #4C0519)." });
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

  // Salvar URL da Planilha Google
  const handleSalvarUrlPlanilha = async (urlOverride?: string) => {
    const urlParaSalvar = (typeof urlOverride === "string" ? urlOverride : scriptUrl).trim();
    setSalvandoUrlPlanilha(true);
    try {
      const res = await fetchApi("SAVE_SHEETS_URL", { scriptUrl: urlParaSalvar });
      if (res.success) {
        setScriptUrl(urlParaSalvar);
        setExportUrlGoogle("");
        setLatenciaPlanilha(null);
        setAlerta({ tipo: "ok", texto: res.message || "URL da planilha salva com sucesso!" });
        if (urlParaSalvar) {
          await handleTestarConexao(urlParaSalvar);
        } else {
          setStatusPlanilha("local");
        }
      } else {
        setAlerta({ tipo: "erro", texto: res.message || "Erro ao salvar a URL." });
      }
    } catch {
      setAlerta({ tipo: "erro", texto: "Falha ao salvar URL da planilha." });
    } finally {
      setSalvandoUrlPlanilha(false);
    }
  };

  // Testar Conexão com a Planilha Google
  const handleTestarConexao = async (urlOverride?: string) => {
    const urlAlvo = (typeof urlOverride === "string" ? urlOverride : scriptUrl).trim();
    setTestandoConexao(true);
    try {
      const res = await fetchApi("TEST_SHEETS_CONNECTION", { scriptUrl: urlAlvo });
      if (res.success) {
        setStatusPlanilha("conectado");
        setLatenciaPlanilha(res.latencyMs || null);
        if (res.exportUrl) {
          setExportUrlGoogle(res.exportUrl as string);
        }
        setAlerta({ tipo: "ok", texto: res.message || "Conexão bem-sucedida com a Planilha Google!" });
      } else {
        setStatusPlanilha("erro");
        setAlerta({ tipo: "erro", texto: res.message || "Falha na conexão com a planilha." });
      }
    } catch {
      setStatusPlanilha("erro");
      setAlerta({ tipo: "erro", texto: "Não foi possível conectar com a planilha." });
    } finally {
      setTestandoConexao(false);
    }
  };

  // Salvar e Sincronizar Banco de Dados na Planilha Google
  // Envia ESTRITAMENTE o estado real dos dados locais sem resetar ou sobrescrever com dados falsos
  const handleSincronizarBancoComPlanilha = async () => {
    if (!scriptUrl) {
      setAlerta({ tipo: "erro", texto: "Configure e salve a URL do Web App antes de sincronizar com a Planilha Google." });
      return;
    }

    setSincronizandoBanco(true);
    try {
      // 1. Busca os dados mais recentes do sistema para envio explícito e completo
      const dadosAtuaisRes = await fetchApi<any>("GET_INITIAL_DATA");
      const dadosParaEnviar = (dadosAtuaisRes.success && dadosAtuaisRes.data)
        ? dadosAtuaisRes.data
        : undefined;

      const res = await fetchApi<any>("SYNC_DATABASE_TO_SHEETS", {
        scriptUrl,
        data: dadosParaEnviar
      });

      if (res.success) {
        setAlerta({ 
          tipo: "ok", 
          texto: res.message || "Banco de dados completo salvo e sincronizado na Planilha Google com sucesso!" 
        });
        await carregarContagens();
      } else {
        setAlerta({ tipo: "erro", texto: res.message || "Erro ao sincronizar com a planilha." });
      }
    } catch {
      setAlerta({ tipo: "erro", texto: "Falha de comunicação ao sincronizar dados com a Planilha Google. Seus dados locais foram preservados." });
    } finally {
      setSincronizandoBanco(false);
    }
  };

  // Abrir Modal de Carregamento / Consulta de Modelos da Planilha Google
  const handleAbrirModalCarregar = async () => {
    if (!scriptUrl) {
      setAlerta({ tipo: "erro", texto: "Configure e salve a URL da Planilha Google antes de carregar dados." });
      return;
    }

    setCarregandoModelos(true);
    try {
      const res = await fetchApi<any>("GET_SHEETS_MODELS", { scriptUrl });
      const modelsList = res.models || (res.data && res.data.models) || [];
      if (res.success && Array.isArray(modelsList) && modelsList.length > 0) {
        setModelosPlanilha(modelsList);
        setModeloSelecionado(modelsList[0].id);
        setModalCarregarAberto(true);
      } else {
        // Modelo único padrão caso não haja lista
        setModelosPlanilha([{
          id: "oficial",
          nome: "Modelo Principal Oficial (Abas Atuais da Planilha)",
          descricao: "Importa diretamente as abas Usuarios, Disciplinas, Turmas, Alunos, etc.",
          isPadrao: true
        }]);
        setModeloSelecionado("oficial");
        setModalCarregarAberto(true);
      }
    } catch (err: any) {
      setAlerta({ tipo: "erro", texto: "Falha ao consultar modelos da Planilha Google: " + (err?.message || "Erro de conexão") });
    } finally {
      setCarregandoModelos(false);
    }
  };

  // Confirmar Importação dos Dados da Planilha Google para o Sistema
  const handleConfirmarCarregamento = async () => {
    const confirmado = window.confirm(
      "CONFIRMAÇÃO DE SEGURANÇA:\n\n" +
      "Isso substituirá os dados atuais do sistema pelos dados da planilha selecionada.\n\n" +
      "Deseja continuar com a importação?"
    );
    if (!confirmado) return;

    setImportandoPlanilha(true);
    try {
      const res = await fetchApi<any>("LOAD_DATABASE_FROM_SHEETS", {
        scriptUrl,
        modeloId: modeloSelecionado
      });

      if (res.success) {
        setAlerta({
          tipo: "ok",
          texto: res.message || "Dados importados da Planilha Google com sucesso para o sistema!"
        });
        setModalCarregarAberto(false);
        await carregarContagens();
        await carregarUsuarios();
      } else {
        setAlerta({
          tipo: "erro",
          texto: res.message || "Erro ao carregar dados da Planilha Google. Seus dados locais foram preservados."
        });
      }
    } catch (err: any) {
      setAlerta({
        tipo: "erro",
        texto: "Erro ao importar dados da Planilha Google: " + (err?.message || "Falha de rede") + ". Seus dados locais foram preservados."
      });
    } finally {
      setImportandoPlanilha(false);
    }
  };

  // Baixar Backup JSON do Banco de Dados (somente leitura)
  const handleBaixarBackup = async () => {
    try {
      const res = await fetchApi("GET_FULL_BACKUP", { scriptUrl });
      if (res.success && res.data) {
        const jsonStr = JSON.stringify(res.data, null, 2);
        const blob = new Blob([jsonStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `backup_banco_escola_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setAlerta({ tipo: "ok", texto: "Cópia do banco de dados baixada com sucesso!" });
      } else {
        setAlerta({ tipo: "erro", texto: res.message || "Erro ao gerar arquivo de backup." });
      }
    } catch {
      setAlerta({ tipo: "erro", texto: "Erro ao gerar arquivo de backup." });
    }
  };

  // Restaurar Backup JSON diretamente para as tabelas PostgreSQL no Neon
  const handleRestaurarBackupJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setRestaurandoBackup(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object") {
        throw new Error("O arquivo selecionado não é um JSON de backup válido.");
      }

      const confirmado = window.confirm(
        `Deseja restaurar o arquivo "${file.name}" para o banco PostgreSQL (Neon)?\n\n` +
        "Os registros existentes serão atualizados sem duplicação (via ON CONFLICT)."
      );
      if (!confirmado) return;

      const res = await fetchApi<any>("RESTORE_BACKUP", { data: parsed });
      if (res.success) {
        setAlerta({
          tipo: "ok",
          texto: res.message || "Backup JSON restaurado com sucesso no PostgreSQL (Neon)!",
        });
        await carregarContagens();
        await carregarUsuarios();
      } else {
        setAlerta({ tipo: "erro", texto: res.message || "Erro ao restaurar backup JSON." });
      }
    } catch (err: any) {
      setAlerta({
        tipo: "erro",
        texto: err?.message || "Não foi possível ler ou restaurar o arquivo JSON selecionado.",
      });
    } finally {
      e.target.value = "";
      setRestaurandoBackup(false);
    }
  };

  // Importação direta em um clique da Planilha Google para o Neon PostgreSQL
  const handleImportarDiretoDoSheets = async () => {
    if (!scriptUrl) {
      setAlerta({ tipo: "erro", texto: "Configure a URL da Planilha Google para importar os dados." });
      return;
    }
    const confirmado = window.confirm(
      "Importar dados atuais da Planilha Google para o PostgreSQL (Neon)?\n\n" +
      "Os registros da planilha serão sincronizados para as tabelas do Neon sem duplicação."
    );
    if (!confirmado) return;

    setImportandoSheetsDireto(true);
    try {
      const res = await fetchApi<any>("IMPORT_FROM_SHEETS", { scriptUrl });
      if (res.success) {
        setAlerta({
          tipo: "ok",
          texto: res.message || "Dados importados da Planilha Google para o Neon com sucesso!",
        });
        await carregarContagens();
        await carregarUsuarios();
      } else {
        setAlerta({
          tipo: "erro",
          texto: res.message || "Erro ao importar dados da Planilha Google para o Neon.",
        });
      }
    } catch (err: any) {
      setAlerta({
        tipo: "erro",
        texto: "Falha de comunicação ao importar da Planilha Google: " + (err?.message || "Erro de rede"),
      });
    } finally {
      setImportandoSheetsDireto(false);
    }
  };

  // Baixar Planilha como Excel (.xlsx) via Export URL do Google
  const handleBaixarExcel = async () => {
    if (!scriptUrl) {
      setAlerta({ tipo: "erro", texto: "Configure a URL do Apps Script antes de baixar a planilha." });
      return;
    }

    setBaixandoExcel(true);
    try {
      let url = exportUrlGoogle;

      // Se ainda não temos a exportUrl, buscar via GET_EXPORT_URL
      if (!url) {
        const res = await fetchApi<{ exportUrl: string }>("GET_EXPORT_URL", { scriptUrl });
        if (res.success && (res.exportUrl || res.data?.exportUrl)) {
          url = (res.exportUrl as string) || res.data?.exportUrl || "";
          setExportUrlGoogle(url);
        } else {
          throw new Error(res.message || "Não foi possível obter a URL de exportação da planilha.");
        }
      }

      if (!url) {
        throw new Error("URL de exportação não disponível. Teste a conexão novamente.");
      }

      // Criar link invisível e disparar download
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.download = `planilha_escola_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setAlerta({ tipo: "ok", texto: "Download da planilha Excel iniciado!" });
    } catch (err: any) {
      setAlerta({ tipo: "erro", texto: err?.message || "Erro ao baixar a planilha como Excel." });
    } finally {
      setBaixandoExcel(false);
    }
  };

  // Copiar Código do Apps Script
  const handleCopiarCodigoAppsScript = async () => {
    setCopiandoCodigo(true);
    try {
      const res = await fetchApi<{ code: string }>("GET_CODE_GS");
      if (res.success && res.code) {
        try {
          await navigator.clipboard.writeText(res.code);
        } catch {
          const textarea = document.createElement("textarea");
          textarea.value = res.code;
          textarea.style.position = "fixed";
          textarea.style.opacity = "0";
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand("copy");
          document.body.removeChild(textarea);
        }
        setCopiouCodigoScript(true);
        setTimeout(() => setCopiouCodigoScript(false), 4000);
        setAlerta({ tipo: "ok", texto: "Código do Google Apps Script copiado para a área de transferência!" });
      } else {
        setAlerta({ tipo: "erro", texto: res.message || "Não foi possível carregar o código para cópia." });
      }
    } catch {
      setAlerta({ tipo: "erro", texto: "Erro ao copiar código." });
    } finally {
      setCopiandoCodigo(false);
    }
  };

  // Zerar Todo o Sistema Operacional
  const handleZerarSistema = async () => {
    if (textoConfirmacaoZerar.trim().toUpperCase() !== "ZERAR") {
      setAlerta({ tipo: "erro", texto: "Por favor, digite exatamente a palavra ZERAR para confirmar." });
      return;
    }

    const confirmado = window.confirm(
      "CONFIRMAÇÃO CRÍTICA:\n\n" +
      "Você tem certeza que deseja zerar o sistema?\n\n" +
      "• TODAS as turmas, alunos, conselhos e registros de atas serão apagados permanentemente.\n" +
      "• Todas as DISCIPLINAS cadastradas serão MANTIDAS.\n" +
      "• Todos os PROFESSORES cadastrados serão MANTIDOS.\n" +
      "• O usuário de COORDENADOR NUNCA será apagado.\n\n" +
      "Deseja prosseguir com o zeramento?"
    );

    if (!confirmado) return;

    setZerandoSistema(true);
    try {
      const res = await fetchApi("RESET_SYSTEM");
      if (res.success) {
        setAlerta({
          tipo: "ok",
          texto: res.message || "Sistema zerado com sucesso! Turmas e atas foram apagadas. Disciplinas, professores e o coordenador foram mantidos."
        });
        setTextoConfirmacaoZerar("");
        carregarContagens();
        carregarUsuarios();
      } else {
        setAlerta({ tipo: "erro", texto: res.message || "Erro ao zerar sistema." });
      }
    } catch {
      setAlerta({ tipo: "erro", texto: "Erro de comunicação ao zerar o sistema." });
    } finally {
      setZerandoSistema(false);
    }
  };

  const termoBuscaUsuario = buscaUsuario.trim().toLowerCase();
  const usuariosFiltrados = usuarios.filter(
    (u) =>
      u.nome.toLowerCase().includes(termoBuscaUsuario) ||
      u.email.toLowerCase().includes(termoBuscaUsuario)
  );
  const usuarioSelecionado = usuariosFiltrados.find((u) => u.id === usuarioSelecionadoId) || null;

  const handleBuscaUsuarioChange = (novoTermo: string) => {
    setBuscaUsuario(novoTermo);
    const termo = novoTermo.trim().toLowerCase();
    const filtrados = usuarios.filter(
      (u) =>
        u.nome.toLowerCase().includes(termo) ||
        u.email.toLowerCase().includes(termo)
    );

    if (filtrados.length === 1) {
      setUsuarioSelecionadoId(filtrados[0].id);
      setSenhaCopiada(false);
    } else if (!filtrados.some((u) => u.id === usuarioSelecionadoId)) {
      setUsuarioSelecionadoId("");
      setSenhaCopiada(false);
    }
  };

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
              Personalize os logotipos da Ata, cores do sistema, banco de dados Google Planilhas e senhas de acesso.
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
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === "logos"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          Logos no Relatório
        </button>

        <button
          onClick={() => setActiveTab("cores")}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === "cores"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Palette className="w-4 h-4" />
          Cores do Sistema
        </button>

        <button
          onClick={() => setActiveTab("senhas")}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === "senhas"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Key className="w-4 h-4" />
          Redefinição de Senhas
        </button>

        <button
          onClick={() => setActiveTab("planilha")}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === "planilha"
              ? "bg-emerald-800 text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Database className="w-4 h-4 text-emerald-600" />
          Banco de Dados (Neon &amp; Backup)
        </button>

        <button
          onClick={() => setActiveTab("logs")}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === "logs"
              ? "text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
          style={activeTab === "logs" ? { backgroundColor: corPrimaria } : undefined}
        >
          <Bug className="w-4 h-4" />
          Logs &amp; Bugs
        </button>

        <button
          onClick={() => setActiveTab("sobre")}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === "sobre"
              ? "text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
          style={activeTab === "sobre" ? { backgroundColor: corPrimaria } : undefined}
        >
          <Info className="w-4 h-4" />
          Sobre o Sistema
        </button>

        <button
          onClick={() => setActiveTab("zerar")}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeTab === "zerar"
              ? "bg-red-800 text-white shadow-sm"
              : "text-red-700 hover:text-red-900 hover:bg-red-50"
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          Zerar Sistema (Reiniciar Ano)
        </button>
      </div>

      <ErrorBoundary sectionName={`Configurações (${activeTab})`} resetKeys={[activeTab]}>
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
                          placeholder="#BE123C"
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
                          placeholder="#4C0519"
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
                      onChange={(e) => handleBuscaUsuarioChange(e.target.value)}
                      placeholder="Filtrar por nome ou e-mail..."
                      className="w-full text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none"
                    />
                  </div>

                  <select
                    value={usuarioSelecionado ? usuarioSelecionado.id : ""}
                    onChange={(e) => {
                      setUsuarioSelecionadoId(e.target.value);
                      setSenhaCopiada(false);
                    }}
                    className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 outline-none bg-white font-medium"
                    required
                  >
                    <option value="">
                      {usuariosFiltrados.length === 0
                        ? "-- Nenhum usuário encontrado --"
                        : "-- Selecione um usuário --"}
                    </option>
                    {usuariosFiltrados.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nome} ({u.email}) - [{u.perfil}]
                      </option>
                    ))}
                  </select>
                </div>

                {/* Usuário Selecionado Card Resumo */}
                {usuarioSelecionado && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Usuário Selecionado:</span>
                      <span className="font-bold text-slate-800 text-sm block">{usuarioSelecionado.nome}</span>
                      <span className="text-slate-500 font-mono text-[11px] block">{usuarioSelecionado.email}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-bold text-[10px] uppercase">
                      {usuarioSelecionado.perfil}
                    </span>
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

      {/* =========================================================================
          ABA 4: BANCO DE DADOS NEON POSTGRESQL, BACKUP JSON E MIGRAÇÃO DO SHEETS
         ========================================================================= */}
      {activeTab === "planilha" && (
        <div className="space-y-6">
          {/* Banner de Status da Conexão Neon + Google Sheets */}
          <div className={`p-5 rounded-2xl border shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
            hasDatabase
              ? "bg-emerald-50/80 border-emerald-200 text-emerald-900"
              : "bg-red-50 border-red-200 text-red-900"
          }`}>
            <div className="flex items-center gap-3.5">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-inner ${
                hasDatabase ? "bg-emerald-600 text-white" : "bg-red-600 text-white"
              }`}>
                <Database className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-bold text-base">
                    {hasDatabase
                      ? "Banco de Dados PostgreSQL (Neon) Ativo"
                      : "DATABASE_URL não configurada"}
                  </h2>
                  <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                    hasDatabase ? "bg-emerald-200 text-emerald-900" : "bg-red-200 text-red-900"
                  }`}>
                    {hasDatabase ? "Neon Online" : "Offline"}
                  </span>
                  {statusPlanilha === "conectado" && (
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-900">
                      Google Sheets Configurado{latenciaPlanilha ? ` (${latenciaPlanilha}ms)` : ""}
                    </span>
                  )}
                </div>
                <p className="text-xs opacity-80 mt-0.5">
                  {hasDatabase
                    ? "Todos os dados (usuários, disciplinas, turmas, alunos, conselhos, permissões e atas) estão sendo persistidos diretamente no PostgreSQL Neon."
                    : "Configure a variável DATABASE_URL no arquivo .env.local para conectar ao banco PostgreSQL Neon."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                type="button"
                onClick={() => handleTestarConexao()}
                disabled={testandoConexao || !scriptUrl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-200 shadow-sm hover:bg-slate-50 transition cursor-pointer disabled:opacity-50 text-slate-700"
              >
                {testandoConexao ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                Testar Google Sheets
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Coluna 1 e 2: Backup JSON, Restauração para Neon e Migração do Sheets */}
            <div className="lg:col-span-2 space-y-6">
              {/* Card: Backup & Restauração JSON diretamente no Neon */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                    <Database className="w-5 h-5 text-emerald-600" />
                    Backup e Restauração JSON (PostgreSQL Neon)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Exporte uma cópia completa das 7 tabelas do Neon ou restaure um arquivo de Backup JSON existente sem duplicar registros.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-3">
                    <div>
                      <span className="font-bold text-slate-800 text-sm block">Exportar Backup JSON</span>
                      <span className="text-xs text-slate-600 block mt-0.5">
                        Baixa todas as {contagens.disciplinas} disciplinas, {contagens.turmas} turmas, {contagens.alunos} alunos e registros do Neon.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleBaixarBackup}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 rounded-lg transition cursor-pointer border border-slate-300 shadow-sm"
                    >
                      <Download className="w-4 h-4 text-slate-600" />
                      Baixar Backup JSON
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-col justify-between gap-3">
                    <div>
                      <span className="font-bold text-slate-800 text-sm block">Restaurar Backup JSON</span>
                      <span className="text-xs text-slate-600 block mt-0.5">
                        Importa um arquivo `.json` diretamente para o Neon usando upsert seguro (`ON CONFLICT`).
                      </span>
                    </div>
                    <div>
                      <input
                        type="file"
                        ref={fileInputBackupRef}
                        onChange={handleRestaurarBackupJson}
                        accept=".json,application/json"
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputBackupRef.current?.click()}
                        disabled={restaurandoBackup}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-sm transition cursor-pointer disabled:opacity-50"
                      >
                        {restaurandoBackup ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        {restaurandoBackup ? "Restaurando no Neon..." : "Restaurar Arquivo JSON"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card: Importar da Planilha Google para o Neon */}
              <div className="bg-white p-6 rounded-2xl border border-sky-200 shadow-sm space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                      <CloudDownload className="w-5 h-5 text-sky-600" />
                      Migrar / Importar da Planilha Google para o Neon
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Se você ainda utiliza a Planilha Google configurada em <code className="font-mono text-[11px]">GOOGLE_SCRIPT_URL</code>, importe todos os dados atuais diretamente para o PostgreSQL Neon em um clique.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <span className="font-bold text-slate-800 text-sm block">Importação Automática (1 Clique)</span>
                    <span className="text-xs text-slate-600 block mt-0.5">
                      {scriptUrl
                        ? "Planilha Google detectada. Clique ao lado para copiar os dados atuais para o Neon sem duplicar registros."
                        : "Informe e salve a URL do Apps Script abaixo para habilitar a importação da Planilha Google."}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleImportarDiretoDoSheets}
                      disabled={importandoSheetsDireto || !scriptUrl}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg shadow-sm hover:shadow transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      {importandoSheetsDireto ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CloudDownload className="w-4 h-4" />}
                      {importandoSheetsDireto ? "Importando..." : "Importar Sheets -> Neon"}
                    </button>

                    <button
                      type="button"
                      onClick={handleAbrirModalCarregar}
                      disabled={carregandoModelos || importandoPlanilha || !scriptUrl}
                      className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-sky-800 bg-white hover:bg-sky-100 border border-sky-300 rounded-lg transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      {carregandoModelos ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />}
                      Escolher Modelo
                    </button>
                  </div>
                </div>
              </div>

              {/* Card de Configuração da URL do Google Apps Script (Legado / Exportação) */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
                <div>
                  <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                    <Cloud className="w-5 h-5 text-emerald-600" />
                    URL da Planilha Google (Opcional — Migração e Exportação)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Utilizada apenas para importar dados antigos do Google Sheets para o Neon ou exportar cópias para a planilha.
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                      URL do Web App do Google Apps Script
                    </label>
                    <input
                      type="url"
                      value={scriptUrl}
                      onChange={(e) => setScriptUrl(e.target.value)}
                      placeholder="https://script.google.com/macros/s/AKfycbx.../exec"
                      className="w-full text-xs font-mono px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 outline-none"
                    />
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      A URL deve terminar com <strong className="font-mono">/exec</strong>.
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleSalvarUrlPlanilha("")}
                      disabled={salvandoUrlPlanilha}
                      className="text-xs text-slate-500 hover:text-slate-800 transition cursor-pointer"
                    >
                      Limpar URL
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleBaixarExcel}
                        disabled={baixandoExcel || statusPlanilha !== "conectado"}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition cursor-pointer border border-emerald-200 disabled:opacity-50"
                      >
                        {baixandoExcel ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
                        Excel (.xlsx)
                      </button>

                      <button
                        type="button"
                        onClick={handleSincronizarBancoComPlanilha}
                        disabled={sincronizandoBanco || !scriptUrl}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer border border-slate-200 disabled:opacity-50"
                      >
                        {sincronizandoBanco ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
                        Exportar Neon -&gt; Sheets
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSalvarUrlPlanilha()}
                        disabled={salvandoUrlPlanilha}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-sm hover:shadow transition cursor-pointer disabled:opacity-60"
                      >
                        {salvandoUrlPlanilha ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                        Salvar URL
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Coluna 3: Guia Rápido e Código Apps Script */}
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <ExternalLink className="w-4 h-4 text-emerald-600" />
                  Passo a Passo de Configuração
                </h3>
                
                <ol className="text-xs text-slate-600 space-y-2.5 list-decimal pl-4">
                  <li>Crie uma nova planilha no seu Google Drive (ex: <em>Banco Ata Conselho</em>).</li>
                  <li>Acesse o menu <strong>Extensões</strong> &gt; <strong>Apps Script</strong>.</li>
                  <li>Cole o código oficial do backend do sistema no editor.</li>
                  <li>Execute a função <strong className="font-mono text-emerald-700">setupInitialSheets</strong> para criar as 7 abas.</li>
                  <li>Clique em <strong>Implantar</strong> &gt; <strong>Nova implantação</strong> &gt; <strong>App da Web</strong> (com acesso: <em>Qualquer pessoa</em>).</li>
                  <li>Copie a URL do Web App gerada e cole no campo ao lado.</li>
                </ol>

                <div className="pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleCopiarCodigoAppsScript}
                    disabled={copiandoCodigo}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition cursor-pointer"
                  >
                    {copiouCodigoScript ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" />
                        Código Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-slate-600" />
                        Copiar Código do Google Apps Script
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Estrutura das 7 Abas */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs space-y-2">
                <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px] block">
                  Estrutura das 7 Abas na Planilha:
                </span>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] text-slate-600">
                  <span className="p-1 rounded bg-white border border-slate-200">1. Usuarios</span>
                  <span className="p-1 rounded bg-white border border-slate-200">2. Disciplinas</span>
                  <span className="p-1 rounded bg-white border border-slate-200">3. Turmas</span>
                  <span className="p-1 rounded bg-white border border-slate-200">4. Alunos</span>
                  <span className="p-1 rounded bg-white border border-slate-200">5. Conselhos</span>
                  <span className="p-1 rounded bg-white border border-slate-200">6. Permissoes</span>
                  <span className="p-1 rounded bg-white border border-slate-200 col-span-2">7. RegistrosAta</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          ABA 5: LOGS DE ERROS & RELATOS DE BUGS
         ========================================================================= */}
      {activeTab === "logs" && (
        <AdminErrorLogsTab corPrimaria={corPrimaria} />
      )}

      {/* =========================================================================
          ABA 5B: SOBRE O SISTEMA (INFORMAÇÕES INSTITUCIONAIS E VERSÃO)
         ========================================================================= */}
      {activeTab === "sobre" && (
        <AdminSystemInfoTab
          corPrimaria={corPrimaria}
          corPrimariaEscura={corPrimariaEscura}
        />
      )}

      {/* =========================================================================
          ABA 6: ZERAR SISTEMA / REINICIAR ANO LETIVO (ÁREA CRÍTICA)
         ========================================================================= */}
      {activeTab === "zerar" && (
        <div className="space-y-6">
          {/* Card Principal de Perigo / Limpeza */}
          <div className="bg-white rounded-2xl border-2 border-red-300 shadow-sm overflow-hidden">
            <div className="bg-red-600 text-white p-6 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0 border border-white/30 shadow-inner">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold">Zerar Dados do Sistema & Reinício de Ano Letivo</h2>
                <p className="text-xs text-red-100 mt-1 leading-relaxed">
                  Esta funcionalidade apaga todas as turmas, alunos matriculados, reuniões de conselho e registros de atas escolares para iniciar um novo ciclo letivo. As disciplinas cadastradas e os professores são preservados, e o usuário do coordenador <strong>nunca pode ser apagado</strong>.
                </p>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Comparativo: O que é apagado vs O que é preservado */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* O QUE SERÁ APAGADO */}
                <div className="p-4 rounded-xl border border-red-200 bg-red-50/70 space-y-2.5">
                  <span className="text-xs font-bold text-red-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Trash2 className="w-4 h-4 text-red-600" />
                    O que será APAGADO permanentemente:
                  </span>
                  <ul className="text-xs text-red-900 space-y-1.5 pl-2">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                      <strong>Todas as Turmas</strong> ({contagens.turmas} cadastradas atualmente)
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                      <strong>Todos os Alunos</strong> ({contagens.alunos} matriculados atualmente)
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                      <strong>Todos os Conselhos de Classe</strong> ({contagens.conselhos} instâncias)
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                      <strong>Todas as Permissões e Liberações</strong> de preenchimento
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                      <strong>Todos os Registros e Notas da Ata</strong> (indisciplina, frequência, dificuldades)
                    </li>
                  </ul>
                </div>

                {/* O QUE SERÁ PRESERVADO */}
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/70 space-y-2.5">
                  <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    O que será PRESERVADO intacto:
                  </span>
                  <ul className="text-xs text-emerald-900 space-y-1.5 pl-2">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <strong>Todas as Disciplinas Cadastradas</strong> ({contagens.disciplinas} matérias oficiais)
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <strong>Todos os Professores Cadastrados</strong> ({contagens.professores} docentes)
                    </li>
                    <li className="flex items-center gap-2 font-bold text-emerald-950 bg-emerald-100/70 p-1.5 rounded border border-emerald-300">
                      <Lock className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                      O Usuário do Coordenador (ADMIN) NUNCA PODE SER APAGADO!
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      Configurações visuais, logotipo e paleta de cores
                    </li>
                  </ul>
                </div>
              </div>

              {/* Confirmação de Segurança por Palavra-Chave */}
              <div className="pt-4 border-t border-slate-200 max-w-xl mx-auto text-center space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                    Confirmação de Segurança
                  </label>
                  <p className="text-xs text-slate-500 mb-3">
                    Para habilitar o botão de exclusão, digite a palavra <strong className="text-red-600 font-mono text-sm">ZERAR</strong> no campo abaixo:
                  </p>
                  <input
                    type="text"
                    value={textoConfirmacaoZerar}
                    onChange={(e) => setTextoConfirmacaoZerar(e.target.value.toUpperCase())}
                    placeholder="DIGITE ZERAR"
                    maxLength={10}
                    className="w-48 mx-auto text-center font-mono font-bold text-base px-3 py-2 rounded-lg border-2 border-slate-300 focus:border-red-600 outline-none uppercase tracking-widest"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleZerarSistema}
                    disabled={textoConfirmacaoZerar.trim().toUpperCase() !== "ZERAR" || zerandoSistema}
                    className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl text-xs font-bold text-white shadow-md transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-red-600 hover:bg-red-700 active:bg-red-800"
                  >
                    {zerandoSistema ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                    Zerar Todo o Sistema (Apagar Turmas e Registros)
                  </button>
                  <span className="block text-[11px] text-slate-400 mt-2">
                    Esta ação não afeta disciplinas, professores nem o usuário coordenador.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      </ErrorBoundary>
      {/* =========================================================================
          MODAL: CARREGAR DADOS DA PLANILHA GOOGLE (SELEÇÃO DE MODELO/VERSÃO)
         ========================================================================= */}
      {modalCarregarAberto && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Cabeçalho do Modal */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
                  <CloudDownload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Carregar Dados da Planilha Google</h3>
                  <p className="text-[11px] text-slate-500">Escolha a versão ou modelo e confirme a importação</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalCarregarAberto(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Corpo do Modal */}
            <div className="p-6 space-y-4">
              {/* Seleção de Modelo/Versão */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {modelosPlanilha.length > 1
                    ? "Selecione o Modelo / Versão da Planilha"
                    : "Modelo Detectado na Planilha"}
                </label>

                {modelosPlanilha.length > 1 ? (
                  <div className="space-y-2">
                    <select
                      value={modeloSelecionado}
                      onChange={(e) => setModeloSelecionado(e.target.value)}
                      className="w-full text-xs font-semibold px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-sky-600 outline-none bg-white"
                    >
                      {modelosPlanilha.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nome}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-500">
                      Existem {modelosPlanilha.length} versões ou abas disponíveis nesta planilha. Escolha acima qual deseja importar para o sistema.
                    </p>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="font-bold text-slate-800 text-xs block">
                      {modelosPlanilha[0]?.nome || "Modelo Principal Oficial (Abas Atuais)"}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      {modelosPlanilha[0]?.descricao || "Importação direta das 7 abas oficiais do Google Sheets."}
                    </span>
                  </div>
                )}
              </div>

              {/* Detalhes do Modelo Selecionado */}
              {(() => {
                const mod = modelosPlanilha.find((m) => m.id === modeloSelecionado) || modelosPlanilha[0];
                if (!mod || !mod.contagens) return null;
                return (
                  <div className="grid grid-cols-4 gap-2 pt-1 text-center">
                    <div className="p-2 rounded-lg bg-sky-50 border border-sky-100">
                      <span className="text-[10px] uppercase font-bold text-sky-600 block">Disciplinas</span>
                      <span className="text-sm font-bold text-slate-800">{mod.contagens.disciplinas || 0}</span>
                    </div>
                    <div className="p-2 rounded-lg bg-sky-50 border border-sky-100">
                      <span className="text-[10px] uppercase font-bold text-sky-600 block">Turmas</span>
                      <span className="text-sm font-bold text-slate-800">{mod.contagens.turmas || 0}</span>
                    </div>
                    <div className="p-2 rounded-lg bg-sky-50 border border-sky-100">
                      <span className="text-[10px] uppercase font-bold text-sky-600 block">Alunos</span>
                      <span className="text-sm font-bold text-slate-800">{mod.contagens.alunos || 0}</span>
                    </div>
                    <div className="p-2 rounded-lg bg-sky-50 border border-sky-100">
                      <span className="text-[10px] uppercase font-bold text-sky-600 block">Professores</span>
                      <span className="text-sm font-bold text-slate-800">{mod.contagens.professores ?? mod.contagens.usuarios ?? 0}</span>
                    </div>
                  </div>
                );
              })()}

              {/* Alerta de Confirmação de Segurança */}
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-900">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <span className="font-bold block">Atenção: Confirmação de Substituição</span>
                  <p className="text-amber-800">
                    Isso substituirá os dados atuais do sistema pelos dados da planilha selecionada. Deseja continuar?
                  </p>
                </div>
              </div>
            </div>

            {/* Rodapé do Modal */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setModalCarregarAberto(false)}
                disabled={importandoPlanilha}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarCarregamento}
                disabled={importandoPlanilha}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg shadow-sm transition disabled:opacity-50 cursor-pointer"
              >
                {importandoPlanilha ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CloudDownload className="w-3.5 h-3.5" />
                )}
                Confirmar e Carregar Dados
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
