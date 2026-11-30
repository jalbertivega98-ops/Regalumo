import { getFiles } from "@/lib/store";
import { isCharacterId } from "@/lib/video/characters";
import { getVideoSettings } from "@/lib/video/config";
import { getJob } from "@/lib/video/jobs";
import { serveVideo } from "@/lib/video/serve";

type Ctx = { params: Promise<{ character: string }> };

/** Vídeo de demostración publicado desde el panel (datos ficticios, se indica en la web). */
export async function GET(req: Request, { params }: Ctx) {
  const { character } = await params;
  if (!isCharacterId(character)) return new Response("No encontrado", { status: 404 });
  const id = (await getVideoSettings()).demos[character];
  const job = id ? await getJob(id) : null;
  if (!job?.demo || job.state !== "ready" || !job.finalKey) return new Response("No encontrado", { status: 404 });
  return serveVideo(getFiles(), job.finalKey, req);
}
