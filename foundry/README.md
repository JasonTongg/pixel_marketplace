# Pixel Market contract

> **Branch `belum-setup`:** `src/PixelMarket.sol`, `test/PixelMarket.t.sol`, dan `script/*.s.sol` masih kosong.
> Tulis semuanya dengan mengikuti Bagian A di [LIVE_CODING.md](../LIVE_CODING.md). Bagian di bawah ini menjelaskan hasil akhirnya.

`src/PixelMarket.sol`: an ERC-721 with a built-in marketplace (slide 75, 4/5).

- `mint()` (payable, `MINT_PRICE` = 0.0001 ETH) mints the next id in order: #0, #1, … up to `MAX_SUPPLY - 1`, then reverts with `SoldOut`. The fee goes to `treasury` (the deployer). Emits `Minted(ke, id)`.
- `list(id, h)` sets `harga[id]` (emits `Listed(id, harga)`); `cancelListing(id)` sets it back to 0 (emits `Cancelled(id)`). Owner only. `harga(id)` is `0` when the token isn't for sale.
- `buy(id)` checks `msg.value`, sets the price to 0, transfers the NFT, then sends the ETH to the seller (checks-effects-interactions). Emits `Sold(id, dari, ke, harga)`.
- Any other transfer also resets `harga[id]` to 0 (`_update` override).
- `tokenURI(id)` returns `BASE_URI + id + ".json"`, so token #7 uses `7.json`.

## Config (`.env`)

```
BASE_URI=ipfs://bafybeieioggiw73anocoqcq6qprhcqyunje2pmqlaumtjuo6dxx7iqjbrq/
MAX_SUPPLY=100
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
PIXEL_MARKET=<deployed address>
PRIVATE_KEY=0x<deployer key>
```

`BASE_URI` points to the metadata folder on IPFS (`0.json` … `99.json`). Each metadata file points to its image (`0.svg` … `99.svg`) in folder `bafybeicauvgttm7zglef67xxuimwuueyqeaqin3rkqammv3gk4fajr2o5q`. The scripts read `PRIVATE_KEY` themselves, so it never goes on the command line. Use a testnet-only wallet.

## Deploy

```bash
forge script script/Deploy.s.sol --rpc-url sepolia --broadcast --skip-simulation
```

`--skip-simulation` makes forge use the node's gas estimates. Sepolia's gas rules charge much more for storage than forge's local simulator, so forge's own estimate runs out of gas. The script prints `PIXEL_MARKET_ADDRESS` and `PIXEL_MARKET_DEPLOY_BLOCK`. Copy them into `src/abi.js` in the frontend (with the `abi` array from `out/PixelMarket.sol/PixelMarket.json`), and put the address in `PIXEL_MARKET` here to use it with `cast`.

## Local chain (anvil)

```bash
anvil
export PRIVATE_KEY=$(cast wallet private-key "test test test test test test test test test test test junk" 0)
forge script script/Deploy.s.sol --rpc-url localhost --broadcast
```

## Test

```bash
forge test
forge coverage --no-match-coverage "(script|test)"
```
