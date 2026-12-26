import type { Facts, StockBrief } from '@/lib/api';
import { formatChange, formatRatio, formatRupees } from '@/lib/format';

export function BriefCard({ stock }: { stock: StockBrief }) {
  return (
    <article className="card">
      <header className="card-header">
        <div>
          <h2>{stock.symbol}</h2>
          <p className="muted">
            {stock.name}, {stock.sector}
          </p>
        </div>
        {stock.facts && (
          <p className="price">
            {formatRupees(stock.facts.close)}
            <span>{formatChange(stock.facts.dayChangePct)}</span>
          </p>
        )}
      </header>

      {stock.flags.length > 0 && (
        <ul className="flags" aria-label="Flags">
          {stock.flags.map((flag) => (
            <li key={flag.code} className={`flag ${flag.level}`}>
              <span className="flag-level">{flag.level}</span> {flag.label}
            </li>
          ))}
        </ul>
      )}

      <p className="sentence">{stock.sentence}</p>
      {stock.facts && <FactList facts={stock.facts} />}
    </article>
  );
}

function FactList({ facts }: { facts: Facts }) {
  return (
    <dl className="facts">
      <div>
        <dt>Volume ratio</dt>
        <dd>{formatRatio(facts.volumeRatio)}</dd>
      </div>
      <div>
        <dt>20-day high</dt>
        <dd>{formatRupees(facts.high20)}</dd>
      </div>
      <div>
        <dt>20-day low</dt>
        <dd>{formatRupees(facts.low20)}</dd>
      </div>
    </dl>
  );
}
