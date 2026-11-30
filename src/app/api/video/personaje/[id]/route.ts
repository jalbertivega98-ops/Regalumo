import { getFiles } from "@/lib/store";
import { isCharacterId } from "@/lib/video/characters";
import { getVideoSettings } from "@/lib/video/config";

type Ctx = { params: Promise<{ id: string }> };

/** Imagen base del personaje (pública: no contiene datos de nadie). */
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!isCharacterId(id)) return new Response("No encontrado", { status: 404 });
  const img = (await getVideoSettings()).images[id];
  const f = img ? await getFiles().get(img.key) : null;
  if (!f) return new Response("No encontrado", { status: 404 });
  return new Response(new Uint8Array(f.data), { headers: { "Content-Type": f.contentType, "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}
