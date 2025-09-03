'use server';
import { checkUser } from '@/lib/checkUser';
import { db } from '@/lib/db';
import { generateAIAnswer, ExpenseRecord } from '@/lib/ai';

export async function generateInsightAnswer(question: string): Promise<string> {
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
      where: {
        userId: dbUser.id,
        createdAt: { gte: thirtyDaysAgo },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const expenseData: ExpenseRecord[] = expenses.map((e) => ({
      id: e.id,
      amount: e.amount,
      category: e.category || 'Other',
      description: e.text,
      date: e.createdAt.toISOString(),
    }));

    return await generateAIAnswer(question, expenseData);
  } catch (error) {
    console.error('Error generating insight answer:', error);
    return "I'm unable to provide a detailed answer at the moment.";
  }
}
