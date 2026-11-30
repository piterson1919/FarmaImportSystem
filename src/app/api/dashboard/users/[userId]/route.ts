import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import {
  authorizeDashboardRequest,
  readMultipartFormData,
  rejectCrossOriginRequest,
} from "@/lib/dashboard-api";
import { updateUser } from "@/modules/users/repository";
import { userChangeSchema } from "@/modules/users/validation";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const originError = rejectCrossOriginRequest(request);
  if (originError) return originError;

  const authorization = await authorizeDashboardRequest(true);
  if (authorization.response) return authorization.response;

  const { userId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    return Response.json({ error: "El identificador del usuario no es válido." }, { status: 400 });
  }

  const body = await readMultipartFormData(request);
  if (body.response) return body.response;

  const parsed = userChangeSchema.safeParse({
    role: body.formData.get("role"),
    active: body.formData.get("active"),
  });
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Revisa los datos ingresados." },
      { status: 422 },
    );
  }
  if (userId === authorization.profile.id && !parsed.data.active) {
    return Response.json({ error: "No puedes desactivar tu propio usuario." }, { status: 409 });
  }

  try {
    await updateUser(userId, parsed.data);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return Response.json({ error: "No se encontró el usuario solicitado." }, { status: 404 });
    }
    throw error;
  }

  revalidatePath("/dashboard/usuarios");
  return Response.json({ message: "El usuario se actualizó correctamente." }, { status: 200 });
}
