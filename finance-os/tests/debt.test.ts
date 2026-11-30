import { describe, expect, it } from "vitest";
import { simulatePayoff, weightedApr, utilization, orderFor } from "@/lib/finance/debt";

describe("debt payoff", () => {
  it("pays off a single zero-interest debt in balance / payment months", () => {
    const r = simulatePayoff([{ id: "a", name: "A", balance: 120000, apr: 0, minPayment: 10000 }], 0, "avalanche");
    expect(r).toMatchObject({ feasible: true, months: 12, totalInterest: 0, totalPaid: 120000 });
    expect(r.balances.at(-1)).toBe(0);
  });
  it("charges monthly interest and finishes", () => {
    const r = simulatePayoff([{ id: "a", name: "A", balance: 100000, apr: 12, minPayment: 10000 }], 0, "avalanche");
    expect(r.feasible).toBe(true);
    expect(r.months).toBe(11);
    expect(r.totalInterest).toBeGreaterThan(5000);
    expect(r.totalInterest).toBeLessThan(6500);
  });
  it("extra payments shorten the plan and save interest", () => {
    const debts = [{ id: "a", name: "A", balance: 500000, apr: 20, minPayment: 15000 }];
    const base = simulatePayoff(debts, 0, "avalanche");
    const extra = simulatePayoff(debts, 20000, "avalanche");
    expect(extra.months).toBeLessThan(base.months);
    expect(extra.totalInterest).toBeLessThan(base.totalInterest);
  });
  it("avalanche targets the highest rate, snowball the smallest balance", () => {
    const debts = [
      { id: "small", name: "Small", balance: 50000, apr: 5, minPayment: 2000 },
      { id: "costly", name: "Costly", balance: 300000, apr: 25, minPayment: 9000 },
    ];
    expect(orderFor(debts, "avalanche")[0].name).toBe("Costly");
    expect(orderFor(debts, "snowball")[0].name).toBe("Small");
    const av = simulatePayoff(debts, 10000, "avalanche");
    const sb = simulatePayoff(debts, 10000, "snowball");
    expect(av.totalInterest).toBeLessThanOrEqual(sb.totalInterest);
    expect(sb.debts.find((d) => d.id === "small")!.payoffMonth!).toBeLessThan(av.debts.find((d) => d.id === "small")!.payoffMonth!);
  });
  it("flags plans where payments don't cover interest", () => {
    const r = simulatePayoff([{ id: "a", name: "A", balance: 1000000, apr: 30, minPayment: 1000 }], 0, "avalanche");
    expect(r.feasible).toBe(false);
    expect(r.reason).toMatch(/interest/);
    expect(simulatePayoff([{ id: "a", name: "A", balance: 1000, apr: 0, minPayment: 0 }], 0, "avalanche").feasible).toBe(false);
  });
  it("helpers", () => {
    expect(weightedApr([{ balance: 100, apr: 10 }, { balance: 300, apr: 20 }])).toBeCloseTo(17.5);
    expect(utilization(25000, 100000)).toBe(25);
    expect(utilization(25000, null)).toBeNull();
  });
});
