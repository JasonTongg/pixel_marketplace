# Pixel Market

NFT marketplace on Sepolia: one ERC-721 contract that is both the collection and the market.
Built with Next.js 16 (JavaScript), RainbowKit, Wagmi v2, Viem and TanStack Query.

> **Branch `belum-setup`: versi BELUM DISETUP.** Tampilannya sudah lengkap, tetapi kontrak Solidity, test, dan script
> deploy di `foundry/` masih kosong, dan frontend belum punya Viem, Wagmi, RainbowKit, ABI, atau interaksi dengan smart contract. Ikuti [LIVE_CODING.md](LIVE_CODING.md) langkah demi langkah;
> hasil akhirnya sama dengan branch `main`. Bagian di bawah ini menjelaskan hasil akhir tersebut.

## Run it

```bash
git submodule update --init --recursive   # Solidity libraries for foundry/
npm install
cp .env.example .env.local                # fill NEXT_PUBLIC_PROJECT_ID (Reown / WalletConnect)
npm run dev
```

Open http://localhost:3000 and connect MetaMask on Sepolia.

## Where the blockchain code is

| File | What it does |
| --- | --- |
| `foundry/src/PixelMarket.sol` | The contract, see [foundry/README.md](foundry/README.md) |
| `src/abi.js` | Contract address, deploy block, and the ABI (human-readable, with `parseAbi`) |
| `src/wagmi.js` | `getDefaultConfig({ appName, projectId, chains: [sepolia], transports, ssr: true })` |
| `src/app/providers.jsx` | `WagmiProvider` → `QueryClientProvider` → `RainbowKitProvider` |
| `src/components/wallet-button.jsx` | RainbowKit `ConnectButton` |
| `src/lib/format.js` | `formatEther` / `parseEther` for prices |
| `src/lib/pixel-market.js` | **All contract calls** in one hook, `usePixelMarket()`: account, `useReadContract`, events with `getContractEvents`, and writes with `simulateContract` + `useWriteContract` |

Everything else is UI. `src/components/market-context.jsx` shares the hook's data with every component and adds
the NFT metadata from IPFS (`src/lib/metadata.js`), the History rows and each NFT's creator.

Contract on Sepolia: [`0xEF38140Dae4b9956F484401D9f6CC28112C2CDD8`](https://sepolia.etherscan.io/address/0xEF38140Dae4b9956F484401D9f6CC28112C2CDD8).
After redeploying, update the address and deploy block in `src/abi.js`.

## Note on `next.config.mjs`

RainbowKit's Base Account connector pulls in `@coinbase/cdp-sdk`, which imports
optional `@x402/*` payment packages. These are aliased to an empty module
(`src/lib/empty-module.cjs`) so the build doesn't fail on them.
