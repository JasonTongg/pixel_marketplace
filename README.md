# Pixel Market

NFT marketplace for a single ERC-721 collection: browse, buy, list, and mint.
Built with Next.js 16, wagmi v2, viem, and RainbowKit.

## Run it

```bash
git submodule update --init --recursive   # Solidity libraries for foundry/
npm install
cp .env.example .env.local   # optional; without a contract address it runs in demo mode
npm run dev
```

Open http://localhost:3000.

### Against a local chain

```bash
anvil
cd foundry && forge script script/Deploy.s.sol --rpc-url localhost --broadcast \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

Put the printed `NEXT_PUBLIC_*` lines plus `NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545`
in `.env.local`, then run `npm run dev`. See [foundry/README.md](foundry/README.md)
for sample data and testnet deploys.

**Demo mode:** when `NEXT_PUBLIC_PIXEL_MARKET_ADDRESS` is empty, the app uses
in-memory sample data. Wallet connection is real, but buys, listings and mints
are only simulated in the browser. A yellow banner shows while demo mode is on.

## Contract interface

The contract is [foundry/src/PixelMarket.sol](foundry/src/PixelMarket.sol): one
contract that is both the ERC-721 and the marketplace, so listing needs no
separate approval. The frontend's copy of the ABI is in [lib/contract.ts](lib/contract.ts);
keep it in sync when the contract changes (`forge inspect PixelMarket abi`).

| Function | Notes |
| --- | --- |
| `totalSupply()` / `maxSupply()` | Tokens are numbered `0..totalSupply-1`; `maxSupply` = number of artworks on IPFS |
| `ownerOf(id)`, `tokenURI(id)` | Standard ERC-721; `tokenURI(id)` = `ipfs://<metadataCid>/<id>.json` |
| `priceOf(id) → uint256` | Sale price in wei; `0` = not listed |
| `mint(uint256 listPrice) → uint256` | Mints the next token id in order (0, 1, 2, …); `listPrice > 0` lists it in the same tx; reverts `SoldOut` after `maxSupply` |
| `list(id, price)` / `cancelListing(id)` | Owner only |
| `buy(id)` payable | `msg.value` = price; transfers the token and pays the seller |

Events: `Transfer`, `Listed(id, seller, price)`, `ListingCancelled(id, seller)`,
`Sold(id, seller, buyer, price)`. The History table is built from these logs.
Custom errors are in the frontend ABI too, so reverts show a plain-language message.

The artwork and metadata live on IPFS. The contract's `BASE_URI` is set in
`foundry/.env`. The UI reads `name`, `description`, `image` and the `Category`
attribute, and resolves `ipfs://` through `NEXT_PUBLIC_IPFS_GATEWAY`.

## Layout

- `app/`: routes `/` (marketplace and history) and `/mint`; `providers.tsx` sets up wagmi, React Query and RainbowKit
- `components/`: UI, plus `market-context.tsx` (shared state)
- `lib/market/`: `use-onchain-market.ts` (contract reads/writes and logs), `use-demo-market.ts` (demo data)
- `lib/wagmi.ts`: chain selection from `NEXT_PUBLIC_CHAIN_ID`
- `foundry/`: the smart contract, its tests, and deploy scripts

## Note on `next.config.ts`

RainbowKit's Base Account connector pulls in `@coinbase/cdp-sdk`, which imports
optional `@x402/*` payment packages. These are aliased to an empty module
(`lib/empty-module.cjs`) so the build doesn't fail on them.
