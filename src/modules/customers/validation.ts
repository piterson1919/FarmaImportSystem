import { z } from "zod";

const customerFields = {
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres.").max(200, "El nombre no puede superar 200 caracteres."),
  rif: z.string().trim().toUpperCase()
    .regex(/^[VEPG]-[0-9]{6,9}(-[0-9])?$/, "Ingresa una cédula o RIF válido, por ejemplo V-12345678."),
  address: z.string().trim().max(1000, "La dirección no puede superar 1000 caracteres.")
    .transform((value) => value || null),
  phone: z.string().trim().max(20, "El teléfono no puede superar 20 caracteres.")
    .transform((value) => value || null),
  email: z.string().trim().max(100, "El correo no puede superar 100 caracteres.")
    .refine((value) => !value || z.email().safeParse(value).success, "Ingresa un correo válido.")
    .transform((value) => value || null),
};

export const customerCreateSchema = z.object(customerFields);
export const customerUpdateSchema = z.object(customerFields).partial();
