import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import {
  authorizeDashboardRequest,
  readMultipartFormData,
  rejectCrossOriginRequest,
} from "@/lib/dashboard-api";
import { profileSchema } from "@/modules/auth/validation";
import { updateProfile } from "@/modules/profile/repository";

export async function PATCH(request: Request) {
  const originError = rejectCrossOriginRequest(request);
  if (originError) return originError;

  const authorization = await authorizeDashboardRequest();
  if (authorization.response) return authorization.response;

  const body = await readMultipartFormData(request);
  if (body.response) return body.response;

  const parsed = profileSchema.safeParse({
    fullName: body.formData.get("fullName"),
    nationalId: body.formData.get("nationalId"),
  });

  if (!parsed.success) {
    
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Revisa los datos ingresados." },
      { status: 422 },
    );
  }

  try {
    await updateProfile(authorization.profile.id, parsed.data);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return Response.json({ error: "Esa cédula ya está registrada." }, { status: 409 });
      }
      if (error.code === "P2025") {
        return Response.json({ error: "No se encontró el perfil solicitado." }, { status: 404 });
      }
    }
    throw error;
  }

  revalidatePath("/dashboard");
  return Response.json({ message: "Los cambios del perfil se guardaron." }, { status: 200 });
}
