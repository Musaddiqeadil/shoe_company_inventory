// The 7 footwear categories used across the shop.
export const CATEGORIES = [
  "Ladies",
  "Gents",
  "Slipper",
  "Chappal",
  "Formal",
  "Casual",
  "Sports",
] as const;

export type Category = (typeof CATEGORIES)[number];

// Optional grouping shown as a small tag.
export const GENDER_GROUPS = ["Ladies", "Gents", "Kids"] as const;

export type GenderGroup = (typeof GENDER_GROUPS)[number];

// ── Two ways to narrow a list ───────────────────────────────────────────────
// Who a shoe is for and what kind of shoe it is are different questions, but
// the `category` field has always answered both: "Gents" and "Ladies" sit in
// the same list as "Slipper" and "Formal", so picking one throws away the
// other. The browser asks them separately now — these two lists are that
// split, and `genderOf`/`typeOf` read an item against them.

// The categories that say who the shoe is for.
export const TYPE_CATEGORIES = CATEGORIES.filter(
  (c) => !GENDER_GROUPS.includes(c as GenderGroup)
) as readonly Exclude<Category, GenderGroup>[];

// Who an item is for, or null if nothing says.
//
// Almost every shoe in the shop records this as its CATEGORY ("Gents"), not
// in the newer optional `genderGroup` tag, which is empty on all but a
// handful. Reading only the tag would leave the filter all but blank, so the
// tag is preferred where it exists and the category answers otherwise.
export function genderOf(item: {
  category: string;
  genderGroup?: string | null;
}): GenderGroup | null {
  const tag = item.genderGroup as GenderGroup | null | undefined;
  if (tag && GENDER_GROUPS.includes(tag)) return tag;
  const fromCategory = item.category as GenderGroup;
  return GENDER_GROUPS.includes(fromCategory) ? fromCategory : null;
}

// What kind of shoe it is, or null when the category only says who it is for.
export function typeOf(item: { category: string }): string | null {
  return GENDER_GROUPS.includes(item.category as GenderGroup)
    ? null
    : item.category;
}

// Shoe sizes stocked in the shop (UK/India whole numbers). Starts at 1 for
// kids' footwear and runs to 12.
export const SIZES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

// URL-safe slug for a category, e.g. "Slipper" -> "slipper".
export function categorySlug(category: string) {
  return category.toLowerCase();
}

// Turn a slug back into the matching category name, or null if unknown.
export function categoryFromSlug(slug: string): Category | null {
  return (
    CATEGORIES.find((c) => categorySlug(c) === slug.toLowerCase()) ?? null
  );
}

// Format a whole-rupee amount as e.g. "₹2,499".
export function formatPrice(rupees: number) {
  return "₹" + rupees.toLocaleString("en-IN");
}

// Normalise a code the same way on save and on lookup so search is
// case-insensitive and whitespace-tolerant. Codes are stored uppercased.
export function normalizeCode(code: string) {
  return code.trim().toUpperCase();
}

// A code sitting in a URL path arrives percent-encoded — a code with a space
// in it, like "SP 9", reaches the page as "SP%209". Decode it before looking
// it up, or that shoe can never be opened. Falls back to the raw text if the
// URL was malformed, so a bad link shows "not found" instead of crashing.
export function decodeCodeParam(param: string) {
  try {
    return decodeURIComponent(param);
  } catch {
    return param;
  }
}

// Total quantity in stock across every size of an item.
export function totalStock(sizes: { quantity: number }[]) {
  return sizes.reduce((sum, s) => sum + s.quantity, 0);
}

// Build a size -> quantity map covering all six sizes (missing = 0), handy for
// rendering a complete size row even when some sizes were never stocked.
export function sizeMap(sizes: { size: number; quantity: number }[]) {
  const map = new Map<number, number>(SIZES.map((s) => [s, 0]));
  for (const s of sizes) map.set(s.size, s.quantity);
  return map;
}

