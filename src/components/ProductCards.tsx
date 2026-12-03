import Link from "next/link";
import Image from "next/image";
import { PRODUCTS, formatEur, type ProductId } from "@/lib/products/catalog";
import type { Prices } from "@/lib/settings";

const VISUAL: Record<ProductId, { bg: string; tag: string }> = {
  newspaper: { bg: "bg-coral/15", tag: "Cumpleaños, bodas, jubilaciones" },
  escape: { bg: "bg-violet/15", tag: "De 5 años a adultos" },
  coloring: { bg: "bg-mint/15", tag: "Mascotas, familia, viajes" },
  letter: { bg: "bg-[#F5E8C8]", tag: "Reyes Magos y Papá Noel" },
  video: { bg: "bg-[#1a0d14]", tag: "Navidad y Reyes" },
};

/** Fotograma «de cine» del vídeo mágico (sin imágenes de terceros). */
function MiniVideo() {
  return (
    <div className="relative w-60 overflow-hidden rounded-xl shadow-2xl ring-1 ring-[#E8C36A]/40" aria-hidden>
      <div className="aspect-video bg-[radial-gradient(ellipse_at_50%_35%,#5a1420_0%,#14060a_75%)]">
        {[[12, 18], [30, 10], [75, 14], [88, 30], [55, 8], [20, 40], [82, 55], [8, 70], [65, 28]].map(([x, y], i) => (
          <span key={i} className="absolute size-1 rounded-full bg-[#FFF3D1]" style={{ left: `${x}%`, top: `${y}%`, opacity: 0.35 + (i % 3) * 0.2 }} />
        ))}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-[#E8C36A]">Un mensaje mágico para</span>
          <span className="font-display text-3xl font-black text-[#FFF3D1]">Lucía</span>
          <span className="mt-0.5 font-serif text-[11px] italic text-[#F3E6C8]">de parte de Melchor</span>
        </div>
        <span className="absolute bottom-2 left-2 grid size-7 place-items-center rounded-full bg-white/90 text-[10px] text-ink">▶</span>
        <span className="absolute bottom-2.5 right-2 rounded bg-black/50 px-1.5 text-[9px] font-semibold text-white">0:55</span>
      </div>
    </div>
  );
}

function MiniNewspaper() {
  return (
    <div className="mx-auto w-40 rotate-[-4deg] bg-[#F6F1E4] p-3 shadow-lg" aria-hidden>
      <div className="border-b-2 border-ink pb-1 text-center font-serif text-[15px] font-black leading-none">El Diario de Marta</div>
      <div className="mt-2 text-center font-serif text-[13px] font-black leading-tight">¡Marta cumple 40 años!</div>
      <div className="mt-2 flex gap-1.5">
        <div className="relative h-14 w-20 overflow-hidden bg-ink/10">
          <Image src="/samples/chelsea.webp" alt="" fill sizes="80px" className="object-cover grayscale" />
        </div>
        <div className="flex-1 space-y-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-1 rounded bg-ink/25" />
          ))}
        </div>
      </div>
    </div>
  );
}

function MiniColoring() {
  return (
    <div className="relative h-40 w-60" aria-hidden>
      <div className="absolute left-0 top-3 h-28 w-36 rotate-[-6deg] overflow-hidden rounded-xl border-4 border-white bg-white shadow-lg">
        <Image src="/samples/chelsea.webp" alt="" fill sizes="144px" className="object-cover" />
        <span className="absolute left-1.5 top-1.5 rounded-full bg-ink/80 px-2 py-0.5 text-[10px] font-bold text-white">Foto</span>
      </div>
      <div className="absolute right-0 bottom-0 h-32 w-44 rotate-[3deg] overflow-hidden rounded-xl border-4 border-white bg-white shadow-xl">
        <Image src="/samples/chelsea-sencillo.webp" alt="" fill sizes="176px" className="object-cover" />
        <span className="absolute right-1.5 top-1.5 rounded-full bg-mint px-2 py-0.5 text-[10px] font-bold text-ink">Para colorear</span>
      </div>
    </div>
  );
}

function MiniLetter() {
  return (
    <div className="mx-auto w-44 rotate-[-3deg] rounded-sm bg-[radial-gradient(ellipse_at_50%_40%,#FCF5E3_0%,#F5E8C8_65%,#E6CF9F_100%)] p-3 shadow-lg ring-1 ring-[#9C7426]/40" aria-hidden>
      <p className="text-center text-[9px] font-bold tracking-[0.25em] text-[#9C7426]">♛ ♛ ♛</p>
      <p className="mt-1 font-serif text-lg italic leading-none text-[#3A2414]">Querida Lucía:</p>
      <div className="mt-2 space-y-1">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-1 rounded bg-[#3A2414]/25" />
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="grid size-7 place-items-center rounded-full bg-[#8E1B24] text-[7px] font-bold text-[#F4D3C2]">MGB</span>
        <span className="font-serif text-xs italic text-[#3A2414]">Melchor</span>
      </div>
    </div>
  );
}

function MiniEscape() {
  return (
    <div className="mx-auto w-44 rotate-[3deg] rounded-xl bg-white p-3 shadow-lg" aria-hidden>
      <p className="text-[10px] font-bold tracking-widest text-violet">SOBRE 2</p>
      <p className="font-display text-sm font-bold leading-tight">Números que hablan</p>
      <p className="mt-2 rounded-lg bg-violet/10 p-2 text-center text-sm font-black tracking-widest">13-1-16-1</p>
      <div className="mt-2 flex justify-center gap-1">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className="h-4 w-4 border-b-2 border-ink" />
        ))}
      </div>
    </div>
  );
}

export function ProductCards({ prices }: { prices: Prices }) {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:gap-8 xl:grid-cols-4">
      {(Object.keys(PRODUCTS) as ProductId[]).map((id) => {
        const p = PRODUCTS[id];
        const v = VISUAL[id];
        return (
          <article key={id} className="reveal lift card group flex flex-col overflow-hidden">
            <Link href={id === "video" ? p.landingPath : p.editorPath} tabIndex={-1} aria-hidden className={`${v.bg} grid h-52 place-items-center overflow-hidden p-6 lg:h-60`}>
              <div className="lift-img">
              {id === "newspaper" ? (
                <MiniNewspaper />
              ) : id === "escape" ? (
                <MiniEscape />
              ) : id === "video" ? (
                <MiniVideo />
              ) : id === "letter" ? (
                <MiniLetter />
              ) : (
                <MiniColoring />
              )}
              </div>
            </Link>
            <div className="flex flex-1 flex-col p-6">
              <p className="text-xs font-bold uppercase tracking-widest text-ink-soft">{v.tag}</p>
              <h3 className="font-display text-2xl font-bold mt-1">{p.name}</h3>
              <p className="mt-2 text-ink-soft">{p.short}</p>
              <p className="mt-4 font-display text-3xl font-black">{id === "video" && <span className="mr-1 text-base font-bold text-ink-soft">desde</span>}{formatEur(prices[id])}</p>
              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <Link href={id === "video" ? p.landingPath : p.editorPath} className="btn btn-primary !py-2.5">{id === "video" ? "Crear mi vídeo mágico →" : "Pruébalo gratis →"}</Link>
                {id !== "video" && <Link href={p.landingPath} className="btn btn-ghost !py-2.5">Ver más</Link>}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
