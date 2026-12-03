import "server-only";

import type { ProfileData } from "@/features/profile/schemas";
import { db } from "@/server/db";

export function findProfile(userId: string) {
  return db.studentProfile.findUnique({ where: { userId } });
}

export async function saveProfile(userId: string, data: ProfileData) {
  await db.user.update({
    where: { id: userId },
    data: {
      name: data.name,
      profile: { upsert: { create: data.profile, update: data.profile } },
    },
  });
}
