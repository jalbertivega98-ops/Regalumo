import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { ImageResponse } from "next/og";

/** Imagen para compartir de las plantillas gratuitas de carta (lo que se ve en WhatsApp). */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ world: "reyes" }, { world: "noel" }];
}

const font = (f: string) => readFile(join(process.cwd(), "assets/fonts", f));

export async function GET(_req: Request, { params }: { params: Promise<{ world: string }> }) {
  const world = (await params).world;
  if (world !== "reyes" && world !== "noel") return new Response("No encontrado", { status: 404 });
  const [display, body, icon, sheet] = await Promise.all([
    font("fraunces-latin-900-normal.woff"),
    font("inter-latin-800-normal.woff"),
    readFile(join(process.cwd(), "public/icon.svg")),
    readFile(join(process.cwd(), "public/samples", `plantilla-carta-${world}-pergamino-1.webp`)).then((b) => sharp(b).png().toBuffer()),
  ]);
  const title = world === "reyes" ? "Carta a los Reyes Magos para imprimir" : "Carta a Papá Noel para imprimir";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#FFF8EF", color: "#1E1633", fontFamily: "Inter" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, width: 720 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 40, fontWeight: 800 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" width={56} height={56} src={`data:image/svg+xml;base64,${icon.toString("base64")}`} />
            regalumo
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", fontSize: 34, fontWeight: 800, color: "#14A37F" }}>GRATIS · PDF con su nombre</div>
            <div style={{ display: "flex", fontFamily: "Fraunces", fontSize: 66, lineHeight: 1.06 }}>{title}</div>
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#5B5270" }}>Sin registro · 2 páginas A4</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 480, background: "#F5E8C8" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" width={380} height={537} src={`data:image/png;base64,${sheet.toString("base64")}`} style={{ transform: "rotate(3deg)", boxShadow: "0 20px 50px rgba(30,22,51,0.3)" }} />
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" },
      fonts: [
        { name: "Fraunces", data: display, weight: 900, style: "normal" },
        { name: "Inter", data: body, weight: 800, style: "normal" },
      ],
    },
  );
}
