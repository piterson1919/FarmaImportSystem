import { describe, expect, it } from "vitest";
import { configurationSchema } from "./validation";

const validConfiguration = {
  legalName: "FarmaImport C.A.",
  taxId: "J-12345678-9",
  fiscalAddress: "Caracas, Venezuela",
  phone: "",
};

describe("business configuration validation", () => {
  it("accepts valid VAT values and rejects blank, malformed, or out-of-range values", () => {
    expect(configurationSchema.safeParse({ ...validConfiguration, vatRate: "16.00" }).success).toBe(true);
    for (const vatRate of ["", "-1", "100.01", "16.999", "abc"]) {
      expect(configurationSchema.safeParse({ ...validConfiguration, vatRate }).success).toBe(false);
    }
  });

  it("rejects incomplete or oversized fiscal identity data", () => {
    expect(configurationSchema.safeParse({ ...validConfiguration, legalName: " " }).success).toBe(false);
    expect(configurationSchema.safeParse({ ...validConfiguration, taxId: "J-1234/567" }).success).toBe(false);
    expect(configurationSchema.safeParse({ ...validConfiguration, fiscalAddress: "x".repeat(301) }).success).toBe(false);
  });
});
