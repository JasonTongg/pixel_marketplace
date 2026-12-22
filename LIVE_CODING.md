# Panduan Live Coding — Pixel Market: Viem, Wagmi, RainbowKit & Integrasi Smart Contract

Pixel Market adalah marketplace NFT di Sepolia. Satu kontrak ERC-721 (`PixelMarket`) berperan sebagai koleksi
sekaligus pasarnya. Pengguna bisa **mint** NFT, **list** (jual), **cancel listing**, dan **buy**, dan semua
kejadiannya tampil di halaman **History**.

Repo ini punya dua branch:

| Branch | Isinya |
|---|---|
| `belum-setup` | **Titik awal live coding.** Tampilan lengkap (Next.js + Tailwind), tetapi **belum ada kode blockchain sama sekali**: belum ada Viem, Wagmi, RainbowKit, ABI, atau pemanggilan kontrak. |
| `main` | Hasil akhir. Setelah semua langkah di panduan ini selesai, kode di `belum-setup` sama persis dengan `main`. |

Kontraknya sudah di-deploy di Sepolia, jadi kita **tidak** men-deploy apa pun di kelas:
[`0x8b77b3F6ec595af3B2Bea621F02Fa1fE02783d03`](https://sepolia.etherscan.io/address/0x8b77b3F6ec595af3B2Bea621F02Fa1fE02783d03).
Kode Solidity-nya ada di [foundry/src/PixelMarket.sol](foundry/src/PixelMarket.sol).

Urutan materinya sama dengan Bagian 8 dan disusun supaya **tidak ada yang dipakai sebelum dijelaskan**:
Viem (satuan ETH) → Wagmi + RainbowKit (connect wallet) → read kontrak → membaca event → write kontrak.

## Cara membaca panduan

| Label | Artinya |
|---|---|
| **Jalankan** | ketik perintah di terminal |
| **Buat file** | file baru: buat file di path itu, lalu salin **seluruh** isinya |
| **Ganti isi file** | file yang sudah ada: hapus semua isinya, lalu salin **seluruh** isi yang baru |
| **Ubah file** | file yang sudah ada: ubah hanya baris yang ditunjukkan |
| **Cek** | hasil yang harus terlihat di browser sebelum lanjut |
| **Jelaskan** | poin yang dijelaskan ke siswa |
| **Demo gagal** | rusak kode dengan sengaja, tunjukkan errornya, lalu **kembalikan** |

Di dalam kode, tanda `// ← BARU` dan `// ← GANTI` menunjukkan bagian yang berbeda dari versi sebelumnya.
Tanda itu hanya penanda di panduan: boleh ikut disalin, boleh juga tidak.

## Daftar isi

| # | Materi | File yang disentuh |
|---|---|---|
| 0 | [Persiapan & lihat proyek awal](#0-persiapan--lihat-proyek-awal) | — |
| 1 | [Install Viem, Wagmi, TanStack Query, RainbowKit](#1-install-viem-wagmi-tanstack-query-rainbowkit) | `package.json` |
| 2 | [Viem: satuan ETH (wei & bigint)](#2-viem-satuan-eth-wei--bigint) | `src/lib/format.js` |
| 3 | [Wagmi + RainbowKit: connect wallet](#3-wagmi--rainbowkit-connect-wallet) | `.env.local`, `src/wagmi.js`, `next.config.mjs`, `src/lib/empty-module.cjs`, `src/app/providers.jsx`, `wallet-button.jsx`, `market-context.jsx`, `market-section.jsx`, `mint-view.jsx`, `nft-modal.jsx` |
| 4 | [Read from Smart Contract](#4-read-from-smart-contract) | `src/abi.js`, `collection-bar.jsx`, `src/lib/pixel-market.js` |
| 5 | [Membaca event: halaman History](#5-membaca-event-halaman-history) | `src/wagmi.js`, `src/lib/pixel-market.js` |
| 6 | [Write to Smart Contract](#6-write-to-smart-contract) | `src/lib/pixel-market.js`, `src/lib/format.js` |
| — | [Masalah umum](#masalah-umum) | — |

### Peta proyek

```
pixel-market/
├── .env.example                  contoh env (di-commit)
├── .env.local                 3  Project ID (TIDAK di-commit)
├── next.config.mjs            3  alias paket opsional RainbowKit
├── foundry/                      kontrak Solidity (sudah di-deploy, tidak diubah)
└── src/
    ├── abi.js                 4  alamat + blok deploy + ABI kontrak
    ├── wagmi.js               3, 5  config Wagmi
    ├── app/
    │   ├── providers.jsx      3  Wagmi → TanStack Query → RainbowKit → MarketProvider
    │   ├── page.jsx              halaman / (tidak diubah)
    │   ├── mint/page.jsx         halaman /mint (tidak diubah)
    │   └── history/page.jsx      halaman /history (tidak diubah)
    ├── lib/
    │   ├── format.js          2, 6  format ETH, alamat, pesan error
    │   ├── pixel-market.js    4, 5, 6  SEMUA interaksi kontrak: usePixelMarket()
    │   └── empty-module.cjs   3  modul kosong untuk alias
    └── components/
        ├── market-context.jsx 3  useAccount → `me`
        ├── wallet-button.jsx  3  tombol Connect (RainbowKit)
        ├── market-section.jsx 3  useConnectModal
        ├── mint-view.jsx      3  useConnectModal
        ├── nft-modal.jsx      3  useConnectModal
        ├── collection-bar.jsx 4  link alamat kontrak
        └── …                     komponen tampilan lain (tidak diubah)
```

Angka di tengah = nomor langkah yang mengubah file itu.

**Ide utamanya:** semua komponen tampilan mengambil data dari satu hook, `usePixelMarket()`, lewat `useMarket()`.
Hook itu mengembalikan `items`, `history`, `nextTokenId`, `maxSupply`, `mintPrice`, serta fungsi `mint`, `buy`,
`list`, dan `cancel`. Di `belum-setup`, hook ini masih **palsu**: datanya kosong dan semua fungsinya melempar error.
Langkah 4, 5, dan 6 mengisinya dengan data asli dari kontrak, **tanpa mengubah komponen tampilannya**.

> Di Windows: jalankan semua perintah di **WSL**, lalu buka `localhost:3000` di browser Windows (tempat MetaMask terpasang).

---

## 0. Persiapan & lihat proyek awal

### Langkah 0.1 — Siapkan wallet (sebelum kelas)

1. Pasang **MetaMask** dan aktifkan jaringan **Sepolia** (Settings → Advanced → Show test networks).
2. Isi Sepolia ETH dari faucet. Satu mint butuh **0.0001 ETH** + gas, jadi 0.01 ETH sudah lebih dari cukup.
3. Siapkan **akun kedua** di MetaMask (juga diisi Sepolia ETH) untuk demo **buy** di langkah 6, karena
   kita tidak bisa membeli NFT milik sendiri.
4. Buat **Project ID** gratis di <https://cloud.reown.com> (dulu WalletConnect Cloud): buat project baru, lalu salin Project ID-nya.

### Langkah 0.2 — Ambil branch `belum-setup`

**Jalankan:**
```bash
git clone https://github.com/JasonTongg/pixel_marketplace.git pixel-market
cd pixel-market
git checkout belum-setup
npm install
npm run dev
```

Kalau repo sudah pernah di-clone, cukup `git fetch` lalu `git checkout belum-setup` dan `npm install`.

**Cek** di <http://localhost:3000>:
- Tampilan marketplace muncul, tetapi **tidak ada NFT** ("0 minted", alamat kontrak "not set").
- Tombol **Connect Wallet** tidak melakukan apa-apa.
- Halaman **History** kosong.

**Jelaskan:**
- Tampilannya sudah jadi. Yang belum ada hanyalah **sambungan ke blockchain**.
- Buka `package.json`: dependensinya hanya `next`, `react`, dan `react-dom`.
- Buka `src/lib/pixel-market.js`. Inilah satu-satunya tempat yang nanti berbicara dengan kontrak.
  Sekarang isinya masih data kosong:

`src/lib/pixel-market.js`
```js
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
```

- Cari tulisan `BELUM DISETUP` di folder `src/` (Ctrl+Shift+F di VS Code). Setiap tulisan itu menandai tempat
  yang akan kita isi, beserta nomor langkahnya.

---

## 1. Install Viem, Wagmi, TanStack Query, RainbowKit

### Langkah 1.1 — Install paket

Hentikan `npm run dev` (Ctrl+C) dulu.

**Jalankan:**
```bash
npm install @rainbow-me/rainbowkit wagmi@2 viem@2.x @tanstack/react-query
```

**Jelaskan** pembagian tugas keempat paket ini. Kita memakai **keduanya, Wagmi dan Viem**, dengan tugas yang
tidak tumpang tindih:

| Paket | Tugasnya di proyek ini | Dipakai di langkah |
|---|---|---|
| **viem** | Utilitas: konversi ETH ↔ wei (`formatEther`, `parseEther`), `zeroAddress`, dan kelas error untuk membaca penyebab transaksi gagal | 2, 6 |
| **wagmi** | **Semua yang menyentuh chain**, lewat hooks React: akun (`useAccount`), read (`useReadContract`), event (`usePublicClient`), write (`useWriteContract`) | 3–6 |
| **@tanstack/react-query** | Cache data. Wagmi memakainya di balik layar; kita juga memakainya langsung untuk metadata IPFS dan history | 3–5 |
| **@rainbow-me/rainbowkit** | Modal & tombol Connect Wallet yang sudah jadi | 3 |

- `wagmi@2`: RainbowKit 2 hanya bekerja dengan Wagmi 2, jadi versinya kita kunci.

**Cek:** `package.json` sekarang punya keempat paket itu di `dependencies`.

---

## 2. Viem: satuan ETH (wei & bigint)

Kontrak menyimpan harga dalam **wei** (1 ETH = 10¹⁸ wei) sebagai `uint256`. Di JavaScript, angka sebesar itu
dibaca sebagai **bigint** (angka dengan akhiran `n`, misalnya `100000000000000n`).

Sebelum menyentuh kontrak, kita siapkan dulu dua konversi yang dipakai di seluruh aplikasi:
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

### Langkah 2.2 — **Ganti isi file** `src/lib/format.js`

`src/lib/format.js`
```js
import { formatEther, parseEther, zeroAddress } from "viem";

export function shortAddress(a) {
  return a.slice(0, 6) + "…" + a.slice(-4);
}

export function sameAddress(a, b) {
  return !!a && !!b && a.toLowerCase() === b.toLowerCase();
}

export function displayAddress(a, me) {
  if (!a || a === zeroAddress) return "—";
  if (sameAddress(a, me)) return "You";
  return shortAddress(a);
}

export function formatPrice(wei) {
  return Number(formatEther(wei)).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
}

export function parsePrice(input) {
  try {
    const wei = parseEther(input.trim());
    return wei > 0n ? wei : null;
  } catch {
    return null;
  }
}

export function timeAgo(ts, now) {
  if (!ts || !now) return "—";
  const s = Math.max(0, now - ts);
  if (s < 60) return "Just now";
  const m = Math.floor(s / 60);
  if (m < 60) return m === 1 ? "1 minute ago" : `${m} minutes ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return h === 1 ? "1 hour ago" : `${h} hours ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Yesterday";
  if (d < 7) return `${d} days ago`;
  const w = Math.floor(d / 7);
  if (d < 30) return w === 1 ? "1 week ago" : `${w} weeks ago`;
  return new Date(ts * 1000).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// BELUM DISETUP: langkah 6 menambahkan pesan khusus untuk error dari wallet & kontrak.
export function errorMessage(err) {
  if (err instanceof Error) return err.message;
  return "Something went wrong. Please try again.";
}
```

**Jelaskan:**
- `formatPrice(wei)`: bigint wei → `formatEther` → teks seperti `"0.0001"` → dirapikan jadi 2–4 angka desimal.
- `parsePrice(input)`: teks dari input form → `parseEther` → bigint wei. Input yang tidak valid (atau 0) menghasilkan `null`,
  sehingga form bisa menolak sebelum transaksi dikirim.
- `zeroAddress` = `0x000…000`, alamat "kosong". `displayAddress` menampilkannya sebagai `—`.
- `errorMessage` masih versi sederhana. Langkah 6 menambahkan pesan khusus untuk error dari wallet dan kontrak.

**Cek:** belum ada yang berubah di tampilan, karena belum ada harga yang dibaca dari kontrak. Pastikan halaman tetap terbuka tanpa error.

---

## 3. Wagmi + RainbowKit: connect wallet

Urutannya: config Wagmi → providers → tombol Connect → membaca akun yang terhubung.

### Langkah 3.1 — Simpan Project ID di `.env.local`

**Jalankan:**
```bash
cp .env.example .env.local
```

**Ubah file** `.env.local`: isi `NEXT_PUBLIC_PROJECT_ID=` dengan Project ID dari langkah 0.1. Biarkan baris `NEXT_PUBLIC_RPC_URL`
apa adanya; kita memakainya di langkah 5.

```bash
NEXT_PUBLIC_PROJECT_ID=isi_project_id_kamu
NEXT_PUBLIC_RPC_URL=https://rpc.sepolia.ethpandaops.io
```

**Jelaskan:**
- Awalan `NEXT_PUBLIC_` membuat nilainya bisa dibaca di browser. Project ID memang bukan rahasia.
- `.env.local` **tidak** di-commit (sudah ada di `.gitignore`), jadi setiap orang mengisi miliknya sendiri.
- File `.env` dibaca saat `npm run dev` **dimulai**. Kalau isinya diubah, restart server.

### Langkah 3.2 — **Buat file** `src/wagmi.js`

`src/wagmi.js`
```js
import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { sepolia } from "wagmi/chains";

export const config = getDefaultConfig({
  appName: "Pixel Market",
  projectId: process.env.NEXT_PUBLIC_PROJECT_ID || "YOUR_PROJECT_ID",
  chains: [sepolia],
  ssr: true,
});
```

**Jelaskan:**
- `getDefaultConfig` dari RainbowKit membuat **config Wagmi** sekaligus mendaftarkan wallet yang muncul di modal
  (MetaMask, WalletConnect, Coinbase, dll.).
- `chains: [sepolia]`: aplikasi hanya mengenal Sepolia. Kalau wallet ada di jaringan lain, RainbowKit menandainya "Wrong network".
- `ssr: true`: wajib di Next.js, karena halaman juga dirender di server, di mana wallet belum ada.

### Langkah 3.3 — **Ganti isi file** `next.config.mjs` dan **buat file** `src/lib/empty-module.cjs`

`next.config.mjs`
```js
const X402_OPTIONAL = [
  "@x402/core/client",
  "@x402/core/schemas",
  "@x402/core/server",
  "@x402/evm",
  "@x402/evm/auth-capture/client",
  "@x402/evm/batch-settlement/client",
  "@x402/evm/exact/client",
  "@x402/evm/exact/server",
  "@x402/evm/exact/v1/client",
  "@x402/evm/upto/client",
  "@x402/evm/upto/server",
  "@x402/express",
  "@x402/extensions/bazaar",
  "@x402/extensions/builder-code",
  "@x402/fetch",
  "@x402/svm/exact/client",
  "@x402/svm/exact/server",
  "@x402/svm/exact/v1/client",
  "@x402/svm/upto/client",
  "@x402/svm/upto/server",
];

const nextConfig = {
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
    resolveAlias: Object.fromEntries(
      X402_OPTIONAL.map((m) => [m, "./src/lib/empty-module.cjs"]),
    ),
  },
};

export default nextConfig;
```

`src/lib/empty-module.cjs`
```js
module.exports = {};
```

**Jelaskan:** salah satu wallet bawaan RainbowKit (Base Account) membawa paket `@coinbase/cdp-sdk`, yang mencoba
meng-import paket opsional `@x402/*`. Paket itu tidak terpasang dan tidak kita butuhkan. `resolveAlias` mengarahkan
semua import itu ke modul kosong, supaya build tidak gagal. Ini murni urusan build; tidak ada hubungannya dengan logika aplikasi.

Tidak semua versi bermasalah. Dengan `@coinbase/cdp-sdk` 1.61 (versi yang terkunci di `package-lock.json` branch `main`),
`npm run build` tanpa alias ini gagal dengan `Module not found: Can't resolve '@x402/core/client'`. Versi 1.65 sudah aman.
Alias tetap kita pasang supaya build jalan di versi mana pun yang terpasang.

### Langkah 3.4 — **Ganti isi file** `src/app/providers.jsx`

`src/app/providers.jsx`
```jsx
"use client";

import "@rainbow-me/rainbowkit/styles.css";
import { lightTheme, RainbowKitProvider } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { WagmiProvider } from "wagmi";
import { MarketProvider } from "@/components/market-context";
import { config } from "@/wagmi";

const theme = lightTheme({
  accentColor: "#2541E6",
  accentColorForeground: "#FFFFFF",
  borderRadius: "medium",
  fontStack: "system",
});

export function Providers({ children }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider theme={theme} modalSize="compact">
          <MarketProvider>{children}</MarketProvider>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
```

**Jelaskan:**
- Urutan pembungkus **wajib** seperti ini: `WagmiProvider` → `QueryClientProvider` → `RainbowKitProvider`.
  RainbowKit memakai Wagmi, dan Wagmi memakai TanStack Query.
- `MarketProvider` ada **paling dalam**, karena di dalamnya nanti ada hooks Wagmi (`useAccount`, `useReadContract`, …),
  dan hooks Wagmi hanya bisa dipakai di dalam `WagmiProvider`.
- `useState(() => new QueryClient())`: `QueryClient` dibuat **sekali** saja, tidak dibuat ulang setiap render.
- `"use client"` di baris pertama: provider memakai state & context React, jadi harus berjalan di browser.
- `import "@rainbow-me/rainbowkit/styles.css"`: tampilan modal RainbowKit. `lightTheme` menyamakan warnanya dengan aplikasi.
- `layout.jsx` sudah membungkus seluruh halaman dengan `<Providers>`, jadi tidak perlu diubah.

### Langkah 3.5 — **Ganti isi file** `src/components/wallet-button.jsx`

`src/components/wallet-button.jsx`
```jsx
"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";

export function WalletButton({ compact = false }) {
  const shape = compact ? "h-10 rounded-full text-sm" : "h-11 rounded-xl text-[15px]";

  return (
    <ConnectButton.Custom>
      {({ account, chain, mounted, openAccountModal, openChainModal, openConnectModal }) => {
        const ready = mounted;
        const connected = ready && account && chain;

        return (
          <div aria-hidden={!ready} className={ready ? "" : "pointer-events-none opacity-0 select-none"}>
            {!connected ? (
              <button
                type="button"
                onClick={openConnectModal}
                className={`${shape} cursor-pointer bg-ink font-semibold text-white ${compact ? "px-3.5" : "px-5"}`}
              >
                {compact ? "Connect" : "Connect Wallet"}
              </button>
            ) : chain.unsupported ? (
              <button
                type="button"
                onClick={openChainModal}
                className={`${shape} cursor-pointer bg-err font-semibold text-white ${compact ? "px-3.5" : "px-5"}`}
              >
                Wrong network
              </button>
            ) : compact ? (
              <button
                type="button"
                onClick={openAccountModal}
                aria-label={`Wallet ${account.displayName}, open account menu`}
                className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-3 text-[13px] text-ink"
              >
                <span className="size-2 rounded-full bg-live" />
                <span className="font-semibold">{account.displayBalance ?? account.displayName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openAccountModal}
                aria-label={`Wallet ${account.displayName}, open account menu`}
                className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-paper px-4 text-sm text-ink"
              >
                <span className="size-2 rounded-full bg-live" />
                <span className="font-semibold">{account.displayName}</span>
                {account.displayBalance && <span className="text-muted">{account.displayBalance}</span>}
              </button>
            )}
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}
```

**Jelaskan:**
- Cara paling cepat adalah `<ConnectButton />` dari RainbowKit. Di sini kita pakai `ConnectButton.Custom` supaya bentuk
  tombolnya mengikuti desain aplikasi, sementara **logikanya tetap dari RainbowKit**.
- Fungsi di dalamnya menerima state (`account`, `chain`, `mounted`) dan aksi (`openConnectModal`, `openAccountModal`, `openChainModal`).
- Tiga keadaan: belum connect → tombol **Connect**; connect di jaringan yang salah (`chain.unsupported`) → tombol merah
  **Wrong network**; sudah connect → alamat + saldo.
- `mounted`: tombol disembunyikan sampai halaman selesai dimuat di browser, supaya tampilan server dan browser tidak berbeda.

### Langkah 3.6 — Baca akun yang terhubung: **ubah file** `src/components/market-context.jsx`

Tambahkan import tepat di bawah baris `import { createContext, useContext, useState } from "react";`:
```jsx
import { useAccount } from "wagmi"; // ← BARU
```

Ganti baris `BELUM DISETUP` ini:
```jsx
const address = undefined; // BELUM DISETUP: langkah 3 mengganti baris ini dengan useAccount()
```
menjadi:
```jsx
const { address } = useAccount(); // ← GANTI
```

**Jelaskan:**
- `useAccount()` adalah hook Wagmi pertama kita. Isinya antara lain `address` (alamat wallet, atau `undefined` kalau
  belum connect), `isConnected`, dan `chainId` (jaringan yang sedang dipakai wallet; dipakai di langkah 6).
- `address` diteruskan ke semua komponen sebagai `me`. Dari `me`, tampilan tahu NFT mana milik kita ("You", filter "Mine",
  tombol List/Cancel).

### Langkah 3.7 — Buka modal Connect dari tombol lain: `useConnectModal`

Di tiga file berikut, lakukan perubahan yang **sama**:
`src/components/market-section.jsx`, `src/components/mint-view.jsx`, `src/components/nft-modal.jsx`.

Tambahkan import sebagai **import pertama**, tepat di bawah baris `"use client";`:
```jsx
import { useConnectModal } from "@rainbow-me/rainbowkit"; // ← BARU
```

Ganti baris `BELUM DISETUP` ini:
```jsx
const openConnectModal = undefined; // BELUM DISETUP: langkah 3 mengganti baris ini dengan useConnectModal()
```
menjadi:
```jsx
const { openConnectModal } = useConnectModal(); // ← GANTI
```

**Jelaskan:** kalau pengguna menekan **Mint**, **Buy**, atau **List** sebelum connect, kita langsung membuka modal Connect
yang sama dengan tombol di header. `useConnectModal()` memberi fungsi `openConnectModal` untuk itu.

### Cek langkah 3

**Jalankan:** `npm run dev`

- Klik **Connect Wallet** → modal RainbowKit muncul → pilih MetaMask → setujui.
- Tombol berubah menjadi alamat + saldo Sepolia. Klik tombol itu untuk membuka menu akun (Copy address, Disconnect).
- Pindahkan MetaMask ke jaringan lain (misalnya Ethereum Mainnet) → tombol berubah menjadi merah **Wrong network**.
  Klik tombol itu untuk kembali ke Sepolia.
- Disconnect, buka halaman **Mint**, klik tombol Mint → modal Connect terbuka.
- NFT masih belum ada, karena kita belum membaca kontrak. Itu langkah berikutnya.

**Demo gagal:** pindahkan `<MarketProvider>` ke **luar** `<WagmiProvider>` di `providers.jsx` → error
`WagmiProviderNotFoundError: `useConfig` must be used within `WagmiProvider`.` Kembalikan.

---

## 4. Read from Smart Contract

Untuk berbicara dengan kontrak, Wagmi butuh dua hal: **alamat** kontrak dan **ABI**-nya (daftar fungsi, event, dan error
beserta tipe datanya).

Fungsi yang kita **baca** (`view`, gratis, tanpa wallet):

| Fungsi | Hasil |
|---|---|
| `totalSupply()` | jumlah NFT yang sudah di-mint. Token diberi nomor `0` … `totalSupply - 1` |
| `maxSupply()` | jumlah maksimum NFT (100) |
| `MINT_PRICE()` | harga mint dalam wei (0.0001 ETH) |
| `ownerOf(id)` | pemilik token `id` |
| `harga(id)` | harga jual token `id` dalam wei; `0` = tidak dijual |
| `tokenURI(id)` | link metadata: `ipfs://<cid>/<id>.json` |

### Langkah 4.1 — **Buat file** `src/abi.js`

**Jelaskan** asal isinya:
- `PIXEL_MARKET_ADDRESS`: alamat hasil deploy (lihat juga `foundry/broadcast/`).
- `PIXEL_MARKET_DEPLOY_BLOCK`: nomor blok saat kontrak di-deploy. Dipakai di langkah 5, supaya pencarian event dimulai
  dari blok itu, bukan dari blok 0.
- `pixelMarketAbi`: field `"abi"` dari `foundry/out/PixelMarket.sol/PixelMarket.json` (hasil `forge build` di folder
  `foundry/`). Bisa juga disalin dari tab **Contract** di Etherscan kalau kontraknya terverifikasi.
- Tidak perlu dihafal. Salin saja isi file di bawah ini.

<details>
<summary><b>Klik untuk membuka isi lengkap <code>src/abi.js</code></b> (307 baris)</summary>

`src/abi.js`
```js
export const PIXEL_MARKET_ADDRESS = "0x8b77b3F6ec595af3B2Bea621F02Fa1fE02783d03";
export const PIXEL_MARKET_DEPLOY_BLOCK = 12103707n;

export const pixelMarketAbi = [
  {
    type: "constructor",
    inputs: [
      { name: "baseUri_", type: "string", internalType: "string" },
      { name: "maxSupply_", type: "uint256", internalType: "uint256" },
    ],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "MINT_PRICE",
    inputs: [],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "approve",
    inputs: [
      { name: "to", type: "address", internalType: "address" },
      { name: "tokenId", type: "uint256", internalType: "uint256" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "balanceOf",
    inputs: [{ name: "owner", type: "address", internalType: "address" }],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "buy",
    inputs: [{ name: "id", type: "uint256", internalType: "uint256" }],
    outputs: [],
    stateMutability: "payable",
  },
  {
    type: "function",
    name: "cancelListing",
    inputs: [{ name: "id", type: "uint256", internalType: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "getApproved",
    inputs: [{ name: "tokenId", type: "uint256", internalType: "uint256" }],
    outputs: [{ name: "", type: "address", internalType: "address" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "harga",
    inputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "isApprovedForAll",
    inputs: [
      { name: "owner", type: "address", internalType: "address" },
      { name: "operator", type: "address", internalType: "address" },
    ],
    outputs: [{ name: "", type: "bool", internalType: "bool" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "list",
    inputs: [
      { name: "id", type: "uint256", internalType: "uint256" },
      { name: "h", type: "uint256", internalType: "uint256" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "maxSupply",
    inputs: [],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "mint",
    inputs: [],
    outputs: [{ name: "id", type: "uint256", internalType: "uint256" }],
    stateMutability: "payable",
  },
  {
    type: "function",
    name: "name",
    inputs: [],
    outputs: [{ name: "", type: "string", internalType: "string" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "ownerOf",
    inputs: [{ name: "tokenId", type: "uint256", internalType: "uint256" }],
    outputs: [{ name: "", type: "address", internalType: "address" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "safeTransferFrom",
    inputs: [
      { name: "from", type: "address", internalType: "address" },
      { name: "to", type: "address", internalType: "address" },
      { name: "tokenId", type: "uint256", internalType: "uint256" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "safeTransferFrom",
    inputs: [
      { name: "from", type: "address", internalType: "address" },
      { name: "to", type: "address", internalType: "address" },
      { name: "tokenId", type: "uint256", internalType: "uint256" },
      { name: "data", type: "bytes", internalType: "bytes" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "setApprovalForAll",
    inputs: [
      { name: "operator", type: "address", internalType: "address" },
      { name: "approved", type: "bool", internalType: "bool" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "supportsInterface",
    inputs: [{ name: "interfaceId", type: "bytes4", internalType: "bytes4" }],
    outputs: [{ name: "", type: "bool", internalType: "bool" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "symbol",
    inputs: [],
    outputs: [{ name: "", type: "string", internalType: "string" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "tokenURI",
    inputs: [{ name: "id", type: "uint256", internalType: "uint256" }],
    outputs: [{ name: "", type: "string", internalType: "string" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "totalSupply",
    inputs: [],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "transferFrom",
    inputs: [
      { name: "from", type: "address", internalType: "address" },
      { name: "to", type: "address", internalType: "address" },
      { name: "tokenId", type: "uint256", internalType: "uint256" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "treasury",
    inputs: [],
    outputs: [{ name: "", type: "address", internalType: "address" }],
    stateMutability: "view",
  },
  {
    type: "event",
    name: "Approval",
    inputs: [
      { name: "owner", type: "address", indexed: true, internalType: "address" },
      { name: "approved", type: "address", indexed: true, internalType: "address" },
      { name: "tokenId", type: "uint256", indexed: true, internalType: "uint256" },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "ApprovalForAll",
    inputs: [
      { name: "owner", type: "address", indexed: true, internalType: "address" },
      { name: "operator", type: "address", indexed: true, internalType: "address" },
      { name: "approved", type: "bool", indexed: false, internalType: "bool" },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "Cancelled",
    inputs: [{ name: "id", type: "uint256", indexed: true, internalType: "uint256" }],
    anonymous: false,
  },
  {
    type: "event",
    name: "Listed",
    inputs: [
      { name: "id", type: "uint256", indexed: true, internalType: "uint256" },
      { name: "harga", type: "uint256", indexed: false, internalType: "uint256" },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "Minted",
    inputs: [
      { name: "ke", type: "address", indexed: true, internalType: "address" },
      { name: "id", type: "uint256", indexed: true, internalType: "uint256" },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "Sold",
    inputs: [
      { name: "id", type: "uint256", indexed: true, internalType: "uint256" },
      { name: "dari", type: "address", indexed: false, internalType: "address" },
      { name: "ke", type: "address", indexed: false, internalType: "address" },
      { name: "harga", type: "uint256", indexed: false, internalType: "uint256" },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "Transfer",
    inputs: [
      { name: "from", type: "address", indexed: true, internalType: "address" },
      { name: "to", type: "address", indexed: true, internalType: "address" },
      { name: "tokenId", type: "uint256", indexed: true, internalType: "uint256" },
    ],
    anonymous: false,
  },
  { type: "error", name: "CannotBuyOwnToken", inputs: [] },
  {
    type: "error",
    name: "ERC721IncorrectOwner",
    inputs: [
      { name: "sender", type: "address", internalType: "address" },
      { name: "tokenId", type: "uint256", internalType: "uint256" },
      { name: "owner", type: "address", internalType: "address" },
    ],
  },
  {
    type: "error",
    name: "ERC721InsufficientApproval",
    inputs: [
      { name: "operator", type: "address", internalType: "address" },
      { name: "tokenId", type: "uint256", internalType: "uint256" },
    ],
  },
  {
    type: "error",
    name: "ERC721InvalidApprover",
    inputs: [{ name: "approver", type: "address", internalType: "address" }],
  },
  {
    type: "error",
    name: "ERC721InvalidOperator",
    inputs: [{ name: "operator", type: "address", internalType: "address" }],
  },
  { type: "error", name: "ERC721InvalidOwner", inputs: [{ name: "owner", type: "address", internalType: "address" }] },
  {
    type: "error",
    name: "ERC721InvalidReceiver",
    inputs: [{ name: "receiver", type: "address", internalType: "address" }],
  },
  {
    type: "error",
    name: "ERC721InvalidSender",
    inputs: [{ name: "sender", type: "address", internalType: "address" }],
  },
  {
    type: "error",
    name: "ERC721NonexistentToken",
    inputs: [{ name: "tokenId", type: "uint256", internalType: "uint256" }],
  },
  { type: "error", name: "NotListed", inputs: [] },
  { type: "error", name: "NotTokenOwner", inputs: [] },
  { type: "error", name: "PaymentFailed", inputs: [] },
  { type: "error", name: "SoldOut", inputs: [] },
  { type: "error", name: "WrongPayment", inputs: [] },
  { type: "error", name: "ZeroPrice", inputs: [] },
];
```

</details>

### Langkah 4.2 — **Ganti isi file** `src/components/collection-bar.jsx`

`src/components/collection-bar.jsx`
```jsx
"use client";

import { sepolia } from "wagmi/chains";
import { PIXEL_MARKET_ADDRESS } from "@/abi";
import { shortAddress } from "@/lib/format";
import { DocIcon } from "./icons";
import { useMarket } from "./market-context";

export function ContractAddress() {
  return (
    <a
      href={`${sepolia.blockExplorers.default.url}/address/${PIXEL_MARKET_ADDRESS}`}
      target="_blank"
      rel="noreferrer"
      title={PIXEL_MARKET_ADDRESS}
      className="font-mono text-ink underline decoration-line-strong underline-offset-2 hover:text-accent"
    >
      {shortAddress(PIXEL_MARKET_ADDRESS)}
    </a>
  );
}

export function CollectionBar() {
  const { items, maxSupply } = useMarket();
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 self-start rounded-xl border border-line bg-white px-4 py-3 text-sm">
      <span className="flex items-center gap-2 font-semibold">
        <DocIcon />
        Pixel Market Collection
      </span>
      <span className="text-muted">
        Contract <ContractAddress />
      </span>
      <span className="text-muted">
        Network <span className="font-semibold text-ink">{sepolia.name}</span>
      </span>
      <span className="text-muted">
        Standard <span className="font-semibold text-ink">ERC-721</span>
      </span>
      <span className="text-muted">
        Minted{" "}
        <span className="font-semibold text-ink">
          {items.length}
          {maxSupply !== null && ` / ${maxSupply}`}
        </span>
      </span>
    </div>
  );
}

export function CollectionCard() {
  const { items, maxSupply } = useMarket();
  return (
    <div className="flex flex-col gap-1 rounded-[14px] border border-line bg-white px-3.5 py-3 text-[13px] md:hidden">
      <span className="text-sm font-semibold">Pixel Market Collection</span>
      <span className="text-muted">
        ERC-721 · {items.length}
        {maxSupply !== null && ` / ${maxSupply}`} minted · <ContractAddress />
      </span>
    </div>
  );
}
```

**Jelaskan:** `sepolia` dari `wagmi/chains` bukan sekadar nama. Isinya data lengkap jaringan Sepolia, termasuk link
block explorer (`sepolia.blockExplorers.default.url`), jadi kita tidak menulis URL Etherscan secara manual.

### Langkah 4.3 — **Ganti isi file** `src/lib/pixel-market.js` (versi read)

`src/lib/pixel-market.js`
```js
"use client";

import { useQueries } from "@tanstack/react-query";
import { useReadContract, useReadContracts } from "wagmi";
import { sepolia } from "wagmi/chains";
import { PIXEL_MARKET_ADDRESS, pixelMarketAbi } from "@/abi";

const contract = { address: PIXEL_MARKET_ADDRESS, abi: pixelMarketAbi, chainId: sepolia.id };
const IPFS_GATEWAY = "https://gateway.pinata.cloud/ipfs/";

function ipfsToHttp(uri) {
  return uri.startsWith("ipfs://") ? IPFS_GATEWAY + uri.slice("ipfs://".length) : uri;
}

async function loadMetadata(uri) {
  const response = await fetch(ipfsToHttp(uri));
  if (!response.ok) throw new Error(`Metadata request failed with ${response.status}`);
  return response.json();
}

// BELUM DISETUP: transaksi (mint, buy, list, cancel) diisi di langkah 6.
async function notReady() {
  throw new Error("Not connected to the smart contract yet. Follow LIVE_CODING.md.");
}

export function usePixelMarket() {
  const totalSupply = useReadContract({ ...contract, functionName: "totalSupply" });
  const maxSupply = useReadContract({ ...contract, functionName: "maxSupply" });
  const mintPrice = useReadContract({ ...contract, functionName: "MINT_PRICE" });

  const ids = [];
  for (let id = (totalSupply.data ?? 0n) - 1n; id >= 0n; id--) {
    ids.push(id);
  }

  const owners = useReadContracts({
    contracts: ids.map((id) => ({ ...contract, functionName: "ownerOf", args: [id] })),
  });
  const prices = useReadContracts({ contracts: ids.map((id) => ({ ...contract, functionName: "harga", args: [id] })) });
  const uris = useReadContracts({
    contracts: ids.map((id) => ({ ...contract, functionName: "tokenURI", args: [id] })),
  });

  const metadata = useQueries({
    queries: ids.map((id, i) => {
      const uri = uris.data?.[i]?.result;
      return {
        queryKey: ["metadata", uri],
        queryFn: () => loadMetadata(uri),
        enabled: !!uri,
        staleTime: Infinity,
        retry: 4,
      };
    }),
  });

  const items = [];
  ids.forEach((id, i) => {
    const owner = owners.data?.[i]?.result;
    if (!owner) return;

    const harga = prices.data?.[i]?.result ?? 0n;
    const info = metadata[i].data ?? {};

    items.push({
      id,
      owner,
      price: harga > 0n ? harga : null,
      name: info.name ?? `Pixel #${id}`,
      description: info.description ?? "",
      category: info.attributes?.find((attribute) => attribute.trait_type === "Category")?.value ?? "",
      image: info.image ? ipfsToHttp(info.image) : undefined,
      loading: metadata[i].isPending,
    });
  });

  return {
    loading: totalSupply.isLoading,
    error: totalSupply.error ? "Couldn't read the Pixel Market contract on Sepolia." : undefined,
    items,
    history: [],
    nextTokenId: totalSupply.data ?? 0n,
    maxSupply: maxSupply.data ?? null,
    mintPrice: mintPrice.data ?? null,
    mint: notReady,
    buy: notReady,
    list: notReady,
    cancel: notReady,
  };
}
```

**Jelaskan** dari atas ke bawah:
1. `contract = { address, abi, chainId: sepolia.id }`: tiga hal yang selalu sama di setiap pemanggilan, jadi disatukan
   lalu disebar dengan `...contract`. Karena ada `chainId`, pembacaan **tetap jalan walaupun wallet belum connect**
   (Wagmi membaca lewat RPC publik Sepolia, bukan lewat wallet).
2. `useReadContract({ ...contract, functionName: "totalSupply" })`: membaca **satu** fungsi. Hasilnya ada di
   `.data` (bigint), beserta `.isLoading`, `.error`, dan `.refetch()`.
3. Loop `for (let id = total - 1n; id >= 0n; id--)`: id token juga bigint, jadi kita pakai `1n` dan `0n`. Urutannya
   terbalik supaya NFT terbaru tampil paling depan.
4. `useReadContracts({ contracts: [...] })`: membaca **banyak** fungsi sekaligus. Wagmi menggabungkannya menjadi
   **satu** request (multicall). Tiap hasil berbentuk `{ status, result }`, makanya ditulis `owners.data?.[i]?.result`.
5. `tokenURI` mengembalikan `ipfs://…`. Browser tidak mengerti alamat `ipfs://`, jadi `ipfsToHttp` mengubahnya menjadi
   link gateway HTTP.
6. `useQueries` (TanStack Query): mengambil file metadata JSON (nama, gambar, kategori) untuk setiap token. Ini **bukan**
   data blockchain, jadi tidak lewat Wagmi; tetapi kita tetap memakai cache yang sama. `enabled: !!uri` berarti fetch
   baru jalan setelah `tokenURI`-nya terbaca.
7. `harga > 0n ? harga : null`: sesuai aturan kontrak, harga `0` artinya tidak dijual.
8. `mint`, `buy`, `list`, `cancel` masih `notReady`. Itu materi langkah 6.

**Cek:**
- NFT muncul di halaman utama, beserta nama, gambar, pemilik, dan harga (kalau sedang dijual).
  Gambar dari IPFS bisa butuh beberapa detik.
- Bar koleksi menampilkan `… / 100 minted` dan alamat kontrak yang bisa diklik ke Etherscan.
- Halaman **Mint** menampilkan harga `0.0001 ETH`: `formatPrice` dari langkah 2 sekarang terpakai.
- Klik **Mine** saat wallet connect: tampil NFT milikmu (berkat `me` dari langkah 3).
- History masih kosong dan "Creator" di detail NFT masih `—`. Itu langkah 5.

**Demo gagal:** ubah satu huruf di `PIXEL_MARKET_ADDRESS` (misalnya huruf terakhir) → muncul pesan
"Couldn't read the Pixel Market contract on Sepolia." karena di alamat itu tidak ada kontrak. Kembalikan.

---

## 5. Membaca event: halaman History

Kontrak tidak menyimpan riwayat transaksi di storage. Setiap aksi **meng-emit event**, dan event itu tersimpan di log
transaksi:

| Event | Kapan |
|---|---|
| `Minted(ke, id)` | token `id` di-mint oleh `ke` |
| `Listed(id, harga)` | token dijual dengan harga `harga` |
| `Cancelled(id)` | listing dibatalkan |
| `Sold(id, dari, ke, harga)` | token dibeli |

Halaman History dan "Creator" (pembuat NFT = yang me-mint) dibangun dari event ini.

### Langkah 5.1 — **Ganti isi file** `src/wagmi.js` (tambah `transports`)

`src/wagmi.js`
```js
import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { http } from "wagmi";
import { sepolia } from "wagmi/chains";

export const config = getDefaultConfig({
  appName: "Pixel Market",
  projectId: process.env.NEXT_PUBLIC_PROJECT_ID || "YOUR_PROJECT_ID",
  chains: [sepolia],
  transports: {
    [sepolia.id]: http(process.env.NEXT_PUBLIC_RPC_URL),
  },
  ssr: true,
});
```

**Jelaskan:**
- `transports` menentukan **RPC** yang dipakai Wagmi untuk setiap chain. Tanpa `transports`, Wagmi memakai RPC bawaan Sepolia.
- Membaca event memakai `eth_getLogs`, dan setiap RPC publik punya batasnya sendiri:

  | RPC | Batas `eth_getLogs` |
  |---|---|
  | bawaan Sepolia di Wagmi/Viem (thirdweb) | 1.000 blok per request |
  | `ethereum-sepolia-rpc.publicnode.com` | hanya menyimpan log beberapa hari terakhir |
  | `rpc.sepolia.ethpandaops.io` (yang kita pakai) | 10.000 blok per request, log lama tetap ada |

  Kontrak kita di-deploy ratusan ribu blok yang lalu (dan bertambah ±7.200 blok setiap hari), jadi kita butuh RPC yang
  masih menyimpan log lama dan mengizinkan rentang blok yang besar.
- Nilainya dibaca dari `NEXT_PUBLIC_RPC_URL` di `.env.local` (langkah 3.1). Restart `npm run dev` kalau baru mengubahnya.

### Langkah 5.2 — **Ganti isi file** `src/lib/pixel-market.js` (tambah history)

`src/lib/pixel-market.js`
```js
"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
import { usePublicClient, useReadContract, useReadContracts } from "wagmi";
import { sepolia } from "wagmi/chains";
import { PIXEL_MARKET_ADDRESS, PIXEL_MARKET_DEPLOY_BLOCK, pixelMarketAbi } from "@/abi";

const contract = { address: PIXEL_MARKET_ADDRESS, abi: pixelMarketAbi, chainId: sepolia.id };
const IPFS_GATEWAY = "https://gateway.pinata.cloud/ipfs/";
const BLOCKS_PER_REQUEST = 10_000n;
const HISTORY_EVENTS = ["Minted", "Listed", "Cancelled", "Sold"];

function ipfsToHttp(uri) {
  return uri.startsWith("ipfs://") ? IPFS_GATEWAY + uri.slice("ipfs://".length) : uri;
}

async function loadMetadata(uri) {
  const response = await fetch(ipfsToHttp(uri));
  if (!response.ok) throw new Error(`Metadata request failed with ${response.status}`);
  return response.json();
}

async function loadHistory(publicClient) {
  const latestBlock = await publicClient.getBlockNumber();
  const requests = [];

  for (let fromBlock = PIXEL_MARKET_DEPLOY_BLOCK; fromBlock <= latestBlock; fromBlock += BLOCKS_PER_REQUEST) {
    let toBlock = fromBlock + BLOCKS_PER_REQUEST - 1n;
    if (toBlock > latestBlock) toBlock = latestBlock;

    requests.push(publicClient.getContractEvents({ ...contract, fromBlock, toBlock }));
  }

  const pages = await Promise.all(requests);
  return pages
    .flat()
    .filter((log) => HISTORY_EVENTS.includes(log.eventName))
    .map(toHistoryRow)
    .reverse();
}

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

// BELUM DISETUP: transaksi (mint, buy, list, cancel) diisi di langkah 6.
async function notReady() {
  throw new Error("Not connected to the smart contract yet. Follow LIVE_CODING.md.");
}

export function usePixelMarket() {
  const publicClient = usePublicClient({ chainId: sepolia.id });

  const totalSupply = useReadContract({ ...contract, functionName: "totalSupply" });
  const maxSupply = useReadContract({ ...contract, functionName: "maxSupply" });
  const mintPrice = useReadContract({ ...contract, functionName: "MINT_PRICE" });

  const ids = [];
  for (let id = (totalSupply.data ?? 0n) - 1n; id >= 0n; id--) {
    ids.push(id);
  }

  const owners = useReadContracts({
    contracts: ids.map((id) => ({ ...contract, functionName: "ownerOf", args: [id] })),
  });
  const prices = useReadContracts({ contracts: ids.map((id) => ({ ...contract, functionName: "harga", args: [id] })) });
  const uris = useReadContracts({
    contracts: ids.map((id) => ({ ...contract, functionName: "tokenURI", args: [id] })),
  });

  const metadata = useQueries({
    queries: ids.map((id, i) => {
      const uri = uris.data?.[i]?.result;
      return {
        queryKey: ["metadata", uri],
        queryFn: () => loadMetadata(uri),
        enabled: !!uri,
        staleTime: Infinity,
        retry: 4,
      };
    }),
  });

  const history = useQuery({
    queryKey: ["history"],
    queryFn: () => loadHistory(publicClient),
    enabled: !!publicClient,
  });
  const historyRows = history.data ?? [];

  const items = [];
  ids.forEach((id, i) => {
    const owner = owners.data?.[i]?.result;
    if (!owner) return;

    const harga = prices.data?.[i]?.result ?? 0n;
    const info = metadata[i].data ?? {};
    const minted = historyRows.find((row) => row.type === "Minted" && row.tokenId === id);

    items.push({
      id,
      owner,
      price: harga > 0n ? harga : null,
      creator: minted?.to,
      name: info.name ?? `Pixel #${id}`,
      description: info.description ?? "",
      category: info.attributes?.find((attribute) => attribute.trait_type === "Category")?.value ?? "",
      image: info.image ? ipfsToHttp(info.image) : undefined,
      loading: metadata[i].isPending,
    });
  });

  return {
    loading: totalSupply.isLoading,
    error: totalSupply.error || history.error ? "Couldn't read the Pixel Market contract on Sepolia." : undefined,
    items,
    history: historyRows,
    nextTokenId: totalSupply.data ?? 0n,
    maxSupply: maxSupply.data ?? null,
    mintPrice: mintPrice.data ?? null,
    mint: notReady,
    buy: notReady,
    list: notReady,
    cancel: notReady,
  };
}
```

**Jelaskan** yang baru dibanding langkah 4:
1. `usePublicClient({ chainId: sepolia.id })`: client Viem yang sudah dikonfigurasi oleh Wagmi (memakai RPC dari
   `transports`). Kita membutuhkannya karena Wagmi tidak punya hook khusus untuk mengambil **semua** event dari banyak blok.
2. `loadHistory`: membagi rentang dari `PIXEL_MARKET_DEPLOY_BLOCK` sampai blok terbaru (`getBlockNumber`) menjadi
   **halaman 10.000 blok** (`BLOCKS_PER_REQUEST`, sesuai batas RPC). Semua halaman diminta **bersamaan**, lalu
   `Promise.all` menunggu semuanya selesai dan mengembalikan hasilnya **sesuai urutan**. Kalau diminta satu per satu,
   ±30 halaman butuh ±30 detik; bersamaan cukup beberapa detik.
3. `getContractEvents({ ...contract, fromBlock, toBlock })`: tanpa `eventName`, hasilnya **semua** event kontrak, sudah
   di-decode memakai ABI. Itu sebabnya ada `log.eventName` dan `log.args.id`, `log.args.harga`, dan seterusnya.
4. `.flat()` menggabungkan semua halaman menjadi satu array. `.filter(...)` membuang event ERC-721 bawaan (`Transfer`, `Approval`), lalu `.reverse()` supaya yang terbaru di atas.
5. `toHistoryRow` mengubah setiap log menjadi satu baris tabel. `transactionHash + logIndex` dipakai sebagai key unik.
6. `useQuery` (TanStack Query) menyimpan hasilnya di cache dengan key `["history"]`. `enabled: !!publicClient` artinya
   query menunggu sampai client siap.
7. `creator`: dicari dari baris `Minted` untuk token itu.

**Cek:**
- Halaman **History** menampilkan semua mint, listing, cancel, dan penjualan, lengkap dengan waktunya.
- Detail NFT (klik salah satu NFT) menampilkan **Creator** dan riwayat token itu.
- Pencarian di marketplace juga bisa mencari berdasarkan alamat creator.

**Demo gagal:** di `.env.local`, kosongkan `NEXT_PUBLIC_RPC_URL=` lalu restart `npm run dev`. Wagmi kembali memakai RPC
bawaan, `eth_getLogs` untuk 10.000 blok ditolak ("Maximum allowed number of requested blocks is 1000"), dan muncul pesan "Couldn't read the Pixel Market contract on Sepolia."
NFT tetap tampil, karena `useReadContract` tidak memakai `eth_getLogs`. Kembalikan nilainya, lalu restart.

---

## 6. Write to Smart Contract

Fungsi yang **menulis** ke kontrak (butuh wallet, butuh gas, dan butuh konfirmasi di MetaMask):

| Fungsi | Siapa | Kirim ETH? |
|---|---|---|
| `mint()` | siapa saja | **ya**, tepat `MINT_PRICE` |
| `list(id, harga)` | pemilik token | tidak |
| `cancelListing(id)` | pemilik token | tidak |
| `buy(id)` | siapa saja kecuali pemilik | **ya**, tepat `harga(id)`; uangnya langsung diteruskan ke penjual |

Kalau aturan dilanggar, kontrak melakukan `revert` dengan **custom error**: `SoldOut`, `NotTokenOwner`, `NotListed`,
`ZeroPrice`, `WrongPayment`, `CannotBuyOwnToken`, `PaymentFailed`.

### Langkah 6.1 — **Ganti isi file** `src/lib/pixel-market.js` (versi lengkap)

`src/lib/pixel-market.js`
```js
"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
import {
  useAccount,
  usePublicClient,
  useReadContract,
  useReadContracts,
  useSwitchChain,
  useWriteContract,
} from "wagmi";
import { sepolia } from "wagmi/chains";
import { PIXEL_MARKET_ADDRESS, PIXEL_MARKET_DEPLOY_BLOCK, pixelMarketAbi } from "@/abi";

