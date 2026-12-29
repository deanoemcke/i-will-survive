import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { displayAmount } from '../chartData';
import { formatCurrency, formatMonth, formatPercent } from '../format';
import type { Plan } from '../model';
import { addMonths, toMonthlyAmount, type Projection, type ProjectionPoint } from '../projection';
import { C } from '../theme';

interface Props {
  plan: Plan;
  projection: Projection;
  point: ProjectionPoint;
  todaysDollars: boolean;
}

function Row({ name, detail, value }: { name: string; detail: string; value: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

function Heading({ title, total }: { title: string; total: string }) {
  return (
    <View style={styles.heading}>
      <Text style={styles.headingText}>{title}</Text>
      <Text style={styles.headingText}>{total}</Text>
    </View>
  );
}

export function Lists({ plan, projection, point, todaysDollars }: Props) {
  const [showCashflow, setShowCashflow] = useState(false);
  const money = (amount: number) => formatCurrency(displayAmount(amount, point, todaysDollars));
  const start = projection.points[0].month;

  const saleOf = (assetId: string) =>
    plan.events.find((e) => e.type === 'sale' && e.assetId === assetId && e.month <= point.month);

  const debtDetail = (id: string, rate: number) => {
    if (point.debts[id] === 0) return 'Paid off';
    const payoff = projection.payoffs.find((p) => p.debtId === id);
    const horizon = (projection.points.length - 1) / 12;
    const free = payoff ? `free ${formatMonth(addMonths(start, payoff.index))}` : `not repaid within ${horizon} years`;
    return `${formatPercent(rate)} · ${free}`;
  };

  // What the surplus actually goes to at this date.
  const target =
    plan.debts.find((d) => d.id === plan.surplusTargetId && point.debts[d.id] > 0) ??
    plan.assets.find((a) => a.id === plan.surplusTargetId && !saleOf(a.id)) ??
    plan.assets.find((a) => a.id === plan.cashAssetId);
  const destination = point.shortfall > 0 ? 'Shortfall' : target?.name;

  return (
    <View>
      <Heading title="Assets" total={money(point.totalAssets)} />
      {plan.assets.map((asset) => (
        <Row
          key={asset.id}
          name={asset.name}
          detail={saleOf(asset.id) ? 'Sold' : `${asset.annualGrowthRate >= 0 ? '+' : ''}${formatPercent(asset.annualGrowthRate)} a year`}
          value={money(point.assets[asset.id])}
        />
      ))}

      <Heading title="Debts" total={money(point.totalDebts)} />
      {plan.debts.map((debt) => (
        <Row key={debt.id} name={debt.name} detail={debtDetail(debt.id, debt.annualInterestRate)} value={money(point.debts[debt.id])} />
      ))}
      {point.shortfall > 0 && <Row name="Shortfall" detail="Costs your cash could not cover" value={money(point.shortfall)} />}

      <Pressable onPress={() => setShowCashflow(!showCashflow)} accessibilityRole="button">
        <Heading title={`Cashflow ${showCashflow ? '▾' : '▸'}`} total="" />
        <Row
          name={point.surplus >= 0 ? 'Monthly surplus' : 'Monthly shortfall'}
          detail={point.surplus >= 0 ? `→ ${destination}` : point.shortfall > 0 ? 'Cash has run out' : 'Taken from cash'}
          value={money(point.surplus)}
        />
      </Pressable>
      {showCashflow && (
        <>
          {plan.cashflow.map((entry) => (
            <Row
              key={entry.id}
              name={entry.name}
              detail={`${entry.kind === 'income' ? 'In' : 'Out'} · ${formatCurrency(entry.amount)} ${entry.frequency} today`}
              value={money(toMonthlyAmount(entry.amount, entry.frequency) * point.inflationFactor)}
            />
          ))}
          <Row name="Debt repayments" detail="Out" value={money(point.repayments)} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  headingText: { color: C.textMuted, fontSize: 13, fontWeight: '600', textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  rowText: { flex: 1 },
  name: { color: C.text, fontSize: 16 },
  detail: { color: C.textMuted, fontSize: 13, marginTop: 2 },
  value: { color: C.text, fontSize: 16, fontVariant: ['tabular-nums'] },
});
