# Panduan Live Coding — Pixel Market: Smart Contract & Integrasi ke Frontend

Pixel Market adalah marketplace NFT di Sepolia. Satu kontrak ERC-721 (`PixelMarket`) berperan sebagai koleksi
sekaligus pasarnya. Pengguna bisa **mint** NFT, **list** (jual), **cancel listing**, dan **buy**. Semua kejadiannya
tampil di halaman **History**.

Repo ini punya dua branch:

| Branch | Isinya |
|---|---|
| `belum-setup` | **Titik awal live coding.** Tampilannya sudah jadi, tetapi belum ada kode blockchain: kontrak, test, dan script deploy di `foundry/` masih kosong, dan frontend belum tersambung ke kontrak. |
| `main` | Hasil akhir. Setelah semua langkah selesai, kode di `belum-setup` sama dengan `main`. |

**Tampilan tidak kita ubah.** Siswa menerima frontend yang sudah jadi. Yang kita tulis hanya dua hal:

1. **Bagian A — Smart contract (Foundry):** menulis kontrak `PixelMarket`, mengetesnya, men-deploy-nya ke Sepolia,
   lalu mencobanya dari terminal dengan `cast`.
2. **Langkah 1–6 — Integrasi ke frontend:** menyambungkan tampilan ke kontrak itu dengan Viem, Wagmi, dan RainbowKit.
   Urutannya sama dengan Bagian 8 (Celengan): Viem (satuan ETH) → Wagmi + RainbowKit (connect wallet) → read →
   event → write.

