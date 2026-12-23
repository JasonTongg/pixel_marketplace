# Panduan Live Coding — Pixel Market: Smart Contract & Integrasi ke Frontend

Pixel Market adalah marketplace NFT di Sepolia: pengguna bisa **mint**, **list** (jual), **cancel listing**, dan **buy** NFT,
dan semua kejadiannya tampil di halaman **History**.

| Branch | Isinya |
|---|---|
| `belum-setup` | **Titik awal.** Tampilan (halaman, kartu, tombol) sudah jadi. Yang masih kosong: kontrak di `foundry/`, setup wallet (Wagmi + RainbowKit), dan integrasi kontrak di `src/abi.js` + `src/lib/pixel-market.js`. |
| `main` | Hasil akhir. Setelah semua langkah selesai, `belum-setup` sama dengan `main`. |

Yang kita tulis:
1. **Bagian A — Smart contract** dengan Foundry: tulis, test, deploy, coba dengan `cast`.
2. **Langkah 1 — Wallet:** Wagmi + RainbowKit (tombol Connect Wallet), lalu sambungkan wallet ke tampilan.
3. **Langkah 2–5 — Integrasi smart contract:** fungsi-fungsi yang memanggil kontrak (read → event → write).
   Tombol dan tampilan sudah memakai fungsi itu, jadi kita **tinggal mengisinya**.

