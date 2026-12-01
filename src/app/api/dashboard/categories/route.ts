import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import {
  authorizeDashboardRequest,
  readMultipartFormData,
  rejectCrossOriginRequest,
} from "@/lib/dashboard-api";
import { productSchemaUnavailableResponse } from "@/modules/products/api-errors";
import { createCategory, listCategories } from "@/modules/products/repository";
import { categorySchema } from "@/modules/products/validation";

export async function GET() {
  const authorization = await authorizeDashboardRequest(true);
  if (authorization.response) return authorization.response;
  try {
    return Response.json({ categories: await listCategories() });
  } catch (error) {
    const schemaError = productSchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    throw error;
  }
}

export async function POST(request: Request) {
  const originError = rejectCrossOriginRequest(request);
  if (originError) return originError;

  const authorization = await authorizeDashboardRequest(true);
  if (authorization.response) return authorization.response;

  const body = await readMultipartFormData(request);
  if (body.response) return body.response;
  const parsed = categorySchema.safeParse(Object.fromEntries(body.formData.entries()));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Revisa los datos de la categoría." },
      { status: 422 },
    );
  }

  try {
    const category = await createCategory(parsed.data);
    revalidatePath("/dashboard/productos");
    return Response.json(
      { id: category.id, message: "La categoría se creó correctamente." },
      { status: 201 },
    );
  } catch (error) {
    const schemaError = productSchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ error: "Ya existe una categoría con ese nombre." }, { status: 409 });
    }
    throw error;
  }
}
