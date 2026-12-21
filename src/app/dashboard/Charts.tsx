"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import { ChartBox, PieView, fmt, compact } from "./investments/GrowthCharts";

type BarRow = { label: string; income: number; expense: number };
type CatRow = { name: string; value: number };

export default function Charts({
  bars,
  categories,
  rangeLabel,
}: {
  bars: BarRow[];
  categories: CatRow[];
  rangeLabel: string;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="bg-white rounded-2xl shadow p-4">
        <h2 className="font-semibold mb-2">Income vs Expense · {rangeLabel}</h2>
        <ChartBox height={260}>
          <BarChart data={bars}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
            <YAxis width={48} tick={{ fontSize: 11 }} tickFormatter={(v) => compact(v)} />
            <Tooltip formatter={(v) => fmt(v)} />
            <Legend />
            <Bar dataKey="income" fill="#16a34a" name="Income" />
            <Bar dataKey="expense" fill="#dc2626" name="Expense" />
          </BarChart>
        </ChartBox>
      </div>

      <div className="bg-white rounded-2xl shadow p-4">
        <h2 className="font-semibold mb-2">Expenses by type · {rangeLabel}</h2>
        {categories.length === 0 ? (
          <p className="text-gray-500 py-16 text-center">No expenses in this range.</p>
        ) : (
          <PieView data={categories} height={260} />
        )}
      </div>
    </div>
  );
}