Bagian A boleh dilewati kalau waktu terbatas: pakai kontrak contoh
[`0xEF38140Dae4b9956F484401D9f6CC28112C2CDD8`](https://sepolia.etherscan.io/address/0xEF38140Dae4b9956F484401D9f6CC28112C2CDD8).

## Cara membaca panduan

Setiap langkah yang membuat atau mengubah file selalu berurutan seperti ini:

1. **Sebelum:** apa yang belum ada sekarang (dengan screenshot), dan apa yang harus kita lakukan supaya muncul.
2. **Kode:** diawali salah satu tanda ini:

   > 🆕 **FILE BARU:** buat file baru di path itu, lalu salin seluruh isinya.

   > ✏️ **UBAH FILE:** file sudah ada. Kodenya ditampilkan sebagai *diff*:

   ```diff
     baris tanpa tanda = sudah ada sebelumnya, biarkan
   - baris merah bertanda - = hapus
   + baris hijau bertanda + = tambahkan
   ```

   Di bawah diff selalu ada **📋 Kode lengkap** (klik untuk membuka): isi file utuh tanpa tanda `+`/`-`.
   Kalau tidak mau mengetik satu per satu, hapus semua isi file lalu salin kode lengkap itu.

3. **Sesudah:** hasilnya (dengan screenshot).

Di screenshot, kotak **merah** = bagian yang belum jalan, kotak **hijau** = bagian yang berubah setelah langkah itu.
**Demo gagal** = rusak kode dengan sengaja, tunjukkan errornya, lalu kembalikan.

## Semua file yang kita sentuh

| File | | Langkah |
|---|---|---|
| `foundry/src/PixelMarket.sol` | ✏️ ubah | A2 |
| `foundry/test/PixelMarket.t.sol` | ✏️ ubah | A3 |
| `foundry/.env` | 🆕 file baru | A4 |
| `foundry/script/Deploy.s.sol` | ✏️ ubah | A4 |
| `.env.local` | 🆕 file baru | 1.1 |
| `src/wagmi.js` | 🆕 file baru | 1.1 |
| `src/app/providers.jsx` | ✏️ ubah | 1.1 |
| `src/components/wallet-button.jsx` | ✏️ ubah | 1.1 |
| `src/components/market-context.jsx` | ✏️ ubah | 1.2 |
| `src/PixelMarket.json` | 🆕 file baru (dibuat perintah `forge inspect`) | 2 |
| `src/abi.js` | ✏️ ubah | 2 |
| `src/lib/pixel-market.js` | ✏️ ubah (3 kali) | 3, 4, 5 |

File lain **tidak disentuh**.

**Ide utamanya:** semua tampilan mengambil data dan aksi dari satu fungsi, `usePixelMarket()` di
`src/lib/pixel-market.js`. Di `belum-setup` isinya masih kosong. Setiap langkah mengisi satu bagian:

| Yang dikembalikan `usePixelMarket()` | Dipakai tampilan untuk | Langkah |
|---|---|---|
| `nfts`, `mintPrice`, `maxSupply`, `loading`, `error` | kartu NFT, harga, sisa mint | 3 (read) |
| `history` | halaman History, creator NFT | 4 (event) |
| `mint`, `list`, `cancel`, `buy` | tombol Mint, List for sale, Cancel listing, Buy | 5 (write) |

> Di Windows: jalankan semua perintah di **WSL**, lalu buka `localhost:3000` di browser Windows.

---

## 0. Persiapan

### Langkah 0.1 — Sebelum kelas

1. Pasang **MetaMask**, aktifkan **Sepolia**, dan isi Sepolia ETH dari faucet (0.01 ETH cukup).
2. Siapkan **akun kedua** (juga diisi Sepolia ETH) untuk demo **buy**, karena NFT milik sendiri tidak bisa dibeli.
3. Pasang **Foundry**: `curl -L https://foundry.paradigm.xyz | bash` lalu `foundryup`.
4. Buat **Project ID** gratis di <https://cloud.reown.com>.

### Langkah 0.2 — Ambil branch `belum-setup`

**Jalankan:**
```bash
git clone https://github.com/JasonTongg/pixel_marketplace.git pixel-market
cd pixel-market
git checkout belum-setup
git submodule update --init --recursive
npm install
npm run dev
```

**Cek** (<http://localhost:3000>): tampilan sudah ada, tetapi masih "kosong": tombol wallet di kanan atas tertulis
`Wallet not set up`, alamat kontrak `not set`, belum ada NFT, dan History kosong. Semua itu yang akan kita isi.

![Tampilan awal belum-setup](docs/live-coding/00-awal.png)

**Jelaskan:** cari tulisan `BELUM DISETUP` di folder `src/` (Ctrl+Shift+F). Hasilnya adalah file-file yang akan kita
isi: `providers.jsx`, `wallet-button.jsx`, `market-context.jsx`, `abi.js`, dan `lib/pixel-market.js`.

---

## A. Smart contract dengan Foundry

Semua perintah di bagian ini dijalankan di folder `foundry/`:
```bash
cd foundry
```

### Langkah A1 — Cek Foundry

**Jalankan:**
```bash
forge build
```

**Cek:** selesai tanpa error. Peringatan `Warning: unable to lint …` boleh diabaikan (file `.sol` kita masih kosong).

### Langkah A2 — Kontrak

**Sebelum:** `foundry/src/PixelMarket.sol` baru berisi komentar, jadi kontrak `PixelMarket` belum ada:

![forge inspect: kontrak belum ada](docs/live-coding/a2-sebelum.png)

**Yang harus kita lakukan:** tulis kontraknya: NFT (ERC721) yang bisa di-mint, di-list, di-cancel, dan dibeli.

> ✏️ **UBAH FILE:** `foundry/src/PixelMarket.sol`

```diff
  // SPDX-License-Identifier: MIT
  pragma solidity ^0.8.27;

- // BELUM DISETUP: ditulis di langkah A2 (lihat LIVE_CODING.md).
- //
- // Yang kita buat: PixelMarket, kontrak NFT (ERC-721) sekaligus marketplace-nya.
- // Koleksinya 100 NFT. Metadata & gambarnya sudah ada di IPFS, kontrak cukup menyimpan link foldernya (BASE_URI).
- //
- // Data yang disimpan kontrak:
- // - totalSupply : jumlah NFT yang sudah di-mint (sekaligus nomor NFT berikutnya)
- // - harga[id]   : harga jual NFT dalam wei, 0 = tidak dijual
- // - kas         : wallet yang men-deploy, menerima uang mint
- //
- // Fungsi:
- // - mint()            bayar tepat 0.0001 ETH, dapat NFT berikutnya (#0, #1, …). Maksimal 100 NFT.
- // - list(id, harga)   pemilik memasang harga jual (atau mengganti harga)
- // - cancelListing(id) pemilik membatalkan penjualan
- // - buy(id)           bayar tepat sebesar harga: NFT pindah ke pembeli, ETH langsung ke penjual
- // - tokenURI(id)      link metadata NFT di IPFS, misalnya ipfs://<cid>/7.json
- // - semuaNft()        semua NFT sekaligus (id, pemilik, harga, uri), dibaca frontend
- //
- // Event (dibaca frontend untuk halaman History): Minted, Listed, Cancelled, Sold
- // Kalau aturan dilanggar, transaksi dibatalkan dengan require, misalnya "Wrong payment" atau "Not the owner".
+ import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
+ import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
+
+ // PixelMarket: koleksi NFT (ERC-721) sekaligus marketplace-nya.
+ contract PixelMarket is ERC721 {
+     uint256 public constant MINT_PRICE = 0.0001 ether; // harga mint
+     uint256 public constant MAX_SUPPLY = 100; // jumlah NFT maksimal
+     string public constant BASE_URI = "ipfs://bafybeieioggiw73anocoqcq6qprhcqyunje2pmqlaumtjuo6dxx7iqjbrq/";
+
+     address public kas; // wallet yang men-deploy, menerima uang mint
+     uint256 public totalSupply; // jumlah NFT yang sudah di-mint
+     mapping(uint256 => uint256) public harga; // harga jual dalam wei, 0 = tidak dijual
+
+     // Data satu NFT, dipakai oleh semuaNft()
+     struct Nft {
+         uint256 id;
+         address pemilik;
+         uint256 harga;
+         string uri;
+     }
+
+     event Minted(address indexed ke, uint256 indexed id);
+     event Listed(uint256 indexed id, uint256 harga);
+     event Cancelled(uint256 indexed id);
+     event Sold(uint256 indexed id, address dari, address ke, uint256 harga);
+
+     constructor() ERC721("Pixel Market", "PIXEL") {
+         kas = msg.sender;
+     }
+
+     // Bayar tepat MINT_PRICE, dapat NFT berikutnya: #0, #1, #2, ...
+     function mint() external payable {
+         require(totalSupply < MAX_SUPPLY, "Sold out");
+         require(msg.value == MINT_PRICE, "Wrong payment");
+
+         uint256 id = totalSupply;
+         totalSupply++;
+         _mint(msg.sender, id);
+         emit Minted(msg.sender, id);
+
+         (bool ok,) = kas.call{value: msg.value}(""); // teruskan uang mint ke kas
+         require(ok, "Payment failed");
+     }
+
+     // Pemilik memasang harga jual (atau mengganti harganya)
+     function list(uint256 id, uint256 hargaBaru) external {
+         require(ownerOf(id) == msg.sender, "Not the owner");
+         require(hargaBaru > 0, "Price must be above 0");
+
+         harga[id] = hargaBaru;
+         emit Listed(id, hargaBaru);
+     }
+
+     // Pemilik membatalkan penjualan
+     function cancelListing(uint256 id) external {
+         require(ownerOf(id) == msg.sender, "Not the owner");
+         require(harga[id] > 0, "Not for sale");
+
+         harga[id] = 0;
+         emit Cancelled(id);
+     }
+
+     // Bayar tepat sebesar harga: NFT pindah ke pembeli, ETH langsung ke penjual
+     function buy(uint256 id) external payable {
+         uint256 hargaJual = harga[id];
+         address penjual = ownerOf(id);
+         require(hargaJual > 0, "Not for sale");
+         require(msg.value == hargaJual, "Wrong payment");
+         require(penjual != msg.sender, "You already own this NFT");
+
+         _transfer(penjual, msg.sender, id); // harga[id] ikut jadi 0 (lihat _update)
+         emit Sold(id, penjual, msg.sender, hargaJual);
+
+         (bool ok,) = penjual.call{value: hargaJual}(""); // bayar penjual
+         require(ok, "Payment failed");
+     }
+
+     // Link metadata NFT di IPFS, misalnya ipfs://<cid>/7.json
+     function tokenURI(uint256 id) public view override returns (string memory) {
+         _requireOwned(id); // error kalau NFT #id belum di-mint
+         return string.concat(BASE_URI, Strings.toString(id), ".json");
+     }
+
+     // Semua NFT sekaligus, supaya frontend cukup membaca satu fungsi
+     function semuaNft() external view returns (Nft[] memory daftar) {
+         daftar = new Nft[](totalSupply);
+         for (uint256 id = 0; id < totalSupply; id++) {
+             daftar[id] = Nft({id: id, pemilik: ownerOf(id), harga: harga[id], uri: tokenURI(id)});
+         }
+     }
+
+     // Dipanggil ERC721 setiap kali NFT pindah pemilik (mint, buy, atau transfer biasa).
+     // Kita hapus harganya, supaya pemilik baru tidak terikat harga dari pemilik lama.
+     function _update(address to, uint256 id, address auth) internal override returns (address) {
+         harga[id] = 0;
+         return super._update(to, id, auth);
+     }
+ }
```

<details>
<summary>📋 Kode lengkap (tanpa tanda +/-, untuk disalin)</summary>

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

// PixelMarket: koleksi NFT (ERC-721) sekaligus marketplace-nya.
contract PixelMarket is ERC721 {
    uint256 public constant MINT_PRICE = 0.0001 ether; // harga mint
    uint256 public constant MAX_SUPPLY = 100; // jumlah NFT maksimal
    string public constant BASE_URI = "ipfs://bafybeieioggiw73anocoqcq6qprhcqyunje2pmqlaumtjuo6dxx7iqjbrq/";

    address public kas; // wallet yang men-deploy, menerima uang mint
    uint256 public totalSupply; // jumlah NFT yang sudah di-mint
    mapping(uint256 => uint256) public harga; // harga jual dalam wei, 0 = tidak dijual

    // Data satu NFT, dipakai oleh semuaNft()
    struct Nft {
        uint256 id;
        address pemilik;
        uint256 harga;
        string uri;
    }

    event Minted(address indexed ke, uint256 indexed id);
    event Listed(uint256 indexed id, uint256 harga);
    event Cancelled(uint256 indexed id);
    event Sold(uint256 indexed id, address dari, address ke, uint256 harga);

    constructor() ERC721("Pixel Market", "PIXEL") {
        kas = msg.sender;
    }

    // Bayar tepat MINT_PRICE, dapat NFT berikutnya: #0, #1, #2, ...
    function mint() external payable {
        require(totalSupply < MAX_SUPPLY, "Sold out");
        require(msg.value == MINT_PRICE, "Wrong payment");

        uint256 id = totalSupply;
        totalSupply++;
        _mint(msg.sender, id);
        emit Minted(msg.sender, id);

        (bool ok,) = kas.call{value: msg.value}(""); // teruskan uang mint ke kas
        require(ok, "Payment failed");
    }

    // Pemilik memasang harga jual (atau mengganti harganya)
    function list(uint256 id, uint256 hargaBaru) external {
        require(ownerOf(id) == msg.sender, "Not the owner");
        require(hargaBaru > 0, "Price must be above 0");

        harga[id] = hargaBaru;
        emit Listed(id, hargaBaru);
    }

    // Pemilik membatalkan penjualan
    function cancelListing(uint256 id) external {
        require(ownerOf(id) == msg.sender, "Not the owner");
        require(harga[id] > 0, "Not for sale");

        harga[id] = 0;
        emit Cancelled(id);
    }

    // Bayar tepat sebesar harga: NFT pindah ke pembeli, ETH langsung ke penjual
    function buy(uint256 id) external payable {
        uint256 hargaJual = harga[id];
        address penjual = ownerOf(id);
        require(hargaJual > 0, "Not for sale");
        require(msg.value == hargaJual, "Wrong payment");
        require(penjual != msg.sender, "You already own this NFT");

        _transfer(penjual, msg.sender, id); // harga[id] ikut jadi 0 (lihat _update)
        emit Sold(id, penjual, msg.sender, hargaJual);

        (bool ok,) = penjual.call{value: hargaJual}(""); // bayar penjual
        require(ok, "Payment failed");
    }

    // Link metadata NFT di IPFS, misalnya ipfs://<cid>/7.json
    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id); // error kalau NFT #id belum di-mint
        return string.concat(BASE_URI, Strings.toString(id), ".json");
    }

    // Semua NFT sekaligus, supaya frontend cukup membaca satu fungsi
    function semuaNft() external view returns (Nft[] memory daftar) {
        daftar = new Nft[](totalSupply);
        for (uint256 id = 0; id < totalSupply; id++) {
            daftar[id] = Nft({id: id, pemilik: ownerOf(id), harga: harga[id], uri: tokenURI(id)});
        }
    }

    // Dipanggil ERC721 setiap kali NFT pindah pemilik (mint, buy, atau transfer biasa).
    // Kita hapus harganya, supaya pemilik baru tidak terikat harga dari pemilik lama.
    function _update(address to, uint256 id, address auth) internal override returns (address) {
        harga[id] = 0;
        return super._update(to, id, auth);
    }
}
```

</details>

**Jalankan:** `forge build`

**Sesudah:** kontrak berhasil dikompilasi.

![forge build berhasil](docs/live-coding/a2-sesudah.png)

**Jelaskan:**
- `is ERC721`: mewarisi NFT standar dari OpenZeppelin (`ownerOf`, `transferFrom`, … sudah ada).
- `harga[id]`: harga jual dalam wei, `0` = tidak dijual. Variabel `public` otomatis punya fungsi read, misalnya `harga(0)`.
- `require(kondisi, "pesan")`: kalau kondisinya salah, **seluruh** transaksi dibatalkan dengan pesan itu.
- `buy()`: NFT pindah ke pembeli (`_transfer`), lalu ETH dikirim ke penjual, dalam satu transaksi.
- `tokenURI(id)`: link metadata (nama, gambar) di IPFS, misalnya `ipfs://…/7.json`.
- `semuaNft()`: fungsi `view` yang mengembalikan semua NFT sekaligus. Frontend cukup memanggil ini.
- `event`: catatan di blok. Frontend membacanya untuk halaman History.
- `_update`: dipanggil setiap NFT pindah pemilik. Kita hapus harganya supaya pemilik baru tidak terikat harga lama.