const contract = { address: PIXEL_MARKET_ADDRESS, abi: pixelMarketAbi, chainId: sepolia.id };
const IPFS_GATEWAY = "https://gateway.pinata.cloud/ipfs/";
const BLOCKS_PER_REQUEST = 10_000n;
const HISTORY_EVENTS = ["Minted", "Listed", "Cancelled", "Sold"];

export const REVERT_MESSAGES = {
  SoldOut: "Every artwork in the collection has been minted. The collection is sold out.",
  NotTokenOwner: "Only the owner of this NFT can do that.",
  NotListed: "This NFT is no longer for sale. Someone may have just bought it.",
  ZeroPrice: "Enter a price above 0.",
  WrongPayment: "The amount sent doesn't match the price. Reload the page and try again.",
  CannotBuyOwnToken: "You already own this NFT.",
  PaymentFailed: "The seller's wallet couldn't receive the payment, so the sale was cancelled.",
};

function ipfsToHttp(uri) {
  return uri.startsWith("ipfs://") ? IPFS_GATEWAY + uri.slice("ipfs://".length) : uri;
}

async function loadMetadata(uri) {
  const response = await fetch(ipfsToHttp(uri));
  if (!response.ok) throw new Error(`Metadata request failed with ${response.status}`);
  return response.json();
}

