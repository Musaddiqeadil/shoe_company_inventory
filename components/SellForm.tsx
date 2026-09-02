"use client";

import { useActionState, useState } from "react";
import { sellFootwear, type SellState } from "@/app/sales/actions";
import {
  PAYMENT_MODES,
  SIZES,
  formatPrice,
  sizeMap,
  todayInputValue,
  type PaymentMode,
} from "@/lib/constants";

// Everything needed to bill one pair: the date (today already filled in), the
// size that went out, what it actually sold for, and how the customer paid.
// Confirm takes it out of stock and drops you on the sold list.
export default function SellForm({
  code,
  sellingPrice,
  sizes,
}: {
  code: string;
  sellingPrice: number;
  sizes: { size: number; quantity: number }[];
}) {
  const [state, formAction, pending] = useActionState<SellState, FormData>(
    sellFootwear,
    null
  );
  const [size, setSize] = useState<number | null>(() => {
    // If only one size is left there is nothing to choose.
    const available = sizes.filter((s) => s.quantity > 0);
    return available.length === 1 ? available[0].size : null;
  });

  // The price and the pairs are held here, not left to the browser, because
  // the payment split is worked out against the total as it is being typed.
  const [unitPrice, setUnitPrice] = useState(String(sellingPrice));
  const [quantity, setQuantity] = useState("1");
  const [mode, setMode] = useState<PaymentMode>("Cash");
  const [onlinePart, setOnlinePart] = useState(0);

  const label = "block text-sm font-medium text-ink mb-1";
  const field =
    "w-full rounded-lg border border-cream-dark bg-card px-3 py-2 text-ink outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";

  const map = sizeMap(sizes);
  const maxQty = size != null ? map.get(size) ?? 0 : 0;
  const anyInStock = sizes.some((s) => s.quantity > 0);

  const total = (Number(unitPrice) || 0) * (Number(quantity) || 0);

  // A split types one side and the other follows, so the two can never end up
  // adding to something other than the sale. Either box may be the one typed.
  const online = Math.min(Math.max(onlinePart, 0), total);
  const cash = total - online;
  const splitIsOff = mode === "Split" && (online <= 0 || online >= total);

  if (!anyInStock) {
    return (
      <p className="rounded-2xl border border-cream-dark bg-card p-6 text-center text-red-600">
        This shoe is out of stock in every size — nothing to sell.
      </p>
    );
  }

  return (
    <form
      action={formAction}
      className="space-y-6 rounded-2xl border border-cream-dark bg-card p-5 shadow-sm sm:p-6"
    >
      <input type="hidden" name="shoeId" value={code} />

      <div>
        <label className={label} htmlFor="soldAt">
          Date of sale
        </label>
        <input
          id="soldAt"
          name="soldAt"
          type="date"
          required
          defaultValue={todayInputValue()}
          className={field + " sm:w-56"}
        />
      </div>

      <div>
        <p className={label}>Size sold *</p>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((s) => {
            const qty = map.get(s) ?? 0;
            const available = qty > 0;
            const selected = size === s;
            return (
              <button
                key={s}
                type="button"
                disabled={!available}
                onClick={() => setSize(s)}
                className={
                  "flex w-14 flex-col items-center rounded-md border py-2 text-center transition-colors " +
                  (selected
                    ? "border-gold bg-gold text-ink"
                    : available
                    ? "border-gold/60 bg-card text-ink hover:border-gold"
                    : "cursor-not-allowed border-cream-dark bg-cream-dark/40 text-ink-soft")
                }
              >
                <span className="text-lg font-semibold">{s}</span>
                <span className="text-xs">
                  {available ? `${qty} left` : "out"}
                </span>
              </button>
            );
          })}
        </div>
        <input type="hidden" name="size" value={size ?? ""} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="unitPrice">
            Sold price per pair (₹) *
          </label>
          <input
            id="unitPrice"
            name="unitPrice"
            type="number"
            min={0}
            required
            value={unitPrice}
            onChange={(e) => setUnitPrice(e.target.value)}
            className={field}
          />
          <p className="mt-1 text-xs text-ink-soft">
            Listed at {formatPrice(sellingPrice)} — change it if you gave a
            discount.
          </p>
        </div>
        <div>
          <label className={label} htmlFor="quantity">
            Pairs{" "}
            {size != null && (
              <span className="font-normal text-ink-soft">(max {maxQty})</span>
            )}
          </label>
          <input
            id="quantity"
            name="quantity"
            type="number"
            min={1}
            max={maxQty || undefined}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
            className={field}
          />
        </div>
      </div>

      <div>
        <p className={label}>How did the customer pay? *</p>
        <div className="flex flex-wrap gap-2">
          {PAYMENT_MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                // A fresh split starts halved rather than at zero, so the
                // shopkeeper adjusts a sensible figure instead of typing over
                // an amount the form would reject.
                if (m === "Split") setOnlinePart(Math.floor(total / 2));
              }}
              className={
                "rounded-md border px-4 py-2 text-sm font-semibold transition-colors " +
                (mode === m
                  ? "border-gold bg-gold text-ink"
                  : "border-gold/60 bg-card text-ink hover:border-gold")
              }
            >
              {m === "Split" ? "Part cash, part online" : m}
            </button>
          ))}
        </div>

        {mode === "Split" ? (
          <div className="mt-3 grid gap-3 rounded-lg bg-cream-dark/30 p-3 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="cashPart">
                Cash (₹)
              </label>
              <input
                id="cashPart"
                type="number"
                min={0}
                max={total}
                value={cash}
                onChange={(e) =>
                  setOnlinePart(total - (Number(e.target.value) || 0))
                }
                className={field}
              />
            </div>
            <div>
              <label className={label} htmlFor="onlinePart">
                Online (₹)
              </label>
              <input
                id="onlinePart"
                type="number"
                min={0}
                max={total}
                value={online}
                onChange={(e) => setOnlinePart(Number(e.target.value) || 0)}
                className={field}
              />
            </div>
            <p className="text-xs text-ink-soft sm:col-span-2">
              The two make up the {formatPrice(total)} total — change one and
              the other follows.
            </p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">
            The whole {formatPrice(total)} goes down as {mode.toLowerCase()}.
          </p>
        )}

        <input type="hidden" name="paymentMode" value={mode} />
        <input type="hidden" name="onlinePaid" value={online} />
      </div>

      <p className="rounded-lg bg-cream-dark/40 px-4 py-3 text-ink">
        Total <span className="text-lg font-bold">{formatPrice(total)}</span>
      </p>

      {state?.error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || size == null || splitIsOff}
        className="w-full rounded-lg bg-gold px-6 py-3 text-lg font-semibold text-ink hover:bg-gold-dark disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        {pending
          ? "Saving…"
          : size == null
          ? "Choose a size"
          : splitIsOff
          ? "Split both ways to continue"
          : "Confirm sale"}
      </button>
    </form>
  );
}
