import { currentUser } from "@clerk/nextjs/server";
import { db } from "./db";

export const checkUser = async () => {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;

  // Just fetch the user from DB — assume webhooks already synced it
  const dbUser = await db.user.findUnique({
    where: { clerkUserId: clerkUser.id },
  });

  if (!dbUser) {
    // If the webhook hasn’t created them yet, you can either:
    // 1. Return null (safe, recommended)
    // 2. Or fallback-create here as a backup
    return null;
  }

  return {
    ...dbUser,
    firstName: clerkUser.firstName,
    lastName: clerkUser.lastName,
    imageUrl: clerkUser.imageUrl,
    lastActiveAt: clerkUser.lastActiveAt,
  };
};