### Langkah A3 — Test

**Sebelum:** `forge test` belum menemukan test apa pun:

![forge test: belum ada test](docs/live-coding/a3-sebelum.png)

**Yang harus kita lakukan:** tulis test untuk setiap fungsi, termasuk kasus yang harus gagal.

> ✏️ **UBAH FILE:** `foundry/test/PixelMarket.t.sol`

```diff
  // SPDX-License-Identifier: MIT
  pragma solidity ^0.8.27;

- // BELUM DISETUP: test untuk PixelMarket ditulis di langkah A3 (lihat LIVE_CODING.md).
+ import {Test} from "forge-std/Test.sol";
+ import {PixelMarket} from "../src/PixelMarket.sol";
+
+ contract PixelMarketTest is Test {
+     PixelMarket market;
+     address kas = makeAddr("kas"); // yang men-deploy
+     address alice = makeAddr("alice");
+     address bob = makeAddr("bob");
+
+     uint256 constant HARGA = 0.01 ether;
+
+     // Dijalankan sebelum SETIAP test
+     function setUp() public {
+         vm.prank(kas);
+         market = new PixelMarket();
+         vm.deal(alice, 1 ether);
+         vm.deal(bob, 1 ether);
+     }
+
+     // Alice mint NFT #0, lalu memasang harga HARGA
+     function mintDanListOlehAlice() internal {
+         vm.prank(alice);
+         market.mint{value: 0.0001 ether}();
+         vm.prank(alice);
+         market.list(0, HARGA);
+     }
+
+     // ---------- mint ----------
+
+     function test_Mint() public {
+         vm.prank(alice);
+         market.mint{value: 0.0001 ether}();
+
+         assertEq(market.ownerOf(0), alice);
+         assertEq(market.totalSupply(), 1);
+         assertEq(kas.balance, 0.0001 ether); // uang mint masuk ke kas
+         assertEq(market.tokenURI(0), string.concat(market.BASE_URI(), "0.json"));
+     }
+
+     function test_MintWrongPayment() public {
+         vm.prank(alice);
+         vm.expectRevert("Wrong payment");
+         market.mint{value: 0.0002 ether}();
+     }
+
+     function test_MintSoldOut() public {
+         vm.deal(alice, 1 ether);
+         for (uint256 i = 0; i < 100; i++) {
+             vm.prank(alice);
+             market.mint{value: 0.0001 ether}();
+         }
+
+         vm.prank(alice);
+         vm.expectRevert("Sold out");
+         market.mint{value: 0.0001 ether}();
+     }
+
+     // ---------- list & cancel ----------
+
+     function test_List() public {
+         mintDanListOlehAlice();
+         assertEq(market.harga(0), HARGA);
+     }
+
+     function test_ListNotOwner() public {
+         mintDanListOlehAlice();
+
+         vm.prank(bob);
+         vm.expectRevert("Not the owner");
+         market.list(0, 1 ether);
+     }
+
+     function test_CancelListing() public {
+         mintDanListOlehAlice();
+
+         vm.prank(alice);
+         market.cancelListing(0);
+         assertEq(market.harga(0), 0);
+     }
+
+     // ---------- buy ----------
+
+     function test_Buy() public {
+         mintDanListOlehAlice();
+         uint256 saldoAliceAwal = alice.balance;
+
+         vm.prank(bob);
+         market.buy{value: HARGA}(0);
+
+         assertEq(market.ownerOf(0), bob); // NFT pindah ke Bob
+         assertEq(alice.balance, saldoAliceAwal + HARGA); // Alice menerima ETH
+         assertEq(market.harga(0), 0); // tidak dijual lagi
+     }
+
+     function test_BuyWrongPayment() public {
+         mintDanListOlehAlice();
+
+         vm.prank(bob);
+         vm.expectRevert("Wrong payment");
+         market.buy{value: 0.001 ether}(0);
+     }
+
+     function test_BuyNotForSale() public {
+         vm.prank(alice);
+         market.mint{value: 0.0001 ether}();
+
+         vm.prank(bob);
+         vm.expectRevert("Not for sale");
+         market.buy{value: HARGA}(0);
+     }
+
+     function test_BuyOwnNft() public {
+         mintDanListOlehAlice();
+
+         vm.prank(alice);
+         vm.expectRevert("You already own this NFT");
+         market.buy{value: HARGA}(0);
+     }
+
+     // NFT yang dipindahkan lewat transfer biasa otomatis tidak dijual lagi (_update)
+     function test_TransferClearsPrice() public {
+         mintDanListOlehAlice();
+
+         vm.prank(alice);
+         market.transferFrom(alice, bob, 0);
+         assertEq(market.harga(0), 0);
+     }
+
+     // ---------- semuaNft & event ----------
+
+     function test_SemuaNft() public {
+         mintDanListOlehAlice();
+         vm.prank(bob);
+         market.mint{value: 0.0001 ether}();
+
+         PixelMarket.Nft[] memory daftar = market.semuaNft();
+         assertEq(daftar.length, 2);
+         assertEq(daftar[0].pemilik, alice);
+         assertEq(daftar[0].harga, HARGA);
+         assertEq(daftar[1].pemilik, bob);
+         assertEq(daftar[1].harga, 0);
+     }
+
+     function test_EmitSold() public {
+         mintDanListOlehAlice();
+
+         vm.expectEmit();
+         emit PixelMarket.Sold(0, alice, bob, HARGA);
+
+         vm.prank(bob);
+         market.buy{value: HARGA}(0);
+     }
+ }
```

<details>
<summary>📋 Kode lengkap (tanpa tanda +/-, untuk disalin)</summary>

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Test} from "forge-std/Test.sol";
import {PixelMarket} from "../src/PixelMarket.sol";

