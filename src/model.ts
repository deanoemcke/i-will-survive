export type AssetGroup = 'property' | 'cash' | 'investments' | 'other';
export type DebtGroup = 'mortgage' | 'otherDebt';
export type Frequency = 'weekly' | 'fortnightly' | 'monthly';

/** A calendar month, formatted `YYYY-MM`. */
export type YearMonth = string;

export interface Asset {
  id: string;
  name: string;
  group: AssetGroup;
  value: number;
  /** 0.04 means 4% a year. Negative for depreciation. */
  annualGrowthRate: number;
}

export interface Debt {
  id: string;
  name: string;
  group: DebtGroup;
  balance: number;
  annualInterestRate: number;
  monthlyRepayment: number;
}

export interface CashflowEntry {
  id: string;
  name: string;
  kind: 'income' | 'expense';
  amount: number;
  frequency: Frequency;
}

export type PlanEvent =
  | {
      type: 'oneOff';
      id: string;
      name: string;
      month: YearMonth;
      /** Today's dollars. Positive is money in, negative is money out. */
      amount: number;
    }
  | {
      type: 'sale';
      id: string;
      name: string;
      month: YearMonth;
      assetId: string;
      /** Debts cleared from the proceeds. */
      payOffDebtIds: string[];
    };

export interface Plan {
  assets: Asset[];
  debts: Debt[];
  cashflow: CashflowEntry[];
  events: PlanEvent[];
  /** The asset that pays shortfalls and receives spare money. */
  cashAssetId: string;
  /** Id of the asset or debt that receives the monthly surplus. */
  surplusTargetId: string;
  annualInflationRate: number;
}
