import { videoConfig } from "./config";
import { ffmpegRun } from "./ffmpeg";
import { ConfigError } from "./tts";
import type { Character } from "./characters";

/**
 * Animación del personaje con sincronización labial a partir de:
 *  - la imagen base del personaje (cinematográfica, creada una vez y reutilizada en todos los pedidos),
 *  - el audio del pedido (ElevenLabs).
 *
 * Proveedor: HeyGen, API oficial v3 (`POST /v3/videos` con `type: "image"`, motor Avatar IV),
 * 1080p 16:9, sin marca de agua. Tarifa comprobada el 30/11/2026: 2,31 $/min de vídeo generado,
 * cobrado por segundos, sin suscripción. Comparativa con alternativas en docs/VIDEO-MAGICO.md.
 */
export interface RenderRequest {
  jobId: string;
  character: Character;
  imageUrl: string;
  audioUrl: string;
  callbackUrl: string;
  /** Solo para la simulación local. */
  mockAudio?: Buffer;
}

export type RenderStatus =
  | { state: "pending" }
  | { state: "completed"; videoUrl: string; seconds: number }
  | { state: "failed"; reason: string };

const HEYGEN = "https://api.heygen.com";

async function heygen<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(HEYGEN + path, {
    ...init,
    headers: { "x-api-key": videoConfig.heygenKey, "Content-Type": "application/json", Accept: "application/json", ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(60_000),
  });
  const body = await res.text();
  if (!res.ok) {
    const msg = `HeyGen ${res.status}: ${body.slice(0, 400)}`;
    // Clave mala o sin saldo: queda «bloqueado» (se reintenta solo) en vez de gastar reintentos.
    throw [401, 402, 403].includes(res.status) || /insufficient|credit|quota/i.test(body) ? new ConfigError(msg) : new Error(msg);
  }
  return JSON.parse(body) as T;
}

export async function startRender(r: RenderRequest): Promise<{ providerId: string }> {
  if (videoConfig.mock) return { providerId: "mock_" + r.jobId };
  if (!videoConfig.heygenKey) throw new Error("Falta HEYGEN_API_KEY");
  const data = await heygen<{ data: { video_id: string } }>("/v3/videos", {
    method: "POST",
    body: JSON.stringify({
      type: "image",
      image: { type: "url", url: r.imageUrl },
      audio_url: r.audioUrl,
      resolution: "1080p",
      aspect_ratio: "16:9",
      motion_prompt: r.character.motion,
      expressiveness: "medium",
      output_format: "mp4",
      title: `REGALUMO ${r.jobId}`,
      callback_url: r.callbackUrl,
      callback_id: r.jobId,
    }),
  });
  if (!data?.data?.video_id) throw new Error("HeyGen no devolvió el identificador del vídeo");
  return { providerId: data.data.video_id };
}

export async function renderStatus(providerId: string): Promise<RenderStatus> {
  if (videoConfig.mock) return { state: "completed", videoUrl: "mock://" + providerId, seconds: 0 };
  const res = await heygen<{ data: { status: string; video_url?: string; duration?: number | null; failure_message?: string; failure_code?: string } }>(
    `/v3/videos/${encodeURIComponent(providerId)}`,
  );
  const v = res.data;
  if (v.status === "completed" && v.video_url) return { state: "completed", videoUrl: v.video_url, seconds: Number(v.duration) || 0 };
  if (v.status === "failed") return { state: "failed", reason: `${v.failure_code ?? ""} ${v.failure_message ?? ""}`.trim() || "error desconocido" };
  return { state: "pending" };
}

/** Descarga el vídeo terminado del proveedor. */
export async function downloadRender(videoUrl: string, mockAudio?: Buffer): Promise<Buffer> {
  if (videoUrl.startsWith("mock://")) return mockVideo(mockAudio);
  const res = await fetch(videoUrl, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`No se pudo descargar el vídeo del proveedor (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}

/** Coste estimado del render (para el panel). */
export function renderCostEur(seconds: number) {
  const c = videoConfig.cost;
  return (seconds / 60) * c.heygenUsdPerMin * c.usdToEur;
}

/** Vídeo de simulación: fondo con degradado y el audio del pedido (solo desarrollo y pruebas). */
async function mockVideo(audio?: Buffer): Promise<Buffer> {
  const { promises: fs } = await import("fs");
  const os = await import("os");
  const path = await import("path");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "rg-mock-"));
  try {
    const a = path.join(dir, "a.mp3");
    await fs.writeFile(a, audio ?? Buffer.alloc(0));
    const out = path.join(dir, "v.mp4");
    await ffmpegRun([
      "-f", "lavfi", "-i", "gradients=s=640x360:c0=0x3B0B12:c1=0xC9A227:speed=0.02:r=25",
      ...(audio ? ["-i", a] : ["-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono"]),
      "-shortest", "-t", "30", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", out,
    ]);
    return await fs.readFile(out);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}
