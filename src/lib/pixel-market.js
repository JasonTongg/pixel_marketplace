"use client";

import { useQuery } from "@tanstack/react-query";
import { useAccount, usePublicClient, useReadContract, useWriteContract } from "wagmi";
import { sepolia } from "wagmi/chains";
import { PIXEL_MARKET_ADDRESS, PIXEL_MARKET_DEPLOY_BLOCK, pixelMarketAbi } from "@/abi";

// Dipakai di setiap read & write: alamat kontrak, ABI, dan jaringannya.
const kontrak = { address: PIXEL_MARKET_ADDRESS, abi: pixelMarketAbi, chainId: sepolia.id };

// Event milik PixelMarket. ABI dari Foundry juga berisi event bawaan ERC721 (Transfer, Approval) yang tidak kita tampilkan.
const EVENT_KITA = ["Minted", "Listed", "Cancelled", "Sold"];

// Ambil semua event kontrak dari blok deploy sampai blok terakhir.
async function muatRiwayat(publicClient) {
  const blokTerakhir = await publicClient.getBlockNumber();
  let semua = [];

  // RPC hanya mengizinkan 10.000 blok per request, jadi kita ambil per 10.000 blok.
  for (let awal = PIXEL_MARKET_DEPLOY_BLOCK; awal <= blokTerakhir; awal += 10000n) {
    let akhir = awal + 9999n;
    if (akhir > blokTerakhir) akhir = blokTerakhir;

    const logs = await publicClient.getContractEvents({ ...kontrak, fromBlock: awal, toBlock: akhir });
    semua = [...semua, ...logs.filter((log) => EVENT_KITA.includes(log.eventName))];
  }

  return semua.reverse(); // terbaru di atas
}

export function usePixelMarket() {
  // Read: data dari kontrak
  const nfts = useReadContract({ ...kontrak, functionName: "semuaNft" });
  const mintPrice = useReadContract({ ...kontrak, functionName: "MINT_PRICE" });
  const maxSupply = useReadContract({ ...kontrak, functionName: "MAX_SUPPLY" });

  // Event: riwayat marketplace
  const publicClient = usePublicClient({ chainId: sepolia.id });
  const riwayat = useQuery({ queryKey: ["riwayat"], queryFn: () => muatRiwayat(publicClient) });

  // Write: cek dulu, kirim transaksi, tunggu masuk blok, lalu baca ulang datanya
  const { address } = useAccount(); // wallet yang mengirim transaksi
  const { writeContractAsync } = useWriteContract();

  async function kirim(functionName, args, value) {
    const transaksi = { ...kontrak, functionName, args, value };
    await publicClient.simulateContract({ ...transaksi, account: address }); // gagal di sini kalau require() menolak
    const hash = await writeContractAsync(transaksi);
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error("The transaction failed.");

    nfts.refetch();
    riwayat.refetch();
  }

  return {
    nfts: nfts.data ?? [],
    loading: nfts.isLoading,
    error: nfts.error || riwayat.error,
    mintPrice: mintPrice.data,
    maxSupply: maxSupply.data,
    history: riwayat.data ?? [],
    mint: () => kirim("mint", [], mintPrice.data),
    list: (id, harga) => kirim("list", [id, harga]),
    cancel: (id) => kirim("cancelListing", [id]),
    buy: (id, harga) => kirim("buy", [id], harga),
  };
}
