import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { authorizeDashboardRequest, rejectCrossOriginRequest } from "@/lib/dashboard-api";
import { module3SchemaUnavailableResponse } from "@/modules/database/api-errors";
import { createCustomer, listCustomers } from "@/modules/customers/repository";
import { customerCreateSchema } from "@/modules/customers/validation";

export async function GET(request: Request) {
  const authorization = await authorizeDashboardRequest();
  if (authorization.response) return authorization.response;

  const params = new URL(request.url).searchParams;
  const search = params.get("search")?.trim() ?? "";
  const sort = params.get("sort") ?? "recent";
  const page = Number(params.get("page") ?? "1");
  if (search.length > 100) return Response.json({ error: "La búsqueda no puede superar 100 caracteres." }, { status: 422 });
  if (sort !== "recent" && sort !== "name") return Response.json({ error: "El filtro seleccionado no es válido." }, { status: 400 });
  if (!Number.isSafeInteger(page) || page < 1) return Response.json({ error: "El número de página no es válido." }, { status: 400 });

  try {
    const result = await listCustomers({ search, sort, page });
    return Response.json(result);
  } catch (error) {
    const schemaError = module3SchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    throw error;
  }
}

export async function POST(request: Request) {
  const originError = rejectCrossOriginRequest(request);
  if (originError) return originError;
  const authorization = await authorizeDashboardRequest();
  if (authorization.response) return authorization.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "El cuerpo de la solicitud no es un JSON válido." }, { status: 400 });
  }
  const parsed = customerCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Revisa los datos del cliente." }, { status: 422 });
  }

  try {
    const customer = await createCustomer(parsed.data);
    revalidatePath("/dashboard/clientes");
    revalidatePath("/dashboard/pos");
    return Response.json({ id: customer.id, message: "El cliente se registró correctamente." }, { status: 201 });
  } catch (error) {
    const schemaError = module3SchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ error: "Esa cédula o RIF ya está registrado." }, { status: 409 });
    }
    throw error;
  }
}
