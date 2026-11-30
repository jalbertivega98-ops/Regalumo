import { describe, expect, it, vi } from "vitest";

// La configuración se lee al importar los módulos: se fija antes.
await vi.hoisted(async () => {
  const { mkdtempSync } = await import("fs");
  const { tmpdir } = await import("os");
  const path = await import("path");
  process.env.LOCAL_DATA_DIR = mkdtempSync(path.join(tmpdir(), "regalumo-video-"));
  process.env.APP_SECRET = "test-secret";
  process.env.VIDEO_MODE = "mock";
  process.env.ANTHROPIC_API_KEY = "";
  process.env.RESEND_API_KEY = "";
});

import { getStore, getFiles } from "@/lib/store";
import { createProject } from "@/lib/projects";
import { fulfillOrder, quote, type Order } from "@/lib/payments/orders";
import { setPrices, getPrices } from "@/lib/settings";
import { VIDEO_MIN_PRICE_CENTS, skuName, isSkuId, PACK_PRODUCTS } from "@/lib/products/catalog";
import { checkVideoComplete, parseVideo, videoSchema, childNames, type VideoData } from "@/lib/video/model";
import { checkScript, spokenWords, templateScript, ttsText, wordRange, writeScript, plainScript } from "@/lib/video/script";
import { demoData, MELCHOR_REFERENCE, NOEL_REFERENCE } from "@/lib/video/demo";
import { getJob, isDue, runJob, type VideoJob } from "@/lib/video/jobs";
import { netRevenueEur } from "@/lib/video/money";
import { CHARACTER_IDS } from "@/lib/video/characters";
import { mediaSeconds } from "@/lib/video/ffmpeg";

const base = (over: Partial<VideoData["children"][number]> = {}, plan: VideoData["plan"] = "video"): VideoData =>
  videoSchema.parse({
    plan,
    character: "noel",
    children: [{ name: "Lucía", gender: "nina", age: 6, letter: "si", gift: "una bici rosa", behavior: "genial", didWell: "ayuda a poner la mesa", hobbies: "bailar", ...over }],
    guardianConsent: true,
  });

describe("datos del vídeo", () => {
  it("valida lo obligatorio y la autorización", () => {
    expect(checkVideoComplete(base())).toEqual([]);
    expect(checkVideoComplete({ ...base(), guardianConsent: false }).join()).toMatch(/autorización/);
    expect(checkVideoComplete(base({ name: "" })).join()).toMatch(/nombre/);
    expect(checkVideoComplete(base({ birthdayDay: 3 })).join()).toMatch(/cumpleaños/);
    expect(checkVideoComplete(base({ letter: "no", gift: "" }))).toEqual([]);
  });
  it("rechaza textos larguísimos y más niños de los que permite la modalidad", () => {
    expect(() => parseVideo({ ...base(), parentMessage: "x".repeat(5000) })).toThrow();
    const two = { ...base(), children: [base().children[0], { ...base().children[0], name: "Mario", gender: "nino" }] };
    expect(checkVideoComplete(two as VideoData).join()).toMatch(/un niño o niña/);
    expect(checkVideoComplete({ ...two, plan: "video_hermanos" } as VideoData)).toEqual([]);
    expect(childNames({ ...two, children: [...two.children, { ...two.children[0], name: "Sara" }] } as VideoData)).toBe("Lucía, Mario y Sara");
  });
});

