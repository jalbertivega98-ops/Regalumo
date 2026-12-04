import type { Metadata } from "next";
import { Suspense } from "react";
import { LetterEditor } from "@/components/letter/LetterEditor";

export const metadata: Metadata = {
  title: "Crea gratis la carta de los Reyes Magos o Papá Noel",
  robots: { index: false, follow: true },
  alternates: { canonical: "/carta-de-los-reyes-magos-personalizada" },
};

export default function Page() {
  return (
    <Suspense fallback={<p className="p-10 text-center">Cargando…</p>}>
      <LetterEditor />
    </Suspense>
  );
}
