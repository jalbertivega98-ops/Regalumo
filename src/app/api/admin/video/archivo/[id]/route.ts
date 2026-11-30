import { isAdmin } from "@/lib/admin";
import { getFiles } from "@/lib/store";
import { getJob } from "@/lib/video/jobs";
import { serveVideo } from "@/lib/video/serve";

type Ctx = { params: Promise<{ id: string }> };

/** Audio o vídeo final de un trabajo, solo para el panel. */
export async function GET(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return new Response("Acceso restringido", { status: 401 });
  const j = await getJob((await params).id);
  const kind = new URL(req.url).searchParams.get("tipo");
  const key = kind === "voz" ? j?.audioKey : j?.finalKey;
  if (!key) return new Response("No encontrado", { status: 404 });
  return serveVideo(getFiles(), key, req);
}
