/**
 * Numbers for the /pitch deck. Only put real figures here.
 * `null` = not known yet: the slide then shows the question without a number.
 */
export const RESEARCH: { interviewed: number; want: number | null; wouldPay: number | null; bought: number | null } = {
  interviewed: 30,
  want: null,
  wouldPay: null,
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
    close: { title: "Try it now.", sub: "10 free checks. No sign-up." },
  },
} as const;
