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

/** Official: National Statistics Committee, January–November 2026 (12,788,336 foreign visitors). */
export const TOURISTS = { uz: "12,8 mln", en: "12.8M" };

export type PitchLang = "uz" | "en";

export const COPY = {
  uz: {
    intro: { a: "Haqiqiy narxni biling.", b: "Ishonch bilan xarid qiling.", sub: "Turistlar uchun suvenir narxini tekshiruvchi AI." },
    problem: {
      title: "Bu qancha turadi?",
      points: ["Narxi yozilmagan", "Solishtirib bo'lmaydi", "Ishonch yo'q"],
      tag: "narxi",
      stat: "xorijiy turist 2026-yilning 11 oyida O'zbekistonga keldi",
      src: "Manba: Milliy statistika qo'mitasi, yanvar–noyabr",
    },
    solution: { title: "Bitta rasm yetarli.", steps: ["Rasmga oling", "AI solishtiradi", "Adolatli narxni biling"] },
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
        ["TAM", "≈ $64M", "12,8 mln turist", "2026-yil yanvar–noyabrda kelgan barcha xorijiy turistlar"],
        ["SAM", "≈ $17M", "3,5 mln turist", "Qirg'iziston, Qozog'iston, Tojikistondan tashqari: Rossiya, Xitoy, Turkiya, Yevropa"],
        ["SOM", "≈ $350K", "70 ming turist", "SAM ning 2% i, yiliga"],
      ],
      note: "Hisob: turistlar soni × $4.99 (7 kunlik paket). Manba: Milliy statistika qo'mitasi, 2026 yanvar–noyabr. SOM ulushi faraz.",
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
          role: "Software Engineer · 5+ yil",
          facts: [
            ["Alltrip, Safartime", "Project Manager"],
            ["Globe and Citizen", "Kanada"],
            ["Orizon Analytics", "AQSH"],
          ],
        },
        {
          name: "Hasan Rashidov",
          photo: "hasan",
          role: "Web Developer",
          facts: [
            ["Carlink.pro", "Web Developer"],
            ["TATU, Davlat granti", "IELTS 7.5"],
          ],
        },
        {
          name: "Husan Rashidov",
          photo: "husan",
          role: "Sales",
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
        {
          when: "Hozir",
          tag: "Bajarildi",
          groups: [],
          items: ["MVP ishlaydi, saytda ochiq", "Onlayn to'lov ishlaydi", "30 turistdan 12 tasi to'lashga tayyor", "Dataset yig'ish boshlandi"],
        },
        {
          when: "3 oy",
          tag: "O'zbekiston",
          groups: [["", ["Toshkent", "Samarqand", "Buxoro", "Xiva"]]],
          items: ["1 000+ mahsulot narxi bilan", "Mehmonxona va gidlar orqali sotuv"],
        },
        {
          when: "12 oy",
          tag: "Mintaqa",
          groups: [
            ["Markaziy Osiyo", ["Qozog'iston", "Qirg'iziston", "Tojikiston"]],
            ["Kavkaz", ["Gruziya", "Armaniston", "Ozarbayjon"]],
          ],
          items: ["Har bir davlat bozorlaridan o'z dataseti"],
        },
      ],
    },
    close: { title: "Hozir sinab ko'ring.", sub: "10 ta tekshiruv bepul. Ro'yxatdan o'tish shart emas." },
  },
  en: {
    intro: { a: "Know the real price.", b: "Buy with confidence.", sub: "AI souvenir price checker for tourists." },
    problem: {
      title: "How much is this?",
      points: ["No price tag", "Nothing to compare with", "No trust"],
      tag: "price",
      stat: "foreign tourists visited Uzbekistan in Jan–Nov 2026",
      src: "Source: National Statistics Committee",
    },
    solution: { title: "One photo is enough.", steps: ["Take a photo", "AI compares", "Know the fair price"] },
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
        ["TAM", "≈ $64M", "12.8M tourists", "All foreign visitors, Jan–Nov 2026"],
        ["SAM", "≈ $17M", "3.5M tourists", "Beyond Kyrgyzstan, Kazakhstan, Tajikistan: Russia, China, Türkiye, Europe"],
        ["SOM", "≈ $350K", "70K tourists", "2% of SAM per year"],
      ],
      note: "Tourists × $4.99 (7-day pass). Source: National Statistics Committee, Jan–Nov 2026. SOM share is an assumption.",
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
          role: "Software Engineer · 5+ years",
          facts: [
            ["Alltrip, Safartime", "Project Manager"],
            ["Globe and Citizen", "Canada"],
            ["Orizon Analytics", "USA"],
          ],
        },
        {
          name: "Hasan Rashidov",
          photo: "hasan",
          role: "Web Developer",
          facts: [
            ["Carlink.pro", "Web Developer"],
            ["TUIT, State grant", "IELTS 7.5"],
          ],
        },
        {
          name: "Husan Rashidov",
          photo: "husan",
          role: "Sales",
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
        {
          when: "Now",
          tag: "Done",
          groups: [],
          items: ["MVP is live", "Online payments work", "12 of 30 tourists ready to pay", "Dataset collection started"],
        },
        {
          when: "3 months",
          tag: "Uzbekistan",
          groups: [["", ["Tashkent", "Samarkand", "Bukhara", "Khiva"]]],
          items: ["1,000+ priced items", "Sales via hotels and guides"],
        },
        {
          when: "12 months",
          tag: "Region",
          groups: [
            ["Central Asia", ["Kazakhstan", "Kyrgyzstan", "Tajikistan"]],
            ["Caucasus", ["Georgia", "Armenia", "Azerbaijan"]],
          ],
          items: ["Own bazaar dataset in each country"],
        },
      ],
    },
    close: { title: "Try it now.", sub: "10 free checks. No sign-up." },
  },
} as const;
