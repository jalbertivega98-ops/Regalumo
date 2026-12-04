import { describe, expect, it } from "vitest";
import { mkdirSync, writeFileSync } from "fs";
import path from "path";
import { composeLetter, fill, joinList, seasonYears } from "@/lib/letter/compose";
import { DEED_IDS, IMPROVE_IDS, SENDER_IDS, demoLetter, letterSchema, LIMITS, type LetterData } from "@/lib/letter/model";
import { renderLetterPdf } from "@/lib/letter/pdf";

const OUT = process.env.PDF_OUT_DIR;
const save = (name: string, b: Buffer) => {
  if (!OUT) return;
  mkdirSync(OUT, { recursive: true });
  writeFileSync(path.join(OUT, name), b);
};
const pages = (b: Buffer) => (b.toString("latin1").match(/\/Type \/Page\b/g) || []).length;
const NOW = new Date("2026-12-03T12:00:00Z");

/** Todas las combinaciones que puede elegir el cliente. */
function* combos(): Generator<LetterData> {
  const kids = [
    [{ name: "Lucía", gender: "nina", age: "6" }],
    [{ name: "Hugo", gender: "nino", age: "" }],
    [{ name: "Mateo", gender: "nino", age: "4" }, { name: "Irene", gender: "nina", age: "7" }],
    [{ name: "Carla", gender: "nina", age: "" }, { name: "Alba", gender: "nina", age: "3" }, { name: "Sara", gender: "nina", age: "9" }],
  ];
  for (const kind of ["ilusion", "verdad"] as const)
    for (const sender of SENDER_IDS)
      for (const moment of ["antes", "despues"] as const)
        for (const children of kids)
          for (const variant of [0, 1, 2])
            yield letterSchema.parse({ kind, sender, moment, children, variant, city: variant ? "Cuenca" : "", deeds: DEED_IDS.slice(variant, variant + 3), improve: IMPROVE_IDS.slice(variant, variant + 2), gifts: variant === 1 ? [] : ["un tren"], family: variant === 2 ? "" : "los abuelos" });
}

