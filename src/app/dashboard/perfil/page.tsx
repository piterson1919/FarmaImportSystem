import { DashboardMutationForm } from "@/components/dashboard-mutation-form";
import { requireUser } from "@/lib/auth";
import { Field } from "@/components/ui";

export default async function ProfilePage() {
  const profile = await requireUser();
  return (
    <section className="mx-auto max-w-2xl">
      <div className="mb-7">
        <p className="text-sm font-bold uppercase tracking-widest text-accent">Cuenta</p>
        <h1 className="mt-2 text-3xl font-black text-ink">Mi perfil</h1>
      </div>
      <div className="rounded-2xl bg-white p-7 shadow-panel sm:p-9">
        <DashboardMutationForm
          endpoint="/api/dashboard/profile"
          method="PATCH"
          className="grid gap-5"
          buttonClassName="justify-self-start"
          submitLabel="Guardar cambios"
        >
          <Field label="Nombre completo" name="fullName" defaultValue={profile.fullName} />
          <Field label="Cédula" name="nationalId" defaultValue={profile.nationalId} />
          <label className="grid gap-2 text-sm font-semibold text-ink">
            Correo electrónico
            <input value={profile.email ?? ""} type="email" readOnly />
          </label>
          <label className="grid gap-2 text-sm font-semibold text-ink">
            Rol
            <input value={profile.role === "administrator" ? "Administrador" : "Vendedor"} readOnly />
          </label>
        </DashboardMutationForm>
      </div>
    </section>
  );
}
