import { getCollection } from "astro:content";

export const arrangementServiceId = "services/arrangement";

export const transcriptionPricing = [
  { label: "和弦譜 Chord Chart", price: "NT$600 起" },
  { label: "主旋律和弦譜 Lead Sheet", price: "NT$1,200 起" },
  { label: "單一樂器逐音採譜", price: "NT$1,800 起" },
  { label: "全樂團逐音採譜", price: "NT$4,800 起" },
] as const;

export const transcriptionPricingNote = "實際費用視曲長與複雜度微調。";

export const serviceDetails: Record<string, {
  priceLabel?: string;
  pricingTiers?: ReadonlyArray<{ label: string; price: string }>;
  pricingNote?: string;
  deliverables: string;
  examples?: { label: string; path: string; description?: string }[];
}> = {
  "services/composition": {
    deliverables: "歌詞、旋律或配合影像與舞台的原創音樂",
    examples: [{ label: "《日落時》作曲案例", path: "/works/sunset-yuki-law/" }],
  },
  [arrangementServiceId]: {
    deliverables: "編曲音檔",
    examples: [{ label: "范卓賢 Jacky Fcy 編曲作品選集", path: "/works/jacky-fcy-selected-works/" }],
  },
  "services/music-production": {
    deliverables: "整合創作、錄音與後製的音樂成品",
    examples: [{ label: "《我們就是沒有用的年輕人》", path: "/works/useless-youth/" }],
  },
  "services/theatre-music": {
    deliverables: "配合劇本、場景與演出需求的音樂",
    examples: [
      { label: "《南薑．香茅．罌粟花》音樂設計", path: "/works/galangal-lemongrass-poppies/" },
      { label: "《半島體制》音樂設計", path: "/works/peninsula-system/" },
    ],
  },
  "services/live-sound": {
    deliverables: "演出現場音控與混音，器材配置及分工於洽詢時確認。",
    examples: [
      {
        label: "《達克比出任務》",
        path: "/works/duckbill-mission/",
        description: "在這場演出中負責演出音控、音響器材統籌、現場執行及現場混音。",
      },
      {
        label: "林道明《動與靜的對話》",
        path: "/works/lin-dao-ming-graduation-2026/",
      },
      {
        label: "榮耀基金會讀劇匯《On Air》",
        path: "/works/on-air-2026/",
      },
    ],
  },
  "services/theatre-video": {
    deliverables: "依製作需求提供演出現場影像執行，工作範圍與現場分工於洽詢時確認。",
    examples: [
      { label: "合唱音樂劇《第一市場》", path: "/credits/#credit-first-public-retail-market" },
      { label: "蘭陽戲劇團《新周公法鬥桃花女》", path: "/credits/#credit-new-zhou-gong-fights-peach-blossom-girl" },
    ],
  },
  "services/sound-design": {
    deliverables: "完成清理、音量平衡或混音的音檔",
  },
  "services/score-preparation": {
    priceLabel: "NT$600 起（客製採譜）",
    pricingTiers: transcriptionPricing,
    pricingNote: transcriptionPricingNote,
    deliverables: "總譜、分譜、和弦譜或主旋律譜",
    examples: [{ label: "查看樂譜作品", path: "/sheet-music/" }],
  },
};

export async function getServices() {
  return (await getCollection("pageCopy"))
    .filter((entry) => entry.id.startsWith("services/") && entry.data.english && entry.data.title)
    .sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99));
}
