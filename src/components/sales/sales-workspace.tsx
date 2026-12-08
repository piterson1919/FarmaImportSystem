"use client";

import { useEffect, useState } from "react";
import { requestDashboardApi } from "@/components/products/api-client";
import { SaleCard } from "@/components/sales/sale-card";
import type { SaleListResult } from "@/modules/sales/types";

export function SalesWorkspace({ isAdministrator }: { isAdministrator: boolean }) {
  const [result, setResult] = useState<SaleListResult | null>(null);
  const [search, setSearch] = useState("");
  const [customer, setCustomer] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [seller, setSeller] = useState("");
  const [state, setState] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page: String(page) });
      if (search.trim()) params.set("search", search.trim());
      if (customer.trim()) params.set("customer", customer.trim());
      if (from) params.set("from", new Date(`${from}T00:00:00`).toISOString());
      if (to) {
        const before = new Date(`${to}T00:00:00`);
        before.setDate(before.getDate() + 1);
        params.set("before", before.toISOString());
      }
      if (seller) params.set("seller", seller);
      if (state) params.set("state", state);
      try {
        const { response, payload } = await requestDashboardApi<SaleListResult & { error?: string }>(
          `/api/dashboard/sales?${params}`,
          { method: "GET", signal: controller.signal },
        );
        if (!response.ok || !payload || !Array.isArray(payload.sales)) {
          setError(payload?.error ?? "No se pudo cargar el historial.");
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
  }, [search, customer, from, to, seller, state, page, refresh]);

  const pageCount = Math.max(result?.totalPages ?? 0, 1);
  function resetPage(action: () => void) {
    action();
    setPage(1);
  }

  return (
    <section>
      <div className="mb-7">
        <p className="text-sm font-bold uppercase tracking-widest text-accent">Facturación</p>
        <h1 className="mt-2 text-3xl font-black text-ink">Historial de ventas</h1>
        <p className="mt-2 text-sm text-slate-500">
          {isAdministrator ? "Consulta las ventas realizadas en el negocio." : "Este historial solo muestra las ventas que realizaste."}
        </p>
      </div>
      <section className="rounded-2xl bg-white p-5 shadow-panel sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-ink">Ventas registradas</h2>
            <p className="mt-1 text-sm text-slate-500">{result?.total ?? 0} ventas</p>
          </div>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-royal">{isAdministrator ? "Vista de administrador" : "Tus ventas"}</span>
        </div>
        <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold text-slate-600">
            Número o ID de venta
            <input type="search" maxLength={100} value={search} placeholder="FAC-000001" onChange={(event) => resetPage(() => setSearch(event.currentTarget.value))} />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-600">
            Cliente (nombre o RIF)
            <input type="search" maxLength={100} value={customer} placeholder="Buscar cliente..." onChange={(event) => resetPage(() => setCustomer(event.currentTarget.value))} />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-600">
            Estado
            <select value={state} onChange={(event) => resetPage(() => setState(event.currentTarget.value))}>
              <option value="">Todos los estados</option>
              <option value="completada">Completadas</option>
              <option value="anulada">Anuladas</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-600">
            Desde
            <input type="date" value={from} max={to || undefined} onChange={(event) => resetPage(() => setFrom(event.currentTarget.value))} />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-600">
            Hasta
            <input type="date" value={to} min={from || undefined} onChange={(event) => resetPage(() => setTo(event.currentTarget.value))} />
          </label>
          {isAdministrator && (
            <label className="grid gap-1 text-xs font-semibold text-slate-600">
              Vendedor
              <select value={seller} onChange={(event) => resetPage(() => setSeller(event.currentTarget.value))}>
                <option value="">Todos los vendedores</option>
                {(result?.sellers ?? []).map((option) => <option key={option.id} value={option.id}>{option.fullName}</option>)}
              </select>
            </label>
          )}
        </div>
        {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {loading && !result ? (
            <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500 sm:col-span-2 2xl:col-span-3">Cargando ventas...</p>
          ) : result?.sales.length ? result.sales.map((sale) => (
            <SaleCard key={sale.id} sale={sale} isAdministrator={isAdministrator} onChanged={() => setRefresh((value) => value + 1)} />
          )) : (
            <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500 sm:col-span-2 2xl:col-span-3">{search || customer || from || to || seller || state ? "No hay ventas que coincidan con los filtros." : "Todavía no hay ventas registradas."}</p>
          )}
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
          <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} className="font-semibold text-royal disabled:text-slate-300">Anterior</button>
          <span className="text-slate-500">Página {page} de {pageCount}</span>
          <button type="button" disabled={page >= pageCount || loading} onClick={() => setPage((value) => value + 1)} className="font-semibold text-royal disabled:text-slate-300">Siguiente</button>
        </div>
      </section>
    </section>
  );
}
