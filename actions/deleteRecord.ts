'use server';
import { db } from '@/lib/db';
import { auth } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';

async function deleteRecord(recordId: string): Promise<{
  message?: string;
  error?: string;
}> {
  const { userId: clerkUserId } = await auth();

  if (!clerkUserId) {
    return { error: 'User not found' };
  }

  try {
    // find DB user first
    const dbUser = await db.user.findUnique({
      where: { clerkUserId },
    });

    if (!dbUser) {
      return { error: 'User not found in database' };
    }

    await db.record.delete({
      where: {
        id: recordId,
        userId: dbUser.id, // ✅ DB UUID
      },
    });

    revalidatePath('/');

    return { message: 'Record deleted' };
  } catch (error) {
    console.error('Error deleting record:', error);
    return { error: 'Database error' };
  }
}

export default deleteRecord;
