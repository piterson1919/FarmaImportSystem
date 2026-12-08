import { authorizeDashboardRequest } from "@/lib/dashboard-api";
import { prisma } from "@/lib/prisma";
import {
  module3SchemaUnavailableMessage,
  module3SchemaUnavailableResponse,
} from "@/modules/database/api-errors";

export async function GET(request: Request) {
  const authorization = await authorizeDashboardRequest();
  if (authorization.response) return authorization.response;

  const params = new URL(request.url).searchParams;
  const productSearch = params.get("products")?.trim() ?? "";
  const customerSearch = params.get("clients")?.trim() ?? "";
  if (productSearch.length > 100 || customerSearch.length > 100) {
    return Response.json({ error: "La búsqueda no puede superar 100 caracteres." }, { status: 422 });
  }

  try {
    const [products, configuration] = await Promise.all([
      prisma.product.findMany({
        where: {
          active: true,
          stock: { gt: 0 },
          ...(productSearch ? {
            OR: [
              { name: { contains: productSearch, mode: "insensitive" } },
              { code: { contains: productSearch, mode: "insensitive" } },
            ],
          } : {}),
        },
        orderBy: { name: "asc" },
        take: 40,
        select: { id: true, code: true, name: true, unitPrice: true, stock: true },
      }),
      prisma.businessConfiguration.findUnique({ where: { singleton: true }, select: { vatRate: true } }),
    ]);
    if (!configuration) return Response.json({ error: "Configura los datos del negocio antes de registrar ventas." }, { status: 409 });

    const catalog = {
      products: products.map((product) => ({ ...product, unitPrice: product.unitPrice.toString() })),
      vatRate: configuration.vatRate.toString(),
    };
    try {
      const customers = await prisma.customer.findMany({
        where: customerSearch ? {
          OR: [
            { name: { contains: customerSearch, mode: "insensitive" } },
            { rif: { contains: customerSearch, mode: "insensitive" } },
          ],
        } : {},
        orderBy: { name: "asc" },
        take: 40,
        select: { id: true, name: true, rif: true },
      });
      return Response.json({ ...catalog, customers });
    } catch (error) {
      const schemaError = module3SchemaUnavailableResponse(error);
      if (!schemaError) throw error;
      return Response.json({
        ...catalog,
        customers: [],
        code: "MODULE3_SCHEMA_NOT_READY",
        error: module3SchemaUnavailableMessage,
      }, { status: 503 });
    }
  } catch (error) {
    const schemaError = module3SchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    throw error;
  }
}
