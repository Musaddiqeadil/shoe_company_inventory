"use client";

import { useState } from "react";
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

// Bars are drawn with plain boxes rather than an SVG path: thirty of them have
// to reflow for a phone, and a flex row already does that for free. The height
// is the only thing that carries a number.
//
// Gold is the shop's colour but it sits at 2.5:1 on white — too faint for the
// bar to carry the reading on its own, so the figure is written out above the
// tallest bar and every bar says its amount on a tap. The darker gold is what
// actually gets painted.
const BAR = "#a9884a";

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

  if (total === 0) {
    return (
      <p className="rounded-xl bg-cream-dark/30 px-4 py-10 text-center text-sm text-ink-soft">
        {empty}
      </p>
    );
  }

  const peak = bars.findIndex((b) => b.amount === top);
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
            Tap a bar to see what that one came to.
          </span>
        )}
      </p>

      <div className="relative">
        {/* The top of the scale is written above the tallest bar itself rather
            than in the corner: the same number twice collides as soon as the
            peak falls on the right-hand edge. */}
        <div className="flex h-44 items-end gap-[2px] border-b border-cream-dark pt-5">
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
                className="group relative flex h-full flex-1 items-end"
              >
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
                {i === peak && (
                  <span className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold text-ink">
                    {formatPrice(b.amount)}
                  </span>
                )}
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

// The two charts above the monthly table: the shape of the last month day by
// day, and of the last half-year month by month. Both plot money taken, which
// is the number the table underneath also leads with.
export default function SalesCharts({
  days,
  months,
}: {
  days: Bar[];
  months: Bar[];
}) {
  const dayTotal = days.reduce((s, b) => s + b.amount, 0);
  const monthTotal = months.reduce((s, b) => s + b.amount, 0);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-cream-dark bg-card p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold text-ink">Last 30 days</h2>
          <p className="text-sm text-ink-soft">
            {formatPrice(dayTotal)} taken in all
          </p>
        </div>
        {/* Thirty dates will not fit under thirty bars on a phone, so only
            every fifth is written — plus whichever one is being read. */}
        <Chart bars={days} everyNthLabel={5} empty="Nothing sold in the last 30 days." />
      </section>

      <section className="rounded-2xl border border-cream-dark bg-card p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold text-ink">Last 6 months</h2>
          <p className="text-sm text-ink-soft">
            {formatPrice(monthTotal)} taken in all
          </p>
        </div>
        <Chart bars={months} empty="Nothing sold in the last 6 months." />
      </section>
    </div>
  );
}
