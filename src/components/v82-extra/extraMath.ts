export type Period = "m" | "a";
export const basePrice = (period: Period) => period === "a" ? 399 : 499;
export function checkoutMonthly(period: Period, extras: readonly number[], users: number) {
  return basePrice(period) + extras.reduce((sum, value) => sum + value, 0) + Math.min(99, Math.max(0, Math.trunc(users))) * 29;
}
export function separateCosts(monthly: readonly number[], period: Period) {
  const sum = monthly.reduce((a,b) => a+b,0);
  return { total: sum * (period === "a" ? 12 : 1), annual: sum * 12 };
}
export function partnerEstimate(clients: number) {
  const monthly = Math.round(Math.max(0, Math.trunc(clients)) * 399 * 30) / 100;
  return { monthly, sixMonths: monthly * 6 };
}
