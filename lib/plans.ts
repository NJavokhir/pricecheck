export const PLANS = {
  "24h": { days: 1, usd: 1.99 },
  "7d": { days: 7, usd: 4.99 },
  premium: { days: 30, usd: 9.99 },
} as const;

export type PlanId = keyof typeof PLANS;
export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

export const FREE_SCANS = Number(process.env.NEXT_PUBLIC_FREE_SCANS || 10);

export const PAY_METHODS = ["cash", "card", "link", "other"] as const;
export const ALL_METHODS = [...PAY_METHODS, "stripe"] as const;
export type PayMethod = (typeof PAY_METHODS)[number];
