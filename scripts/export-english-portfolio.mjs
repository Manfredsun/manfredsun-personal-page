import { readFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import config from "../astro.config.mjs";

const site = new URL(`${config.base}/`, config.site);
const output = "output/pdf";
const musicRoute = "en/music-portfolio/";
const musicUrl = new URL(musicRoute, site).href;
const projects = [
  {
    slug: "galangal-lemongrass-poppies",
    image: "media/galangal-lemongrass-poppies/stills/01.jpg",
    excerptFiles: ["track-09.mp3", "track-03.mp3"],
    linkLabels: ["Festival program"],
  },
  {
    slug: "peninsula-system",
    image: "images/works/peninsula-live-3.png",
    excerptFiles: ["fight.mp3", "wedding.mp3"],
    linkLabels: ["SoundCloud", "Zeczec Crowdfunding Campaign"],
  },
];

async function readPage(page, route, extract, options) {
  const html = await readFile(resolve("dist", route, "index.html"), "utf8");
  return page.evaluate(extract, { html, options });
}

function extractMusic({ html }) {
  const { content: root } = Object.assign(document.createElement("template"), { innerHTML: html });
  const selectionLink = root.querySelector(".music-selection-link");
  const works = Array.from(root.querySelectorAll("[data-music-card]"), (card) => ({
    title: card.querySelector("h2").textContent.trim(),
    artist: card.querySelector(".music-card__artist")?.textContent.trim(),
    role: [...(card.querySelector(".music-card__role")?.childNodes ?? [])]
      .filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent.trim()).join(""),
    tags: Array.from(card.querySelectorAll(".music-card__tags li"), (tag) => tag.textContent.trim()),
    credits: Array.from(card.querySelectorAll(".music-card__credits div"), (credit) => ({
      role: credit.querySelector("dt").textContent.trim(),
      name: credit.querySelector("dd").textContent.trim(),
    })),
    links: Array.from(card.querySelectorAll(".music-card__link"), (link) => ({
      label: [...link.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent.replace("↗", "").trim()).join(""),
      href: link.getAttribute("href"),
    })),
  }));
  return { works, selection: { label: "Jacky Fcy: Selected Arrangements", href: selectionLink.getAttribute("href") } };
}

function extractTheatre({ html, options: project }) {
  const { content: root } = Object.assign(document.createElement("template"), { innerHTML: html });
  const links = Array.from(root.querySelectorAll(".case-study__links a"), (link) => ({
    label: link.textContent.replace("↗", "").trim(),
    href: link.getAttribute("href"),
  }));
  return {
    title: root.querySelector("h1").textContent.trim(),
    synopsis: root.querySelector(".case-study__intro p").textContent.trim(),
    design: root.querySelector("#music-design p").textContent.trim(),
    festival: root.querySelector('section[aria-label="Performances and Releases"] strong').textContent.trim(),
    images: [project.image, ...Array.from(root.querySelectorAll(".project-gallery img"), (img) => img.getAttribute("src"))
      .filter((src) => /peninsula-live-[12]\.png$/.test(src))],
    excerpts: project.excerptFiles.map((file) => {
      const audio = root.querySelector(`audio[src$="/${file}"]`);
      return { label: audio.getAttribute("aria-label"), href: audio.getAttribute("src") };
    }),
    links: project.linkLabels.map((label) => {
      const link = links.find((item) => item.label.toLowerCase() === label.toLowerCase());
      if (!link) throw new Error(`No “${label}” link found on ${project.slug}`);
      return link;
    }),
  };
}

