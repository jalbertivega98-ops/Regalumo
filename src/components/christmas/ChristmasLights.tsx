"use client";
import { useChristmas } from "./useChristmas";

/** Guirnalda de luces que cuelga bajo la cabecera. Solo CSS (dos fondos repetidos), sin imágenes que descargar. */
export function ChristmasLights({ hidden = false }: { hidden?: boolean }) {
  const on = useChristmas();
  if (!on) return null;
  return (
    <span
      aria-hidden
      className={`xmas-lights pointer-events-none absolute inset-x-0 top-full block transition-opacity duration-500 ${hidden ? "opacity-0" : "opacity-100"}`}
    >
      <span className="xmas-glow xmas-glow-a" />
      <span className="xmas-glow xmas-glow-b" />
    </span>
  );
}
