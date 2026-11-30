import { spawn } from "child_process";
import { existsSync } from "fs";
import path from "path";

/**
 * FFmpeg (binario estático del paquete ffmpeg-static, incluido en la función de Vercel con
 * outputFileTracingIncludes). Se usa para montar intro + mensaje + cierre y mezclar la música.
 */
export function ffmpegPath(): string {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  const local = path.join(process.cwd(), "node_modules", "ffmpeg-static", "ffmpeg");
  if (existsSync(local)) return local;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const p = require("ffmpeg-static") as string | null;
  if (!p) throw new Error("FFmpeg no está disponible en este servidor");
  return p;
}

/** Ejecuta ffmpeg y devuelve lo que escriba en stdout (si la salida es «pipe:1»). */
export function ffmpegRun(args: string[], timeoutMs = 240_000): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegPath(), ["-hide_banner", "-loglevel", "error", "-y", ...args]);
    const out: Buffer[] = [];
    let err = "";
    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
      reject(new Error("FFmpeg ha tardado demasiado"));
    }, timeoutMs);
    proc.stdout.on("data", (d: Buffer) => out.push(d));
    proc.stderr.on("data", (d: Buffer) => (err += d.toString()).slice(-4000));
    proc.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    proc.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(Buffer.concat(out));
      else reject(new Error(`FFmpeg terminó con código ${code}: ${err.slice(-600)}`));
    });
  });
}

/** Duración en segundos leyendo la salida de ffmpeg (sin ffprobe). */
export async function mediaSeconds(file: string): Promise<number> {
  return new Promise((resolve) => {
    const proc = spawn(ffmpegPath(), ["-hide_banner", "-i", file]);
    let err = "";
    proc.stderr.on("data", (d: Buffer) => (err += d.toString()));
    proc.on("close", () => {
      const m = err.match(/Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/);
      resolve(m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0);
    });
    proc.on("error", () => resolve(0));
  });
}
