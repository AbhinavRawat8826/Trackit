'use server';
import { db } from '@/lib/db';
import { auth } from '@clerk/nextjs/server';

async function getUserRecord(): Promise<{
  record?: number;
  daysWithRecords?: number;
  error?: string;
}> {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) return { error: 'User not authenticated' };

  try {
    const dbUser = await db.user.findUnique({ where: { clerkUserId } });
    if (!dbUser) return { error: 'User not found in database' };

    const records = await db.record.findMany({ where: { userId: dbUser.id } });
    const record = records.reduce((sum, r) => sum + r.amount, 0);
    const daysWithRecords = records.filter((r) => r.amount > 0).length;

    return { record, daysWithRecords };
  } catch (error) {
    console.error('Error fetching user record:', error);
    return { error: 'Database error' };
  }
}

export default getUserRecord;
