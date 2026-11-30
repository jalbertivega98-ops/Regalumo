import sharp from "sharp";
import { handle, json } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";
import { HttpError } from "@/lib/projects";
import { getFiles } from "@/lib/store";
import { isCharacterId } from "@/lib/video/characters";
import { getVideoSettings, saveVideoSettings } from "@/lib/video/config";

/**
 * Imagen base de un personaje (se crea una vez, p. ej. en HeyGen o con otra herramienta con
 * licencia comercial, y se reutiliza en todos los pedidos). Se normaliza a 1920×1080 JPEG.
 */
export const POST = handle(async (req: Request) => {
  await requireAdmin();
  const form = await req.formData().catch(() => null);
  const character = form?.get("character");
  const file = form?.get("file");
  if (!isCharacterId(character)) throw new HttpError(400, "Personaje no válido");
  if (!(file instanceof File)) throw new HttpError(400, "Falta la imagen");
  if (file.size > 15 * 1024 * 1024) throw new HttpError(413, "La imagen supera 15 MB");
  let jpg: Buffer;
  try {
    jpg = await sharp(Buffer.from(await file.arrayBuffer())).rotate().resize(1920, 1080, { fit: "cover", position: "attention" }).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
  } catch {
    throw new HttpError(400, "No se ha podido leer la imagen");
  }
  const key = `video/personajes/${character}.jpg`;
  await getFiles().put(key, jpg, "image/jpeg");
  const s = await getVideoSettings();
  s.images[character] = { key, contentType: "image/jpeg", updatedAt: new Date().toISOString() };
  await saveVideoSettings(s);
  return json({ ok: true });
});

export const DELETE = handle(async (req: Request) => {
  await requireAdmin();
  const character = new URL(req.url).searchParams.get("character");
  if (!isCharacterId(character)) throw new HttpError(400, "Personaje no válido");
  const s = await getVideoSettings();
  delete s.images[character];
  await saveVideoSettings(s);
  return json({ ok: true });
});
