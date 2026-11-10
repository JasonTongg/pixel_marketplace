import type { Metadata } from "next";
import { HistorySection } from "@/components/history-section";

export const metadata: Metadata = {
  title: "History · Pixel Market",
};

export default function HistoryPage() {
  return (
    <main className="mx-auto max-w-[1200px] px-4 pt-5 pb-6 md:px-6 md:pt-12 md:pb-16">
      <HistorySection />
    </main>
  );
}
