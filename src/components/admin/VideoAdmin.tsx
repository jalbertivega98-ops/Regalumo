"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const run = async (label: string, body: object, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(label);
    setMsg("");
    try {
      await api("/api/admin/video", { method: "POST", body: JSON.stringify(body) });
      setMsg("Hecho.");
      router.refresh();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy("");
    }
  };
  return { busy, msg, run };
}

/** Acciones sobre un vídeo: avanzar, regenerar desde un paso, reenviar el enlace, borrar. */
export function VideoActions({ id, hasOrder, ready, demo, hasRaw }: { id: string; hasOrder: boolean; ready: boolean; demo: boolean; hasRaw: boolean }) {
  const { busy, msg, run } = useAction();
  const b = (label: string, body: object, confirmText?: string, cls = "btn-ghost") => (
    <button type="button" className={`btn ${cls} !py-2 text-sm`} disabled={!!busy} onClick={() => run(label, { id, ...body }, confirmText)}>
      {busy === label ? "Un momento…" : label}
    </button>
  );
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {b("Continuar ahora", { action: "advance" }, undefined, "btn-dark")}
        {b("Rehacer guion", { action: "restart", from: "script" }, "Se escribirá un guion nuevo y se rehará la voz y el vídeo (cuesta dinero). ¿Seguir?")}
        {b("Rehacer voz", { action: "restart", from: "voice" }, "Se regenerará la voz y el vídeo (cuesta dinero). ¿Seguir?")}
        {b("Rehacer animación", { action: "restart", from: "render" }, "Se pedirá un vídeo nuevo al proveedor (cuesta dinero). ¿Seguir?")}
        {/* El vídeo sin montar se borra al terminar: solo se puede rehacer el montaje si sigue ahí. */}
        {hasRaw && b("Rehacer montaje", { action: "restart", from: "compose" })}
        {hasOrder && ready && b("Reenviar enlace", { action: "resend" }, "¿Reenviar al cliente el correo con el enlace?")}
        {b(demo ? "Borrar demostración" : "Borrar vídeo y datos", { action: "delete" }, "Se borrarán el vídeo y los datos del niño. No se puede deshacer. ¿Seguir?", "btn-ghost text-coral-dark")}
      </div>
      {msg && <p className="text-sm font-semibold" aria-live="polite">{msg}</p>}
    </div>
  );
}

/** Edición manual del guion (después, «Rehacer voz»). */
export function ScriptEditor({ id, text }: { id: string; text: string }) {
  const { busy, msg, run } = useAction();
  const [value, setValue] = useState(text);
  return (
    <div className="space-y-2">
      <textarea className="field min-h-56 font-mono text-sm" value={value} onChange={(e) => setValue(e.target.value)} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-dark !py-2 text-sm" disabled={!!busy || value === text} onClick={() => run("save", { action: "editScript", id, text: value })}>
          {busy ? "Guardando…" : "Guardar guion"}
        </button>
        <span className="hint">Después pulsa «Rehacer voz» para usarlo.</span>
        {msg && <span className="text-sm font-semibold">{msg}</span>}
      </div>
    </div>
  );
}

/** Imagen base de un personaje (se usa en todos los pedidos). */
export function CharacterImageForm({ character, has }: { character: string; has: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const upload = async (file: File) => {
    setBusy(true);
    setMsg("");
    try {
      const fd = new FormData();
      fd.set("character", character);
      fd.set("file", file);
      await api("/api/admin/video/imagen", { method: "POST", body: fd });
      setMsg("Imagen guardada.");
      router.refresh();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-1">
      <label className="btn btn-ghost !py-2 cursor-pointer text-sm">
        {busy ? "Subiendo…" : has ? "Cambiar imagen" : "Subir imagen"}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </label>
      {msg && <p className="text-xs font-semibold">{msg}</p>}
    </div>
  );
}

/** Crear y publicar la demostración de un personaje (datos ficticios de Joel). */
export function DemoControls({ character, demoId, demoReady, published }: { character: string; demoId?: string; demoReady: boolean; published: boolean }) {
  const { busy, msg, run } = useAction();
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-ghost !py-2 text-sm" disabled={!!busy} onClick={() => run("demo", { action: "demo", character }, "Se generará un vídeo de demostración (cuesta lo mismo que un pedido). ¿Seguir?")}>
          {busy === "demo" ? "Creando…" : demoId ? "Nueva demostración" : "Generar demostración"}
        </button>
        {demoId && demoReady && !published && (
          <button type="button" className="btn btn-dark !py-2 text-sm" disabled={!!busy} onClick={() => run("pub", { action: "publishDemo", character, id: demoId })}>Publicar en la web</button>
        )}
        {published && (
          <button type="button" className="btn btn-ghost !py-2 text-sm" disabled={!!busy} onClick={() => run("unpub", { action: "publishDemo", character })}>Quitar de la web</button>
        )}
      </div>
      {msg && <p className="text-xs font-semibold">{msg}</p>}
    </div>
  );
}
