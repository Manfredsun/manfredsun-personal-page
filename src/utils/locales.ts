const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export const publicPages = [
  "/", "/about/", "/ai-images/", "/ai-videos/", "/contact/", "/credits/",
  "/live-performance/", "/music-portfolio/", "/product/", "/services/", "/sheet-music/",
] as const;

export function pagePath(pathname: string) {
  const relative = pathname.startsWith(`${base}/`) ? pathname.slice(base.length) : pathname;
  return relative.replace(/^\/en(?=\/|$)/, "") || "/";
}

export function isEnglish(pathname: string) {
  return /^\/en(?:\/|$)/.test(pathname.slice(base.length));
}

export function englishPath(path: string) {
  return path === "/404.html" ? "/en/404/" : `/en${path}`;
}

export function localPageLink(href: string) {
  if (!href.startsWith(`${base}/`)) return href;
  const suffix = href.slice(base.length);
  const route = suffix.split(/[?#]/, 1)[0];
  if (route === "/404.html") return `${base}${englishPath(route)}${suffix.slice(route.length)}`;
  if (publicPages.some((page) => page === route) || /^\/works\/(?:[\w-]+\/)?$/.test(route)) {
    return `${base}${englishPath(suffix)}`;
  }
  return href;
}
