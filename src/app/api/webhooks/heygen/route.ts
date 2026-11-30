import { checkCallback, getJob, kick, saveJob } from "@/lib/video/jobs";

/**
 * Aviso de HeyGen cuando termina un vídeo (`callback_url` del render). No nos fiamos del
 * contenido del aviso: la URL va firmada con nuestro secreto y, al recibirlo, se vuelve a
 * consultar el estado real a la API de HeyGen antes de descargar nada.
 */
export const maxDuration = 300;

export async function POST(req: Request) {
  const u = new URL(req.url);
  const id = u.searchParams.get("j") || "";
  if (!checkCallback(id, u.searchParams.get("s") || "")) return new Response("Firma no válida", { status: 403 });
  const job = await getJob(id);
  if (!job) return new Response("ok");
  if (job.step === "wait_render" && job.state === "waiting") {
    // Se adelanta la siguiente consulta (estaba programada «dentro de un rato») y se lanza ya.
    await saveJob({ ...job, nextRunAt: undefined });
    kick(job.id, 280_000);
  }
  return new Response("ok");
}
