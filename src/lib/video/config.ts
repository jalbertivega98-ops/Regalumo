import { config } from "../config";
import { getStore } from "../store";
import { CHARACTER_IDS, type CharacterId } from "./characters";

/**
 * Configuración del vídeo mágico. Las claves de API viven SOLO en variables de entorno del
 * servidor (Vercel) y nunca llegan al navegador.
 */
function num(name: string, fallback: number) {
  const n = Number(process.env[name]);
  return process.env[name] && Number.isFinite(n) ? n : fallback;
}

export const videoConfig = {
  /** Simulación local para desarrollo y pruebas automáticas (nunca en producción). */
  mock: process.env.VIDEO_MODE === "mock" && process.env.NODE_ENV !== "production",
  anthropicKey: (process.env.ANTHROPIC_API_KEY || "").trim(),
  scriptModel: process.env.VIDEO_SCRIPT_MODEL || "claude-opus-5-5",
  elevenKey: (process.env.ELEVENLABS_API_KEY || "").trim(),
  ttsModel: process.env.ELEVENLABS_MODEL || "eleven_v3",
  heygenKey: (process.env.HEYGEN_API_KEY || "").trim(),
  /** Costes para el panel (se pueden ajustar si cambian las tarifas). */
  cost: {
    usdToEur: num("VIDEO_USD_EUR", 0.95),
    heygenUsdPerMin: num("HEYGEN_USD_PER_MIN", 2.31),
    elevenEurPer1kChars: num("ELEVENLABS_EUR_PER_1K_CHARS", 0.3),
    claudeUsdPerMInput: 4,
    claudeUsdPerMOutput: 20,
    /** Comisión estimada de Stripe para tarjetas europeas. */
    stripePct: num("STRIPE_FEE_PCT", 1.5),
    stripeFixedCents: num("STRIPE_FEE_FIXED_CENTS", 25),
    vatPct: num("VAT_PCT", 21),
  },
  /** Reintentos automáticos por paso antes de pasar a revisión manual. */
  maxAttempts: 3,
  /** Renders de vídeo automáticos como máximo por pedido (cada uno cuesta dinero). */
  maxRenders: 2,
  /** Días que se guarda el vídeo (y los datos del niño) después de entregarlo. */
  retentionDays: num("RETENTION_VIDEO_DAYS", 30),
  /** Plazo que se promete en la web. */
  promiseHours: 24,
};

export interface VideoSettings {
  /** Imagen base de cada personaje (subida desde el panel; se reutiliza en todos los pedidos). */
  images: Partial<Record<CharacterId, { key: string; contentType: string; updatedAt: string }>>;
  /** Vídeos de demostración publicados en la web (id del trabajo de demo por personaje). */
  demos: Partial<Record<CharacterId, string>>;
}

export async function getVideoSettings(): Promise<VideoSettings> {
  try {
    const s = await getStore().get<Partial<VideoSettings>>("settings", "video");
    return { images: s?.images ?? {}, demos: s?.demos ?? {} };
  } catch {
    return { images: {}, demos: {} };
  }
}

export async function saveVideoSettings(s: VideoSettings) {
  await getStore().put("settings", "video", s);
}

export interface SalesStatus {
  open: boolean;
  characters: CharacterId[];
  missing: string[];
}

/** ¿Se puede vender ya? Solo si hay claves y la imagen base del personaje. */
export async function videoSalesStatus(): Promise<SalesStatus> {
  const s = await getVideoSettings();
  if (videoConfig.mock) return { open: true, characters: [...CHARACTER_IDS], missing: [] };
  const missing: string[] = [];
  // El guion con IA es el que reescribe con naturalidad lo que cuentan los padres; las plantillas quedan como respaldo.
  if (!videoConfig.anthropicKey) missing.push("ANTHROPIC_API_KEY");
  if (!videoConfig.elevenKey) missing.push("ELEVENLABS_API_KEY");
  if (!videoConfig.heygenKey) missing.push("HEYGEN_API_KEY");
  if (!config.email.resendKey) missing.push("RESEND_API_KEY");
  if (!process.env.SUPABASE_URL) missing.push("SUPABASE_URL");
  const characters = CHARACTER_IDS.filter((c) => s.images[c]);
  if (!characters.length) missing.push("Imagen de al menos un personaje (panel › Vídeos mágicos)");
  return { open: missing.length === 0, characters, missing };
}
