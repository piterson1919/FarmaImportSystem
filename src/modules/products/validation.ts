import { z } from "zod";

const codeSchema = z
  .string()
  .trim()
  .min(1, { error: "El código SKU es obligatorio." })
  .max(20, { error: "El código SKU no puede superar 20 caracteres." })
  .regex(/^[A-Za-z0-9._-]+$/, {
    error: "El SKU solo puede contener letras, números, puntos, guiones y guiones bajos.",
  })
  .transform((value) => value.toUpperCase());

const nameSchema = z
  .string()
  .trim()
  .min(2, { error: "El nombre debe tener al menos 2 caracteres." })
  .max(200, { error: "El nombre no puede superar 200 caracteres." });

const descriptionSchema = z
  .string()
  .trim()
  .max(2000, { error: "La descripción no puede superar 2000 caracteres." })
  .transform((value) => value || null);

const unitPriceSchema = z
  .string()
  .trim()
  .regex(/^\d{1,10}(?:\.\d{1,2})?$/, {
    error: "Ingresa un precio positivo con hasta 2 decimales.",
  })
  .refine((value) => Number(value) > 0, {
    error: "El precio unitario debe ser mayor que cero.",
  })
  .transform(Number);

const stockSchema = z
  .string()
  .trim()
  .regex(/^\d+$/, { error: "El stock debe ser un número entero igual o mayor que cero." })
  .transform(Number)
  .pipe(z.number().int().min(0).max(2_147_483_647, {
    error: "El stock supera el máximo permitido.",
  }));

const categoryIdSchema = z
  .union([z.literal(""), z.string().uuid()])
  .transform((value) => value || null);

const activeSchema = z.enum(["true", "false"]).transform((value) => value === "true");

const productFields = {
  code: codeSchema,
  name: nameSchema,
  description: descriptionSchema,
  unitPrice: unitPriceSchema,
  stock: stockSchema,
  categoryId: categoryIdSchema,
  active: activeSchema,
};

export const productCreateSchema = z.object(productFields);
export const productUpdateSchema = z.object(productFields).partial();

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: "La categoría debe tener al menos 2 caracteres." })
    .max(100, { error: "La categoría no puede superar 100 caracteres." }),
  description: z
    .string()
    .trim()
    .max(500, { error: "La descripción no puede superar 500 caracteres." })
    .transform((value) => value || null),
});

export const categoryUpdateSchema = categorySchema.partial();
