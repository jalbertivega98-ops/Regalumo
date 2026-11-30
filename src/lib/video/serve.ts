import type { FileStore } from "../store";

/**
 * Sirve un vídeo privado: en producción redirige a un enlace firmado de 1 hora (Supabase),
 * porque una función de Vercel no puede devolver archivos de más de 4,5 MB. En local lo
 * sirve directamente, con soporte de rangos para que el reproductor pueda avanzar.
 */
export async function serveVideo(files: FileStore, key: string, req: Request, downloadName?: string) {
  const signed = await files.signedUrl(key, 3600, downloadName);
  if (signed) return Response.redirect(signed, 302);
  const f = await files.get(key);
  if (!f) return new Response("No encontrado", { status: 404 });
  const headers: Record<string, string> = {
    "Content-Type": f.contentType || "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex",
  };
  if (downloadName) headers["Content-Disposition"] = `attachment; filename="${downloadName}"`;
  const range = req.headers.get("range")?.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const size = f.data.length;
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    return new Response(new Uint8Array(f.data.subarray(start, end + 1)), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new Response(new Uint8Array(f.data), { headers: { ...headers, "Content-Length": String(f.data.length) } });
}
