import { describe, expect, it } from "vitest";
import { categorySchema, productCreateSchema } from "./validation";

describe("product validation", () => {
  const validProduct = {
    code: "sku-100",
    name: "Vitamina C",
    description: "",
    unitPrice: "12.50",
    stock: "0",
    categoryId: "",
    active: "true",
  };

  it("normalizes the SKU and allows zero stock", () => {
    const parsed = productCreateSchema.safeParse(validProduct);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.code).toBe("SKU-100");
      expect(parsed.data.stock).toBe(0);
      expect(parsed.data.unitPrice).toBe(12.5);
      expect(parsed.data.categoryId).toBeNull();
    }
  });

  it("rejects invalid prices, negative stock, and malformed SKUs", () => {
    expect(productCreateSchema.safeParse({ ...validProduct, unitPrice: "0" }).success).toBe(false);
    expect(productCreateSchema.safeParse({ ...validProduct, stock: "-1" }).success).toBe(false);
    expect(productCreateSchema.safeParse({ ...validProduct, code: "SKU 100" }).success).toBe(false);
  });

  it("normalizes category text and rejects empty names", () => {
    expect(categorySchema.safeParse({ name: "  Analgésicos  ", description: "" })).toMatchObject({
      success: true,
      data: { name: "Analgésicos", description: null },
    });
    expect(categorySchema.safeParse({ name: " ", description: "" }).success).toBe(false);
  });
});
