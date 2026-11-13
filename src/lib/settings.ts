import { AppConfig } from "@/types";
import { useEffect, useState } from "react";

const SETTINGS_KEY = "ata_escola_settings";

export const TEMAS_PREDEFINIDOS = [
  {
    nome: "Azul Clássico (Padrão)",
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
    nome: "Vinho / Bordô Acadêmico",
    corPrimaria: "#be123c",
    corPrimariaEscura: "#4c0519",
    corBadge: "bg-rose-100 text-rose-800",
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
];

export const CONFIG_PADRAO: AppConfig = {
  corPrimaria: "#0284c7",
  corPrimariaEscura: "#0c4a6e",
  temaNome: "Azul Clássico (Padrão)",
  nomeEscola: "UNIDADE ESCOLAR / COLÉGIO ESTADUAL",
  subtituloEscola: "SECRETARIA DE ESTADO DE EDUCAÇÃO",
  logoEsquerdaUrl: "",
  logoDireitaUrl: "",
};

export function getStoredSettings(): AppConfig {
  if (typeof window === "undefined") return CONFIG_PADRAO;
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    if (!data) return CONFIG_PADRAO;
    return { ...CONFIG_PADRAO, ...JSON.parse(data) };
  } catch {
    return CONFIG_PADRAO;
  }
}

export function saveStoredSettings(config: AppConfig): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(config));
  window.dispatchEvent(new CustomEvent("app-settings-changed", { detail: config }));
}

export function useSettings(): AppConfig {
  const [config, setConfig] = useState<AppConfig>(CONFIG_PADRAO);

  useEffect(() => {
    setConfig(getStoredSettings());

    const handleUpdate = (e: any) => {
      if (e.detail) {
        setConfig(e.detail);
      } else {
        setConfig(getStoredSettings());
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
