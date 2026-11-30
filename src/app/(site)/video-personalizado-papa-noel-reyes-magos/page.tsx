import type { Metadata } from "next";
import Link from "next/link";
import { getPrices } from "@/lib/settings";
import { config } from "@/lib/config";
import { PRODUCTS, VIDEO_PLANS, VIDEO_SKUS, formatEur } from "@/lib/products/catalog";
import { CHARACTERS, CHARACTER_IDS } from "@/lib/video/characters";
import { getVideoSettings, videoSalesStatus } from "@/lib/video/config";
import { CharacterPortrait } from "@/components/video/CharacterPortrait";
import { Faq } from "@/components/Faq";
import { JsonLd } from "@/components/JsonLd";
import { pageMetadata } from "@/lib/seo/meta";
import { faqJsonLd, organizationJsonLd, websiteJsonLd } from "@/lib/seo/jsonld";

export const revalidate = 300;

const PATH = PRODUCTS.video.landingPath;
const EDITOR = PRODUCTS.video.editorPath;
const TITLE = "Vídeo personalizado de Papá Noel y los Reyes Magos";
const DESCRIPTION =
  "Papá Noel, Melchor, Gaspar o Baltasar llaman a tu hijo por su nombre, hablan de su carta, de su regalo y de lo bien que lo ha hecho este año. Lo revisas antes de pagar y te llega en menos de 24 horas.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH, image: "/og/video-magico", imageAlt: "La magia de la Navidad tiene un mensaje para ti" });

const FAQ = [
  {
    q: "¿Cuánto tarda en llegar el vídeo?",
    a: "Normalmente está listo en menos de una hora, aunque en los días de más trabajo puede tardar hasta 24 horas. Te avisamos por correo y lo puedes seguir desde tu enlace privado.",
  },
  {
    q: "¿El personaje es una persona real?",
    a: "No. El vídeo se crea con inteligencia artificial: la voz y la animación son generadas y el guion se escribe para tu hijo o hija con los datos que nos das. Lo decimos claro aquí y antes de pagar.",
  },
  {
    q: "¿Puedo ver lo que va a decir antes de pagar?",
    a: "Antes de pagar revisas todos los datos que se van a usar: nombre, edad, carta, regalo, cómo se ha portado y vuestro mensaje. El guion se escribe a partir de ellos con un tono siempre cariñoso.",
  },
  {
    q: "¿Qué pasa si se ha portado regular?",
    a: "El personaje lo dice con mucho cariño y le anima a mejorar, sin amenazas, sin castigos y sin hablar de carbón. Tampoco promete regalos concretos: eso lo decidís vosotros.",
  },
  {
    q: "¿Cómo pronuncia su nombre?",
    a: "Puedes escribir cómo se pronuncia (por ejemplo «Yoel» para Joel) y el personaje lo dirá así. También elegís si es niño o niña para que hable correctamente.",
  },
  {
    q: "¿Qué hacéis con los datos de mi hijo?",
    a: `Solo los usamos para hacer su vídeo. El enlace privado funciona 30 días y después borramos el vídeo y los datos. Los proveedores que generan la voz y la animación los tratan por encargo nuestro. Puedes pedir el borrado antes escribiendo a ${config.contactEmail}.`,
  },
  {
    q: "¿En qué formato llega?",
    a: "En un vídeo MP4 horizontal en alta definición (1080p), con una presentación con su nombre, música navideña suave y un cierre. Se ve en el móvil, la tele o el ordenador y lo puedes descargar.",
  },
  {
    q: "¿Y si algo sale mal?",
    a: "Si el vídeo no llega o tiene un problema técnico, lo repetimos o te devolvemos el dinero. Escríbenos respondiendo al correo del pedido.",
  },
];

const STEPS = [
  { t: "Elige quién le habla", d: "Papá Noel, Melchor, Gaspar o Baltasar." },
  { t: "Cuéntanos sobre él o ella", d: "Nombre, edad, su carta, el regalo que más ilusión le hace y lo que ha hecho bien. Menos de 2 minutos." },
  { t: "Revisa y paga", d: "Ves todos los datos antes de pagar con tarjeta, Apple Pay o Google Pay." },
  { t: "Recibe su vídeo", d: "Te llega por correo un enlace privado para verlo y descargarlo." },
];

