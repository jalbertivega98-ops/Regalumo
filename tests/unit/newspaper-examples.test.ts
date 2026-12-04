import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { NEWSPAPER_EXAMPLES, examplesFor } from "@/content/newspaper-examples";
import { renderNewspaperPdf, pageHeight } from "@/lib/newspaper/pdf";
import { THEMES } from "@/lib/newspaper/theme";
import { normalizePhoto } from "@/lib/coloring/lineart";
import { tone } from "@/lib/photos";
import { datesTitle } from "@/lib/newspaper/model";

describe("ejemplos del periódico para las guías", () => {
  it("cada ejemplo cabe en un A3 exacto y tiene su imagen publicada", async () => {
    for (const ex of NEWSPAPER_EXAMPLES) {
      const base = await normalizePhoto(readFileSync(`assets/samples/${ex.photo}.png`));
      const photo = await tone(base, THEMES[ex.data.template].photo);
      const pdf = await renderNewspaperPdf(ex.data, { a: photo });
      expect(pageHeight(pdf), ex.id).toBe(1191);
      const out = `public/samples/periodico/${ex.id}.webp`;
      if (process.env.REGENERAR) {
        // pdftoppm (poppler) convierte la página a PNG; sharp la reduce a WebP.
        const { execFileSync } = await import("node:child_process");
        const tmp = `/tmp/${ex.id}`;
        writeFileSync(`${tmp}.pdf`, pdf);
        execFileSync("pdftoppm", ["-r", "110", "-png", "-singlefile", `${tmp}.pdf`, tmp]);
        await sharp(`${tmp}.png`).resize({ width: 900 }).webp({ quality: 82 }).toFile(out);
      }
      expect(existsSync(out), out).toBe(true);
      expect(ex.alt.length).toBeLessThanOrEqual(125);
    }
  }, 120_000);

  it("la guía de boda enseña primero el ejemplo de boda", () => {
    expect(examplesFor("periodico-de-boda")[0].id).toBe("periodico-de-boda-clasico");
    expect(examplesFor("periodico-de-cumpleanos")[0].id).toBe("diario-de-cumpleanos-60-anos-vintage");
  });

  it("con horas, las fechas pasan a ser el programa del día", () => {
    expect(datesTitle([{ date: "12:30", label: "Ceremonia" }, { date: "14.00", label: "Banquete" }])).toBe("Programa del día");
    expect(datesTitle([{ date: "18h00", label: "Baile" }])).toBe("Programa del día");
    expect(datesTitle([{ date: "1990", label: "Llega Javier" }, { date: "12:30", label: "Boda" }])).toBe("Fechas para recordar");
    expect(datesTitle([])).toBe("Fechas para recordar");
  });
});
