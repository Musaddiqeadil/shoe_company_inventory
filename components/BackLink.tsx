"use client";

import { useRouter } from "next/navigation";

// "Back to search" that really goes back.
//
// A plain link to "/" would land on the unfiltered shop at the top of the
// page. Stepping back through history instead returns the list exactly as it
// was left — same filters, same place in the grid. Only when there is nothing
// to step back to (the page was opened from a shared link) does it fall back
// to the home page.
export default function BackLink({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push("/");
      }}
      className="text-sm text-gold-dark hover:underline"
    >
      {children}
    </button>
  );
}
