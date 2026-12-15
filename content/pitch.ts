/**
 * Numbers for the /pitch deck. Only put real figures here.
 * `null` = not known yet. If no number is known the slide shows the questions;
 * once some are known, the unknown rows are hidden.
 */
export const RESEARCH: { interviewed: number; want: number | null; wouldPay: number | null; bought: number | null } = {
  interviewed: 30,
  want: 18,
  wouldPay: 12,
  bought: null,
};

/** Official figure, stat.uz (preliminary data for 2025). */
export const TOURISTS_2025 = { uz: "11,7 mln", en: "11.7M" };

export type PitchLang = "uz" | "en";

export const COPY = {
  uz: {
    intro: { a: "Haqiqiy narxni biling.", b: "Ishonch bilan xarid qiling.", sub: "Turistlar uchun suvenir narxini tekshiruvchi AI." },
    problem: {
      title: "Bu qancha turadi?",
      points: ["Narxi yozilmagan", "Solishtirib bo'lmaydi", "Ishonch yo'q"],
      tag: "narxi",
      stat: "xorijiy turist 2025-yilda O'zbekistonga keldi",
      src: "Manba: stat.uz, dastlabki ma'lumot",
    },
    solution: { title: "Bitta rasm yetarli.", steps: ["Rasmga oling", "AI solishtiradi", "Adolatli narxni biling"] },
    tech: {
      title: "Qanday ishlaydi.",
      steps: [
        ["Tanib oladi", "AI rasmdan material, uslub va o'lchamni aniqlaydi"],
        ["Qidiradi", "Datasetimizdan eng o'xshash mahsulotlarni topadi"],
        ["Solishtiradi", "Rasmlarni bir-biriga solishtirib, eng mosini tanlaydi"],
        ["Narx beradi", "Bozordagi real narxlardan adolatli oraliq"],
      ],
      scale: "Yangi shahar yoki toifa = yangi ma'lumot. Kod o'zgarmaydi.",
    },
    data: {
      title: "Narxlarni bozorning o'zidan yig'amiz.",
      steps: [
        ["Bozorga boramiz", "Sotuvchilardan narx so'raymiz"],
        ["Rasm va narxni kiritamiz", "Telefondan, joyida"],
        ["AI tavsiflaydi", "Biz tekshirib, tasdiqlaymiz"],
      ],
      line: "O'z datasetimiz + AI solishtirish tizimi",
    },
    market: {
      title: "Bozor va raqobatchilar.",
      tiers: [
        ["TAM", "≈ $58M", "11,7 mln turist", "2025-yilda kelgan barcha xorijiy turistlar"],
        ["SAM", "≈ $11M", "2,2 mln turist", "Uzoq xorijdan: Xitoy, Turkiya, Hindiston, Koreya, Yevropa"],
        ["SOM", "≈ $220K", "44 ming turist", "SAM ning 2% i, yiliga"],
      ],
      note: "Hisob: turistlar soni × $4.99 (7 kunlik paket). Manba: Statistika qo'mitasi, 2025. SOM ulushi faraz.",
      cols: ["Mahsulotni taniydi", "Bozordagi real narx", "Xolis", "Darhol"],
      rows: [
        ["Google Lens, ChatGPT", "y", "n", "y", "y"],
        ["Gid, taksi haydovchisi", "y", "m", "n", "y"],
        ["Forumlar, TripAdvisor", "n", "m", "y", "n"],
        ["PriceCheck", "y", "y", "y", "y"],
      ],
    },
    research: {
      title: "30 ta turist bilan gaplashdik.",
      want: "ishlatishni xohlaydi",
      pay: "pul to'lashga tayyor",
      bought: "sotib oldi",
      ask: ["Ishlatarmidingiz?", "Pul to'larmidingiz?", "Hozir sotib olasizmi?"],
    },
    business: {
      title: "Boshlash bepul. Butun sayohatga bitta paket.",
      plans: [
        ["Bepul", "10 ta tekshiruv"],
        ["24 soat", "Cheksiz"],
        ["7 kunlik sayohat", "Cheksiz tekshiruv"],
        ["Premium", "30 kun, cheksiz"],
      ],
      popular: "Asosiy paket",
      online: ["Onlayn", "Karta orqali, Stripe"],
      onsite: ["Bozorning o'zida", "Jamoamizdan, QR kod orqali"],
    },
    team: {
      title: "Uch kishilik jamoa.",
      people: [
        {
          name: "Javokhir Nematov",
          photo: "javokhir",
          role: "Software Engineer, 5+ yil",
          facts: [
            ["Alltrip, Safartime", "Project Manager"],
            ["Globe and Citizen", "Kanada"],
            ["Orizon Analytics", "AQSH"],
          ],
        },
        {
          name: "Hasan Rashidov",
          photo: "hasan",
          role: "Web Developer, Sales",
          facts: [
            ["Carlink.pro", "Web Developer, Sales"],
            ["Deepen.uz", "Sales Operator"],
            ["TATU, davlat granti", "IELTS 7.5"],
          ],
        },
        {
          name: "Husan Rashidov",
          photo: "husan",
          role: "Marketing Specialist",
          facts: [
            ["Deepen.uz", "Marketing"],
            ["TATU", "Davlat granti"],
          ],
        },
      ],
    },
    road: {
      title: "Holat va rejalar.",
      phases: [
        ["Hozir", "MVP ishlaydi, saytda ochiq", "Onlayn to'lov ishlaydi", "30 turistdan 12 tasi to'lashga tayyor", "Dataset yig'ish boshlandi"],
        ["3 oy", "Toshkent, Samarqand, Buxoro bozorlari", "1 000+ mahsulot narxi bilan", "Mehmonxona va gidlar orqali sotuv"],
        ["12 oy", "Xiva va boshqa shaharlar", "Yangi toifalar", "Halol sotuvchilar uchun belgi"],
      ],
      askLabel: "So'raymiz",
      askNote: "IT Park «Raqamli startaplar» granti",
      uses: ["Shaharlar bo'ylab narx yig'ish", "Turistlarga marketing", "AI va server xarajatlari"],
    },
    close: { title: "Hozir sinab ko'ring.", sub: "10 ta tekshiruv bepul. Ro'yxatdan o'tish shart emas." },
  },
  en: {
    intro: { a: "Know the real price.", b: "Buy with confidence.", sub: "AI souvenir price checker for tourists." },
    problem: {
      title: "How much is this?",
      points: ["No price tag", "Nothing to compare with", "No trust"],
      tag: "price",
      stat: "foreign tourists visited Uzbekistan in 2025",
      src: "Source: stat.uz, preliminary data",
    },
    solution: { title: "One photo is enough.", steps: ["Take a photo", "AI compares", "Know the fair price"] },
    tech: {
      title: "How it works.",
      steps: [
        ["Recognises", "AI reads material, style and size from the photo"],
        ["Searches", "Finds the most similar items in our dataset"],
        ["Compares", "Matches the photos side by side and keeps the best"],
        ["Prices", "A fair range from real bazaar prices"],
      ],
      scale: "New city or category = new data. No code changes.",
    },
    data: {
      title: "We collect prices at the bazaar itself.",
      steps: [
        ["We go to the bazaar", "And ask sellers for prices"],
        ["We add a photo and a price", "On the phone, on the spot"],
        ["AI describes the item", "We check and approve it"],
      ],
      line: "Our own dataset + AI matching engine",
    },
    market: {
      title: "Market and competitors.",
      tiers: [
        ["TAM", "≈ $58M", "11.7M tourists", "All foreign visitors in 2025"],
        ["SAM", "≈ $11M", "2.2M tourists", "Long-haul: China, Turkey, India, Korea, Europe"],
        ["SOM", "≈ $220K", "44K tourists", "2% of SAM per year"],
      ],
      note: "Tourists × $4.99 (7-day pass). Source: Statistics Agency, 2025. SOM share is an assumption.",
      cols: ["Recognises the item", "Real bazaar price", "Unbiased", "Instant"],
      rows: [
        ["Google Lens, ChatGPT", "y", "n", "y", "y"],
        ["Guide, taxi driver", "y", "m", "n", "y"],
        ["Forums, TripAdvisor", "n", "m", "y", "n"],
        ["PriceCheck", "y", "y", "y", "y"],
      ],
    },
    research: {
      title: "We talked to 30 tourists.",
      want: "want to use it",
      pay: "are ready to pay",
      bought: "bought a pass",
      ask: ["Would you use it?", "Would you pay for it?", "Would you buy it now?"],
    },
    business: {
      title: "Free to start. One pass for the whole trip.",
      plans: [
        ["Free", "10 checks"],
        ["24 hours", "Unlimited"],
        ["7-day trip", "Unlimited checks"],
        ["Premium", "30 days, unlimited"],
      ],
      popular: "Core pass",
      online: ["Online", "By card, via Stripe"],
      onsite: ["At the bazaar", "From our team, by QR code"],
    },
    team: {
      title: "A team of three.",
      people: [
        {
          name: "Javokhir Nematov",
          photo: "javokhir",
          role: "Software Engineer, 5+ years",
          facts: [
            ["Alltrip, Safartime", "Project Manager"],
            ["Globe and Citizen", "Canada"],
            ["Orizon Analytics", "USA"],
          ],
        },
        {
          name: "Hasan Rashidov",
          photo: "hasan",
          role: "Web Developer, Sales",
          facts: [
            ["Carlink.pro", "Web Developer, Sales"],
            ["Deepen.uz", "Sales Operator"],
            ["TUIT, state grant", "IELTS 7.5"],
          ],
        },
        {
          name: "Husan Rashidov",
          photo: "husan",
          role: "Marketing Specialist",
          facts: [
            ["Deepen.uz", "Marketing"],
            ["TUIT", "State grant"],
          ],
        },
      ],
    },
    road: {
      title: "Status and plans.",
      phases: [
        ["Now", "MVP is live", "Online payments work", "12 of 30 tourists ready to pay", "Dataset collection started"],
        ["3 months", "Tashkent, Samarkand, Bukhara bazaars", "1,000+ priced items", "Sales via hotels and guides"],
        ["12 months", "Khiva and more cities", "New categories", "Badge for honest sellers"],
      ],
      askLabel: "Our ask",
      askNote: "IT Park Digital Startups grant",
      uses: ["Price collection across cities", "Marketing to tourists", "AI and hosting costs"],
    },
    close: { title: "Try it now.", sub: "10 free checks. No sign-up." },
  },
} as const;