describe("guion", () => {
  it("las plantillas son seguras, dicen el nombre y tienen la duración de la modalidad", () => {
    for (const plan of ["video", "video_premium"] as const)
      for (const behavior of ["genial", "bien", "regular", "mejorar"] as const)
        for (const character of CHARACTER_IDS)
          for (let i = 0; i < 6; i++) {
            const d = { ...base({ behavior, improve: "recoger sus juguetes" }, plan), character };
            const t = templateScript(d, `seed-${i}`);
            expect(checkScript(t, d), t).toEqual([]);
          }
  });
  it("cambia de un pedido a otro con los mismos datos", () => {
    const d = base();
    const set = new Set(Array.from({ length: 12 }, (_, i) => templateScript(d, `pedido-${i}`)));
    expect(set.size).toBeGreaterThanOrEqual(8);
  });
  it("hermanos: nombra a todos", () => {
    const d = videoSchema.parse({
      plan: "video_hermanos",
      character: "baltasar",
      children: [base().children[0], { ...base().children[0], name: "Mario", gender: "nino", age: 9, behavior: "regular", improve: "hacer los deberes" }],
      companion: "su perro Rufo",
      guardianConsent: true,
    });
    const t = templateScript(d, "x");
    expect(checkScript(t, d), t).toEqual([]);
  });
  it("detecta amenazas, castigos y promesas de regalos", () => {
    const d = base();
    const ok = templateScript(d, "a");
    expect(checkScript(ok + " Si no te portas bien no habrá regalos.", d).join()).toMatch(/chantaje|sin regalos/);
    expect(checkScript(ok + " Te traeremos la bici rosa.", d).join()).toMatch(/promete/);
    expect(checkScript(ok + " Te dejaré carbón.", d).join()).toMatch(/carbón/);
    expect(checkScript(ok.replace(/Lucía/g, "la niña"), d).join()).toMatch(/nombre/);
    expect(checkScript(ok + " [screams]", d).join()).toMatch(/etiquetas/);
  });
  it("los guiones de referencia de las demostraciones pasan los filtros", () => {
    expect(checkScript(MELCHOR_REFERENCE, demoData("melchor"))).toEqual([]);
    expect(checkScript(NOEL_REFERENCE, demoData("noel"))).toEqual([]);
  });
  it("sin clave de IA usa plantillas; la pronunciación solo cambia el audio", async () => {
    const d = base({ name: "Joel", pronunciation: "Yoel" });
    const r = await writeScript(d, "s");
    expect(r.source).toBe("plantilla");
    expect(ttsText(r.text, d)).toContain("Yoel");
    expect(plainScript(r.text)).not.toMatch(/\[/);
    const [min, max] = wordRange("video");
    expect(spokenWords(r.text)).toBeGreaterThanOrEqual(min * 0.8);
    expect(spokenWords(r.text)).toBeLessThanOrEqual(max * 1.15);
  });
});

describe("precios y pedido", () => {
  it("el vídeo tiene sus tres modalidades y el pack sigue siendo de los 3 PDF", async () => {
    const p = await getPrices();
    expect([p.video, p.video_premium, p.video_hermanos]).toEqual([999, 1499, 1999]);
    expect(PACK_PRODUCTS).toEqual(["newspaper", "escape", "coloring"]);
    expect(isSkuId("video_premium")).toBe(true);
    expect(skuName("video_hermanos")).toBe("Pack hermanos");
  });
  it("ni el panel ni las promociones bajan del precio mínimo (no se pierde dinero)", async () => {
    await setPrices({ video: 100 });
    expect((await getPrices()).video).toBe(999); // por debajo del mínimo se ignora
    await getStore().put("promos", "NAVIDAD90", { code: "NAVIDAD90", percentOff: 90, active: true, uses: 0, createdAt: new Date().toISOString() });
    const q = await quote("video_premium", "NAVIDAD90");
    expect(q.amount).toBeGreaterThanOrEqual(VIDEO_MIN_PRICE_CENTS.video_premium);
    await setPrices({ video: 999 });
  });
  it("el margen con el precio mínimo cubre el peor caso (vídeo largo con un reintento)", () => {
    // Peor caso: 100 s de animación a 2,31 $/min dos veces + voz y guion.
    const worst = 2 * (100 / 60) * 2.31 * 0.95 + 0.6 + 0.1;
    expect(netRevenueEur(VIDEO_MIN_PRICE_CENTS.video_hermanos)).toBeGreaterThan(worst);
    const basic = (60 / 60) * 2.31 * 0.95 + 0.3 + 0.05;
    expect(netRevenueEur(VIDEO_MIN_PRICE_CENTS.video)).toBeGreaterThan(basic);
  });
});

describe("producción (simulada)", () => {
  it("al pagar se crea el trabajo y llega a un MP4 1080p con intro y cierre, sin duplicados", async () => {
    const { project } = await createProject("video", base());
    const order: Order = {
      id: "ord_v" + Math.random().toString(36).slice(2),
      sku: "video",
      items: [{ product: "video", projectId: project.id }],
      amountCents: 999,
      listPriceCents: 999,
      currency: "eur",
      status: "pending",
      provider: "mock",
      email: "familia@example.com",
      digitalConsentAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    await getStore().put("orders", order.id, order);
    await fulfillOrder(order.id, { amountTotal: 999, currency: "eur", provider: "mock" });
    // Segundo aviso del pago (Stripe reintenta): no crea otro trabajo.
    await fulfillOrder(order.id, { amountTotal: 999, currency: "eur", provider: "mock" });

    let j: VideoJob | null = null;
    for (let i = 0; i < 240; i++) {
      j = await getJob(project.id);
      if (j && isDue(j)) await runJob(project.id, 60_000);
      j = await getJob(project.id);
      if (j?.state === "ready" || j?.state === "failed") break;
      await new Promise((r) => setTimeout(r, 500));
    }
    expect(j?.errors).toEqual([]);
    expect(j?.state).toBe("ready");
    expect(j?.orderId).toBe(order.id);
    expect(j?.renders).toBe(1);
    expect(j?.script?.text).toContain("Lucía");
    const all = await getStore().list<VideoJob>("videojobs", 100);
    expect(all.filter((x) => x.projectId === project.id)).toHaveLength(1);

    const video = (await getFiles().get(j!.finalKey!))?.data;
    expect(video?.length).toBeGreaterThan(50_000);
    const { writeFileSync, mkdtempSync } = await import("fs");
    const { tmpdir } = await import("os");
    const path = await import("path");
    const f = path.join(mkdtempSync(path.join(tmpdir(), "v-")), "v.mp4");
    writeFileSync(f, video!);
    const secs = await mediaSeconds(f);
    expect(secs).toBeGreaterThan(j!.audioSeconds! + 8);
    // El mensaje del personaje se ve (no se queda tapado por la intro ni en negro).
    const { ffmpegRun } = await import("@/lib/video/ffmpeg");
    const luma = async (t: number) => {
      const out = await ffmpegRun(["-ss", String(t), "-i", f, "-frames:v", "1", "-vf", "scale=64:36,format=gray", "-f", "rawvideo", "pipe:1"]);
      return out.reduce((s, v) => s + v, 0) / out.length;
    };
    expect(await luma(4 + j!.audioSeconds! / 2)).toBeGreaterThan(30);
  }, 240_000);
});
