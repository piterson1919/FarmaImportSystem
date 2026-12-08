import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { z } from "zod";
import type { customerCreateSchema, customerUpdateSchema } from "@/modules/customers/validation";

const customerPageSize = 12;

export function listCustomers(options: { search: string; sort: "recent" | "name"; page: number }) {
  const where: Prisma.CustomerWhereInput = options.search
    ? {
        OR: [
          { name: { contains: options.search, mode: "insensitive" } },
          { rif: { contains: options.search, mode: "insensitive" } },
          { email: { contains: options.search, mode: "insensitive" } },
          { phone: { contains: options.search, mode: "insensitive" } },
        ],
      }
    : {};
  const skip = (options.page - 1) * customerPageSize;
  return Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: options.sort === "name" ? { name: "asc" } : [{ createdAt: "desc" }, { name: "asc" }],
      skip,
      take: customerPageSize,
    }),
    prisma.customer.count({ where }),
  ]).then(([customers, total]) => ({
    customers,
    total,
    page: options.page,
    pageSize: customerPageSize,
    totalPages: Math.ceil(total / customerPageSize),
  }));
}

export function createCustomer(data: z.infer<typeof customerCreateSchema>) {
  return prisma.customer.create({ data });
}

export function updateCustomer(id: string, data: z.infer<typeof customerUpdateSchema>) {
  return prisma.customer.update({ where: { id }, data });
}

export function deleteCustomer(id: string) {
  return prisma.customer.delete({ where: { id } });
}
