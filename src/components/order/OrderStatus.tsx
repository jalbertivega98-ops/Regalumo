"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, eur, saveOrderKey, savePackCredit } from "@/lib/client";

type VideoDto = { state: "queued" | "working" | "review" | "ready" | "expired"; label: string; progress: number; watchUrl?: string | null; downloadUrl?: string | null; character?: string; names?: string };
type Item = { product: string; name: string; editorPath: string; projectId: string | null; ready: boolean; downloadUrl: string | null; playUrl?: string | null; video?: VideoDto };
type OrderDto = { id: string; sku: string; status: string; amountCents: number; expired: boolean; provider: string; items: Item[] };

function CopyLink() {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setDone(true);
      setTimeout(() => setDone(false), 2500);
    } catch {
      window.prompt("Copia este enlace:", window.location.href);
    }
  };
  return (
    <button type="button" className="btn btn-ghost !py-2" onClick={copy} aria-live="polite">
      {done ? "¡Enlace copiado!" : "Copiar mi enlace"}
    </button>
  );
}

export function OrderStatus({ id, k, emails = false, contact }: { id: string; k: string; emails?: boolean; contact?: string }) {
  const [order, setOrder] = useState<OrderDto | null>(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    saveOrderKey(id, k);
    let stop = false;
    const load = async () => {
      try {
        const o = await api<OrderDto>(`/api/orders/${id}?k=${encodeURIComponent(k)}`);
        if (stop) return;
        setOrder(o);
        if (o.status === "paid" && o.sku === "pack" && o.items.some((i) => !i.projectId)) savePackCredit(id, k);
        if (o.status === "pending") {
          setTries((t) => t + 1);
          setTimeout(load, 2000);
        } else if (o.status === "paid" && o.items.some((i) => i.video && (i.video.state === "working" || i.video.state === "queued"))) {
          // El vídeo mágico se está haciendo: se consulta cada 15 s (y cada consulta lo mantiene en marcha).
          setTimeout(load, 15_000);
        }
      } catch (e) {
        if (!stop) setError((e as Error).message);
      }
    };
    load();
    return () => {
      stop = true;
    };
  }, [id, k]);

  if (error) return <p role="alert" className="rounded-xl bg-coral/10 p-4 font-semibold text-coral-dark">{error}</p>;
  if (!order) return <p>Cargando tu pedido…</p>;

  if (order.status === "pending")
    return (
      <div className="card p-6 text-center">
        <p className="font-display text-2xl font-bold">Confirmando tu pago…</p>
        <p className="mt-2 text-ink-soft">Esperamos la confirmación segura de Stripe. Suele tardar unos segundos.</p>
        {tries > 15 && <p className="mt-3 hint">Está tardando más de lo normal. Si has pagado, recarga esta página en un minuto. No la cierres: es tu enlace de descarga.</p>}
      </div>
    );

  if (order.status !== "paid")
    return (
      <div className="card p-6">
        <p className="font-display text-2xl font-bold">El pago no se ha completado</p>
        <p className="mt-2">Estado: {order.status === "refunded" ? "reembolsado" : "no completado"}. No se ha realizado ningún cargo si el pago falló.</p>
      </div>
    );

  const video = order.items.find((i) => i.video)?.video;
  return (
    <div className="space-y-4">
      <div className="card p-6">
        <p className="text-mint font-bold">Pago confirmado · {eur(order.amountCents)}</p>
        <h1 className="font-display text-3xl font-black mt-1">
          {!video ? "¡Tu regalo está listo!" : video.state === "ready" ? "¡Su vídeo mágico está listo!" : "¡Gracias! Estamos preparando su vídeo mágico"}
        </h1>
        <div className="mt-4 rounded-2xl bg-sun/25 p-4">
          <p className="font-bold">Guarda este enlace: es tu acceso privado {video ? "al vídeo" : "de descarga"} durante 30 días.</p>
          <p className="mt-1 text-sm text-ink-soft">
            {emails
              ? <>También te lo hemos enviado por correo. Si lo pierdes, recupéralo en <Link className="underline" href="/mis-pedidos">Mis pedidos</Link> con tu email.</>
              : "Cópialo o añade esta página a favoritos. Si lo pierdes, escríbenos" + (contact ? ` a ${contact}` : "") + " con el correo con el que pagaste."}
          </p>
          <div className="mt-3"><CopyLink /></div>
        </div>
        {order.provider === "mock" && <p className="mt-2 rounded-xl bg-sun/30 p-2 text-sm font-semibold">Pedido de prueba con pago simulado (entorno de desarrollo).</p>}
      </div>
      {order.items.map((it) => it.video ? <VideoItem key={it.product} v={it.video} emails={emails} /> : (
        <div key={it.product} className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <p className="font-bold text-lg">{it.name}</p>
            <p className="hint">{it.ready ? (it.playUrl ? "PDF de alta calidad, sin marca de agua, y panel para jugar con el móvil" : "PDF de alta calidad, sin marca de agua") : "Incluido en tu pack: créalo cuando quieras"}</p>
          </div>
          {it.downloadUrl || it.playUrl ? (
            <div className="flex flex-wrap gap-2">
              {it.downloadUrl && <a className="btn btn-primary" href={it.downloadUrl}>Descargar PDF</a>}
              {it.playUrl && <a className="btn btn-ghost" href={it.playUrl}>📱 Jugar desde el móvil</a>}
            </div>
          ) : order.expired ? (
            <span className="hint">Enlace caducado</span>
          ) : (
            <Link className="btn btn-ghost" href={it.editorPath}>Crear ahora</Link>
          )}
        </div>
      ))}
      {!video && <p className="hint text-center">La primera descarga puede tardar unos segundos mientras generamos el archivo en alta resolución.</p>}
    </div>
  );
}

