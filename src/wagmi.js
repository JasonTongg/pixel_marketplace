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
