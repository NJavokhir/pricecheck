# PriceCheck: MVP rejasi (faqat suvenirlar)

> Turist suvenirni rasmga oladi. AI uni datasetdagi o'xshash mahsulotlar bilan solishtiradi va adolatli narx oralig'ini chiqaradi.
> Shu bilan birga jamoa a'zolari login qilib, rasm va narx yuklab datasetni to'ldirib boradi.

---

## 1. Asosiy g'oya

Ikki ilova, bitta baza:

| Qism | Kim uchun | Vazifasi |
|---|---|---|
| **Scan** (`/`) | Turist, login shart emas | Rasm → mahsulot aniqlash → narx oralig'i, ishonchlilik darajasi, o'xshash mahsulotlar |
| **Contribute** (`/contribute`) | Jamoa, login bilan | Rasm + narx + ma'lumot kiritish. AI maydonlarni o'zi to'ldiradi, odam faqat tekshiradi |
| **Admin** (`/admin`) | Biz | Yozuvlarni tasdiqlash/o'chirish, foydalanuvchi qo'shish, statistika |

**Eng muhim qaror:** avval Contribute qismini production'ga chiqaramiz. Asosiy cheklov data, shuning uchun jamoa birinchi kundan bozorda telefon orqali yig'ishni boshlashi kerak. Scan qismi shu vaqtda parallel quriladi.

---

## 2. Texnologiyalar

| Qatlam | Tanlov | Sabab |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | Vercel bilan nativ ishlaydi, frontend va API bitta repo'da |
| UI | Tailwind + shadcn/ui, mobile-first, PWA | Turist telefondan foydalanadi |
| Baza | Neon Postgres + **pgvector** (Vercel Marketplace) | Oddiy SQL va vektor qidiruv bitta joyda |
| ORM | Drizzle | Yengil, pgvector'ni qo'llaydi |
| Rasmlar | Vercel Blob | To'g'ridan-to'g'ri client upload (4.5 MB limitni chetlab o'tadi) |
| Auth | Better Auth (email + parol) | Ochiq ro'yxatdan o'tish yo'q, foydalanuvchilarni admin qo'shadi |
| AI | OpenAI (vision model + `text-embedding-3-small`) | Model nomi env orqali sozlanadi |
| Valyuta | CBU API (cbu.uz), kuniga bir marta keshlanadi | UZS → USD/EUR/RUB |

---

## 3. AI pipeline: rasmdan narxgacha

OpenAI'da rasm uchun embedding yo'q. Shuning uchun quyidagi sxema: **rasm → strukturali tavsif → matn embedding → vektor qidiruv → vizual rerank**.

```
Turist rasmi
  │  (1) Client'da 1024px gacha kichraytirish, JPEG ~300 KB
  ▼
(2) VISION: describe()  — strukturali JSON (zod schema)
    { category, subcategory, material, technique, colors, pattern,
      size_estimate_cm, origin_style (Rishton, G'ijduvon...), quality_tier,
      search_text, is_souvenir }
  │
  ▼
(3) EMBED: search_text → vector(1536)
  │
  ▼
(4) SEARCH: pgvector top-20, category bo'yicha filtr, faqat tasdiqlangan yozuvlar
  │
  ▼
(5) RERANK (VISION): turist rasmi + top-8 nomzod rasmi → model har biriga
    0–1 o'xshashlik bali beradi va "same product / similar / different" deb belgilaydi
  │
  ▼
(6) PRICE: o'xshash yozuvlar narxlaridan hisoblanadi (matematika, LLM emas)
  │
  ▼
Natija: fair range, median, confidence, o'xshash mahsulotlar (rasm + narx + do'kon)
```

### Narx hisoblash (6-qadam)
- Har bir narx UZS'ga keltiriladi.
- Vazn = `rerank_score × freshness × price_type_weight`
  - `freshness`: 0–3 oy = 1.0, 3–6 oy = 0.8, 6–12 oy = 0.5
  - `price_type_weight`: sotilgan/kelishilgan narx = 1.0, sotuvchi aytgan narx = 0.6
- O'lcham farq qilsa (masalan 23 sm va 35 sm likop), narx o'lchamga proporsional tuzatiladi.
- **Fair range** = vaznli P25–P75, **taxminiy narx** = vaznli median.
- **Confidence:**
  - `high`: ≥3 ta mos yozuv (score ≥ 0.75), eng yangisi 6 oydan yangi
  - `medium`: 1–2 ta mos yozuv
  - `low`: mos yozuv yo'q. Bu holda faqat LLM taxmini chiqadi va aniq ogohlantirish beriladi.

Bitta aniq raqam emas, har doim **oraliq + ishonchlilik + data qanchalik yangi** ko'rsatiladi.

### Sotuvchi narxi bilan solishtirish
Turist "Sotuvchi necha dedi?" maydoniga narx kiritadi → `fair / slightly high / overpriced` belgisi chiqadi, qancha taklif qilish kerakligi (≈P25) va yuqori chegara (P75) ko'rsatiladi.

### Xarajat va himoya
- Bitta scan: 2 ta vision chaqiruv + 1 ta embedding, taxminan $0.005–0.02.
- IP bo'yicha rate limit (masalan, kuniga 20 ta scan) va scan natijalarini keshlash (rasm hash bo'yicha), token isrof bo'lmasligi uchun.

