"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui";

type MutationResult = {
  kind: "success" | "error";
  message: string;
};

export function DashboardMutationForm({
  endpoint,
  method = "POST",
  children,
  className,
  buttonClassName,
  submitLabel,
  onSuccess,
  resetOnSuccess = false,
  refreshOnSuccess = true,
}: {
  endpoint: string;
  method?: "POST" | "PATCH" | "PUT";
  children: ReactNode;
  className: string;
  buttonClassName?: string;
  submitLabel: string;
  onSuccess?: (result: { id?: string; message?: string }) => void;
  resetOnSuccess?: boolean;
  refreshOnSuccess?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<MutationResult>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    setPending(true);
    setResult(undefined);
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method,
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
    } catch {
      setResult({
        kind: "error",
        message: "No se pudo conectar con el servidor.",
      });
      setPending(false);
      return;
    }

    let payload: { error?: string; id?: string; message?: string };
    try {
      payload = await response.json();
    } catch {
      setResult({
        kind: "error",
        message: "El servidor devolvió una respuesta no válida.",
      });
      setPending(false);
      return;
    }

    setResult({
      kind: response.ok ? "success" : "error",
      message: `${response.ok
        ? payload.message ?? "La operación se completó."
        : payload.error ?? "No se pudo completar la operación."}`,
    });
    setPending(false);
    if (response.ok) {
      if (resetOnSuccess) form.reset();
      onSuccess?.({ id: payload.id, message: payload.message });
      if (refreshOnSuccess) router.refresh();
    }
  }

  return (
    <div>
      <form onSubmit={submit} className={className}>
        {children}
        <Button type="submit" disabled={pending} className={buttonClassName}>
          {pending ? "Guardando..." : submitLabel}
        </Button>
      </form>
      {result && (
        <p
          role={result.kind === "error" ? "alert" : "status"}
          className={`mt-2 text-xs ${result.kind === "error" ? "text-red-700" : "text-teal-800"}`}
        >
          {result.message}
        </p>
      )}
    </div>
  );
}
