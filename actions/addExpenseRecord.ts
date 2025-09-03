'use server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';

interface RecordData {
  text: string;
  amount: number;
  category: string;
  date: string;
}

interface RecordResult {
  data?: RecordData;
  error?: string;
}

async function addExpenseRecord(formData: FormData): Promise<RecordResult> {
  const text = formData.get('text')?.toString();
  const amount = parseFloat(formData.get('amount')?.toString() || '0');
  const category = formData.get('category')?.toString();
  const dateValue = formData.get('date')?.toString();

  if (!text || !amount || !category || !dateValue) {
    return { error: 'Text, amount, category, or date is missing' };
  }

  let date: string;
  try {
    const [year, month, day] = dateValue.split('-');
    const dateObj = new Date(Date.UTC(+year, +month - 1, +day, 12, 0, 0));
    date = dateObj.toISOString();
  } catch {
    return { error: 'Invalid date format' };
  }

  // ✅ Clerk auth
  const { userId: clerkId } = await auth();
  if (!clerkId) return { error: 'User not authenticated' };

  // ✅ DB user is guaranteed from webhook sync
  const dbUser = await db.user.findUnique({
    where: { clerkUserId: clerkId },
  });
  if (!dbUser) return { error: 'User not found in database' };

  try {
    const createdRecord = await db.record.create({
      data: {
        text,
        amount,
        category,
        date,
        userId: dbUser.id, 
      },
    });

    revalidatePath('/');

    return {
      data: {
        text: createdRecord.text,
        amount: createdRecord.amount,
        category: createdRecord.category,
        date: createdRecord.date.toISOString(),
      },
    };
  } catch (error) {
    console.error('Error adding expense record:', error);
    return { error: 'Unexpected error while adding expense record.' };
  }
}

export default addExpenseRecord;
