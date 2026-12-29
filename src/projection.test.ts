import { describe, expect, it } from 'vitest';

import type { Plan } from './model';
import { addMonths, project, toMonthlyAmount } from './projection';

const START = '2027-01';

function plan(overrides: Partial<Plan> = {}): Plan {
  return {
    assets: [{ id: 'cash', name: 'Savings', group: 'cash', value: 1000, annualGrowthRate: 0 }],
    debts: [],
    cashflow: [],
    events: [],
    cashAssetId: 'cash',
    surplusTargetId: 'cash',
    annualInflationRate: 0,
    ...overrides,
  };
}

const income = (amount: number): Plan['cashflow'][number] => ({
  id: 'in', name: 'Salary', kind: 'income', amount, frequency: 'monthly',
});
const expense = (amount: number): Plan['cashflow'][number] => ({
  id: 'out', name: 'Living', kind: 'expense', amount, frequency: 'monthly',
});
const loan = (balance: number, monthlyRepayment: number, annualInterestRate = 0): Plan['debts'][number] => ({
  id: 'loan', name: 'Loan', group: 'otherDebt', balance, monthlyRepayment, annualInterestRate,
});

describe('helpers', () => {
  it('converts frequencies to monthly amounts', () => {
    expect(toMonthlyAmount(120, 'weekly')).toBe(520);
    expect(toMonthlyAmount(120, 'fortnightly')).toBe(260);
    expect(toMonthlyAmount(120, 'monthly')).toBe(120);
  });

  it('adds months across year boundaries', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2027-01', 24)).toBe('2029-01');
  });
});

describe('project', () => {
  it('compounds asset growth to the yearly rate', () => {
    const result = project(
      plan({ assets: [{ id: 'cash', name: 'S', group: 'cash', value: 1000, annualGrowthRate: 0.05 }] }),
      START,
      12,
    );
    expect(result.points[12].assets.cash).toBeCloseTo(1050);
  });

  it('charges interest before the repayment', () => {
    const result = project(plan({ debts: [loan(1200, 100, 0.12)], cashflow: [income(100)] }), START, 1);
    expect(result.points[1].debts.loan).toBeCloseTo(1112);
  });

  it('records the payoff and frees the repayment', () => {
    const result = project(plan({ debts: [loan(250, 100)], cashflow: [income(100)] }), START, 4);
    expect(result.payoffs).toEqual([{ debtId: 'loan', index: 3 }]);
    expect(result.points[3].assets.cash).toBeCloseTo(1050);
    expect(result.points[4].assets.cash).toBeCloseTo(1150);
  });

  it('sends the surplus to a debt, then to cash', () => {
    const result = project(
      plan({ debts: [loan(150, 0)], cashflow: [income(100)], surplusTargetId: 'loan' }),
      START,
      3,
    );
    expect(result.points[2].debts.loan).toBe(0);
    expect(result.points[2].assets.cash).toBeCloseTo(1050);
    expect(result.points[3].assets.cash).toBeCloseTo(1150);
  });

  it('flags when cash runs out and counts the shortfall against net', () => {
    const result = project(plan({ cashflow: [expense(400)] }), START, 4);
    expect(result.cashRunsOutIndex).toBe(3);
    expect(result.points[4].assets.cash).toBe(0);
    expect(result.points[4].shortfall).toBeCloseTo(600);
    expect(result.points[4].net).toBeCloseTo(-600);
  });

  it('repays a shortfall before saving', () => {
    const result = project(
      plan({
        cashflow: [income(100)],
        events: [
          { type: 'oneOff', id: 'e', name: 'Bill', month: '2027-02', amount: -1300 },
        ],
      }),
      START,
      3,
    );
    expect(result.points[1].shortfall).toBeCloseTo(200);
    expect(result.points[2].shortfall).toBeCloseTo(100);
    expect(result.points[2].assets.cash).toBe(0);
  });

  it('inflates income and one-offs but not repayments', () => {
    const result = project(
      plan({ debts: [loan(100000, 100)], cashflow: [income(1000)], annualInflationRate: 0.1 }),
      START,
      12,
    );
    expect(result.points[12].income).toBeCloseTo(1100);
    expect(result.points[12].repayments).toBe(100);
  });

  it('sells an asset and pays off its debt', () => {
    const result = project(
      plan({
        assets: [
          { id: 'cash', name: 'Savings', group: 'cash', value: 0, annualGrowthRate: 0 },
          { id: 'house', name: 'House', group: 'property', value: 500, annualGrowthRate: 0 },
        ],
        debts: [loan(300, 0)],
        events: [
          { type: 'sale', id: 's', name: 'Sell', month: '2027-03', assetId: 'house', payOffDebtIds: ['loan'] },
        ],
      }),
      START,
      3,
    );
    expect(result.points[2].assets).toEqual({ cash: 200, house: 0 });
    expect(result.points[2].debts.loan).toBe(0);
    expect(result.payoffs).toEqual([{ debtId: 'loan', index: 2 }]);
  });
});
