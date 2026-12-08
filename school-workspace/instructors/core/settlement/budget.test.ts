import { describe, expect, it } from "vitest";
import { settlementStatus, summarizeSettlementBudget, type BudgetPeriod, type ConfirmedSettlement } from "./budget.js";

const period: BudgetPeriod = { id: "budget-a", startDate: "2026-04-01", endDate: "2027-03-31", totalBudget: 12_104_000 };
function snapshot(month: string, hours: number, instructorId = "instructor-a"): ConfirmedSettlement {
  return { instructorId, budgetPeriodId: period.id, month, hours, hourlyRate: 25_000, wages: hours * 25_000,
    calculatedWages: hours * 25_000, insurance: 23_290, confirmedAt: `${month}-28T00:00:00Z`, updatedAt: `${month}-28T00:00:00Z`,
    wagesPaidOn: `${month}-28`, insurancePaidOn: `${month}-28`, note: "" };
}
const april = snapshot("2026-04", 50.5), may = snapshot("2026-05", 49);

describe("settlement budget 0.23.6 parity", () => {
  it("reproduces the shared April/May paid fixture", () => {
    const value = summarizeSettlementBudget({ period, throughMonth: "2026-05", estimates: [], confirmed: [april, may] });
    expect(value).toMatchObject({ paidBeforeMonth: 1_285_790, paidThisMonth: 1_248_290, paid: 2_534_080, remaining: 9_569_920, expectedRemaining: 9_569_920 });
    expect(value.executionRate).toBeCloseTo(20.936, 2);
  });
  it("counts only individually paid components and preserves unpaid snapshots", () => {
    const value = summarizeSettlementBudget({ period, throughMonth: "2026-05", estimates: [], confirmed: [{ ...april, insurancePaidOn: null }, { ...may, wagesPaidOn: null }] });
    expect(value).toMatchObject({ paidBeforeMonth: 1_262_500, paidThisMonth: 23_290, unpaid: 1_248_290 });
    expect(value.rows.map((row) => row.status)).toEqual(["partiallyPaid", "partiallyPaid"]);
  });
  it("keeps sequential instructors separate and excludes other budgets and future months", () => {
    const value = summarizeSettlementBudget({ period: { ...period, startDate: "2026-05-01" }, throughMonth: "2026-05", estimates: [], confirmed: [april, may, snapshot("2026-05", 10, "instructor-b"), { ...may, budgetPeriodId: "other" }, snapshot("2026-06", 1)] });
    expect(value.rows).toHaveLength(3);
    expect(value.paidBeforeMonth).toBe(1_285_790);
    expect(value.paidThisMonth).toBe(1_521_580);
  });
  it("uses estimates only where actual logs exist and handles zero budget", () => {
    const value = summarizeSettlementBudget({ period: { ...period, totalBudget: 0 }, throughMonth: "2026-06", estimates: [{ instructorId: "a", month: "2026-05", hours: 1, hourlyRate: 10_000, wages: 10_000, insurance: 2_000 }], confirmed: [] });
    expect(value).toMatchObject({ estimated: 12_000, expectedRemaining: -12_000, executionRate: 0, unconfirmedPastMonths: ["2026-05"] });
  });
  it("reports all four states", () => {
    expect(settlementStatus(undefined)).toBe("scheduled");
    expect(settlementStatus({ ...april, wagesPaidOn: null, insurancePaidOn: null })).toBe("confirmed");
    expect(settlementStatus({ ...april, insurancePaidOn: null })).toBe("partiallyPaid");
    expect(settlementStatus(april)).toBe("paid");
  });
});
