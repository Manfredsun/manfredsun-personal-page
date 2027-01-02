import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { z } from "astro/zod";

const contactReady = z.email().safeParse(parse(readFileSync("src/data/site.yaml", "utf8")).email.trim()).success;

test("Useless Youth credits agree across the homepage, credits and case study", async ({ page }) => {
  await page.goto("/manfredsun-personal-page/");
  await expect(page.locator("#useless-youth")).toContainText("音樂總監");
  await page.goto("/manfredsun-personal-page/credits/");
  const row = page.locator(".credits-table__row").filter({ hasText: "我們就是沒有用的年輕人" });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("音樂總監");
  await page.goto("/manfredsun-personal-page/works/useless-youth/");
  await expect(page.locator("main")).toContainText("音樂總監");
});

test("public pages do not expose internal verification or scaffolding", async ({ page }) => {
  for (const path of ["/", "/manfredsun-personal-page/credits/", "/manfredsun-personal-page/works/useless-youth/"]) {
    await page.goto(path);
    await expect(page.locator("main")).not.toContainText(/Needs verification|Role pending|Planned|Data layer|Verified credits connected/);
  }
  await page.goto("/manfredsun-personal-page/credits/");
  await expect(page.locator("main")).not.toContainText("Jacky Fcy Selected Works");
  await expect(page.locator("main")).not.toContainText("日落時 — Yuki Law — Yuki Law");
});

test("featured works preserve their curated order", async ({ page }) => {
  await page.goto("/manfredsun-personal-page/");
  const slugs = await page.locator(".work-list--home .work-row").evaluateAll(rows => rows.map(row => row.id));
  expect(slugs.slice(0, 4)).toEqual(["useless-youth", "peninsula-system", "galangal-lemongrass-poppies", "jacky-fcy-selected-works"]);
});

test("selected works show a year range while individual works keep their own year", async ({ page }) => {
  const base = "/manfredsun-personal-page";
  await page.goto(`${base}/`);
  await expect(page.locator("#jacky-fcy-selected-works .work-row__spine")).toContainText("2024–2025");
  await expect(page.locator("#useless-youth .work-row__spine").getByText("2023", { exact: true })).toBeVisible();
  await page.locator("#jacky-fcy-selected-works a").click();
  await expect(page.locator(".case-study__metadata").getByText("2024–2025", { exact: true })).toBeVisible();
  const songs = page.locator(".selected-works__list li");
  const songCredits = [
    ["明日劇痛會暫停", "編曲 · Programming · 2025", "T4r6Ku4wKC0"],
    ["末世花火散落後", "編曲 · Programming · 2025", "FmAZMQnNUYg"],
    ["戀愛圓舞曲", "編曲 · Programming · 2024", "92efJUo09Jk"],
    ["我希望你的感覺都一樣", "編曲 · Programming · 2024", "ygAXf216qP0"],
    ["正當世界告別時", "編曲 · 2025", "ImcwlQ6s0Qg"],
  ];
  await expect(songs).toHaveCount(songCredits.length);
  for (const [song, credit, videoId] of songCredits) {
    const row = songs.filter({ hasText: song });
    await expect(row.locator(".selected-works__meta")).toHaveText(credit);
    await expect(row.getByRole("link")).toHaveAttribute("href", `https://youtu.be/${videoId}`);
  }
  await page.goto(`${base}/works/useless-youth/`);
  await expect(page.locator(".case-study__metadata").getByText("2023", { exact: true })).toBeVisible();
});

