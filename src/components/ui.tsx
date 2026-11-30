import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Button({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      className={`rounded-xl bg-royal px-5 py-3 font-semibold text-white shadow-raised transition hover:-translate-y-0.5 hover:bg-ink disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  name,
  type = "text",
  defaultValue,
  required = true,
  min,
  max,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number | null;
  required?: boolean;
  min?: string | number;
  max?: string | number;
}) {
  return (
    <label className="grid gap-2 text-sm font-semibold text-ink">
      {label}
      <input
        name={name}
        type={type}
        defaultValue={defaultValue ?? ""}
        required={required}
        min={min}
        max={max}
        minLength={type === "password" ? 8 : undefined}
        step={type === "number" ? "0.01" : undefined}
      />
    </label>
  );
}

export function Notice({ error, updated }: { error?: string; updated?: string }) {
  if (error) {
    const messages: Record<string, string> = {
      datos: "Revisa los datos ingresados.",
      cedula: "Esa cédula ya está registrada.",
      propia: "No puedes desactivar tu propio usuario.",
    };
    return <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{messages[error] ?? "No se pudo completar la operación."}</p>;
  }
  if (updated) return <p role="status" className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-800">Los cambios se guardaron correctamente.</p>;
  return null;
}
