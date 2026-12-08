import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { module3SchemaUnavailableResponse } from "./api-errors";

describe("module3SchemaUnavailableResponse", () => {
  it("explains how to install the missing module schema", async () => {
    const error = new Prisma.PrismaClientKnownRequestError("Missing table", {
      code: "P2021",
      clientVersion: "test",
    });

    const response = module3SchemaUnavailableResponse(error);

    expect(response?.status).toBe(503);
    await expect(response?.json()).resolves.toMatchObject({
      code: "MODULE3_SCHEMA_NOT_READY",
    });
  });

  it("does not convert unrelated errors", () => {
    expect(module3SchemaUnavailableResponse(new Error("Database unavailable"))).toBeNull();
  });
});
