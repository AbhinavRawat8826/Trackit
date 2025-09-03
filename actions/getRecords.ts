'use server';
import { db } from '@/lib/db';
import { auth } from '@clerk/nextjs/server';
import { Record } from '@/types/Record';

async function getRecords(): Promise<{ records?: Record[]; error?: string }> {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) return { error: 'User not authenticated' };

  try {
    const dbUser = await db.user.findUnique({ where: { clerkUserId } });
    if (!dbUser) return { error: 'User not found in database' };

    const records = await db.record.findMany({
      where: { userId: dbUser.id },
      orderBy: { date: 'desc' },
      take: 10,
    });

    return { records };
  } catch (error) {
    console.error('Error fetching records:', error);
    return { error: 'Database error' };
  }
}

export default getRecords;
