import { expect, test } from "@playwright/test";

const SEO = [
  "/escape-room-personalizado",
  "/escape-room-para-cumpleanos",
  "/escape-room-para-imprimir",
  "/periodico-personalizado",
  "/periodico-de-cumpleanos",
  "/regalos-personalizados",
  "/foto-para-colorear",
  "/libro-para-colorear-personalizado",
  "/regalo-personalizado-con-foto",
  "/laminas-para-colorear-con-foto",
  "/regalos-de-navidad-personalizados",
  "/regalo-de-ultima-hora",
  "/regalo-de-aniversario-original",
  "/periodico-de-boda",
  "/regalo-de-jubilacion-original",
  "/regalos-de-reyes-para-ninos",
  "/regalo-amigo-invisible-original",
  "/escape-room-de-navidad",
  "/regalo-para-abuelos-personalizado",
  "/carta-de-los-reyes-magos-personalizada",
  "/carta-de-papa-noel-personalizada",
  "/carta-de-los-reyes-magos-para-decir-la-verdad",
  "/diploma-de-los-reyes-magos",
];

test("la portada muestra eslogan, productos y precios", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("Un regalo único");
  // Los tres regalos están arriba, con su botón visible también en el móvil.
  for (const href of ["/crear/periodico", "/crear/escape-room", "/crear/libro-colorear"])
    await expect(page.locator(`section:first-of-type a[href="${href}"]`).first()).toBeVisible();
  for (const price of ["6,99", "9,99", "7,99", "19,99"]) await expect(page.getByText(price).first()).toBeVisible();
  expect(await page.locator('script[type="application/ld+json"]').count()).toBeGreaterThan(0);
});

for (const path of SEO) {
  test(`página SEO ${path} con metadatos propios`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${path}$`));
    await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
    expect(await page.locator('meta[name="robots"][content*="noindex"]').count()).toBe(0);
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.join(" ")).toContain("BreadcrumbList");
    // Imagen para compartir propia y que de verdad existe.
    const og = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(og).toContain(`/og${path}`);
    const img = await page.request.get(new URL(og!).pathname);
    expect(img.status()).toBe(200);
    expect(img.headers()["content-type"]).toContain("image/png");
  });
}

test("la portada tiene imagen para compartir y enlaza a todas las guías", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/opengraph-image$/);
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "REGALUMO");
  for (const p of SEO) expect(await page.locator(`#ideas a[href="${p}"]`).count()).toBe(1);
});

test("sitemap y robots: públicas dentro, privadas fuera", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const p of SEO) expect(sitemap).toContain(p);
  expect(sitemap).not.toMatch(/\/crear|\/pedido|\/admin|\/api/);
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/Disallow: \/api\//);
  expect(robots).toMatch(/Disallow: \/pedido\//);
});

test("los editores y pedidos no se indexan", async ({ page }) => {
  for (const p of ["/crear/periodico", "/crear/escape-room", "/crear/libro-colorear"]) {
    const res = await page.goto(p);
    expect(res?.headers()["x-robots-tag"]).toContain("noindex");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
});

test("las fotos de un proyecto no se sirven sin su token", async ({ request }) => {
  const r = await request.get("/api/projects/inexistente/photos/x");
  expect([401, 403, 404]).toContain(r.status());
});

test("el panel de administración pide contraseña", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.locator("#pw")).toBeVisible();
  await page.fill("#pw", "incorrecta");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Resumen de los últimos")).toHaveCount(0);
  await page.fill("#pw", "e2e-admin");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Resumen de los últimos")).toBeVisible();
});

test("el panel de visitas muestra origen, páginas y embudo", async ({ page, context }) => {
  // Visita desde un enlace etiquetado de Pinterest que juega la demo del escape room.
  await page.goto("/?utm_source=pinterest&utm_campaign=Navidad");
  await page.waitForLoadState("networkidle");
  await page.goto("/crear/escape-room");
  await page.getByText("Jugar la demo gratis").click();
  await expect(page.getByText(/Reto 1/i).first()).toBeVisible();

  const admin = await context.newPage();
  await admin.goto("/admin");
  await admin.fill("#pw", "e2e-admin");
  await admin.getByRole("button", { name: "Entrar" }).click();
  await expect(admin.getByText("Resumen de los últimos")).toBeVisible();
  await admin.waitForTimeout(1500); // los avisos de analítica se envían en segundo plano
  await admin.goto("/admin/visitas?dias=1");
  await expect(admin.getByRole("heading", { name: "Visitas y embudo" })).toBeVisible();
  await expect(admin.getByRole("cell", { name: "Pinterest" }).first()).toBeVisible();
  await expect(admin.getByRole("cell", { name: "navidad", exact: true })).toBeVisible();
  await expect(admin.getByRole("cell", { name: "Editor del escape room" }).first()).toBeVisible();
  await expect(admin.getByText("3. Ve su muestra gratis")).toBeVisible();
});

