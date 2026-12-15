export const CATEGORIES = [
  "ceramics",
  "textile",
  "doppi",
  "knife",
  "wood",
  "jewelry",
  "miniature",
  "metal",
  "small",
  "other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, { en: string; ru: string; uz: string }> = {
  ceramics: { en: "Ceramics", ru: "Керамика", uz: "Keramika" },
  textile: { en: "Textile (suzani, ikat)", ru: "Текстиль (сюзане, икат)", uz: "Tekstil (so'zana, atlas)" },
  doppi: { en: "Skullcap (doppi)", ru: "Тюбетейка (доппи)", uz: "Do'ppi" },
  knife: { en: "Knife", ru: "Нож", uz: "Pichoq" },
  wood: { en: "Wood carving", ru: "Резьба по дереву", uz: "Yog'och o'ymakorligi" },
  jewelry: { en: "Jewelry", ru: "Украшения", uz: "Zargarlik" },
  miniature: { en: "Miniature / painting", ru: "Миниатюра / живопись", uz: "Miniatyura / rasm" },
  metal: { en: "Metalwork (copper, brass)", ru: "Чеканка (медь, латунь)", uz: "Misgarlik" },
  small: { en: "Small souvenir (magnet etc.)", ru: "Мелкий сувенир (магнит и т.п.)", uz: "Kichik suvenir (magnit va h.k.)" },
  other: { en: "Other", ru: "Другое", uz: "Boshqa" },
};

export const PRICE_TYPES = ["asking", "negotiated", "sold", "online"] as const;
export type PriceType = (typeof PRICE_TYPES)[number];

export const CITIES = ["Samarkand", "Bukhara", "Tashkent", "Khiva", "Kokand", "Rishtan", "Other"];

export const CURRENCIES = ["UZS", "USD", "EUR", "RUB"] as const;
export type Currency = (typeof CURRENCIES)[number];
