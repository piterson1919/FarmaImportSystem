"use client";

import { useState } from "react";
import { requestDashboardApi } from "@/components/products/api-client";
import type { CustomerSummary } from "@/modules/customers/types";

export function CustomerCard({
  customer,
  onEdit,
  onChanged,
}: {
  customer: CustomerSummary;
  onEdit: () => void;
  onChanged: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);

  async function removeCustomer() {
    if (!window.confirm(`¿Eliminar al cliente "${customer.name}"?`)) return;
    setPending(true);
    setMessage("");
    try {
      const { response, payload } = await requestDashboardApi(
        `/api/dashboard/clients/${customer.id}`,
        { method: "DELETE" },
      );
      setMessage(payload?.message ?? payload?.error ?? "No se pudo completar la operación.");
      setHasError(!response.ok);
      if (response.ok) onChanged();
    } catch {
      setMessage("No se pudo conectar con el servidor.");
      setHasError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="group relative flex h-full flex-col rounded-2xl bg-white p-5 shadow-panel transition hover:-translate-y-1 hover:shadow-raised">
      <div className="flex items-start gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-lg font-black text-royal">
          {customer.name.trim().charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <h2 className="break-words text-lg font-black text-ink">{customer.name}</h2>
          <p className="mt-1 text-sm font-semibold text-accent">{customer.rif}</p>
        </div>
      </div>

      <dl className="mt-5 grid gap-3 text-sm">
        <div>
          <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Teléfono</dt>
          <dd className="mt-1 break-words text-slate-700">{customer.phone ?? "No registrado"}</dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Correo electrónico</dt>
          <dd className="mt-1 break-words text-slate-700">{customer.email ?? "No registrado"}</dd>
        </div>
        {customer.address && (
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Dirección</dt>
            <dd className="mt-1 whitespace-pre-wrap break-words text-slate-700">{customer.address}</dd>
          </div>
        )}
      </dl>

      <div className="mt-auto flex gap-2 border-t border-slate-100 pt-4 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <button type="button" onClick={onEdit} className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-royal hover:bg-blue-100">
          Editar
        </button>
        <button type="button" disabled={pending} onClick={() => void removeCustomer()} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">
          {pending ? "Eliminando..." : "Eliminar"}
        </button>
      </div>
      {message && <p role={hasError ? "alert" : "status"} className={`mt-3 text-sm ${hasError ? "text-red-700" : "text-teal-800"}`}>{message}</p>}
    </article>
  );
}
