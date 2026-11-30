import { prisma } from "@/lib/prisma";
import type { UserRole } from "@prisma/client";

export function listUsers() {
  return prisma.profile.findMany({ orderBy: { createdAt: "desc" } });
}

export function updateUser(
  userId: string,
  data: { role: UserRole; active: boolean },
) {
  return prisma.profile.update({ where: { id: userId }, data });
}
