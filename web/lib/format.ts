const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const signedPercent = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
});
// UTC on both sides stops the day from shifting with the server's time zone.
const longDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const formatRupees = (amount: number) => rupees.format(amount);
export const formatChange = (percent: number) => `${signedPercent.format(percent)}%`;
export const formatRatio = (ratio: number) => `${ratio.toFixed(2)}×`;
export const formatDate = (isoDate: string) => longDate.format(new Date(isoDate));
