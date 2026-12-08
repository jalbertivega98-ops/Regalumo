"use client";
import { usePathname } from "next/navigation";
import { useChristmas } from "./useChristmas";

// Posiciones fijas (no aleatorias): siempre igual, sin saltos. [izquierda %, tamaño px, duración s, retraso s]
const FLAKES: [number, number, number, number][] = [
  [4, 10, 14, -2], [13, 14, 18, -9], [22, 8, 12, -5], [31, 12, 16, -12], [41, 9, 13, -1],
  [50, 15, 19, -7], [59, 8, 12, -10], [68, 12, 17, -3], [77, 10, 14, -13], [86, 14, 18, -6],
  [94, 9, 13, -11], [9, 8, 15, -14], [36, 10, 16, -15], [64, 9, 14, -16], [81, 8, 15, -4], [97, 11, 17, -8],
];

/** Nieve suave solo en la primera pantalla de las páginas de venta. Nunca en el editor, el pago ni las descargas. */
export function Snowfall() {
  const on = useChristmas();
  const pathname = usePathname() ?? "/";
  const quiet = /^\/(crear|jugar|pedido|mis-pedidos|legal)(\/|$)/.test(pathname);
  if (!on || quiet) return null;
  return (
    <div aria-hidden className="xmas-snow pointer-events-none absolute inset-x-0 top-0 z-30 overflow-hidden">
      {FLAKES.map(([left, size, dur, delay], i) => (
        <span
          key={i}
          className="xmas-flake"
          style={{ left: `${left}%`, width: size, height: size, animationDuration: `${dur}s`, animationDelay: `${delay}s` }}
        />
      ))}
    </div>
  );
}
