# Pixel Market contract

> **Branch `belum-setup`:** `src/PixelMarket.sol`, `test/PixelMarket.t.sol`, dan `script/Deploy.s.sol` masih kosong.
> Tulis semuanya dengan mengikuti Bagian A di [LIVE_CODING.md](../LIVE_CODING.md). Bagian di bawah ini menjelaskan hasil akhirnya.

`src/PixelMarket.sol`: an ERC-721 collection with a built-in marketplace.

- `mint()` (payable, `MINT_PRICE` = 0.0001 ETH) mints the next id in order: #0, #1, … up to `MAX_SUPPLY - 1` (100 NFTs). The fee goes to `kas` (the deployer). Emits `Minted(ke, id)`.
- `list(id, hargaBaru)` sets `harga[id]` (emits `Listed`); `cancelListing(id)` sets it back to 0 (emits `Cancelled`). Owner only. `harga(id)` is `0` when the NFT isn't for sale.
- `buy(id)` checks `msg.value`, transfers the NFT, then sends the ETH to the seller. Emits `Sold(id, dari, ke, harga)`.
- Any transfer resets `harga[id]` to 0 (`_update` override).
- `tokenURI(id)` returns `BASE_URI + id + ".json"`, so NFT #7 uses `7.json`.
- `semuaNft()` returns every NFT as `{ id, pemilik, harga, uri }`, so the frontend needs only one read.
- Errors are plain `require` messages: `Sold out`, `Wrong payment`, `Not the owner`, `Not for sale`, …

`BASE_URI` points to the metadata folder on IPFS (`0.json` … `99.json`). Each metadata file points to its image (`0.svg` … `99.svg`).

## Test

```bash
forge test
```

## Deploy to Sepolia

```bash
cp .env.example .env      # fill PRIVATE_KEY (testnet-only wallet)
forge script script/Deploy.s.sol --rpc-url sepolia --broadcast --skip-simulation
```

The script prints `PIXEL_MARKET_ADDRESS` and `PIXEL_MARKET_DEPLOY_BLOCK`. Copy them into `src/abi.js` in the frontend, and put the address in `PIXEL_MARKET` here to use it with `cast`.
`--skip-simulation` makes forge use the node's gas estimates; forge's own estimate is too low for Sepolia.

## Local chain (anvil)

```bash
anvil
export PRIVATE_KEY=$(cast wallet private-key "test test test test test test test test test test test junk" 0)
forge script script/Deploy.s.sol --rpc-url localhost --broadcast
```
