import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { Character } from "./characters";

/**
 * Rótulos del vídeo (1920×1080): la intro con el nombre del niño y el cierre con la
 * identidad de REGALUMO. Se dibujan con las mismas fuentes de la web (sin textos en el
 * vídeo del personaje: nada de subtítulos).
 */
const W = 1920;
const H = 1080;
const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));

/** Estrellas en posiciones fijas (mismo cielo en todos los vídeos). */
function stars(seed = 7) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 70 }, () => ({ x: r() * W, y: r() * H * 0.9, size: 1.5 + r() * 3.5, o: 0.25 + r() * 0.6 }));
}

async function fonts() {
  const [display, displayItalic, body] = await Promise.all([
    font("playfair-display-latin-900-normal.woff"),
    font("playfair-display-latin-400-italic.woff"),
    font("inter-latin-600-normal.woff"),
  ]);
  return [
    { name: "Playfair", data: display, weight: 900 as const, style: "normal" as const },
    { name: "PlayfairItalic", data: displayItalic, weight: 400 as const, style: "italic" as const },
    { name: "Inter", data: body, weight: 600 as const, style: "normal" as const },
  ];
}

function Sky({ ch, children }: { ch: Character; children: React.ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
        background: `radial-gradient(ellipse at 50% 35%, ${ch.tone.from} 0%, ${ch.tone.to} 75%)`,
        color: "#FFF8EF",
      }}
    >
      {stars().map((s, i) => (
        <div key={i} style={{ position: "absolute", left: s.x, top: s.y, width: s.size, height: s.size, borderRadius: 999, background: "#FFF3D1", opacity: s.o }} />
      ))}
      {children}
    </div>
  );
}

async function png(node: React.ReactElement) {
  const res = new ImageResponse(node, { width: W, height: H, fonts: await fonts() });
  return Buffer.from(await res.arrayBuffer());
}

export async function introCard(ch: Character, names: string) {
  const big = names.length > 22 ? 110 : names.length > 14 ? 150 : 190;
  return png(
    <Sky ch={ch}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <div style={{ display: "flex", fontFamily: "Inter", fontSize: 40, letterSpacing: 12, textTransform: "uppercase", color: ch.tone.accent }}>Un mensaje mágico para</div>
        <div style={{ display: "flex", fontFamily: "Playfair", fontSize: big, color: "#FFF3D1", textAlign: "center", maxWidth: 1700, lineHeight: 1.05 }}>{names}</div>
        <div style={{ display: "flex", width: 260, height: 2, background: ch.tone.accent, opacity: 0.8 }} />
        <div style={{ display: "flex", fontFamily: "PlayfairItalic", fontStyle: "italic", fontSize: 54, color: "#F3E6C8" }}>
          de parte de {ch.name}
        </div>
      </div>
    </Sky>,
  );
}

export async function outroCard(ch: Character, names: string) {
  const icon = await readFile(join(process.cwd(), "public/icon.svg"));
  return png(
    <Sky ch={ch}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
        <div style={{ display: "flex", fontFamily: "Playfair", fontSize: names.length > 18 ? 96 : 124, color: "#FFF3D1", textAlign: "center", maxWidth: 1700 }}>
          {ch.group === "reyes" ? "¡Felices Reyes" : "¡Feliz Navidad"}, {names}!
        </div>
        <div style={{ display: "flex", width: 200, height: 2, background: ch.tone.accent, opacity: 0.8 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 30 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" width={84} height={84} src={`data:image/svg+xml;base64,${icon.toString("base64")}`} />
          <div style={{ display: "flex", fontFamily: "Playfair", fontSize: 64, color: "#FFF8EF" }}>regalumo</div>
        </div>
        <div style={{ display: "flex", fontFamily: "Inter", fontSize: 30, color: "#D9CBAA", letterSpacing: 3 }}>Crea algo único. Sorprende a alguien especial.</div>
      </div>
    </Sky>,
  );
}
