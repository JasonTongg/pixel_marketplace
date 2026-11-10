"use client";

import { useState } from "react";
import { displayAddress, formatPrice, timeAgo } from "@/lib/format";
import type { EventType } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { nativeSymbol } from "@/lib/wagmi";
import { ChevronLeft, ChevronRight } from "./icons";
import { useMarket } from "./market-context";

const PER_PAGE = 6;

export const badgeClass: Record<EventType, string> = {
  Sale: "bg-[#E7ECFF] text-[#1F35B8]",
  Listed: "bg-[#FFEBDD] text-[#9A3A05]",
  Minted: "bg-[#F0F0EC] text-subtle",
  Cancelled: "bg-[#F0F0EC] text-subtle",
  Transfer: "bg-[#F0F0EC] text-subtle",
};

export function pageItems(current: number, count: number): (number | "gap")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const pages = [...new Set([1, 2, 3, current, count - 2, count - 1, count])].sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  pages.forEach((n, i) => {
    if (i > 0 && n - pages[i - 1] > 1) items.push("gap");
    items.push(n);
  });
  return items;
}

const pageBtn =
  "flex h-11 min-w-11 items-center justify-center rounded-[10px] px-3 text-sm font-semibold";

export function HistorySection() {
  const { history, items, me } = useMarket();
  const now = useNow();
  const [page, setPage] = useState(1);

  const names = new Map(items.map((x) => [x.id, x.name]));
  const pageCount = Math.max(1, Math.ceil(history.length / PER_PAGE));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * PER_PAGE;
  const rows = history.slice(start, start + PER_PAGE);
  const go = (n: number) => setPage(Math.min(Math.max(1, n), pageCount));

  return (
    <section id="history" className="flex scroll-mt-6 flex-col gap-3.5 md:gap-6">
      <div className="flex flex-col gap-1 md:flex-row md:flex-wrap md:items-baseline md:justify-between md:gap-4">
        <h2 className="font-display text-[30px] font-bold md:text-[32px]">History</h2>
        <span className="text-sm text-muted">
          <span className="md:hidden">Every mint, listing and sale, newest first</span>
          <span className="hidden md:inline">Every mint, listing and sale on Pixel Market, newest first</span>
        </span>
      </div>

      <div className="overflow-hidden rounded-[14px] border border-line bg-white md:hidden">
        {rows.length === 0 && <p className="px-3.5 py-8 text-center text-sm text-muted">No activity yet.</p>}
        {rows.map((h) => (
          <div key={h.key} className="flex justify-between gap-3 border-b border-line-soft px-3.5 py-3 last:border-b-0">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className={`flex-none rounded-full px-2 py-[3px] text-[11px] font-semibold ${badgeClass[h.type]}`}>
                  {h.type}
                </span>
                <span className="truncate text-sm font-semibold">
                  {names.get(h.tokenId) ?? "Pixel"} #{String(h.tokenId)}
                </span>
              </div>
              <span className="text-[13px] text-muted">
                {displayAddress(h.from, me)} → {displayAddress(h.to, me)}
              </span>
            </div>
            <div className="flex flex-none flex-col gap-1 text-right">
              <span className="text-sm font-semibold">
                {h.price !== undefined ? `${formatPrice(h.price)} ${nativeSymbol}` : "—"}
              </span>
              <span className="text-xs text-muted">{timeAgo(h.timestamp, now)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-2xl border border-line bg-white md:block">
        <table className="w-full min-w-[680px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs tracking-[.06em] text-muted uppercase">
              {["Event", "NFT", "From", "To", "Price", "Time"].map((h) => (
                <th key={h} scope="col" className="border-b border-line px-5 py-3.5 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-muted">No activity yet.</td>
              </tr>
            )}
            {rows.map((h) => (
              <tr key={h.key} className="even:bg-zebra">
                <td className="px-5 py-3.5">
                  <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${badgeClass[h.type]}`}>
                    {h.type}
                  </span>
                </td>
                <td className="px-5 py-3.5 font-semibold">
                  {names.get(h.tokenId) ?? "Pixel"} #{String(h.tokenId)}
                </td>
                <td className="px-5 py-3.5 text-body">{displayAddress(h.from, me)}</td>
                <td className="px-5 py-3.5 text-body">{displayAddress(h.to, me)}</td>
                <td className="px-5 py-3.5 font-semibold">
                  {h.price !== undefined ? `${formatPrice(h.price)} ${nativeSymbol}` : "—"}
                </td>
                <td className="px-5 py-3.5 text-muted">{timeAgo(h.timestamp, now)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {history.length > 0 && (
        <nav aria-label="History pages" className="flex flex-col gap-3.5 md:hidden">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => go(current - 1)}
              disabled={current === 1}
              className="flex h-11 cursor-pointer items-center gap-1.5 rounded-[10px] border border-line-strong bg-white px-3.5 text-sm font-semibold text-ink disabled:cursor-default disabled:opacity-40"
            >
              <ChevronLeft />
              Prev
            </button>
            <span className="text-sm font-medium text-subtle">
              Page {current} of {pageCount}
            </span>
            <button
              type="button"
              onClick={() => go(current + 1)}
              disabled={current === pageCount}
              className="flex h-11 cursor-pointer items-center gap-1.5 rounded-[10px] border border-line-strong bg-white px-3.5 text-sm font-semibold text-ink disabled:cursor-default disabled:opacity-40"
            >
              Next
              <ChevronRight />
            </button>
          </div>
          <span className="text-center text-[13px] text-muted">
            Showing {start + 1}–{start + rows.length} of {history.length} records
          </span>
        </nav>
      )}

      {history.length > 0 && (
        <nav aria-label="History pages" className="hidden flex-wrap items-center justify-between gap-3 md:flex">
          <span className="text-sm text-muted">
            Showing {start + 1}–{start + rows.length} of {history.length} records
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => go(current - 1)}
              disabled={current === 1}
              aria-label="Previous page"
              className={`${pageBtn} cursor-pointer border border-line-strong bg-white text-ink disabled:cursor-default disabled:opacity-40`}
            >
              <ChevronLeft />
            </button>
            {pageItems(current, pageCount).map((n, i) =>
              n === "gap" ? (
                <span key={`gap-${i}`} aria-hidden="true" className={`${pageBtn} text-muted`}>
                  …
                </span>
              ) : (
              <button
                key={n}
                type="button"
                onClick={() => go(n)}
                aria-label={`Page ${n}`}
                aria-current={n === current ? "page" : undefined}
                className={`${pageBtn} cursor-pointer border ${
                  n === current ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink"
                }`}
              >
                {n}
              </button>
              ),
            )}
            <button
              type="button"
              onClick={() => go(current + 1)}
              disabled={current === pageCount}
              aria-label="Next page"
              className={`${pageBtn} cursor-pointer border border-line-strong bg-white text-ink disabled:cursor-default disabled:opacity-40`}
            >
              <ChevronRight />
            </button>
          </div>
        </nav>
      )}
    </section>
  );
}
