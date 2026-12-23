"use client";

// BELUM DISETUP: SEMUA pemanggilan smart contract ada di file ini, diisi di langkah 3–6 (lihat LIVE_CODING.md).
// Untuk sekarang datanya kosong, jadi halaman menampilkan marketplace tanpa NFT.

async function belumSiap() {
  throw new Error("Not connected to the smart contract yet. Follow LIVE_CODING.md.");
}

export function usePixelMarket() {
  return {
    me: undefined, // langkah 3: alamat wallet yang terhubung
    openConnectModal: undefined, // langkah 3: membuka modal Connect Wallet
    nfts: [], // langkah 4: semua NFT dari kontrak
    loading: false,
    error: null,
    mintPrice: undefined,
    maxSupply: undefined,
    history: [], // langkah 5: event dari kontrak
    mint: belumSiap, // langkah 6: kirim transaksi
    list: belumSiap,
    cancel: belumSiap,
    buy: belumSiap,
  };
}