function VideoItem({ v, emails }: { v: VideoDto; emails: boolean }) {
  const title = v.character && v.names ? `Mensaje de ${v.character} para ${v.names}` : "Vídeo mágico";
  if (v.state === "ready" && v.watchUrl)
    return (
      <div className="card overflow-hidden p-0">
        <video className="aspect-video w-full bg-black" controls playsInline preload="metadata" src={v.watchUrl} />
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <p className="font-bold text-lg">{title}</p>
            <p className="hint">MP4 en alta definición (1080p). Descárgalo para verlo sin internet o en la tele.</p>
          </div>
          {v.downloadUrl && <a className="btn btn-primary" href={v.downloadUrl}>Descargar vídeo</a>}
        </div>
      </div>
    );
  if (v.state === "expired")
    return (
      <div className="card p-5">
        <p className="font-bold text-lg">{title}</p>
        <p className="hint">El enlace ha caducado y, para proteger su privacidad, el vídeo y los datos se han borrado.</p>
      </div>
    );
  return (
    <div className="card p-6">
      <p className="font-bold text-lg">{title}</p>
      <p className="mt-1 text-ink-soft">
        {v.state === "review"
          ? "Hemos tenido un problema técnico y lo estamos revisando a mano. Te escribiremos en cuanto esté listo (como máximo, 24 horas)."
          : `${v.label}… Normalmente está listo en menos de una hora (como máximo, 24 horas).`}
      </p>
      {v.state !== "review" && (
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-shell" role="progressbar" aria-valuenow={v.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso del vídeo">
          <div className="h-full rounded-full bg-[#C9A227] transition-all duration-700" style={{ width: `${Math.max(6, v.progress)}%` }} />
        </div>
      )}
      <p className="hint mt-3">{emails ? "Te avisaremos por correo cuando esté listo. Puedes cerrar esta página." : "Vuelve a este enlace dentro de un rato para verlo."}</p>
    </div>
  );
}
