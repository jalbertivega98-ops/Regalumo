import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SEO_PAGES, getSeoPage } from "@/content/seo";
import { getPrices } from "@/lib/settings";
import { PRODUCTS, formatEur } from "@/lib/products/catalog";
import { NewspaperShowcase } from "@/components/showcase/NewspaperShowcase";
import { ColoringShowcase } from "@/components/showcase/ColoringShowcase";
import { EscapeShowcase } from "@/components/showcase/EscapeShowcase";
import { EscapeSales } from "@/components/showcase/EscapeSales";
import { escapeSample } from "@/components/showcase/samples";
import { ProductCards } from "@/components/ProductCards";
import { LetterShowcase } from "@/components/letter/LetterShowcase";
import { Faq } from "@/components/Faq";
import { JsonLd } from "@/components/JsonLd";
import { pageMetadata } from "@/lib/seo/meta";
import { landingJsonLd } from "@/lib/seo/jsonld";
import { exampleSrc, examplesFor } from "@/content/newspaper-examples";

/** Formato del archivo, para el resumen de arriba (lo primero que busca quien compara). */
const QUICK_FORMAT: Record<string, string> = {
  newspaper: "PDF A3 para imprimir",
  escape: "PDF para imprimir en casa",
  coloring: "PDF A4 para imprimir",
  letter: "PDF A4 para imprimir",
};

export const dynamicParams = false;
export const revalidate = 300;

export function generateStaticParams() {
  return SEO_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = getSeoPage((await params).slug);
  if (!page) return {};
  return pageMetadata({ title: page.title, description: page.description, path: `/${page.slug}`, image: `/og/${page.slug}`, imageAlt: page.h1 });
}

