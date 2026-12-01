"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { DashboardMutationForm } from "@/components/dashboard-mutation-form";
import { requestDashboardApi } from "@/components/products/api-client";
import type { CategorySummary } from "@/modules/products/types";

export function CategoryManager({
  categories,
  onChanged,
}: {
  categories: CategorySummary[];
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteMessage, setDeleteMessage] = useState("");
  const [deleteFailed, setDeleteFailed] = useState(false);

  async function removeCategory(category: CategorySummary) {
    if (!window.confirm(`¿Eliminar la categoría "${category.name}"?`)) return;
    setDeleteMessage("");
    setDeleteFailed(false);
    try {
      const { response, payload } = await requestDashboardApi(
        `/api/dashboard/categories/${category.id}`,
        { method: "DELETE" },
      );
      setDeleteMessage(
        `${response.ok
          ? payload?.message ?? "Categoría eliminada."
          : payload?.error ?? "No se pudo eliminar la categoría."}`,
      );
      setDeleteFailed(!response.ok);
      if (response.ok) onChanged();
    } catch {
      setDeleteMessage("No se pudo conectar con el servidor.");
      setDeleteFailed(true);
    }
  }

  return (
    <section className="rounded-2xl bg-white p-5 shadow-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-black text-ink">Categorías</h2>
          <p className="mt-1 text-sm text-slate-500">Organiza y administra el catálogo.</p>
        </div>
        <Button type="button" className="px-4 py-2 text-sm" onClick={() => setOpen((value) => !value)}>
          {open ? "Ocultar" : "Gestionar categorías"}
        </Button>
      </div>

      {open && (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div>
            <h3 className="mb-3 text-sm font-bold text-ink">Nueva categoría</h3>
            <DashboardMutationForm
              endpoint="/api/dashboard/categories"
              className="grid gap-3"
              submitLabel="Crear categoría"
              resetOnSuccess
              refreshOnSuccess={false}
              onSuccess={onChanged}
            >
              <label className="grid gap-2 text-sm font-semibold text-ink">
                Nombre
                <input name="name" required minLength={2} maxLength={100} />
              </label>
              <label className="grid gap-2 text-sm font-semibold text-ink">
                Descripción
                <textarea name="description" rows={2} maxLength={500} />
              </label>
            </DashboardMutationForm>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-ink">Categorías existentes</h3>
            {categories.length === 0 ? (
              <p className="text-sm text-slate-500">Todavía no hay categorías.</p>
            ) : (
              <ul className="grid gap-2">
                {categories.map((category) => (
                  <li key={category.id} className="rounded-xl border border-slate-200 p-3">
                    {editingId === category.id ? (
                      <DashboardMutationForm
                        endpoint={`/api/dashboard/categories/${category.id}`}
                        method="PATCH"
                        className="grid gap-3"
                        submitLabel="Guardar categoría"
                        refreshOnSuccess={false}
                        onSuccess={() => {
                          setEditingId(null);
                          onChanged();
                        }}
                      >
                        <label className="grid gap-2 text-sm font-semibold text-ink">
                          Nombre
                          <input name="name" required minLength={2} maxLength={100} defaultValue={category.name} />
                        </label>
                        <label className="grid gap-2 text-sm font-semibold text-ink">
                          Descripción
                          <textarea name="description" rows={2} maxLength={500} defaultValue={category.description ?? ""} />
                        </label>
                        <button type="button" className="justify-self-start text-sm text-slate-500 hover:text-ink" onClick={() => setEditingId(null)}>
                          Cancelar
                        </button>
                      </DashboardMutationForm>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-ink">{category.name}</p>
                          {category.description && <p className="mt-1 text-sm text-slate-500">{category.description}</p>}
                        </div>
                        <div className="flex gap-2">
                          <button type="button" className="text-sm font-semibold text-royal hover:underline" onClick={() => setEditingId(category.id)}>
                            Editar
                          </button>
                          <button type="button" className="text-sm font-semibold text-red-700 hover:underline" onClick={() => void removeCategory(category)}>
                            Eliminar
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {deleteMessage && (
              <p role={deleteFailed ? "alert" : "status"} className={`mt-3 text-sm ${deleteFailed ? "text-red-700" : "text-teal-800"}`}>
                {deleteMessage}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
