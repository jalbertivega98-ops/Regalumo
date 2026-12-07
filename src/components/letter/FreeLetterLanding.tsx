import Image from "next/image";
import Link from "next/link";
import { getFreeLetterPage, type FreeLetterWorld } from "@/content/free-letter";
import { getSeoPage } from "@/content/seo";
import { config } from "@/lib/config";
import { pageMetadata } from "@/lib/seo/meta";
import { faqJsonLd, organizationJsonLd, websiteJsonLd } from "@/lib/seo/jsonld";
import { formatEur } from "@/lib/products/catalog";
import { getPrices } from "@/lib/settings";
import { Faq } from "@/components/Faq";
import { JsonLd } from "@/components/JsonLd";
import { FreeLetterForm } from "./FreeLetterForm";

export function freeLetterMetadata(world: FreeLetterWorld) {
  const p = getFreeLetterPage(world);
  return pageMetadata({ title: p.title, description: p.description, path: `/${p.slug}`, image: `/og/gratis/${world}`, imageAlt: p.h1 });
}

/** Página de la plantilla gratuita: descargar, compartir y, de paso, conocer la carta de respuesta. */
export async function FreeLetterLanding({ world }: { world: FreeLetterWorld }) {
  const p = getFreeLetterPage(world);
  const other = getFreeLetterPage(world === "reyes" ? "noel" : "reyes");
  const prices = await getPrices();
  const url = `${config.siteUrl}/${p.slug}`;
  const shareUrl = `${url}?utm_source=whatsapp&utm_campaign=plantilla-carta`;
  const answer = getSeoPage(world === "reyes" ? "carta-de-los-reyes-magos-personalizada" : "carta-de-papa-noel-personalizada");

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            organizationJsonLd(),
            websiteJsonLd(),
            { "@type": "WebPage", "@id": `${url}#pagina`, url, name: p.title, description: p.description, inLanguage: "es-ES" },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Inicio", item: `${config.siteUrl}/` },
                { "@type": "ListItem", position: 2, name: p.label, item: url },
              ],
            },
            faqJsonLd(p.faq),
          ],
        }}
      />
      <nav aria-label="Migas de pan" className="mx-auto max-w-7xl px-4 pt-6 text-sm text-ink-soft">
        <Link href="/" className="underline">Inicio</Link> <span aria-hidden>›</span> <span>{p.label}</span>
      </nav>

      <section className="mx-auto max-w-7xl px-4 pb-10 pt-5">
        <p className="inline-flex rounded-full bg-mint/20 px-3 py-1 text-sm font-bold">100 % gratis · sin registro</p>
        <h1 className="mt-3 font-display text-4xl font-black leading-tight sm:text-5xl">{p.h1}</h1>
        <p className="mt-3 max-w-3xl text-lg text-ink-soft">{p.intro}</p>
        <div className="mt-8">
          <FreeLetterForm initialWorld={world} shareText={p.share} shareUrl={shareUrl} />
        </div>
      </section>

      {/* La respuesta: el producto de pago, presentado como el siguiente paso natural */}
      <section className="mx-auto max-w-7xl px-4 pb-12">
        <div className="grid items-center gap-8 overflow-hidden rounded-[2rem] bg-ink p-6 text-white sm:p-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-sun">El 6 de enero, la sorpresa</p>
            <h2 className="mt-2 font-display text-3xl font-black sm:text-4xl">{p.upsell.h2}</h2>
            <p className="mt-3 text-white/80 sm:text-lg">{p.upsell.text}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href={world === "noel" ? "/crear/carta-reyes-magos?de=papanoel" : "/crear/carta-reyes-magos"} className="btn btn-primary max-w-full whitespace-normal text-center text-lg">{p.upsell.cta} →</Link>
              <span className="text-sm text-white/70">Completa por {formatEur(prices.letter)} · PDF al momento</span>
            </div>
            {answer && (
              <Link href={`/${answer.slug}`} className="mt-4 inline-block text-sm font-semibold text-sun underline underline-offset-4">
                Ver qué dice la carta de respuesta
              </Link>
            )}
          </div>
          <div className="relative mx-auto w-full max-w-sm rotate-2 overflow-hidden rounded-xl shadow-2xl">
            <Image src="/samples/home-carta.webp" alt="Ejemplo de carta de respuesta de los Reyes Magos: «Querida Lucía»" width={640} height={905} sizes="(min-width: 1024px) 30vw, 90vw" className="h-auto w-full" />
          </div>
        </div>
      </section>

      <article className="mx-auto max-w-3xl px-4">
        <section className="py-6">
          <h2 className="font-display text-3xl font-bold">{p.tips.h2}</h2>
          <ul className="mt-3 space-y-2">
            {p.tips.bullets.map((b) => (
              <li key={b} className="flex gap-3 text-lg"><span aria-hidden className="text-coral">✦</span>{b}</li>
            ))}
          </ul>
        </section>
        <section className="py-6">
          <h2 className="font-display text-3xl font-bold">Preguntas frecuentes</h2>
          <div className="mt-4">
            <Faq items={p.faq} />
          </div>
        </section>
        <section className="py-6">
          <h2 className="font-display text-2xl font-bold">También te puede interesar</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {[
              { href: `/${other.slug}`, label: other.label },
              { href: "/escape-room-de-navidad", label: "Escape room de Navidad para jugar en familia" },
              { href: "/regalos-de-reyes-para-ninos", label: "Regalos de Reyes para niños" },
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="card block p-4 font-semibold hover:text-coral">{l.label} →</Link>
              </li>
            ))}
          </ul>
        </section>
      </article>
    </>
  );
}
