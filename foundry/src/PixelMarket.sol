// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

// BELUM DISETUP: kontrak PixelMarket ditulis di langkah A2 (lihat LIVE_CODING.md).
// Komentar di bawah ini adalah "spesifikasi" kontrak yang akan kita tulis.
// Di langkah A2.1, seluruh isi file ini diganti dengan kode kontraknya.

/*
 * =====================================================================================
 *  APA YANG KITA BUAT
 * =====================================================================================
 *  PixelMarket = SATU kontrak ERC-721 yang sekaligus menjadi:
 *    1. koleksi NFT: 100 karya pixel art. Metadata (nama, deskripsi, kategori) dan
 *       gambarnya sudah ada di IPFS, jadi kontrak cukup menyimpan link foldernya.
 *    2. marketplace: pemilik NFT bisa memasang harga jual, orang lain bisa membelinya.
 *
 *  Alur pengguna:
 *    mint (bayar 0.0001 ETH) → list (pasang harga) → buy (orang lain membayar harga itu)
 *    Pemilik juga bisa cancelListing (batal jual) atau list ulang dengan harga baru.
 *
 *  Kontrak ini dipakai oleh:
 *    - test di test/PixelMarket.t.sol (langkah A3)
 *    - frontend Next.js di src/ (langkah 4–6), lewat ABI-nya
 *  Karena itu nama fungsi, event, error, dan parameternya harus PERSIS seperti di bawah.
 *
 * =====================================================================================
 *  DASAR
 * =====================================================================================
 *  contract PixelMarket is ERC721      (dari OpenZeppelin: @openzeppelin/contracts)
 *    - nama koleksi "Pixel Market", simbol "PIXEL"
 *    - ownerOf, balanceOf, transferFrom, approve, dll. sudah disediakan ERC721.
 *
 * =====================================================================================
 *  STATE
 * =====================================================================================
 *  MINT_PRICE   uint256 public constant   = 0.0001 ether   harga mint
 *  treasury     address public immutable  = yang men-deploy, menerima semua uang mint
 *  maxSupply    uint256 public immutable  = jumlah maksimum NFT (diisi dari constructor: 100)
 *  totalSupply  uint256 public            = jumlah NFT yang sudah di-mint
 *                                           = sekaligus id untuk mint berikutnya
 *  harga        mapping(uint256 => uint256) public
 *                                         = harga jual tiap token dalam wei; 0 = tidak dijual
 *  baseUri      string private            = link folder metadata di IPFS, misalnya "ipfs://<cid>/"
 *
 * =====================================================================================
 *  CONSTRUCTOR
 * =====================================================================================
 *  constructor(string baseUri_, uint256 maxSupply_)
 *    simpan baseUri dan maxSupply, treasury = msg.sender
 *
 * =====================================================================================
 *  FUNGSI
 * =====================================================================================
 *  tokenURI(uint256 id) → string                                       (A2.1, view)
 *    - revert kalau token belum ada
 *    - hasil: baseUri + id + ".json"  → token #7 = "ipfs://<cid>/7.json"
 *
 *  mint() payable → uint256 id                                         (A2.2)
 *    - id = totalSupply (token diberi nomor berurutan: #0, #1, #2, …)
 *    - revert SoldOut       kalau id >= maxSupply
 *    - revert WrongPayment  kalau msg.value != MINT_PRICE
 *    - totalSupply bertambah 1, NFT dicetak untuk msg.sender, emit Minted
 *    - kirim msg.value ke treasury; revert PaymentFailed kalau gagal
 *
 *  list(uint256 id, uint256 h)                                         (A2.3)
 *    - hanya PEMILIK token (bukan operator yang di-approve) → kalau bukan: NotTokenOwner
 *    - h harus > 0 → kalau 0: ZeroPrice
 *    - harga[id] = h, emit Listed. Bisa dipanggil lagi untuk mengganti harga.
 *
 *  cancelListing(uint256 id)                                           (A2.3)
 *    - hanya pemilik → NotTokenOwner
 *    - token harus sedang dijual → kalau tidak: NotListed
 *    - harga[id] = 0, emit Cancelled
 *
 *  buy(uint256 id) payable                                             (A2.4)
 *    - token harus sedang dijual           → NotListed
 *    - msg.value harus TEPAT = harga[id]   → WrongPayment
 *    - pembeli bukan pemiliknya sendiri    → CannotBuyOwnToken
 *    - harga[id] = 0, NFT pindah ke pembeli, emit Sold
 *    - kirim ETH ke penjual; revert PaymentFailed kalau gagal
 *
 *  _update(address to, uint256 id, address auth) internal override    (A2.4)
 *    - dipanggil ERC721 di SETIAP mint/transfer/burn
 *    - harga[id] = 0, lalu jalankan super._update(...)
 *    - tujuannya: NFT yang berpindah tangan (termasuk lewat transferFrom biasa)
 *      otomatis tidak dijual lagi
 *
 * =====================================================================================
 *  EVENT  (dibaca frontend untuk halaman History)
 * =====================================================================================
 *  Minted(address indexed ke, uint256 indexed id)
 *  Listed(uint256 indexed id, uint256 harga)
 *  Cancelled(uint256 indexed id)
 *  Sold(uint256 indexed id, address dari, address ke, uint256 harga)
 *
 * =====================================================================================
 *  CUSTOM ERROR  (namanya ditampilkan frontend sebagai pesan yang mudah dimengerti)
 * =====================================================================================
 *  SoldOut            semua NFT sudah di-mint
 *  NotTokenOwner      bukan pemilik token
 *  NotListed          token tidak sedang dijual
 *  ZeroPrice          harga jual 0
 *  WrongPayment       ETH yang dikirim tidak sama dengan harga
 *  CannotBuyOwnToken  membeli NFT milik sendiri
 *  PaymentFailed      ETH gagal dikirim ke treasury/penjual
 *
 * =====================================================================================
 *  ATURAN KEAMANAN
 * =====================================================================================
 *  - checks-effects-interactions: CEK dulu → UBAH state (+ emit) → baru KIRIM ETH ke luar.
 *    Kontrak penerima ETH tidak bisa memanfaatkan state yang belum selesai diperbarui.
 *  - Kontrak tidak pernah menyimpan ETH: uang mint langsung ke treasury,
 *    uang penjualan langsung ke penjual, di transaksi yang sama.
 *  - Tidak ada penitipan: NFT yang dijual tetap di wallet penjual sampai dibeli.
 *
 * =====================================================================================
 *  URUTAN MENULIS (LIVE_CODING.md)
 * =====================================================================================
 *  A2.1  kerangka: import, event, error, state, constructor, tokenURI
 *  A2.2  mint()
 *  A2.3  list() + cancelListing()
 *  A2.4  buy() + _update()
 *  Setelah setiap tahap: forge build.   Setelah selesai: forge test (langkah A3).
 */
