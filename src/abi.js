import abiDariFoundry from "./PixelMarket.json";

// Alamat & blok deploy kontrak PixelMarket di Sepolia (hasil langkah A4).
export const PIXEL_MARKET_ADDRESS = "0xEF38140Dae4b9956F484401D9f6CC28112C2CDD8"; // ← ganti dengan alamat hasil deploy Anda
export const PIXEL_MARKET_DEPLOY_BLOCK = 12393739n; // ← ganti dengan blok deploy Anda

// ABI: daftar semua fungsi & event kontrak, diambil dari hasil compile Foundry (src/PixelMarket.json).
export const pixelMarketAbi = abiDariFoundry;
