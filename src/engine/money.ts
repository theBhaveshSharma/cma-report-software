export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function n(value: number | null | undefined): number {
  return Number.isFinite(value) ? Number(value) : 0;
}

export function ratio(numerator: number, denominator: number): number | null {
  if (!denominator) return null;
  return numerator / denominator;
}

export function yearLabel(yearEnd: string): string {
  const [year, month] = yearEnd.split("-");
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthName = names[Number(month) - 1] ?? month;
  return `${monthName} ${year}`;
}

export function addYears(yearEnd: string, years: number): string {
  const [year, month, day] = yearEnd.split("-").map(Number);
  return `${year + years}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function fyEndForMonth(year: number, monthIndex: number): string {
  const fyYear = monthIndex >= 3 ? year + 1 : year;
  return `${fyYear}-03-31`;
}

export function monthKey(year: number, monthIndex: number): string {
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${names[monthIndex]} ${year}`;
}
