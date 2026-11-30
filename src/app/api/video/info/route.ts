import { handle, json } from "@/lib/http";
import { getPrices } from "@/lib/settings";
import { config } from "@/lib/config";
import { getVideoSettings, videoSalesStatus } from "@/lib/video/config";

/** Lo que necesita el asistente: si se vende ya, qué personajes, precios e imágenes. */
export const GET = handle(async () => {
  const [status, prices, settings] = await Promise.all([videoSalesStatus(), getPrices(), getVideoSettings()]);
  return json({
    open: status.open,
    characters: status.characters,
    prices: { video: prices.video, video_premium: prices.video_premium, video_hermanos: prices.video_hermanos },
    images: Object.fromEntries(Object.entries(settings.images).map(([k, v]) => [k, `/api/video/personaje/${k}?v=${encodeURIComponent(v!.updatedAt)}`])),
    demos: Object.keys(settings.demos),
    emails: Boolean(config.email.resendKey),
  });
});
