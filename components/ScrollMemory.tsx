"use client";

import { useEffect } from "react";

// Keeps your place in a long list.
//
// Opening a shoe and pressing Back used to drop you at the top of the grid —
// after scrolling to row twelve, that means scrolling there again. The browser
// cannot restore it for us: these pages re-render on every visit, and the grid
// is drawn after the restore would have happened, so there is nothing to
// scroll to yet.
//
// So the position is remembered here instead, against the URL it belongs to
// (the filters live in the URL, so each filtered view keeps its own place),
// and put back once the list is actually tall enough to hold it.
export default function ScrollMemory() {
  useEffect(() => {
    // Worked out fresh on every read and write, never captured once: picking
    // a filter rewrites the address bar without remounting this, so a key
    // fixed at mount would save under the old URL and find nothing on the way
    // back.
    const keyNow = () =>
      "scroll:" + window.location.pathname + window.location.search;
    let lastKey = keyNow();

    // Stop the browser from also having a go — ours is the one that lands in
    // the right place, and two attempts fight each other.
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";

    const saved = Number(sessionStorage.getItem(lastKey) ?? "0");

    // The photos load after the page does, so the grid grows under us for a
    // moment. Keep nudging the scroll back until the page is tall enough to
    // hold the old position, then stop. Without this the restore lands short
    // on a half-drawn page and the browser clamps it to the bottom.
    let frame = 0;
    if (saved > 0) {
      const deadline = Date.now() + 1500;
      const settle = () => {
        const limit = document.documentElement.scrollHeight - window.innerHeight;
        if (Math.abs(window.scrollY - saved) > 2) {
          window.scrollTo(0, Math.min(saved, Math.max(limit, 0)));
        }
        // Done once we are there, or once the page has had long enough.
        if (limit >= saved - 2 || Date.now() > deadline) return;
        frame = requestAnimationFrame(settle);
      };
      frame = requestAnimationFrame(settle);
    }

    // Record where we are as it changes, so leaving the page — by any route,
    // including the phone's back gesture — always has a fresh position to
    // come back to. Written at most once a frame.
    let pending = 0;
    const remember = () => {
      if (pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        lastKey = keyNow();
        sessionStorage.setItem(lastKey, String(Math.round(window.scrollY)));
      });
    };

    window.addEventListener("scroll", remember, { passive: true });
    window.addEventListener("pagehide", remember);

    return () => {
      cancelAnimationFrame(frame);
      if (pending) cancelAnimationFrame(pending);
      window.removeEventListener("scroll", remember);
      window.removeEventListener("pagehide", remember);
      // A last write on the way out. Only when we are somewhere worth
      // remembering: React can unmount after the next page has already
      // scrolled to the top, and a 0 saved here would erase a good position.
      // Under the URL as it last stood while this page was on screen — by
      // now the address bar may already belong to the page being opened.
      if (window.scrollY > 0) {
        sessionStorage.setItem(lastKey, String(Math.round(window.scrollY)));
      }
    };
  }, []);

  return null;
}