test("mobile visitors can view custom quotes and arrangement examples and reach the inquiry email", async ({ page }) => {
  test.skip(!contactReady, "Public email is required for the inquiry journey");
  const base = "/manfredsun-personal-page";
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${base}/services/`);
  const title = "單曲編曲、音樂製作與劇場音樂設計｜申承羲 Manfred Sun";
  await expect(page).toHaveTitle(title);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", title);
  const arrangement = page.locator(".service-card").first();
  await expect(arrangement.getByRole("heading", { name: "編曲", exact: true })).toBeVisible();
  for (const name of ["編曲", "詞曲創作"]) {
    const card = page.locator(".service-card").filter({ has: page.getByRole("heading", { name, exact: true }) });
    await expect(card.locator(".service-price")).toHaveText("個別報價");
  }
  const scoreCard = page.locator(".service-card").filter({ has: page.getByRole("heading", { name: "樂譜製作", exact: true }) });
  await expect(scoreCard.locator(".service-price")).toHaveText("NT$600 起（客製採譜）");
  await expect(scoreCard.locator(".service-tiers li")).toHaveCount(4);
  for (const tier of ["NT$600 起", "NT$1,200 起", "NT$1,800 起", "NT$4,800 起"]) {
    await expect(scoreCard).toContainText(tier);
  }
  await expect(arrangement.locator(".service-delivery dd")).toHaveText("編曲音檔");
  await expect(page.getByRole("link", { name: /查看完整價目表/ })).toHaveCount(0);
  const liveSound = page.locator(".service-card").filter({ has: page.getByRole("heading", { name: "音場設計", exact: true }) });
  await expect(liveSound.locator(".service-price")).toHaveText("個別報價");
  await expect(liveSound.getByRole("link", { name: "《達克比出任務》" })).toHaveAttribute("href", `${base}/works/duckbill-mission/`);
  await expect(liveSound.getByRole("link", { name: "林道明《動與靜的對話》" })).toHaveAttribute("href", `${base}/works/lin-dao-ming-graduation-2026/`);
  const theatreVideo = page.locator(".service-card").filter({ has: page.getByRole("heading", { name: "影像執行", exact: true }) });
  await expect(theatreVideo.locator(".service-price")).toHaveText("個別報價");
  await expect(theatreVideo.getByRole("link", { name: "合唱音樂劇《第一市場》" })).toHaveAttribute("href", `${base}/credits/#credit-first-public-retail-market`);
  await expect(theatreVideo.getByRole("link", { name: "蘭陽戲劇團《新周公法鬥桃花女》" })).toHaveAttribute("href", `${base}/credits/#credit-new-zhou-gong-fights-peach-blossom-girl`);
  const theatre = page.locator(".service-card").filter({ has: page.getByRole("heading", { name: "劇場音樂設計", exact: true }) });
  await expect(theatre.getByRole("link", { name: "《南薑．香茅．罌粟花》音樂設計" })).toHaveAttribute("href", `${base}/works/galangal-lemongrass-poppies/`);
  await expect(theatre.getByRole("link", { name: "《半島體制》音樂設計" })).toHaveAttribute("href", `${base}/works/peninsula-system/`);
  await arrangement.getByRole("link", { name: /Jacky Fcy 編曲作品選集/ }).click();
  await expect(page).toHaveURL(`${base}/works/jacky-fcy-selected-works/`);
  await page.getByRole("link", { name: "洽詢編曲合作" }).click();
  await expect(page).toHaveURL(`${base}/contact/#inquiry`);
  const inquiry = page.locator("#inquiry");
  await expect(inquiry.getByRole("heading", { name: "洽詢音樂合作前，要準備哪些資料？" })).toBeVisible();
  await expect(inquiry.getByRole("listitem")).toHaveCount(4);
  await expect(inquiry.getByRole("link", { name: /電子郵件/ })).toHaveAttribute("href", /^mailto:/);
});

test("credits filters only retain matching rows", async ({ page }) => {
  await page.goto("/manfredsun-personal-page/credits/");
  await page.getByLabel("類別").selectOption("theatre");
  const rows = page.locator(".credits-table__row:visible");
  expect(await rows.count()).toBeGreaterThan(0);
  for (const row of await rows.all()) await expect(row).toHaveAttribute("data-category", "theatre");
  await page.getByLabel("類別").selectOption("all");
  await page.locator('select[data-field="role"]').selectOption("音樂總監");
  for (const row of await rows.all()) expect((await row.getAttribute("data-roles"))?.split("|")).toContain("音樂總監");
});

test("four verified case studies and SEO endpoints resolve", async ({ request }) => {
  for (const path of ["/manfredsun-personal-page/works/galangal-lemongrass-poppies/", "/manfredsun-personal-page/works/duckbill-mission/", "/manfredsun-personal-page/works/useless-youth/", "/manfredsun-personal-page/works/sunset-yuki-law/"]) {
    const response = await request.get(path);
    expect(response.ok(), path).toBe(true);
    expect(await response.text()).not.toContain("noindex");
  }
  expect((await request.get("/manfredsun-personal-page/works/jacky-fcy-selected-works/")).ok()).toBe(true);
  const sitemap = await (await request.get("/manfredsun-personal-page/sitemap.xml")).text();
  expect(sitemap).toContain("https://manfredsun.github.io/manfredsun-personal-page/works/useless-youth/");
  expect(sitemap.includes("https://manfredsun.github.io/manfredsun-personal-page/contact/")).toBe(contactReady);
  expect((await request.get("/manfredsun-personal-page/robots.txt")).ok()).toBe(true);
});

test("works and credits have no serious accessibility issues", async ({ page }) => {
  for (const path of ["/manfredsun-personal-page/credits/"]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.filter(({ impact }) => impact === "critical" || impact === "serious")).toEqual([]);
  }
});

for (const width of [375, 768, 1024, 1440]) {
  test(`core pages do not overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/manfredsun-personal-page/credits/", "/manfredsun-personal-page/about/", "/manfredsun-personal-page/services/", "/manfredsun-personal-page/works/useless-youth/"]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), path).toBe(false);
    }
  });
}

test("core pages remain usable with enlarged text and reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  for (const path of ["/manfredsun-personal-page/credits/", "/manfredsun-personal-page/about/", "/manfredsun-personal-page/services/", "/manfredsun-personal-page/contact/", "/manfredsun-personal-page/works/useless-youth/"]) {
    await page.goto(path);
    await page.evaluate(() => document.documentElement.style.fontSize = "200%");
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), path).toBe(false);
    await expect(page.locator("main h1")).toBeVisible();
  }
});
