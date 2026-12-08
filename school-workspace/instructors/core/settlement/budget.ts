export type BudgetPeriod = {
  readonly id: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly totalBudget: number;
};

export type MonthlyEstimate = {
  readonly instructorId: string;
  readonly month: string;
  readonly hours: number;
  readonly hourlyRate: number;
  readonly wages: number;
  readonly insurance: number;
};

export type ConfirmedSettlement = MonthlyEstimate & {
  readonly budgetPeriodId: string;
  readonly calculatedWages: number;
  readonly instructorName?: string;
  readonly confirmedAt: string;
  readonly wagesPaidOn: string | null;
  readonly insurancePaidOn: string | null;
  readonly note: string;
  readonly updatedAt: string;
};

export type SettlementStatus = "scheduled" | "confirmed" | "partiallyPaid" | "paid";

export function settlementStatus(row: ConfirmedSettlement | undefined): SettlementStatus {
  if (!row) return "scheduled";
  if (row.wagesPaidOn && row.insurancePaidOn) return "paid";
  if (row.wagesPaidOn || row.insurancePaidOn) return "partiallyPaid";
  return "confirmed";
}

/**
 * Web BOGUNON 0.23.6 settlement contract. Money is converted to the smallest
 * unit before aggregation so binary floating point cannot change a budget sum.
 */
export function summarizeSettlementBudget(input: {
  readonly period: BudgetPeriod;
  readonly throughMonth: string;
  readonly estimates: readonly MonthlyEstimate[];
  readonly confirmed: readonly ConfirmedSettlement[];
}) {
  const { period, throughMonth, estimates, confirmed } = input;
  const startMonth = period.startDate.slice(0, 7);
  const endMonth = period.endDate.slice(0, 7);
  const key = (row: MonthlyEstimate) => `${row.month}:${row.instructorId}`;
  const snapshots = new Map(confirmed.filter((row) => row.budgetPeriodId === period.id).map((row) => [key(row), row]));
  const forecasts = new Map(estimates.filter((row) => row.month >= startMonth && row.month <= endMonth).map((row) => [key(row), row]));
  const keys = [...new Set([...snapshots.keys(), ...forecasts.keys()])]
    .filter((rowKey) => rowKey.slice(0, 7) <= throughMonth)
    .sort();
  const cents = (amount: number) => Math.round(amount * 100);
  let paid = 0, paidThisMonth = 0, unpaid = 0, estimated = 0, wages = 0, insurance = 0, hours = 0;
  const unconfirmedPastMonths: string[] = [];
  const totalBudget = cents(period.totalBudget);
  const rows = keys.flatMap((rowKey) => {
    const snapshot = snapshots.get(rowKey);
    const value = snapshot ?? forecasts.get(rowKey);
    if (!value) return [];
    const wageCost = cents(value.wages);
    const insuranceCost = cents(value.insurance);
    const total = wageCost + insuranceCost;
    const actual = (snapshot?.wagesPaidOn ? wageCost : 0) + (snapshot?.insurancePaidOn ? insuranceCost : 0);
    paid += actual;
    if (value.month === throughMonth) paidThisMonth += actual;
    if (snapshot) unpaid += total - actual;
    else {
      estimated += total;
      if (value.month < throughMonth) unconfirmedPastMonths.push(value.month);
    }
    hours += value.hours;
    wages += wageCost;
    insurance += insuranceCost;
    return [{ ...value, snapshot, status: settlementStatus(snapshot), total: total / 100, paid: actual / 100, cumulativePaid: paid / 100, remaining: (totalBudget - paid) / 100 }];
  });
  return {
    rows,
    unconfirmedPastMonths: [...new Set(unconfirmedPastMonths)],
    totalBudget: period.totalBudget,
    hours,
    wages: wages / 100,
    insurance: insurance / 100,
    paidBeforeMonth: (paid - paidThisMonth) / 100,
    paidThisMonth: paidThisMonth / 100,
    paid: paid / 100,
    unpaid: unpaid / 100,
    estimated: estimated / 100,
    remaining: (totalBudget - paid) / 100,
    expectedRemaining: (totalBudget - paid - unpaid - estimated) / 100,
    executionRate: totalBudget > 0 ? paid / totalBudget * 100 : 0,
  };
}
