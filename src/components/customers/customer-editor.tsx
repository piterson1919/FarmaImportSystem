"use client";

import { useState, type FormEvent } from "react";
import { requestDashboardApi } from "@/components/products/api-client";
import type { CustomerSummary } from "@/modules/customers/types";

export function CustomerEditor({
  customer,
  onClose,
  onSaved,
}: {
  customer?: CustomerSummary;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function saveCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    const body = Object.fromEntries(formData.entries());
    try {
      const { response, payload } = await requestDashboardApi(
        customer ? `/api/dashboard/clients/${customer.id}` : "/api/dashboard/clients",
        {
          method: customer ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (!response.ok) {
        setError(payload?.error ?? "No se pudieron guardar los datos del cliente.");
        return;
      }
      onSaved(payload?.message ?? "El cliente se guardó correctamente.");
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="customer-editor-title" className="rounded-2xl bg-white p-5 shadow-panel sm:p-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-accent">Directorio de clientes</p>
          <h2 id="customer-editor-title" className="mt-1 text-2xl font-black text-ink">{customer ? "Editar cliente" : "Registrar cliente"}</h2>
          <p className="mt-2 text-sm text-slate-500">Los datos fiscales registrados se conservarán como referencia en futuras facturas.</p>
        </div>
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">
          Volver a clientes
        </button>
      </div>

      <form onSubmit={(event) => void saveCustomer(event)} className="grid gap-5">
        <div className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2 sm:p-5">
          <label className="grid gap-2 text-sm font-semibold text-ink">
            Nombre o razón social
            <input name="name" required minLength={2} maxLength={200} defaultValue={customer?.name ?? ""} />
          </label>
          <label className="grid gap-2 text-sm font-semibold text-ink">
            Cédula o RIF
            <input name="rif" required maxLength={15} pattern="[VvEePpGg]-[0-9]{6,9}(-[0-9])?" placeholder="V-12345678" defaultValue={customer?.rif ?? ""} />
          </label>
          <label className="grid gap-2 text-sm font-semibold text-ink">
            Teléfono (opcional)
            <input name="phone" maxLength={20} defaultValue={customer?.phone ?? ""} />
          </label>
          <label className="grid gap-2 text-sm font-semibold text-ink">
            Correo electrónico (opcional)
            <input name="email" type="email" maxLength={100} defaultValue={customer?.email ?? ""} />
          </label>
          <label className="grid gap-2 text-sm font-semibold text-ink sm:col-span-2">
            Dirección (opcional)
            <textarea name="address" rows={3} maxLength={1000} defaultValue={customer?.address ?? ""} />
          </label>
        </div>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={pending} className="rounded-xl bg-royal px-5 py-3 font-semibold text-white shadow-raised transition hover:bg-ink disabled:opacity-50">
            {pending ? "Guardando..." : customer ? "Guardar cambios" : "Crear cliente"}
          </button>
          <button type="button" disabled={pending} onClick={onClose} className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-600 hover:bg-slate-50">
            Cancelar
          </button>
        </div>
      </form>
    </section>
  );
}
