import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { orderUrl, type Order } from "@/lib/payments/orders";
import type { Project } from "@/lib/projects";
import { formatEur, skuName } from "@/lib/products/catalog";
import { CHARACTERS } from "@/lib/video/characters";
import { BEHAVIOR, GENDER, LETTER, LANGUAGES, parseVideo, type VideoData } from "@/lib/video/model";
import { getJob, stepLabel, totalCost } from "@/lib/video/jobs";
import { eur2, netRevenueEur } from "@/lib/video/money";
import { fmtDate } from "@/components/admin/ui";
import { ScriptEditor, VideoActions } from "@/components/admin/VideoAdmin";

type Ctx = { params: Promise<{ id: string }> };

const label = (map: Record<string, string | { label: string }>, id?: string) => {
  const v = id ? map[id] : undefined;
  return v === undefined ? id ?? "—" : typeof v === "string" ? v : v.label;
};

export default async function VideoDetail({ params }: Ctx) {
  const j = await getJob((await params).id);
  if (!j) notFound();
  const store = getStore();
  const [order, project] = await Promise.all([
    j.orderId ? store.get<Order>("orders", j.orderId) : null,
    j.state === "expired" ? null : store.get<Project>("projects", j.projectId),
  ]);
  let data: VideoData | null = null;
  try {
    data = project ? parseVideo(project.data) : null;
  } catch {
    data = null;
  }
  const net = order?.status === "paid" ? netRevenueEur(order.amountCents) : 0;
  const cost = totalCost(j);

  return (
    <div className="space-y-5">
      <Link href="/admin/videos" className="text-sm underline">← Vídeos mágicos</Link>
      <h1 className="font-display text-3xl font-black">
        {data ? `${CHARACTERS[data.character].name} para ${data.children.map((c) => c.name).join(", ")}` : j.label ?? j.id}
        {j.demo && <span className="ml-2 rounded-full bg-sun px-2 py-0.5 align-middle text-xs">Demostración</span>}
      </h1>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card space-y-1 p-5 text-sm">
          <p className="font-bold">Estado</p>
          <p>{j.state === "ready" ? "Entregado" : j.state === "expired" ? "Borrado por caducidad" : `${j.state} · ${stepLabel(j.step)}`}</p>
          <p className="hint">Creado {fmtDate(j.createdAt)} · actualizado {fmtDate(j.updatedAt)}</p>
          {j.readyAt && <p className="hint">Listo {fmtDate(j.readyAt)} · se borra {fmtDate(j.expiresAt)}</p>}
          <p className="hint">Renders pagados: {j.renders} · correos enviados: {j.emailsSent}{j.providerId ? ` · id proveedor ${j.providerId}` : ""}</p>
        </div>
        <div className="card space-y-1 p-5 text-sm">
          <p className="font-bold">Pago</p>
          {order ? (
            <>
              <p>{skuName(order.sku)} · {formatEur(order.amountCents)} · {order.status === "paid" ? "Pagado" : order.status}</p>
              <p className="hint">{order.email ?? "sin correo"} · {fmtDate(order.paidAt)}</p>
              <a className="underline" href={orderUrl(order.id)} target="_blank" rel="noreferrer">Enlace privado del cliente</a>
            </>
          ) : (
            <p className="hint">{j.demo ? "Demostración interna (sin pago)" : "Sin pedido"}</p>
          )}
        </div>
        <div className="card space-y-1 p-5 text-sm">
          <p className="font-bold">Costes</p>
          <p>Guion {eur2(j.costs.scriptEur)} · voz {eur2(j.costs.voiceEur)} · animación {eur2(j.costs.videoEur)}</p>
          <p>Total <strong>{eur2(cost)}</strong>{order?.status === "paid" && <> · ingreso neto {eur2(net)} · margen <strong>{eur2(net - cost)}</strong></>}</p>
          <p className="hint">{j.audioSeconds ? `Voz ${j.audioSeconds.toFixed(0)} s · ` : ""}{j.ttsChars ? `${j.ttsChars} caracteres · ` : ""}{j.finalSeconds ? `vídeo final ${j.finalSeconds.toFixed(0)} s` : ""}</p>
        </div>
      </div>

      {j.state !== "expired" && (
        <div className="card p-5">
          <p className="mb-3 font-bold">Acciones</p>
          <VideoActions id={j.id} hasOrder={!!order} ready={j.state === "ready"} demo={!!j.demo} hasRaw={!!j.rawKey} />
        </div>
      )}

      {j.finalKey && (
        <div className="card p-5">
          <p className="mb-3 font-bold">Vídeo final</p>
          <video className="aspect-video w-full max-w-3xl rounded-xl bg-black" controls preload="metadata" src={`/api/admin/video/archivo/${j.id}`} />
        </div>
      )}
      {j.audioKey && (
        <div className="card p-5">
          <p className="mb-2 font-bold">Voz</p>
          <audio controls preload="none" src={`/api/admin/video/archivo/${j.id}?tipo=voz`} className="w-full max-w-xl" />
        </div>
      )}

      {j.script && (
        <div className="card space-y-2 p-5">
          <p className="font-bold">Guion <span className="hint font-normal">({j.script.source === "ia" ? `IA ${j.script.model ?? ""}` : "plantilla"} · {fmtDate(j.script.at)})</span></p>
          {j.script.notes.length > 0 && <ul className="hint list-disc pl-5">{j.script.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
          <ScriptEditor id={j.id} text={j.script.text} />
        </div>
      )}

      {data && (
        <div className="card p-5 text-sm">
          <p className="mb-2 font-bold">Datos de personalización</p>
          <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-[max-content_1fr]">
            <dt className="font-semibold">Modalidad</dt><dd>{skuName(data.plan)}</dd>
            <dt className="font-semibold">Idioma</dt><dd>{label(LANGUAGES, data.language)}</dd>
            {data.children.map((c, i) => (
              <div key={i} className="contents">
                <dt className="font-semibold">Niño/a {i + 1}</dt>
                <dd>
                  {c.name}{c.pronunciation ? ` (se pronuncia «${c.pronunciation}»)` : ""} · {label(GENDER, c.gender)} · {c.age} años
                  {c.birthdayDay && c.birthdayMonth ? ` · cumple el ${c.birthdayDay}/${c.birthdayMonth}` : ""}
                  <br />Carta: {label(LETTER, c.letter)} · Regalo: {c.gift || "—"} · Se ha portado: {label(BEHAVIOR, c.behavior)}
                  <br />Bien: {c.didWell || "—"} · Mejorar: {c.improve || "—"} · Aficiones: {c.hobbies || "—"}
                </dd>
              </div>
            ))}
            <dt className="font-semibold">Acompañante</dt><dd>{data.companion || "—"}</dd>
            <dt className="font-semibold">Mensaje de la familia</dt><dd>{data.parentMessage || "—"}</dd>
            <dt className="font-semibold">Autorización tutor</dt><dd>{data.guardianConsentAt ? fmtDate(data.guardianConsentAt) : data.guardianConsent ? "Sí" : "No"}</dd>
          </dl>
        </div>
      )}

      {j.errors.length > 0 && (
        <div className="card p-5 text-sm">
          <p className="mb-2 font-bold">Errores ({j.errors.length})</p>
          <ul className="space-y-1">
            {j.errors.slice(-15).reverse().map((e, i) => (
              <li key={i}><span className="hint">{fmtDate(e.at)} · {stepLabel(e.step)}:</span> {e.message}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
