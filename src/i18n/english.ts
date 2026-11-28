import catalog from "./en.json";

const entries = new Map(Object.entries(catalog));

export function english(value: string): string {
  const text = value.trim().replace(/\s+/g, " ");
  const translated = entries.get(text);
  if (translated !== undefined) return translated;

  const titleSuffix = "｜申承羲 Manfred Sun";
  if (text.endsWith(titleSuffix)) return `${english(text.slice(0, -titleSuffix.length))} | Manfred Sun`;
  if (text.startsWith("播放 ") && text.endsWith(" 影片")) return `Play ${english(text.slice(3, -3))}`;
  if (text.startsWith("在 Music5 查看樂譜：")) return `View ${english(text.slice("在 Music5 查看樂譜：".length, -"（新分頁）".length))} on Music5 (opens in a new tab)`;
  if (text.startsWith("電子郵件 · ")) return text.replace("電子郵件", "Email");
  if (text.startsWith("放大圖片：")) return `Enlarge image: ${english(text.slice("放大圖片：".length))}`;
  if (text.startsWith("：")) return `: ${english(text.slice(1))}`;
  if (text.endsWith(" 作品標籤")) return `Tags for ${english(text.slice(0, -" 作品標籤".length))}`;
  if (text.endsWith(" 製作名單")) return `Credits for ${english(text.slice(0, -" 製作名單".length))}`;
  if (text.includes(" · ")) return text.split(" · ").map(english).join(" · ");
  const price = text.match(/^(NT\$[\d,.]+)／(首|軌|個)$/);
  if (price) {
    const units: Record<string, string> = { 首: "song", 軌: "track", 個: "item" };
    return `${price[1]} / ${units[price[2]]}`;
  }
  const count = text.match(/^(?:共 )?(\d+) (段影片|件作品|份樂譜)$/);
  if (count) return `${count[1]} ${({段影片:"videos",件作品:"works",份樂譜:"scores"} as const)[count[2] as "段影片" | "件作品" | "份樂譜"]}`;
  const date = text.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日$/);
  if (date) return new Intl.DateTimeFormat("en", {dateStyle:"long", timeZone:"UTC"}).format(new Date(Date.UTC(+date[1], +date[2] - 1, +date[3])));
  return text === "。" ? "." : value;
}
