import { describe, expect, it } from "vitest";
import { saleCreateSchema, saleCancellationSchema } from "./validation";

const validSale = {
  customerId: "7e57d004-2b97-0e7a-b45f-5387367791cd",
  paymentMethod: "efectivo",
  items: [{ productId: "7e57d004-2b97-0e7a-b45f-5387367791cd", quantity: 2 }],
};

describe("sale validation", () => {
  it("requires a non-empty cart with unique product ids", () => {
    expect(saleCreateSchema.safeParse({ ...validSale, items: [] }).success).toBe(false);
    expect(saleCreateSchema.safeParse({
      ...validSale,
      items: [...validSale.items, ...validSale.items],
    }).success).toBe(false);
  });

  it("normalizes an empty cancellation reason", () => {
    expect(saleCancellationSchema.parse({ reason: "" })).toEqual({ reason: null });
  });
});
