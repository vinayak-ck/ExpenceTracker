"use client";

import { cloneElement } from "react";
import type { ReactElement } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";

export const COLORS = [
  "#3b82f6", "#f59e0b", "#16a34a", "#8b5cf6", "#ef4444",
  "#14b8a6", "#ec4899", "#6b7280", "#84cc16", "#06b6d4", "#f97316",
];

export const fmt = (v: unknown) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(v ?? 0));

export const compact = (v: unknown) =>
  new Intl.NumberFormat("en-IN", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(v ?? 0));

// Responsive on screen. With a fixed width (used for the PDF) it is drawn at exactly that size.
export function ChartBox({
  width,
  height,
  children,
}: {
  width?: number;
  height: number;
  children: ReactElement<{ width?: number; height?: number }>;
}) {
  if (width) return cloneElement(children, { width, height });
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>{children}</ResponsiveContainer>
    </div>
  );
}

type Slice = { name: string; value: number };

export function PieView({
  data,
  width,
  height = 260,
}: {
  data: Slice[];
  width?: number;
  height?: number;
}) {
  const print = !!width;
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const labelFn = (e: { name?: string | number }) => {
    const v = data.find((d) => d.name === e.name)?.value ?? 0;
    return `${e.name} ${Math.round((v / total) * 100)}%`;
  };

  return (
    <ChartBox width={width} height={height}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          outerRadius={print ? 80 : "65%"}
          isAnimationActive={false}
          label={print ? labelFn : false}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(v) => fmt(v)} />
        {!print && <Legend />}
      </PieChart>
    </ChartBox>
  );
}

export function InvestmentLine({
  series,
  width,
}: {
  series: { date: string; invested: number; value: number }[];
  width?: number;
}) {
  return (
    <div className="bg-white rounded-2xl shadow p-4">
      <h2 className="font-semibold mb-2">Invested vs current value</h2>
      <ChartBox width={width} height={280}>
        <LineChart data={series}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d) => String(d).slice(5)} />
          <YAxis width={48} tick={{ fontSize: 11 }} tickFormatter={(v) => compact(v)} />
          <Tooltip formatter={(v) => fmt(v)} />
          <Legend />
          <Line
            type="stepAfter"
            dataKey="invested"
            name="Invested"
            stroke="#6b7280"
            strokeWidth={2}
            dot={{ r: 3 }}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="value"
            name="Current value"
            stroke="#16a34a"
            strokeWidth={2}
            dot={{ r: 3 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ChartBox>
      <p className="text-xs text-gray-500 mt-1">
        Green above grey = profit. Green below grey = loss.
      </p>
    </div>
  );
}

export function InvestmentBars({
  funds,
  width,
}: {
  funds: { name: string; invested: number; current: number }[];
  width?: number;
}) {
  return (
    <div className="bg-white rounded-2xl shadow p-4">
      <h2 className="font-semibold mb-2">Each investment: invested vs current</h2>
      <ChartBox width={width} height={280}>
        <BarChart data={funds}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis width={48} tick={{ fontSize: 11 }} tickFormatter={(v) => compact(v)} />
          <Tooltip formatter={(v) => fmt(v)} />
          <Legend />
          <Bar dataKey="invested" name="Invested" fill="#9ca3af" isAnimationActive={false} />
          <Bar dataKey="current" name="Current value" fill="#16a34a" isAnimationActive={false} />
        </BarChart>
      </ChartBox>
    </div>
  );
}

export function AllocationPie({ data, width }: { data: Slice[]; width?: number }) {
  return (
    <div className="bg-white rounded-2xl shadow p-4">
      <h2 className="font-semibold mb-2">Portfolio by type (current value)</h2>
      {data.length === 0 ? (
        <p className="text-gray-500 py-16 text-center">Nothing to show yet.</p>
      ) : (
        <PieView data={data} width={width} height={280} />
      )}
    </div>
  );
}