"use client";

import { useMemo, useState } from "react";
import { formatPrice } from "@/lib/constants";

// One column of a chart: the money it stands for, what to call it on the axis,
// and the fuller name the tooltip uses.
export type Bar = {
  key: string;
  label: string; // short, for under the bar — "4", "Aug"
  full: string; // spelled out, for the tooltip — "4 Aug 2026"
  amount: number;
  note: string; // the second tooltip line — pairs, sales
};

// What one day took, as the server counted it. Only days that sold anything
// are sent; the charts fill the rest in as empty columns.
export type DayTally = {
  key: string; // "2026-11-04"
  amount: number;
  sales: number;
  pairs: number;
};

// Bars are drawn with plain boxes rather than an SVG path: thirty of them have
// to reflow for a phone, and a flex row already does that for free. The height
// is the only thing that carries a number.
//
// Gold is the shop's colour but it sits at 2.5:1 on white — too faint for the
// bar to carry the reading on its own, so every bar is written out as well.
// The darker gold is what actually gets painted.
const BAR = "#a9884a";

// ₹4,400 over a bar two characters wide does not fit, so thousands are cut
// short. The exact rupee is still a tap away, and the totals above each chart
// are never shortened.
function shortPrice(rupees: number) {
  if (rupees >= 100000) return "₹" + (rupees / 100000).toFixed(1) + "L";
  if (rupees >= 1000) return "₹" + (rupees / 1000).toFixed(1) + "k";
  return "₹" + rupees;
}

function note(sales: number, pairs: number) {
  return `${sales} sale(s) · ${pairs} pair(s)`;
}

