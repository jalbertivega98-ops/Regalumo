import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/** Imagen para compartir la página del vídeo mágico (1200×630). */
export const dynamic = "force-static";

const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));

export async function GET() {
  const [display, italic, body, icon] = await Promise.all([
    font("playfair-display-latin-900-normal.woff"),
    font("playfair-display-latin-400-italic.woff"),
    font("inter-latin-600-normal.woff"),
    readFile(join(process.cwd(), "public/icon.svg")),
  ]);
  let s = 5;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const stars = Array.from({ length: 50 }, () => ({ x: r() * 1200, y: r() * 600, z: 1.5 + r() * 3, o: 0.2 + r() * 0.6 }));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 70,
          position: "relative",
          background: "radial-gradient(ellipse at 50% 30%, #2A1440 0%, #0D0618 80%)",
          color: "#FFF3D1",
          fontFamily: "Inter",
        }}
      >
        {stars.map((st, i) => (
          <div key={i} style={{ position: "absolute", left: st.x, top: st.y, width: st.z, height: st.z, borderRadius: 99, background: "#FFF3D1", opacity: st.o }} />
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 40 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" width={56} height={56} src={`data:image/svg+xml;base64,${icon.toString("base64")}`} />
          <span style={{ fontFamily: "Playfair" }}>regalumo</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", fontSize: 26, letterSpacing: 6, color: "#E8C36A", textTransform: "uppercase" }}>Vídeo personalizado · Papá Noel y Reyes Magos</div>
          <div style={{ display: "flex", fontFamily: "Playfair", fontSize: 72, lineHeight: 1.05 }}>La magia de la Navidad tiene un mensaje para ti.</div>
        </div>
        <div style={{ display: "flex", fontFamily: "PlayfairItalic", fontStyle: "italic", fontSize: 34, color: "#E9DCC0" }}>Le llaman por su nombre y saben qué ha pedido.</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" },
      fonts: [
        { name: "Playfair", data: display, weight: 900, style: "normal" },
        { name: "PlayfairItalic", data: italic, weight: 400, style: "italic" },
        { name: "Inter", data: body, weight: 600, style: "normal" },
      ],
    },
  );
}
