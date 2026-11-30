import { prisma } from "@/lib/prisma";

export function updateProfile(
  userId: string,
  data: { fullName: string; nationalId: string },
) {
  return prisma.profile.update({
    where: { id: userId },
    data,
  });
}
