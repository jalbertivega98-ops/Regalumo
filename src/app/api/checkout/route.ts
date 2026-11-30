import { handle, json } from "@/lib/http";
import { HttpError, loadOwned, tokenFrom } from "@/lib/projects";
import { startCheckout } from "@/lib/payments/orders";
import { clean } from "@/lib/security/text";
import { cleanCampaign, isSource } from "@/lib/traffic";
import type { SkuId } from "@/lib/products/catalog";
import { prepareVideoCheckout } from "@/lib/video/model";

export const POST = handle(async (req: Request) => {
  const body = await req.json().catch(() => ({}));
  const project = await loadOwned(String(body.projectId || ""), tokenFrom(req));
  const email = clean(body.email, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "El correo electrónico no es válido.");
  let sku: SkuId = body.sku === "pack" ? "pack" : project.product;
  if (project.product === "video") {
    // La modalidad sale de los datos guardados (no del navegador) y todo se valida antes de cobrar.
    const v = await prepareVideoCheckout(project, email);
    sku = v.sku;
  }
  const r = await startCheckout({
    project,
    sku,
    promoCode: clean(body.promo, 24) || undefined,
    email: email || undefined,
    consent: body.consent === true,
    // Tipo de origen de la visita («google», «tiktok»…) para saber qué canales venden.
    source: isSource(body.src) ? body.src : undefined,
    campaign: cleanCampaign(body.camp) || undefined,
  });
  return json(r);
});
