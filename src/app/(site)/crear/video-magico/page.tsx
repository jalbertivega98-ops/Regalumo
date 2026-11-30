import type { Metadata } from "next";
import { Suspense } from "react";
import { VideoWizard } from "@/components/video/VideoWizard";

export const metadata: Metadata = {
  title: "Crea tu vídeo mágico de Papá Noel o los Reyes Magos",
  robots: { index: false, follow: true },
  alternates: { canonical: "/video-personalizado-papa-noel-reyes-magos" },
};

export default function Page() {
  return (
    <Suspense fallback={<p className="p-10 text-center">Cargando…</p>}>
      <VideoWizard />
    </Suspense>
  );
}
