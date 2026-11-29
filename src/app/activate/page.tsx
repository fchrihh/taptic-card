import { getSession } from "@/lib/auth";
import CardActivationForm from "@/components/CardActivationForm";

export const dynamic = "force-dynamic";

export default async function ActivatePage() {
  const session = await getSession();
  return (
    <CardActivationForm
      isLoggedIn={Boolean(session)}
      loggedInEmail={session?.email || ""}
    />
  );
}
