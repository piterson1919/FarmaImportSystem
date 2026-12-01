import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import {
  authorizeDashboardRequest,
  readMultipartFormData,
  rejectCrossOriginRequest,
} from "@/lib/dashboard-api";
import { productSchemaUnavailableResponse } from "@/modules/products/api-errors";
import {
  deleteProduct,
  getProduct,
  toProductSummary,
  updateProduct,
} from "@/modules/products/repository";
import {
  ProductImageError,
  removeProductImage,
  uploadProductImage,
} from "@/modules/products/storage";
import { productUpdateSchema } from "@/modules/products/validation";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  const originError = rejectCrossOriginRequest(request);
  if (originError) return originError;

  const authorization = await authorizeDashboardRequest(true);
  if (authorization.response) return authorization.response;

  const { productId } = await params;
  if (!uuidPattern.test(productId)) {
    return Response.json({ error: "El identificador del producto no es válido." }, { status: 400 });
  }

  const body = await readMultipartFormData(request);
  if (body.response) return body.response;

  const parsed = productUpdateSchema.safeParse(Object.fromEntries(body.formData.entries()));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Revisa los datos del producto." },
      { status: 422 },
    );
  }

  const removeImage = body.formData.get("removeImage") === "true";
  const image = body.formData.get("image");
  const file = image instanceof File && image.size > 0 ? image : undefined;
  if (file && removeImage) {
    return Response.json({ error: "Elige una imagen nueva o elimina la actual, no ambas." }, { status: 422 });
  }
  if (!Object.keys(parsed.data).length && !file && !removeImage) {
    return Response.json({ error: "No se recibieron cambios para guardar." }, { status: 422 });
  }

  let existing;
  try {
    existing = await getProduct(productId);
  } catch (error) {
    const schemaError = productSchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    throw error;
  }
  if (!existing) {
    return Response.json({ error: "No se encontró el producto solicitado." }, { status: 404 });
  }

  let uploadedImageUrl: string | null = null;
  try {
    if (file) uploadedImageUrl = await uploadProductImage(file, productId);
    const product = await updateProduct(productId, {
      ...parsed.data,
      ...((file || removeImage) ? { imageUrl: uploadedImageUrl } : {}),
    });
    const oldImageRemoved = existing.imageUrl === product.imageUrl
      || await removeProductImage(existing.imageUrl);
    revalidatePath("/dashboard/productos");
    return Response.json(
      {
        id: product.id,
        product: toProductSummary(product),
        message: oldImageRemoved
          ? "El producto se actualizó correctamente."
          : "El producto se actualizó, pero no se pudo eliminar la imagen anterior.",
      },
      { status: 200 },
    );
  } catch (error) {
    if (uploadedImageUrl && !(await removeProductImage(uploadedImageUrl))) {
      console.error("Could not clean up an uploaded image after product update failed.");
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
      if (error.code === "P2025") {
        return Response.json({ error: "No se encontró el producto solicitado." }, { status: 404 });
      }
    }
    throw error;
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  const originError = rejectCrossOriginRequest(request);
  if (originError) return originError;

  const authorization = await authorizeDashboardRequest(true);
  if (authorization.response) return authorization.response;

  const { productId } = await params;
  if (!uuidPattern.test(productId)) {
    return Response.json({ error: "El identificador del producto no es válido." }, { status: 400 });
  }

  let product;
  try {
    product = await deleteProduct(productId);
  } catch (error) {
    const schemaError = productSchemaUnavailableResponse(error);
    if (schemaError) return schemaError;
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return Response.json(
          {
            code: "PRODUCT_HAS_SALES",
            error: "Este producto tiene ventas y no se puede borrar. Desactívalo en su lugar.",
          },
          { status: 409 },
        );
      }
      if (error.code === "P2025") {
        return Response.json({ error: "No se encontró el producto solicitado." }, { status: 404 });
      }
    }
    throw error;
  }

  const imageRemoved = await removeProductImage(product.imageUrl);
  revalidatePath("/dashboard/productos");
  return Response.json(
    {
      message: imageRemoved
        ? "El producto se eliminó correctamente."
        : "El producto se eliminó, pero no se pudo eliminar su imagen de Storage.",
    },
    { status: 200 },
  );
}
