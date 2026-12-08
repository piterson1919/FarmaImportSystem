import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { authorizeDashboardRequest, rejectCrossOriginRequest } from "@/lib/dashboard-api";
import { module3SchemaUnavailableResponse } from "@/modules/database/api-errors";
import { deleteCustomer, updateCustomer } from "@/modules/customers/repository";
import { customerUpdateSchema } from "@/modules/customers/validation";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(request: Request, { params }: { params: Promise<{ clientId: string }> }) {
  const originError = rejectCrossOriginRequest(request);
  if (originError) return originError;
  const authorization = await authorizeDashboardRequest();
  if (authorization.response) return authorization.response;

  const { clientId } = await params;
  if (!uuidPattern.test(clientId)) return Response.json({ error: "El identificador del cliente no es válido." }, { status: 400 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "El cuerpo de la solicitud no es un JSON válido." }, { status: 400 });
  }
  const parsed = customerUpdateSchema.safeParse(body);
  if (!parsed.success || !Object.keys(parsed.data ?? {}).length) {
    return Response.json({ error: parsed.success ? "No se recibieron cambios para guardar." : parsed.error.issues[0]?.message ?? "Revisa los datos del cliente." }, { status: 422 });
  }

  try {
    await updateCustomer(clientId, parsed.data);
  } catch (error) {
    const schemaError = module3SchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return Response.json({ error: "Esa cédula o RIF ya está registrado." }, { status: 409 });
      if (error.code === "P2025") return Response.json({ error: "No se encontró el cliente solicitado." }, { status: 404 });
    }
    throw error;
  }
  revalidatePath("/dashboard/clientes");
  revalidatePath("/dashboard/pos");
  return Response.json({ message: "Los datos del cliente se actualizaron." });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ clientId: string }> }) {
  const originError = rejectCrossOriginRequest(request);
  if (originError) return originError;
  const authorization = await authorizeDashboardRequest();
  if (authorization.response) return authorization.response;

  const { clientId } = await params;
  if (!uuidPattern.test(clientId)) return Response.json({ error: "El identificador del cliente no es válido." }, { status: 400 });
  try {
    await deleteCustomer(clientId);
  } catch (error) {
    const schemaError = module3SchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") return Response.json({ error: "Este cliente tiene ventas asociadas y no se puede eliminar." }, { status: 409 });
      if (error.code === "P2025") return Response.json({ error: "No se encontró el cliente solicitado." }, { status: 404 });
    }
    throw error;
  }
  revalidatePath("/dashboard/clientes");
  revalidatePath("/dashboard/pos");
  return Response.json({ message: "El cliente se eliminó correctamente." });
}