contract PixelMarketTest is Test {
    PixelMarket market;
    address kas = makeAddr("kas"); // yang men-deploy
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    uint256 constant HARGA = 0.01 ether;

    // Dijalankan sebelum SETIAP test
    function setUp() public {
        vm.prank(kas);
        market = new PixelMarket();
        vm.deal(alice, 1 ether);
        vm.deal(bob, 1 ether);
    }

    // Alice mint NFT #0, lalu memasang harga HARGA
    function mintDanListOlehAlice() internal {
        vm.prank(alice);
        market.mint{value: 0.0001 ether}();
        vm.prank(alice);
        market.list(0, HARGA);
    }

    // ---------- mint ----------

    function test_Mint() public {
        vm.prank(alice);
        market.mint{value: 0.0001 ether}();

        assertEq(market.ownerOf(0), alice);
        assertEq(market.totalSupply(), 1);
        assertEq(kas.balance, 0.0001 ether); // uang mint masuk ke kas
        assertEq(market.tokenURI(0), string.concat(market.BASE_URI(), "0.json"));
    }

    function test_MintWrongPayment() public {
        vm.prank(alice);
        vm.expectRevert("Wrong payment");
        market.mint{value: 0.0002 ether}();
    }

    function test_MintSoldOut() public {
        vm.deal(alice, 1 ether);
        for (uint256 i = 0; i < 100; i++) {
            vm.prank(alice);
            market.mint{value: 0.0001 ether}();
        }

        vm.prank(alice);
        vm.expectRevert("Sold out");
        market.mint{value: 0.0001 ether}();
    }

    // ---------- list & cancel ----------

    function test_List() public {
        mintDanListOlehAlice();
        assertEq(market.harga(0), HARGA);
    }

    function test_ListNotOwner() public {
        mintDanListOlehAlice();

        vm.prank(bob);
        vm.expectRevert("Not the owner");
        market.list(0, 1 ether);
    }

    function test_CancelListing() public {
        mintDanListOlehAlice();

        vm.prank(alice);
        market.cancelListing(0);
        assertEq(market.harga(0), 0);
    }

    // ---------- buy ----------

    function test_Buy() public {
        mintDanListOlehAlice();
        uint256 saldoAliceAwal = alice.balance;

        vm.prank(bob);
        market.buy{value: HARGA}(0);

        assertEq(market.ownerOf(0), bob); // NFT pindah ke Bob
        assertEq(alice.balance, saldoAliceAwal + HARGA); // Alice menerima ETH
        assertEq(market.harga(0), 0); // tidak dijual lagi
    }

    function test_BuyWrongPayment() public {
        mintDanListOlehAlice();

        vm.prank(bob);
        vm.expectRevert("Wrong payment");
        market.buy{value: 0.001 ether}(0);
    }

    function test_BuyNotForSale() public {
        vm.prank(alice);
        market.mint{value: 0.0001 ether}();

        vm.prank(bob);
        vm.expectRevert("Not for sale");
        market.buy{value: HARGA}(0);
    }

    function test_BuyOwnNft() public {
        mintDanListOlehAlice();

        vm.prank(alice);
        vm.expectRevert("You already own this NFT");
        market.buy{value: HARGA}(0);
    }

    // NFT yang dipindahkan lewat transfer biasa otomatis tidak dijual lagi (_update)
    function test_TransferClearsPrice() public {
        mintDanListOlehAlice();

        vm.prank(alice);
        market.transferFrom(alice, bob, 0);
        assertEq(market.harga(0), 0);
    }

    // ---------- semuaNft & event ----------

    function test_SemuaNft() public {
        mintDanListOlehAlice();
        vm.prank(bob);
        market.mint{value: 0.0001 ether}();

        PixelMarket.Nft[] memory daftar = market.semuaNft();
        assertEq(daftar.length, 2);
        assertEq(daftar[0].pemilik, alice);
        assertEq(daftar[0].harga, HARGA);
        assertEq(daftar[1].pemilik, bob);
        assertEq(daftar[1].harga, 0);
    }

    function test_EmitSold() public {
        mintDanListOlehAlice();

        vm.expectEmit();
        emit PixelMarket.Sold(0, alice, bob, HARGA);

        vm.prank(bob);
        market.buy{value: HARGA}(0);
    }
}
```

</details>

**Jalankan:** `forge test`

**Sesudah:** 13 test lulus.

![forge test: 13 passed](docs/live-coding/a3-sesudah.png)

**Jelaskan:**
- `setUp()` dijalankan sebelum **setiap** test. `makeAddr` membuat alamat palsu, `vm.deal` mengisi ETH-nya.
- `vm.prank(alice)`: transaksi berikutnya dikirim sebagai Alice.
- `vm.expectRevert("Wrong payment")`: transaksi berikutnya **harus** gagal dengan pesan itu.

**Demo gagal:** hapus fungsi `_update` dari `PixelMarket.sol`, lalu `forge test`. `test_Buy` dan
`test_TransferClearsPrice` gagal. Kembalikan fungsinya.

### Langkah A4 — Deploy ke Sepolia

**Sebelum:** script deploy masih kosong, jadi Forge tidak menemukan apa yang harus dijalankan:

![forge script: Could not find target contract](docs/live-coding/a4-sebelum.png)

**Yang harus kita lakukan:** simpan private key di `foundry/.env`, lalu tulis script yang men-deploy `PixelMarket`.

**Jalankan:**
```bash
cp .env.example .env
```

> 🆕 **FILE BARU:** `foundry/.env` (dibuat oleh `cp` di atas). Isi `PRIVATE_KEY=` dengan private key akun testnet
> (MetaMask → **Account details** → **Show private key**), diawali `0x`. File ini **tidak** di-commit.

```bash
SEPOLIA_RPC_URL=https://rpc.sepolia.ethpandaops.io
PIXEL_MARKET=
PRIVATE_KEY=0x<private key akun testnet>
```

> ✏️ **UBAH FILE:** `foundry/script/Deploy.s.sol`

```diff
  // SPDX-License-Identifier: MIT
  pragma solidity ^0.8.27;

- // BELUM DISETUP: script deploy ditulis di langkah A4 (lihat LIVE_CODING.md).
+ import {Script, console} from "forge-std/Script.sol";
+ import {PixelMarket} from "../src/PixelMarket.sol";
+
+ contract Deploy is Script {
+     function run() external {
+         vm.startBroadcast(vm.envUint("PRIVATE_KEY"));
+         PixelMarket market = new PixelMarket();
+         vm.stopBroadcast();
+
+         console.log("PIXEL_MARKET_ADDRESS =", address(market));
+         console.log("PIXEL_MARKET_DEPLOY_BLOCK =", block.number);
+     }
+ }
```

<details>
<summary>📋 Kode lengkap (tanpa tanda +/-, untuk disalin)</summary>

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Script, console} from "forge-std/Script.sol";
import {PixelMarket} from "../src/PixelMarket.sol";

contract Deploy is Script {
    function run() external {
        vm.startBroadcast(vm.envUint("PRIVATE_KEY"));
        PixelMarket market = new PixelMarket();
        vm.stopBroadcast();

        console.log("PIXEL_MARKET_ADDRESS =", address(market));
        console.log("PIXEL_MARKET_DEPLOY_BLOCK =", block.number);
    }
}
```

</details>

**Jalankan:**
```bash
forge script script/Deploy.s.sol --rpc-url sepolia --broadcast --skip-simulation
```

**Sesudah:** kontrak ada di Sepolia. Alamat dan blok punyamu akan berbeda.

![Deploy berhasil](docs/live-coding/a4-sesudah.png)

**Catat** `PIXEL_MARKET_ADDRESS` dan `PIXEL_MARKET_DEPLOY_BLOCK` (dipakai di langkah 2), lalu isi `PIXEL_MARKET=` di
`foundry/.env` dengan alamatnya.

**Jelaskan:** semua yang ada di antara `vm.startBroadcast` dan `vm.stopBroadcast` dikirim sebagai transaksi sungguhan.
`--skip-simulation` perlu karena perkiraan gas lokal Forge terlalu kecil untuk Sepolia.

### Langkah A5 — Coba kontrak dengan `cast`

**Jalankan:**
```bash
set -a; source .env; set +a
cast send $PIXEL_MARKET "mint()" --value 0.0001ether --private-key $PRIVATE_KEY --rpc-url sepolia
cast send $PIXEL_MARKET "list(uint256,uint256)" 0 0.001ether --private-key $PRIVATE_KEY --rpc-url sepolia
cast call $PIXEL_MARKET "semuaNft()((uint256,address,uint256,string)[])" --rpc-url sepolia
```

**Cek:** `semuaNft` mengembalikan `[(0, 0x<alamatmu>, 1000000000000000 [1e15], "ipfs://…/0.json")]`: id, pemilik,
harga (0.001 ETH dalam wei), dan uri.

**Jelaskan:** `cast call` = **read** (gratis, tanpa transaksi). `cast send` = **write** (transaksi, bayar gas).
Di frontend nanti: `useReadContract` ≈ `cast call`, `useWriteContract` ≈ `cast send`.

**Demo gagal:** `cast send $PIXEL_MARKET "mint()" --value 0.0002ether --private-key $PRIVATE_KEY --rpc-url sepolia`
→ `execution reverted: Wrong payment`.

Kembali ke folder utama: `cd ..`

---

## 1. Wallet: Wagmi & RainbowKit

Setup ini sama seperti Bagian 8 (Celengan).

### Langkah 1.1 — Tombol Connect Wallet

**Sebelum:** di kanan atas hanya ada `Wallet not set up`. Belum ada cara menyambungkan MetaMask.

![Wallet not set up](docs/live-coding/11-sebelum.png)

**Yang harus kita lakukan:** (1) simpan Project ID dan RPC di `.env.local`, (2) buat config Wagmi, (3) bungkus
aplikasi dengan provider Wagmi, TanStack Query, dan RainbowKit, (4) pasang tombol `ConnectButton`.

**(1)** Jalankan `cp .env.example .env.local`.

> 🆕 **FILE BARU:** `.env.local` (dibuat oleh `cp` di atas). Isi `NEXT_PUBLIC_PROJECT_ID=` dengan Project ID kamu.

```bash
# WalletConnect Project ID from https://cloud.reown.com (needed for mobile wallets via WalletConnect)
NEXT_PUBLIC_PROJECT_ID=
# Sepolia RPC URL. It must serve old event logs (eth_getLogs) back to the deploy block, 10,000 blocks per request.
# The default RPC only allows 1,000 blocks, and publicnode.com no longer keeps logs older than a few days.
NEXT_PUBLIC_RPC_URL=https://rpc.sepolia.ethpandaops.io
```

**(2)**

> 🆕 **FILE BARU:** `src/wagmi.js`

```js
import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { http } from "wagmi";
import { sepolia } from "wagmi/chains";

export const config = getDefaultConfig({
  appName: "Pixel Market", // nama yang tampil di wallet
  projectId: process.env.NEXT_PUBLIC_PROJECT_ID, // dari .env.local
  chains: [sepolia], // jaringan yang didukung
  transports: {
    [sepolia.id]: http(process.env.NEXT_PUBLIC_RPC_URL), // RPC untuk membaca blockchain
  },
  ssr: true, // wajib untuk Next.js
});
```

**(3)**

> ✏️ **UBAH FILE:** `src/app/providers.jsx`

