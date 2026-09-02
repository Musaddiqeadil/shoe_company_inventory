"use client";

import { formatPrice } from "@/lib/constants";
import { useSecretReveal } from "@/lib/useSecretReveal";

export type MonthRow = {
  key: string; // "2026-08"
  label: string; // "August 2026"
  sales: number;
  pairs: number;
  revenue: number;
  cash: number; // taken in notes
  online: number; // taken by UPI, card or transfer
  unrecordedPay: number; // sold before payments were tracked
  missingCost: number;
};

// Cash plus online. Equal to what the month sold for once every sale in it has
// its payment recorded — which is the point of showing them side by side.
export type MonthTotals = Omit<MonthRow, "key" | "label">;

type Profits = {
  months: Record<string, { cost: number; profit: number }>;
  total: { cost: number; profit: number };
};

// Sales and takings are on the page. Cost and profit are not — they arrive
// only when the Total profit card is tapped seven times, and go again after
// five seconds.
export default function MonthlyTable({
  months,
  grand,
}: {
  months: MonthRow[];
  grand: MonthTotals;
}) {
  const { revealed, tap } = useSecretReveal(async () => {
    try {
      const res = await fetch("/api/sales/monthly-profit");
      if (!res.ok) return null;
      return (await res.json()) as Profits;
    } catch {
      return null;
    }
  });

  const hidden = "•••";
  const monthCost = (key: string) =>
    revealed ? formatPrice(revealed.months[key]?.cost ?? 0) : hidden;
  const monthProfit = (key: string) =>
    revealed ? formatPrice(revealed.months[key]?.profit ?? 0) : hidden;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <SummaryCard label="Total sold" value={formatPrice(grand.revenue)} />
        <SummaryCard
          label="Cash"
          value={formatPrice(grand.cash)}
          hint={`${share(grand.cash, grand.cash + grand.online)} of what was taken`}
        />
        <SummaryCard
          label="Online"
          value={formatPrice(grand.online)}
          hint={`${share(grand.online, grand.cash + grand.online)} of what was taken`}
        />
        <button
          type="button"
          onClick={tap}
          className="select-none rounded-xl border border-gold/60 bg-card px-4 py-3 text-left shadow-sm transition-colors hover:border-gold"
        >
          <p className="text-xs uppercase tracking-wide text-gold-dark">
            Total profit
          </p>
          <p
            className={
              "text-xl font-bold " +
              (revealed ? "text-green-700" : "tracking-widest text-ink-soft")
            }
          >
            {revealed ? formatPrice(revealed.total.profit) : hidden}
          </p>
          {revealed && (
            <p className="text-[11px] text-ink-soft">hides in 5 seconds</p>
          )}
        </button>
        <SummaryCard label="Pairs" value={String(grand.pairs)} />
      </div>

      {/* Mobile: one card per month */}
      <ul className="space-y-3 sm:hidden">
        {months.map((m) => (
          <li
            key={m.key}
            className="rounded-xl border border-cream-dark bg-card p-4 shadow-sm"
          >
            <div className="flex items-baseline justify-between">
              <p className="font-semibold text-ink">{m.label}</p>
              <p className="font-bold text-ink">{formatPrice(m.revenue)}</p>
            </div>
            <p className="mt-1 text-sm text-ink-soft">
              {m.sales} sale(s) · {m.pairs} pair(s)
            </p>
            <dl className="mt-2 grid grid-cols-3 gap-2 rounded-lg bg-cream-dark/30 px-3 py-2 text-center">
              <div>
                <dt className="text-[11px] uppercase text-gold-dark">Cash</dt>
                <dd className="text-sm font-semibold text-ink">
                  {formatPrice(m.cash)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase text-gold-dark">Online</dt>
                <dd className="text-sm font-semibold text-ink">
                  {formatPrice(m.online)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase text-gold-dark">
                  Combined
                </dt>
                <dd className="text-sm font-semibold text-ink">
                  {formatPrice(m.cash + m.online)}
                </dd>
              </div>
            </dl>
            {m.unrecordedPay > 0 && (
              <p className="mt-1 text-xs text-ink-soft">
                {formatPrice(m.unrecordedPay)} with no payment method recorded.
              </p>
            )}
            <p className="mt-1 text-sm">
              <span className="text-ink-soft">Profit </span>
              <span
                className={
                  revealed ? "font-semibold text-green-700" : "text-ink-soft"
                }
              >
                {monthProfit(m.key)}
              </span>
            </p>
            {m.missingCost > 0 && (
              <p className="mt-1 text-xs text-red-600">
                {m.missingCost} sale(s) had no purchase price — profit reads
                higher than it really is.
              </p>
            )}
          </li>
        ))}
      </ul>

      {/* Desktop / tablet: table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-cream-dark bg-card shadow-sm sm:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-cream-dark/50 text-ink">
            <tr>
              <th className="px-4 py-3">Month</th>
              <th className="px-4 py-3">Sales</th>
              <th className="px-4 py-3">Pairs</th>
              <th className="px-4 py-3">Cash</th>
              <th className="px-4 py-3">Online</th>
              <th className="px-4 py-3">Combined</th>
              <th className="px-4 py-3">Sold for</th>
              <th className="px-4 py-3">Cost</th>
              <th className="px-4 py-3">Profit</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.key} className="border-t border-cream-dark/70">
                <td className="px-4 py-3 font-medium text-ink">
                  {m.label}
                  {m.missingCost > 0 && (
                    <span className="block text-xs text-red-600">
                      {m.missingCost} without purchase price
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-ink">{m.sales}</td>
                <td className="px-4 py-3 text-ink">{m.pairs}</td>
                <td className="px-4 py-3 text-ink">{formatPrice(m.cash)}</td>
                <td className="px-4 py-3 text-ink">{formatPrice(m.online)}</td>
                <td className="px-4 py-3 font-semibold text-ink">
                  {formatPrice(m.cash + m.online)}
                </td>
                <td className="px-4 py-3 text-ink">
                  {formatPrice(m.revenue)}
                  {m.unrecordedPay > 0 && (
                    <span className="block text-xs text-ink-soft">
                      {formatPrice(m.unrecordedPay)} not recorded
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-ink-soft">{monthCost(m.key)}</td>
                <td
                  className={
                    "px-4 py-3 " +
                    (revealed ? "font-semibold text-green-700" : "text-ink-soft")
                  }
                >
                  {monthProfit(m.key)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-cream-dark bg-cream-dark/30">
              <td className="px-4 py-3 font-semibold text-ink">All time</td>
              <td className="px-4 py-3 font-semibold text-ink">{grand.sales}</td>
              <td className="px-4 py-3 font-semibold text-ink">{grand.pairs}</td>
              <td className="px-4 py-3 font-semibold text-ink">
                {formatPrice(grand.cash)}
              </td>
              <td className="px-4 py-3 font-semibold text-ink">
                {formatPrice(grand.online)}
              </td>
              <td className="px-4 py-3 font-bold text-ink">
                {formatPrice(grand.cash + grand.online)}
              </td>
              <td className="px-4 py-3 font-semibold text-ink">
                {formatPrice(grand.revenue)}
              </td>
              <td className="px-4 py-3 font-semibold text-ink-soft">
                {revealed ? formatPrice(revealed.total.cost) : hidden}
              </td>
              <td
                className={
                  "px-4 py-3 " +
                  (revealed ? "font-bold text-green-700" : "text-ink-soft")
                }
              >
                {revealed ? formatPrice(revealed.total.profit) : hidden}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-cream-dark bg-card px-4 py-3 shadow-sm">
      <p className="text-xs uppercase tracking-wide text-gold-dark">{label}</p>
      <p className="text-xl font-bold text-ink">{value}</p>
      {hint && <p className="text-[11px] text-ink-soft">{hint}</p>}
    </div>
  );
}

// "62%" of the takings, or a dash when nothing has been taken yet — dividing
// by an empty month would otherwise read as NaN.
function share(part: number, whole: number) {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "—";
}
