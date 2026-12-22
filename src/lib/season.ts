/**
 * Temporada de Navidad de REGALUMO: del 1 de diciembre al 6 de enero (Reyes), ambos incluidos,
 * en hora de Madrid. Fuera de esas fechas la decoración desaparece sola, sin tocar el código.
 */
export function isChristmasDecorSeason(d: Date): boolean {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", month: "numeric", day: "numeric" }).formatToParts(d);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  return month === 12 || (month === 1 && day <= 6);
}
