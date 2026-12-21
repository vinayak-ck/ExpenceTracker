"use client";

import { useRef, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import {
  ChartBox,
  PieView,
  InvestmentLine,
  AllocationPie,
  compact,
} from "../investments/GrowthCharts";

type BarRow = { label: string; income: number; expense: number };
type Cat = { name: string; value: number };
type Row = {
  id: string;
  date: string;
  type: string;
  amount: number;
  category: string;
  wallet: string;
  note: string;
};
type InvRow = {
  id: string;
  name: string;
  type: string;
  invested: number;
  value: number;
  gain: number;
  gainPct: number;
};

type Props = {
  from: string;
  to: string;
  income: number;
  expense: number;
  bars: BarRow[];
  expenseCats: Cat[];
  incomeCats: Cat[];
  rows: Row[];
  invTotals: { invested: number; value: number; gain: number; pct: number };
  invSeries: { date: string; invested: number; value: number }[];
  invByType: { name: string; value: number }[];
  invRows: InvRow[];
};

const inr = (v: unknown) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(v ?? 0));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function PieCard({ title, data, print }: { title: string; data: Cat[]; print: boolean }) {
  return (
    <div className="border rounded-xl p-3 bg-white">
      <h3 className="font-semibold mb-2">{title}</h3>
      {data.length === 0 ? (
        <p className="text-gray-500 py-12 text-center text-sm">No data in this range.</p>
      ) : (
        <PieView data={data} width={print ? 410 : undefined} height={240} />
      )}
    </div>
  );
}

