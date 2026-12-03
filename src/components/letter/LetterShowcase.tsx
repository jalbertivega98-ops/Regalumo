import { composeLetter } from "@/lib/letter/compose";
import { demoLetter, type LetterData } from "@/lib/letter/model";
import { CertificateSheet, LetterSheet } from "./LetterPreview";

/** Ejemplo real de la carta (mismo texto y diseño que el PDF) para las páginas públicas. */
export function LetterShowcase({ variant = "reyes" }: { variant?: "reyes" | "papanoel" | "verdad" }) {
  const patch: Partial<LetterData> =
    variant === "papanoel"
      ? { sender: "papanoel" }
      : variant === "verdad"
        ? { kind: "verdad", children: [{ name: "Hugo", gender: "nino", age: "8" }], helpers: "papá y mamá", siblings: "Martina", memory: "la bici roja que apareció en el salón" }
        : {};
  const c = composeLetter(demoLetter(patch), new Date(2026, 11, 3));
  return (
    <figure className="relative mx-auto max-w-md pb-24 sm:pb-28">
      <div className="rotate-[-1.5deg]">
        <LetterSheet c={c} paper="pergamino" watermark={false} />
      </div>
      <div className="absolute -right-1 bottom-0 w-[52%] rotate-[3deg] sm:-right-12">
        <CertificateSheet c={c} cert={c.certificates[0]} paper="pergamino" watermark={false} />
      </div>
      <figcaption className="sr-only">Ejemplo de carta y {c.certificates[0].title.toLowerCase()} con datos de prueba.</figcaption>
    </figure>
  );
}
