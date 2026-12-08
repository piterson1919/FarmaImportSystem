import { revalidatePath } from "next/cache";
import {
  authorizeDashboardRequest,
  rejectCrossOriginRequest,
} from "@/lib/dashboard-api";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { module3SchemaUnavailableResponse } from "@/modules/database/api-errors";
import { listSales } from "@/modules/sales/repository";
import { saleCreateSchema } from "@/modules/sales/validation";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function parseTimestamp(value: string) {
  const date = new Date(value);
  return !Number.isNaN(date.valueOf()) && date.toISOString() === value ? date : null;
}

export async function GET(request: Request) {
  const authorization = await authorizeDashboardRequest();
  if (authorization.response) return authorization.response;
  const params = new URL(request.url).searchParams;
  const search = params.get("search")?.trim() ?? "";
  const customer = params.get("customer")?.trim() ?? "";
  const fromValue = params.get("from") ?? "";
  const beforeValue = params.get("before") ?? "";
  const sellerId = params.get("seller") ?? "";
  const stateValue = params.get("state") ?? "";
  const page = Number(params.get("page") ?? "1");

  if (search.length > 100 || customer.length > 100) return Response.json({ error: "La búsqueda no puede superar 100 caracteres." }, { status: 422 });
  if (!Number.isSafeInteger(page) || page < 1) return Response.json({ error: "El número de página no es válido." }, { status: 400 });
  const from = fromValue ? parseTimestamp(fromValue) : undefined;
  const before = beforeValue ? parseTimestamp(beforeValue) : undefined;
  if (fromValue && !from) {
    return Response.json({ error: "La fecha inicial no es válida." }, { status: 400 });
  }
  if (beforeValue && !before) {
    return Response.json({ error: "La fecha final no es válida." }, { status: 400 });
  }
  if (from && before && from >= before) return Response.json({ error: "El rango de fechas no es válido." }, { status: 422 });
  if (sellerId && authorization.profile.role !== "administrator") {
    return Response.json({ error: "Solo una cuenta administradora puede filtrar por vendedor." }, { status: 403 });
  }
  if (sellerId && !uuidPattern.test(sellerId)) return Response.json({ error: "El vendedor seleccionado no es válido." }, { status: 400 });
  if (stateValue && stateValue !== "completada" && stateValue !== "anulada") {
    return Response.json({ error: "El estado seleccionado no es válido." }, { status: 400 });
  }
  const state = stateValue === "completada" || stateValue === "anulada" ? stateValue : undefined;

  try {
    const result = await listSales({
      search,
      customer,
      ...(from ? { from } : {}),
      ...(before ? { before } : {}),
      ...(state ? { state } : {}),
      ...(authorization.profile.role === "administrator" && sellerId ? { sellerId } : {}),
      profile: authorization.profile,
      page,
    });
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
  const parsed = saleCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Revisa los datos de la venta." }, { status: 422 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: saleId, error } = await supabase.rpc("registrar_venta", {
    p_cliente_id: parsed.data.customerId,
    p_metodo_pago: parsed.data.paymentMethod,
    p_items: parsed.data.items.map((item) => ({ producto_id: item.productId, cantidad: item.quantity })),
    p_observaciones: parsed.data.observations,
  });
  if (error) {
    const schemaError = module3SchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    console.error("Could not register sale through registrar_venta.", error.code);
    return Response.json(
      { error: error.code === "P0001" ? error.message : "No se pudo registrar la venta. Inténtalo nuevamente." },
      { status: error.code === "P0001" ? 409 : 500 },
    );
  }

  revalidatePath("/dashboard/ventas");
  revalidatePath("/dashboard/pos");
  revalidatePath("/dashboard/productos");
  return Response.json({ id: saleId, message: "La venta se registró correctamente." }, { status: 201 });
}
