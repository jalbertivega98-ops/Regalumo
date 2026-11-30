import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { ffmpegRun, mediaSeconds } from "./ffmpeg";
import { introCard, outroCard } from "./cards";
import type { Character } from "./characters";

/**
 * Montaje final: intro con el nombre (4 s) + mensaje del personaje + cierre REGALUMO (4,5 s),
 * con «Noche de paz» instrumental de fondo (grabación propia de una obra de dominio público,
 * ver scripts/video-musica.py), más baja mientras habla el personaje.
 * Salida: MP4 H.264 1920×1080, 30 fps, AAC, con «faststart» para verlo en el móvil al momento.
 */
const INTRO = 4;
const OUTRO = 4.5;
/** Tamaño máximo del archivo final (el bucket de Supabase admite 20 MB por archivo). */
const MAX_MB = 17;

export const MUSIC_FILE = path.join(process.cwd(), "assets/video/musica-noche-de-paz.mp3");

export async function composeVideo(opts: { raw: Buffer; character: Character; names: string }): Promise<{ video: Buffer; seconds: number }> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "rg-video-"));
  try {
    const raw = path.join(dir, "raw.mp4");
    const intro = path.join(dir, "intro.png");
    const outro = path.join(dir, "outro.png");
    const out = path.join(dir, "final.mp4");
    await Promise.all([
      fs.writeFile(raw, opts.raw),
      introCard(opts.character, opts.names).then((b) => fs.writeFile(intro, b)),
      outroCard(opts.character, opts.names).then((b) => fs.writeFile(outro, b)),
    ]);
    const d = await mediaSeconds(raw);
    if (!d || d < 1) throw new Error("El vídeo del proveedor está vacío o dañado");
    const total = INTRO + d + OUTRO;
    const kbps = Math.max(1200, Math.min(3500, Math.floor((MAX_MB * 8 * 1024) / total) - 170));
    const f = (n: number) => n.toFixed(2);

    const filter = [
      `[0:v]scale=1920:1080,zoompan=z='min(zoom+0.0005,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${INTRO * 30}:s=1920x1080:fps=30,setsar=1,format=yuv420p,fade=t=in:st=0:d=0.8,fade=t=out:st=${f(INTRO - 0.5)}:d=0.5[v0]`,
      `[1:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=black,fps=30,setsar=1,format=yuv420p,fade=t=in:st=0:d=0.5,fade=t=out:st=${f(Math.max(0, d - 0.6))}:d=0.6[v1]`,
      `[2:v]scale=1920:1080,fps=30,setsar=1,format=yuv420p,fade=t=in:st=0:d=0.6,fade=t=out:st=${f(OUTRO - 1)}:d=1[v2]`,
      `[v0][v1][v2]concat=n=3:v=1:a=0[v]`,
      // Voz: empieza tras la intro, en estéreo.
      `[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${INTRO * 1000}|${INTRO * 1000},apad=whole_dur=${f(total)}[voice]`,
      // Música: más alta en intro y cierre, muy suave bajo la voz.
      `[3:a]aresample=44100,aformat=channel_layouts=stereo,atrim=0:${f(total)},asetpts=PTS-STARTPTS,volume='if(between(t,${f(INTRO - 0.4)},${f(INTRO + d + 0.2)}),0.09,0.42)':eval=frame,afade=t=in:st=0:d=1.2,afade=t=out:st=${f(total - 2.5)}:d=2.5[music]`,
      `[voice][music]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100[a]`,
    ].join(";");

    await ffmpegRun([
      // La intro entra como UNA imagen: zoompan genera sus ${INTRO * 30} fotogramas (con -loop
      // los multiplicaría por cada fotograma de entrada y taparía el resto del vídeo).
      "-i", intro,
      "-i", raw,
      "-loop", "1", "-t", String(OUTRO), "-i", outro,
      "-stream_loop", "-1", "-i", MUSIC_FILE,
      "-filter_complex", filter,
      "-map", "[v]", "-map", "[a]",
      "-t", f(total),
      "-c:v", "libx264", "-preset", "veryfast", "-profile:v", "high", "-b:v", `${kbps}k`, "-maxrate", `${Math.round(kbps * 1.4)}k`, "-bufsize", `${kbps * 2}k`,
      "-pix_fmt", "yuv420p", "-r", "30",
      "-c:a", "aac", "-b:a", "160k",
      "-movflags", "+faststart",
      out,
    ]);
    return { video: await fs.readFile(out), seconds: total };
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}
