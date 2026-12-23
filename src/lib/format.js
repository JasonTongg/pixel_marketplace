import { formatEther, parseEther } from "viem";

export function shortAddress(a) {
  return a.slice(0, 6) + "…" + a.slice(-4);
}

export function sameAddress(a, b) {
  return !!a && !!b && a.toLowerCase() === b.toLowerCase();
}

export function displayAddress(a, me) {
  if (!a) return "—";
  if (sameAddress(a, me)) return "You";
  return shortAddress(a);
}

// wei (bigint) → teks ETH, misalnya 1000000000000000n → "0.001"
export function formatPrice(wei) {
  return formatEther(wei);
}

// input pengguna "0.001" → wei (bigint). Input yang tidak valid atau 0 → null.
export function parsePrice(input) {
  try {
    const wei = parseEther(input.trim());
    return wei > 0n ? wei : null;
  } catch {
    return null;
  }
}

export function timeAgo(ts, now) {
  if (!ts || !now) return "—";
  const s = Math.max(0, now - ts);
  if (s < 60) return "Just now";
  const m = Math.floor(s / 60);
  if (m < 60) return m === 1 ? "1 minute ago" : `${m} minutes ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return h === 1 ? "1 hour ago" : `${h} hours ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Yesterday";
  if (d < 7) return `${d} days ago`;
  const w = Math.floor(d / 7);
  if (d < 30) return w === 1 ? "1 week ago" : `${w} weeks ago`;
  return new Date(ts * 1000).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// A short error message to show in the UI.
// A rejected require(...) in the contract gives its message as `reason`, e.g. "Wrong payment".
// Other errors from Viem/Wagmi carry a `shortMessage`, e.g. "User rejected the request."
export function errorMessage(err) {
  return err?.cause?.reason || err?.shortMessage || err?.message || "Something went wrong. Please try again.";
}
