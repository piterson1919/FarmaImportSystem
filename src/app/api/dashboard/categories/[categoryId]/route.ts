import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import {
  authorizeDashboardRequest,
  readMultipartFormData,
  rejectCrossOriginRequest,
} from "@/lib/dashboard-api";
import { productSchemaUnavailableResponse } from "@/modules/products/api-errors";
import {
  deleteCategory,
  updateCategory,
} from "@/modules/products/repository";
import { categoryUpdateSchema } from "@/modules/products/validation";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ categoryId: string }> },
) {
  const originError = rejectCrossOriginRequest(request);
  if (originError) return originError;

  const authorization = await authorizeDashboardRequest(true);
  if (authorization.response) return authorization.response;

  const { categoryId } = await params;
  if (!uuidPattern.test(categoryId)) {
    return Response.json({ error: "El identificador de la categoría no es válido." }, { status: 400 });
  }

  const body = await readMultipartFormData(request);
  if (body.response) return body.response;
  const parsed = categoryUpdateSchema.safeParse(Object.fromEntries(body.formData.entries()));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Revisa los datos de la categoría." },
      { status: 422 },
    );
  }
  if (!Object.keys(parsed.data).length) {
    return Response.json({ error: "No se recibieron cambios para guardar." }, { status: 422 });
  }

  try {
    const category = await updateCategory(categoryId, parsed.data);
    revalidatePath("/dashboard/productos");
    return Response.json({ id: category.id, message: "La categoría se actualizó correctamente." });
  } catch (error) {
    const schemaError = productSchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return Response.json({ error: "Ya existe una categoría con ese nombre." }, { status: 409 });
      }
      if (error.code === "P2025") {
        return Response.json({ error: "No se encontró la categoría solicitada." }, { status: 404 });
      }
    }
    throw error;
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ categoryId: string }> },
) {
  const originError = rejectCrossOriginRequest(request);
  if (originError) return originError;

  const authorization = await authorizeDashboardRequest(true);
  if (authorization.response) return authorization.response;

  const { categoryId } = await params;
  if (!uuidPattern.test(categoryId)) {
    return Response.json({ error: "El identificador de la categoría no es válido." }, { status: 400 });
  }

  try {
    await deleteCategory(categoryId);
    revalidatePath("/dashboard/productos");
    return Response.json({ message: "La categoría se eliminó correctamente." });
  } catch (error) {
    const schemaError = productSchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return Response.json({ error: "No se encontró la categoría solicitada." }, { status: 404 });
    }
    throw error;
  }
}
