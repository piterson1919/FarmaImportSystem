"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { requestDashboardApi } from "@/components/products/api-client";

export function SaleCancellationButton({
  saleId,
  invoiceNumber,
  onCanceled,
}: {
  saleId: string;
  invoiceNumber: string;
  onCanceled?: () => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function cancelSale() {
    if (!window.confirm(`¿Anular la venta ${invoiceNumber}? El inventario se restaurará.`)) return;
    const reason = window.prompt("Motivo de anulación (opcional):");
    if (reason === null) return;
    setPending(true);
    setError("");
    try {
      const { response, payload } = await requestDashboardApi(
        `/api/dashboard/sales/${saleId}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason }),
        },
      );
      if (!response.ok) {
        setError(payload?.error ?? "No se pudo anular la venta.");
        return;
      }
      onCanceled?.();
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button type="button" disabled={pending} onClick={() => void cancelSale()} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">
        {pending ? "Anulando..." : "Anular venta"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