async function loadHistory(publicClient) {
  const latestBlock = await publicClient.getBlockNumber();
  const requests = [];

  for (let fromBlock = PIXEL_MARKET_DEPLOY_BLOCK; fromBlock <= latestBlock; fromBlock += BLOCKS_PER_REQUEST) {
    let toBlock = fromBlock + BLOCKS_PER_REQUEST - 1n;
    if (toBlock > latestBlock) toBlock = latestBlock;

    requests.push(publicClient.getContractEvents({ ...contract, fromBlock, toBlock }));
  }

  const pages = await Promise.all(requests);
  return pages
    .flat()
    .filter((log) => HISTORY_EVENTS.includes(log.eventName))
    .map(toHistoryRow)
    .reverse();
}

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

export function usePixelMarket() {
  const { address, chainId } = useAccount();
  const publicClient = usePublicClient({ chainId: sepolia.id });
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();

  const totalSupply = useReadContract({ ...contract, functionName: "totalSupply" });
  const maxSupply = useReadContract({ ...contract, functionName: "maxSupply" });
  const mintPrice = useReadContract({ ...contract, functionName: "MINT_PRICE" });

  const ids = [];
  for (let id = (totalSupply.data ?? 0n) - 1n; id >= 0n; id--) {
    ids.push(id);
  }

  const owners = useReadContracts({
    contracts: ids.map((id) => ({ ...contract, functionName: "ownerOf", args: [id] })),
  });
  const prices = useReadContracts({ contracts: ids.map((id) => ({ ...contract, functionName: "harga", args: [id] })) });
  const uris = useReadContracts({
    contracts: ids.map((id) => ({ ...contract, functionName: "tokenURI", args: [id] })),
  });

  const metadata = useQueries({
    queries: ids.map((id, i) => {
      const uri = uris.data?.[i]?.result;
      return {
        queryKey: ["metadata", uri],
        queryFn: () => loadMetadata(uri),
        enabled: !!uri,
        staleTime: Infinity,
        retry: 4,
      };
    }),
  });

  const history = useQuery({
    queryKey: ["history"],
    queryFn: () => loadHistory(publicClient),
    enabled: !!publicClient,
  });
  const historyRows = history.data ?? [];

  const items = [];
  ids.forEach((id, i) => {
    const owner = owners.data?.[i]?.result;
    if (!owner) return;

    const harga = prices.data?.[i]?.result ?? 0n;
    const info = metadata[i].data ?? {};
    const minted = historyRows.find((row) => row.type === "Minted" && row.tokenId === id);

    items.push({
      id,
      owner,
      price: harga > 0n ? harga : null,
      creator: minted?.to,
      name: info.name ?? `Pixel #${id}`,
      description: info.description ?? "",
      category: info.attributes?.find((attribute) => attribute.trait_type === "Category")?.value ?? "",
      image: info.image ? ipfsToHttp(info.image) : undefined,
      loading: metadata[i].isPending,
    });
  });

  function refetchAll() {
    totalSupply.refetch();
    owners.refetch();
    prices.refetch();
    uris.refetch();
    history.refetch();
  }

  async function send(request) {
    if (!address) throw new Error("Connect your wallet first.");
    if (chainId !== sepolia.id) await switchChainAsync({ chainId: sepolia.id });

    const hash = await writeContractAsync({ ...contract, ...request });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error("The transaction failed on-chain.");

    refetchAll();
  }

  async function mint(listPrice) {
    const id = totalSupply.data;
    await send({ functionName: "mint", value: mintPrice.data });
    if (listPrice) await send({ functionName: "list", args: [id, listPrice] });
    return id;
  }

  return {
    loading: totalSupply.isLoading,
    error: totalSupply.error || history.error ? "Couldn't read the Pixel Market contract on Sepolia." : undefined,
    items,
    history: historyRows,
    nextTokenId: totalSupply.data ?? 0n,
    maxSupply: maxSupply.data ?? null,
    mintPrice: mintPrice.data ?? null,
    mint,
    buy: (nft) => send({ functionName: "buy", args: [nft.id], value: nft.price }),
    list: (nft, harga) => send({ functionName: "list", args: [nft.id, harga] }),
    cancel: (nft) => send({ functionName: "cancelListing", args: [nft.id] }),
  };
}
```

**Jelaskan** yang baru dibanding langkah 5:
1. `useWriteContract()` → `writeContractAsync({ ...contract, functionName, args, value })`. Fungsi ini membuka
   MetaMask, menunggu pengguna menekan **Confirm**, lalu mengembalikan **hash** transaksi. Transaksinya **belum** selesai
   pada titik ini, baru terkirim.
2. `value`: jumlah ETH (dalam wei, bigint) yang ikut dikirim untuk fungsi `payable`: `mintPrice.data` untuk mint,
   `nft.price` untuk buy.
3. `publicClient.waitForTransactionReceipt({ hash })`: menunggu sampai transaksi masuk blok. `receipt.status` bernilai
   `"success"` atau `"reverted"`.
4. `refetchAll()`: setelah transaksi berhasil, data di layar sudah basi. Kita panggil `.refetch()` di setiap read dan
   history, supaya pemilik, harga, dan riwayat langsung terbarui.
5. `send()` adalah satu pintu untuk semua write: cek wallet sudah connect → pindah ke Sepolia kalau perlu
   (`useSwitchChain`, memakai `chainId` dari `useAccount`) → kirim → tunggu receipt → refetch.
6. `mint(listPrice)`: kalau pengguna mencentang "List for sale", setelah mint kita langsung kirim transaksi kedua `list`.
   Id token baru = `totalSupply` sebelum mint (token diberi nomor berurutan).
7. `REVERT_MESSAGES`: nama custom error → kalimat yang bisa dimengerti pengguna. Dipakai di langkah 6.2.

### Langkah 6.2 — **Ganti isi file** `src/lib/format.js` (pesan error)

`src/lib/format.js`
```js
import { REVERT_MESSAGES } from "@/lib/pixel-market";
import {
  BaseError,
  ContractFunctionRevertedError,
  formatEther,
  parseEther,
  UserRejectedRequestError,
  zeroAddress,
} from "viem";

