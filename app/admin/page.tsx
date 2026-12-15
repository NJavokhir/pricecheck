import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AdminApp } from "@/components/admin-app";

export default async function AdminPage() {
  const user = await getSession();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect("/contribute");
  return <AdminApp user={user} />;
}
