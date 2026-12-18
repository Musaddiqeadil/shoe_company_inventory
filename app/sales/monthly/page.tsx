import Link from "next/link";
import MonthlyTable, { type MonthRow } from "@/components/MonthlyTable";
import SalesCharts, {
  type Bar,
  type DayTally,
} from "@/components/SalesCharts";
import { getSalesForReport } from "@/lib/data";
import { saleDayKey, todayInputValue } from "@/lib/constants";

export const dynamic = "force-dynamic";

// Sale days are stored as midday UTC, so the month is simply the first seven
// characters of the ISO date — no timezone arithmetic needed.
function monthLabel(date: Date) {
  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}


// ── The two charts' buckets ────────────────────────────────────────────────
// Both are built from a list of empty buckets first and filled afterwards, so
// a day or a month with no sales is drawn as a gap in the line of bars rather
// than vanishing and letting the one before it sit next to the one after.

// A sale's day is stored at midday UTC (see parseSaleDate), so walking back a
// day at a time in UTC lands on the same keys the sales carry.
function lastDays(count: number) {
  const today = new Date(`${todayInputValue()}T12:00:00.000Z`);
  const days: { key: string; date: Date }[] = [];
  for (let back = count - 1; back >= 0; back--) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - back);
    days.push({ key: saleDayKey(d), date: d });
  }
  return days;
}

function lastMonths(count: number) {
  const today = new Date(`${todayInputValue()}T12:00:00.000Z`);
  const months: { key: string; date: Date }[] = [];
  for (let back = count - 1; back >= 0; back--) {
    const d = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - back, 1, 12)
    );
    months.push({ key: d.toISOString().slice(0, 7), date: d });
  }
  return months;
}

// What one bar says when it is tapped: the pairs behind the money, so a tall
// bar from one expensive pair doesn't read as a busy day.
function note(sales: number, pairs: number) {
  return `${sales} sale(s) · ${pairs} pair(s)`;
}

export default async function MonthlySalesPage() {
  const sales = await getSalesForReport();

  // Newest month first — getSalesForReport already sorts by sale date. Note
  // what is NOT counted here: cost and profit never leave the server on this
  // page (see /api/sales/monthly-profit).
  const byMonth = new Map<string, MonthRow>();
  for (const s of sales) {
    const key = s.soldAt.toISOString().slice(0, 7);
    const m =
      byMonth.get(key) ??
      {
        key,
        label: monthLabel(s.soldAt),
        sales: 0,
        pairs: 0,
        revenue: 0,
        cash: 0,
        online: 0,
        unrecordedPay: 0,
        missingCost: 0,
      };
    m.sales += 1;
    m.pairs += s.quantity;
    m.revenue += s.total;

    // Cash and online add up to the sale, so they add up to the month — except
    // for sales entered before payments were tracked, which are set aside
    // rather than being dropped into one column or the other. That is why the
    // combined figure can come to less than what the month sold for.
    if (s.cashPaid == null && s.onlinePaid == null) {
      m.unrecordedPay += s.total;
    } else {
      m.cash += s.cashPaid ?? 0;
      m.online += s.onlinePaid ?? 0;
    }

    if (s.costPrice == null) m.missingCost += 1;
    byMonth.set(key, m);
  }

  // The charts count the same sales again, into their own buckets: the table
  // goes back to the very first sale, these two only as far as they say.
  const dayTally = new Map<string, { amount: number; sales: number; pairs: number }>();
  const monthTally = new Map<string, { amount: number; sales: number; pairs: number }>();
  for (const s of sales) {
    const day = saleDayKey(s.soldAt);
    const month = day.slice(0, 7);
    for (const [map, key] of [
      [dayTally, day],
      [monthTally, month],
    ] as const) {
      const t = map.get(key) ?? { amount: 0, sales: 0, pairs: 0 };
      t.amount += s.total;
      t.sales += 1;
      t.pairs += s.quantity;
      map.set(key, t);
    }
  }

  const NONE = { amount: 0, sales: 0, pairs: 0 };

  const dayBars: Bar[] = lastDays(30).map(({ key, date }) => {
    const t = dayTally.get(key) ?? NONE;
    return {
      key,
      label: String(date.getUTCDate()),
      full: date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }),
      amount: t.amount,
      note: note(t.sales, t.pairs),
    };
  });

  // Every day that sold anything, handed over once so the month picker can
  // rebuild any month it is asked for without another trip to the server.
  const dayList: DayTally[] = [...dayTally.entries()].map(([key, t]) => ({
    key,
    amount: t.amount,
    sales: t.sales,
    pairs: t.pairs,
  }));

  const monthBars: Bar[] = lastMonths(6).map(({ key, date }) => {
    const t = monthTally.get(key) ?? NONE;
    return {
      key,
      label: date.toLocaleDateString("en-IN", {
        month: "short",
        timeZone: "UTC",
      }),
      full: monthLabel(date),
      amount: t.amount,
      note: note(t.sales, t.pairs),
    };
  });

  const months = [...byMonth.values()];
  const grand = months.reduce(
    (t, m) => ({
      sales: t.sales + m.sales,
      pairs: t.pairs + m.pairs,
      revenue: t.revenue + m.revenue,
      cash: t.cash + m.cash,
      online: t.online + m.online,
      unrecordedPay: t.unrecordedPay + m.unrecordedPay,
      missingCost: t.missingCost + m.missingCost,
    }),
    {
      sales: 0,
      pairs: 0,
      revenue: 0,
      cash: 0,
      online: 0,
      unrecordedPay: 0,
      missingCost: 0,
    }
  );

  return (
    <div className="space-y-6">
      <div>
        <Link href="/sales" className="text-sm text-gold-dark hover:underline">
          ← Back to sold list
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-ink">Monthly totals</h1>
        <p className="text-ink-soft">
          What was sold each month, and how much of it came in as cash and as
          online.
        </p>
      </div>

      <SalesCharts
        days={dayBars}
        months={monthBars}
        monthOptions={months.map((m) => ({ key: m.key, label: m.label }))}
        dayTally={dayList}
      />

      {months.length === 0 ? (
        <p className="rounded-2xl border border-cream-dark bg-card p-8 text-center text-ink-soft">
          Nothing sold yet.
        </p>
      ) : (
        <MonthlyTable months={months} grand={grand} />
      )}
    </div>
  );
}
