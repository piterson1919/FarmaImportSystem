import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getBusinessConfiguration } from "@/modules/business/repository";

export default async function DashboardPage() {
  const profile = await requireUser();
  const configuration = await getBusinessConfiguration();
  const cards = [
    { title: "Punto de venta", description: "Registra una venta, asigna el cliente y confirma el pago.", href: "/dashboard/pos", icon: "01" },
    { title: "Historial de ventas", description: "Consulta las operaciones registradas y su detalle.", href: "/dashboard/ventas", icon: "02" },
    { title: "Gestión de clientes", description: "Administra la información de clientes y datos fiscales.", href: "/dashboard/clientes", icon: "03" },
    ...(profile.role === "administrator" ? [
      { title: "Productos e inventario", description: "Administra productos, existencias y categorías.", href: "/dashboard/productos", icon: "04" },
      { title: "Gestión de usuarios", description: "Administra accesos, roles y estado de las cuentas.", href: "/dashboard/usuarios", icon: "05" },
      { title: "Datos fiscales", description: "Mantén actualizada la información legal del negocio.", href: "/dashboard/configuracion", icon: "06" },
    ] : []),
    { title: "Mi perfil", description: "Actualiza tu nombre y cédula.", href: "/dashboard/perfil", icon: profile.role === "administrator" ? "07" : "04" },
  ];
  return (
    <div>
      <div className="mb-9 rounded-3xl bg-gradient-to-br from-ink to-royal p-8 text-white shadow-raised sm:p-10">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-cyan-200">Panel de control</p>
        <h1 className="mt-3 text-3xl font-black sm:text-4xl">Hola, {profile.fullName}</h1>
        <p className="mt-3 max-w-xl text-blue-100">Bienvenido al sistema de facturación FarmaImport.</p>
        {!configuration && profile.role === "administrator" && <p className="mt-5 text-sm text-cyan-100">Completa los datos fiscales del negocio para comenzar.</p>}
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <Link key={card.href} href={card.href} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-panel transition hover:-translate-y-1">
            <span className="text-xs font-black tracking-widest text-accent">{card.icon}</span>
            <h2 className="mt-4 text-xl font-black text-ink group-hover:text-royal">{card.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{card.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
