import { test, expect } from "@playwright/test";
for (const width of [390, 1366])
  test("Diário " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.stack || e.message));
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const click = (name: string) =>
      page
        .getByRole("button", { name, exact: true })
        .first()
        .click({ timeout: 5000 });
    await click("Registrar viagem");
    await page.getByLabel("Linha", { exact: true }).fill("875A-10");
    await click("Marcar percurso no mapa");
    await page.locator(".leaflet-container").waitFor();
    await page.mouse.click(width * 0.55, 390);
    await page.mouse.click(width * 0.74, 480);
    await click("Voltar (2)");
    await click("Salvar viagem");
    await click("Calor");
    await expect(page.locator(".heat")).toBeVisible();
    await click("Linhas");
    await page.locator(".item .icon").first().click();
    await click("Favoritas");
    await click("875A-10");
    await page.getByLabel("Linha", { exact: true }).selectOption("4.5");
    await click("Repetir viagem");
    await click("Salvar viagem");
    await click("Registrar viagem");
    await click("Já peguei");
    await page.getByLabel("Linha", { exact: true }).fill("Teste");
    await click("Adicionar à coleção");
    await expect(page.locator("dialog")).not.toBeVisible();
    await page.reload({ waitUntil: "domcontentloaded" });
    await click("Estatísticas");
    await expect(page.locator(".numbers strong").first()).toHaveText("2");
    await click("Perfil");
    await expect(page.getByTitle("Favoritar linha")).toHaveCount(1);
    await expect(page.getByText("Já peguei")).toBeVisible();
    expect(errors).toEqual([]);
  });
