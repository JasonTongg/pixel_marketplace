"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";

export function WalletButton({ compact = false }: { compact?: boolean }) {
  const shape = compact ? "h-10 rounded-full text-sm" : "h-11 rounded-xl text-[15px]";

  return (
    <ConnectButton.Custom>
      {({ account, chain, mounted, openAccountModal, openChainModal, openConnectModal }) => {
        const ready = mounted;
        const connected = ready && account && chain;

        return (
          <div
            aria-hidden={!ready}
            className={ready ? "" : "pointer-events-none opacity-0 select-none"}
          >
            {!connected ? (
              <button
                type="button"
                onClick={openConnectModal}
                className={`${shape} cursor-pointer bg-ink font-semibold text-white ${compact ? "px-3.5" : "px-5"}`}
              >
                {compact ? "Connect" : "Connect Wallet"}
              </button>
            ) : chain.unsupported ? (
              <button
                type="button"
                onClick={openChainModal}
                className={`${shape} cursor-pointer bg-err font-semibold text-white ${compact ? "px-3.5" : "px-5"}`}
              >
                Wrong network
              </button>
            ) : compact ? (
              <button
                type="button"
                onClick={openAccountModal}
                aria-label={`Wallet ${account.displayName}, open account menu`}
                className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-3 text-[13px] text-ink"
              >
                <span className="size-2 rounded-full bg-live" />
                <span className="font-semibold">{account.displayBalance ?? account.displayName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openAccountModal}
                aria-label={`Wallet ${account.displayName}, open account menu`}
                className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-paper px-4 text-sm text-ink"
              >
                <span className="size-2 rounded-full bg-live" />
                <span className="font-semibold">{account.displayName}</span>
                {account.displayBalance && (
                  <span className="text-muted">{account.displayBalance}</span>
                )}
              </button>
            )}
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}
