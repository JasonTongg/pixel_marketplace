"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";

// Tombol Connect Wallet dari RainbowKit. compact = versi kecil untuk header di HP.
export function WalletButton({ compact = false }) {
  return (
    <ConnectButton
      label={compact ? "Connect" : "Connect Wallet"}
      chainStatus="icon"
      showBalance={!compact}
      accountStatus={compact ? "avatar" : "full"}
    />
  );
}
