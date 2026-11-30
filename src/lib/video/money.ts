import { videoConfig } from "./config";

/**
 * Ingreso neto de un pedido en euros: precio pagado sin IVA y menos la comisión estimada de
 * Stripe. Es lo que queda para cubrir el coste de generar el vídeo.
 */
export function netRevenueEur(amountCents: number) {
  const c = videoConfig.cost;
  const gross = amountCents / 100;
  const fee = (gross * c.stripePct) / 100 + c.stripeFixedCents / 100;
  return gross / (1 + c.vatPct / 100) - fee;
}

export const eur2 = (n: number) => `${n.toFixed(2).replace(".", ",")} €`;
