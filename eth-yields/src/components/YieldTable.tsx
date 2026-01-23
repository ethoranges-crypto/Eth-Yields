"use client";

import { useMemo, useState } from "react";
import type { Opportunity } from "@/lib/yields";

type Props = {
  opportunities: Opportunity[];
};

function formatUsd(n: number) {
  return n >= 1e9
    ? `$${(n / 1e9).toFixed(1)}B`
    : n >= 1e6
    ? `$${(n / 1e6).toFixed(0)}M`
    : `$${n.toFixed(0)}`;
}

export default function YieldTable({ opportunities }: Props) {
  const [protocol, setProtocol] = useState("All");
  const [minApy, setMinApy] = useState(0);

  const protocols = useMemo(() => {
    return ["All", ...Array.from(new Set(opportunities.map((x) => x.protocol)))];
  }, [opportunities]);

  const rows = useMemo(() => {
    return opportunities
      .filter((r) => (protocol === "All" ? true : r.protocol === protocol))
      .filter((r) => r.apyPct >= minApy)
      .sort((a, b) => b.apyPct - a.apyPct);
  }, [opportunities, protocol, minApy]);

  return (
    <section className="mx-auto max-w-6xl px-6 pb-20">
      {/* Filter Section */}
      <div className="mb-4 rounded-xl border-2 border-violet-200/50 bg-violet-100/40 p-4 backdrop-blur-sm shadow-lg">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-800">Protocol</label>
            <select
              className="rounded-lg border-2 border-violet-200/50 bg-white/90 px-3 py-2 text-slate-800 font-medium focus:outline-none focus:border-violet-400 transition-colors"
              value={protocol}
              onChange={(e) => setProtocol(e.target.value)}
            >
              {protocols.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-800">Min APY (%)</label>
            <input
              type="number"
              className="w-32 rounded-lg border-2 border-violet-200/50 bg-white/90 px-3 py-2 text-slate-800 font-medium focus:outline-none focus:border-violet-400 transition-colors"
              value={minApy}
              min={0}
              step={0.1}
              onChange={(e) => setMinApy(Number(e.target.value))}
            />
          </div>

          <div className="ml-auto text-sm font-medium text-slate-700">
            Showing {rows.length} of {opportunities.length}
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="overflow-x-auto rounded-xl border-2 border-violet-200/50 bg-violet-100/40 backdrop-blur-sm shadow-lg">
        <table className="w-full border-collapse text-left">
          <thead className="bg-violet-200/50">
            <tr>
              <th className="px-4 py-3 font-bold text-slate-900">Protocol</th>
              <th className="px-4 py-3 font-bold text-slate-900">Yield Product</th>
              <th className="px-4 py-3 font-bold text-slate-900">TVL</th>
              <th className="px-4 py-3 font-bold text-slate-900">APY</th>
              <th className="px-4 py-3 font-bold text-slate-900">Link</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={`${r.protocol}-${r.product}`}
                className="border-t-2 border-violet-200/30 hover:bg-white/30 transition-colors"
              >
                <td className="px-4 py-3 font-semibold text-slate-900">{r.protocol}</td>
                <td className="px-4 py-3 text-slate-800">{r.product}</td>
                <td className="px-4 py-3 text-slate-800">{formatUsd(r.tvlUsd)}</td>
                <td className="px-4 py-3 font-medium text-slate-800">{r.apyPct.toFixed(1)}%</td>
                <td className="px-4 py-3">
                  <a
                    className="text-violet-600 hover:text-violet-700 font-medium hover:underline transition-colors"
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View
                  </a>
                </td>
              </tr>
            ))}

            {rows.length === 0 && (
              <tr className="border-t-2 border-violet-200/30">
                <td colSpan={5} className="px-4 py-6 text-center text-slate-600 font-medium">
                  No opportunities match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}