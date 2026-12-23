"use client";

// BELUM DISETUP: fungsi integrasi smart contract ditulis di file ini (lihat LIVE_CODING.md langkah 3–5).
// Tampilan sudah memakai semua yang dikembalikan usePixelMarket(). Untuk sekarang datanya kosong,
// jadi halaman menampilkan marketplace tanpa NFT.

async function belumSiap() {
  throw new Error("Not connected to the smart contract yet. Follow LIVE_CODING.md.");
}

export function usePixelMarket() {
  return {
    nfts: [], // langkah 3 (read): semua NFT dari kontrak
    loading: false,
    error: null,
    mintPrice: undefined,
    maxSupply: undefined,
    history: [], // langkah 4 (event): riwayat dari event kontrak
    mint: belumSiap, // langkah 5 (write): kirim transaksi
    list: belumSiap,
    cancel: belumSiap,
    buy: belumSiap,
  };
}