// A shoe can be looked up by its code ("SPT-115") or by its serial number,
// typed as "S12" or just "12". Returns which one was typed.
export function parseShoeId(input: string):
  | { kind: "serial"; serial: number }
  | { kind: "code"; code: string } {
  const raw = normalizeCode(input);
  const serialMatch = /^S?(\d+)$/.exec(raw);
  if (serialMatch) return { kind: "serial", serial: Number(serialMatch[1]) };
  return { kind: "code", code: raw };
}

// Short label for a shoe in lists and receipts, e.g. "S12 · SPT-115".
export function shoeLabel(serial: number | null, code: string) {
  return serial != null ? `S${serial} · ${code}` : code;
}

// ── Sale dates ──────────────────────────────────────────────────────────────
// A sale is recorded against a DAY, not a moment, so the shopkeeper can enter
// yesterday's sales this morning. The chosen day is stored as midday UTC: far
// enough from both midnight edges that it still reads as the same date no
// matter where the server is running.

// The shop's clock. Pinned so a page rendered on a server in another timezone
// still agrees with the phone in the shop about what day it is.
export const SHOP_TIMEZONE = "Asia/Kolkata";

// Today in the shop, in the "2026-08-01" format an <input type="date"> wants.
export function todayInputValue() {
  // en-CA formats as YYYY-MM-DD.
  return new Date().toLocaleDateString("en-CA", { timeZone: SHOP_TIMEZONE });
}

// "2026-08-01" (from the date input) -> a Date at midday UTC on that day.
// Anything unparseable falls back to today.
export function parseSaleDate(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return new Date();
  return new Date(
    Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0)
  );
}

// The stored sale day as "2026-08-01", used to group sales by date.
export function saleDayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

// The stored sale day for people to read, e.g. "1 Aug 2026".
export function formatSaleDate(date: Date) {
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// These pure helpers live here (not in lib/data) so they can be used by
// client components without pulling in the server-only Prisma client.

// ── How the customer paid ───────────────────────────────────────────────────
// A sale is paid for in cash, online (UPI/card/transfer), or a bit of both —
// the customer who hands over ₹500 in notes and sends the rest by UPI. So the
// two amounts are what gets stored, not a single label: the label is only ever
// a reading of them, and the takings add up straight from the amounts.

export const PAYMENT_MODES = ["Cash", "Online", "Split"] as const;

export type PaymentMode = (typeof PAYMENT_MODES)[number];

// The label for a recorded pair of amounts, or null when a sale predates
// payment tracking and there is genuinely nothing to say.
//
// A "split" where one side came to zero is not a split — someone chose Split
// and then put the whole amount on one side — so it reads as the mode it
// actually was.
export function paymentModeOf(
  cashPaid: number | null,
  onlinePaid: number | null
): PaymentMode | null {
  if (cashPaid == null && onlinePaid == null) return null;
  const cash = cashPaid ?? 0;
  const online = onlinePaid ?? 0;
  if (cash > 0 && online > 0) return "Split";
  if (online > 0) return "Online";
  return "Cash";
}

// How a sale reads on a list, e.g. "Split · ₹500 cash + ₹1,999 online".
export function paymentLabel(
  cashPaid: number | null,
  onlinePaid: number | null
) {
  const mode = paymentModeOf(cashPaid, onlinePaid);
  if (mode == null) return "Payment not recorded";
  if (mode !== "Split") return mode;
  return `Split · ${formatPrice(cashPaid ?? 0)} cash + ${formatPrice(
    onlinePaid ?? 0
  )} online`;
}

// The amounts a chosen mode comes to. Cash and Online put the whole sale on
// one side, so only a split needs the typed figure — and it is the online part
// that is typed, with the cash making up the rest. That way the two can never
// fail to add up to the total, whichever of them the shopkeeper typed.
export function splitFor(
  mode: PaymentMode,
  total: number,
  onlinePart: number
): { cashPaid: number; onlinePaid: number } {
  if (mode === "Cash") return { cashPaid: total, onlinePaid: 0 };
  if (mode === "Online") return { cashPaid: 0, onlinePaid: total };
  const online = Math.min(Math.max(onlinePart, 0), total);
  return { cashPaid: total - online, onlinePaid: online };
}
