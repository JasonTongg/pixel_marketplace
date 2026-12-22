"use client";

// BELUM DISETUP. Hook ini diisi bertahap mengikuti LIVE_CODING.md:
//   langkah 4 → baca data kontrak, langkah 5 → riwayat event, langkah 6 → kirim transaksi.
// Untuk sekarang semua datanya kosong, jadi halaman menampilkan marketplace tanpa NFT.

async function notReady() {
  throw new Error("Not connected to the smart contract yet. Follow LIVE_CODING.md.");
}

export function usePixelMarket() {
  return {
    loading: false,
    error: undefined,
    items: [],
    history: [],
    nextTokenId: 0n,
    maxSupply: null,
    mintPrice: null,
    mint: notReady,
    buy: notReady,
    list: notReady,
    cancel: notReady,
  };
}
