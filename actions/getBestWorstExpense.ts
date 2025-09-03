'use server';
import { db } from '@/lib/db';
import { auth } from '@clerk/nextjs/server';

async function getBestWorstExpense(): Promise<{
  bestExpense?: number;
  worstExpense?: number;
  error?: string;
}> {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) return { error: 'User not authenticated' };

  try {
    const dbUser = await db.user.findUnique({ where: { clerkUserId } });
    if (!dbUser) return { error: 'User not found in database' };

    const records = await db.record.findMany({
      where: { userId: dbUser.id },
      select: { amount: true },
    });

    if (!records.length) return { bestExpense: 0, worstExpense: 0 };

    const amounts = records.map((r) => Number(r.amount));
    const bestExpense = Math.max(...amounts);
    const worstExpense = Math.min(...amounts);

    return { bestExpense, worstExpense };
  } catch (error) {
    console.error('Error fetching expenses:', error);
    return { error: 'Database error' };
  }
}

export default getBestWorstExpense;
