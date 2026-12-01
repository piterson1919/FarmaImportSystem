import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CategorySummary, ProductListResult, ProductSummary } from "@/modules/products/types";
import type { categorySchema, categoryUpdateSchema, productCreateSchema, productUpdateSchema } from "@/modules/products/validation";
import type { z } from "zod";

const productPageSize = 10;

type ProductListOptions = {
  search: string;
  categoryId?: string;
  page: number;
};

export async function listProducts(options: ProductListOptions): Promise<ProductListResult> {
  const where: Prisma.ProductWhereInput = {
    ...(options.categoryId ? { categoryId: options.categoryId } : {}),
    ...(options.search
      ? {
          OR: [
            { name: { contains: options.search, mode: "insensitive" } },
            { code: { contains: options.search, mode: "insensitive" } },
            {
              category: {
                is: { name: { contains: options.search, mode: "insensitive" } },
              },
            },
          ],
        }
      : {}),
  };
  const skip = (options.page - 1) * productPageSize;
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { name: "asc" }],
      skip,
      take: productPageSize,
      include: { category: { select: { id: true, name: true, description: true } } },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products: products.map(toProductSummary),
    total,
    page: options.page,
    pageSize: productPageSize,
    totalPages: Math.ceil(total / productPageSize),
  };
}

export function getProduct(id: string) {
  return prisma.product.findUnique({ where: { id }, select: { imageUrl: true } });
}

export function createProduct(
  data: z.infer<typeof productCreateSchema> & { id: string; imageUrl: string | null },
) {
  return prisma.product.create({
    data: { ...data },
    include: { category: { select: { id: true, name: true, description: true } } },
  });
}

export function updateProduct(
  id: string,
  data: z.infer<typeof productUpdateSchema> & { imageUrl?: string | null },
) {
  return prisma.product.update({
    where: { id },
    data,
    include: { category: { select: { id: true, name: true, description: true } } },
  });
}

export function deleteProduct(id: string) {
  return prisma.product.delete({ where: { id } });
}

export function listCategories() {
  return prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, description: true },
  });
}

export function createCategory(data: z.infer<typeof categorySchema>) {
  return prisma.category.create({ data });
}

export function updateCategory(id: string, data: z.infer<typeof categoryUpdateSchema>) {
  return prisma.category.update({ where: { id }, data });
}

export function deleteCategory(id: string) {
  return prisma.category.delete({ where: { id } });
}

export function toProductSummary(product: {
  id: string;
  code: string;
  name: string;
  description: string | null;
  unitPrice: Prisma.Decimal;
  stock: number;
  categoryId: string | null;
  category: { id: string; name: string; description: string | null } | null;
  imageUrl: string | null;
  active: boolean;
}): ProductSummary {
  return {
    ...product,
    unitPrice: product.unitPrice.toString(),
    category: product.category ? toCategorySummary(product.category) : null,
  };
}

function toCategorySummary(category: {
  id: string;
  name: string;
  description: string | null;
}): CategorySummary {
  return { ...category };
}