function escape(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

function link({ label, href }) {
  return `<a href="${escape(new URL(href, site).href)}">${escape(label)}</a>`;
}

async function picture(src, alt) {
  const url = new URL(src, site);
  let image = url.href;
  if (url.origin === site.origin && url.pathname.startsWith(site.pathname)) {
    const path = decodeURIComponent(url.pathname.slice(site.pathname.length));
    const bytes = await readFile(resolve("dist", path));
    const type = path.endsWith(".png") ? "png" : "jpeg";
    image = `data:image/${type};base64,${bytes.toString("base64")}`;
  }
  return `<img src="${escape(image)}" alt="${escape(alt)}">`;
}

function musicRow(work, index) {
  const media = work.links.find(({ label }) => label.startsWith("YouTube"));
  const number = String(index + 1).padStart(2, "0");
  return `<article class="track">
    <a class="thumb" href="${escape(new URL(media.href, site).href)}"> ${number} <span>${media.label === "YouTube Music" ? "Album" : "Video"} ↗</span></a>
    <div>
      <h2>${escape(work.title)}</h2>
      ${work.artist ? `<p class="secondary">${escape(work.artist)}</p>` : ""}
      ${work.role ? `<p><strong>My role</strong> ${escape([work.role, ...work.tags].join(" · "))}</p>` : ""}
      ${work.credits.length ? `<p class="credits">${work.credits.map(({ role, name }) =>
        `<span><strong>${escape(role)}</strong> ${escape(name)}</span>`).join("")}</p>` : ""}
      <div class="links">${work.links.map(link).join("")}</div>
    </div>
  </article>`;
}

async function theatrePage(project) {
  const images = await Promise.all(project.images.map((src) => picture(src, project.title)));
  return `<header><p class="eyebrow">Manfred Sun / Theatre</p>
    <h1>${escape(project.title)}</h1><p class="secondary">${escape(project.festival)}</p>
  </header>
  <div class="case ${images.length > 1 ? "case--gallery" : ""}">
    <div class="case-images">${images.join("")}</div>
    <div class="case-copy">
      <p>${escape(project.synopsis)}</p>
      <h2>Music Design</h2><p>${escape(project.design)}</p>
      <h2>Selected Audio</h2><div class="links">${project.excerpts.map(link).join("")}</div>
      <div class="links project-links">${project.links.map(link).join("")}
        ${link({ label: "Full project & audio", href: project.href })}
      </div>
    </div>
  </div>`;
}

const css = `
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #211f1e; font: 10pt/1.42 Arial, sans-serif; }
  .sheet { position: relative; width: 210mm; height: 296mm; padding: 12mm 15mm 14mm; break-after: page; }
  .sheet:last-child { break-after: auto; }
  header { border-bottom: 1px solid #39332f; padding-bottom: 3mm; margin-bottom: 3mm; }
  h1, h2 { font-family: Georgia, serif; font-weight: normal; }
  h1 { font-size: 30pt; margin: 0; line-height: 1.1; }
  h2 { font-size: 15pt; margin: 0; line-height: 1.18; }
  p { margin: 1mm 0; }
  a { color: #862e21; font-weight: bold; text-underline-offset: 2px; }
  .eyebrow { font-size: 9pt; font-weight: bold; color: #862e21; text-transform: uppercase; letter-spacing: .12em; margin-bottom: 2mm; }
  .secondary { color: #56514e; }
  .track { min-height: 37mm; padding: 3.5mm 0; border-bottom: 1px solid #e1ddd7; display: grid; grid-template-columns: 47mm minmax(0, 1fr); gap: 5mm; align-items: start; }
  .thumb { display: flex; align-items: center; justify-content: space-between; background: #f6f1eb; padding: 4mm; font: 22pt Georgia, serif; text-decoration: none; }
  .thumb span { font: bold 9pt Arial, sans-serif; }
  .credits { color: #56514e; font-size: 8.5pt; }
  .credits span { display: inline-block; margin-right: 3mm; }
  .links { display: flex; flex-wrap: wrap; column-gap: 4mm; row-gap: 1mm; margin-top: 1.5mm; }
  .case { display: grid; grid-template-columns: 68mm minmax(0, 1fr); gap: 8mm; padding-top: 5mm; }
  .case-images { display: grid; gap: 3mm; align-content: start; }
  .case-images img { display: block; width: 100%; height: auto; border-radius: 1mm; }
  .case--gallery { display: block; }
  .case--gallery .case-images { grid-template-columns: repeat(3, minmax(0, 1fr)); margin-bottom: 8mm; }
  .case--gallery img { aspect-ratio: 4 / 3; object-fit: cover; }
  .case-copy { font-size: 11pt; line-height: 1.55; }
  .case-copy h2 { margin: 5mm 0 1mm; }
  .project-links { border-top: 1px solid #e1ddd7; padding-top: 3mm; margin-top: 6mm; }
  footer { position: absolute; bottom: 8mm; left: 15mm; right: 15mm; border-top: 1px solid #e1ddd7; padding-top: 2mm; display: flex; justify-content: space-between; font-size: 8pt; color: #56514e; }
  footer .links { margin-top: 0; }
`;

async function exportPdf(page, title, bodies, filename, selection) {
  const sheets = bodies.map((body, index) => `<section class="sheet">${body}
    <footer>
      <div class="links"><a href="${escape(musicUrl)}">Music portfolio online</a>${index === 0 ? link(selection) : ""}</div>
      <span>${index + 1} / ${bodies.length}</span>
    </footer>
  </section>`).join("");
  const html = `<!doctype html><html lang="en"><meta charset="utf-8">
    <title>${escape(title)} | Manfred Sun</title><style>${css}</style><body>${sheets}</body></html>`;
  if (/\p{Script=Han}/u.test(sheets)) throw new Error("Found untranslated text in the English PDF");
  await page.setContent(html, { waitUntil: "load" });
  const broken = await page.locator("img").evaluateAll((images) => images
    .filter((image) => !image.naturalWidth).map((image) => image.alt));
  if (broken.length) throw new Error(`Could not load portfolio artwork: ${broken.join(", ")}`);
  const overflow = await page.locator(".sheet").evaluateAll((sheets) => sheets.some((sheet) =>
    sheet.lastElementChild.previousElementSibling.getBoundingClientRect().bottom > sheet.querySelector("footer").getBoundingClientRect().top));
  if (overflow) throw new Error("Portfolio content overlaps a page footer");
  await page.pdf({ path: resolve(output, filename), preferCSSPageSize: true, printBackground: true, tagged: true });
  console.log(`${output}/${filename}`);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const { works, selection } = await readPage(page, musicRoute, extractMusic);
  if (!works.length) throw new Error("No music portfolio entries found in the site build");
  const musicPages = [];
  for (let index = 0; index < works.length; index += 6) {
    const rows = works.slice(index, index + 6).map((work, offset) => musicRow(work, index + offset));
    const title = index === 0 ? "Music &amp; Theatre Portfolio" : "Selected Music";
    const eyebrow = index === 0 ? "Manfred Sun" : "Manfred Sun / Portfolio";
    musicPages.push(`<header><p class="eyebrow">${eyebrow}</p><h1>${title}</h1></header><div>${rows.join("")}</div>`);
  }
  const theatrePages = await Promise.all(projects.map(async (project) => {
    const route = `en/works/${project.slug}/`;
    const work = await readPage(page, route, extractTheatre, project);
    return theatrePage({ ...work, href: new URL(route, site).href });
  }));
  await mkdir(output, { recursive: true });
  await exportPdf(page, "Music and Theatre Portfolio", [...musicPages, ...theatrePages], "Manfred-Sun-Music-and-Theatre-Portfolio-EN.pdf", selection);
} finally {
  await browser.close();
}
