import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { BottomNav } from "@/components/bottom-nav";
import { NftModal } from "@/components/nft-modal";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Providers } from "./providers";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "Pixel Market",
  description: "Discover, collect and sell digital art.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} antialiased`}
    >
      <body className="font-sans">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <SiteHeader />
            <div className="flex-1 pb-[92px] md:pb-0">{children}</div>
            <SiteFooter />
          </div>
          <BottomNav />
          <NftModal />
        </Providers>
      </body>
    </html>
  );
}
