/**
 * Find My Yojna — Currency Formatting Utilities (format-currency.ts)
 * Indian Rupee (INR) representation using Indian numbering system (Lakhs, Crores).
 */

/**
 * Formats a number into Indian Rupee string (e.g., 6000 -> "₹6,000", 250000 -> "₹2,50,000").
 */
export function formatIndianCurrency(
  amountInInr: number | null | undefined,
  includeDecimals: boolean = false
): string {
  if (amountInInr === null || amountInInr === undefined || isNaN(amountInInr)) {
    return '₹0';
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: includeDecimals ? 2 : 0,
    minimumFractionDigits: includeDecimals ? 2 : 0,
  }).format(amountInInr);
}

/**
 * Formats larger financial values into readable abbreviated Indian notation:
 * - 50,000 -> ₹50 Thousand
 * - 2,50,000 -> ₹2.5 Lakh
 * - 1,20,00,000 -> ₹1.2 Crore
 */
export function formatCompactIndianCurrency(amountInInr: number | null | undefined): string {
  if (amountInInr === null || amountInInr === undefined || isNaN(amountInInr)) {
    return '₹0';
  }

  const abs = Math.abs(amountInInr);
  const sign = amountInInr < 0 ? '-' : '';

  if (abs >= 10000000) {
    const val = (abs / 10000000).toFixed(2).replace(/\.00$/, '');
    return `${sign}₹${val} Crore`;
  }
  if (abs >= 100000) {
    const val = (abs / 100000).toFixed(2).replace(/\.00$/, '');
    return `${sign}₹${val} Lakh`;
  }
  if (abs >= 1000) {
    const val = (abs / 1000).toFixed(1).replace(/\.0$/, '');
    return `${sign}₹${val}k`;
  }

  return `${sign}₹${abs.toLocaleString('en-IN')}`;
}

/**
 * Formats a financial range between minimum and maximum benefit values.
 */
export function formatCurrencyRange(
  minInr: number | null | undefined,
  maxInr: number | null | undefined
): string {
  if (!minInr && !maxInr) return 'Discretionary grant';
  if (minInr && !maxInr) return `From ${formatIndianCurrency(minInr)}`;
  if (!minInr && maxInr) return `Up to ${formatIndianCurrency(maxInr)}`;
  if (minInr === maxInr) return formatIndianCurrency(minInr);

  return `${formatIndianCurrency(minInr)} – ${formatIndianCurrency(maxInr)}`;
}
