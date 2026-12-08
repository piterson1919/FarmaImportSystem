import { CustomerWorkspace } from "@/components/customers/customer-workspace";
import { requireUser } from "@/lib/auth";

export default async function CustomersPage() {
  await requireUser();
  return <CustomerWorkspace />;
}
