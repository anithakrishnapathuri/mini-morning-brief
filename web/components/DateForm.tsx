/** A plain GET form: submitting it reloads the page with ?date=, so it needs no client code. */
export function DateForm({ date, latestDate }: { date?: string; latestDate?: string }) {
  return (
    <form className="date-form">
      <label htmlFor="date">Brief date</label>
      {/* The key makes React reset the field when the page moves to another date. */}
      <input key={date} id="date" type="date" name="date" defaultValue={date} max={latestDate} required />
      <button type="submit">Show</button>
    </form>
  );
}
