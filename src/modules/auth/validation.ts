import { z } from "zod";

export const fullNameSchema = z
  .string()
  .trim()
  .min(2, { error: "Ingresa al menos 2 caracteres." })
  .max(100, { error: "No puede superar 100 caracteres." });
export const emailSchema = z
  .string()
  .trim()
  .email({ error: "Ingresa un correo válido, por ejemplo nombre@dominio.com." })
  .max(254, { error: "El correo no puede superar 254 caracteres." });
export const passwordSchema = z
  .string()
  .min(8, { error: "La contraseña debe tener al menos 8 caracteres." })
  .max(72, { error: "La contraseña no puede superar 72 caracteres." });
export const nationalIdSchema = z
  .string()
  .trim()
  .min(5, { error: "La cédula debe tener al menos 5 caracteres." })
  .max(12, { error: "La cédula no puede superar 12 caracteres." })
  .regex(/^[A-Za-z0-9-]+$/, {
    error: "Usa solo letras, números y guiones; no se permiten espacios ni otros caracteres especiales.",
  });

const authFieldSchemas = {
  fullName: fullNameSchema,
  nationalId: nationalIdSchema,
  email: emailSchema,
  password: passwordSchema,
};

export type AuthFieldName = keyof typeof authFieldSchemas;

export function getAuthFieldError(name: AuthFieldName, value: string) {
  const parsed = authFieldSchemas[name].safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const registrationSchema = z.object({
  fullName: fullNameSchema,
  nationalId: nationalIdSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  nationalId: nationalIdSchema,
});
