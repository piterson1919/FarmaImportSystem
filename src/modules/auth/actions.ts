"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getRegistrationErrorKey } from "@/modules/auth/errors";
import { loginSchema, registrationSchema } from "@/modules/auth/validation";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

function formValues(formData: FormData) {
  return {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
}

function validationErrorCode(field: PropertyKey | undefined) {
  if (field === "email") return "correo";
  if (field === "password") return "contrasena";
  if (field === "fullName") return "nombre";
  if (field === "nationalId") return "cedula";
  return "datos";
}

export async function loginAction(formData: FormData) {
  const parsed = loginSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    redirect(`/login?error=${validationErrorCode(parsed.error.issues[0]?.path[0])}`);
  }
  if (!isSupabaseConfigured()) redirect("/login?error=configuration");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) redirect("/login?error=credenciales");
  if (!data.user) redirect("/login?error=credenciales");

  const profile = await prisma.profile.findUnique({ where: { id: data.user.id } });
  if (!profile?.active) {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) throw new Error(`Could not sign out inactive user: ${signOutError.message}`);
    redirect("/login?error=inactivo");
  }

  redirect("/dashboard");
}

export async function registerAction(formData: FormData) {
  const parsed = registrationSchema.safeParse({
    ...formValues(formData),
    fullName: String(formData.get("fullName") ?? ""),
    nationalId: String(formData.get("nationalId") ?? ""),
  });
  if (!parsed.success) {
    redirect(`/registro?error=${validationErrorCode(parsed.error.issues[0]?.path[0])}`);
  }
  if (!isSupabaseConfigured()) redirect("/registro?error=configuration");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName, national_id: parsed.data.nationalId },
    },
  });
  if (error) {
    redirect(`/registro?error=${getRegistrationErrorKey(error.code)}`);
  }

  redirect("/login?registered=1");
}

export async function logoutAction() {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(`Could not sign out: ${error.message}`);
  redirect("/login");
}
