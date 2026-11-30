"use client";

import { useState } from "react";
import {
  getAuthFieldError,
  type AuthFieldName,
} from "@/modules/auth/validation";

export function AuthField({
  label,
  name,
  type = "text",
  maxLength,
  autoComplete,
}: {
  label: string;
  name: AuthFieldName;
  type?: string;
  maxLength: number;
  autoComplete: string;
}) {
  const [value, setValue] = useState("");
  const [touched, setTouched] = useState(false);
  const error = touched ? getAuthFieldError(name, value) : undefined;
  const errorId = `${name}-error`;

  return (
    <div className="grid gap-2 text-sm font-semibold text-ink">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        required
        maxLength={maxLength}
        minLength={name === "password" ? 8 : undefined}
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => setValue(event.currentTarget.value)}
        onBlur={() => setTouched(true)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
      />
      {error && (
        <p id={errorId} aria-live="polite" className="font-normal text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
