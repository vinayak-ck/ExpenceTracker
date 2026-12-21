export function inr(n: number | string | null | undefined) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(n ?? 0));
}

// Splits an amount so the rupees can be shown large and the paise small.
export function inrParts(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  const cents = Math.round(Math.abs(v) * 100);
  const whole = new Intl.NumberFormat("en-IN").format(Math.floor(cents / 100));
  const paise = String(cents % 100).padStart(2, "0");
  return { sign: v < 0 ? "-" : "", whole, paise };
}