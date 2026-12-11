import { Conselho, Turma } from "@/types";

export interface AnoLetivoDetection {
  anosDisponiveis: number[];
  anoPadrao: number;
}

function parseValidYear(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1990 || n > 2100) return null;
  return Math.trunc(n);
}

/**
 * Detecta automaticamente os anos letivos disponíveis e define o ano padrão:
 * 1. Ano corrente se houver turma ou conselho aberto/cadastrado nele;
 * 2. Caso contrário, o ano mais recente com conselho ABERTO;
 * 3. Caso contrário, o ano mais recente cadastrado (ou o ano corrente).
 */
export function detectarAnoLetivo(params: {
  turmas?: Pick<Turma, "ano_letivo">[];
  conselhos?: Pick<Conselho, "ano" | "status">[];
}): AnoLetivoDetection {
  const anoCorrente = new Date().getFullYear();
  const anosSet = new Set<number>([anoCorrente]);
  const anosComDados = new Set<number>();
  const anosConselhoAberto: number[] = [];

  for (const t of params.turmas || []) {
    const y = parseValidYear(t.ano_letivo);
    if (y !== null) {
      anosSet.add(y);
      anosComDados.add(y);
    }
  }

  for (const c of params.conselhos || []) {
    const y = parseValidYear(c.ano);
    if (y !== null) {
      anosSet.add(y);
      anosComDados.add(y);
      if (!c.status || String(c.status).toUpperCase() === "ABERTO") {
        anosConselhoAberto.push(y);
      }
    }
  }

  const anosDisponiveis = Array.from(anosSet).sort((a, b) => b - a);

  let anoPadrao = anoCorrente;
  if (anosConselhoAberto.includes(anoCorrente) || anosComDados.has(anoCorrente)) {
    anoPadrao = anoCorrente;
  } else if (anosConselhoAberto.length > 0) {
    anoPadrao = Math.max(...anosConselhoAberto);
  } else if (anosComDados.size > 0) {
    anoPadrao = Math.max(...Array.from(anosComDados));
  }

  return { anosDisponiveis, anoPadrao };
}

/**
 * Compara o ano de uma turma/conselho com o filtro selecionado ("ALL" ou "2026").
 * Seguro para registros antigos que eventualmente não tenham ano preenchido.
 */
export function matchesAnoLetivo(valorAno: unknown, filtroAno: string): boolean {
  if (!filtroAno || filtroAno === "ALL") return true;
  const parsed = parseValidYear(valorAno);
  if (parsed === null) return false;
  return String(parsed) === String(filtroAno);
}
