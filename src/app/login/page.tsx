import { AuthForm } from "@/components/auth-form";

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; registered?: string }>;
}) {
  return searchParams.then(({ error: errorCode, registered }) => {
    const error = errorCode === "configuration"
      ? "configuration"
      : errorCode === "inactivo"
        ? "inactivo"
        : ["datos", "correo", "contrasena", "credenciales"].includes(errorCode ?? "")
          ? errorCode
          : errorCode
            ? "credenciales"
            : undefined;
    return <AuthForm mode="login" error= {error} registered={registered} />;
  });
}
