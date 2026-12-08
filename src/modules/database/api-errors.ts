import { Prisma } from "@prisma/client";

export const module3SchemaUnavailableMessage =
  "La base de datos no tiene instalado el Módulo 3. Ejecuta database/004_module3_sales_customers.sql en el proyecto de Supabase configurado para la aplicación.";

export function module3SchemaUnavailableResponse(error: unknown) {
  const code = error instanceof Prisma.PrismaClientKnownRequestError
    ? error.code
    : typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
      ? error.code
      : undefined;
  if (!["P2021", "P2022", "PGRST202", "42883"].includes(code ?? "")) return null;
  return Response.json(
    { code: "MODULE3_SCHEMA_NOT_READY", error: module3SchemaUnavailableMessage },
    { status: 503 },
  );
}
