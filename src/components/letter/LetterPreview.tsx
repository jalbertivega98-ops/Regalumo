import { PALETTE, PAPER, divider, emblem, frame, seal, sealMonogram, type Shape, type World } from "@/lib/letter/art";
import type { Certificate, ComposedLetter } from "@/lib/letter/compose";
import type { PaperId } from "@/lib/letter/model";
import { Watermark } from "@/components/Watermark";
import { cormorant, greatVibes } from "./fonts";

/**
 * Vista previa de la carta y del diploma con las mismas medidas que el PDF:
 * todo se mide en puntos y se convierte a unidades del contenedor (cqw), así
 * en el móvil se ve igual que en el papel, solo que más pequeño.
 */
const A4 = { w: 595.28, h: 841.89 };

function Paths({ shapes }: { shapes: Shape[] }) {
  return (
    <>
      {shapes.map((s, i) => (
        <path key={i} d={s.d} fill={s.fill ?? "none"} stroke={s.stroke} strokeWidth={s.sw} opacity={s.op} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </>
  );
}

const paperBg = (paper: PaperId) =>
  paper === "pergamino" ? `radial-gradient(ellipse 75% 75% at 50% 45%, ${PAPER.light} 0%, ${PAPER.mid} 65%, ${PAPER.edge} 100%)` : "#FFFFFF";

function SealMark({ world, size, monogram, unit, seed = 1 }: { world: World; size: number; monogram: string; unit: (pt: number) => string; seed?: number }) {
  return (
    <div className="relative shrink-0" style={{ width: unit(size), height: unit(size) }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <Paths shapes={seal(world, size / 2, size / 2, size / 2 - 2, seed)} />
      </svg>
      <span
        className="absolute inset-x-0 text-center font-bold"
        style={{ top: unit(size * 0.44), fontSize: unit(monogram.length > 3 ? size * 0.15 : size * 0.24), color: "#F4D3C2", fontFamily: "var(--font-carta)" }}
      >
        {monogram}
      </span>
    </div>
  );
}

export function LetterSheet({ c, paper, watermark = true }: { c: ComposedLetter; paper: PaperId; watermark?: boolean }) {
  const u = (pt: number) => `${(pt / A4.w) * 100}cqw`;
  const col = PALETTE[c.world];
  const fs = c.fontSize;
  const div = divider(A4.w / 2, 140, 220);
  return (
    <div className={`${cormorant.variable} ${greatVibes.variable} w-full [container-type:inline-size]`}>
      <div
        className="relative overflow-hidden shadow-xl ring-1 ring-black/5"
        style={{ aspectRatio: `${A4.w} / ${A4.h}`, background: paperBg(paper), color: col.ink, fontFamily: "var(--font-carta)" }}
        role="img"
        aria-label={`Vista previa de la carta: ${c.greeting} ${c.paragraphs.join(" ")} ${c.closing} ${c.signatures.join(", ")}. ${c.ps}`}
      >
        <svg viewBox={`0 0 ${A4.w} ${A4.h}`} className="absolute inset-0 h-full w-full" aria-hidden>
          <Paths shapes={frame(A4.w, A4.h, c.world)} />
          <Paths shapes={emblem(c.world, A4.w / 2, 80, 1.2)} />
          <path d={div.line} stroke={col.accent} strokeWidth={0.8} />
          <path d={div.diamond} fill={col.accent} />
        </svg>
        <p className="absolute inset-x-0 text-center font-bold uppercase" style={{ top: u(113), fontSize: u(10), letterSpacing: u(2.4), color: col.accent }} aria-hidden>
          {c.heading}
        </p>
        <div className="absolute inset-x-0" style={{ top: u(152), paddingLeft: u(78), paddingRight: u(78) }} aria-hidden>
          <p className="text-right italic" style={{ fontSize: u(11.5) }}>{c.dateLine}</p>
          <p style={{ fontFamily: "var(--font-firma)", fontSize: u(fs * 1.9), marginTop: u(6), marginBottom: u(fs * 0.35), lineHeight: 1.2 }}>{c.greeting}</p>
          {c.paragraphs.map((p, i) => (
            <p key={i} className="text-justify" style={{ fontSize: u(fs), lineHeight: 1.42, marginBottom: u(fs * 0.55), fontWeight: 500 }}>
              {p}
            </p>
          ))}
          <div className="flex items-center" style={{ marginTop: u(fs * 0.3) }}>
            <SealMark world={c.world} size={76} monogram={sealMonogram(c.signatures)} unit={u} />
            <div className="flex-1 text-right">
              <p className="italic" style={{ fontSize: u(fs), marginBottom: u(2) }}>{c.closing}</p>
              <p className="flex justify-end" style={{ gap: u(21) }}>
                {c.signatures.map((n) => (
                  <span key={n} style={{ fontFamily: "var(--font-firma)", fontSize: u(c.signatures.length > 1 ? 25.5 : 30), lineHeight: 1.3 }}>{n}</span>
                ))}
              </p>
            </div>
          </div>
          <p className="italic" style={{ fontSize: u(fs * 0.92), lineHeight: 1.35, marginTop: u(6) }}>{c.ps}</p>
        </div>
        {watermark && <Watermark opacity={0.28} size={300} />}
      </div>
    </div>
  );
}

export function CertificateSheet({ c, cert, paper, watermark = true }: { c: ComposedLetter; cert: Certificate; paper: PaperId; watermark?: boolean }) {
  const W = A4.h, H = A4.w;
  const u = (pt: number) => `${(pt / W) * 100}cqw`;
  const col = PALETTE[c.world];
  const div = divider(W / 2, 0, 300);
  return (
    <div className={`${cormorant.variable} ${greatVibes.variable} w-full [container-type:inline-size]`}>
      <div
        className="relative overflow-hidden shadow-lg ring-1 ring-black/5"
        style={{ aspectRatio: `${W} / ${H}`, background: paperBg(paper), color: col.ink, fontFamily: "var(--font-carta)" }}
        role="img"
        aria-label={`Vista previa del ${cert.title.toLowerCase()} ${cert.subtitle} para ${cert.name}`}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
          <Paths shapes={frame(W, H, c.world)} />
          <Paths shapes={emblem(c.world, W / 2, 82, 0.8)} />
        </svg>
        <div className="absolute flex flex-col items-center text-center" style={{ top: u(104), left: u(80), right: u(80) }} aria-hidden>
          <p className="font-bold uppercase" style={{ fontSize: u(34), letterSpacing: u(4), color: col.deep, lineHeight: 1.15 }}>{cert.title}</p>
          <p style={{ fontFamily: "var(--font-firma)", fontSize: u(30), color: col.accent, lineHeight: 1.1 }}>{cert.subtitle}</p>
          <p className="italic" style={{ fontSize: u(15), marginTop: u(14) }}>{cert.lead}</p>
          <p style={{ fontFamily: "var(--font-firma)", fontSize: u(cert.name.length > 16 ? 46 : 60), lineHeight: 1.2, marginTop: u(4) }}>{cert.name}</p>
          <svg viewBox={`${W / 2 - 150} -5 300 10`} style={{ width: u(300), height: u(10) }}>
            <path d={div.line} stroke={col.accent} strokeWidth={0.8} />
            <path d={div.diamond} fill={col.accent} />
          </svg>
          <p style={{ fontSize: u(15), lineHeight: 1.4, marginTop: u(10), maxWidth: u(520) }}>{cert.body}</p>
          {cert.badges.length > 0 && (
            <p className="flex flex-wrap justify-center" style={{ gap: u(8), marginTop: u(14) }}>
              {cert.badges.map((b) => (
                <span key={b} className="font-bold" style={{ fontSize: u(11.5), color: col.deep, border: `1px solid ${col.accent}`, borderRadius: u(10), padding: `${u(3)} ${u(10)}` }}>★ {b}</span>
              ))}
            </p>
          )}
        </div>
        <div className="absolute flex items-end justify-between" style={{ bottom: u(48), left: u(70), right: u(70) }} aria-hidden>
          <p className="italic" style={{ fontSize: u(12.5), width: u(220) }}>{cert.dateLine}</p>
          <SealMark world={c.world} size={84} monogram={sealMonogram(c.signatures)} unit={u} />
          <p className="flex justify-end" style={{ width: u(220), gap: u(18) }}>
            {c.signatures.map((n) => (
              <span key={n} style={{ fontFamily: "var(--font-firma)", fontSize: u(c.signatures.length > 1 ? 22 : 26) }}>{n}</span>
            ))}
          </p>
        </div>
        {watermark && <Watermark opacity={0.28} size={260} />}
      </div>
    </div>
  );
}
