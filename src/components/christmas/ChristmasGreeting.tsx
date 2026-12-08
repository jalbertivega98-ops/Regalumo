"use client";
import { useChristmas } from "./useChristmas";

/** Felicitación en el pie de página durante la temporada. */
export function ChristmasGreeting() {
  const on = useChristmas();
  if (!on) return null;
  return (
    <p className="mx-auto max-w-7xl px-4 pt-5 text-sm text-white/85">
      <span aria-hidden>🎄 </span>
      ¡Felices fiestas! Todos nuestros regalos se descargan al momento: perfectos aunque sea a última hora, también la noche de Reyes.
    </p>
  );
}
