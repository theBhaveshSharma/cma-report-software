import type { AmountUnit } from "./engine/types";

export function unitLabel(unit: AmountUnit): string {
  if (unit === "crores") return "Rs. crore";
  if (unit === "actual") return "Rs.";
  return "Rs. lakh";
}

export function money(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function ratioText(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return value.toFixed(digits);
}