```diff
  "use client";

- // BELUM DISETUP: langkah 1.1 di LIVE_CODING.md.
- // Nanti aplikasi dibungkus WagmiProvider → QueryClientProvider → RainbowKitProvider.
+ import "@rainbow-me/rainbowkit/styles.css";
+ import { lightTheme, RainbowKitProvider } from "@rainbow-me/rainbowkit";
+ import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
+ import { WagmiProvider } from "wagmi";
  import { MarketProvider } from "@/components/market-context";
+ import { config } from "@/wagmi";

+ const queryClient = new QueryClient(); // cache data untuk TanStack Query
+ const theme = lightTheme({ accentColor: "#1b1b1f" }); // tombol RainbowKit hitam, sesuai desain
+
+ // Urutan dari luar ke dalam: Wagmi → TanStack Query → RainbowKit → data marketplace
  export function Providers({ children }) {
-   return <MarketProvider>{children}</MarketProvider>;
+   return (
+     <WagmiProvider config={config}>
+       <QueryClientProvider client={queryClient}>
+         <RainbowKitProvider theme={theme}>
+           <MarketProvider>{children}</MarketProvider>
+         </RainbowKitProvider>
+       </QueryClientProvider>
+     </WagmiProvider>
+   );
  }
```

<details>
<summary>📋 Kode lengkap (tanpa tanda +/-, untuk disalin)</summary>

```jsx
"use client";

import "@rainbow-me/rainbowkit/styles.css";
import { lightTheme, RainbowKitProvider } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { MarketProvider } from "@/components/market-context";
import { config } from "@/wagmi";

const queryClient = new QueryClient(); // cache data untuk TanStack Query
const theme = lightTheme({ accentColor: "#1b1b1f" }); // tombol RainbowKit hitam, sesuai desain

// Urutan dari luar ke dalam: Wagmi → TanStack Query → RainbowKit → data marketplace
export function Providers({ children }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider theme={theme}>
          <MarketProvider>{children}</MarketProvider>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
```

</details>

**(4)**

> ✏️ **UBAH FILE:** `src/components/wallet-button.jsx`

```diff
  "use client";

- // BELUM DISETUP: langkah 1.1 di LIVE_CODING.md.
- // Nanti diganti dengan tombol Connect Wallet dari RainbowKit.
+ import { ConnectButton } from "@rainbow-me/rainbowkit";
+
+ // Tombol Connect Wallet dari RainbowKit. compact = versi kecil untuk header di HP.
  export function WalletButton({ compact = false }) {
    return (
-     <button
-       type="button"
-       disabled
-       className="h-10 rounded-xl border border-dashed border-line-strong px-4 text-sm font-semibold text-muted"
-     >
-       {compact ? "Wallet" : "Wallet not set up"}
-     </button>
+     <ConnectButton
+       label={compact ? "Connect" : "Connect Wallet"}
+       chainStatus="icon"
+       showBalance={!compact}
+       accountStatus={compact ? "avatar" : "full"}
+     />
    );
  }
```

<details>
<summary>📋 Kode lengkap (tanpa tanda +/-, untuk disalin)</summary>

```jsx
"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";

// Tombol Connect Wallet dari RainbowKit. compact = versi kecil untuk header di HP.
export function WalletButton({ compact = false }) {
  return (
    <ConnectButton
      label={compact ? "Connect" : "Connect Wallet"}
      chainStatus="icon"
      showBalance={!compact}
      accountStatus={compact ? "avatar" : "full"}
    />
  );
}
```

</details>

Hentikan `npm run dev` (Ctrl+C), lalu jalankan lagi supaya `.env.local` terbaca.

**Sesudah:** tombol **Connect Wallet** muncul. Klik, modal RainbowKit terbuka.

![Tombol Connect Wallet](docs/live-coding/11-sesudah.png)

![Modal Connect Wallet](docs/live-coding/11-sesudah-modal.png)

**Jelaskan:**
- `getDefaultConfig`: config Wagmi siap pakai dari RainbowKit. `projectId` dipakai WalletConnect, `transports` = RPC
  untuk membaca blockchain, `ssr: true` wajib untuk Next.js.
- Urutan provider dari luar ke dalam: `WagmiProvider` (koneksi blockchain) → `QueryClientProvider` (cache data, dipakai
  Wagmi) → `RainbowKitProvider` (modal wallet). `MarketProvider` paling dalam karena memakai ketiganya.
- `ConnectButton`: tombol jadi dari RainbowKit untuk connect, pindah jaringan, lihat saldo, dan disconnect.

**Demo gagal:** kosongkan `NEXT_PUBLIC_PROJECT_ID=` di `.env.local`, lalu restart `npm run dev`. Halaman error:

![Error No projectId found](docs/live-coding/11-demo-projectid.png)

Kembalikan Project ID-nya, lalu restart.

### Langkah 1.2 — Sambungkan wallet ke tampilan

**Sebelum:** connect wallet, lalu buka `/mint`. Wallet sudah tersambung di kanan atas, tetapi tombolnya masih
`Connect wallet to mint`, dan kalau diklik tidak terjadi apa-apa. Semua tampilan mengambil data dari `useMarket()` di
`market-context.jsx`, dan isinya masih kosong: tampilan belum tahu wallet siapa yang tersambung.

![Tombol masih Connect wallet to mint](docs/live-coding/12-sebelum.png)

**Yang harus kita lakukan:** ambil alamat wallet (`useAccount`), fungsi pembuka modal (`useConnectModal`), dan data dari
`usePixelMarket()`, lalu bagikan ke semua tampilan.

> ✏️ **UBAH FILE:** `src/components/market-context.jsx`

```diff
  "use client";

- // BELUM DISETUP: langkah 1.2 di LIVE_CODING.md.
- // Nanti file ini menyambungkan wallet dan usePixelMarket() ke semua tampilan.
- // Sementara: belum ada wallet dan belum ada data, hanya state tampilan (pencarian, tab, NFT yang dibuka).
+ import { useConnectModal } from "@rainbow-me/rainbowkit";
  import { createContext, useContext, useState } from "react";
+ import { useAccount } from "wagmi";
+ import { ipfsToHttp, useMetadata } from "@/lib/metadata";
+ import { usePixelMarket } from "@/lib/pixel-market";

  const MarketContext = createContext(null);

- async function belumSiap() {
-   throw new Error("Not set up yet. Follow LIVE_CODING.md.");
+ // One contract event → one row of the History table
+ function toHistoryRow(log) {
+   const { eventName, args } = log;
+   const row = {
+     key: `${log.transactionHash}-${log.logIndex}`,
+     tokenId: args.id,
+     timestamp: Number(log.blockTimestamp),
+   };
+
+   if (eventName === "Minted") return { ...row, type: "Minted", to: args.ke };
+   if (eventName === "Listed") return { ...row, type: "Listed", price: args.harga };
+   if (eventName === "Cancelled") return { ...row, type: "Cancelled" };
+   return { ...row, type: "Sale", from: args.dari, to: args.ke, price: args.harga };
  }

+ // Shares the data from usePixelMarket() (src/lib/pixel-market.js) with every component.
+ // It adds what the UI needs on top: metadata from IPFS, History rows and the creator of each NFT.
  export function MarketProvider({ children }) {
+   const market = usePixelMarket();
+   const { address } = useAccount();
+   const { openConnectModal } = useConnectModal();
+   const metadata = useMetadata(market.nfts.map((nft) => nft.uri));
+   const history = market.history.map(toHistoryRow);
+
    const [query, setQuery] = useState("");
    const [view, setView] = useState("all");
    const [selectedId, select] = useState(null);
    const [lastMintedId, setLastMintedId] = useState(null);

+   const items = market.nfts
+     .map((nft) => {
+       const info = metadata[nft.uri];
+       const minted = history.find((row) => row.type === "Minted" && row.tokenId === nft.id);
+
+       return {
+         id: nft.id,
+         owner: nft.pemilik,
+         price: nft.harga > 0n ? nft.harga : null,
+         creator: minted?.to,
+         name: info?.name ?? `Pixel #${nft.id}`,
+         description: info?.description ?? "",
+         category: info?.attributes?.find((attribute) => attribute.trait_type === "Category")?.value ?? "",
+         image: info?.image ? ipfsToHttp(info.image) : undefined,
+         loading: info === undefined,
+       };
+     })
+     .reverse(); // newest first
+
+   // Mint, then (optionally) list the new NFT right away
+   async function mint(listPrice) {
+     const id = BigInt(market.nfts.length);
+     await market.mint();
+     if (listPrice) await market.list(id, listPrice);
+     return id;
+   }
+
    return (
      <MarketContext.Provider
        value={{
-         me: undefined,
-         openConnectModal: undefined,
-         loading: false,
-         error: undefined,
-         items: [],
-         history: [],
-         nextTokenId: 0n,
-         maxSupply: null,
-         mintPrice: null,
-         mint: belumSiap,
-         buy: belumSiap,
-         list: belumSiap,
-         cancel: belumSiap,
+         me: address,
+         openConnectModal,
+         loading: market.loading,
+         error: market.error ? "Couldn't read the Pixel Market contract on Sepolia." : undefined,
+         items,
+         history,
+         nextTokenId: BigInt(market.nfts.length),
+         maxSupply: market.maxSupply ?? null,
+         mintPrice: market.mintPrice ?? null,
+         mint,
+         buy: (nft) => market.buy(nft.id, nft.price),
+         list: (nft, harga) => market.list(nft.id, harga),
+         cancel: (nft) => market.cancel(nft.id),
          query,
          setQuery,
          view,
          setView,
          selectedId,
          select,
          lastMintedId,
          setLastMintedId,
        }}
      >
        {children}
      </MarketContext.Provider>
    );
  }

  export function useMarket() {
    const ctx = useContext(MarketContext);
    if (!ctx) throw new Error("useMarket must be used inside <MarketProvider>");
    return ctx;
  }
