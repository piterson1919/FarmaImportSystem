import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import {
  authorizeDashboardRequest,
  readMultipartFormData,
  rejectCrossOriginRequest,
} from "@/lib/dashboard-api";
import { productSchemaUnavailableResponse } from "@/modules/products/api-errors";
import { createProduct, listProducts, toProductSummary } from "@/modules/products/repository";
import { ProductImageError, removeProductImage, uploadProductImage } from "@/modules/products/storage";
import { productCreateSchema } from "@/modules/products/validation";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const authorization = await authorizeDashboardRequest(true);
  if (authorization.response) return authorization.response;

  const params = new URL(request.url).searchParams;
  const search = params.get("search")?.trim() ?? "";
  const categoryId = params.get("category") || undefined;
  const page = Number(params.get("page") ?? "1");
  if (search.length > 100) {
    return Response.json({ error: "La búsqueda no puede superar 100 caracteres." }, { status: 422 });
  }
  if (categoryId && !uuidPattern.test(categoryId)) {
    return Response.json({ error: "La categoría seleccionada no es válida." }, { status: 400 });
  }
  if (!Number.isSafeInteger(page) || page < 1) {
    return Response.json({ error: "El número de página no es válido." }, { status: 400 });
  }

  try {
    const result = await listProducts({ search, categoryId, page });
    return Response.json(result);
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

  const parsed = productCreateSchema.safeParse(Object.fromEntries(body.formData.entries()));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Revisa los datos del producto." },
      { status: 422 },
    );
  }

  const image = body.formData.get("image");
  const file = image instanceof File && image.size > 0 ? image : undefined;
  const id = randomUUID();
  let imageUrl: string | null = null;
  try {
    if (file) imageUrl = await uploadProductImage(file, id);
    const product = await createProduct({ ...parsed.data, id, imageUrl });
    revalidatePath("/dashboard/productos");
    return Response.json(
      { id: product.id, product: toProductSummary(product), message: "El producto se creó correctamente." },
      { status: 201 },
    );
  } catch (error) {
    if (imageUrl && !(await removeProductImage(imageUrl))) {
      console.error("Could not clean up an uploaded image after product creation failed.");
    }
    const schemaError = productSchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    if (error instanceof ProductImageError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return Response.json({ error: "Ese código SKU ya está registrado." }, { status: 409 });
      }
      if (error.code === "P2003") {
        return Response.json({ error: "La categoría seleccionada ya no existe." }, { status: 404 });
      }
    }
    throw error;
  }
}
