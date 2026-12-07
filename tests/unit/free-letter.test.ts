import { describe, expect, it } from "vitest";
import { christmasCountdown } from "@/lib/christmas";
import { cleanKidName, parseKidsOptions, renderKidsLetterPdf } from "@/lib/letter/kids";

describe("cuenta atrás de Navidad (hora de Madrid)", () => {
  it("cuenta hasta Nochebuena y después hasta Reyes", () => {
    expect(christmasCountdown(new Date("2026-12-07T10:00:00Z")).text).toBe("Faltan 17 días para Nochebuena");
    expect(christmasCountdown(new Date("2026-12-23T10:00:00Z")).text).toBe("Mañana es Nochebuena");
    expect(christmasCountdown(new Date("2026-12-24T10:00:00Z")).text).toBe("Hoy es Nochebuena");
    expect(christmasCountdown(new Date("2026-12-25T10:00:00Z")).text).toBe("Faltan 12 días para Reyes");
    expect(christmasCountdown(new Date("2027-01-05T10:00:00Z")).text).toBe("Mañana es Reyes");
    expect(christmasCountdown(new Date("2027-01-06T10:00:00Z")).text).toBe("Hoy es Reyes");
  });
  it("usa la fecha de Madrid, no la UTC", () => {
    // 23:30 UTC del 23 de diciembre ya es 24 en Madrid.
    expect(christmasCountdown(new Date("2026-12-23T23:30:00Z")).text).toBe("Hoy es Nochebuena");
  });
});

describe("plantilla gratuita de carta", () => {
  it("limpia el nombre", () => {
    expect(cleanKidName("  María   José ")).toBe("María José");
    expect(cleanKidName("<script>alert(1)</script>")).toBe("scriptalertscript");
    expect(cleanKidName("x".repeat(40))).toHaveLength(24);
    expect(cleanKidName(undefined)).toBe("");
  });
  it("lee las opciones con valores por defecto seguros", () => {
    expect(parseKidsOptions(new URLSearchParams("para=otro&fondo=raro"))).toEqual({ world: "reyes", ink: "pergamino", name: "" });
    expect(parseKidsOptions(new URLSearchParams("para=noel&fondo=blanco&nombre=Iv%C3%A1n"))).toEqual({ world: "noel", ink: "blanco", name: "Iván" });
  });
  it("genera un PDF A4 de dos páginas", async () => {
    const pdf = (await renderKidsLetterPdf({ world: "reyes", ink: "pergamino", name: "Lucía" })).toString("latin1");
    expect(pdf.startsWith("%PDF")).toBe(true);
    const sizes = [...pdf.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)].map((m) => `${Math.round(+m[1])}x${Math.round(+m[2])}`);
    expect(sizes).toEqual(["595x842", "595x842"]);
  }, 30000);
});
