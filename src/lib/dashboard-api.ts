import type { Profile } from "@prisma/client";
import { getCurrentProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/server";

type AuthorizationResult =
  | { profile: Profile; response?: never }
  | { profile?: never; response: Response };

export function rejectCrossOriginRequest(request: Request) {
  const origin = request.headers.get("origin");
  try {
    if (origin && new URL(origin).origin === new URL(request.url).origin) return null;
  } catch {
    return Response.json({ error: "Solicitud no permitida." }, { status: 403 });
  }
  if (!origin) {
    return Response.json({ error: "Solicitud no permitida." }, { status: 403 });
  }
  return Response.json({ error: "Solicitud no permitida." }, { status: 403 });
}

export async function authorizeDashboardRequest(
  administratorOnly = false,
): Promise<AuthorizationResult> {
  if (!isSupabaseConfigured()) {
    return {
      response: Response.json(
        { error: "El servicio de autenticación no está configurado." },
        { status: 503 },
      ),
    };
  }

  const profile = await getCurrentProfile();
  if (!profile) {
    return {
      response: Response.json({ error: "Inicia sesión para continuar." }, { status: 401 }),
    };
  }
  if (!profile.active) {
    return {
      response: Response.json({ error: "La cuenta está desactivada." }, { status: 403 }),
    };
  }
  if (administratorOnly && profile.role !== "administrator") {
    return {
      response: Response.json({ error: "Se requiere una cuenta administradora." }, { status: 403 }),
    };
  }

  return { profile };
}

export async function readMultipartFormData(request: Request) {
  if (!request.headers.get("content-type")?.includes("multipart/form-data")) {
    return {
      response: Response.json({ error: "El formato de la solicitud no es válido." }, { status: 400 }),
    };
  }

  try {
    return { formData: await request.formData() };
  } catch {
    return {
      response: Response.json({ error: "No se pudieron leer los datos enviados." }, { status: 400 }),
    };
  }
}
