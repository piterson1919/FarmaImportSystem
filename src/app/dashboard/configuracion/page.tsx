import { requireAdministrator } from "@/lib/auth";
import { getBusinessConfiguration } from "@/modules/business/repository";
import { Field } from "@/components/ui";
import { DashboardMutationForm } from "@/components/dashboard-mutation-form";

export default async function BusinessConfigurationPage() {
  await requireAdministrator();
  const configuration = await getBusinessConfiguration();
  return (
    <section className="mx-auto max-w-3xl">
      <div className="mb-7">
        <p className="text-sm font-bold uppercase tracking-widest text-accent">Administración</p>
        <h1 className="mt-2 text-3xl font-black text-ink">Configuración del negocio</h1>
        <p className="mt-2 text-slate-500">Datos fiscales usados por el sistema de facturación.</p>
      </div>
      <DashboardMutationForm
        endpoint="/api/dashboard/configuracion"
        method="PUT"
        className="grid gap-5 rounded-2xl bg-white p-7 shadow-panel sm:grid-cols-2 sm:p-9"
        buttonClassName="sm:col-span-2 sm:justify-self-start"
        submitLabel="Guardar configuración"
      >
        <Field label="Razón social" name="legalName" defaultValue={configuration?.legalName} />
        <Field label="RIF" name="taxId" defaultValue={configuration?.taxId} />
        <div className="sm:col-span-2"><Field label="Dirección fiscal" name="fiscalAddress" defaultValue={configuration?.fiscalAddress} /></div>
        <Field label="Teléfono" name="phone" defaultValue={configuration?.phone} required={false} />
        <Field label="Porcentaje de IVA" name="vatRate" type="number" defaultValue={configuration ? Number(configuration.vatRate) : 16} min="0" max="100" />
      </DashboardMutationForm>
    </section>
  );
}
