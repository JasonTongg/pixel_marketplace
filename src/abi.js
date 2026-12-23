import { parseAbi } from "viem";

// Alamat & blok deploy kontrak PixelMarket di Sepolia (hasil langkah A4).
export const PIXEL_MARKET_ADDRESS = "0xEF38140Dae4b9956F484401D9f6CC28112C2CDD8"; // ← ganti dengan alamat hasil deploy Anda
export const PIXEL_MARKET_DEPLOY_BLOCK = 12393739n; // ← ganti dengan blok deploy Anda

// ABI: daftar fungsi & event kontrak yang dipakai frontend, ditulis seperti di Solidity.
export const pixelMarketAbi = parseAbi([
  // read
  "function MINT_PRICE() view returns (uint256)",
  "function MAX_SUPPLY() view returns (uint256)",
  "struct Nft { uint256 id; address pemilik; uint256 harga; string uri; }",
  "function semuaNft() view returns (Nft[])",

  // write
  "function mint() payable",
  "function list(uint256 id, uint256 hargaBaru)",
  "function cancelListing(uint256 id)",
  "function buy(uint256 id) payable",

  // event
  "event Minted(address indexed ke, uint256 indexed id)",
  "event Listed(uint256 indexed id, uint256 harga)",
  "event Cancelled(uint256 indexed id)",
  "event Sold(uint256 indexed id, address dari, address ke, uint256 harga)",
]);
