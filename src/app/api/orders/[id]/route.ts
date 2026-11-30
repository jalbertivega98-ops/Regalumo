import { handle, json } from "@/lib/http";
import { checkOrderToken, downloadExpired, orderToken, paymentsMode, type Order } from "@/lib/payments/orders";
import { getStore } from "@/lib/store";
import { HttpError, type Project } from "@/lib/projects";
import { PRODUCTS, skuName } from "@/lib/products/catalog";
import { playUrl } from "@/lib/escape/play";
import { STEPS_ORDER, enqueueVideo, getJob, isDue, kick, stepLabel } from "@/lib/video/jobs";
import { CHARACTERS } from "@/lib/video/characters";
import { childNames, parseVideo } from "@/lib/video/model";

/** Estado del vídeo mágico para la página del pedido (y empujón si se había quedado parado). */
async function videoInfo(order: Order, projectId: string, p: Project | null, expired: boolean) {
  const job = await getJob(projectId);
  if (!job) {
    // Red de seguridad: si al confirmar el pago no se llegó a crear el trabajo, se crea ahora.
    if (order.status === "paid" && !expired) await enqueueVideo({ projectId, orderId: order.id });
    return { state: "queued", label: "En cola", progress: 0 };
  }
  if (order.status === "paid" && isDue(job)) kick(job.id, 200_000);
  const k = encodeURIComponent(orderToken(order.id));
  const ready = job.state === "ready" && !expired && !!job.finalKey;
  let who: { character: string; names: string } | null = null;
  try {
    if (p) {
      const d = parseVideo(p.data);
      who = { character: CHARACTERS[d.character].name, names: childNames(d) };
    }
  } catch {
    /* sin datos */
  }
  return {
    state: job.state === "expired" ? "expired" : ready ? "ready" : job.state === "failed" ? "review" : "working",
    label: job.state === "failed" ? "Lo estamos revisando a mano" : stepLabel(job.step),
    progress: Math.round((STEPS_ORDER.indexOf(job.step) / (STEPS_ORDER.length - 1)) * 100),
    watchUrl: ready ? `/api/video/ver/${order.id}?k=${k}` : null,
    downloadUrl: ready ? `/api/video/ver/${order.id}?k=${k}&dl=1` : null,
    ...who,
  };
}

type Ctx = { params: Promise<{ id: string }> };

/** Si hay un vídeo mágico parado, esta consulta lo vuelve a poner en marcha (en segundo plano). */
export const maxDuration = 300;

export const GET = handle(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  const k = new URL(req.url).searchParams.get("k") || "";
  if (!checkOrderToken(id, k)) throw new HttpError(403, "Enlace no válido");
  const order = await getStore().get<Order>("orders", id);
  if (!order) throw new HttpError(404, "Pedido no encontrado");
  const expired = downloadExpired(order);
  const items = await Promise.all(
    order.items.map(async (it) => {
      const p = it.projectId ? await getStore().get<Project>("projects", it.projectId) : null;
      return {
        product: it.product,
        name: it.product === "video" ? skuName(order.sku) : PRODUCTS[it.product].name,
        editorPath: PRODUCTS[it.product].editorPath,
        projectId: it.projectId,
        ready: order.status === "paid" && !!p && p.status === "paid",
        video: it.product === "video" && it.projectId ? await videoInfo(order, it.projectId, p, expired) : undefined,
        downloadUrl: order.status === "paid" && p && !expired && it.product !== "video" ? `/api/download/${order.id}/${p.id}?k=${encodeURIComponent(orderToken(order.id))}` : null,
        // El panel de juego no caduca con la descarga: el juego puede jugarse más adelante.
        playUrl: order.status === "paid" && p && p.status === "paid" && it.product === "escape" ? playUrl(p.id).replace(/^https?:\/\/[^/]+/, "") : null,
      };
    }),
  );
  return json({
    id: order.id,
    sku: order.sku,
    status: order.status,
    amountCents: order.amountCents,
    paidAt: order.paidAt,
    expired,
    provider: order.provider,
    mode: paymentsMode(),
    items,
  });
});
