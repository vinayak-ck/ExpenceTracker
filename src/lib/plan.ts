// A budget bar turns gold from WARN_AT and red from DANGER_AT of the limit.
export const WARN_AT = 0.75;
export const DANGER_AT = 0.9;

export function toneOf(ratio: number) {
  if (ratio >= DANGER_AT) return { bar: "bg-red-600", text: "text-red-600" };
  if (ratio >= WARN_AT) return { bar: "bg-[#c08a1e]", text: "text-amber-700" };
  return { bar: "bg-green-600", text: "text-green-700" };
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const currentMonth = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);

export const isMonth = (v?: string) => !!v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);

// "2026-12" -> first and last day of that month
export function monthBounds(month: string) {
  const [y, m] = month.split("-").map(Number);
  return {
    from: `${month}-01`,
    to: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10),
  };
}

export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

export function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}