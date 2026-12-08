import { SalesWorkspace } from "@/components/sales/sales-workspace";
import { requireUser } from "@/lib/auth";

export default async function SalesPage() {
  const profile = await requireUser();
  return <SalesWorkspace isAdministrator={profile.role === "administrator"} />;
}
