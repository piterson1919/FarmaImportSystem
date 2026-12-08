import { revalidatePath } from "next/cache";
import { authorizeDashboardRequest, rejectCrossOriginRequest } from "@/lib/dashboard-api";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { module3SchemaUnavailableResponse } from "@/modules/database/api-errors";
import { saleCancellationSchema } from "@/modules/sales/validation";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function DELETE(request: Request, { params }: { params: Promise<{ saleId: string }> }) {
  const originError = rejectCrossOriginRequest(request);
  if (originError) return originError;
  const authorization = await authorizeDashboardRequest();
  if (authorization.response) return authorization.response;

  const { saleId } = await params;
  if (!uuidPattern.test(saleId)) return Response.json({ error: "El identificador de la venta no es válido." }, { status: 400 });

  const rawBody = await request.text();
  let body: unknown = {};
  if (rawBody) {
    try {
      body = JSON.parse(rawBody);
    } catch {
      return Response.json({ error: "El cuerpo de la solicitud no es un JSON válido." }, { status: 400 });
    }
  }
  const parsed = saleCancellationSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Revisa el motivo de anulación." }, { status: 422 });

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("anular_venta", {
    p_venta_id: saleId,
    p_motivo: parsed.data.reason,
  });
  if (error) {
    const schemaError = module3SchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    console.error("Could not cancel sale through anular_venta.", error.code);
    return Response.json(
      { error: error.code === "P0001" ? error.message : "No se pudo anular la venta." },
      { status: error.code === "P0001" ? 409 : 500 },
    );
  }
  revalidatePath("/dashboard/ventas");
  revalidatePath(`/dashboard/ventas/${saleId}`);
  revalidatePath("/dashboard/productos");
  return Response.json({ message: "La venta se anuló y el inventario fue restaurado." });
}
