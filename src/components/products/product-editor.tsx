"use client";

import Image from "next/image";
import { useState } from "react";
import { DashboardMutationForm } from "@/components/dashboard-mutation-form";
import type { CategorySummary, ProductSummary } from "@/modules/products/types";

export function ProductEditor({
  product,
  categories,
  onClose,
  onSaved,
  onCategoryCreated,
}: {
  product?: ProductSummary;
  categories: CategorySummary[];
  onClose: () => void;
  onSaved: (message?: string) => void;
  onCategoryCreated: () => void;
}) {
  const isEditing = Boolean(product);
  const [hasNewImage, setHasNewImage] = useState(false);
  const [removeImage, setRemoveImage] = useState(false);
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
  const [showCategoryCreator, setShowCategoryCreator] = useState(false);

  return (
    <section aria-labelledby="product-editor-title" className="rounded-2xl bg-white p-5 shadow-panel sm:p-8">
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-accent">Formulario de producto</p>
          <h2 id="product-editor-title" className="mt-1 text-2xl font-black text-ink">
            {isEditing ? "Editar producto" : "Nuevo producto"}
          </h2>
          <p className="mt-2 text-sm text-slate-500">Completa los datos del producto y guárdalo en el catálogo.</p>
        </div>
        <button type="button" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50" onClick={onClose}>
          Volver al catálogo
        </button>
      </div>

      {product?.imageUrl && (
        <div className="mb-6 flex items-center gap-4 rounded-xl bg-slate-50 p-3">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-white">
            <Image src={product.imageUrl} alt={`Imagen de ${product.name}`} width={160} height={160} className="h-full w-full object-cover" />
          </div>
          <p className="text-sm font-medium text-slate-600">Imagen actual de {product.name}</p>
        </div>
      )}

      <DashboardMutationForm
        endpoint={product ? `/api/dashboard/products/${product.id}` : "/api/dashboard/products"}
        method={product ? "PATCH" : "POST"}
        className="grid gap-5"
        submitLabel={isEditing ? "Guardar cambios" : "Crear producto"}
        buttonClassName="mt-1 w-full justify-self-start sm:w-auto"
        refreshOnSuccess={false}
        onSuccess={({ message }) => onSaved(message)}
      >
        <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
          <h3 className="mb-4 font-bold text-ink">Información general</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-semibold text-ink">
              Nombre
              <input name="name" required minLength={2} maxLength={200} defaultValue={product?.name ?? ""} />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-ink">
              Código SKU
              <input name="code" required maxLength={20} pattern={"[A-Za-z0-9._\\-]+"} defaultValue={product?.code ?? ""} />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-ink">
              Categoría
              <select name="categoryId" value={categoryId} onChange={(event) => setCategoryId(event.currentTarget.value)}>
                <option value="">Sin categoría</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setShowCategoryCreator((open) => !open)}
                className="pb-2 text-sm font-semibold text-royal hover:underline"
              >
                {showCategoryCreator ? "Cancelar creación de categoría" : "+ Crear categoría"}
              </button>
            </div>
            <label className="grid gap-2 text-sm font-semibold text-ink">
              Precio unitario
              <input name="unitPrice" type="number" required min="0.01" step="0.01" defaultValue={product?.unitPrice ?? ""} />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-ink">
              Stock disponible
              <input name="stock" type="number" required min="0" step="1" defaultValue={product?.stock ?? 0} />
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
          <h3 className="mb-4 font-bold text-ink">Detalles e imagen</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-semibold text-ink sm:col-span-2">
              Descripción
              <textarea name="description" rows={3} maxLength={2000} defaultValue={product?.description ?? ""} />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-ink sm:col-span-2">
              Imagen del producto
              <input
                name="image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  const hasFile = Boolean(event.currentTarget.files?.length);
                  setHasNewImage(hasFile);
                  if (hasFile) setRemoveImage(false);
                }}
              />
              <span className="text-xs font-normal text-slate-500">JPG, PNG o WebP; máximo 5 MB.</span>
            </label>
          </div>
        </div>

        {product && (
          <div className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2 sm:p-5">
            <label className="grid gap-2 text-sm font-semibold text-ink">
              Estado
              <select name="active" defaultValue={String(product.active)}>
                <option value="true">Activo</option>
                <option value="false">Inactivo</option>
              </select>
            </label>
            {product.imageUrl && (
              <label className="flex items-center gap-2 self-end pb-3 text-sm text-slate-600">
                <input
                  name="removeImage"
                  type="checkbox"
                  value="true"
                  checked={removeImage}
                  disabled={hasNewImage}
                  onChange={(event) => setRemoveImage(event.currentTarget.checked)}
                  className="h-4 w-4"
                />
                Quitar imagen actual
              </label>
            )}
          </div>
        )}
        {!product && <input type="hidden" name="active" value="true" />}
      </DashboardMutationForm>

      {showCategoryCreator && (
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="mb-3 font-bold text-ink">Crear categoría</h3>
          <DashboardMutationForm
            endpoint="/api/dashboard/categories"
            className="grid gap-3"
            submitLabel="Crear y seleccionar"
            buttonClassName="justify-self-start"
            refreshOnSuccess={false}
            onSuccess={({ id }) => {
              if (!id) return;
              setCategoryId(id);
              setShowCategoryCreator(false);
              onCategoryCreated();
            }}
          >
            <label className="grid gap-2 text-sm font-semibold text-ink">
              Nombre de la categoría
              <input name="name" required minLength={2} maxLength={100} />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-ink">
              Descripción (opcional)
              <textarea name="description" rows={2} maxLength={500} />
            </label>
          </DashboardMutationForm>
        </div>
      )}
    </section>
  );
}
