"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, eur, getOrderKey, getToken, saveToken } from "@/lib/client";
import { trackStep, visitSource } from "@/lib/track-client";
import { CHARACTERS, CHARACTER_IDS, type CharacterId } from "@/lib/video/characters";
import { BEHAVIOR, GENDER, LANGUAGES, LETTER, type LanguageId } from "@/lib/video/options";
import { VIDEO_PLANS, type VideoSkuId } from "@/lib/products/catalog";
import { CharacterPortrait } from "./CharacterPortrait";

type Child = {
  name: string;
  pronunciation: string;
  gender: keyof typeof GENDER;
  age: number | null;
  birthdayDay: number | null;
  birthdayMonth: number | null;
  letter: keyof typeof LETTER;
  gift: string;
  behavior: keyof typeof BEHAVIOR;
  didWell: string;
  improve: string;
  hobbies: string;
};
type Data = {
  plan: VideoSkuId;
  character: CharacterId;
  language: LanguageId;
  children: Child[];
  companion: string;
  parentMessage: string;
  guardianConsent: boolean;
};
type Info = { open: boolean; characters: CharacterId[]; prices: Record<VideoSkuId, number>; images: Partial<Record<CharacterId, string>>; emails: boolean };

const CHILD: Child = { name: "", pronunciation: "", gender: "nino", age: null, birthdayDay: null, birthdayMonth: null, letter: "si", gift: "", behavior: "bien", didWell: "", improve: "", hobbies: "" };
const DEFAULT: Data = { plan: "video", character: "melchor", language: "es-ES", children: [{ ...CHILD }], companion: "", parentMessage: "", guardianConsent: false };
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const STEPS = ["Personaje", "Datos", "Detalles", "Revisar y pagar"];

function Chips<T extends string>({ value, options, onChange, name }: { value: T; options: Record<T, string>; onChange: (v: T) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-2">
      {(Object.keys(options) as T[]).map((k) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          onClick={() => onChange(k)}
          className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition ${value === k ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}
        >
          {options[k]}
        </button>
      ))}
    </div>
  );
}

function childProblems(c: Child, i: number, many: boolean) {
  const who = many ? ` de ${c.name || `el niño ${i + 1}`}` : "";
  const out: string[] = [];
  if (c.name.trim().length < 2) out.push(`Escribe el nombre${many ? ` del niño ${i + 1}` : ""}.`);
  if (!c.age) out.push(`Elige la edad${who}.`);
  if ((c.birthdayDay == null) !== (c.birthdayMonth == null)) out.push(`Para el cumpleaños${who}, elige día y mes (o ninguno).`);
  if (c.letter !== "no" && c.gift.trim().length < 2) out.push(`Escribe qué regalo ha pedido${who}.`);
  return out;
}