export function shortAddress(a) {
  return a.slice(0, 6) + "…" + a.slice(-4);
}

export function sameAddress(a, b) {
  return !!a && !!b && a.toLowerCase() === b.toLowerCase();
}

export function displayAddress(a, me) {
  if (!a || a === zeroAddress) return "—";
  if (sameAddress(a, me)) return "You";
  return shortAddress(a);
}

export function formatPrice(wei) {
  return Number(formatEther(wei)).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
}

export function parsePrice(input) {
  try {
    const wei = parseEther(input.trim());
    return wei > 0n ? wei : null;
  } catch {
    return null;
  }
}

export function timeAgo(ts, now) {
  if (!ts || !now) return "—";
  const s = Math.max(0, now - ts);
  if (s < 60) return "Just now";
  const m = Math.floor(s / 60);
  if (m < 60) return m === 1 ? "1 minute ago" : `${m} minutes ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return h === 1 ? "1 hour ago" : `${h} hours ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Yesterday";
  if (d < 7) return `${d} days ago`;
  const w = Math.floor(d / 7);
  if (d < 30) return w === 1 ? "1 week ago" : `${w} weeks ago`;
  return new Date(ts * 1000).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function errorMessage(err) {
  if (err instanceof BaseError) {
    if (err.walk((e) => e instanceof UserRejectedRequestError)) {
      return "You rejected the request in your wallet.";
    }
    const revert = err.walk((e) => e instanceof ContractFunctionRevertedError);
    const reason = revert instanceof ContractFunctionRevertedError ? revert.data?.errorName : undefined;
    if (reason && REVERT_MESSAGES[reason]) return REVERT_MESSAGES[reason];
    return err.shortMessage;
  }
  if (err instanceof Error) return err.message;
  return "Something went wrong. Please try again.";
}
```

**Jelaskan:**
- Semua error dari Viem/Wagmi adalah turunan `BaseError`. `err.walk(...)` menelusuri rantai penyebabnya.
- `UserRejectedRequestError`: pengguna menekan **Reject** di MetaMask.
- `ContractFunctionRevertedError`: kontrak melakukan revert. Karena kita memberikan ABI, Viem bisa membaca **nama** custom
  error-nya (`errorName`), lalu kita terjemahkan dengan `REVERT_MESSAGES`.
- Selain itu, tampilkan `err.shortMessage`, ringkasan error dari Viem.

### Cek langkah 6

- **Mint:** buka **Mint** → klik Mint → konfirmasi di MetaMask (0.0001 ETH + gas) → tunggu → muncul
  "You minted token #…". NFT baru muncul di marketplace dan di History.
- **Mint + list:** centang "List for sale", isi harga (misalnya `0.001`) → MetaMask meminta **dua** konfirmasi: mint, lalu list.
- **List / Cancel:** buka NFT milikmu → isi harga → **List** → NFT tampil dengan harga. Lalu **Cancel listing**.
- **Buy:** pindah ke **akun kedua** di MetaMask → buka NFT yang sedang dijual → **Buy**. Pemiliknya berubah dan
  History mencatat `Sale`.
- **Reject:** klik Mint lalu tekan **Reject** di MetaMask → muncul "You rejected the request in your wallet."

Selesai: kode di `belum-setup` sekarang sama dengan `main`. Cek dengan:
```bash
git diff main -- src next.config.mjs
```
Hasilnya kosong (versi paket di `package.json` boleh sedikit berbeda).

---

## Masalah umum

| Gejala | Penyebab & solusi |
|---|---|
| Modal Connect error, atau WalletConnect tidak muncul | `NEXT_PUBLIC_PROJECT_ID` kosong atau salah. Isi `.env.local`, lalu **restart** `npm run dev` |
| Build error `Module not found: Can't resolve '@x402/…'` | Alias di `next.config.mjs` (langkah 3.3) belum ada, atau `src/lib/empty-module.cjs` belum dibuat |
| "Couldn't read the Pixel Market contract on Sepolia." | Alamat di `src/abi.js` salah, atau `NEXT_PUBLIC_RPC_URL` kosong/salah (lihat demo gagal langkah 5) |
| NFT tampil tetapi History kosong + pesan error di atas | RPC menolak `eth_getLogs`. Buka DevTools → Network, cari request yang gagal dan baca pesannya. Ganti `NEXT_PUBLIC_RPC_URL` ke RPC lain, atau kecilkan `BLOCKS_PER_REQUEST` sesuai batas RPC tersebut |
| NFT muncul tetapi gambarnya lama atau kosong | Gateway IPFS lambat. Tunggu, atau refresh. Data kontraknya sendiri tidak bermasalah |
| Tombol merah "Wrong network" | MetaMask tidak di Sepolia. Klik tombolnya untuk pindah |
| Transaksi gagal "insufficient funds" | Saldo Sepolia ETH kurang. Isi dari faucet |
| Tidak ada tombol Buy di NFT sendiri | Memang begitu: kontrak menolak `buy` oleh pemiliknya (`CannotBuyOwnToken`). Pakai akun kedua |
