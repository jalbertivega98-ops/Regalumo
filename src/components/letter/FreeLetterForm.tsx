"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

type World = "reyes" | "noel";
type Ink = "pergamino" | "blanco";

/** Elegir carta, fondo y nombre, ver cómo queda y descargar el PDF gratis. */
export function FreeLetterForm({ initialWorld, shareText, shareUrl }: { initialWorld: World; shareText: string; shareUrl: string }) {
  const [world, setWorld] = useState<World>(initialWorld);
  const [ink, setInk] = useState<Ink>("pergamino");
  const [name, setName] = useState("");
  const [page, setPage] = useState<1 | 2>(1);
  const [done, setDone] = useState(false);

  const q = new URLSearchParams({ para: world, fondo: ink });
  if (name.trim()) q.set("nombre", name.trim());
  const href = `/api/gratis/carta?${q}`;
  const reply = new URLSearchParams(world === "noel" ? { de: "papanoel" } : {});
  if (name.trim()) reply.set("nombre", name.trim());
  const replyHref = `/crear/carta-reyes-magos${reply.size ? `?${reply}` : ""}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="card min-w-0 space-y-5 p-5 sm:p-6">
        <div>
          <p className="label">¿A quién escribe?</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="A quién escribe">
            <button type="button" className="chip" aria-pressed={world === "reyes"} onClick={() => setWorld("reyes")}>👑 Reyes Magos</button>
            <button type="button" className="chip" aria-pressed={world === "noel"} onClick={() => setWorld("noel")}>🎅 Papá Noel</button>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="nombre-peque">Su nombre (opcional)</label>
          <input
            id="nombre-peque"
            className="field"
            maxLength={24}
            autoComplete="off"
            placeholder="Por ejemplo, Lucía"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <p className="hint mt-1">Aparece ya escrito en «Me llamo…». No lo guardamos.</p>
        </div>
        <div>
          <p className="label">Fondo</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Fondo">
            <button type="button" className="chip" aria-pressed={ink === "pergamino"} onClick={() => setInk("pergamino")}>Pergamino</button>
            <button type="button" className="chip" aria-pressed={ink === "blanco"} onClick={() => setInk("blanco")}>Blanco (ahorra tinta)</button>
          </div>
        </div>
        <a href={href} download className="btn btn-primary w-full text-lg" onClick={() => setDone(true)}>
          Descargar gratis (PDF)
        </a>
        <p className="hint text-center">2 páginas A4 · sin registro · sin correo</p>
        {done && (
          <p role="status" className="rounded-2xl bg-mint/15 p-3 text-sm font-semibold">
            ¡Listo! Si no se ha descargado, <a href={href} download className="underline">pulsa aquí</a>.
            <span className="mt-1 block font-normal">
              Cuando la escriba, {world === "noel" ? "Papá Noel puede contestarle" : "los Reyes pueden contestarle"} por su nombre:{" "}
              <Link href={replyHref} className="font-semibold text-coral underline underline-offset-4">mira cómo queda gratis</Link>.
            </span>
          </p>
        )}
        <a href={wa} target="_blank" rel="noopener" className="btn btn-ghost w-full border-2 border-line">
          <span aria-hidden>💬</span> Compartir por WhatsApp
        </a>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Página de la plantilla">
          <button type="button" className="chip" aria-pressed={page === 1} onClick={() => setPage(1)}>Página 1 · guiada</button>
          <button type="button" className="chip" aria-pressed={page === 2} onClick={() => setPage(2)}>Página 2 · renglones</button>
        </div>
        <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-white shadow-lg">
          <Image
            src={`/samples/plantilla-carta-${world}-${ink}-${page}.webp`}
            alt={`Plantilla de carta ${world === "reyes" ? "a los Reyes Magos" : "a Papá Noel"} para imprimir, página ${page}`}
            width={640}
            height={905}
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="h-auto w-full"
            priority
          />
        </div>
        <p className="mt-2 text-sm text-ink-soft">
          {name.trim() ? `En el PDF aparecerá «${name.trim()}» en «Me llamo…». ` : ""}Cuando la entregue,{" "}
          <Link href={replyHref} className="font-semibold text-coral underline underline-offset-4">haz que le contesten</Link>.
        </p>
      </div>
    </div>
  );
}
