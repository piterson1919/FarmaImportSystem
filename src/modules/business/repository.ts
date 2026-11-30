import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export function getBusinessConfiguration() {
  return prisma.businessConfiguration.findUnique({ where: { singleton: true } });
}

export function saveBusinessConfiguration(data: {
  legalName: string;
  taxId: string;
  fiscalAddress: string;
  phone: string | null;
  vatRate: number;
}) {
  return saveConfiguration(data);
}

async function saveConfiguration(data: {
  legalName: string;
  taxId: string;
  fiscalAddress: string;
  phone: string | null;
  vatRate: number;
}) {
  const existing = await getBusinessConfiguration();
  if (existing) {
    await prisma.businessConfiguration.update({ where: { id: existing.id }, data });
    return false;
  }

  try {
    await prisma.businessConfiguration.create({ data });
    return true;
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
      throw error;
    }

    await prisma.businessConfiguration.update({ where: { singleton: true }, data });
    return false;
  }
}
