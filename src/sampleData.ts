import type { Plan, YearMonth } from './model';
import { addMonths } from './projection';

/** A made-up household, dated relative to `start`. */
export function samplePlan(start: YearMonth): Plan {
  return {
    assets: [
      { id: 'house', name: 'House', group: 'property', value: 900000, annualGrowthRate: 0.04 },
      { id: 'kiwisaver', name: 'KiwiSaver', group: 'investments', value: 60000, annualGrowthRate: 0.05 },
      { id: 'fund', name: 'Index fund', group: 'investments', value: 25000, annualGrowthRate: 0.06 },
      { id: 'savings', name: 'Savings', group: 'cash', value: 40000, annualGrowthRate: 0.03 },
      { id: 'car', name: 'Car', group: 'other', value: 25000, annualGrowthRate: -0.12 },
    ],
    debts: [
      { id: 'mortgage', name: 'Mortgage', group: 'mortgage', balance: 550000, annualInterestRate: 0.06, monthlyRepayment: 3600 },
      { id: 'carLoan', name: 'Car loan', group: 'otherDebt', balance: 18000, annualInterestRate: 0.09, monthlyRepayment: 500 },
    ],
    cashflow: [
      { id: 'salary', name: 'Salary', kind: 'income', amount: 4700, frequency: 'fortnightly' },
      { id: 'living', name: 'Living costs', kind: 'expense', amount: 1100, frequency: 'weekly' },
    ],
    events: [{ type: 'oneOff', id: 'roof', name: 'New roof', month: addMonths(start, 30), amount: -30000 }],
    cashAssetId: 'savings',
    surplusTargetId: 'mortgage',
    annualInflationRate: 0.025,
  };
}