---

## 4. Ma'lumotlar bazasi sxemasi

```sql
users            -- Better Auth jadvallari + role ('admin' | 'contributor')

sellers
  id, name, city, market, location_text, lat, lng, phone, verified, notes, created_at

items            -- bitta jismoniy mahsulot turi/namunasi
  id, title, category, subcategory, material, technique, origin_style,
  size_cm, colors text[], attributes jsonb,
  search_text, embedding vector(1536),
  status ('pending' | 'approved' | 'rejected'),
  created_by, created_at

item_images
  id, item_id, blob_url, width, height, is_primary

price_observations   -- bir mahsulot turli joyda/vaqtda turli narxda
  id, item_id, seller_id, price, currency, price_uzs,
  price_type ('asking' | 'sold' | 'negotiated' | 'online'),
  observed_at, city, source ('field' | 'import' | 'tourist'), created_by

scans            -- turist so'rovlari (analitika + keyin datasetga qo'shish uchun)
  id, image_url, image_hash, ai_description jsonb, matched_item_ids,
  result jsonb, seller_price, user_feedback, ip_hash, created_at
```

`items` va `price_observations` alohida, chunki bir xil likop Registon atrofida 150 000, Siyob bozorida 80 000 bo'lishi mumkin. Ikkalasi ham kerakli ma'lumot.

---

## 5. Dataset formati (yig'ishni hozirdanoq shunga moslang)

Papka tuzilishi:
```
dataset/
  items.csv
  images/
    0001_a.jpg
    0001_b.jpg
    0002_a.jpg
```

`items.csv` ustunlari:

| ustun | majburiy | misol |
|---|---|---|
| item_id | ha | 0001 |
| images | ha | 0001_a.jpg;0001_b.jpg |
| title | ha | Rishton keramika likop, anor naqshli |
| category | ha | ceramics |
| material | yo'q | clay |
| size_cm | tavsiya | 23 |
| price | ha | 120000 |
| currency | ha | UZS |
| price_type | ha | asking / sold / negotiated |
| city | ha | Samarkand |
| seller_name | yo'q | Registon, 3-do'kon |
| market | yo'q | Siyob bozori |
| date | ha | 2026-12-10 |
| notes | yo'q | qo'lda yasalgan, imzosi bor |

**Boshlang'ich kategoriyalar:** `ceramics` (likop, kosa, choynak), `textile` (suzani, ikat/atlas/adras), `doppi`, `knife` (Chust pichog'i), `wood` (lauh, quti), `jewelry`, `miniature` (miniatyura, rasm), `small` (magnit, brelok, kichik suvenirlar).

**Rasm olish qoidalari:**
- Bitta rasmda bitta mahsulot.
- Har mahsulotga 2–3 rasm: old tomon, yon tomon, yaqindan naqsh.
- Iloji bo'lsa o'lchamni yozing, chunki narxga eng ko'p ta'sir qiladigan narsa shu.
- Sotuvchi aytgan narx va kelishilgan narxni alohida yozing. Bu juda qimmatli ma'lumot.

Importni `scripts/import-dataset.ts` qiladi: rasmlarni Blob'ga yuklaydi, har bir mahsulot uchun AI tavsif va embedding yaratadi, `approved` statusida saqlaydi. Skript qayta ishga tushirilsa, dublikat yaratmaydi.

---

## 6. Loyiha tuzilishi

```
app/
  page.tsx                     # Scan: kamera / rasm yuklash
  result/[scanId]/page.tsx     # Natija sahifasi
  contribute/page.tsx          # Ma'lumot kiritish (login kerak)
  contribute/mine/page.tsx     # Mening yozuvlarim
  admin/page.tsx               # Moderatsiya + statistika
  login/page.tsx
  api/
    scan/route.ts              # Pipeline
    items/route.ts             # Contribute CRUD
    items/autofill/route.ts    # Rasmdan maydonlarni to'ldirish
    upload/route.ts            # Blob client-upload token
    auth/[...all]/route.ts
lib/
  ai/describe.ts  ai/embed.ts  ai/rerank.ts
  pricing.ts                   # Narx hisoblash (sof funksiya, test qilinadi)
  currency.ts                  # CBU kurslari
  db/schema.ts  db/index.ts
scripts/
  import-dataset.ts
  eval.ts                      # Aniqlikni o'lchash
```

