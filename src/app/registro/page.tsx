import { AuthForm } from "@/components/auth-form";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const error = [
    "configuration",
    "datos",
    "nombre",
    "cedula",
    "correo",
    "contrasena",
    "contrasena_debil",
    "cuenta_existente",
    "correo_no_autorizado",
    "limite_correo",
    "limite_solicitudes",
    "registro_deshabilitado",
    "registro",
  ]
    .includes(params.error ?? "")
    ? params.error
    : params.error
      ? "datos"
      : undefined;
  return <AuthForm mode="register" error={error} />;
}