test("Mis pedidos: sin correo configurado ofrece contacto y avisa de enlaces caducados", async ({ page }) => {
  const res = await page.goto("/mis-pedidos");
  expect(res?.headers()["x-robots-tag"]).toContain("noindex");
  await expect(page.getByRole("heading", { name: "Mis pedidos" })).toBeVisible();
  await expect(page.getByText(/desde el correo con el que pagaste/)).toBeVisible();
  await page.goto("/mis-pedidos?t=enlace-falso");
  await expect(page.getByText(/ha caducado o no es válido/)).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Mis pedidos" })).toHaveAttribute("href", "/mis-pedidos");
});

test("las visitas del dueño no cuentan y el panel puede poner las estadísticas a cero", async ({ page }) => {
  await page.goto("/admin");
  await page.fill("#pw", "e2e-admin");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Resumen de los últimos")).toBeVisible();
  await page.goto("/admin/visitas?dias=1");
  await page.getByRole("button", { name: "Poner a cero" }).click();
  await page.getByRole("button", { name: "Sí, borrar las estadísticas" }).click();
  await expect(page.getByText("Hecho: empiezan de cero.")).toBeVisible();
  await expect(page.getByText("Todavía no hay visitas con origen registrado.")).toBeVisible();

  // Mismo navegador, ya marcado como del dueño: navegar por la web no suma visitas.
  await page.goto("/?utm_source=tiktok");
  await page.waitForLoadState("networkidle");
  await page.goto("/crear/escape-room");
  await page.waitForLoadState("networkidle");
  await page.goto("/admin/visitas?dias=1");
  await expect(page.getByText("Todavía no hay visitas con origen registrado.")).toBeVisible();
});

test("una página que no existe da 404 en español, sin indexar y con caminos a los regalos", async ({ page }) => {
  for (const path of ["/no-existe", "/a/b/c"]) {
    const res = await page.goto(path);
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Esta página no existe");
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    await expect(page.getByRole("link", { name: /Periódico personalizado/ }).first()).toBeVisible();
    await expect(page.getByRole("banner")).toHaveCount(1);
  }
});

test("el vídeo mágico retirado redirige de forma permanente", async ({ request }) => {
  const r = await request.get("/video-personalizado-papa-noel-reyes-magos", { maxRedirects: 0 });
  expect(r.status()).toBe(308);
  expect(r.headers()["location"]).toBe("/");
  const c = await request.get("/crear/video-magico", { maxRedirects: 0 });
  expect(c.headers()["location"]).toBe("/crear");
});

test("plantilla gratis de carta: se descarga con el nombre y lleva a la carta de respuesta", async ({ page }) => {
  await page.goto("/carta-a-los-reyes-magos-para-imprimir");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Carta a los Reyes Magos para imprimir");
  await page.getByRole("button", { name: "🎅 Papá Noel" }).click();
  await page.getByLabel("Su nombre (opcional)").fill("Iván");
  await page.getByRole("button", { name: "Blanco (ahorra tinta)" }).click();
  await expect(page.locator('img[src*="plantilla-carta-noel-blanco-1"]')).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Descargar gratis (PDF)" }).click()]);
  expect(dl.suggestedFilename()).toBe("carta-para-papa-noel.pdf");
  const bytes = await (await import("fs")).promises.readFile((await dl.path())!);
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  await expect(page.getByRole("status")).toContainText("Listo");
  await expect(page.getByRole("link", { name: /Compartir por WhatsApp/ })).toHaveAttribute("href", /wa\.me.*utm_source%3Dwhatsapp/);
  // El nombre y Papá Noel pasan a la carta de respuesta.
  await page.getByRole("link", { name: "mira cómo queda gratis" }).click();
  await expect(page).toHaveURL(/\/crear\/carta-reyes-magos\?de=papanoel&nombre=Iv%C3%A1n/);
  await expect(page.locator('input[value="Iván"]').first()).toBeVisible();
});
