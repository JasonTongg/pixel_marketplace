"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { ClockIcon, GridIcon, PlusCircleIcon, WalletIcon } from "./icons";
import { useMarket, type View } from "./market-context";

type Tab = {
  label: string;
  href: string;
  view?: View;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  active: boolean;
};

export function BottomNav() {
  const { view, setView, select } = useMarket();
  const pathname = usePathname();

  const tabs: Tab[] = [
    { label: "Explore", href: "/", view: "all", Icon: GridIcon, active: pathname === "/" && view === "all" },
    { label: "My NFTs", href: "/", view: "mine", Icon: WalletIcon, active: pathname === "/" && view === "mine" },
    { label: "Mint", href: "/mint", Icon: PlusCircleIcon, active: pathname === "/mint" },
    { label: "History", href: "/history", Icon: ClockIcon, active: pathname === "/history" },
  ];

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-[5] grid grid-cols-4 gap-1 border-t border-line bg-white px-2 pt-1.5 pb-[max(22px,env(safe-area-inset-bottom))] md:hidden"
    >
      {tabs.map(({ label, href, view: target, Icon, active }) => (
        <Link
          key={label}
          href={href}
          aria-current={active ? "page" : undefined}
          onClick={() => {
            if (target) setView(target);
            select(null);
          }}
          className={`flex min-h-[52px] flex-col items-center justify-center gap-[3px] rounded-xl text-xs font-semibold ${
            active ? "bg-[#EEF1FF] text-accent" : "text-body"
          }`}
        >
          <Icon />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
