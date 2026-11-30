import { revalidatePath } from "next/cache";
import {
  authorizeDashboardRequest,
  readMultipartFormData,
  rejectCrossOriginRequest,
} from "@/lib/dashboard-api";
import { saveBusinessConfiguration } from "@/modules/business/repository";
import { configurationSchema } from "@/modules/business/validation";

export async function PUT(request: Request) {
  const originError = rejectCrossOriginRequest(request);
  if (originError) return originError;

  const authorization = await authorizeDashboardRequest(true);
  if (authorization.response) return authorization.response;

  const body = await readMultipartFormData(request);
  if (body.response) return body.response;

  const parsed = configurationSchema.safeParse({
    legalName: body.formData.get("legalName"),
    taxId: body.formData.get("taxId"),
    fiscalAddress: body.formData.get("fiscalAddress"),
    phone: body.formData.get("phone") ?? "",
    vatRate: body.formData.get("vatRate"),
  });
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Revisa los datos ingresados." },
      { status: 422 },
    );
  }

  const created = await saveBusinessConfiguration({
    ...parsed.data,
    phone: parsed.data.phone || null,
  });
  revalidatePath("/dashboard/configuracion");
  return Response.json(
    { message: created ? "La configuración se creó correctamente." : "La configuración se actualizó." },
    { status: created ? 201 : 200 },
  );
}
