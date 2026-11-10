import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { http } from "wagmi";
import {
  arbitrum,
  arbitrumSepolia,
  base,
  baseSepolia,
  foundry,
  mainnet,
  optimism,
  optimismSepolia,
  polygon,
  polygonAmoy,
  sepolia,
} from "wagmi/chains";

const SUPPORTED_CHAINS = [
  mainnet,
  sepolia,
  base,
  baseSepolia,
  arbitrum,
  arbitrumSepolia,
  optimism,
  optimismSepolia,
  polygon,
  polygonAmoy,
  foundry,
] as const;

const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID || sepolia.id);

export const targetChain =
  SUPPORTED_CHAINS.find((c) => c.id === chainId) ?? sepolia;

export const nativeSymbol = targetChain.nativeCurrency.symbol;

export function createWagmiConfig() {
  return getDefaultConfig({
    appName: "Pixel Market",
    projectId:
      process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "YOUR_PROJECT_ID",
    chains: [targetChain],
    transports: {
      [targetChain.id]: http(process.env.NEXT_PUBLIC_RPC_URL || undefined),
    },
    ssr: true,
  });
}
