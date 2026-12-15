"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "./i18n-provider";
import type { SessionUser } from "@/lib/auth";

export function UserMenu({ user, current }: { user: SessionUser; current: "contribute" | "admin" | "sell" }) {
  const { t } = useI18n();
  const router = useRouter();
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-x-4 px-4 pt-3 text-sm sm:px-6">
      <span className="max-w-full truncate text-[var(--muted)]">{user.name || user.email}</span>
      <div className="flex flex-wrap items-center gap-x-4">
        {user.role === "admin" && current !== "admin" && (
          <Link href="/admin" className="py-2 font-semibold text-[var(--brand)]">
            {t.admin}
          </Link>
        )}
        {current !== "sell" && (
          <Link href="/sell" className="py-2 font-semibold text-[var(--brand)]">
            {t.sell}
          </Link>
        )}
        {current !== "contribute" && (
          <Link href="/contribute" className="py-2 font-semibold text-[var(--brand)]">
            {t.contribute}
          </Link>
        )}
        <button onClick={logout} className="py-2 text-[var(--muted)] underline underline-offset-2">
          {t.logout}
        </button>
      </div>
    </div>
  );
}
