import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AdminPanel from "@/components/AdminPanel";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const cards = await prisma.card.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      owner: {
        select: { id: true, name: true, email: true, phone: true },
      },
    },
  });

  const serialized = cards.map((c) => ({
    id: c.id,
    slug: c.slug,
    activationCode: c.activationCode,
    label: c.label,
    status: c.status,
    plan: c.plan,
    planExpiresAt: c.planExpiresAt ? c.planExpiresAt.toISOString() : null,
    businessName: c.businessName,
    viewsCount: c.viewsCount,
    reviewClicks: c.reviewClicks,
    createdAt: c.createdAt.toISOString(),
    owner: c.owner,
  }));

  return <AdminPanel initialCards={serialized} adminName={session.name} />;
}
