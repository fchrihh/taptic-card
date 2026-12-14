import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import AdminSubscriptionsPanel from "@/components/AdminSubscriptionsPanel";

export const dynamic = "force-dynamic";

export default async function AdminSubscriptionsPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    redirect("/login");
  }

  return <AdminSubscriptionsPanel adminName={session.name} />;
}