Kalau waktu kelas terbatas, Bagian A boleh dilewati: frontend bisa memakai kontrak contoh yang sudah di-deploy di
[`0xEF38140Dae4b9956F484401D9f6CC28112C2CDD8`](https://sepolia.etherscan.io/address/0xEF38140Dae4b9956F484401D9f6CC28112C2CDD8) (lihat langkah 4.1).

## Tentang proyek ini

### Apa yang bisa dilakukan pengguna

| Halaman | Isinya |
|---|---|
| `/` | Semua NFT dalam grid. Klik NFT untuk melihat pemilik, harga, dan riwayatnya, lalu **Buy**, **List for sale**, atau **Cancel listing** |
| `/mint` | Mint NFT berikutnya seharga 0.0001 ETH, dan bisa langsung dijual dengan harga pilihan sendiri |
| `/history` | Semua kejadian: mint, listing, cancel, dan penjualan, dari yang terbaru |

### Aturan marketplace (ditegakkan oleh kontrak)

- Koleksinya berisi **100 NFT** (`MAX_SUPPLY`). NFT di-mint **berurutan**: #0, #1, #2, …
- Mint harus membayar **tepat 0.0001 ETH** (`MINT_PRICE`). Uangnya diteruskan ke `kas`, yaitu wallet yang men-deploy kontrak.
- Pemilik NFT bisa **list** (memasang harga jual) atau **cancel listing**. Harga disimpan di `harga[id]`; `0` artinya tidak dijual.
- NFT yang dijual **tetap di wallet penjual**. Saat ada yang **buy** dengan membayar tepat sebesar harganya, kontrak
  memindahkan NFT ke pembeli dan meneruskan ETH ke penjual **dalam transaksi yang sama**.
- NFT yang pindah pemilik otomatis **tidak dijual lagi**, supaya pemilik baru tidak terikat harga dari pemilik lama.
- Setiap aksi meng-**emit event** (`Minted`, `Listed`, `Cancelled`, `Sold`). Halaman History dibangun dari event ini.
- Kalau aturan dilanggar, transaksi dibatalkan oleh `require` dengan pesan singkat, misalnya `Wrong payment` atau `Not the owner`.

### Cara kerjanya

```
Komponen tampilan (sudah jadi)
      │  useMarket()
      ▼
src/components/market-context.jsx (sudah jadi) ──▶ metadata di IPFS: nama, deskripsi, gambar
      │  usePixelMarket()
      ▼
src/lib/pixel-market.js   ◀── KITA TULIS: semua pemanggilan kontrak (Wagmi + Viem)
      │  RPC Sepolia
      ▼
kontrak PixelMarket       ◀── KITA TULIS di Bagian A
```

Kontrak hanya menyimpan **pemilik dan harga**. Nama, deskripsi, kategori, dan gambar setiap NFT ada di **IPFS**:
`tokenURI(id)` menunjuk ke file metadata seperti ini (NFT #0):

```json
{
  "name": "Lucky Moth",
  "description": "Scuttles sideways, glows faintly moss at night.",
  "image": "ipfs://bafybeicauvgttm7zglef67xxuimwuueyqeaqin3rkqammv3gk4fajr2o5q/0.svg",
  "attributes": [
    { "trait_type": "Category", "value": "Critter" },
    { "trait_type": "Background", "value": "Mist" }
  ]
}
```

Ke-100 file metadata (`0.json` … `99.json`) dan gambarnya sudah di-upload ke IPFS. Kontrak cukup menyimpan link
foldernya (`BASE_URI`). Mengambil metadata dari IPFS sudah diurus oleh `market-context.jsx`.

### File yang kita tulis

| File | Isinya | Langkah |
|---|---|---|
| `foundry/src/PixelMarket.sol` | kontrak | A2 |
| `foundry/test/PixelMarket.t.sol` | test | A3 |
| `foundry/script/Deploy.s.sol` | script deploy | A4 |
| `src/lib/format.js` | 2 fungsi: wei ↔ ETH | 2 |
| `.env.local` | Project ID + RPC | 3 |
| `src/wagmi.js` | config Wagmi | 3 |
| `src/app/providers.jsx` | providers | 3 |
| `src/components/wallet-button.jsx` | tombol Connect Wallet | 3 |
| `src/abi.js` | alamat kontrak + ABI | 4 |
| `src/lib/pixel-market.js` | **semua pemanggilan kontrak** | 3, 4, 5, 6 |

Semua file lain (halaman, komponen, gaya) sudah jadi dan **tidak diubah**.

**Ide utamanya:** semua tampilan mengambil data dari satu hook, `usePixelMarket()` di `src/lib/pixel-market.js`.
Di `belum-setup`, hook ini masih mengembalikan data kosong. Setiap langkah mengisi satu bagian:

| Yang dikembalikan `usePixelMarket()` | Isinya | Langkah |
|---|---|---|
| `me`, `openConnectModal` | alamat wallet yang terhubung, dan fungsi untuk membuka modal Connect | 3 |
| `nfts`, `mintPrice`, `maxSupply`, `loading`, `error` | data dari kontrak (read) | 4 |
| `history` | event dari kontrak | 5 |
| `mint`, `list`, `cancel`, `buy` | kirim transaksi (write) | 6 |

## Cara membaca panduan

| Label | Artinya |
|---|---|
| **Jalankan** | ketik perintah di terminal |
| **Buat file** | file baru: buat file di path itu, lalu salin **seluruh** isinya |
| **Ganti isi file** | file yang sudah ada: hapus semua isinya, lalu salin **seluruh** isi yang baru |
| **Ubah file** | file yang sudah ada: ubah hanya bagian yang ditunjukkan |
| **Cek** | hasil yang harus terlihat sebelum lanjut |
| **Jelaskan** | poin yang dijelaskan ke siswa |
| **Demo gagal** | rusak kode dengan sengaja, tunjukkan errornya, lalu **kembalikan** |

`src/lib/pixel-market.js` ditulis ulang di langkah 3, 4, 5, dan 6. Setiap kali, daftar **Yang baru** di bawah kodenya
menunjukkan bagian yang bertambah.

## Daftar isi

| # | Materi | File yang disentuh |
|---|---|---|
| 0 | [Persiapan & lihat proyek awal](#0-persiapan--lihat-proyek-awal) | — |
| A | [Smart contract: tulis, test, deploy, `cast`](#a-smart-contract-dengan-foundry) | `foundry/src/PixelMarket.sol`, `foundry/test/PixelMarket.t.sol`, `foundry/script/Deploy.s.sol`, `foundry/.env` |
| 1 | [Install Viem, Wagmi, TanStack Query, RainbowKit](#1-install-viem-wagmi-tanstack-query-rainbowkit) | `package.json` |
| 2 | [Viem: satuan ETH](#2-viem-satuan-eth) | `src/lib/format.js` |
| 3 | [Wagmi + RainbowKit: connect wallet](#3-wagmi--rainbowkit-connect-wallet) | `.env.local`, `src/wagmi.js`, `src/app/providers.jsx`, `wallet-button.jsx`, `pixel-market.js` |
| 4 | [Read from Smart Contract](#4-read-from-smart-contract) | `src/abi.js`, `pixel-market.js` |
| 5 | [Membaca event: halaman History](#5-membaca-event-halaman-history) | `pixel-market.js` |
| 6 | [Write to Smart Contract](#6-write-to-smart-contract) | `pixel-market.js` |
| — | [Masalah umum](#masalah-umum) | — |

> Di Windows: jalankan semua perintah di **WSL**, lalu buka `localhost:3000` di browser Windows (tempat MetaMask terpasang).

---

## 0. Persiapan & lihat proyek awal

### Langkah 0.1 — Siapkan wallet (sebelum kelas)

1. Pasang **MetaMask** dan aktifkan jaringan **Sepolia** (Settings → Advanced → Show test networks).
2. Isi Sepolia ETH dari faucet. Satu mint butuh **0.0001 ETH** + gas, jadi 0.01 ETH sudah lebih dari cukup.
3. Siapkan **akun kedua** di MetaMask (juga diisi Sepolia ETH) untuk demo **buy** di langkah 6, karena
   kita tidak bisa membeli NFT milik sendiri.
4. Untuk deploy di langkah A4 dibutuhkan **private key** salah satu akun. Pakai akun khusus testnet yang **tidak pernah**
   menyimpan aset asli.
5. Pasang **Foundry** (`forge`, `cast`, `anvil`):
   ```bash
   curl -L https://foundry.paradigm.xyz | bash
   foundryup
   ```
6. Buat **Project ID** gratis di <https://cloud.reown.com> (dulu WalletConnect Cloud): buat project baru, lalu salin Project ID-nya.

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

Kalau repo sudah pernah di-clone, cukup `git fetch`, `git checkout belum-setup`, `git submodule update --init --recursive`,
dan `npm install`.

`git submodule update` mengunduh library Solidity yang dipakai kontrak (`forge-std` dan OpenZeppelin) ke `foundry/lib/`.

**Cek** di <http://localhost:3000>:
- Tampilan marketplace muncul, tetapi **tidak ada NFT** (alamat kontrak "not set").
- Tombol **Connect Wallet** tidak melakukan apa-apa.
- Halaman **History** kosong.

**Jelaskan:**
- Tampilannya sudah jadi. Yang belum ada adalah **kontraknya** dan **sambungan ke blockchain**.
- Buka `foundry/src/PixelMarket.sol`: belum ada kodenya, hanya komentar tentang apa yang akan kita buat.
  `foundry/test/PixelMarket.t.sol` dan `foundry/script/Deploy.s.sol` juga masih kosong. Ketiganya ditulis di Bagian A.
- Buka `package.json`: dependensinya hanya `next`, `react`, dan `react-dom`.
- Buka `src/lib/pixel-market.js`. Inilah **satu-satunya** tempat yang nanti berbicara dengan kontrak.
  Sekarang isinya masih data kosong:

`src/lib/pixel-market.js`
```js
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
```

- Cari tulisan `BELUM DISETUP` di folder `src/` (Ctrl+Shift+F di VS Code). Setiap tulisan itu menandai tempat
  yang akan kita isi, beserta nomor langkahnya.

---

## A. Smart contract dengan Foundry

Semua perintah di bagian ini dijalankan di folder `foundry/`:
```bash
cd foundry
```

### Langkah A1 — Cek Foundry & library

**Jalankan:**
```bash
forge --version
forge build
```

**Cek:** `forge build` selesai tanpa error. Peringatan `Warning: unable to lint …` boleh diabaikan; muncul karena
file `.sol` kita masih kosong.

**Jelaskan** isi `foundry.toml`:
- `solc = "0.8.28"`: versi compiler Solidity.
- `remappings`: `@openzeppelin/contracts/…` diarahkan ke `lib/openzeppelin-contracts/contracts/…`. Karena itu kontrak bisa
  menulis `import {ERC721} from "@openzeppelin/contracts/…"`.
- `[rpc_endpoints]`: nama pendek `sepolia` = nilai `SEPOLIA_RPC_URL` dari file `.env` (langkah A4).

### Langkah A2 — **Ganti isi file** `foundry/src/PixelMarket.sol`

`foundry/src/PixelMarket.sol`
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

**Jalankan:**
```bash
forge build
```

**Cek:** `Compiler run successful!`

**Jelaskan** dari atas ke bawah:
- `contract PixelMarket is ERC721`: kita **mewarisi** ERC-721 dari OpenZeppelin. Fungsi standar NFT seperti `ownerOf`,
  `balanceOf`, dan `transferFrom` sudah tersedia tanpa kita tulis. `ERC721("Pixel Market", "PIXEL")` = nama dan simbol koleksi.
- `constant`: nilai tetap yang tidak bisa diubah. `0.0001 ether` ditulis dalam ETH, tetapi disimpan dalam wei.
- `kas`, `totalSupply`, dan `harga` disimpan di blockchain. Karena `public`, Solidity otomatis membuat fungsi read
  dengan nama yang sama, misalnya `harga(0)`.
- `struct Nft`: mengelompokkan data satu NFT. Dipakai oleh `semuaNft()`.
- `event`: catatan yang disimpan di blok. Frontend membacanya di langkah 5.
- `mint()`: dua `require` di awal menegakkan aturan. `_mint` (dari OpenZeppelin) membuat NFT baru. Uangnya diteruskan ke
  `kas` dengan `.call{value: ...}`, sama seperti `tarik` di Celengan.
- `list` dan `cancelListing`: hanya pemilik NFT (`ownerOf(id) == msg.sender`) yang boleh.
- `buy()`: `_transfer` (dari OpenZeppelin) memindahkan NFT dari penjual ke pembeli, lalu ETH dikirim ke penjual.
  Kalau salah satu `require` gagal, **seluruh** transaksi dibatalkan: NFT tidak pindah dan ETH kembali.
- `tokenURI(id)`: `override` artinya kita mengganti fungsi bawaan ERC-721. Hasilnya `BASE_URI` + nomor + `.json`.
- `semuaNft()`: fungsi `view` (hanya membaca) yang mengembalikan semua NFT sekaligus. Membaca itu **gratis**, jadi
  frontend cukup memanggil satu fungsi ini.
- `_update`: dipanggil OpenZeppelin **setiap kali** NFT pindah pemilik. Kita hapus harganya di sini, lalu `super._update`
  menjalankan versi aslinya.

**Demo gagal:** hapus kata `override` dari fungsi `tokenURI`, lalu `forge build`. Muncul
`Overriding function is missing "override" specifier.` Kembalikan kata `override`.

### Langkah A3 — **Ganti isi file** `foundry/test/PixelMarket.t.sol`

`foundry/test/PixelMarket.t.sol`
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

**Jalankan:**
```bash
forge test
```

**Cek:** `13 passed; 0 failed`.

**Jelaskan:**
- `setUp()` dijalankan sebelum **setiap** test, jadi setiap test mulai dari kontrak baru.
- `makeAddr("alice")` membuat alamat palsu. `vm.deal` mengisi saldonya dengan ETH.
- `vm.prank(alice)`: transaksi **berikutnya** dikirim seolah-olah dari Alice.
- `vm.expectRevert("Wrong payment")`: transaksi berikutnya **harus** gagal dengan pesan itu.
- `vm.expectEmit()` lalu `emit ...`: transaksi berikutnya harus meng-emit event persis seperti itu.
- `assertEq(a, b)`: test gagal kalau `a` tidak sama dengan `b`.
- `mintDanListOlehAlice()` adalah fungsi bantuan biasa (bukan test, karena namanya tidak diawali `test`).

**Demo gagal:** hapus fungsi `_update` dari `PixelMarket.sol`, lalu `forge test`. Dua test gagal, `test_Buy` dan
`test_TransferClearsPrice`, karena NFT yang sudah pindah pemilik masih tercatat dijual. Kembalikan fungsinya.

### Langkah A4 — Deploy ke Sepolia

#### A4.1 — Isi `foundry/.env`

**Jalankan:**
```bash
cp .env.example .env
```

**Ubah file** `foundry/.env`: isi `PRIVATE_KEY=` dengan private key akun testnet kamu (MetaMask → titik tiga di akun →
**Account details** → **Show private key**). Tambahkan `0x` di depannya kalau belum ada.

```bash
SEPOLIA_RPC_URL=https://rpc.sepolia.ethpandaops.io
PIXEL_MARKET=
PRIVATE_KEY=0x<private key akun testnet>
```

**Jelaskan:**
- `foundry/.env` **tidak** di-commit (ada di `foundry/.gitignore`). Private key jangan pernah masuk ke GitHub.
- `forge` otomatis membaca `.env` di folder `foundry/`.

#### A4.2 — **Ganti isi file** `foundry/script/Deploy.s.sol`

`foundry/script/Deploy.s.sol`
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

**Jelaskan:**
- Script Foundry adalah kontrak Solidity dengan fungsi `run()`.
- `vm.envUint("PRIVATE_KEY")`: membaca private key dari `.env`, jadi tidak pernah ditulis di command line.
- Semua yang ada di antara `vm.startBroadcast(...)` dan `vm.stopBroadcast()` dikirim sebagai **transaksi sungguhan**.
  Di sini hanya satu: `new PixelMarket()` = deploy.
- `console.log` mencetak alamat kontrak dan nomor blok. Keduanya dibutuhkan frontend di langkah 4.

#### A4.3 — Deploy

**Jalankan:**
```bash
forge script script/Deploy.s.sol --rpc-url sepolia --broadcast --skip-simulation
```

**Cek:** output memuat
```
PIXEL_MARKET_ADDRESS = 0x…
PIXEL_MARKET_DEPLOY_BLOCK = …
ONCHAIN EXECUTION COMPLETE & SUCCESSFUL.
```
**Catat kedua angka itu** (dipakai di langkah 4.1), lalu isi `PIXEL_MARKET=` di `foundry/.env` dengan alamatnya.
Buka alamat itu di <https://sepolia.etherscan.io> untuk melihat transaksi deploy-nya.

**Jelaskan:**
- `--rpc-url sepolia`: nama pendek dari `foundry.toml`.
- `--broadcast`: benar-benar mengirim transaksi. Tanpa flag ini, script hanya disimulasikan.
- `--skip-simulation`: memakai perkiraan gas dari node Sepolia. Perkiraan dari simulator lokal Forge terlalu kecil untuk
  Sepolia, sehingga deploy kehabisan gas.

### Langkah A5 — Coba kontrak dari terminal dengan `cast`

Sebelum menyambungkan tampilan, kita coba kontraknya langsung dari terminal.

**Jalankan:**
```bash
set -a; source .env; set +a
cast call $PIXEL_MARKET "totalSupply()(uint256)" --rpc-url sepolia
cast send $PIXEL_MARKET "mint()" --value 0.0001ether --private-key $PRIVATE_KEY --rpc-url sepolia
cast send $PIXEL_MARKET "list(uint256,uint256)" 0 0.001ether --private-key $PRIVATE_KEY --rpc-url sepolia
cast call $PIXEL_MARKET "semuaNft()((uint256,address,uint256,string)[])" --rpc-url sepolia
```

**Cek:** `totalSupply` awalnya `0`. Setelah mint dan list, `semuaNft` mengembalikan satu NFT:
`[(0, 0x<alamatmu>, 1000000000000000 [1e15], "ipfs://…/0.json")]`, yaitu id, pemilik, harga (0.001 ETH dalam wei), dan uri.

**Jelaskan:**
- `set -a; source .env; set +a`: memuat isi `.env` sebagai variabel terminal (`$PIXEL_MARKET`, `$PRIVATE_KEY`).
- `cast call` = **read**: gratis, tanpa transaksi, tanpa tanda tangan. `"totalSupply()(uint256)"` = nama fungsi, lalu tipe hasilnya.
- `cast send` = **write**: membuat transaksi, membayar gas, ditandatangani dengan private key. `--value` = ETH yang ikut dikirim.
- Frontend nanti melakukan hal yang sama persis: `useReadContract` ≈ `cast call` (langkah 4), `useWriteContract` ≈ `cast send` (langkah 6).

**Demo gagal:** mint dengan pembayaran yang salah:
```bash
cast send $PIXEL_MARKET "mint()" --value 0.0002ether --private-key $PRIVATE_KEY --rpc-url sepolia
```
Hasilnya `execution reverted: Wrong payment`, yaitu pesan dari `require` di kontrak. Transaksinya ditolak sebelum dikirim,
jadi tidak ada gas yang terbuang.

Selesai Bagian A. Kembali ke folder utama untuk mengerjakan frontend:
```bash
cd ..
```

---

## 1. Install Viem, Wagmi, TanStack Query, RainbowKit

### Langkah 1.1 — Install paket

Hentikan `npm run dev` (Ctrl+C) dulu.

**Jalankan:**
```bash
npm install @rainbow-me/rainbowkit wagmi@2 viem@2.x @tanstack/react-query
```

**Jelaskan** tugas keempat paket ini:

| Paket | Tugasnya di proyek ini | Langkah |
|---|---|---|
| **viem** | Utilitas: konversi ETH ↔ wei (`formatEther`, `parseEther`) dan menulis ABI (`parseAbi`) | 2, 4 |
| **wagmi** | **Semua yang menyentuh blockchain**, lewat hooks React: akun, read, event, write | 3–6 |
| **@tanstack/react-query** | Cache data. Wagmi memakainya di balik layar; kita juga memakainya langsung untuk History | 3, 5 |
| **@rainbow-me/rainbowkit** | Tombol & modal Connect Wallet yang sudah jadi | 3 |

- `wagmi@2`: RainbowKit 2 hanya bekerja dengan Wagmi 2, jadi versinya kita kunci.

**Cek:** `package.json` sekarang punya keempat paket itu di `dependencies`.

---

## 2. Viem: satuan ETH

Kontrak menyimpan harga dalam **wei** (1 ETH = 10¹⁸ wei). Di JavaScript, angka sebesar itu dibaca sebagai **bigint**
(angka dengan akhiran `n`, misalnya `100000000000000n`).

Tampilan butuh dua konversi:
- **wei → teks ETH** untuk ditampilkan (`formatEther`)
- **input ETH dari pengguna → wei** untuk dikirim ke kontrak (`parseEther`)

### Langkah 2.1 — Coba Viem di terminal

**Jalankan:**
```bash
node --input-type=module -e '
import { parseEther, formatEther } from "viem";
console.log(parseEther("0.0001"));
console.log(formatEther(100000000000000n));
'
```

**Cek:** keluar `100000000000000n` dan `0.0001`.

**Jelaskan:** `MINT_PRICE` di kontrak = `0.0001 ether` = `100000000000000` wei.

**Demo gagal:** bigint tidak bisa dicampur dengan number biasa.
```bash
node -e 'console.log(10 ** 16n)'
```
Hasilnya `TypeError: Cannot mix BigInt and other types, use explicit conversions`. Yang benar: `10n ** 16n`.

### Langkah 2.2 — **Ubah file** `src/lib/format.js`

1. Tambahkan baris ini di **paling atas** file:

```js
import { formatEther, parseEther } from "viem";
```

2. Ganti fungsi `formatPrice` dan `parsePrice` (yang bertanda `BELUM DISETUP`) dengan:

```js
// wei (bigint) → teks ETH, misalnya 1000000000000000n → "0.001"
export function formatPrice(wei) {
  return formatEther(wei);
}

// input pengguna "0.001" → wei (bigint). Input yang tidak valid atau 0 → null.
export function parsePrice(input) {
  try {
    const wei = parseEther(input.trim());
    return wei > 0n ? wei : null;
  } catch {
    return null;
  }
}
```

Fungsi lain di file ini (`shortAddress`, `timeAgo`, `errorMessage`, …) biarkan apa adanya.

**Jelaskan:**
- `formatEther(wei)`: bigint wei → teks ETH, misalnya `"0.001"`.
- `parseEther("0.001")`: teks → bigint wei. Kalau inputnya bukan angka (misalnya `"abc"`), `parseEther` melempar error;
  `try … catch` mengubahnya menjadi `null`, dan tampilan menolak harga itu.

**Cek:** `npm run dev` lalu buka <http://localhost:3000>. Halaman masih tampil seperti sebelumnya. Harga NFT baru
terlihat setelah langkah 4.

---

## 3. Wagmi + RainbowKit: connect wallet

### Langkah 3.1 — Simpan Project ID & RPC di `.env.local`

**Jalankan:**
```bash
cp .env.example .env.local
```

**Ubah file** `.env.local`: isi `NEXT_PUBLIC_PROJECT_ID=` dengan Project ID dari langkah 0.1.

```bash
# WalletConnect Project ID from https://cloud.reown.com (needed for mobile wallets via WalletConnect)
NEXT_PUBLIC_PROJECT_ID=
# Sepolia RPC URL. It must serve old event logs (eth_getLogs) back to the deploy block, 10,000 blocks per request.
# The default RPC only allows 1,000 blocks, and publicnode.com no longer keeps logs older than a few days.
NEXT_PUBLIC_RPC_URL=https://rpc.sepolia.ethpandaops.io
```

**Jelaskan:**
- `.env.local` **tidak** di-commit. Variabel yang diawali `NEXT_PUBLIC_` boleh dibaca kode di browser.
- **RPC** = server yang kita pakai untuk membaca blockchain. RPC bawaan Wagmi hanya boleh membaca event 1.000 blok
  sekali minta, terlalu sedikit untuk halaman History (langkah 5), jadi kita pakai RPC ethpandaops.
- Next.js membaca `.env.local` hanya saat start. Setiap kali file ini diubah, **restart** `npm run dev`.

### Langkah 3.2 — **Buat file** `src/wagmi.js`

`src/wagmi.js`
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

**Jelaskan:**
- `getDefaultConfig` (dari RainbowKit) membuat config Wagmi sekaligus daftar wallet populer (MetaMask, Rainbow, Coinbase, WalletConnect).
- `chains: [sepolia]`: aplikasi hanya bekerja di Sepolia.
- `transports`: RPC untuk setiap jaringan. `http(...)` memakai URL dari `.env.local`.

### Langkah 3.3 — **Ganti isi file** `src/app/providers.jsx`

`src/app/providers.jsx`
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

**Jelaskan:**
- Urutan dari luar ke dalam **wajib**: `WagmiProvider` → `QueryClientProvider` → `RainbowKitProvider`.
  RainbowKit memakai hooks Wagmi, dan Wagmi memakai TanStack Query.
- `MarketProvider` paling dalam, karena ia memanggil `usePixelMarket()` yang nanti memakai hooks Wagmi.
- `lightTheme({ accentColor: ... })`: warna tombol RainbowKit disamakan dengan desain toko.
- `providers.jsx` sudah dipakai `src/app/layout.jsx`, jadi semua halaman ikut terbungkus.

### Langkah 3.4 — **Ganti isi file** `src/components/wallet-button.jsx`

`src/components/wallet-button.jsx`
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

**Jelaskan:**
- `ConnectButton` dari RainbowKit sudah lengkap: tombol connect, modal pilih wallet, alamat & saldo, dan tombol
  **Wrong network** kalau MetaMask tidak di Sepolia.
- Props-nya hanya mengatur tampilan: `label` (tulisan tombol), `chainStatus="icon"` (ikon jaringan kecil),
  `showBalance` (tampilkan saldo), dan `accountStatus` (alamat lengkap atau avatar saja).

### Langkah 3.5 — **Ganti isi file** `src/lib/pixel-market.js` (versi 1: akun)

`src/lib/pixel-market.js`
```js
"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";

async function belumSiap() {
  throw new Error("Not connected to the smart contract yet. Follow LIVE_CODING.md.");
}

export function usePixelMarket() {
  // Akun yang terhubung
  const { address } = useAccount();
  const { openConnectModal } = useConnectModal();

  return {
    me: address,
    openConnectModal,
    nfts: [],
    loading: false,
    error: null,
    mintPrice: undefined,
    maxSupply: undefined,
    history: [],
    mint: belumSiap,
    list: belumSiap,
    cancel: belumSiap,
    buy: belumSiap,
  };
}
```

**Yang baru:** import `useConnectModal` dan `useAccount`, dua baris di bagian *Akun yang terhubung*, dan
`me: address, openConnectModal` di `return`.

**Jelaskan:**
- `useAccount()`: hook Wagmi untuk akun yang terhubung. `address` berisi alamat wallet, atau `undefined` kalau belum connect.
- `useConnectModal()`: hook RainbowKit. `openConnectModal()` membuka modal Connect dari tombol mana pun, misalnya
  saat pengguna menekan **Mint** atau **Buy** sebelum connect.
- Tampilan memakai `me` untuk tab **My NFTs** dan tulisan **You** di samping alamat milik sendiri.

**Jalankan:**
```bash
npm run dev
```

**Cek:**
- Klik **Connect Wallet** → pilih MetaMask → setujui. Tombolnya berubah menjadi ikon Sepolia + saldo + alamat.
- Di MetaMask, pindah ke jaringan lain (misalnya Ethereum Mainnet): muncul tombol merah **Wrong network**. Klik untuk kembali ke Sepolia.
- Tab **My NFTs** sekarang menampilkan angka, bukan `–`.
- Disconnect, lalu klik **Mint** → **Mint NFT**: modal Connect terbuka.

**Demo gagal:** di `.env.local`, beri `#` di depan baris `NEXT_PUBLIC_PROJECT_ID`, lalu restart `npm run dev`.
Halaman error `No projectId found. Every dApp must now provide a WalletConnect Cloud projectId…`.
Kembalikan barisnya, lalu restart.

---

## 4. Read from Smart Contract

### Langkah 4.1 — **Ganti isi file** `src/abi.js`

`src/abi.js`
```js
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
```

Kalau kamu men-deploy sendiri di langkah A4, ganti `PIXEL_MARKET_ADDRESS` dan `PIXEL_MARKET_DEPLOY_BLOCK` dengan angka
yang kamu catat. Kalau Bagian A dilewati, biarkan saja: itu kontrak contoh.

**Jelaskan:**
- **ABI** = daftar fungsi dan event kontrak. Tanpa ABI, frontend tidak tahu cara memanggil kontrak.
- `parseAbi` (Viem) membaca ABI yang ditulis **seperti di Solidity**. Kita cukup menulis fungsi dan event yang
  dipakai frontend. Nama dan tipenya harus **sama persis** dengan kontrak.
- `PIXEL_MARKET_DEPLOY_BLOCK` baru dipakai di langkah 5.

**Cek:** di halaman `/`, kotak koleksi sekarang menampilkan alamat kontrak. Klik alamatnya: Etherscan terbuka.

### Langkah 4.2 — **Ganti isi file** `src/lib/pixel-market.js` (versi 2: read)

`src/lib/pixel-market.js`
```js
"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useAccount, useReadContract } from "wagmi";
import { sepolia } from "wagmi/chains";
import { PIXEL_MARKET_ADDRESS, pixelMarketAbi } from "@/abi";

// Dipakai di setiap read & write: alamat kontrak, ABI, dan jaringannya.
const kontrak = { address: PIXEL_MARKET_ADDRESS, abi: pixelMarketAbi, chainId: sepolia.id };

async function belumSiap() {
  throw new Error("Not connected to the smart contract yet. Follow LIVE_CODING.md.");
}

export function usePixelMarket() {
  // Akun yang terhubung
  const { address } = useAccount();
  const { openConnectModal } = useConnectModal();

  // Read: data dari kontrak
  const nfts = useReadContract({ ...kontrak, functionName: "semuaNft" });
  const mintPrice = useReadContract({ ...kontrak, functionName: "MINT_PRICE" });
  const maxSupply = useReadContract({ ...kontrak, functionName: "MAX_SUPPLY" });

  return {
    me: address,
    openConnectModal,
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

**Yang baru:** import `useReadContract`, `sepolia`, dan isi `@/abi`; konstanta `kontrak`; tiga baris di bagian
*Read*; dan `nfts`, `loading`, `error`, `mintPrice`, `maxSupply` di `return`.

**Jelaskan:**
- `kontrak` berisi alamat, ABI, dan jaringan. `...kontrak` menyalin ketiganya ke setiap pemanggilan, jadi kita tidak
  menulisnya berulang-ulang.
- `useReadContract` ≈ `cast call`: membaca fungsi `view` tanpa transaksi. Hasilnya ada di `data`.
- Saat halaman baru dibuka, datanya belum ada (`undefined`). `nfts.data ?? []` artinya: pakai `[]` selama belum ada.
- `semuaNft()` mengembalikan array objek, misalnya `{ id: 0n, pemilik: "0x…", harga: 1000000000000000n, uri: "ipfs://…/0.json" }`.
  Nama field-nya diambil dari `struct Nft` di ABI.
- `market-context.jsx` (sudah jadi) mengambil metadata dari `uri` di IPFS, sehingga kartu NFT punya nama dan gambar.

**Cek:**
- NFT tampil dengan gambar dan namanya. Kotak koleksi menampilkan `Minted … / 100`.
- NFT yang dijual menampilkan harga dalam ETH (dari `formatPrice` di langkah 2).
- Halaman `/mint` menampilkan harga mint `0.0001 ETH` dan sisa NFT.

**Demo gagal:** ubah `"semuaNft"` menjadi `"semuaNFT"` (huruf besar), lalu simpan. Halaman menampilkan
`Couldn't read the Pixel Market contract on Sepolia.` Buka DevTools (F12) → **Console**: ada error
`Function "semuaNFT" not found on ABI.` Kembalikan namanya.

---

## 5. Membaca event: halaman History

Kontrak tidak menyimpan riwayat. Riwayat ada di **event** yang di-emit setiap transaksi: `Minted`, `Listed`,
`Cancelled`, dan `Sold`. Event tersimpan di blok, dan kita membacanya lewat RPC.

### Langkah 5.1 — **Ganti isi file** `src/lib/pixel-market.js` (versi 3: event)

`src/lib/pixel-market.js`
```js
"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useQuery } from "@tanstack/react-query";
import { useAccount, usePublicClient, useReadContract } from "wagmi";
import { sepolia } from "wagmi/chains";
import { PIXEL_MARKET_ADDRESS, PIXEL_MARKET_DEPLOY_BLOCK, pixelMarketAbi } from "@/abi";

// Dipakai di setiap read & write: alamat kontrak, ABI, dan jaringannya.
const kontrak = { address: PIXEL_MARKET_ADDRESS, abi: pixelMarketAbi, chainId: sepolia.id };

// Ambil semua event kontrak dari blok deploy sampai blok terakhir.
async function muatRiwayat(publicClient) {
  const blokTerakhir = await publicClient.getBlockNumber();
  let semua = [];

  // RPC hanya mengizinkan 10.000 blok per request, jadi kita ambil per 10.000 blok.
  for (let awal = PIXEL_MARKET_DEPLOY_BLOCK; awal <= blokTerakhir; awal += 10000n) {
    let akhir = awal + 9999n;
    if (akhir > blokTerakhir) akhir = blokTerakhir;

    const logs = await publicClient.getContractEvents({ ...kontrak, fromBlock: awal, toBlock: akhir });
    semua = [...semua, ...logs];
  }

  return semua.reverse(); // terbaru di atas
}

async function belumSiap() {
  throw new Error("Not connected to the smart contract yet. Follow LIVE_CODING.md.");
}

export function usePixelMarket() {
  // Akun yang terhubung
  const { address } = useAccount();
  const { openConnectModal } = useConnectModal();

  // Read: data dari kontrak
  const nfts = useReadContract({ ...kontrak, functionName: "semuaNft" });
  const mintPrice = useReadContract({ ...kontrak, functionName: "MINT_PRICE" });
  const maxSupply = useReadContract({ ...kontrak, functionName: "MAX_SUPPLY" });

  // Event: riwayat marketplace
  const publicClient = usePublicClient({ chainId: sepolia.id });
  const riwayat = useQuery({ queryKey: ["riwayat"], queryFn: () => muatRiwayat(publicClient) });

  return {
    me: address,
    openConnectModal,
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

**Yang baru:** import `useQuery`, `usePublicClient`, dan `PIXEL_MARKET_DEPLOY_BLOCK`; fungsi `muatRiwayat`; dua baris di
bagian *Event*; `riwayat.error` di `error`; dan `history: riwayat.data ?? []` di `return`.

**Jelaskan:**
- `usePublicClient()`: client Viem dari Wagmi untuk membaca blockchain secara langsung.
- `getContractEvents` mengambil semua event kontrak di rentang blok tertentu. Setiap event punya `eventName`
  (misalnya `"Sold"`), `args` (isi event, misalnya `args.harga`), dan `blockTimestamp` (waktu blok).
- RPC hanya mengizinkan **10.000 blok** per request, jadi kita mengambilnya per 10.000 blok, mulai dari blok deploy
  (sebelum itu kontraknya belum ada). Ini cara yang sama dengan materi 7 di Celengan.
- `useQuery` (TanStack Query) menjalankan `muatRiwayat` sekali, menyimpan hasilnya di `data`, dan bisa diulang
  dengan `refetch()` (dipakai di langkah 6).
- `market-context.jsx` (sudah jadi) mengubah setiap event menjadi baris tabel History, dan mencari **creator** setiap NFT
  dari event `Minted`.

**Cek:**
- Halaman **History** menampilkan baris Minted, Listed, dan seterusnya, yang terbaru di atas.
- Buka salah satu NFT: ada **Creator** dan riwayat NFT itu.

**Demo gagal:** di `.env.local`, kosongkan `NEXT_PUBLIC_RPC_URL=`, lalu restart `npm run dev`. NFT tetap tampil, tetapi
halaman **History** kosong. Di DevTools → **Console** ada error `HTTP request failed` dengan
`URL: https://11155111.rpc.thirdweb.com/` (kadang `Failed to fetch`, kadang `Request exceeds defined limit.`).
Itu RPC bawaan Wagmi, yang hanya boleh 1.000 blok. Kembalikan nilainya, lalu restart.

---

## 6. Write to Smart Contract

### Langkah 6.1 — **Ganti isi file** `src/lib/pixel-market.js` (versi akhir: write)

`src/lib/pixel-market.js`
```js
"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useQuery } from "@tanstack/react-query";
import { useAccount, usePublicClient, useReadContract, useWriteContract } from "wagmi";
import { sepolia } from "wagmi/chains";
import { PIXEL_MARKET_ADDRESS, PIXEL_MARKET_DEPLOY_BLOCK, pixelMarketAbi } from "@/abi";

// Dipakai di setiap read & write: alamat kontrak, ABI, dan jaringannya.
const kontrak = { address: PIXEL_MARKET_ADDRESS, abi: pixelMarketAbi, chainId: sepolia.id };

// Ambil semua event kontrak dari blok deploy sampai blok terakhir.
async function muatRiwayat(publicClient) {
  const blokTerakhir = await publicClient.getBlockNumber();
  let semua = [];

  // RPC hanya mengizinkan 10.000 blok per request, jadi kita ambil per 10.000 blok.
  for (let awal = PIXEL_MARKET_DEPLOY_BLOCK; awal <= blokTerakhir; awal += 10000n) {
    let akhir = awal + 9999n;
    if (akhir > blokTerakhir) akhir = blokTerakhir;

    const logs = await publicClient.getContractEvents({ ...kontrak, fromBlock: awal, toBlock: akhir });
    semua = [...semua, ...logs];
  }

  return semua.reverse(); // terbaru di atas
}

export function usePixelMarket() {
  // Akun yang terhubung
  const { address } = useAccount();
  const { openConnectModal } = useConnectModal();

  // Read: data dari kontrak
  const nfts = useReadContract({ ...kontrak, functionName: "semuaNft" });
  const mintPrice = useReadContract({ ...kontrak, functionName: "MINT_PRICE" });
  const maxSupply = useReadContract({ ...kontrak, functionName: "MAX_SUPPLY" });

  // Event: riwayat marketplace
  const publicClient = usePublicClient({ chainId: sepolia.id });
  const riwayat = useQuery({ queryKey: ["riwayat"], queryFn: () => muatRiwayat(publicClient) });

  // Write: cek dulu, kirim transaksi, tunggu masuk blok, lalu baca ulang datanya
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
    me: address,
    openConnectModal,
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

**Yang baru:** import `useWriteContract`; fungsi `kirim` di bagian *Write*; dan `mint`, `list`, `cancel`, `buy` di
`return`. Fungsi `belumSiap` dihapus karena tidak dipakai lagi.

**Jelaskan** isi `kirim`, baris demi baris:
1. `simulateContract` ≈ `cast call` untuk fungsi write: **mencoba** transaksinya tanpa mengirim, gratis. Kalau `require`
   di kontrak menolak, error-nya muncul di sini, sebelum MetaMask terbuka.
2. `writeContractAsync` ≈ `cast send`: MetaMask terbuka, pengguna menyetujui, lalu kita mendapat **hash** transaksi.
3. `waitForTransactionReceipt` menunggu transaksinya masuk blok. `status` `"success"` artinya berhasil.
4. `refetch()` membaca ulang NFT dan riwayat, sehingga tampilan langsung berubah.

- `value` = ETH yang ikut dikirim, hanya untuk fungsi `payable`: `mint` membayar `mintPrice`, `buy` membayar harga NFT.
- Tombol **Mint** dengan pilihan *list for sale* memanggil `mint` lalu `list` (diatur oleh `market-context.jsx`).
- Kalau gagal, tampilan menampilkan pesan dari `errorMessage` di `format.js`: pesan `require` dari kontrak
  (misalnya `Wrong payment`) atau pesan dari wallet (misalnya `User rejected the request.`).

**Cek:**
1. Buka `/mint` → **Mint NFT** → setujui di MetaMask. NFT baru muncul, dan History mencatat **Minted**.
2. Buka NFT itu → **List for sale** → isi `0.001` → setujui. Harganya tampil, History mencatat **Listed**.
3. **Cancel listing** → setujui. NFT tidak dijual lagi.
4. List lagi, lalu di MetaMask pindah ke **akun kedua** → buka NFT itu → **Buy** → setujui.
   Pemiliknya berganti, akun pertama menerima ETH, dan History mencatat **Sale**.

**Demo gagal 1:** klik **Mint NFT**, lalu **Reject** di MetaMask. Muncul `User rejected the request.`

**Demo gagal 2:** ubah `mint: () => kirim("mint", [], mintPrice.data)` menjadi `mint: () => kirim("mint", [], 1n)`
(bayar 1 wei), lalu klik **Mint NFT**. Langsung muncul `Wrong payment` **tanpa** MetaMask terbuka, karena
`simulateContract` sudah menolaknya. Kembalikan kodenya.

Selesai. Kode di `belum-setup` sekarang sama dengan `main`. Untuk memastikan:
```bash
git diff main --stat -- src foundry/src foundry/test foundry/script
```
Kalau kamu memakai kontrak contoh, hasilnya kosong. Kalau kamu men-deploy sendiri, hanya `src/abi.js` yang berbeda
(alamat dan blok deploy).

---

## Masalah umum

| Gejala | Penyebab & solusi |
|---|---|
| `forge build`: `Source "@openzeppelin/…" not found` atau `forge-std/…` not found | Library belum diunduh. Jalankan `git submodule update --init --recursive` dari folder utama repo |
| Deploy/script error saat membaca `PRIVATE_KEY` | `foundry/.env` belum dibuat, perintahnya tidak dijalankan dari folder `foundry/`, atau private key belum diawali `0x` |
| Deploy gagal "out of gas" | Lupa `--skip-simulation` (langkah A4.3) |
| `cast` error `$PIXEL_MARKET` kosong | Belum `set -a; source .env; set +a`, atau `PIXEL_MARKET=` di `.env` belum diisi |
| `No projectId found…` | `NEXT_PUBLIC_PROJECT_ID` di `.env.local` kosong atau salah. Isi, lalu **restart** `npm run dev` |
| Perubahan `.env.local` tidak terbaca | Next.js membaca env hanya saat start. Restart `npm run dev`, lalu refresh browser |
| `Cannot mix BigInt and other types…` | `bigint` dicampur dengan `number` biasa. Tulis `10n`, bukan `10` (langkah 2) |
| "Couldn't read the Pixel Market contract on Sepolia." | Alamat atau ABI di `src/abi.js` salah, nama fungsi salah ketik, atau `NEXT_PUBLIC_RPC_URL` kosong. Lihat error di DevTools → Console |
| History kosong, Console: `HTTP request failed`, `URL: https://11155111.rpc.thirdweb.com/` | `NEXT_PUBLIC_RPC_URL` kosong, atau `.env.local` diubah tapi `npm run dev` belum di-restart (langkah 5) |
| History kosong padahal sudah ada transaksi | `PIXEL_MARKET_DEPLOY_BLOCK` lebih besar dari blok deploy sebenarnya, atau alamat di `src/abi.js` salah |
| NFT muncul tetapi gambarnya lama atau kosong | Gateway IPFS lambat. Tunggu, atau refresh. Data kontraknya sendiri tidak bermasalah |
| Tombol "Wrong network" | MetaMask tidak di Sepolia. Klik tombolnya untuk pindah |
| `The current chain of the wallet … does not match the target chain` | Wallet pindah jaringan saat transaksi. Kembali ke Sepolia, lalu ulangi |
| Transaksi gagal "insufficient funds" | Saldo Sepolia ETH kurang. Isi dari faucet |
| Tidak ada tombol Buy di NFT sendiri | Memang begitu: kontrak menolak `buy` oleh pemiliknya (`You already own this NFT`). Pakai akun kedua |
| Build error `Module not found: Can't resolve '@x402/…'` | `next.config.mjs` atau `src/lib/empty-module.cjs` terhapus. Ambil lagi dari branch `belum-setup`; keduanya sudah disiapkan dan tidak perlu diubah |

---

## Catatan teknis

- Semua kode di panduan ini diambil langsung dari file proyek di branch `main`. Setiap versi `pixel-market.js`
  (langkah 3.5, 4.2, 5.1, 6.1) sudah dicek dengan `npm run build` dan `npm run lint`.
- Versi saat dibuat: Next.js 16.4, RainbowKit 2.2, Wagmi 2.19, Viem 2.57, TanStack Query 5, Solidity 0.8.28, OpenZeppelin 5.
- Kontrak contoh di Sepolia: `0xEF38140Dae4b9956F484401D9f6CC28112C2CDD8`, blok deploy `12393739`.
- Pemanggilan kontrak (read, write, event, dan pesan error) sudah diuji terhadap anvil dan Sepolia.
  Alur di browser dengan MetaMask belum diuji otomatis. Coba sekali dari awal sampai akhir sebelum kelas.
