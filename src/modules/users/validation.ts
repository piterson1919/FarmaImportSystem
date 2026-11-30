import { z } from "zod";

export const userChangeSchema = z.object({
  role: z.enum(["administrator", "cashier"]),
  active: z.enum(["true", "false"]).transform((value) => value === "true"),
});