```

<details>
<summary>📋 Kode lengkap (tanpa tanda +/-, untuk disalin)</summary>

```jsx
"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { createContext, useContext, useState } from "react";
import { useAccount } from "wagmi";
import { ipfsToHttp, useMetadata } from "@/lib/metadata";
import { usePixelMarket } from "@/lib/pixel-market";

const MarketContext = createContext(null);

// One contract event → one row of the History table
function toHistoryRow(log) {
  const { eventName, args } = log;
  const row = {
    key: `${log.transactionHash}-${log.logIndex}`,
    tokenId: args.id,
    timestamp: Number(log.blockTimestamp),
  };

  if (eventName === "Minted") return { ...row, type: "Minted", to: args.ke };
  if (eventName === "Listed") return { ...row, type: "Listed", price: args.harga };
  if (eventName === "Cancelled") return { ...row, type: "Cancelled" };
  return { ...row, type: "Sale", from: args.dari, to: args.ke, price: args.harga };
}

// Shares the data from usePixelMarket() (src/lib/pixel-market.js) with every component.
// It adds what the UI needs on top: metadata from IPFS, History rows and the creator of each NFT.
export function MarketProvider({ children }) {
  const market = usePixelMarket();
  const { address } = useAccount();
  const { openConnectModal } = useConnectModal();
  const metadata = useMetadata(market.nfts.map((nft) => nft.uri));
  const history = market.history.map(toHistoryRow);

  const [query, setQuery] = useState("");
  const [view, setView] = useState("all");
  const [selectedId, select] = useState(null);
  const [lastMintedId, setLastMintedId] = useState(null);

  const items = market.nfts
    .map((nft) => {
      const info = metadata[nft.uri];
      const minted = history.find((row) => row.type === "Minted" && row.tokenId === nft.id);

      return {
        id: nft.id,
        owner: nft.pemilik,
        price: nft.harga > 0n ? nft.harga : null,
        creator: minted?.to,
        name: info?.name ?? `Pixel #${nft.id}`,
        description: info?.description ?? "",
        category: info?.attributes?.find((attribute) => attribute.trait_type === "Category")?.value ?? "",
        image: info?.image ? ipfsToHttp(info.image) : undefined,
        loading: info === undefined,
      };
    })
    .reverse(); // newest first

  // Mint, then (optionally) list the new NFT right away
  async function mint(listPrice) {
    const id = BigInt(market.nfts.length);
    await market.mint();
    if (listPrice) await market.list(id, listPrice);
    return id;
  }

  return (
    <MarketContext.Provider
      value={{
        me: address,
        openConnectModal,
        loading: market.loading,
        error: market.error ? "Couldn't read the Pixel Market contract on Sepolia." : undefined,
        items,
        history,
        nextTokenId: BigInt(market.nfts.length),
        maxSupply: market.maxSupply ?? null,
        mintPrice: market.mintPrice ?? null,
        mint,
        buy: (nft) => market.buy(nft.id, nft.price),
        list: (nft, harga) => market.list(nft.id, harga),
        cancel: (nft) => market.cancel(nft.id),
        query,
        setQuery,
        view,
        setView,
        selectedId,
        select,
        lastMintedId,
        setLastMintedId,
      }}
    >
      {children}
    </MarketContext.Provider>
  );
}

export function useMarket() {
  const ctx = useContext(MarketContext);
  if (!ctx) throw new Error("useMarket must be used inside <MarketProvider>");
  return ctx;
}
```

</details>

**Jelaskan:**
- `createContext` + `MarketContext.Provider`: data disiapkan sekali, lalu semua tampilan membacanya dengan `useMarket()`.
- `useAccount()` → `address` = wallet yang tersambung (`me`). `useConnectModal()` → `openConnectModal`, supaya tombol
  mana pun bisa membuka modal wallet.
- `usePixelMarket()` masih kosong sekarang, dan akan terisi di langkah 3–5. `toHistoryRow` dan `items` hanya mengubah
  data kontrak menjadi bentuk yang dipakai tampilan: nama dan gambar dari IPFS, creator dari event `Minted`.

**Sesudah:** tombolnya menjadi **Mint NFT**. Kalau diklik muncul `Not connected to the smart contract yet`: memang
begitu, karena kontraknya baru disambungkan di langkah 2–5.

![Tombol menjadi Mint NFT](docs/live-coding/12-sesudah.png)

---

## 2. ABI: alamat & daftar fungsi kontrak

### Langkah 2.1

**Sebelum:** kotak koleksi menulis `Contract not set`. Frontend belum tahu **di mana** kontraknya dan **fungsi apa**
saja yang ada, karena `src/abi.js` masih kosong.

![Contract not set](docs/live-coding/21-sebelum.png)

**Yang harus kita lakukan:** (1) salin ABI dari hasil compile Foundry ke frontend, (2) isi alamat kontrak, blok deploy,
dan ABI tadi di `src/abi.js`.

**(1) Jalankan** dari folder utama:
```bash
cd foundry
forge inspect PixelMarket abi --json > ../src/PixelMarket.json
cd ..
```

> 🆕 **FILE BARU:** `src/PixelMarket.json`. Dibuat oleh perintah di atas, **tidak perlu diketik**. Isinya daftar semua
> fungsi dan event kontrak dalam format JSON, misalnya fungsi `mint`:

```json
  {
    "type": "function",
    "name": "mint",
    "inputs": [],
    "outputs": [],
    "stateMutability": "payable"
  },
```

Kalau kamu melewati Bagian A (kontraknya belum ditulis), ambil file jadinya dari branch `main`:
`git show origin/main:src/PixelMarket.json > src/PixelMarket.json`

**(2)**

> ✏️ **UBAH FILE:** `src/abi.js`

```diff
- // BELUM DISETUP: langkah 2.1 mengisi alamat kontrak, blok deploy, dan ABI (lihat LIVE_CODING.md).
- export const PIXEL_MARKET_ADDRESS = "";
- export const PIXEL_MARKET_DEPLOY_BLOCK = 0n;
- export const pixelMarketAbi = [];
+ import abiDariFoundry from "./PixelMarket.json";
+
+ // Alamat & blok deploy kontrak PixelMarket di Sepolia (hasil langkah A4).
+ export const PIXEL_MARKET_ADDRESS = "0xEF38140Dae4b9956F484401D9f6CC28112C2CDD8"; // ← ganti dengan alamat hasil deploy Anda
+ export const PIXEL_MARKET_DEPLOY_BLOCK = 12393739n; // ← ganti dengan blok deploy Anda
+
+ // ABI: daftar semua fungsi & event kontrak, diambil dari hasil compile Foundry (src/PixelMarket.json).
+ export const pixelMarketAbi = abiDariFoundry;
```

<details>
<summary>📋 Kode lengkap (tanpa tanda +/-, untuk disalin)</summary>

```js
import abiDariFoundry from "./PixelMarket.json";

// Alamat & blok deploy kontrak PixelMarket di Sepolia (hasil langkah A4).
export const PIXEL_MARKET_ADDRESS = "0xEF38140Dae4b9956F484401D9f6CC28112C2CDD8"; // ← ganti dengan alamat hasil deploy Anda
export const PIXEL_MARKET_DEPLOY_BLOCK = 12393739n; // ← ganti dengan blok deploy Anda

