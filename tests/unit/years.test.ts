import { describe, expect, it } from "vitest";
import { FIRST_FACT_YEAR, LAST_FACT_YEAR, YEAR_FACTS, suggestedFactYear, yearTitle } from "@/lib/newspaper/years";
import { compose, newspaperSchema } from "@/lib/newspaper/model";

describe("«Ese año también fue noticia»", () => {
  it("hay tres hechos cortos y distintos para cada año, sin huecos", () => {
    for (let y = FIRST_FACT_YEAR; y <= LAST_FACT_YEAR; y++) {
      const facts = YEAR_FACTS[y];
      expect(facts, String(y)).toHaveLength(3);
      expect(new Set(facts).size, String(y)).toBe(3);
      // Caben en la columna lateral del A3 (como mucho tres líneas cada uno).
      for (const f of facts) expect(f.length, f).toBeLessThanOrEqual(70);
    }
    expect(Object.keys(YEAR_FACTS)).toHaveLength(LAST_FACT_YEAR - FIRST_FACT_YEAR + 1);
  });

  it("propone el año de nacimiento con la edad y nada si no hay datos", () => {
    expect(suggestedFactYear({ occasion: "cumpleanos", age: "40", editionDate: "2026-06-14" })).toBe("1986");
    expect(suggestedFactYear({ occasion: "aniversario", age: "25", editionDate: "2026-05-01" })).toBe("2001");
    expect(suggestedFactYear({ occasion: "cumpleanos", age: "", editionDate: "2026-06-14" })).toBe("");
    expect(suggestedFactYear({ occasion: "cumpleanos", age: "120", editionDate: "2026-06-14" })).toBe("");
    expect(suggestedFactYear({ occasion: "boda", age: "", editionDate: "2026-06-14" })).toBe("");
  });

  it("la portada solo lleva la sección si el año tiene datos", () => {
    const d = newspaperSchema.parse({ honoree: "Marta", occasion: "cumpleanos", factYear: "1986" });
    expect(compose(d).yearBox).toEqual({ title: yearTitle("1986", "cumpleanos"), facts: YEAR_FACTS[1986] });
    expect(compose({ ...d, factYear: "" }).yearBox).toBeNull();
    expect(compose({ ...d, factYear: "1900" }).yearBox).toBeNull();
    expect(newspaperSchema.safeParse({ factYear: "86" }).success).toBe(false);
  });
});
