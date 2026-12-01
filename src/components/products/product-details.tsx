"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui";
import { requestDashboardApi } from "@/components/products/api-client";
import type { ProductSummary } from "@/modules/products/types";

const priceFormatter = new Intl.NumberFormat("es-VE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function ProductDetails({
  product,
  onEdit,
  onChanged,
}: {
  product: ProductSummary;
  onEdit: () => void;
  onChanged: () => void;
}) {
  const [message, setMessage] = useState("");
  const [messageKind, setMessageKind] = useState<"success" | "error">("success");
  const [canDeactivate, setCanDeactivate] = useState(false);
  const [pending, setPending] = useState(false);

  async function removeProduct() {
    if (!window.confirm(`¿Eliminar "${product.name}"?`)) return;
    setPending(true);
    setMessage("");
    setMessageKind("success");
    setCanDeactivate(false);
    try {
      const { response, payload } = await requestDashboardApi(
        `/api/dashboard/products/${product.id}`,
        { method: "DELETE" },
      );
      setMessage(
        `${response.ok
          ? payload?.message ?? "Producto eliminado."
          : payload?.error ?? "No se pudo eliminar el producto."}`,
      );
      setMessageKind(response.ok ? "success" : "error");
      setCanDeactivate(response.status === 409 && payload?.code === "PRODUCT_HAS_SALES");
      if (response.ok) onChanged();
    } catch {
      setMessage("No se pudo conectar con el servidor.");
      setMessageKind("error");
    } finally {
      setPending(false);
    }
  }

  async function deactivateProduct() {
    setPending(true);
    setMessage("");
    setMessageKind("success");
    try {
      const formData = new FormData();
      formData.set("active", "false");
      const { response, payload } = await requestDashboardApi(
        `/api/dashboard/products/${product.id}`,
        { method: "PATCH", body: formData },
      );
      setMessage(
        `${response.ok
          ? payload?.message ?? "Producto desactivado."
          : payload?.error ?? "No se pudo desactivar el producto."}`,
      );
      setMessageKind(response.ok ? "success" : "error");
      if (response.ok) {
        setCanDeactivate(false);
        onChanged();
      }
    } catch {
      setMessage("No se pudo conectar con el servidor.");
      setMessageKind("error");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-panel">
      {product.imageUrl ? (
        <div className="h-40 w-full overflow-hidden bg-slate-100 sm:h-48">
          <Image src={product.imageUrl} alt={`Imagen de ${product.name}`} width={640} height={384} className="h-full w-full object-cover" />
        </div>
      ) : (
        <div className="grid h-40 w-full place-items-center bg-slate-100 text-sm text-slate-400 sm:h-48">
          Sin imagen
        </div>
      )}

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-accent">SKU {product.code}</p>
            <h2 className="mt-1 break-words text-xl font-black text-ink">{product.name}</h2>
          </div>
          {!product.active && <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">Inactivo</span>}
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-4">
          <div>
            <dt className="text-xs font-semibold uppercase text-slate-500">Precio unitario</dt>
            <dd className="mt-1 font-bold text-ink">{priceFormatter.format(Number(product.unitPrice))}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-slate-500">Stock</dt>
            <dd className={`mt-1 font-bold ${product.stock <= 5 ? "text-red-700" : "text-ink"}`}>
              {product.stock} unidades
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-slate-500">Categoría</dt>
            <dd className="mt-1 break-words font-semibold text-ink">{product.category?.name ?? "Sin categoría"}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-slate-500">Estado de inventario</dt>
            <dd className={`mt-1 font-semibold ${product.stock <= 5 ? "text-red-700" : "text-teal-800"}`}>
              {product.stock === 0 ? "Sin stock" : product.stock <= 5 ? "Stock bajo" : "Disponible"}
            </dd>
          </div>
        </dl>

        {product.description && <p className="mt-5 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{product.description}</p>}

        <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-5">
          <Button type="button" onClick={onEdit} className="px-4 py-2 text-sm">Editar</Button>
          <button
            type="button"
            disabled={pending}
            onClick={() => void removeProduct()}
            className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            Eliminar
          </button>
          {canDeactivate && (
            <button type="button" disabled={pending} onClick={() => void deactivateProduct()} className="rounded-xl border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50">
              Desactivar en su lugar
            </button>
          )}
        </div>
        {message && (
          <p role={messageKind === "error" ? "alert" : "status"} className={`mt-4 text-sm ${messageKind === "error" ? "text-red-700" : "text-teal-800"}`}>
            {message}
          </p>
        )}
      </div>
    </section>
  );
}
