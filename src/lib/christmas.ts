/**
 * Cuenta atrás de la cabecera en Navidad (hora de Madrid): hasta Nochebuena y, después, hasta Reyes.
 * Recordar que el PDF llega al momento es la gran ventaja frente a los regalos con envío.
 */
export function christmasCountdown(d: Date): { icon: string; text: string } {
  const [y, m, day] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(d).split("-").map(Number);
  const today = Date.UTC(y, m - 1, day);
  const daysTo = (target: number) => Math.round((target - today) / 86400000);
  const plural = (n: number, what: string) => (n === 1 ? `Mañana es ${what}` : `Faltan ${n} días para ${what}`);
  if (m === 11 || (m === 12 && day < 24)) return { icon: "🎄", text: plural(daysTo(Date.UTC(y, 11, 24)), "Nochebuena") };
  if (m === 12 && day === 24) return { icon: "🎄", text: "Hoy es Nochebuena" };
  const reyes = Date.UTC(m === 12 ? y + 1 : y, 0, 6);
  const n = daysTo(reyes);
  if (m === 12 || (m === 1 && day < 6)) return { icon: "👑", text: plural(n, "Reyes") };
  if (m === 1 && day === 6) return { icon: "👑", text: "Hoy es Reyes" };
  return { icon: "🎄", text: "Regalos de Navidad" };
}
