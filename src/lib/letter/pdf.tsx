import React from "react";
import { Defs, Document, Page, Path, RadialGradient, Rect, Stop, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { registerFonts } from "../pdf/fonts";
import { PALETTE, PAPER, circle, divider, emblem, frame, seal, sealMonogram, type Shape, type World } from "./art";
import type { ComposedLetter, Certificate } from "./compose";
import type { PaperId } from "./model";

/** Medidas en puntos (A4). */
export const A4 = { w: 595.28, h: 841.89 };

function Shapes({ shapes }: { shapes: Shape[] }) {
  return (
    <>
      {shapes.map((s, i) => (
        <Path key={i} d={s.d} fill={s.fill ?? "none"} stroke={s.stroke} strokeWidth={s.sw} opacity={s.op} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </>
  );
}

/** Fondo de pergamino (o blanco) + marco, a página completa. */
function Background({ w, h, world, paper, id, small = false }: { w: number; h: number; world: World; paper: PaperId; id: string; small?: boolean }) {
  return (
    <View style={{ position: "absolute", top: 0, left: 0, width: w, height: h }}>
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {paper === "pergamino" && (
        <>
          <Defs>
            <RadialGradient id={id} cx="50%" cy="45%" r="75%">
              <Stop offset="0%" stopColor={PAPER.light} />
              <Stop offset="65%" stopColor={PAPER.mid} />
              <Stop offset="100%" stopColor={PAPER.edge} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={w} height={h} fill={`url(#${id})`} />
          {/* Manchas muy suaves de papel antiguo */}
          <Path d={circle(w * 0.18, h * 0.82, w * 0.12)} fill={PAPER.edge} opacity={0.12} />
          <Path d={circle(w * 0.86, h * 0.14, w * 0.09)} fill={PAPER.edge} opacity={0.12} />
        </>
      )}
      <Shapes shapes={small ? frame(w, h, world, 9, 34) : frame(w, h, world)} />
    </Svg>
    </View>
  );
}

function SealMark({ world, size, monogram, seed = 1 }: { world: World; size: number; monogram: string; seed?: number }) {
  const r = size / 2 - 2;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Shapes shapes={seal(world, size / 2, size / 2, r, seed)} />
      </Svg>
      <Text
        style={{
          position: "absolute",
          top: size * 0.47,
          left: 0,
          width: size,
          textAlign: "center",
          fontFamily: "Cormorant",
          fontWeight: 700,
          fontSize: monogram.length > 3 ? size * 0.15 : size * 0.24,
          color: "#F4D3C2",
        }}
      >
        {monogram}
      </Text>
    </View>
  );
}

function Signatures({ names, size, color }: { names: string[]; size: number; color: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: size * 0.7 }}>
      {names.map((n) => (
        <Text key={n} style={{ fontFamily: "GreatVibes", fontSize: names.length > 1 ? size * 0.85 : size, color }}>
          {n}
        </Text>
      ))}
    </View>
  );
}

function LetterPage({ c, paper }: { c: ComposedLetter; paper: PaperId }) {
  const col = PALETTE[c.world];
  const fs = c.fontSize;
  const div = divider(A4.w / 2, 140, 220);
  return (
    <Page size="A4" style={{ fontFamily: "Cormorant", color: col.ink }}>
      <Background w={A4.w} h={A4.h} world={c.world} paper={paper} id="papel1" />
      <Svg width={A4.w} height={150} style={{ position: "absolute", top: 0, left: 0 }} viewBox={`0 0 ${A4.w} 150`}>
        <Shapes shapes={emblem(c.world, A4.w / 2, 80, 1.2)} />
        <Path d={div.line} stroke={col.accent} strokeWidth={0.8} />
        <Path d={div.diamond} fill={col.accent} />
      </Svg>
      <Text style={{ position: "absolute", top: 113, left: 0, width: A4.w, textAlign: "center", fontWeight: 700, fontSize: 10, letterSpacing: 2.4, color: col.accent }}>
        {c.heading.toUpperCase()}
      </Text>
      <View style={{ paddingTop: 152, paddingHorizontal: 78, paddingBottom: 40 }}>
        <Text style={{ textAlign: "right", fontStyle: "italic", fontSize: 11.5 }}>{c.dateLine}</Text>
        <Text style={{ fontFamily: "GreatVibes", fontSize: fs * 1.9, marginTop: 6, marginBottom: fs * 0.35, color: col.ink }}>{c.greeting}</Text>
        {c.paragraphs.map((p, i) => (
          <Text key={i} style={{ fontSize: fs, lineHeight: 1.42, marginBottom: fs * 0.55, textAlign: "justify" }}>
            {p}
          </Text>
        ))}
        <View wrap={false} style={{ flexDirection: "row", alignItems: "center", marginTop: fs * 0.3 }}>
          <SealMark world={c.world} size={76} monogram={sealMonogram(c.signatures)} />
          <View style={{ flex: 1, alignItems: "flex-end" }}>
            <Text style={{ fontStyle: "italic", fontSize: fs, marginBottom: 2 }}>{c.closing}</Text>
            <Signatures names={c.signatures} size={30} color={col.ink} />
          </View>
        </View>
        <Text style={{ fontStyle: "italic", fontSize: fs * 0.92, lineHeight: 1.35, marginTop: 6 }}>{c.ps}</Text>
      </View>
    </Page>
  );
}

function CertificatePage({ c, cert, paper, i }: { c: ComposedLetter; cert: Certificate; paper: PaperId; i: number }) {
  const col = PALETTE[c.world];
  const W = A4.h, H = A4.w; // apaisado
  const div = divider(W / 2, 0, 300);
  const nameSize = cert.name.length > 16 ? 46 : 60;
  return (
    <Page size="A4" orientation="landscape" style={{ fontFamily: "Cormorant", color: col.ink }}>
      <Background w={W} h={H} world={c.world} paper={paper} id={`papel-d${i}`} />
      <Svg width={W} height={110} style={{ position: "absolute", top: 0, left: 0 }} viewBox={`0 0 ${W} 110`}>
        <Shapes shapes={emblem(c.world, W / 2, 82, 0.8)} />
      </Svg>
      <View style={{ position: "absolute", top: 104, left: 80, width: W - 160, alignItems: "center" }}>
        <Text style={{ fontWeight: 700, fontSize: 34, letterSpacing: 4, color: col.deep }}>{cert.title.toUpperCase()}</Text>
        <Text style={{ fontFamily: "GreatVibes", fontSize: 30, color: col.accent, marginTop: -2 }}>{cert.subtitle}</Text>
        <Text style={{ fontStyle: "italic", fontSize: 15, marginTop: 14 }}>{cert.lead}</Text>
        <Text style={{ fontFamily: "GreatVibes", fontSize: nameSize, marginTop: 4, color: col.ink }}>{cert.name}</Text>
        <Svg width={300} height={10} viewBox={`${W / 2 - 150} -5 300 10`}>
          <Path d={div.line} stroke={col.accent} strokeWidth={0.8} />
          <Path d={div.diamond} fill={col.accent} />
        </Svg>
        <Text style={{ fontSize: 15, lineHeight: 1.4, textAlign: "center", marginTop: 10, maxWidth: 520 }}>{cert.body}</Text>
        {cert.badges.length > 0 && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 14 }}>
            {cert.badges.map((b) => (
              <Text key={b} style={{ fontSize: 11.5, fontWeight: 700, color: col.deep, borderWidth: 1, borderColor: col.accent, borderRadius: 10, paddingVertical: 3, paddingHorizontal: 10 }}>
                ★ {b}
              </Text>
            ))}
          </View>
        )}
      </View>
      <View style={{ position: "absolute", bottom: 48, left: 70, width: W - 140, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
        <Text style={{ fontStyle: "italic", fontSize: 12.5, width: 220 }}>{cert.dateLine}</Text>
        <SealMark world={c.world} size={84} monogram={sealMonogram(c.signatures)} seed={i + 2} />
        <View style={{ width: 220 }}>
          <Signatures names={c.signatures} size={26} color={col.ink} />
        </View>
      </View>
    </Page>
  );
}

