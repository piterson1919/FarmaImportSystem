import Link from "next/link";
import { AuthField } from "@/components/auth-field";
import { Button } from "@/components/ui";
import { loginAction, registerAction } from "@/modules/auth/actions";

const authErrorMessages: Record<string, string> = {
  datos: "Revisa los datos ingresados.",
  nombre: "Revisa el nombre completo.",
  cedula: "Revisa la cédula. Usa solo letras, números y guiones.",
  correo: "Revisa el formato del correo electrónico.",
  contrasena: "Revisa la contraseña. Debe tener entre 8 y 72 caracteres.",
  contrasena_debil: "Supabase considera débil esta contraseña. Prueba una más larga y menos predecible.",
  cuenta_existente: "Ese correo ya está asociado a una cuenta. Prueba iniciar sesión.",
  correo_no_autorizado: "Este correo no está habilitado para registrarse. Contacta al administrador.",
  limite_correo: "Supabase limitó temporalmente los correos de confirmación. Reiniciar la app no restablece ese límite; espera antes de volver a solicitar un correo o revisa si ya tienes una cuenta.",
  limite_solicitudes: "Supabase limitó temporalmente las solicitudes de registro. Espera antes de volver a intentarlo; reiniciar la app no restablece ese límite.",
  registro_deshabilitado: "El registro está deshabilitado en Supabase. Contacta al administrador.",
  credenciales: "El correo o la contraseña son incorrectos. Verifica ambos e inténtalo de nuevo.",
  registro: "No se pudo crear la cuenta. Verifica el correo y, si ya tienes una cuenta, inicia sesión.",
};

export function AuthForm({
  mode,
  error,
  registered,
}: {
  mode: "login" | "register";
  error?: string;
  registered?: string;
}) {
  const isRegister = mode === "register";
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-white bg-white/90 p-8 shadow-panel sm:p-10">
        <div className="mb-8">
          <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-royal font-black text-white shadow-raised">F</div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-accent">FarmaImport</p>
          <h1 className="mt-2 text-3xl font-black text-ink">{isRegister ? "Crear cuenta" : "Bienvenido"}</h1>
          <p className="mt-2 text-sm text-slate-500">{isRegister ? "Registra tus datos para solicitar acceso." : "Ingresa tus credenciales para continuar."}</p>
        </div>
        {error && (
          <div className="mb-4">
            {error === "configuration" ? (
              <p role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Supabase aún no está configurado. Completa las variables de entorno indicadas en el README y reinicia la aplicación.
              </p>
            ) : error === "inactivo" ? (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Esta cuenta está desactivada. Contacta al administrador.</p>
            ) : (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {authErrorMessages[error] ?? "No se pudo completar la operación. Revisa los datos e inténtalo de nuevo."}
              </p>
            )}
          </div>
        )}
        {registered && <p role="status" className="mb-4 rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-800">Cuenta creada. Ya puedes iniciar sesión.</p>}
        <form action={isRegister ? registerAction : loginAction} className="grid gap-4">
          {isRegister && <AuthField label="Nombre completo" name="fullName" maxLength={100} autoComplete="name" />}
          {isRegister && <AuthField label="Cédula" name="nationalId" maxLength={12} autoComplete="off" />}
          <AuthField label="Correo electrónico" name="email" type="email" maxLength={254} autoComplete="email" />
          <AuthField
            label="Contraseña"
            name="password"
            type="password"
            maxLength={72}
            autoComplete={isRegister ? "new-password" : "current-password"}
          />
          <Button className="mt-2 w-full">{isRegister ? "Registrarme como vendedor" : "Iniciar sesión"}</Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">
          {isRegister ? "¿Ya tienes una cuenta? " : "¿No tienes una cuenta? "}
          <Link className="font-bold text-royal hover:text-accent" href={isRegister ? "/login" : "/registro"}>
            {isRegister ? "Inicia sesión" : "Regístrate"}
          </Link>
        </p>
      </section>
    </main>
  );
}
