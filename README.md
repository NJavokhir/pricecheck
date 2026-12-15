# PriceCheck

Turist suvenirni rasmga oladi → AI uni datasetdagi o'xshash mahsulotlar bilan solishtiradi → adolatli narx oralig'i, savdolashish maslahati va o'xshash mahsulotlar chiqadi.

**Production:** https://pricecheckuz.vercel.app

| Sahifa | Kim uchun |
|---|---|
| `/` | Turist: rasm → narx (EN / RU / UZ, default EN; valyuta USD/UZS/EUR/RUB) |
| `/contribute` | Jamoa: rasm + narx kiritish, AI maydonlarni avtomatik to'ldiradi |
| `/admin` | Statistika, mahsulotlarni rad etish/o'chirish, foydalanuvchi qo'shish |

## Stack
Next.js 16 · Neon Postgres + pgvector · Vercel Blob · OpenAI (vision + `text-embedding-3-small`) · CBU valyuta kurslari

## Arxitektura

```mermaid
flowchart LR
  T[Turist<br/>telefon brauzeri] -->|rasm + sotuvchi narxi| S[/api/scan/]
  S --> A{Kirish huquqi<br/>10 bepul / pass}
  A --> H{Shu rasm<br/>3 kun ichida?}
  H -->|ha| R[Keshdagi natija]
  H -->|yo'q| V[Vision model:<br/>rasm → strukturali tavsif]
  V --> E[Embedding]
  E --> P[(Neon Postgres<br/>pgvector HNSW)]
  P -->|top-12 o'xshash| RR[Vision rerank<br/>rasm ↔ rasm]
  RR --> PR[Narx modeli<br/>lib/pricing.ts]
  PR --> R
  C[Jamoa: /contribute] -->|rasm, narx| B[(Vercel Blob)]
  C --> P
  T -->|pass sotib olish| ST[Stripe Checkout]
  ST --> P
```

| Qatlam | Nima | Nega |
|---|---|---|
| Frontend | Next.js 16 App Router, React 19, Tailwind 4 | Bitta kod bazasi: sayt + API, mobil birinchi |
| Ma'lumotlar | Neon Postgres + pgvector (HNSW indeks) | O'xshash mahsulot qidiruvi ham, narxlar ham bitta bazada |
| Rasmlar | Vercel Blob | Mahsulot va scan rasmlari |
| AI | OpenAI vision + `text-embedding-3-small` | Tavsif → vektor qidiruv → rasm bo'yicha qayta saralash |
| To'lov | Stripe hosted Checkout | Karta ma'lumoti bizning serverga tushmaydi |
| Hosting | Vercel (serverless) | Trafikka qarab avtomatik kengayadi |

**Ma'lumotlar modeli** (`db/schema.sql`): `items` (mahsulot + embedding) → `item_images`, `price_observations` (bir mahsulotga ko'p narx: sana, bozor, narx turi). `scans` har bir tekshiruvni saqlaydi, `passes` to'lovlarni, `events` foydalanish statistikasini.

**Narx modeli** narxni bitta raqam emas, P25–P75 oralig'i sifatida beradi. Har bir kuzatuv vazni = o'xshashlik² × narx turi (sotilgan > so'ralgan > onlayn) × yangilik (90 kundan eski narx kamroq hisoblanadi), o'lcham farqiga tuzatish bilan. Mos mahsulot topilmasa, AI taxmini `low` ishonchlilik bilan ko'rsatiladi va bu foydalanuvchiga ochiq aytiladi.

**Himoya va xarajat nazorati:** bir xil rasm 3 kun ichida qayta tahlil qilinmaydi (kesh), IP bo'yicha kunlik limit (`SCAN_DAILY_LIMIT`), bepul tekshiruvlar soni qurilma bo'yicha hisoblanadi, admin va kontributor sahifalari JWT sessiya bilan yopiq.

## Masshtablash

- **Yangi shahar yoki mamlakat** (12 oylik reja: Markaziy Osiyo va Kavkaz davlatlari): kod o'zgarmaydi. Datasetga `city`/`market` bilan yangi narxlar qo'shiladi (`npm run import`), qidiruv shu ma'lumotdan ishlaydi.
- **Yangi toifalar:** `lib/categories.ts` va tarjimalarga bir necha qator. Embedding qidiruvi toifadan qat'i nazar ishlaydi.
- **Dataset o'sishi:** HNSW indeks yuz minglab mahsulotda ham millisekundlarda javob beradi. Narxlar alohida jadvalda, shuning uchun bitta mahsulotga cheksiz kuzatuv qo'shiladi.
- **Trafik:** API serverless, holat bazada. Takroriy rasmlar keshdan beriladi, shuning uchun AI xarajati foydalanuvchilar soniga to'g'ridan-to'g'ri proporsional emas.
- **Keyingi bosqich:** turoperator, mehmonxona va gidlar orqali pass sotish (`/sell` sahifasi allaqachon naqd/karta sotuvini qo'llab-quvvatlaydi), halol sotuvchilar uchun "adolatli narx" belgisi, to'plangan narx ma'lumotlari asosida bozor tahlili.

## Testlar

```bash
npm test          # narx modeli va valyuta: lib/pricing.test.ts
npm run typecheck
npm run lint
```

## Pipeline (`lib/scan.ts`)
1. `describeImages` — vision model rasmdan strukturali JSON chiqaradi (kategoriya, material, uslub, o'lcham, qidiruv matni, zaxira narx taxmini)
2. `embed` → pgvector'da top-12 o'xshash mahsulot
3. `rerank` — vision model turist rasmini top-8 nomzod rasmlari bilan solishtiradi (0..1 ball)
4. `estimatePrice` (`lib/pricing.ts`) — vaznli P25/P50/P75. Vazn: `ball² × narx turi × yangilik`, o'lchamga tuzatish bilan. Mos mahsulot topilmasa, AI taxmini `low` ishonchlilik bilan chiqadi.

## Env
| Nomi | Izoh |
|---|---|
| `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN` | Vercel Marketplace avtomatik qo'shgan |
| `AUTH_SECRET` | Sessiya imzosi |
| `OPENAI_API_KEY` | **Kerak** |
| `OPENAI_MODEL` | ixtiyoriy, default `gpt-5.4-mini` |
| `OPENAI_REASONING_EFFORT` | ixtiyoriy, default `low`; reasoning'siz model uchun `off` |
| `SCAN_DAILY_LIMIT` | bitta IP uchun kunlik scan limiti, default 40 |

## Buyruqlar
```bash
npm run dev
npm run db:migrate                                   # db/schema.sql
npm run user:create -- email@x.uz parol contributor "Ism"
npm run import -- ./dataset --dry-run                # avval tekshirish
npm run import -- ./dataset                          # import (qayta ishga tushirsa ham dublikat yaratmaydi)
```
Windows'da Neon'ga ulanishda `ETIMEDOUT` chiqsa: `$env:NODE_OPTIONS="--dns-result-order=ipv4first"`.

## Dataset formati
`dataset/items.csv` + `dataset/images/*.jpg`. Namuna: [`dataset-template/items.csv`](dataset-template/items.csv).

Ustunlar: `item_id, images (";" bilan), title, category, material, size_cm, price, currency, price_type, city, seller_name, market, date, notes`

- `category`: ceramics, textile, doppi, knife, wood, jewelry, miniature, metal, small, other
- `price_type`: asking (sotuvchi aytgan), negotiated (kelishilgan), sold (sotilgan), online
- Bir xil `item_id` bilan bir nechta qator yozilsa, bitta mahsulotga bir nechta narx qo'shiladi
