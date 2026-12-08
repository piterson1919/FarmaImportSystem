import Link from "next/link";
import type { ReactNode } from "react";
import { logoutAction } from "@/modules/auth/actions";
import type { Profile } from "@prisma/client";
import { Clock } from "@/components/clock";

export function DashboardShell({ profile, children }: { profile: Profile; children: ReactNode }) {
  const initial = profile.fullName.trim().charAt(0).toUpperCase() || "?";
  const links = [
    { href: "/dashboard", label: "Inicio" },
    { href: "/dashboard/pos", label: "Punto de venta" },
    { href: "/dashboard/ventas", label: "Ventas" },
    { href: "/dashboard/clientes", label: "Clientes" },
    ...(profile.role === "administrator" ? [
      { href: "/dashboard/productos", label: "Productos" },
      { href: "/dashboard/usuarios", label: "Usuarios" },
      { href: "/dashboard/configuracion", label: "Configuración" },
    ] : []),
    { href: "/dashboard/perfil", label: "Mi perfil" },
  ];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <Link href="/dashboard" className="flex items-center gap-3 font-black text-ink">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-royal text-white shadow-raised">F</span>
            <span>FarmaImport</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            {links.map((link) => <Link key={link.href} href={link.href} className="rounded-lg px-3 py-2 text-slate-600 transition hover:bg-blue-50 hover:text-royal">{link.label}</Link>)}
          </nav>
          <div className="flex items-center gap-3">
            <Clock />
            <div className="grid h-10 w-10 place-items-center rounded-full bg-accent font-bold text-white" title={profile.fullName}>{initial}</div>
            <div className="hidden text-sm sm:block">
              <p className="max-w-40 truncate font-bold text-ink">{profile.fullName}</p>
              <p className="text-xs text-slate-500">{profile.role === "administrator" ? "Administrador" : "Vendedor"}</p>
            </div>
            <form action={logoutAction}><button className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-red-50 hover:text-red-700">Salir</button></form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-10">{children}</main>
    </div>
  );
}
