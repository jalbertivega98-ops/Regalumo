import Link from "next/link";
import { getStore } from "@/lib/store";
import type { Order } from "@/lib/payments/orders";
import type { Project } from "@/lib/projects";
import { formatEur } from "@/lib/products/catalog";
import { CHARACTERS, CHARACTER_IDS } from "@/lib/video/characters";
import { getVideoSettings, videoConfig, videoSalesStatus } from "@/lib/video/config";
import { childNames, parseVideo } from "@/lib/video/model";
import { stepLabel, totalCost, type VideoJob } from "@/lib/video/jobs";
import { eur2, netRevenueEur } from "@/lib/video/money";
import { Stat, Table, fmtDate } from "@/components/admin/ui";
import { CharacterImageForm, DemoControls } from "@/components/admin/VideoAdmin";
import { CharacterPortrait } from "@/components/video/CharacterPortrait";

const STATE: Record<VideoJob["state"], string> = {
  working: "En marcha",
  waiting: "Esperando al proveedor",
  ready: "Entregado",
  failed: "⚠️ Revisión manual",
  blocked: "⛔ Falta configuración",
  expired: "Borrado (caducado)",
};

export default async function Videos() {
  const store = getStore();
  const [jobs, status, settings] = await Promise.all([store.list<VideoJob>("videojobs", 2000), videoSalesStatus(), getVideoSettings()]);
  jobs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const orders = new Map<string, Order>();
  const projects = new Map<string, Project>();
  await Promise.all(
    jobs.slice(0, 300).map(async (j) => {
      if (j.orderId) {
        const o = await store.get<Order>("orders", j.orderId);
        if (o) orders.set(j.orderId, o);
      }
      if (j.state !== "expired") {
        const p = await store.get<Project>("projects", j.projectId);
        if (p) projects.set(j.projectId, p);
      }
    }),
  );

  const sold = jobs.filter((j) => !j.demo && j.orderId && orders.get(j.orderId)?.status === "paid");
  const revenue = sold.reduce((s, j) => s + netRevenueEur(orders.get(j.orderId!)!.amountCents), 0);
  const cost = jobs.reduce((s, j) => s + totalCost(j), 0);
  const soldCost = sold.reduce((s, j) => s + totalCost(j), 0);
  const demoCost = jobs.filter((j) => j.demo).reduce((s, j) => s + totalCost(j), 0);
  const pendingReview = jobs.filter((j) => j.state === "failed" || j.state === "blocked").length;

  const who = (j: VideoJob) => {
    const p = projects.get(j.projectId);
    if (!p) return j.label ?? "—";
    try {
      const d = parseVideo(p.data);
      return `${CHARACTERS[d.character].name} → ${childNames(d)}`;
    } catch {
      return "—";
    }
  };
  const latestDemo = (c: string) =>
    jobs.find((j) => {
      if (!j.demo) return false;
      try {
        return parseVideo(projects.get(j.projectId)?.data).character === c;
      } catch {
        return false;
      }
    });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-black">Vídeos mágicos</h1>

      <div className={`card p-5 ${status.open ? "" : "ring-2 ring-coral"}`}>
        <p className="font-bold">{status.open ? "✅ A la venta" : "⛔ Todavía no se puede comprar"}{videoConfig.mock ? " (modo simulado de desarrollo)" : ""}</p>
        {!status.open && (
          <>
            <p className="mt-1 text-sm">Falta:</p>
            <ul className="mt-1 list-disc pl-5 text-sm">{status.missing.map((m) => <li key={m}><code>{m}</code></li>)}</ul>
          </>
        )}
        <p className="hint mt-2">
          Guion: {videoConfig.anthropicKey ? `IA (${videoConfig.scriptModel}), con plantillas de respaldo` : "plantillas (falta ANTHROPIC_API_KEY)"} · Voz: ElevenLabs {videoConfig.ttsModel} · Vídeo: HeyGen Avatar IV 1080p · Se guarda {videoConfig.retentionDays} días.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Vídeos vendidos" value={sold.length} />
        <Stat label="Ingreso neto" value={eur2(revenue)} note="Sin IVA y sin comisión de Stripe" />
        <Stat label="Coste de los vendidos" value={eur2(soldCost)} note="Guion + voz + animación" />
        <Stat label="Margen" value={eur2(revenue - soldCost)} note={sold.length ? `${eur2((revenue - soldCost) / sold.length)} por vídeo` : undefined} />
        <Stat label="Por revisar" value={pendingReview} note={`Coste total con pruebas: ${eur2(cost)} (demos: ${eur2(demoCost)})`} />
      </div>

      <section>
        <h2 className="font-display text-2xl font-bold">Personajes</h2>
        <p className="hint">
          Cada personaje necesita su imagen base (16:9, fotorrealista, mirando a cámara, con licencia comercial). Se usa en todos los pedidos y en la web.
          Solo se venden los personajes que tienen imagen.
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CHARACTER_IDS.map((c) => {
            const img = settings.images[c];
            const demo = latestDemo(c);
            return (
              <div key={c} className="card space-y-3 p-4">
                <CharacterPortrait id={c} src={img ? `/api/video/personaje/${c}?v=${encodeURIComponent(img.updatedAt)}` : undefined} className="aspect-video" />
                <CharacterImageForm character={c} has={!!img} />
                <details>
                  <summary className="cursor-pointer text-xs font-semibold">Prompt para crear la imagen</summary>
                  <p className="mt-1 text-xs text-ink-soft">{CHARACTERS[c].imagePrompt}</p>
                </details>
                <div className="text-xs">
                  Demostración:{" "}
                  {demo ? <Link className="underline" href={`/admin/videos/${demo.id}`}>{STATE[demo.state]}</Link> : "ninguna"}
                  {settings.demos[c] && <span className="ml-1 rounded-full bg-mint/20 px-2 font-bold">publicada</span>}
                </div>
                <DemoControls character={c} demoId={demo?.id} demoReady={demo?.state === "ready"} published={!!settings.demos[c] && settings.demos[c] === demo?.id} />
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold">Pedidos y pruebas</h2>
        <Table
          head={["Fecha", "Vídeo", "Tipo", "Estado", "Paso", "Pago", "Ingreso neto", "Coste", "Margen", "Errores"]}
          rows={jobs.map((j) => {
            const o = j.orderId ? orders.get(j.orderId) : undefined;
            const net = o?.status === "paid" ? netRevenueEur(o.amountCents) : 0;
            return [
              fmtDate(j.createdAt),
              <Link key="l" className="font-semibold underline" href={`/admin/videos/${j.id}`}>{who(j)}</Link>,
              j.demo ? "Demostración" : o ? `${formatEur(o.amountCents)} · ${o.sku}` : "—",
              STATE[j.state],
              j.state === "ready" || j.state === "expired" ? "—" : stepLabel(j.step),
              j.demo ? "—" : o ? (o.status === "paid" ? "Pagado" : o.status) : "—",
              j.demo ? "—" : eur2(net),
              eur2(totalCost(j)),
              j.demo ? "—" : eur2(net - totalCost(j)),
              j.errors.length ? <span key="e" title={j.errors.at(-1)?.message}>{j.errors.length}</span> : "0",
            ];
          })}
          empty="Todavía no hay vídeos."
        />
      </section>
    </div>
  );
}
