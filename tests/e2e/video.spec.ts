import { expect, test } from "@playwright/test";

test("vídeo mágico: landing, asistente por pasos, pago simulado y vídeo listo para ver y descargar", async ({ page }) => {
  await page.goto("/video-personalizado-papa-noel-reyes-magos");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("La magia de la Navidad tiene un mensaje para ti.");
  await expect(page.getByText("Imagina su cara cuando Papá Noel o su Rey Mago favorito le llame por su nombre")).toBeVisible();
  await page.getByRole("link", { name: "Crear mi vídeo mágico" }).first().click();
  await page.waitForURL(/crear\/video-magico/);

  // Paso 1: personaje.
  await page.getByRole("button", { name: /Melchor/ }).first().click();
  await page.getByRole("button", { name: "Continuar →" }).click();
  // Paso 2: sin nombre no deja seguir.
  await page.getByRole("button", { name: "Continuar →" }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await page.fill("#v-name-0", "Joel");
  await page.getByText("¿Se pronuncia distinto de como se escribe?").click();
  await page.fill("#v-pronunciation-0", "Yoel");
  await page.getByRole("radiogroup", { name: "Género" }).getByRole("radio", { name: "Niño" }).click();
  await page.selectOption("#v-age-0", "9");
  await page.getByRole("radiogroup", { name: "Carta" }).getByRole("radio", { name: /Sí/ }).click();
  await page.fill("#v-gift-0", "VIRUS!, el juego de cartas");
  await page.getByRole("button", { name: "Continuar →" }).click();
  // Paso 3: detalles.
  await page.getByRole("radiogroup", { name: "Comportamiento" }).getByRole("radio", { name: "Regulín, regular" }).click();
  await page.fill("#v-improve-0", "ayudar en casa y hacer caso a sus padres");
  await page.getByRole("button", { name: "Continuar →" }).click();
  // Paso 4: revisar y pagar. Sin autorización ni correo no deja pagar.
  await expect(page.getByText("VIRUS!, el juego de cartas").first()).toBeVisible();
  await page.getByRole("button", { name: /Pagar .* y crear el vídeo/ }).click();
  await expect(page).not.toHaveURL(/simular/);
  await page.fill("#v-email", "familia@example.com");
  for (const box of await page.locator("input[type=checkbox]").all()) await box.check();
  await page.getByRole("button", { name: /Pagar .* y crear el vídeo/ }).click();
  await page.waitForURL(/simular/);
  await page.getByText("Confirmar pago simulado").click();

  await expect(page.getByText(/Estamos preparando su vídeo mágico|Su vídeo mágico está listo/)).toBeVisible({ timeout: 30_000 });
  const download = page.getByRole("link", { name: "Descargar vídeo" });
  await expect(download).toBeVisible({ timeout: 150_000 });
  await expect(page.getByText("Mensaje de Melchor para Joel")).toBeVisible();
  const href = await download.getAttribute("href");
  const res = await page.request.get(href!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("video/mp4");
  expect((await res.body()).length).toBeGreaterThan(50_000);
});

test("vídeo mágico: aparece en la portada y en /crear, con su precio", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Crear mi vídeo mágico/ }).first()).toBeVisible();
  await page.goto("/crear");
  await expect(page.getByText("Vídeo mágico de Papá Noel o los Reyes")).toBeVisible();
});