function Chart({
  bars,
  everyNthLabel = 1,
  empty,
}: {
  bars: Bar[];
  everyNthLabel?: number;
  empty: string;
}) {
  // Which bar is being pointed at — on a phone that is the one last tapped,
  // which is why this is state and not a CSS hover.
  const [active, setActive] = useState<number | null>(null);

  const top = Math.max(...bars.map((b) => b.amount), 0);
  const total = bars.reduce((sum, b) => sum + b.amount, 0);

  // A month's worth of columns is too narrow for ₹4.4k lying flat, so past a
  // dozen bars the amounts stand on end instead of overlapping each other.
  const dense = bars.length > 12;

  if (total === 0) {
    return (
      <p className="rounded-xl bg-cream-dark/30 px-4 py-10 text-center text-sm text-ink-soft">
        {empty}
      </p>
    );
  }

  const shown = active != null ? bars[active] : null;

  return (
    <div>
      {/* The tooltip sits above the plot in its own row rather than floating
          over a bar, so it can never cover the column being read. */}
      <p className="mb-2 h-9 text-sm">
        {shown ? (
          <span className="inline-block rounded-lg bg-ink px-3 py-1.5 text-cream">
            <span className="font-semibold text-gold">
              {formatPrice(shown.amount)}
            </span>{" "}
            · {shown.full}
            <span className="block text-xs text-cream/70">{shown.note}</span>
          </span>
        ) : (
          <span className="text-ink-soft">
            Tap a bar for the exact figure and the pairs behind it.
          </span>
        )}
      </p>

      <div>
        <div
          className={
            "flex items-end gap-[2px] border-b border-cream-dark " +
            (dense ? "h-56" : "h-44")
          }
        >
          {bars.map((b, i) => {
            const height = top === 0 ? 0 : (b.amount / top) * 100;
            const on = active === i;
            return (
              <button
                key={b.key}
                type="button"
                onClick={() => setActive(on ? null : i)}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                aria-label={`${b.full}: ${formatPrice(b.amount)}`}
                className="flex h-full flex-1 flex-col justify-end"
              >
                {/* The label row is the same height in every column, so taking
                    it out of the plot leaves the bars in proportion. A day
                    that sold nothing has no amount worth printing. */}
                <span
                  className={
                    "flex shrink-0 items-end justify-center text-ink " +
                    (dense
                      ? "h-11 text-[9px] font-medium"
                      : "h-5 text-[10px] font-semibold")
                  }
                >
                  <span
                    className="whitespace-nowrap"
                    style={
                      dense
                        ? { writingMode: "vertical-rl", rotate: "180deg" }
                        : undefined
                    }
                  >
                    {b.amount > 0 ? shortPrice(b.amount) : ""}
                  </span>
                </span>

                <span className="flex flex-1 items-end">
                  {/* An empty day still gets a hairline, so the gap reads as
                      "nothing sold" and not as a missing column. */}
                  <span
                    style={{
                      height: `${height}%`,
                      backgroundColor: BAR,
                      opacity: on ? 1 : 0.85,
                    }}
                    className="block w-full min-h-[2px] rounded-t-[4px]"
                  />
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex gap-[2px]">
          {bars.map((b, i) => (
            <span
              key={b.key}
              className="flex-1 pt-1 text-center text-[10px] text-ink-soft"
            >
              {i % everyNthLabel === 0 || active === i ? b.label : ""}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Panel({
  title,
  total,
  children,
  heading,
}: {
  title: string;
  total?: number;
  children: React.ReactNode;
  heading?: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-cream-dark bg-card p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold text-ink">{title}</h2>
        {heading}
        {total != null && (
          <p className="text-sm text-ink-soft">
            {formatPrice(total)} taken in all
          </p>
        )}
      </div>
      {children}
    </section>
  );
}

// Any month the shop has sold in, day by day. The month list comes from the
// server; the days are rebuilt here from the same tally the other charts use,
// so picking a month costs nothing but a re-render.
function MonthPicker({
  months,
  tally,
}: {
  months: { key: string; label: string }[];
  tally: Record<string, DayTally>;
}) {
  const [picked, setPicked] = useState(months[0]?.key ?? "");

  const bars = useMemo<Bar[]>(() => {
    if (!picked) return [];
    const [year, month] = picked.split("-").map(Number);
    // Day 0 of the next month is the last day of this one.
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();

    return Array.from({ length: days }, (_, i) => {
      const day = i + 1;
      const key = `${picked}-${String(day).padStart(2, "0")}`;
      const t = tally[key];
      return {
        key,
        label: String(day),
        full: new Date(Date.UTC(year, month - 1, day, 12)).toLocaleDateString(
          "en-IN",
          { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }
        ),
        amount: t?.amount ?? 0,
        note: note(t?.sales ?? 0, t?.pairs ?? 0),
      };
    });
  }, [picked, tally]);

  const total = bars.reduce((s, b) => s + b.amount, 0);

  if (months.length === 0) return null;

  return (
    <Panel
      title="Any month, day by day"
      heading={
        <select
          value={picked}
          onChange={(e) => setPicked(e.target.value)}
          aria-label="Month to show"
          className="rounded-lg border border-cream-dark bg-card px-3 py-1.5 text-sm text-ink outline-none focus:border-gold focus:ring-2 focus:ring-gold/30"
        >
          {months.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>
      }
      total={total}
    >
      {/* A month is 28–31 columns, so only every fifth date is written —
          plus whichever one is being read. */}
      <Chart bars={bars} everyNthLabel={5} empty="Nothing sold that month." />
    </Panel>
  );
}

// The charts above the monthly table: the shape of the last month day by day,
// of the last half-year month by month, and any single month on demand. All
// three plot money taken, which is the number the table also leads with.
export default function SalesCharts({
  days,
  months,
  monthOptions,
  dayTally,
}: {
  days: Bar[];
  months: Bar[];
  monthOptions: { key: string; label: string }[];
  dayTally: DayTally[];
}) {
  const tally = useMemo(
    () => Object.fromEntries(dayTally.map((d) => [d.key, d])),
    [dayTally]
  );

  return (
    <div className="space-y-4">
      <Panel
        title="Last 30 days"
        total={days.reduce((s, b) => s + b.amount, 0)}
      >
        {/* Thirty dates will not fit under thirty bars on a phone, so only
            every fifth is written — plus whichever one is being read. */}
        <Chart
          bars={days}
          everyNthLabel={5}
          empty="Nothing sold in the last 30 days."
        />
      </Panel>

      <Panel
        title="Last 6 months"
        total={months.reduce((s, b) => s + b.amount, 0)}
      >
        <Chart bars={months} empty="Nothing sold in the last 6 months." />
      </Panel>

      <MonthPicker months={monthOptions} tally={tally} />
    </div>
  );
}
