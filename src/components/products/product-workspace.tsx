"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { CategoryManager } from "@/components/products/category-manager";
import { ProductDetails } from "@/components/products/product-details";
import { ProductEditor } from "@/components/products/product-editor";
import { requestDashboardApi } from "@/components/products/api-client";
import type { CategorySummary, ProductListResult, ProductSummary } from "@/modules/products/types";

export function ProductWorkspace() {
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [productRefresh, setProductRefresh] = useState(0);
  const [categoryRefresh, setCategoryRefresh] = useState(0);
  const [editor, setEditor] = useState<{ product?: ProductSummary } | null>(null);
  const [saveNotice, setSaveNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoadingProducts(true);
      setLoadError("");
      const params = new URLSearchParams({ search, page: String(page) });
      if (categoryId) params.set("category", categoryId);

      try {
        const { response, payload: result } = await requestDashboardApi<ProductListResult & { error?: string }>(
          `/api/dashboard/products?${params}`,
          {
            method: "GET",
            signal: controller.signal,
            headers: { Accept: "application/json" },
          },
        );
        if (!response.ok) {
          setLoadError(result?.error ?? "No se pudieron cargar los productos.");
          return;
        }
        if (!result || !Array.isArray(result.products) || typeof result.total !== "number") {
          setLoadError("El servidor devolvió datos de productos no válidos.");
          return;
        }

        const lastPage = Math.max(result.totalPages, 1);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setProducts(result.products);
        setTotal(result.total);
        setTotalPages(result.totalPages);
      } catch {
        if (!controller.signal.aborted) setLoadError("No se pudo conectar con el servidor.");
      } finally {
        if (!controller.signal.aborted) setLoadingProducts(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search, categoryId, page, productRefresh]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadCategories() {
      setLoadingCategories(true);
      setCategoryError("");
      try {
        const { response, payload: result } = await requestDashboardApi<{
          categories?: CategorySummary[];
          error?: string;
        }>("/api/dashboard/categories", {
          method: "GET",
          signal: controller.signal,
        });
        if (!response.ok || !result?.categories) {
          setCategoryError(result?.error ?? "No se pudieron cargar las categorías.");
          return;
        }
        setCategories(result.categories);
        setCategoryId((current) => current && !result.categories?.some((category) => category.id === current) ? "" : current);
      } catch {
        if (!controller.signal.aborted) setCategoryError("No se pudo conectar con el servidor.");
      } finally {
        if (!controller.signal.aborted) setLoadingCategories(false);
      }
    }

    void loadCategories();
    return () => controller.abort();
  }, [categoryRefresh]);

  const pageCount = Math.max(totalPages, 1);

  function refreshWorkspace() {
    setProductRefresh((value) => value + 1);
    setCategoryRefresh((value) => value + 1);
  }

  function saveProduct(message?: string) {
    setSaveNotice(message ?? "El producto se guardó correctamente.");
    if (!editor?.product) {
      setSearch("");
      setCategoryId("");
      setPage(1);
    }
    setEditor(null);
    setProductRefresh((value) => value + 1);
  }

  return (
    <section>
      {editor && (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => setEditor(null)}
            className="rounded-lg px-3 py-2 font-semibold text-royal hover:bg-blue-50"
          >
            Catálogo
          </button>
          <span aria-hidden="true" className="text-slate-400">/</span>
          <span aria-current="page" className="rounded-lg bg-blue-50 px-3 py-2 font-semibold text-ink">
            {editor.product ? "Editar producto" : "Nuevo producto"}
          </span>
        </div>
      )}

      {!editor && (
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-accent">Inventario</p>
            <h1 className="mt-2 text-3xl font-black text-ink">Productos</h1>
            <p className="mt-2 text-sm text-slate-500">Busca por nombre, categoría o código SKU.</p>
          </div>
          <Button
            type="button"
            onClick={() => {
              setSaveNotice("");
              setEditor({});
            }}
          >
            Nuevo producto
          </Button>
        </div>
      )}
      {saveNotice && !editor && <p role="status" className="mb-5 rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-800">{saveNotice}</p>}

      {editor ? (
        <ProductEditor
          product={editor.product}
          categories={categories}
          onClose={() => setEditor(null)}
          onSaved={saveProduct}
          onCategoryCreated={refreshWorkspace}
        />
      ) : (
        <>
          <section className="rounded-2xl bg-white p-5 shadow-panel sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-ink">Catálogo</h2>
                <p className="mt-1 text-sm text-slate-500">{total} productos</p>
              </div>
              <label className="min-w-44 text-sm font-semibold text-ink">
                <span className="sr-only">Filtrar por categoría</span>
                <select
                  value={categoryId}
                  onChange={(event) => {
                    setCategoryId(event.currentTarget.value);
                    setPage(1);
                  }}
                  disabled={loadingCategories}
                >
                  <option value="">Todas las categorías</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </label>
            </div>

            <label className="mb-4 block text-sm font-semibold text-ink">
              <span className="sr-only">Buscar productos</span>
              <input
                type="search"
                value={search}
                maxLength={100}
                placeholder="Buscar por nombre, categoría o SKU..."
                onChange={(event) => {
                  setSearch(event.currentTarget.value);
                  setPage(1);
                }}
              />
            </label>

            {categoryError && <p role="alert" className="mb-3 text-sm text-red-700">{categoryError}</p>}
            {loadError && <p role="alert" className="mb-3 text-sm text-red-700">{loadError}</p>}

            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
              {loadingProducts && products.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500 sm:col-span-2 2xl:col-span-3">Cargando productos...</p>
              ) : products.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500 sm:col-span-2 2xl:col-span-3">
                  {search || categoryId ? "No hay productos que coincidan con la búsqueda." : "Todavía no hay productos registrados."}
                </p>
              ) : products.map((product) => (
                <ProductDetails
                  key={product.id}
                  product={product}
                  onEdit={() => {
                    setSaveNotice("");
                    setEditor({ product });
                  }}
                  onChanged={refreshWorkspace}
                />
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
              <button type="button" disabled={page <= 1 || loadingProducts} onClick={() => setPage((value) => value - 1)} className="font-semibold text-royal disabled:text-slate-300">
                Anterior
              </button>
              <span className="text-slate-500">Página {page} de {pageCount}</span>
              <button type="button" disabled={page >= pageCount || loadingProducts} onClick={() => setPage((value) => value + 1)} className="font-semibold text-royal disabled:text-slate-300">
                Siguiente
              </button>
            </div>
          </section>

          <div className="mt-5">
            <CategoryManager categories={categories} onChanged={refreshWorkspace} />
          </div>
        </>
      )}
    </section>
  );
}