export default async function SeoLanding({ params }: { params: Promise<{ slug: string }> }) {
  const page = getSeoPage((await params).slug);
  if (!page) notFound();
  const prices = await getPrices();
  const product = page.product === "all" ? null : PRODUCTS[page.product];
  const href = page.ctaHref ?? (product ? product.editorPath : "/crear");

  return (
    <>
      <JsonLd data={landingJsonLd(page, prices)} />
      <nav aria-label="Migas de pan" className="mx-auto max-w-7xl px-4 pt-6 text-sm text-ink-soft">
        <Link href="/" className="underline">Inicio</Link> <span aria-hidden>›</span> <span>{page.eyebrow}</span>
      </nav>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-12 pt-6 lg:grid-cols-2">
        <div>
          <p className="font-semibold text-coral">{page.eyebrow}</p>
          <h1 className="mt-2 font-display text-4xl font-black leading-tight sm:text-5xl">{page.h1}</h1>
          <p className="mt-4 text-lg text-ink-soft">{page.intro}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href={href} className="btn btn-primary text-lg">{page.cta}</Link>
            {product && <span className="text-sm text-ink-soft">Prueba gratis · completo por {formatEur(prices[product.id])}</span>}
          </div>
          {product && page.product !== "all" && (
            <dl className="mt-6 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4" aria-label="En resumen">
              {[
                ["Precio", formatEur(prices[product.id])],
                ["Formato", QUICK_FORMAT[page.product]],
                ["Entrega", "Al momento, sin envío"],
                ["Antes de pagar", "Lo ves gratis"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-line bg-white px-3 py-2">
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">{k}</dt>
                  <dd className="font-bold leading-snug">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div>
          {page.visual === "newspaper" && <NewspaperShowcase compact />}
          {page.visual === "coloring" && <ColoringShowcase sample={page.slug === "foto-para-colorear" ? "chelsea" : "coffee"} eager />}
          {page.visual === "escape" && (
            <EscapeShowcase
              sample={
                page.slug === "escape-room-de-navidad"
                  ? escapeSample("wordsearch", "navidad")
                  : escapeSample(page.slug === "escape-room-para-imprimir" ? "caesar" : "numbers")
              }
            />
          )}
          {page.visual === "letter" && (
            <LetterShowcase variant={page.slug === "carta-de-papa-noel-personalizada" ? "papanoel" : page.slug === "carta-de-los-reyes-magos-para-decir-la-verdad" ? "verdad" : "reyes"} />
          )}
          {page.visual === "all" && <ColoringShowcase eager />}
        </div>
      </section>

      {page.visual === "escape" && (
        <EscapeSales
          href={href}
          price={formatEur(prices.escape)}
          featuredTheme={page.slug === "escape-room-de-navidad" ? "navidad" : undefined}
        />
      )}

      {page.visual === "all" && (
        <section className="mx-auto max-w-7xl px-4 pb-12">
          <ProductCards prices={prices} />
        </section>
      )}

      {page.visual === "newspaper" && (
        <section className="mx-auto max-w-7xl px-4 pb-12" aria-labelledby="ejemplos">
          <h2 id="ejemplos" className="font-display text-3xl font-bold">Ejemplos de portadas</h2>
          <p className="mt-2 text-lg text-ink-soft">Así queda el PDF A3, hecho con este mismo editor. Los datos son inventados; las noticias del año son reales.</p>
          {/* En el móvil, carrusel horizontal: tres portadas A3 seguidas ocuparían demasiado. */}
          <ul className="-mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0">
            {examplesFor(page.slug).map((ex) => (
              <li key={ex.id} className="w-[72%] shrink-0 snap-start sm:w-auto">
                <figure>
                  <a href={exampleSrc(ex.id)} className="block overflow-hidden rounded-xl border border-line shadow-sm">
                    <Image src={exampleSrc(ex.id)} alt={ex.alt} width={900} height={1273} sizes="(min-width: 640px) 30vw, 100vw" className="h-auto w-full" />
                  </a>
                  <figcaption className="mt-2 text-sm text-ink-soft">{ex.caption}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>
      )}

      <article className="mx-auto max-w-3xl px-4">
        {page.sections.map((s) => (
          <section key={s.h2} className="py-6">
            <h2 className="font-display text-3xl font-bold">{s.h2}</h2>
            {s.paragraphs.map((p, i) => (
              <p key={i} className="mt-3 text-lg leading-relaxed text-ink-soft">{p}</p>
            ))}
            {s.bullets && (
              <ul className="mt-3 space-y-2">
                {s.bullets.map((b) => (
                  <li key={b} className="flex gap-3 text-lg"><span aria-hidden className="text-coral">✦</span>{b}</li>
                ))}
              </ul>
            )}
            {s.links && (
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {s.links.map((slug) => {
                  const l = getSeoPage(slug);
                  return l ? (
                    <li key={slug}>
                      <Link href={`/${slug}`} className="font-semibold text-coral underline underline-offset-4 hover:text-ink">{l.label} →</Link>
                    </li>
                  ) : null;
                })}
              </ul>
            )}
          </section>
        ))}
        <div className="my-8 rounded-[2rem] bg-ink p-8 text-center text-white">
          <p className="font-display text-3xl font-black">Pruébalo ahora con tus datos</p>
          <p className="mt-2 text-white/75">Sin registro y sin tarjeta. Solo pagas si quieres el archivo final.</p>
          <Link href={href} className="btn btn-primary mt-5">{page.cta}</Link>
        </div>
        <section className="py-6">
          <h2 className="font-display text-3xl font-bold">Preguntas frecuentes</h2>
          <div className="mt-4">
            <Faq items={page.faq} />
          </div>
        </section>
        <section className="py-6">
          <h2 className="font-display text-2xl font-bold">También te puede interesar</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {page.related.map((slug) => {
              const r = getSeoPage(slug);
              return r ? (
                <li key={slug}>
                  <Link href={`/${slug}`} className="card block p-4 font-semibold hover:text-coral">{r.label} →</Link>
                </li>
              ) : null;
            })}
          </ul>
        </section>
      </article>
    </>
  );
}
