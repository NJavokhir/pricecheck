import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ContributeApp } from "@/components/contribute-app";

export default async function ContributePage() {
  const user = await getSession();
  if (!user) redirect("/login?next=/contribute");
  return <ContributeApp user={user} />;
}
