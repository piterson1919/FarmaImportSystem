import Link from "next/link";
import { notFound } from "next/navigation";
import { SaleCancellationButton } from "@/components/sales/sale-cancellation-button";
import { requireUser } from "@/lib/auth";
import { getSaleForProfile } from "@/modules/sales/repository";

const moneyFormatter = new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const paymentLabels: Record<string, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  pago_movil: "Pago móvil",
  punto_de_venta: "Punto de venta",
};
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function SaleDetailsPage({ params }: { params: Promise<{ saleId: string }> }) {
  const { saleId } = await params;
  if (!uuidPattern.test(saleId)) notFound();
  const profile = await requireUser();
  const sale = await getSaleForProfile(saleId, profile);
  if (!sale) notFound();

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center gap-2 text-sm">
        <Link href="/dashboard/ventas" className="rounded-lg px-3 py-2 font-semibold text-royal hover:bg-blue-50">Historial de ventas</Link>
        <span aria-hidden="true" className="text-slate-400">/</span>
        <span aria-current="page" className="rounded-lg bg-blue-50 px-3 py-2 font-semibold text-ink">{sale.invoiceNumber}</span>
      </div>
      <article className="rounded-2xl bg-white p-5 shadow-panel sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-accent">Detalle de venta</p>
            <h1 className="mt-2 break-all text-3xl font-black text-ink">{sale.invoiceNumber}</h1>
            <p className="mt-2 text-sm text-slate-500">Control: {sale.controlNumber} · {sale.createdAt.toLocaleString("es-VE", { dateStyle: "long", timeStyle: "short" })}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-sm font-bold ${sale.state === "completada" ? "bg-teal-50 text-teal-800" : "bg-red-50 text-red-700"}`}>
              {sale.state === "completada" ? "Completada" : "Anulada"}
            </span>
            {sale.state === "completada" && <SaleCancellationButton saleId={sale.id} invoiceNumber={sale.invoiceNumber} />}
          </div>
        </div>

        <div className="grid gap-6 py-6 sm:grid-cols-2">
          <section>
            <h2 className="font-black text-ink">Cliente</h2>
            <p className="mt-2 font-semibold text-slate-700">{sale.customerName}</p>
            <p className="mt-1 text-sm text-slate-500">{sale.customerRif}</p>
            {sale.customerAddress && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-500">{sale.customerAddress}</p>}
          </section>
          <section>
            <h2 className="font-black text-ink">Venta</h2>
            <p className="mt-2 text-sm text-slate-700">Vendedor: <span className="font-semibold">{sale.seller.fullName}</span></p>
            <p className="mt-1 text-sm text-slate-700">Método de pago: <span className="font-semibold">{paymentLabels[sale.paymentMethod] ?? sale.paymentMethod}</span></p>
            {sale.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-500">{sale.notes}</p>}
          </section>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3 text-right">Precio</th>
                <th className="px-4 py-3 text-right">Cantidad</th>
                <th className="px-4 py-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {sale.details.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-semibold text-ink">{item.productName}</td>
                  <td className="px-4 py-3 text-right text-slate-600">Bs. {moneyFormatter.format(Number(item.unitPrice))}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{item.quantity}</td>
                  <td className="px-4 py-3 text-right font-semibold text-ink">Bs. {moneyFormatter.format(Number(item.subtotal))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="ml-auto mt-5 grid max-w-sm gap-2 text-sm">
          <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd className="font-semibold text-ink">Bs. {moneyFormatter.format(Number(sale.subtotal))}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">IVA ({moneyFormatter.format(Number(sale.vatRate))}%)</dt><dd className="font-semibold text-ink">Bs. {moneyFormatter.format(Number(sale.vatAmount))}</dd></div>
          <div className="flex justify-between border-t border-slate-200 pt-3 text-lg"><dt className="font-black text-ink">Total</dt><dd className="font-black text-royal">Bs. {moneyFormatter.format(Number(sale.total))}</dd></div>
        </dl>
        {sale.state === "anulada" && (
          <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">
            Venta anulada{sale.cancelledAt ? ` el ${sale.cancelledAt.toLocaleString("es-VE", { dateStyle: "medium", timeStyle: "short" })}` : ""}.
            {sale.cancellationReason ? ` Motivo: ${sale.cancellationReason}` : ""}
          </p>
        )}
        <p className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">
          Las ventas registradas no se editan ni eliminan físicamente. Para corregir una operación, se anula con trazabilidad y se restaura el stock.
        </p>
      </article>
    </section>
  );
}
