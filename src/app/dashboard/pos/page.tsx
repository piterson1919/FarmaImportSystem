import { PosWorkspace } from "@/components/pos/pos-workspace";
import { requireUser } from "@/lib/auth";

export default async function PosPage() {
  await requireUser();
  return <PosWorkspace />;
}
