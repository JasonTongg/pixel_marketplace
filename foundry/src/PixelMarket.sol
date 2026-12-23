// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

// BELUM DISETUP: ditulis di langkah A2 (lihat LIVE_CODING.md).
//
// Yang kita buat: PixelMarket, kontrak NFT (ERC-721) sekaligus marketplace-nya.
// Koleksinya 100 NFT. Metadata & gambarnya sudah ada di IPFS, kontrak cukup menyimpan link foldernya (BASE_URI).
//
// Data yang disimpan kontrak:
// - totalSupply : jumlah NFT yang sudah di-mint (sekaligus nomor NFT berikutnya)
// - harga[id]   : harga jual NFT dalam wei, 0 = tidak dijual
// - kas         : wallet yang men-deploy, menerima uang mint
//
// Fungsi:
// - mint()            bayar tepat 0.0001 ETH, dapat NFT berikutnya (#0, #1, …). Maksimal 100 NFT.
// - list(id, harga)   pemilik memasang harga jual (atau mengganti harga)
// - cancelListing(id) pemilik membatalkan penjualan
// - buy(id)           bayar tepat sebesar harga: NFT pindah ke pembeli, ETH langsung ke penjual
// - tokenURI(id)      link metadata NFT di IPFS, misalnya ipfs://<cid>/7.json
// - semuaNft()        semua NFT sekaligus (id, pemilik, harga, uri), dibaca frontend
//
// Event (dibaca frontend untuk halaman History): Minted, Listed, Cancelled, Sold
// Kalau aturan dilanggar, transaksi dibatalkan dengan require, misalnya "Wrong payment" atau "Not the owner".
