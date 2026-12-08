import { Prisma, type Profile } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const salePageSize = 12;

export type SaleFilters = {
  search: string;
  customer: string;
  from?: Date;
  before?: Date;
  state?: "completada" | "anulada";
  sellerId?: string;
  profile: Profile;
  page: number;
};

export async function listSales(filters: SaleFilters) {
  const filtersWhere: Prisma.SaleWhereInput[] = [];
  if (filters.search) {
    filtersWhere.push({
      OR: [
        { invoiceNumber: { contains: filters.search, mode: "insensitive" } },
        { controlNumber: { contains: filters.search, mode: "insensitive" } },
        ...( /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(filters.search)
          ? [{ id: filters.search }]
          : []),
      ],
    });
  }
  if (filters.customer) {
    filtersWhere.push({
      OR: [
        { customerName: { contains: filters.customer, mode: "insensitive" } },
        { customerRif: { contains: filters.customer, mode: "insensitive" } },
      ],
    });
  }
  const where: Prisma.SaleWhereInput = {
    ...(filters.profile.role === "administrator" ? {} : { sellerId: filters.profile.id }),
    ...(filters.sellerId ? { sellerId: filters.sellerId } : {}),
    ...(filtersWhere.length ? { AND: filtersWhere } : {}),
    ...(filters.from || filters.before
      ? { createdAt: { ...(filters.from ? { gte: filters.from } : {}), ...(filters.before ? { lt: filters.before } : {}) } }
      : {}),
    ...(filters.state ? { state: filters.state } : {}),
  };
  const skip = (filters.page - 1) * salePageSize;
  const [sales, total, sellers] = await Promise.all([
    prisma.sale.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { invoiceNumber: "desc" }],
      skip,
      take: salePageSize,
      include: {
        seller: { select: { id: true, fullName: true } },
        _count: { select: { details: true } },
      },
    }),
    prisma.sale.count({ where }),
    filters.profile.role === "administrator"
      ? prisma.profile.findMany({
          orderBy: { fullName: "asc" },
          select: { id: true, fullName: true },
        })
      : Promise.resolve([]),
  ]);
  return {
    sales: sales.map((sale) => ({
      id: sale.id,
      invoiceNumber: sale.invoiceNumber,
      controlNumber: sale.controlNumber,
      customerName: sale.customerName,
      customerRif: sale.customerRif,
      sellerId: sale.sellerId,
      sellerName: sale.seller.fullName,
      subtotal: sale.subtotal.toString(),
      vatAmount: sale.vatAmount.toString(),
      total: sale.total.toString(),
      paymentMethod: sale.paymentMethod,
      state: sale.state === "anulada" ? "anulada" : "completada",
      createdAt: sale.createdAt.toISOString(),
      itemCount: sale._count.details,
    })),
    total,
    page: filters.page,
    pageSize: salePageSize,
    totalPages: Math.ceil(total / salePageSize),
    sellers,
  };
}

export function getSaleForProfile(id: string, profile: Profile) {
  return prisma.sale.findFirst({
    where: {
      id,
      ...(profile.role === "administrator" ? {} : { sellerId: profile.id }),
    },
    include: {
      seller: { select: { id: true, fullName: true } },
      customer: { select: { id: true, name: true, rif: true, address: true, phone: true, email: true } },
      cancelledBy: { select: { id: true, fullName: true } },
      details: { orderBy: { createdAt: "asc" } },
    },
  });
}
