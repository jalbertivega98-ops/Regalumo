import { handle } from "@/lib/http";
import { HttpError } from "@/lib/projects";
import { checkOrderToken, downloadExpired, type Order } from "@/lib/payments/orders";
import { getFiles, getStore } from "@/lib/store";
import { getJob } from "@/lib/video/jobs";
import { serveVideo } from "@/lib/video/serve";

type Ctx = { params: Promise<{ orderId: string }> };

/**
 * Ver o descargar el vídeo de un pedido (enlace privado del pedido, válido 30 días).
 * Redirige a un enlace temporal de 1 hora del almacenamiento privado.
 */
export const GET = handle(async (req: Request, { params }: Ctx) => {
  const { orderId } = await params;
  const u = new URL(req.url);
  if (!checkOrderToken(orderId, u.searchParams.get("k") || "")) throw new HttpError(403, "Enlace no válido");
  const order = await getStore().get<Order>("orders", orderId);
  if (!order || order.status !== "paid") throw new HttpError(402, "El pago de este pedido no está confirmado.");
  if (downloadExpired(order)) throw new HttpError(410, "El enlace ha caducado y el vídeo se ha borrado por privacidad. Escríbenos si necesitas ayuda.");
  const item = order.items.find((i) => i.product === "video" && i.projectId);
  const job = item?.projectId ? await getJob(item.projectId) : null;
  if (!job?.finalKey || job.state !== "ready") throw new HttpError(404, "El vídeo todavía se está preparando.");
  return serveVideo(getFiles(), job.finalKey, req, u.searchParams.get("dl") === "1" ? "video-magico-regalumo.mp4" : undefined);
});
