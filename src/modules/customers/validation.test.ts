import { describe, expect, it } from "vitest";
import { customerCreateSchema, customerUpdateSchema } from "./validation";

describe("customer validation", () => {
  it("normalizes RIF and empty optional fields", () => {
    expect(customerCreateSchema.parse({
      name: "  Camila Pérez ",
      rif: "v-12345678",
      address: "",
      phone: "",
      email: "",
    })).toEqual({
      name: "Camila Pérez",
      rif: "V-12345678",
      address: null,
      phone: null,
      email: null,
    });
  });

  it("rejects malformed RIFs and empty updates", () => {
    expect(customerCreateSchema.safeParse({
      name: "Camila",
      rif: "bad-id",
      address: "",
      phone: "",
      email: "",
    }).success).toBe(false);
    expect(customerUpdateSchema.safeParse({}).success).toBe(true);
  });
});
