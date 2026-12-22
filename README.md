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

## Frontend layout

| File | What it does |
| --- | --- |
| `src/abi.js` | `PIXEL_MARKET_ADDRESS`, `PIXEL_MARKET_DEPLOY_BLOCK`, and `pixelMarketAbi` copied from `foundry/out/PixelMarket.sol/PixelMarket.json` |
| `src/wagmi.js` | `getDefaultConfig({ appName, projectId, chains: [sepolia], transports, ssr: true })` |
| `src/app/providers.jsx` | `WagmiProvider` → `QueryClientProvider` → `RainbowKitProvider` |
| `src/lib/pixel-market.js` | **All contract integration**: `usePixelMarket()` reads with `useReadContract` / `useReadContracts`, loads history with `getContractEvents`, and writes with `useWriteContract` + `waitForTransactionReceipt` + `refetch` |
| `src/components/` | UI. Components only use what `usePixelMarket()` returns: `items`, `history`, `nextTokenId`, `maxSupply`, `mintPrice`, `mint`, `buy`, `list`, `cancel` |
| `src/app/` | Pages: `/` (marketplace), `/mint`, `/history` |

After redeploying the contract, update `src/abi.js` (address, deploy block, and the ABI if it changed).

## Contract

[foundry/src/PixelMarket.sol](foundry/src/PixelMarket.sol), see [foundry/README.md](foundry/README.md).

| Function | Notes |
| --- | --- |
| `totalSupply`, `maxSupply`, `MINT_PRICE` | Tokens are numbered `0..totalSupply-1`; 100 artworks; mint costs 0.0001 ETH |
| `harga(id)` | Sale price in wei; `0` = not for sale |
| `ownerOf(id)`, `tokenURI(id)` | ERC-721; `tokenURI(id)` = `ipfs://<metadataCid>/<id>.json` |
| `mint()` payable | Mints the next id in order; the fee goes to the treasury (deployer) |
| `list(id, h)`, `cancelListing(id)` | Owner only |
| `buy(id)` payable | `msg.value` must equal `harga(id)`; the seller is paid in the same transaction |

Events: `Minted(ke, id)`, `Listed(id, harga)`, `Cancelled(id)`, `Sold(id, dari, ke, harga)`. The History page is built from these.

## Note on `next.config.mjs`

RainbowKit's Base Account connector pulls in `@coinbase/cdp-sdk`, which imports
optional `@x402/*` payment packages. These are aliased to an empty module
(`src/lib/empty-module.cjs`) so the build doesn't fail on them.
