import { sitePath } from "../utils/paths";
import { contactReady } from "../data/site";
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { englishPath, publicPages } from "../utils/locales";

export const GET: APIRoute = async ({ site }) => {
  const works = await getCollection("works", ({ data }) => data.case_study && data.verification === "verified");
  const paths = [...publicPages.filter((path) => path !== "/contact/" || contactReady), ...works.map(({ data }) => `/works/${data.slug}/`)];
  const entries = paths.flatMap((path) => [path, englishPath(path)]).map((path) => `  <url><loc>${new URL(sitePath(path), site).href}</loc></url>`).join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
