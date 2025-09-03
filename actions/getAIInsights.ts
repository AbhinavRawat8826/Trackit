'use server';
import { checkUser } from '@/lib/checkUser';
import { db } from '@/lib/db';
import { generateExpenseInsights, AIInsight, ExpenseRecord } from '@/lib/ai';

export async function getAIInsights(): Promise<AIInsight[]> {
  try {
    const user = await checkUser();
    if (!user) throw new Error('User not authenticated');

    const dbUser = await db.user.findUnique({
      where: { clerkUserId: user.clerkUserId },
    });
    if (!dbUser) throw new Error('User not found in database');

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const expenses = await db.record.findMany({
      where: { userId: dbUser.id, createdAt: { gte: thirtyDaysAgo } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    if (expenses.length === 0) {
      return [
        {
          id: 'welcome-1',
          type: 'info',
          title: 'Welcome to ExpenseTracker AI!',
          message: 'Start adding expenses to get insights.',
          action: 'Add your first expense',
          confidence: 1.0,
        },
      ];
    }

    const expenseData: ExpenseRecord[] = expenses.map((e) => ({
      id: e.id,
      amount: e.amount,
      category: e.category || 'Other',
      description: e.text,
      date: e.createdAt.toISOString(),
    }));

    return await generateExpenseInsights(expenseData);
  } catch (error) {
    console.error('Error getting AI insights:', error);
    return [
      {
        id: 'error-1',
        type: 'warning',
        title: 'Insights Unavailable',
        message: 'Please try again in a few minutes.',
        action: 'Retry analysis',
        confidence: 0.5,
      },
    ];
  }
}