---

## 7. Bosqichlar

### Bosqich 0: Sozlash (½ kun)
- [ ] Next.js loyihasi, git, Vercel'ga ulash
- [ ] Neon Postgres (pgvector yoqilgan) va Vercel Blob'ni Marketplace orqali ulash
- [ ] `OPENAI_API_KEY` ni `vercel env add` orqali qo'shish, `vercel env pull` bilan lokalga olish
- [ ] Drizzle sxema va migratsiya

### Bosqich 1: Contribute ilovasi, birinchi production deploy (1–1½ kun)
- [ ] Login (email + parol), admin foydalanuvchi qo'shadi
- [ ] Mobil forma: kamera → rasm Blob'ga → **AI autofill** (kategoriya, material, sarlavha) → odam narx, valyuta, narx turi, sotuvchi, shahar, o'lchamni kiritadi → saqlash
- [ ] Sotuvchini tanlash yoki yangisini qo'shish
- [ ] "Mening yozuvlarim" ro'yxati
- [ ] Admin: pending yozuvlarni tasdiqlash
- [ ] **Deploy.** Shu paytdan jamoa bozorda data yig'ishni boshlaydi.

### Bosqich 2: Dataset import (½ kun, dataset kelganda)
- [ ] `import-dataset.ts` + validatsiya hisoboti (qaysi qatorda xato bor)
- [ ] Barcha mahsulotlar uchun tavsif va embedding

### Bosqich 3: Scan pipeline (1½–2 kun)
- [ ] `describe` → `embed` → `search` → `rerank` → `pricing`
- [ ] `pricing.ts` uchun unit testlar
- [ ] Rate limit va hash bo'yicha kesh
- [ ] Natija sahifasi: fair range, confidence badge, o'xshash mahsulotlar (rasm + do'kon + narx), sotuvchi narxi bilan solishtirish

### Bosqich 4: Turist tajribasi (1 kun)
- [ ] Valyuta tanlash (UZS / USD / EUR / RUB)
- [ ] Tillar: EN, RU (keyin TR, KO)
- [ ] Savdolashish maslahati: qancha taklif qilish, qaysi narxdan oshmaslik, 2–3 ta foydali ibora
- [ ] "Bu narx to'g'rimi?" feedback va "Qanchaga sotib oldingiz?" (turist narxi `pending` sifatida datasetga tushadi)
- [ ] PWA: bosh ekranga qo'shish

### Bosqich 5: Sifatni o'lchash (½ kun)
- [ ] `eval.ts`: tasdiqlangan mahsulotlarning 20 foizini chetga olib, ularni scan qilish. Metrikalar:
  - to'g'ri kategoriya %
  - haqiqiy narx fair range ichiga tushgan %
  - median xato (MAPE)
- [ ] Prompt, threshold va vaznlarni shu natijalar asosida sozlash

### Bosqich 6: Turistlar bilan test va pul to'lash gipotezasi
- [ ] Birinchi bosqichda **"painted door" test**: 3 ta scan bepul, keyin $1.99 / $4.99 / $9.99 paketlari ko'rsatiladi. Real to'lov yo'q, faqat qaysi tugma bosilgani yoziladi.
- [ ] Real to'lov keyingi bosqichda (Payme/Click yoki xorijiy kartalar uchun Stripe)
- [ ] Samarqandda 20–30 ta real turist bilan test, analitika `scans` jadvalidan

---

## 8. Muvaffaqiyat mezonlari (MVP)

- ≥ 100 ta tasdiqlangan mahsulot, ≥ 300 ta narx yozuvi, ≥ 20 ta sotuvchi
- Kategoriya aniqligi ≥ 90%
- Haqiqiy narx fair range ichida ≥ 70% holatda
- Scan javobi ≤ 8 soniya

---

## 9. Xavflar

| Xavf | Yechim |
|---|---|
| Data kam | Contribute birinchi chiqadi. Turistlar ham o'z xarid narxini qo'shadi. |
| AI noto'g'ri mahsulotga moslaydi | Vizual rerank, threshold, `low` confidence'ni ochiq ko'rsatish |
| Narxlar eskiradi | Freshness vazni, "data sanasi"ni ko'rsatish |
| Token suiiste'mol qilinadi | Rate limit, kesh, OpenAI dashboard'da oylik budjet limiti |
| Sotuvchi narxlari (asking) haqiqiy narxdan baland | `price_type` vazni, sotilgan narxni alohida yig'ish |
