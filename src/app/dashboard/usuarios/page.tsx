import { requireAdministrator } from "@/lib/auth";
import { listUsers } from "@/modules/users/repository";
import { DashboardMutationForm } from "@/components/dashboard-mutation-form";

export default async function UsersPage() {
  await requireAdministrator();
  const users = await listUsers();
  return (
    <section>
      <div className="mb-7">
        <p className="text-sm font-bold uppercase tracking-widest text-accent">Administración</p>
        <h1 className="mt-2 text-3xl font-black text-ink">Gestión de usuarios</h1>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-panel">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-ink text-white">
            <tr>{["Usuario", "Cédula", "Rol", "Estado", "Acciones"].map((label) => <th key={label} className="px-5 py-4 font-semibold">{label}</th>)}</tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-slate-100 last:border-0">
                <td className="px-5 py-4"><p className="font-bold text-ink">{user.fullName}</p><p className="text-xs text-slate-500">{user.email}</p></td>
                <td className="px-5 py-4">{user.nationalId ?? "—"}</td>
                <td colSpan={3} className="px-5 py-3">
                  <DashboardMutationForm
                    endpoint={`/api/dashboard/users/${user.id}`}
                    method="PATCH"
                    className="flex items-center gap-3"
                    buttonClassName="px-4 py-2 text-xs"
                    submitLabel="Guardar"
                  >
                    <input type="hidden" name="userId" value={user.id} />
                    <select aria-label={`Rol de ${user.fullName}`} name="role" defaultValue={user.role} className="max-w-44">
                      <option value="administrator">Administrador</option>
                      <option value="cashier">Vendedor</option>
                    </select>
                    <select aria-label={`Estado de ${user.fullName}`} name="active" defaultValue={String(user.active)} className="max-w-36">
                      <option value="true">Activo</option>
                      <option value="false">Inactivo</option>
                    </select>
                  </DashboardMutationForm>
                </td>
              </tr>
            ))}
            {users.length === 0 && <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">Aún no hay usuarios registrados.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
