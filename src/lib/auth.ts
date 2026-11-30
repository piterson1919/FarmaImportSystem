import "server-only";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function getCurrentProfile() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  return prisma.profile.findUnique({ where: { id: user.id } });
}

export async function requireUser() {
  if (!isSupabaseConfigured()) redirect("/login?error=configuration");
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (!profile.active) redirect("/login?error=inactivo");
  return profile;
}

export async function requireAdministrator() {
  const profile = await requireUser();
  if (profile.role !== "administrator") redirect("/dashboard");
  return profile;
}
