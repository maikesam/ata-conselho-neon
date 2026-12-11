export interface NormalizarFotoResult {
  url: string;
  isGoogleDrive: boolean;
  converted: boolean;
}

const DRIVE_HOST_REGEX = /(?:^|\.)drive\.google\.com$/i;
const DOCS_HOST_REGEX = /(?:^|\.)docs\.google\.com$/i;
const DRIVE_USERCONTENT_REGEX = /(?:^|\.)drive\.usercontent\.google\.com$/i;
const LH3_HOST_REGEX = /(?:^|\.)lh3\.googleusercontent\.com$/i;

function extractGoogleDriveId(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname;

    if (LH3_HOST_REGEX.test(host)) {
      const lhMatch = parsed.pathname.match(/\/d\/([a-zA-Z0-9_-]{10,})/i);
      if (lhMatch && lhMatch[1]) {
        return lhMatch[1].split("=")[0];
      }
      return null;
    }

    const isDriveHost =
      DRIVE_HOST_REGEX.test(host) ||
      DOCS_HOST_REGEX.test(host) ||
      DRIVE_USERCONTENT_REGEX.test(host);

    if (!isDriveHost) return null;

    // Ex.: /file/d/<ID>/view... ou /d/<ID>/...
    const fileMatch = parsed.pathname.match(/\/(?:file\/)?d\/([a-zA-Z0-9_-]{10,})/i);
    if (fileMatch && fileMatch[1]) {
      return fileMatch[1];
    }

    // Ex.: /open?id=<ID>, /uc?id=<ID>, /thumbnail?id=<ID>
    const idParam = parsed.searchParams.get("id");
    if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam.trim())) {
      return idParam.trim();
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Valida e normaliza URLs de foto de alunos.
 * Converte automaticamente qualquer variação de link do Google Drive para o endpoint CDN direto:
 *   https://lh3.googleusercontent.com/d/<ID>=w400
 * Mantém intactas URLs diretas válidas (http/https, caminhos relativos /..., ou data:image/...).
 */
export function normalizarUrlFoto(rawInput: unknown): NormalizarFotoResult {
  const raw = String(rawInput ?? "").trim();
  if (!raw) {
    return { url: "", isGoogleDrive: false, converted: false };
  }

  // Permite caminhos relativos (/alunos/foto.jpg) e data URLs de imagem seguras
  if (raw.startsWith("/")) {
    return { url: raw, isGoogleDrive: false, converted: false };
  }
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(raw)) {
    return { url: raw, isGoogleDrive: false, converted: false };
  }

  // Exige protocolo http/https para URLs externas
  if (!/^https?:\/\//i.test(raw)) {
    return { url: "", isGoogleDrive: false, converted: false };
  }

  const driveId = extractGoogleDriveId(raw);
  if (driveId) {
    const directUrl = `https://lh3.googleusercontent.com/d/${driveId}=w400`;
    return {
      url: directUrl,
      isGoogleDrive: true,
      converted: raw !== directUrl,
    };
  }

  return { url: raw, isGoogleDrive: false, converted: false };
}
