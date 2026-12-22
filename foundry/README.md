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

`--skip-simulation` makes forge use the node's gas estimates. Sepolia's gas rules charge much more for storage than forge's local simulator, so forge's own estimate runs out of gas. The script prints `PIXEL_MARKET_ADDRESS` and `PIXEL_MARKET_DEPLOY_BLOCK`. Copy them into `src/abi.js` in the frontend (with the `abi` array from `out/PixelMarket.sol/PixelMarket.json`), and put the address in `PIXEL_MARKET` here for the seed script.

## Seed test activity

Put 5 funded Sepolia wallets in `.env`:

```
SEED_PRIVATE_KEY1=0x...
SEED_PRIVATE_KEY2=0x...
SEED_PRIVATE_KEY3=0x...
SEED_PRIVATE_KEY4=0x...
SEED_PRIVATE_KEY5=0x...
```

Then:

```bash
forge script script/Seed.s.sol --rpc-url sepolia --broadcast --slow --gas-estimate-multiplier 1500
```

Each wallet needs about 0.0073 ETH: 3 mints × 0.0001 ETH, plus 0.007 ETH for buys and gas. The script checks this before sending anything. The 5 wallets mint 15 NFTs, list 10 of them (a separate `list` transaction after `mint`) at 0.0001 to 0.002 ETH, buy from each other, relist, cancel, re-price and transfer: about 51 transactions in total. Mint fees go to the treasury (the deployer). Each run mints 15 more NFTs from the 100-token supply.

`--slow` makes each transaction wait for the previous one, since wallets buy what others just listed. `--gas-estimate-multiplier 1500` is needed because Sepolia charges several times more gas than forge's local simulation estimates.

Local chain (anvil accounts 1–5 as seed wallets):

```bash
anvil
M="test test test test test test test test test test test junk"
export PRIVATE_KEY=$(cast wallet private-key "$M" 0)
for i in 1 2 3 4 5; do export SEED_PRIVATE_KEY$i=$(cast wallet private-key "$M" $i); done
forge script script/Deploy.s.sol --rpc-url localhost --broadcast
PIXEL_MARKET=<address> forge script script/Seed.s.sol --rpc-url localhost --broadcast --slow
```

## Test

```bash
forge test
forge coverage --no-match-coverage "(script|test)"
```
