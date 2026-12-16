import FootwearBrowser from "@/components/FootwearBrowser";
import { getAllFootwear } from "@/lib/data";

export const dynamic = "force-dynamic";

// The filters are read from the URL here rather than started empty in the
// browser, so returning to a filtered list (Back out of a shoe) renders it
// already narrowed — no blink of the whole shop before the filter reapplies.
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; for?: string; type?: string }>;
}) {
  const [items, sp] = await Promise.all([getAllFootwear(), searchParams]);
  return (
    <FootwearBrowser
      items={items}
      initial={{
        q: sp.q ?? "",
        who: sp.for ?? "All",
        kind: sp.type ?? "All",
      }}
    />
  );
}
