import { ProductWorkspace } from "@/components/products/product-workspace";
import { requireAdministrator } from "@/lib/auth";

export default async function ProductsPage() {
  await requireAdministrator();
  return <ProductWorkspace />;
}
