'use server';

import { revalidatePath } from 'next/cache';
import { addToWatchlist, ApiError, removeFromWatchlist } from '@/lib/api';

export async function addStock(formData: FormData): Promise<void> {
  await saveChange(() => addToWatchlist(String(formData.get('symbol'))), 409);
}

export async function removeStock(formData: FormData): Promise<void> {
  await saveChange(() => removeFromWatchlist(String(formData.get('symbol'))), 404);
}

/**
 * `alreadyDoneStatus` is what the API returns when another tab made the same change
 * first. The list is then already as the user wants it, so refreshing is enough.
 */
async function saveChange(change: () => Promise<unknown>, alreadyDoneStatus: number): Promise<void> {
  try {
    await change();
  } catch (error) {
    if (!(error instanceof ApiError && error.status === alreadyDoneStatus)) {
      throw error;
    }
  }
  revalidatePath('/watchlist');
}
