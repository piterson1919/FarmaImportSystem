import { z } from "zod";

export const paymentMethods = ["efectivo", "transferencia", "pago_movil", "punto_de_venta"] as const;

export const saleCreateSchema = z.object({
  customerId: z.string().uuid("Selecciona un cliente válido."),
  paymentMethod: z.enum(paymentMethods, { error: "Selecciona un método de pago válido." }),
  items: z.array(z.object({
    productId: z.string().uuid("Un producto del carrito no es válido."),
    quantity: z.number().int().min(1, "La cantidad debe ser mayor que cero.").max(2_147_483_647),
  })).min(1, "El carrito está vacío.").max(100, "La venta no puede tener más de 100 productos.")
    .superRefine((items, context) => {
      const ids = new Set<string>();
      items.forEach((item, index) => {
        if (ids.has(item.productId)) {
          context.addIssue({ code: "custom", path: [index, "productId"], message: "El carrito contiene productos duplicados." });
        }
        ids.add(item.productId);
      });
    }),
  observations: z.string().trim().max(1000, "Las observaciones no pueden superar 1000 caracteres.")
    .nullable().optional().transform((value) => value || null),
});

export const saleCancellationSchema = z.object({
  reason: z.string().trim().max(500, "El motivo no puede superar 500 caracteres.").nullable().optional()
    .transform((value) => value || null),
});
