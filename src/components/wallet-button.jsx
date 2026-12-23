"use client";

// BELUM DISETUP: tombol ini belum melakukan apa-apa.
// Langkah 3.4 menggantinya dengan ConnectButton dari RainbowKit.
export function WalletButton({ compact = false }) {
  const shape = compact ? "h-10 rounded-full text-sm" : "h-11 rounded-xl text-[15px]";

  return (
    <button
      type="button"
      className={`${shape} cursor-pointer bg-ink font-semibold text-white ${compact ? "px-3.5" : "px-5"}`}
    >
      {compact ? "Connect" : "Connect Wallet"}
    </button>
  );
}
