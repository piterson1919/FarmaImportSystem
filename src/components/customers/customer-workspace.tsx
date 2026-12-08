"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { requestDashboardApi } from "@/components/products/api-client";
import { CustomerCard } from "@/components/customers/customer-card";
import { CustomerEditor } from "@/components/customers/customer-editor";
import type { CustomerListResult, CustomerSummary } from "@/modules/customers/types";

export function CustomerWorkspace() {
  const [result, setResult] = useState<CustomerListResult | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"recent" | "name">("recent");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [editor, setEditor] = useState<CustomerSummary | null | undefined>(undefined);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ search, sort, page: String(page) });
      try {
        const { response, payload } = await requestDashboardApi<CustomerListResult & { error?: string }>(
          `/api/dashboard/clients?${params}`,
          { method: "GET", signal: controller.signal },
        );
        if (!response.ok || !payload || !Array.isArray(payload.customers)) {
          setError(payload?.error ?? "No se pudieron cargar los clientes.");
          return;
        }
        if (page > Math.max(payload.totalPages, 1)) {
          setPage(Math.max(payload.totalPages, 1));
          return;
        }
        setResult(payload);
      } catch {
        if (!controller.signal.aborted) setError("No se pudo conectar con el servidor.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search, sort, page, refresh]);

  function saved(message: string) {
    if (editor === null) {
      setSearch("");
      setSort("recent");
    }
    setEditor(undefined);
    setNotice(message);
    setPage(1);
    setRefresh((value) => value + 1);
  }

  const pageCount = Math.max(result?.totalPages ?? 0, 1);

  return (
    <section>
      {editor !== undefined ? (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-sm">
          <button type="button" onClick={() => setEditor(undefined)} className="rounded-lg px-3 py-2 font-semibold text-royal hover:bg-blue-50">Clientes</button>
          <span aria-hidden="true" className="text-slate-400">/</span>
          <span aria-current="page" className="rounded-lg bg-blue-50 px-3 py-2 font-semibold text-ink">{editor ? "Editar cliente" : "Nuevo cliente"}</span>
        </div>
      ) : (
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-accent">Directorio</p>
            <h1 className="mt-2 text-3xl font-black text-ink">Clientes</h1>
            <p className="mt-2 text-sm text-slate-500">Consulta los datos y la identificación fiscal de tus clientes.</p>
          </div>
          <Button type="button" onClick={() => { setNotice(""); setEditor(null); }}>Nuevo cliente</Button>
        </div>
      )}
      {notice && editor === undefined && <p role="status" className="mb-5 rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-800">{notice}</p>}

      {editor !== undefined ? (
        <CustomerEditor customer={editor ?? undefined} onClose={() => setEditor(undefined)} onSaved={saved} />
      ) : (
        <section className="rounded-2xl bg-white p-5 shadow-panel sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-ink">Clientes registrados</h2>
              <p className="mt-1 text-sm text-slate-500">{result?.total ?? 0} clientes</p>
            </div>
            <label className="min-w-44 text-sm font-semibold text-ink">
              <span className="sr-only">Ordenar clientes</span>
              <select value={sort} onChange={(event) => { setSort(event.currentTarget.value as "recent" | "name"); setPage(1); }}>
                <option value="recent">Más recientes</option>
                <option value="name">Nombre (A-Z)</option>
              </select>
            </label>
          </div>
          <label className="mb-4 block text-sm font-semibold text-ink">
            <span className="sr-only">Buscar clientes</span>
            <input type="search" value={search} maxLength={100} placeholder="Buscar por nombre, cédula/RIF, teléfono o correo..." onChange={(event) => { setSearch(event.currentTarget.value); setPage(1); }} />
          </label>
          {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {loading && !result ? (
              <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500 sm:col-span-2 2xl:col-span-3">Cargando clientes...</p>
            ) : result?.customers.length ? result.customers.map((customer) => (
              <CustomerCard key={customer.id} customer={customer} onEdit={() => { setNotice(""); setEditor(customer); }} onChanged={() => setRefresh((value) => value + 1)} />
            )) : (
              <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500 sm:col-span-2 2xl:col-span-3">{search ? "No hay clientes que coincidan con la búsqueda." : "Todavía no hay clientes registrados."}</p>
            )}
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
            <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} className="font-semibold text-royal disabled:text-slate-300">Anterior</button>
            <span className="text-slate-500">Página {page} de {pageCount}</span>
            <button type="button" disabled={page >= pageCount || loading} onClick={() => setPage((value) => value + 1)} className="font-semibold text-royal disabled:text-slate-300">Siguiente</button>
          </div>
        </section>
      )}
    </section>
  );
}
