const decimalPattern = /^-?(0|[1-9]\d{0,29})(\.\d{1,12})?$/;

/** Format an exact database decimal without passing it through binary floating point. */
export function financeAmountLabel(value: unknown, currency: unknown) {
  if (typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency)) return "Exact amount unavailable";
  const raw = typeof value === "string" ? value : typeof value === "number" && Number.isSafeInteger(value) ? String(value) : null;
  if (raw === null || !decimalPattern.test(raw)) return "Exact amount unavailable";
  const negative = raw.startsWith("-");
  const unsigned = negative ? raw.slice(1) : raw;
  const [whole, fraction] = unsigned.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${currency} ${negative ? "-" : ""}${grouped}${fraction === undefined ? "" : `.${fraction}`}`;
}

export function financeDateLabel(value: unknown) {
  if (typeof value !== "string") return "Date not recorded";
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString("en-NG") : "Date not recorded";
}
