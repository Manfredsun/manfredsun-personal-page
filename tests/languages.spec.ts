import { expect, test } from "@playwright/test";

const base = "/manfredsun-personal-page";

test("every indexed page has a translated English page with reciprocal language URLs", async ({ page, request }) => {
  const sitemap = await (await request.get(`${base}/sitemap.xml`)).text();
  const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  const chineseRoutes = routes.filter((route) => !route.startsWith(`${base}/en/`));
  expect(chineseRoutes.length).toBeGreaterThan(10);
  expect(routes).toHaveLength(chineseRoutes.length * 2);

  for (const route of chineseRoutes) {
    const englishRoute = `${base}/en${route.slice(base.length)}`;
    expect(routes).toContain(englishRoute);
    const response = await page.goto(englishRoute);
    expect(response?.ok(), englishRoute).toBeTruthy();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("title")).not.toHaveText(/[\u3400-\u9fff]/);
    await expect(page.locator('meta[name="description"]')).not.toHaveAttribute("content", /[\u3400-\u9fff]/);
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://manfredsun.github.io${englishRoute}`);
    await expect(page.locator('link[hreflang="zh-Hant"]').first()).toHaveAttribute("href", `https://manfredsun.github.io${route}`);
    await expect(page.getByRole("link", { name: "繁體中文" })).toHaveAttribute("href", new RegExp(`${route}$`));
  }
});

test("language switch keeps the current page and fragment and works from the mobile header", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${base}/services/#service-list`);
  await page.getByRole("link", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(`${base}/en/services/#service-list`);
  await expect(page.getByRole("heading", { name: "Live Sound Design" })).toBeVisible();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(page.getByRole("button", { name: "Close Menu", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeFocused();
  await page.getByRole("link", { name: "繁體中文" }).click();
  await expect(page).toHaveURL(`${base}/services/#service-list`);
  await expect(page.getByRole("heading", { name: "音場設計", exact: true })).toBeVisible();
});

test("English links and interactive controls stay localized", async ({ page }) => {
  await page.goto(`${base}/en/services/`);
  await expect(page.getByRole("link", { name: "Request a Quote" }).first()).toHaveAttribute("href", `${base}/en/contact/#inquiry`);
  await page.getByRole("link", { name: "Peninsula System – Music Design" }).click();
  await expect(page).toHaveURL(`${base}/en/works/peninsula-system/`);
  await expect(page.getByRole("heading", { name: "Peninsula System", level: 1 })).toBeVisible();
  await page.goto(`${base}/en/sheet-music/`);
  await page.getByLabel("Score format").selectOption({ label: "Chord Chart" });
  await expect(page.getByRole("status")).toHaveText(/^\d+ scores?$/);
  await page.goto(`${base}/en/ai-images/`);
  await page.locator("[data-gallery-item]").first().click();
  await expect(page.getByRole("dialog", { name: "Expanded image view" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next image", exact: true })).toBeVisible();
});