// ABI: daftar semua fungsi & event kontrak, diambil dari hasil compile Foundry (src/PixelMarket.json).
export const pixelMarketAbi = abiDariFoundry;
```

</details>

Kalau kamu men-deploy sendiri di langkah A4, ganti alamat dan blok deploy dengan angka yang kamu catat.

**Sesudah:** alamat kontrak tampil (bisa diklik ke Etherscan). NFT belum muncul, karena belum ada yang **membaca**
kontraknya: itu langkah 3.

![Alamat kontrak tampil](docs/live-coding/21-sesudah.png)

**Jelaskan:**
- **ABI** = daftar fungsi dan event kontrak, supaya frontend tahu cara memanggilnya.
- Foundry sudah membuat ABI saat `forge build` (di `foundry/out/`), tetapi folder itu tidak ikut di-commit. Jadi kita
  salin ke `src/` dengan `forge inspect`. **Setiap kali kontrak diubah**, jalankan lagi perintahnya.
- ABI dari Foundry berisi **semua** fungsi dan event, termasuk bawaan ERC721 (`ownerOf`, `Transfer`, `Approval`, …).

---

## 3. Read from Smart Contract

### Langkah 3.1

**Sebelum:** daftar NFT kosong (`Nothing has been minted yet`), padahal di kontrak sudah ada NFT. Ini karena
`usePixelMarket()` masih mengembalikan `nfts: []`.

![Daftar NFT kosong](docs/live-coding/31-sebelum.png)

**Yang harus kita lakukan:** baca `semuaNft()`, `MINT_PRICE`, dan `MAX_SUPPLY` dari kontrak dengan `useReadContract`.

> ✏️ **UBAH FILE:** `src/lib/pixel-market.js` (versi 1: read)

```diff
  "use client";

- // BELUM DISETUP: fungsi integrasi smart contract ditulis di file ini (lihat LIVE_CODING.md langkah 3–5).
- // Tampilan sudah memakai semua yang dikembalikan usePixelMarket(). Untuk sekarang datanya kosong,
- // jadi halaman menampilkan marketplace tanpa NFT.
+ import { useReadContract } from "wagmi";
+ import { sepolia } from "wagmi/chains";
+ import { PIXEL_MARKET_ADDRESS, pixelMarketAbi } from "@/abi";
+
+ // Dipakai di setiap read & write: alamat kontrak, ABI, dan jaringannya.
+ const kontrak = { address: PIXEL_MARKET_ADDRESS, abi: pixelMarketAbi, chainId: sepolia.id };

  async function belumSiap() {
    throw new Error("Not connected to the smart contract yet. Follow LIVE_CODING.md.");
  }

  export function usePixelMarket() {
+   // Read: data dari kontrak
+   const nfts = useReadContract({ ...kontrak, functionName: "semuaNft" });
+   const mintPrice = useReadContract({ ...kontrak, functionName: "MINT_PRICE" });
+   const maxSupply = useReadContract({ ...kontrak, functionName: "MAX_SUPPLY" });
+
    return {
-     nfts: [], // langkah 3 (read): semua NFT dari kontrak
-     loading: false,
-     error: null,
-     mintPrice: undefined,
-     maxSupply: undefined,
-     history: [], // langkah 4 (event): riwayat dari event kontrak
-     mint: belumSiap, // langkah 5 (write): kirim transaksi
+     nfts: nfts.data ?? [],
+     loading: nfts.isLoading,
+     error: nfts.error,
+     mintPrice: mintPrice.data,
+     maxSupply: maxSupply.data,
+     history: [],
+     mint: belumSiap,
      list: belumSiap,
      cancel: belumSiap,
      buy: belumSiap,
    };
  }
```

<details>
<summary>📋 Kode lengkap (tanpa tanda +/-, untuk disalin)</summary>

```js
"use client";

import { useReadContract } from "wagmi";
import { sepolia } from "wagmi/chains";
import { PIXEL_MARKET_ADDRESS, pixelMarketAbi } from "@/abi";

// Dipakai di setiap read & write: alamat kontrak, ABI, dan jaringannya.
const kontrak = { address: PIXEL_MARKET_ADDRESS, abi: pixelMarketAbi, chainId: sepolia.id };

async function belumSiap() {
  throw new Error("Not connected to the smart contract yet. Follow LIVE_CODING.md.");
}

export function usePixelMarket() {
  // Read: data dari kontrak
  const nfts = useReadContract({ ...kontrak, functionName: "semuaNft" });
  const mintPrice = useReadContract({ ...kontrak, functionName: "MINT_PRICE" });
  const maxSupply = useReadContract({ ...kontrak, functionName: "MAX_SUPPLY" });

  return {
    nfts: nfts.data ?? [],
    loading: nfts.isLoading,
    error: nfts.error,
    mintPrice: mintPrice.data,
    maxSupply: maxSupply.data,
    history: [],
    mint: belumSiap,
    list: belumSiap,
    cancel: belumSiap,
    buy: belumSiap,
  };
}
```

</details>

**Yang baru:** import `useReadContract`, konstanta `kontrak`, tiga `useReadContract` di bagian *Read*, dan
`nfts`, `loading`, `error`, `mintPrice`, `maxSupply` di `return`.

**Sesudah:** NFT muncul lengkap dengan gambar, nama, pemilik, dan harga.

![NFT tampil](docs/live-coding/31-sesudah.png)

**Jelaskan:**
- `useReadContract` ≈ `cast call`: membaca fungsi `view`. Hasilnya ada di `data`, awalnya `undefined` (`?? []` = pakai `[]` dulu).
- `semuaNft()` mengembalikan objek `{ id, pemilik, harga, uri }`. Nama dan gambar NFT diambil tampilan dari `uri`.

**Demo gagal:** ubah `"semuaNft"` menjadi `"semuaNFT"`. Muncul `Couldn't read the Pixel Market contract on Sepolia.`,
dan di Console (F12): `Function "semuaNFT" not found on ABI.` Kembalikan.

---

## 4. Membaca event: halaman History

### Langkah 4.1

**Sebelum:** NFT sudah tampil, tetapi History masih `No activity yet.` Mint dan listing tadi tercatat sebagai
**event** di blockchain, dan event belum kita baca (`history: []`).

![History kosong](docs/live-coding/41-sebelum.png)

**Yang harus kita lakukan:** ambil semua event kontrak sejak blok deploy dengan `getContractEvents`.

> ✏️ **UBAH FILE:** `src/lib/pixel-market.js` (versi 2: event)

```diff
  "use client";

- import { useReadContract } from "wagmi";
+ import { useQuery } from "@tanstack/react-query";
+ import { usePublicClient, useReadContract } from "wagmi";
  import { sepolia } from "wagmi/chains";
- import { PIXEL_MARKET_ADDRESS, pixelMarketAbi } from "@/abi";
+ import { PIXEL_MARKET_ADDRESS, PIXEL_MARKET_DEPLOY_BLOCK, pixelMarketAbi } from "@/abi";

  // Dipakai di setiap read & write: alamat kontrak, ABI, dan jaringannya.
  const kontrak = { address: PIXEL_MARKET_ADDRESS, abi: pixelMarketAbi, chainId: sepolia.id };
+
+ // Event milik PixelMarket. ABI dari Foundry juga berisi event bawaan ERC721 (Transfer, Approval) yang tidak kita tampilkan.
+ const EVENT_KITA = ["Minted", "Listed", "Cancelled", "Sold"];
+
+ // Ambil semua event kontrak dari blok deploy sampai blok terakhir.
+ async function muatRiwayat(publicClient) {
+   const blokTerakhir = await publicClient.getBlockNumber();
+   let semua = [];
+
+   // RPC hanya mengizinkan 10.000 blok per request, jadi kita ambil per 10.000 blok.
+   for (let awal = PIXEL_MARKET_DEPLOY_BLOCK; awal <= blokTerakhir; awal += 10000n) {
+     let akhir = awal + 9999n;
+     if (akhir > blokTerakhir) akhir = blokTerakhir;
+
+     const logs = await publicClient.getContractEvents({ ...kontrak, fromBlock: awal, toBlock: akhir });
+     semua = [...semua, ...logs.filter((log) => EVENT_KITA.includes(log.eventName))];
+   }
+
+   return semua.reverse(); // terbaru di atas
+ }

  async function belumSiap() {
    throw new Error("Not connected to the smart contract yet. Follow LIVE_CODING.md.");
  }

  export function usePixelMarket() {
    // Read: data dari kontrak
    const nfts = useReadContract({ ...kontrak, functionName: "semuaNft" });
    const mintPrice = useReadContract({ ...kontrak, functionName: "MINT_PRICE" });
    const maxSupply = useReadContract({ ...kontrak, functionName: "MAX_SUPPLY" });

+   // Event: riwayat marketplace
+   const publicClient = usePublicClient({ chainId: sepolia.id });
+   const riwayat = useQuery({ queryKey: ["riwayat"], queryFn: () => muatRiwayat(publicClient) });
+
    return {
      nfts: nfts.data ?? [],
      loading: nfts.isLoading,
-     error: nfts.error,
+     error: nfts.error || riwayat.error,
      mintPrice: mintPrice.data,
      maxSupply: maxSupply.data,
-     history: [],
+     history: riwayat.data ?? [],
      mint: belumSiap,
      list: belumSiap,
      cancel: belumSiap,
      buy: belumSiap,
    };
  }
```

<details>
<summary>📋 Kode lengkap (tanpa tanda +/-, untuk disalin)</summary>

