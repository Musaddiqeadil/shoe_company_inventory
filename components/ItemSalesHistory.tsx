import {
  formatPrice,
  formatSaleDate,
  paymentLabel,
  paymentModeOf,
} from "@/lib/constants";

export type HistoryRow = {
  id: string;
  size: number;
  quantity: number;
  listPrice: number | null;
  unitPrice: number;
  total: number;
  cashPaid: number | null;
  onlinePaid: number | null;
  soldAt: Date;
  note: string | null;
};

// How the sale was paid for, at a glance.
function PaymentTag({ sale }: { sale: HistoryRow }) {
  const mode = paymentModeOf(sale.cashPaid, sale.onlinePaid);
  const tone =
    mode === "Cash"
      ? "bg-green-50 text-green-800"
      : mode === "Online"
      ? "bg-blue-50 text-blue-800"
      : mode === "Split"
      ? "bg-gold/20 text-gold-dark"
      : "bg-cream-dark/50 text-ink-soft";
  return (
    <span className={"inline-block rounded-md px-2 py-0.5 text-xs font-medium " + tone}>
      {paymentLabel(sale.cashPaid, sale.onlinePaid)}
    </span>
  );
}

// Every sale of this one shoe. Deliberately shows only what the sold list
// shows in the open — the purchase price and the profit stay behind the seven
// taps on the sold list, and are not repeated here.
export default function ItemSalesHistory({ sales }: { sales: HistoryRow[] }) {
  if (sales.length === 0) {
    return (
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-ink">Sales history</h2>
        <p className="rounded-2xl border border-cream-dark bg-card p-6 text-center text-ink-soft">
          Never sold yet.
        </p>
      </section>
    );
  }

  const pairs = sales.reduce((sum, s) => sum + s.quantity, 0);
  const takings = sales.reduce((sum, s) => sum + s.total, 0);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-ink">Sales history</h2>
        <p className="text-sm text-ink-soft">
          {pairs} pair(s) sold over {sales.length} sale(s) ·{" "}
          <span className="font-semibold text-ink">{formatPrice(takings)}</span>
        </p>
      </div>

      {/* Mobile: stacked rows. A table of seven columns is unreadable on a
          phone, and this page is used standing in the shop. */}
      <ul className="space-y-2 sm:hidden">
        {sales.map((s) => (
          <li
            key={s.id}
            className="rounded-xl border border-cream-dark bg-card p-3 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium text-ink">{formatSaleDate(s.soldAt)}</p>
              <p className="shrink-0 font-semibold text-ink">
                {formatPrice(s.total)}
              </p>
            </div>
            <p className="text-xs text-gold-dark">
              size {s.size} · {s.quantity} pair(s) at {formatPrice(s.unitPrice)}
              {s.listPrice != null && s.unitPrice < s.listPrice && (
                <span className="text-red-600">
                  {" "}
                  · down from {formatPrice(s.listPrice)}
                </span>
              )}
            </p>
            <p className="mt-1">
              <PaymentTag sale={s} />
            </p>
            {s.note && <p className="mt-1 text-xs text-ink-soft">{s.note}</p>}
          </li>
        ))}
      </ul>

      {/* Desktop / tablet: table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-cream-dark bg-card shadow-sm sm:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-cream-dark/50 text-ink">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Size</th>
              <th className="px-4 py-3">Pairs</th>
              <th className="px-4 py-3">Listed</th>
              <th className="px-4 py-3">Sold at</th>
              <th className="px-4 py-3">Paid</th>
              <th className="px-4 py-3">Total</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => {
              const discounted =
                s.listPrice != null && s.unitPrice < s.listPrice;
              return (
                <tr key={s.id} className="border-t border-cream-dark/70">
                  <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                    {formatSaleDate(s.soldAt)}
                  </td>
                  <td className="px-4 py-3 text-ink">{s.size}</td>
                  <td className="px-4 py-3 text-ink">{s.quantity}</td>
                  <td className="px-4 py-3 text-ink-soft">
                    {s.listPrice != null ? formatPrice(s.listPrice) : "—"}
                  </td>
                  <td className="px-4 py-3 text-ink">
                    {formatPrice(s.unitPrice)}
                    {discounted && (
                      <span className="block text-xs text-red-600">
                        discounted
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <PaymentTag sale={s} />
                  </td>
                  <td className="px-4 py-3 font-semibold text-ink">
                    {formatPrice(s.total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
