import { videoConfig } from "./config";
import { LANGUAGES, type VideoData } from "./model";
import { characterOf } from "./model";
import { ttsText } from "./script";
import { ffmpegRun } from "./ffmpeg";

/**
 * Voz del personaje con ElevenLabs (API oficial, text-to-speech). Una sola llamada por pedido
 * con el guion completo: así la entonación es continua. El audio se guarda y se reutiliza en
 * los reintentos del vídeo, de modo que la voz no se paga dos veces.
 *
 * eleven_v3 interpreta las etiquetas [chuckles], [warmly]… y las pausas con «...».
 */
export async function synthesize(script: string, d: VideoData): Promise<{ audio: Buffer; chars: number; costEur: number }> {
  const text = ttsText(script, d);
  const chars = text.length;
  const costEur = (chars / 1000) * videoConfig.cost.elevenEurPer1kChars;
  if (videoConfig.mock) return { audio: await mockSpeech(text), chars, costEur: 0 };
  if (!videoConfig.elevenKey) throw new ConfigError("Falta ELEVENLABS_API_KEY");
  const ch = characterOf(d);
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(ch.voiceId)}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": videoConfig.elevenKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({
      text,
      model_id: videoConfig.ttsModel,
      language_code: LANGUAGES[d.language].tts,
      // v3: 0.5 = «Natural» (equilibrio entre expresividad y estabilidad).
      voice_settings: { stability: 0.5, similarity_boost: 0.8, use_speaker_boost: true },
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) {
    const msg = `ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`;
    // Clave mala o sin saldo: no se gastan reintentos; queda «bloqueado» y se reintenta solo cada 10 min.
    throw [401, 402, 403].includes(res.status) ? new ConfigError(msg) : new Error(msg);
  }
  const audio = Buffer.from(await res.arrayBuffer());
  if (audio.length < 2000) throw new Error("ElevenLabs devolvió un audio vacío");
  return { audio, chars, costEur };
}

/** Duración aproximada de un MP3 a 128 kbps (constante). */
export const mp3Seconds = (buf: Buffer, kbps = 128) => (buf.length * 8) / (kbps * 1000);

export class ConfigError extends Error {}

/** Audio de prueba (desarrollo): tono suave con la duración aproximada del guion leído. */
async function mockSpeech(text: string) {
  const words = text.split(/\s+/).length;
  const secs = Math.max(4, Math.min(30, Math.round(words / 2.3 / 4)));
  return ffmpegRun(["-f", "lavfi", "-i", `sine=frequency=220:duration=${secs}`, "-af", "volume=0.2", "-ar", "44100", "-ac", "1", "-b:a", "128k", "-f", "mp3", "pipe:1"]);
}
