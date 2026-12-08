import Link from "next/link";
import { SaleCancellationButton } from "@/components/sales/sale-cancellation-button";
import type { SaleSummary } from "@/modules/sales/types";

const moneyFormatter = new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const paymentLabels: Record<string, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  pago_movil: "Pago móvil",
  punto_de_venta: "Punto de venta",
};

export function SaleCard({
  sale,
  isAdministrator,
  onChanged,
}: {
  sale: SaleSummary;
  isAdministrator: boolean;
  onChanged?: () => void;
}) {
  return (
    <article className="group rounded-2xl bg-white p-5 shadow-panel transition hover:-translate-y-1 hover:shadow-raised">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Factura</p>
          <h2 className="mt-1 break-all text-lg font-black text-ink">{sale.invoiceNumber}</h2>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${sale.state === "completada" ? "bg-teal-50 text-teal-800" : "bg-red-50 text-red-700"}`}>
          {sale.state === "completada" ? "Completada" : "Anulada"}
        </span>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
        <div className="col-span-2">
          <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Cliente</dt>
          <dd className="mt-1 break-words font-semibold text-ink">{sale.customerName} <span className="font-normal text-slate-500">· {sale.customerRif}</span></dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Fecha</dt>
          <dd className="mt-1 text-slate-700">{new Date(sale.createdAt).toLocaleString("es-VE", { dateStyle: "medium", timeStyle: "short" })}</dd>
        </div>
        {isAdministrator && (
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Vendedor</dt>
            <dd className="mt-1 break-words text-slate-700">{sale.sellerName}</dd>
          </div>
        )}
        <div>
          <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Pago</dt>
          <dd className="mt-1 text-slate-700">{paymentLabels[sale.paymentMethod] ?? sale.paymentMethod}</dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Artículos</dt>
          <dd className="mt-1 text-slate-700">{sale.itemCount}</dd>
        </div>
      </dl>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-xs font-bold uppercase tracking-wide text-slate-400">Total</span>
        <span className="text-xl font-black text-royal">Bs. {moneyFormatter.format(Number(sale.total))}</span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <Link href={`/dashboard/ventas/${sale.id}`} className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-royal hover:bg-blue-100">Consultar</Link>
        {sale.state === "completada" && <SaleCancellationButton saleId={sale.id} invoiceNumber={sale.invoiceNumber} onCanceled={onChanged} />}
      </div>
    </article>
  );
}
