import { defineMiddleware } from "astro:middleware";
import { parse, serialize, type DefaultTreeAdapterTypes } from "parse5";
import { english } from "./i18n/english";
import { isEnglish, localPageLink } from "./utils/locales";

const localizedAttributes = new Set([
  "alt", "aria-label", "title", "label", "data-title", "data-description",
  "data-menu-open-label", "data-menu-close-label",
]);

function localize(node: DefaultTreeAdapterTypes.Node) {
  if (node.nodeName === "#text" && "value" in node) {
    const value = node.value;
    const translated = english(value);
    if (translated !== value) node.value = value.replace(value.trim(), translated);
    return;
  }
  if ("attrs" in node) {
    if (node.tagName === "script" || node.tagName === "style") return;
    const alternate = node.attrs.some(({name}) => name === "data-language-switch");
    if (alternate) return;
    for (const attr of node.attrs) {
      if (attr.name === "data-roles") attr.value = attr.value.split("|").map(english).join("|");
      if (attr.name === "data-score-format" || (node.tagName === "option" && attr.name === "value")) {
        attr.value = english(attr.value);
      }
      if (localizedAttributes.has(attr.name)) attr.value = english(attr.value);
      if (node.tagName === "a" && attr.name === "href") attr.value = localPageLink(attr.value);
      if (node.tagName === "meta" && attr.name === "content") {
        attr.value = attr.value.startsWith("0;url=")
          ? `0;url=${localPageLink(attr.value.slice(6))}`
          : english(attr.value);
      }
      if (node.tagName === "link" && attr.name === "href" && node.attrs.some(({name,value}) => name === "rel" && value === "canonical")) {
        const url = new URL(attr.value);
        url.pathname = localPageLink(url.pathname);
        attr.value = url.href;
      }
    }
    if (node.tagName === "html") {
      const lang = node.attrs.find(({name}) => name === "lang");
      if (lang) lang.value = "en";
    }
  }
  if ("childNodes" in node) node.childNodes.forEach(localize);
}

export const onRequest = defineMiddleware(async ({ url }, next) => {
  const response = await next();
  if (!isEnglish(url.pathname) || !response.headers.get("content-type")?.includes("text/html")) return response;
  const document = parse(await response.text());
  localize(document);
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.set("content-language", "en");
  return new Response(serialize(document), { status: response.status, statusText: response.statusText, headers });
});
