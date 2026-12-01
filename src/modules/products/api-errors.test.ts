import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { productSchemaUnavailableResponse } from "./api-errors";

describe("productSchemaUnavailableResponse", () => {
  it("returns setup instructions when the product schema is missing", async () => {
    const error = new Prisma.PrismaClientKnownRequestError("Missing table", {
      code: "P2021",
      clientVersion: "test",
    });

    const response = productSchemaUnavailableResponse(error);

    expect(response?.status).toBe(503);
    await expect(response?.json()).resolves.toMatchObject({
      code: "PRODUCT_SCHEMA_NOT_READY",
    });
  });

  it("does not convert unrelated errors", () => {
    expect(productSchemaUnavailableResponse(new Error("Database unavailable"))).toBeNull();
  });
});
