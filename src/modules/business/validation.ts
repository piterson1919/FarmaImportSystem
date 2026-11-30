import { z } from "zod";

const vatRateSchema = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9]\d{0,2})(?:\.\d{1,2})?$/)
  .transform(Number)
  .pipe(z.number().min(0).max(100));

export const configurationSchema = z.object({
  legalName: z.string().trim().min(2).max(150),
  taxId: z.string().trim().min(5).max(20).regex(/^[A-Za-z0-9-]+$/),
  fiscalAddress: z.string().trim().min(5).max(300),
  phone: z.string().trim().max(30),
  vatRate: vatRateSchema,
});
