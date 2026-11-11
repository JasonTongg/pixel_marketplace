import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="hidden border-t border-line bg-white md:block">
      <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-4 p-6 text-sm text-muted">
        <span>Pixel Market</span>
        <div className="flex gap-5">
          <Link href="/" className="hover:text-accent">
            Help
          </Link>
          <Link href="/" className="hover:text-accent">
            Terms
          </Link>
          <Link href="/" className="hover:text-accent">
            Privacy
          </Link>
        </div>
      </div>
    </footer>
  );
}