export function VideoWizard() {
  const params = useSearchParams();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<Data>(() => {
    const p = params.get("personaje");
    const plan = params.get("modalidad");
    let d: Data = CHARACTER_IDS.includes(p as CharacterId) ? { ...DEFAULT, character: p as CharacterId } : DEFAULT;
    if (plan && plan in VIDEO_PLANS) d = { ...d, plan: plan as VideoSkuId, children: plan === "video_hermanos" ? [d.children[0], { ...CHILD }] : d.children };
    return d;
  });
  const [info, setInfo] = useState<Info | null>(null);
  const [project, setProject] = useState<{ id: string; token: string; status: string; orderId?: string } | null>(null);
  const [email, setEmail] = useState("");
  const [promo, setPromo] = useState("");
  const [promoInfo, setPromoInfo] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tried, setTried] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<Info>("/api/video/info").then(setInfo).catch(() => setInfo({ open: false, characters: [], prices: { video: 999, video_premium: 1499, video_hermanos: 1999 }, images: {}, emails: false }));
    const id = params.get("p");
    const token = id ? getToken(id) : "";
    if (id && token) {
      api<{ project: { id: string; data: Data; status: string; orderId?: string } }>(`/api/projects/${id}`, { token })
        .then((r) => {
          setData({ ...DEFAULT, ...r.project.data, guardianConsent: false });
          setProject({ id, token, status: r.project.status, orderId: r.project.orderId });
          if (params.get("cancelado")) setStep(3);
        })
        .catch(() => {});
    }
  }, [params]);

  const set = (patch: Partial<Data>) => setData((d) => ({ ...d, ...patch }));
  const setChild = (i: number, patch: Partial<Child>) => setData((d) => ({ ...d, children: d.children.map((c, j) => (j === i ? { ...c, ...patch } : c)) }));
  const plan = VIDEO_PLANS[data.plan];
  const many = data.children.length > 1;
  const premium = data.plan !== "video";
  const ch = CHARACTERS[data.character];
  const price = info?.prices[data.plan] ?? plan.defaultPriceCents;
  // Con la venta cerrada se puede rellenar todo (el pago sigue desactivado).
  const available = (c: CharacterId) => !info || !info.open || info.characters.includes(c);

  const problems = useMemo(() => {
    const p: Record<number, string[]> = { 0: [], 1: [], 2: [], 3: [] };
    if (info && !available(data.character)) p[0].push(`${ch.name} estará disponible muy pronto. Elige otro personaje.`);
    data.children.forEach((c, i) => p[1].push(...childProblems(c, i, many)));
    if (!data.guardianConsent) p[3].push("Marca la autorización del padre, madre o tutor legal.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) p[3].push("Escribe tu correo para recibir el vídeo.");
    if (!consent) p[3].push("Marca la casilla de las condiciones para poder pagar.");
    return p;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, email, consent, info, many]);

  const save = useCallback(async () => {
    const body = JSON.stringify({ data: { ...data, children: data.children.slice(0, plan.maxChildren) } });
    if (project && project.status !== "paid") {
      await api(`/api/projects/${project.id}`, { method: "PUT", token: project.token, body });
      return { id: project.id, token: project.token };
    }
    const r = await api<{ project: { id: string }; token: string }>("/api/projects", { method: "POST", body: JSON.stringify({ product: "video", data: JSON.parse(body).data }) });
    saveToken(r.project.id, r.token);
    setProject({ id: r.project.id, token: r.token, status: "draft" });
    // Para poder volver (o recargar) sin perder lo escrito.
    const u = new URL(window.location.href);
    u.searchParams.set("p", r.project.id);
    window.history.replaceState(null, "", u.toString());
    return { id: r.project.id, token: r.token };
  }, [data, project, plan.maxChildren]);

  function go(n: number) {
    setError("");
    if (n > step) {
      for (let s = step; s < n && s < 3; s++) {
        if (problems[s].length) {
          setTried(true);
          setStep(s);
          setError(problems[s][0]);
          return;
        }
      }
    }
    setTried(false);
    setStep(n);
    if (n === 3) {
      trackStep("preview", "video");
      save().catch(() => {});
    }
    setTimeout(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  }

  function choosePlan(p: VideoSkuId) {
    setData((d) => {
      const max = VIDEO_PLANS[p].maxChildren;
      let children = d.children.slice(0, max);
      if (p === "video_hermanos" && children.length < 2) children = [...children, { ...CHILD }];
      return { ...d, plan: p, children };
    });
  }

  async function applyPromo() {
    setPromoInfo("");
    if (!promo.trim()) return;
    try {
      const q = await api<{ amount: number; promo: { percentOff: number } }>(`/api/quote?sku=${data.plan}&promo=${encodeURIComponent(promo)}`);
      setPromoInfo(`Código aplicado. Total: ${eur(q.amount)}`);
    } catch (e) {
      setPromoInfo((e as Error).message);
    }
  }

  async function pay() {
    setError("");
    if (problems[1].length || problems[0].length) return go(3);
    if (problems[3].length) {
      setTried(true);
      setError(problems[3][0]);
      return;
    }
    setBusy(true);
    try {
      const p = await save();
      const r = await api<{ url: string }>("/api/checkout", {
        method: "POST",
        token: p.token,
        body: JSON.stringify({ projectId: p.id, sku: data.plan, email: email.trim(), promo, consent, ...visitSource() }),
      });
      trackStep("checkout", "video");
      window.location.assign(r.url);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  if (project?.status === "paid" && project.orderId) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="card p-6">
          <p className="font-display text-2xl font-bold">Este vídeo ya está pagado.</p>
          <a className="btn btn-dark mt-4" href={`/pedido/${project.orderId}?k=${encodeURIComponent(getOrderKey(project.orderId))}`}>Ver el estado de mi vídeo</a>
        </div>
      </div>
    );
  }

  const field = (i: number, k: keyof Child) => `v-${k}-${i}`;

  return (
    <div ref={top} className="mx-auto max-w-3xl scroll-mt-20 px-4 py-6 sm:py-10">
      <p className="text-sm font-bold uppercase tracking-widest text-[#9a7a1c]">Vídeo mágico de Navidad</p>
      <h1 className="mt-1 font-display text-3xl font-black sm:text-4xl">Crea su mensaje de {ch.name}</h1>
      <p className="mt-1 text-ink-soft">Menos de 2 minutos. Lo revisas todo antes de pagar.</p>

      {info && !info.open && (
        <p className="mt-4 rounded-2xl bg-sun/30 p-4 text-sm font-semibold">
          Estamos terminando de preparar a los personajes: puedes rellenarlo ya y tus datos se guardan en este navegador. El pago se abrirá en cuanto esté todo listo.
        </p>
      )}

      <ol className="mt-5 grid grid-cols-4 gap-1.5" aria-label="Pasos">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button type="button" onClick={() => go(i)} className={`w-full text-left`} aria-current={i === step ? "step" : undefined}>
              <span className={`block h-1.5 rounded-full ${i <= step ? "bg-ink" : "bg-line"}`} />
              <span className={`mt-1 block text-[11px] font-semibold sm:text-xs ${i === step ? "text-ink" : "text-ink-soft"}`}>{i + 1}. {s}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-6 space-y-6">
        {step === 0 && (
          <>
            <section>
              <h2 className="font-display text-xl font-bold">¿Quién le habla?</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {CHARACTER_IDS.map((id) => {
                  const c = CHARACTERS[id];
                  const on = data.character === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => set({ character: id })}
                      aria-pressed={on}
                      className={`group overflow-hidden rounded-2xl border-2 bg-white text-left transition ${on ? "border-ink shadow-lg" : "border-line hover:border-ink/50"}`}
                    >
                      <CharacterPortrait id={id} src={info?.images[id]} className="aspect-[4/3]" />
                      <span className="block p-2.5">
                        <span className="block font-display text-lg font-bold leading-tight">{c.name}</span>
                        <span className="block text-xs text-ink-soft">{c.sceneShort}</span>
                        {!available(id) && <span className="mt-1 block text-[11px] font-semibold text-coral-dark">Muy pronto</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-sm text-ink-soft">{ch.personality}</p>
            </section>

            <section>
              <h2 className="font-display text-xl font-bold">Elige el vídeo</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {(Object.keys(VIDEO_PLANS) as VideoSkuId[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => choosePlan(p)}
                    aria-pressed={data.plan === p}
                    className={`rounded-2xl border-2 bg-white p-4 text-left transition ${data.plan === p ? "border-ink shadow-lg" : "border-line hover:border-ink/50"}`}
                  >
                    <span className="block font-bold">{VIDEO_PLANS[p].name}</span>
                    <span className="block font-display text-2xl font-black">{eur(info?.prices[p] ?? VIDEO_PLANS[p].defaultPriceCents)}</span>
                    <span className="mt-1 block text-sm text-ink-soft">{VIDEO_PLANS[p].short}</span>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {step === 1 &&
          data.children.map((c, i) => (
            <section key={i} className="card space-y-4 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold">{many ? `Niño o niña ${i + 1}` : "¿Para quién es?"}</h2>
                {many && data.children.length > 2 && (
                  <button type="button" className="text-sm font-semibold underline" onClick={() => set({ children: data.children.filter((_, j) => j !== i) })}>
                    Quitar
                  </button>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor={field(i, "name")}>Nombre</label>
                  <input id={field(i, "name")} className="field" value={c.name} maxLength={30} autoComplete="off" placeholder="Ej.: Lucía" onChange={(e) => setChild(i, { name: e.target.value })} aria-invalid={tried && c.name.trim().length < 2} />
                  <details className="mt-1">
                    <summary className="cursor-pointer text-xs font-semibold text-ink-soft underline">¿Se pronuncia distinto de como se escribe?</summary>
                    <label className="sr-only" htmlFor={field(i, "pronunciation")}>Cómo se pronuncia</label>
                    <input id={field(i, "pronunciation")} className="field mt-1" value={c.pronunciation} maxLength={40} placeholder="Ej.: Yoel, Áitor, Maiken" onChange={(e) => setChild(i, { pronunciation: e.target.value })} />
                    <p className="hint mt-1">Escríbelo como suena. Solo lo usa la voz; en pantalla saldrá bien escrito.</p>
                  </details>
                </div>
                <div>
                  <span className="label">Es…</span>
                  <Chips name="Género" value={c.gender} options={GENDER} onChange={(v) => setChild(i, { gender: v })} />
                  <p className="hint mt-1">Para decir «estupendo» o «estupenda».</p>
                </div>
                <div>
                  <label className="label" htmlFor={field(i, "age")}>Edad</label>
                  <select id={field(i, "age")} className="field" value={c.age ?? ""} onChange={(e) => setChild(i, { age: e.target.value ? Number(e.target.value) : null })} aria-invalid={tried && !c.age}>
                    <option value="">Elige</option>
                    {Array.from({ length: 14 }, (_, k) => k + 1).map((a) => (
                      <option key={a} value={a}>{a} {a === 1 ? "año" : "años"}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="label">Cumpleaños <span className="font-normal text-ink-soft">(opcional)</span></span>
                  <div className="flex gap-2">
                    <label className="sr-only" htmlFor={field(i, "birthdayDay")}>Día</label>
                    <select id={field(i, "birthdayDay")} className="field" value={c.birthdayDay ?? ""} onChange={(e) => setChild(i, { birthdayDay: e.target.value ? Number(e.target.value) : null })}>
                      <option value="">Día</option>
                      {Array.from({ length: 31 }, (_, k) => k + 1).map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                    <label className="sr-only" htmlFor={field(i, "birthdayMonth")}>Mes</label>
                    <select id={field(i, "birthdayMonth")} className="field" value={c.birthdayMonth ?? ""} onChange={(e) => setChild(i, { birthdayMonth: e.target.value ? Number(e.target.value) : null })}>
                      <option value="">Mes</option>
                      {MONTHS.map((m, k) => (
                        <option key={m} value={k + 1}>{m}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div>
                <span className="label">¿Ha escrito su carta este año?</span>
                <Chips name="Carta" value={c.letter} options={LETTER} onChange={(v) => setChild(i, { letter: v })} />
              </div>
              <div>
                <label className="label" htmlFor={field(i, "gift")}>¿Qué juguete o regalo ha pedido?{c.letter === "no" && <span className="font-normal text-ink-soft"> (opcional)</span>}</label>
                <input id={field(i, "gift")} className="field" value={c.gift} maxLength={80} placeholder="Ej.: VIRUS!, el juego de cartas" onChange={(e) => setChild(i, { gift: e.target.value })} aria-invalid={tried && c.letter !== "no" && c.gift.trim().length < 2} />
                <p className="hint mt-1">El personaje lo comentará con cariño, sin prometer que lo recibirá.</p>
              </div>
            </section>
          ))}
        {step === 1 && data.plan === "video_hermanos" && data.children.length < 3 && (
          <button type="button" className="btn btn-ghost w-full" onClick={() => set({ children: [...data.children, { ...CHILD }] })}>
            + Añadir otro niño o niña (hasta 3)
          </button>
        )}

        {step === 2 && (
          <>
            {data.children.map((c, i) => (
              <section key={i} className="card space-y-4 p-4 sm:p-5">
                <h2 className="font-display text-xl font-bold">¿Cómo se ha portado{c.name ? ` ${c.name}` : ""}?</h2>
                <Chips name="Comportamiento" value={c.behavior} options={BEHAVIOR} onChange={(v) => setChild(i, { behavior: v })} />
                <div>
                  <label className="label" htmlFor={field(i, "didWell")}>¿Qué ha hecho especialmente bien? <span className="font-normal text-ink-soft">(opcional)</span></label>
                  <input id={field(i, "didWell")} className="field" value={c.didWell} maxLength={140} placeholder="Ej.: ha aprendido a leer, ayuda a su hermana con los deberes" onChange={(e) => setChild(i, { didWell: e.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor={field(i, "improve")}>¿Qué debería mejorar? <span className="font-normal text-ink-soft">(opcional)</span></label>
                  <input id={field(i, "improve")} className="field" value={c.improve} maxLength={140} placeholder="Ej.: recoger su cuarto, comer verdura" onChange={(e) => setChild(i, { improve: e.target.value })} />
                  <p className="hint mt-1">Se dirá con cariño y humor. Nunca con amenazas ni castigos.</p>
                </div>
                <div>
                  <label className="label" htmlFor={field(i, "hobbies")}>Aficiones o actividades favoritas <span className="font-normal text-ink-soft">(opcional)</span></label>
                  <input id={field(i, "hobbies")} className="field" value={c.hobbies} maxLength={120} placeholder="Ej.: el fútbol, dibujar dinosaurios" onChange={(e) => setChild(i, { hobbies: e.target.value })} />
                  {!premium && c.hobbies && <p className="hint mt-1">En el vídeo básico el personaje elige uno o dos detalles; el premium los usa todos.</p>}
                </div>
              </section>
            ))}
            <section className="card space-y-4 p-4 sm:p-5">
              <h2 className="font-display text-xl font-bold">Un toque más personal</h2>
              <div>
                <label className="label" htmlFor="v-companion">Hermano, familiar o mascota que puede nombrar <span className="font-normal text-ink-soft">(opcional)</span></label>
                <input id="v-companion" className="field" value={data.companion} maxLength={60} placeholder="Ej.: su perro Toby, la abuela Carmen" onChange={(e) => set({ companion: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="v-message">Mensaje especial que queréis transmitir <span className="font-normal text-ink-soft">(opcional{premium ? "" : ", incluido en premium y hermanos"})</span></label>
                <textarea id="v-message" className="field min-h-24" value={data.parentMessage} maxLength={220} disabled={!premium} placeholder={premium ? "Ej.: que estamos muy orgullosos de cómo ha cuidado a su hermano pequeño" : "Disponible en el vídeo premium y en el pack hermanos"} onChange={(e) => set({ parentMessage: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="v-lang">Idioma del vídeo</label>
                <select id="v-lang" className="field" value={data.language} onChange={(e) => set({ language: e.target.value as LanguageId })}>
                  {(Object.keys(LANGUAGES) as LanguageId[]).map((l) => (
                    <option key={l} value={l} disabled={!LANGUAGES[l].enabled}>
                      {LANGUAGES[l].label}{LANGUAGES[l].enabled ? "" : " (próximamente)"}
                    </option>
                  ))}
                </select>
              </div>
            </section>
          </>
        )}

        {step === 3 && (
          <>
            <section className="card p-4 sm:p-5">
              <h2 className="font-display text-xl font-bold">Revisa los datos</h2>
              <dl className="mt-3 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
                <dt className="font-semibold text-ink-soft">Personaje</dt>
                <dd>{ch.name} · {ch.sceneShort} <button type="button" className="ml-1 underline" onClick={() => go(0)}>Cambiar</button></dd>
                <dt className="font-semibold text-ink-soft">Vídeo</dt>
                <dd>{plan.name} · {plan.seconds[0]}–{plan.seconds[1]} s · 1080p horizontal</dd>
                {data.children.map((c, i) => (
                  <div key={i} className="contents">
                    <dt className="font-semibold text-ink-soft">{many ? `Niño ${i + 1}` : "Para"}</dt>
                    <dd>
                      <b>{c.name || "—"}</b>{c.pronunciation ? ` (se pronuncia «${c.pronunciation}»)` : ""}, {c.age ?? "?"} años{c.birthdayDay && c.birthdayMonth ? `, cumple el ${c.birthdayDay} de ${MONTHS[c.birthdayMonth - 1]}` : ""}. Carta: {LETTER[c.letter].toLowerCase()}.
                      {c.gift && <> Ha pedido: «{c.gift}».</>} Se ha portado: {BEHAVIOR[c.behavior].toLowerCase()}.
                      {c.didWell && <> Bien: {c.didWell}.</>} {c.improve && <> A mejorar: {c.improve}.</>} {c.hobbies && <> Le gusta: {c.hobbies}.</>}{" "}
                      <button type="button" className="underline" onClick={() => go(1)}>Editar</button>
                    </dd>
                  </div>
                ))}
                {data.companion && (
                  <>
                    <dt className="font-semibold text-ink-soft">También nombra a</dt>
                    <dd>{data.companion}</dd>
                  </>
                )}
                {premium && data.parentMessage && (
                  <>
                    <dt className="font-semibold text-ink-soft">Vuestro mensaje</dt>
                    <dd>{data.parentMessage}</dd>
                  </>
                )}
              </dl>
            </section>

            <section className="rounded-2xl bg-[#1a0d14] p-4 text-sm text-[#F3E6C8] sm:p-5">
              <p className="font-bold text-[#FFF3D1]">Así lo preparamos (con transparencia)</p>
              <ul className="mt-2 space-y-1.5">
                <li>✦ Una inteligencia artificial escribe un mensaje único con vuestros datos (nunca amenazas ni promesas de regalos), y lo revisamos con controles automáticos.</li>
                <li>✦ La voz y la animación del personaje también se crean con inteligencia artificial: es una recreación, no una persona real.</li>
                <li>✦ Normalmente está listo en menos de una hora; como máximo, en 24 horas. Te avisamos por correo.</li>
                <li>✦ El vídeo y los datos se borran {30} días después de entregarlo.</li>
              </ul>
            </section>

            <section className="card space-y-4 p-4 sm:p-5">
              <div>
                <label className="label" htmlFor="v-email">Tu correo (te enviamos ahí el vídeo)</label>
                <input id="v-email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" autoComplete="email" aria-invalid={tried && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())} />
              </div>
              <details open={!!promo}>
                <summary className="cursor-pointer text-sm font-semibold underline">¿Tienes un código promocional?</summary>
                <div className="mt-2 flex gap-2">
                  <label className="sr-only" htmlFor="v-promo">Código promocional</label>
                  <input id="v-promo" className="field" value={promo} onChange={(e) => setPromo(e.target.value)} placeholder="Opcional" />
                  <button type="button" className="btn btn-ghost !py-2" onClick={applyPromo}>Aplicar</button>
                </div>
                {promoInfo && <p className="hint mt-1">{promoInfo}</p>}
              </details>
              <label className={`flex items-start gap-3 rounded-2xl p-2 -mx-2 text-sm ${tried && !data.guardianConsent ? "bg-coral/10 ring-2 ring-coral" : ""}`}>
                <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[#1E1633]" checked={data.guardianConsent} onChange={(e) => set({ guardianConsent: e.target.checked })} />
                <span>
                  Soy el padre, la madre o tutor legal (o tengo su permiso) y autorizo usar estos datos solo para crear este vídeo. He leído la <Link href="/legal/privacidad" className="underline" target="_blank">política de privacidad</Link>.
                </span>
              </label>
              <label className={`flex items-start gap-3 rounded-2xl p-2 -mx-2 text-sm ${tried && !consent ? "bg-coral/10 ring-2 ring-coral" : ""}`}>
                <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[#1E1633]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                <span>
                  Quiero que empecéis a preparar el vídeo en cuanto pague. Al ser un vídeo hecho a medida, entiendo que no tiene derecho de desistimiento (si no podemos entregarlo, os devolvemos el dinero). He leído las <Link href="/legal/condiciones" className="underline" target="_blank">condiciones de venta</Link>.
                </span>
              </label>
            </section>
          </>
        )}

        {error && <p role="alert" className="rounded-xl bg-coral/10 p-3 text-sm font-semibold text-coral-dark">{error}</p>}

        <div className="sticky bottom-0 z-10 -mx-4 flex items-center gap-3 border-t border-line bg-cream/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
          {step > 0 && (
            <button type="button" className="btn btn-ghost !px-4" onClick={() => go(step - 1)}>
              ← Atrás
            </button>
          )}
          {step < 3 ? (
            <button type="button" className="btn btn-primary flex-1 text-lg" onClick={() => go(step + 1)}>
              Continuar →
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-shine flex-1 text-lg" onClick={pay} disabled={busy || (info ? !info.open : false)}>
              {busy ? "Abriendo pago seguro…" : info && !info.open ? "Disponible muy pronto" : `Pagar ${eur(price)} y crear el vídeo`}
            </button>
          )}
        </div>
        {step === 3 && <p className="hint text-center">Pago seguro con Stripe. No guardamos los datos de tu tarjeta.</p>}
      </div>
    </div>
  );
}
