import { AppConfig } from "@/types";
import { useEffect, useState } from "react";

const SETTINGS_KEY = "ata_escola_settings";

export const TEMAS_PREDEFINIDOS = [
  {
    nome: "Carmesim / Vinho Escolar (Padrão)",
    corPrimaria: "#BE123C",
    corPrimariaEscura: "#4C0519",
    corBadge: "bg-rose-100 text-rose-800",
  },
  {
    nome: "Azul Clássico Institucional",
    corPrimaria: "#0284c7",
    corPrimariaEscura: "#0c4a6e",
    corBadge: "bg-sky-100 text-sky-800",
  },
  {
    nome: "Azul Marinho / Escolar",
    corPrimaria: "#1d4ed8",
    corPrimariaEscura: "#172554",
    corBadge: "bg-blue-100 text-blue-800",
  },
  {
    nome: "Verde Esmeralda Institucional",
    corPrimaria: "#059669",
    corPrimariaEscura: "#064e3b",
    corBadge: "bg-emerald-100 text-emerald-800",
  },
  {
    nome: "Índigo Real",
    corPrimaria: "#4f46e5",
    corPrimariaEscura: "#1e1b4b",
    corBadge: "bg-indigo-100 text-indigo-800",
  },
  {
    nome: "Grafite / Slate Moderno",
    corPrimaria: "#475569",
    corPrimariaEscura: "#0f172a",
    corBadge: "bg-slate-200 text-slate-800",
  },
  {
    nome: "Roxo / Ametista",
    corPrimaria: "#7c3aed",
    corPrimariaEscura: "#3b0764",
    corBadge: "bg-purple-100 text-purple-800",
  },
  {
    nome: "Azul Petróleo / Teal",
    corPrimaria: "#0d9488",
    corPrimariaEscura: "#134e4a",
    corBadge: "bg-teal-100 text-teal-800",
  },
  {
    nome: "Laranja Âmbar",
    corPrimaria: "#ea580c",
    corPrimariaEscura: "#7c2d12",
    corBadge: "bg-orange-100 text-orange-800",
  },
];

export const CONFIG_PADRAO: AppConfig = {
  corPrimaria: "#BE123C",
  corPrimariaEscura: "#4C0519",
  temaNome: "Carmesim / Vinho Escolar (Padrão)",
  nomeEscola: "UNIDADE ESCOLAR / COLÉGIO ESTADUAL",
  subtituloEscola: "SECRETARIA DE ESTADO DE EDUCAÇÃO",
  logoEsquerdaUrl: "",
  logoDireitaUrl: "",
};

/**
 * Converte cor HEX para uma versão escurecida (para cabeçalhos, gradientes e bordas)
 */
export function generateDarkerColor(hex: string, percent = 35): string {
  let cleanHex = hex.replace("#", "");
  if (cleanHex.length === 3) {
    cleanHex = cleanHex.split("").map((c) => c + c).join("");
  }
  if (cleanHex.length !== 6) return "#4C0519";

  const num = parseInt(cleanHex, 16);
  let r = (num >> 16);
  let g = ((num >> 8) & 0x00ff);
  let b = (num & 0x0000ff);

  const factor = (100 - percent) / 100;
  r = Math.max(0, Math.floor(r * factor));
  g = Math.max(0, Math.floor(g * factor));
  b = Math.max(0, Math.floor(b * factor));

  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * Aplica as variáveis CSS personalizadas no elemento raiz do documento
 */
export function applyThemeToCss(config: AppConfig): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const primary = config.corPrimaria || "#BE123C";
  const dark = config.corPrimariaEscura || "#4C0519";

  root.style.setProperty("--color-primary", primary);
  root.style.setProperty("--color-primary-dark", dark);
  root.style.setProperty("--primary-color", primary);
  root.style.setProperty("--topbar-color", dark);
}

export function getStoredSettings(): AppConfig {
  if (typeof window === "undefined") return CONFIG_PADRAO;
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    if (!data) {
      applyThemeToCss(CONFIG_PADRAO);
      return CONFIG_PADRAO;
    }
    const rawParsed = JSON.parse(data);
    delete rawParsed.googleScriptUrl;
    const parsed = { ...CONFIG_PADRAO, ...rawParsed };
    
    // Se o usuário ainda tinha o antigo padrão azul (#0284c7) no localStorage, migra para o novo padrão oficial
    if (
      !parsed.corPrimaria ||
      (parsed.corPrimaria.toLowerCase() === "#0284c7" && parsed.corPrimariaEscura?.toLowerCase() === "#0c4a6e")
    ) {
      parsed.corPrimaria = CONFIG_PADRAO.corPrimaria;
      parsed.corPrimariaEscura = CONFIG_PADRAO.corPrimariaEscura;
      parsed.temaNome = CONFIG_PADRAO.temaNome;
    }

    applyThemeToCss(parsed);
    return parsed;
  } catch {
    applyThemeToCss(CONFIG_PADRAO);
    return CONFIG_PADRAO;
  }
}

export function saveStoredSettings(config: AppConfig): void {
  if (typeof window === "undefined") return;
  const sanitized: AppConfig = {
    corPrimaria: config.corPrimaria,
    corPrimariaEscura: config.corPrimariaEscura,
    temaNome: config.temaNome,
    nomeEscola: config.nomeEscola,
    subtituloEscola: config.subtituloEscola,
    logoEsquerdaUrl: config.logoEsquerdaUrl,
    logoDireitaUrl: config.logoDireitaUrl,
  };
  applyThemeToCss(sanitized);
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(sanitized));
  window.dispatchEvent(new CustomEvent("app-settings-changed", { detail: sanitized }));
}

export function useSettings(): AppConfig {
  const [config, setConfig] = useState<AppConfig>(CONFIG_PADRAO);

  useEffect(() => {
    const current = getStoredSettings();
    setConfig(current);
    applyThemeToCss(current);

    const handleUpdate = (e: any) => {
      if (e.detail) {
        setConfig(e.detail);
        applyThemeToCss(e.detail);
      } else {
        const updated = getStoredSettings();
        setConfig(updated);
        applyThemeToCss(updated);
      }
    };

    window.addEventListener("app-settings-changed", handleUpdate);
    window.addEventListener("storage", handleUpdate);

    return () => {
      window.removeEventListener("app-settings-changed", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  return config;
}
