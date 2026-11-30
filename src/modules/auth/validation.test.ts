import { describe, expect, it } from "vitest";
import { getRegistrationErrorKey } from "./errors";
import {
  getAuthFieldError,
  loginSchema,
  nationalIdSchema,
  registrationSchema,
} from "./validation";

describe("authentication validation", () => {
  it("rejects malformed or oversized login values", () => {
    expect(loginSchema.safeParse({ email: "not-an-email", password: "12345678" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.com", password: "x".repeat(73) }).success).toBe(false);
  });

  it("accepts a valid registration and rejects missing identity data", () => {
    const valid = { fullName: "Ana Pérez", nationalId: "V-1234567", email: "ana@example.com", password: "secret123" };
    expect(registrationSchema.safeParse(valid).success).toBe(true);
    expect(registrationSchema.safeParse({ ...valid, nationalId: "" }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...valid, fullName: "A" }).success).toBe(false);
  });

  it("rejects injection-like characters and excessive national ID lengths", () => {
    expect(nationalIdSchema.safeParse("12345';--").success).toBe(false);
    expect(nationalIdSchema.safeParse("1".repeat(13)).success).toBe(false);
  });

  it("explains invalid values for individual authentication fields", () => {
    expect(getAuthFieldError("email", "no-es-correo")).toContain("correo válido");
    expect(getAuthFieldError("nationalId", "12345/67")).toContain("caracteres especiales");
    expect(getAuthFieldError("password", "123")).toContain("8 caracteres");
    expect(getAuthFieldError("email", "ana@example.com")).toBeUndefined();
  });

  it("maps Supabase registration failures to specific user-facing errors", () => {
    expect(getRegistrationErrorKey("weak_password")).toBe("contrasena_debil");
    expect(getRegistrationErrorKey("user_already_exists")).toBe("cuenta_existente");
    expect(getRegistrationErrorKey("over_email_send_rate_limit")).toBe("limite_correo");
    expect(getRegistrationErrorKey("over_request_rate_limit")).toBe("limite_solicitudes");
    expect(getRegistrationErrorKey("unknown_error")).toBe("registro");
  });
});
