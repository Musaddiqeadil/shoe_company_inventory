import Link from "next/link";
import BackLink from "@/components/BackLink";
import CostReveal from "@/components/CostReveal";
import ScrollMemory from "@/components/ScrollMemory";
import ItemSalesHistory from "@/components/ItemSalesHistory";
import SizeRow from "@/components/SizeRow";
import { getFootwearByCode, getSalesForFootwear } from "@/lib/data";
import {
  decodeCodeParam,
  formatPrice,
  genderOf,
  normalizeCode,
  totalStock,
  typeOf,
} from "@/lib/constants";

export default async function ItemPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code: rawCode } = await params;
  const code = decodeCodeParam(rawCode);
  const item = await getFootwearByCode(code);

  if (!item) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-cream-dark bg-card p-8 text-center shadow-sm">
        <p className="text-lg font-semibold text-ink">
          No footwear found with code{" "}
          <span className="text-gold-dark">{normalizeCode(code)}</span>
        </p>
        <p className="mt-2 text-ink-soft">
          Check the code and try again, or browse a category.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-gold px-5 py-2.5 font-semibold text-ink hover:bg-gold-dark"
        >
          Back to search
        </Link>
      </div>
    );
  }

  // The whole history of this one shoe, newest sale first.
  const sales = await getSalesForFootwear(item.id);

  const stock = totalStock(item.sizes);
  const who = genderOf(item);
  const kind = typeOf(item);

  return (
    <div className="space-y-6">
      <ScrollMemory />
      <BackLink>← Back to search</BackLink>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Tap the photo 7 times to see the purchase price for 5 seconds. */}
        <CostReveal src={item.imageUrl} alt={item.name} code={item.code} />

        <div className="space-y-4">
          <div>
            <p className="text-sm uppercase tracking-wide text-gold-dark">
              {item.serial != null ? `S${item.serial} · ` : ""}
              {item.code}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-ink">{item.name}</h1>
            {/* Each tag opens the shop already narrowed the same way — who
                it is for and what kind of shoe it is filter separately. */}
            <div className="mt-1 flex flex-wrap gap-2 text-sm">
              {who && (
                <Link
                  href={`/?for=${encodeURIComponent(who)}`}
                  className="rounded-full border border-cream-dark bg-card px-3 py-1 text-ink-soft hover:border-gold"
                >
                  {who}
                </Link>
              )}
              {kind && (
                <Link
                  href={`/?type=${encodeURIComponent(kind)}`}
                  className="rounded-full border border-cream-dark bg-card px-3 py-1 text-ink-soft hover:border-gold"
                >
                  {kind}
                </Link>
              )}
            </div>
          </div>

          <p className="text-3xl font-bold text-ink">
            {formatPrice(item.sellingPrice)}
          </p>

          {item.lastSellingPrice != null && (
            <p className="text-sm text-ink-soft">
              Last sold at:{" "}
              <span className="font-medium text-ink">
                {formatPrice(item.lastSellingPrice)}
              </span>
            </p>
          )}

          {item.description && (
            <p className="text-ink-soft">{item.description}</p>
          )}

          <div>
            <p className="mb-2 text-sm font-semibold text-ink">
              Sizes{" "}
              <span className="font-normal text-ink-soft">
                ({stock} in stock)
              </span>
            </p>
            <SizeRow sizes={item.sizes} />
          </div>

          {stock > 0 ? (
            <Link
              href={`/sell/${encodeURIComponent(item.code)}`}
              className="inline-block rounded-lg bg-ink px-6 py-2.5 font-semibold text-cream hover:bg-ink-soft"
            >
              Sold
            </Link>
          ) : (
            <p className="font-semibold text-red-600">Out of stock</p>
          )}

          <div className="flex flex-wrap gap-4 text-sm">
            <Link
              href={`/admin/${encodeURIComponent(item.code)}/edit`}
              className="text-gold-dark hover:underline"
            >
              Edit this item
            </Link>
            <Link href="/sales" className="text-gold-dark hover:underline">
              Sold list
            </Link>
          </div>
        </div>
      </div>

      <ItemSalesHistory sales={sales} />
    </div>
  );
}