function Scissors({ text }: { text: string }) {
  return <Text style={{ fontFamily: "Inter", fontSize: 8, color: "#8A7A66", marginBottom: 4 }}>✂ {text}</Text>;
}

function EnvelopePage({ c, paper }: { c: ComposedLetter; paper: PaperId }) {
  const col = PALETTE[c.world];
  const LW = 460, LH = 230;
  return (
    <Page size="A4" style={{ fontFamily: "Inter", color: col.ink, paddingVertical: 44, paddingHorizontal: 60 }}>
      <Text style={{ fontFamily: "Cormorant", fontWeight: 700, fontSize: 22, color: col.deep }}>Para recortar: etiqueta del sobre y sellos de lacre</Text>
      <Text style={{ fontSize: 9.5, color: "#6B5B4A", marginTop: 4, marginBottom: 16 }}>Esta página es para quien prepara la sorpresa. La carta y el diploma no llevan ninguna marca nuestra.</Text>

      <Scissors text="Recorta por la línea de puntos y pégala en un sobre" />
      <View style={{ width: LW + 12, height: LH + 12, borderWidth: 1, borderStyle: "dashed", borderColor: "#A89880", padding: 6, alignSelf: "center" }}>
        <View style={{ width: LW, height: LH }}>
          <Background w={LW} h={LH} world={c.world} paper={paper} id="papel-sobre" small />
          <Text style={{ position: "absolute", top: 30, left: 52, fontFamily: "Cormorant", fontWeight: 700, fontSize: 11, letterSpacing: 2, color: col.accent }}>{c.envelope.from.toUpperCase()}</Text>
          {/* Sello postal */}
          <View style={{ position: "absolute", top: 28, right: 40, width: 62, height: 74, borderWidth: 1.5, borderStyle: "dashed", borderColor: col.deep, alignItems: "center", justifyContent: "center", backgroundColor: paper === "pergamino" ? "#FFF9EA" : "#FFFFFF" }}>
            <Svg width={52} height={46} viewBox="0 0 120 110">
              <Shapes shapes={emblem(c.world, 60, 72, 0.9)} />
            </Svg>
            <Text style={{ fontFamily: "Cormorant", fontWeight: 700, fontSize: 7, color: col.deep, marginTop: 2 }}>{c.world === "reyes" ? "ORIENTE" : "POLO NORTE"}</Text>
          </View>
          <View style={{ position: "absolute", top: 76, left: 52, width: LW - 150 }}>
            <Text style={{ fontFamily: "GreatVibes", fontSize: c.envelope.to.length > 40 ? 25 : c.envelope.to.length > 24 ? 31 : 42, lineHeight: 1.15, color: col.ink }}>{c.envelope.to}</Text>
            {c.envelope.city ? <Text style={{ fontFamily: "Cormorant", fontStyle: "italic", fontSize: 15, marginTop: 2 }}>{c.envelope.city}</Text> : null}
          </View>
          <Text style={{ position: "absolute", bottom: 26, left: 52, fontFamily: "Cormorant", fontWeight: 700, fontSize: 10, color: "#FFFFFF", backgroundColor: col.deep, paddingVertical: 3, paddingHorizontal: 9, borderRadius: 8 }}>
            {c.envelope.badge.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={{ marginTop: 26 }}>
        <Scissors text="Sellos de lacre: recórtalos y pégalos para cerrar el sobre o el pergamino" />
        <View style={{ flexDirection: "row", justifyContent: "space-around", marginTop: 6 }}>
          {[1, 2, 3].map((s) => (
            <View key={s} style={{ width: 104, height: 104, borderRadius: 52, borderWidth: 1, borderStyle: "dashed", borderColor: "#A89880", alignItems: "center", justifyContent: "center" }}>
              <SealMark world={c.world} size={88} monogram={sealMonogram(c.signatures)} seed={s * 3} />
            </View>
          ))}
        </View>
      </View>

      <View style={{ marginTop: 28, borderRadius: 12, backgroundColor: "#F6F1E7", padding: 16 }}>
        <Text style={{ fontFamily: "Cormorant", fontWeight: 700, fontSize: 17, color: col.deep, marginBottom: 6 }}>Cómo entregarla</Text>
        {c.instructions.map((t, i) => (
          <View key={i} style={{ flexDirection: "row", marginBottom: 4 }}>
            <Text style={{ fontSize: 10, fontWeight: 600, width: 16 }}>{i + 1}.</Text>
            <Text style={{ fontSize: 10, lineHeight: 1.45, flex: 1 }}>{t}</Text>
          </View>
        ))}
      </View>
      <Text style={{ position: "absolute", bottom: 26, left: 0, width: A4.w, textAlign: "center", fontSize: 8, color: "#9A8C7A" }}>Hecho con cariño en regalumo.es</Text>
    </Page>
  );
}

export function LetterDocument({ c, paper }: { c: ComposedLetter; paper: PaperId }) {
  return (
    <Document title={c.world === "reyes" ? "Carta de los Reyes Magos" : "Carta de Papá Noel"} author="REGALUMO" language="es">
      <LetterPage c={c} paper={paper} />
      {c.certificates.map((cert, i) => (
        <CertificatePage key={i} c={c} cert={cert} paper={paper} i={i} />
      ))}
      <EnvelopePage c={c} paper={paper} />
    </Document>
  );
}

export async function renderLetterPdf(c: ComposedLetter, paper: PaperId): Promise<Buffer> {
  registerFonts();
  return renderToBuffer(<LetterDocument c={c} paper={paper} />);
}
