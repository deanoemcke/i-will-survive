import type { CashflowEntry, Frequency, Plan, YearMonth } from './model';

const PERIODS_PER_YEAR: Record<Frequency, number> = { weekly: 52, fortnightly: 26, monthly: 12 };
const HALF_CENT = 0.005;

export function toMonthlyAmount(amount: number, frequency: Frequency): number {
  return (amount * PERIODS_PER_YEAR[frequency]) / 12;
}

export function addMonths(start: YearMonth, months: number): YearMonth {
  const [year, month] = start.split('-').map(Number);
  const total = year * 12 + (month - 1) + months;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

function monthlyTotal(cashflow: CashflowEntry[], kind: CashflowEntry['kind']): number {
  return cashflow
    .filter((entry) => entry.kind === kind)
    .reduce((sum, entry) => sum + toMonthlyAmount(entry.amount, entry.frequency), 0);
}

const sum = (values: Record<string, number>) => Object.values(values).reduce((a, b) => a + b, 0);

export interface ProjectionPoint {
  /** Months from the start. 0 is today. */
  index: number;
  month: YearMonth;
  assets: Record<string, number>;
  debts: Record<string, number>;
  /** Spending that cash could not cover, accumulated. */
  shortfall: number;
  totalAssets: number;
  /** Includes any shortfall. */
  totalDebts: number;
  net: number;
  income: number;
  expenses: number;
  repayments: number;
  surplus: number;
  /** Divide any amount at this point by this to get today's dollars. */
  inflationFactor: number;
}

export interface Projection {
  points: ProjectionPoint[];
  payoffs: { debtId: string; index: number }[];
  cashRunsOutIndex: number | null;
}

export function project(plan: Plan, start: YearMonth, months: number): Projection {
  const assets = Object.fromEntries(plan.assets.map((a) => [a.id, a.value]));
  const debts = Object.fromEntries(plan.debts.map((d) => [d.id, d.balance]));
  const sold = new Set<string>();
  const payoffs: Projection['payoffs'] = [];
  const baseIncome = monthlyTotal(plan.cashflow, 'income');
  const baseExpenses = monthlyTotal(plan.cashflow, 'expense');
  let shortfall = 0;
  let cashRunsOutIndex: number | null = null;

  const point = (
    index: number,
    inflationFactor: number,
    flows: Pick<ProjectionPoint, 'income' | 'expenses' | 'repayments'>,
  ): ProjectionPoint => {
    const totalAssets = sum(assets);
    const totalDebts = sum(debts) + shortfall;
    return {
      index,
      month: addMonths(start, index),
      assets: { ...assets },
      debts: { ...debts },
      shortfall,
      totalAssets,
      totalDebts,
      net: totalAssets - totalDebts,
      ...flows,
      surplus: flows.income - flows.expenses - flows.repayments,
      inflationFactor,
    };
  };

  /** Adds spare money to cash, clearing any shortfall first; negative amounts are taken from cash. */
  const moveCash = (amount: number, index: number) => {
    if (amount >= 0) {
      const repaid = Math.min(shortfall, amount);
      shortfall -= repaid;
      assets[plan.cashAssetId] += amount - repaid;
      return;
    }
    const taken = Math.min(assets[plan.cashAssetId], -amount);
    assets[plan.cashAssetId] -= taken;
    const missing = -amount - taken;
    if (missing > HALF_CENT) {
      shortfall += missing;
      cashRunsOutIndex ??= index;
    }
  };

  const reduceDebt = (id: string, amount: number, index: number): number => {
    const paid = Math.min(debts[id], amount);
    if (paid <= 0) return 0;
    debts[id] -= paid;
    if (debts[id] <= HALF_CENT) {
      debts[id] = 0;
      payoffs.push({ debtId: id, index });
    }
    return paid;
  };

  const points = [
    point(0, 1, {
      income: baseIncome,
      expenses: baseExpenses,
      repayments: plan.debts.reduce((total, d) => total + Math.min(d.monthlyRepayment, d.balance), 0),
    }),
  ];

  for (let index = 1; index <= months; index++) {
    const month = addMonths(start, index);
    const inflationFactor = (1 + plan.annualInflationRate) ** (index / 12);

    for (const asset of plan.assets) {
      assets[asset.id] *= (1 + asset.annualGrowthRate) ** (1 / 12);
    }

    let repayments = 0;
    for (const debt of plan.debts) {
      if (debts[debt.id] <= 0) continue;
      debts[debt.id] *= 1 + debt.annualInterestRate / 12;
      repayments += reduceDebt(debt.id, debt.monthlyRepayment, index);
    }

    const income = baseIncome * inflationFactor;
    const expenses = baseExpenses * inflationFactor;
    let spare = income - expenses - repayments;

    for (const event of plan.events) {
      if (event.month !== month) continue;
      if (event.type === 'oneOff') {
        moveCash(event.amount * inflationFactor, index);
      } else if (!sold.has(event.assetId) && event.assetId !== plan.cashAssetId) {
        let proceeds = assets[event.assetId] ?? 0;
        assets[event.assetId] = 0;
        sold.add(event.assetId);
        for (const id of event.payOffDebtIds) {
          proceeds -= reduceDebt(id, proceeds, index);
        }
        moveCash(proceeds, index);
      }
    }

    // The surplus clears any shortfall before it goes to its destination.
    if (spare > 0) {
      const repaid = Math.min(shortfall, spare);
      shortfall -= repaid;
      spare -= repaid;
      const target = plan.surplusTargetId;
      if (target in debts) {
        spare -= reduceDebt(target, spare, index);
      } else if (target in assets && !sold.has(target)) {
        assets[target] += spare;
        spare = 0;
      }
    }
    moveCash(spare, index);

    points.push(point(index, inflationFactor, { income, expenses, repayments }));
  }

  return { points, payoffs, cashRunsOutIndex };
}