export default async function VideoLanding() {
  const [prices, settings, status] = await Promise.all([getPrices(), getVideoSettings(), videoSalesStatus()]);
  const img = (id: (typeof CHARACTER_IDS)[number]) => {
    const i = settings.images[id];
    return i ? `/api/video/personaje/${id}?v=${encodeURIComponent(i.updatedAt)}` : undefined;
  };
  const demos = CHARACTER_IDS.filter((c) => settings.demos[c]);
  const from = formatEur(prices.video);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            organizationJsonLd(),
            websiteJsonLd(),
            {
              "@type": "Product",
              name: PRODUCTS.video.name,
              description: DESCRIPTION,
              brand: { "@type": "Brand", name: config.siteName },
              offers: VIDEO_SKUS.map((s) => ({
                "@type": "Offer",
                name: VIDEO_PLANS[s].name,
                price: (prices[s] / 100).toFixed(2),
                priceCurrency: "EUR",
                availability: status.open ? "https://schema.org/InStock" : "https://schema.org/PreOrder",
                url: `${config.siteUrl}${PATH}`,
              })),
            },
            faqJsonLd(FAQ),
          ],
        }}
      />

      {/* Portada */}
      <section className="relative overflow-hidden bg-[#0E0A1A] text-[#FFF3D1]">
        <Stars />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-10 lg:grid-cols-2 lg:pb-20 lg:pt-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#E8C36A]">Vídeo personalizado · Navidad y Reyes</p>
            <h1 className="mt-3 font-display text-4xl font-black leading-[1.05] sm:text-5xl lg:text-6xl">La magia de la Navidad tiene un mensaje para ti.</h1>
            <p className="mt-5 text-lg text-[#E9DCC0] sm:text-xl">
              Imagina su cara cuando Papá Noel o su Rey Mago favorito le llame por su nombre y sepa qué regalos ha pedido.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href={EDITOR} className="btn btn-primary btn-shine text-lg">Crear mi vídeo mágico</Link>
              <span className="text-sm text-[#D9CBAA]">Desde {from} · Revisas los datos antes de pagar</span>
            </div>
            <ul className="mt-7 grid gap-2 text-sm text-[#E9DCC0] sm:grid-cols-2">
              <li>✨ Dice su nombre, su edad y su regalo</li>
              <li>🎄 Habla de su carta y de lo que ha hecho bien</li>
              <li>⏱️ Listo en menos de 24 horas (normalmente en 1)</li>
              <li>🔒 Enlace privado; borramos todo a los 30 días</li>
            </ul>
          </div>
          <HeroFrame src={img("melchor")} />
        </div>
      </section>

      {/* Personajes */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="font-display text-3xl font-black sm:text-4xl">¿Quién quieres que le hable?</h2>
        <p className="mt-2 text-ink-soft">Cada personaje tiene su voz, su escenario y su forma de ser.</p>
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {CHARACTER_IDS.map((id) => (
            <Link key={id} href={`${EDITOR}?personaje=${id}`} className="lift group block">
              <CharacterPortrait id={id} src={img(id)} className="aspect-[4/5] shadow-lg" />
              <p className="mt-2 text-sm text-ink-soft">{CHARACTERS[id].personality}</p>
              <span className="mt-1 inline-block text-sm font-bold text-coral group-hover:underline">Elegir a {CHARACTERS[id].name} →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Demostraciones: solo las publicadas desde el panel, siempre etiquetadas como ficticias. */}
      {demos.length > 0 && (
        <section className="bg-[#0E0A1A] py-14 text-[#FFF3D1]">
          <div className="mx-auto max-w-7xl px-4">
            <h2 className="font-display text-3xl font-black sm:text-4xl">Mira un ejemplo completo</h2>
            <p className="mt-2 text-[#D9CBAA]">
              Demostración con datos ficticios: «Joel», 9 años, ha pedido el juego de cartas VIRUS! Así suena un vídeo real de REGALUMO.
            </p>
            <div className={`mt-8 grid gap-6 ${demos.length > 1 ? "lg:grid-cols-2" : "max-w-3xl"}`}>
              {demos.map((c) => (
                <figure key={c}>
                  <video
                    className="aspect-video w-full rounded-2xl bg-black shadow-2xl"
                    controls
                    playsInline
                    preload="none"
                    poster={img(c)}
                    src={`/api/video/demo/${c}`}
                  />
                  <figcaption className="mt-2 text-sm text-[#D9CBAA]">
                    {CHARACTERS[c].name} · Demostración con datos ficticios, creada con inteligencia artificial.
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Cómo funciona */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="font-display text-3xl font-black sm:text-4xl">Así de fácil</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.t} className="card p-5">
              <span className="grid size-10 place-items-center rounded-full bg-[#1E1633] font-display text-lg font-black text-[#FFF3D1]">{i + 1}</span>
              <p className="mt-3 font-display text-xl font-bold">{s.t}</p>
              <p className="mt-1 text-ink-soft">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Qué incluye */}
      <section className="bg-shell py-14">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-black sm:text-4xl">Un mensaje que solo puede ser para él o ella</h2>
            <p className="mt-3 text-ink-soft">
              Cada guion se escribe de nuevo para cada pedido. Nunca hay dos iguales, aunque dos niños se llamen igual y pidan lo mismo.
            </p>
            <ul className="mt-5 space-y-2">
              <li>✔️ Su nombre bien dicho, su edad y si cumple años pronto</li>
              <li>✔️ Si ha escrito ya su carta (o si la está preparando)</li>
              <li>✔️ El regalo que más ilusión le hace, sin prometer nada</li>
              <li>✔️ Lo que ha hecho bien este año y en qué puede mejorar, con cariño</li>
              <li>✔️ Sus aficiones, su hermano, su prima o su mascota</li>
              <li>✔️ Un mensaje vuestro, dicho por el personaje</li>
            </ul>
          </div>
          <div className="card p-6">
            <p className="font-display text-2xl font-bold">Hecho con cuidado</p>
            <ul className="mt-4 space-y-3 text-ink-soft">
              <li><strong className="text-ink">Nunca asusta.</strong> Sin amenazas, sin chantajes, sin carbón y sin «si no te portas bien…».</li>
              <li><strong className="text-ink">Sin promesas.</strong> El personaje no garantiza regalos: eso lo decidís vosotros.</li>
              <li><strong className="text-ink">Transparente.</strong> El personaje, su voz y su animación están creados con inteligencia artificial.</li>
              <li><strong className="text-ink">Privado.</strong> Solo tú tienes el enlace. A los 30 días borramos el vídeo y los datos.</li>
              <li><strong className="text-ink">En castellano de España.</strong> Pronto, también en catalán, euskera y gallego.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Modalidades */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="font-display text-3xl font-black sm:text-4xl">Elige tu vídeo</h2>
        <p className="mt-2 text-ink-soft">Precios finales con IVA. Pago único, sin suscripciones.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {VIDEO_SKUS.map((s) => (
            <div key={s} className={`card flex flex-col p-6 ${s === "video_premium" ? "ring-2 ring-[#C9A227]" : ""}`}>
              {s === "video_premium" && <span className="mb-2 self-start rounded-full bg-[#C9A227] px-3 py-1 text-xs font-bold text-white">El más completo</span>}
              <p className="font-display text-2xl font-bold">{VIDEO_PLANS[s].name}</p>
              <p className="mt-1 flex-1 text-ink-soft">{VIDEO_PLANS[s].short}</p>
              <p className="mt-4 font-display text-4xl font-black">{formatEur(prices[s])}</p>
              <Link href={`${EDITOR}?modalidad=${s}`} className="btn btn-dark mt-4">Crear mi vídeo mágico</Link>
            </div>
          ))}
        </div>
        {!status.open && (
          <p className="mt-6 rounded-xl bg-sun/20 p-4 text-sm">
            Estamos terminando de preparar a los personajes: los pedidos se abren en unos días. Puedes ir rellenando los datos; se guardan en tu navegador.
          </p>
        )}
      </section>

      {/* Preguntas */}
      <section className="mx-auto max-w-3xl px-4 pb-14">
        <h2 className="font-display text-3xl font-black sm:text-4xl">Preguntas frecuentes</h2>
        <div className="mt-6">
          <Faq items={FAQ} />
        </div>
      </section>

      {/* Cierre */}
      <section className="relative overflow-hidden bg-[#0E0A1A] py-16 text-center text-[#FFF3D1]">
        <Stars />
        <div className="relative mx-auto max-w-2xl px-4">
          <h2 className="font-display text-3xl font-black sm:text-5xl">Este año, que la magia le llame por su nombre.</h2>
          <Link href={EDITOR} className="btn btn-primary btn-shine mt-8 text-lg">Crear mi vídeo mágico</Link>
          <p className="mt-3 text-sm text-[#D9CBAA]">Desde {from} · Listo en menos de 24 horas</p>
        </div>
      </section>
    </>
  );
}

/** Marco de cine con la imagen real del personaje (o su escenario si aún no hay imagen). */
function HeroFrame({ src }: { src?: string }) {
  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <div className="absolute -inset-6 rounded-[2rem] bg-[#E8C36A]/15 blur-2xl" aria-hidden />
      <div className="relative overflow-hidden rounded-2xl border border-[#E8C36A]/40 shadow-2xl">
        <CharacterPortrait id="melchor" src={src} className="aspect-video rounded-none" eager />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent p-3 text-xs text-[#FFF3D1]">
          <span className="rounded-full bg-black/40 px-2 py-0.5">▶ Un mensaje mágico para <strong>Lucía</strong></span>
          <span className="rounded-full bg-black/40 px-2 py-0.5">1080p</span>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-[#BFB297]">Imagen de ejemplo · Personaje creado con inteligencia artificial</p>
    </div>
  );
}

/** Cielo estrellado fijo (mismas posiciones siempre). */
const STARS = (() => {
  let seed = 11;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 45 }, () => ({ size: 1 + r() * 2.5, left: r() * 100, top: r() * 100, opacity: 0.2 + r() * 0.5 }));
})();

function Stars() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {STARS.map((st, i) => (
        <span key={i} className="absolute rounded-full bg-[#FFF3D1]" style={{ left: `${st.left}%`, top: `${st.top}%`, width: st.size, height: st.size, opacity: st.opacity }} />
      ))}
    </div>
  );
}
