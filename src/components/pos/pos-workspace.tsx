"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { requestDashboardApi } from "@/components/products/api-client";

type PosProduct = { id: string; code: string; name: string; unitPrice: string; stock: number };
type PosCustomer = { id: string; name: string; rif: string };
type CartItem = { product: PosProduct; quantity: number };
type CatalogResult = { products: PosProduct[]; customers: PosCustomer[]; vatRate: string; error?: string };

const paymentOptions = [
  { value: "efectivo", label: "Efectivo" },
  { value: "transferencia", label: "Transferencia" },
  { value: "pago_movil", label: "Pago móvil" },
  { value: "punto_de_venta", label: "Punto de venta" },
];
const numberFormatter = new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatMoney = (value: number) => `Bs. ${numberFormatter.format(value)}`;

export function PosWorkspace() {
  const router = useRouter();
  const [productSearch, setProductSearch] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [products, setProducts] = useState<PosProduct[]>([]);
  const [customers, setCustomers] = useState<PosCustomer[]>([]);
  const [vatRate, setVatRate] = useState(0);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState<PosCustomer | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("efectivo");
  const [observations, setObservations] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ products: productSearch, clients: customerSearch });
      try {
        const { response, payload } = await requestDashboardApi<CatalogResult>(
          `/api/dashboard/pos/catalog?${params}`,
          { method: "GET", signal: controller.signal },
        );
        if (payload && Array.isArray(payload.products)) {
          setProducts(payload.products);
          setVatRate(Number(payload.vatRate));
        }
        if (payload && Array.isArray(payload.customers)) setCustomers(payload.customers);
        if (!response.ok || !payload || !Array.isArray(payload.products) || !Array.isArray(payload.customers)) {
          setError(payload?.error ?? "No se pudo cargar el catálogo de venta.");
          return;
        }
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
  }, [productSearch, customerSearch]);

  const subtotal = useMemo(
    () => cart.reduce((total, item) => total + Math.round(Number(item.product.unitPrice) * item.quantity * 100), 0) / 100,
    [cart],
  );
  const vatAmount = Math.round(subtotal * vatRate) / 100;
  const total = subtotal + vatAmount;

  function addProduct(product: PosProduct) {
    setCart((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return current;
        return current.map((item) => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...current, { product, quantity: 1 }];
    });
  }

  function updateQuantity(productId: string, quantity: number) {
    if (quantity < 1) {
      setCart((current) => current.filter((item) => item.product.id !== productId));
      return;
    }
    setCart((current) => current.map((item) => item.product.id === productId
      ? { ...item, quantity: Math.min(quantity, item.product.stock) }
      : item));
  }

  async function completeSale() {
    if (!customer) {
      setError("Selecciona el cliente de esta venta.");
      return;
    }
    if (!cart.length) {
      setError("Agrega al menos un producto al carrito.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const { response, payload } = await requestDashboardApi(
        "/api/dashboard/sales",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerId: customer.id,
            paymentMethod,
            observations,
            items: cart.map(({ product, quantity }) => ({ productId: product.id, quantity })),
          }),
        },
      );
      if (!response.ok || !payload?.id) {
        setError(payload?.error ?? "No se pudo registrar la venta.");
        return;
      }
      router.push(`/dashboard/ventas/${payload.id}`);
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section>
      <div className="mb-7">
        <p className="text-sm font-bold uppercase tracking-widest text-accent">Caja</p>
        <h1 className="mt-2 text-3xl font-black text-ink">Punto de venta</h1>
        <p className="mt-2 text-sm text-slate-500">Busca productos, asigna el cliente y confirma el pago.</p>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.8fr)]">
        <section className="rounded-2xl bg-white p-5 shadow-panel sm:p-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-ink">Productos disponibles</h2>
              <p className="mt-1 text-sm text-slate-500">El precio y el stock se validan nuevamente al registrar la venta.</p>
            </div>
          </div>
          <label className="mb-4 block text-sm font-semibold text-ink">
            <span className="sr-only">Buscar productos</span>
            <input type="search" maxLength={100} value={productSearch} placeholder="Buscar por nombre o SKU..." onChange={(event) => setProductSearch(event.currentTarget.value)} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            {loading && !products.length ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 sm:col-span-2">Cargando catálogo...</p>
            ) : products.length ? products.map((product) => {
              const quantity = cart.find((item) => item.product.id === product.id)?.quantity ?? 0;
              return (
                <article key={product.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-accent">{product.code}</p>
                    <h3 className="mt-1 break-words font-bold text-ink">{product.name}</h3>
                    <p className="mt-1 text-sm font-semibold text-slate-700">{formatMoney(Number(product.unitPrice))}</p>
                    <p className={`mt-1 text-xs ${product.stock <= 5 ? "font-bold text-amber-700" : "text-slate-500"}`}>{product.stock} disponibles</p>
                  </div>
                  <button type="button" disabled={quantity >= product.stock} onClick={() => addProduct(product)} className="shrink-0 rounded-lg bg-blue-50 px-3 py-2 text-sm font-bold text-royal hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40">
                    {quantity ? `Agregar (${quantity})` : "Agregar"}
                  </button>
                </article>
              );
            }) : (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 sm:col-span-2">{productSearch ? "No hay productos disponibles que coincidan." : "No hay productos activos con stock."}</p>
            )}
          </div>
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-panel sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-ink">Carrito</h2>
              <p className="mt-1 text-sm text-slate-500">{cart.length} {cart.length === 1 ? "producto" : "productos"}</p>
            </div>
            <Link href="/dashboard/clientes" className="text-sm font-semibold text-royal hover:underline">Gestionar clientes</Link>
          </div>

          {customer ? (
            <div className="mb-3 flex items-center justify-between gap-3 rounded-lg bg-teal-50 px-3 py-2 text-sm">
              <p className="font-semibold text-teal-800">Cliente: {customer.name} · {customer.rif}</p>
              <button type="button" onClick={() => setCustomer(null)} className="shrink-0 font-semibold text-royal hover:underline">Cambiar</button>
            </div>
          ) : (
            <label className="mb-3 block text-sm font-semibold text-ink">
              Cliente
              <input
                type="search"
                maxLength={100}
                value={customerSearch}
                placeholder="Buscar por nombre o cédula/RIF..."
                onChange={(event) => setCustomerSearch(event.currentTarget.value)}
              />
            </label>
          )}
          {!customer && customerSearch && customers.length > 0 && (
            <div className="mb-4 max-h-40 overflow-auto rounded-xl border border-slate-200">
              {customers.map((option) => (
                <button key={option.id} type="button" onClick={() => { setCustomer(option); setCustomerSearch(""); }} className="block w-full border-b border-slate-100 px-3 py-2 text-left text-sm last:border-0 hover:bg-blue-50">
                  <span className="font-semibold text-ink">{option.name}</span><span className="ml-2 text-slate-500">{option.rif}</span>
                </button>
              ))}
            </div>
          )}
          {!customer && !customers.length && customerSearch && <p className="mb-4 text-sm text-slate-500">No encontramos clientes con esa búsqueda. <Link href="/dashboard/clientes" className="font-semibold text-royal hover:underline">Registrar cliente</Link></p>}

          <div className="mb-4 max-h-72 overflow-auto divide-y divide-slate-100">
            {cart.map(({ product, quantity }) => (
              <div key={product.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="break-words font-semibold text-ink">{product.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{formatMoney(Number(product.unitPrice))} c/u · {formatMoney(Number(product.unitPrice) * quantity)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button type="button" aria-label={`Disminuir cantidad de ${product.name}`} onClick={() => updateQuantity(product.id, quantity - 1)} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 font-bold text-ink hover:bg-slate-50">−</button>
                  <span className="w-6 text-center text-sm font-bold">{quantity}</span>
                  <button type="button" aria-label={`Aumentar cantidad de ${product.name}`} disabled={quantity >= product.stock} onClick={() => updateQuantity(product.id, quantity + 1)} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 font-bold text-ink hover:bg-slate-50 disabled:opacity-40">+</button>
                  <button type="button" aria-label={`Eliminar ${product.name} del carrito`} onClick={() => updateQuantity(product.id, 0)} className="ml-1 text-sm font-semibold text-red-700 hover:underline">Quitar</button>
                </div>
              </div>
            ))}
            {!cart.length && <p className="py-8 text-center text-sm text-slate-500">Agrega productos para iniciar la venta.</p>}
          </div>

          <div className="grid gap-4 border-t border-slate-200 pt-4">
            <label className="grid gap-2 text-sm font-semibold text-ink">
              Método de pago
              <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.currentTarget.value)}>
                {paymentOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-semibold text-ink">
              Observaciones (opcional)
              <textarea rows={2} maxLength={1000} value={observations} onChange={(event) => setObservations(event.currentTarget.value)} />
            </label>
          </div>

          <dl className="mt-5 grid gap-2 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd className="font-semibold text-ink">{formatMoney(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">IVA ({numberFormatter.format(vatRate)}%)</dt><dd className="font-semibold text-ink">{formatMoney(vatAmount)}</dd></div>
            <div className="flex justify-between border-t border-slate-100 pt-3 text-lg"><dt className="font-black text-ink">Total</dt><dd className="font-black text-royal">{formatMoney(total)}</dd></div>
          </dl>
          <button type="button" disabled={pending || loading || !cart.length || !customer} onClick={() => void completeSale()} className="mt-5 w-full rounded-xl bg-royal px-5 py-3 font-bold text-white shadow-raised transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-50">
            {pending ? "Registrando venta..." : "Confirmar venta"}
          </button>
          <p className="mt-3 text-center text-xs text-slate-500">La venta, el descuento de stock y la facturación se guardan en una sola transacción.</p>
        </section>
      </div>
    </section>
  );
}
