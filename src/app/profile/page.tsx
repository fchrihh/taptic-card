import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ProfileSettings from "@/components/ProfileSettings";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <ProfileSettings
      initialUser={{
        id: user.id,
        name: user.name,
        username: user.username || "",
        email: user.email,
        phone: user.phone || "",
        role: user.role === "ADMIN" ? "ADMIN" : "OWNER",
      }}
    />
  );
}
