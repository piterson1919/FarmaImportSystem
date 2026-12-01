import { Prisma } from "@prisma/client";

export function productSchemaUnavailableResponse(error: unknown) {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError
    && (error.code === "P2021" || error.code === "P2022")
  ) {
    return Response.json(
      {
        code: "PRODUCT_SCHEMA_NOT_READY",
        error: "Faltan tablas o columnas del módulo de productos. Ejecuta las migraciones SQL 001, 002 y 003 en Supabase.",
      },
      { status: 503 },
    );
  }

  return null;
}
