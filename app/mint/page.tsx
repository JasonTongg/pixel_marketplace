import type { Metadata } from "next";
import { MintView } from "@/components/mint-view";

export const metadata: Metadata = {
  title: "Mint · Pixel Market",
};

export default function MintPage() {
  return <MintView />;
}
