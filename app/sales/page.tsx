import ScrollMemory from "@/components/ScrollMemory";
import SellByIdBox from "@/components/SellByIdBox";
import SoldList from "@/components/SoldList";
import { getAllSales } from "@/lib/data";
import { formatPrice, saleDayKey, todayInputValue } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function SalesPage() {
  const sales = await getAllSales();

  const today = todayInputValue();
  const todaySales = sales.filter((s) => saleDayKey(s.soldAt) === today);
  const todayTotal = todaySales.reduce((sum, s) => sum + s.total, 0);
  const todayPairs = todaySales.reduce((sum, s) => sum + s.quantity, 0);

  // What is in the drawer against what came in online — the split the shop
  // needs at closing time.
  const todayCash = todaySales.reduce((sum, s) => sum + (s.cashPaid ?? 0), 0);
  const todayOnline = todaySales.reduce(
    (sum, s) => sum + (s.onlinePaid ?? 0),
    0
  );

  return (
    <div className="space-y-6">
      <ScrollMemory />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Sold</h1>
          <p className="text-ink-soft">
            Everything sold, newest first. Stock is already adjusted.
          </p>
        </div>
        <div className="rounded-xl border border-cream-dark bg-card px-4 py-2 text-right shadow-sm">
          <p className="text-xs uppercase tracking-wide text-gold-dark">Today</p>
          <p className="text-lg font-bold text-ink">{formatPrice(todayTotal)}</p>
          <p className="text-xs text-ink-soft">
            {todaySales.length} sale(s) · {todayPairs} pair(s)
          </p>
          {todayTotal > 0 && (
            <p className="text-xs text-ink-soft">
              {formatPrice(todayCash)} cash · {formatPrice(todayOnline)} online
            </p>
          )}
        </div>
      </div>

      <SellByIdBox />

      {/* The monthly page used to be reachable only by typing the address.
          It is in the header now; the money it adds up is in the open, but
          cost and profit on it are still behind the seven taps. */}
      {sales.length === 0 ? (
        <p className="rounded-2xl border border-cream-dark bg-card p-8 text-center text-ink-soft">
          Nothing sold yet. Open a shoe and press Sold.
        </p>
      ) : (
        // Only what the list shows is handed over — cost and profit stay on
        // the server until someone taps a row seven times.
        <SoldList
          sales={sales.map((s) => ({
            id: s.id,
            code: s.code,
            serial: s.serial,
            itemName: s.itemName,
            imageUrl: s.imageUrl,
            size: s.size,
            quantity: s.quantity,
            listPrice: s.listPrice,
            unitPrice: s.unitPrice,
            total: s.total,
            cashPaid: s.cashPaid,
            onlinePaid: s.onlinePaid,
            soldAt: s.soldAt,
            note: s.note,
          }))}
        />
      )}
    </div>
  );
}