function TxnTable({ rows, print }: { rows: Row[]; print: boolean }) {
  return (
    <table className={`w-full text-sm ${print ? "" : "min-w-[560px]"}`}>
      <thead>
        <tr className="text-left border-b">
          <th className="py-1 pr-2">Date</th>
          <th className="py-1 pr-2">Category</th>
          <th className="py-1 pr-2">Wallet</th>
          <th className="py-1 pr-2">Note</th>
          <th className="py-1 text-right">Amount</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} className="border-b">
            <td className="py-1 pr-2 whitespace-nowrap">{r.date}</td>
            <td className="py-1 pr-2">{r.category}</td>
            <td className="py-1 pr-2">{r.wallet}</td>
            <td className="py-1 pr-2">{r.note}</td>
            <td
              className={`py-1 text-right whitespace-nowrap ${
                r.type === "income" ? "text-green-600" : "text-red-600"
              }`}
            >
              {r.type === "income" ? "+" : "-"}
              {inr(r.amount)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Body({ print, ...p }: Props & { print: boolean }) {
  const net = p.income - p.expense;
  const invColor = p.invTotals.gain >= 0 ? "text-green-600" : "text-red-600";
  const blk = print ? { "data-pdf-block": "" } : {};
  const cards = print ? "grid grid-cols-3 gap-3" : "grid grid-cols-1 sm:grid-cols-3 gap-3";
  const pair = print ? "grid grid-cols-2 gap-3" : "grid grid-cols-1 md:grid-cols-2 gap-3";
  const halfW = print ? 400 : undefined;

  // in the PDF the transactions are split into chunks so no row is cut by a page break
  const chunks: Row[][] = [];
  if (print) for (let i = 0; i < p.rows.length; i += 28) chunks.push(p.rows.slice(i, i + 28));

  return (
    <div
      className={
        print ? "space-y-4 bg-white" : "bg-white rounded-2xl shadow p-4 sm:p-5 space-y-5"
      }
    >
      <div {...blk} className="bg-white space-y-4">
        <div>
          <h2 className="text-xl font-bold">Expense Report</h2>
          <p className="text-sm text-gray-500">
            {p.from} to {p.to}
          </p>
        </div>
        <div className={cards}>
          <div className="border rounded-xl p-3">
            <p className="text-xs text-gray-500">Total income</p>
            <p className="font-semibold text-green-600 break-words">{inr(p.income)}</p>
          </div>
          <div className="border rounded-xl p-3">
            <p className="text-xs text-gray-500">Total expense</p>
            <p className="font-semibold text-red-600 break-words">{inr(p.expense)}</p>
          </div>
          <div className="border rounded-xl p-3">
            <p className="text-xs text-gray-500">Net (saved)</p>
            <p
              className={`font-semibold break-words ${
                net >= 0 ? "text-green-600" : "text-red-600"
              }`}
            >
              {inr(net)}
            </p>
          </div>
        </div>
      </div>

      <div {...blk} className="border rounded-xl p-3 bg-white">
        <h3 className="font-semibold mb-2">Income vs Expense</h3>
        <ChartBox width={print ? 870 : undefined} height={260}>
          <BarChart data={p.bars}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
            <YAxis width={48} tick={{ fontSize: 11 }} tickFormatter={(v) => compact(v)} />
            <Tooltip formatter={(v) => inr(v)} />
            <Legend />
            <Bar dataKey="income" fill="#16a34a" name="Income" isAnimationActive={false} />
            <Bar dataKey="expense" fill="#dc2626" name="Expense" isAnimationActive={false} />
          </BarChart>
        </ChartBox>
      </div>

      <div {...blk} className={pair}>
        <PieCard title="Expenses by type" data={p.expenseCats} print={print} />
        <PieCard title="Income by source" data={p.incomeCats} print={print} />
      </div>

      {p.invRows.length > 0 && (
        <>
          <div {...blk} className="bg-white space-y-3">
            <div>
              <h2 className="text-lg font-bold">Investments</h2>
              <p className="text-sm text-gray-500">As of {p.to}</p>
            </div>
            <div className={cards}>
              <div className="border rounded-xl p-3">
                <p className="text-xs text-gray-500">Invested</p>
                <p className="font-semibold break-words">{inr(p.invTotals.invested)}</p>
              </div>
              <div className="border rounded-xl p-3">
                <p className="text-xs text-gray-500">Current value</p>
                <p className="font-semibold break-words">{inr(p.invTotals.value)}</p>
              </div>
              <div className="border rounded-xl p-3">
                <p className="text-xs text-gray-500">Profit / Loss</p>
                <p className={`font-semibold break-words ${invColor}`}>
                  {inr(p.invTotals.gain)} ({p.invTotals.pct >= 0 ? "+" : ""}
                  {p.invTotals.pct.toFixed(2)}%)
                </p>
              </div>
            </div>
          </div>

          <div {...blk} className={pair}>
            <InvestmentLine series={p.invSeries} width={halfW} />
            <AllocationPie data={p.invByType} width={halfW} />
          </div>

          <div {...blk} className="bg-white overflow-x-auto">
            <table className={`w-full text-sm ${print ? "" : "min-w-[560px]"}`}>
              <thead>
                <tr className="text-left border-b">
                  <th className="py-1 pr-2">Investment</th>
                  <th className="py-1 pr-2">Type</th>
                  <th className="py-1 pr-2 text-right">Invested</th>
                  <th className="py-1 pr-2 text-right">Value</th>
                  <th className="py-1 text-right">Profit / Loss</th>
                </tr>
              </thead>
              <tbody>
                {p.invRows.map((r) => (
                  <tr key={r.id} className="border-b">
                    <td className="py-1 pr-2">{r.name}</td>
                    <td className="py-1 pr-2">{r.type}</td>
                    <td className="py-1 pr-2 text-right whitespace-nowrap">{inr(r.invested)}</td>
                    <td className="py-1 pr-2 text-right whitespace-nowrap">{inr(r.value)}</td>
                    <td
                      className={`py-1 text-right whitespace-nowrap ${
                        r.gain >= 0 ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {inr(r.gain)} ({r.gainPct >= 0 ? "+" : ""}
                      {r.gainPct.toFixed(2)}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {print ? (
        chunks.length === 0 ? (
          <div {...blk} className="bg-white">
            <h3 className="font-semibold mb-2">Transactions (0)</h3>
            <p className="text-gray-500 text-sm">No transactions in this range.</p>
          </div>
        ) : (
          chunks.map((c, idx) => (
            <div key={idx} {...blk} className="bg-white">
              {idx === 0 && (
                <h3 className="font-semibold mb-2">Transactions ({p.rows.length})</h3>
              )}
              <TxnTable rows={c} print />
            </div>
          ))
        )
      ) : (
        <div>
          <h3 className="font-semibold mb-2">Transactions ({p.rows.length})</h3>
          <div className="overflow-x-auto">
            <TxnTable rows={p.rows} print={false} />
          </div>
          {p.rows.length === 0 && (
            <p className="text-gray-500 py-4 text-center">No transactions in this range.</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function ReportView(props: Props) {
  const printRef = useRef<HTMLDivElement>(null);
  const [printing, setPrinting] = useState(false);
  const [busy, setBusy] = useState(false);

  async function downloadPdf() {
    setBusy(true);
    setPrinting(true); // mounts the fixed-width copy of the report
    try {
      await sleep(700); // let the copy and its charts finish drawing
      const el = printRef.current;
      if (!el) throw new Error("print copy not ready");

      const html2canvas = (await import("html2canvas-pro")).default;
      const { jsPDF } = await import("jspdf");

      const pdf = new jsPDF("p", "mm", "a4");
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const gap = 4;
      const maxW = pageW - margin * 2;
      const maxH = pageH - margin * 2;
      let y = margin;

      const blocks = Array.from(el.querySelectorAll<HTMLElement>("[data-pdf-block]"));
      for (const block of blocks) {
        const canvas = await html2canvas(block, {
          scale: 2,
          backgroundColor: "#ffffff",
          windowWidth: 1000,
        });
        let w = maxW;
        let h = (canvas.height * w) / canvas.width;
        if (h > maxH) {
          w = (w * maxH) / h;
          h = maxH;
        }
        if (y + h > pageH - margin && y > margin) {
          pdf.addPage();
          y = margin;
        }
        pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", margin, y, w, h);
        y += h + gap;
      }

      pdf.save(`report_${props.from}_to_${props.to}.pdf`);
    } catch (e) {
      console.error(e);
      alert("Could not create the PDF. Check the browser console for details.");
    }
    setPrinting(false);
    setBusy(false);
  }

  return (
    <div className="space-y-3">
      <button
        onClick={downloadPdf}
        disabled={busy}
        className="bg-black text-white rounded-lg px-4 py-2 disabled:opacity-50"
      >
        {busy ? "Creating PDF..." : "Download PDF"}
      </button>

      <Body {...props} print={false} />

      {printing && (
        <div
          ref={printRef}
          aria-hidden="true"
          style={{
            position: "absolute",
            left: -10000,
            top: 0,
            width: 900,
            background: "#ffffff",
          }}
        >
          <Body {...props} print />
        </div>
      )}
    </div>
  );
}