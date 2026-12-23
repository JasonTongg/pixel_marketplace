"use client";

// BELUM DISETUP: langkah 1.1 di LIVE_CODING.md.
// Nanti diganti dengan tombol Connect Wallet dari RainbowKit.
export function WalletButton({ compact = false }) {
  return (
    <button
      type="button"
      disabled
      className="h-10 rounded-xl border border-dashed border-line-strong px-4 text-sm font-semibold text-muted"
    >
      {compact ? "Wallet" : "Wallet not set up"}
    </button>
  );
}