describe("carta: texto", () => {
  it("ninguna combinación deja marcas de plantilla, huecos ni signos raros", () => {
    let n = 0;
    for (const d of combos()) {
      const c = composeLetter(d, NOW);
      const all = [c.greeting, ...c.paragraphs, c.closing, c.ps, ...c.certificates.flatMap((x) => [x.title, x.subtitle, x.lead, x.body]), ...c.instructions].join("\n");
      expect(all, JSON.stringify(d)).not.toMatch(/[{}[\]|]|undefined|null|\s{2,}| [.,:]|\.\./);
      for (const p of c.paragraphs) expect(p, p).toMatch(/^[¿¡A-ZÁÉÍÓÚÑ]/);
      for (const p of c.paragraphs) expect(p, p).toMatch(/[.!?]$/);
      n++;
    }
    expect(n).toBeGreaterThan(200);
  });

  it("concuerda en género y número", () => {
    const una = composeLetter(demoLetter(), NOW);
    expect(una.greeting).toBe("Querida Lucía:");
    expect(una.paragraphs.join(" ")).toContain("orgullosos de ti");
    const dos = composeLetter(demoLetter({ children: [{ name: "Mateo", gender: "nino", age: "4" }, { name: "Irene", gender: "nina", age: "7" }], sender: "melchor" }), NOW);
    expect(dos.greeting).toBe("Queridos Mateo e Irene:");
    expect(dos.paragraphs.join(" ")).toContain("Estoy muy orgulloso de vosotros");
    expect(dos.certificates).toHaveLength(2);
    expect(dos.ps).toContain("Gaspar y Baltasar");
    const nina = composeLetter(demoLetter({ kind: "verdad", sender: "papanoel" }), NOW);
    expect(nina.certificates[0].subtitle).toBe("Elfa Honoraria");
    expect(nina.certificates[0].body).toContain("guardiana");
    expect(composeLetter(demoLetter(), NOW).certificates[0].body).toContain("inscrita");
  });

  it("pone mayúsculas a los nombres e ignora la edad 0", () => {
    const c = composeLetter(demoLetter({ children: [{ name: "maría de la o", gender: "nina", age: "0" }] }), NOW);
    expect(c.greeting).toBe("Querida María de la O:");
    expect(c.paragraphs.join(" ")).not.toMatch(/años ya/);
  });

  it("une listas como en español y usa la «e» delante de «i»", () => {
    expect(joinList(["Mateo", "Irene"])).toBe("Mateo e Irene");
    expect(joinList(["a", "b", "c"])).toBe("a, b y c");
    expect(joinList(["Ana", "Hielo"])).toBe("Ana y Hielo");
    expect(fill("{a|b|c|d} [x|y]", { c: 3, s: 1 })).toBe("d y");
  });

  it("pone la fecha de la próxima noche mágica", () => {
    expect(seasonYears(new Date("2026-12-03"))).toEqual({ reyes: 2027, navidad: 2026 });
    expect(seasonYears(new Date("2027-01-04"))).toEqual({ reyes: 2027, navidad: 2027 });
    expect(seasonYears(new Date("2026-12-28"))).toEqual({ reyes: 2027, navidad: 2027 });
    expect(composeLetter(demoLetter(), NOW).dateLine).toBe("Oriente, 5 de enero de 2027");
    expect(composeLetter(demoLetter({ sender: "papanoel", moment: "despues" }), NOW).dateLine).toBe("Polo Norte, 25 de diciembre de 2026");
  });

  it("el texto escrito a mano sustituye al generado y no se cuelan plantillas", () => {
    const c = composeLetter(demoLetter({ body: "Hola {a|b}\n\nSegundo párrafo." }), NOW);
    expect(c.paragraphs).toEqual(["Hola a|b", "Segundo párrafo."]);
  });
});

describe("carta: PDF", () => {
  it("carta + un diploma por peque + sobre, y todo cabe en su página", async () => {
    const cases: [string, Partial<LetterData>][] = [
      ["reyes", {}],
      ["noel", { sender: "papanoel", moment: "despues" }],
      ["verdad", { kind: "verdad", helpers: "papá y mamá", siblings: "Pablo", memory: "la bici roja que apareció en el salón" }],
      ["hermanos-blanco", { sender: "melchor", paper: "blanco", children: [{ name: "Mateo", gender: "nino", age: "4" }, { name: "Irene", gender: "nina", age: "7" }], variant: 1 }],
      [
        "maximo",
        {
          children: [{ name: "Maximiliano Alejandro", gender: "nino", age: "10" }, { name: "Guadalupe Esperanza", gender: "nina", age: "8" }, { name: "Bartolomé", gender: "nino", age: "6" }],
          deeds: DEED_IDS.slice(0, LIMITS.deeds),
          improve: IMPROVE_IDS.slice(0, LIMITS.improve),
          improveCustom: "x".repeat(LIMITS.improveCustom),
          highlight: "palabra ".repeat(21).trim(),
          gifts: ["una bicicleta azul con cesta", "un telescopio de verdad", "un libro de piratas y tesoros"],
          family: "papá, mamá, la abuela Carmen, el abuelo Luis y la tía Rosa",
          city: "San Sebastián de los Reyes",
          ps: "palabra ".repeat(19).trim(),
        },
      ],
    ];
    for (const [name, patch] of cases) {
      const d = demoLetter(patch);
      const c = composeLetter(d, NOW);
      const b = await renderLetterPdf(c, d.paper);
      save(`carta-${name}.pdf`, b);
      expect(b.subarray(0, 5).toString()).toBe("%PDF-");
      expect(pages(b), name).toBe(1 + c.certificates.length + 1);
    }
  }, 120_000);
});
