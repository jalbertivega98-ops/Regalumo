"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { UnlockPanel } from "@/components/UnlockPanel";
import { Rating } from "@/components/Rating";
import { DeleteProject } from "@/components/DeleteProject";
import { api, getOrderKey, getToken, saveToken } from "@/lib/client";
import { trackStep } from "@/lib/track-client";
import {
  DEED_IDS,
  GOOD_DEEDS,
  IMPROVE,
  IMPROVE_IDS,
  KINDS,
  LIMITS,
  MOMENTS,
  PAPERS,
  SENDERS,
  SENDER_IDS,
  isReyes,
  letterSchema,
  type Child,
  type KindId,
  type LetterData,
  type SenderId,
} from "@/lib/letter/model";
import { composeLetter } from "@/lib/letter/compose";
import { CertificateSheet, LetterSheet } from "./LetterPreview";

type ProjectDto = { id: string; data: LetterData; status: "draft" | "paid"; orderId?: string; createdAt?: string };

const PATH = "/crear/carta-reyes-magos";

function Counter({ v, max }: { v: string; max: number }) {
  return <span className={`hint ${v.length > max * 0.9 ? "text-coral-dark" : ""}`}>{v.length}/{max}</span>;
}

function Block({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-3 p-4 sm:p-5">
      <div>
        <h2 className="font-display text-xl font-bold">{title}</h2>
        {hint && <p className="hint !text-sm">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function SenderChips({ value, onChange, disabled }: { value: SenderId; onChange: (s: SenderId) => void; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Quién escribe la carta">
      {SENDER_IDS.map((s) => (
        <button key={s} type="button" className="chip" disabled={disabled} aria-pressed={value === s} onClick={() => onChange(s)}>
          {s === "papanoel" ? "🎅 " : s === "reyes" ? "👑 " : ""}
          {SENDERS[s].label}
        </button>
      ))}
    </div>
  );
}

function KindCards({ value, onChange, disabled }: { value: KindId; onChange: (k: KindId) => void; disabled?: boolean }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Tipo de carta">
      {(Object.keys(KINDS) as KindId[]).map((k) => (
        <button
          key={k}
          type="button"
          disabled={disabled}
          aria-pressed={value === k}
          onClick={() => onChange(k)}
          className={`rounded-2xl border-2 p-3 text-left transition ${value === k ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}
        >
          <span className="block font-bold">{k === "verdad" ? "🤫 " : "✨ "}{KINDS[k].label}</span>
          <span className={`block text-sm ${value === k ? "text-white/80" : "text-ink-soft"}`}>{KINDS[k].hint}</span>
        </button>
      ))}
    </div>
  );
}

function ChildRow({ child, i, onChange, onRemove, disabled }: { child: Child; i: number; onChange: (c: Child) => void; onRemove?: () => void; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap items-end gap-2 rounded-2xl bg-shell p-3">
      <div className="min-w-40 flex-1">
        <label className="label" htmlFor={`kid-${i}`}>{i === 0 ? "Nombre" : `Nombre (${i + 1})`}</label>
        <input id={`kid-${i}`} className="field" maxLength={LIMITS.name} disabled={disabled} value={child.name} placeholder="Lucía" onChange={(e) => onChange({ ...child, name: e.target.value })} />
      </div>
      <div className="flex gap-1" role="group" aria-label={`Niño o niña (${i + 1})`}>
        <button type="button" className="chip" disabled={disabled} aria-pressed={child.gender === "nino"} onClick={() => onChange({ ...child, gender: "nino" })}>Niño</button>
        <button type="button" className="chip" disabled={disabled} aria-pressed={child.gender === "nina"} onClick={() => onChange({ ...child, gender: "nina" })}>Niña</button>
      </div>
      <div className="w-20">
        <label className="label" htmlFor={`age-${i}`}>Edad</label>
        <input id={`age-${i}`} inputMode="numeric" maxLength={2} className="field" disabled={disabled} value={child.age} placeholder="6" onChange={(e) => onChange({ ...child, age: e.target.value.replace(/\D/g, "").slice(0, 2) })} />
      </div>
      {onRemove && !disabled && (
        <button type="button" className="px-2 pb-3 text-sm underline text-coral-dark" onClick={onRemove}>Quitar</button>
      )}
    </div>
  );
}

export function LetterEditor() {
  const params = useSearchParams();
  const router = useRouter();
  const [project, setProject] = useState<ProjectDto | null>(null);
  const [token, setToken] = useState("");
  const [data, setData] = useState<LetterData>(() => letterSchema.parse({}));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const [more, setMore] = useState(false);
  const [creating, setCreating] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pendingSave = useRef<(() => Promise<void>) | null>(null);
  const flushSave = async () => {
    clearTimeout(saveTimer.current);
    await pendingSave.current?.();
  };

  // Arranque rápido (se puede preseleccionar desde las guías: ?de=papanoel&tipo=verdad).
  const [start, setStart] = useState(() => ({
    sender: (SENDER_IDS as string[]).includes(params.get("de") ?? "") ? (params.get("de") as SenderId) : ("reyes" as SenderId),
    kind: params.get("tipo") === "verdad" ? ("verdad" as KindId) : ("ilusion" as KindId),
    // Desde la plantilla gratis llega ya el nombre que escribieron allí (?nombre=).
    child: { name: (params.get("nombre") ?? "").replace(/[^\p{L}\p{M} '’.-]/gu, "").trim().slice(0, 24), gender: "nina", age: "" } as Child,
  }));

  // Carta ya cargada (p. ej. recién creada): no se vuelve a pedir, para no pisar lo que se está escribiendo.
  const loadedId = useRef<string | null>(null);

  useEffect(() => {
    const id = params.get("p");
    if (id && id === loadedId.current) return;
    const tok = id ? getToken(id) : "";
    if (!id || !tok) {
      const t = setTimeout(() => {
        if (id) setError("Esta carta se creó en otro navegador o dispositivo. Por privacidad, solo se puede abrir desde allí.");
        setLoading(false);
      }, 0);
      return () => clearTimeout(t);
    }
    api<{ project: ProjectDto }>(`/api/projects/${id}`, { token: tok })
      .then((r) => {
        loadedId.current = r.project.id;
        setProject(r.project);
        setData(letterSchema.parse(r.project.data));
        setToken(tok);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [params]);

  const persist = useCallback(
    (next: LetterData) => {
      if (!project || project.status === "paid") return;
      clearTimeout(saveTimer.current);
      setSaving("saving");
      const run = async () => {
        pendingSave.current = null;
        try {
          await api(`/api/projects/${project.id}`, { method: "PUT", token, body: JSON.stringify({ data: next }) });
          setSaving("saved");
        } catch (e) {
          setSaving("error");
          setError((e as Error).message);
          throw e;
        }
      };
      pendingSave.current = run;
      saveTimer.current = setTimeout(() => run().catch(() => {}), 700);
    },
    [project, token],
  );

  const update = (patch: Partial<LetterData>) => {
    setData((d) => {
      const next = { ...d, ...patch };
      persist(next);
      return next;
    });
  };

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCreating(true);
    const initial = letterSchema.parse({ sender: start.sender, kind: start.kind, children: [start.child], helpers: start.kind === "verdad" ? "papá y mamá" : "" });
    try {
      const r = await api<{ project: ProjectDto; token: string }>("/api/projects", { method: "POST", body: JSON.stringify({ product: "letter", data: initial }) });
      saveToken(r.project.id, r.token);
      loadedId.current = r.project.id;
      setToken(r.token);
      setProject(r.project);
      setData(letterSchema.parse(r.project.data));
      router.replace(`${PATH}?p=${r.project.id}`, { scroll: false });
      trackStep("preview", "letter");
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCreating(false);
    }
  }

  const createdIso = project?.createdAt ?? "";
  // La fecha de la carta sale del día en que se creó (igual que en el PDF).
  const composed = useMemo(() => composeLetter(data, createdIso ? new Date(createdIso) : new Date()), [data, createdIso]);
  const paid = project?.status === "paid";
  const reyes = isReyes(data);

  if (loading) return <p className="p-10 text-center">Cargando tu carta…</p>;

  if (!project) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <p className="font-semibold text-coral">Carta personalizada · prueba gratuita</p>
        <h1 className="mt-1 font-display text-4xl font-black">Una carta de los Reyes Magos o Papá Noel con su nombre</h1>
        <p className="mt-3 text-ink-soft">Rellena tres datos y verás la carta entera al momento. Sin registro y sin tarjeta.</p>
        {error && <p role="alert" className="mt-4 rounded-xl bg-coral/10 p-3 text-sm font-semibold text-coral-dark">{error}</p>}
        <form onSubmit={create} className="card mt-6 space-y-5 p-5">
          <div>
            <span className="label">¿Quién la escribe?</span>
            <SenderChips value={start.sender} onChange={(sender) => setStart({ ...start, sender })} />
          </div>
          <div>
            <span className="label">¿Qué carta quieres?</span>
            <KindCards value={start.kind} onChange={(kind) => setStart({ ...start, kind })} />
          </div>
          <div>
            <span className="label">¿Para quién es?</span>
            <ChildRow child={start.child} i={0} onChange={(child) => setStart({ ...start, child })} />
            <p className="hint mt-1">¿Son hermanos? En el siguiente paso puedes añadir hasta {LIMITS.children} peques en la misma carta.</p>
          </div>
          <button className="btn btn-primary w-full text-lg" disabled={creating || !start.child.name.trim()}>
            {creating ? "Escribiendo la carta…" : "Ver mi carta gratis"}
          </button>
        </form>
      </div>
    );
  }

  const setChild = (i: number, c: Child) => update({ children: data.children.map((x, j) => (j === i ? c : x)) });
  const toggle = <T extends string>(list: T[], id: T, max: number) => (list.includes(id) ? list.filter((x) => x !== id) : list.length < max ? [...list, id] : list);
  const text = (k: "city" | "highlight" | "improveCustom" | "family" | "helpers" | "siblings" | "memory" | "ps", label: string, max: number, placeholder: string, area = false) => (
    <div>
      <div className="flex justify-between">
        <label className="label" htmlFor={`f-${k}`}>{label}</label>
        <Counter v={data[k]} max={max} />
      </div>
      {area ? (
        <textarea id={`f-${k}`} rows={2} maxLength={max} className="field" disabled={paid} value={data[k]} placeholder={placeholder} onChange={(e) => update({ [k]: e.target.value })} />
      ) : (
        <input id={`f-${k}`} maxLength={max} className="field" disabled={paid} value={data[k]} placeholder={placeholder} onChange={(e) => update({ [k]: e.target.value })} />
      )}
    </div>
  );

  const extras = (
    <div className="card p-4">
              <p className="font-display text-lg font-bold">También incluye</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-[1.4fr_1fr] sm:items-center">
                <CertificateSheet c={composed} cert={composed.certificates[0]} paper={data.paper} watermark={!paid} />
                <ul className="space-y-1.5 text-sm">
                  <li>★ {data.kind === "verdad" ? "Nombramiento" : reyes ? "Diploma real" : "Certificado de niño bueno"} para {composed.certificates.length > 1 ? `cada peque (${composed.certificates.length})` : "su recuerdo"}</li>
                  <li>★ Etiqueta para el sobre con su nombre</li>
                  <li>★ Sellos de lacre para recortar</li>
                  <li>★ Cómo entregarla para que sea mágico</li>
                </ul>
              </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-coral">Carta personalizada</p>
          <h1 className="font-display text-3xl font-black">Prepara tu carta</h1>
        </div>
        <p className="hint" aria-live="polite">
          {paid ? "Pedido pagado: la carta queda bloqueada." : saving === "saving" ? "Guardando…" : saving === "saved" ? "Guardado ✓" : saving === "error" ? "Error al guardar" : "Los cambios se guardan solos"}
        </p>
      </div>
      {error && <p role="alert" className="mt-3 rounded-xl bg-coral/10 p-3 text-sm font-semibold text-coral-dark">{error}</p>}
      {paid && project.orderId && (
        <div className="mt-4 rounded-2xl bg-mint/15 p-4">
          <p className="font-bold">¡Pagado! Tu carta en PDF sin marca de agua está lista.</p>
          <a className="btn btn-dark mt-2 !py-2" href={`/pedido/${project.orderId}?k=${encodeURIComponent(getOrderKey(project.orderId))}`}>Ir a mis descargas</a>
        </div>
      )}

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="space-y-3">
          <Block title="Quién escribe y qué carta">
            <SenderChips value={data.sender} disabled={paid} onChange={(sender) => update({ sender })} />
            <KindCards value={data.kind} disabled={paid} onChange={(kind) => update({ kind, helpers: kind === "verdad" && !data.helpers ? "papá y mamá" : data.helpers })} />
            {data.kind === "ilusion" && (
              <div>
                <span className="label">¿Cuándo la va a encontrar?</span>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(MOMENTS) as (keyof typeof MOMENTS)[]).map((m) => (
                    <button key={m} type="button" className="chip" disabled={paid} aria-pressed={data.moment === m} onClick={() => update({ moment: m })}>
                      {m === "antes" ? MOMENTS.antes : reyes ? "Junto a los regalos (mañana del 6)" : "Junto a los regalos (mañana del 25)"}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Block>

          <Block title={data.children.length > 1 ? "Para quién es (hermanos)" : "Para quién es"} hint="Cada peque recibe además su propio diploma con su nombre.">
            {data.children.map((c, i) => (
              <ChildRow key={i} child={c} i={i} disabled={paid} onChange={(c2) => setChild(i, c2)} onRemove={i > 0 ? () => update({ children: data.children.filter((_, j) => j !== i) }) : undefined} />
            ))}
            {!paid && data.children.length < LIMITS.children && (
              <button type="button" className="btn btn-ghost !py-2 text-sm" onClick={() => update({ children: [...data.children, { name: "", gender: "nino", age: "" }] })}>
                + Añadir hermano o hermana
              </button>
            )}
            {text("city", "Ciudad o pueblo (opcional)", LIMITS.city, "Zaragoza")}
          </Block>

          {data.kind === "ilusion" ? (
            <>
              <Block title="Lo que ha hecho bien este año" hint={`Elige hasta ${LIMITS.deeds}. Salen en la carta y en el diploma.`}>
                <div className="flex flex-wrap gap-2">
                  {DEED_IDS.map((id) => (
                    <button key={id} type="button" className="chip" disabled={paid || (!data.deeds.includes(id) && data.deeds.length >= LIMITS.deeds)} aria-pressed={data.deeds.includes(id)} onClick={() => update({ deeds: toggle(data.deeds, id, LIMITS.deeds) })}>
                      {GOOD_DEEDS[id].chip}
                    </button>
                  ))}
                </div>
                {text("highlight", "Algo de este año que les haya hecho especial ilusión (opcional)", LIMITS.highlight, "aprendiste a montar en bici sin ruedines", true)}
                <p className="hint">Escríbelo como si le hablaran: «aprendiste…», «cuidaste…». Va detrás de «Y hay algo que {SENDERS[data.sender].plural ? "nos ha hecho especialmente felices" : "me ha hecho especialmente feliz"}:».</p>
              </Block>

              <Block title="Lo que ha pedido (opcional)" hint="La carta dice que lo han leído y que harán todo lo posible, sin prometer nada concreto.">
                {[0, 1, 2].map((i) => (
                  <input
                    key={i}
                    className="field"
                    maxLength={LIMITS.gift}
                    disabled={paid}
                    aria-label={`Regalo pedido ${i + 1}`}
                    placeholder={["un microscopio", "un libro de dinosaurios", "una bici"][i]}
                    value={data.gifts[i] ?? ""}
                    onChange={(e) => {
                      update({ gifts: [0, 1, 2].map((j) => (j === i ? e.target.value : data.gifts[j] ?? "")) });
                    }}
                  />
                ))}
              </Block>
            </>
          ) : (
            <Block title="El secreto" hint="Contamos la verdad con cariño: sus ayudantes siempre fueron quienes más le quieren, y ahora pasa a formar parte de la magia.">
              {text("helpers", "¿Quién ha ayudado siempre en casa?", LIMITS.helpers, "papá y mamá")}
              {text("siblings", "Hermanos pequeños para los que guardar el secreto (opcional)", LIMITS.siblings, "Pablo")}
              {text("memory", "Un recuerdo mágico (opcional)", LIMITS.memory, "la bici roja que apareció en el salón", true)}
              <p className="hint">Va detrás de «¿Te acuerdas de…?».</p>
            </Block>
          )}

          <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)} className="flex w-full items-center justify-between rounded-2xl border-2 border-line bg-white px-4 py-3 text-left font-bold transition hover:border-ink">
            <span>{more ? "Ocultar opciones" : "➕ Más opciones (reto, saludos, posdata, papel, texto a mano…)"}</span>
            <span aria-hidden className={`transition ${more ? "rotate-180" : ""}`}>▾</span>
          </button>

          {more && (
            <>
              {data.kind === "ilusion" && (
                <Block title="Un pequeño reto para el año que viene (opcional)" hint={`Hasta ${LIMITS.improve}, en tono cariñoso.`}>
                  <div className="flex flex-wrap gap-2">
                    {IMPROVE_IDS.map((id) => (
                      <button key={id} type="button" className="chip" disabled={paid || (!data.improve.includes(id) && data.improve.length >= LIMITS.improve)} aria-pressed={data.improve.includes(id)} onClick={() => update({ improve: toggle(data.improve, id, LIMITS.improve) })}>
                        {IMPROVE[id].chip}
                      </button>
                    ))}
                  </div>
                  {text("improveCustom", "Otro reto con tus palabras (opcional)", LIMITS.improveCustom, "dejar de morderse las uñas")}
                </Block>
              )}
              <Block title="Detalles">
                {data.kind === "ilusion" && text("family", "Mandar un abrazo a… (opcional)", LIMITS.family, "papá, mamá y el abuelo Paco")}
                {text("ps", "Posdata propia (opcional)", LIMITS.ps, "Baltasar dice que tus dibujos son los más bonitos del reino", true)}
                <div>
                  <span className="label">Papel</span>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(PAPERS) as (keyof typeof PAPERS)[]).map((p) => (
                      <button key={p} type="button" className="chip" disabled={paid} aria-pressed={data.paper === p} onClick={() => update({ paper: p })}>{PAPERS[p]}</button>
                    ))}
                  </div>
                </div>
              </Block>
              <Block title="El texto" hint="Puedes probar otra redacción o escribirlo tú. El saludo, las firmas y la posdata se mantienen.">
                {!data.body && !paid && (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn btn-ghost !py-2 text-sm" onClick={() => update({ variant: (data.variant + 1) % 6 })}>🔄 Otra versión del texto</button>
                    <button type="button" className="btn btn-ghost !py-2 text-sm" onClick={() => update({ body: composed.paragraphs.join("\n\n").slice(0, LIMITS.body) })}>✍️ Retocar el texto a mano</button>
                  </div>
                )}
                {data.body !== "" && (
                  <>
                    <div className="flex justify-between">
                      <label className="label" htmlFor="f-body">Texto de la carta (deja una línea en blanco entre párrafos)</label>
                      <Counter v={data.body} max={LIMITS.body} />
                    </div>
                    <textarea id="f-body" rows={14} maxLength={LIMITS.body} className="field" disabled={paid} value={data.body} onChange={(e) => update({ body: e.target.value })} />
                    {!paid && (
                      <button type="button" className="text-sm font-semibold underline" onClick={() => update({ body: "" })}>
                        Volver al texto automático (se actualiza solo al cambiar los datos)
                      </button>
                    )}
                  </>
                )}
              </Block>
            </>
          )}
          <div className="lg:hidden">{extras}</div>
          {!paid && <Rating projectId={project.id} token={token} />}
        </div>

        <div className="order-first lg:order-none">
          <div className="space-y-4 lg:sticky lg:top-20">
            <LetterSheet c={composed} paper={data.paper} watermark={!paid} />
            <p className="hint text-center">Vista previa en pantalla. El PDF es un A4 con la misma carta, en alta calidad y sin marca de agua.</p>
            <div className="hidden lg:block">{extras}</div>
          </div>
        </div>
      </div>

      {!paid && (
        <div className="mx-auto mt-8 max-w-3xl">
          <UnlockPanel
            product="letter"
            projectId={project.id}
            token={token}
            beforePay={flushSave}
            disabledReason={data.children.some((c) => !c.name.trim()) ? "Escribe el nombre de cada peque (o quita la fila vacía) para poder descargarla." : undefined}
          />
        </div>
      )}
      <div className="mt-6 text-center">
        <DeleteProject projectId={project.id} token={token} redirect={PATH} label="Borrar esta carta y sus datos" />
      </div>
    </div>
  );
}
