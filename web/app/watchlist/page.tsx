import { SubmitButton } from '@/components/SubmitButton';
import { getInstruments, getWatchlist, type Instrument } from '@/lib/api';
import { addStock, removeStock } from './actions';

// Without this, Next.js would call the API while building and freeze the result.
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Watchlist | Mini Morning Brief' };

export default async function WatchlistPage() {
  const [instruments, watchlist] = await Promise.all([getInstruments(), getWatchlist()]);
  const watched = new Set(watchlist.map((stock) => stock.symbol));
  const available = instruments.filter((stock) => !watched.has(stock.symbol));

  return (
    <>
      <h1>Watchlist</h1>
      <div className="stock-lists">
        <StockList
          title="Following"
          stocks={watchlist}
          emptyText="You are not following any stocks yet."
          action={removeStock}
          actionName="Remove"
        />
        <StockList
          title="Available"
          stocks={available}
          emptyText="You are following every available stock."
          action={addStock}
          actionName="Add"
        />
      </div>
    </>
  );
}

interface StockListProps {
  title: string;
  stocks: Instrument[];
  emptyText: string;
  action: (formData: FormData) => Promise<void>;
  actionName: string;
}

function StockList({ title, stocks, emptyText, action, actionName }: StockListProps) {
  return (
    <section>
      <h2>
        {title} ({stocks.length})
      </h2>
      {stocks.length === 0 && <p className="muted">{emptyText}</p>}
      <ul className="stock-list">
        {stocks.map((stock) => (
          <li key={stock.symbol}>
            <div>
              <strong>{stock.symbol}</strong>
              <p className="muted">
                {stock.name}, {stock.sector}
              </p>
            </div>
            <form action={action}>
              <input type="hidden" name="symbol" value={stock.symbol} />
              <SubmitButton label={`${actionName} ${stock.symbol}`}>{actionName}</SubmitButton>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
