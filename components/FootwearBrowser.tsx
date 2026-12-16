"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import FootwearCard from "@/components/FootwearCard";
import ScrollMemory from "@/components/ScrollMemory";
import {
  GENDER_GROUPS,
  TYPE_CATEGORIES,
  genderOf,
  typeOf,
} from "@/lib/constants";

type Item = {
  code: string;
  name: string;
  category: string;
  genderGroup: string | null;
  sellingPrice: number;
  imageUrl: string | null;
  sizes: { size: number; quantity: number }[];
};

const ANY = "All";

// Who it is for, and what kind of shoe it is, are asked separately: picking
// "Gents" no longer means giving up on "Slipper". The two narrow together.
const WHO = [ANY, ...GENDER_GROUPS] as const;
const KIND = [ANY, ...TYPE_CATEGORIES] as const;

export type BrowserFilters = { q: string; who: string; kind: string };

const chip = (active: boolean) =>
  "rounded-full border px-4 py-2 text-sm font-medium transition-colors " +
  (active
    ? "border-gold bg-gold text-ink"
    : "border-cream-dark bg-card text-ink hover:border-gold hover:text-gold-dark");

// Home-page browser: a live search box plus the two filter rows, all of which
// narrow the full shoe list instantly (no button, no page reload).
export default function FootwearBrowser({
  items,
  initial,
}: {
  items: Item[];
  initial: BrowserFilters;
}) {
  const [query, setQuery] = useState(initial.q);
  const [who, setWho] = useState(initial.who);
  const [kind, setKind] = useState(initial.kind);

  // The filters are mirrored into the address bar so that opening a shoe and
  // pressing Back brings the same shortlist back, not the whole shop. This is
  // a plain history write rather than a navigation: it must not refetch the
  // page or move the scroll, which is the whole point of coming back.
  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (who !== ANY) params.set("for", who);
    if (kind !== ANY) params.set("type", kind);
    const search = params.toString();
    const url = window.location.pathname + (search ? "?" + search : "");
    if (url !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, "", url);
    }
  }, [query, who, kind]);

  const q = query.trim().toLowerCase();

  const filtered = items.filter((it) => {
    const matchesWho = who === ANY || genderOf(it) === who;
    const matchesKind = kind === ANY || typeOf(it) === kind;
    // Match shoes whose name or code STARTS WITH what you typed.
    const matchesSearch =
      !q ||
      it.name.toLowerCase().startsWith(q) ||
      it.code.toLowerCase().startsWith(q);
    return matchesWho && matchesKind && matchesSearch;
  });

  const heading =
    who === ANY && kind === ANY
      ? "All footwear"
      : [who === ANY ? null : who, kind === ANY ? null : kind]
          .filter(Boolean)
          .join(" · ");

  return (
    <div className="space-y-8">
      <ScrollMemory />

      <section className="rounded-2xl border border-cream-dark bg-card p-6 sm:p-10 shadow-sm">
        <h1 className="wordmark text-2xl sm:text-3xl text-ink">
          Find any footwear
        </h1>
        <p className="mt-2 text-ink-soft">
          Start typing a name or code — results appear instantly.
        </p>
        <div className="mt-6">
          {/* Deliberately not autofocused: it would scroll the page to the box
              on every visit, undoing the restored position, and open the
              phone keyboard over the grid you came back to look at. */}
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or code, e.g. Nike or SPT-115"
            className="w-full rounded-lg border border-cream-dark bg-card px-4 py-3 text-lg text-ink shadow-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/40"
          />
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-soft">
            Who it&rsquo;s for
          </h2>
          <div className="flex flex-wrap gap-2">
            {WHO.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWho(w)}
                className={chip(w === who)}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-soft">
            Type of footwear
          </h2>
          <div className="flex flex-wrap gap-2">
            {KIND.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={chip(k === kind)}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">
            {heading}
            {q && " — search results"}
          </h2>
          <span className="shrink-0 text-sm text-ink-soft">
            {filtered.length} item(s)
          </span>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-cream-dark bg-card p-8 text-center text-ink-soft">
            <p>No footwear added yet.</p>
            <Link
              href="/admin/new"
              className="mt-4 inline-block rounded-lg bg-gold px-5 py-2.5 font-semibold text-ink hover:bg-gold-dark"
            >
              Add your first shoe
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-cream-dark bg-card p-8 text-center text-ink-soft">
            <p>No footwear here{q ? ` matching “${query}”` : ""}.</p>
            {(who !== ANY || kind !== ANY) && (
              <button
                type="button"
                onClick={() => {
                  setWho(ANY);
                  setKind(ANY);
                }}
                className="mt-3 text-sm font-medium text-gold-dark hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {filtered.map((item) => (
              <FootwearCard key={item.code} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
