/**
 * How each currency is written, and how many minor units make one major unit. The symbol is fixed rather than read
 * from Intl, so the Worker and every browser print the same text, and a Singapore dollar never reads as an Australian one.
 */
const CURRENCIES = {
  MYR: { symbol: 'RM ', digits: 2 },
  SGD: { symbol: 'S$', digits: 2 },
  AUD: { symbol: 'A$', digits: 2 },
  GBP: { symbol: '£', digits: 2 },
} as const satisfies Record<string, { readonly symbol: string; readonly digits: number }>;

export type Currency = keyof typeof CURRENCIES;

/** An amount in a currency's smallest unit: sen, cents or pence. Stored and charged as a whole number. */
export interface Money {
  readonly currency: Currency;
  readonly minor: number;
}

/** "RM 99", or "RM 99.50" when there are sen; "S$1,200"; "£99". */
export function formatMoney({ currency, minor }: Money): string {
  const { symbol, digits } = CURRENCIES[currency];
  const per = 10 ** digits;
  const shown = minor % per === 0 ? 0 : digits;
  return `${symbol}${new Intl.NumberFormat('en', { minimumFractionDigits: shown, maximumFractionDigits: shown }).format(minor / per)}`;
}
