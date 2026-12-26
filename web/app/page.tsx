import Link from 'next/link';
import { BriefCard } from '@/components/BriefCard';
import { DateForm } from '@/components/DateForm';
import { ApiError, getBrief, type Brief } from '@/lib/api';
import { formatDate } from '@/lib/format';

export default async function BriefPage({ searchParams }: { searchParams: Promise<{ date?: string | string[] }> }) {
  const { date } = await searchParams;
  const requestedDate = Array.isArray(date) ? date[0] : date;
  const result = await loadBrief(requestedDate);

  if ('error' in result) {
    return (
      <>
        <h1>No brief to show</h1>
        <DateForm date={requestedDate} />
        <p className="notice" role="alert">
          {result.error}. <Link href="/">Go to the latest brief</Link>
        </p>
      </>
    );
  }

  const { brief } = result;
  return (
    <>
      <div className="page-heading">
        <h1>Data as of {formatDate(brief.date)}</h1>
        <DateForm date={brief.date} latestDate={brief.latestDate} />
      </div>
      {brief.stocks.length === 0 ? (
        <p className="notice">
          Your watchlist is empty. <Link href="/watchlist">Add stocks</Link> to see their brief here.
        </p>
      ) : (
        <div className="cards">
          {brief.stocks.map((stock) => (
            <BriefCard key={stock.symbol} stock={stock} />
          ))}
        </div>
      )}
    </>
  );
}

/** A bad or empty date is the reader's to fix, so show why. Anything else goes to error.tsx. */
async function loadBrief(date?: string): Promise<{ brief: Brief } | { error: string }> {
  try {
    return { brief: await getBrief(date) };
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) {
      return { error: error.message };
    }
    throw error;
  }
}
