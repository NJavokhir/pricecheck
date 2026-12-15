import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { SellApp } from "@/components/sell-app";

export default async function SellPage() {
  const user = await getSession();
  if (!user) redirect("/login?next=/sell");
  return <SellApp user={user} />;
}