```js
"use client";

import { useQuery } from "@tanstack/react-query";
import { usePublicClient, useReadContract } from "wagmi";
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

async function belumSiap() {
  throw new Error("Not connected to the smart contract yet. Follow LIVE_CODING.md.");
}

export function usePixelMarket() {
  // Read: data dari kontrak
  const nfts = useReadContract({ ...kontrak, functionName: "semuaNft" });
  const mintPrice = useReadContract({ ...kontrak, functionName: "MINT_PRICE" });
  const maxSupply = useReadContract({ ...kontrak, functionName: "MAX_SUPPLY" });

  // Event: riwayat marketplace
  const publicClient = usePublicClient({ chainId: sepolia.id });
  const riwayat = useQuery({ queryKey: ["riwayat"], queryFn: () => muatRiwayat(publicClient) });

  return {
    nfts: nfts.data ?? [],
    loading: nfts.isLoading,
    error: nfts.error || riwayat.error,
    mintPrice: mintPrice.data,
    maxSupply: maxSupply.data,
    history: riwayat.data ?? [],
    mint: belumSiap,
    list: belumSiap,
    cancel: belumSiap,
    buy: belumSiap,
  };
}
```

</details>

**Yang baru:** import `useQuery` dan `usePublicClient`, `EVENT_KITA`, fungsi `muatRiwayat`, dua baris di bagian *Event*,
dan `history` di `return`.

**Sesudah:** tabel History terisi, yang terbaru di atas.

![History terisi](docs/live-coding/41-sesudah.png)

**Jelaskan:**
- `getContractEvents` mengambil event kontrak di rentang blok tertentu. Setiap event punya `eventName`, `args`, dan
  `blockTimestamp`.
- RPC hanya mengizinkan **10.000 blok** per request, jadi kita ambil per 10.000 blok, mulai dari blok deploy
  (sama seperti materi 7 di Celengan).
- `EVENT_KITA`: ABI dari Foundry juga berisi event bawaan ERC721 (`Transfer`, `Approval`). Setiap mint dan buy
  memancarkan `Transfer`, jadi kita saring supaya History hanya berisi 4 event milik PixelMarket.
- `useQuery` menjalankan `muatRiwayat`, menyimpan hasilnya di `data`, dan bisa diulang dengan `refetch()`.

**Demo gagal:** kosongkan `NEXT_PUBLIC_RPC_URL=` di `.env.local`, restart `npm run dev`. History kosong, dan Console
menunjukkan error dari `11155111.rpc.thirdweb.com` (RPC bawaan Wagmi, maks. 1.000 blok). Kembalikan, lalu restart.

---

## 5. Write to Smart Contract

### Langkah 5.1

**Sebelum:** buka `/mint`, klik **Mint NFT**. Masih muncul
`Not connected to the smart contract yet. Follow LIVE_CODING.md.`, karena `mint`, `list`, `cancel`, dan `buy`
masih memanggil `belumSiap`. Tombol Buy, List for sale, dan Cancel listing juga sama.

![Mint belum jalan](docs/live-coding/51-sebelum.png)

**Yang harus kita lakukan:** kirim transaksi ke kontrak dengan `useWriteContract`, lalu baca ulang data setelah
transaksinya masuk blok.

> ✏️ **UBAH FILE:** `src/lib/pixel-market.js` (versi akhir: write)

```diff
  "use client";

  import { useQuery } from "@tanstack/react-query";
- import { usePublicClient, useReadContract } from "wagmi";
+ import { useAccount, usePublicClient, useReadContract, useWriteContract } from "wagmi";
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

- async function belumSiap() {
-   throw new Error("Not connected to the smart contract yet. Follow LIVE_CODING.md.");
- }
-
  export function usePixelMarket() {
    // Read: data dari kontrak
    const nfts = useReadContract({ ...kontrak, functionName: "semuaNft" });
    const mintPrice = useReadContract({ ...kontrak, functionName: "MINT_PRICE" });
    const maxSupply = useReadContract({ ...kontrak, functionName: "MAX_SUPPLY" });

    // Event: riwayat marketplace
    const publicClient = usePublicClient({ chainId: sepolia.id });
    const riwayat = useQuery({ queryKey: ["riwayat"], queryFn: () => muatRiwayat(publicClient) });

+   // Write: cek dulu, kirim transaksi, tunggu masuk blok, lalu baca ulang datanya
+   const { address } = useAccount(); // wallet yang mengirim transaksi
+   const { writeContractAsync } = useWriteContract();
+
+   async function kirim(functionName, args, value) {
+     const transaksi = { ...kontrak, functionName, args, value };
+     await publicClient.simulateContract({ ...transaksi, account: address }); // gagal di sini kalau require() menolak
+     const hash = await writeContractAsync(transaksi);
+     const receipt = await publicClient.waitForTransactionReceipt({ hash });
+     if (receipt.status !== "success") throw new Error("The transaction failed.");
+
+     nfts.refetch();
+     riwayat.refetch();
+   }
+
    return {
      nfts: nfts.data ?? [],
      loading: nfts.isLoading,
      error: nfts.error || riwayat.error,
      mintPrice: mintPrice.data,
      maxSupply: maxSupply.data,
      history: riwayat.data ?? [],
-     mint: belumSiap,
-     list: belumSiap,
-     cancel: belumSiap,
-     buy: belumSiap,
+     mint: () => kirim("mint", [], mintPrice.data),
+     list: (id, harga) => kirim("list", [id, harga]),
+     cancel: (id) => kirim("cancelListing", [id]),
+     buy: (id, harga) => kirim("buy", [id], harga),
    };
  }
```

<details>
<summary>📋 Kode lengkap (tanpa tanda +/-, untuk disalin)</summary>

```js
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
```

</details>

**Yang baru:** import `useAccount` dan `useWriteContract`, bagian *Write* (fungsi `kirim`), dan `mint`, `list`,
`cancel`, `buy` di `return`. Fungsi `belumSiap` dihapus.

**Sesudah:** klik **Mint NFT** → setujui di MetaMask. NFT baru langsung muncul di kanan.

![Mint berhasil](docs/live-coding/51-sesudah-mint.png)

Pindah ke **akun kedua**, buka NFT yang dijual → **Buy now** → setujui. Pemiliknya berganti menjadi **You**.

![Buy berhasil](docs/live-coding/51-sesudah-buy.png)

History juga langsung mencatat **Minted** dan **Sale**, karena `kirim` memanggil `riwayat.refetch()`.

![History setelah mint dan buy](docs/live-coding/51-sesudah-history.png)

**Jelaskan** isi `kirim`:
1. `simulateContract`: coba dulu tanpa mengirim (gratis). Kalau `require` menolak, error muncul sebelum MetaMask terbuka.
2. `writeContractAsync` ≈ `cast send`: MetaMask terbuka, pengguna setuju, kita dapat **hash** transaksi.
3. `waitForTransactionReceipt`: tunggu transaksi masuk blok.
4. `refetch()`: baca ulang NFT dan riwayat, sehingga tampilan langsung berubah.

`value` = ETH yang ikut dikirim (wei): `mint` membayar `mintPrice`, `buy` membayar harga NFT.

**Cek juga:** buka NFT milikmu → **List for sale** → `0.001` → setujui (History: **Listed**), lalu
**Cancel listing** → setujui.

**Demo gagal:** ubah `kirim("mint", [], mintPrice.data)` menjadi `kirim("mint", [], 1n)`, lalu klik **Mint NFT**.
Langsung muncul `Wrong payment` tanpa MetaMask terbuka (ditolak oleh `simulateContract`). Kembalikan.

**Selesai.** `belum-setup` sekarang sama dengan `main`.

---

## Masalah umum

| Gejala | Solusi |
|---|---|
| `forge build`: `Source "@openzeppelin/…" not found` | `git submodule update --init --recursive` dari folder utama |
| Deploy error membaca `PRIVATE_KEY` | `foundry/.env` belum dibuat, atau private key belum diawali `0x` |
| `No projectId found…` | Isi `NEXT_PUBLIC_PROJECT_ID` di `.env.local`, lalu restart `npm run dev` |
| Perubahan `.env.local` tidak terbaca | Restart `npm run dev`, lalu refresh browser |
| `Couldn't read the Pixel Market contract on Sepolia.` | Alamat/ABI di `src/abi.js` salah, atau nama fungsi salah ketik. Lihat Console |
| `Module not found: Can't resolve '@/abi'` | Nama file harus `src/abi.js` (huruf **b**) |
| `Module not found: Can't resolve './PixelMarket.json'` | Jalankan perintah `forge inspect` di langkah 2.1 |
| `Function "…" not found on ABI` setelah kontrak diubah | ABI lama. Jalankan lagi `forge inspect` di langkah 2.1 |
| History kosong | `NEXT_PUBLIC_RPC_URL` kosong / belum restart, atau `PIXEL_MARKET_DEPLOY_BLOCK` salah |
| Tombol "Wrong network" | MetaMask tidak di Sepolia. Klik tombolnya untuk pindah |
| Tidak ada tombol Buy di NFT sendiri | Memang begitu (`You already own this NFT`). Pakai akun kedua |
