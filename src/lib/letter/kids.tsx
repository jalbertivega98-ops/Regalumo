import React from "react";
import { Defs, Document, Page, Path, RadialGradient, Rect, Stop, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { registerFonts } from "../pdf/fonts";
import { PALETTE, PAPER, circle, emblem, frame, star, snowflake, type Shape, type World } from "./art";

/**
 * Plantilla GRATUITA para que el niño escriba su carta a los Reyes Magos o a Papá Noel.
 * Es la puerta de entrada (se comparte en grupos de padres y en Pinterest) a la carta de
 * respuesta de pago. Dos páginas: una guiada para peques y otra con renglones para mayores.
 */

export type KidsInk = "pergamino" | "blanco";
export interface KidsLetterOptions {
  world: World;
  ink: KidsInk;
  /** Nombre del niño o niña (opcional). Ya viene limpio de `cleanKidName`. */
  name: string;
}

const A4 = { w: 595.28, h: 841.89 };

/** Deja solo letras, espacios y signos normales de un nombre; máximo 24 caracteres. */
export function cleanKidName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .normalize("NFC")
    .replace(/[^\p{L}\p{M} '’.-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24)
    .trim();
}

export function parseKidsOptions(q: URLSearchParams): KidsLetterOptions {
  return {
    world: q.get("para") === "noel" ? "noel" : "reyes",
    ink: q.get("fondo") === "blanco" ? "blanco" : "pergamino",
    name: cleanKidName(q.get("nombre")),
  };
}

export function kidsFileName(o: KidsLetterOptions) {
  return o.world === "reyes" ? "carta-para-los-reyes-magos.pdf" : "carta-para-papa-noel.pdf";
}

function Shapes({ shapes }: { shapes: Shape[] }) {
  return (
    <>
      {shapes.map((s, i) => (
        <Path key={i} d={s.d} fill={s.fill ?? "none"} stroke={s.stroke} strokeWidth={s.sw} opacity={s.op} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </>
  );
}

/** Estrellitas o copos sueltos para decorar huecos (posiciones fijas). */
function scatter(world: World, pts: [number, number, number][]): Shape[] {
  const c = PALETTE[world];
  return pts.map(([x, y, r]) =>
    world === "reyes" ? { d: star(x, y, r, 5, 0.45), fill: c.accentSoft, op: 0.85 } : { d: snowflake(x, y, r), stroke: c.night, sw: 0.9, op: 0.55 },
  );
}

function Background({ o, id }: { o: KidsLetterOptions; id: string }) {
  const { w, h } = A4;
  return (
    <View style={{ position: "absolute", top: 0, left: 0, width: w, height: h }}>
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {o.ink === "pergamino" && (
          <>
            <Defs>
              <RadialGradient id={id} cx="50%" cy="45%" r="75%">
                <Stop offset="0%" stopColor={PAPER.light} />
                <Stop offset="70%" stopColor={PAPER.mid} />
                <Stop offset="100%" stopColor={PAPER.edge} />
              </RadialGradient>
            </Defs>
            <Rect x={0} y={0} width={w} height={h} fill={`url(#${id})`} />
          </>
        )}
        <Shapes shapes={frame(w, h, o.world)} />
        <Shapes shapes={emblem(o.world, w / 2, 78, 1.05)} />
        <Shapes
          shapes={scatter(o.world, [
            [92, 70, 5],
            [128, 98, 3.4],
            [w - 92, 70, 5],
            [w - 128, 98, 3.4],
          ])}
        />
      </Svg>
    </View>
  );
}

/** Renglón para escribir a mano: línea de puntos a todo el ancho disponible. */
function Line({ color, height = 34, children }: { color: string; height?: number; children?: React.ReactNode }) {
  return (
    <View style={{ height, borderBottomWidth: 1, borderBottomStyle: "dotted", borderBottomColor: color, justifyContent: "flex-end", paddingBottom: 3 }}>
      {children}
    </View>
  );
}

function Label({ children, color }: { children: React.ReactNode; color: string }) {
  return <Text style={{ fontFamily: "Fraunces", fontWeight: 700, fontSize: 14, color, marginTop: 16 }}>{children}</Text>;
}

function Box({ color }: { color: string }) {
  return <View style={{ width: 15, height: 15, borderWidth: 1.4, borderColor: color, borderRadius: 3, marginRight: 6, backgroundColor: "#FFFFFF" }} />;
}

/** Página 1: carta guiada para peques que aún escriben poco. */
function GuidedPage({ o }: { o: KidsLetterOptions }) {
  const c = PALETTE[o.world];
  const reyes = o.world === "reyes";
  const lineColor = "#8C7A62";
  const handName = { fontFamily: "Caveat", fontWeight: 700, fontSize: 24, lineHeight: 1, color: c.night } as const;
  return (
    <Page size="A4" style={{ fontFamily: "Fraunces", color: c.ink }}>
      <Background o={o} id="fondo-guiada" />
      <View style={{ paddingTop: 128, paddingHorizontal: 64 }}>
        <Text style={{ fontFamily: "GreatVibes", fontSize: 44, textAlign: "center", color: c.deep }}>{reyes ? "Queridos Reyes Magos:" : "Querido Papá Noel:"}</Text>

        <View style={{ flexDirection: "row", alignItems: "flex-end", marginTop: 14 }}>
          <Text style={{ fontSize: 14, marginBottom: 4 }}>Me llamo </Text>
          <View style={{ flex: 1 }}>
            <Line color={lineColor}>{o.name ? <Text style={handName}>{o.name}</Text> : null}</Line>
          </View>
          <Text style={{ fontSize: 14, marginBottom: 4 }}> y tengo </Text>
          <View style={{ width: 44 }}>
            <Line color={lineColor} />
          </View>
          <Text style={{ fontSize: 14, marginBottom: 4 }}> años.</Text>
        </View>

        <Label color={c.deep}>Este año me he portado…</Label>
        <View style={{ flexDirection: "row", marginTop: 8, gap: 22 }}>
          {["¡Muy bien!", "Bien", "Regular, ¡pero lo intento!"].map((t) => (
            <View key={t} style={{ flexDirection: "row", alignItems: "center" }}>
              <Box color={c.accent} />
              <Text style={{ fontSize: 12.5 }}>{t}</Text>
            </View>
          ))}
        </View>

        <Label color={c.deep}>Lo que mejor he hecho este año:</Label>
        <Line color={lineColor} />
        <Line color={lineColor} />

        <Label color={c.deep}>{reyes ? "Os pido estos regalos:" : "Te pido estos regalos:"}</Label>
        {[1, 2, 3, 4].map((n) => (
          <View key={n} style={{ flexDirection: "row", alignItems: "flex-end" }}>
            <Text style={{ fontFamily: "Fraunces", fontWeight: 900, fontSize: 15, color: c.accent, width: 20, marginBottom: 3 }}>{n}.</Text>
            <View style={{ flex: 1 }}>
              <Line color={lineColor} />
            </View>
          </View>
        ))}

        <Label color={c.deep}>Y para mi familia pido:</Label>
        <Line color={lineColor} />

        <View style={{ flexDirection: "row", marginTop: 18, gap: 16 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13 }}>{reyes ? "Prometo dejaros agua para los camellos." : "Prometo dejarte leche y galletas."}</Text>
            <Text style={{ fontSize: 13, marginTop: 14 }}>Un abrazo muy fuerte. Mi firma:</Text>
            <Line color={lineColor} />
          </View>
          <View style={{ width: 168, height: 118, borderWidth: 1.4, borderStyle: "dashed", borderColor: c.accent, borderRadius: 10, backgroundColor: "#FFFFFF", padding: 6 }}>
            <Text style={{ fontFamily: "Caveat", fontSize: 14, color: "#8C7A62", textAlign: "center" }}>Aquí puedo hacer un dibujo</Text>
          </View>
        </View>
      </View>
      <Text style={{ position: "absolute", bottom: 30, left: 0, width: A4.w, textAlign: "center", fontFamily: "Inter", fontSize: 7, color: "#9A8C7A" }}>
        Plantilla gratuita de regalumo.es
      </Text>
    </Page>
  );
}

/** Página 2: carta libre con renglones para quien ya escribe solo. */
function FreePage({ o }: { o: KidsLetterOptions }) {
  const c = PALETTE[o.world];
  const reyes = o.world === "reyes";
  const lineColor = "#8C7A62";
  return (
    <Page size="A4" style={{ fontFamily: "Fraunces", color: c.ink }}>
      <Background o={o} id="fondo-libre" />
      <View style={{ paddingTop: 128, paddingHorizontal: 64 }}>
        <Text style={{ fontFamily: "GreatVibes", fontSize: 44, textAlign: "center", color: c.deep }}>{reyes ? "Queridos Reyes Magos:" : "Querido Papá Noel:"}</Text>
        <View style={{ marginTop: 6 }}>
          {Array.from({ length: 15 }, (_, i) => (
            <Line key={i} color={lineColor} height={31} />
          ))}
        </View>
        <View style={{ flexDirection: "row", justifyContent: "flex-end", alignItems: "flex-end", marginTop: 20 }}>
          <Text style={{ fontSize: 13, marginBottom: 4 }}>Con cariño, </Text>
          <View style={{ width: 190 }}>
            <Line color={lineColor} />
          </View>
        </View>
      </View>
      <Svg width={60} height={60} viewBox="0 0 60 60" style={{ position: "absolute", left: 64, bottom: 52 }}>
        <Shapes shapes={reyes ? [{ d: star(30, 30, 22, 8, 0.38), fill: c.accentSoft, op: 0.9 }] : [{ d: snowflake(30, 30, 22), stroke: c.night, sw: 1.6, op: 0.7 }, { d: circle(30, 30, 3), fill: c.deep }]} />
      </Svg>
      <Text style={{ position: "absolute", bottom: 30, left: 0, width: A4.w, textAlign: "center", fontFamily: "Inter", fontSize: 7, color: "#9A8C7A" }}>
        Plantilla gratuita de regalumo.es
      </Text>
    </Page>
  );
}

export function KidsLetterDocument({ o }: { o: KidsLetterOptions }) {
  return (
    <Document title={o.world === "reyes" ? "Carta para los Reyes Magos" : "Carta para Papá Noel"} author="REGALUMO" language="es">
      <GuidedPage o={o} />
      <FreePage o={o} />
    </Document>
  );
}

export async function renderKidsLetterPdf(o: KidsLetterOptions): Promise<Buffer> {
  registerFonts();
  return renderToBuffer(<KidsLetterDocument o={o} />);
}
